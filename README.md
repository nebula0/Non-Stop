# Non-stop

在 Claude 裡讀論文或投影片的單頁互動工具:依序分段閱讀、限時作答(停筆就清空)、Claude 出題、追問、批改和解釋。

- 主程式只有一個檔案:`index.html`,以 Claude artifact 發布。`lectures/` 可以另外放自己的講義。
- 呼叫 Claude 用平台的 `sample` 能力(`{sample:{images:true}}`),用量算在使用者自己的帳號。
- 下載紀錄用 `downloads`,雲端同步用 `db`。兩個都可以不宣告,頁面會自動略過。
- 外部元件:pdf.js、JSZip、KaTeX、marked(cdnjs);DOMPurify、OpenCC(jsDelivr)。

## 發布
每次修改先 commit,再發布到 artifact,版本說明和 commit 訊息對應。

## 這個 fork 加了什麼
- 每段閱讀時間可以設定:快選,或自訂 5 到 1800 秒。
- 按了「結束整份」還可以繼續。
- 批改後附「參考回答」。
- Markdown 照 `##`、`###` 標題分段,圖和圖說留在同一段。「重點整理」「自我檢查」「答案」不出題,讀完在總結頁顯示。
- 首頁「我的講義」可以直接打開內附的講義。
- 問答紀錄存在瀏覽器,可以下載成 `.md`,也可以同步到 artifact 的資料庫。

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

講義裡的圖寫成 `![](lectures/unitA/fig1.png)`,下一段接圖說,用「圖 1:」開頭。檔名只用英文、數字、`-`、`_`、`.`。

`.gitignore` 已經排除 `lectures/`,講義不會進版本庫。

## 雲端同步的權限
紀錄存在 `recs/`。只給自己看時,宣告成:

```json
{"db": {"rules": [{"path": "", "read": "owner", "write": "owner"}]}}
```
