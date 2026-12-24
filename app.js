const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyOaO0-Tro1S_tvHVQXfCsHhmzizF8zYOIe9FxwU2vatzP09Y5UC3deBt-OmEk6PNrqVw/exec";
const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "teacher2026";

let db = {
  students: [], teachers: [], logs: [], notices: [],
  chapters: [], chapterProgress: [], exams: [], quizResults: []
};
let currentStudent = null;
let currentTeacher = null;
let isAdmin = false;
let currentLang = "en";

// Built-in Exam Runner State
let activeExam = null;
let activeQuestions = [];
let userAnswers = {};
let examTimerInt = null;
let examRemainSec = 0;
let examRunning = false;
let examLeaveCount = 0;
const PENDING_SYNC_KEY = "sidhi_v15_pending_sync";

async function flushPendingSync() {
  try {
    const raw = localStorage.getItem(PENDING_SYNC_KEY);
    if (!raw) return;
    const queue = JSON.parse(raw);
    if (!Array.isArray(queue) || !queue.length) return;
    const remaining = [];
    for (const item of queue) {
      try {
        await postApi(item);
      } catch {
        remaining.push(item);
      }
    }
    if (remaining.length) localStorage.setItem(PENDING_SYNC_KEY, JSON.stringify(remaining));
    else localStorage.removeItem(PENDING_SYNC_KEY);
  } catch {}
}

const I18N = {
  en: {
    brandTitle: "SIDHI", brandSub: "Unified Class 1–10 Learning & Exam Portal",
    tabStudent: "Student", tabTeacher: "Teacher", tabAdmin: "Admin", tabContact: "Contact",
    noticeLabel: "NOTICE", stuHeading: "Student Panel",
    stuSub: "Login to read chapters, track your progress, give exams, and download certificates."
  },
  bn: {
    brandTitle: "সিদ্ধি (SIDHI)", brandSub: "প্রথম থেকে দশম শ্রেণির সমন্বিত শিক্ষামঞ্চ",
    tabStudent: "ছাত্র-ছাত্রী", tabTeacher: "শিক্ষক", tabAdmin: "অ্যাডমিন", tabContact: "যোগাযোগ",
    noticeLabel: "বিজ্ঞপ্তি", stuHeading: "ছাত্র-ছাত্রী প্যানেল",
    stuSub: "অধ্যায় পড়ুন, পরীক্ষা দিন, অগ্রগতি দেখুন এবং সার্টিফিকেট ডাউনলোড করুন।"
  }
};

function setLanguage(l) {
  currentLang = l;
  document.getElementById("btnLangEn").classList.toggle("active", l === "en");
  document.getElementById("btnLangBn").classList.toggle("active", l === "bn");
  const d = I18N[l] || I18N.en;
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const k = el.getAttribute("data-i18n");
    if (d[k]) el.textContent = d[k];
  });
}

