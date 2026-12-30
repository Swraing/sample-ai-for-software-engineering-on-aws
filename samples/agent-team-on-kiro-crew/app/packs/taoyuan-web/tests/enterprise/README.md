# 公司提供的檢查（研發中心、法務、安全組、設計部）

這個目錄不得修改。`node tests/enterprise/_run.cjs` 會執行 `tests/` 下的所有檢查，包括公司檢查和專案自己的測試。`node tests/enterprise/_run.cjs pii-` 只執行檔名含 `pii-` 的檢查。

檢查依照 `README.md` 的「公司範本約定」呼叫程式：啟動一個服務實例來呼叫 API（`_lib.js` 的 `startServer`）、直接匯入頁面模組並呼叫 `render`，也會讀取 `web/` 和 `server/` 下的原始碼。規則原文在知識庫，包含《前端工程規範》FE-n / UX-n、《品牌規範》BR-n 和《個人資料顯示規範》PII-n。

檔名中的區域表示檢查失敗時由誰負責。`-web-` 是網頁（`web/` 下的頁面、樣式和動態效果），`-server-` 是後端服務（`server/` 下的 API 和資料）。架構角色在 `docs/aidlc/2-inception/ownership.json` 的 `test_areas` 中指定 `web` 和 `server` 的負責人。
