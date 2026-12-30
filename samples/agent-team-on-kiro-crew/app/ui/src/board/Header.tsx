/**
 * The top of the board: the run's title and status, the run picker, the actions (开一个新运行, 停止
 * after a confirmation, 跟随, 投影), and the live counters: tests passed/total, the wall clock against
 * the serial estimate (what one agent doing everything would take) with the saving, roles done,
 * KiroCrew's sub-agent lanes, credits. Also the start form (here and in the empty state) and the
 * empty state itself: an introduction to the 8-role team.
 */
import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import type { Board, Delivery, GateDecision, GateQuestion, ModelChoice, RoutePick, RunDetail, TalkLine, TestWall } from '../types'
import { AIDLC_AGENTS, FINISHED, expertsOf, officialOf, LIVE, PHASES, WORKING, aidlcUse, fmtAgo, fmtClock, fmtCredits, fmtSpan, isRunActive, laneMeta, runMeta, saving } from './format'
import { useChangeCount, useServerNow, useSinceSnapshot, useTween } from './hooks'
import { groupByAc } from './TestWall'
import { errorText } from './useBoard'
import { RoleIcon } from './RoleIcon'
import { MarkdownRenderer } from '@kirocrew/app-sdk/ui'

// ---------------------------------------------------------------------------------------------
// the top bar
// ---------------------------------------------------------------------------------------------

export interface TopBarProps {
  board: Board | null
  run: RunDetail | null
  projection: boolean
  follow: boolean
  startOpen: boolean
  onSelect: (id: string) => void
  /** 投影 (the page's own; inside the app the app bar has it) */
  onProjection?: () => void
  onFollow: () => void
  onStart: () => void
  onStop: () => void
  /** 重试 every failed role of the run. */
  onRetry?: () => void
  /** 文件夹: where the run's code is on this Mac. */
  onFolder?: () => void
  folderOpen?: boolean
  /** 产出 / 打开网站: the drawer with each role's deliverables, or the finished product. */
  onOutputs?: (target: { role: string; tab?: 'site' | null }) => void
  /** 清理会话: delete the Kiro Crew sessions earlier runs opened (none while a run is going). */
  onHide?: (run: string) => void
  onCleanup?: () => void
  /** 回放: play a finished run again from its record; while it plays the write actions are hidden. */
  onReplay?: () => void
  replaying?: boolean
  /** inside the app: the app bar carries its name and 投影 */
  inApp?: boolean
  /** this run's 交付详情 (its name and Issue open it) */
  onItem?: (e: { run: string }) => void
}

/** What the PR says on the board: 待合并 until a person signs the run off, then merged into main here (or signed only, imported). */
export const PR_STATE: Record<string, string> = { open: '待合併', merged: '已合併', signed: '已簽核放行' }

export function TopBar({ board, run, projection, follow, startOpen, onSelect, onProjection, onFollow, onStart, onStop, onOutputs, onRetry, onFolder, onCleanup, onHide, onReplay, inApp = false, onItem, replaying = false, folderOpen = false }: TopBarProps) {
  const failed = run ? run.roles.filter((l) => l.status === 'failed') : []
  const meta = run ? runMeta(run.status) : null
  const runs = board?.runs ?? []
  return (
    <header className="kt-top">
      <div className="kt-title">
        {!inApp && <h1>AI-DLC 多 Agent 團隊</h1>}
        {run && meta && (
          <>
            {onItem ? (
              <button type="button" className="kt-run-title kt-run-link" onClick={() => onItem({ run: run.id })} title={`交付詳情：週期、時間分配、成本、品質、價值流程（${run.requirement || run.title}）`}>
                {run.delivery?.name || run.title}
              </button>
            ) : (
              <span className="kt-run-title" title={run.requirement || run.title}>{run.delivery?.name || run.title}</span>
            )}
            {run.issue && (onItem ? (
              <button type="button" className="kt-pill tone-info kt-mono kt-pill-btn" data-testid="kt-issue" onClick={() => onItem({ run: run.id })} title={`Issue ${run.issue.id} · ${run.issue.kind} · ${run.issue.reporter}提出 · 交付詳情`}>
                {run.issue.id}
              </button>
            ) : (
              <span className="kt-pill tone-info kt-mono" data-testid="kt-issue" title={`Issue ${run.issue.id} · ${run.issue.kind} · ${run.issue.reporter}提出`}>
                {run.issue.id}
              </span>
            ))}
            <span className={`kt-pill tone-${meta.tone}${meta.active ? ' is-live' : ''}`} data-testid="kt-run-status">
              <i aria-hidden="true">{meta.active ? '●' : run.status === 'done' ? '✔' : run.status === 'failed' ? '✕' : '■'}</i>
              {meta.label}
            </span>
            {run.imported && (
              <span className="kt-pill tone-info" title={`這次執行是在「${run.imported.from}」上跑的，匯入到這裡來看和重播；程式碼和工作階段留在那台 Mac 上`}>
                匯入 · {run.imported.from}
              </span>
            )}
            {!projection && run.pr ? (
              <span className="kt-run-meta kt-mono" data-testid="kt-pr" title={`${run.pr.files} 個檔案 · +${run.pr.added} −${run.pr.removed} · 檢查 ${run.pr.checks}${run.pr.review ? ` · ${run.pr.review}` : ''}`}>
                PR #{run.pr.number} · {run.pr.head} → {run.pr.base} · {PR_STATE[run.pr.state]}
              </span>
            ) : (
              !projection && !run.imported && (
                <span className="kt-run-meta kt-mono" title={run.repo}>
                  {run.branch} ← {run.base}
                </span>
              )
            )}
          </>
        )}
      </div>
      <div className="kt-actions">
        {!projection && runs.length > 1 && run && (
          <select className="kt-select" aria-label="選擇執行" value={run.id} onChange={(e) => onSelect(e.target.value)}>
            {runs.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name || r.title}{r.issue ? `（${r.issue}）` : ''} · {r.imported ? '匯入 · ' : ''}{runMeta(r.status).label} · 測試 {r.tests.passed}/{r.tests.total}
              </option>
            ))}
          </select>
        )}
        {!projection && !replaying && run && onHide && !isRunActive(run.status) && (
          <button type="button" className="kt-btn kt-btn-icon" onClick={() => onHide(run.id)} title="把這次執行從清單裡刪掉（記錄和程式碼留在這台 Mac 上）" aria-label="從清單裡刪除這次執行">
            🗑
          </button>
        )}
        {run && onReplay && !replaying && !isRunActive(run.status) && run.events.length > 0 && (
          <button type="button" className="kt-btn" onClick={onReplay} title="按這次執行的記錄從頭重播：誰在什麼時候做了什麼、哪裡被退回、測試怎麼由紅變綠。不呼叫 agent，不花 credits">
            ▶ 重播
          </button>
        )}
        {!projection && !replaying && board && (board.runs.length > 0 || run) && (
          <button type="button" className="kt-btn is-primary" aria-expanded={startOpen} onClick={onStart}>
            新需求
          </button>
        )}
        {!projection && !replaying && run && isRunActive(run.status) && (
          <button type="button" className="kt-btn is-danger" onClick={onStop}>
            停止
          </button>
        )}
        {!projection && !replaying && onCleanup && board && board.runs.length > 0 && !board.runs.some((r) => isRunActive(r.status)) && (
          <button type="button" className="kt-btn" onClick={onCleanup} title="刪掉已結束的執行在 Kiro Crew 側欄裡開的工作階段（已簽核的執行保留，重播時還能開啟）；執行記錄和程式碼都保留">
            清理已結束的工作階段
          </button>
        )}
        {!projection && !replaying && !run?.imported && onRetry && failed.length > 0 && (
          <button type="button" className="kt-btn is-danger is-solid" onClick={onRetry} title={`再給失敗的角色一輪：${failed.map((l) => l.title).join('、')}`}>
            ↻ 重試失敗的 {failed.length} 個角色
          </button>
        )}
        {!projection && run && !run.imported && onFolder && (
          <button type="button" className="kt-btn" aria-expanded={folderOpen} onClick={onFolder} title="專案在這台 Mac 上的哪個資料夾：在 Finder 或 Kiro 裡開啟">
            📁 資料夾
          </button>
        )}
        {run && onOutputs && run.roles.length > 0 && (
          <button type="button" className="kt-btn" onClick={() => onOutputs({ role: run.roles[0].key })} title="一步一步看每個角色交了什麼：文件、程式碼、回覆、做了什麼">
            查看成果
          </button>
        )}
        {run && onOutputs && !run.imported && !isRunActive(run.status) && run.base && run.tests.total > 0 && (
          <button type="button" className="kt-btn" onClick={() => onOutputs({ role: 'run', tab: 'site' })} title="把團隊做出來的網站在本機跑起來，直接在這裡看">
            開啟網站
          </button>
        )}
        {run && (
          <button type="button" className="kt-btn" aria-pressed={follow} onClick={onFollow} title="自動捲動到最活躍的泳道並放大">
            跟隨
          </button>
        )}
        {run && onProjection && (
          <button type="button" className={`kt-btn${projection ? ' is-on' : ''}`} onClick={onProjection} title={projection ? '退出投影（Esc）' : '全螢幕、大字、隱藏操作'}>
            {projection ? '退出投影' : '投影'}
          </button>
        )}
      </div>
    </header>
  )
}

