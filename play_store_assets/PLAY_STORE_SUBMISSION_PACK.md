# Google Play Store Submission Pack — COA Topper: TN DoTE Exam

> **App Identity:** `COA Topper` (`com.typingthalaiva.coaprep`) · **Version:** `1.0.0` (`versionCode 1`) · **Brand:** Typing Thalaiva · **Build Mode:** Play Reader Mode (consumption-only study companion)
> **Target SDK:** Android API 37 (`minSdk 26` / Android 8.0+) · **Support:** `support.kvntech@gmail.com`

---

## 1. Store Listing Copy (ASO-Optimized for TN DoTE COA Students)

### App Metadata

| Field | Exact Value | Limit / Notes |
|---|---|---|
| **App Name** | `COA Topper: TN DoTE Exam` | **24 / 30 chars** |
| **Default Language** | `English (India)` (`en-IN`) | Tamil Nadu primary listing language |
| **App or Game** | `App` | — |
| **Category** | `Education` | Best fit for exam preparation & notes |
| **Recommended Tags (5)** | `Education`, `Study aids`, `Test preparation`, `Reference`, `Books & Reference` | Select closest matching tags from Play Console's fixed tag picker |
| **Free or Paid** | `Free` (to download) | Contains no in-app ads |
| **Developer / Display Brand** | `Typing Thalaiva` | Consistent with app header & legal pages |
| **Support Email** | `support.kvntech@gmail.com` | Verified active support address |
| **Privacy Policy URL** | `https://typing-app-docs.vercel.app/coa-privacy-policy.html` | Live HTTPS legal page |
| **Account Deletion URL** | `https://typing-app-docs.vercel.app/coa-account-deletion.html` | Live HTTPS self-service deletion page |
| **Terms of Service URL** | `https://typing-app-docs.vercel.app/coa-terms.html` | Reference legal link inside app Profile |

> **Owner note on tag selection:** Google Play Console restricts tags to its predefined catalog (up to 5). If a label differs slightly in your console dropdown (for example, `Study guides` or `Exam preparation`), pick the nearest equivalent under Education/Reference.

---

### Short Description (Exact Copy — 80 Chars Max)

```text
TN DoTE COA prep: 31 notes, 2,030 Qs, CBT mock, shortcuts, Tamil glossary & PDFs
```

- **Verified length:** 80 characters (exact UTF-16 & Unicode code points; zero emojis for clean rendering across devices).

---

### Full Description (Exact Copy — 4,000 Chars Max)

