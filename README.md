# SIDHI v41 — Unified School Learning & Exam Portal

A complete, responsive **Student + Teacher + Admin + Contact** learning portal in English and বাংলা, backed by a Google Sheet (Apps Script) with an automatic offline/demo mode.

## Files in this release
| File | Purpose |
|---|---|
| `index.html` | Student, Teacher, Admin, Contact panels + built-in MCQ exam runner + lesson reader |
| `styles.css` | Red & black responsive UI, mobile-first MCQ runner, lesson modal, print stylesheet |
| `app.js` | Live Sheet sync, verified writes, offline queue, EN/BN i18n, shuffled exam engine, certificates, CSV/XLSX import |
| `google-apps-script.gs` | 9-sheet backend with LockService, duplicate guards, text-safe score column, full contact mail |

> Replaces the v40 files (`index.html`, `styles.css`, `app.js`, `google-apps-script.gs.txt`). The backend keeps the same `doGet`/`doPost` API, so the new frontend works even before you redeploy the script.

---

## Mistakes found & fixed (v40 → v41)

### Confirmed against the live Google Sheet
1. **Every exam score became a date.** `appendRow` wrote `"3/3"` into QuizResults; Google Sheets auto-parsed it as `Thu Jan 01 2026 00:00:00 GMT+0530…`, breaking My Scores, teacher summaries and averages. **Fixed** in `google-apps-script.gs` by setting the Score column number format to plain text (`@`) before writing. The frontend now also detects legacy date-corrupted scores and shows `⚠ Legacy` instead of pretending they are marks.
2. **Teacher saw zero students.** Student self-registration stored school `"TARACHAND"` while the teacher's school was `"TARACHAND MV SCHOOL"`. Exact string matching meant no students, chapter logs or exam results appeared. **Fixed** with `sameSchool()` / `normalizeSchoolKey()` (case, punctuation and common suffixes like MV School / High School are normalised).

### Frontend logic & data bugs
3. **Incomplete English translations:** switching বাংলা → EN left many labels permanently in Bengali. Both dictionaries now contain the **same 233 keys**, verified at runtime.
4. **Required `*` disappeared on language switch:** `setLanguage` used `textContent`, deleting nested `<span class="req">*</span>` elements. Now only text nodes are replaced.
5. **Chapter numbering mismatch:** `"Chapter 1"`, `"Ch 1"` and `"1"` did not align between Chapters and ExamBank; exam imports repeatedly auto-created duplicate chapter rows. All chapter numbers now go through `normalizeChapterNo()`.
6. **Answer key shifted on import:** `bulkUploadExams` used `.filter(Boolean)` on Option1–4, so a blank early option moved the correct letter. Option positions A–D are now preserved.
7. **Teacher summary table:** `colspan="9"` on a 10-column table, unnormalised class totals, placeholder "Subject Ready" chapters counted as real chapters, and CSV export omitted `Avg %`. All fixed.
8. **Silent failed writes:** `postApi` used `mode: "no-cors"` (required by Apps Script) with no verification; registrations/progress/notices could be lost silently and only quiz results had an offline queue. Now critical writes are verified against a follow-up `syncAll()` and any failed write is queued in `localStorage` for automatic retry.
9. **Polling disrupted the UI:** the 25-second refresh re-rendered tables even when data had not changed, cancelling pending "Confirm? Delete" clicks and resetting dropdowns. Polling now uses a data signature and skips while the user is typing, confirming or taking an exam.
10. **Exam runner issues:** timer displayed `00:00` until the first tick and drifted on throttled tabs (now deadline-based); the Submit button overwrote its Bengali label with English; disabled buttons had no styling; no keyboard shortcuts; exiting mid-exam had no confirmation. All fixed.
11. **Unsafe inline `onclick` escaping:** titles/subjects containing quotes or backslashes could break `markChapterDone` / `selectMgrSubject`. Added a dedicated `jsAttr()` escaper.
12. **Cloud Repo uploads:** used an invalid Accept header; entry HTML was picked on first match rather than prioritising `index.html`; access token was always written to `localStorage`. All fixed, with an optional "remember token" checkbox and a required Published Content Base URL.
13. **Certificate:** long names/school titles could overflow the canvas; PDF download silently did nothing if the jsPDF CDN was blocked. Text now auto-fits and PDF falls back to the print dialog ("Save as PDF").
14. **Offline/CDN resilience:** bulk import and templates required the jsSheet CDN. Built-in CSV parser/generator now works without any external library; `.xlsx` still uses SheetJS when available.
15. **Accessibility & UX:** removed `user-scalable=no`; added focus-visible styles, ARIA roles/live regions, credential masking with a reveal toggle, live sync status pill, built-in lesson reader, demo accounts, and a print-friendly stylesheet.
16. **Security:** admin credentials are now configurable in Admin → Settings instead of being hard-coded only; plaintext passwords are masked by default in credential tables; a clear warning explains the risks of a "Anyone" Apps Script deployment.
17. **HTML mistakes:** missing `adminLoginError` banner, `data-i18n` wiping required asterisks, inconsistent `colspan`, and stale README claims about a missing sample workbook — all corrected.

