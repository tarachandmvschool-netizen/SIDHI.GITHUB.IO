# SIDHI v34 — Full Bengali (বাংলা) UI Translation — Complete Clean Setup Guide

## What Is Included in This ZIP
- `index.html` — Student, Teacher, Admin, and Contact panels (Red & Black mobile-first UI, `?v=33`).
- `styles.css` — Responsive styling, full-screen mobile MCQ runner, and Subject -> Chapter -> Module hierarchy.
- `app.js` — Auth, Birth Year 4-digit PIN recovery, Subject -> Chapter -> Module rendering, question/option shuffling, subscript/superscript formatting, offline sync queue, Teacher Progress Summary (filters, Avg %, CSV export, Print), and Content Builder uploads.
- `google-apps-script.gs` — Backend for 9 Google Sheets tabs with `LockService` concurrency protection, duplicate `submissionId` guard, and Active/Hidden toggles.
- `SIDHI_Sample_3Sets_60MCQs.xlsx` — Sample bulk-upload workbook (3 sets x 20 MCQs = 60 questions).

## Connected Settings
- **Google Apps Script URL:** `https://script.google.com/macros/s/AKfycbyOaO0-Tro1S_tvHVQXfCsHhmzizF8zYOIe9FxwU2vatzP09Y5UC3deBt-OmEk6PNrqVw/exec`
- **Admin Login:** `admin` / `teacher2026`
- **Support Email:** `tarachandmvschool@gmail.com`

## Step-by-Step Setup
1. **Google Sheet & Apps Script**
   - Open your Google Sheet -> **Extensions -> Apps Script**.
   - Replace `Code.gs` with `google-apps-script.gs` and press `Ctrl+S`.
   - Click **Deploy -> Manage deployments -> Edit -> New version -> Deploy** (Execute as: Me, Who has access: Anyone).
2. **Frontend Hosting**
   - Upload `index.html`, `styles.css`, and `app.js` to your repository root.
   - Hard-refresh the portal with `Ctrl+F5`.
3. **Admin Content Builder (Chapters & Tests)**
   - Log in as Admin (`admin` / `teacher2026`) -> **Content Builder**.
   - Enter your **Owner/Repo** (e.g. `tarachandmvschool-netizen/SIDHI.GITHUB.IO`), branch (`main`), and a **Fine-Grained PAT** (Contents: Read & write), then click **Save Settings**.
   - Choose **Class -> Subject** (existing subjects appear in the dropdown; choose `+ Add New Subject` to create one), **Chapter No**, **Title**, and **Module**, then upload a single `.html` file or a folder.
4. **Bulk MCQ Tests**
   - Go to **Manage Exams**, upload `SIDHI_Sample_3Sets_60MCQs.xlsx` (or upload a single `.html` / folder test).
5. **Teacher & Admin Monitoring**
   - Students read modules (click **Mark Read**) and submit tests; scores sync to `QuizResults`.
   - Teachers view **Progress Summary** (Chapters Read, Attempts, Avg %, Latest Score, CSV export, Print), **Chapter Logs**, and **Exam Logs**.
   - Admins view school-wide logs and toggle Active/Hidden status without deleting history.