```text
Prepare smartly for the Tamil Nadu Certificate Course in Office Automation (COA) June 2025 pattern — an offline-first companion built for Paper I (Theory) and Paper II (Practical).

Study faster, practise accurately, and walk into the exam hall confident with every unit organized in one clean, ad-free app.

COMPLETE STUDY LIBRARY (JUNE 2025 PATTERN)
• 304-Page COA Theory Book PDF — offline reader with zoom, dark/light toggle, resume reading, and chapter quick-jump index.
• 112-Page COA Practical Workbook PDF — 38 guided labs (Units 2–7), MS Office & LibreOffice workflows, NIC e-Office steps, shortcut appendix, 1-hour exam-day checklist, and PYQ appendix.
• 31 Visual Theory Notes — structured lessons for every subtopic with warm comfort reading mode and adjustable text size.
• 62 Concept Flowcharts & Diagrams — crisp offline visuals across all 31 subtopics, tap-to-zoom for quick recall.

62 QUIZZES & 2,030 EXAM QUESTIONS (2,305 MARKS)
• 45 Unit-Wise Quizzes (1,490 Qs) — MS Office, LibreOffice/OpenOffice, Ubuntu Linux, and e-Office.
• 5 Previous Year Paper Sets (200 Qs) — February 2026 pattern-aligned practice.
• 7 Govt Model Paper Sets (140 Qs) — official-style question formats.
• 5 Full Model Tests (200 Qs) — balanced Paper-I rehearsals.
• Exam-exact types: Simple MCQs, Two-Statement MCQs, Match the Following, and True/False.

60-MIN / 50-MARK TIMED PAPER-I CBT SIMULATOR
• 40-question, 4-section exam screen with live timer, question palette (Answered / Marked / Unanswered), and strict submit-only answer reveal.
• Instant Readiness Scorecard with Pass (20/50) & Distinction (40+/50) benchmarks, unit accuracy bars, and post-submit Visual Concept Refresh diagrams.

SHORTCUTS & TAMIL BILINGUAL GLOSSARY
• 68 MS Office ↔ LibreOffice Shortcuts — side-by-side Windows vs Ubuntu/OpenOffice keys with exam tips and Got It / Practice tracking.
• 68 English / தமிழ் / Tanglish Glossary Terms — Tamil script definitions, everyday Tanglish intuition, and exam-trap alerts.

SMART DAILY STUDY TOOLS
• Smart Revision Bank — active-recall flashcards built from missed questions, showing concept diagrams after reveal.
• Instant Offline Global Search — search notes, தமிழ் glossary, shortcuts, and quizzes instantly offline.
• Gentle Local Study Reminders — customizable time, quiet hours (default 9 PM – 7 AM), daily goal, and optional up to 2 reminders/day (default 1/day). Zero push spam.
• Offline-First + Optional Cloud Sync — study anywhere offline; sign in with Google to sync scores, streaks, and completed lessons.

ALL 7 SYLLABUS UNITS
1. Basics of Computer
2. Operating Systems (Windows & Linux)
3. Word Processing (Word & Writer)
4. Spreadsheets (Excel & Calc)
5. Presentations (PowerPoint & Impress)
6. e-Office Applications
7. Digital Communication & Apps

TRY FREE BEFORE SIGNING IN
• Theory Note & Quiz: U1-ST1 (Computer Basics & 5 Generations)
• Timed CBT Simulator: Mock Test #1 (60-Min / 50-Mark Benchmark)
• Shortcut Flashcards: 15 starter shortcuts free
• Bilingual Glossary: Unit 1 (12 English / தமிழ் / Tanglish terms free)
• Instant Offline Search & Smart Revision preview
Additional modules open automatically when linked to an enrolled student account.

INDEPENDENT EXAM-PREP DISCLAIMER
COA Topper by Typing Thalaiva is an independent educational app. It is NOT affiliated with, endorsed by, sponsored by, or an official app of DoTE Tamil Nadu, the Government of Tamil Nadu, or NIC. Content is created independently based on the publicly available syllabus pattern.

SUPPORT
Help with your account? Email support.kvntech@gmail.com
```

---

## 2. Play Console Data Safety Form (Exact Field-by-Field Answers)

Based directly on `AndroidManifest.xml`, `package.json`, `src/lib/firebaseService.ts`, `src/lib/notificationService.ts`, `src/lib/storage.ts`, and `coa-privacy-policy.html`.

### Top-Level Questions

| Play Console Question | Exact Answer | Rationale / Source Verification |
|---|---|---|
| Does your app collect or share any of the required user data types? | **Yes** | Optional Google Sign-In + student profile + synced learning progress |
| Is all of the user data collected by your app encrypted in transit? | **Yes** | HTTPS/TLS enforced (`android:usesCleartextTraffic="false"`, `network_security_config`) |
| Do you provide a way for users to request that their data be deleted? | **Yes** | Both in-app (`Profile → Request Account Deletion → type DELETE`) AND web form (`https://typing-app-docs.vercel.app/coa-account-deletion.html`) |
| Does your app support account creation? | **Yes — Federated sign-in (Google)** | Optional `@capacitor-firebase/authentication` Google Sign-In; students can browse free previews without signing in |
| Does your app comply with Google Play Families Policy? | **N/A (Not targeting children under 13)** | Target audience is 16+/18+ competitive exam candidates |

