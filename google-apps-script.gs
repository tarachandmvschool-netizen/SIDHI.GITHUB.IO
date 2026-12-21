/**
 * Google Apps Script Backend — SIDHI — Class 1-10 School Portal (4 Tabs + Email Support)
 * Automatically creates:
 *   1. "Students"       -> UserID, Password, Name, Class, SchoolName, WhatsApp, AddedBy, CreatedAt, Cluster, District
 *   2. "Teachers"       -> UserID, Password, Name, SchoolName, Cluster, District, WhatsApp, CreatedAt
 *   3. "AccessLogs"     -> DateTime, Role, UserID, Name, Class, SchoolName, Cluster, District
 *   4. "SupportQueries" -> DateTime, UserID, Password, Query, HasImage
 *
 * IMPORTANT: The support email address below stays completely hidden on the backend
 * and is never exposed inside index.html, styles.css, or app.js.
 */

const SUPPORT_EMAIL = "tarachandmvschool@gmail.com";

const SHEETS = {
  students: { name: "Students", headers: ["UserID", "Password", "Name", "Class", "SchoolName", "WhatsApp", "AddedBy", "CreatedAt", "Cluster", "District"] },
  teachers: { name: "Teachers", headers: ["UserID", "Password", "Name", "SchoolName", "Cluster", "District", "WhatsApp", "CreatedAt"] },
  logs: { name: "AccessLogs", headers: ["DateTime", "Role", "UserID", "Name", "Class", "SchoolName", "Cluster", "District"] },
  queries: { name: "SupportQueries", headers: ["DateTime", "UserID", "Password", "Query", "HasImage"] }
};

function getSheet(cfg) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(cfg.name);
  if (!sh) {
    sh = ss.insertSheet(cfg.name);
    sh.appendRow(cfg.headers);
  }
  return sh;
}

function doPost(e) {
  try {
    const p = (e && e.parameter) ? e.parameter : {};
    const action = p.action || "";

    if (action === "sendContactQuery") {
      const userId = String(p.userId || "").trim();
      const password = String(p.password || "").trim();
      const query = String(p.query || "").trim();
      const timestamp = String(p.timestamp || new Date().toLocaleString());
      const imageName = String(p.imageName || "").trim();
      const imageType = String(p.imageType || "image/jpeg").trim();
      const imageBase64 = String(p.imageBase64 || "").trim();

      const hasImage = Boolean(imageBase64);

      const qSheet = getSheet(SHEETS.queries);
      qSheet.appendRow([timestamp, userId, password, query, hasImage ? "Yes" : "No"]);

      const subject = "SIDHI Support Query from User ID: " + userId;
      let body =
        "New support query received from SIDHI School Portal:\n\n" +
        "Date & Time: " + timestamp + "\n" +
        "User ID: " + userId + "\n" +
        "Password: " + password + "\n" +
        "Query:\n" + query + "\n";

      const mailPayload = {
        to: SUPPORT_EMAIL,
        subject: subject,
        body: body
      };

      if (hasImage) {
        try {
          const decoded = Utilities.base64Decode(imageBase64);
          const blob = Utilities.newBlob(decoded, imageType || "image/jpeg", imageName || "query-image.jpg");
          mailPayload.attachments = [blob];
        } catch (imgErr) {
          mailPayload.body = body + "\n[Note: Image attachment could not be decoded: " + imgErr.toString() + "]";
        }
      }

      MailApp.sendEmail(mailPayload);

      return json({ status: "sent" });
    }

    if (action === "registerStudent") {
      const sh = getSheet(SHEETS.students);
      sh.appendRow([
        String(p.userId || ""),
        String(p.password || ""),
        String(p.name || ""),
        String(p.studentClass || ""),
        String(p.school || ""),
        "'" + String(p.phone || ""),
        String(p.addedBy || "Self"),
        String(p.createdAt || new Date().toLocaleString()),
        String(p.cluster || "-"),
        String(p.district || "-")
      ]);
      return json({ status: "success" });
    }

    if (action === "registerTeacher") {
      const sh = getSheet(SHEETS.teachers);
      sh.appendRow([
        String(p.userId || ""),
        String(p.password || ""),
        String(p.name || ""),
        String(p.school || ""),
        String(p.cluster || ""),
        String(p.district || ""),
        "'" + String(p.phone || ""),
        String(p.createdAt || new Date().toLocaleString())
      ]);
      return json({ status: "success" });
    }

    if (action === "logAccess") {
      const sh = getSheet(SHEETS.logs);
      sh.appendRow([
        String(p.timestamp || new Date().toLocaleString()),
        String(p.role || "Student"),
        String(p.userId || ""),
        String(p.name || ""),
        String(p.studentClass || "-"),
        String(p.school || ""),
        String(p.cluster || "-"),
        String(p.district || "-")
      ]);
      return json({ status: "logged" });
    }

    if (action === "deleteStudent") {
      const uid = String(p.userId || "").trim().toUpperCase();
      if (uid) {
        const sh = getSheet(SHEETS.students);
        const vals = sh.getDataRange().getValues();
        for (let i = vals.length - 1; i >= 1; i--) {
          if (String(vals[i][0] || "").trim().toUpperCase() === uid) {
            sh.deleteRow(i + 1);
          }
        }
      }
      return json({ status: "deleted" });
    }

    if (action === "deleteTeacher") {
      const uid = String(p.userId || "").trim().toUpperCase();
      if (uid) {
        const sh = getSheet(SHEETS.teachers);
        const vals = sh.getDataRange().getValues();
        for (let i = vals.length - 1; i >= 1; i--) {
          if (String(vals[i][0] || "").trim().toUpperCase() === uid) {
            sh.deleteRow(i + 1);
          }
        }
      }
      return json({ status: "deleted" });
    }

    return json({ status: "unknown_action" });
  } catch (err) {
    return json({ status: "error", message: err.toString() });
  }
}

