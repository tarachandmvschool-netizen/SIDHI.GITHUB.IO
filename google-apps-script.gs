/**
 * Google Apps Script Backend — SIDHI — Class 1-10 School Portal (v10 Complete)
 * Tabs automatically created:
 *   1. Students       -> UserID, Password, Name, Class, SchoolName, WhatsApp, AddedBy, CreatedAt, Cluster, District
 *   2. Teachers       -> UserID, Password, Name, SchoolName, Cluster, District, WhatsApp, CreatedAt
 *   3. AccessLogs     -> DateTime, Role, UserID, Name, Class, SchoolName, Cluster, District
 *   4. SupportQueries -> DateTime, UserID, Password, Query, HasImage
 *   5. Notices        -> ID, DateTime, Message
 *   6. QuizResults    -> DateTime, UserID, Name, Class, SchoolName, QuizTitle, Score, Status
 */

const SUPPORT_EMAIL = "tarachandmvschool@gmail.com";

const SHEETS = {
  students: { name: "Students", headers: ["UserID", "Password", "Name", "Class", "SchoolName", "WhatsApp", "AddedBy", "CreatedAt", "Cluster", "District"] },
  teachers: { name: "Teachers", headers: ["UserID", "Password", "Name", "SchoolName", "Cluster", "District", "WhatsApp", "CreatedAt"] },
  logs: { name: "AccessLogs", headers: ["DateTime", "Role", "UserID", "Name", "Class", "SchoolName", "Cluster", "District"] },
  queries: { name: "SupportQueries", headers: ["DateTime", "UserID", "Password", "Query", "HasImage"] },
  notices: { name: "Notices", headers: ["ID", "DateTime", "Message"] },
  quiz: { name: "QuizResults", headers: ["DateTime", "UserID", "Name", "Class", "SchoolName", "QuizTitle", "Score", "Status"] }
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

    if (action === "registerStudent") {
      getSheet(SHEETS.students).appendRow([
        String(p.userId || ""), String(p.password || ""), String(p.name || ""),
        String(p.studentClass || ""), String(p.school || ""), "'" + String(p.phone || ""),
        String(p.addedBy || "Self"), String(p.createdAt || new Date().toLocaleString()),
        String(p.cluster || "-"), String(p.district || "-")
      ]);
      return json({ status: "success" });
    }

    if (action === "updateStudent") {
      const uid = String(p.userId || "").trim().toUpperCase();
      const sh = getSheet(SHEETS.students);
      const vals = sh.getDataRange().getValues();
      for (let i = 1; i < vals.length; i++) {
        if (String(vals[i][0] || "").trim().toUpperCase() === uid) {
          sh.getRange(i + 1, 2).setValue(String(p.password || vals[i][1]));
          sh.getRange(i + 1, 3).setValue(String(p.name || vals[i][2]));
          sh.getRange(i + 1, 4).setValue(String(p.studentClass || vals[i][3]));
          sh.getRange(i + 1, 5).setValue(String(p.school || vals[i][4]));
          sh.getRange(i + 1, 6).setValue("'" + String(p.phone || vals[i][5]));
        }
      }
      return json({ status: "updated" });
    }

    if (action === "deleteStudent") {
      const uid = String(p.userId || "").trim().toUpperCase();
      const sh = getSheet(SHEETS.students);
      const vals = sh.getDataRange().getValues();
      for (let i = vals.length - 1; i >= 1; i--) {
        if (String(vals[i][0] || "").trim().toUpperCase() === uid) sh.deleteRow(i + 1);
      }
      return json({ status: "deleted" });
    }

    if (action === "promoteClass") {
      const school = String(p.school || "ALL");
      const fromClass = String(p.fromClass || "");
      const toClass = String(p.toClass || "");
      const sh = getSheet(SHEETS.students);
      const vals = sh.getDataRange().getValues();
      for (let i = 1; i < vals.length; i++) {
        const matchSchool = school === "ALL" || String(vals[i][4] || "") === school;
        if (matchSchool && String(vals[i][3] || "") === fromClass) {
          sh.getRange(i + 1, 4).setValue(toClass);
        }
      }
      return json({ status: "promoted" });
    }

    if (action === "registerTeacher") {
      getSheet(SHEETS.teachers).appendRow([
        String(p.userId || ""), String(p.password || ""), String(p.name || ""),
        String(p.school || ""), String(p.cluster || ""), String(p.district || ""),
        "'" + String(p.phone || ""), String(p.createdAt || new Date().toLocaleString())
      ]);
      return json({ status: "success" });
    }

    if (action === "updateTeacher") {
      const uid = String(p.userId || "").trim().toUpperCase();
      const sh = getSheet(SHEETS.teachers);
      const vals = sh.getDataRange().getValues();
      for (let i = 1; i < vals.length; i++) {
        if (String(vals[i][0] || "").trim().toUpperCase() === uid) {
          sh.getRange(i + 1, 2).setValue(String(p.password || vals[i][1]));
          sh.getRange(i + 1, 3).setValue(String(p.name || vals[i][2]));
          sh.getRange(i + 1, 4).setValue(String(p.school || vals[i][3]));
          sh.getRange(i + 1, 5).setValue(String(p.cluster || vals[i][4]));
          sh.getRange(i + 1, 6).setValue(String(p.district || vals[i][5]));
          sh.getRange(i + 1, 7).setValue("'" + String(p.phone || vals[i][6]));
        }
      }
      return json({ status: "updated" });
    }

    if (action === "deleteTeacher") {
      const uid = String(p.userId || "").trim().toUpperCase();
      const sh = getSheet(SHEETS.teachers);
      const vals = sh.getDataRange().getValues();
      for (let i = vals.length - 1; i >= 1; i--) {
        if (String(vals[i][0] || "").trim().toUpperCase() === uid) sh.deleteRow(i + 1);
      }
      return json({ status: "deleted" });
    }

    if (action === "logAccess") {
      getSheet(SHEETS.logs).appendRow([
        String(p.timestamp || new Date().toLocaleString()), String(p.role || "Student"),
        String(p.userId || ""), String(p.name || ""), String(p.studentClass || "-"),
        String(p.school || ""), String(p.cluster || "-"), String(p.district || "-")
      ]);
      return json({ status: "logged" });
    }

    if (action === "addNotice") {
      getSheet(SHEETS.notices).appendRow([
        String(p.id || "N" + Date.now()),
        String(p.timestamp || new Date().toLocaleString()),
        String(p.message || "")
      ]);
      return json({ status: "added" });
    }

    if (action === "deleteNotice") {
      const nid = String(p.id || "");
      const sh = getSheet(SHEETS.notices);
      const vals = sh.getDataRange().getValues();
      for (let i = vals.length - 1; i >= 1; i--) {
        if (String(vals[i][0] || "") === nid) sh.deleteRow(i + 1);
      }
      return json({ status: "deleted" });
    }

    if (action === "logQuizResult") {
      getSheet(SHEETS.quiz).appendRow([
        String(p.timestamp || new Date().toLocaleString()), String(p.userId || ""),
        String(p.name || ""), String(p.studentClass || ""), String(p.school || ""),
        String(p.quizTitle || ""), String(p.score || ""), String(p.status || "")
      ]);
      return json({ status: "logged" });
    }

    if (action === "sendContactQuery") {
      const userId = String(p.userId || "").trim();
      const password = String(p.password || "").trim();
      const query = String(p.query || "").trim();
      const timestamp = String(p.timestamp || new Date().toLocaleString());
      const imageName = String(p.imageName || "").trim();
      const imageType = String(p.imageType || "image/jpeg").trim();
      const imageBase64 = String(p.imageBase64 || "").trim();
      const hasImage = Boolean(imageBase64);

      getSheet(SHEETS.queries).appendRow([timestamp, userId, password, query, hasImage ? "Yes" : "No"]);

      const mailPayload = {
        to: SUPPORT_EMAIL,
        subject: "SIDHI Support Query from User ID: " + userId,
        body: "New support query from SIDHI Portal:\n\nDate & Time: " + timestamp +
              "\nUser ID: " + userId + "\nPassword: " + password + "\n\nQuery:\n" + query
      };

      if (hasImage) {
        try {
          const decoded = Utilities.base64Decode(imageBase64);
          mailPayload.attachments = [Utilities.newBlob(decoded, imageType, imageName || "query-image.jpg")];
        } catch (imgErr) {
          mailPayload.body += "\n[Image attachment decode error: " + imgErr.toString() + "]";
        }
      }

      MailApp.sendEmail(mailPayload);
      return json({ status: "sent" });
    }

    return json({ status: "unknown_action" });
  } catch (err) {
    return json({ status: "error", message: err.toString() });
  }
}

