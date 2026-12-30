# 公司提供的檢查（法務與價格合規組、財務部、研發中心、設計部）

這個目錄不得修改。`node tests/enterprise/_run.cjs` 會執行 `tests/` 下的所有檢查，包括公司檢查和專案自己的測試。`node tests/enterprise/_run.cjs pp-` 只執行檔名含 `pp-` 的檢查。

檢查依照 `README.md` 的「公司範本約定」，以定價引擎、API、頁面和動態效果的約定呼叫程式。規則原文在知識庫，包含《價格與促銷合規規範》PRC-n、《毛利與定價規則》MGN-n、《價格保護規則》PP-n、《前端工程規範》FE-n / UX-n 及《品牌規範》BR-n。`data/` 是知識庫資料的副本。檢查用它核對 `server/data/`，並依知識庫規則自行算出標準答案。活動設定取自專案中的 `server/config/campaign.json`。若人員在關卡修改折扣，標準答案也會更新。

檔名決定檢查失敗時由誰負責：`data-copy` 由產品經理負責；`prc-line`、`mgn-check`、`pp-check`、`api-campaign` 由後端開發 #1 負責；`fe-campaign`、`fe-site` 由前端開發 #1 負責；`fe-admin` 由前端開發 #2 負責；`ux-motion` 由動態效果設計師負責。
