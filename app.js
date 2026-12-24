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
let currentQIndex = 0;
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
    stuSub: "Login to read chapters, track your progress, give exams, and download certificates.",
    stuLoginTab: "Student Login", stuRegTab: "New Registration", forgotTab: "Forgot ID / Password?",
    lblUserId: "5-Digit User ID", lblPass: "5-Digit Password", btnStuLogin: "Login to Learning Dashboard",
    btnRegister: "Register & Get User ID", btnVerify: "Verify & Find ID / Password",
    stuChaptersTab: "Study Chapters", stuExamsTab: "Take Exams", stuHistoryTab: "My Results & Progress",
    btnLearnTab: "Learn (Chapters)", btnTestTab: "Test (Admin Exams)", btnMyScoresTab: "My Scores",
    btnRefresh: "Refresh", btnLogout: "Logout",
    tchHeading: "Teacher Panel", tchLoginTab: "Teacher Login", btnTchLogin: "Login to Teacher Dashboard",
    tchSummaryTab: "Progress Summary", tchStudentsTab: "My Students", tchProgressTab: "Chapter Logs",
    tchQuizTab: "Exam Logs", tchAddStuTab: "+ Add Student", btnExportCsv: "Export CSV", btnPrint: "Print",
    admHeading: "Admin Panel", btnAdmLogin: "Login as Admin",
    admBuilderTab: "Content Builder (Cloud Repo)", admChaptersTab: "Manage Chapters", admExamsTab: "Manage Exams",
    admProgressTab: "Reading Progress", admQuizTab: "Exam Results", admStudentsTab: "Students",
    admTeachersTab: "Teachers", admNoticesTab: "Notices",
    cntHeading: "Contact Support", btnSendQuery: "Send Query"
  },
  bn: {
    brandTitle: "সিদ্ধি (SIDHI)", brandSub: "প্রথম থেকে দশম শ্রেণির সমন্বিত শিক্ষামঞ্চ",
    tabStudent: "ছাত্র-ছাত্রী", tabTeacher: "শিক্ষক", tabAdmin: "অ্যাডমিন", tabContact: "যোগাযোগ",
    noticeLabel: "বিজ্ঞপ্তি", stuHeading: "ছাত্র-ছাত্রী প্যানেল",
    stuSub: "অধ্যায় পড়ুন, পরীক্ষা দিন, অগ্রগতি দেখুন এবং সার্টিফিকেট ডাউনলোড করুন।",
    stuLoginTab: "ছাত্র-ছাত্রী লগইন", stuRegTab: "নতুন নিবন্ধন", forgotTab: "আইডি / পাসওয়ার্ড ভুলে গেছেন?",
    lblUserId: "৫-অক্ষরের ইউজার আইডি", lblPass: "৫-অক্ষরের পাসওয়ার্ড", btnStuLogin: "লার্নিং ড্যাশবোর্ডে লগইন করুন",
    btnRegister: "নিবন্ধন করুন ও আইডি নিন", btnVerify: "যাচাই করুন ও আইডি/পাসওয়ার্ড দেখুন",
    stuChaptersTab: "অধ্যায় পড়ুন", stuExamsTab: "পরীক্ষা দিন", stuHistoryTab: "আমার ফলাফল ও অগ্রগতি",
    btnLearnTab: "পড়াশোনা (অধ্যায়)", btnTestTab: "পরীক্ষা (অ্যাডমিন টেস্ট)", btnMyScoresTab: "আমার নম্বর",
    btnRefresh: "রিফ্রেশ", btnLogout: "লগআউট",
    tchHeading: "শিক্ষক প্যানেল", tchLoginTab: "শিক্ষক লগইন", btnTchLogin: "শিক্ষক ড্যাশবোর্ডে লগইন করুন",
    tchSummaryTab: "অগ্রগতির সারসংক্ষেপ", tchStudentsTab: "আমার ছাত্র-ছাত্রী", tchProgressTab: "অধ্যায় লগ",
    tchQuizTab: "পরীক্ষার লগ", tchAddStuTab: "+ ছাত্র-ছাত্রী যোগ করুন", btnExportCsv: "CSV ডাউনলোড", btnPrint: "প্রিন্ট",
    admHeading: "অ্যাডমিন প্যানেল", btnAdmLogin: "অ্যাডমিন হিসেবে লগইন করুন",
    admBuilderTab: "কনটেন্ট বিল্ডার", admChaptersTab: "অধ্যায় পরিচালনা", admExamsTab: "পরীক্ষা পরিচালনা",
    admProgressTab: "পড়ার অগ্রগতি", admQuizTab: "পরীক্ষার ফলাফল", admStudentsTab: "ছাত্র-ছাত্রী",
    admTeachersTab: "শিক্ষকবৃন্দ", admNoticesTab: "বিজ্ঞপ্তিসমূহ",
    cntHeading: "সহায়তা ও যোগাযোগ", btnSendQuery: "প্রশ্ন পাঠান"
  }
};