// ---------------------------------------------------------------------------------------------
// the counters
// ---------------------------------------------------------------------------------------------

const hue = (i: number) => (i * 47 + 200) % 360

export function Kpis({ run, reducedMotion, onRole }: { run: RunDetail; reducedMotion: boolean; onRole?: (key: string) => void }) {
  return (
    <div className="kt-kpis" role="group" aria-label="指標">
      <TestsKpi tests={run.tests} reducedMotion={reducedMotion} />
      {phased(run) ? <GatesKpi run={run} /> : <ParallelKpi run={run} reducedMotion={reducedMotion} />}
      <RolesKpi run={run} onRole={onRole} />
      <UsedKpi run={run} />
      <CreditsKpi credits={run.credits} reducedMotion={reducedMotion} />
    </div>
  )
}

function TestsKpi({ tests, reducedMotion }: { tests: TestWall; reducedMotion: boolean }) {
  const shown = Math.round(useTween(tests.passed, 900, reducedMotion))
  const pop = useChangeCount(tests.passed)
  const now = useServerNow()
  const green = tests.total > 0 && tests.failed === 0
  const cells = groupByAc(tests.cases).flatMap((g) => g.cases)
  return (
    <div className={`kt-kpi kt-kpi-tests${green ? ' is-green' : ''}`}>
      <div className="kt-kpi-label">測試通過</div>
      <div className="kt-kpi-value" data-testid="kt-tests-counter" aria-label={`測試通過 ${tests.passed}/${tests.total}`}>
        <span className={`kt-kpi-big${pop ? ' is-pop' : ''}`} key={pop}>
          {shown}
        </span>
        <span className="kt-kpi-of">/{tests.total}</span>
      </div>
      <div className="kt-segs" aria-hidden="true">
        {cells.map((c) => (
          <i key={c.id} className={`is-${c.status}`} title={c.name} />
        ))}
      </div>
      <div className="kt-kpi-note">
        {tests.total ? (green ? <b className="tone-ok">全綠</b> : <b className="tone-bad">{tests.failed} 個紅</b>) : '還沒有測試'}
        {tests.at ? ` · ${fmtAgo(now - tests.at)}測過` : ''}
      </div>
    </div>
  )
}

/** A team laid out by AI-DLC phase (team-aidlc.json): the board leads with the gates, not the time saved. */
const phased = (run: RunDetail) => run.roles.length > 0 && run.roles.every((l) => !!l.phase)


/** What this run's gates caught: the same checks first and now, and every round a gate sent work back. */
function GatesKpi({ run }: { run: RunDetail }) {
  const first = run.tests.history[0]
  const kinds = run.roles.flatMap((l) => l.kinds)
  const testBacks = kinds.filter((k) => k === 'fix').length
  const reviewBacks = run.review_rounds
  // a person's decisions at gates: each approval, and each time a person sent work back
  const people = run.roles.filter((l) => l.gate === 'approved').length + run.events.filter((e) => e.kind === 'bounce' && e.from === 'person').length
  return (
    <div className="kt-kpi kt-kpi-gates">
      <div className="kt-kpi-label">關卡記錄 · 在約束下改了幾輪</div>
      <div className="kt-kpi-value" data-testid="kt-gates">
        {first ? (
          <span className="kt-gates-score">
            <span className="kt-kpi-mid">{first.passed}/{first.passed + first.failed}</span>
            <span className="kt-gates-arrow">→</span>
            <span className="kt-kpi-big">{run.tests.passed}</span>
            <span className="kt-kpi-of">/{run.tests.total}</span>
          </span>
        ) : (
          <span className="kt-kpi-mid">檢查還沒跑</span>
        )}
      </div>
      <div className="kt-gates-rows">
        <span className={testBacks ? 'is-hit' : ''}>檢查退回 <b>{testBacks}</b> 次</span>
        <span className={reviewBacks ? 'is-hit' : ''}>審查退回 <b>{reviewBacks}</b> 輪</span>
        <span className={people ? 'is-hit' : ''}>人拍板 <b>{people}</b> 次</span>
      </div>
    </div>
  )
}

