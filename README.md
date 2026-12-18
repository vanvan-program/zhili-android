<div align="center">

简体中文 | [繁體中文](README.zh-TW.md) | [English](README.en.md)

# 智理 (Zhili)

**Android 本地优先的 AI 对话整理、分类归档、统一日程与系统提醒应用**

[![Release](https://img.shields.io/github/v/release/vanvan-program/zhili-android?style=flat-square&label=Release&color=2563eb)](https://github.com/vanvan-program/zhili-android/releases/latest)
[![Android](https://img.shields.io/badge/Android-8.0%2B-3ddc84?style=flat-square&logo=android&logoColor=white)](#安装与升级)
[![Kotlin](https://img.shields.io/badge/Kotlin-Android-7f52ff?style=flat-square&logo=kotlin&logoColor=white)](#从源码构建)
[![License: AGPL v3](https://img.shields.io/badge/License-AGPL%20v3-blue?style=flat-square)](LICENSE)

[下载安装包](https://github.com/vanvan-program/zhili-android/releases/latest) · [界面预览](#界面预览) · [核心功能](#核心功能) · [隐私与数据](#隐私与数据) · [从源码构建](#从源码构建) · [问题反馈](https://github.com/vanvan-program/zhili-android/issues)

</div>

---

把日常聊天、计划安排或突发灵感直接发给智理，它会自动提取**待办、日程、笔记、课程、习惯与清单**并生成可编辑的整理卡。确认存入后，事项按分类进入归档并保留原话溯源，带时间的安排自动触发 Android 系统本地提醒。

## 界面预览

| 今日 | 日程 | 对话 | 归档 | 设置 |
| :---: | :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/today.png" alt="今日" width="185" /> | <img src="docs/screenshots/timetable.png" alt="周行程" width="185" /> | <img src="docs/screenshots/chat.png" alt="对话整理" width="185" /> | <img src="docs/screenshots/archive.png" alt="归档" width="185" /> | <img src="docs/screenshots/settings.png" alt="设置" width="185" /> |

## 核心功能

### 1. AI 对话整理与本地提醒

- **多类型输入**：支持直接输入文本、粘贴聊天记录、附带图片 / PDF、导入文本文件与添加网页链接。
- **结构化整理卡**：自动拆解为可编辑卡片，支持一键批量确认与按会话筛选；未配置模型时，也可通过本机规则直接处理明确速记与单条提醒。
- **容错与长对话管理**：自动过滤无效卡片或请求模型修正格式，上下文超限时自动精简附加资料重试；长对话自动开启新会话，支持跨会话搜索历史正文与失败消息重试。
- **系统本地提醒**：带时刻的事项自动安排 Android 系统通知，支持通知栏快捷完成、推迟 30 分钟或带着该事项继续对话。

### 2. 今日看板、归档与复盘

- **今日看板**：支持左右滑动换日或点击日期跳转，集中展示当日待办、习惯打卡（含补填连续天数）、课程与逾期顺延，支持折叠已完成项。
- **自定义分类与检索**：支持自定义分类管理、多字段检索（标题、正文、清单子项、分类、标签）、清单子项直接勾选、AI 归档问答与原话溯源。
- **习惯与导出**：内置每日 / 工作日习惯打卡与晚间定时复盘（支持免打扰），支持导出 Markdown / CSV 或导入系统日历。

### 3. 统一日程与课程工具

- **周行程 / 单日 / 待办视图**：按星期统一展示课程、日程与全天事项，支持横滑换周/换天、周末显示自适应、按类型/关键词隐藏规则，以及「未定日期」待办分组。
- **多渠道课表导入**：支持从**教务网页、Excel（XLS/XLSX）、PDF、图片（本机离线 OCR）、WakeUp、CSV 及 van课表备份**导入，支持多份课表、单双周、单次调停课、课前提醒与周课表图片导出。
- **离线节假日与日程问答**：内置中国大陆 2025–2027 年放假与调休数据；对话页可按需勾选附加日程/课表或手机日历，直接询问节次时间、冲突检查与未来安排。

### 4. 桌面小组件

- 提供「今日提醒」「待办清单」「习惯打卡」「快捷记录」以及可独立绑定课表的「今日课程」「今日与明日」「下一节课程」小组件，支持直接打卡与发起对话。

<details>
<summary><strong>最新版本亮点（1.2.23：清单搜索、未定日期与编辑保护）</strong></summary>

- 归档支持搜索清单子项并直接勾选命中步骤，长正文高亮展示关键词上下文。
- 本机搜索与「问 AI」独立保留输入；主动提问从全部归档中选取最多 8 条匹配记录交给模型，并保留输入框待发文字与附件。
- 批量确认支持全选、清空与切换会话范围；历史消息搜索支持高亮、翻页和失败重试。
- 编辑记录进入「更多字段」保留已修改内容，未保存退出前弹窗确认。
- 「日程 → 待办」新增「未定日期」分组与时段切换箭头；时间选择器支持直接输入时/分并可清空可选时间。

</details>

## 安装与升级

1. 前往 [**Releases**](https://github.com/vanvan-program/zhili-android/releases/latest) 下载最新版 APK（64 位 ARM 手机推荐更小的 ARM64 包，32 位或不确定架构选通用包；两版均内置中英文离线 OCR，附带 `SHA256SUMS` 校验）。
2. 系统要求：**Android 8.0 及以上**（`arm64-v8a` / `armeabi-v7a`），对话与看板依赖系统组件 **Android System WebView**。
3. 同签名的「智理」或「拾语」旧版可直接覆盖安装，保留原有数据、配置与密钥；升级前建议先在「设置 → 数据备份与导出 → 换机备份」保存备份，升级后请勿直接降级覆盖旧版。
4. 支持应用内更新（「设置 → 关于与版本更新 → 检查更新」），自动测速切换 GitHub 与镜像源，安装前严格校验大小、SHA-256、包名、版本与签名。

## 快速上手

1. **对话录入**：在「AI 对话」输入安排（例如 *“明天下午三点提醒我交实验报告”*），确认整理卡后点击「存入」即可归档并安排提醒。
2. **配置模型（BYOK）**：点对话页右上角「更多 → 文本模型」，选择 DeepSeek、阿里云百炼（北京）、OpenAI 或自定义兼容接口，填入 API Key 并测试启用；视觉模型可单独配置。
3. **导入课表**：前往「日程 → 课程工具」新建或通过教务网页 / Excel / PDF / 图片导入课表，按需开启课前提醒。

## 换机备份

在旧手机「设置 → 数据备份与导出 → 换机备份」导出 ZIP，在新手机「恢复换机备份」核对预览后恢复，可完整迁移对话、归档、待确认卡、习惯打卡、课表及关联数据。备份文件未加密，请妥善保管；新设备需重新填写模型密钥、授予通知与准时提醒权限，外部附件原件与自选壁纸需另行复制。

## 隐私与数据

- **本地优先存储**：对话记录、归档事项与课表均保存在设备应用私有目录，模型 API Key 由 **Android Keystore** 加密存储。
- **按需直连请求**：启用模型后由手机直连用户自行配置的模型服务商，无第三方中转服务器；视觉附件仅发送所选图片或 PDF 页面。
- **本机离线解析**：Excel、PDF 与图片 OCR 均在本机离线完成；仅在打开教务网页或主动添加网页资料时访问对应网址。
- **精细化上下文开关**：附加日程摘要与手机日历均默认关闭；手动开启后仅按需发送相关日期的必要标题与时间信息（日历单轮最多 24 条）。

## 从源码构建

### 环境要求

- **JDK 21** · **Android Compile SDK 37** · 仓库自带 Gradle Wrapper

```powershell
# 构建调试版 APK（输出位于 app/build/outputs/apk/debug/）
.\gradlew.bat :app:assembleDebug

# 运行课表领域与主应用单元测试
.\gradlew.bat :core:domain:test :app:testReleaseAuditUnitTest
```

> 公开源码可自行编译调试；官方签名安装包请从 [Releases](https://github.com/vanvan-program/zhili-android/releases/latest) 获取，自行签名的包需使用同一证书进行后续覆盖升级。

### 目录结构

```text
zhili-android/
├── app/                # 智理主应用模块（对话整理、看板、归档、提醒、WebView 桥接）
├── core/               # 课程领域逻辑与数据层
├── softglass/          # 课程与桌面组件使用的柔光玻璃效果
└── docs/screenshots/   # README 界面预览截图
```

## 开源协议与致谢

- 本仓库基于 **[GNU Affero General Public License v3.0 (AGPL-3.0)](LICENSE)** 开源。
- 课表模块集成自 [van课表](https://github.com/vanvan-program/van-schedule)（`0.5.32`，GPL-3.0），其中视觉、交互与桌面组件增强部分移植自 [NexioSchedule](https://github.com/HaoZai000/NexioSchedule)（AGPL-3.0）并集成了 [softglass](https://github.com/HaoZai000/softglass)（Apache-2.0）。
- 完整第三方组件署名与许可文本见 [第三方声明](licenses/course/THIRD_PARTY_NOTICES.md) 与 [许可文本目录](app/src/main/assets/licenses/)。
