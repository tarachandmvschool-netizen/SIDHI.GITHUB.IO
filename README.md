# SIDHI — Class 1–10 School Portal (v8 — Zero Browser Popups / No Links Shown)

## What Was Updated in v8
- Removed all native browser `confirm()` popups in `deleteStudent()` and `deleteTeacher()`.
- Replaced them with an **in-page two-click `Delete` -> `Confirm?` button** directly inside the table row (automatically resets after 4 seconds if not clicked again), so mobile and desktop browsers never show your site's GitHub domain in a popup.
- Removed all stray URL/WhatsApp code fragments from `app.js`.
- Bumped asset cache-busters in `index.html` to `styles.css?v=8` and `app.js?v=8`.

## Connected Google Apps Script URL
`https://script.google.com/macros/s/AKfycbyOaO0-Tro1S_tvHVQXfCsHhmzizF8zYOIe9FxwU2vatzP09Y5UC3deBt-OmEk6PNrqVw/exec`

## Deploy
1. Extract `sidhi-school-portal-v8-NO-POPUPS.zip`.
2. Replace `index.html`, `styles.css`, and `app.js` at the root of your GitHub Pages repository.
3. Hard-refresh (`Ctrl+F5` / Incognito). No Google Apps Script changes are needed.