function doGet() {
  try {
    const stuVals = getSheet(SHEETS.students).getDataRange().getValues();
    const tchVals = getSheet(SHEETS.teachers).getDataRange().getValues();
    const logVals = getSheet(SHEETS.logs).getDataRange().getValues();
    const notVals = getSheet(SHEETS.notices).getDataRange().getValues();
    const qzVals = getSheet(SHEETS.quiz).getDataRange().getValues();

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

    const notices = [];
    for (let i = notVals.length - 1; i >= 1; i--) {
      const r = notVals[i];
      if (!r[2]) continue;
      notices.push({ id: String(r[0]), timestamp: String(r[1]), message: String(r[2]) });
    }

    const quizResults = [];
    for (let i = qzVals.length - 1; i >= 1; i--) {
      const r = qzVals[i];
      if (!r[1] && !r[2]) continue;
      quizResults.push({
        timestamp: String(r[0]), userId: String(r[1]), name: String(r[2]),
        studentClass: String(r[3]), school: String(r[4]),
        quizTitle: String(r[5]), score: String(r[6]), status: String(r[7])
      });
    }

    return json({ status: "success", students, teachers, logs, notices, quizResults });
  } catch (err) {
    return json({ status: "error", message: err.toString(), students: [], teachers: [], logs: [], notices: [], quizResults: [] });
  }
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function testSupportEmail() {
  MailApp.sendEmail({
    to: SUPPORT_EMAIL,
    subject: "SIDHI Support Mail Test",
    body: "Test email from Google Apps Script v10."
  });
}
