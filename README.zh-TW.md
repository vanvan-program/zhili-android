<div align="center">

[简体中文](README.md) | 繁體中文 | [English](README.en.md)

# 智理 (Zhili)

**Android 本機優先的 AI 對話整理、分類歸檔、統一排程與系統提醒應用程式**

[![Release](https://img.shields.io/github/v/release/vanvan-program/zhili-android?style=flat-square&label=Release&color=2563eb)](https://github.com/vanvan-program/zhili-android/releases/latest)
[![Android](https://img.shields.io/badge/Android-8.0%2B-3ddc84?style=flat-square&logo=android&logoColor=white)](#安裝與升級)
[![Kotlin](https://img.shields.io/badge/Kotlin-Android-7f52ff?style=flat-square&logo=kotlin&logoColor=white)](#從原始碼建置)
[![License: AGPL v3](https://img.shields.io/badge/License-AGPL%20v3-blue?style=flat-square)](LICENSE)

[下載安裝包](https://github.com/vanvan-program/zhili-android/releases/latest) · [介面預覽](#介面預覽) · [核心功能](#核心功能) · [隱私與資料](#隱私與資料) · [從原始碼建置](#從原始碼建置) · [問題回報](https://github.com/vanvan-program/zhili-android/issues)

</div>

---

把日常聊天、計畫安排或突發靈感直接傳給智理，它會自動擷取**待辦、排程、筆記、課程、習慣與清單**並產生可編輯的整理卡。確認存入後，事項會依分類歸檔並保留原話溯源，附帶時間的安排則會自動觸發 Android 系統本機提醒。

## 介面預覽

| 今日 | 排程 | 對話 | 歸檔 | 設定 |
| :---: | :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/today.png" alt="今日" width="185" /> | <img src="docs/screenshots/timetable.png" alt="週行程" width="185" /> | <img src="docs/screenshots/chat.png" alt="對話整理" width="185" /> | <img src="docs/screenshots/archive.png" alt="歸檔" width="185" /> | <img src="docs/screenshots/settings.png" alt="設定" width="185" /> |

## 核心功能

### 1. AI 對話整理與本機提醒

- **多類型輸入**：支援直接輸入文字、貼上聊天紀錄、附加圖片 / PDF、匯入文字檔與新增網頁連結。
- **結構化整理卡**：自動拆解為可編輯卡片，支援一鍵批次確認與依工作階段篩選；未設定模型時，亦可透過本機規則處理明確速記與單條提醒。
- **容錯與長對話管理**：自動過濾無效卡片或請求模型修正格式，內容過長時自動精簡附加資料重試；長對話自動開啟新工作階段，支援跨工作階段搜尋歷史內文與失敗訊息重試。
- **系統本機提醒**：附帶時刻的事項自動排程 Android 系統通知，支援通知列快速完成、延後 30 分鐘或帶著該事項繼續對話。

### 2. 今日看板、歸檔與覆盤

- **今日看板**：支援左右滑動換日或點擊日期跳轉，集中顯示當日待辦、習慣打卡（含補填連續天數）、課程與逾期順延，支援摺疊已完成項目。
- **自訂分類與檢索**：支援自訂分類管理、多欄位搜尋（標題、內文、清單子項、分類、標籤）、清單子項直接勾選、AI 歸檔問答與原話溯源。
- **習慣與匯出**：內建每日 / 工作日習慣打卡與晚間定時覆盤（支援勿擾時段），支援匯出 Markdown / CSV 或匯入系統行事曆。

### 3. 統一排程與課程工具

- **週行程 / 單日 / 待辦檢視**：依星期統一顯示課程、排程與全天事項，支援橫滑換週/換日、週末顯示自適應、依類型/關鍵字隱藏規則，以及「未定日期」待辦分組。
- **多管道課表匯入**：支援從**教務網頁、Excel（XLS/XLSX）、PDF、圖片（本機離線 OCR）、WakeUp、CSV 及 van課表備份**匯入，支援多份課表、單雙週、單次調停課、課前提醒與週課表圖片匯出。
- **離線假日與排程問答**：內建中國大陸 2025–2027 年放假與調休資料；對話頁可按需勾選附加排程/課表或手機行事曆，直接詢問節次時間、衝突檢查與未來安排。

### 4. 桌面小工具

- 提供「今日提醒」「待辦清單」「習慣打卡」「快捷紀錄」以及可獨立綁定課表的「今日課程」「今日與明日」「下一節課程」小工具，支援直接打卡與發起對話。

<details>
<summary><strong>最新版本亮點（1.2.23：清單搜尋、未定日期與編輯保護）</strong></summary>

- 歸檔支援搜尋清單子項並直接勾選命中步驟，長內文會高亮顯示關鍵字上下文。
- 本機搜尋與「問 AI」獨立保留輸入；主動提問會從全部歸檔選取最多 8 筆符合紀錄交給模型，並保留輸入框待發文字與附件。
- 批次確認支援全選、清空與切換工作階段範圍；歷史訊息搜尋支援高亮、翻頁與失敗重試。
- 編輯紀錄進入「更多欄位」保留已修改內容，未儲存離開前彈窗確認。
- 「排程 → 待辦」新增「未定日期」分組與時段切換箭頭；時間選擇器支援直接輸入時/分並可清空可選時間。

</details>

## 安裝與升級

1. 前往 [**Releases**](https://github.com/vanvan-program/zhili-android/releases/latest) 下載最新版 APK（64 位元 ARM 手機建議選較小的 ARM64 包，32 位元或不確定架構選通用包；兩版均內建中英文離線 OCR，附帶 `SHA256SUMS` 校驗）。
2. 系統需求：**Android 8.0 及以上**（`arm64-v8a` / `armeabi-v7a`），對話與看板依賴系統元件 **Android System WebView**。
3. 同簽章的「智理」或「拾語」舊版可直接覆蓋安裝並保留原有資料、設定與金鑰；升級前建議先於「設定 → 資料備份與匯出 → 換機備份」保存備份，升級後請勿直接降級覆蓋舊版。
4. 支援應用內更新（「設定 → 關於與版本更新 → 檢查更新」），自動測速切換 GitHub 與鏡像來源，安裝前嚴格核對大小、SHA-256、套件名稱、版本與簽章。

## 快速上手

1. **對話錄入**：在「AI 對話」輸入安排（例如 *「明天下午三點提醒我交實驗報告」*），確認整理卡後點擊「存入」即可歸檔並安排提醒。
2. **設定模型（BYOK）**：點對話頁右上角「更多 → 文字模型」，選擇 DeepSeek、阿里雲百煉（北京）、OpenAI 或自訂相容介面，填入 API Key 並測試啟用；視覺模型可單獨設定。
3. **匯入課表**：前往「排程 → 課程工具」新建或透過教務網頁 / Excel / PDF / 圖片匯入課表，按需開啟課前提醒。

## 換機備份

於舊手機「設定 → 資料備份與匯出 → 換機備份」匯出 ZIP，在新手機「還原換機備份」核對預覽後還原，可完整遷移對話、歸檔、待確認卡、習慣打卡、課表與關聯資料。備份檔未加密，請妥善保管；新裝置需重新填寫模型金鑰並授權通知與準時提醒，外部附件原檔與自選桌布需另行複製。

## 隱私與資料

- **本機優先儲存**：對話紀錄、歸檔事項與課表皆儲存於裝置應用私有目錄，模型 API Key 由 **Android Keystore** 加密儲存。
- **按需直連請求**：啟用模型後由手機直連使用者自行設定的模型服務商，無第三方中轉伺服器；視覺附件僅傳送所選圖片或 PDF 頁面。
- **本機離線解析**：Excel、PDF 與圖片 OCR 皆於本機離線完成；僅在開啟教務網頁或主動新增網頁資料時連線至對應網址。
- **精細化上下文開關**：附加排程摘要與手機行事曆預設皆為關閉；手動開啟後僅按需傳送相關日期的必要標題與時間資訊（行事曆單輪最多 24 筆）。

## 從原始碼建置

### 環境需求

- **JDK 21** · **Android Compile SDK 37** · 倉庫內附 Gradle Wrapper

```powershell
# 建置除錯版 APK（輸出位於 app/build/outputs/apk/debug/）
.\gradlew.bat :app:assembleDebug

# 執行課表領域與主應用單元測試
.\gradlew.bat :core:domain:test :app:testReleaseAuditUnitTest
```

> 公開原始碼可自行編譯除錯；官方簽章安裝包請自 [Releases](https://github.com/vanvan-program/zhili-android/releases/latest) 取得，自行簽章的安裝包需使用同一憑證進行後續覆蓋升級。

### 目錄結構

```text
zhili-android/
├── app/                # 智理主應用模組（對話整理、看板、歸檔、提醒、WebView 橋接）
├── core/               # 課程領域邏輯與資料層
├── softglass/          # 課程與桌面小工具使用的柔光玻璃效果
└── docs/screenshots/   # README 介面預覽截圖
```

## 開源協議與致謝

- 本倉庫基於 **[GNU Affero General Public License v3.0 (AGPL-3.0)](LICENSE)** 開源。
- 課表模組整合自 [van课表](https://github.com/vanvan-program/van-schedule)（`0.5.32`，GPL-3.0），其中視覺、互動與桌面小工具增強部分移植自 [NexioSchedule](https://github.com/HaoZai000/NexioSchedule)（AGPL-3.0）並整合了 [softglass](https://github.com/HaoZai000/softglass)（Apache-2.0）。
- 完整第三方元件署名與授權文本見 [第三方聲明](licenses/course/THIRD_PARTY_NOTICES.md) 與 [授權文本目錄](app/src/main/assets/licenses/)。