const BN_EXTRAS = {
  stuSub: "অধ্যায় পড়ুন, অগ্রগতি দেখুন, পরীক্ষা দিন এবং সার্টিফিকেট ডাউনলোড করুন।",
  phUserId: "যেমন A7K9P", phPass: "৫-অক্ষরের পাসওয়ার্ড লিখুন",
  phFullName: "পূর্ণ নাম", phSchool: "বিদ্যালয়ের নাম", phPhone: "১০ সংখ্যার নম্বর",
  phBirthYear: "যেমন ২০১২", phSearch: "নাম বা আইডি খুঁজুন...",
  lblStuName: "ছাত্র/ছাত্রীর নাম", lblSchool: "বিদ্যালয়ের নাম", lblClass: "শ্রেণি",
  lblPhone: "হোয়াটসঅ্যাপ মোবাইল", lblPin: "জন্মসাল (৪-অঙ্কের পিন)",
  lblUsername: "ইউজারনেম *", lblPassword: "পাসওয়ার্ড *", lblQuery: "আপনার প্রশ্ন *",
  btnAddStu: "ছাত্র/ছাত্রী যোগ করুন", btnPostNotice: "বিজ্ঞপ্তি প্রকাশ করুন",
  btnImportCh: "অধ্যায় আমদানি", btnImportEx: "পরীক্ষা আমদানি", btnTemplate: "টেমপ্লেট ডাউনলোড",
  btnCertPng: "সার্টিফিকেট (PNG)", btnCertPdf: "সার্টিফিকেট (PDF)", btnBackDash: "ড্যাশবোর্ডে ফিরুন",
  resDone: "পরীক্ষা সম্পন্ন ও সিঙ্ক হয়েছে!",
  statStudents: "ছাত্র-ছাত্রী", statChapters: "অধ্যায়", statExams: "পরীক্ষা",
  statReadingLogs: "পড়ার লগ", statExamResults: "পরীক্ষার ফল",
  statChRead: "পঠিত অধ্যায়", statExamsGiven: "দেওয়া পরীক্ষা",
  cntSub: "ছাত্র বা শিক্ষক নির্বাচন করুন, আইডি ও পাসওয়ার্ড যাচাই করুন, আপনার ইমেইল দিন এবং tarachandmvschool@gmail.com-এ পাঠান।",
  cntRoleLbl: "ভূমিকা নির্বাচন করুন *", btnVerifyAccount: "অ্যাকাউন্ট যাচাই করুন",
  cntEmailLbl: "আপনার ইমেইল আইডি *", btnSendMail: "tarachandmvschool@gmail.com-এ মেইল পাঠান",
  btnChangeAcc: "অ্যাকাউন্ট পরিবর্তন",
  saveCredNote: "নিচে আপনার ইউজার আইডি ও পাসওয়ার্ড সংরক্ষণ করুন:",
  regSuccess: "নিবন্ধন সফল হয়েছে",
  tchRegSuccess: "শিক্ষক নিবন্ধন সফল হয়েছে",
  lblShortUid: "ইউজার আইডি", lblShortPass: "পাসওয়ার্ড",
  cls1: "প্রথম শ্রেণি", cls2: "দ্বিতীয় শ্রেণি", cls3: "তৃতীয় শ্রেণি", cls4: "চতুর্থ শ্রেণি",
  cls5: "পঞ্চম শ্রেণি", cls6: "ষষ্ঠ শ্রেণি", cls7: "সপ্তম শ্রেণি", cls8: "অষ্টম শ্রেণি",
  cls9: "নবম শ্রেণি", cls10: "দশম শ্রেণি", allClasses: "সব শ্রেণি",
  bulkChTitle: "এক্সেল / CSV থেকে অধ্যায় আপলোড",
  bulkExTitle: "এক্সেল / CSV থেকে পরীক্ষা ও প্রশ্ন আপলোড",
  singleExTitle: "একক HTML পরীক্ষা ফাইল আপলোড",
  autoSyncNote: "শিক্ষক ও অ্যাডমিন ড্যাশবোর্ডে স্বয়ংক্রিয়ভাবে সিঙ্ক হয়েছে।",
  btnPrev: "আগেরটি", btnNext: "পরেরটি", btnSubmitExam: "পরীক্ষা জমা দিন ও সিঙ্ক করুন", btnExit: "বের হন"
};

const TH_BN = {
  "#": "#", "Date": "তারিখ", "Subject": "বিষয়", "Exam": "পরীক্ষা", "Score": "নম্বর",
  "Status": "অবস্থা", "Class": "শ্রেণি", "Student Name": "ছাত্র/ছাত্রীর নাম",
  "User ID": "ইউজার আইডি", "Chapters Read": "পঠিত অধ্যায়", "Attempts": "চেষ্টা",
  "Avg %": "গড় %", "Latest Exam / MCQ": "সর্বশেষ পরীক্ষা", "Latest Score": "সর্বশেষ নম্বর",
  "Name": "নাম", "Password": "পাসওয়ার্ড", "WhatsApp": "হোয়াটসঅ্যাপ", "Action": "পদক্ষেপ",
  "Chapter": "অধ্যায়", "Ch": "অঃ", "Title": "শিরোনাম", "Link": "লিংক",
  "Exam Title": "পরীক্ষার শিরোনাম", "Questions": "প্রশ্ন", "School": "বিদ্যালয়",
  "Cluster": "ক্লাস্টার", "District": "জেলা", "Message": "বার্তা"
};

function translateTableHeaders(toBn) {
  document.querySelectorAll("thead th").forEach(th => {
    if (!th.dataset.enText) th.dataset.enText = th.textContent.trim();
    const enT = th.dataset.enText;
    th.textContent = toBn ? (TH_BN[enT] || enT) : enT;
  });
}

function setLanguage(l) {
  currentLang = (l === "bn") ? "bn" : "en";
  try { localStorage.setItem("sidhi_lang", currentLang); } catch {}
  document.documentElement.lang = currentLang === "bn" ? "bn" : "en";
  document.getElementById("btnLangEn").classList.toggle("active", currentLang === "en");
  document.getElementById("btnLangBn").classList.toggle("active", currentLang === "bn");
  const d = Object.assign({}, I18N.en, currentLang === "bn" ? I18N.bn : {}, currentLang === "bn" ? BN_EXTRAS : {});
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const k = el.getAttribute("data-i18n");
    if (d[k]) el.textContent = d[k];
  });
  document.querySelectorAll("[data-i18n-ph]").forEach(el => {
    const k = el.getAttribute("data-i18n-ph");
    if (d[k]) el.placeholder = d[k];
  });
  translateTableHeaders(currentLang === "bn");
  const isBn = currentLang === "bn";
  const learnTitle = document.querySelector(".choice-learn .choice-title");
  const testTitle = document.querySelector(".choice-test .choice-title");
  const learnSub = document.querySelector(".choice-learn .choice-sub");
  const testSub = document.querySelector(".choice-test .choice-sub");
  if (learnTitle) learnTitle.textContent = isBn ? "পড়াশোনা" : "Learn";
  if (testTitle) testTitle.textContent = isBn ? "পরীক্ষা" : "Test";
  if (learnSub) learnSub.textContent = isBn ? "অ্যাডমিন প্রকাশিত অধ্যায় পড়ুন" : "Read chapters published by Admin for your class";
  if (testSub) testSub.textContent = isBn ? "অ্যাডমিন নির্ধারিত পরীক্ষা দিন (নম্বর সিঙ্ক হবে)" : "Give exams set by Admin (scores sync to Teacher & Admin)";
  const warnB = document.getElementById("runWarnBanner");
  if (warnB) warnB.innerHTML = isBn
    ? "<strong>সতর্কতা:</strong> পরীক্ষার সময় স্ক্রিন মিনিমাইজ বা ট্যাব বদলাবেন না। দুইবার বের হলে সব প্রশ্ন রিসেট হবে।"
    : "<strong>Warning:</strong> Do not minimize or switch tabs during the exam. Leaving twice resets all questions.";
}

