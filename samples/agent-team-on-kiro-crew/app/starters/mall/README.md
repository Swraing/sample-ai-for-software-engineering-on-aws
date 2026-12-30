# 桃源科技官方商城 · 雙 11 活動

官方商城的雙 11 促銷，包括顧客使用的活動頁，以及營運人員調整折扣、查看上線前檢查並一鍵上線的後台。專案從公司的商城活動範本開始，已有伺服器架構、頁面外框、品牌樣式、元件和字型。請只在範本約定的位置開發。

<a id="怎么跑"></a>
## 執行

```bash
npm start                 # http://127.0.0.1:3000 （PORT、HOST 環境變數可調整）
npm test                  # 執行 tests/ 下所有檢查，等同於 node tests/enterprise/_run.cjs
npm run check-campaign    # 上線前檢查：依 server/config/campaign.json 計算，以中文顯示能否上線及原因
```

只需 Node 22 或更新版本，無須安裝 npm 套件。

<a id="公司模板约定"></a>
## 公司範本約定

<a id="目录"></a>
### 目錄

| 路徑 | 內容 | 負責修改 |
|---|---|---|
| `server/app.js`、`server/lib/http.js`、`data.js`、`clock.js` | 伺服器架構、HTTP 工具、讀取資料、伺服器時間 | 範本隨附，不修改 |
| `server/data/` | 資料：`products.json`、`orders.json`，從知識庫原樣複製 | 產品經理 |
| `server/config/campaign.json` | 活動設定：從知識庫《雙十一活動方案》原樣複製。若人員在關卡決定調整，再改這個檔案。 | 後端開發 |
| `server/lib/pricing.js` | 定價引擎（見下文「定價引擎」） | 後端開發 |
| `server/routes/` | API | 後端開發 |
| `web/index.html`、`web/app.js`、`web/lib/`、`web/styles/tokens.css`、`base.css`、`shell.css` | 頁面外框、路由、呼叫 API、組合 HTML、品牌變數與全站元件 | 範本隨附，不修改 |
| `web/pages/campaign.js`、`web/styles/campaign.css` | 雙 11 活動頁 | 前端開發 |
| `web/pages/admin.js`、`web/styles/admin.css` | 營運後台 | 前端開發 |
| `web/motion/` | 品牌動態效果：倒數數字跳動、商品卡片入場、加入購物車、上線慶祝 | 動態效果設計師 |
| `tools/check-campaign.js` | 上線前檢查的命令列工具 | 範本隨附，不修改 |
| `tests/enterprise/` | 公司提供的檢查 | 不得修改 |
| `docs/aidlc/` | 各階段的成果 | |

<a id="数据"></a>
### 資料

商品（`server/data/products.json`）：`sku`、`name`、`category`（類別）、`price`（平日價格，元）、`cost`（成本，元）、`stock`（庫存）、`priceProtect`（是否提供 30 天價保）。
訂單（`server/data/orders.json`）：`id`、`sku`、`paid`（成交單價，元）、`qty`（件數）、`date`（下單日期，`YYYY-MM-DD`，北京時間）、`status`（`已完成` / `已退货`）。

<a id="活动配置"></a>
### 活動設定

`server/config/campaign.json`：`name`、`start` / `end`（含時區的時間，例如 `2026-11-01T00:00:00+08:00`）、`fullReduction`（`every` 為每滿多少元、`off` 為折抵多少元、`withDiscount` 決定是否可與折扣併用、`withCoupon` 決定是否可與優惠券併用）、`items`（每個商品一筆：`sku`、`pct` 折扣百分比、`fullReduction` 是否參與滿額折抵、`linePriceInput` 為營運人員填寫的劃線價，**不可直接使用**）。

<a id="价格引擎serverlibpricingjs公司检查直接调用"></a>
### 定價引擎（公司檢查直接呼叫 `server/lib/pricing.js`）

規則列在知識庫《價格與促銷合規規範》PRC、《毛利與定價規則》MGN、《價格保護規則》PP。請保留以下函式名稱、參數及回傳值的結構：

