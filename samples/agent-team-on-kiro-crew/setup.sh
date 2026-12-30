#!/usr/bin/env bash
# Install the sample into the Kiro Crew running on this Mac: bash setup.sh
#
#   bash setup.sh                               # asks once whether the app may auto-approve the sessions it opens
#   bash setup.sh --consent-session-approval    # the same, answering yes without asking
#
# Safe to re-run: what exists already is kept, the app is updated in place. What this script creates is recorded in
# .install-state.json, and cleanup.sh removes only that. Keep this folder where it is after setup: Kiro Crew installs
# the app from it.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd -P)"
source "$ROOT/scripts/lib.sh"
CONSENT=""
for a in "$@"; do
  case "$a" in
    --consent-session-approval) CONSENT="--consent-session-approval" ;;
    *) echo "未知選項： $a" >&2; exit 2 ;;
  esac
done

step 1/4 "安裝前準備"
[ "$(uname -s)" = Darwin ] && ok "macOS $(sw_vers -productVersion) ($(uname -m))" || { bad "此範例須在 macOS 上執行"; exit 1; }
command -v git >/dev/null && [ -x "$PY" ] && ok "git 和 python3" || { bad "缺少 git 或 python3，請執行 xcode-select --install"; exit 1; }
node_ok && ok "Node $("$NODE_DIR/node" -v)" || { bad "請從 https://nodejs.org 安裝 Node 22 以上版本"; exit 1; }
export PATH="$NODE_DIR:$PATH"
crew_up || { bad "Kiro Crew 尚未啟動。請開啟並登入，再執行 setup.sh"; exit 1; }
v="$("$KC" GET /api/version | "$PY" -c 'import json,sys; print(json.load(sys.stdin).get("version",""))' 2>/dev/null || true)"
crew_new_enough "${v:-0}" && ok "Kiro Crew $v" || { bad "Kiro Crew ${v:-?}: 這個版本的範例需要 Kiro Crew 0.16 以上。請先更新，再執行 setup.sh"; exit 1; }
# The app's agents take the AI-DLC experts' names. An agent file of the same name (an install of this sample on
# Kiro Crew 0.8 or 0.9 wrote them) would make the name ambiguous, and Kiro Crew would run neither.
clash=()
for m in "${MEMBERS[@]}"; do [ -e "$HOME/.kiro/agents/$m.json" ] && clash+=("$m"); done
if [ ${#clash[@]} -gt 0 ]; then
  bad "~/.kiro/agents/ 內已有與團隊同名的代理檔案： ${clash[*]}"
  echo "     請將這些檔案移出 ~/.kiro/agents/，或執行原安裝目錄內的 cleanup.sh，再執行 setup.sh。"
  exit 1
fi

step 2/4 "建置應用程式與代理團隊並安裝到 Kiro Crew"
echo "  這會將 aidlc-team 加入 Kiro Crew 的信任清單，允許執行此應用程式。"
echo "  應用程式內附 15 個代理，Kiro Crew 會在啟用時註冊它們。"
installed() { "$KC" GET /api/apps/aidlc-team | "$PY" -c 'import json,sys; d=json.load(sys.stdin); sys.exit(0 if isinstance(d, dict) and d.get("name") else 1)' 2>/dev/null; }
installed || "$PY" "$ROOT/scripts/state.py" add created app
if [ -z "$CONSENT" ]; then
  echo "  團隊的每個角色都是由此應用程式開啟的 Kiro Crew 聊天工作階段。為了讓團隊獨立工作，"
  echo "  應用程式會讓${B}它自行開啟的工作階段${N}自動核准工具呼叫（編輯檔案及執行 Shell 指令）。"
  echo "  其他 Kiro Crew 工作階段維持原設定。若不允許，每次工具呼叫都會等待你"
  echo "  在 Kiro Crew 核准。同意前請先閱讀 README.md 的安全措施（Guardrails）。"
  ask "允許嗎？輸入 y 並按 Return（只按 Return 表示不允許）：" && CONSENT="--consent-session-approval"
fi
out="$(cd "$ROOT/app" && NODE_BIN="$NODE_DIR" scripts/dev-install.sh --no-test $CONSENT 2>&1)" || true
echo "$out" | tail -4 | sed 's/^/     /'
if echo "$out" | grep -q '"started": true'; then ok "安裝完成：Kiro Crew 側欄 -> Apps -> AI-DLC 多 Agent 團隊"; else
  bad "應用程式尚未執行"
  echo "$out" | grep -q -e app_execution_denied -e trust_setting_overlay_owned && \
    echo "     Kiro Crew 只執行已信任的第三方應用程式。請在設定中將 aidlc-team 加入信任清單，再執行 setup.sh。"
  [ -z "$CONSENT" ] && echo "     尚未同意時，請手動啟用：Kiro Crew 側欄 -> Apps -> AI-DLC 多 Agent 團隊 -> Enable。"
  exit 1
fi

step 3/4 "範例：知識庫與資料"
bash "$ROOT/scripts/install-example.sh" 2>&1 | sed 's/^/     /'
ok "範例已安裝"

step 4/4 "等待知識庫建立索引（約 5 分鐘）"
want="$(find "$COMPANY_HOME/knowledge" -type f ! -name .DS_Store | wc -l | tr -d ' ')"
for i in $(seq 1 60); do
  set -- $(kb_state "$KNOWLEDGE")
  # Kiro Crew counts files as it finds them: wait until it has at least as many as the folder holds
  if [ "$1" = synced ] && [ "$2" -ge "$want" ] && [ "$2" = "$3" ]; then ok "知識來源 $KNOWLEDGE：已為 $2 份文件建立索引"; break; fi
  [ "$i" = 60 ] && { warn "仍在建立索引（$1，$2／$want）。首次執行前，請在 Knowledge -> Sources 確認已同步"; break; }
  printf "     正在建立索引（%s，%s／%s）…\r" "$1" "$2" "$want"; sleep 10
done

echo
echo "${B}完成。${N}開啟 Kiro Crew -> Apps -> AI-DLC 多 Agent 團隊 -> 團隊看板，按「新需求」開始執行（請參閱 README.md）。"
