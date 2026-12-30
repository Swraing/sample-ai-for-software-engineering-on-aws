---
inclusion: always
---

# 桃源科技官方商城：目錄

| 路徑 | 用途 |
|---|---|
| `server/lib/pricing.js` | 定價引擎：實付價、劃線價、上線前檢查和計算購物車金額 |
| `server/routes/` | API |
| `server/data/` | 資料（取自知識庫） |
| `server/config/campaign.json` | 活動設定（營運方案） |
| `web/pages/campaign.js` | 雙 11 活動頁 |
| `web/pages/admin.js` | 營運後台 |
| `web/motion/` | 品牌動態效果 |
| `web/styles/` | 樣式：`tokens.css` 放品牌變數，`base.css` 放全站元件，各頁面有個別的 CSS |
| `tools/check-campaign.js` | 上線前檢查的命令列工具（`npm run check-campaign`） |
| `tests/` | 測試。公司提供的檢查在 `tests/enterprise/`。 |
| `docs/aidlc/` | 各階段的成果 |
