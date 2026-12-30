# 來源：AI-DLC 專家代理人的定義

`agents/` 完整保留 [awslabs/aidlc-workflows](https://github.com/awslabs/aidlc-workflows)
v2.10.0 版本的 `core/agents/` 原文。提交為 `8a04f0129f3f8985f414f81bb8f8fafe694d38c6`，採用
MIT No Attribution 授權（見 [LICENSE](LICENSE)）。

`scripts/install-example.sh` 會將各份定義轉成 Kiro 代理人範本。原始定義用作提示詞，後面加上
在本範例中使用 Kiro Crew 的簡短說明（`example/agents/make_templates.py`）。`app/` 的協調器會
採用這些專家定義，依照 AI-DLC 的階段與角色分配工作，不會執行 AI-DLC 的工作流程引擎。

請保留 `agents/` 中的檔案原樣。若要升級 AI-DLC 版本，請替換整個資料夾並更新此頁。
