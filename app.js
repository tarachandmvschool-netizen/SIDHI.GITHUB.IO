/**
 * SIDHI — Class 1-10 School Portal (v10 Complete Edition)
 * Features:
 * - Student, Teacher, Admin, and hidden-email Contact panels
 * - English / বাংলা language toggle
 * - Notice Board announcements (managed by Admin)
 * - Forgot Password lookup (User ID + registered 10-digit WhatsApp)
 * - In-page Edit modal & two-click Delete (no browser popups / no URLs shown)
 * - Bulk CSV student import (Teacher & Admin)
 * - School/Class filters & Print Student List
 * - Quiz Results view (Teacher & Admin)
 * - One-click Promote Class tool (Admin)
 */

const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyOaO0-Tro1S_tvHVQXfCsHhmzizF8zYOIe9FxwU2vatzP09Y5UC3deBt-OmEk6PNrqVw/exec";
const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "teacher2026";

const CLASS_REDIRECT_URLS = {
  "Class 1": "https://sites.google.com/view/class1prosan/home",
  "Class 2": "https://sites.google.com/view/class2prosan/home",
  "Class 3": "https://sites.google.com/view/class3prosan/home",
  "Class 4": "https://sites.google.com/view/class4prosan/home",
  "Class 5": "https://sites.google.com/view/class5prosan/home",
  "Class 6": "https://sites.google.com/view/shikclass6/home",
  "Class 7": "https://sites.google.com/view/class7prosan/home",
  "Class 8": "https://sites.google.com/view/shikhasahayclass8/home",
  "Class 9": "https://sites.google.com/view/shikasahayclass9/home",
  "Class 10": "https://sites.google.com/view/shikhasahayclass10/home"
};

const KEYS = {
  students: "sidhi_v10_students",
  teachers: "sidhi_v10_teachers",
  logs: "sidhi_v10_logs",
  notices: "sidhi_v10_notices",
  quiz: "sidhi_v10_quiz"
};

let allStudents = [];
let allTeachers = [];
let allLogs = [];
let allNotices = [];
let allQuizResults = [];
let currentTeacher = null;
let isAdminLoggedIn = false;
let activeAdminTab = "students";
let currentLang = "en";
let selectedContactImage = null;

const isLive = () => GOOGLE_SCRIPT_URL.trim().startsWith("https://");

// ==================== LANGUAGE TOGGLE (EN / বাংলা) ====================
const I18N = {
  en: {
    brandTitle: "SIDHI",
    brandSub: "Class 1 to 10 Learning Hub",
    tabStudent: "Student",
    tabTeacher: "Teacher",
    tabAdmin: "Admin",
    tabContact: "Contact",
    noticeLabel: "NOTICE",
    stuHeading: "Student Panel",
    stuSub: "Login with your 5-character User ID & Password, or register to get one.",
    stuLoginTab: "Student Login",
    stuRegTab: "New Registration",
    forgotTab: "Forgot Password?",
    lblUserId: "5-Digit User ID",
    lblPass: "5-Digit Password",
    lblStuName: "Student Name",
    lblSchool: "School Name",
    lblClass: "Class",
    lblPhone: "WhatsApp Mobile Number",
    btnStuLogin: "Login & Enter Class",
    btnRegister: "Register & Get User ID",
    btnRecover: "Recover Password",
    regSuccess: "Registration Successful",
    saveCredNote: "Save your User ID & Password below:",
    txtUserId: "User ID",
    txtPass: "Password",
    tchHeading: "Teacher Panel",
    tchSub: "Login to manage your school students & activity, or register as a new teacher.",
    tchLoginTab: "Teacher Login",
    btnTchLogin: "Login to Teacher Dashboard",
    cntHeading: "Contact Support",
    cntSub: "Submit your query with your User ID, Password, and an optional image. Our team will respond directly.",
    lblQuery: "Your Query / Issue",
    lblAttach: "Attach Image (Optional, Max 5 MB)",
    btnSendQuery: "Send Query"
  },
  bn: {
    brandTitle: "সিদ্ধি (SIDHI)",
    brandSub: "প্রথম থেকে দশম শ্রেণির শিক্ষামঞ্চ",
    tabStudent: "ছাত্র-ছাত্রী",
    tabTeacher: "শিক্ষক",
    tabAdmin: "অ্যাডমিন",
    tabContact: "যোগাযোগ",
    noticeLabel: "বিজ্ঞপ্তি",
    stuHeading: "ছাত্র-ছাত্রী প্যানেল",
    stuSub: "আপনার ৫ অক্ষরের ইউজার আইডি ও পাসওয়ার্ড দিয়ে লগইন করুন বা নতুন রেজিস্ট্রেশন করুন।",
    stuLoginTab: "লগইন",
    stuRegTab: "নতুন রেজিস্ট্রেশন",
    forgotTab: "পাসওয়ার্ড ভুলে গেছেন?",
    lblUserId: "৫ অক্ষরের ইউজার আইডি",
    lblPass: "৫ অক্ষরের পাসওয়ার্ড",
    lblStuName: "ছাত্র/ছাত্রীর নাম",
    lblSchool: "বিদ্যালয়ের নাম",
    lblClass: "শ্রেণি",
    lblPhone: "হোয়াটসঅ্যাপ মোবাইল নম্বর",
    btnStuLogin: "লগইন ও শ্রেণিতে প্রবেশ করুন",
    btnRegister: "রেজিস্ট্রেশন ও আইডি নিন",
    btnRecover: "পাসওয়ার্ড জানুন",
    regSuccess: "রেজিস্ট্রেশন সফল হয়েছে",
    saveCredNote: "আপনার ইউজার আইডি এবং পাসওয়ার্ড লিখে রাখুন:",
    txtUserId: "ইউজার আইডি",
    txtPass: "পাসওয়ার্ড",
    tchHeading: "শিক্ষক প্যানেল",
    tchSub: "আপনার বিদ্যালয়ের ছাত্র-ছাত্রী পরিচালনা ও পর্যবেক্ষণ করতে লগইন করুন।",
    tchLoginTab: "শিক্ষক লগইন",
    btnTchLogin: "শিক্ষক ড্যাশবোর্ডে লগইন",
    cntHeading: "সহায়তা ও যোগাযোগ",
    cntSub: "আপনার ইউজার আইডি, পাসওয়ার্ড এবং প্রয়োজনে ছবি সহ প্রশ্ন পাঠান।",
    lblQuery: "আপনার প্রশ্ন / সমস্যা",
    lblAttach: "ছবি যুক্ত করুন (ঐচ্ছিক, সর্বোচ্চ ৫ MB)",
    btnSendQuery: "প্রশ্ন পাঠান"
  }
};

function setLanguage(lang) {
  currentLang = lang;
  document.getElementById("btnLangEn").classList.toggle("active", lang === "en");
  document.getElementById("btnLangBn").classList.toggle("active", lang === "bn");
  const dict = I18N[lang] || I18N.en;
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.getAttribute("data-i18n");
    if (dict[key]) el.textContent = dict[key];
  });
}
window.setLanguage = setLanguage;

