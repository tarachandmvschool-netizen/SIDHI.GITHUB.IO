/**
 * SIDHI — Class 1-10 Three-Panel School Portal (Student / Teacher / Admin)
 * Modern Red & Black Theme • Mobile-Friendly • WhatsApp Share Ready
 */

// 1. Paste your deployed Google Apps Script Web App URL here:
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyOaO0-Tro1S_tvHVQXfCsHhmzizF8zYOIe9FxwU2vatzP09Y5UC3deBt-OmEk6PNrqVw/exec";

// 2. Master Admin Credentials (change before publishing)
const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "teacher2026";

// 3. Class 1-10 Redirect Links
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

// Local storage fallback keys (allows instant testing offline)
const KEYS = {
  students: "portal_v11_students",
  teachers: "portal_v11_teachers",
  logs: "portal_v11_logs"
};

let allStudents = [];
let allTeachers = [];
let allLogs = [];
let currentTeacher = null;
let isAdminLoggedIn = false;
let activeAdminTab = "students";

const isLive = () => GOOGLE_SCRIPT_URL.trim().startsWith("https://");

// --- Helpers ---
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
  for (let i = 0; i < 5; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

function uniqueUserId(existingList) {
  const used = new Set(existingList.map(x => String(x.userId || "").toUpperCase()));
  let id = genCode5();
  while (used.has(id)) id = genCode5();
  return id;
}

function buildWhatsappUrl(phone, msg) {
  const digits = String(phone || "").replace(/\D/g, "").slice(-10);
  return `https://wa.me/91${digits}?text=${encodeURIComponent(msg)}`;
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
      saveLocal(KEYS.students, allStudents);
      saveLocal(KEYS.teachers, allTeachers);
      saveLocal(KEYS.logs, allLogs);
      return;
    } catch { /* fallback to local */ }
  }
  allStudents = loadLocal(KEYS.students);
  allTeachers = loadLocal(KEYS.teachers);
  allLogs = loadLocal(KEYS.logs);
}

async function postToServer(payload) {
  if (!isLive()) return { ok: true, localOnly: true };
  const params = new URLSearchParams(payload);
  const bodyStr = params.toString();
  const useKeepalive = bodyStr.length < 50000;

  await fetch(GOOGLE_SCRIPT_URL, {
    method: "POST",
    mode: "no-cors",
    keepalive: useKeepalive,
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
    body: bodyStr
  });
  return { ok: true };
}

syncFromServer();

// --- Main Panel Switching ---
function switchPanel(panel) {
  document.getElementById("studentPanel").classList.toggle("hidden", panel !== "student");
  document.getElementById("teacherPanel").classList.toggle("hidden", panel !== "teacher");
  document.getElementById("adminPanel").classList.toggle("hidden", panel !== "admin");
  document.getElementById("contactPanel").classList.toggle("hidden", panel !== "contact");

  document.getElementById("btnStudentTab").classList.toggle("active", panel === "student");
  document.getElementById("btnTeacherTab").classList.toggle("active", panel === "teacher");
  document.getElementById("btnAdminTab").classList.toggle("active", panel === "admin");
  document.getElementById("btnContactTab").classList.toggle("active", panel === "contact");
}
window.switchPanel = switchPanel;

function switchStudentTab(tab) {
  document.getElementById("studentLoginView").classList.toggle("hidden", tab !== "login");
  document.getElementById("studentRegisterView").classList.toggle("hidden", tab !== "register");
  document.getElementById("btnStuLoginTab").classList.toggle("active", tab === "login");
  document.getElementById("btnStuRegTab").classList.toggle("active", tab === "register");
  document.getElementById("studentMessage").classList.add("hidden");
}
window.switchStudentTab = switchStudentTab;

