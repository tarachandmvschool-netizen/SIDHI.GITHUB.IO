/**
 * SIDHI v12 Unified LMS Backend — Google Apps Script
 * Automatically creates and manages all 9 tabs:
 *   1. Students        -> UserID, Password, Name, Class, SchoolName, WhatsApp, AddedBy, CreatedAt, Cluster, District
 *   2. Teachers        -> UserID, Password, Name, SchoolName, Cluster, District, WhatsApp, CreatedAt
 *   3. AccessLogs      -> DateTime, Role, UserID, Name, Class, SchoolName, Cluster, District
 *   4. SupportQueries  -> DateTime, UserID, Password, Query, HasImage
 *   5. Notices         -> ID, DateTime, Message
 *   6. Chapters        -> ChapterID, Class, Subject, ChapterNo, Title, ContentURL, Notes, Active
 *   7. ChapterProgress -> DateTime, UserID, Name, Class, SchoolName, Subject, ChapterID, ChapterTitle, Status
 *   8. ExamBank        -> ExamID, Class, Subject, Chapter, Title, TimeMin, PassPct, NegMarks, MinReset, QuestionsJSON, Active
 *   9. QuizResults     -> DateTime, UserID, Name, Class, SchoolName, Subject, ExamID, QuizTitle, Score, Status, Breakdown
 */

const SUPPORT_EMAIL = "tarachandmvschool@gmail.com";