// ==================== HELPERS ====================
function showBanner(el, text, type = "info") {
  el.textContent = text;
  el.className = `status-banner ${type}`;
  el.classList.remove("hidden");
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatNow() {
  return new Date().toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit"
  });
}

function isValidCode5(val) {
  return /^[A-Z0-9]{5}$/.test(String(val || "").trim().toUpperCase());
}

function genCode5() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 5; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
  return out;
}

function uniqueUserId(existingList) {
  const used = new Set(existingList.map(x => String(x.userId || "").toUpperCase()));
  let id = genCode5();
  while (used.has(id)) id = genCode5();
  return id;
}

function loadLocal(key) {
  try { return JSON.parse(localStorage.getItem(key)) || []; }
  catch { return []; }
}

function saveLocal(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); }
  catch { /* ignore */ }
}

async function syncFromServer() {
  if (isLive()) {
    try {
      const res = await fetch(`${GOOGLE_SCRIPT_URL}?action=getAll&t=${Date.now()}`);
      const data = await res.json();
      if (Array.isArray(data.students)) allStudents = data.students;
      if (Array.isArray(data.teachers)) allTeachers = data.teachers;
      if (Array.isArray(data.logs)) allLogs = data.logs;
      if (Array.isArray(data.notices)) allNotices = data.notices;
      if (Array.isArray(data.quizResults)) allQuizResults = data.quizResults;
      saveLocal(KEYS.students, allStudents);
      saveLocal(KEYS.teachers, allTeachers);
      saveLocal(KEYS.logs, allLogs);
      saveLocal(KEYS.notices, allNotices);
      saveLocal(KEYS.quiz, allQuizResults);
      renderNoticeBanner();
      return;
    } catch { /* fallback to local */ }
  }
  allStudents = loadLocal(KEYS.students);
  allTeachers = loadLocal(KEYS.teachers);
  allLogs = loadLocal(KEYS.logs);
  allNotices = loadLocal(KEYS.notices);
  allQuizResults = loadLocal(KEYS.quiz);
  renderNoticeBanner();
}

async function postToServer(payload) {
  if (!isLive()) return { ok: true, localOnly: true };
  const bodyStr = new URLSearchParams(payload).toString();
  await fetch(GOOGLE_SCRIPT_URL, {
    method: "POST",
    mode: "no-cors",
    keepalive: bodyStr.length < 50000,
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
    body: bodyStr
  });
  return { ok: true };
}

function renderNoticeBanner() {
  const banner = document.getElementById("noticeBoardBanner");
  const txt = document.getElementById("noticeListText");
  if (!banner || !txt) return;
  if (!allNotices.length) {
    banner.classList.add("hidden");
    return;
  }
  txt.textContent = allNotices.map(n => n.message).join("   •   ");
  banner.classList.remove("hidden");
}

syncFromServer();

// ==================== NAVIGATION ====================
function switchPanel(panel) {
  ["student", "teacher", "admin", "contact"].forEach(p => {
    document.getElementById(`${p}Panel`).classList.toggle("hidden", p !== panel);
  });
  document.getElementById("btnStudentTab").classList.toggle("active", panel === "student");
  document.getElementById("btnTeacherTab").classList.toggle("active", panel === "teacher");
  document.getElementById("btnAdminTab").classList.toggle("active", panel === "admin");
  document.getElementById("btnContactTab").classList.toggle("active", panel === "contact");
}
window.switchPanel = switchPanel;

function switchStudentTab(tab) {
  document.getElementById("studentLoginView").classList.toggle("hidden", tab !== "login");
  document.getElementById("studentRegisterView").classList.toggle("hidden", tab !== "register");
  document.getElementById("studentForgotView").classList.toggle("hidden", tab !== "forgot");
  document.getElementById("btnStuLoginTab").classList.toggle("active", tab === "login");
  document.getElementById("btnStuRegTab").classList.toggle("active", tab === "register");
  document.getElementById("btnStuForgotTab").classList.toggle("active", tab === "forgot");
  document.getElementById("studentMessage").classList.add("hidden");
}
window.switchStudentTab = switchStudentTab;

function switchTeacherAuthTab(tab) {
  document.getElementById("teacherLoginView").classList.toggle("hidden", tab !== "login");
  document.getElementById("teacherRegisterView").classList.toggle("hidden", tab !== "register");
  document.getElementById("teacherForgotView").classList.toggle("hidden", tab !== "forgot");
  document.getElementById("btnTchLoginTab").classList.toggle("active", tab === "login");
  document.getElementById("btnTchRegTab").classList.toggle("active", tab === "register");
  document.getElementById("btnTchForgotTab").classList.toggle("active", tab === "forgot");
  document.getElementById("teacherAuthMessage").classList.add("hidden");
}
window.switchTeacherAuthTab = switchTeacherAuthTab;

function switchTeacherDashTab(tab) {
  const map = {
    add: ["tchAddStuView", "btnTchAddStuTab"],
    bulk: ["tchBulkView", "btnTchBulkTab"],
    students: ["tchMyStuView", "btnTchMyStuTab"],
    logs: ["tchLogsView", "btnTchLogsTab"],
    quiz: ["tchQuizView", "btnTchQuizTab"]
  };
  Object.entries(map).forEach(([k, [viewId, btnId]]) => {
    document.getElementById(viewId).classList.toggle("hidden", k !== tab);
    document.getElementById(btnId).classList.toggle("active", k === tab);
  });
  if (tab === "students") renderTeacherStudents();
  if (tab === "logs") renderTeacherLogs();
  if (tab === "quiz") renderTeacherQuiz();
}
window.switchTeacherDashTab = switchTeacherDashTab;

function switchAdminTab(tab) {
  activeAdminTab = tab;
  const map = {
    students: ["admStuView", "btnAdmStuTab"],
    teachers: ["admTchView", "btnAdmTchTab"],
    logs: ["admLogsView", "btnAdmLogsTab"],
    quiz: ["admQuizView", "btnAdmQuizTab"],
    notices: ["admNoticesView", "btnAdmNoticesTab"],
    promote: ["admPromoteView", "btnAdmPromoteTab"],
    bulk: ["admBulkView", "btnAdmBulkTab"],
    addStudent: ["admAddStuView", "btnAdmAddStuTab"],
    addTeacher: ["admAddTchView", "btnAdmAddTchTab"]
  };
  Object.entries(map).forEach(([k, [viewId, btnId]]) => {
    document.getElementById(viewId).classList.toggle("hidden", k !== tab);
    document.getElementById(btnId).classList.toggle("active", k === tab);
  });

  const showFilters = ["students", "teachers", "logs", "quiz"].includes(tab);
  document.getElementById("admFilterRow").classList.toggle("hidden", !showFilters);
  if (showFilters || tab === "notices" || tab === "promote") renderAdmin();
}
window.switchAdminTab = switchAdminTab;

