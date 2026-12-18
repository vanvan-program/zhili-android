<div align="center">

[简体中文](README.md) | [繁體中文](README.zh-TW.md) | English

# Zhili (智理)

**Local-first Android AI chat organizer, categorized archive, unified schedule, and native reminder app**

[![Release](https://img.shields.io/github/v/release/vanvan-program/zhili-android?style=flat-square&label=Release&color=2563eb)](https://github.com/vanvan-program/zhili-android/releases/latest)
[![Android](https://img.shields.io/badge/Android-8.0%2B-3ddc84?style=flat-square&logo=android&logoColor=white)](#installation--updates)
[![Kotlin](https://img.shields.io/badge/Kotlin-Android-7f52ff?style=flat-square&logo=kotlin&logoColor=white)](#building-from-source)
[![License: AGPL v3](https://img.shields.io/badge/License-AGPL%20v3-blue?style=flat-square)](LICENSE)

[Download APK](https://github.com/vanvan-program/zhili-android/releases/latest) · [Screenshots](#screenshots) · [Features](#features) · [Privacy & Data](#privacy--data) · [Building from Source](#building-from-source) · [Issues](https://github.com/vanvan-program/zhili-android/issues)

</div>

---

Send everyday chats, plans, or quick ideas to **Zhili**, and it automatically extracts **tasks, schedules, notes, courses, habits, and checklists** into editable cards. Once confirmed, items are archived by category with full source-message traceability, and time-bound items trigger native Android reminders.

## Screenshots

| Today | Schedule | Chat | Archive | Settings |
| :---: | :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/today.png" alt="Today" width="185" /> | <img src="docs/screenshots/timetable.png" alt="Weekly Schedule" width="185" /> | <img src="docs/screenshots/chat.png" alt="AI Chat" width="185" /> | <img src="docs/screenshots/archive.png" alt="Archive" width="185" /> | <img src="docs/screenshots/settings.png" alt="Settings" width="185" /> |

## Features

### 1. AI Chat Organization & Native Reminders

- **Multi-Format Input**: Type directly, paste chat logs, attach images or PDFs, import text files, or add web links.
- **Structured Cards**: Extracts editable cards with batch confirmation and session filtering. Works offline with local rule-based parsing for explicit quick notes and reminders even without an AI model configured.
- **Resilient Long Conversations**: Filters malformed entries, auto-requests format repair when needed, trims extra context on token-limit errors, starts fresh sessions when conversations grow long, and supports cross-session full-text search.
- **Native System Reminders**: Schedules Android notifications with quick actions to complete, snooze 30 minutes, or continue chatting with that item attached.

### 2. Today Dashboard, Archive & Reviews

- **Today Dashboard**: Swipe across days or jump by date to view tasks, habits (including streak backfill), classes, and overdue rollover, with collapsible completed items.
- **Custom Categories & Search**: Full search across titles, bodies, checklist sub-items, categories, and tags; check off matched checklist items inline; ask AI over archived items with source-message tracing.
- **Habits & Export**: Daily/weekday habit check-ins, scheduled evening reviews (with DND support), Markdown/CSV export, and system calendar export.

### 3. Unified Schedule & Timetable Tools

- **Week / Day / To-Do Views**: Unified view of classes, events, and all-day items with horizontal swipe navigation, adaptive weekend display, type/keyword hide filters, and an "Undated" task group.
- **Multi-Source Timetable Import**: Import from **school web portals, Excel (XLS/XLSX), PDF, images (on-device offline OCR), WakeUp, CSV, and van-schedule backups**; supports multiple timetables, odd/even weeks, single-class rescheduling, pre-class reminders, and image export.
- **Offline Holidays & Schedule Q&A**: Bundles Mainland China 2025–2027 holiday/makeup-day data; optionally attach schedule or system calendar context in chat to ask about class times and conflicts.

### 4. Home Screen Widgets

- Widgets for **Today's Reminders**, **To-Do List**, **Habit Check-in**, and **Quick Capture**, plus timetable-bound **Today's Classes**, **Today & Tomorrow**, and **Next Class** widgets.

<details>
<summary><strong>Latest Highlights (1.2.23: Checklist Search, Undated Tasks & Edit Guard)</strong></summary>

- Search checklist sub-items directly in Archive and check off matching steps inline, with keyword snippets for long entries.
- Separate retained inputs for local search and "Ask AI" (selects up to 8 matching archive records per question while preserving draft text and attachments).
- Batch confirmation supports Select All, Clear, and session scope switching; history search supports highlighting, paging, and retry.
- Navigating to "More Fields" preserves unsaved edits and prompts before discarding changes on exit.
- Added "Undated" group in Schedule → To-Do and direct hour/minute entry in the time picker.

</details>

## Installation & Updates

1. Download the latest APK from [**Releases**](https://github.com/vanvan-program/zhili-android/releases/latest) (ARM64 package recommended for 64-bit devices; universal package for 32-bit or unknown architectures; both include offline Chinese/English OCR and `SHA256SUMS`).
2. Requires **Android 8.0+** (`arm64-v8a` / `armeabi-v7a`) and **Android System WebView**.
3. Official signed builds upgrade in place while preserving data, settings, and keys. Export a migration backup before upgrading; do not downgrade over a newer database.
4. Built-in updater (`Settings → About & Updates → Check for Updates`) auto-selects GitHub or mirrors and verifies file size, SHA-256, package name, version, and signature before installing.

## Quick Start

1. **Capture via Chat**: Send a message in AI Chat (e.g., *"Remind me to submit the lab report tomorrow at 3 PM"*), review the generated card, and tap Save.
2. **Configure a Model (BYOK)**: Open `More → Text Model` to configure DeepSeek, Alibaba Bailian, OpenAI, or any OpenAI-compatible endpoint with your own API key (vision model can be configured separately).
3. **Import a Timetable**: Open `Schedule → Course Tools` to create or import a timetable from Web / Excel / PDF / Image and enable class reminders.

## Device Migration Backup

Export a ZIP backup in `Settings → Backup & Export → Migration Backup` on your old device and restore it on the new device to migrate chats, archives, pending cards, habits, and timetables. Backups are unencrypted—store them safely. Model API keys, notification/exact-alarm permissions, external attachment files, and custom wallpapers must be set up again on the new device.

## Privacy & Data

- **Local-First Storage**: Chats, archives, and timetables stay in private app storage; API keys are encrypted with **Android Keystore**.
- **Direct BYOK Requests**: Model requests go directly from your device to your chosen provider with no third-party relay; vision attachments only send selected images or PDF pages.
- **On-Device Offline Parsing**: Excel, PDF, and image OCR run locally on your device.
- **Opt-In Context**: Schedule summary and system calendar context are off by default; when enabled, only relevant date titles and times are attached (up to 24 calendar events per turn).

## Building from Source

### Prerequisites

- **JDK 21** · **Android Compile SDK 37** · Included Gradle Wrapper

```powershell
# Build debug APK (output in app/build/outputs/apk/debug/)
.\gradlew.bat :app:assembleDebug

# Run timetable domain and app unit tests
.\gradlew.bat :core:domain:test :app:testReleaseAuditUnitTest
```

> Official signed APKs are published on [Releases](https://github.com/vanvan-program/zhili-android/releases/latest). Self-signed builds require the same keystore for subsequent in-place upgrades.

### Directory Structure

```text
zhili-android/
├── app/                # Main Zhili app (AI chat, dashboard, archive, reminders, WebView bridge)
├── core/               # Timetable domain logic & data layer
├── softglass/          # Soft-glass material effects for timetable & widgets
└── docs/screenshots/   # README preview screenshots
```

## License & Acknowledgments

- Licensed under **[GNU Affero General Public License v3.0 (AGPL-3.0)](LICENSE)**.
- Timetable module integrated from [van-schedule](https://github.com/vanvan-program/van-schedule) (`0.5.32`, GPL-3.0), with UI/widget enhancements ported from [NexioSchedule](https://github.com/HaoZai000/NexioSchedule) (AGPL-3.0) and [softglass](https://github.com/HaoZai000/softglass) (Apache-2.0).
- Full third-party notices and license texts are in [THIRD_PARTY_NOTICES.md](licenses/course/THIRD_PARTY_NOTICES.md) and [app/src/main/assets/licenses/](app/src/main/assets/licenses/).
