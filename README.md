# 孕期與寶寶準備計畫

這是一個純前端靜態網站，可直接部署到 GitHub Pages。

## 檔案

- `index.html`：網站主頁
- `style.css`：網站樣式
- `app.js`：互動、孕週計算與本機儲存
- `data.json`：所有行程、待辦與購物資料

## 使用方式

### GitHub Pages

1. 建立新的 GitHub repository。
2. 上傳本資料夾內的四個檔案。
3. 進入 repository 的 **Settings**。
4. 選擇 **Pages**。
5. Source 選擇 **Deploy from a branch**。
6. Branch 選擇 `main`，資料夾選擇 `/root`。
7. 儲存後等待 GitHub Pages 產生網址。

### 本機預覽

由於網站會讀取 `data.json`，請使用本機伺服器開啟。

如果電腦有 Python，可在此資料夾執行：

```bash
python -m http.server 8000
```

再打開：

```text
http://localhost:8000
```

## 修改資料

所有行程、待辦與購物資料都集中在 `data.json`。

建議主要修改：

- `meta`：預產期、醫院、月子中心
- `milestones`：時間軸
- `categories`：五大類待辦
- `shopping`：用品採買
- `daycare.questions`：托嬰電話詢問清單

## 注意

- 勾選狀態與預算儲存在目前瀏覽器的 Local Storage。
- 更換手機、瀏覽器或清除網站資料後，勾選狀態不會自動同步。
- 醫療日期以產檢醫師安排為準。
