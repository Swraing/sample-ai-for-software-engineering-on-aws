# 範例：用一個 Kiro Crew Bot 帶領結帳團隊

這個範例無需安裝應用程式或執行安裝指令碼。一個人和一個 [Kiro Crew](https://kiro.dev/docs/crew/) Bot 合作，由 Bot 負責虛構網路商店 AnyCompany 的小型結帳服務。只需要四則訊息：

1. Bot 將工作單分給兩個代理人同時處理。每個代理人各有自己的 Git 分支和工作樹。
2. Bot 自己檢查合併後的成果，並在變更進入 `main` 前請人員核准。
3. 人員只更正一次團隊的做法，Bot 就會將它儲存為經驗。
4. 處理下一張工作單時，Bot 會主動遵循該做法。

[`project/`](project/) 下是小型 Python 3.10 服務，使用標準函式庫測試。專案中的名稱均為虛構。

<a id="what-you-need"></a>
## 事前準備

- [Kiro Crew](https://kiro.dev/docs/crew/) 0.16 或更新版本。請開啟應用程式、完成登入並確認帳戶有點數。
- git 和 Python 3.10 或更新版本。

<a id="set-it-up"></a>
## 設定

1. 將專案複製到獨立資料夾，並提交為 CHK-100：

   ```bash
   mkdir -p ~/workplace
   cp -R examples/anycompany-checkout/project ~/workplace/anycompany-checkout
   cd ~/workplace/anycompany-checkout
   git init -q -b main
   git add -A
   git -c user.name="AnyCompany Dev" -c user.email=dev@anycompany.example \
     commit -q -m "[CHK-100] First release: cart pricing and checkout()"
   git tag demo-start
   python3 -m unittest discover -s tests -q
   ```

2. 在 Kiro Crew 開啟 **Bots → New Bot**，以 `Checkout Team Bot` 為名稱建立 Bot。Bot 問你要做什麼時，回答它負責 `~/workplace/anycompany-checkout` 的結帳服務。下方訊息也有指定這個資料夾，可以保留 Bot 的預設工作區。
3. 在 Bot 的聊天視窗中依序傳送下方四則訊息。

<a id="the-four-messages"></a>
## 四則訊息

**1. 將一張工作單交給兩個代理人。**

```text
工作單 CHK-101：在結帳時加入折扣碼，並補上測試和文件。
版本庫：~/workplace/anycompany-checkout（分支 main）。

派給兩個代理人同時執行。每個代理人在 ~/workplace/anycompany-checkout-worktrees/ 擁有各自分支的 Git 工作樹。略過審查計畫，立即啟動兩個代理人。
1. 程式碼與測試，分支 demo/chk-101-code：新增 checkout/discounts.py，支援兩個折扣碼。SAVE10 從小計減去 10%，無條件捨去至整數分。FLAT5 扣除 500 分，小計必須至少 2000 分。checkout(items, discount_code=None) 回傳 discount_cents，稅金依折扣後的小計計算。遇到未知的折扣碼，請擲出 ValueError。為每種情況新增單元測試。請勿更改 docs/。
2. 文件，分支 demo/chk-101-docs：在 docs/API.md 說明 discount_code 和 discount_cents，附上一個範例。只改文件。

兩者完成後，請自行確認兩個分支合併後的測試都通過，不必另外派代理人。合併任何變更到 main 前，請先取得我的核准。
```

Bot 會開啟兩個工作階段。按聊天上方的名稱可開啟 **Profile** 卡片，其 **Sessions** 分頁會列出這兩個工作階段。你可開啟其中任一項閱讀或輸入訊息。兩個工作階段都回報完成後，Bot 會在臨時工作樹合併分支、執行測試，然後顯示兩個按鈕請你選擇。按下執行合併的按鈕。

**2. 更正一次團隊的做法。**

```text
我的審查意見：這支團隊的每則提交訊息都以括號內的工作單編號開頭，例如 "[CHK-101] Add discount codes"。每項變更要在 CHANGELOG.md 的 "## Unreleased" 區段加一行，附上相同編號。請勿改寫歷史，在 main 新增一筆提交 "[CHK-101] Add changelog entry"。接著將這條規則儲存為經驗，讓後續的代理人無須提醒就會遵循。
```

聊天中會有卡片通知經驗已儲存，Bot 的 Profile 分頁也會在 **Notes** 裡列出規則。

**3. 交給 Bot 下一張工作單，不必重提規則。**

```text
工作單 CHK-102：結帳時支援免運。折扣後的小計達 5000 分即免運，低於此金額收取 499 分運費。checkout() 回傳 shipping_cents 並將它加入 total_cents。稅金仍只依折扣後的小計計算。新增測試，並更新 docs/API.md。一個代理人就夠了。測試通過後合併到 main，這張工作單無須再等我核准。
```

**4. 查看成果。**

```text
顯示 main 最近 4 筆提交，每筆一行，並顯示 CHANGELOG.md 的 "## Unreleased" 區段。CHK-102 自己遵循了哪條規則？規則來自哪裡？
```

CHK-102 的提交以 `[CHK-102]` 開頭，CHANGELOG 也新增一行 `[CHK-102]`。Bot 會指出這條規則來自第 2 則訊息。

<a id="what-it-took-in-our-runs"></a>
## 實測結果

| Kiro Crew | 次數 | 第 1 至 3 則訊息耗時 | 每次花費點數 | 最後 `main` 的測試結果 |
| --- | --- | --- | --- | --- |
| 0.15.0 | 3（2026 年 12 月） | 5 分 19 秒至 7 分 42 秒 | 12.69 至 19.62 | 通過 12 至 18 項 |
| 0.16.1 | 1（2026 年 12 月） | 3 分 35 秒 | 9.92 | 通過 20 項 |

計時從傳送第 1 則訊息開始，到合併 CHK-102 為止。指令碼在核准按鈕出現後 6 秒按下。點數為執行前後 Kiro 的用量差。每次執行都無需提醒，CHK-102 的提交以 `[CHK-102]` 開頭，CHANGELOG 也多了一行 `[CHK-102]`。有一次較早的執行中，Bot 先派代理人審查自己的計畫，收到第 2 則訊息後又想改寫歷史，但 Kiro Crew 的命令防護擋下了 `git reset --hard`。上方訊息已明確說明要略過計畫審查，並禁止改寫歷史。

<a id="start-again"></a>
## 重新開始

```bash
cd ~/workplace/anycompany-checkout
git checkout -q -f main && git reset -q --hard demo-start
for w in $(git worktree list --porcelain | awk '/^worktree /{print $2}' | tail -n +2); do git worktree remove --force "$w"; done
for b in $(git branch --format='%(refname:short)' | grep -v '^main$'); do git branch -D "$b"; done
```

接著在 **Bots** 裡刪除 Bot，聊天、工作階段和經驗會一起移除，再重新建立 Bot。`git reset --hard` 會丟棄該資料夾自 `demo-start` 以來的所有變更，請只在這個範例的副本中執行。