const SHEETS = {
  students: { name: "Students", headers: ["UserID", "Password", "Name", "Class", "SchoolName", "WhatsApp", "AddedBy", "CreatedAt", "Cluster", "District", "BirthYearPIN"] },
  teachers: { name: "Teachers", headers: ["UserID", "Password", "Name", "SchoolName", "Cluster", "District", "WhatsApp", "CreatedAt", "BirthYearPIN"] },
  logs: { name: "AccessLogs", headers: ["DateTime", "Role", "UserID", "Name", "Class", "SchoolName", "Cluster", "District"] },
  queries: { name: "SupportQueries", headers: ["DateTime", "UserID", "Password", "Query", "HasImage"] },
  notices: { name: "Notices", headers: ["ID", "DateTime", "Message"] },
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
  }
  return sh;
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(15000);
  try {
    const p = (e && e.parameter) ? e.parameter : {};
    const action = p.action || "";

    // --- STUDENTS ---
    if (action === "registerStudent") {
      getSheet(SHEETS.students).appendRow([
        String(p.userId || ""), String(p.password || ""), String(p.name || ""),
        String(p.studentClass || ""), String(p.school || ""), "'" + String(p.phone || ""),
        String(p.addedBy || "Self"), String(p.createdAt || new Date().toLocaleString()),
        String(p.cluster || "-"), String(p.district || "-"), String(p.birthYear || "")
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
      deleteById(SHEETS.students, 0, p.userId);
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

    // --- TEACHERS ---
    if (action === "registerTeacher") {
      getSheet(SHEETS.teachers).appendRow([
        String(p.userId || ""), String(p.password || ""), String(p.name || ""),
        String(p.school || ""), String(p.cluster || ""), String(p.district || ""),
        "'" + String(p.phone || ""), String(p.createdAt || new Date().toLocaleString()), String(p.birthYear || "")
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
        String(p.message || "")
      ]);
      return json({ status: "added" });
    }
    if (action === "deleteNotice") {
      deleteById(SHEETS.notices, 0, p.id);
      return json({ status: "deleted" });
    }

    // --- CHAPTERS (Admin Bulk / Single) ---
    if (action === "addChapter") {
      getSheet(SHEETS.chapters).appendRow([
        String(p.chapterId || "CH" + Date.now()),
        String(p.studentClass || ""),
        String(p.subject || ""),
        String(p.chapterNo || ""),
        String(p.title || ""),
        String(p.contentUrl || ""),
        String(p.notes || ""),
        String(p.active || "Yes")
      ]);
      return json({ status: "added" });
    }
    if (action === "bulkChapters") {
      const items = JSON.parse(p.items || "[]");
      const sh = getSheet(SHEETS.chapters);
      items.forEach((c, idx) => {
        sh.appendRow([
          String(c.chapterId || "CH" + (Date.now() + idx)),
          String(c.studentClass || ""),
          String(c.subject || ""),
          String(c.chapterNo || ""),
          String(c.title || ""),
          String(c.contentUrl || ""),
          String(c.notes || ""),
          String(c.active || "Yes")
        ]);
      });
      return json({ status: "bulk_added", count: items.length });
    }
    if (action === "deleteChapter") {
      deleteById(SHEETS.chapters, 0, p.chapterId);
      return json({ status: "deleted" });
    }

    // --- CHAPTER READING PROGRESS (Auto Sync from Student Panel) ---
    if (action === "logChapterProgress") {
      getSheet(SHEETS.progress).appendRow([
        String(p.timestamp || new Date().toLocaleString()),
        String(p.userId || ""),
        String(p.name || ""),
        String(p.studentClass || ""),
        String(p.school || ""),
        String(p.subject || ""),
        String(p.chapterId || ""),
        String(p.chapterTitle || ""),
        String(p.status || "Completed")
      ]);
      return json({ status: "logged" });
    }

    // --- EXAM BANK (Admin Bulk / Single) ---
    if (action === "addExam") {
      getSheet(SHEETS.exams).appendRow([
        String(p.examId || "EX" + Date.now()),
        String(p.studentClass || ""),
        String(p.subject || ""),
        String(p.chapter || ""),
        String(p.title || ""),
        String(p.timeMin || "15"),
        String(p.passPct || "40"),
        String(p.negMarks || "0"),
        String(p.minReset || "Yes"),
        String(p.questionsJson || "[]"),
        String(p.active || "Yes")
      ]);
      return json({ status: "added" });
    }
    if (action === "bulkExams") {
      const items = JSON.parse(p.items || "[]");
      const sh = getSheet(SHEETS.exams);
      items.forEach((ex, idx) => {
        sh.appendRow([
          String(ex.examId || "EX" + (Date.now() + idx)),
          String(ex.studentClass || ""),
          String(ex.subject || ""),
          String(ex.chapter || ""),
          String(ex.title || ""),
          String(ex.timeMin || "15"),
          String(ex.passPct || "40"),
          String(ex.negMarks || "0"),
          String(ex.minReset || "Yes"),
          JSON.stringify(ex.questions || []),
          String(ex.active || "Yes")
        ]);
      });
      return json({ status: "bulk_added", count: items.length });
    }
    if (action === "deleteExam") {
      deleteById(SHEETS.exams, 0, p.examId);
      return json({ status: "deleted" });
    }
    if (action === "toggleChapterActive") {
      toggleActiveById(SHEETS.chapters, 0, 7, p.chapterId, String(p.active || "Yes"));
      return json({ status: "toggled" });
    }
    if (action === "toggleExamActive") {
      toggleActiveById(SHEETS.exams, 0, 10, p.examId, String(p.active || "Yes"));
      return json({ status: "toggled" });
    }

    // --- QUIZ / EXAM RESULTS (Auto Sync on Student Submit) ---
    if (action === "logQuizResult") {
      const subId = String(p.submissionId || "").trim();
      if (subId) {
        const qVals = getSheet(SHEETS.quiz).getDataRange().getValues();
        for (let i = 1; i < qVals.length; i++) {
          if (String(qVals[i][10] || "").indexOf(subId) !== -1) {
            return json({ status: "duplicate_ignored" });
          }
        }
      }
      getSheet(SHEETS.quiz).appendRow([
        String(p.timestamp || new Date().toLocaleString()),
        String(p.userId || ""),
        String(p.name || ""),
        String(p.studentClass || ""),
        String(p.school || ""),
        String(p.subject || "-"),
        String(p.examId || "-"),
        String(p.quizTitle || ""),
        String(p.score || ""),
        String(p.status || ""),
        String(p.breakdown || "")
      ]);
      return json({ status: "logged" });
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
        const rPin = String(r[pinCol] || "").trim();
        if (rPhone === phone && rPin === birthYear) {
          matches.push({
            userId: String(r[0]),
            password: String(r[1]),
            name: String(r[2]),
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
      const password = String(p.password || "").trim();
      const query = String(p.query || "").trim();
      const timestamp = String(p.timestamp || new Date().toLocaleString());
      const hasImage = Boolean(p.imageBase64);
      getSheet(SHEETS.queries).appendRow([timestamp, userId, password, query, hasImage ? "Yes" : "No"]);

      const mailPayload = {
        to: SUPPORT_EMAIL,
        subject: "SIDHI Support Query from User ID: " + userId,
        body: "New support query from SIDHI v12 Portal:\n\nDate & Time: " + timestamp +
              "\nUser ID: " + userId + "\nPassword: " + password + "\n\nQuery:\n" + query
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

    return json({ status: "unknown_action" });
  } catch (err) {
    return json({ status: "error", message: err.toString() });
  } finally {
    try { lock.releaseLock(); } catch (le) {}
  }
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
        studentClass: String(r[3]), school: String(r[4]), phone: String(r[5]).replace(/^'/, ""),
        addedBy: String(r[6] || "Self"), createdAt: String(r[7] || ""),
        cluster: String(r[8] || "-"), district: String(r[9] || "-"), birthYear: String(r[10] || "")
      });
    }

    const tchVals = readRows(SHEETS.teachers);
    const teachers = [];
    for (let i = tchVals.length - 1; i >= 1; i--) {
      const r = tchVals[i]; if (!r[0]) continue;
      teachers.push({
        userId: String(r[0]), password: String(r[1]), name: String(r[2]),
        school: String(r[3]), cluster: String(r[4]), district: String(r[5]),
        phone: String(r[6]).replace(/^'/, ""), createdAt: String(r[7] || ""), birthYear: String(r[8] || "")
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
      notices.push({ id: String(r[0]), timestamp: String(r[1]), message: String(r[2]) });
    }

    const chVals = readRows(SHEETS.chapters);
    const chapters = [];
    for (let i = 1; i < chVals.length; i++) {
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
        breakdown: String(r[10] || "")
      });
    }

    return json({ status: "success", students, teachers, logs, notices, chapters, chapterProgress, exams, quizResults });
  } catch (err) {
    return json({ status: "error", message: err.toString() });
  }
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