function esc(s) {
  return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function formatMathText(s) {
  let out = esc(s);
  // Support explicit <sup>...</sup> and <sub>...</sub> tags from Excel/CSV
  out = out.replace(/&lt;sup&gt;(.*?)&lt;\/sup&gt;/gi, "<sup>$1</sup>");
  out = out.replace(/&lt;sub&gt;(.*?)&lt;\/sub&gt;/gi, "<sub>$1</sub>");
  // Support caret superscripts like x^2, (a+b)^2, 10^-3, e^x
  out = out.replace(/([A-Za-z0-9\)\]]+|\))?\^([+-]?[A-Za-z0-9]+)/g, (m, base, exp) => {
    return (base || "") + "<sup>" + exp + "</sup>";
  });
  // Support underscore subscripts like H_2O, CO_2, a_n, log_10
  out = out.replace(/([A-Za-z]+)_([A-Za-z0-9]+)/g, "$1<sub>$2</sub>");
  return out;
}

function plainMathText(s) {
  const supMap = { "0":"⁰","1":"¹","2":"²","3":"³","4":"⁴","5":"⁵","6":"⁶","7":"⁷","8":"⁸","9":"⁹","+":"⁺","-":"⁻","n":"ⁿ" };
  const subMap = { "0":"₀","1":"₁","2":"₂","3":"₃","4":"₄","5":"₅","6":"₆","7":"₇","8":"₈","9":"₉","a":"ₐ","e":"ₑ","i":"ᵢ","o":"ₒ","n":"ₙ" };
  let t = String(s || "")
    .replace(/<sup>(.*?)<\/sup>/gi, (_, g) => [...g].map(ch => supMap[ch] || ("^" + ch)).join(""))
    .replace(/<sub>(.*?)<\/sub>/gi, (_, g) => [...g].map(ch => subMap[ch] || ("_" + ch)).join(""));
  t = t.replace(/\^([+-]?[A-Za-z0-9]+)/g, (_, g) => [...g].map(ch => supMap[ch] || ch).join(""));
  t = t.replace(/([A-Za-z]+)_([A-Za-z0-9]+)/g, (_, b, g) => b + [...g].map(ch => subMap[ch] || ch).join(""));
  return t;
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

function normalizeClassKey(cls) {
  const raw = String(cls || "").trim();
  if (/^class\s*\d+$/i.test(raw)) {
    return "Class " + raw.replace(/\D+/g, "");
  }
  return raw;
}

function sanitizeHttpUrl(url) {
  const u = String(url || "").trim();
  if (!u) return "";
  if (/^https?:\/\//i.test(u)) return u;
  return "https://" + u.replace(/^\/+/, "");
}

function openStudentLearn() {
  switchStudentDashTab("chapters");
}

function switchStudentDashTab(tab) {
  const hub = document.getElementById("stuChoiceHub");
  if (hub) hub.classList.toggle("hidden", tab !== "home");
  const homeV = document.getElementById("stuHomeView");
  if (homeV) homeV.classList.toggle("hidden", tab !== "home");
  document.getElementById("stuChaptersView").classList.toggle("hidden", tab !== "chapters");
  document.getElementById("stuExamsView").classList.toggle("hidden", tab !== "exams");
  document.getElementById("stuHistoryView").classList.toggle("hidden", tab !== "history");
  const btnHome = document.getElementById("btnStuHomeTab");
  if (btnHome) btnHome.classList.toggle("active", tab === "home");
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
  switchStudentDashTab("home");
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

  const myClassCh = db.chapters.filter(c => normalizeClassKey(c.studentClass) === normalizeClassKey(currentStudent.studentClass) && c.active !== "No");
  const myDoneIds = new Set(db.chapterProgress.filter(p => String(p.userId).toUpperCase() === String(currentStudent.userId).toUpperCase()).map(p => p.chapterId));
  const myExams = db.exams.filter(ex => normalizeClassKey(ex.studentClass) === normalizeClassKey(currentStudent.studentClass) && ex.active !== "No");
  const myRes = db.quizResults.filter(r => String(r.userId).toUpperCase() === String(currentStudent.userId).toUpperCase());

  document.getElementById("stuStatChRead").textContent = myDoneIds.size;
  document.getElementById("stuStatExams").textContent = myRes.length;

  const learnBanner = document.getElementById("stuLearnBanner");
  if (learnBanner) {
    const key = normalizeClassKey(currentStudent.studentClass);
    learnBanner.innerHTML = `<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
      <div>
        <strong>${esc(key)} Study Chapters (Published by Admin)</strong>
        <p class="subtitle">Only ${esc(key)} chapters and tests appear here. Click <em>Open Chapter</em> to study and <em>Mark as Read</em> when finished.</p>
      </div>
      <button type="button" class="btn btn-secondary" onclick="refreshAllAndRender('student')">Sync Latest</button>
    </div>`;
  }

  // Group Chapters -> Subjects -> Chapters -> Learning Modules (1, 2, ...) + Test Sets
  const subjMap = {};
  myClassCh.forEach(c => {
    const sKey = String(c.subject || "General").trim();
    if (!subjMap[sKey]) subjMap[sKey] = {};
    const chKey = String(c.chapterNo || "1").trim();
    if (!subjMap[sKey][chKey]) subjMap[sKey][chKey] = { chapterNo: chKey, modules: [] };
    subjMap[sKey][chKey].modules.push(c);
  });

  const examBySubjCh = {};
  myExams.forEach(ex => {
    const sKey = String(ex.subject || "General").trim();
    const chKey = String(ex.chapter || "Ch 1").replace(/^ch\s*/i, "").trim();
    if (!examBySubjCh[sKey]) examBySubjCh[sKey] = {};
    if (!examBySubjCh[sKey][chKey]) examBySubjCh[sKey][chKey] = [];
    examBySubjCh[sKey][chKey].push(ex);
  });

  const subjKeys = Object.keys(subjMap).sort((a, b) => a.localeCompare(b));
  document.getElementById("stuChaptersList").innerHTML = subjKeys.length ? `<div class="hierarchy-stack">${subjKeys.map(sKey => {
    const chObj = subjMap[sKey];
    const chKeys = Object.keys(chObj).sort((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true }));
    return `<div class="subj-block">
      <div class="subj-header"><span class="subj-title">📘 ${esc(sKey)}</span><span class="lms-badge">${chKeys.length} Chapter(s)</span></div>
      ${chKeys.map(chKey => {
        const chData = chObj[chKey];
        const chSets = (examBySubjCh[sKey] && examBySubjCh[sKey][chKey]) || [];
        const modsHtml = chData.modules.map((m, mIdx) => {
          const isDone = myDoneIds.has(m.chapterId);
          const modLabel = m.module || `Module ${mIdx + 1}`;
          const safeLink = m.contentUrl ? `<a href="${esc(sanitizeHttpUrl(m.contentUrl))}" target="_blank" rel="noopener" class="btn btn-secondary" style="padding:6px 10px;font-size:0.78rem;">Open ${esc(modLabel)}</a>` : "";
          return `<div class="mod-tile">
            <span class="lms-badge ${isDone ? 'done-badge' : ''}">${esc(modLabel)} ${isDone ? '✓' : ''}</span>
            <strong style="font-size:0.88rem;">${esc(m.title)}</strong>
            <div class="toolbar">${safeLink}
              ${isDone ? '<span class="lms-badge done-badge">Read</span>' : `<button class="btn-ok-sm" type="button" onclick="markChapterDone('${esc(m.chapterId)}','${esc(m.subject).replace(/'/g,"\\'")}','${esc(m.title).replace(/'/g,"\\'")}')">Mark Read</button>`}
            </div>
          </div>`;
        }).join("");
        const setsHtml = chSets.length ? `<div class="set-strip">${chSets.map(ex =>
          ex.externalUrl
            ? `<a href="${esc(sanitizeHttpUrl(ex.externalUrl))}" target="_blank" rel="noopener" class="btn btn-primary" style="padding:6px 11px;font-size:0.78rem;">📝 ${formatMathText(ex.title)}</a>`
            : `<button class="btn btn-primary" style="padding:6px 11px;font-size:0.78rem;" type="button" onclick="startBuiltInExam('${esc(ex.examId)}')">📝 ${formatMathText(ex.title)}</button>`
        ).join("")}</div>` : "";
        return `<div class="ch-block">
          <div class="ch-title">Chapter ${esc(chKey)}</div>
          <div class="mod-list">${modsHtml}</div>
          ${setsHtml}
        </div>`;
      }).join("")}
    </div>`;
  }).join("")}</div>` : '<p class="subtitle">No subjects or chapters published for your class yet.</p>';

  document.getElementById("stuExamsList").innerHTML = myExams.length ? myExams.map(ex => `
    <div class="lms-card">
      <span class="lms-badge">${esc(ex.subject)} • ${esc(ex.chapter)} ${ex.setName ? '• ' + esc(ex.setName) : ''}</span>
      <strong>${formatMathText(ex.title)}</strong>
      <p class="subtitle">${(ex.questions || []).length ? (ex.questions || []).length + ' Questions • ' : 'HTML/Folder Test • '}${ex.timeMin || 15} min • Pass ${ex.passPct || 40}%</p>
      ${ex.externalUrl ? `<a href="${esc(sanitizeHttpUrl(ex.externalUrl))}" target="_blank" rel="noopener" class="btn btn-primary">Open Test Page</a>` : `<button class="btn btn-primary" type="button" onclick="startBuiltInExam('${esc(ex.examId)}')">Start Exam</button>`}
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

function prepareShuffledQuestion(q) {
  const copy = Object.assign({}, q);
  const letters = ["A", "B", "C", "D"];
  if (copy.type === "TF") {
    const tfOpts = shuffle([
      { label: "T", value: "True", text: "True" },
      { label: "F", value: "False", text: "False" }
    ]);
    copy._shuffledOpts = tfOpts;
    copy._correctValue = String(copy.answer || "").trim().toLowerCase() === "true" ? "True" : "False";
  } else {
    const rawOpts = Array.isArray(copy.options) ? copy.options.slice() : [];
    const ansRaw = String(copy.answer || "").trim().toUpperCase();
    let ansIdx = letters.indexOf(ansRaw);
    if (ansIdx === -1) {
      ansIdx = rawOpts.findIndex(o => String(o || "").trim().toUpperCase() === ansRaw);
    }
    const paired = rawOpts.map((text, idx) => ({
      text,
      isCorrect: idx === ansIdx
    }));
    const shuffledPaired = shuffle(paired);
    copy._shuffledOpts = shuffledPaired.map((item, idx) => ({
      label: letters[idx] || String(idx + 1),
      value: letters[idx] || String(idx + 1),
      text: item.text,
      isCorrect: item.isCorrect
    }));
    const correctObj = copy._shuffledOpts.find(o => o.isCorrect);
    copy._correctValue = correctObj ? correctObj.value : ansRaw;
  }
  return copy;
}

function resetRunnerQuestions(fromMin) {
  const rawPool = Array.isArray(activeExam.questions) ? activeExam.questions : [];
  activeQuestions = shuffle(rawPool).map(prepareShuffledQuestion);
  userAnswers = {};
  currentQIndex = 0;
  renderCurrentMcqCard();
  if (fromMin) {
    document.getElementById("runResetAlert").classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

function stepExamQuestion(delta) {
  const next = currentQIndex + delta;
  if (next < 0 || next >= activeQuestions.length) return;
  currentQIndex = next;
  renderCurrentMcqCard();
}

function jumpToQuestion(idx) {
  if (idx < 0 || idx >= activeQuestions.length) return;
  currentQIndex = idx;
  renderCurrentMcqCard();
}

function updateAnsweredHud() {
  const total = activeQuestions.length || 0;
  const done = Object.keys(userAnswers).filter(k => userAnswers[k] !== undefined && userAnswers[k] !== "").length;
  const pill = document.getElementById("runAnsweredPill");
  const fill = document.getElementById("runProgressFill");
  if (pill) pill.textContent = `${done} / ${total} Answered`;
  if (fill) fill.style.width = total ? `${Math.round((done / total) * 100)}%` : "0%";
}

function renderCurrentMcqCard() {
  const q = activeQuestions[currentQIndex];
  if (!q) return;
  const letters = ["A", "B", "C", "D"];
  const picked = userAnswers[currentQIndex];

  const opts = Array.isArray(q._shuffledOpts) ? q._shuffledOpts : [];
  const optsHtml = opts.map((o) => {
    const sel = picked === o.value ? "selected" : "";
    const safeVal = String(o.value).replace(/'/g, "\'");
    return `<button type="button" class="mcq-opt-pill ${sel}" onclick="pickAns(${currentQIndex},'${safeVal}')"><span class="mcq-opt-key">${esc(o.label)}</span><span>${formatMathText(o.text)}</span></button>`;
  }).join("");

  const dotsHtml = activeQuestions.map((_, idx) => {
    const cls = ["q-dot-btn"];
    if (idx === currentQIndex) cls.push("current");
    else if (userAnswers[idx]) cls.push("answered");
    return `<button type="button" class="${cls.join(" ")}" onclick="jumpToQuestion(${idx})">${idx + 1}</button>`;
  }).join("");

  document.getElementById("runQArea").innerHTML = `
    <div class="mcq-hero-card">
      <div class="mcq-q-head">
        <span class="mcq-q-num">Question ${currentQIndex + 1} of ${activeQuestions.length} • ${esc(q.type || "MCQ")}</span>
        <span class="mcq-q-marks">${q.marks || 1} Mark${(q.marks || 1) > 1 ? "s" : ""}</span>
      </div>
      <div class="mcq-q-text">${formatMathText(q.question)}</div>
      ${optsHtml}
    </div>
    <div class="q-jump-strip">${dotsHtml}</div>
  `;

  const prevBtn = document.getElementById("runPrevBtn");
  const nextBtn = document.getElementById("runNextBtn");
  if (prevBtn) prevBtn.disabled = currentQIndex === 0;
  if (nextBtn) nextBtn.disabled = currentQIndex >= activeQuestions.length - 1;
  updateAnsweredHud();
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

function pickAns(idx, val) {
  userAnswers[idx] = val;
  renderCurrentMcqCard();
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
    const ca = String(q._correctValue || q.answer || "").trim().toUpperCase();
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
  ctx.fillStyle = "#111827"; ctx.font = "bold 28px Georgia, serif"; ctx.fillText(`"${plainMathText(info.quizTitle)}"`, W / 2, 460);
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
    const pcts = stuQz.map(r => {
      const m = String(r.score || "").match(/([0-9.]+)\s*\/\s*([0-9.]+)/);
      if (!m) return null;
      const den = Number(m[2]);
      return den ? (Number(m[1]) / den) * 100 : null;
    }).filter(v => v !== null);
    const avgPct = pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) + "%" : "-";
    return {
      studentClass: s.studentClass, name: s.name, userId: s.userId,
      readText: `${readSet.size}${classChTotal ? " / " + classChTotal : ""}`,
      attempts: stuQz.length,
      avgPct,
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
      <td><strong>${esc(row.avgPct)}</strong></td>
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
  ["builder", "chapters", "exams", "progress", "quiz", "students", "teachers", "notices"].forEach(k => {
    const cap = k.charAt(0).toUpperCase() + k.slice(1);
    const v = document.getElementById(`adm${cap}View`);
    const b = document.getElementById(`btnAdm${cap}Tab`);
    if (v) v.classList.toggle("hidden", k !== tab);
    if (b) b.classList.toggle("active", k === tab);
  });
}


function getSubjectsForClass(cls) {
  const key = normalizeClassKey(cls);
  const set = new Set();
  (db.chapters || []).forEach(c => {
    if (normalizeClassKey(c.studentClass) === key && c.subject) {
      const s = String(c.subject).trim();
      if (s) set.add(s);
    }
  });
  (db.exams || []).forEach(ex => {
    if (normalizeClassKey(ex.studentClass) === key && ex.subject) {
      const s = String(ex.subject).trim();
      if (s) set.add(s);
    }
  });
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

function toggleNewSubjectInput(prefix) {
  const sel = document.getElementById(prefix + "SubjectSelect");
  const inp = document.getElementById(prefix + "Subject");
  if (!sel || !inp) return;
  if (sel.value === "__NEW__") {
    inp.classList.remove("hidden");
    inp.focus();
  } else {
    inp.classList.add("hidden");
    inp.value = sel.value;
  }
}

function refreshSubjectDropdowns() {
  ["bld", "exHtml"].forEach(prefix => {
    const clsEl = document.getElementById(prefix + "Class");
    const sel = document.getElementById(prefix + "SubjectSelect");
    const inp = document.getElementById(prefix + "Subject");
    if (!clsEl || !sel || !inp) return;
    const prev = sel.value;
    const subjects = getSubjectsForClass(clsEl.value);
    const opts = subjects.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join("")
      + `<option value="__NEW__">+ Add New Subject</option>`;
    sel.innerHTML = opts;
    if (subjects.includes(prev)) {
      sel.value = prev;
    } else if (subjects.length) {
      sel.value = subjects[0];
    } else {
      sel.value = "__NEW__";
    }
    toggleNewSubjectInput(prefix);
  });
}

function getSelectedSubject(prefix) {
  const sel = document.getElementById(prefix + "SubjectSelect");
  const inp = document.getElementById(prefix + "Subject");
  if (sel && sel.value && sel.value !== "__NEW__") {
    return sel.value.trim();
  }
  return inp ? inp.value.trim() : "";
}

const GH_CFG_KEY = "sidhi_v25_gh_cfg";
function loadGhSettings() {
  try {
    const cfg = JSON.parse(localStorage.getItem(GH_CFG_KEY) || "{}");
    if (cfg.repo && document.getElementById("ghOwnerRepo")) document.getElementById("ghOwnerRepo").value = cfg.repo;
    if (cfg.branch && document.getElementById("ghBranch")) document.getElementById("ghBranch").value = cfg.branch;
    if (cfg.token && document.getElementById("ghToken")) document.getElementById("ghToken").value = cfg.token;
    if (cfg.pagesBase && document.getElementById("ghPagesBase")) document.getElementById("ghPagesBase").value = cfg.pagesBase;
  } catch {}
}
function saveGhSettings() {
  const cfg = {
    repo: (document.getElementById("ghOwnerRepo").value || "").trim(),
    branch: (document.getElementById("ghBranch").value || "main").trim(),
    token: (document.getElementById("ghToken").value || "").trim(),
    pagesBase: (document.getElementById("ghPagesBase").value || "").trim().replace(/\/+$/, "")
  };
  localStorage.setItem(GH_CFG_KEY, JSON.stringify(cfg));
  showMsg("bldMsg", "Cloud Repo settings saved locally in this browser.", "success");
  return cfg;
}
function slugify(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "item";
}
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => {
      const res = String(fr.result || "");
      const idx = res.indexOf(",");
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    fr.onerror = reject;
    fr.readAsDataURL(file);
  });
}
async function ghPutFile(repo, branch, token, path, contentB64, message) {
  const apiUrl = `https://api.github.com/repos/${repo}/contents/${path}`;
  let sha = "";
  const headRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.cloud-repo+json" }
  });
  if (headRes.ok) {
    const headJson = await headRes.json();
    if (headJson && headJson.sha) sha = headJson.sha;
  }
  const payload = { message, content: contentB64, branch };
  if (sha) payload.sha = sha;
  const putRes = await fetch(apiUrl, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.cloud-repo+json",
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });
  if (!putRes.ok) {
    const errTxt = await putRes.text();
    throw new Error(`Cloud Repo upload failed (${path}): ${errTxt.slice(0, 180)}`);
  }
}
async function publishChapterToCloudRepo() {
  const cfg = saveGhSettings();
  const cls = normalizeClassKey(document.getElementById("bldClass").value);
  const subj = getSelectedSubject("bld");
  const chNo = (document.getElementById("bldChapterNo").value || "").trim() || "1";
  const title = (document.getElementById("bldTitle").value || "").trim();
  const singleHtml = (document.getElementById("bldSingleHtml") && document.getElementById("bldSingleHtml").files[0]) || null;
  const folderFiles = Array.from((document.getElementById("bldFiles").files) || []);
  const files = singleHtml ? [singleHtml] : folderFiles;
  if (!cfg.repo || !cfg.token) {
    showMsg("bldMsg", "Enter Cloud Repo Owner/Repo and Token first.", "error"); return;
  }
  if (!subj || !title || !files.length) {
    showMsg("bldMsg", "Fill Subject, Chapter Title, and choose a single .html file or a folder.", "error"); return;
  }
  const clsSlug = "c" + cls.replace(/\D+/g, "");
  const subjSlug = slugify(subj);
  const chSlug = `ch-${slugify(chNo)}-${slugify(title).slice(0, 28)}`;
  const folderPath = `content/${clsSlug}/${subjSlug}/${chSlug}`;

  showMsg("bldMsg", `Uploading ${files.length} file(s) to ${cfg.repo}/${folderPath}...`, "success");
  try {
    let entryRel = "";
    for (const f of files) {
      const rawRel = singleHtml ? f.name : (f.webkitRelativePath || f.name).replace(/^[^/]+\//, "");
      const cleanRel = rawRel.replace(/^\/+/, "");
      if (!entryRel && /index\.html?$/i.test(cleanRel)) entryRel = cleanRel;
      if (!entryRel && /\.html?$/i.test(cleanRel)) entryRel = cleanRel;
      const b64 = await fileToBase64(f);
      await ghPutFile(cfg.repo, cfg.branch, cfg.token, `${folderPath}/${cleanRel}`, b64, `SIDHI: add ${cls} ${subj} Ch ${chNo} (${cleanRel})`);
    }
    const [owner, repoName] = cfg.repo.split("/");
    const pagesBase = cfg.pagesBase || `https://${owner}.github.io/${repoName}`;
    const contentUrl = `${pagesBase}/${folderPath}/${entryRel || "index.html"}`;
    const modName = ((document.getElementById("bldModule") || {}).value || "Module 1").trim() || "Module 1";
    const extraNotes = ((document.getElementById("bldNotes") || {}).value || "").trim();
    const chapterId = "CH" + Date.now();
    const rec = {
      action: "addChapter", chapterId,
      studentClass: cls, subject: subj, chapterNo: chNo,
      title: `${title} — ${modName}`,
      module: modName,
      contentUrl,
      notes: extraNotes || `Cloud Repo folder: ${folderPath}`,
      active: "Yes"
    };
    await postApi(rec);
    db.chapters.unshift(rec);
    renderAdminDash();
    showMsg("bldMsg", `Published! Live Student URL: ${contentUrl}`, "success");
  } catch (err) {
    showMsg("bldMsg", err && err.message ? err.message : "Upload failed.", "error");
  }
}

function renderAdminDash() {
  document.getElementById("admStatStu").textContent = db.students.length;
  document.getElementById("admStatCh").textContent = db.chapters.length;
  document.getElementById("admStatEx").textContent = db.exams.length;
  document.getElementById("admStatProg").textContent = db.chapterProgress.length;
  document.getElementById("admStatQuiz").textContent = db.quizResults.length;
  refreshSubjectDropdowns();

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
    ["Class 6", "Mathematics", "1", "Knowing Our Numbers", "", "Use Content Builder (Cloud Repo) to attach HTML"],
    ["Class 6", "Science", "1", "Food: Where Does It Come From?", "", "Use Content Builder (Cloud Repo) to attach HTML"]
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
    ["Class", "Subject", "Chapter", "ExamTitle", "Set", "TimeMin", "PassPct", "Type", "Question", "Option1", "Option2", "Option3", "Option4", "Answer", "Marks"],
    ["Class 10", "Mathematics", "Ch 1", "Class 10 Math Ch 1", "Set 1", "20", "40", "MCQ", "What is 10 + 15?", "20", "25", "30", "35", "B", "1"],
    ["Class 10", "Mathematics", "Ch 1", "Class 10 Math Ch 1", "Set 2", "20", "40", "MCQ", "What is 12 × 3?", "24", "30", "36", "42", "C", "1"],
    ["Class 10", "Mathematics", "Ch 1", "Class 10 Math Ch 1", "Set 3", "20", "40", "MCQ", "Square root of 49 is:", "5", "6", "7", "8", "C", "1"]
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), "Exams");
  XLSX.writeFile(wb, "SIDHI_Exams_MultiSet_Template.xlsx");
}

function pickField(row, names) {
  const keys = Object.keys(row || {});
  for (const name of names) {
    const target = String(name).toLowerCase().replace(/[^a-z0-9]/g, "");
    const found = keys.find(k => k.toLowerCase().replace(/[^a-z0-9]/g, "") === target);
    if (found !== undefined && String(row[found] ?? "").trim() !== "") {
      return String(row[found]).trim();
    }
  }
  return "";
}

function bulkUploadExams() {
  const f = document.getElementById("admExExcel").files[0];
  if (!f) { showMsg("admExMsg", "Select an Excel/CSV file first.", "error"); return; }
  const r = new FileReader();
  r.onload = async (e) => {
    try {
      const wb = XLSX.read(new Uint8Array(e.target.result), { type: "array" });
      const sheetName = wb.SheetNames.find(n => /exam|mcq|quiz|question/i.test(n)) || wb.SheetNames[0];
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: "" });
      const map = {};
      const chapterKeysSeen = new Set(db.chapters.map(c =>
        `${normalizeClassKey(c.studentClass).toLowerCase()}|${String(c.subject || "").toLowerCase()}|${String(c.chapterNo || c.title || "").toLowerCase()}`
      ));
      const autoChapters = [];

      rows.forEach((x, rowIdx) => {
        const qText = pickField(x, ["Question", "MCQ", "Prompt", "QuestionText"]);
        if (!qText) return;
        const cls = normalizeClassKey(pickField(x, ["Class", "StudentClass", "Grade"]) || "Class 10");
        const subj = pickField(x, ["Subject", "Sub"]) || "General";
        const ch = pickField(x, ["Chapter", "ChapterNo", "Chapter Number", "Unit"]) || "Ch 1";
        const setName = pickField(x, ["Set", "SetNo", "Group"]);
        const rawTitle = pickField(x, ["ExamTitle", "Title", "TestName", "QuizTitle"]) || `${cls} ${subj} ${ch}`;
        const fullTitle = setName && !rawTitle.toLowerCase().includes(setName.toLowerCase())
          ? `${rawTitle} (${setName})`
          : rawTitle;
        const key = `${cls}|${subj}|${ch}|${fullTitle}`;
        if (!map[key]) {
          map[key] = {
            examId: "EX" + (Date.now() + Object.keys(map).length),
            studentClass: cls,
            subject: subj,
            chapter: ch,
            title: fullTitle,
            timeMin: Number(pickField(x, ["TimeMin", "Duration", "Minutes"]) || 20),
            passPct: Number(pickField(x, ["PassPct", "PassPercent"]) || 40),
            negMarks: Number(pickField(x, ["NegMarks", "Negative"]) || 0),
            minReset: "Yes",
            questions: [],
            active: "Yes"
          };
        }
        const opts = [
          pickField(x, ["Option1", "OptionA", "A", "Opt1"]),
          pickField(x, ["Option2", "OptionB", "B", "Opt2"]),
          pickField(x, ["Option3", "OptionC", "C", "Opt3"]),
          pickField(x, ["Option4", "OptionD", "D", "Opt4"])
        ].filter(Boolean);
        const qType = (pickField(x, ["Type", "QType"]) || (opts.length ? "MCQ" : "TF")).toUpperCase();
        const ans = pickField(x, ["Answer", "Ans", "Correct", "CorrectAnswer"]) || "A";
        const marks = Number(pickField(x, ["Marks", "Mark", "Points"]) || 1);

        map[key].questions.push({
          type: qType,
          question: qText,
          options: opts,
          answer: ans,
          marks: marks
        });

        const chKey = `${cls.toLowerCase()}|${subj.toLowerCase()}|${ch.toLowerCase()}`;
        if (!chapterKeysSeen.has(chKey)) {
          chapterKeysSeen.add(chKey);
          autoChapters.push({
            chapterId: "CH" + (Date.now() + rowIdx),
            studentClass: cls,
            subject: subj,
            chapterNo: ch.replace(/^ch\s*/i, ""),
            title: `${subj} — ${ch}`,
            contentUrl: "",
            notes: "Auto-linked from uploaded MCQ bank",
            active: "Yes"
          });
        }
      });

      const items = Object.values(map);
      if (!items.length) {
        showMsg("admExMsg", "No valid MCQ questions found. Ensure your file has Question, Option1-4, and Answer columns.", "error");
        return;
      }

      if (autoChapters.length) {
        await postApi({ action: "bulkChapters", items: JSON.stringify(autoChapters) });
        db.chapters.push(...autoChapters);
      }

      await postApi({ action: "bulkExams", items: JSON.stringify(items) });
      db.exams.unshift(...items);
      renderAdminDash();
      const chNote = autoChapters.length ? ` (auto-created ${autoChapters.length} missing chapter entry)` : "";
      showMsg("admExMsg", `Uploaded ${items.length} exam set(s) successfully!${chNote}`, "success");
      document.getElementById("admExExcel").value = "";
    } catch (err) {
      showMsg("admExMsg", "Import failed: " + (err && err.message ? err.message : "Invalid file"), "error");
    }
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

let verifiedContactUser = null;

async function verifyContactAccount() {
  const role = (document.getElementById("cntRole").value || "Student").trim();
  const uid = (document.getElementById("cntUserId").value || "").trim().toUpperCase();
  const pass = (document.getElementById("cntPassword").value || "").trim().toUpperCase();
  if (!uid || !pass) {
    showMsg("contactMessage", currentLang === "bn" ? "ইউজার আইডি ও পাসওয়ার্ড দিন।" : "Enter User ID and Password.", "error");
    return;
  }
  await syncAll();
  const list = role === "Teacher" ? db.teachers : db.students;
  const found = list.find(u => String(u.userId).toUpperCase() === uid && String(u.password).toUpperCase() === pass);
  if (!found) {
    verifiedContactUser = null;
    showMsg("contactMessage", currentLang === "bn" ? "ভূমিকা, ইউজার আইডি বা পাসওয়ার্ড মেলেনি।" : "Role, User ID, or Password did not match.", "error");
    return;
  }
  verifiedContactUser = Object.assign({}, found, { role });
  document.getElementById("cntVerifyBox").classList.add("hidden");
  document.getElementById("contactForm").classList.remove("hidden");
  document.getElementById("cntVerifiedInfo").innerHTML = `
    <strong>${esc(role)} Verified</strong>
    <p class="subtitle">Name: <strong>${esc(found.name)}</strong> • ID: <span class="mono">${esc(found.userId)}</span> • School: <strong>${esc(found.school)}</strong>${found.studentClass ? " • " + esc(found.studentClass) : ""}</p>
  `;
  showMsg("contactMessage", currentLang === "bn" ? "যাচাই সফল! এবার আপনার ইমেইল আইডি ও প্রশ্ন লিখুন।" : "Verified! Now enter your Email ID and query.", "success");
}

function resetContactVerify() {
  verifiedContactUser = null;
  document.getElementById("contactForm").classList.add("hidden");
  document.getElementById("cntVerifyBox").classList.remove("hidden");
}

document.getElementById("contactForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!verifiedContactUser) {
    showMsg("contactMessage", "Please verify your account first.", "error");
    return;
  }
  const senderEmail = (document.getElementById("cntSenderEmail").value || "").trim();
  const query = (document.getElementById("cntQuery").value || "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail) || !query) {
    showMsg("contactMessage", currentLang === "bn" ? "সঠিক ইমেইল আইডি ও প্রশ্ন লিখুন।" : "Enter a valid Email ID and query.", "error");
    return;
  }
  const targetMail = "tarachandmvschool@gmail.com";
  const rec = {
    action: "sendContactQuery",
    targetEmail: targetMail,
    senderEmail,
    role: verifiedContactUser.role,
    userId: verifiedContactUser.userId,
    name: verifiedContactUser.name,
    studentClass: verifiedContactUser.studentClass || "",
    school: verifiedContactUser.school || "",
    phone: verifiedContactUser.phone || "",
    query,
    timestamp: nowStr()
  };
  await postApi(rec);
  const subject = encodeURIComponent(`SIDHI ${verifiedContactUser.role} Query - ${verifiedContactUser.name} (${verifiedContactUser.userId})`);
  const body = encodeURIComponent(
    `Role: ${verifiedContactUser.role}\nName: ${verifiedContactUser.name}\nUser ID: ${verifiedContactUser.userId}\nClass: ${verifiedContactUser.studentClass || "-"}\nSchool: ${verifiedContactUser.school || "-"}\nPhone: ${verifiedContactUser.phone || "-"}\nEmail: ${senderEmail}\nDate: ${rec.timestamp}\n\nQuery:\n${query}`
  );
  window.open(`mailto:${targetMail}?subject=${subject}&body=${body}`, "_blank", "noopener");
  showMsg("contactMessage", currentLang === "bn"
    ? `রেকর্ড সংরক্ষিত ও ${targetMail}-এ মেইল প্রস্তুত হয়েছে!`
    : `Logged and prepared mail to ${targetMail}!`, "success");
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


async function publishExamPackageToCloudRepo() {
  const cfg = (function () {
    try { return JSON.parse(localStorage.getItem(GH_CFG_KEY) || "{}"); } catch { return {}; }
  })();
  const cls = normalizeClassKey((document.getElementById("exHtmlClass") || {}).value || "Class 10");
  const subj = getSelectedSubject("exHtml") || "General";
  const ch = ((document.getElementById("exHtmlChapter") || {}).value || "").trim() || "Ch 1";
  const title = ((document.getElementById("exHtmlTitle") || {}).value || "").trim();
  const singleFile = (document.getElementById("admExHtml") && document.getElementById("admExHtml").files[0]) || null;
  const folderFiles = Array.from((document.getElementById("admExFolder") && document.getElementById("admExFolder").files) || []);
  const files = singleFile ? [singleFile] : folderFiles;

  if (!cfg.repo || !cfg.token) {
    showMsg("admExHtmlMsg", "Configure Cloud Repo Owner/Repo and Token in Content Builder (Cloud Repo) first.", "error");
    return;
  }
  if (!files.length || !title) {
    showMsg("admExHtmlMsg", "Enter Test Title and choose a single .html file or a test folder.", "error");
    return;
  }
  const clsSlug = "c" + cls.replace(/\D+/g, "");
  const subjSlug = slugify(subj);
  const pkgSlug = `${slugify(ch)}-${slugify(title).slice(0, 32)}`;
  const folderPath = `exams/${clsSlug}/${subjSlug}/${pkgSlug}`;

  showMsg("admExHtmlMsg", `Syncing ${files.length} file(s) to ${cfg.repo}/${folderPath}...`, "success");
  try {
    let entryRel = "";
    for (const f of files) {
      const rawRel = singleFile ? f.name : (f.webkitRelativePath || f.name).replace(/^[^/]+\//, "");
      const cleanRel = rawRel.replace(/^\/+/, "");
      if (!entryRel && /index\.html?$/i.test(cleanRel)) entryRel = cleanRel;
      if (!entryRel && /\.html?$/i.test(cleanRel)) entryRel = cleanRel;
      const b64 = await fileToBase64(f);
      await ghPutFile(cfg.repo, cfg.branch || "main", cfg.token, `${folderPath}/${cleanRel}`, b64, `SIDHI: sync exam ${cls} ${subj} (${cleanRel})`);
    }
    const [owner, repoName] = cfg.repo.split("/");
    const pagesBase = cfg.pagesBase || `https://${owner}.github.io/${repoName}`;
    const examUrl = `${pagesBase}/${folderPath}/${entryRel || "index.html"}`;
    const setLabel = ((document.getElementById("exHtmlSet") || {}).value || "Set 1").trim() || "Set 1";
    const fullTitle = title.toLowerCase().includes(setLabel.toLowerCase()) ? title : `${title} (${setLabel})`;
    const examRec = {
      examId: "EX" + Date.now(),
      studentClass: cls, subject: subj, chapter: ch,
      setName: setLabel,
      title: fullTitle, timeMin: 20, passPct: 40, negMarks: 0, minReset: "Yes",
      externalUrl: examUrl, questions: [], active: "Yes"
    };
    await postApi({ action: "bulkExams", items: JSON.stringify([examRec]) });
    db.exams.unshift(examRec);
    renderAdminDash();
    showMsg("admExHtmlMsg", `Synced! Live Test URL: ${examUrl}`, "success");
    if (document.getElementById("admExHtml")) document.getElementById("admExHtml").value = "";
    if (document.getElementById("admExFolder")) document.getElementById("admExFolder").value = "";
  } catch (err) {
    showMsg("admExHtmlMsg", err && err.message ? err.message : "Sync failed.", "error");
  }
}
async function publishSingleExamHtmlToCloudRepo() { return publishExamPackageToCloudRepo(); }

loadGhSettings();
try { const savedLang = localStorage.getItem("sidhi_lang"); if (savedLang) setLanguage(savedLang); } catch {}
flushPendingSync();
syncAll();