// ==================== 1. STUDENT REGISTER, LOGIN & FORGOT ====================
document.getElementById("studentRegisterForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msgEl = document.getElementById("studentMessage");
  const name = document.getElementById("stuRegName").value.trim();
  const school = document.getElementById("stuRegSchool").value.trim();
  const studentClass = document.getElementById("stuRegClass").value;
  const phone = document.getElementById("stuRegPhone").value.trim();

  if (!name || !school || !studentClass || !/^[0-9]{10}$/.test(phone)) {
    showBanner(msgEl, "Please fill all fields with a valid 10-digit WhatsApp number.", "error");
    return;
  }

  await syncFromServer();
  const userId = uniqueUserId([...allStudents, ...allTeachers]);
  const password = genCode5();
  const record = { userId, password, name, studentClass, school, phone, cluster: "-", district: "-", addedBy: "Self", createdAt: formatNow() };
  allStudents.unshift(record);
  saveLocal(KEYS.students, allStudents);
  await postToServer({ action: "registerStudent", ...record });

  document.getElementById("stuOutId").textContent = userId;
  document.getElementById("stuOutPass").textContent = password;
  document.getElementById("stuCredCard").classList.remove("hidden");
  showBanner(msgEl, `Registered! Your User ID is ${userId} and Password is ${password}.`, "success");
  document.getElementById("studentRegisterForm").reset();
});

document.getElementById("studentLoginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msgEl = document.getElementById("studentMessage");
  const id = document.getElementById("stuLoginId").value.trim().toUpperCase();
  const pass = document.getElementById("stuLoginPass").value.trim().toUpperCase();

  if (!id || !pass) {
    showBanner(msgEl, "Enter both 5-digit User ID and Password.", "error");
    return;
  }

  await syncFromServer();
  const stu = allStudents.find(s => String(s.userId || "").toUpperCase() === id && String(s.password || "").toUpperCase() === pass);
  if (!stu) {
    showBanner(msgEl, "Invalid User ID or Password.", "error");
    return;
  }

  const logEntry = {
    timestamp: formatNow(), role: "Student", userId: stu.userId, name: stu.name,
    studentClass: stu.studentClass, school: stu.school, cluster: stu.cluster || "-", district: stu.district || "-"
  };
  allLogs.unshift(logEntry);
  saveLocal(KEYS.logs, allLogs);
  await postToServer({ action: "logAccess", ...logEntry });

  showBanner(msgEl, `Welcome, ${stu.name}! Opening ${stu.studentClass}...`, "success");
  const url = CLASS_REDIRECT_URLS[stu.studentClass];
  if (url) setTimeout(() => { window.location.href = url; }, 450);
});

document.getElementById("studentForgotForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msgEl = document.getElementById("studentMessage");
  const id = document.getElementById("stuForgotId").value.trim().toUpperCase();
  const phone = document.getElementById("stuForgotPhone").value.trim();

  if (!id || !/^[0-9]{10}$/.test(phone)) {
    showBanner(msgEl, "Enter your 5-character User ID and registered 10-digit WhatsApp number.", "error");
    return;
  }

  await syncFromServer();
  const stu = allStudents.find(s => String(s.userId || "").toUpperCase() === id && String(s.phone || "").replace(/\D/g, "").slice(-10) === phone);
  if (!stu) {
    showBanner(msgEl, "No matching student record found. Check your User ID and phone number.", "error");
    return;
  }
  showBanner(msgEl, `Found! ${stu.name} (${stu.studentClass}) — Password: ${stu.password}`, "success");
});

// ==================== 2. TEACHER REGISTER, LOGIN, FORGOT & DASHBOARD ====================
document.getElementById("teacherRegisterForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msgEl = document.getElementById("teacherAuthMessage");
  const name = document.getElementById("tchRegName").value.trim();
  const school = document.getElementById("tchRegSchool").value.trim();
  const cluster = document.getElementById("tchRegCluster").value.trim();
  const district = document.getElementById("tchRegDistrict").value.trim();
  const phone = document.getElementById("tchRegPhone").value.trim();

  if (!name || !school || !cluster || !district || !/^[0-9]{10}$/.test(phone)) {
    showBanner(msgEl, "Please fill all fields with a valid 10-digit WhatsApp number.", "error");
    return;
  }

  await syncFromServer();
  const userId = uniqueUserId([...allStudents, ...allTeachers]);
  const password = genCode5();
  const record = { userId, password, name, school, cluster, district, phone, createdAt: formatNow() };
  allTeachers.unshift(record);
  saveLocal(KEYS.teachers, allTeachers);
  await postToServer({ action: "registerTeacher", ...record });

  document.getElementById("tchOutId").textContent = userId;
  document.getElementById("tchOutPass").textContent = password;
  document.getElementById("tchCredCard").classList.remove("hidden");
  showBanner(msgEl, `Teacher Registered! User ID: ${userId} | Password: ${password}`, "success");
  document.getElementById("teacherRegisterForm").reset();
});

document.getElementById("teacherLoginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msgEl = document.getElementById("teacherAuthMessage");
  const id = document.getElementById("tchLoginId").value.trim().toUpperCase();
  const pass = document.getElementById("tchLoginPass").value.trim().toUpperCase();

  await syncFromServer();
  const tch = allTeachers.find(t => String(t.userId || "").toUpperCase() === id && String(t.password || "").toUpperCase() === pass);
  if (!tch) {
    showBanner(msgEl, "Invalid Teacher User ID or Password.", "error");
    return;
  }

  currentTeacher = tch;
  const logEntry = {
    timestamp: formatNow(), role: "Teacher", userId: tch.userId, name: tch.name,
    studentClass: "-", school: tch.school, cluster: tch.cluster, district: tch.district
  };
  allLogs.unshift(logEntry);
  saveLocal(KEYS.logs, allLogs);
  await postToServer({ action: "logAccess", ...logEntry });

  document.getElementById("teacherAuthView").classList.add("hidden");
  document.getElementById("teacherDashboardView").classList.remove("hidden");
  document.getElementById("tchDashTitle").textContent = tch.name;
  document.getElementById("tchDashSub").textContent = `${tch.school} • ${tch.cluster}, ${tch.district}`;
  switchTeacherDashTab("add");
});

document.getElementById("teacherForgotForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msgEl = document.getElementById("teacherAuthMessage");
  const id = document.getElementById("tchForgotId").value.trim().toUpperCase();
  const phone = document.getElementById("tchForgotPhone").value.trim();

  if (!id || !/^[0-9]{10}$/.test(phone)) {
    showBanner(msgEl, "Enter your 5-character User ID and registered 10-digit WhatsApp number.", "error");
    return;
  }

  await syncFromServer();
  const tch = allTeachers.find(t => String(t.userId || "").toUpperCase() === id && String(t.phone || "").replace(/\D/g, "").slice(-10) === phone);
  if (!tch) {
    showBanner(msgEl, "No matching teacher record found.", "error");
    return;
  }
  showBanner(msgEl, `Found! ${tch.name} (${tch.school}) — Password: ${tch.password}`, "success");
});

