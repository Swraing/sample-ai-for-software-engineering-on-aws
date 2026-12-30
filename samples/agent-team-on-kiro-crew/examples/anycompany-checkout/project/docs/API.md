# 結帳 API

## `checkout(items) -> dict`

計算購物車金額。所有金額以整數分為單位。

請求欄位：

| 欄位 | 型別 | 說明 |
|---|---|---|
| `items[].sku` | str | 商品編號 |
| `items[].unit_price_cents` | int | 單價 |
| `items[].quantity` | int | 預設為 1 |

回應欄位：

| 欄位 | 型別 | 說明 |
|---|---|---|
| `subtotal_cents` | int | 各品項金額加總 |
| `tax_cents` | int | 小計的 8%，四捨五入至整數分 |
| `total_cents` | int | `subtotal_cents + tax_cents` |

範例：

```python
checkout([{"sku": "MUG-01", "unit_price_cents": 1250, "quantity": 2}])
# {"subtotal_cents": 2500, "tax_cents": 200, "total_cents": 2700}
```