/** The three layers this run stands on: Kiro Crew runs it, AI-DLC lends the experts, the company brings its rules. */
function UsedKpi({ run }: { run: RunDetail }) {
  const used = new Set(
    run.roles.filter((l) => l.status !== 'skipped').flatMap((l) => l.aidlc_agent.split(',').map((s) => s.trim()).filter(Boolean)),
  ) // the team's: the graph's roster shows which of them are already called
  const company = run.tests.cases.filter((c) => c.file.startsWith('tests/enterprise/')).length
  const written = run.tests.cases.length - company
  const agents = run.roles.filter((l) => l.attempt > 0 && l.status !== 'waiting' && l.status !== 'skipped').length
  return (
    <div className="kt-kpi kt-kpi-used">
      <div className="kt-kpi-label">這次用到了什麼</div>
      <div className="kt-used-row">
        <b>Kiro Crew</b> 底座 · 工作階段 ×{agents} · 審核 · 審計
      </div>
      <div className="kt-used-row">
        <b>AI-DLC</b> 專家 {AIDLC_AGENTS.filter((a) => used.has(a.key)).length}/14
        {used.size > AIDLC_AGENTS.filter((a) => used.has(a.key)).length ? ` + 自訂 ${used.size - AIDLC_AGENTS.filter((a) => used.has(a.key)).length}` : ''}
        <span className="kt-used-dots" aria-hidden="true">
          {AIDLC_AGENTS.map((a) => (
            <i key={a.key} className={used.has(a.key) ? 'is-on' : ''} title={`${a.name}${used.has(a.key) ? '：本次用到' : '：本次沒用'}`} />
          ))}
        </span>
      </div>
      <div className="kt-used-row">
        <b>企業規範</b> {run.standards.length ? `適用 ${run.standards.filter((s) => s.kind === 'standard').length} 份 · ` : ''}公司檢查 {company} 項 · 團隊寫的 {written} 項
      </div>
    </div>
  )
}

function ParallelKpi({ run, reducedMotion }: { run: RunDetail; reducedMotion: boolean }) {
  const since = useSinceSnapshot()
  const wall = run.wall_s + (isRunActive(run.status) ? since : 0)
  const { saved_s, speedup } = saving({ wall_s: wall, serial_s: run.serial_s })
  const minutes = Math.round(useTween(saved_s / 60, 900, reducedMotion))
  const max = Math.max(wall, run.serial_s, 1)
  const segs = run.roles.filter((l) => l.active_s > 0)
  const segTotal = segs.reduce((a, l) => a + l.active_s, 0) || 1
  return (
    <div className="kt-kpi kt-kpi-par">
      <div className="kt-kpi-label">並行省時 · 實際經過時間對比一個 agent 從頭做到尾</div>
      <div className="kt-kpi-value" data-testid="kt-saving">
        {saved_s >= 60 ? (
          <span className="kt-saving">
            並行省了 <span className="kt-kpi-big">{minutes}</span> 分鐘
          </span>
        ) : (
          <span className="kt-kpi-mid">還沒省下時間</span>
        )}
        {speedup !== null && speedup > 1.05 && <span className="kt-speedup" title="循序執行估算 ÷ 實際經過時間">×{speedup.toFixed(1)}</span>}
      </div>
      <div className="kt-bars">
        <div className="kt-bar-row">
          <span className="kt-bar-name">實際經過時間</span>
          <span className="kt-bar" title={`實際用時 ${fmtClock(wall)}`}>
            <i className="kt-bar-wall" style={{ width: `${(wall / max) * 100}%` }} />
          </span>
          <span className="kt-bar-val kt-mono">{fmtClock(wall)}</span>
        </div>
        <div className="kt-bar-row">
          <span className="kt-bar-name">循序執行估算</span>
          <span className="kt-bar is-segs" title={`每個角色自己工作的時間加起來 ${fmtClock(run.serial_s)}（${fmtSpan(run.serial_s)}）`}>
            {segs.map((l, i) => (
              <i key={l.key} className="kt-bar-seg" style={{ width: `${(l.active_s / segTotal) * (run.serial_s / max) * 100}%`, '--h': hue(i) } as CSSProperties} title={`${l.title} ${fmtClock(l.active_s)}`} />
            ))}
          </span>
          <span className="kt-bar-val kt-mono">{fmtClock(run.serial_s)}</span>
        </div>
      </div>
    </div>
  )
}

function RolesKpi({ run, onRole }: { run: RunDetail; onRole?: (key: string) => void }) {
  const done = run.roles.filter((l) => FINISHED.has(l.status)).length
  const working = run.roles.filter((l) => WORKING.has(l.status)).length
  const stuck = run.roles.filter((l) => LIVE.has(l.status) && !WORKING.has(l.status)).length
  const unmerged = run.roles.filter((l) => l.status === 'done' && l.writable.length > 0).length
  return (
    <div className="kt-kpi kt-kpi-roles">
      <div className="kt-kpi-label">角色完成</div>
      <div className="kt-kpi-value" data-testid="kt-roles-counter">
        <span className="kt-kpi-big">{done}</span>
        <span className="kt-kpi-of">/{run.roles.length}</span>
      </div>
      <div className="kt-role-dots">
        {run.roles.map((l) => (
          <button
            key={l.key}
            type="button"
            className={`kt-role-dot tone-${laneMeta(l).tone}${WORKING.has(l.status) ? ' is-working' : ''}`}
            title={`${l.title}：${laneMeta(l).label}（點一下只看它）`}
            aria-label={`${l.title}：${laneMeta(l).label}`}
            onClick={() => onRole?.(l.key)}
          >
            <RoleIcon role={l.icon || l.key} size={16} />
          </button>
        ))}
      </div>
      <div className="kt-kpi-note">
        {working ? <b className="tone-run">同時執行中 {working}</b> : '沒有執行中的'}
        {stuck ? <b className="tone-warn"> · {stuck} 個卡住或等你</b> : null}
        {unmerged ? ` · ${unmerged} 個待合併` : ''}
      </div>
    </div>
  )
}


function CreditsKpi({ credits, reducedMotion }: { credits: number | null; reducedMotion: boolean }) {
  const shown = useTween(credits ?? 0, 900, reducedMotion)
  return (
    <div className="kt-kpi kt-kpi-credits">
      <div className="kt-kpi-label">credits</div>
      <div className="kt-kpi-value">
        <span className="kt-kpi-big">{credits === null ? '—' : fmtCredits(shown)}</span>
      </div>
      <div className="kt-kpi-note">{credits === null ? 'KiroCrew 還沒報' : '整個執行合計'}</div>
    </div>
  )
}

// ---------------------------------------------------------------------------------------------
// start and stop
// ---------------------------------------------------------------------------------------------

export interface StartOptions {
  source?: string
  team?: string
  /** The model of the whole run (every role, one the team file gives its own model included); none: the team's own. */
  model?: string
}
export type StartFn = (requirement: string, opts?: StartOptions) => Promise<void>

