# SIDHI — Class 1–10 School Portal (with Hidden-Email Contact Page)

## What Was Added
- A new **Contact** tab in the main header navigation (`index.html`, `styles.css`, `app.js`).
- Anyone can submit their **User ID**, **Password**, **Query**, and an **optional image** (up to 5 MB with live preview).
- Your support email address is stored **only** inside `google-apps-script.gs` (never shown in the HTML/CSS/JS frontend).

## Setup (One-Time Update)
1. Open your Google Sheet -> **Extensions -> Apps Script**.
2. Replace all code in `Code.gs` with the new `google-apps-script.gs` from this ZIP and save (`Ctrl+S`).
3. Click **Deploy -> Manage deployments -> Edit (pencil icon) -> Version: New version -> Deploy**.
   - Approve the email sending permission prompt if Google asks for it.
4. Upload `index.html`, `styles.css`, and `app.js` to your GitHub repository root (replace old files).
