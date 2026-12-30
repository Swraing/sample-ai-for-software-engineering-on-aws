# 桃源科技 · 內部網頁

桃源科技為自己的部門製作內部網頁。專案從公司的網頁範本開始，已有伺服器架構、頁面外框和路由、品牌樣式及元件、字型和小桃子。請只在範本約定的位置開發。

<a id="怎么跑"></a>
## 執行

```bash
npm start          # http://127.0.0.1:3000 （PORT、HOST 環境變數可調整）
npm test           # 執行 tests/ 下所有檢查，等同於 node tests/enterprise/_run.cjs
```

只需 Node 22 或更新版本，無須安裝 npm 套件。

<a id="公司模板约定"></a>
## 公司範本約定

<a id="目录"></a>
### 目錄

| 路徑 | 內容 | 負責修改 |
|---|---|---|
| `server/app.js`、`server/server.js`、`server/lib/` | 伺服器架構、HTTP 工具、讀取資料 | 範本隨附，不修改 |
| `server/data/` | 資料：從知識庫原樣複製得來的 JSON | 依分工 |
| `server/routes/` | API | 依分工 |
| `web/index.html`、`web/app.js`、`web/lib/`、`web/styles/tokens.css`、`base.css`、`shell.css` | 頁面外框、路由、呼叫 API、組合 HTML、品牌變數與全站元件 | 範本隨附，不修改 |
| `web/pages/`、`web/styles/<页面名>.css` | 頁面及其樣式，由 `web/pages/index.js` 登記頁面 | 依分工 |
| `web/motion/` | 品牌動態效果 | 依分工 |
| `deploy/` | 部署設定 | 依分工 |
| `tests/enterprise/` | 公司提供的檢查 | 不得修改 |
| `docs/aidlc/` | 各階段的成果 | |

<a id="数据"></a>
### 資料

資料放在 Kiro Crew 的「桃源科技」知識庫。知識庫的說明文件列出資料檔的完整路徑。需要使用時，請將原檔複製到 `server/data/`，請勿手動抄寫或修改內容。`server/lib/data.js` 依檔名讀取資料。例如，在 API 中用 `ctx.data.employees` 取得 `server/data/employees.json`。

<a id="接口约定公司统一"></a>
### API 約定（公司統一）

- 路徑以 `/api/` 開頭，收發 JSON。路由放在 `server/routes/`，格式參閱 `server/routes/index.js` 開頭的說明。
- 錯誤時回傳 4xx 和 `{ "error": { "code": "<英文短码>", "message": "<给用户看的中文>" } }`。輸入有誤時回傳 400。
- 清單 API 回傳 `{ "<复数名>": [...] }`，單一物件回傳 `{ "<单数名>": {...} }`。
- 只回傳頁面需要的欄位。顯示個人資料的方式，請參考知識庫的《個人資料顯示規範》。
- 匯出的 CSV 檔案使用 `text/csv; charset=utf-8`，第一列是中文欄名。

<a id="页面约定"></a>
### 頁面約定

每個頁面模組 `web/pages/<页面名>.js` 匯出兩個函式，並在 `web/pages/index.js` 登記（`{ title, load }`，第一筆是首頁）：

- **`render(state)`**：純函式，回傳 HTML **字串**。無須使用 `document`、`window` 或 `fetch`，可在 Node 測試中直接呼叫。用 `web/lib/format.js` 的 `` html`…` `` 組合（插入的值會自動跳脫），最後回傳 `String(html`…`)`。
- **`mount(root, ctx)`**：在瀏覽器中呼叫。`ctx` 是 `{ api, motion, fx, navigate }`。`api.get/post/put/del` 用來呼叫 API，`motion` 是 `web/motion/motion.js`，`fx` 是全螢幕的 `<canvas>`。取得資料、呼叫 `render` 將內容寫進 `root`，再綁定事件。事件委派是在 `root` 監聽，再從 `data-*` 判斷使用者點哪裡。可回傳清理函式，在切換頁面時呼叫。

`state` 的結構與頁面測試需要的 `data-*`，由架構角色寫在 `docs/aidlc/2-inception/interfaces.md`。

請勿使用 `onclick="…"` 等行內事件屬性或行內 `<script>`。伺服器的內容安全政策只允許本站的指令碼檔案。

<a id="动效接口webmotionmotionjs页面只通过它用动效"></a>
### 動態效果介面（頁面透過 `web/motion/motion.js` 使用）

| 函式 | 用途 |
|---|---|
| `prefersReduced()` | 判斷系統是否要求減少動態效果 |
| `flip(el, text)` | 將 `el` 的文字替換為 `text`，讓數字跳動 |
| `reveal(items)` | 依序顯示卡片和清單項目（各加入 `is-in`） |
| `bump(el)` | 點擊回饋：讓 `el` 跳一下 |
| `celebrate(canvas)` | 在全螢幕 canvas 播放一次慶祝效果 |

範本提供無動畫的預設實作，頁面可正常使用。

<a id="全站组件webstylesbasecss页面直接用"></a>
### 全站元件（頁面直接使用 `web/styles/base.css`）

`.glass`（玻璃卡片）、`.panel`（內距）、`.hero`（置中的大標題區）、`.eyebrow`（小標題）、`.display`（漸層大字）、`.title`、`.big`（大數字）、`.muted`；`.btn`、`.btn--primary`（漸層發光的主要按鈕）、`.btn--ghost`；`.chip`、`.chip--active`、`.chip--done`；`.stat`；`.table`；`.state`、`.state--error`；`.mascot`。

## 需求

（開始作業時填入）
