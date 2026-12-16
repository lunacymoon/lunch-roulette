# 🍱 今天吃什麼？午餐輪盤

每天中午最難的問題：「今天吃什麼？」交給輪盤決定吧！

一個純 HTML / CSS / 原生 JavaScript 打造的午餐輪盤小工具，不需要任何建置步驟、沒有外部相依套件，直接丟上 GitHub Pages 就能用。

**🔗 線上試玩：<https://lunacymoon.github.io/lunch-roulette/>**

> 📸 截圖：_（待補）_ 之後可將截圖放在 `docs/screenshot.png` 並在此處引用。

## ✨ 功能

- **Canvas 轉盤**：平滑的 ease-out 減速動畫、指針會隨著經過的格子跳動，抽中後灑彩帶慶祝 🎉
- **自訂選項**：新增 / 刪除選項，可用逗號或頓號一次新增多個（最多 40 個）
- **懶人包**：一鍵套用「便當 / 麵 / 火鍋 / 速食 / 早午餐」
- **權重**：每個選項可設定 ×1～×5 權重，扇形大小與顯示的抽中機率會跟著變
- **排除最近吃過**：按下「就吃這個！」會記錄下來，可設定排除最近 N 次吃過的選項（全部都吃過時會自動放寬）
- **分享連結**：選項清單編碼在網址 `#` 後面，朋友打開就是同一個轉盤，不需要後端
- **自動儲存**：選項、紀錄與設定存在瀏覽器的 `localStorage`
- **貼心細節**：
  - 介面為繁體中文，手機優先的響應式設計
  - 依系統設定自動切換深色 / 淺色模式（`prefers-color-scheme`）
  - 無障礙：所有按鈕皆有標籤、結果透過 `aria-live` 朗讀、支援鍵盤操作
  - 尊重 `prefers-reduced-motion`：減少動態效果時直接顯示結果、不灑彩帶

## 🚀 本機執行

因為使用 ES modules，請透過本機伺服器開啟（直接雙擊 `index.html` 會被瀏覽器擋下）：

```bash
cd lunch-roulette
python3 -m http.server 8000
```

然後打開 <http://localhost:8000/>。

## 🧪 測試

核心邏輯（加權抽選、排除最近吃過、網址編碼／解碼、轉盤角度計算）都放在純函式模組 `js/logic.js`，不依賴 DOM。

不需要 Node.js：啟動本機伺服器後打開 <http://localhost:8000/tests.html>，就會在瀏覽器中執行所有測試並顯示結果。

## 📁 專案結構

```
lunch-roulette/
├── index.html          # 主頁面
├── tests.html          # 瀏覽器內測試頁
├── favicon.svg
├── css/style.css       # 樣式（含深色模式、減少動態）
├── js/
│   ├── app.js          # 介面與互動
│   ├── logic.js        # 純邏輯（可測試）
│   ├── wheel.js        # Canvas 轉盤繪製
│   ├── confetti.js     # 彩帶特效
│   └── tests.js        # 測試案例
└── .github/workflows/pages.yml  # 部署到 GitHub Pages
```

## 🌐 部署

推送到 `main` 分支後，GitHub Actions（`.github/workflows/pages.yml`）會自動部署到 GitHub Pages。
第一次使用請到 repo 的 **Settings → Pages**，將 **Source** 設為 **GitHub Actions**。

## 🔗 分享網址格式

```
https://lunacymoon.github.io/lunch-roulette/#l=<encodeURIComponent("牛肉麵*2|水餃|拉麵")>
```

選項之間以 `|` 分隔，`*數字` 代表權重（省略即為 1）。

## 📄 授權

[MIT](LICENSE) © 2026 lunacymoon