document.getElementById("tchLogoutBtn").addEventListener("click", () => {
  currentTeacher = null;
  document.getElementById("teacherDashboardView").classList.add("hidden");
  document.getElementById("teacherAuthView").classList.remove("hidden");
});

document.getElementById("tchRefreshBtn").addEventListener("click", async () => {
  await syncFromServer();
  renderTeacherStudents();
  renderTeacherLogs();
  renderTeacherQuiz();
});

document.getElementById("tchAddStuForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentTeacher) return;
  const msgEl = document.getElementById("tchDashMsg");
  const name = document.getElementById("tchNewStuName").value.trim();
  const studentClass = document.getElementById("tchNewStuClass").value;
  const phone = document.getElementById("tchNewStuPhone").value.trim();
  const manualId = document.getElementById("tchNewStuId").value.trim().toUpperCase();
  const manualPass = document.getElementById("tchNewStuPass").value.trim().toUpperCase();

  if (!name || !/^[0-9]{10}$/.test(phone)) {
    showBanner(msgEl, "Enter student name and a valid 10-digit WhatsApp number.", "error");
    return;
  }
  if (manualId && !isValidCode5(manualId)) {
    showBanner(msgEl, "Manual User ID must be exactly 5 alphanumeric characters.", "error");
    return;
  }
  if (manualPass && !isValidCode5(manualPass)) {
    showBanner(msgEl, "Manual Password must be exactly 5 alphanumeric characters.", "error");
    return;
  }

  await syncFromServer();
  if (manualId && [...allStudents, ...allTeachers].some(x => String(x.userId || "").toUpperCase() === manualId)) {
    showBanner(msgEl, `User ID ${manualId} is already in use.`, "error");
    return;
  }

  const userId = manualId || uniqueUserId([...allStudents, ...allTeachers]);
  const password = manualPass || genCode5();
  const record = {
    userId, password, name, studentClass,
    school: currentTeacher.school, cluster: currentTeacher.cluster, district: currentTeacher.district,
    phone, addedBy: currentTeacher.userId, createdAt: formatNow()
  };

  allStudents.unshift(record);
  saveLocal(KEYS.students, allStudents);
  await postToServer({ action: "registerStudent", ...record });

  document.getElementById("tchNewOutId").textContent = userId;
  document.getElementById("tchNewOutPass").textContent = password;
  document.getElementById("tchAddStuCred").classList.remove("hidden");
  showBanner(msgEl, `Added ${name} (${studentClass}) with ID ${userId}.`, "success");
  document.getElementById("tchAddStuForm").reset();
});

function renderTeacherStudents() {
  if (!currentTeacher) return;
  const schoolKey = String(currentTeacher.school || "").trim().toLowerCase();
  const clsFilter = document.getElementById("tchFilterClass").value;
  const q = document.getElementById("tchSearchStu").value.trim().toLowerCase();

  let list = allStudents.filter(s => String(s.school || "").trim().toLowerCase() === schoolKey);
  document.getElementById("tchStatTotal").textContent = list.length;

  if (clsFilter !== "ALL") list = list.filter(s => s.studentClass === clsFilter);
  if (q) list = list.filter(s => `${s.name} ${s.userId} ${s.phone}`.toLowerCase().includes(q));

  const tbody = document.getElementById("tchStuBody");
  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-cell">No students found for your school.</td></tr>';
    return;
  }

  tbody.innerHTML = list.map((s, i) => {
    const safeId = escapeHtml(s.userId).replace(/'/g, "\\'");
    return `
      <tr>
        <td>${i + 1}</td>
        <td>${escapeHtml(s.studentClass)}</td>
        <td><strong>${escapeHtml(s.name)}</strong></td>
        <td class="mono">${escapeHtml(s.userId)}</td>
        <td class="mono">${escapeHtml(s.password)}</td>
        <td>${escapeHtml(s.phone)}</td>
        <td>
          <div class="btn-action-group">
            <button type="button" class="btn-edit-sm" onclick="openEditModal('student','${safeId}')">Edit</button>
            <button type="button" class="btn-del-sm" onclick="deleteStudent('${safeId}', this)">Delete</button>
          </div>
        </td>
      </tr>`;
  }).join("");
}

function renderTeacherLogs() {
  if (!currentTeacher) return;
  const schoolKey = String(currentTeacher.school || "").trim().toLowerCase();
  const q = document.getElementById("tchSearchLogs").value.trim().toLowerCase();

  let list = allLogs.filter(l => l.role === "Student" && String(l.school || "").trim().toLowerCase() === schoolKey);
  document.getElementById("tchStatLogs").textContent = list.length;
  if (q) list = list.filter(l => `${l.name} ${l.studentClass} ${l.timestamp}`.toLowerCase().includes(q));

  const tbody = document.getElementById("tchLogsBody");
  tbody.innerHTML = list.length ? list.map((l, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${escapeHtml(l.timestamp)}</td>
      <td class="mono">${escapeHtml(l.userId)}</td>
      <td><strong>${escapeHtml(l.name)}</strong></td>
      <td>${escapeHtml(l.studentClass)}</td>
    </tr>`).join("") : '<tr><td colspan="5" class="empty-cell">No student activity yet.</td></tr>';
}

function renderTeacherQuiz() {
  if (!currentTeacher) return;
  const schoolKey = String(currentTeacher.school || "").trim().toLowerCase();
  const q = document.getElementById("tchSearchQuiz").value.trim().toLowerCase();

  let list = allQuizResults.filter(r => String(r.school || "").trim().toLowerCase() === schoolKey);
  if (q) list = list.filter(r => `${r.name} ${r.studentClass} ${r.quizTitle}`.toLowerCase().includes(q));

  const tbody = document.getElementById("tchQuizBody");
  tbody.innerHTML = list.length ? list.map((r, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${escapeHtml(r.timestamp)}</td>
      <td class="mono">${escapeHtml(r.userId)}</td>
      <td><strong>${escapeHtml(r.name)}</strong></td>
      <td>${escapeHtml(r.studentClass)}</td>
      <td>${escapeHtml(r.quizTitle)}</td>
      <td><strong>${escapeHtml(r.score)}</strong></td>
      <td>${escapeHtml(r.status)}</td>
    </tr>`).join("") : '<tr><td colspan="8" class="empty-cell">No quiz results recorded yet.</td></tr>';
}

document.getElementById("tchFilterClass").addEventListener("change", renderTeacherStudents);
document.getElementById("tchSearchStu").addEventListener("input", renderTeacherStudents);
document.getElementById("tchSearchLogs").addEventListener("input", renderTeacherLogs);
document.getElementById("tchSearchQuiz").addEventListener("input", renderTeacherQuiz);

// ==================== 3. ADMIN PANEL ====================
document.getElementById("adminLoginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const u = document.getElementById("admUser").value.trim();
  const p = document.getElementById("admPass").value;
  const errEl = document.getElementById("adminLoginError");

  if (u === ADMIN_USERNAME && p === ADMIN_PASSWORD) {
    isAdminLoggedIn = true;
    errEl.classList.add("hidden");
    document.getElementById("adminLoginView").classList.add("hidden");
    document.getElementById("adminDashboardView").classList.remove("hidden");
    await syncFromServer();
    populateSchoolDropdowns();
    renderAdmin();
  } else {
    showBanner(errEl, "Invalid admin username or password.", "error");
  }
});

