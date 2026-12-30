# 週王掉落紀錄

記錄每隻角色每週（每月）打了哪些王、掉了什麼，並統計全年掉落。角色由使用者自己查詢加入，沒有寫死。

沒登入時資料只存在自己的瀏覽器（localStorage）；用Google登入後存到Firebase，可跨裝置同步。

線上：https://jerry900529.github.io/maple-boss-log/

## 執行方式
使用Nuxt 4（Vue 3），需要Node.js（目前以本機的Node版本測試）。
```bash
npm install        # 第一次使用
npm run dev        # http://localhost:3200
npm test           # 核心測試
npm run generate   # 輸出靜態網站到.output/public
```
- 本機的角色查詢由`server/api/lookup.get.js`處理：環境變數有`NEXON_API_KEY`時直接查Nexon（每次2次呼叫）；沒有就使用MS網站已上線的查詢服務（每次約27次呼叫，約10秒，快取6小時）。
- 開發伺服器只綁`127.0.0.1`，其他裝置連不到。
- 推送到`main`後，`.github/workflows/deploy.yml`會自動測試、輸出並部署到GitHub Pages。線上沒有後端，角色查詢使用MS專案的Cloudflare Worker。
- 右下角按鈕切換白天／深夜模式，選擇會記在瀏覽器。

## 規則
- 每週四00:00、每月1日00:00（台北時間）重置。
- 跨年的那一週算在有1/1的那一年：2027年是2026/12/31～2027/12/29，共52週。
- 同一隻角色、同一週期、同一隻王只會有一筆紀錄。
- 每隻角色每週最多12隻每週王；每月王不佔名額。
- 結晶石收入由使用者自己輸入，每隻角色每週一個數字，單位億；沒填和0不同，平均只計算有填的週次。
- 撿寶輪替由一個人記錄：成員從自己的角色挑選或查詢隊友加入，隊友不會出現在本週表格與統計。
- 隊友用Google登入並加入自己的角色後，可申請查看包含該角色的隊伍；隊長同意後只能看、不能改。掉落與收入永遠只有本人看得到。
- 掉落率＝有掉該物品的場次÷擊殺次數。

## 資料夾結構
| 路徑 | 作用 |
|---|---|
| `app/pages/` | 五個頁面：本週、統計、撿寶、紀錄、角色 |
| `app/components/` | 對話框、表格格子、圖示、日夜切換等元件 |
| `app/composables/useBook.js` | 全站共用的資料與操作 |
| `app/assets/main.css` | 樣式，白天與深夜的顏色都在最上面 |
| `shared/bosses.js` | 王、難度與掉落清單（台服v284），改版時更新這裡，`id`不要改 |
| `shared/icons.js`、`public/img/` | 王與物品圖示（Nexon遊戲美術，取自MapleKit）。刪掉`img/`會自動改回純文字 |
| `shared/week.js`、`shared/stats.js` | 週期與統計計算 |
| `shared/meso.js` | 結晶石收入的輸入解析與顯示 |
| `shared/team.js` | 撿寶輪替計算 |
| `shared/store.js` | 未登入時的資料存取（瀏覽器） |
| `shared/cloud.js` | 登入後的資料存取（Firestore），方法和`store.js`相同，資料格式寫在檔案開頭 |
| `app/composables/useAccount.js`、`shared/firebase-config.js` | Google登入與Firebase設定（和MS撿寶頁共用`whoms-a745d`） |
| `firebase/firestore.rules` | 資料庫規則，含MS舊撿寶頁的規則。**不會自動部署**，修改後要自己貼到Firebase主控台 |
| `shared/lookup.js`、`server/api/` | 角色查詢，`server/`只在本機使用 |
| `test/` | 核心測試 |

## 尚未完成
Worker輕量查詢（目前線上每次查詢約用27次API額度）。

王與掉落清單參考[MapleKit](https://maple-kit.com/data/bosses)，使用其名稱與圖示。圖示版權屬於Nexon，如需撤下，刪除`public/img/`即可改回純文字。
