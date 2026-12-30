# aidlc-team：Kiro Crew 應用程式

應用程式會把一句需求交給由團隊檔定義的代理人團隊執行。每個角色各有一個 Kiro Crew 聊天工作階段，使用應用程式隨附的代理人（在 `agents/` 下，列於 `app.json`），並在自己的 Git 工作樹和分支作業。應用程式依相依性派工、合併成果、自行執行檢查，把失敗的檢查退回負責角色，在人員審核關卡暫停，最後部署到本機。即時看板會呈現這些進度。完成後可重播流程及簽核。

頁面有三個檢視，共用應用程式上方的工具列：**CTO 檢視**（所有交付）、**交付詳情**（單次交付），以及**團隊看板**（團隊如何交付）。

<a id="how-a-run-goes"></a>
## 執行流程

| 步驟 | 動作 | 程式位置 |
| --- | --- | --- |
| 1 需求 | 依需求字詞選擇團隊。設有 `scope` 且未設 `"routable": false` 的團隊檔，只要 `keywords` 有一個字詞出現就算符合。由 `priority` 最低者執行，若無符合的團隊，則使用 `fallback` 團隊。可在啟動表單從 Kiro Crew 提供的模型（`GET /models`）選擇本次模型，所有角色都會使用它，包括有自訂 `model` 的角色。一次只能執行一項交付。 | `routing.route`、`service.create_run`、`service.models` |
| 2 團隊 | 驗證團隊檔，包括相依順序、鍵、關卡及應用程式內的路徑。讀取任務範本、適用的公司標準、團隊名冊及知識來源。若選用角色的代理人未註冊，就略過這個角色。 | `team.check_team`、`standards.py`、`team.leave_out_unhired` |
| 3 版本庫 | `~/workplace/aidlc-team/runs/<run>/repo` 從團隊的 `starter`、`source` 或 `demo/target-template` 起始。需求寫進 README，再套用 `spec_pack`，包含其 `tests/enterprise/` 檢查。 | `team._setup`、`gitwork.create_repo` |
| 4 更新 | 每 2 秒輪詢工作階段，將每項進行中的交付推進一步。 | `service.pulse`、`team.TeamRun.tick` |
| 5 開始 | 角色所需的工作都已合併，且相關人員審核關卡已通過後，角色即可開始。部署角色須等所有檢查通過；唯讀的審查者須等上游所有寫入角色完成。寫入角色會取得 `team/<run>/<role>` 分支的 `wt/<role>` 工作樹。 | `team._ready`、`team._start` |
| 6 任務 | 將角色、分支、可寫入路徑、上游成果、適用的標準、角色的 `brief`、核准的分工，以及人員在關卡的留言與決定填入任務範本。修正時沿用原角色的工作階段。 | `team._work_task`、`team._launch` |
| 7 合併 | 代角色提交可寫入範圍內尚未提交的變更，並記錄範圍外的違規。將分支合入執行分支。若有衝突就退回原角色。若接著有人員審核關卡，就暫停執行。 | `team._integrate`、`gitwork.merge` |
| 8 檢查 | 應用程式在執行分支逐檔執行 `node --test`，依 `test_owners` 將失敗的檢查分派給角色。 | `checks.run_tests`、`team._test_and_bounce` |
| 9 審查 | 唯讀的審查者回覆 `DONE: 可以交付` 或 `DONE: 要改：…`。需要修正時，列出應退回的角色。 | `team._review_done` |
| 10 關卡 | 核准後，後續角色會收到留言和逐題決定，內容也會寫進執行分支的 `docs/aidlc/decisions.md`。討論時，角色在原工作階段回答，並可在關卡開啟期間修改文件。退回時，角色根據留言重新作業，人員可記下因此避免上線的風險（執行紀錄 `risks` 中的 `{what, amount}`，金額以人民幣元計）。 | `team.TeamRun.gate` |
| 11 部署 | 部署角色寫入 `deploy/local.json`（連接埠、健康檢查路徑）。應用程式以 `HOST=127.0.0.1` 啟動網站並等待健康檢查。若透過 `lsof` 發現網站監聽範圍超出本機回送位址，就停止網站。 | `service._deploy`、`site.Site` |
| 12 結束 | 所有角色皆已合併時標為 `done`，有角色失敗時標為 `failed`。只有已交付的執行可以簽核。簽核會將執行分支合併到該版本庫的 `main`。 | `team._settle`、`service.signoff` |

<a id="code-map"></a>
## 程式碼位置