/** A one-sentence requirement for tests and the preview page. */
export const DEMO_REQUIREMENT = '給山野咖啡做一個網上小店的 MVP：顧客能按分類逛商品、看詳情、加購物車並下單。'
export type PreviewFn = (requirement: string) => Promise<RoutePick>
/** The models Kiro Crew offers for the start form (an empty list when it cannot say). */
export type ModelsFn = () => Promise<ModelChoice[]>

/** One model in the 模型 list: its name and Kiro's credit rate. */
export function modelLabel(m: ModelChoice): string {
  return m.rate != null ? `${m.name} · ${m.rate}x credits` : m.name
}

/** Ready-made requirements at the example company 桃源科技 (fictitious): one fills the requirement box. */
export const SCENARIOS: ReadonlyArray<{ label: string; hint: string; text: string }> = [
  { label: '雙十一家電優惠', hint: '桃源科技官方商城以活動範本開始，由人員核准上線', text: '官方商城雙十一優惠（活動代號：双十一）：挑選 20 款家電打折，購物滿額再折抵。活動頁顯示倒數計時、原價與折扣後價格。營運人員在後台設定後，即可一鍵上線。' },
]

const TEAM_CHOICES: ReadonlyArray<{ value: string; label: string }> = [
  { value: 'auto', label: '按需求自動組隊（推薦）' },
  { value: 'team-taoyuan-promo.json', label: '桃源科技 · 雙十一家電優惠活動' },
  { value: 'team-aidlc.json', label: 'AI-DLC 專家團隊（13 個角色，任意新需求）' },
  { value: 'team-bugfix.json', label: '修正 bug · 兩人小隊（要填專案目錄）' },
]

/** 组队预览: the team the orchestrator picks for the requirement, the official AI-DLC scope it follows, and which of
 * the 14 official experts it calls (the others greyed). */
export function TeamPick({ pick }: { pick: RoutePick | null }) {
  if (!pick?.team) {
    return (
      <p className="kt-pick is-empty" data-testid="kt-pick">
        協調器按需求裡的關鍵字組隊……
      </p>
    )
  }
  const t = pick.team
  const used = new Set(t.agents.flatMap((a) => a.split(',').map((x) => x.trim())))
  const experts = expertsOf(t.roles)
  const absent = t.roles.filter((r) => r.on_crew === false)
  const kb = pick.knowledge
  const phases = PHASES.map((ph) => ({ ...ph, roles: t.roles.filter((r) => r.phase === ph.key) })).filter((ph) => ph.roles.length)
  return (
    <section className="kt-pick" aria-label="組隊預覽" data-testid="kt-pick">
      <p className="kt-pick-team" title={pick.matched.length ? `依據需求裡的「${pick.matched.join('、')}」` : '沒有特別的線索，用預設流程'}>
        <b>{t.name}</b> · {t.people?.length ? `${t.people.length} 人裡挑了 ${t.roles.length} 位` : `${t.roles.length} 位成員`} · {pick.why}
      </p>
      <ol className="kt-pick-phases" aria-label="按 AI-DLC 階段">
        {phases.map((ph) => (
          <li key={ph.key}>
            <span className="kt-pick-phase">
              {ph.n} {ph.title}
            </span>
            {ph.roles.map((r) => (
              <span key={r.key} className={`kt-pick-role${r.on_crew === false ? ' is-absent' : ''}`} title={`${r.stage}${r.member ? ` · Crew 成員 ${r.member}` : ''}`}>
                <RoleIcon role={r.icon || r.key} size={16} />
                <span>
                  {r.title} agent
                  {r.gate ? <em> · 人核准</em> : null}
                  {r.assignment && <small>{r.assignment}</small>}
                </span>
              </span>
            ))}
          </li>
        ))}
      </ol>
      {t.official_stages ? (
        <p className="kt-dim">
          覆蓋 AI-DLC {t.scope} 流程的 {t.stages.length} 個階段：{t.stages.join('、')}
          {t.extra_stages.length > 0 && `；另加 ${t.extra_stages.join('、')}（${t.extra_note}）`}
        </p>
      ) : null}
      <div className="kt-pick-roster" aria-label="AI-DLC 官方的 14 個專家和公司自訂的">
        {experts.map((a) => (
          <span key={a.key} className={`kt-pick-agent${used.has(a.key) ? ' is-used' : ''}${a.custom ? ' is-custom' : ''}`} title={used.has(a.key) ? '這次會呼叫' : '這次不呼叫'}>
            {a.name}
          </span>
        ))}
      </div>
      {absent.some((r) => r.optional) && (
        <p className="kt-warn" data-testid="kt-pick-unhired">
          <span title="選用角色：交給團隊時 app 裡沒有這個 agent，就不進這次的團隊，它負責的部分保持範本原樣">
            {absent.filter((r) => r.optional).map((r) => r.title).join('、')}還沒加入團隊，這次不參與（app 裡加上 agent {absent.filter((r) => r.optional).map((r) => r.member).join('、')}，再交給團隊就會帶上它）
          </span>
        </p>
      )}
      {absent.some((r) => !r.optional) && (
        <p className="kt-warn">
          <span title="沒加的話，輪到它時會停下等，加上就自動開始工作">{absent.filter((r) => !r.optional).map((r) => r.title).join('、')}還沒加入團隊（app 裡加上 agent {absent.filter((r) => !r.optional).map((r) => r.member).join('、')}；沒加的話輪到它時會停下等）</span>
        </p>
      )}
      {pick.standards && pick.standards.length > 0 && (
        <div className="kt-pick-std" aria-label="適用的公司規範">
          <b>適用規範：</b>
          {pick.standards.map((s) => (
            <span key={s.id} className={`kt-pick-agent is-used is-${s.kind}`} title={`${s.owner ? `${s.owner} · ` : ''}${s.why}`}>
              {s.kind === 'data' ? '資料' : ''}《{s.title}》
            </span>
          ))}
        </div>
      )}
      {kb && (
        <p className={kb.present === false ? 'kt-warn' : 'kt-dim'}>
          知識庫「{kb.name}」：{kb.present === false ? `還沒掛上，在 Crew 側欄「知識庫 → 來源」裡加 ${kb.path || '~/workplace/taoyuan/knowledge'}` : kb.present === null ? '讀取中' : `${kb.items ?? 0} 份文件${kb.status === 'synced' ? ' · 已同步' : ' · 正在索引'}`}
        </p>
      )}
      {t.source && <p className="kt-dim">程式碼儲存庫：{t.source}</p>}
      {t.needs_source && !t.source && <p className="kt-warn">這支團隊要在一個已有專案上做：在下面填專案的程式碼目錄。</p>}
    </section>
  )
}