document.getElementById("admLogoutBtn").addEventListener("click", () => {
  isAdminLoggedIn = false;
  document.getElementById("adminDashboardView").classList.add("hidden");
  document.getElementById("adminLoginView").classList.remove("hidden");
});

document.getElementById("admRefreshBtn").addEventListener("click", async () => {
  await syncFromServer();
  populateSchoolDropdowns();
  renderAdmin();
});

function populateSchoolDropdowns() {
  const schools = Array.from(new Set([
    ...allStudents.map(s => String(s.school || "").trim()),
    ...allTeachers.map(t => String(t.school || "").trim())
  ].filter(Boolean))).sort();

  const filterSel = document.getElementById("admFilterSchool");
  const prmSel = document.getElementById("prmSchool");
  const prevFilter = filterSel.value || "ALL";
  const prevPrm = prmSel.value || "ALL";

  const opts = '<option value="ALL">All Schools</option>' + schools.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join("");
  filterSel.innerHTML = opts;
  prmSel.innerHTML = opts;
  filterSel.value = schools.includes(prevFilter) ? prevFilter : "ALL";
  prmSel.value = schools.includes(prevPrm) ? prevPrm : "ALL";
}

document.getElementById("admFilterSchool").addEventListener("change", renderAdmin);
document.getElementById("admFilterClass").addEventListener("change", renderAdmin);
document.getElementById("admSearchInput").addEventListener("input", renderAdmin);