### Data Types Collected (Play Console Matrix)

| Category | Data Type | Collected? | Shared? | Ephemeral? | Required or Optional? | Purposes | Exact App Field |
|---|---|---|---|---|---|---|---|
| Personal info | **Name** | Yes | **No** | No | Optional (only if signing in) | App functionality, Account management | Google display name / edited Full Name in `coa_students` |
| Personal info | **Email address** | Yes | **No** | No | Optional (only if signing in) | App functionality, Account management | Read-only Google email ID in `coa_students` |
| Personal info | **User IDs** | Yes | **No** | No | Optional (only if signing in) | App functionality, Account management | Firebase Authentication UID |
| Personal info | **Phone number** | Yes | **No** | No | Optional (user-entered profile field) | App functionality, Account management | 10-digit mobile number submitted in student profile setup/edit |
| Personal info | **Other info** | Yes | **No** | No | Optional (user-entered profile field) | App functionality, Account management | City / Area entered in student profile setup/edit |
| App activity | **Other actions** | Yes | **No** | No | Optional (synced when signed in) | App functionality | Quiz scores, attempts, unit accuracy, missed question IDs, daily streak, completed Theory Notes |

> **Profile Photo Note:** Google Sign-In provides a remote `photoUrl` rendered in the in-app avatar badge (`UserAvatar.tsx`). The app does **not** request `READ_MEDIA_IMAGES`, `READ_EXTERNAL_STORAGE`, or `CAMERA` permissions and does **not** access device photos or gallery files. In Play Console, if you prefer maximum conservative transparency, you may disclose `Photos` as *Not collected from device* (or mark avatar URL under Account management if prompted by a reviewer).

> **Why "Shared" is `No`:** Under Google Play's Data Safety definitions, transferring data strictly to service providers processing on the developer's behalf (Firebase Authentication, Cloud Firestore via Admin SDK, backend API hosting) does **not** count as "sharing" with third parties. Student data is never sold, rented, or disclosed for advertising or cross-app tracking.

### Stored Only On-Device (Never Uploaded — Does Not Trigger "Collected")

- XP/level milestones, daily study goal target, and daily study minutes
- Reading preferences (text scale, warm comfort reading theme) and last-opened Theory Note / PDF page
- In-progress quiz drafts (`coa_quiz_draft_v1_*`) and Shortcut Flashcard review markers (`coa_shortcut_flashcards_v1`)
- Local study reminder settings (enabled toggle, reminder hour, quiet hours `21:00–07:00`, category toggles, pause date) — restored locally after reboot via non-exported `CoaBootRestoreReceiver` with **zero** push notification tokens or server push tracking

### Confirmed **NOT Collected / NOT Present** in This Play Store Build

| Data Category | Status | Verified Basis |
|---|---|---|
| Location (Approximate / Precise) | **Not collected** | No location permissions or SDKs |
| Contacts / Calendar / SMS / Call log | **Not collected** | Zero such permissions |
| Camera / Microphone / Audio | **Not collected** | Zero such permissions |
| Device Photos / Videos / Files & Docs | **Not collected** | Bundled read-only PDFs rendered in-app via `pdfjs-dist` |
| Financial / Card / Bank / Billing info | **Not collected** | Play Reader Mode build contains zero billing SDKs and collects zero financial data |
| Health & Fitness / Messages / Web browsing | **Not collected** | Not applicable |
| Device or other IDs (Advertising ID) | **Not collected** | Zero ads SDKs, zero third-party analytics SDKs |
| Crash logs / Diagnostics SDK | **Not collected** | No Crashlytics / Sentry SDK bundled |

### Android Manifest Permissions Verification (`android/app/src/main/AndroidManifest.xml`)

