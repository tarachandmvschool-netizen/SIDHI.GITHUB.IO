# SIDHI — Class 1–10 School Portal (v6 — WhatsApp Sharing Removed After Registration)

## What Was Added in v4
- **Teacher Panel:**
  - **Delete Students** button inside **My School Students** (removes from UI and Google Sheet).
  - **Optional Manual 5-Char Alphanumeric User ID & Password** fields when adding a student (leave blank to auto-generate).
- **Admin Panel:**
  - **Delete Students** button inside **All Students**.
  - **Delete Teachers** button inside **All Teachers**.
  - **+ Add Student** tab to manually add any student with a custom **5-character alphanumeric User ID & Password**.
  - **+ Add Teacher** tab to manually add any teacher with a custom **5-character alphanumeric User ID & Password**.
- **Contact Tab:** Still included with image compression and hidden-email delivery to `SUPPORT_EMAIL` in `google-apps-script.gs`.

## Connected Google Apps Script URL
`https://script.google.com/macros/s/AKfycbyOaO0-Tro1S_tvHVQXfCsHhmzizF8zYOIe9FxwU2vatzP09Y5UC3deBt-OmEk6PNrqVw/exec`

## Setup Steps
1. Open your Google Sheet -> **Extensions -> Apps Script**.
2. Replace all code in `Code.gs` with `google-apps-script.gs` from this ZIP and save (`Ctrl+S`).
3. Click **Deploy -> Manage deployments -> Edit (pencil) -> Version: New version -> Deploy** (keep **Execute as: Me**, **Who has access: Anyone**).
4. Upload `index.html`, `styles.css`, and `app.js` to your GitHub repository **root** (replace old files).
5. Hard-refresh your live site (`Ctrl+F5`) or open in Incognito.

## v6 Update
- Removed all WhatsApp sharing buttons after registration (Student, Teacher, and Teacher Add Student) and removed the WhatsApp Share column from the Teacher student table.