function doGet(e) {
  try {
    const stuVals = getSheet(SHEETS.students).getDataRange().getValues();
    const tchVals = getSheet(SHEETS.teachers).getDataRange().getValues();
    const logVals = getSheet(SHEETS.logs).getDataRange().getValues();

    const students = [];
    for (let i = stuVals.length - 1; i >= 1; i--) {
      const r = stuVals[i];
      if (!r[0]) continue;
      students.push({
        userId: String(r[0]), password: String(r[1]), name: String(r[2]),
        studentClass: String(r[3]), school: String(r[4]),
        phone: String(r[5]).replace(/^'/, ""), addedBy: String(r[6] || "Self"),
        createdAt: String(r[7] || ""), cluster: String(r[8] || "-"), district: String(r[9] || "-")
      });
    }

    const teachers = [];
    for (let i = tchVals.length - 1; i >= 1; i--) {
      const r = tchVals[i];
      if (!r[0]) continue;
      teachers.push({
        userId: String(r[0]), password: String(r[1]), name: String(r[2]),
        school: String(r[3]), cluster: String(r[4]), district: String(r[5]),
        phone: String(r[6]).replace(/^'/, ""), createdAt: String(r[7] || "")
      });
    }

    const logs = [];
    for (let i = logVals.length - 1; i >= 1; i--) {
      const r = logVals[i];
      if (!r[2] && !r[3]) continue;
      logs.push({
        timestamp: String(r[0]), role: String(r[1]), userId: String(r[2]),
        name: String(r[3]), studentClass: String(r[4]), school: String(r[5]),
        cluster: String(r[6] || "-"), district: String(r[7] || "-")
      });
    }

    return json({ status: "success", students, teachers, logs });
  } catch (err) {
    return json({ status: "error", message: err.toString(), students: [], teachers: [], logs: [] });
  }
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function testSupportEmail() {
  MailApp.sendEmail({
    to: SUPPORT_EMAIL,
    subject: "SIDHI Support Mail Test",
    body: "Test email from Google Apps Script."
  });
}
