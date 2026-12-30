#!/usr/bin/env bash
# Remove what setup.sh created: bash cleanup.sh
#
#   bash cleanup.sh             # lists what it will remove, then asks you to type "remove"
#   bash cleanup.sh --dry-run   # lists it and stops
#
# It removes only what .install-state.json records as created by setup.sh in this folder, and puts back the agent
# templates setup.sh replaced. Members, templates, a workspace or a knowledge source that existed before setup are
# left alone. It does not touch this folder, Kiro Crew itself or its other settings.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd -P)"
source "$ROOT/scripts/lib.sh"
state() { "$PY" "$ROOT/scripts/state.py" "$@"; }
DRY=0
[ "${1:-}" = --dry-run ] && DRY=1
APP_DATA="$HOME/.kiro/crew/apps/aidlc-team"   # the installed app and its data: runs, events, sign-offs
RUNS="$HOME/workplace/aidlc-team"             # the git repositories and worktrees of every run
BACKUP="$HOME/.kiro/agents/.aidlc-team-sample-backup"
created() { state has created "$1"; }
members=($(state list members)); templates=($(state list templates)); backed_up=($(state list backed_up))

echo "${B}將移除 setup.sh 在此處建立的項目：${N}"
if created app; then
  echo "  - 應用程式 aidlc-team（並停止其部署的網站）、它開啟的工作階段與資料（$APP_DATA）"
  echo "    以及執行使用的儲存庫（$RUNS）"
fi
[ ${#members[@]} -gt 0 ] && echo "  - ${#members[@]} 個 Kiro Crew 成員： ${members[*]:-}"
created workspace && echo "  - Kiro Crew 工作區 $WORKSPACE"
created knowledge && echo "  - Kiro Crew 知識來源 $KNOWLEDGE"
[ ${#templates[@]} -gt 0 ] && echo "  - ${#templates[@]} 個代理範本，位於 ~/.kiro/agents/"
[ ${#backed_up[@]} -gt 0 ] && echo "  - 並還原 ${#backed_up[@]} 個曾被取代的代理範本： ${backed_up[*]:-}"
created company_home && echo "  - $COMPANY_HOME"
if [ ! -s "$ROOT/.install-state.json" ]; then echo "  這個資料夾沒有 setup.sh 的安裝紀錄。"; exit 0; fi
[ "$DRY" = 1 ] && { echo "（預覽模式：未移除任何項目）"; exit 0; }
read -r -p "  輸入 remove 並按 Return 繼續（輸入其他內容會取消）： " a
[ "$a" = remove ] || { echo "  未移除任何項目。"; exit 0; }

step 1/2 "Kiro Crew"
if crew_up; then
  if created app; then
    "$KC" POST /api/apps/aidlc-team/sessions/cleanup '{}' >/dev/null 2>&1 || true
    "$KC" POST /api/apps/aidlc-team/disable '{}' >/dev/null 2>&1 || true   # stops the site the app deployed
    out="$("$KC" POST /api/apps/aidlc-team/uninstall '{}' 2>/dev/null || true)"   # its agents go with it
    case "$out" in *rror*) warn "應用程式未解除安裝，請前往 Kiro Crew -> Apps 移除 (${out:0:80})" ;; *) ok "已移除應用程式" ;; esac
  fi
  n=0
  for m in ${members[@]+"${members[@]}"}; do
    member_present "$m" 2>/dev/null && "$KC" DELETE "/api/agents/$m" >/dev/null 2>&1 && n=$((n + 1))
  done
  [ ${#members[@]} -gt 0 ] && ok "已移除 $n 個成員"
  if created knowledge; then
    sid="$("$KC" GET /api/knowledge/sources | "$PY" -c 'import json,sys; d=json.load(sys.stdin); rows=d.get("sources",d) if isinstance(d,dict) else d; print(next((r["id"] for r in rows if r.get("name")==sys.argv[1]), ""))' "$KNOWLEDGE" 2>/dev/null || true)"
    if [ -n "$sid" ]; then "$KC" DELETE "/api/knowledge/sources/$sid" >/dev/null 2>&1 && ok "已移除知識來源" || warn "請前往 Kiro Crew -> Knowledge -> Sources 移除知識來源 $KNOWLEDGE"; fi
  fi
  if created workspace; then
    out="$("$KC" DELETE "/api/workspaces/$WORKSPACE" 2>/dev/null || true)"
    case "$out" in *rror*) warn "工作區 $WORKSPACE 未移除 (${out:0:80})" ;; *) ok "已移除工作區" ;; esac
  fi
else
  warn "Kiro Crew 尚未啟動。請先開啟，再執行 cleanup.sh 移除應用程式、成員、知識來源與工作區"
  exit 1
fi

step 2/2 "檔案"
for t in ${templates[@]+"${templates[@]}"}; do rm -f "$HOME/.kiro/agents/$t.json" "$HOME/.kiro/agents/$t.lock"; done
for t in ${backed_up[@]+"${backed_up[@]}"}; do [ -f "$BACKUP/$t.json" ] && mv -f "$BACKUP/$t.json" "$HOME/.kiro/agents/$t.json"; done
rmdir "$BACKUP" 2>/dev/null || true
created company_home && rm -rf "$COMPANY_HOME"
created app && rm -rf "$RUNS" "$APP_DATA"
rm -f "${TMPDIR:-/tmp}/kc-cookies-${KC_PORT:-5476}.jar" "$ROOT/.install-state.json"
ok "已移除"
echo
echo "${B}完成。${N}如需重新安裝，請執行 bash setup.sh"
