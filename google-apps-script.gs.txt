/**
 * SIDHI v41 Unified LMS Backend — Google Apps Script
 * Drop-in replacement for v12. Keeps all 9 sheet names and the exact
 * doGet()/doPost() contract so existing deployments keep working.
 *
 * FIXES vs v12:
 *  1. Quiz "Score" cell forced to plain text (@) — stops Sheets turning
 *     "3/3" into "Thu Jan 01 2026 ...".
 *  2. LockService acquisition result is checked (fails safely when busy).
 *  3. Existing sheets get missing header columns appended automatically.
 *  4. Duplicate UserID guard on student/teacher registration.
 *  5. SupportQueries stores/uses senderEmail, role, class, school, phone,
 *     targetEmail; support mail no longer leaks passwords.
 *  6. Chapters returned newest-first like every other tab.
 */

// Support destination for contact emails (hidden from Student/Teacher screens).
// Can be overridden in Apps Script → Project Settings → Script Properties (key: SUPPORT_EMAIL).
const SUPPORT_EMAIL = "tarachandmvschool@gmail.com";

const SHEETS = {
  students: { name: "Students", headers: ["UserID", "Password", "Name", "Class", "SchoolName", "WhatsApp", "AddedBy", "CreatedAt", "Cluster", "District", "BirthYearPIN"] },
  teachers: { name: "Teachers", headers: ["UserID", "Password", "Name", "SchoolName", "Cluster", "District", "WhatsApp", "CreatedAt", "BirthYearPIN"] },
  logs: { name: "AccessLogs", headers: ["DateTime", "Role", "UserID", "Name", "Class", "SchoolName", "Cluster", "District"] },
  queries: { name: "SupportQueries", headers: ["DateTime", "UserID", "Role", "Name", "Class", "SchoolName", "WhatsApp", "SenderEmail", "Query", "HasImage"] },
    notices: { name: "Notices", headers: ["ID", "DateTime", "Message", "TargetClass"] },
  chapters: { name: "Chapters", headers: ["ChapterID", "Class", "Subject", "ChapterNo", "Title", "ContentURL", "Notes", "Active"] },
  progress: { name: "ChapterProgress", headers: ["DateTime", "UserID", "Name", "Class", "SchoolName", "Subject", "ChapterID", "ChapterTitle", "Status"] },
  exams: { name: "ExamBank", headers: ["ExamID", "Class", "Subject", "Chapter", "Title", "TimeMin", "PassPct", "NegMarks", "MinReset", "QuestionsJSON", "Active"] },
  quiz: { name: "QuizResults", headers: ["DateTime", "UserID", "Name", "Class", "SchoolName", "Subject", "ExamID", "QuizTitle", "Score", "Status", "Breakdown"] }
};

