# Kiro Crew 上的 AI-DLC 代理人團隊

> 這是[上游專案](https://github.com/aws-samples/sample-ai-for-software-engineering-on-aws)中 AI-DLC 代理人團隊範例的台灣繁體中文版。

<a id="scenario"></a>
## 使用情境

開發人員提出一項需求，希望交付成果能通過測試、審查並完成部署。他們只要在自己的 Mac 上交給 AI-DLC 專家代理人團隊一句話，團隊就會依照 [AI-DLC](https://github.com/awslabs/aidlc-workflows) 的各階段執行。開發人員在審核關卡作決定，最後簽核上線。

即時看板上，每張卡片代表一個代理人。各角色在自己的分支上平行工作。測試牆會顯示公司檢查如何從失敗轉為通過。人員在兩道關卡核准，最後可以開啟團隊完成的網站。

這是[三個層級](../../README.md#three-levels)中的第 2 級：一人帶領一支代理人團隊。若要在自有 AWS 帳戶內，由管理員管控的機器上執行同類團隊，請參考 [Kiro Crew 上的可信任代理人團隊](../trusted-agent-team-on-kiro-crew/)。第 3 級介紹組織如何將多支團隊當成生產線運作，請參考 [Kiro Crew 上的軟體工廠](../software-factory-on-kiro-crew/)。

<a id="why-it-helps"></a>
## 為什麼有幫助

以下為 2026 年 10 月的個別交付實測，取自應用程式保留的執行紀錄 `run.json` 和 `events.jsonl`（[詳細資料](#so-what-one-person-one-team-one-delivery)）：

- **交付加快。** 8 個代理人開發促銷功能，兩次分別花 13 和 20 分鐘從需求走到部署。其中分別有 6 和 11 分鐘花在兩道人員審核關卡。
- **守住品質。** 人員核准上線前，40 項檢查全數通過。其中 28 項由公司提供，代理人無權修改。失敗的檢查會自動退回負責人。
- **成本可追蹤。** 每次交付花費 34 至 51 點，可按代理人查看。13 個代理人製作一個新的內部網頁，共花 67 分鐘，26 項檢查全數通過。

Kiro Crew 應用程式依 AI-DLC 各階段推進，由人員在關卡作決定。每個角色由隨應用程式提供的 14 個 AI-DLC 專家代理人之一擔任，各角色平行作業。公司標準保存在知識庫和代理人無法修改的檢查中。[運作方式](#how-ai-dlc-a-knowledge-base-and-a-team-of-agents)

<a id="aws-services"></a>
## AWS 服務

| 服務 | 用途 | 必要性 |
| --- | --- | --- |
| [Kiro Crew](https://kiro.dev/docs/crew/) | 執行應用程式、代理人團隊的工作階段，以及供代理人查詢的知識庫 | 必要 |
| [Kiro 企業管理](https://kiro.dev/blog/enterprise-management/) | 設定團隊可用的模型、MCP 伺服器、工具與支出額度 | 選用 |

團隊將成果部署在你的 Mac 上，因此範例不會建立 AWS 資源。代理人的工作階段會花費 Kiro 點數。

<a id="quick-start"></a>
## 快速開始

你需要一台 Mac、已開啟並登入且有點數的 [Kiro Crew](https://kiro.dev/docs/crew/) 0.16 或更新版本，以及 Node.js 22 或更新版本。

**1. 安裝**（約 10 分鐘）

下列指令使用上游版本。若你已下載此繁體中文分支，請進入該分支的範例資料夾，再執行第三行。

```bash
git clone https://github.com/aws-samples/sample-ai-for-software-engineering-on-aws.git
cd sample-ai-for-software-engineering-on-aws/samples/agent-team-on-kiro-crew
bash setup.sh
```

安裝會詢問一次，是否允許應用程式自動核准它開啟的工作階段。輸入 `y`，團隊就能自行作業。請選用未存放正式環境憑證的機器（[原因](#guardrails)）。

**2. 執行一次交付**（15 至 20 分鐘）

1. 在 Kiro Crew 開啟 **Apps → AI-DLC 多 Agent 團隊**，切到**團隊看板**。
2. 按一下**新需求**。輸入框已有一份促銷需求，按**交給團隊**即可開始。
3. 到審核關卡時，按 **✓ 核准**。團隊停在需求和上線兩道關卡。
4. 交付完成後，從**查看成果 → 開啟網站**查看團隊做的網站，再按**簽核放行**。

**3. 移除。** `bash cleanup.sh` 只會移除安裝時建立的項目。

每次執行會花費 Kiro Crew 點數。實測每次交付為 34 至 51 點。範例尚在開發初期，不會建立 AWS 資源。

![交付中的團隊看板：左側依 AI-DLC 階段排列角色，卡片顯示任務、結果、檢查和點數，右側測試牆顯示尚未通過的公司檢查](docs/images/team-board.jpg)

*團隊看板上的每張卡片代表一個代理人，右側測試牆顯示公司的檢查。截圖使用上游介面。*

延伸閱讀：

- [一個人、一支團隊、一次交付](#so-what-one-person-one-team-one-delivery)
- [運作方式：AI-DLC、知識庫和代理人團隊](#how-ai-dlc-a-knowledge-base-and-a-team-of-agents)
- [為什麼用 Kiro Crew](#why-kiro-crew)
- [用 Crew Bot 帶領一支團隊](#a-crew-bot-for-one-persons-team)
- [安裝與執行詳解](#install-and-run-in-detail) · [安全措施](#guardrails) · [套用到自己的團隊](#use-it-with-your-own-team) · [範例內容](#the-example) · [目錄結構](#layout) · [開發與測試](#develop-and-test) · [已知限制](#known-limitations)

<a id="so-what-one-person-one-team-one-delivery"></a>
## 一個人、一支團隊、一次交付

一項需求從提出到交付給使用者，多數時間花在寫程式以外的事：釐清需求、等人作決定、處理測試或審查退回的工作、等上線核准，以及手動檢查公司的規範。這個範例把這些環節之間的工作交給代理人團隊，由人員負責作決定。

<a id="what-one-delivery-takes-measured"></a>
### 單次交付實測

以下是 2026 年 10 月實測，取自應用程式每次執行保留的 `run.json` 與 `events.jsonl`。

| 次數 | 團隊 | 需求到部署 | 等人決定 | 點數 | 上線前通過檢查 | 上線前退回 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 促銷功能，8 個代理人 | 13 分鐘 | 兩道關卡共 6 分鐘 | 34 | 40/40（公司提供 28 項） | 1 次。審查人員通過程式碼，但發現促銷計畫未通過上線前檢查（價保退款超過核准上限），人員在上線關卡退回。 |
| 2 | 促銷功能，8 個代理人 | 20 分鐘 | 兩道關卡共 11 分鐘 | 36 | 40/40（公司提供 28 項） | 3 次。檢查將兩項失敗的驗收測試退回給各自的開發人員，另一項寫錯的測試退回給測試人員。 |
| 3 | 新內部網頁，13 個代理人 | 67 分鐘 | 兩道關卡共 27 分鐘 | 48 | 26/26（公司提供 8 項） | 檢查退回 1 次。 |
| 4 | 新內部網頁，13 個代理人 | —（一個關卡等了一晚） | — | 51 | 26/26（公司提供 8 項） | 檢查退回 3 次，關卡討論 2 輪。 |

2026 年 12 月用 Kiro Crew 0.16.1 重測，由指令碼在每道關卡開啟後約一分鐘內核准。8 個代理人從需求到部署促銷功能共花 7 分 32 秒，花費 19.5 點，42 項檢查全數通過。

- **速度。** 促銷功能的 8 個代理人共花約 7 至 10 分鐘，其餘在等人員於關卡作決定。交付時間主要取決於人員作決定的速度。
- **品質。** 變更通過公司的檢查後，才會進入人員審核的上線關卡。第 2 次執行時，第一版合併的工作通過 28 項公司檢查中的 5 項；失敗的檢查自動退回給負責人，直到 40 項檢查全數通過。接著由唯讀的審查者讀完全部差異。第 1 次的審查者通過程式碼，但指出促銷計畫未通過上線前檢查。人員在上線關卡退回，團隊修正計畫後才上線。
- **成本。** 每次交付花費 34 至 51 點，可按代理人查看。

![一次交付的細節：需求到簽核共 17 分鐘，代理人作業 8 分鐘，等候 3 道關卡共 9 分鐘，花費 34.2 點，37 項檢查全數通過。價值流程圖顯示各階段、關卡和退回紀錄](docs/images/delivery-detail.jpg)

*這次交付從需求到簽核共 17 分鐘。代理人工作 8 分鐘，等人員通過 3 道關卡共 9 分鐘。8 個代理人共花 34.2 點。37 項檢查全數通過，其中 28 項由公司提供。人員退回一次。點選價值流程圖上的任何一段，就能開啟當時的團隊看板。*

<a id="how-ai-dlc-a-knowledge-base-and-a-team-of-agents"></a>
## 運作方式：AI-DLC、知識庫和代理人團隊

輸入一句需求後，協調器組成一支 [AI-DLC](https://github.com/awslabs/aidlc-workflows) 專家代理人團隊。每個角色各用一個 [Kiro Crew](https://kiro.dev/docs/crew/) 工作階段，各自在 Git 分支上平行作業，並查閱 Kiro Crew 知識庫裡的公司標準。公司的檢查決定成果能否通過，失敗就退回給負責角色。獨立的審查者讀過差異，由人員在關卡作決定。成果部署到你的機器，由交付負責人簽核。全程都可在看板上即時查看。

<a id="ai-dlc-phases-and-human-gates"></a>
### AI-DLC 階段和人員審核關卡

[AI-DLC](https://github.com/awslabs/aidlc-workflows)（AI 驅動開發生命週期）是 AWS 公開的軟體開發方法。AI 執行工作，人員在指定關卡核准。AI-DLC 2.0 將交付分成 5 個階段、33 個步驟，從初始化，經過構思、啟動和建置，到營運為止。各階段之間有人員審核關卡。它定義了 14 個代理人（11 位領域專家、2 位審查者和 1 位可依情況調整流程的組合者），負責帶領或協助各個步驟。

此範例的協調器遵循這些階段，並使用專家定義作為代理人提示詞。AI-DLC 專家團隊的執行方式如下：

1. **組成團隊。** 依需求裡的字詞選擇團隊檔，做法就像 AI-DLC 的組合者決定範圍。預覽會顯示參與角色、適用的公司標準，以及知識庫是否就緒。
2. **構思（步驟 1.1 至 1.4）。** 整理目的和公司規則帶來的限制，並在範圍中列出需要人員決定的問題。**範圍關卡**會讓人員逐題作答（預設選項是角色提出的建議）、與角色討論、核准或退回。
3. **啟動（步驟 2.3 至 2.8）。** 規劃架構、介面契約、分工、頁面設計和驗收條件。人員通過**啟動關卡**後才能開始建置。
4. **建置（步驟 3.2 至 3.6）。** 將安全與合規規則做成檢查，從驗收條件撰寫測試。後端和網頁角色各在自己的分支上平行建置。核准的分工若包含行動端角色，該角色也會參與。協調器負責合併、執行每項檢查，再把失敗的檢查退回負責人。
5. **審查與營運（步驟 4.1 和 4.3）。** 唯讀的審查者會讀過全部差異。人員通過**上線關卡**後，部署角色將成果部署到 `127.0.0.1`，再由人員簽核。

人員的決定會加入後續每個角色的任務，並寫入這次執行分支的 `docs/aidlc/decisions.md`。架構師會根據這些已確認的決定設計。

![啟動關卡列出角色提出的三道問題，每題標示可選答案、建議答案及理由](docs/images/gate-decisions.jpg)

*角色在啟動關卡提出三道問題，每題都附選項、建議答案及理由。人員可以逐題選答、選擇「其他」填寫自己的答案，或在決定前先與角色討論。*

<a id="the-knowledge-base-the-companys-standards-looked-up-and-enforced"></a>
### 透過知識庫查詢並執行公司標準

- **撰寫一次。** 公司標準包括品牌、前端工程、個人資料、帳號安全、定價與促銷合規、毛利及價保。這些標準與資料說明是 Kiro Crew 的知識來源。
- **依需求配對。** 每次執行時，協調器依需求字詞選出適用的標準，同時加入固定適用的標準（`app/packs/taoyuan/standards.json`），並在每個角色的任務中附上標準名稱和知識來源。
- **先查再引用。** 代理人在撰寫前查詢知識庫，閱讀指定資料檔，再在成果裡引用自己遵守的規則，例如 PRC-1 或 MGN-2。看板記錄每個代理人的查詢次數。
- **以檢查執行。** 相同規則也由公司提供檢查（`app/packs/<pack>/tests/enterprise/`）。每次執行都會複製一份，由協調器執行。代理人無法修改。

<a id="a-team-of-agents-the-14-ai-dlc-experts-working-in-parallel"></a>
### 14 個 AI-DLC 專家平行工作

每個角色由一個 AI-DLC 專家擔任，擁有自己的 Kiro Crew 工作階段、Git 工作樹和分支，只能寫入分配給自己的路徑。協調器會在前置工作就緒後立即派工，因此獨立的角色能同時作業。協調器將個別分支合併到本次執行的分支，每次合併後執行檢查，再把失敗的檢查退回給測試的負責角色。成果進入上線關卡前，會由唯讀的審查者查看。

14 個 AI-DLC 專家都會安裝為 Kiro Crew 成員。兩支範例團隊共使用其中 9 個，其餘 5 個可用於你自訂的團隊。

| 專家 | AI-DLC 職責 | 範例團隊中的角色 |
| --- | --- | --- |
| `aidlc-product-agent` | 產品經理：目的、範圍、需求和使用者故事 | 目的、範圍和需求 |
| `aidlc-product-lead-agent` | 審查需求和使用者體驗是否完整、可測試；在品質關卡代表客戶 | 未使用 |
| `aidlc-architect-agent` | 領域和契約設計、非功能性設計模式、元件拆分 | 架構師：介面和分工 |
| `aidlc-architecture-reviewer-agent` | 審查設計是否合理、有無隱藏的相依性或無法達成的目標 | 上線前的唯讀審查者 |
| `aidlc-design-agent` | 線框圖、互動設計、無障礙、設計系統合規 | 頁面設計 |
| `aidlc-developer-agent` | 產生程式碼、逆向工程、資料建模 | 後端、網頁、行動端及促銷開發人員 |
| `aidlc-quality-agent` | 測試策略、測試案例、品質關卡 | 測試人員 |
| `aidlc-devsecops-agent` | 威脅建模、安全需求、安全設計審查 | 將安全與合規規則做成檢查 |
| `aidlc-compliance-agent` | 合規要求對照、資料分類、風險評估 | 構思階段的限制與促銷團隊的合規審查 |
| `aidlc-pipeline-deploy-agent` | CI/CD、部署策略、執行發行 | 部署 |
| `aidlc-aws-platform-agent` | AWS 基礎架構設計與環境配置 | 未使用（範例部署於本機） |
| `aidlc-operations-agent` | 可觀測性、事件應變、營運最佳化 | 未使用 |
| `aidlc-delivery-agent` | 組成團隊、安排順序、階段交接 | 未使用（由協調器組成團隊） |
| `aidlc-composer-agent` | 依目的的不確定性與風險，組合必要的工作流程 | 未使用（依關鍵字選擇團隊檔） |

公司可以在官方專家之外新增自己的專家。範例中的品牌動態設計師是選用角色。若 Kiro Crew 已註冊這個成員，該成員就會加入促銷團隊。否則團隊會繼續建置，並略過此角色的檢查。

<a id="a-general-framework"></a>
### 可通用的架構

協調器可用於其他團隊。每支團隊以 JSON 檔描述：角色及其專家代理人、相依性、可寫入的路徑、要執行的檢查、失敗測試的負責人、審核關卡和交付的起點。範例提供三支團隊，依需求中的字詞選用。另有最小的內建團隊 `team.json` 供測試使用。

| 團隊檔 | 角色 | 人員審核關卡 | 起點 | 檢查 | 部署位置 |
| --- | --- | --- | --- | --- | --- |
| `team-aidlc.json`，AI-DLC 專家團隊（各類新需求） | 13 | 範圍、啟動、上線 | `starters/web` | 8 項公司檢查（`packs/taoyuan-web`） | `127.0.0.1:8085` |
| `team-taoyuan-promo.json`，購物節促銷 | 8 | 需求、上線 | `starters/mall` | 28 項公司檢查（`packs/taoyuan-promo`） | `127.0.0.1:8090` |
| `team-bugfix.json`，兩人修正錯誤 | 2 | 無 | 你指定的專案資料夾 | 無 | 無 |

測試牆同時列出公司檢查和團隊自己撰寫的測試，因此實際的檢查數量通常比表中多。表內列的是預設連接埠。部署角色會指定連接埠，若已有人使用，網站會改用空閒的連接埠。

<a id="why-kiro-crew"></a>
## 為什麼用 Kiro Crew

[Kiro Crew](https://kiro.dev/docs/crew/) 是開放原始碼的 AI 代理人與應用程式平台，可在本機或你自己的硬體上運作。範例是 Kiro Crew 應用程式，直接使用平台提供的功能。

| 團隊需要的功能 | Kiro Crew 提供的功能 |
| --- | --- |
| 執行協調器和看板 | 應用程式可透過 [App Kit](https://kiro.dev/docs/crew/apps/) 提供代理人、技能、MCP 伺服器、排程工作、儀表板頁面和後端程序。此應用程式從資料夾安裝，由 Kiro Crew 載入 Python 後端，並在視窗內顯示 React 頁面。 |
| 每個角色各有一個代理人 | 每個聊天工作階段都有[自訂代理人](https://kiro.dev/docs/crew/capabilities/)的模型、工具與 MCP 伺服器。應用程式透過 Kiro Crew 的本機 API 開啟工作階段。你可以打開任一角色的對話、閱讀或介入。 |
| 用設定定義團隊 | 應用程式隨附代理人（`app.json` 的 `agents`）。每個 AI-DLC 專家代理人都來自官方定義。啟用應用程式時，Kiro Crew 註冊代理人，移除應用程式時也會一併移除。每次執行會使用已註冊的代理人。 |
| 供代理人引用的公司標準 | [知識庫](https://kiro.dev/docs/crew/features/)可索引本機資料夾。代理人會搜尋並引用遵守的規則。 |
| 從過往經驗學習 | [記憶](https://kiro.dev/docs/crew/features/)從對話建立，包含偏好、歷史、經驗和事實。內容可查看和編輯。 |
| 管控應用程式可做的事 | 第三方應用程式須先信任才會啟用。授權後，應用程式才能操作工作階段。它只要求使用的 API 路由（`app.json`），使用 Kiro Crew 給它的權杖，無需取得 Kiro Crew 的密鑰。 |
| 開放的應用程式生態系 | 多個應用程式可同時運作。另一款 Kiro Crew 應用程式 Agent Worlds 可把此範例的代理人顯示在各自的座位上，無需撰寫整合程式碼。 |

應用程式透過 Kiro Crew 的本機 API 溝通，因此無需修改 Kiro Crew，也能在任何支援 Kiro Crew 的地方執行。

![執行期間的 Agent Worlds：團隊中每個代理人都在一個座位上，處於工作或閒置狀態，牆上有任務看板](docs/images/agent-worlds.jpg)

*同一次執行在 Agent Worlds 中的畫面：它會自動找出此應用程式的代理人，並為每個代理人安排一個座位。*

<a id="a-crew-bot-for-one-persons-team"></a>
## 用 Crew Bot 帶領一支團隊

這個應用程式以團隊檔定義角色、審核關卡和檢查。你也可以直接使用 [Kiro Crew Bot](https://kiro.dev/docs/crew/)。這個助理有自己的記憶。收到工作單後，它會將工作交給可同時運作的多個工作階段、檢查交回的成果、在無法復原的操作前徵詢你，並記下你更正的地方，供下一張工作單參考。[examples/anycompany-checkout/](examples/anycompany-checkout/) 以小型結帳服務示範四則訊息如何完成分工：兩個工作階段平行工作、寫入 `main` 前先核准、記下一項更正，下張工作單即可自動遵循。

| 項目 | 應用程式（此範例） | Crew Bot（[範例](examples/anycompany-checkout/)） |
| --- | --- | --- |
| 如何定義團隊 | 團隊檔定義角色、相依性、可寫入的路徑、審核關卡與檢查 | Bot 依工作單規劃，你可決定怎麼分工 |
| 人員在哪裡作決定 | 團隊檔指定的關卡和最後簽核 | Bot 詢問時，或你介入任一工作階段時 |
| 下次執行可接續的內容 | 知識庫裡的公司標準和公司提供的檢查 | Bot 的經驗和記憶 |
| 適用情境 | 公司反覆執行並需要統一檢查的交付流程 | 一個人還在調整的團隊工作方式 |

人員掌握團隊內的決定權。公司若要在自己的機器上運作這些團隊，並用一份 [Kiro 企業管理](https://kiro.dev/blog/enterprise-management/)政策來限制權限，請參考 [Kiro Crew 上的可信任代理人團隊](../trusted-agent-team-on-kiro-crew/)。政策限制代理人可做的事，人員審核和公司檢查仍需執行。

<a id="install-and-run-in-detail"></a>
## 安裝與執行詳解

<a id="prerequisites"></a>
### 事前準備

- 一台執行 macOS 的 Mac。指令碼和應用程式只在 Apple 晶片的 macOS 上測試過。
- [Kiro Crew](https://kiro.dev/docs/crew/) 0.16 或更新版本。請開啟應用程式、完成登入並確認帳戶有點數。此版本的範例已在 Kiro Crew 0.16.1 完整執行；舊版曾在 0.8.0.9、0.9.0.4 和 0.11.2 執行。
- Node.js 22 或更新版本、git 和 python3（`xcode-select --install` 會安裝 git 和 python3）。
- 能連到 registry.npmjs.org，下載看板的建置相依套件（約 100 MB）。

<a id="install"></a>
### 安裝

```bash
git clone https://github.com/aws-samples/sample-ai-for-software-engineering-on-aws.git
cd sample-ai-for-software-engineering-on-aws/samples/agent-team-on-kiro-crew
bash setup.sh
```

`setup.sh` 約需 10 分鐘，可安全重跑。它會依序執行：

1. 檢查事前準備是否完成，以及 Kiro Crew 是否在執行。
2. 建置看板和團隊的 15 個代理人（來自 `vendor/aidlc-workflows/agents/`），將這一個應用程式安裝到 Kiro Crew，並加入信任清單。應用程式啟用期間，Kiro Crew 會註冊代理人。安裝會詢問一次，是否允許應用程式自動核准它開啟的工作階段（見[安全措施](#guardrails)）。若信任清單保存在 API 無法修改的本機設定檔中，安裝程式會提示你在 Kiro Crew 設定中將 `aidlc-team` 加入信任清單，再執行一次 `setup.sh`。
3. 安裝範例，將檔案放入 `~/workplace/taoyuan/`，並建立 Kiro Crew 的知識來源。原有檔案會保留。若 `~/.kiro/agents/` 裡已有同名代理人檔案，安裝就會停止。在 Kiro Crew 0.8 或 0.9 安裝此範例時可能留下這類檔案。兩個代理人同名時，Kiro Crew 兩個都無法執行。
4. 等待 Kiro Crew 完成知識來源的索引。

安裝後請勿移動資料夾，Kiro Crew 會從此處載入應用程式。

<a id="run-your-first-delivery"></a>
### 第一次交付

1. 在 Kiro Crew 開啟 **Apps → AI-DLC 多 Agent 團隊**。應用程式會開啟 **CTO 檢視**。在應用程式上方切到**團隊看板**。
2. 按**新需求**。可以選預設的促銷案例填入輸入框，或用一句話寫下自己的需求。團隊保留自動選擇，預覽就會顯示這些字詞選到的團隊、成員和適用的標準。**模型**可保留**按團隊設定**，也可從 Kiro Crew 提供的模型中選一個，供本次所有角色使用。清單會顯示模型的計費費率和 Kiro 的說明，包括是否屬於 Kiro Excluded Model。按**交給團隊**。
3. 查看團隊圖。將滑鼠移到角色上，即可查看任務、成果和花費的點數，也可以開啟它的 Kiro Crew 工作階段。檢查通過時測試牆會轉為綠色，失敗則退回負責人。
4. 到關卡時，按 **✓ 核准**、**討論**或**退回**。對話框會顯示角色的文件、待決定的問題和已有的討論。
5. 交付完成後，網站就會部署。從部署角色的成果（**查看成果 → 開啟網站**）或看板顯示的連接埠開啟。填入**簽核人**，再按**簽核放行**。交付就會加入 CTO 檢視，標為**實測**，可查閱週期時間、代理人工作與等待時間、點數、檢查和退回紀錄。

範例不會建立 AWS 資源。每次執行只會為代理人的工作階段花費 Kiro Crew 點數（參考 [Kiro 定價](https://kiro.dev/pricing/)）。上列實測每次花費 34 至 51 點。

<a id="see-every-delivery"></a>
### 查看每次交付

**CTO 檢視**會列出所有已簽核的交付及其細節。新安裝時會顯示模擬歷史（`app/cto/history.json`，由 `app/scripts/cto_history.py` 產生）。你簽核的交付會加入並標為**實測**。關於如何衡量多支團隊的交付，請參考 [Kiro Crew 上的軟體工廠](../software-factory-on-kiro-crew/)範例。

<a id="remove-it"></a>
### 移除

```bash
bash cleanup.sh --dry-run   # list what will be removed
bash cleanup.sh             # remove it: type "remove" to confirm
```

只會移除 `setup.sh` 在 `.install-state.json` 記錄由它建立的項目：應用程式及其代理人（也會停止它部署的網站）、已完成的工作階段、`~/workplace/aidlc-team/` 內的應用程式資料和執行版本庫、知識來源，以及 `~/workplace/taoyuan/`。若舊版安裝曾記錄建立成員、工作區或代理人範本，也會一併移除，並還原被覆蓋的代理人範本。安裝前就存在的項目以及 Kiro Crew 本身都會保留。

<a id="guardrails"></a>
## 安全措施

範例內建以下措施：

- **人員審核關卡。** 每到一道關卡，執行會暫停，等人員逐題作答、與角色討論、核准，或留言退回。AI-DLC 專家團隊須通過啟動關卡才會開始建置。人員退回時，可記下避免上線的風險和影響程度。簽核單、交付細節和 CTO 檢視的穩定度卡片都會顯示這些資料。
- **公司檢查。** `packs/<pack>/tests/enterprise/` 裡的檢查會複製到每次執行的版本庫，由協調器執行。檢查失敗會退回給檔案的負責角色，並設有固定的修正次數上限。
- **限制可寫入路徑。** 每個角色都有指定的可寫入路徑。協調器合併角色的分支時，會記錄超出範圍的變更。
- **獨立審查。** 唯讀的審查者會查看全部差異，並可退回工作。
- **只部署到本機。** 應用程式以 `HOST=127.0.0.1` 啟動網站。網站回應後，用 `lsof` 確認它監聽的位址。若網站監聽所有介面或網路位址，就會被停止，原因會顯示在看板。應用程式不會部署到雲端帳戶。
- **簽核。** 交付完成後才能簽核。簽核會將執行分支合併到該次執行版本庫的 `main`，並記錄簽核人和所有由人員作出的決定。

請依照以下方式安全使用：

- 安裝時若同意自動核准，應用程式會為**它開啟的工作階段**自動核准工具呼叫。代理人成員範本允許讀寫檔案、執行 Shell 命令，因此代理人可以在 Mac 上直接執行 Shell 命令。可寫入路徑是在合併時檢查。請在**沒有正式環境憑證或客戶資料**的機器和使用者帳戶中執行範例。若不同意自動核准，每次呼叫工具都需在 Kiro Crew 核准。
- 工作階段會將代理人的提示詞、讀到的程式碼和查到的知識傳送給 Kiro Crew 使用的模型服務。請只使用可傳往該服務的資料。範例資料是合成資料。
- 產生的程式碼未經正式環境審查。使用前請先閱讀團隊建置的成果。生成式 AI 可能出錯，請參閱 [AWS 負責任 AI 政策](https://aws.amazon.com/ai/responsible-ai/policy/)。

<a id="use-it-with-your-own-team"></a>
## 套用到自己的團隊

- **團隊檔**放在 `app/team/`，定義角色（`key`、`member`、`depends_on`、`writable`、`outputs`、`brief`、`gate`、`questions`、`deploy`）、執行起點（`starter` 或 `source`）、檢查（`spec_pack`、`test_command`、`test_owners`）、知識來源、Kiro Crew 工作區，以及用來選擇團隊的資料（`scope`、`keywords`、`priority`、`fallback`）。[app/README.md](app/README.md) 列出每個鍵和讀取它的程式。
- **起始範本**放在 `app/starters/`，是執行的起始專案。**檢查套件**放在 `app/packs/`，含有公司提供的檢查（`tests/enterprise/`），代理人無法更改。
- **代理人**。每個角色都由應用程式隨附的代理人執行，由該角色的 `member` 指定。`example/agents/make_templates.py` 會建置代理人的提示詞、工具和說明。`app.json` 在 `agents` 下列出代理人，你可在該處加入自己的代理人。若標成 `"optional": true` 的角色沒有註冊代理人，這次執行將略過此角色及其檢查。
- **知識庫**。將本機資料夾新增為 Kiro Crew 知識來源，並在團隊檔填上名稱。

修改應用程式後，再執行一次 `bash setup.sh`（或 `app/scripts/dev-install.sh`）就能在 Kiro Crew 更新。

<a id="the-example"></a>
## 範例內容

範例模擬一家消費性電子產品零售商的營運規則、資料和交付流程，讓團隊可以依照接近真實情境的規範和資料工作。所有姓名、數字和紀錄都是虛構的。`example/` 包含：

- `knowledge/`：規範與資料說明。規範涵蓋品牌、前端工程、個人資料顯示、帳號安全、尾牙抽獎、定價與促銷合規、毛利與定價，以及價保。
- `data/`：商品、60 天的訂單、促銷計畫、員工名冊、獎品和弱密碼清單。
- `agents/make_templates.py`：建置應用程式隨附的 15 個代理人，包括 14 個 AI-DLC 專家，以及範例加入的品牌動態設計專家。

應用程式的 `starters/`（起始專案範本）、`packs/`（公司檢查）和 `team/roster-taoyuan.json`（看板顯示的開發團隊）都屬於同一個範例。

<a id="layout"></a>
## 目錄結構

| 路徑 | 內容 |
| --- | --- |
| `app/` | Kiro Crew 應用程式 `aidlc-team`，包含協調器（`backend/`）、看板及 CTO 檢視（`ui/`）、團隊（`team/`）、起始專案（`starters/`）、公司檢查（`packs/`）和測試。安裝時會建置 `agents/`。參閱 [app/README.md](app/README.md)。 |
| `example/` | 範例資料，包含知識庫、資料和建置團隊代理人的指令碼 |
| `examples/anycompany-checkout/` | Crew Bot 直接帶領小團隊的範例 |
| `vendor/aidlc-workflows/` | 取自 awslabs/aidlc-workflows 的 14 個 AI-DLC 專家定義（MIT-0） |
| `docs/images/` | 本頁使用的截圖 |
| `setup.sh`、`cleanup.sh`、`scripts/` | 安裝到 Kiro Crew；移除安裝時建立並記錄在 `.install-state.json` 的項目 |

<a id="develop-and-test"></a>
## 開發與測試

```bash
cd app
python3 -m pytest -q               # backend: Python 3.10+ and pytest; fake Kiro Crew sessions, real git and node
cd ui && npm ci && npm run check   # board: type check, component tests, build
```

`npm run preview:build` 會建置 `ui/preview-dist/index.html`，用測試資料預覽看板和 CTO 檢視，無需啟動 Kiro Crew。

<a id="known-limitations"></a>
## 已知限制

- 上游範例的看板、團隊定義、代理人任務說明和範例資料（包括起始專案和檢查套件的 README）原為簡體中文；此分支提供繁體中文譯文。
- 以 macOS 為支援平台。每次只能執行一項交付。
- 團隊角色由應用程式隨附的代理人擔任。Kiro Crew 0.16 的應用程式工作階段不支援以 Bot 執行。代理人的記憶不會帶到下一次執行，知識庫和檢查則可沿用。
- 上游曾在 Linux 上逐一執行 `setup.sh` 的步驟，以 Kiro Crew 0.16.1 完整跑過此版本。Mac 上一次完整執行使用的是 Kiro Crew 0.11.2。
- 此範例尚未在 Kiro 企業管理政策下執行。
- 協調器遵循 AI-DLC 階段，使用官方專家定義。AI-DLC 的工作流程引擎和外掛不在範例的執行範圍內。

<a id="acknowledgements"></a>
## 致謝

應用程式源自 ychchen 的 Kiro Crew 應用程式 `kirocrew-team` 的分支。專家定義來自 [AI-DLC Workflows](https://github.com/awslabs/aidlc-workflows)。
