# Non-stop

在 Claude 裡讀論文或投影片的單頁互動工具:依序分段閱讀、限時作答(停筆就清空)、Claude 出題、追問、批改和解釋。

- 以 Claude artifact 發布。要發布的檔案:`index.html`、`css/`、`js/`(一起放進同一個 artifact);要附講義時再加 `lectures/`。
- 呼叫 Claude 用平台的 `sample` 能力(`{sample:{images:true}}`),用量算在使用者自己的帳號。
- 下載紀錄用 `downloads`,雲端同步用 `db`。兩個都可以不宣告,頁面會自動略過。
- 外部元件:pdf.js、JSZip(cdnjs);KaTeX、DOMPurify、OpenCC(jsDelivr)。Markdown 的排版不靠外部元件,由 `js/markdown.js` 自己畫。

## 支援的內容
- 檔案:PDF、PPTX、Markdown、HTML、TXT。
- 貼上:文章、Markdown、從網頁複製的內容、HTML 原始碼。HTML 會先轉成 Markdown(`js/markdown.js`)。
- 網址不能直接抓(平台不讓頁面連外),會提示改用複製或下載 PDF。

## 待讀清單
存在瀏覽器的 IndexedDB(`js/queue.js`,最多 10 篇,PDF 連原檔一起存),不跨裝置同步。一次放多個檔案會直接進清單。

## 這個 fork 加了什麼
- 每段閱讀時間可以設定(`js/setup.js`):快選,或自訂 5 到 1800 秒。
- 停筆幾秒就清空可以設定:快選 8、15、30 秒,或自訂 3 到 120 秒;語音模式至少 15 秒。打了第一個字才開始算停筆,題目出現 60 秒都沒打會提醒一次。
- 批改附加項目(`js/flow.js`、`js/prompts.js`):列出這段的要點,說到的每一點附上你寫的那一句;「參考回答」預設收起來;之前讀過的講義留下的缺口,這次說清楚了會標「補回來」。
- 首頁「我的講義」可以直接打開內附的講義。Markdown 的圖放在 `lectures/` 底下,點圖可以放大;圖和圖說留在同一段,本段提到別段的圖時會一起顯示。「重點整理」「自我檢查」「答案」「相關筆記」不出題,前三個讀完在總結頁顯示。
- 完整問答紀錄(`js/records.js`):每答一題就存在瀏覽器(IndexedDB),可以下載成 `.md`(用 `downloads`),也會同步到 artifact 的資料庫 `recs`,一份紀錄一個文件。首頁「讀過的 N 份」會把這些紀錄和舊的雲端文件一起列出。
- 按了「提早結束」之後,總結頁和首頁都可以從沒讀的那一段繼續,紀錄接著更新。

## 發布
每次修改先 commit,再發布到 artifact,版本說明和 commit 訊息對應。

## 放自己的講義
和 `index.html` 一起發布到同一個 artifact:

```
lectures/index.json
lectures/unitA.md
lectures/unitA/fig1.png
```

`lectures/index.json`:

```json
[{"unit": "A", "title": "單元 A 標題", "file": "lectures/unitA.md"}]
```

講義裡的圖寫成 `![](lectures/unitA/fig1.png)`(寫成 `![](unitA/fig1.png)` 也可以),下一段接圖說,用「圖 1:」開頭。不在 `lectures/` 底下的圖不會顯示。檔名只用英文、數字、`-`、`_`、`.`。

`.gitignore` 已經排除 `lectures/`,講義不會進版本庫。

## 雲端同步的權限
紀錄存在 `recs/`。只給自己看時,宣告成:

```json
{"db": {"rules": [{"path": "", "read": "owner", "write": "owner"}]}}
```
