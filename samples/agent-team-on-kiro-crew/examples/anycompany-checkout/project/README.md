# AnyCompany 結帳

這是虛構網路商店 AnyCompany 的小型結帳服務。它會計算購物車金額，並回傳訂單摘要。所有金額以整數分為單位。

<a id="layout"></a>
## 目錄結構

- `checkout/cart.py`：購物車模型與計價
- `checkout/api.py`：網頁層呼叫的 `checkout()` 進入點
- `docs/API.md`：公開介面
- `tests/`：單元測試（標準函式庫 `unittest`）

<a id="run-the-tests"></a>
## 執行測試

```
python3 -m unittest discover -s tests -q
```
