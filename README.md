# Bible Study Portal

講道音檔彙整網站（GitHub Pages：https://dx04l.github.io/BibleStudy/）。

## 架構

| 檔案 | 用途 |
|---|---|
| `index.html` | 首頁，系列卡片由資料產生 |
| `series.html?id=<系列代號>` | 單一系列頁（所有系列共用一個模板） |
| `admin-bible-study.html` | 後台：新增／編輯／排序系列與講道 |
| `js/bs-data.js` | 資料層：讀 Firestore，讀不到就用 `data/bible-study.json` |
| `data/bible-study.json` | 內建資料（後台「匯入」的來源，也是 Firestore 讀不到時的備援） |
| `esther.html` 等 5 個舊頁 | 轉址到 `series.html`，保留 `#錨點`，舊分享連結不會壞 |

資料存在 LinFamily 的 Firebase 專案（`linfamily-31cb6`）：

- `bible_study_series/{id}`：name, title, subtitle, tagline, pageTitle, bgImage, accent, dark, order, published
- `bible_study_sermons/{id}`：seriesId, order, chapter, title, verse, desc, date, published, parts[]
  - `parts[]`：`{ id, label, audio }`，`audio` 只存來源＋id，網址由 `audioUrl()` 組出：
    - `{ provider: 'archive', item, file }` → `https://archive.org/download/{item}/{file}`（穩定網址，不寫死 ia/dn 主機）
    - `{ provider: 'drive', fileId }` → Google Drive 分享頁（不能頁內播放，暫時用）
    - `{ provider: 'url', url }`
    - `null` → 顯示「待續」

權限：公開可讀已發布的資料；寫入只限 LinFamily admin（規則在 LinFamily repo 的 `firestore.rules`）。

## 第一次上線要做的事（Firebase 主控台）

1. Authentication → 設定 → 已授權網域：新增 `dx04l.github.io`。
2. Firestore → 規則：貼上 LinFamily repo 更新後的 `firestore.rules` 並發布。
3. 開 `admin-bible-study.html`，用 LinFamily admin 帳號登入，按「匯入目前網站上的全部講道」。

## 新增一篇講道

後台選系列 →「＋ 新增講道」→ 填標題、經文、說明 → 音檔欄填 archive.org 項目代號（例：`LISTEN NOW | clcseniors-261126`），儲存時會用 archive.org Metadata API 自動找出 mp3；也可以貼任何 archive.org 網址 → 儲存。