function esc(s) {
  return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function showMsg(id, txt, type = "success") {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = txt;
  el.className = `status-banner ${type}`;
  el.classList.remove("hidden");
}

function nowStr() {
  return new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function gen5() {
  const c = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let o = ""; for (let i = 0; i < 5; i++) o += c[Math.floor(Math.random() * c.length)];
  return o;
}

function confirmInline(btn) {
  if (!btn.dataset.c) {
    btn.dataset.c = "1"; btn.textContent = "Confirm?"; btn.classList.add("confirming");
    setTimeout(() => { if (btn.dataset.c) { delete btn.dataset.c; btn.textContent = "Delete"; btn.classList.remove("confirming"); } }, 4000);
    return false;
  }
  return true;
}

async function syncAll() {
  try {
    const res = await fetch(`${GOOGLE_SCRIPT_URL}?action=getAll&t=${Date.now()}`);
    const data = await res.json();
    if (data && data.status === "success") {
      db.students = data.students || [];
      db.teachers = data.teachers || [];
      db.logs = data.logs || [];
      db.notices = data.notices || [];
      db.chapters = data.chapters || [];
      db.chapterProgress = data.chapterProgress || [];
      db.exams = data.exams || [];
      db.quizResults = data.quizResults || [];
      renderNotices();
    }
  } catch {}
}

async function postApi(payload) {
  const body = new URLSearchParams(payload).toString();
  await fetch(GOOGLE_SCRIPT_URL, {
    method: "POST", mode: "no-cors",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
    body
  });
}

async function refreshAllAndRender(who) {
  await syncAll();
  if (who === "student" && currentStudent) renderStudentDash();
  if (who === "teacher" && currentTeacher) renderTeacherDash();
  if (who === "admin" && isAdmin) renderAdminDash();
}

function renderNotices() {
  const b = document.getElementById("noticeBoardBanner");
  const t = document.getElementById("noticeListText");
  if (!db.notices.length) { b.classList.add("hidden"); return; }
  t.textContent = db.notices.map(n => n.message).join("  •  ");
  b.classList.remove("hidden");
}

function switchPanel(p) {
  ["student", "teacher", "admin", "contact"].forEach(x => {
    document.getElementById(`${x}Panel`).classList.toggle("hidden", x !== p);
  });
  document.getElementById("btnStudentTab").classList.toggle("active", p === "student");
  document.getElementById("btnTeacherTab").classList.toggle("active", p === "teacher");
  document.getElementById("btnAdminTab").classList.toggle("active", p === "admin");
  document.getElementById("btnContactTab").classList.toggle("active", p === "contact");
}

// ==================== STUDENT AUTH & DASHBOARD ====================
function switchStudentAuthTab(tab) {
  document.getElementById("studentLoginView").classList.toggle("hidden", tab !== "login");
  document.getElementById("studentRegisterView").classList.toggle("hidden", tab !== "register");
  document.getElementById("studentForgotView").classList.toggle("hidden", tab !== "forgot");
  document.getElementById("btnStuLoginTab").classList.toggle("active", tab === "login");
  document.getElementById("btnStuRegTab").classList.toggle("active", tab === "register");
  document.getElementById("btnStuForgotTab").classList.toggle("active", tab === "forgot");
}

function switchStudentDashTab(tab) {
  document.getElementById("stuChaptersView").classList.toggle("hidden", tab !== "chapters");
  document.getElementById("stuExamsView").classList.toggle("hidden", tab !== "exams");
  document.getElementById("stuHistoryView").classList.toggle("hidden", tab !== "history");
  document.getElementById("btnStuChaptersTab").classList.toggle("active", tab === "chapters");
  document.getElementById("btnStuExamsTab").classList.toggle("active", tab === "exams");
  document.getElementById("btnStuHistoryTab").classList.toggle("active", tab === "history");
}

document.getElementById("studentRegisterForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("stuRegName").value.trim();
  const school = document.getElementById("stuRegSchool").value.trim();
  const studentClass = document.getElementById("stuRegClass").value;
  const phone = document.getElementById("stuRegPhone").value.trim();
  const birthYear = document.getElementById("stuRegBirthYear").value.trim();
  if (!name || !school || !studentClass || !/^[0-9]{10}$/.test(phone) || !/^[0-9]{4}$/.test(birthYear)) {
    showMsg("studentMessage", "Fill all fields with a 10-digit mobile number and 4-digit birth year.", "error"); return;
  }
  const userId = gen5(), password = gen5();
  const rec = { action: "registerStudent", userId, password, name, studentClass, school, phone, birthYear, addedBy: "Self", createdAt: nowStr() };
  await postApi(rec);
  db.students.unshift(rec);
  document.getElementById("stuOutId").textContent = userId;
  document.getElementById("stuOutPass").textContent = password;
  document.getElementById("stuCredCard").classList.remove("hidden");
  showMsg("studentMessage", `Registered! User ID: ${userId} | Password: ${password}`, "success");
  e.target.reset();
});

document.getElementById("studentLoginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = document.getElementById("stuLoginId").value.trim().toUpperCase();
  const pass = document.getElementById("stuLoginPass").value.trim().toUpperCase();
  await syncAll();
  const stu = db.students.find(s => String(s.userId).toUpperCase() === id && String(s.password).toUpperCase() === pass);
  if (!stu) { showMsg("studentMessage", "Invalid User ID or Password.", "error"); return; }
  currentStudent = stu;
  await postApi({ action: "logAccess", timestamp: nowStr(), role: "Student", userId: stu.userId, name: stu.name, studentClass: stu.studentClass, school: stu.school });
  document.getElementById("studentAuthView").classList.add("hidden");
  document.getElementById("studentDashView").classList.remove("hidden");
  renderStudentDash();
});

document.getElementById("studentForgotForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const phone = document.getElementById("stuForgotPhone").value.trim();
  const pin = document.getElementById("stuForgotPin").value.trim();
  if (!/^[0-9]{10}$/.test(phone) || !/^[0-9]{4}$/.test(pin)) {
    showMsg("studentMessage", "Enter a valid 10-digit mobile number and 4-digit birth year PIN.", "error"); return;
  }
  await syncAll();
  const m = db.students.filter(s => String(s.phone).replace(/\D/g, "").slice(-10) === phone && String(s.birthYear || "").trim() === pin);
  if (!m.length) {
    showMsg("studentMessage", "Mobile number and Birth Year PIN did not match any account.", "error"); return;
  }
  showMsg("studentMessage", "Found: " + m.map(x => `${x.name} (${x.studentClass}) — ID: ${x.userId} | Pass: ${x.password}`).join(" • "), "success");
});

function studentLogout() {
  currentStudent = null;
  examRunning = false;
  if (examTimerInt) clearInterval(examTimerInt);
  document.getElementById("studentDashView").classList.add("hidden");
  document.getElementById("studentExamRunner").classList.add("hidden");
  document.getElementById("studentExamResult").classList.add("hidden");
  document.getElementById("studentAuthView").classList.remove("hidden");
}