| 路徑 | 內容 |
| --- | --- |
| `app.json` | Kiro Crew 應用程式的資訊清單，團隊代理人列在 `agents` 下 |
| `backend/` | 協調器，包括 `team/team.py`（單次執行的狀態機和任務）、`team/service.py`（所有執行、更新、關卡、簽核、部署）、`team/routing.py`、`team/standards.py`、`team/checks.py`、`team/gitwork.py`、`team/sessions.py`、`team/board.py`、`team/cto.py` |
| `ui/src/` | 頁面，包括 `main.tsx`、`AppBar.tsx`、`board/`（團隊看板）、`cto/`（CTO 檢視和交付詳情） |
| `ui/preview/` | 使用測試資料的預覽頁面，無需 Kiro Crew |
| `team/` | 團隊檔 `team*.json`、名冊及任務範本 |
| `starters/` | 範例起始專案，包括 `mall`（商城促銷）和 `web`（內部網頁） |
| `packs/` | `tests/enterprise/` 中的公司檢查、`_reference/` 中用來測試檢查本身的參考實作，以及 `taoyuan/standards.json` 標準索引 |
| `cto/history.json` | CTO 檢視的模擬歷史，由 `scripts/cto_history.py` 產生 |
| `demo/target-template/` | 內建團隊（`team/team.json`）的起始專案 |
| `scripts/dev-install.sh` | 將團隊代理人建置到 `agents/`，然後在本機 Kiro Crew 安裝或更新應用程式 |
| `tests/` | 後端測試，使用模擬的工作階段管理員和實際的 git、node |

<a id="team-file-keys"></a>
## 團隊檔的鍵

團隊層級：

| 鍵 | 用途 |
| --- | --- |
| `roles` | 角色清單；角色排在其相依角色之後 |
| `scope`、`keywords`、`priority`、`fallback`、`routable` | 依需求字詞選擇團隊 |
| `starter` / `source` / `needs_source` | 從專案範本開始 / 修改既有專案 / 必須提供專案資料夾 |
| `spec_pack` | 套用到執行版本庫的套件，包含公司檢查 |
| `standards`、`standards_always` | 公司標準索引、固定適用的標準 |
| `knowledge` `{source, data_dir}` | Kiro Crew 知識來源名稱、資料檔位置 |
| `roster`、`workspace` | 看板上的公司團隊。設有 `workspace` 時，角色會指定代理人（`member`）並等待它們。 |
| `task_template` | `team/` 中的任務範本 |
| `test_command`、`test_timeout_s`、`test_owners` | 測試牆顯示的命令、各測試檔的逾時值、檢查失敗時的負責人（glob 模式） |
| `delivery_defaults` | 交付標籤的預設值（種類、規模、業務線） |
| `defaults` | `model`、`max_fix_rounds`（2）、`max_review_rounds`（0）、`gate_discuss`（關閉）、`max_discuss_rounds`（5） |

角色層級：

| 鍵 | 用途 |
| --- | --- |
| `key`、`title`、`icon`、`phase`、`stage` | 在看板上的名稱及位置（`phase` 為 AI-DLC 階段） |
| `member`、`aidlc_agent` | 工作階段使用的代理人（`agents/` 其中之一），以及它代表的 AI-DLC 專家 |
| `depends_on`、`writable`、`outputs` | 等待哪些角色、可寫入的路徑（`!` 排除）、交給下游的成果 |
| `brief`、`mission`、`assignment` | 任務，以及看板顯示正在做的事 |
| `gate: "human"`、`gate_label`、`plan` | 角色完成後的人員審核關卡、按鈕標籤、分工檔 |
| `gate_preset`、`gate_revise_preset`、`gate_revise_risk` | 關卡對話框可預填的核准留言、退回留言和退回風險 |
| `questions` | 執行分支上的檔案，內含由人員在關卡決定的問題：`{"questions": [{id, q, options: [{key, text}], recommend, why}]}` |
| `delivery` | 執行分支上的檔案，內含建議交付標籤 |
| `optional` | 若代理人未註冊，或核准的分工未包含此角色，執行時就略過 |
| `deploy` `{mode: local, port, health}` | 部署到本機 |
| `model` | 角色自己的模型。啟動表單選定的模型會在本次執行覆寫它。 |

<a id="test"></a>
## 測試

```bash
python3 -m pytest -q                 # backend tests: Python 3.10+ and pytest
(cd ui && npm ci && npm run check)   # UI: type check, component tests, build
```

如果機器負載高，又平行執行測試檔，有兩項受計時影響的介面測試可能逾時。可使用 `npx vitest run --no-file-parallelism` 逐檔執行。