/** How often the open form asks again who the team would be: a member added in Crew meanwhile (the service reads Crew's
 * members every 5 s) shows up in the preview without retyping the requirement. */
export const PREVIEW_REFRESH_MS = 5000

export function StartForm({ onStart, onCancel, preview, models, refreshMs = PREVIEW_REFRESH_MS }: { onStart: StartFn; onCancel?: () => void; preview?: PreviewFn; models?: ModelsFn; refreshMs?: number }) {
  const [text, setText] = useState(SCENARIOS[0].text)
  const [source, setSource] = useState('')
  const [team, setTeam] = useState('auto')
  const [model, setModel] = useState('') // '': the team file's models
  const [choices, setChoices] = useState<ModelChoice[]>([])
  useEffect(() => {
    if (!models) return
    let alive = true
    models()
      .then((m) => alive && setChoices(m))
      .catch(() => alive && setChoices([]))
    return () => {
      alive = false
    }
  }, [models])
  const [pick, setPick] = useState<RoutePick | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!preview || team !== 'auto') return
    const t = setInterval(() => setTick((n) => n + 1), refreshMs)
    return () => clearInterval(t)
  }, [preview, team, refreshMs])
  useEffect(() => {
    if (!preview || team !== 'auto') return
    let alive = true
    const t = setTimeout(() => {
      preview(text)
        .then((p) => alive && setPick(p))
        .catch(() => alive && setPick(null))
    }, 250)
    return () => {
      alive = false
      clearTimeout(t)
    }
  }, [preview, team, text, tick])
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setErr('')
    try {
      const src = source.trim()
      const t = team === 'team.json' ? undefined : team // the app's default team file needs no name
      await onStart(text.trim(), { ...(src ? { source: src } : {}), ...(t ? { team: t } : {}), ...(model ? { model } : {}) })
    } catch (x) {
      setErr(errorText(x))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="kt-start" onSubmit={submit} aria-label="給 agent 團隊派需求">
      <div className="kt-scenarios" role="group" aria-label="需求示例">
        {SCENARIOS.map((s) => (
          <button key={s.label} type="button" className={`kt-scenario${text === s.text ? ' is-on' : ''}`} onClick={() => setText(s.text)} title={s.hint}>
            <b>{s.label}</b>
            <small>{s.hint}</small>
          </button>
        ))}
      </div>
      <label htmlFor="kt-req">交給 agent 團隊的需求</label>
      <p className="kt-dim kt-req-hint">寫一句話就行：協調器按需求組隊，團隊先把它整理成範圍、驗收標準和分工，你在關卡上核准後才往下做。</p>
      <textarea id="kt-req" value={text} rows={3} onChange={(e) => setText(e.target.value)} placeholder={SCENARIOS[0].text} />
      {preview && team === 'auto' && <TeamPick pick={pick} />}
      {choices.length > 0 && (
        <label className="kt-start-field kt-start-model">
          <span>模型（這次執行的全部角色都用它）</span>
          <select value={model} onChange={(e) => setModel(e.target.value)} title={choices.find((c) => c.id === model)?.description || '按團隊檔案裡寫的模型'}>
            <option value="">按團隊設定</option>
            {choices.map((c) => (
              <option key={c.id} value={c.id} title={c.description}>
                {modelLabel(c)}
              </option>
            ))}
          </select>
          {model && choices.find((c) => c.id === model)?.description && <small className="kt-dim">{choices.find((c) => c.id === model)?.description}</small>}
        </label>
      )}
      <details className="kt-start-more" open={team !== 'auto' || !!source}>
      <summary>進階選項</summary>
      <div className="kt-start-row">
        <label className="kt-start-field">
          <span>已有專案的程式碼目錄（修正 bug、接手已有產品時填；新專案不用填）</span>
          <input type="text" value={source} onChange={(e) => setSource(e.target.value)} placeholder="目錄的絕對路徑，例如 /Users/you/workplace/aidlc-team/runs/r1009abcd/wt/_run" />
        </label>
        <label className="kt-start-field is-narrow">
          <span>團隊</span>
          <select value={team} onChange={(e) => setTeam(e.target.value)}>
            {TEAM_CHOICES.filter((c) => preview || c.value !== 'auto').map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      </details>
      <div className="kt-start-actions">
        <button type="submit" className="kt-btn is-primary" disabled={busy}>
          {busy ? '正在派給團隊…' : '交給團隊'}
        </button>
        {onCancel && (
          <button type="button" className="kt-btn" onClick={onCancel}>
            取消
          </button>
        )}
        <span className="kt-dim">按 AI-DLC 的階段推進：需求和分工由你核准，交付前過公司檢查和獨立審查</span>
      </div>
      {err && (
        <p className="kt-error" role="alert">
          {err}
        </p>
      )}
    </form>
  )
}

export function StopConfirm({ run, onConfirm, onCancel }: { run: RunDetail; onConfirm: () => Promise<void>; onCancel: () => void }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const live = run.roles.filter((l) => LIVE.has(l.status) || l.status === 'queued').length
  const confirm = async () => {
    setBusy(true)
    setErr('')
    try {
      await onConfirm()
    } catch (x) {
      setErr(errorText(x))
      setBusy(false)
    }
  }
  return (
    <div className="kt-confirm" role="alertdialog" aria-labelledby="kt-stop-title" aria-describedby="kt-stop-desc">
      <strong id="kt-stop-title">停止「{run.title}」？</strong>
      <span id="kt-stop-desc">{live ? `執行中和排隊的 ${live} 個 agent 會被停掉，還沒開始工作的角色不再派出去。` : '還沒開始工作的角色不再派出去。'}</span>
      <span className="kt-confirm-actions">
        <button type="button" className="kt-btn is-danger is-solid" onClick={confirm} disabled={busy}>
          {busy ? '正在停止…' : '確認停止'}
        </button>
        <button type="button" className="kt-btn" onClick={onCancel} autoFocus>
          取消
        </button>
      </span>
      {err && (
        <p className="kt-error" role="alert">
          {err}
        </p>
      )}
    </div>
  )
}

/** 交付标签 as the person confirms them at the gate of the role that proposed them (they count on the CTO view). */
export type DeliveryPick = Pick<Delivery, 'name' | 'kind' | 'size' | 'line'>
const DELIVERY_KINDS: Delivery['kind'][] = ['新应用', '新功能', '修复']
const DELIVERY_KIND_LABEL: Record<Delivery['kind'], string> = { 新应用: '新應用程式', 新功能: '新功能', 修复: '修正' }
const DELIVERY_SIZES: Delivery['size'][] = ['小', '中', '大']
const DELIVERY_LINES: Delivery['line'][] = ['电商', '移动应用', '客户关系管理', '供应链', '内部系统']

