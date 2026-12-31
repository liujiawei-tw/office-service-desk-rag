# 用 Noodle 處理開發任務

在開發機的 Git 工作目錄操作。使用 Linux、macOS 或 WSL，需有 Git、Node.js 22+、[Noodle v0.1.5](https://github.com/poteto/noodle/releases/tag/v0.1.5) 與已登入的 Codex CLI。Java 開發另需完整 JDK 21 和 Maven。預設採 Codex、gpt-5.4、單一執行槽與 supervised 模式。模型可依帳戶權限修改 .noodle.toml。

## 先做離線檢查

在儲存庫根目錄執行下列指令。確認清單包含 noodle、schedule、execute。排程規格以安裝版本的 noodle schema orders 為準。

```sh
noodle --version
noodle skills list
node --test scripts/noodle/*.test.mjs helpdesk-ai/scripts/*.test.mjs
```

測試使用暫存待辦、本機 HTTP 模擬服務和專案題庫，不需 Gemini、MySQL 或正式環境。它只驗證資料與工具行為，回答品質依 README 的驗收方式另行檢查。

## 執行一筆任務

使用獨立開發副本。先確認沒有未提交的變更，並移除正式憑證與資料。supervised 控制合併，代理仍可執行命令及消耗模型額度。只把已確認的工作放進 todos.md。以下示範一筆可離線驗證的任務。

```sh
printf '%s\n' '{"title":"補上驗收 API 逾時的離線回歸測試，確認保留錯誤紀錄並回傳非零結束碼"}' | scripts/noodle/backlog-add
scripts/noodle/backlog-sync
git add todos.md
git commit -m "Queue acceptance timeout regression test"
noodle start
```

在另一個終端執行 `noodle status`，從啟動時顯示的本機網址檢視工作與差異。逐項確認測試結果再核准合併。結束時按 Ctrl+C。同步待辦後檢查已完成項目，若仍開啟才執行 `scripts/noodle/backlog-done 1`（換成實際編號），提交待辦變更。保留已完成行以維持唯一編號，避免同時編輯。請勿將 .noodle/ 加入版控。

## 候選工作（未排程）

1. 驗證 Docker 建置排除 helpdesk-ai/src/main/resources/knowledge，保留本機 classpath 和 Compose 唯讀掛載。檢查最終 JAR 不含知識 TXT，再測試掛載後可檢索。
2. 為驗收報表加入「檢索命中」與「選入上下文」兩欄。用同一來源被檢索到卻未選入的案例驗證差異，保留人工評分。
3. 先定義工單擁有者與維運角色，再讓 REST 和 MCP 共用授權檢查。以合成帳號驗證本人可讀、跨人不可讀後再啟用 D20。
4. 文件熱更新先做手動重載，測試新增、刪除及失敗時舊索引仍可查詢，再評估增量處理。
