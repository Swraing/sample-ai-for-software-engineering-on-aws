---
inclusion: always
---

# 桃源科技官方商城：技術約定

- 只使用 Node 22 內建模組，請勿安裝 npm 套件。網頁使用原生 ES 模組，無須框架或打包工具。
- `README.md` 的「公司範本約定」說明目錄分工、API 格式、頁面的 `render` / `mount`、動態效果介面和全站元件。請依約定撰寫，並保留範本隨附的檔案。
- 測試放在 `tests/`，使用 `node:test`。公司檢查放在 `tests/enterprise/`，不得更改。執行全部檢查：`node tests/enterprise/_run.cjs`；只執行部分檢查：`node tests/enterprise/_run.cjs <文件名里的词>`。
- 顏色、字型和緩動只使用 `web/styles/tokens.css` 的變數。