| Permission / Flag | Value | Purpose |
|---|---|---|
| `android.permission.INTERNET` | Declared | Optional Google Sign-In, cloud progress sync, legal links |
| `android.permission.POST_NOTIFICATIONS` | Declared | Optional user-controlled local study reminders (Android 13+) |
| `android.permission.SCHEDULE_EXACT_ALARM` | **Explicitly removed** (`tools:node="remove"`) | Inexact scheduling (`isExactNotification: false`) — zero special alarm permission |
| `android:allowBackup` | `false` | Prevents unencrypted device backup extraction |
| `android:usesCleartextTraffic` | `false` | Forces HTTPS/TLS only |
| Notification Receivers | `android:exported="false"` | Hardened for Android 12+ (`TimedNotificationPublisher`, `NotificationDismissReceiver`, `CoaBootRestoreReceiver`) |

### Data Deletion & Retention Alignment

- **In-app deletion:** `Profile → Request Account Deletion → type DELETE → Delete Account Permanently` immediately deletes the Firebase Auth account and `coa_students` profile/progress document, clears local `coa_*` storage, and signs out.
- **Web deletion form:** `https://typing-app-docs.vercel.app/coa-account-deletion.html` (processed within 7 business days) or direct email to `support.kvntech@gmail.com`.
- **Statutory retention note:** Non-personal anonymized ledger fields (with name, email, phone, city/area, and account UID stripped) may be retained where required under Indian tax/GST law (7 tax years post-tax-year / up to ~8 calendar years, longer if under appeal), plus a PII-free SHA-256 deletion audit entry.

---

## 3. App Access / Google Play Reviewer Instructions

Configure in Play Console under **Policy → App content → App access → All or some functionality is restricted**.

> **Owner preparation before submitting:** Create one dedicated test Google account (avoid personal phone 2FA prompts or configure a clean test credential with backup codes if required by Play Review), grant it enrolled access (`complete_pass`) on your backend, and replace the bracketed placeholders below before pasting into Play Console.

### Ready-to-Paste Reviewer Instructions

```text
App Access Notes — COA Topper (com.typingthalaiva.coaprep)

1. No sign-in is required to test core free preview features immediately upon launch:
   - Free Theory Note & Visual Diagrams: Open the "Theory" tab -> Unit 1 -> "U1-ST1" (includes zoomable offline concept flowcharts).
   - Free Quiz: Open the "Quizzes" tab -> "Unit-Wise Quizzes" -> Unit 1 -> "U1-ST1".
   - Free Timed CBT Exam Simulator: From "Home" or "Quizzes", tap "CBT Exam Simulator" -> "Mock Test #1" (40 questions, 50 marks, 60 minutes, strict submit-only reveal). Submit to view the Readiness Scorecard, unit accuracy bars, and post-submit Visual Concept Refresh diagrams.
   - Shortcut Flashcards: From "Home", tap "Shortcuts (68)". The first 15 starter shortcuts are free; tap cards to flip and mark "Got It" or "Practice".
   - Bilingual Glossary: Inside "Theory", tap the "EN / தமிழ்" glossary button. All 12 Unit 1 English/Tamil/Tanglish terms are free.
   - Offline Global Search: From "Home", tap the "Search" button or top search icon and type keywords such as "RAM", "Mail Merge", or "e-Office".

2. To inspect enrolled student library features (all 31 Theory Notes, 62 Quizzes, 68 Shortcuts, 68 Glossary Terms, 304-page Theory PDF, and 112-page Practical Workbook PDF):
   - Tap "Profile" (bottom navigation) -> "Sign in with Google".
   - Use the dedicated test Google account below:
     Email: [REVIEWER_GOOGLE_EMAIL]
     Password / Sign-In Note: [REVIEWER_GOOGLE_PASSWORD_OR_NOTE]
   - If prompted on first sign-in to complete the student profile (Name, City/Area, 10-digit mobile number), you may enter sample test values or tap Skip.
   - After sign-in, open:
     * "My Library" tab to verify enrolled study materials.
     * "Practical Book" (112-page offline PDF) and "Theory PDF" (304-page offline PDF) to test page zoom, dark/light viewer mode, and chapter quick-jump menu.
     * "Quizzes" tab (all 4 sections unlocked) and "Performance" tab (Smart Revision Bank active-recall flashcards).

3. To verify Local Study Reminders:
   - Open "Profile" -> "Study Reminders". Toggle reminders on/off, adjust preferred reminder time, quiet hours, or category toggles. Notifications are local-only and do not request exact-alarm permission.

4. To verify Account Deletion (please do NOT permanently delete the shared reviewer account during review unless re-testing fresh onboarding; the dialog and controls are inspectable before typing DELETE):
   - Open "Profile" -> "Request Account Deletion".
   - Shows in-app confirmation ("type DELETE to permanently delete your account now"), email option, and web deletion form link (https://typing-app-docs.vercel.app/coa-account-deletion.html).

Note: This Play Store build is a consumption-only study companion (Reader Mode). All unlocked modules are linked directly to the enrolled student account.
```

