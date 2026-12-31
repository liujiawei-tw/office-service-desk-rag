---
name: execute
description: 在 Noodle 隔離工作樹中完成一筆 Office Service Desk 任務並交付驗證結果。
schedule: When a confirmed open Inbox task is ready for implementation.
---

1. 核對 git worktree list、git branch --show-current 與 git status。只在分配的乾淨工作樹操作，若位於主工作樹、main 或範圍不清，停止並回報。閱讀 README.md、PRODUCT.md 與相關測試。
2. 僅實作訂單指定範圍，先重現問題再修正。以繁中撰寫註解。工單狀態只採 MCP 結果，勿用知識文件推測。不得存取正式資料、金鑰或部署主機。勿編輯 todos.md 或調度設定，除非任務明確要求。
3. 依變更執行根目錄 mvn test、前端 cd frontend && npm ci && npm run build，或根目錄 node --test scripts/noodle/*.test.mjs helpdesk-ai/scripts/*.test.mjs。RAG 以離線測試優先。未獲授權不得呼叫付費模型或連線真實工單服務。
4. 執行 git diff --check，審查差異並只提交相關檔案。回報變更、命令、結果、未驗證項目與風險。驗證失敗不得宣稱完成。交給 Noodle 人工審核，不自行合併、推送、部署或清理工作樹。