### Backend (`google-apps-script.gs`) fixes
18. `LockService.getScriptLock().tryLock(15000)` return value was ignored — now checked so concurrent writes fail safely instead of corrupting rows.
19. `getSheet()` did not add missing columns to sheets created by older versions — headers are now migrated automatically.
20. Duplicate 5-character UserIDs were possible — registration now checks for existing IDs.
21. `sendContactQuery` ignored `senderEmail`, `role`, `studentClass`, `school`, `phone` and `targetEmail` sent by the frontend, and emailed the user's password. SupportQueries now stores the full verified context and the mail includes Reply-To instead of the password.
22. `doGet()` returned chapters oldest-first while all other tabs were newest-first; `recoverCredentials` stripped apostrophes inconsistently; class names are normalised on write. All fixed.

---

## v41.5 Addition — Session & Promotion (Admin)
- **Admin → Session & Promotion** provides three end-of-year tools:
  1. **Promote Students to Next Class** — promote a selected class (From → To, optional School filter) or promote **all** Class 1–9 students one class up in one click. Uses the `promoteClass` backend action with normalised class/school matching.
  2. **Save Current Year Records** — enter an Academic Year label and download a complete JSON backup of all sheets; also keeps up to 5 best-effort archive copies in this browser for re-download.
  3. **Delete Year Records & Start New Session** — choose exactly which records to clear (Students, Reading Logs, Exam Results, Access Logs, Notices, Learning Content, Exam Bank, Support Queries) with confirmed counts. Teacher accounts are never deleted, so teachers keep logging in. Uses `startNewSession` backend action.

## v41.4 Addition — Admin Can Delete Exam Results
- **Admin → Exam Results** now has a **Delete Result** button on every row and a **Delete All Results** button. Deletion uses the exact Sheet row number (`rowNo` returned by `getAll`) with a User ID safety check, plus `[ID:...]` submission-ID fallback. Row numbers are refreshed after each delete so subsequent deletions always target the correct row.
- Requires redeploying `google-apps-script.gs` for live Sheet deletion (`deleteQuizResult`, `deleteAllQuizResults`). Demo mode works immediately.

