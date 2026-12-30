/**
 * 签字单: the right shift on the board, at the end of a run. Everything a person needs to sign for the release on one
 * card: the requirement, what people decided at the gates, what the machine checks said (by the company standard
 * they enforce), what the independent review concluded, where it is deployed, and what the agents did. Then the one
 * step no agent takes: a person signs (签字放行), and the board keeps who, when and what the checks said then. The
 * signature merges the run's PR (its run branch) into main.
 */
import { useState, type FormEvent } from 'react'
import type { RunDetail } from '../types'
import { CASE_GROUPS, caseGroup, fmtCredits, fmtSpan } from './format'
import { RoleIcon } from './RoleIcon'
import { money } from '../cto/metrics'

const SIGNER_KEY = 'aidlc-team:signer'

/** Where the run's PR stands, in the 签字单's words. */
export function prState(run: RunDetail): string {
  const pr = run.pr
  if (!pr) return ''
  if (pr.state === 'open') return '待合併：簽核放行時合併 main'
  if (pr.state === 'merged') return `已合併 main（${pr.sha}）`
  return run.imported ? '已簽核放行；執行從其他電腦匯入，程式碼儲存庫不在這裡，沒有在這裡合併' : '已簽核放行；main 在執行期間有新提交，沒能直接合併'
}