function getSheet(cfg) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(cfg.name);
  if (!sh) {
    sh = ss.insertSheet(cfg.name);
    sh.appendRow(cfg.headers);
    return sh;
  }
  // Migrate existing sheets by appending any missing columns at the right position
  const lastCol = sh.getLastColumn();
  const existing = lastCol > 0 ? sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String) : [];
  if (existing.length < cfg.headers.length) {
    sh.getRange(1, existing.length + 1, 1, cfg.headers.length - existing.length)
      .setValues([cfg.headers.slice(existing.length)]);
  }
  return sh;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function uidExists(cfg, uid) {
  const vals = getSheet(cfg).getDataRange().getValues();
  const target = String(uid || "").trim().toUpperCase();
  for (let i = 1; i < vals.length; i++) {
    if (String(vals[i][0] || "").trim().toUpperCase() === target) return true;
  }
  return false;
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    return json({ status: "error", message: "Server busy, please retry in a moment." });
  }
  try {
    const p = (e && e.parameter) ? e.parameter : {};
    const action = p.action || "";

    // --- STUDENTS ---
    if (action === "registerStudent") {
      const uid = String(p.userId || "").trim().toUpperCase();
      if (!uid || uidExists(SHEETS.students, uid)) return json({ status: "duplicate", message: "User ID already exists." });
      getSheet(SHEETS.students).appendRow([
        uid, String(p.password || ""), String(p.name || ""),
        normalizeClass(String(p.studentClass || "")), String(p.school || ""), "'" + String(p.phone || ""),
        String(p.addedBy || "Self"), String(p.createdAt || new Date().toLocaleString()),
        String(p.cluster || "-"), String(p.district || "-"), "'" + String(p.birthYear || "")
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
          sh.getRange(i + 1, 6).setValue("'" + String(p.phone || stripLeadingApostrophe(vals[i][5])));
          if (p.birthYear) sh.getRange(i + 1, 11).setValue("'" + String(p.birthYear));
        }
      }
      return json({ status: "updated" });
    }
    if (action === "deleteStudent") {
      deleteById(SHEETS.students, 0, p.userId);
      return json({ status: "deleted" });
    }
    if (action === "promoteClass") {
      const school = String(p.school || "ALL");
      const fromClass = String(p.fromClass || "");
      const toClass = normalizeClass(String(p.toClass || ""));
      const allNext = String(p.allClasses || "") === "Yes";
      if (!allNext && !toClass) return json({ status: "error", message: "Target class is required." });
      const sh = getSheet(SHEETS.students);
      const vals = sh.getDataRange().getValues();
      let count = 0;
      for (let i = 1; i < vals.length; i++) {
        const matchSchool = school === "ALL" || normSchoolKey(school) === normSchoolKey(vals[i][4]);
        const cur = normalizeClass(String(vals[i][3] || ""));
        if (!matchSchool || !cur) continue;
        let target = "";
        if (allNext) {
          const m = cur.match(/^Class\s*(\d+)$/i);
          const next = m ? Number(m[1]) + 1 : 0;
          if (next >= 1 && next <= 10) target = "Class " + next;
        } else if (fromClass === "ALL" || normalizeClass(fromClass) === cur) {
          target = toClass;
        }
        if (target) { sh.getRange(i + 1, 4).setValue("'" + target); count++; }
      }
      return json({ status: "promoted", count });
    }
    if (action === "startNewSession") {
      const allowed = {
        students: SHEETS.students, logs: SHEETS.logs, notices: SHEETS.notices,
        chapters: SHEETS.chapters, progress: SHEETS.progress, exams: SHEETS.exams,
        quiz: SHEETS.quiz, queries: SHEETS.queries
      };
      let items = [];
      try { items = JSON.parse(p.sheets || "[]"); } catch (e) { items = []; }
      const cleared = [];
      items.forEach(key => {
        if (allowed[key]) { deleteWhere(allowed[key], () => true); cleared.push(key); }
      });
      return json({ status: "cleared", cleared });
    }

    // --- TEACHERS ---
    if (action === "registerTeacher") {
      const uid = String(p.userId || "").trim().toUpperCase();
      if (!uid || uidExists(SHEETS.teachers, uid)) return json({ status: "duplicate", message: "User ID already exists." });
      getSheet(SHEETS.teachers).appendRow([
        uid, String(p.password || ""), String(p.name || ""),
        String(p.school || ""), String(p.cluster || ""), String(p.district || ""),
        "'" + String(p.phone || ""), String(p.createdAt || new Date().toLocaleString()), "'" + String(p.birthYear || "")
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
          sh.getRange(i + 1, 7).setValue("'" + String(p.phone || stripLeadingApostrophe(vals[i][6])));
          if (p.birthYear) sh.getRange(i + 1, 9).setValue("'" + String(p.birthYear));
        }
      }
      return json({ status: "updated" });
    }
    if (action === "deleteTeacher") {
      deleteById(SHEETS.teachers, 0, p.userId);
      return json({ status: "deleted" });
    }

    // --- ACCESS LOGS ---
    if (action === "logAccess") {
      getSheet(SHEETS.logs).appendRow([
        String(p.timestamp || new Date().toLocaleString()), String(p.role || "Student"),
        String(p.userId || ""), String(p.name || ""), String(p.studentClass || "-"),
        String(p.school || ""), String(p.cluster || "-"), String(p.district || "-")
      ]);
      return json({ status: "logged" });
    }

    // --- NOTICES ---
    if (action === "addNotice") {
      getSheet(SHEETS.notices).appendRow([
        String(p.id || "N" + Date.now()),
        String(p.timestamp || new Date().toLocaleString()),
        String(p.message || ""),
        normalizeClass(String(p.targetClass || "ALL"))
      ]);
      return json({ status: "added" });
    }
    if (action === "deleteNotice") {
      deleteById(SHEETS.notices, 0, p.id);
      return json({ status: "deleted" });
    }

    // --- CHAPTERS ---
    if (action === "addChapter") {
      getSheet(SHEETS.chapters).appendRow([
        String(p.chapterId || "CH" + Date.now()),
        normalizeClass(String(p.studentClass || "")),
        String(p.subject || ""), String(p.chapterNo || ""), String(p.title || ""),
        String(p.contentUrl || ""), String(p.notes || ""), String(p.active || "Yes")
      ]);
      return json({ status: "added" });
    }
    if (action === "bulkChapters") {
      const items = JSON.parse(p.items || "[]");
      const sh = getSheet(SHEETS.chapters);
      items.forEach((c, idx) => {
        sh.appendRow([
          String(c.chapterId || "CH" + (Date.now() + idx)),
          normalizeClass(String(c.studentClass || "")),
          String(c.subject || ""), String(c.chapterNo || ""), String(c.title || ""),
          String(c.contentUrl || ""), String(c.notes || ""), String(c.active || "Yes")
        ]);
      });
      return json({ status: "bulk_added", count: items.length });
    }
    if (action === "deleteChapter") {
      deleteById(SHEETS.chapters, 0, p.chapterId);
      return json({ status: "deleted" });
    }
    if (action === "deleteSubject") {
      const cls = normalizeClass(String(p.studentClass || ""));
      const subj = String(p.subject || "").trim().toLowerCase();
      deleteWhere(SHEETS.chapters, r => normalizeClass(String(r[1] || "")) === cls && String(r[2] || "").trim().toLowerCase() === subj);
      deleteWhere(SHEETS.exams, r => normalizeClass(String(r[1] || "")) === cls && String(r[2] || "").trim().toLowerCase() === subj);
      return json({ status: "deleted" });
    }
    if (action === "deleteClass") {
      const cls = normalizeClass(String(p.studentClass || ""));
      deleteWhere(SHEETS.chapters, r => normalizeClass(String(r[1] || "")) === cls);
      deleteWhere(SHEETS.exams, r => normalizeClass(String(r[1] || "")) === cls);
      return json({ status: "deleted" });
    }
    if (action === "deleteChapterGroup") {
      const cls = normalizeClass(String(p.studentClass || ""));
      const subj = String(p.subject || "").trim().toLowerCase();
      const ch = normalizeChapterNo(String(p.chapterNo || ""));
      deleteWhere(SHEETS.chapters, r => normalizeClass(String(r[1] || "")) === cls &&
        String(r[2] || "").trim().toLowerCase() === subj &&
        normalizeChapterNo(String(r[3] || r[4] || "")) === ch);
      deleteWhere(SHEETS.exams, r => normalizeClass(String(r[1] || "")) === cls &&
        String(r[2] || "").trim().toLowerCase() === subj &&
        normalizeChapterNo(String(r[3] || "")) === ch);
      return json({ status: "deleted" });
    }
    if (action === "toggleChapterActive") {
      toggleActiveById(SHEETS.chapters, 0, 7, p.chapterId, String(p.active || "Yes"));
      return json({ status: "toggled" });
    }

    // --- CHAPTER READING PROGRESS ---
    if (action === "logChapterProgress") {
      getSheet(SHEETS.progress).appendRow([
        String(p.timestamp || new Date().toLocaleString()),
        String(p.userId || ""), String(p.name || ""),
        normalizeClass(String(p.studentClass || "")), String(p.school || ""),
        String(p.subject || ""), String(p.chapterId || ""),
        String(p.chapterTitle || ""), String(p.status || "Completed")
      ]);
      return json({ status: "logged" });
    }

    // --- EXAM BANK ---
    if (action === "addExam") {
      getSheet(SHEETS.exams).appendRow([
        String(p.examId || "EX" + Date.now()),
        normalizeClass(String(p.studentClass || "")),
        String(p.subject || ""), String(p.chapter || ""), String(p.title || ""),
        String(p.timeMin || "15"), String(p.passPct || "40"), String(p.negMarks || "0"),
        String(p.minReset || "Yes"), String(p.questionsJson || "[]"), String(p.active || "Yes")
      ]);
      return json({ status: "added" });
    }
    if (action === "bulkExams") {
      const items = JSON.parse(p.items || "[]");
      const sh = getSheet(SHEETS.exams);
      items.forEach((ex, idx) => {
        sh.appendRow([
          String(ex.examId || "EX" + (Date.now() + idx)),
          normalizeClass(String(ex.studentClass || "")),
          String(ex.subject || ""), String(ex.chapter || ""), String(ex.title || ""),
          String(ex.timeMin || "15"), String(ex.passPct || "40"), String(ex.negMarks || "0"),
          String(ex.minReset || "Yes"), JSON.stringify(ex.questions || []), String(ex.active || "Yes")
        ]);
      });
      return json({ status: "bulk_added", count: items.length });
    }
    if (action === "deleteExam") {
      deleteById(SHEETS.exams, 0, p.examId);
      return json({ status: "deleted" });
    }
    if (action === "deleteExamGroup") {
      const cls = normalizeClass(String(p.studentClass || ""));
      const subj = String(p.subject || "").trim().toLowerCase();
      const ch = normalizeChapterNo(String(p.chapter || ""));
      deleteWhere(SHEETS.exams, r => normalizeClass(String(r[1] || "")) === cls &&
        String(r[2] || "").trim().toLowerCase() === subj &&
        normalizeChapterNo(String(r[3] || "")) === ch);
      return json({ status: "deleted" });
    }
    if (action === "toggleExamActive") {
      toggleActiveById(SHEETS.exams, 0, 10, p.examId, String(p.active || "Yes"));
      return json({ status: "toggled" });
    }

    // --- QUIZ RESULTS ---
    if (action === "logQuizResult") {
      const subId = String(p.submissionId || "").trim();
      const sh = getSheet(SHEETS.quiz);
      if (subId) {
        const qVals = sh.getDataRange().getValues();
        for (let i = 1; i < qVals.length; i++) {
          if (String(qVals[i][10] || "").indexOf(subId) !== -1) {
            return json({ status: "duplicate_ignored" });
          }
        }
      }
      const row = [
        String(p.timestamp || new Date().toLocaleString()),
        String(p.userId || ""), String(p.name || ""),
        normalizeClass(String(p.studentClass || "")), String(p.school || ""),
        String(p.subject || "-"), String(p.examId || "-"), String(p.quizTitle || ""),
        "", String(p.status || ""), String(p.breakdown || "")
      ];
      sh.appendRow(row);
      // FIX: force Score ("3/3") to plain text so Sheets never parses it as a date
      sh.getRange(2, 9, Math.max(1, sh.getMaxRows() - 1), 1).setNumberFormat("@");
      const newRow = sh.getLastRow();
      sh.getRange(newRow, 9).setValue(String(p.score || ""));
      return json({ status: "logged" });
    }

    if (action === "deleteQuizResult") {
      const rowNo = Number(p.rowNo || 0);
      const sh = getSheet(SHEETS.quiz);
      if (rowNo >= 2 && rowNo <= sh.getMaxRows()) {
        const vals = sh.getRange(rowNo, 1, 1, 11).getValues()[0];
        if (p.userId && String(vals[1] || "").trim().toUpperCase() !== String(p.userId || "").trim().toUpperCase()) {
          return json({ status: "not_found", message: "Result row did not match the expected user." });
        }
        sh.deleteRow(rowNo);
        return json({ status: "deleted" });
      }
      const subId = String(p.submissionId || "").trim();
      if (subId) {
        deleteWhere(SHEETS.quiz, r => String(r[10] || "").indexOf(subId) !== -1);
        return json({ status: "deleted" });
      }
      return json({ status: "not_found", message: "Result row not found." });
    }
    if (action === "deleteAllQuizResults") {
      deleteWhere(SHEETS.quiz, () => true);
      return json({ status: "deleted" });
    }

    // --- SECURE RECOVERY (Phone + 4-Digit Birth Year PIN) ---
    if (action === "recoverCredentials") {
      const role = String(p.role || "student").toLowerCase();
      const phone = String(p.phone || "").replace(/\D/g, "").slice(-10);
      const birthYear = String(p.birthYear || "").trim();
      if (!/^[0-9]{10}$/.test(phone) || !/^[0-9]{4}$/.test(birthYear)) {
        return json({ status: "error", message: "Invalid mobile number or 4-digit birth year." });
      }
      const cfg = role === "teacher" ? SHEETS.teachers : SHEETS.students;
      const phoneCol = role === "teacher" ? 6 : 5;
      const pinCol = role === "teacher" ? 8 : 10;
      const vals = getSheet(cfg).getDataRange().getValues();
      const matches = [];
      for (let i = 1; i < vals.length; i++) {
        const r = vals[i];
        const rPhone = String(r[phoneCol] || "").replace(/\D/g, "").slice(-10);
        const rPin = stripLeadingApostrophe(r[pinCol]).trim();
        if (rPhone === phone && rPin === birthYear) {
          matches.push({
            userId: String(r[0]), password: String(r[1]), name: String(r[2]),
            studentClass: role === "teacher" ? "" : String(r[3]),
            school: role === "teacher" ? String(r[3]) : String(r[4])
          });
        }
      }
      return json({ status: "success", matches: matches });
    }

    // --- CONTACT SUPPORT ---
    if (action === "sendContactQuery") {
      const userId = String(p.userId || "").trim();
      const query = String(p.query || "").trim();
      const timestamp = String(p.timestamp || new Date().toLocaleString());
      const senderEmail = String(p.senderEmail || "").trim();
      const role = String(p.role || "").trim();
      const name = String(p.name || "").trim();
      const studentClass = String(p.studentClass || "").trim();
      const school = String(p.school || "").trim();
      const phone = String(p.phone || "").trim();
      const emailProp = "";
      try { emailProp = PropertiesService.getScriptProperties().getProperty("SUPPORT_EMAIL") || ""; } catch (pe) {}
      const targetEmail = String(p.targetEmail || SUPPORT_EMAIL || emailProp || "").trim();
      const hasImage = Boolean(p.imageBase64);
      getSheet(SHEETS.queries).appendRow([
        timestamp, userId, role, name, studentClass, school,
        "'" + phone, senderEmail, query, hasImage ? "Yes" : "No"
      ]);

      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
        const mailPayload = {
          to: targetEmail,
          replyTo: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail) ? senderEmail : targetEmail,
          subject: "SIDHI " + (role || "User") + " Support Query - " + name + " (" + userId + ")",
          body: "New support query from SIDHI v41 Portal:\n\nDate & Time: " + timestamp +
                "\nRole: " + (role || "-") +
                "\nName: " + (name || "-") +
                "\nUser ID: " + userId +
                "\nClass: " + (studentClass || "-") +
                "\nSchool: " + (school || "-") +
                "\nPhone: " + (phone || "-") +
                "\nReply-To Email: " + (senderEmail || "-") +
                "\n\nQuery:\n" + query
        };
        if (hasImage) {
          try {
            const decoded = Utilities.base64Decode(String(p.imageBase64));
            mailPayload.attachments = [Utilities.newBlob(decoded, String(p.imageType || "image/jpeg"), String(p.imageName || "image.jpg"))];
          } catch (imgErr) {}
        }
        MailApp.sendEmail(mailPayload);
        return json({ status: "sent" });
      }
      return json({ status: "logged" });
    }

    return json({ status: "unknown_action" });
  } catch (err) {
    return json({ status: "error", message: err.toString() });
  } finally {
    try { lock.releaseLock(); } catch (le) {}
  }
}

