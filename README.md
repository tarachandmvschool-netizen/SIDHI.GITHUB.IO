# SIDHI — Class 1–10 School Portal (v11 — Mobile-Only ID & Password Recovery)

## Connected Google Apps Script URL
`https://script.google.com/macros/s/AKfycbyOaO0-Tro1S_tvHVQXfCsHhmzizF8zYOIe9FxwU2vatzP09Y5UC3deBt-OmEk6PNrqVw/exec`

## Admin Login
- **Username:** `admin`
- **Password:** `teacher2026`

## Everything Added in v10
1. **Edit Student & Teacher Modal** — In-page edit popup (Name, Class, School, Phone, Password, Cluster/District) with zero browser popups.
2. **Forgot Password? Recovery** — Students and Teachers can recover their password using their 5-character User ID + registered 10-digit WhatsApp number.
3. **Notice Board / Announcements** — Displayed across the top of the portal and managed inside the Admin **Notices** tab (`Notices` sheet tab).
4. **Quiz Results Viewer** — Dedicated **Quiz Results** tabs in both Teacher (school-only) and Admin (all schools) dashboards (`QuizResults` sheet tab).
5. **Bulk CSV Student Import** — Upload `.csv` files in Teacher (`Name, Class, Phone`) or Admin (`Name, School, Class, Phone, Cluster, District`) with sample CSV download buttons.
6. **School & Class Filters + Print List** — Admin school/class dropdown filters and a printable login-slip view for both Teacher and Admin.
7. **EN | বাংলা Language Toggle** — Instant header toggle translating key Student, Teacher, Notice, and Contact UI elements into Bengali.
8. **Promote Class Tool (Admin)** — One-click class promotion keeping students' existing User IDs and Passwords intact.

## Setup Steps
1. Open your Google Sheet -> **Extensions -> Apps Script**.
2. Replace all code in `Code.gs` with `google-apps-script.gs` from this ZIP and save (`Ctrl+S`).
3. Click **Deploy -> Manage deployments -> Edit (pencil) -> Version: New version -> Deploy** (keep **Execute as: Me**, **Who has access: Anyone**).
4. Upload `index.html`, `styles.css`, and `app.js` directly to your GitHub repository root (replace old files).
5. Hard-refresh (`Ctrl+F5`) or open in Incognito.

## v11 Update
- **Forgot ID / Password?** now asks for the **10-digit registered mobile number only** and displays both **User ID** and **Password** (including multiple student accounts sharing one parent phone number).