const DELIVERY_LINE_LABEL: Record<Delivery['line'], string> = { 电商: '電商', 移动应用: '行動應用程式', 客户关系管理: '客戶關係管理', 供应链: '供應鏈', 内部系统: '內部系統' }

/** A person at a gate, inside the page (the desktop app has no window.prompt): approve with an optional note for
 * everyone after it, or send it back with what to change. *skips*: the optional members the proposal leaves out (they
 * sit the run out once approved). *overrule*: a review that still says 要改 with its rounds used up: approving it is
 * overruling the review (a reason is required), sending it back is one more round as the review says. */
/** The person's choice for each question of a gate, by question id (sent with 批准). */
export type GateAnswers = Record<string, { choice: string; text: string }>
/** 拦下的风险 sent with 退回: what the send-back keeps from going live, the amount in yuan (or none). */
export type GateRisk = { what: string; amount: number | null }

/** A gate: 批准 (with an answer for each question the role put to the person), 讨论 (it answers; the gate stays open),
 * or 退回. What was said in a 讨论 so far is shown in all three; at a writing role's gate, the stage's documents too. */
export function GateDialog({ label, who = '', decision, preset, presetRisk, split, skips, report, onReport, overrule = false, delivery, questions = [], talk = [], outputs = [], onConfirm, onCancel }: {
  label: string; who?: string; decision: GateDecision; preset?: string; presetRisk?: GateRisk | null; split?: { key: string; title: string; icon: string; assignment: string }[]
  skips?: { key: string; title: string; why: string }[]; report?: string; onReport?: () => void; overrule?: boolean; delivery?: Delivery
  questions?: GateQuestion[]; talk?: TalkLine[]; outputs?: { key: string; title: string; icon: string; onOpen: () => void }[]
  onConfirm: (note: string, delivery?: DeliveryPick, answers?: GateAnswers, risk?: GateRisk) => Promise<void>; onCancel: () => void
}) {
  const [note, setNote] = useState('')
  const [risk, setRisk] = useState({ what: '', wan: '' }) // 退回: what it keeps from going live, the amount in 万元
  const [pick, setPick] = useState<DeliveryPick | null>(delivery ? { name: delivery.name, kind: delivery.kind, size: delivery.size, line: delivery.line } : null)
  const [answers, setAnswers] = useState<GateAnswers>(() => Object.fromEntries(questions.map((q) => [q.id, { choice: q.recommend || q.options[0]?.key || '', text: '' }])))
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const approve = decision === 'approve'
  const discuss = decision === 'discuss'
  const asking = approve && questions.length > 0
  const back = !approve && !discuss
  const riskOut = (): GateRisk | undefined => {
    const what = risk.what.trim(), wan = Number(risk.wan)
    return back && (what || wan > 0) ? { what, amount: wan > 0 ? Math.round(wan * 1e4) : null } : undefined
  }
  const answer = (id: string, a: Partial<{ choice: string; text: string }>) => setAnswers((x) => ({ ...x, [id]: { ...x[id], ...a } }))
  const confirm = async () => {
    if (overrule && approve && !note.trim()) {
      setErr('審查還說要改：推翻它放行要寫理由')
      return
    }
    if (discuss && !note.trim()) {
      setErr('寫下你想問的或想商量的')
      return
    }
    if (!approve && !discuss && !overrule && !note.trim()) {
      setErr('退回要寫明改什麼')
      return
    }
    const blank = asking ? questions.find((q) => answers[q.id]?.choice === 'other' && !answers[q.id].text.trim()) : undefined
    if (blank) {
      setErr(`決定 ${blank.id} 選了「其他」：寫下你的決定`)
      return
    }
    setBusy(true)
    setErr('')
    try {
      const r = riskOut()
      await (asking ? onConfirm(note.trim(), pick ?? undefined, answers) : approve && pick ? onConfirm(note.trim(), pick) : r ? onConfirm(note.trim(), undefined, undefined, r) : onConfirm(note.trim()))
    } catch (x) {
      setErr(errorText(x))
      setBusy(false)
    }
  }
  const title = discuss ? `討論${label}` : overrule ? (approve ? `仍然核准${label}` : `退回${label}，再改一輪`) : approve ? `核准${label}` : `退回${label}`
  const lead = discuss
    ? `寫下你想問的或想商量的。${who || '它'}會回答，需要的話改自己的文件；關卡一直開著，討論完再核准或退回。`
    : overrule ? (approve ? '審查還說要改，退回的輪數用完了。核准就是你推翻審查結論放行：寫明理由，記在簽核單上，然後部署。' : '按審查意見再改一輪：沒寫退回給誰時，退回審查點名的成員；你寫的意見一起交給它們，和審查衝突時以你為準。改完審查再看一遍，然後回到這裡。')
      : report !== undefined ? (approve ? '核准後部署。你的意見會記在簽核單上。' : '寫明退回給誰、改什麼（「打回：frontend2」），改完審查會再看一遍，然後回到這裡。')
        : approve ? (asking ? '核准後，協調器按這份分工派下一階段開始工作。下面每件事選一個答案（預設是它的建議），你的決定和意見會交給後面的每個 agent。' : '核准後，協調器按這份分工派下一階段開始工作。有意見可以寫在這裡，會交給後面的每個 agent（可以不寫）。')
          : '寫下要改什麼，它會按你的意見重寫，再交給你核准。'
  return (
    <div className={`kt-confirm kt-gate-dialog${approve ? ' is-approve' : ''}${discuss ? ' is-discuss' : ''}`} role="dialog" aria-labelledby="kt-gate-title" data-testid="kt-gate-dialog">
      <strong id="kt-gate-title">{title}</strong>
      <span>{lead}</span>
      {outputs.length > 0 && (
        <p className="kt-gate-docs" data-testid="kt-gate-docs">
          <span className="kt-dim">這一階段的產出：</span>
          {outputs.map((o) => (
            <button key={o.key} type="button" className="kt-chip-link" onClick={o.onOpen}>
              <RoleIcon role={o.icon || o.key} size={13} /> {o.title} ↗
            </button>
          ))}
        </p>
      )}
      {asking && (
        <div className="kt-gate-questions" data-testid="kt-gate-questions">
          {questions.map((q) => {
            const a = answers[q.id] ?? { choice: '', text: '' }
            const differs = !!q.recommend && a.choice !== q.recommend
            return (
              <fieldset key={q.id} className="kt-gate-q" aria-label={`決定 ${q.id}`}>
                <legend>
                  <b>決定 {q.id}</b> {q.q}
                </legend>
                {q.options.map((o) => (
                  <label key={o.key} className={a.choice === o.key ? 'is-picked' : undefined}>
                    <input type="radio" name={`q-${q.id}`} checked={a.choice === o.key} onChange={() => answer(q.id, { choice: o.key })} />
                    <span>
                      {o.key}. {o.text}
                      {o.key === q.recommend && <em className="kt-gate-rec">建議</em>}
                    </span>
                  </label>
                ))}
                <label className={a.choice === 'other' ? 'is-picked' : undefined}>
                  <input type="radio" name={`q-${q.id}`} checked={a.choice === 'other'} onChange={() => answer(q.id, { choice: 'other' })} />
                  <span>其他</span>
                  {a.choice === 'other' && <input className="kt-gate-other" aria-label={`決定 ${q.id} 的其他答案`} value={a.text} maxLength={300} onChange={(e) => answer(q.id, { text: e.target.value })} placeholder="寫下你的決定" />}
                </label>
                {(q.why || differs) && (
                  <span className="kt-dim">
                    {q.why && `建議理由：${q.why}`}
                    {differs && <b className="kt-gate-differs">{q.why ? '；' : ''}與建議（{q.recommend}）不同</b>}
                  </span>
                )}
              </fieldset>
            )
          })}
        </div>
      )}
      {talk.length > 0 && (
        <ol className="kt-gate-talk" aria-label="討論記錄" data-testid="kt-gate-talk">
          {talk.map((t, i) => (
            <li key={i} className={t.who === 'person' ? 'is-person' : 'is-agent'}>
              <b>{t.who === 'person' ? '你' : who || '它'}</b>
              <div className="kt-gate-talk-text">{t.who === 'agent' ? <MarkdownRenderer content={t.text} /> : t.text}{t.changed ? <em className="kt-dim">（改了文件）</em> : null}</div>
            </li>
          ))}
        </ol>
      )}
      {report !== undefined && !discuss && (
        <div className="kt-gate-report">
          <b>{overrule ? '審查還說要改：' : '審查結論：'}</b>
          {report || '（沒有結論）'}
          {onReport && (
            <button type="button" className="kt-btn" onClick={onReport}>
              看完整審查報告
            </button>
          )}
        </div>
      )}
      {split && split.length > 0 && !discuss && (
        <ul className="kt-gate-split" aria-label="分工提案">
          {split.map((m) => (
            <li key={m.key}>
              <RoleIcon role={m.icon || m.key} size={14} /> <b>{m.title}</b> {m.assignment}
            </li>
          ))}
        </ul>
      )}
      {skips && skips.length > 0 && !discuss && (
        <ul className="kt-gate-split is-out" aria-label="這次不要的成員" data-testid="kt-gate-skips">
          {skips.map((m) => (
            <li key={m.key}>
              <RoleIcon role={m.key} size={14} /> <b>{m.title}</b> 這次不要：{m.why}
            </li>
          ))}
          <li className="kt-dim">核准後它們這次不參與，歸它們的檢查這次不跑；要它們就退回，寫明要誰。</li>
        </ul>
      )}
      {approve && pick && delivery && (
        <fieldset className="kt-gate-delivery" data-testid="kt-gate-delivery">
          <legend title="簽核放行後按這些標籤計入 CTO 檢視">交付標籤{delivery.why ? `（提議：${delivery.why}）` : ''}</legend>
          <input aria-label="交付名稱" value={pick.name} maxLength={20} onChange={(e) => setPick({ ...pick, name: e.target.value })} />
          <select aria-label="類型" value={pick.kind} onChange={(e) => setPick({ ...pick, kind: e.target.value as Delivery['kind'] })}>
            {DELIVERY_KINDS.map((k) => <option key={k} value={k}>{DELIVERY_KIND_LABEL[k]}</option>)}
          </select>
          <select aria-label="規模" value={pick.size} onChange={(e) => setPick({ ...pick, size: e.target.value as Delivery['size'] })}>
            {DELIVERY_SIZES.map((k) => <option key={k}>{k}</option>)}
          </select>
          <select aria-label="業務部門" value={pick.line} onChange={(e) => setPick({ ...pick, line: e.target.value as Delivery['line'] })}>
            {DELIVERY_LINES.map((k) => <option key={k} value={k}>{DELIVERY_LINE_LABEL[k]}</option>)}
          </select>
        </fieldset>
      )}
      {back && (
        <fieldset className="kt-gate-delivery kt-gate-risk" data-testid="kt-gate-risk">
          <legend title="計入 CTO 檢視的「更穩」和簽核單">攔下的風險（可選）</legend>
          <input aria-label="攔下的風險" className="kt-gate-what" value={risk.what} maxLength={60} onChange={(e) => setRisk({ ...risk, what: e.target.value })} placeholder="例如：價格保障退差超過審核線" />
          <label>
            金額 <input aria-label="金額（萬元）" className="kt-gate-amount" type="number" min={0} step={0.1} value={risk.wan} onChange={(e) => setRisk({ ...risk, wan: e.target.value })} placeholder="可不填" /> 萬元
          </label>
        </fieldset>
      )}
      <textarea className="kt-gate-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder={discuss ? '例如：第 2 題為什麼建議 B？改成 A 會有什麼影響？' : overrule && approve ? '例如：風險我擔，價格保障退差按 28 萬預留，活動結束後財務複核' : approve ? '例如：補充一條業務規則' : '例如：漏了一條驗收標準'} autoFocus aria-label={discuss ? '討論' : '意見'} />
      <span className="kt-confirm-actions">
        {preset && note !== preset && !discuss && (
          <button type="button" className="kt-btn" onClick={() => { setNote(preset); if (back && presetRisk) setRisk({ what: presetRisk.what, wan: presetRisk.amount != null ? String(presetRisk.amount / 1e4) : '' }) }} title={preset}>
            填入預設意見
          </button>
        )}
        <button type="button" className={`kt-btn is-solid${approve || discuss ? ' is-primary' : ' is-danger'}`} onClick={confirm} disabled={busy}>
          {busy ? '正在提交…' : discuss ? '發出' : overrule && approve ? '確認推翻並核准' : approve ? '確認核准' : '確認退回'}
        </button>
        <button type="button" className="kt-btn" onClick={onCancel}>
          取消
        </button>
      </span>
      {err && (
        <p className="kt-error" role="alert">
          {err}
        </p>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------------------------
// the empty state
// ---------------------------------------------------------------------------------------------

/** The AI-DLC 专家团队 (team/team-aidlc.json): AI-DLC 官方领域专家，按依赖从左到右；同一列的并行。 */
const TEAM_INTRO: Array<{ phase: string; title: string; roles: Array<Array<{ key: string; title: string; does: string }>> }> = [
  {
    phase: '1 構思 Ideation',
    title: '一句話需求 → 範圍清單',
    roles: [
      [
        { key: 'intent', title: '意圖', does: '為誰、為什麼、怎樣算成功' },
        { key: 'feasibility', title: '約束', does: '對照企業規範和上架要求' },
      ],
      [{ key: 'scope', title: '範圍', does: '交給人核准' }],
    ],
  },
  {
    phase: '2 啟動 Inception',
    title: '讀懂系統、定介面、分工，交給人核准',
    roles: [
      [{ key: 'architect', title: '架構師', does: '逆向工程、介面、誰改哪裡' }],
      [{ key: 'designer', title: '介面', does: '沿用現有風格' }],
      [{ key: 'pm', title: '需求', does: '可驗收的標準，彙整交給人核准' }],
    ],
  },
  {
    phase: '3 建置 Construction',
    title: '先寫檢查，再寫程式碼',
    roles: [
      [
        { key: 'compliance', title: '合規與安全', does: '規範 → 檢查，先紅' },
        { key: 'tester', title: '測試', does: '護欄：不許改壞' },
      ],
      [
        { key: 'backend', title: '後端', does: '' },
        { key: 'frontend', title: '網頁', does: '' },
        { key: 'mobile', title: '安卓', does: '' },
        { key: 'ops', title: '維運', does: '' },
      ],
    ],
  },
  { phase: '✓ 審查關卡', title: '獨立、只讀，要改就退回', roles: [[{ key: 'reviewer', title: '審查', does: '最多退回兩輪，然後交給人' }]] },
]

export function EmptyStart({ onStart, preview, models }: { onStart: StartFn; preview?: PreviewFn; models?: ModelsFn }) {
  return (
    <section className="kt-empty" data-testid="kt-empty" aria-label="還沒有執行">
      <div className="kt-empty-hero">
        <h2>做出來越來越便宜，好產品依然稀缺</h2>
        <p>
          AI 讓一個好想法幾天就能變成能展示的東西；但要交給整個公司用、要上架、要守住企業自己的規範，這一段才是難點。這支 agent 團隊從一句話需求開始，按 AWS AI-DLC 的流程走：構思、啟動、建置、審查關卡。協調器先按需求裡的關鍵字組隊（和 AI-DLC 選 scope 的規則一樣），每個角色都是 AI-DLC 定義的領域專家，在 Kiro Crew 上以獨立的工作階段或子 agent 執行，只帶自己需要的上下文；協調器是確定性的程式，按團隊設定排程、派工、合併、跑檢查、退回，不靠模型自覺。範圍由人核准，檢查由機器判定，交付由獨立審查放行。
        </p>
        <p className="kt-empty-punch">好產品不是一次生成出來的，是一道道關卡驗收出來的。</p>
      </div>
      <ol className="kt-team-intro is-phased" aria-label="團隊，按 AI-DLC 階段從左到右">
        {TEAM_INTRO.map((ph) => (
          <li key={ph.phase} className="kt-intro-phase">
            <div className="kt-intro-phase-head">
              <b>{ph.phase}</b>
              <span>{ph.title}</span>
            </div>
            <div className="kt-intro-phase-body">
              {ph.roles.map((stage, i) => (
                <div key={i} className="kt-intro-stage">
                  {stage.length > 1 && <span className="kt-intro-par">並行 ×{stage.length}</span>}
                  {stage.map((r) => (
                    <div key={r.key} className="kt-intro-role">
                      <RoleIcon role={r.key} size={26} className="kt-intro-emoji" />
                      <span className="kt-intro-name">
                        <b>{r.title}</b>
                        <small className="kt-intro-agent">agent</small>
                      </span>
                      <span className="kt-intro-does">{r.does}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </li>
        ))}
      </ol>
      <StartForm onStart={onStart} preview={preview} models={models} />
    </section>
  )
}

// ---------------------------------------------------------------------------------------------
// AI-DLC's 14 official experts
// ---------------------------------------------------------------------------------------------

const EXPERT_STATE = {
  busy: { label: '工作中', hint: '它的 agent 正在工作' },
  used: { label: '已呼叫', hint: '協調器已經派它幹過活' },
  team: { label: '待命', hint: '這支團隊有它的任務，還沒輪到' },
  none: { label: '不參與', hint: '這支團隊沒有它的任務，這次不會被啟用' },
  absent: { label: '尚未加入團隊', hint: '這支團隊要它，但 app 裡還沒有這個 agent：重跑 setup.sh 註冊（沒註冊時這個角色等著）' },
} as const

/** All 14 experts AWS AI-DLC defines, in four states: at work, called, on the team but not its turn yet, or not on
 * this team at all (greyed, shown anyway: the orchestrator picked a team without it). */
export function ExpertStrip({ run }: { run: RunDetail }) {
  const { team, used, busy } = aidlcUse(run.roles)
  const experts = expertsOf(run.roles)
  const custom = experts.filter((a) => a.custom).length
  const members = run.crew_members ? new Set(run.crew_members) : null
  const of = (key: string) => run.roles.filter((l) => l.status !== 'skipped' && l.aidlc_agent.split(',').map((x) => x.trim()).includes(key))
  // an agent the app registered that no role here calls on: shown too, as on the team with nothing to do
  // (a company's own copy of an official expert, like luming-architect-agent, is that expert: not an extra)
  const extra = (run.crew_members ?? []).filter((m) => !experts.some((a) => a.key === m) && !officialOf(m) && !run.roles.some((l) => l.member === m))
  return (
    <section className="kt-experts" aria-label="AI-DLC 官方 14 位專家" data-testid="kt-experts">
      <span className="kt-experts-title">
        AI-DLC 官方 14 位專家{custom + extra.length ? ` + 自訂 ${custom + extra.length} 位` : ''} · 這次用 {team.size} 位
      </span>
      <ul className="kt-experts-list">
        {experts.map((a) => {
          const lanes = of(a.key)
          // a role whose agent the app has not registered (not added yet): it waits until it is
          const absent = members !== null && lanes.some((l) => l.member && !members.has(l.member))
          const state = busy.has(a.key) ? 'busy' : used.has(a.key) ? 'used' : team.has(a.key) ? (absent ? 'absent' : 'team') : 'none'
          const n = lanes.length
          const who = lanes.map((l) => l.title).join('、')
          return (
            <li key={a.key} className={`kt-expert is-${state}${a.custom ? ' is-custom' : ''}`} data-state={state} title={`${a.name}（${a.key}）：${EXPERT_STATE[state].hint}${who ? `；這次是 ${who}` : ''}`}>
              <b>
                {a.name}
                {n > 1 ? ` ×${n}` : ''}
              </b>
              <small>{a.custom && state === 'none' ? '自訂' : EXPERT_STATE[state].label}</small>
            </li>
          )
        })}
        {extra.map((m) => (
          <li key={m} className="kt-expert is-none is-custom is-joined" data-state="joined" title={`${m}：已加入團隊（app 裡有這個 agent），這次的需求沒有它的任務`}>
            <b>{m.replace(/-agent$/, '')}</b>
            <small>已加入團隊</small>
          </li>
        ))}
      </ul>
    </section>
  )
}