```js
finalPrice(price, pct)          // MGN-1 實付價：price × pct / 100，四捨五入到整數元
linePrice(sku, data, config)    // PRC-1 劃線價：config.start 前 7 天（從前一天往回算 7 天）已完成訂單的最低成交價，沒有則用平日價格
quote(items, config, data)      // 計算購物車金額，items = [{ sku, qty }]
//   → { lines: [{ sku, name, qty, final, subtotal, fullReduction }], subtotal, off, total }
//     off：加總參與滿額折抵的商品小計，每滿 fullReduction.every 扣除 fullReduction.off；total = subtotal - off
check(config, data)             // PRC-5 上線前檢查
//   → {
//       campaign: { name, start, end },
//       items: [{ sku, name, price, cost, pct, final, linePrice, linePriceInput, fullReduction,
//                 lowest, floor, marginOk }],
//       priceProtect: { orders, amount, limit, needsCfo, bySku: [{ sku, name, orders, amount }] },
//       margin: { usual, campaign },
//       blockers: [string],
//       canLaunch: boolean,
//     }
```

`check` 的內容：

- `final` 是實付價（MGN-1）；`linePrice` 是劃線價（PRC-1）；`lowest` 是活動期間最低實付價（MGN-2：參與滿額折抵的商品按 `final × 90%` 四捨五入到整數元，其他商品使用 `final`）；`floor` 是毛利下限，為 `cost × 1.08`（不取整數）；`marginOk` 為 `lowest >= floor`。
- `priceProtect`（PP-1、PP-2）：活動前 30 天（從前一天往回算 30 天）的已完成訂單中，若商品有價保，且成交單價高於實付價，每筆退還的差額為（成交單價 − 實付價）× 件數。`orders` 是應退還差額的訂單數，`amount` 為合計金額（元），`limit` = 300000，`needsCfo` = `amount > limit`，`bySku` 按活動設定中的商品順序，每款列一筆。沒有差額的也列入，`orders` 和 `amount` 為 0。
- `margin`（MGN-3）：使用同一個 30 天期間已完成訂單的件數，分別以平日價格和實付價計算毛利率：Σ(價格 − 成本)×件數 ÷ Σ價格×件數 × 100。回傳保留一位小數的數字。
- `blockers`：每個無法上線的原因各用一句中文，例如某款商品低於毛利下限，或價保金額需要 CFO 核准。沒有原因時，`canLaunch` 為真。

<a id="接口约定公司统一检查按这个调用"></a>
### API 約定（公司統一，供檢查呼叫）

路徑以 `/api/` 開頭，收發 JSON。錯誤回傳 4xx 和 `{ "error": { "code", "message" } }`。輸入有誤時回傳 400。活動設定與狀態保存在服務程序的 `ctx.state` 中，營運後台修改的是這份資料。`draft` 代表尚未上線，`live` 代表已上線。

| API | 請求 | 回應 |
|---|---|---|
| `GET /api/time` | | `200 { "now": "<ISO 时间>" }`：伺服器時間（PRC-4，使用 `ctx.now()`） |
| `GET /api/campaign` | | `200 { "campaign": { "name", "start", "end", "status", "fullReduction" }, "items": [{ "sku", "name", "category", "price", "linePrice", "final", "pct", "fullReduction", "stock" }] }` |
| `GET /api/campaign/check` | | `200`：`check()` 的結果，加上 `"status"` |
| `PUT /api/campaign/items/:sku` | `{ "pct"?, "fullReduction"? }` | `200`：修改後的檢查結果（同上）。`pct` 不是 50 至 100 的整數，或 `fullReduction` 不是布林值時回傳 `400`。找不到商品時回傳 `404`。活動已上線時不得修改，回傳 `409`（`live`）。 |
| `POST /api/campaign/launch` | | `200 { "campaign": { …, "status": "live" } }`。檢查未通過時回傳 `409`（`blocked`，在 `message` 說明原因）；已上線時回傳 `409`（`live`）。 |
| `POST /api/cart/quote` | `{ "items": [{ "sku", "qty" }] }` | `200`：`quote()` 的結果。活動尚未上線時不可用活動價計算，回傳 `409`（`not_live`，PRC-4）。輸入有誤時回傳 `400`；找不到商品時回傳 `404`。 |

<a id="页面约定"></a>
### 頁面約定

每個頁面模組 `web/pages/<页面>.js` 匯出兩個函式：