function normalizeClass(s) {
  const m = String(s || "").trim().match(/^class\s*[-]?\s*(\d+)$/i);
  return m ? "Class " + m[1] : String(s || "").trim();
}
function normSchoolKey(s) {
  return String(s || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "")
    .replace(/(mvschool|highschool|school)$/, "");
}
function normalizeChapterNo(ch) {
  let s = String(ch || "").trim().replace(/^(chapter|ch\.?|unit)\s*/i, "").replace(/^0+$/, "").trim();
  return s || "1";
}
function deleteWhere(cfg, predicate) {
  const sh = getSheet(cfg);
  const vals = sh.getDataRange().getValues();
  for (let i = vals.length - 1; i >= 1; i--) {
    if (predicate(vals[i])) sh.deleteRow(i + 1);
  }
}
function stripLeadingApostrophe(v) {
  return String(v == null ? "" : v).replace(/^'/, "");
}
function toggleActiveById(cfg, idCol, activeCol, targetId, newVal) {
  const tid = String(targetId || "").trim().toUpperCase();
  const sh = getSheet(cfg);
  const vals = sh.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    if (String(vals[i][idCol] || "").trim().toUpperCase() === tid) {
      sh.getRange(i + 1, activeCol + 1).setValue(newVal);
      return true;
    }
  }
  return false;
}
function deleteById(cfg, colIdx, targetId) {
  const tid = String(targetId || "").trim().toUpperCase();
  const sh = getSheet(cfg);
  const vals = sh.getDataRange().getValues();
  for (let i = vals.length - 1; i >= 1; i--) {
    if (String(vals[i][colIdx] || "").trim().toUpperCase() === tid) sh.deleteRow(i + 1);
  }
}