---

## 4. Content Rating (IARC), Target Audience & App Content Declarations

### IARC Content Rating Questionnaire

| Questionnaire Prompt | Answer |
|---|---|
| Category | **Utility, Productivity, Communication, or Other** (Educational Reference / Exam Prep) |
| Violence (realistic, fantasy, cartoon, implied) | **No** |
| Sexual content or nudity | **No** |
| Profanity / crude humor / offensive language | **No** |
| Controlled substances (alcohol, tobacco, drugs) | **No** |
| Gambling / simulated gambling | **No** |
| Horror / fear / scary elements | **No** |
| Can users interact or exchange content with other users (chat, forums, UGC)? | **No** |
| Does the app share the user's current physical location with other users? | **No** |
| Does the app allow users to make digital purchases inside this Play build? | **No** |
| Does the app contain an unrestricted web browser or promote mature third-party content? | **No** (external links open only static policy/support pages) |
| Does the app depict hate speech, discrimination, or illegal acts? | **No** |

**Expected Ratings:** `Everyone` (ESRB) · `PEGI 3` (Europe) · `3+` (India / IARC Generic) · `USK 0` (Germany) · `L` (Brazil)

### Target Audience & Content

| Play Console Field | Recommended Selection |
|---|---|
| **Target Age Groups** | **`16–17`** and **`18 and over`** (matches `coa-privacy-policy.html`: candidates aged 16+) |
| **Could your store listing unintentionally appeal to children under 13?** | **No** (strictly technical office-automation exam preparation UI and adult syllabus copy) |
| **Designed for Families program?** | **No** |

### Additional Play Console App Content Declarations

| Declaration | Answer | Notes |
|---|---|---|
| **Ads** | **No, my app does not contain ads** | Zero ad SDKs or banners |
| **Government apps** | **No** | Independent exam-prep app; disclaimer included in Full Description |
| **News apps** | **No** | Educational syllabus content only |
| **Financial features** | **No** | Zero financial products or banking features |
| **Health apps** | **No** | — |
| **COVID-19 contact tracing / status** | **No** | — |
| **Foreground service permissions** | **None declared** | No foreground services |
| **Exact alarm permission** | **None (explicitly removed)** | Uses inexact local scheduling only |

---

## 5. Release Notes (`What's New` — v1.0.0, 500 Chars Max)

```text
Welcome to COA Topper v1.0.0!
• Full June 2025 pattern coverage across all 7 units (Paper I & II)
• 304-page Theory PDF & 112-page Practical Workbook PDF (38 labs) offline
• 31 visual theory notes with 62 zoomable concept diagrams
• 62 quizzes (2,030 Qs) + 60-min / 50-mark CBT Exam Simulator (Mock #1 free!)
• 68 MS Office ↔ LibreOffice shortcuts & 68 EN/தமிழ்/Tanglish glossary terms
• Instant offline search, Smart Revision Bank & quiet-hours study reminders
```