export function SignOff({ run, onSign, onCto, onItem }: { run: RunDetail; onSign?: (by: string, note: string) => Promise<void>; onCto?: () => void; onItem?: () => void }) {
  const [by, setBy] = useState(() => (typeof localStorage !== 'undefined' && localStorage.getItem(SIGNER_KEY)) || '')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const t = run.tests
  const groups = CASE_GROUPS.map((g, i) => {
    const cases = t.cases.filter((c) => caseGroup(c.ac) === i)
    return { ...g, total: cases.length, passed: cases.filter((c) => c.status === 'pass').length }
  }).filter((g) => g.total > 0)
  const over = run.overruled // a person approved over a review that still said 要改
  const gates = run.roles.filter((l) => l.gate_label && run.gate_notes[l.key] && l.key !== over?.role)
  const sentBack = run.events.filter((e) => e.kind === 'bounce' && e.from === 'person')
  // in the order they were made: an approval sits where its 「人批准了…」 event is
  const approvedAt = (key: string) => Math.max(-1, ...run.events.filter((e) => e.kind === 'approved' && e.role === key).map((e) => e.seq))
  const decisions = [
    ...sentBack.map((e) => ({ seq: e.seq, key: `b${e.seq}`, back: true, text: e.text.replace(/^人/, '') })),
    ...gates.map((l) => ({ seq: approvedAt(l.key), key: l.key, back: false, text: `核准${l.gate_label}：${run.gate_notes[l.key]}` })),
  ].sort((a, b) => (a.seq < 0 ? Infinity : a.seq) - (b.seq < 0 ? Infinity : b.seq))
  const review = run.roles.find((l) => l.writable.length === 0)
  const deployed = run.roles.find((l) => l.deployed)?.deployed ?? null
  const commits = run.roles.reduce((n, l) => n + l.commits.length, 0)
  const members = run.roles.filter((l) => l.status !== 'skipped')
  const green = t.total > 0 && t.failed === 0
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!onSign || !by.trim() || busy) return
    setBusy(true)
    setErr('')
    try {
      localStorage.setItem(SIGNER_KEY, by.trim())
      await onSign(by.trim(), note.trim())
    } catch (x) {
      setErr(x instanceof Error ? x.message : String(x))
    } finally {
      setBusy(false)
    }
  }
  return (
    <section id="kt-signoff" className={`kt-sign${run.signoff ? ' is-signed' : ''}`} aria-label="簽核單" data-testid="kt-sign">
      <header className="kt-sign-head">
        <h2>簽核單</h2>
        <p className="kt-dim">發布前由負責人確認</p>
      </header>
      <dl className="kt-sign-grid">
        <div>
          <dt>需求</dt>
          <dd>{run.requirement || run.title}</dd>
        </div>
        {run.issue && (
          <div>
            <dt>Issue · PR</dt>
            <dd data-testid="kt-sign-pr">
              Issue {run.issue.id}（{run.issue.kind} · {run.issue.reporter}提出）
              {run.pr ? ` → PR #${run.pr.number}：${run.pr.head} → ${run.pr.base} · ${prState(run)}` : ''}
            </dd>
          </div>
        )}
        <div>
          <dt>人做的決定</dt>
          <dd>
            {gates.length || sentBack.length || over ? (
              <ul>
                {decisions.map((d) => (
                  <li key={d.key} className={d.back ? 'kt-sign-back' : undefined}>
                    {d.text}
                  </li>
                ))}
                {over && (
                  <li className="kt-sign-back" data-testid="kt-sign-overruled">
                    推翻審查結論，核准{run.roles.find((l) => l.key === over.role)?.gate_label || over.role}：{over.note}
                  </li>
                )}
              </ul>
            ) : (
              '（關卡上沒有留意見）'
            )}
          </dd>
        </div>
        {(run.risks ?? []).length > 0 && (
          <div>
            <dt>攔下的風險</dt>
            <dd data-testid="kt-sign-risks">
              <ul>
                {(run.risks ?? []).map((r, i) => (
                  <li key={i} className="kt-sign-back">
                    {r.what}{r.amount != null ? ` ${money(r.amount)}` : ''}（{r.gate}關卡退回時記下）
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        )}
        <div>
          <dt>機器檢查</dt>
          <dd>
            <b className={green ? 'kt-ok' : 'kt-bad'}>
              {t.passed}/{t.total} 通過
            </b>
            <ul className="kt-sign-groups">
              {groups.map((g) => (
                <li key={g.prefix} className={g.passed === g.total ? 'is-ok' : 'is-bad'}>
                  {g.label} {g.passed}/{g.total}
                </li>
              ))}
            </ul>
          </dd>
        </div>
        <div>
          <dt>獨立審查</dt>
          <dd>{review ? `${review.title}（另開的工作階段，只讀改動）：${review.summary || '沒有結論'}${over?.role === review.key ? '（人推翻了這個結論）' : ''}` : '這支團隊沒有獨立審查'}</dd>
        </div>
        <div>
          <dt>部署</dt>
          <dd>
            {deployed ? (
              <a href={deployed.url} target="_blank" rel="noreferrer">
                {deployed.url}
              </a>
            ) : (
              '沒有部署'
            )}
          </dd>
        </div>
        <div>
          <dt>agent 做了什麼</dt>
          <dd>
            {members.length} 位成員 · {commits} 次提交 · 用時 {fmtSpan(run.wall_s)} · {fmtCredits(run.credits)} credits
          </dd>
        </div>
      </dl>
      {run.signoff ? (
        <p className="kt-sign-done" role="status">
          <RoleIcon role="sign" size={16} /> <b>{run.signoff.by}</b> 於 {new Date(run.signoff.at * 1000).toLocaleString('zh-TW', { hour12: false })} 簽核放行
          {run.signoff.note ? `：${run.signoff.note}` : ''}（簽核時檢查 {run.signoff.tests}）
          {onCto && (
            <button type="button" className="kt-btn is-primary kt-sign-cto" onClick={onCto} title="簽核放行的交付計入 CTO 檢視：交付清單、三張卡片和每週上線">
              已計入 CTO 檢視 ↗
            </button>
          )}
          {onItem && (
            <button type="button" className="kt-btn kt-sign-cto" onClick={onItem} title="這次交付的週期、時間分配、成本、品質和價值流程">
              交付詳情 ↗
            </button>
          )}
        </p>
      ) : run.sign_block ? (
        <p className="kt-sign-blocked" role="status" data-testid="kt-sign-blocked">
          {run.sign_block}
        </p>
      ) : onSign ? (
        <form className="kt-sign-form" onSubmit={submit}>
          <input aria-label="簽核人" placeholder="簽核人" value={by} onChange={(e) => setBy(e.target.value)} />
          <input aria-label="備註" placeholder="備註（選填），比如：已在預發環境看過" value={note} onChange={(e) => setNote(e.target.value)} />
          <button type="submit" className="kt-btn is-primary" disabled={busy || !by.trim()}>
            {busy ? '正在簽核…' : green ? '簽核放行' : `還有 ${t.failed} 項沒過，仍然簽核`}
          </button>
          {err && <span className="kt-error">{err}</span>}
        </form>
      ) : null}
    </section>
  )
}
