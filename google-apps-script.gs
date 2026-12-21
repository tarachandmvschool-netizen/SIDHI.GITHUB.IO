/**
 * Google Apps Script Backend — SIDHI — Class 1-10 School Portal (3 Tabs)
 * Automatically creates:
 *   1. "Students"   -> UserID, Password, Name, Class, SchoolName, WhatsApp, AddedBy, CreatedAt, Cluster, District
 *   2. "Teachers"   -> UserID, Password, Name, SchoolName, Cluster, District, WhatsApp, CreatedAt
 *   3. "AccessLogs" -> DateTime, Role, UserID, Name, Class, SchoolName, Cluster, District
 */

const SHEETS = {
  students: { name: "Students", headers: ["UserID", "Password", "Name", "Class", "SchoolName", "WhatsApp", "AddedBy", "CreatedAt", "Cluster", "District"] },
  teachers: { name: "Teachers", headers: ["UserID", "Password", "Name", "SchoolName", "Cluster", "District", "WhatsApp", "CreatedAt"] },
  logs: { name: "AccessLogs", headers: ["DateTime", "Role", "UserID", "Name", "Class", "SchoolName", "Cluster", "District"] }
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
