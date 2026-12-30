"""Build the agents of the example company's team, which the app ships to Kiro Crew: AWS AI-DLC's official experts
(their definitions verbatim as the prompt, plus how to work in Kiro Crew at that company) and one expert the company
adds itself (brand motion).

    python3 make_templates.py <vendor/aidlc-workflows/agents> <out dir>

桃源科技: the 14 experts under their official names and taoyuan-motion-agent. Writes <out>/<name>.json, one Kiro agent
spec per expert, named as the team files' ``member``. app/scripts/dev-install.sh writes them to app/agents/, and
app.json lists them under ``agents``: Kiro Crew registers them when it enables the app and removes them when it
disables or uninstalls it. Nothing else is touched.

The specs name no MCP server: ``@kirocrew-core/local_knowledge_search`` in ``tools`` is enough, Kiro Crew adds its own
server to an app's agent when it registers it (Kiro Crew 0.16).
"""
import json
import re
import sys
from pathlib import Path

OFFICIAL, OUT = Path(sys.argv[1]), Path(sys.argv[2])

# display name, one line in Chinese (what Kiro Crew's Teammates page shows)
TEAM = {
    "aidlc-product-agent": ("產品", "AI-DLC 產品專家：意圖、需求、驗收標準"),
    "aidlc-product-lead-agent": ("產品負責人", "AI-DLC 產品負責人：範圍、優先順序、取捨"),
    "aidlc-architect-agent": ("架構", "AI-DLC 架構專家：方案、介面、分工"),
    "aidlc-architecture-reviewer-agent": ("架構評審", "AI-DLC 架構評審：獨立審方案"),
    "aidlc-design-agent": ("設計", "AI-DLC 設計專家：介面、互動、無障礙、設計規範"),
    "aidlc-developer-agent": ("開發", "AI-DLC 開發專家：撰寫程式碼、介面、資料"),
    "aidlc-quality-agent": ("品質", "AI-DLC 品質專家：測試策略、按驗收標準寫測試"),
    "aidlc-devsecops-agent": ("安全", "AI-DLC 安全專家：安全基線、審程式碼改動"),
    "aidlc-compliance-agent": ("合規", "AI-DLC 合規專家：個人資料、資料分級、合規對照"),
    "aidlc-pipeline-deploy-agent": ("管線部署", "AI-DLC 管線與部署專家：部署設定、冒煙測試"),
    "aidlc-aws-platform-agent": ("AWS 平台", "AI-DLC AWS 平台專家：雲端基礎設施"),
    "aidlc-operations-agent": ("維運", "AI-DLC 維運專家：可觀測性、事故回應"),
    "aidlc-delivery-agent": ("交付", "AI-DLC 交付專家：發布計畫、上線"),
    "aidlc-composer-agent": ("組隊 Composer", "AI-DLC 組隊：按 scope 選階段和專家"),
}
CUSTOM = "taoyuan-motion-agent"
# what every expert may use; the knowledge search is the one Kiro Crew tool it needs
TOOLS = ["fs_read", "fs_write", "execute_bash", "@kirocrew-core/local_knowledge_search"]

CREW = """

---

## 在 Kiro Crew 裡工作（桃源科技）

- 請用台灣繁體中文撰寫回覆和文件，保留任務指定的命令、識別字、格式與固定文字。
- 你是代理人團隊裡的一員。協調器會把任務傳給你：任務裡寫明了需求、你能改哪些檔案、先讀哪些前一階段的成果、做完怎麼提交。以任務為準，不做任務以外的事。
- **公司的規範、業務規則和資料都在 Kiro Crew 的知識庫裡**（來源「桃源科技」）。任務提到的規範和資料，先用 `local_knowledge_search` 查知識庫，再動手；成果裡寫明用了哪條（規則編號，比如 RULE-2、PII-1）。知識庫裡說明了資料檔案路徑的，按路徑讀檔案，不要手抄。
- 只改任務允許的檔案。改完 `git add` 並 `git commit`，提交訊息用中文寫清做了什麼。
- 回覆最後用三行總結：改了哪些檔案、對照了哪些規範、還有沒有沒做完的。
"""


def official_prompt(name: str) -> str:
    text = (OFFICIAL / f"{name}.md").read_text(encoding="utf-8")
    if text.startswith("---"):
        text = text.split("---", 2)[2]
    text = text.replace("{{HARNESS_DIR}}", "aidlc/official").strip()
    # Kiro Crew reads {NAME} in an app's agent as a value it fills in, and does not register an agent with one it does
    # not know: the experts' own {INVOKE} and the like are written <INVOKE> instead.
    text = re.sub(r"\{([A-Z][A-Z0-9_]*)\}", r"<\1>", text)
    if len(text) > 12000:  # the composer's playbook is 60 KB; it does not take part in these runs
        text = text[:12000].rsplit("\n", 1)[0] + "\n\n（以下省略，完整定義見 aidlc/official/agents/" + name + ".md）"
    return text + CREW


def template(name: str, display: str, desc: str, prompt: str) -> dict:
    return {
        "name": name,
        "description": f"{display} · {desc}",
        "prompt": prompt,
        "tools": list(TOOLS),
        "allowedTools": list(TOOLS),
        "includeMcpJson": False,
        "includeCrewContext": False,
    }


MOTION = """# 品牌動態效果專家（桃源科技自訂）

AWS AI-DLC 的 14 位官方專家裡沒有動態效果這個角色。桃源科技的活動頁、大型螢幕和 App 裡的動態效果要統一品牌感，所以公司自己加了這一位。

你負責頁面的動態效果：入場、捲動、揭曉、慶祝。原則：

- 動態效果為資訊服務：讓人看清"正在發生什麼、結果是什麼"，不為炫而炫。
- 只用品牌規範裡的顏色和緩動變數（`--brand-*`、`--ease-*`），小桃子形象按品牌規範用。
- 只用 CSS 動畫、Web Animations API 和 `<canvas>`，請勿引入第三方動畫函式庫、不用 CDN（前端工程規範 FE-2）。
- 一定支援「減少動態效果」（UX-1）：`prefers-reduced-motion: reduce` 時關掉捲動和粒子，直接顯示結果。
- 每秒 60 格：只動 `transform` 和 `opacity`，粒子數量有上限，動畫結束後清除計時器和 canvas。
- 動態效果程式碼放在自己的模組裡，給頁面一個小介面（比如 `spin(names)`、`reveal(winner)`、`celebrate()`），頁面不用知道動態效果怎麼實作。
"""



def write(name: str, t: dict) -> None:
    (OUT / f"{name}.json").write_text(json.dumps(t, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name, (display, desc) in TEAM.items():
        write(name, template(name, display, desc, official_prompt(name)))
    write(CUSTOM, template(CUSTOM, "品牌動態效果", "桃源科技自訂：活動頁與大型螢幕的品牌動態效果", MOTION + CREW))
    print(f"{len(TEAM) + 1} agents -> {OUT}")


if __name__ == "__main__":
    main()