function switchTeacherAuthTab(tab) {
  document.getElementById("teacherLoginView").classList.toggle("hidden", tab !== "login");
  document.getElementById("teacherRegisterView").classList.toggle("hidden", tab !== "register");
  document.getElementById("btnTchLoginTab").classList.toggle("active", tab === "login");
  document.getElementById("btnTchRegTab").classList.toggle("active", tab === "register");
  document.getElementById("teacherAuthMessage").classList.add("hidden");
}
window.switchTeacherAuthTab = switchTeacherAuthTab;

function switchTeacherDashTab(tab) {
  document.getElementById("tchAddStuView").classList.toggle("hidden", tab !== "add");
  document.getElementById("tchMyStuView").classList.toggle("hidden", tab !== "students");
  document.getElementById("tchLogsView").classList.toggle("hidden", tab !== "logs");
  document.getElementById("btnTchAddStuTab").classList.toggle("active", tab === "add");
  document.getElementById("btnTchMyStuTab").classList.toggle("active", tab === "students");
  document.getElementById("btnTchLogsTab").classList.toggle("active", tab === "logs");
  if (tab === "students") renderTeacherStudents();
  if (tab === "logs") renderTeacherLogs();
}
window.switchTeacherDashTab = switchTeacherDashTab;

function switchAdminTab(tab) {
  activeAdminTab = tab;
  document.getElementById("admStuView").classList.toggle("hidden", tab !== "students");
  document.getElementById("admTchView").classList.toggle("hidden", tab !== "teachers");
  document.getElementById("admLogsView").classList.toggle("hidden", tab !== "logs");
  document.getElementById("admAddStuView").classList.toggle("hidden", tab !== "addStudent");
  document.getElementById("admAddTchView").classList.toggle("hidden", tab !== "addTeacher");

  document.getElementById("btnAdmStuTab").classList.toggle("active", tab === "students");
  document.getElementById("btnAdmTchTab").classList.toggle("active", tab === "teachers");
  document.getElementById("btnAdmLogsTab").classList.toggle("active", tab === "logs");
  document.getElementById("btnAdmAddStuTab").classList.toggle("active", tab === "addStudent");
  document.getElementById("btnAdmAddTchTab").classList.toggle("active", tab === "addTeacher");

  const searchBar = document.getElementById("admSearchInput").parentElement;
  if (searchBar) searchBar.classList.toggle("hidden", tab === "addStudent" || tab === "addTeacher");

  if (tab === "students" || tab === "teachers" || tab === "logs") renderAdmin();
}
window.switchAdminTab = switchAdminTab;

// ==================== 1. STUDENT REGISTER & LOGIN ====================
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

  const manualId = document.getElementById("tchNewStuId").value.trim().toUpperCase();
  const manualPass = document.getElementById("tchNewStuPass").value.trim().toUpperCase();

  if (manualId && !isValidCode5(manualId)) {
    showBanner(msgEl, "Manual User ID must be exactly 5 alphanumeric characters (A-Z, 0-9).", "error");
    return;
  }
  if (manualPass && !isValidCode5(manualPass)) {
    showBanner(msgEl, "Manual Password must be exactly 5 alphanumeric characters (A-Z, 0-9).", "error");
    return;
  }

  await syncFromServer();
  if (manualId && [...allStudents, ...allTeachers].some(x => String(x.userId || "").toUpperCase() === manualId)) {
    showBanner(msgEl, `User ID ${manualId} is already in use. Choose another 5-character ID.`, "error");
    return;
  }
  const userId = manualId || uniqueUserId([...allStudents, ...allTeachers]);
  const password = manualPass || genCode5();
  const createdAt = formatNow();

  const record = { userId, password, name, studentClass, school, phone, addedBy: "Self", createdAt };
  allStudents.unshift(record);
  saveLocal(KEYS.students, allStudents);

  await postToServer({ action: "registerStudent", ...record });

  document.getElementById("stuOutId").textContent = userId;
  document.getElementById("stuOutPass").textContent = password;
  const waText = `SIDHI Student Login\nName: ${name}\nClass: ${studentClass}\nSchool: ${school}\nUser ID: ${userId}\nPassword: ${password}\nPortal: ${window.location.href}`;
  document.getElementById("stuWhatsappBtn").href = buildWhatsappUrl(phone, waText);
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
  const stu = allStudents.find(
    s => String(s.userId || "").toUpperCase() === id && String(s.password || "").toUpperCase() === pass
  );

  if (!stu) {
    showBanner(msgEl, "Invalid User ID or Password.", "error");
    return;
  }

  const logEntry = {
    timestamp: formatNow(),
    role: "Student",
    userId: stu.userId,
    name: stu.name,
    studentClass: stu.studentClass,
    school: stu.school,
    cluster: stu.cluster || "-",
    district: stu.district || "-"
  };
  allLogs.unshift(logEntry);
  saveLocal(KEYS.logs, allLogs);
  await postToServer({ action: "logAccess", ...logEntry });

  showBanner(msgEl, `Welcome, ${stu.name}! Opening ${stu.studentClass}...`, "success");
  const url = CLASS_REDIRECT_URLS[stu.studentClass];
  if (url) setTimeout(() => { window.location.href = url; }, 450);
});