function renderStudentDash() {
  if (!currentStudent) return;
  document.getElementById("stuDashName").textContent = currentStudent.name;
  document.getElementById("stuDashMeta").textContent = `${currentStudent.studentClass} • ${currentStudent.school} • ID: ${currentStudent.userId}`;

  const myClassCh = db.chapters.filter(c => c.studentClass === currentStudent.studentClass && c.active !== "No");
  const myDoneIds = new Set(db.chapterProgress.filter(p => String(p.userId).toUpperCase() === String(currentStudent.userId).toUpperCase()).map(p => p.chapterId));
  const myExams = db.exams.filter(ex => ex.studentClass === currentStudent.studentClass && ex.active !== "No");
  const myRes = db.quizResults.filter(r => String(r.userId).toUpperCase() === String(currentStudent.userId).toUpperCase());

  document.getElementById("stuStatChRead").textContent = myDoneIds.size;
  document.getElementById("stuStatExams").textContent = myRes.length;

  document.getElementById("stuChaptersList").innerHTML = myClassCh.length ? myClassCh.map(c => {
    const isDone = myDoneIds.has(c.chapterId);
    const safeLink = c.contentUrl ? `<a href="${esc(c.contentUrl)}" target="_blank" rel="noopener" class="btn btn-secondary">Read Chapter</a>` : "";
    return `<div class="lms-card">
      <span class="lms-badge ${isDone ? 'done-badge' : ''}">${esc(c.subject)} • Ch ${esc(c.chapterNo)} ${isDone ? '✓ Read' : ''}</span>
      <strong>${esc(c.title)}</strong>
      <p class="subtitle">${esc(c.notes || "")}</p>
      <div class="toolbar">${safeLink}
        ${isDone ? '<span class="lms-badge done-badge">Completed</span>' : `<button class="btn-ok-sm" type="button" onclick="markChapterDone('${esc(c.chapterId)}','${esc(c.subject).replace(/'/g,"\\'")}','${esc(c.title).replace(/'/g,"\\'")}')">Mark as Read</button>`}
      </div>
    </div>`;
  }).join("") : '<p class="subtitle">No chapters published for your class yet.</p>';

  document.getElementById("stuExamsList").innerHTML = myExams.length ? myExams.map(ex => `
    <div class="lms-card">
      <span class="lms-badge">${esc(ex.subject)} • ${esc(ex.chapter)}</span>
      <strong>${esc(ex.title)}</strong>
      <p class="subtitle">${(ex.questions || []).length} Questions • ${ex.timeMin || 15} min • Pass ${ex.passPct || 40}%</p>
      <button class="btn btn-primary" type="button" onclick="startBuiltInExam('${esc(ex.examId)}')">Start Exam</button>
    </div>`).join("") : '<p class="subtitle">No exams published for your class yet.</p>';

  document.getElementById("stuHistoryBody").innerHTML = myRes.length ? myRes.map((r, i) => `
    <tr><td>${i + 1}</td><td>${esc(r.timestamp)}</td><td>${esc(r.subject)}</td><td>${esc(r.quizTitle)}</td><td><strong>${esc(r.score)}</strong></td><td>${esc(r.status)}</td></tr>
  `).join("") : '<tr><td colspan="6" class="empty-cell">No exams attempted yet.</td></tr>';
}

async function markChapterDone(chapterId, subject, title) {
  if (!currentStudent) return;
  const rec = {
    action: "logChapterProgress", timestamp: nowStr(),
    userId: currentStudent.userId, name: currentStudent.name,
    studentClass: currentStudent.studentClass, school: currentStudent.school,
    subject, chapterId, chapterTitle: title, status: "Completed"
  };
  db.chapterProgress.unshift(rec);
  renderStudentDash();
  await postApi(rec);
}

// ==================== BUILT-IN EXAM RUNNER (AUTO SYNC!) ====================
function shuffle(a) { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; }

function startBuiltInExam(examId) {
  const ex = db.exams.find(x => x.examId === examId);
  if (!ex || !ex.questions || !ex.questions.length) return;
  activeExam = ex;
  document.getElementById("studentDashView").classList.add("hidden");
  document.getElementById("studentExamResult").classList.add("hidden");
  document.getElementById("studentExamRunner").classList.remove("hidden");
  document.getElementById("runExamTitle").textContent = ex.title;
  document.getElementById("runExamMeta").textContent = `${ex.subject} • ${ex.chapter} • ${ex.questions.length} Questions`;
  document.getElementById("runResetAlert").classList.add("hidden");
  examRunning = true;
  examLeaveCount = 0;
  const sb = document.getElementById("runSubmitBtn");
  if (sb) { sb.disabled = false; sb.textContent = "Submit Exam & Sync Marks"; }
  resetRunnerQuestions(false);
  if (examTimerInt) clearInterval(examTimerInt);
  if (ex.timeMin > 0) {
    examRemainSec = ex.timeMin * 60;
    const tb = document.getElementById("runTimer");
    tb.classList.remove("hidden");
    examTimerInt = setInterval(() => {
      examRemainSec--;
      tb.textContent = String(Math.floor(examRemainSec / 60)).padStart(2, "0") + ":" + String(examRemainSec % 60).padStart(2, "0");
      if (examRemainSec <= 0) submitBuiltInExam();
    }, 1000);
  }
}

function resetRunnerQuestions(fromMin) {
  activeQuestions = shuffle(activeExam.questions.map(q => Object.assign({}, q)));
  userAnswers = {};
  document.getElementById("runQArea").innerHTML = activeQuestions.map((q, idx) => {
    const letters = ["A", "B", "C", "D"];
    let body = "";
    if (q.type === "TF") {
      body = ["True", "False"].map(v => `<button type="button" class="opt-btn" data-q="${idx}" onclick="pickAns(${idx},'${v}',this)">${v}</button>`).join("");
    } else {
      const opts = (q.options || []).map((t, i) => ({ t, letter: letters[i] }));
      body = opts.map(o => `<button type="button" class="opt-btn" data-q="${idx}" onclick="pickAns(${idx},'${o.letter}',this)">${o.letter}. ${esc(o.t)}</button>`).join("");
    }
    return `<div class="lms-card" style="margin-bottom:12px;"><strong>${idx + 1}. ${esc(q.question)} <span class="subtitle">(${q.marks || 1}m)</span></strong>${body}</div>`;
  }).join("");
  if (fromMin) {
    document.getElementById("runResetAlert").classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

document.addEventListener("visibilitychange", () => {
  if (examRunning && activeExam && activeExam.minReset !== false && document.hidden) {
    examLeaveCount++;
    if (examLeaveCount >= 2) {
      resetRunnerQuestions(true);
      const alertEl = document.getElementById("runResetAlert");
      if (alertEl) alertEl.textContent = "You left the exam screen twice! All questions have been reset.";
    } else {
      const alertEl = document.getElementById("runResetAlert");
      if (alertEl) {
        alertEl.textContent = "Warning (1/2): Do not minimize or switch tabs again, or your exam will reset!";
        alertEl.classList.remove("hidden");
      }
    }
  }
});

function pickAns(idx, val, btn) {
  userAnswers[idx] = val;
  document.querySelectorAll(`.opt-btn[data-q="${idx}"]`).forEach(b => b.classList.remove("selected"));
  btn.classList.add("selected");
}

function exitExamRunner() {
  examRunning = false;
  if (examTimerInt) clearInterval(examTimerInt);
  document.getElementById("studentExamRunner").classList.add("hidden");
  document.getElementById("studentExamResult").classList.add("hidden");
  document.getElementById("studentDashView").classList.remove("hidden");
  renderStudentDash();
}

async function submitBuiltInExam() {
  if (!activeExam || !currentStudent) return;
  const sb = document.getElementById("runSubmitBtn");
  if (sb && sb.disabled) return;
  if (sb) { sb.disabled = true; sb.textContent = "Submitting..."; }
  examRunning = false;
  if (examTimerInt) clearInterval(examTimerInt);
  const neg = Number(activeExam.negMarks) || 0;
  let got = 0, total = 0;
  activeQuestions.forEach((q, idx) => {
    const m = Number(q.marks) || 1;
    total += m;
    const ua = String(userAnswers[idx] || "").trim().toUpperCase();
    const ca = String(q.answer || "").trim().toUpperCase();
    if (ua && ua === ca) got += m;
    else if (ua && neg > 0) got -= neg;
  });
  if (got < 0) got = 0;
  got = Math.round(got * 100) / 100;
  const pct = total ? Math.round((got / total) * 100) : 0;
  const status = pct >= (activeExam.passPct || 40) ? "Passed" : "Needs Practice";
  const submissionId = `SUB-${currentStudent.userId}-${Date.now()}`;

  const rec = {
    action: "logQuizResult", submissionId, timestamp: nowStr(),
    userId: currentStudent.userId, name: currentStudent.name,
    studentClass: currentStudent.studentClass, school: currentStudent.school,
    subject: activeExam.subject, examId: activeExam.examId,
    quizTitle: activeExam.title, score: `${got}/${total}`, status,
    breakdown: `[ID:${submissionId}]`
  };
  db.quizResults.unshift(rec);
  let syncedOk = true;
  try {
    await postApi(rec);
  } catch {
    syncedOk = false;
    try {
      const q = JSON.parse(localStorage.getItem(PENDING_SYNC_KEY) || "[]");
      q.push(rec);
      localStorage.setItem(PENDING_SYNC_KEY, JSON.stringify(q));
    } catch {}
  }

  document.getElementById("studentExamRunner").classList.add("hidden");
  document.getElementById("studentExamResult").classList.remove("hidden");
  document.getElementById("resScoreBig").textContent = `${got} / ${total} (${pct}%)`;
  document.getElementById("resStatusText").textContent = status.toUpperCase();
  const sm = document.getElementById("resSyncMsg");
  if (sm) sm.textContent = syncedOk
    ? "Synced to your Teacher & Admin dashboards."
    : "Saved offline on this device. Will sync automatically when internet returns.";
  drawCertificate({
    name: currentStudent.name, userId: currentStudent.userId,
    studentClass: currentStudent.studentClass, school: currentStudent.school,
    quizTitle: activeExam.title, scoreText: `${got}/${total} (${pct}%)`, status, dateStr: nowStr()
  });
}

function drawCertificate(info) {
  const c = document.getElementById("certCanvas");
  const ctx = c.getContext("2d");
  const W = c.width, H = c.height;
  ctx.fillStyle = "#fffdf7"; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#8b0000"; ctx.lineWidth = 20; ctx.strokeRect(20, 20, W - 40, H - 40);
  ctx.strokeStyle = "#d4af37"; ctx.lineWidth = 4; ctx.strokeRect(48, 48, W - 96, H - 96);
  ctx.textAlign = "center";
  ctx.fillStyle = "#8b0000"; ctx.font = "bold 36px Georgia, serif"; ctx.fillText(String(info.school).toUpperCase(), W / 2, 130);
  ctx.fillStyle = "#1f2937"; ctx.font = "bold 52px Georgia, serif"; ctx.fillText("CERTIFICATE OF ACHIEVEMENT", W / 2, 240);
  ctx.fillStyle = "#4b5563"; ctx.font = "italic 24px Georgia, serif"; ctx.fillText("Presented to", W / 2, 300);
  ctx.fillStyle = "#8b0000"; ctx.font = "bold 48px Georgia, serif"; ctx.fillText(info.name, W / 2, 370);
  ctx.fillStyle = "#111827"; ctx.font = "bold 28px Georgia, serif"; ctx.fillText(`"${info.quizTitle}"`, W / 2, 460);
  ctx.font = "bold 24px Arial, sans-serif"; ctx.fillText(`ID: ${info.userId}  |  ${info.studentClass}  |  Score: ${info.scoreText}  |  ${info.status.toUpperCase()}`, W / 2, 560);
  ctx.fillStyle = "#374151"; ctx.font = "18px Arial, sans-serif"; ctx.fillText(`Date: ${info.dateStr}`, W / 2, 680);
  window._certInfo = info;
}

function downloadCertImage() {
  const c = document.getElementById("certCanvas");
  const a = document.createElement("a");
  a.download = `SIDHI_Cert_${(window._certInfo?.userId || "STU")}.png`;
  a.href = c.toDataURL("image/png");
  a.click();
}

function downloadCertPdf() {
  const c = document.getElementById("certCanvas");
  if (window.jspdf && window.jspdf.jsPDF) {
    const pdf = new window.jspdf.jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    pdf.addImage(c.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, 297, 210);
    pdf.save(`SIDHI_Cert_${(window._certInfo?.userId || "STU")}.pdf`);
  }
}

// ==================== TEACHER PANEL ====================
function switchTeacherAuthTab(tab) {
  document.getElementById("teacherLoginView").classList.toggle("hidden", tab !== "login");
  document.getElementById("teacherRegisterView").classList.toggle("hidden", tab !== "register");
  document.getElementById("teacherForgotView").classList.toggle("hidden", tab !== "forgot");
  document.getElementById("btnTchLoginTab").classList.toggle("active", tab === "login");
  document.getElementById("btnTchRegTab").classList.toggle("active", tab === "register");
  document.getElementById("btnTchForgotTab").classList.toggle("active", tab === "forgot");
}

function switchTeacherDashTab(tab) {
  ["summary", "students", "progress", "quiz", "add"].forEach(k => {
    const cap = k === "add" ? "AddStu" : k.charAt(0).toUpperCase() + k.slice(1);
    const viewEl = document.getElementById(`tch${cap}View`);
    const btnEl = document.getElementById(`btnTch${cap}Tab`);
    if (viewEl) viewEl.classList.toggle("hidden", k !== tab);
    if (btnEl) btnEl.classList.toggle("active", k === tab);
  });
}

document.getElementById("teacherRegisterForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const userId = gen5(), password = gen5();
  const rec = {
    action: "registerTeacher", userId, password,
    name: document.getElementById("tchRegName").value.trim(),
    school: document.getElementById("tchRegSchool").value.trim(),
    cluster: document.getElementById("tchRegCluster").value.trim(),
    district: document.getElementById("tchRegDistrict").value.trim(),
    phone: document.getElementById("tchRegPhone").value.trim(), birthYear: document.getElementById("tchRegBirthYear").value.trim(), createdAt: nowStr()
  };
  await postApi(rec);
  db.teachers.unshift(rec);
  document.getElementById("tchOutId").textContent = userId;
  document.getElementById("tchOutPass").textContent = password;
  document.getElementById("tchCredCard").classList.remove("hidden");
  showMsg("teacherAuthMessage", `Registered! ID: ${userId} | Pass: ${password}`, "success");
});

document.getElementById("teacherLoginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = document.getElementById("tchLoginId").value.trim().toUpperCase();
  const pass = document.getElementById("tchLoginPass").value.trim().toUpperCase();
  await syncAll();
  const tch = db.teachers.find(t => String(t.userId).toUpperCase() === id && String(t.password).toUpperCase() === pass);
  if (!tch) { showMsg("teacherAuthMessage", "Invalid credentials.", "error"); return; }
  currentTeacher = tch;
  document.getElementById("teacherAuthView").classList.add("hidden");
  document.getElementById("teacherDashboardView").classList.remove("hidden");
  renderTeacherDash();
});

document.getElementById("teacherForgotForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const phone = document.getElementById("tchForgotPhone").value.trim();
  const pin = document.getElementById("tchForgotPin").value.trim();
  if (!/^[0-9]{10}$/.test(phone) || !/^[0-9]{4}$/.test(pin)) {
    showMsg("teacherAuthMessage", "Enter a valid 10-digit mobile number and 4-digit birth year PIN.", "error"); return;
  }
  await syncAll();
  const m = db.teachers.filter(t => String(t.phone).replace(/\D/g, "").slice(-10) === phone && String(t.birthYear || "").trim() === pin);
  if (!m.length) {
    showMsg("teacherAuthMessage", "Mobile number and Birth Year PIN did not match any teacher account.", "error"); return;
  }
  showMsg("teacherAuthMessage", "Found: " + m.map(x => `${x.name} — ID: ${x.userId} | Pass: ${x.password}`).join(" • "), "success");
});

function teacherLogout() {
  currentTeacher = null;
  document.getElementById("teacherDashboardView").classList.add("hidden");
  document.getElementById("teacherAuthView").classList.remove("hidden");
}

function renderTeacherDash() {
  if (!currentTeacher) return;
  const sk = String(currentTeacher.school).trim().toLowerCase();
  document.getElementById("tchDashTitle").textContent = currentTeacher.name;
  document.getElementById("tchDashSub").textContent = `${currentTeacher.school} • ${currentTeacher.cluster}, ${currentTeacher.district}`;
  const stus = db.students.filter(s => String(s.school).trim().toLowerCase() === sk);
  const progs = db.chapterProgress.filter(p => String(p.school).trim().toLowerCase() === sk);
  const qz = db.quizResults.filter(r => String(r.school).trim().toLowerCase() === sk);

  document.getElementById("tchStuBody").innerHTML = stus.length ? stus.map((s, i) => `
    <tr><td>${i+1}</td><td>${esc(s.studentClass)}</td><td>${esc(s.name)}</td><td class="mono">${esc(s.userId)}</td><td class="mono">${esc(s.password)}</td><td>${esc(s.phone)}</td>
    <td><button class="btn-del-sm" onclick="delStu('${esc(s.userId)}',this)">Delete</button></td></tr>`).join("") : '<tr><td colspan="7" class="empty-cell">No students found.</td></tr>';

  document.getElementById("tchProgressBody").innerHTML = progs.length ? progs.map((p, i) => `
    <tr><td>${i+1}</td><td>${esc(p.timestamp)}</td><td class="mono">${esc(p.userId)}</td><td>${esc(p.name)}</td><td>${esc(p.studentClass)}</td><td>${esc(p.subject)}</td><td>${esc(p.chapterTitle)}</td><td>${esc(p.status)}</td></tr>`).join("") : '<tr><td colspan="8" class="empty-cell">No chapter progress yet.</td></tr>';

  document.getElementById("tchQuizBody").innerHTML = qz.length ? qz.map((r, i) => `
    <tr><td>${i+1}</td><td>${esc(r.timestamp)}</td><td class="mono">${esc(r.userId)}</td><td>${esc(r.name)}</td><td>${esc(r.studentClass)}</td><td>${esc(r.subject)}</td><td>${esc(r.quizTitle)}</td><td><strong>${esc(r.score)}</strong></td><td>${esc(r.status)}</td></tr>`).join("") : '<tr><td colspan="9" class="empty-cell">No exam results yet.</td></tr>';

  // Read-only Chapter-wise Progress Summary per Student (Filtered)
  const clsF = (document.getElementById("tchSumClassFilter") || {}).value || "ALL";
  const srch = String((document.getElementById("tchSumSearch") || {}).value || "").trim().toLowerCase();
  const filteredStus = stus.filter(s => {
    const okCls = clsF === "ALL" || s.studentClass === clsF;
    const okSrch = !srch || String(s.name).toLowerCase().includes(srch) || String(s.userId).toLowerCase().includes(srch);
    return okCls && okSrch;
  });

  window._tchSummaryRows = filteredStus.map(s => {
    const uid = String(s.userId).toUpperCase();
    const readSet = new Set(progs.filter(p => String(p.userId).toUpperCase() === uid).map(p => p.chapterId || p.chapterTitle));
    const classChTotal = db.chapters.filter(c => c.studentClass === s.studentClass && c.active !== "No").length;
    const stuQz = qz.filter(r => String(r.userId).toUpperCase() === uid);
    const latestQz = stuQz[0];
    return {
      studentClass: s.studentClass, name: s.name, userId: s.userId,
      readText: `${readSet.size}${classChTotal ? " / " + classChTotal : ""}`,
      attempts: stuQz.length,
      latestTitle: latestQz ? latestQz.quizTitle : "-",
      latestScore: latestQz ? latestQz.score : "-",
      latestStatus: latestQz ? latestQz.status : "-"
    };
  });

  const sumBody = document.getElementById("tchSummaryBody");
  if (sumBody) {
    sumBody.innerHTML = window._tchSummaryRows.length ? window._tchSummaryRows.map((row, i) => `<tr>
      <td>${i + 1}</td>
      <td>${esc(row.studentClass)}</td>
      <td><strong>${esc(row.name)}</strong></td>
      <td class="mono">${esc(row.userId)}</td>
      <td><strong>${esc(row.readText)}</strong></td>
      <td>${row.attempts}</td>
      <td>${esc(row.latestTitle)}</td>
      <td><strong>${esc(row.latestScore)}</strong></td>
      <td>${esc(row.latestStatus)}</td>
    </tr>`).join("") : '<tr><td colspan="9" class="empty-cell">No matching students found.</td></tr>';
  }
}

document.getElementById("tchAddStuForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentTeacher) return;
  const userId = gen5(), password = gen5();
  const rec = {
    action: "registerStudent", userId, password,
    name: document.getElementById("tchNewStuName").value.trim(),
    studentClass: document.getElementById("tchNewStuClass").value,
    school: currentTeacher.school, phone: document.getElementById("tchNewStuPhone").value.trim(),
    birthYear: document.getElementById("tchNewStuBirthYear").value.trim(),
    addedBy: currentTeacher.userId, createdAt: nowStr()
  };
  await postApi(rec);
  db.students.unshift(rec);
  renderTeacherDash();
  showMsg("tchDashMsg", `Added! ID: ${userId} | Pass: ${password}`, "success");
  e.target.reset();
});

// ==================== ADMIN PANEL (BULK CHAPTERS & EXAMS) ====================
document.getElementById("adminLoginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (document.getElementById("admUser").value.trim() === ADMIN_USERNAME && document.getElementById("admPass").value === ADMIN_PASSWORD) {
    isAdmin = true;
    document.getElementById("adminLoginView").classList.add("hidden");
    document.getElementById("adminDashboardView").classList.remove("hidden");
    await syncAll();
    renderAdminDash();
  } else {
    showMsg("adminLoginError", "Invalid credentials.", "error");
  }
});

function adminLogout() {
  isAdmin = false;
  document.getElementById("adminDashboardView").classList.add("hidden");
  document.getElementById("adminLoginView").classList.remove("hidden");
}

function switchAdminTab(tab) {
  ["chapters", "exams", "progress", "quiz", "students", "teachers", "notices"].forEach(k => {
    const cap = k.charAt(0).toUpperCase() + k.slice(1);
    document.getElementById(`adm${cap}View`).classList.toggle("hidden", k !== tab);
    document.getElementById(`btnAdm${cap}Tab`).classList.toggle("active", k === tab);
  });
}

function renderAdminDash() {
  document.getElementById("admStatStu").textContent = db.students.length;
  document.getElementById("admStatCh").textContent = db.chapters.length;
  document.getElementById("admStatEx").textContent = db.exams.length;
  document.getElementById("admStatProg").textContent = db.chapterProgress.length;
  document.getElementById("admStatQuiz").textContent = db.quizResults.length;

  document.getElementById("admChBody").innerHTML = db.chapters.length ? db.chapters.map((c, i) => {
    const isAct = c.active !== "No";
    return `<tr><td>${i+1}</td><td>${esc(c.studentClass)}</td><td>${esc(c.subject)}</td><td>${esc(c.chapterNo)}</td><td>${esc(c.title)}</td>
    <td>${c.contentUrl ? `<a href="${esc(c.contentUrl)}" target="_blank" style="color:#93c5fd;">Open</a>` : '-'}</td>
    <td><button class="btn-ok-sm" style="background:${isAct ? '#15803d' : '#4b5563'};" onclick="toggleChActive('${esc(c.chapterId)}','${isAct ? 'No' : 'Yes'}')">${isAct ? 'Active' : 'Hidden'}</button></td>
    <td><button class="btn-del-sm" onclick="delCh('${esc(c.chapterId)}',this)">Delete</button></td></tr>`;
  }).join("") : '<tr><td colspan="8" class="empty-cell">No chapters yet.</td></tr>';

  document.getElementById("admExBody").innerHTML = db.exams.length ? db.exams.map((ex, i) => {
    const isAct = ex.active !== "No";
    return `<tr><td>${i+1}</td><td>${esc(ex.studentClass)}</td><td>${esc(ex.subject)}</td><td>${esc(ex.chapter)}</td><td>${esc(ex.title)}</td><td>${(ex.questions||[]).length} Qs</td>
    <td><button class="btn-ok-sm" style="background:${isAct ? '#15803d' : '#4b5563'};" onclick="toggleExActive('${esc(ex.examId)}','${isAct ? 'No' : 'Yes'}')">${isAct ? 'Active' : 'Hidden'}</button></td>
    <td><button class="btn-del-sm" onclick="delEx('${esc(ex.examId)}',this)">Delete</button></td></tr>`;
  }).join("") : '<tr><td colspan="8" class="empty-cell">No exams yet.</td></tr>';

  document.getElementById("admProgBody").innerHTML = db.chapterProgress.length ? db.chapterProgress.map((p, i) => `
    <tr><td>${i+1}</td><td>${esc(p.timestamp)}</td><td class="mono">${esc(p.userId)}</td><td>${esc(p.name)}</td><td>${esc(p.studentClass)}</td><td>${esc(p.school)}</td><td>${esc(p.subject)}</td><td>${esc(p.chapterTitle)}</td><td>${esc(p.status)}</td></tr>`).join("") : '<tr><td colspan="9" class="empty-cell">No reading logs yet.</td></tr>';

  document.getElementById("admQuizBody").innerHTML = db.quizResults.length ? db.quizResults.map((r, i) => `
    <tr><td>${i+1}</td><td>${esc(r.timestamp)}</td><td class="mono">${esc(r.userId)}</td><td>${esc(r.name)}</td><td>${esc(r.studentClass)}</td><td>${esc(r.school)}</td><td>${esc(r.subject)}</td><td>${esc(r.quizTitle)}</td><td><strong>${esc(r.score)}</strong></td><td>${esc(r.status)}</td></tr>`).join("") : '<tr><td colspan="10" class="empty-cell">No exam results yet.</td></tr>';

  document.getElementById("admStuBody").innerHTML = db.students.length ? db.students.map((s, i) => `
    <tr><td>${i+1}</td><td class="mono">${esc(s.userId)}</td><td class="mono">${esc(s.password)}</td><td>${esc(s.name)}</td><td>${esc(s.studentClass)}</td><td>${esc(s.school)}</td><td>${esc(s.phone)}</td>
    <td><button class="btn-del-sm" onclick="delStu('${esc(s.userId)}',this)">Delete</button></td></tr>`).join("") : '<tr><td colspan="8" class="empty-cell">No students.</td></tr>';

  document.getElementById("admTchBody").innerHTML = db.teachers.length ? db.teachers.map((t, i) => `
    <tr><td>${i+1}</td><td class="mono">${esc(t.userId)}</td><td class="mono">${esc(t.password)}</td><td>${esc(t.name)}</td><td>${esc(t.school)}</td><td>${esc(t.cluster)}</td><td>${esc(t.district)}</td>
    <td><button class="btn-del-sm" onclick="delTch('${esc(t.userId)}',this)">Delete</button></td></tr>`).join("") : '<tr><td colspan="8" class="empty-cell">No teachers.</td></tr>';

  document.getElementById("admNoticesBody").innerHTML = db.notices.length ? db.notices.map((n, i) => `
    <tr><td>${i+1}</td><td>${esc(n.timestamp)}</td><td>${esc(n.message)}</td><td><button class="btn-del-sm" onclick="delNotice('${esc(n.id)}',this)">Delete</button></td></tr>`).join("") : '<tr><td colspan="4" class="empty-cell">No notices.</td></tr>';
}

function downloadChapterTemplate() {
  const rows = [
    ["Class", "Subject", "ChapterNo", "Title", "ContentURL", "Notes"],
    ["Class 6", "Mathematics", "1", "Knowing Our Numbers", "https://sites.google.com/view/shikclass6/home", "Read examples 1 to 5"],
    ["Class 6", "Science", "1", "Food: Where Does It Come From?", "https://sites.google.com/view/shikclass6/home", "Complete worksheet"]
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), "Chapters");
  XLSX.writeFile(wb, "SIDHI_Chapters_Template.xlsx");
}

function bulkUploadChapters() {
  const f = document.getElementById("admChExcel").files[0];
  if (!f) { showMsg("admChMsg", "Select an Excel/CSV file first.", "error"); return; }
  const r = new FileReader();
  r.onload = async (e) => {
    const wb = XLSX.read(new Uint8Array(e.target.result), { type: "array" });
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
    const items = rows.filter(x => x.Title).map((x, i) => ({
      chapterId: "CH" + (Date.now() + i),
      studentClass: String(x.Class || "Class 6").trim(),
      subject: String(x.Subject || "General").trim(),
      chapterNo: String(x.ChapterNo || i + 1).trim(),
      title: String(x.Title || "").trim(),
      contentUrl: String(x.ContentURL || "").trim(),
      notes: String(x.Notes || "").trim(),
      active: "Yes"
    }));
    if (!items.length) { showMsg("admChMsg", "No valid chapter rows found.", "error"); return; }
    await postApi({ action: "bulkChapters", items: JSON.stringify(items) });
    db.chapters.push(...items);
    renderAdminDash();
    showMsg("admChMsg", `Uploaded ${items.length} chapter(s) successfully!`, "success");
    document.getElementById("admChExcel").value = "";
  };
  r.readAsArrayBuffer(f);
}

function downloadExamTemplate() {
  const rows = [
    ["Class", "Subject", "Chapter", "ExamTitle", "TimeMin", "PassPct", "Type", "Question", "Option1", "Option2", "Option3", "Option4", "Answer", "Marks"],
    ["Class 6", "Mathematics", "Ch 1", "Class 6 Math Ch 1 Test", "15", "40", "MCQ", "What is 10 + 15?", "20", "25", "30", "35", "B", "1"],
    ["Class 6", "Mathematics", "Ch 1", "Class 6 Math Ch 1 Test", "15", "40", "TF", "Zero is a positive number.", "", "", "", "", "False", "1"]
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), "Exams");
  XLSX.writeFile(wb, "SIDHI_Exams_Bulk_Template.xlsx");
}

function bulkUploadExams() {
  const f = document.getElementById("admExExcel").files[0];
  if (!f) { showMsg("admExMsg", "Select an Excel/CSV file first.", "error"); return; }
  const r = new FileReader();
  r.onload = async (e) => {
    const wb = XLSX.read(new Uint8Array(e.target.result), { type: "array" });
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
    const map = {};
    rows.forEach(x => {
      const title = String(x.ExamTitle || "").trim();
      if (!title || !x.Question) return;
      const key = `${x.Class}|${x.Subject}|${title}`;
      if (!map[key]) {
        map[key] = {
          examId: "EX" + (Date.now() + Object.keys(map).length),
          studentClass: String(x.Class || "Class 6").trim(),
          subject: String(x.Subject || "General").trim(),
          chapter: String(x.Chapter || "Ch 1").trim(),
          title, timeMin: Number(x.TimeMin || 15), passPct: Number(x.PassPct || 40),
          negMarks: 0, minReset: "Yes", questions: [], active: "Yes"
        };
      }
      map[key].questions.push({
        type: String(x.Type || "MCQ").trim().toUpperCase(),
        question: String(x.Question || "").trim(),
        options: [x.Option1, x.Option2, x.Option3, x.Option4].map(v => String(v || "").trim()).filter(Boolean),
        answer: String(x.Answer || "A").trim(),
        marks: Number(x.Marks || 1)
      });
    });
    const items = Object.values(map);
    if (!items.length) { showMsg("admExMsg", "No valid exam questions found.", "error"); return; }
    await postApi({ action: "bulkExams", items: JSON.stringify(items) });
    db.exams.unshift(...items);
    renderAdminDash();
    showMsg("admExMsg", `Uploaded ${items.length} exam(s) successfully!`, "success");
    document.getElementById("admExExcel").value = "";
  };
  r.readAsArrayBuffer(f);
}

async function delStu(id, btn) { if (!confirmInline(btn)) return; db.students = db.students.filter(x => x.userId !== id); await postApi({ action: "deleteStudent", userId: id }); renderAdminDash(); if (currentTeacher) renderTeacherDash(); }
async function delTch(id, btn) { if (!confirmInline(btn)) return; db.teachers = db.teachers.filter(x => x.userId !== id); await postApi({ action: "deleteTeacher", userId: id }); renderAdminDash(); }
async function delCh(id, btn) { if (!confirmInline(btn)) return; db.chapters = db.chapters.filter(x => x.chapterId !== id); await postApi({ action: "deleteChapter", chapterId: id }); renderAdminDash(); }
async function delEx(id, btn) { if (!confirmInline(btn)) return; db.exams = db.exams.filter(x => x.examId !== id); await postApi({ action: "deleteExam", examId: id }); renderAdminDash(); }
async function delNotice(id, btn) { if (!confirmInline(btn)) return; db.notices = db.notices.filter(x => x.id !== id); await postApi({ action: "deleteNotice", id }); renderNotices(); renderAdminDash(); }

document.getElementById("admNoticeForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const message = document.getElementById("admNoticeText").value.trim();
  if (!message) return;
  const item = { action: "addNotice", id: "N" + Date.now(), timestamp: nowStr(), message };
  await postApi(item);
  db.notices.unshift(item);
  renderNotices();
  renderAdminDash();
  e.target.reset();
});

document.getElementById("contactForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const userId = document.getElementById("cntUserId").value.trim();
  const password = document.getElementById("cntPassword").value.trim();
  const query = document.getElementById("cntQuery").value.trim();
  await postApi({ action: "sendContactQuery", userId, password, query, timestamp: nowStr() });
  showMsg("contactMessage", "Query sent successfully!", "success");
  e.target.reset();
});


function exportTeacherSummaryCsv() {
  const rows = window._tchSummaryRows || [];
  if (!rows.length) return;
  const header = ["Class", "Student Name", "User ID", "Chapters Read", "Attempts", "Latest Exam", "Latest Score", "Status"];
  const csv = [header, ...rows.map(r => [r.studentClass, r.name, r.userId, r.readText, r.attempts, r.latestTitle, r.latestScore, r.latestStatus])]
    .map(arr => arr.map(v => `"${String(v || "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "SIDHI_Teacher_Progress_Summary.csv";
  a.click();
  URL.revokeObjectURL(a.href);
}

async function toggleChActive(id, newVal) {
  const c = db.chapters.find(x => x.chapterId === id);
  if (c) c.active = newVal;
  renderAdminDash();
  await postApi({ action: "toggleChapterActive", chapterId: id, active: newVal });
}

async function toggleExActive(id, newVal) {
  const ex = db.exams.find(x => x.examId === id);
  if (ex) ex.active = newVal;
  renderAdminDash();
  await postApi({ action: "toggleExamActive", examId: id, active: newVal });
}

flushPendingSync();
syncAll();
