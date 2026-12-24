# SIDHI v15 — Final Production LMS — Teacher Progress Summary — Birth Year PIN Recovery — Unified School LMS (Complete Setup)

## What Changed (Solves Everything in One Portal)
You no longer need to upload separate quiz HTML files to GitHub for every class, subject, or chapter.
Everything now runs inside **one SIDHI portal** connected to **one Google Sheet**:

1. **Admin Bulk Upload Chapters (`Chapters` tab):** Upload an Excel/CSV (`Class, Subject, ChapterNo, Title, ContentURL, Notes`). Students immediately see chapters for their class.
2. **Admin Bulk Upload Exams (`ExamBank` tab):** Upload an Excel/CSV (`Class, Subject, Chapter, ExamTitle, TimeMin, PassPct, Type, Question, Option1-4, Answer, Marks`). Exams are grouped automatically and appear inside the Student Dashboard.
3. **Built-in Exam Runner + Auto Sync (`QuizResults` tab):** When a student logs in, reads a chapter, or submits an exam, their progress and marks **automatically sync** to Google Sheets with no manual upload. Includes the minimize/tab-switch reset guard and downloadable **PNG/PDF Certificate**.
4. **Chapter Reading Progress Monitor (`ChapterProgress` tab):** When a student clicks **Mark as Read**, both **Teacher** (school-only) and **Admin** (all schools) see it live under **Chapter Progress** / **Reading Progress**.

## Connected Google Apps Script URL
`https://script.google.com/macros/s/AKfycbyOaO0-Tro1S_tvHVQXfCsHhmzizF8zYOIe9FxwU2vatzP09Y5UC3deBt-OmEk6PNrqVw/exec`

## Admin Login
- **Username:** `admin`
- **Password:** `teacher2026`

## Deployment Steps
1. Open your Google Sheet -> **Extensions -> Apps Script**.
2. Replace `Code.gs` with `google-apps-script.gs` from this ZIP and save (`Ctrl+S`).
3. Click **Deploy -> Manage deployments -> Edit (pencil) -> Version: New version -> Deploy**.
4. Upload `index.html`, `styles.css`, and `app.js` to your GitHub repository root (replace old files).
5. Hard-refresh (`Ctrl+F5`) and test Admin -> **Manage Chapters** / **Manage Exams** bulk upload.

## v13 Update (No SMS / No WhatsApp)
- Added **Birth Year (4-Digit Security PIN)** to Student Registration, Teacher Registration, and Teacher Add Student.
- **Forgot ID / Password?** now requires **both** the registered **10-digit mobile number** AND the **4-digit Birth Year PIN** before displaying the User ID and Password.

## v14 Update
- Added a read-only **Progress Summary** tab as the default Teacher dashboard view showing each student's **Chapters Read** count (out of total published chapters for their class) and their **latest MCQ / Exam score and status**.
- Teachers remain read-only for content; only Admin can add or bulk upload chapters and exams.

## v15 Production Upgrades
- **Backend Concurrency (`LockService`):** `google-apps-script.gs` now locks writes for up to 15 seconds so simultaneous student submissions do not collide.
- **Duplicate Submission Guard:** Each exam attempt sends a unique `submissionId` and disables the Submit button while sending so double-taps do not create duplicate rows.
- **Offline Sync Queue:** If a student's internet drops when submitting an exam, the result is saved locally in `localStorage` and automatically retried on next page load.
- **Teacher Summary Filters & CSV Export:** Added **Class** dropdown filter, **Name / User ID** search, **Attempts** column, **Export CSV**, and **Print** inside the read-only **Progress Summary** tab.
- **Admin Active / Hidden Toggle:** Admin can hide old chapters or exams (`Active` / `Hidden`) without deleting historical `QuizResults`.
- **Exam-Specific Rules & 1st-Warning Reset Guard:** Exam runner now applies each exam's `negMarks`, warns on the 1st minimize/tab-switch, and resets all questions on the 2nd leave.