// ==================== 2. TEACHER REGISTER, LOGIN & DASHBOARD ====================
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

  const manualId = document.getElementById("tchNewStuId").value.trim().toUpperCase();
  const manualPass = document.getElementById("tchNewStuPass").value.trim().toUpperCase();

  if (manualId && !isValidCode5(manualId)) {
    showBanner(msgEl, "Manual User ID must be exactly 5 alphanumeric characters (A-Z, 0-9).", "error");
    return;
  }
  if (manualPass && !isValidCode5(manualPass)) {
    showBanner(msgEl, "Manual Password must be exactly 5 alphanumeric characters (A-Z, 0-9).", "error");
    return;
  }

  await syncFromServer();
  if (manualId && [...allStudents, ...allTeachers].some(x => String(x.userId || "").toUpperCase() === manualId)) {
    showBanner(msgEl, `User ID ${manualId} is already in use. Choose another 5-character ID.`, "error");
    return;
  }
  const userId = manualId || uniqueUserId([...allStudents, ...allTeachers]);
  const password = manualPass || genCode5();
  const createdAt = formatNow();

  const record = { userId, password, name, school, cluster, district, phone, createdAt };
  allTeachers.unshift(record);
  saveLocal(KEYS.teachers, allTeachers);

  await postToServer({ action: "registerTeacher", ...record });

  document.getElementById("tchOutId").textContent = userId;
  document.getElementById("tchOutPass").textContent = password;
  const waText = `SIDHI Teacher Login\nName: ${name}\nSchool: ${school}\nCluster: ${cluster}\nDistrict: ${district}\nUser ID: ${userId}\nPassword: ${password}\nPortal: ${window.location.href}`;
  document.getElementById("tchWhatsappBtn").href = buildWhatsappUrl(phone, waText);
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
  const tch = allTeachers.find(
    t => String(t.userId || "").toUpperCase() === id && String(t.password || "").toUpperCase() === pass
  );

  if (!tch) {
    showBanner(msgEl, "Invalid Teacher User ID or Password.", "error");
    return;
  }

  currentTeacher = tch;
  const logEntry = {
    timestamp: formatNow(),
    role: "Teacher",
    userId: tch.userId,
    name: tch.name,
    studentClass: "-",
    school: tch.school,
    cluster: tch.cluster,
    district: tch.district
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

document.getElementById("tchLogoutBtn").addEventListener("click", () => {
  currentTeacher = null;
  document.getElementById("teacherDashboardView").classList.add("hidden");
  document.getElementById("teacherAuthView").classList.remove("hidden");
});

document.getElementById("tchRefreshBtn").addEventListener("click", async () => {
  await syncFromServer();
  renderTeacherStudents();
  renderTeacherLogs();
});

// Teacher adds student under their own School
document.getElementById("tchAddStuForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentTeacher) return;
  const msgEl = document.getElementById("tchDashMsg");
  const name = document.getElementById("tchNewStuName").value.trim();
  const studentClass = document.getElementById("tchNewStuClass").value;
  const phone = document.getElementById("tchNewStuPhone").value.trim();

  if (!name || !/^[0-9]{10}$/.test(phone)) {
    showBanner(msgEl, "Enter student name and a valid 10-digit WhatsApp number.", "error");
    return;
  }

  const manualId = document.getElementById("tchNewStuId").value.trim().toUpperCase();
  const manualPass = document.getElementById("tchNewStuPass").value.trim().toUpperCase();

  if (manualId && !isValidCode5(manualId)) {
    showBanner(msgEl, "Manual User ID must be exactly 5 alphanumeric characters (A-Z, 0-9).", "error");
    return;
  }
  if (manualPass && !isValidCode5(manualPass)) {
    showBanner(msgEl, "Manual Password must be exactly 5 alphanumeric characters (A-Z, 0-9).", "error");
    return;
  }

  await syncFromServer();
  if (manualId && [...allStudents, ...allTeachers].some(x => String(x.userId || "").toUpperCase() === manualId)) {
    showBanner(msgEl, `User ID ${manualId} is already in use. Choose another 5-character ID.`, "error");
    return;
  }
  const userId = manualId || uniqueUserId([...allStudents, ...allTeachers]);
  const password = manualPass || genCode5();
  const record = {
    userId, password, name, studentClass,
    school: currentTeacher.school,
    cluster: currentTeacher.cluster,
    district: currentTeacher.district,
    phone,
    addedBy: currentTeacher.userId,
    createdAt: formatNow()
  };

  allStudents.unshift(record);
  saveLocal(KEYS.students, allStudents);
  await postToServer({ action: "registerStudent", ...record });

  document.getElementById("tchNewOutId").textContent = userId;
  document.getElementById("tchNewOutPass").textContent = password;
  const waText = `Hello ${name}, your ${studentClass} login details for ${currentTeacher.school}:\nUser ID: ${userId}\nPassword: ${password}\nOpen Portal: ${window.location.href}`;
  document.getElementById("tchNewWhatsappBtn").href = buildWhatsappUrl(phone, waText);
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
  if (q) {
    list = list.filter(s =>
      (s.name || "").toLowerCase().includes(q) ||
      (s.userId || "").toLowerCase().includes(q) ||
      (s.phone || "").includes(q)
    );
  }

  const tbody = document.getElementById("tchStuBody");
  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-cell">No students found for your school.</td></tr>';
    return;
  }

  tbody.innerHTML = list.map((s, i) => {
    const waText = `Hello ${s.name}, your ${s.studentClass} login:\nUser ID: ${s.userId}\nPassword: ${s.password}\nPortal: ${window.location.href}`;
    const safeId = escapeHtml(s.userId).replace(/'/g, "\\'");
    const safeName = escapeHtml(s.name).replace(/'/g, "\\'");
    return `
      <tr>
        <td>${i + 1}</td>
        <td>${escapeHtml(s.studentClass)}</td>
        <td><strong>${escapeHtml(s.name)}</strong></td>
        <td class="mono">${escapeHtml(s.userId)}</td>
        <td class="mono">${escapeHtml(s.password)}</td>
        <td>${escapeHtml(s.phone)}</td>
        <td><a class="btn-wa-sm" href="${buildWhatsappUrl(s.phone, waText)}" target="_blank" rel="noopener">WhatsApp</a></td>
        <td><button type="button" class="btn-del-sm" onclick="deleteStudent('${safeId}', '${safeName}')">Delete</button></td>
      </tr>`;
  }).join("");
}

function renderTeacherLogs() {
  if (!currentTeacher) return;
  const schoolKey = String(currentTeacher.school || "").trim().toLowerCase();
  const q = document.getElementById("tchSearchLogs").value.trim().toLowerCase();

  let list = allLogs.filter(l =>
    l.role === "Student" && String(l.school || "").trim().toLowerCase() === schoolKey
  );
  document.getElementById("tchStatLogs").textContent = list.length;

  if (q) {
    list = list.filter(l =>
      (l.name || "").toLowerCase().includes(q) ||
      (l.studentClass || "").toLowerCase().includes(q) ||
      (l.timestamp || "").toLowerCase().includes(q)
    );
  }

  const tbody = document.getElementById("tchLogsBody");
  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-cell">No student activity yet.</td></tr>';
    return;
  }

  tbody.innerHTML = list.map((l, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${escapeHtml(l.timestamp)}</td>
      <td class="mono">${escapeHtml(l.userId)}</td>
      <td><strong>${escapeHtml(l.name)}</strong></td>
      <td>${escapeHtml(l.studentClass)}</td>
    </tr>`).join("");
}

document.getElementById("tchFilterClass").addEventListener("change", renderTeacherStudents);
document.getElementById("tchSearchStu").addEventListener("input", renderTeacherStudents);
document.getElementById("tchSearchLogs").addEventListener("input", renderTeacherLogs);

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
  renderAdmin();
});

document.getElementById("admSearchInput").addEventListener("input", renderAdmin);

function renderAdmin() {
  if (!isAdminLoggedIn) return;
  document.getElementById("admStatStu").textContent = allStudents.length;
  document.getElementById("admStatTch").textContent = allTeachers.length;
  document.getElementById("admStatLogs").textContent = allLogs.length;

  const q = document.getElementById("admSearchInput").value.trim().toLowerCase();

  if (activeAdminTab === "students") {
    let list = allStudents.slice();
    if (q) {
      list = list.filter(s =>
        JSON.stringify(s).toLowerCase().includes(q)
      );
    }
    const tbody = document.getElementById("admStuBody");
    tbody.innerHTML = list.length ? list.map((s, i) => `
      <tr>
        <td>${i + 1}</td>
        <td class="mono">${escapeHtml(s.userId)}</td>
        <td class="mono">${escapeHtml(s.password)}</td>
        <td><strong>${escapeHtml(s.name)}</strong></td>
        <td>${escapeHtml(s.studentClass)}</td>
        <td>${escapeHtml(s.school)}</td>
        <td>${escapeHtml(s.phone)}</td>
        <td>${escapeHtml(s.addedBy || "Self")}</td>
        <td><button type="button" class="btn-del-sm" onclick="deleteStudent('${escapeHtml(s.userId).replace(/'/g, "\\'")}', '${escapeHtml(s.name).replace(/'/g, "\\'")}')">Delete</button></td>
      </tr>`).join("") : '<tr><td colspan="9" class="empty-cell">No students found.</td></tr>';
  } else if (activeAdminTab === "teachers") {
    let list = allTeachers.slice();
    if (q) {
      list = list.filter(t => JSON.stringify(t).toLowerCase().includes(q));
    }
    const tbody = document.getElementById("admTchBody");
    tbody.innerHTML = list.length ? list.map((t, i) => `
      <tr>
        <td>${i + 1}</td>
        <td class="mono">${escapeHtml(t.userId)}</td>
        <td class="mono">${escapeHtml(t.password)}</td>
        <td><strong>${escapeHtml(t.name)}</strong></td>
        <td>${escapeHtml(t.school)}</td>
        <td>${escapeHtml(t.cluster)}</td>
        <td>${escapeHtml(t.district)}</td>
        <td>${escapeHtml(t.phone)}</td>
        <td><button type="button" class="btn-del-sm" onclick="deleteTeacher('${escapeHtml(t.userId).replace(/'/g, "\\'")}', '${escapeHtml(t.name).replace(/'/g, "\\'")}')">Delete</button></td>
      </tr>`).join("") : '<tr><td colspan="9" class="empty-cell">No teachers found.</td></tr>';
  } else {
    let list = allLogs.slice();
    if (q) {
      list = list.filter(l => JSON.stringify(l).toLowerCase().includes(q));
    }
    const tbody = document.getElementById("admLogsBody");
    tbody.innerHTML = list.length ? list.map((l, i) => `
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
  }
}