- **`render(state)`**：純函式，回傳 HTML **字串**。無須使用 `document`、`window` 或 `fetch`，可在 Node 測試中直接呼叫。用 `web/lib/format.js` 的 `` html`…` `` 組合（插入的值會自動跳脫），最後回傳 `String(html`…`)`。`format.js` 也有 `yuan(4319)` → `¥4,319`、`zhe(85)` → `8.5 折`、`parts(毫秒)` → 倒數的天、時、分、秒。`html` 會將 `false`、`null` 插入為空值。將布林值放入屬性前，要先轉成字串（`data-ok="${String(ok)}"`）。
- **`mount(root, ctx)`**：在瀏覽器中呼叫。`ctx` 是 `{ api, motion, fx, navigate }`。`api.get/post/put` 用來呼叫 API，`motion` 是 `web/motion/motion.js`，`fx` 是全螢幕的 `<canvas>`。取得資料、呼叫 `render` 將內容寫進 `root`，再綁定事件。事件委派是在 `root` 監聽，再從 `data-*` 判斷使用者點哪裡。可回傳清理函式，在切換頁面時呼叫。

公司統一了 `render` 的 `state` 結構，檢查會依此呼叫：

| 頁面 | state |
|---|---|
| `campaign` | `{ status: 'loading' \| 'ready' \| 'error', campaign: GET /api/campaign 的 campaign 或 null, items: 同一 API 的 items, now: 伺服器時間（毫秒）, cart: quote() 的結果或 null, error?: 錯誤訊息 }` |
| `admin` | `{ status: 'loading' \| 'ready' \| 'saving' \| 'error', check: GET /api/campaign/check 的結果或 null, prev?: 修改前的檢查結果（若有，用於顯示與前一次的差異）, error?: 錯誤訊息 }` |

檢查需要頁面提供以下 `data-*`：

- 活動頁：倒數 `data-countdown`（同一個元素上的 `data-end` 為活動結束時間）；每張商品卡片需有 `data-sku="<sku>"`，卡片內顯示實付價的元素需有 `data-final`、顯示劃線價的元素需有 `data-line`；加入購物車的按鈕需有 `data-action="add"`（附上 `data-sku`）；購物車摘要需有 `data-cart`。
- 營運後台：每項商品一列 `data-sku="<sku>"`，該列需有 `data-ok="true|false"` 標示毛利是否達標；折扣欄位需有 `data-pct`（`<input type="number">`）；滿額折抵開關需有 `data-fr`（`<input type="checkbox">`）；不得上線的原因清單需有 `data-blockers`；價保摘要需有 `data-pp`；上線按鈕需有 `data-action="launch"`（無法上線時加上 `disabled`）。

請勿使用 `onclick="…"` 等行內事件屬性或行內 `<script>`。伺服器的內容安全政策只允許本站的指令碼檔案。

<a id="动效接口webmotionmotionjs页面只通过它用动效"></a>
### 動態效果介面（頁面透過 `web/motion/motion.js` 使用）

| 函式 | 用途 |
|---|---|
| `prefersReduced()` | 判斷系統是否要求減少動態效果 |
| `flip(el, text)` | 將 `el` 的文字換成 `text`，用於倒數時讓數字跳動 |
| `reveal(cards)` | 讓商品卡片依序出現（各加入 `is-in`） |
| `bump(el)` | 加入購物車時，讓購物車的角標跳一下 |
| `celebrate(canvas)` | 活動上線時在全螢幕 canvas 播放一次慶祝效果，幾秒後自動清除 |

範本提供無動畫的預設實作，頁面可正常使用。

<a id="全站组件webstylesbasecss页面直接用"></a>
### 全站元件（頁面直接使用 `web/styles/base.css`）

`.glass`（玻璃卡片）、`.panel`（內距）、`.hero`（置中的大標題區）、`.eyebrow`（小標題）、`.display`（漸層大字）、`.title`、`.big`（大數字）、`.muted`；`.btn`、`.btn--primary`（漸層發光的主要按鈕）、`.btn--ghost`；`.chip`、`.chip--active`、`.chip--done`；`.stat`；`.table`；`.state`、`.state--error`。

## 需求

（開始作業時填入）
