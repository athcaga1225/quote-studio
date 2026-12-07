# 報價工作室

純前端報價編輯工具，以黑體排版產生 A4 PDF。資料保存在使用者自己的瀏覽器，不需要資料庫或後端。

## 本機使用

需要 Node.js 或 Python 3，以 HTTP 伺服器提供 `dist/`（請勿直接開啟 HTML 檔案）：

```sh
python3 -m http.server 3000 --directory dist
```

開啟 http://localhost:3000 。

## 功能

- 即時 A4 分頁預覽、符合頁面與 100% 比例切換；100% 模式可按住紙張拖曳。
- 群組與項目排序、跨群組移動、複製、刪除與復原。
- 即時計算小計、總額，瀏覽器自動儲存草稿。
- 另存 A4 PDF；支援時開啟另存新檔視窗，其餘瀏覽器下載 PDF。

## 原始碼

- `dist/app.v30.js`：報價資料與編輯器。
- `dist/frame.v36.js`：預覽同步、縮放、拖曳平移、另存 PDF。
- `dist/preview.v36.js`：Paged.js 分頁與預覽標亮。
- `dist/pdf-export.v36.js`：向量 PDF 與嵌入中文字型。
- `dist/table-rules.v22.js`：預覽與 PDF 共用表格線位置。
- `dist/style.v30.css`：報價單樣式。
- `dist/frame.v33.css`：App 介面樣式。

`dist/vendor/` 及 `dist/fonts/` 含第三方授權文件。範本資料在 app 檔案內；正式使用前可替換成自己的範本。

## 部署

本專案無建置步驟，直接部署 `dist/` 至靜態網站服務。`.openai/hosting.json` 記錄現有 Sites 網站識別，請勿在建立另一個網站時沿用該識別。

## 個人雲端同步

Google 登入僅允許 athcaga357@gmail.com；Firestore 權限必須另外發布根目錄 `firestore.rules`，前端限制不能取代資料庫安全規則。

在 Firebase 專案 quote-studio-e5764 啟用 Google 登入，新增授權網域 athcaga1225.github.io，建立正式模式 Firestore 並發布上述規則。網站登入後同步收款紀錄；未登入或連線失敗時保留本機待同步紀錄。既有本機紀錄可在清單內按「匯入原有本機紀錄」。報價草稿仍只存在目前瀏覽器。