document.getElementById("admExportBtn").addEventListener("click", () => {
  let headers, rows, filename;
  if (activeAdminTab === "students") {
    headers = ["UserID", "Password", "Name", "Class", "School", "WhatsApp", "AddedBy", "CreatedAt"];
    rows = allStudents.map(s => [s.userId, s.password, s.name, s.studentClass, s.school, s.phone, s.addedBy, s.createdAt]);
    filename = "all_students.csv";
  } else if (activeAdminTab === "teachers") {
    headers = ["UserID", "Password", "Name", "School", "Cluster", "District", "WhatsApp", "CreatedAt"];
    rows = allTeachers.map(t => [t.userId, t.password, t.name, t.school, t.cluster, t.district, t.phone, t.createdAt]);
    filename = "all_teachers.csv";
  } else {
    headers = ["DateTime", "Role", "UserID", "Name", "Class", "School", "Cluster", "District"];
    rows = allLogs.map(l => [l.timestamp, l.role, l.userId, l.name, l.studentClass, l.school, l.cluster, l.district]);
    filename = "all_access_logs.csv";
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


// ==================== 4. CONTACT SUPPORT FORM ====================
let selectedContactImage = null;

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
      selectedContactImage = null;
      cntImagePreviewWrap.classList.add("hidden");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const rawDataUrl = String(ev.target.result || "");
      const img = new Image();
      img.onload = () => {
        const maxDim = 1280;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w >= h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);

        const outType = file.type === "image/png" ? "image/png" : "image/jpeg";
        const compressedUrl = outType === "image/jpeg"
          ? canvas.toDataURL("image/jpeg", 0.78)
          : canvas.toDataURL("image/png");
        const base64 = compressedUrl.split(",")[1] || "";
        const cleanName = (file.name || "attachment").replace(/\.[^.]+$/, "") + (outType === "image/jpeg" ? ".jpg" : ".png");

        selectedContactImage = {
          name: cleanName,
          type: outType,
          base64: base64
        };
        cntImagePreview.src = compressedUrl;
        cntImagePreviewWrap.classList.remove("hidden");
      };
      img.src = rawDataUrl;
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

const contactForm = document.getElementById("contactForm");
if (contactForm) {
  contactForm.addEventListener("submit", async (e) => {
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

    const payload = {
      action: "sendContactQuery",
      userId,
      password,
      query,
      timestamp: formatNow(),
      imageName: selectedContactImage ? selectedContactImage.name : "",
      imageType: selectedContactImage ? selectedContactImage.type : "",
      imageBase64: selectedContactImage ? selectedContactImage.base64 : ""
    };

    try {
      await postToServer(payload);
      if (!isLive()) {
        showBanner(msgEl, "Saved locally. Connect your deployed Apps Script URL in app.js to send emails.", "error");
      } else {
        showBanner(msgEl, "Your query has been submitted. If you do not see it in your inbox, check Spam or redeploy Apps Script with MailApp permission.", "success");
      }
      contactForm.reset();
      selectedContactImage = null;
      cntImagePreview.src = "";
      cntImagePreviewWrap.classList.add("hidden");
    } catch {
      showBanner(msgEl, "Could not send your query right now. Please try again.", "error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Send Query";
    }
  });
}


// ==================== 5. DELETE & MANUAL ADD (TEACHER / ADMIN) ====================
async function deleteStudent(userId, name) {
  if (!confirm(`Delete student "${name}" (ID: ${userId})? This cannot be undone.`)) return;
  const uid = String(userId || "").toUpperCase();
  allStudents = allStudents.filter(s => String(s.userId || "").toUpperCase() !== uid);
  saveLocal(KEYS.students, allStudents);
  await postToServer({ action: "deleteStudent", userId: uid });
  if (currentTeacher) renderTeacherStudents();
  if (isAdminLoggedIn) renderAdmin();
}
window.deleteStudent = deleteStudent;

async function deleteTeacher(userId, name) {
  if (!confirm(`Delete teacher "${name}" (ID: ${userId})? This cannot be undone.`)) return;
  const uid = String(userId || "").toUpperCase();
  allTeachers = allTeachers.filter(t => String(t.userId || "").toUpperCase() !== uid);
  saveLocal(KEYS.teachers, allTeachers);
  await postToServer({ action: "deleteTeacher", userId: uid });
  if (isAdminLoggedIn) renderAdmin();
}
window.deleteTeacher = deleteTeacher;

// Admin Add Student Manually (5-Char Alphanumeric ID & Password)
const admAddStuForm = document.getElementById("admAddStuForm");
if (admAddStuForm) {
  admAddStuForm.addEventListener("submit", async (e) => {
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

    if (!name || !school || !/^[0-9]{10}$/.test(phone)) {
      showBanner(msgEl, "Please fill Name, School, and a valid 10-digit WhatsApp number.", "error");
      return;
    }
    if (!isValidCode5(userId) || !isValidCode5(password)) {
      showBanner(msgEl, "User ID and Password must each be exactly 5 alphanumeric characters (A-Z, 0-9).", "error");
      return;
    }

    await syncFromServer();
    if ([...allStudents, ...allTeachers].some(x => String(x.userId || "").toUpperCase() === userId)) {
      showBanner(msgEl, `User ID ${userId} already exists. Choose a different 5-character ID.`, "error");
      return;
    }

    const record = {
      userId, password, name, studentClass, school,
      cluster, district, phone, addedBy: "Admin", createdAt: formatNow()
    };
    allStudents.unshift(record);
    saveLocal(KEYS.students, allStudents);
    await postToServer({ action: "registerStudent", ...record });

    showBanner(msgEl, `Added Student ${name} (${studentClass}) — User ID: ${userId} | Password: ${password}`, "success");
    admAddStuForm.reset();
    document.getElementById("admStatStu").textContent = allStudents.length;
  });
}

// Admin Add Teacher Manually (5-Char Alphanumeric ID & Password)
const admAddTchForm = document.getElementById("admAddTchForm");
if (admAddTchForm) {
  admAddTchForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msgEl = document.getElementById("admAddTchMsg");
    const name = document.getElementById("admNewTchName").value.trim();
    const school = document.getElementById("admNewTchSchool").value.trim();
    const cluster = document.getElementById("admNewTchCluster").value.trim();
    const district = document.getElementById("admNewTchDistrict").value.trim();
    const phone = document.getElementById("admNewTchPhone").value.trim();
    const userId = document.getElementById("admNewTchId").value.trim().toUpperCase();
    const password = document.getElementById("admNewTchPass").value.trim().toUpperCase();

    if (!name || !school || !cluster || !district || !/^[0-9]{10}$/.test(phone)) {
      showBanner(msgEl, "Please fill all fields with a valid 10-digit WhatsApp number.", "error");
      return;
    }
    if (!isValidCode5(userId) || !isValidCode5(password)) {
      showBanner(msgEl, "User ID and Password must each be exactly 5 alphanumeric characters (A-Z, 0-9).", "error");
      return;
    }

    await syncFromServer();
    if ([...allStudents, ...allTeachers].some(x => String(x.userId || "").toUpperCase() === userId)) {
      showBanner(msgEl, `User ID ${userId} already exists. Choose a different 5-character ID.`, "error");
      return;
    }

    const record = {
      userId, password, name, school, cluster, district, phone, createdAt: formatNow()
    };
    allTeachers.unshift(record);
    saveLocal(KEYS.teachers, allTeachers);
    await postToServer({ action: "registerTeacher", ...record });

    showBanner(msgEl, `Added Teacher ${name} (${school}) — User ID: ${userId} | Password: ${password}`, "success");
    admAddTchForm.reset();
    document.getElementById("admStatTch").textContent = allTeachers.length;
  });
}