function renderAdmin() {
  if (!isAdminLoggedIn) return;
  document.getElementById("admStatStu").textContent = allStudents.length;
  document.getElementById("admStatTch").textContent = allTeachers.length;
  document.getElementById("admStatLogs").textContent = allLogs.length;
  document.getElementById("admStatQuiz").textContent = allQuizResults.length;

  const schoolFilter = document.getElementById("admFilterSchool").value;
  const classFilter = document.getElementById("admFilterClass").value;
  const q = document.getElementById("admSearchInput").value.trim().toLowerCase();

  if (activeAdminTab === "students") {
    let list = allStudents.slice();
    if (schoolFilter !== "ALL") list = list.filter(s => s.school === schoolFilter);
    if (classFilter !== "ALL") list = list.filter(s => s.studentClass === classFilter);
    if (q) list = list.filter(s => JSON.stringify(s).toLowerCase().includes(q));

    document.getElementById("admStuBody").innerHTML = list.length ? list.map((s, i) => {
      const safeId = escapeHtml(s.userId).replace(/'/g, "\\'");
      return `
        <tr>
          <td>${i + 1}</td>
          <td class="mono">${escapeHtml(s.userId)}</td>
          <td class="mono">${escapeHtml(s.password)}</td>
          <td><strong>${escapeHtml(s.name)}</strong></td>
          <td>${escapeHtml(s.studentClass)}</td>
          <td>${escapeHtml(s.school)}</td>
          <td>${escapeHtml(s.phone)}</td>
          <td>${escapeHtml(s.addedBy || "Self")}</td>
          <td>
            <div class="btn-action-group">
              <button type="button" class="btn-edit-sm" onclick="openEditModal('student','${safeId}')">Edit</button>
              <button type="button" class="btn-del-sm" onclick="deleteStudent('${safeId}', this)">Delete</button>
            </div>
          </td>
        </tr>`;
    }).join("") : '<tr><td colspan="9" class="empty-cell">No students found.</td></tr>';
  } else if (activeAdminTab === "teachers") {
    let list = allTeachers.slice();
    if (schoolFilter !== "ALL") list = list.filter(t => t.school === schoolFilter);
    if (q) list = list.filter(t => JSON.stringify(t).toLowerCase().includes(q));

    document.getElementById("admTchBody").innerHTML = list.length ? list.map((t, i) => {
      const safeId = escapeHtml(t.userId).replace(/'/g, "\\'");
      return `
        <tr>
          <td>${i + 1}</td>
          <td class="mono">${escapeHtml(t.userId)}</td>
          <td class="mono">${escapeHtml(t.password)}</td>
          <td><strong>${escapeHtml(t.name)}</strong></td>
          <td>${escapeHtml(t.school)}</td>
          <td>${escapeHtml(t.cluster)}</td>
          <td>${escapeHtml(t.district)}</td>
          <td>${escapeHtml(t.phone)}</td>
          <td>
            <div class="btn-action-group">
              <button type="button" class="btn-edit-sm" onclick="openEditModal('teacher','${safeId}')">Edit</button>
              <button type="button" class="btn-del-sm" onclick="deleteTeacher('${safeId}', this)">Delete</button>
            </div>
          </td>
        </tr>`;
    }).join("") : '<tr><td colspan="9" class="empty-cell">No teachers found.</td></tr>';
  } else if (activeAdminTab === "logs") {
    let list = allLogs.slice();
    if (schoolFilter !== "ALL") list = list.filter(l => l.school === schoolFilter);
    if (classFilter !== "ALL") list = list.filter(l => l.studentClass === classFilter);
    if (q) list = list.filter(l => JSON.stringify(l).toLowerCase().includes(q));

    document.getElementById("admLogsBody").innerHTML = list.length ? list.map((l, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${escapeHtml(l.timestamp)}</td>
        <td>${escapeHtml(l.role)}</td>
        <td class="mono">${escapeHtml(l.userId)}</td>
        <td><strong>${escapeHtml(l.name)}</strong></td>
        <td>${escapeHtml(l.studentClass)}</td>
        <td>${escapeHtml(l.school)}</td>
        <td>${escapeHtml(l.cluster || "-")}</td>
        <td>${escapeHtml(l.district || "-")}</td>
      </tr>`).join("") : '<tr><td colspan="9" class="empty-cell">No access logs yet.</td></tr>';
  } else if (activeAdminTab === "quiz") {
    let list = allQuizResults.slice();
    if (schoolFilter !== "ALL") list = list.filter(r => r.school === schoolFilter);
    if (classFilter !== "ALL") list = list.filter(r => r.studentClass === classFilter);
    if (q) list = list.filter(r => JSON.stringify(r).toLowerCase().includes(q));

    document.getElementById("admQuizBody").innerHTML = list.length ? list.map((r, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${escapeHtml(r.timestamp)}</td>
        <td class="mono">${escapeHtml(r.userId)}</td>
        <td><strong>${escapeHtml(r.name)}</strong></td>
        <td>${escapeHtml(r.studentClass)}</td>
        <td>${escapeHtml(r.school)}</td>
        <td>${escapeHtml(r.quizTitle)}</td>
        <td><strong>${escapeHtml(r.score)}</strong></td>
        <td>${escapeHtml(r.status)}</td>
      </tr>`).join("") : '<tr><td colspan="9" class="empty-cell">No quiz results recorded yet.</td></tr>';
  } else if (activeAdminTab === "notices") {
    document.getElementById("admNoticesBody").innerHTML = allNotices.length ? allNotices.map((n, i) => {
      const safeId = escapeHtml(n.id).replace(/'/g, "\\'");
      return `
        <tr>
          <td>${i + 1}</td>
          <td>${escapeHtml(n.timestamp)}</td>
          <td>${escapeHtml(n.message)}</td>
          <td><button type="button" class="btn-del-sm" onclick="deleteNotice('${safeId}', this)">Delete</button></td>
        </tr>`;
    }).join("") : '<tr><td colspan="4" class="empty-cell">No active notices.</td></tr>';
  }
}

// Notice Board CRUD
document.getElementById("admNoticeForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msgEl = document.getElementById("admNoticeMsg");
  const message = document.getElementById("admNoticeText").value.trim();
  if (!message) return;

  const item = { id: "N" + Date.now(), timestamp: formatNow(), message };
  allNotices.unshift(item);
  saveLocal(KEYS.notices, allNotices);
  await postToServer({ action: "addNotice", ...item });
  document.getElementById("admNoticeText").value = "";
  renderNoticeBanner();
  renderAdmin();
  showBanner(msgEl, "Notice published.", "success");
});

async function deleteNotice(id, btnEl) {
  if (!confirmInlineBtn(btnEl)) return;
  allNotices = allNotices.filter(n => n.id !== id);
  saveLocal(KEYS.notices, allNotices);
  await postToServer({ action: "deleteNotice", id });
  renderNoticeBanner();
  renderAdmin();
}
window.deleteNotice = deleteNotice;

// Promote Class (Admin)
document.getElementById("admPromoteForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msgEl = document.getElementById("admPromoteMsg");
  const school = document.getElementById("prmSchool").value;
  const fromClass = document.getElementById("prmFromClass").value;
  const toClass = document.getElementById("prmToClass").value;

  if (fromClass === toClass) {
    showBanner(msgEl, "From Class and To Class must be different.", "error");
    return;
  }

  let count = 0;
  allStudents = allStudents.map(s => {
    const matchSchool = school === "ALL" || s.school === school;
    if (matchSchool && s.studentClass === fromClass) {
      count++;
      return { ...s, studentClass: toClass };
    }
    return s;
  });

  if (!count) {
    showBanner(msgEl, `No students found in ${fromClass} for selected school.`, "error");
    return;
  }

  saveLocal(KEYS.students, allStudents);
  await postToServer({ action: "promoteClass", school, fromClass, toClass });
  showBanner(msgEl, `Promoted ${count} student(s) from ${fromClass} to ${toClass}.`, "success");
});

// CSV Export
document.getElementById("admExportBtn").addEventListener("click", () => {
  let headers, rows, filename;
  if (activeAdminTab === "teachers") {
    headers = ["UserID", "Password", "Name", "School", "Cluster", "District", "WhatsApp", "CreatedAt"];
    rows = allTeachers.map(t => [t.userId, t.password, t.name, t.school, t.cluster, t.district, t.phone, t.createdAt]);
    filename = "all_teachers.csv";
  } else if (activeAdminTab === "logs") {
    headers = ["DateTime", "Role", "UserID", "Name", "Class", "School", "Cluster", "District"];
    rows = allLogs.map(l => [l.timestamp, l.role, l.userId, l.name, l.studentClass, l.school, l.cluster, l.district]);
    filename = "all_access_logs.csv";
  } else if (activeAdminTab === "quiz") {
    headers = ["DateTime", "UserID", "Name", "Class", "School", "QuizTitle", "Score", "Status"];
    rows = allQuizResults.map(r => [r.timestamp, r.userId, r.name, r.studentClass, r.school, r.quizTitle, r.score, r.status]);
    filename = "quiz_results.csv";
  } else {
    headers = ["UserID", "Password", "Name", "Class", "School", "WhatsApp", "AddedBy", "CreatedAt"];
    rows = allStudents.map(s => [s.userId, s.password, s.name, s.studentClass, s.school, s.phone, s.addedBy, s.createdAt]);
    filename = "all_students.csv";
  }
  const csv = [headers, ...rows].map(r => r.map(c => `"${String(c || "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
});

// ==================== 4. EDIT MODAL & INLINE TWO-CLICK DELETE ====================
function confirmInlineBtn(btnEl) {
  if (!btnEl) return true;
  if (!btnEl.dataset.confirming) {
    btnEl.dataset.confirming = "1";
    btnEl.textContent = "Confirm?";
    btnEl.classList.add("confirming");
    setTimeout(() => {
      if (btnEl && btnEl.dataset.confirming) {
        delete btnEl.dataset.confirming;
        btnEl.textContent = "Delete";
        btnEl.classList.remove("confirming");
      }
    }, 4000);
    return false;
  }
  return true;
}

async function deleteStudent(userId, btnEl) {
  if (!confirmInlineBtn(btnEl)) return;
  const uid = String(userId || "").toUpperCase();
  allStudents = allStudents.filter(s => String(s.userId || "").toUpperCase() !== uid);
  saveLocal(KEYS.students, allStudents);
  await postToServer({ action: "deleteStudent", userId: uid });
  if (currentTeacher) renderTeacherStudents();
  if (isAdminLoggedIn) renderAdmin();
}
window.deleteStudent = deleteStudent;

async function deleteTeacher(userId, btnEl) {
  if (!confirmInlineBtn(btnEl)) return;
  const uid = String(userId || "").toUpperCase();
  allTeachers = allTeachers.filter(t => String(t.userId || "").toUpperCase() !== uid);
  saveLocal(KEYS.teachers, allTeachers);
  await postToServer({ action: "deleteTeacher", userId: uid });
  if (isAdminLoggedIn) renderAdmin();
}
window.deleteTeacher = deleteTeacher;

function openEditModal(role, userId) {
  const uid = String(userId || "").toUpperCase();
  const modal = document.getElementById("editModal");
  document.getElementById("editModalMsg").classList.add("hidden");
  document.getElementById("editRole").value = role;
  document.getElementById("editUserId").value = uid;

  if (role === "student") {
    const s = allStudents.find(x => String(x.userId || "").toUpperCase() === uid);
    if (!s) return;
    document.getElementById("editModalTitle").textContent = `Edit Student (${uid})`;
    document.getElementById("editName").value = s.name || "";
    document.getElementById("editClass").value = s.studentClass || "Class 1";
    document.getElementById("editSchool").value = s.school || "";
    document.getElementById("editPhone").value = s.phone || "";
    document.getElementById("editPassword").value = s.password || "";
    document.getElementById("editClassWrap").classList.remove("hidden");
    document.getElementById("editExtraWrap").classList.add("hidden");
  } else {
    const t = allTeachers.find(x => String(x.userId || "").toUpperCase() === uid);
    if (!t) return;
    document.getElementById("editModalTitle").textContent = `Edit Teacher (${uid})`;
    document.getElementById("editName").value = t.name || "";
    document.getElementById("editSchool").value = t.school || "";
    document.getElementById("editPhone").value = t.phone || "";
    document.getElementById("editPassword").value = t.password || "";
    document.getElementById("editCluster").value = t.cluster || "";
    document.getElementById("editDistrict").value = t.district || "";
    document.getElementById("editClassWrap").classList.add("hidden");
    document.getElementById("editExtraWrap").classList.remove("hidden");
  }
  modal.classList.remove("hidden");
}
window.openEditModal = openEditModal;

function closeEditModal() {
  document.getElementById("editModal").classList.add("hidden");
}
window.closeEditModal = closeEditModal;

document.getElementById("editRecordForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msgEl = document.getElementById("editModalMsg");
  const role = document.getElementById("editRole").value;
  const userId = document.getElementById("editUserId").value.toUpperCase();
  const name = document.getElementById("editName").value.trim();
  const school = document.getElementById("editSchool").value.trim();
  const phone = document.getElementById("editPhone").value.trim();
  const password = document.getElementById("editPassword").value.trim().toUpperCase();

  if (!name || !school || !/^[0-9]{10}$/.test(phone) || !isValidCode5(password)) {
    showBanner(msgEl, "Fill all fields with a 10-digit number and 5-char alphanumeric password.", "error");
    return;
  }

  if (role === "student") {
    const studentClass = document.getElementById("editClass").value;
    allStudents = allStudents.map(s => String(s.userId || "").toUpperCase() === userId ? { ...s, name, studentClass, school, phone, password } : s);
    saveLocal(KEYS.students, allStudents);
    await postToServer({ action: "updateStudent", userId, name, studentClass, school, phone, password });
    if (currentTeacher) renderTeacherStudents();
  } else {
    const cluster = document.getElementById("editCluster").value.trim();
    const district = document.getElementById("editDistrict").value.trim();
    allTeachers = allTeachers.map(t => String(t.userId || "").toUpperCase() === userId ? { ...t, name, school, cluster, district, phone, password } : t);
    saveLocal(KEYS.teachers, allTeachers);
    await postToServer({ action: "updateTeacher", userId, name, school, cluster, district, phone, password });
  }

  if (isAdminLoggedIn) renderAdmin();
  closeEditModal();
});

// ==================== 5. BULK CSV IMPORT & PRINT LIST ====================
function downloadSampleCsv(role) {
  const content = role === "teacher"
    ? "Name,Class,Phone\nRahul Das,Class 6,9876543210\nPriya Roy,Class 7,9876501234\n"
    : "Name,School,Class,Phone,Cluster,District\nRahul Das,Demo School,Class 6,9876543210,North Cluster,Cachar\n";
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = role === "teacher" ? "sample_teacher_students.csv" : "sample_admin_students.csv";
  a.click();
  URL.revokeObjectURL(url);
}
window.downloadSampleCsv = downloadSampleCsv;

async function handleBulkImport(role) {
  const fileInput = document.getElementById(role === "teacher" ? "tchBulkCsv" : "admBulkCsv");
  const msgEl = document.getElementById(role === "teacher" ? "tchBulkMsg" : "admBulkMsg");
  const file = fileInput.files && fileInput.files[0];
  if (!file) {
    showBanner(msgEl, "Please select a .csv file first.", "error");
    return;
  }

  const text = await file.text();
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (lines.length < 2) {
    showBanner(msgEl, "CSV appears empty or missing data rows.", "error");
    return;
  }

  await syncFromServer();
  const added = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",").map(c => c.replace(/^"|"$/g, "").trim());
    if (role === "teacher" && currentTeacher) {
      const [name, studentClass, phone] = cols;
      if (!name || !studentClass || !phone) continue;
      const rec = {
        userId: uniqueUserId([...allStudents, ...allTeachers, ...added]),
        password: genCode5(),
        name, studentClass,
        school: currentTeacher.school, cluster: currentTeacher.cluster, district: currentTeacher.district,
        phone: phone.replace(/\D/g, "").slice(-10),
        addedBy: currentTeacher.userId, createdAt: formatNow()
      };
      added.push(rec);
    } else {
      const [name, school, studentClass, phone, cluster = "-", district = "-"] = cols;
      if (!name || !school || !studentClass || !phone) continue;
      const rec = {
        userId: uniqueUserId([...allStudents, ...allTeachers, ...added]),
        password: genCode5(),
        name, studentClass, school, cluster, district,
        phone: phone.replace(/\D/g, "").slice(-10),
        addedBy: "Admin", createdAt: formatNow()
      };
      added.push(rec);
    }
  }

  if (!added.length) {
    showBanner(msgEl, "No valid student rows found in CSV.", "error");
    return;
  }

  allStudents = [...added, ...allStudents];
  saveLocal(KEYS.students, allStudents);
  for (const r of added) {
    await postToServer({ action: "registerStudent", ...r });
  }
  fileInput.value = "";
  showBanner(msgEl, `Successfully imported ${added.length} student(s)!`, "success");
  if (role === "admin") populateSchoolDropdowns();
}
window.handleBulkImport = handleBulkImport;

function printStudentList(role) {
  let list = [];
  let title = "SIDHI — Student Login Credentials";
  if (role === "teacher" && currentTeacher) {
    const schoolKey = String(currentTeacher.school || "").trim().toLowerCase();
    const clsFilter = document.getElementById("tchFilterClass").value;
    list = allStudents.filter(s => String(s.school || "").trim().toLowerCase() === schoolKey);
    if (clsFilter !== "ALL") list = list.filter(s => s.studentClass === clsFilter);
    title = `${currentTeacher.school} — Student Login Slips`;
  } else {
    const schoolFilter = document.getElementById("admFilterSchool").value;
    const clsFilter = document.getElementById("admFilterClass").value;
    list = allStudents.slice();
    if (schoolFilter !== "ALL") list = list.filter(s => s.school === schoolFilter);
    if (clsFilter !== "ALL") list = list.filter(s => s.studentClass === clsFilter);
  }

  const w = window.open("", "_blank");
  if (!w) return;
  const rows = list.map((s, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${escapeHtml(s.name)}</td>
      <td>${escapeHtml(s.studentClass)}</td>
      <td>${escapeHtml(s.school)}</td>
      <td style="font-family:monospace;font-weight:700;">${escapeHtml(s.userId)}</td>
      <td style="font-family:monospace;font-weight:700;">${escapeHtml(s.password)}</td>
      <td>${escapeHtml(s.phone)}</td>
    </tr>`).join("");

  w.document.write(`<!DOCTYPE html><html><head><title>${escapeHtml(title)}</title>
    <style>body{font-family:Arial,sans-serif;padding:20px;}table{width:100%;border-collapse:collapse;font-size:13px;}th,td{border:1px solid #333;padding:6px 8px;text-align:left;}th{background:#f1f5f9;}</style>
    </head><body><h2>${escapeHtml(title)}</h2><table><thead><tr><th>#</th><th>Name</th><th>Class</th><th>School</th><th>User ID</th><th>Password</th><th>WhatsApp</th></tr></thead><tbody>${rows}</tbody></table></body></html>`);
  w.document.close();
  w.focus();
  w.print();
}
window.printStudentList = printStudentList;

// ==================== 6. ADMIN MANUAL ADD STUDENT & TEACHER ====================
document.getElementById("admAddStuForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msgEl = document.getElementById("admAddStuMsg");
  const name = document.getElementById("admNewStuName").value.trim();
  const school = document.getElementById("admNewStuSchool").value.trim();
  const studentClass = document.getElementById("admNewStuClass").value;
  const phone = document.getElementById("admNewStuPhone").value.trim();
  const cluster = document.getElementById("admNewStuCluster").value.trim() || "-";
  const district = document.getElementById("admNewStuDistrict").value.trim() || "-";
  const userId = document.getElementById("admNewStuId").value.trim().toUpperCase();
  const password = document.getElementById("admNewStuPass").value.trim().toUpperCase();

  if (!name || !school || !/^[0-9]{10}$/.test(phone) || !isValidCode5(userId) || !isValidCode5(password)) {
    showBanner(msgEl, "Fill all required fields with a 10-digit phone and 5-char alphanumeric ID/Password.", "error");
    return;
  }
  await syncFromServer();
  if ([...allStudents, ...allTeachers].some(x => String(x.userId || "").toUpperCase() === userId)) {
    showBanner(msgEl, `User ID ${userId} already exists.`, "error");
    return;
  }
  const record = { userId, password, name, studentClass, school, cluster, district, phone, addedBy: "Admin", createdAt: formatNow() };
  allStudents.unshift(record);
  saveLocal(KEYS.students, allStudents);
  await postToServer({ action: "registerStudent", ...record });
  populateSchoolDropdowns();
  showBanner(msgEl, `Added Student ${name} (${studentClass}) — ID: ${userId} | Pass: ${password}`, "success");
  document.getElementById("admAddStuForm").reset();
});

document.getElementById("admAddTchForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msgEl = document.getElementById("admAddTchMsg");
  const name = document.getElementById("admNewTchName").value.trim();
  const school = document.getElementById("admNewTchSchool").value.trim();
  const cluster = document.getElementById("admNewTchCluster").value.trim();
  const district = document.getElementById("admNewTchDistrict").value.trim();
  const phone = document.getElementById("admNewTchPhone").value.trim();
  const userId = document.getElementById("admNewTchId").value.trim().toUpperCase();
  const password = document.getElementById("admNewTchPass").value.trim().toUpperCase();

  if (!name || !school || !cluster || !district || !/^[0-9]{10}$/.test(phone) || !isValidCode5(userId) || !isValidCode5(password)) {
    showBanner(msgEl, "Fill all fields with a 10-digit phone and 5-char alphanumeric ID/Password.", "error");
    return;
  }
  await syncFromServer();
  if ([...allStudents, ...allTeachers].some(x => String(x.userId || "").toUpperCase() === userId)) {
    showBanner(msgEl, `User ID ${userId} already exists.`, "error");
    return;
  }
  const record = { userId, password, name, school, cluster, district, phone, createdAt: formatNow() };
  allTeachers.unshift(record);
  saveLocal(KEYS.teachers, allTeachers);
  await postToServer({ action: "registerTeacher", ...record });
  populateSchoolDropdowns();
  showBanner(msgEl, `Added Teacher ${name} (${school}) — ID: ${userId} | Pass: ${password}`, "success");
  document.getElementById("admAddTchForm").reset();
});

// ==================== 7. CONTACT SUPPORT FORM ====================
const cntImageInput = document.getElementById("cntImage");
const cntImagePreviewWrap = document.getElementById("cntImagePreviewWrap");
const cntImagePreview = document.getElementById("cntImagePreview");
const cntClearImgBtn = document.getElementById("cntClearImgBtn");

if (cntImageInput) {
  cntImageInput.addEventListener("change", () => {
    const file = cntImageInput.files && cntImageInput.files[0];
    if (!file) {
      selectedContactImage = null;
      cntImagePreviewWrap.classList.add("hidden");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showBanner(document.getElementById("contactMessage"), "Image size must be 5 MB or smaller.", "error");
      cntImageInput.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1280;
        let w = img.width, h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
          else { w = Math.round((w * maxDim) / h); h = maxDim; }
        }
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        const outType = file.type === "image/png" ? "image/png" : "image/jpeg";
        const compressedUrl = outType === "image/jpeg" ? canvas.toDataURL("image/jpeg", 0.78) : canvas.toDataURL("image/png");
        selectedContactImage = {
          name: (file.name || "attachment").replace(/\.[^.]+$/, "") + (outType === "image/jpeg" ? ".jpg" : ".png"),
          type: outType,
          base64: compressedUrl.split(",")[1] || ""
        };
        cntImagePreview.src = compressedUrl;
        cntImagePreviewWrap.classList.remove("hidden");
      };
      img.src = String(ev.target.result || "");
    };
    reader.readAsDataURL(file);
  });
}

