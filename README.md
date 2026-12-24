# SIDHI v36 — Complete Fixed Setup

## Fixes Included in v36
1. **Bengali (বাংলা) UI Coverage:** Fixed broken `</span>` tags inside `<label>` elements, added `data-i18n` tags to class selectors, buttons, banners, and exam runner controls, and translated the Learn/Test hub cards and exam warning banner on toggle.
2. **Verified Contact Flow:** Users first select **Student** or **Teacher**, verify their 5-character User ID & Password, then enter their Email ID and query. Submissions log to `SupportQueries` (with role, name, ID, class, school, phone, and sender email) and open a pre-filled `mailto:tarachandmvschool@gmail.com` draft.
3. **Clean Code & Backend:** Kept `LockService` concurrency protection, duplicate `submissionId` guards, offline sync queue, question/option shuffling, and subject-scoped dropdowns intact.

## Deploy
1. Open Google Sheet -> **Extensions -> Apps Script**, replace `Code.gs` with `google-apps-script.gs`, save, and deploy a **New version**.
2. Upload `index.html`, `styles.css`, and `app.js` from `sidhi-lms-v36-FIXED-ALL.zip` to your repository root.
3. Hard-refresh with `Ctrl+F5`.
