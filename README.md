# SIDHI — Class 1–10 School Portal (v3 — Verified with Contact Page)

## Connected Google Apps Script URL
`https://script.google.com/macros/s/AKfycbyOaO0-Tro1S_tvHVQXfCsHhmzizF8zYOIe9FxwU2vatzP09Y5UC3deBt-OmEk6PNrqVw/exec`

## Admin Login
- **Username:** `admin`
- **Password:** `teacher2026`

## Included Pages / Tabs
1. **Student** — Self-registration (Name, School, Class 1–10, WhatsApp — no Cluster/District), unique 5-character User ID & Password, one-tap WhatsApp save button, and login redirecting to Class 1–10 sites.
2. **Teacher** — `ONLY FOR TEACHER` button (`https://sites.google.com/view/teacherprosan/home`), Teacher registration (with Cluster & District), add students under their school with WhatsApp sharing, view school students, and monitor school activity logs.
3. **Admin** — View, search, and export CSVs of all Students, Teachers, and Access Logs across all schools.
4. **Contact** — Submit User ID, Password, Query, and optional image (auto-resized/compressed to max 1280px JPEG 0.78). Emailed directly to the hidden backend support address (`SUPPORT_EMAIL` inside `google-apps-script.gs`) and logged in the `SupportQueries` tab.

## Quick Setup
1. Open your Google Sheet -> **Extensions -> Apps Script**.
2. Replace all code in `Code.gs` with `google-apps-script.gs` from this ZIP and save (`Ctrl+S`).
3. Select `testSupportEmail` in the toolbar and click **Run** once to approve Google's email permission prompt.
4. Click **Deploy -> Manage deployments -> Edit (pencil) -> Version: New version -> Deploy** (keep **Execute as: Me**, **Who has access: Anyone**).
5. Upload `index.html`, `styles.css`, and `app.js` to your GitHub repository root (replacing old files).
6. Open your live site and hard-refresh (`Ctrl+F5`) or open in Incognito.