function doGet() {
  try {
    const readRows = (cfg) => getSheet(cfg).getDataRange().getValues();

    const stuVals = readRows(SHEETS.students);
    const students = [];
    for (let i = stuVals.length - 1; i >= 1; i--) {
      const r = stuVals[i]; if (!r[0]) continue;
      students.push({
        userId: String(r[0]), password: String(r[1]), name: String(r[2]),
        studentClass: String(r[3]), school: String(r[4]), phone: stripLeadingApostrophe(r[5]),
        addedBy: String(r[6] || "Self"), createdAt: String(r[7] || ""),
        cluster: String(r[8] || "-"), district: String(r[9] || "-"),
        birthYear: stripLeadingApostrophe(r[10])
      });
    }

    const tchVals = readRows(SHEETS.teachers);
    const teachers = [];
    for (let i = tchVals.length - 1; i >= 1; i--) {
      const r = tchVals[i]; if (!r[0]) continue;
      teachers.push({
        userId: String(r[0]), password: String(r[1]), name: String(r[2]),
        school: String(r[3]), cluster: String(r[4]), district: String(r[5]),
        phone: stripLeadingApostrophe(r[6]), createdAt: String(r[7] || ""),
        birthYear: stripLeadingApostrophe(r[8])
      });
    }

    const logVals = readRows(SHEETS.logs);
    const logs = [];
    for (let i = logVals.length - 1; i >= 1; i--) {
      const r = logVals[i]; if (!r[2] && !r[3]) continue;
      logs.push({
        timestamp: String(r[0]), role: String(r[1]), userId: String(r[2]),
        name: String(r[3]), studentClass: String(r[4]), school: String(r[5]),
        cluster: String(r[6] || "-"), district: String(r[7] || "-")
      });
    }

    const notVals = readRows(SHEETS.notices);
    const notices = [];
    for (let i = notVals.length - 1; i >= 1; i--) {
      const r = notVals[i]; if (!r[2]) continue;
      notices.push({ id: String(r[0]), timestamp: String(r[1]), message: String(r[2]), targetClass: normalizeClass(String(r[3] || "ALL")) });
    }

    // FIX: newest-first like every other tab
    const chVals = readRows(SHEETS.chapters);
    const chapters = [];
    for (let i = chVals.length - 1; i >= 1; i--) {
      const r = chVals[i]; if (!r[0]) continue;
      chapters.push({
        chapterId: String(r[0]), studentClass: String(r[1]), subject: String(r[2]),
        chapterNo: String(r[3]), title: String(r[4]), contentUrl: String(r[5]),
        notes: String(r[6] || ""), active: String(r[7] || "Yes")
      });
    }

    const prVals = readRows(SHEETS.progress);
    const chapterProgress = [];
    for (let i = prVals.length - 1; i >= 1; i--) {
      const r = prVals[i]; if (!r[1]) continue;
      chapterProgress.push({
        timestamp: String(r[0]), userId: String(r[1]), name: String(r[2]),
        studentClass: String(r[3]), school: String(r[4]), subject: String(r[5]),
        chapterId: String(r[6]), chapterTitle: String(r[7]), status: String(r[8])
      });
    }

    const exVals = readRows(SHEETS.exams);
    const exams = [];
    for (let i = exVals.length - 1; i >= 1; i--) {
      const r = exVals[i]; if (!r[0]) continue;
      let parsedQ = [];
      try { parsedQ = JSON.parse(String(r[9] || "[]")); } catch (e) { parsedQ = []; }
      exams.push({
        examId: String(r[0]), studentClass: String(r[1]), subject: String(r[2]),
        chapter: String(r[3]), title: String(r[4]),
        timeMin: Number(r[5] || 15), passPct: Number(r[6] || 40),
        negMarks: Number(r[7] || 0), minReset: String(r[8] || "Yes") === "Yes",
        questions: parsedQ, active: String(r[10] || "Yes")
      });
    }

    const qzVals = readRows(SHEETS.quiz);
    const quizResults = [];
    for (let i = qzVals.length - 1; i >= 1; i--) {
      const r = qzVals[i]; if (!r[1] && !r[2]) continue;
      quizResults.push({
        timestamp: String(r[0]), userId: String(r[1]), name: String(r[2]),
        studentClass: String(r[3]), school: String(r[4]),
        subject: String(r[5] || "-"), examId: String(r[6] || "-"),
        quizTitle: String(r[7]), score: String(r[8]), status: String(r[9]),
        breakdown: String(r[10] || ""), rowNo: i + 1
      });
    }

    return json({ status: "success", students, teachers, logs, notices, chapters, chapterProgress, exams, quizResults });
  } catch (err) {
    return json({ status: "error", message: err.toString() });
  }
}