## v41.3 Additions — Systematic Admin & Teacher Hierarchy
- **Admin → Class → Subject Manager** (first tab): a clean step-by-step workflow instead of all tables at once.
  1. **Classes:** add a new class or delete a class (with all its subjects, learning content and test papers). Click a class to open it.
  2. **Subjects in that Class:** add or delete any subject. Click a subject to open it.
  3. **Subject hub:** two clear options — **📚 LEARNING CONTENT** (add chapter/module with optional Content URL & notes, Active/Hidden toggle, delete one module or delete all modules of a chapter, sorted Ch 1 → last) and **📝 TEST PAPERS** (add an MCQ test paper with question/options/answer/marks, Active/Hidden toggle, delete one paper or delete a chapter's papers, sorted Ch 1 → last). Bulk HTML/Excel tools stay in their own tabs, not mixed with daily management.
- **Teacher → Class & Subject Manager** (first tab): **Classes → Subjects → PROGRESS / RESULTS**. Shows per-student chapter reading progress (chapters read, % bar, latest chapter) and per-student exam results (exam, score, status) scoped to the teacher's school, class and subject. Existing summary/logs tabs also gained **Class** and **Subject** filters, CSV export and print.

## v41.2 Additions — Student Drill-down (Subjects → Chapters → Learn / Test)
- The Student **Learn** panel now shows **Subjects only** — no chapter list is expanded on entry. Home quick actions list subjects too.
- Clicking a **Subject** shows only its **Chapters**, sorted **1 → last**, with chapter read status and module/test counts.
- Clicking a **Chapter** presents two clear options: **📚 LEARN** (lessons, reading links, Mark as Read) and **📝 TEST** (the exam/test papers for that chapter). Breadcrumb buttons (**← All Subjects**, **← All Chapters**) let students move back at any time.

## v41.1 Additions — Delete Anything & Chapter 1 → Last Sorting
- **Admin → Content Builder → Class → Subject → Chapters Manager** now lets the admin delete:
  - a **Subject** (✕ on each subject chip, or **Delete Subject**) — removes all its chapters/modules and test papers in that class;
  - a **Chapter / Learning Module** (✕ on each chapter tile, **Delete** in Manage Chapters) or **Delete All Modules · Ch N** (all modules of a chapter plus its linked papers);
  - a **Test Paper** (individual exam/HTML test via **Delete Paper** / **Delete** in Manage Exams) or **Delete Chapter Papers · Ch N** (all test papers of a chapter).
  - Every destructive action asks for confirmation first. Backend actions: `deleteSubject`, `deleteChapterGroup`, `deleteExamGroup` (in addition to `deleteChapter` / `deleteExam`).
- **Strict numeric chapter sorting (1 → last)** everywhere: student Learn view, student exam list, Admin Subject Explorer, Manage Chapters, Manage Exams, and module order within a chapter. `"Ch 2"`, `"Chapter 2"` and `"2"` are treated as the same chapter number; `10` comes after `9` (never before `2`). Admin tables also offer **Chapter 1 → Last**, **Class → Subject → Chapter** and **Newest First** sort options, with **Sorted: Ch 1 → Last** shown by default.

## Quick start
1. Open `index.html` (or serve the folder with `python3 -m http.server 8000`).
2. The portal connects to the configured Google Sheet automatically. If it is unreachable (or you set **Demo Mode = Always** in Admin → Settings), sample data loads so every feature can be explored safely.
3. **No User IDs or Passwords are displayed on any login screen.** Students get their 5-character credentials at registration (or via verified **Forgot ID / Password** recovery); teachers receive theirs from the school administrator; admin credentials are set in **Admin → Settings**. In Demo Mode, sample content (chapters, lessons and exam sets) loads for exploring, but no sample credentials are shown or auto-filled — create a student via **New Registration** to sign in.

## Deployment to Google Apps Script
1. Open your Google Sheet → **Extensions → Apps Script**.
2. Replace the existing code with `google-apps-script.gs` → **Save**.
3. **Deploy → Manage deployments → Edit → New version** (or Deploy → New deployment → Web app: Execute as *Me*, Who has access: *Anyone / domain-restricted*).
4. Copy the `/exec` URL and set it under **Admin → Settings → Google Apps Script Web App URL** if it differs from the default.
5. **Fix existing date-corrupted scores:** in the `QuizResults` sheet, select column `I` (Score) → **Format → Number → Plain text**, then re-enter or re-submit the affected scores. New submissions are automatically saved as text by v41.

## Notes & caveats
- Google Apps Script web apps shared with "Anyone" expose all sheet data (including IDs and passwords) to anyone with the URL. Prefer domain-restricted access and change the default admin password immediately.
- `postApi` intentionally uses `mode: "no-cors"` with form-encoded POST because that is what Google Apps Script web apps accept cross-origin; the exact response cannot be read, so v41 verifies important writes via a follow-up `getAll` and queues failures for retry.
- Cloud Repo upload requires an access token with Contents: read/write permission for the target repository and a Published Content Base URL (your own hosting domain). No hosting-provider branding or default address is shown anywhere in the portal.
- **Contact mail delivery:** queries are always logged to the `SupportQueries` sheet and emailed to the configured support desk address (set in `google-apps-script.gs` as `SUPPORT_EMAIL`, overridable via the `SUPPORT_EMAIL` Script Property, and in **Admin → Settings → Support Desk Email**). The address is never displayed on Student, Teacher or Contact screens. After changing the `.gs` file, **redeploy** the Apps Script (`Deploy → Manage deployments → Edit → New version`) and authorize the `MailApp` scope once as the script owner.


## v41 Extra Learn Google Sites Tab
- Added **Extra Learn** tab in the Student Dashboard that opens each student's class-specific Google Site in a new tab.

- Updated Google Sites links for Class 6 (`tarachandclass6`), Class 7 (`tarachandclass7`), and Class 8 (`tarachandclass8`).

## v42 Improvements
- **Post-Exam Answer Review:** Displays each question, the student's answer, and the correct answer on the exam result screen.
- **Bulk Student Import:** Added CSV/XLSX bulk student import and template download for both Teachers and Admins.
- **Class-Targeted Notices:** Admins can target notices to All Classes or a specific class; students see notices matching their class.
- **Extra Learn Tracking:** Clicking **Extra Learn** records an access log entry alongside opening the class Google Site (`tarachandclass6`, `tarachandclass7`, `tarachandclass8`).

## v43 — Bottom Icon Bar (Home Only) & High-Scale Notes (100,000+ Students / 10,000+ Teachers)
- **No Top Tabs:** Removed the top `Student / Teacher / Admin / Contact` tab bar from the header.
- **Attractive Bottom Icon Bar:** Added a floating glass bottom icon bar (`🎓 Student`, `👩‍🏫 Teacher`, `🛡️ Admin`, `✉️ Contact`) visible **only on the home/login screens**. As soon as a Student, Teacher, or Admin logs in, the bottom bar hides automatically and returns on logout.
- **Scale Readiness (100,000+ Students / 10,000+ Teachers):** Google Sheets itself hits row/concurrency limits well below 100,000 active students. The frontend (`index.html`, `styles.css`, `app.js`) is static and scales to unlimited users on a CDN, while the backend should be moved to a proper database (such as **Firebase Firestore / Supabase / PostgreSQL**) keeping the same `doGet`/`doPost` JSON contract when you cross ~5,000–10,000 active users.