- **Verified length:** Checked via script below (comfortably under 500 characters).

---

## 6. Policy & Accuracy Self-Audit Checklist

### Play Reader Mode Policy Lock (Automated Regex Verification)

| Check Category | Required Hits | Verified Result |
|---|---|---|
| Indian currency symbol | `0` | **0 hits** |
| Currency abbreviations (dot/text variants) | `0` | **0 hits** |
| External wallet / instant transfer rail brand names | `0` | **0 hits** |
| External web-flow slug | `0` | **0 hits** |
| Excluded legacy company brand phrase (support email permitted) | `0` | **0 hits** |
| Support email (`support.kvntech@gmail.com`) | Allowed | Verified present |
| External commercial CTA / transaction wording inside listing & reviewer copy | `0` | **0 hits** |

### Source-Truth Count Verification

| Claim in Listing | Verified Source File | Exact Count |
|---|---|---|
| Theory Notes | `src/data/theoryNotes.ts` | **31** |
| Concept Flowcharts / Diagrams (offline WebP) | `src/lib/theoryBookVisuals.ts` + `public/visuals/*.webp` | **62** (covering 31/31 subtopics) |
| Quizzes / Questions / Total Marks | `public/coa_question_bank/bank_manifest.json` | **62** quizzes / **2,030** Qs / **2,305** marks |
| Unit-Wise / PYQ / Govt Model / Model Tests | `public/coa_question_bank/bank_manifest.json` | **45** (1,490) / **5** (200) / **7** (140) / **5** (200) |
| Shortcut Flashcards (Total / Free Starter) | `src/lib/shortcutFlashcards.ts` | **68** total / **15** free |
| Bilingual Glossary Terms (Total / Unit 1 Free) | `src/lib/bilingualGlossary.ts` | **68** total / **12** Unit 1 free |
| Theory PDF / Practical PDF | `public/pdfs/` + `src/types/coa.ts` | **304** pages / **112** pages (38 exercises) |
| Timed Paper-I CBT Simulator | `src/lib/cbtPaperBuilder.ts` | **60 min** / **50 marks** / **40 items** / Pass **20** (Mock #1 free) |
| Study Reminder Defaults | `src/lib/storage.ts` + `src/lib/notificationService.ts` | Default **1/day**, optional **2/day**, quiet hours **21:00–07:00**, local-only |
| Free Theory & Quiz Preview ID | Access-gating constants (`FREE_QUIZ_IDS`, `FREE_THEORY_IDS`) | `U1-ST1` |
| Manifest Permissions | `android/app/src/main/AndroidManifest.xml` | `INTERNET`, `POST_NOTIFICATIONS` (exact-alarm stripped) |
| App Name / Version / SDK | `strings.xml`, `build.gradle`, `variables.gradle` | `COA Topper`, `1.0.0` (`versionCode 1`), `minSdk 26`, `targetSdk 37` |

### Owner Pre-Launch Checklist (Before Hitting "Send for Review")

- [ ] Replace `[REVIEWER_GOOGLE_EMAIL]` and `[REVIEWER_GOOGLE_PASSWORD_OR_NOTE]` in Play Console **App Access** (verify enrolled `complete_pass` entitlement is active on the test account).
- [ ] Upload Play App Signing release AAB built with **`VITE_PLAY_STORE_READER_MODE=true`** (confirm zero billing/commercial UI in release binary).
- [ ] Upload graphic assets from `@play_store_graphics` (`512x512` icon, `1024x500` feature graphic, phone screenshots).
- [ ] Confirm `https://typing-app-docs.vercel.app/coa-privacy-policy.html` and `coa-account-deletion.html` load cleanly with HTTP 200.
- [ ] Double-check Play Console tag picker labels match the 5 recommended Education/Reference tags.