if (cntClearImgBtn) {
  cntClearImgBtn.addEventListener("click", () => {
    cntImageInput.value = "";
    selectedContactImage = null;
    cntImagePreview.src = "";
    cntImagePreviewWrap.classList.add("hidden");
  });
}

document.getElementById("contactForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msgEl = document.getElementById("contactMessage");
  const submitBtn = document.getElementById("cntSubmitBtn");
  const userId = document.getElementById("cntUserId").value.trim();
  const password = document.getElementById("cntPassword").value.trim();
  const query = document.getElementById("cntQuery").value.trim();

  if (!userId || !password || !query) {
    showBanner(msgEl, "Please fill in your User ID, Password, and Query.", "error");
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "Sending...";
  try {
    await postToServer({
      action: "sendContactQuery", userId, password, query, timestamp: formatNow(),
      imageName: selectedContactImage ? selectedContactImage.name : "",
      imageType: selectedContactImage ? selectedContactImage.type : "",
      imageBase64: selectedContactImage ? selectedContactImage.base64 : ""
    });
    showBanner(msgEl, "Your query has been submitted successfully. Thank you!", "success");
    document.getElementById("contactForm").reset();
    selectedContactImage = null;
    cntImagePreview.src = "";
    cntImagePreviewWrap.classList.add("hidden");
  } catch {
    showBanner(msgEl, "Could not send your query right now. Please try again.", "error");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = I18N[currentLang].btnSendQuery || "Send Query";
  }
});
