/* ============================================================
   SIDHI v41 — Unified Class 1–10 Learning & Exam Portal
   Fixes: full EN/BN i18n, school-name normalisation, text-safe
   scores, chapter key alignment, answer-key preservation,
   safe inline escaping, deadline timer, offline queue, demo mode,
   verified writes, change-aware polling, accessible UI.
   ============================================================ */

const DEFAULT_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyOaO0-Tro1S_tvHVQXfCsHhmzizF8zYOIe9FxwU2vatzP09Y5UC3deBt-OmEk6PNrqVw/exec";
// Support destination used only in contact delivery; never displayed on Student/Teacher/Contact screens.
const DEFAULT_SUPPORT_EMAIL = "tarachandmvschool@gmail.com";
const SETTINGS_KEY = "sidhi_v41_settings";
const PENDING_SYNC_KEY = "sidhi_v41_pending_sync";
const GH_CFG_KEY = "sidhi_v25_gh_cfg"; // keeps repo settings from v40
const DEMO_DB_KEY = "sidhi_v41_demo_db";
const LANG_KEY = "sidhi_lang";

const SETTINGS = loadSettings();
let GOOGLE_SCRIPT_URL = SETTINGS.scriptUrl || DEFAULT_SCRIPT_URL;
let demoMode = SETTINGS.demoMode === "on";
let backendOk = false;
let currentLang = "en";
let showCredentials = false;

let db = emptyDb();
let lastDbSignature = "";
let renderPending = false;

let currentStudent = null;
let stuNav = { view: "subjects", subject: "", chapterNo: "", mode: "learn" };
let currentTeacher = null;
let tchNav = { view: "classes", cls: "", subject: "", mode: "progress" };
let admNav = { view: "classes", cls: "", subject: "", mode: "learn" };
let admCustomClasses = [];
let isAdmin = false;
let verifiedContactUser = null;

// Exam runner state
let activeExam = null;
let activeQuestions = [];
let userAnswers = {};
let examTimerInt = null;
let examDeadline = 0;
let examRunning = false;
let examLeaveCount = 0;
let currentQIndex = 0;
let submittingExam = false;

// Admin subject explorer + Cloud Repo session token
let mgrSelectedSubject = "";
let liveSubjectsByClass = {};
let sessionGhToken = "";

/* ==================== I18N (IDENTICAL KEY SETS) ==================== */
const I18N = {
  en: {
    brandTitle: "SIDHI", brandSub: "Unified Class 1–10 Learning & Exam Portal",
    bannerNotice: "NOTICE",

    // Complete Bengali coverage — remaining UI strings
    footerBrand: "SIDHI · Unified School Learning & Exam Portal",
    lblWelcome: "Welcome", tchDashHeading: "Teacher Dashboard", admDashHeading: "Master Admin LMS",
    mgrNoSubjectSel: "Select or add a subject",
    lblChPrefix: "Ch",
    mgrSubjectMeta: "Chapters saved under this subject appear below.",
    msgMgrAddSubjectHint: "Add a subject above to start adding chapters.",
    lblAddNewSubjectOpt: "+ Add New Subject", lblLesson: "Lesson", selClass: "-- Select Class --",
    syncConnecting: "Connecting…",
    btnActive: "Active", btnHidden: "Hidden", btnDelete: "Delete",
    msgNoChaptersYet: "No chapters yet.", msgNoExamsYet: "No exams yet.", msgNoTeachers: "No teachers.",
    msgSelectExcelFirst: "Select an Excel/CSV file first.",
    msgNoValidChapterRows: "No valid chapter rows found.",
    msgUploadedChapters: "Uploaded {n} chapter(s) successfully!",
    msgImportFailed: "Import failed:",
    msgNoValidMcq: "No valid MCQ questions found. Ensure your file has Question, Option1-4, and Answer columns.",
    msgUploadedExams: "Uploaded {n} exam set(s) successfully!",
    msgAutoChapters: " (auto-created {n} missing chapter entries)",
    msgMgrSelectSubjectFirst: "Select or add a subject first.",
    msgMgrEnterSubject: "Enter a subject name first.",
    msgMgrSubjectSaved: "Subject \"{s}\" saved under {c}.",
    msgMgrNoSubjects: "No subjects yet for {c}. Add one above.",
    msgMgrNoSubSel: "{c} — No Subject Selected",
    msgMgrNoChaptersSaved: "No chapters saved under this subject yet. Add a chapter name above.",
    msgMgrEnterChName: "Enter a chapter name.",
    msgMgrChSaved: "Saved chapter \"{s}\" under {c} → {sub}.",
    lblModule1: "Module 1", lblChapterNameOnly: "Chapter name only", lblQs: "Qs",
    msgBldFill: "Fill Subject, Chapter Title, and choose a single .html file or a folder.",
    msgBldUploading: "Uploading {n} file(s) to {p}...",
    msgBldPublished: "Published! Live Student URL: {u}",
    msgUploadFailed: "Upload failed.",
    msgExCfgFirst: "Configure Cloud Repo Owner/Repo and Token in Content Builder first.",
    msgExFill: "Enter Test Title and choose a single .html file or a test folder.",
    msgExSyncing: "Syncing {n} file(s) to {p}...",
    msgExSynced: "Synced! Live Test URL: {u}",
    msgSyncFailed: "Sync failed.",
    lblQuestionOf: "Question {a} of {b}",
    lblVerifiedInfo: "Verified ✓", lblInfoName: "Name:", lblInfoId: "ID:", lblInfoSchool: "School:",
    lblConfirmBtn: "Confirm?",
    continueTitle: "Continue Learning", continueNone: "Your next chapter is ready", btnResume: "Resume",
    lblAchievements: "Achievements", achFirstChapter: "First Chapter ✓", achFiveChapters: "5 Chapters",
    achFirstExam: "First Exam", achPerfect: "100% Score",
    lblActivity: "Recent Activity", lblNoActivity: "No activity yet.", lblPending: "Pending retries",
    syncLastAt: "Last synced", noticeExam: "Exam", noticeResult: "Result", noticeGeneral: "Notice",
    lblYourProgress: "Your Progress",
    phNewClass: "e.g. Class 11", phRepo: "e.g. owner/repository", phToken: "Paste your access token",
    phPagesBase: "https://portal.example.edu/content", phChTitleShort: "e.g. Real Numbers",
    phModule1: "e.g. Module 1", phChTest: "e.g. Ch 1 Test", phSet1: "e.g. Set 1",
    phScriptUrl: "https://script.google.com/macros/s/.../exec", phAdminOnly: "only visible to Admin",
    phEmailExample: "name@example.com", phCh1Mcq: "e.g. Chapter 1 MCQ Test", phCh1Short: "e.g. 1",

    tabStudent: "Student", tabTeacher: "Teacher", tabAdmin: "Admin", tabContact: "Contact",
    noticeLabel: "NOTICE", tabHome: "Home", btnClose: "Close",
    stuHeading: "Student Panel",
    stuSub: "Log in to read chapters, track your progress, take exams and download certificates.",
    stuLoginTab: "Student Login", stuRegTab: "New Registration", forgotTab: "Forgot ID / Password?",
    lblUserId: "5-Character User ID", phUserId: "Enter your 5-character User ID",
    lblPass: "5-Character Password", phPass: "Enter 5-character password",
    btnStuLogin: "Login to Learning Dashboard",
    lblStuName: "Student Name", phFullName: "Full name",
    lblSchool: "School Name", phSchool: "School name",
    lblClass: "Class", lblPhone: "WhatsApp Mobile", phPhone: "10-digit number",
    lblPin: "Birth Year (4-Digit Security PIN)", lblPinShort: "Birth Year (4-Digit PIN)",
    phBirthYear: "e.g. 2012", btnRegister: "Register & Get User ID",
    regSuccess: "Registration Successful", saveCredNote: "Save your User ID & Password below:",
    lblShortUid: "User ID", lblShortPass: "Password",
    lblRegMobile: "Registered 10-Digit Mobile", phRegMobile: "10-digit mobile number",
    btnVerify: "Verify & Find ID / Password",
    statChRead: "Chapters Read", statChTotal: "Published Chapters",
    statExamsGiven: "Exams Given", statAvgScore: "Average Score",
    btnRefresh: "Refresh", btnLogout: "Logout", btnSync: "Sync Now",
    choiceLearnTitle: "Learn", choiceLearnSub: "Read chapters published by Admin for your class",
    choiceTestTitle: "Test", choiceTestSub: "Take exams set by Admin — scores sync to Teacher & Admin",
    btnLearnTab: "Learn (Chapters)", btnTestTab: "Test (Admin Exams)", btnMyScoresTab: "My Scores",
    btnExit: "Exit", btnPrev: "Previous", btnNext: "Next", btnSubmitExam: "Submit Exam & Sync",
    shortcutHint: "Tip: press 1–4 to choose an option, ← / → to move between questions.",
    resDone: "Exam Completed & Synced!",
    autoSyncNote: "Automatically synced to your Teacher & Admin dashboards.",
    btnCertPng: "Save Certificate (PNG)", btnCertPdf: "Save Certificate (PDF)",
    btnBackDash: "Back to My Dashboard",
    tchHeading: "Teacher Panel",
    tchSub: "Monitor your school students' chapter reading progress and live exam marks automatically.",
    tchLoginTab: "Teacher Login", tchRegTab: "New Registration",
    btnTchLogin: "Login to Teacher Dashboard",
    lblTchName: "Teacher Name", lblCluster: "Cluster", lblDistrict: "District",
    phTchBirthYear: "e.g. 1990", btnTchRegister: "Register & Get ID",
    tchRegSuccess: "Teacher Registered",
    statStudents: "Students", statChapters: "Chapters", statExams: "Exams",
    statReadingLogs: "Reading Logs", statExamResults: "Exam Results",
    tchSummaryTab: "Progress Summary", tchStudentsTab: "My Students",
    tchProgressTab: "Chapter Logs", tchQuizTab: "Exam Logs", tchAddStuTab: "+ Add Student",
    allClasses: "All Classes", phSearch: "Search Name or User ID...",
    btnExportCsv: "Export CSV", btnPrint: "Print",
    credPrivacyNote: "Credentials are hidden by default. Reveal only when sharing with students.",
    btnShowCreds: "Show Credentials", btnHideCreds: "Hide Credentials",
    btnAddStu: "Add Student",
    admHeading: "Admin Panel",
    admSub: "Manage students, teachers, chapter content, exam bank and monitor all progress.",
    lblUsername: "Username", lblPassword: "Password", btnAdmLogin: "Login as Admin",
    admDashSub: "Bulk Chapter & Exam Control + Live Progress Monitor",
    admBuilderTab: "Content Builder", admChaptersTab: "Manage Chapters",
    admExamsTab: "Manage Exams", admProgressTab: "Reading Progress",
    admQuizTab: "Exam Results", admStudentsTab: "Students",
    admTeachersTab: "Teachers", admNoticesTab: "Notices", admSettingsTab: "Settings",
    bulkBuilderTitle: "Hierarchy: Class → Subject → Chapter → Upload HTML/Folder to Cloud Repo",
    bulkBuilderSub: "Creates a live hosted URL for each chapter and updates the Chapters sheet automatically.",
    lblRepo: "Cloud Repo Owner / Repo", lblBranch: "Cloud Repo Branch",
    lblToken: "Cloud Repo Access Token", lblPagesBase: "Published Content Base URL",
    lblRememberToken: "Remember token in this browser (uncheck for session-only use)",
    lblSubject: "Subject", phNewSubject: "Type new subject (e.g. Mathematics)",
    lblChNo: "Chapter No", lblChTitle: "Chapter Title", lblModule: "Learning Module Name",
    lblNotes: "Notes / Summary", phNotes: "Optional notes for students",
    lblSingleHtml: "Single HTML Chapter File (.html)", lblFolder: "OR Folder / Multiple Files",
    btnPushChapter: "Push Folder/HTML to Cloud Repo & Publish", btnSaveRepo: "Save Cloud Repo Settings",
    mgrTitle: "Class → Subject → Chapters Manager (No HTML required)",
    mgrSub: "Select a class to view its subjects, add new subjects, click a subject and save chapter names directly.",
    lblAddSubject: "Add New Subject (for selected class)", phNewSubjectLong: "e.g. Mathematics, Science, History",
    btnAddSubject: "Add Subject", lblSubjectsInClass: "Subjects in Selected Class (click to view chapters)",
    lblChNameOnly: "Chapter Name (No HTML needed)", phChName: "e.g. Introduction to Algebra",
    btnSaveChName: "Save Chapter Name",
    bulkChTitle: "Bulk Upload Chapters (Excel / CSV)", btnImportCh: "Import Chapters",
    btnTemplate: "Download Template",
    bulkExTitle: "Bulk Upload Exams & Questions (Excel / CSV)", btnImportEx: "Import Exams",
    singleExTitle: "Upload Single HTML Test / Exam File (Direct to Cloud Repo)",
    singleExSub: "Publishes a standalone .html exam page under exams/c<N>/<subject>/ and links it to the chapter.",
    lblChapter: "Chapter", lblTestTitle: "Test / Set Title", lblSetLabel: "Test Set Label",
    lblFolderTest: "OR Test Folder", btnSyncTest: "Sync HTML / Folder Test to Cloud Repo",
    lblNewNotice: "New Notice", btnPostNotice: "Post Notice",
    settingsTitle: "Portal Settings",
    settingsSub: "Configure your own Google Apps Script deployment URL and admin login. Stored only in this browser.",
    lblSheetUrl: "Google Apps Script Web App URL", lblDemoMode: "Demo Mode (sample data, no cloud writes)",
    demoAuto: "Automatic when offline", demoOn: "Always use demo data", demoOff: "Never (cloud only)",
    btnSaveSettings: "Save Settings", btnExportBackup: "Download Local Data Backup (JSON)",
    securityNote: "Security note: Google Apps Script web apps shared with \"Anyone\" expose sheet data (including credentials) to anyone with the URL. Restrict access to your domain where possible and change the default admin password immediately.",
    securityNoteHeading: "Security note:",
    cntHeading: "Contact Support",
    cntSub: "Select Student or Teacher, verify User ID & Password, enter your Email ID, and send your query to the school support desk.",
    cntRoleLbl: "Select Role *", btnVerifyAccount: "Verify Account",
    cntEmailLbl: "Your Email ID", lblQuery: "Your Query",
    btnSendMail: "Submit Support Query", btnChangeAcc: "Change Account",
    footerNote: "Made for Students, Teachers & Schools",
    cls1: "Class 1", cls2: "Class 2", cls3: "Class 3", cls4: "Class 4", cls5: "Class 5",
    cls6: "Class 6", cls7: "Class 7", cls8: "Class 8", cls9: "Class 9", cls10: "Class 10",
    // Dynamic messages
    syncOnline: "Live sync", syncSyncing: "Syncing…", syncOffline: "Offline — queued", syncDemo: "Demo mode",
    msgFillFields: "Fill all fields with a valid 10-digit mobile number and 4-digit birth year.",
    msgInvalidLogin: "Invalid User ID or Password.",
    msgInvalidMobilePin: "Enter a valid 10-digit mobile number and 4-digit birth year PIN.",
    msgNoMatch: "Mobile number and Birth Year PIN did not match any account.",
    msgFound: "Found:", msgRegistered: "Registered!",
    msgVerifyFirst: "Please verify your account first.",
    msgInvalidEmail: "Enter a valid Email ID and query.",
    msgMailPrepared: "Your query has been submitted. Our support team will reply to your email.",
    msgNoChapters: "No subjects or chapters published for your class yet.",
    msgNoExams: "No exams published for your class yet.",
    msgNoHistory: "No exams attempted yet.",
    msgNoStudents: "No students found.", msgNoMatchingStudents: "No matching students found.",
    msgNoProgress: "No chapter progress yet.", msgNoQuiz: "No exam results yet.",
    msgNoNotices: "No notices.", msgNoRepos: "Configure Cloud Repo Owner/Repo and Token first.",
    homeWelcome: "Welcome back,", homeProgressTitle: "Your Learning Progress",
    homeQuickTitle: "Quick Actions", homeNoContent: "No chapters published for your class yet.",
    homeBrowse: "Browse Chapters", homeTakeExam: "Take an Exam",
    homeMarkDone: "Mark chapters as Read as you finish them.",
    lessonMarkRead: "Mark as Read ✓", lessonAlreadyRead: "Already Read ✓",
    lessonFallback: "Study notes published by your school administrator.",
    lessonOpenExternal: "Open Full Chapter",
    msgSubmitting: "Submitting…", msgTimeUp: "Time is up! Submitting your exam automatically.",
    msgExitConfirm: "Leave the exam? Your current answers will be lost.",
    runSubmitting: "Submitting…", statusPassed: "PASSED", statusPractice: "NEEDS PRACTICE",
    syncedShort: "Synced to your Teacher & Admin dashboards.",
    offlineSaved: "Saved offline on this device. Will sync automatically when internet returns.",
    demoSaved: "Saved in demo mode on this device.",
    legacyScore: "⚠ Legacy date-corrupted score — re-deploy fixed backend",
    btnOpen: "Open", btnStartExam: "Start Exam", btnOpenTest: "Open Test Page",
    btnReadLesson: "Read Lesson", btnMarkRead: "Mark Read", btnReadDone: "Read ✓",
    lblQuestions: "Questions", lblMin: "min", lblPassPct: "Pass",
    toastSaved: "Saved successfully.", toastDeleted: "Deleted.",
    toastBackup: "Backup downloaded.", toastDefaultPass: "You are using the default admin password. Change it in Settings.",
    toastDemoOn: "Demo mode enabled — sample data loaded.",
    toastCloudOn: "Live cloud sync enabled.",
    msgStoredLocally: "Settings saved in this browser.",
    btnDelSubject: "Delete Subject", btnDelChapter: "Delete Chapter",
    btnDelAllChapter: "Delete All Modules", btnDelPapers: "Delete Paper",
    btnDelAllPapers: "Delete Chapter Papers",
    lblLinkedPapers: "Test Papers for this Subject", msgNoPapers: "No test papers for this subject.",
    sortedAscBadge: "Sorted: Ch 1 → Last",
    sortChapterAsc: "Chapter 1 → Last", sortClassChapter: "Class → Subject → Chapter",
    sortRecent: "Newest First",
    msgConfirmDelSubject: "Delete this subject and ALL its chapters and test papers?",
    msgConfirmDelChapter: "Delete this chapter name / module?",
    msgConfirmDelAllChapter: "Delete ALL modules of this chapter and its linked test papers?",
    msgConfirmDelPaper: "Delete this test paper?",
    msgConfirmDelAllPapers: "Delete ALL test papers of this chapter?",
    msgDeletedSubject: "Subject and all linked chapters/test papers deleted.",
    msgDeletedChapter: "Chapter deleted.", msgDeletedPaper: "Test paper deleted.",
    msgDeletedAllPapers: "All test papers of this chapter deleted.",
    msgCannotUndo: "This cannot be undone.",
    stuLoginNote: "Use the User ID & Password you received at registration. Lost them? Use \"Forgot ID / Password?\" above.",
    tchLoginNote: "Use the User ID & Password issued by your school administrator.",
    admLoginNote: "Restricted access. Change your administrator password in Settings after signing in.",
    lblSupportEmail: "Support Desk Email (optional — leave blank to keep private)",
    // Organised Class -> Subject hierarchy (Admin & Teacher)
    admOrgTab: "Class → Subject Manager",
    tchOrgTab: "Class & Subject Manager",
    orgClassTitle: "Classes",
    orgClassSub: "Pick a Class → add/delete Subjects → open a Subject to manage Learning Content and Tests.",
    orgSubjectsSub: "Click a Subject to manage its Learning Content and Test Papers, or add a new Subject.",
    tchOrgTitle: "My Classes",
    tchOrgSub: "Choose a Class to see its Subjects and student progress / results.",
    tchOrgSub2: "Choose a Subject to see student reading progress and exam results.",
    openSubjects: "Open Subjects →",
    chooseProgressResults: "Progress / Results →",
    chooseLearnTest: "Choose Learn / Test →",
    orgProgressTitle: "PROGRESS",
    orgProgressSub: "Chapter reading progress of students in this subject",
    orgResultsTitle: "RESULTS",
    orgResultsSub: "Exam attempts and scores of students in this subject",
    orgLearnTitle: "LEARNING CONTENT",
    orgLearnSub: "Add, hide or delete chapters & modules",
    orgTestTitle: "TEST PAPERS",
    orgTestSub: "Add MCQ tests, manage or delete exam sets",
    orgAddChTitle: "Add Learning Content",
    orgAddTestTitle: "Add Test Paper (MCQ)",
    orgQ1Hint: "Question 1 (optional — leave blank to create an empty test set)",
    lblContentUrl: "Content URL (optional)",
    lblOpt1: "Option A", lblOpt2: "Option B", lblOpt3: "Option C", lblOpt4: "Option D",
    lblCorrect: "Correct Option", lblMarks: "Marks",
    btnOrgAddChapter: "Save Learning Content", btnOrgAddTest: "Save Test Paper",
    lblNewClass: "Add New Class", btnAddClass: "Add Class",
    orgNoChapters: "No learning content saved under this subject yet.",
    orgNoTests: "No test papers saved under this subject yet.",
    orgNoSubjects: "No subjects yet for this class. Add one above.",
    msgEnterClassName: "Enter a class name first.",
    msgClassExists: "This class already exists.",
    msgClassAdded: "Class created:",
    msgConfirmDelClass: "Delete this Class and ALL its subjects, learning content and test papers?",
    msgClassDeleted: "Class and its content deleted:",
    msgEnterSubjectName: "Enter a subject name first.",
    msgSubjectExists: "This subject already exists in this class.",
    msgSubjectAdded: "Subject created:",
    msgSelectSubjectFirst: "Select a class and subject first.",
    msgEnterChapterTitle: "Enter a chapter title.",
    msgInvalidUrl: "Enter a valid http(s) URL or leave blank.",
    msgChapterSaved: "Learning content saved:",
    msgEnterTestTitle: "Enter a test paper title.",
    msgNeedOptions: "Provide at least 2 options for the MCQ question.",
    msgTestSaved: "Test paper saved:",
    lblDate: "Date", lblScore: "Score", lblStatus: "Status", lblAction: "Action",
    // v43 features (fixed)
    btnExtraLearn: "Extra Learn",
    reviewHeading: "Answer Review ({n} Questions)",
    lblYourAnswer: "Your answer", lblCorrectAnswer: "Correct",
    bulkStuTitle: "Bulk Import Students (CSV / XLSX)",
    bulkStuTchSub: "Columns: <code>Name, Class, Phone, BirthYear</code>. School is set to your school; 5-character ID & Password are auto-generated and downloaded privately.",
    bulkStuAdmSub: "Columns: <code>Name, Class, School, Phone, BirthYear</code>. Blank School uses the Default School below. Generated credentials are downloaded as a private CSV.",
    lblBulkDefaultSchool: "Default School for Import (optional)",
    phSchoolName: "Enter school name",
    btnImportStu: "Import Students",
    msgSelectImportFile: "Select a CSV or XLSX file first.",
    msgSelectDefaultSchool: "Enter a Default School or include a School column in the file.",
    msgNoValidStuRows: "No valid student rows found.",
    msgBulkImportDone: "Imported {n} student(s); {bad} row(s) skipped as invalid or duplicate.",
    msgBulkImportPending: "{n} record(s) could not be confirmed on the server and were queued for retry.",
    msgCredDownloaded: "Generated credentials downloaded as a CSV — keep it private.",
    msgBulkImportFailed: "Import failed:",
    lblTargetClass: "Target Class",

    // Session & Promotion (Admin)
    admSessionTab: "Session & Promotion",
    sesPromoteTitle: "🎓 Promote Students to Next Class",
    sesPromoteSub: "At the end of an academic year, promote students to the next class in one click. Save the year's records first if you need them later.",
    sesFromClass: "From Class", sesToClass: "To Class", sesSchool: "School (optional filter)", allSchools: "All Schools",
    sesPromoteBtn: "Promote Selected Class", sesPromoteAllBtn: "Promote All Students +1 Class",
    sesPromotePreview: "Students in this group:",
    sesPromotePreviewAll: "Students who will move up one class:",
    sesNoStudentsToPromote: "No students match this selection.",
    msgConfirmPromote: "Promote these students to the new class?",
    msgConfirmPromoteAll: "Promote ALL eligible students one class up (Class 1–9 → next)?",
    msgPromoted: "Students promoted:",
    sesBackupTitle: "💾 Save Current Year Records",
    sesBackupSub: "Download a complete copy of students, teachers, chapters, exams, reading logs, exam results and notices before clearing the year.",
    sesSessionLabel: "Academic Year / Session Label",
    btnSaveYearRecords: "Save & Download Year Records",
    msgSavedYearRecords: "Year records saved and downloaded:",
    msgArchiveStored: "Saved archive in this browser:",
    msgArchiveFull: "Downloaded backup (browser storage full, so no local archive copy was kept).",
    sesSavedArchives: "Saved archives in this browser:",
    sesNoArchives: "No archives saved in this browser yet.",
    btnDownloadArchive: "Download",
    sesClearTitle: "🧹 Delete Year Records & Start New Session",
    sesClearSub: "Choose which records to clear. Teacher accounts are always kept so teachers can keep logging in.",
    sesClrStudents: "Students", sesClrProgress: "Chapter Reading Logs", sesClrResults: "Exam Results",
    sesClrLogs: "Access Logs", sesClrNotices: "Notices", sesClrChapters: "Learning Content / Chapters",
    sesClrExams: "Exam Bank / Test Papers", sesClrQueries: "Support Queries",
    btnStartNewSession: "Delete Selected & Start New Session",
    msgConfirmNewSession: "PERMANENTLY delete the selected year records and start a new session?\nMake sure you saved a backup first.",
    msgNothingSelected: "Select at least one record type to delete.",
    msgNewSessionStarted: "New session started. Cleared:",
    admQuizDelHint: "Admin can delete any exam result row permanently.",
    msgConfirmDelResult: "Delete this exam result?",
    btnDelResult: "Delete Result",
    btnDelAllResults: "Delete All Results",
    msgConfirmDelAllResults: "Delete ALL exam results for every student?",
    msgDeletedResult: "Exam result deleted.",
    msgDeletedAllResults: "All exam results deleted.",
    allSubjects: "All Subjects",
    msgNeedBaseUrl: "Enter your Published Content Base URL in Cloud Repo settings first.",
    subjectsTitle: "Subjects", subjectsSub: "Choose a subject to see its chapters, then pick Learn or Test.",
    openChapters: "Open Chapters →", crumbAllSubjects: "← All Subjects", allChapters: "← All Chapters",
    chapterLearnTitle: "LEARN", chapterLearnSub: "Read lessons and mark chapters as done",
    chapterTestTitle: "TEST", chapterTestSub: "Take the exam sets for this chapter",
    noTestsForChapter: "No test papers published for this chapter yet.",
    noModulesForChapter: "No learning modules published for this chapter yet.",
    readProgressShort: "read", unitChapters: "Chapter(s)", unitModules: "module(s)", unitTests: "test(s)"
  },
  bn: {
    brandTitle: "সিদ্ধি (SIDHI)", brandSub: "প্রথম থেকে দশম শ্রেণির সমন্বিত শিক্ষামঞ্চ",
    bannerNotice: "বিজ্ঞপ্তি",

    // Complete Bengali coverage — remaining UI strings
    footerBrand: "SIDHI · প্রথম থেকে দশম শ্রেণির সমন্বিত শিক্ষামঞ্চ",
    lblWelcome: "স্বাগতম", tchDashHeading: "শিক্ষক ড্যাশবোর্ড", admDashHeading: "মাস্টার অ্যাডমিন এলএমএস",
    mgrNoSubjectSel: "বিষয় বেছে নিন বা যোগ করুন",
    lblChPrefix: "অধ্যায়",
    mgrSubjectMeta: "এই বিষয়ে সংরক্ষিত অধ্যায় নিচে দেখা যাবে।",
    msgMgrAddSubjectHint: "অধ্যায় যোগ করতে উপর থেকে একটি বিষয় যোগ করুন।",
    lblAddNewSubjectOpt: "+ নতুন বিষয় যোগ করুন", lblLesson: "পাঠ", selClass: "-- শ্রেণি বেছে নিন --",
    syncConnecting: "সংযোগ হচ্ছে…",
    btnActive: "সক্রিয়", btnHidden: "লুকানো", btnDelete: "মুছুন",
    msgNoChaptersYet: "এখনো কোনো অধ্যায় নেই।", msgNoExamsYet: "এখনো কোনো পরীক্ষা নেই।", msgNoTeachers: "এখনো কোনো শিক্ষক নেই।",
    msgSelectExcelFirst: "আগে একটি Excel/CSV ফাইল বেছে নিন।",
    msgNoValidChapterRows: "কোনো সঠিক অধ্যায় সারি পাওয়া যায়নি।",
    msgUploadedChapters: "{n}টি অধ্যায় সফলভাবে আপলোড হয়েছে!",
    msgImportFailed: "ইমপোর্ট ব্যর্থ:",
    msgNoValidMcq: "কোনো সঠিক এমসিকিউ প্রশ্ন পাওয়া যায়নি। ফাইলে Question, Option1-4 ও Answer কলাম আছে কি যাচাই করুন।",
    msgUploadedExams: "{n}টি পরীক্ষা সেট সফলভাবে আপলোড হয়েছে!",
    msgAutoChapters: " ({n}টি অনুপস্থিত অধ্যায় স্বয়ংক্রিয়ভাবে তৈরি হয়েছে)",
    msgMgrSelectSubjectFirst: "আগে একটি বিষয় বেছে নিন বা যোগ করুন।",
    msgMgrEnterSubject: "আগে বিষয়ের নাম লিখুন।",
    msgMgrSubjectSaved: "{c} এর অধীনে \"{s}\" বিষয় সংরক্ষিত হয়েছে।",
    msgMgrNoSubjects: "{c} এর জন্য এখনো কোনো বিষয় নেই। উপরে যোগ করুন।",
    msgMgrNoSubSel: "{c} — কোনো বিষয় নির্বাচিত নেই",
    msgMgrNoChaptersSaved: "এই বিষয়ে এখনো কোনো অধ্যায় সংরক্ষিত নেই। উপরে অধ্যায়ের নাম যোগ করুন।",
    msgMgrEnterChName: "অধ্যায়ের নাম লিখুন।",
    msgMgrChSaved: "{c} → {sub} এর অধীনে \"{s}\" অধ্যায় সংরক্ষিত হয়েছে।",
    lblModule1: "মডিউল ১", lblChapterNameOnly: "শুধু অধ্যায়ের নাম", lblQs: "প্রশ্ন",
    msgBldFill: "বিষয়, অধ্যায়ের শিরোনাম পূরণ করুন এবং একটি .html ফাইল বা ফোল্ডার বেছে নিন।",
    msgBldUploading: "{p} এ {n}টি ফাইল আপলোড হচ্ছে…",
    msgBldPublished: "প্রকাশিত! শিক্ষার্থী লিংক: {u}",
    msgUploadFailed: "আপলোড ব্যর্থ।",
    msgExCfgFirst: "আগে কনটেন্ট বিল্ডারে ক্লাউড রেপো তথ্য ও টোকেন সেট করুন।",
    msgExFill: "পরীক্ষার শিরোনাম লিখুন এবং একটি .html ফাইল বা পরীক্ষা ফোল্ডার বেছে নিন।",
    msgExSyncing: "{p} এ {n}টি ফাইল সিঙ্ক হচ্ছে…",
    msgExSynced: "সিঙ্ক সম্পন্ন! পরীক্ষার লিংক: {u}",
    msgSyncFailed: "সিঙ্ক ব্যর্থ।",
    lblQuestionOf: "প্রশ্ন {a} / {b}",
    lblVerifiedInfo: "যাচাই সম্পন্ন ✓", lblInfoName: "নাম:", lblInfoId: "আইডি:", lblInfoSchool: "বিদ্যালয়:",
    lblConfirmBtn: "নিশ্চিত?",
    continueTitle: "পড়াশোনা চালিয়ে যান", continueNone: "আপনার পরবর্তী অধ্যায় প্রস্তুত", btnResume: "চালিয়ে যান",
    lblAchievements: "অর্জনসমূহ", achFirstChapter: "প্রথম অধ্যায় ✓", achFiveChapters: "৫টি অধ্যায়",
    achFirstExam: "প্রথম পরীক্ষা", achPerfect: "১০০% নম্বর",
    lblActivity: "সাম্প্রতিক কার্যক্রম", lblNoActivity: "এখনো কোনো কার্যক্রম নেই।", lblPending: "বাকি পুনরায় চেষ্টা",
    syncLastAt: "সর্বশেষ সিঙ্ক", noticeExam: "পরীক্ষা", noticeResult: "ফলাফল", noticeGeneral: "বিজ্ঞপ্তি",
    lblYourProgress: "আপনার অগ্রগতি",
    phNewClass: "যেমন একাদশ শ্রেণি", phRepo: "যেমন owner/repository", phToken: "অ্যাক্সেস টোকেন পেস্ট করুন",
    phPagesBase: "https://portal.example.edu/content", phChTitleShort: "যেমন বাস্তব সংখ্যা",
    phModule1: "যেমন মডিউল ১", phChTest: "যেমন অধ্যায় ১ পরীক্ষা", phSet1: "যেমন সেট ১",
    phScriptUrl: "https://script.google.com/macros/s/.../exec", phAdminOnly: "শুধু অ্যাডমিনের জন্য দৃশ্যমান",
    phEmailExample: "name@example.com", phCh1Mcq: "যেমন অধ্যায় ১ বহুনির্বাচনী পরীক্ষা", phCh1Short: "যেমন ১",

    tabStudent: "ছাত্র-ছাত্রী", tabTeacher: "শিক্ষক", tabAdmin: "অ্যাডমিন", tabContact: "যোগাযোগ",
    noticeLabel: "বিজ্ঞপ্তি", tabHome: "হোম", btnClose: "বন্ধ করুন",
    stuHeading: "ছাত্র-ছাত্রী প্যানেল",
    stuSub: "অধ্যায় পড়ুন, অগ্রগতি দেখুন, পরীক্ষা দিন এবং সার্টিফিকেট ডাউনলোড করুন।",
    stuLoginTab: "ছাত্র-ছাত্রী লগইন", stuRegTab: "নতুন নিবন্ধন", forgotTab: "আইডি / পাসওয়ার্ড ভুলে গেছেন?",
    lblUserId: "৫-অক্ষরের ইউজার আইডি", phUserId: "আপনার ৫-অক্ষরের ইউজার আইডি লিখুন",
    lblPass: "৫-অক্ষরের পাসওয়ার্ড", phPass: "৫-অক্ষরের পাসওয়ার্ড লিখুন",
    btnStuLogin: "লার্নিং ড্যাশবোর্ডে লগইন করুন",
    lblStuName: "ছাত্র/ছাত্রীর নাম", phFullName: "পূর্ণ নাম",
    lblSchool: "বিদ্যালয়ের নাম", phSchool: "বিদ্যালয়ের নাম",
    lblClass: "শ্রেণি", lblPhone: "হোয়াটসঅ্যাপ মোবাইল", phPhone: "১০ সংখ্যার নম্বর",
    lblPin: "জন্মসাল (৪-অঙ্কের নিরাপত্তা পিন)", lblPinShort: "জন্মসাল (৪-অঙ্কের পিন)",
    phBirthYear: "যেমন ২০১২", btnRegister: "নিবন্ধন করুন ও আইডি নিন",
    regSuccess: "নিবন্ধন সফল হয়েছে", saveCredNote: "নিচে আপনার ইউজার আইডি ও পাসওয়ার্ড সংরক্ষণ করুন:",
    lblShortUid: "ইউজার আইডি", lblShortPass: "পাসওয়ার্ড",
    lblRegMobile: "নিবন্ধিত ১০-অঙ্কের মোবাইল নম্বর", phRegMobile: "১০-অঙ্কের মোবাইল নম্বর",
    btnVerify: "যাচাই করুন ও আইডি/পাসওয়ার্ড দেখুন",
    statChRead: "পঠিত অধ্যায়", statChTotal: "প্রকাশিত অধ্যায়",
    statExamsGiven: "দেওয়া পরীক্ষা", statAvgScore: "গড় নম্বর",
    btnRefresh: "রিফ্রেশ", btnLogout: "লগআউট", btnSync: "এখনই সিঙ্ক করুন",
    choiceLearnTitle: "পড়াশোনা", choiceLearnSub: "অ্যাডমিন প্রকাশিত অধ্যায় পড়ুন",
    choiceTestTitle: "পরীক্ষা", choiceTestSub: "অ্যাডমিন নির্ধারিত পরীক্ষা দিন (নম্বর সিঙ্ক হবে)",
    btnLearnTab: "পড়াশোনা (অধ্যায়)", btnTestTab: "পরীক্ষা (অ্যাডমিন টেস্ট)", btnMyScoresTab: "আমার নম্বর",
    btnExit: "বের হন", btnPrev: "আগেরটি", btnNext: "পরেরটি", btnSubmitExam: "পরীক্ষা জমা দিন ও সিঙ্ক করুন",
    shortcutHint: "টিপস: অপশন বাছতে ১–৪ চাপুন, প্রশ্ন বদলাতে ← / → চাপুন।",
    resDone: "পরীক্ষা সম্পন্ন ও সিঙ্ক হয়েছে!",
    autoSyncNote: "শিক্ষক ও অ্যাডমিন ড্যাশবোর্ডে স্বয়ংক্রিয়ভাবে সিঙ্ক হয়েছে।",
    btnCertPng: "সার্টিফিকেট (PNG)", btnCertPdf: "সার্টিফিকেট (PDF)",
    btnBackDash: "ড্যাশবোর্ডে ফিরুন",
    tchHeading: "শিক্ষক প্যানেল",
    tchSub: "আপনার বিদ্যালয়ের ছাত্র-ছাত্রীদের অধ্যায় পড়ার অগ্রগতি ও পরীক্ষার নম্বর স্বয়ংক্রিয়ভাবে দেখুন।",
    tchLoginTab: "শিক্ষক লগইন", tchRegTab: "নতুন নিবন্ধন",
    btnTchLogin: "শিক্ষক ড্যাশবোর্ডে লগইন করুন",
    lblTchName: "শিক্ষকের নাম", lblCluster: "ক্লাস্টার", lblDistrict: "জেলা",
    phTchBirthYear: "যেমন ১৯৯০", btnTchRegister: "নিবন্ধন করুন ও আইডি নিন",
    tchRegSuccess: "শিক্ষক নিবন্ধন সফল হয়েছে",
    statStudents: "ছাত্র-ছাত্রী", statChapters: "অধ্যায়", statExams: "পরীক্ষা",
    statReadingLogs: "পড়ার লগ", statExamResults: "পরীক্ষার ফল",
    tchSummaryTab: "অগ্রগতির সারসংক্ষেপ", tchStudentsTab: "আমার ছাত্র-ছাত্রী",
    tchProgressTab: "অধ্যায় লগ", tchQuizTab: "পরীক্ষার লগ", tchAddStuTab: "+ ছাত্র-ছাত্রী যোগ করুন",
    allClasses: "সব শ্রেণি", phSearch: "নাম বা আইডি খুঁজুন...",
    btnExportCsv: "CSV ডাউনলোড", btnPrint: "প্রিন্ট",
    credPrivacyNote: "আইডি ও পাসওয়ার্ড_default ডিফল্টভাবে লুকানো থাকে। ছাত্রদের সাথে শেয়ার করার সময়ই দেখান।",
    btnShowCreds: "আইডি দেখান", btnHideCreds: "আইডি লুকান",
    btnAddStu: "ছাত্র/ছাত্রী যোগ করুন",
    admHeading: "অ্যাডমিন প্যানেল",
    admSub: "ছাত্র-ছাত্রী, শিক্ষক, অধ্যায়, পরীক্ষা পরিচালনা ও সকল অগ্রগতি দেখুন।",
    lblUsername: "ইউজারনেম", lblPassword: "পাসওয়ার্ড", btnAdmLogin: "অ্যাডমিন হিসেবে লগইন করুন",
    admDashSub: "বাল্ক অধ্যায় ও পরীক্ষা নিয়ন্ত্রণ + লাইভ অগ্রগতি",
    admBuilderTab: "কনটেন্ট বিল্ডার", admChaptersTab: "অধ্যায় পরিচালনা",
    admExamsTab: "পরীক্ষা পরিচালনা", admProgressTab: "পড়ার অগ্রগতি",
    admQuizTab: "পরীক্ষার ফলাফল", admStudentsTab: "ছাত্র-ছাত্রী",
    admTeachersTab: "শিক্ষকবৃন্দ", admNoticesTab: "বিজ্ঞপ্তিসমূহ", admSettingsTab: "সেটিংস",
    bulkBuilderTitle: "ক্রম: শ্রেণি → বিষয় → অধ্যায় → ক্লাউড রেপোতে HTML/ফোল্ডার আপলোড",
    bulkBuilderSub: "প্রতিটি অধ্যায়ের লাইভ লিংক তৈরি করে এবং Chapters শিট স্বয়ংক্রিয়ভাবে আপডেট করে।",
    lblRepo: "ক্লাউড রেপো মালিক / রেপো", lblBranch: "ক্লাউড রেপো ব্রাঞ্চ",
    lblToken: "ক্লাউড রেপো অ্যাক্সেস টোকেন", lblPagesBase: "প্রকাশিত কনটেন্ট বেস URL",
    lblRememberToken: "এই ব্রাউজারে টোকেন মনে রাখুন (অনচেক করলে শুধু সেশনে থাকবে)",
    lblSubject: "বিষয়", phNewSubject: "নতুন বিষয় লিখুন (যেমন গণিত)",
    lblChNo: "অধ্যায় নং", lblChTitle: "অধ্যায়ের শিরোনাম", lblModule: "শিক্ষামূলক মডিউলের নাম",
    lblNotes: "নোট / সারাংশ", phNotes: "ছাত্রদের জন্য ঐচ্ছিক নোট",
    lblSingleHtml: "একক HTML অধ্যায় ফাইল (.html)", lblFolder: "অথবা ফোল্ডার / একাধিক ফাইল",
    btnPushChapter: "ক্লাউড রেপোতে পাঠান ও প্রকাশ করুন", btnSaveRepo: "রেপো সেটিংস সংরক্ষণ",
    mgrTitle: "শ্রেণি → বিষয় → অধ্যায় ব্যবস্থাপক (HTML ছাড়াই)",
    mgrSub: "শ্রেণি বেছে বিষয় দেখুন, নতুন বিষয় যোগ করুন এবং সরাসরি অধ্যায়ের নাম সংরক্ষণ করুন।",
    lblAddSubject: "নতুন বিষয় যোগ করুন (নির্বাচিত শ্রেণির জন্য)", phNewSubjectLong: "যেমন গণিত, বিজ্ঞান, ইতিহাস",
    btnAddSubject: "বিষয় যোগ করুন", lblSubjectsInClass: "নির্বাচিত শ্রেণির বিষয়সমূহ (দেখতে ক্লিক করুন)",
    lblChNameOnly: "অধ্যায়ের নাম (HTML প্রয়োজন নেই)", phChName: "যেমন বীজগণিতের পরিচিতি",
    btnSaveChName: "অধ্যায়ের নাম সংরক্ষণ",
    bulkChTitle: "এক্সেল / CSV থেকে অধ্যায় আপলোড", btnImportCh: "অধ্যায় আমদানি",
    btnTemplate: "টেমপ্লেট ডাউনলোড",
    bulkExTitle: "এক্সেল / CSV থেকে পরীক্ষা ও প্রশ্ন আপলোড", btnImportEx: "পরীক্ষা আমদানি",
    singleExTitle: "একক HTML পরীক্ষা ফাইল আপলোড",
    singleExSub: "স্বতন্ত্র .html পরীক্ষা পেজ প্রকাশ করে অধ্যায়ের সাথে যুক্ত করে।",
    lblChapter: "অধ্যায়", lblTestTitle: "পরীক্ষার শিরোনাম", lblSetLabel: "পরীক্ষার সেট",
    lblFolderTest: "অথবা পরীক্ষার ফোল্ডার", btnSyncTest: "পরীক্ষা ক্লাউড রেপোতে সিঙ্ক করুন",
    lblNewNotice: "নতুন বিজ্ঞপ্তি", btnPostNotice: "বিজ্ঞপ্তি প্রকাশ করুন",
    settingsTitle: "পোর্টাল সেটিংস",
    settingsSub: "আপনার নিজস্ব Google Apps Script URL ও অ্যাডমিন লগইন সেট করুন। শুধু এই ব্রাউজারে সংরক্ষিত থাকে।",
    lblSheetUrl: "Google Apps Script ওয়েব অ্যাপ URL", lblDemoMode: "ডেমো মোড (নমুনা তথ্য, ক্লাউডে লেখা হবে না)",
    demoAuto: "অফলাইনে স্বয়ংক্রিয়", demoOn: "সবসময় ডেমো তথ্য", demoOff: "কখনোই নয় (শুধু ক্লাউড)",
    btnSaveSettings: "সেটিংস সংরক্ষণ", btnExportBackup: "লোকাল তথ্যের ব্যাকআপ (JSON) ডাউনলোড",
    securityNote: "নিরাপত্তা সতর্কতা: \"যেকেউ\"র জন্য খোলা Google Apps Script ওয়েব অ্যাপের তথ্য (আইডি/পাসওয়ার্ডসহ) URL জানা যেকেউ দেখতে পারে। ডিফল্ট অ্যাডমিন পাসওয়ার্ড অবিলম্বে বদলান।",
    securityNoteHeading: "নিরাপত্তা সতর্কতা:",
    cntHeading: "সহায়তা ও যোগাযোগ",
    cntSub: "ছাত্র বা শিক্ষক নির্বাচন করুন, আইডি ও পাসওয়ার্ড যাচাই করুন, আপনার ইমেইল দিন এবং স্কুল সহায়তা কক্ষে প্রশ্ন পাঠান।",
    cntRoleLbl: "ভূমিকা নির্বাচন করুন *", btnVerifyAccount: "অ্যাকাউন্ট যাচাই করুন",
    cntEmailLbl: "আপনার ইমেইল আইডি", lblQuery: "আপনার প্রশ্ন",
    btnSendMail: "সহায়তা প্রশ্ন জমা দিন", btnChangeAcc: "অ্যাকাউন্ট পরিবর্তন",
    footerNote: "ছাত্র, শিক্ষক ও বিদ্যালয়ের জন্য তৈরি",
    cls1: "প্রথম শ্রেণি", cls2: "দ্বিতীয় শ্রেণি", cls3: "তৃতীয় শ্রেণি", cls4: "চতুর্থ শ্রেণি", cls5: "পঞ্চম শ্রেণি",
    cls6: "ষষ্ঠ শ্রেণি", cls7: "সপ্তম শ্রেণি", cls8: "অষ্টম শ্রেণি", cls9: "নবম শ্রেণি", cls10: "দশম শ্রেণি",
    syncOnline: "লাইভ সিঙ্ক", syncSyncing: "সিঙ্ক হচ্ছে…", syncOffline: "অফলাইন — সারিতে আছে", syncDemo: "ডেমো মোড",
    msgFillFields: "সব ঘর পূরণ করুন (১০-অঙ্কের মোবাইল ও ৪-অঙ্কের জন্মসাল)।",
    msgInvalidLogin: "ইউজার আইডি বা পাসওয়ার্ড সঠিক নয়।",
    msgInvalidMobilePin: "সঠিক ১০-অঙ্কের মোবাইল ও ৪-অঙ্কের জন্মসাল পিন দিন।",
    msgNoMatch: "মোবাইল নম্বর ও জন্মসাল কোনো অ্যাকাউন্টের সাথে মেলেনি।",
    msgFound: "পাওয়া গেছে:", msgRegistered: "নিবন্ধন সফল!",
    msgVerifyFirst: "প্রথমে আপনার অ্যাকাউন্ট যাচাই করুন।",
    msgInvalidEmail: "সঠিক ইমেইল আইডি ও প্রশ্ন লিখুন।",
    msgMailPrepared: "আপনার প্রশ্ন জমা দেওয়া হয়েছে। সহায়তা দল আপনার ইমেইলে উত্তর দেবে।",
    msgNoChapters: "আপনার শ্রেণির জন্য এখনো কোনো বিষয় বা অধ্যায় প্রকাশিত হয়নি।",
    msgNoExams: "আপনার শ্রেণির জন্য এখনো কোনো পরীক্ষা প্রকাশিত হয়নি।",
    msgNoHistory: "এখনো কোনো পরীক্ষা দেওয়া হয়নি।",
    msgNoStudents: "কোনো ছাত্র-ছাত্রী পাওয়া যায়নি।", msgNoMatchingStudents: "মিলে এমন ছাত্র-ছাত্রী নেই।",
    msgNoProgress: "এখনো অধ্যায় পড়ার তথ্য নেই।", msgNoQuiz: "এখনো পরীক্ষার ফল নেই।",
    msgNoNotices: "কোনো বিজ্ঞপ্তি নেই।", msgNoRepos: "আগে ক্লাউড রেপো মালিক/রেপো ও টোকেন দিন।",
    homeWelcome: "আবার স্বাগতম,", homeProgressTitle: "আপনার পড়াশোনার অগ্রগতি",
    homeQuickTitle: "দ্রুত কাজ", homeNoContent: "আপনার শ্রেণির জন্য এখনো অধ্যায় প্রকাশিত হয়নি।",
    homeBrowse: "অধ্যায় দেখুন", homeTakeExam: "পরীক্ষা দিন",
    homeMarkDone: "অধ্যায় শেষ করলে 'পড়া হয়েছে' চিহ্ন দিন।",
    lessonMarkRead: "পড়া হয়েছে ✓", lessonAlreadyRead: "ইতিমধ্যে পড়া হয়েছে ✓",
    lessonFallback: "আপনার বিদ্যালয়ের অ্যাডমিন প্রকাশিত পাঠ নোট।",
    lessonOpenExternal: "সম্পূর্ণ অধ্যায় খুলুন",
    msgSubmitting: "জমা দেওয়া হচ্ছে…", msgTimeUp: "সময় শেষ! পরীক্ষা স্বয়ংক্রিয়ভাবে জমা দেওয়া হচ্ছে।",
    msgExitConfirm: "পরীক্ষা থেকে বের হবেন? বর্তমান উত্তরগুলো হারিয়ে যাবে।",
    runSubmitting: "জমা দেওয়া হচ্ছে…", statusPassed: "উত্তীর্ণ", statusPractice: "আরও অনুশীলন প্রয়োজন",
    syncedShort: "শিক্ষক ও অ্যাডমিন ড্যাশবোর্ডে সিঙ্ক হয়েছে।",
    offlineSaved: "এই ডিভাইসে অফলাইনে সংরক্ষিত। ইন্টারনেট ফিরলে স্বয়ংক্রিয়ভাবে সিঙ্ক হবে।",
    demoSaved: "ডেমো মোডে এই ডিভাইসে সংরক্ষিত।",
    legacyScore: "⚠ পুরোনো তারিখ-দূষিত নম্বর — ঠিক করা ব্যাকএন্ড পুনরায় স্থাপন করুন",
    btnOpen: "খুলুন", btnStartExam: "পরীক্ষা শুরু করুন", btnOpenTest: "পরীক্ষার পেজ খুলুন",
    btnReadLesson: "পাঠ পড়ুন", btnMarkRead: "পড়া হয়েছে", btnReadDone: "পড়া ✓",
    lblQuestions: "প্রশ্ন", lblMin: "মিনিট", lblPassPct: "পাস",
    toastSaved: "সফলভাবে সংরক্ষিত।", toastDeleted: "মুছে ফেলা হয়েছে।",
    toastBackup: "ব্যাকআপ ডাউনলোড হয়েছে।", toastDefaultPass: "আপনি ডিফল্ট অ্যাডমিন পাসওয়ার্ড ব্যবহার করছেন। সেটিংসে বদলান।",
    toastDemoOn: "ডেমো মোড চালু — নমুনা তথ্য লোড হয়েছে।",
    toastCloudOn: "লাইভ ক্লাউড সিঙ্ক চালু হয়েছে।",
    msgStoredLocally: "সেটিংস এই ব্রাউজারে সংরক্ষিত হয়েছে।",
    btnDelSubject: "বিষয় মুছুন", btnDelChapter: "অধ্যায় মুছুন",
    btnDelAllChapter: "সব মডিউল মুছুন", btnDelPapers: "পরীক্ষা মুছুন",
    btnDelAllPapers: "অধ্যায়ের সব পরীক্ষা মুছুন",
    lblLinkedPapers: "এই বিষয়ের পরীক্ষাপত্রসমূহ", msgNoPapers: "এই বিষয়ের কোনো পরীক্ষাপত্র নেই।",
    sortedAscBadge: "ক্রম: অধ্যায় ১ → শেষ",
    sortChapterAsc: "অধ্যায় ১ → শেষ", sortClassChapter: "শ্রেণি → বিষয় → অধ্যায়",
    sortRecent: "সর্বশেষ আগে",
    msgConfirmDelSubject: "এই বিষয় ও তার সব অধ্যায় এবং পরীক্ষাপত্র মুছে ফেলবেন?",
    msgConfirmDelChapter: "এই অধ্যায়ের নাম / মডিউল মুছে ফেলবেন?",
    msgConfirmDelAllChapter: "এই অধ্যায়ের সব মডিউল ও সংশ্লিষ্ট পরীক্ষাপত্র মুছে ফেলবেন?",
    msgConfirmDelPaper: "এই পরীক্ষাপত্রটি মুছে ফেলবেন?",
    msgConfirmDelAllPapers: "এই অধ্যায়ের সব পরীক্ষাপত্র মুছে ফেলবেন?",
    msgDeletedSubject: "বিষয় ও সংশ্লিষ্ট সব অধ্যায়/পরীক্ষা মুছে ফেলা হয়েছে।",
    msgDeletedChapter: "অধ্যায় মুছে ফেলা হয়েছে।", msgDeletedPaper: "পরীক্ষাপত্র মুছে ফেলা হয়েছে।",
    msgDeletedAllPapers: "এই অধ্যায়ের সব পরীক্ষাপত্র মুছে ফেলা হয়েছে।",
    msgCannotUndo: "এই কাজটি ফেরানো যাবে না।",
    stuLoginNote: "নিবন্ধনের সময় পাওয়া ইউজার আইডি ও পাসওয়ার্ড দিন। ভুলে গেলে উপরের \"আইডি / পাসওয়ার্ড ভুলে গেছেন?\" ব্যবহার করুন।",
    tchLoginNote: "বিদ্যালয় কর্তৃপক্ষ থেকে প্রাপ্ত ইউজার আইডি ও পাসওয়ার্ড দিন।",
    admLoginNote: "সীমিত প্রবেশ। লগইনের পর সেটিংসে অ্যাডমিন পাসওয়ার্ড পরিবর্তন করুন।",
    lblSupportEmail: "সহায়তা কক্ষের ইমেইল (ঐচ্ছিক — গোপন রাখতে খালি রাখুন)",
    // Organised Class -> Subject hierarchy (Admin & Teacher)
    admOrgTab: "শ্রেণি → বিষয় ব্যবস্থাপনা",
    tchOrgTab: "শ্রেণি ও বিষয় ব্যবস্থাপনা",
    orgClassTitle: "শ্রেণিসমূহ",
    orgClassSub: "শ্রেণি বেছে নিন → বিষয় যোগ/মুছুন → বিষয় খুলে পড়াশোনা ও পরীক্ষা পরিচালনা করুন।",
    orgSubjectsSub: "পড়াশোনা ও পরীক্ষাপত্র পরিচালনার জন্য একটি বিষয় বেছে নিন, অথবা নতুন বিষয় যোগ করুন।",
    tchOrgTitle: "আমার শ্রেণিসমূহ",
    tchOrgSub: "শ্রেণির বিষয় ও শিক্ষার্থীদের অগ্রগতি দেখতে একটি শ্রেণি বেছে নিন।",
    tchOrgSub2: "শিক্ষার্থীদের পড়াশোনার অগ্রগতি ও পরীক্ষার ফল দেখতে একটি বিষয় বেছে নিন।",
    openSubjects: "বিষয় খুলুন →",
    chooseProgressResults: "অগ্রগতি / ফলাফল →",
    chooseLearnTest: "পড়াশোনা / পরীক্ষা বেছে নিন →",
    orgProgressTitle: "অগ্রগতি",
    orgProgressSub: "এই বিষয়ে শিক্ষার্থীদের অধ্যায় পড়ার অগ্রগতি",
    orgResultsTitle: "ফলাফল",
    orgResultsSub: "এই বিষয়ে শিক্ষার্থীদের পরীক্ষার ফলাফল ও নম্বর",
    orgLearnTitle: "শিক্ষামূলক বিষয়বস্তু",
    orgLearnSub: "অধ্যায় ও মডিউল যোগ, লুকানো বা মুছে ফেলুন",
    orgTestTitle: "পরীক্ষাপত্র",
    orgTestSub: "এমসিকিউ পরীক্ষা যোগ, ব্যবস্থাপনা বা মুছে ফেলুন",
    orgAddChTitle: "শিক্ষামূলক বিষয়বস্তু যোগ করুন",
    orgAddTestTitle: "পরীক্ষাপত্র যোগ করুন (এমসিকিউ)",
    orgQ1Hint: "প্রশ্ন ১ (ঐচ্ছিক — খালি রাখলে খালি পরীক্ষা সেট তৈরি হবে)",
    lblContentUrl: "কনটেন্ট URL (ঐচ্ছিক)",
    lblOpt1: "বিকল্প A", lblOpt2: "বিকল্প B", lblOpt3: "বিকল্প C", lblOpt4: "বিকল্প D",
    lblCorrect: "সঠিক বিকল্প", lblMarks: "নম্বর",
    btnOrgAddChapter: "বিষয়বস্তু সংরক্ষণ করুন", btnOrgAddTest: "পরীক্ষাপত্র সংরক্ষণ করুন",
    lblNewClass: "নতুন শ্রেণি যোগ করুন", btnAddClass: "শ্রেণি যোগ করুন",
    orgNoChapters: "এই বিষয়ে এখনো কোনো শিক্ষামূলক বিষয়বস্তু সংরক্ষিত নেই।",
    orgNoTests: "এই বিষয়ে এখনো কোনো পরীক্ষাপত্র সংরক্ষিত নেই।",
    orgNoSubjects: "এই শ্রেণিতে এখনো কোনো বিষয় নেই। উপরে থেকে যোগ করুন।",
    msgEnterClassName: "আগে শ্রেণির নাম লিখুন।",
    msgClassExists: "এই শ্রেণিটি ইতিমধ্যে আছে।",
    msgClassAdded: "শ্রেণি তৈরি হয়েছে:",
    msgConfirmDelClass: "এই শ্রেণি এবং এর সব বিষয়, পাঠ ও পরীক্ষাপত্র মুছে ফেলবেন?",
    msgClassDeleted: "শ্রেণি ও এর বিষয়বস্তু মুছে ফেলা হয়েছে:",
    msgEnterSubjectName: "আগে বিষয়ের নাম লিখুন।",
    msgSubjectExists: "এই শ্রেণিতে বিষয়টি ইতিমধ্যে আছে।",
    msgSubjectAdded: "বিষয় তৈরি হয়েছে:",
    msgSelectSubjectFirst: "আগে শ্রেণি ও বিষয় বেছে নিন।",
    msgEnterChapterTitle: "অধ্যায়ের শিরোনাম লিখুন।",
    msgInvalidUrl: "সঠিক http(s) URL দিন অথবা খালি রাখুন।",
    msgChapterSaved: "বিষয়বস্তু সংরক্ষিত:",
    msgEnterTestTitle: "পরীক্ষাপত্রের শিরোনাম লিখুন।",
    msgNeedOptions: "এমসিকিউ প্রশ্নের জন্য অন্তত ২টি বিকল্প দিন।",
    msgTestSaved: "পরীক্ষাপত্র সংরক্ষিত:",
    lblDate: "তারিখ", lblScore: "নম্বর", lblStatus: "অবস্থা", lblAction: "কাজ",
    // v43 features (fixed)
    btnExtraLearn: "অতিরিক্ত পড়াশোনা",
    reviewHeading: "উত্তর পর্যালোচনা ({n} প্রশ্ন)",
    lblYourAnswer: "আপনার উত্তর", lblCorrectAnswer: "সঠিক উত্তর",
    bulkStuTitle: "শিক্ষার্থী বাল্ক ইমপোর্ট (CSV / XLSX)",
    bulkStuTchSub: "কলাম: <code>Name, Class, Phone, BirthYear</code>। বিদ্যালয় আপনার বিদ্যালয় হিসেবে নির্ধারিত হবে; ৫-অক্ষরের আইডি ও পাসওয়ার্ড স্বয়ংক্রিয়ভাবে তৈরি করে গোপনে ডাউনলোড করা হবে।",
    bulkStuAdmSub: "কলাম: <code>Name, Class, School, Phone, BirthYear</code>। খালি বিদ্যালয়ের জন্য নিচের ডিফল্ট বিদ্যালয় ব্যবহৃত হবে। তৈরি লগইন তথ্য গোপন CSV হিসেবে ডাউনলোড হবে।",
    lblBulkDefaultSchool: "ইমপোর্টের ডিফল্ট বিদ্যালয় (ঐচ্ছিক)",
    phSchoolName: "বিদ্যালয়ের নাম লিখুন",
    btnImportStu: "শিক্ষার্থী ইমপোর্ট করুন",
    msgSelectImportFile: "আগে একটি CSV বা XLSX ফাইল বেছে নিন।",
    msgSelectDefaultSchool: "ডিফল্ট বিদ্যালয় লিখুন অথবা ফাইলে School কলাম রাখুন।",
    msgNoValidStuRows: "কোনো সঠিক শিক্ষার্থী সারি পাওয়া যায়নি।",
    msgBulkImportDone: "{n} জন শিক্ষার্থী ইমপোর্ট হয়েছে; অসঠিক বা ডুপ্লিকেট {bad}টি সারি বাদ দেওয়া হয়েছে।",
    msgBulkImportPending: "{n}টি রেকর্ড সার্ভারে নিশ্চিত করা যায়নি এবং পুনরায় চেষ্টার জন্য সংরক্ষিত হয়েছে।",
    msgCredDownloaded: "তৈরি লগইন তথ্য CSV হিসেবে ডাউনলোড হয়েছে — গোপন রাখুন।",
    msgBulkImportFailed: "ইমপোর্ট ব্যর্থ:",
    lblTargetClass: "লক্ষ্য শ্রেণি",

    // Session & Promotion (Admin)
    admSessionTab: "সেশন ও প্রমোশন",
    sesPromoteTitle: "🎓 শিক্ষার্থীদের পরবর্তী শ্রেণিতে প্রমোশন",
    sesPromoteSub: "শিক্ষাবর্ষ শেষে এক ক্লিকে শিক্ষার্থীদের পরবর্তী শ্রেণিতে উন্নীত করুন। প্রয়োজনে আগে এই বছরের রেকর্ড সংরক্ষণ করুন।",
    sesFromClass: "শ্রেণি থেকে", sesToClass: "শ্রেণিতে", sesSchool: "বিদ্যালয় (ঐচ্ছিক)", allSchools: "সব বিদ্যালয়",
    sesPromoteBtn: "নির্বাচিত শ্রেণি প্রমোট করুন", sesPromoteAllBtn: "সব শিক্ষার্থী +১ শ্রেণি প্রমোট করুন",
    sesPromotePreview: "এই গ্রুপের শিক্ষার্থী:",
    sesPromotePreviewAll: "যে শিক্ষার্থীরা এক শ্রেণি উপরে যাবেন:",
    sesNoStudentsToPromote: "এই নির্বাচনে কোনো শিক্ষার্থী নেই।",
    msgConfirmPromote: "এই শিক্ষার্থীদের নতুন শ্রেণিতে প্রমোট করবেন?",
    msgConfirmPromoteAll: "সব যোগ্য শিক্ষার্থীকে এক শ্রেণি উপরে প্রমোট করবেন (শ্রেণি ১–৯ → পরবর্তী)?",
    msgPromoted: "প্রমোট করা হয়েছে:",
    sesBackupTitle: "💾 চলতি বছরের রেকর্ড সংরক্ষণ",
    sesBackupSub: "রেকর্ড মুছে ফেলার আগে শিক্ষার্থী, শিক্ষক, অধ্যায়, পরীক্ষা, পড়ার লগ, ফলাফল ও নোটিশের পূর্ণ কপি ডাউনলোড করুন।",
    sesSessionLabel: "শিক্ষাবর্ষ / সেশনের নাম",
    btnSaveYearRecords: "বছরের রেকর্ড সংরক্ষণ ও ডাউনলোড",
    msgSavedYearRecords: "বছরের রেকর্ড সংরক্ষিত ও ডাউনলোড হয়েছে:",
    msgArchiveStored: "এই ব্রাউজারে আর্কাইভ সংরক্ষিত:",
    msgArchiveFull: "ব্যাকআপ ডাউনলোড হয়েছে (ব্রাউজার স্টোরেজ পূর্ণ, স্থানীয় কপি রাখা যায়নি)।",
    sesSavedArchives: "এই ব্রাউজারে সংরক্ষিত আর্কাইভ:",
    sesNoArchives: "এখনো কোনো আর্কাইভ সংরক্ষিত নেই।",
    btnDownloadArchive: "ডাউনলোড",
    sesClearTitle: "🧹 বছরের রেকর্ড মুছে নতুন সেশন শুরু",
    sesClearSub: "কোন রেকর্ড মুছতে হবে বেছে নিন। শিক্ষক অ্যাকাউন্ট সবসময় রাখা হবে যাতে শিক্ষকরা লগইন করতে পারেন।",
    sesClrStudents: "শিক্ষার্থী", sesClrProgress: "অধ্যায় পড়ার লগ", sesClrResults: "পরীক্ষার ফলাফল",
    sesClrLogs: "অ্যাক্সেস লগ", sesClrNotices: "নোটিশ", sesClrChapters: "শিক্ষামূলক বিষয়বস্তু / অধ্যায়",
    sesClrExams: "পরীক্ষাপত্র / প্রশ্নব্যাংক", sesClrQueries: "সহায়তা অনুরোধ",
    btnStartNewSession: "নির্বাচিত মুছে নতুন সেশন শুরু",
    msgConfirmNewSession: "নির্বাচিত বছরের রেকর্ড স্থায়ীভাবে মুছে নতুন সেশন শুরু করবেন?\nআগে ব্যাকআপ সংরক্ষণ করেছেন কি না নিশ্চিত হুন।",
    msgNothingSelected: "মুছে ফেলার জন্য অন্তত একটি রেকর্ড বেছে নিন।",
    msgNewSessionStarted: "নতুন সেশন শুরু হয়েছে। মুছে ফেলা হয়েছে:",
    admQuizDelHint: "অ্যাডমিন যেকোনো পরীক্ষার ফলাফল স্থায়ীভাবে মুছে ফেলতে পারেন।",
    msgConfirmDelResult: "এই পরীক্ষার ফলাফলটি মুছে ফেলবেন?",
    btnDelResult: "ফল মুছুন",
    btnDelAllResults: "সব ফলাফল মুছুন",
    msgConfirmDelAllResults: "সব শিক্ষার্থীর পরীক্ষার সব ফলাফল মুছে ফেলবেন?",
    msgDeletedResult: "পরীক্ষার ফলাফল মুছে ফেলা হয়েছে।",
    msgDeletedAllResults: "সব পরীক্ষার ফলাফল মুছে ফেলা হয়েছে।",
    allSubjects: "সব বিষয়",
    msgNeedBaseUrl: "আগে ক্লাউড রেপো সেটিংসে প্রকাশিত কনটেন্ট বেস URL দিন।",
    subjectsTitle: "বিষয়সমূহ", subjectsSub: "অধ্যায় দেখতে একটি বিষয় বেছে নিন, তারপর পড়াশোনা বা পরীক্ষা নির্বাচন করুন।",
    openChapters: "অধ্যায় খুলুন →", crumbAllSubjects: "← সব বিষয়", allChapters: "← সব অধ্যায়",
    chapterLearnTitle: "পড়াশোনা", chapterLearnSub: "পাঠ পড়ুন ও অধ্যায় পড়া হয়েছে চিহ্ন দিন",
    chapterTestTitle: "পরীক্ষা", chapterTestSub: "এই অধ্যায়ের পরীক্ষাপত্র দিন",
    noTestsForChapter: "এই অধ্যায়ের জন্য এখনো কোনো পরীক্ষাপত্র প্রকাশিত হয়নি।",
    noModulesForChapter: "এই অধ্যায়ের জন্য এখনো কোনো শিক্ষামূলক মডিউল প্রকাশিত হয়নি।",
    readProgressShort: "পড়া", unitChapters: "অধ্যায়", unitModules: "মডিউল", unitTests: "পরীক্ষা"
  }
};
// Fix a stray word in the Bengali privacy note
I18N.bn.credPrivacyNote = "আইডি ও পাসওয়ার্ড ডিফল্টভাবে লুকানো থাকে। ছাত্রদের সাথে শেয়ার করার সময়ই দেখান।";

const TH_BN = {
  "#": "#", "Date": "তারিখ", "Subject": "বিষয়", "Exam": "পরীক্ষা", "Score": "নম্বর",
  "Status": "অবস্থা", "Class": "শ্রেণি", "Student Name": "ছাত্র/ছাত্রীর নাম",
  "User ID": "ইউজার আইডি", "Chapters Read": "পঠিত অধ্যায়", "Attempts": "চেষ্টা",
  "Avg %": "গড় %", "Latest Exam / MCQ": "সর্বশেষ পরীক্ষা", "Latest Score": "সর্বশেষ নম্বর",
  "Name": "নাম", "Password": "পাসওয়ার্ড", "WhatsApp": "হোয়াটসঅ্যাপ", "Action": "পদক্ষেপ",
  "Chapter": "অধ্যায়", "Ch": "অঃ", "Title": "শিরোনাম", "Link": "লিংক",
  "Exam Title": "পরীক্ষার শিরোনাম", "Questions": "প্রশ্ন", "School": "বিদ্যালয়",
  "Cluster": "ক্লাস্টার", "District": "জেলা", "Message": "বার্তা",
  "Target Class": "লক্ষ্য শ্রেণি", "Published Chapters": "প্রকাশিত অধ্যায়"
};

function t(key) {
  return (I18N[currentLang] && I18N[currentLang][key]) || (I18N.en[key]) || key;
}
function fmtClass(v) {
  const str = String(v || "").trim();
  const m = str.match(/^Class\s+(\d+)$/i);
  const key = m ? "cls" + Number(m[1]) : "";
  return currentLang === "bn" && key && I18N.bn[key] ? I18N.bn[key] : str;
}
function fmtModule(v) {
  const str = String(v || "").trim();
  return currentLang === "bn" && str === "Module 1" ? t("lblModule1") : str;
}

/* ==================== CORE UTILITIES ==================== */
function emptyDb() {
  return { students: [], teachers: [], logs: [], notices: [], chapters: [], chapterProgress: [], exams: [], quizResults: [] };
}
function loadSettings() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}"); } catch {}
  return {
    scriptUrl: String(saved.scriptUrl || DEFAULT_SCRIPT_URL).trim(),
    adminUser: String(saved.adminUser || "admin").trim(),
    adminPass: String(saved.adminPass || "teacher2026"),
    demoMode: ["auto", "on", "off"].includes(saved.demoMode) ? saved.demoMode : "auto",
    supportEmail: String(saved.supportEmail || DEFAULT_SUPPORT_EMAIL).trim()
  };
}
function esc(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
// Escapes a string for use inside a single-quoted JS literal in an HTML onclick attribute
function jsAttr(s) {
  return esc(String(s ?? "").replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\r?\n/g, " "));
}
function fmtMath(s) {
  let out = esc(s);
  out = out.replace(/&lt;sup&gt;(.*?)&lt;\/sup&gt;/gi, "<sup>$1</sup>");
  out = out.replace(/&lt;sub&gt;(.*?)&lt;\/sub&gt;/gi, "<sub>$1</sub>");
  out = out.replace(/([A-Za-z0-9\)\]])\^([+-]?[A-Za-z0-9]+)/g, "$1<sup>$2</sup>");
  out = out.replace(/([A-Za-z])_([A-Za-z0-9]+)/g, "$1<sub>$2</sub>");
  return out;
}
function plainMathText(s) {
  const sup = { "0":"⁰","1":"¹","2":"²","3":"³","4":"⁴","5":"⁵","6":"⁶","7":"⁷","8":"⁸","9":"⁹","+":"⁺","-":"⁻","n":"ⁿ" };
  const sub = { "0":"₀","1":"₁","2":"₂","3":"₃","4":"₄","5":"₅","6":"₆","7":"₇","8":"₈","9":"₉","a":"ₐ","e":"ₑ","i":"ᵢ","o":"ₒ","n":"ₙ" };
  const mp = g => [...g].map(c => sup[c] || ("^" + c)).join("");
  const ms = g => [...g].map(c => sub[c] || ("_" + c)).join("");
  return String(s || "")
    .replace(/<sup>(.*?)<\/sup>/gi, (_, g) => mp(g))
    .replace(/<sub>(.*?)<\/sub>/gi, (_, g) => ms(g))
    .replace(/([A-Za-z0-9\)\]])\^([+-]?[A-Za-z0-9]+)/g, (_, b, g) => b + [...g].map(c => sup[c] || c).join(""));
}
function nowStr() {
  return new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
function gen5() {
  const c = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let o = "";
  for (let i = 0; i < 5; i++) o += c[Math.floor(Math.random() * c.length)];
  return o;
}
function shuffle(a) {
  const x = a.slice();
  for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; }
  return x;
}
function normalizeClassKey(cls) {
  const raw = String(cls || "").trim();
  const m = raw.match(/^class\s*[-]?\s*(\d+)$/i) || raw.match(/^(\d+)$/);
  return m ? "Class " + m[1] : raw;
}
function normalizeChapterNo(ch) {
  let s = String(ch || "").trim().replace(/^(chapter|ch\.?|unit)\s*/i, "").replace(/^0+$/, "").trim();
  return s || "1";
}
function chapterSortNum(ch) {
  const m = String(ch || "").match(/(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : Number.MAX_SAFE_INTEGER;
}
function compareChapterVal(a, b) {
  const na = chapterSortNum(a), nb = chapterSortNum(b);
  if (na !== nb) return na - nb;
  return String(a || "").localeCompare(String(b || ""), undefined, { numeric: true });
}
function classSortNum(cls) {
  const m = String(cls || "").match(/(\d+)/);
  return m ? Number(m[1]) : 999;
}
function moduleSortNum(mod) {
  const m = String(mod || "").match(/(\d+)/);
  return m ? Number(m[1]) : 999;
}
function normalizeSchoolKey(s) {
  let t = String(s || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ");
  t = t.replace(/\b(mv|m v|high|h s|hs|english|medium|school|junior|senior|primary|middle|govt|government|vidyalaya|vidyalay)\b/g, " ");
  return t.replace(/\s+/g, " ").trim();
}
function sameSchool(a, b) {
  const ra = String(a || "").trim().toLowerCase(), rb = String(b || "").trim().toLowerCase();
  if (!ra || !rb) return false;
  if (ra === rb) return true;
  const na = normalizeSchoolKey(a), nb = normalizeSchoolKey(b);
  return na.length >= 3 && na === nb;
}
function isPlaceholderChapter(c) {
  return c && (String(c.chapterNo || "").trim() === "0" || /\(Subject Ready\)/i.test(String(c.title || "")));
}
function sanitizeHttpUrl(url) {
  const u = String(url || "").trim();
  if (!u) return "";
  if (/^(https?:|mailto:)/i.test(u)) return u;
  return "https://" + u.replace(/^\/+/, "");
}
function parseScore(s) {
  const m = String(s ?? "").trim().match(/^([0-9]+(?:\.[0-9]+)?)\s*\/\s*([0-9]+(?:\.[0-9]+)?)$/);
  if (!m) return null;
  const got = Number(m[1]), total = Number(m[2]);
  return total > 0 ? { got, total, pct: Math.round((got / total) * 100) } : null;
}
function isLegacyScore(s) {
  const str = String(s ?? "");
  return str.includes("GMT+") || /Jan 01 2026/.test(str);
}
function scoreBadge(s) {
  const p = parseScore(s);
  if (p) return `<strong>${esc(s)}</strong>`;
  if (isLegacyScore(s)) return `<span class="status-badge warn" title="${esc(t('legacyScore'))}">⚠ ${esc(currentLang === "bn" ? "পূর্ববর্তী" : "Legacy")}</span>`;
  return `<span class="subtitle">—</span>`;
}
function statusBadge(st) {
  const s = String(st || "");
  const cls = /pass|completed|active/i.test(s) ? "pass" : /practice|fail|needs/i.test(s) ? "warn" : "hidden-st";
  const BN_ST = { "Completed": "সম্পন্ন", "Passed": "উত্তীর্ণ", "Failed": "অনুত্তীর্ণ", "Needs Practice": "আরও অনুশীলন প্রয়োজন", "Active": "সক্রিয়", "Hidden": "লুকানো" };
  const label = currentLang === "bn" ? (BN_ST[s] || s) : s;
  return `<span class="status-badge ${cls}">${esc(label || "—")}</span>`;
}
function credCell(val) {
  if (showCredentials) return `<span class="mono">${esc(val)}</span>`;
  return `<span class="cred-masked">•••••</span>`;
}
function setSyncStatus(kind, label) {
  const pill = document.getElementById("syncStatus");
  const txt = document.getElementById("syncStatusText");
  if (!pill || !txt) return;
  pill.className = "sync-pill " + kind;
  txt.textContent = label || t({ online: "syncOnline", syncing: "syncSyncing", offline: "syncOffline", demo: "syncDemo" }[kind] || "syncOnline");
  const lastEl = document.getElementById("syncLastTime");
  if (kind === "online" || kind === "demo") {
    const now = new Date();
    const stamp = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    if (lastEl) lastEl.textContent = stamp;
    pill.title = t("syncLastAt") + ": " + stamp;
  } else if (lastEl && lastEl.textContent) {
    pill.title = t("syncLastAt") + ": " + lastEl.textContent;
  }
}
function lastChapterKey() {
  return "sidhi_v44_last_chapter_" + String((currentStudent && currentStudent.userId) || "anon");
}
function rememberChapter(subject, chapterNo) {
  if (!currentStudent || !subject || !chapterNo) return;
  try { localStorage.setItem(lastChapterKey(), JSON.stringify({ subject, chapterNo, at: Date.now() })); } catch {}
}
function resumeLastChapter() {
  if (!currentStudent) return;
  let last = null;
  try { last = JSON.parse(localStorage.getItem(lastChapterKey()) || "null"); } catch {}
  const cls = normalizeClassKey(currentStudent.studentClass);
  const exists = last && (db.chapters || []).some(c => normalizeClassKey(c.studentClass) === cls
    && String(c.subject || "").trim().toLowerCase() === String(last.subject || "").trim().toLowerCase()
    && normalizeChapterNo(c.chapterNo) === normalizeChapterNo(last.chapterNo) && c.active !== "No");
  if (exists) {
    openStudentSubject(last.subject);
    openStudentChapter(normalizeChapterNo(last.chapterNo));
    return;
  }
  openStudentLearn();
}
function studentAchievements() {
  if (!currentStudent) return [];
  const uid = String(currentStudent.userId).trim().toUpperCase();
  const done = (db.chapterProgress || []).filter(p => String(p.userId).trim().toUpperCase() === uid).length;
  const res = (db.quizResults || []).filter(r => String(r.userId).trim().toUpperCase() === uid);
  const perfect = res.some(r => {
    const x = parseScore(r.score); return x && x.pct >= 100;
  });
  return [
    { on: done >= 1, label: t("achFirstChapter"), icon: "📘" },
    { on: done >= 5, label: t("achFiveChapters"), icon: "🔥" },
    { on: res.length >= 1, label: t("achFirstExam"), icon: "📝" },
    { on: perfect, label: t("achPerfect"), icon: "🏆" }
  ];
}
function celebratePass() {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const layer = document.createElement("div");
  layer.className = "celebrate-layer";
  const colors = ["#e50914", "#d4af37", "#3b82f6", "#16a34a", "#ff6b72"];
  for (let i = 0; i < 34; i++) {
    const c = document.createElement("span");
    c.className = "confetti-piece";
    c.style.left = Math.random() * 100 + "%";
    c.style.background = colors[i % colors.length];
    c.style.animationDelay = (Math.random() * 0.45).toFixed(2) + "s";
    c.style.animationDuration = (1.8 + Math.random() * 1.1).toFixed(2) + "s";
    layer.appendChild(c);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 3200);
}
function renderAdminActivity() {
  const strip = document.getElementById("admActivityStrip");
  if (!strip) return;
  let pending = 0;
  try { pending = JSON.parse(localStorage.getItem(PENDING_SYNC_KEY) || "[]").length; } catch {}
  const logs = (db.logs || []).slice(0, 6);
  strip.innerHTML = `<div class="activity-title">✨ ${esc(t("lblActivity"))}${pending ? `<span class="lms-badge">${esc(t("lblPending"))}: ${pending}</span>` : ""}</div>
    <div class="activity-list">${logs.length ? logs.map(x => `<span class="activity-item"><strong>${esc(x.role || "—")}</strong> · ${esc(x.name || x.userId || "—")} · ${esc(x.action || x.timestamp || "")}</span>`).join("")
      : `<span class="activity-item">${esc(t("lblNoActivity"))}</span>`}</div>`;
}

function toast(msg, type = "info") {
  const host = document.getElementById("toastHost");
  if (!host) return;
  const el = document.createElement("div");
  el.className = "toast " + type;
  el.textContent = msg;
  host.appendChild(el);
  setTimeout(() => { el.style.opacity = "0"; el.style.transition = "opacity .25s"; setTimeout(() => el.remove(), 260); }, 4200);
}
function showMsg(id, txt, type = "success") {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = txt;
  el.className = "status-banner " + type;
  el.classList.remove("hidden");
}
function translateTableHeaders(toBn) {
  document.querySelectorAll("thead th").forEach(th => {
    if (!th.dataset.enText) th.dataset.enText = th.textContent.trim();
    const en = th.dataset.enText;
    th.textContent = toBn ? (TH_BN[en] || en) : en;
  });
}
function setI18nText(el, text) {
  const req = el.querySelector(".req");
  if (req) {
    Array.from(el.childNodes).forEach(n => { if (n.nodeType === Node.TEXT_NODE) n.remove(); });
    el.insertBefore(document.createTextNode(text + " "), req);
  } else {
    el.textContent = text;
  }
}
function setLanguage(l) {
  currentLang = (l === "bn") ? "bn" : "en";
  try { localStorage.setItem(LANG_KEY, currentLang); } catch {}
  document.documentElement.lang = currentLang;
  document.getElementById("btnLangEn").classList.toggle("active", currentLang === "en");
  document.getElementById("btnLangBn").classList.toggle("active", currentLang === "bn");
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const v = t(el.getAttribute("data-i18n"));
    if (v) setI18nText(el, v);
  });
  document.querySelectorAll("[data-i18n-ph]").forEach(el => {
    const v = t(el.getAttribute("data-i18n-ph"));
    if (v) el.placeholder = v;
  });
  translateTableHeaders(currentLang === "bn");
  const warnB = document.getElementById("runWarnBanner");
  if (warnB) warnB.innerHTML = currentLang === "bn"
    ? "<strong>সতর্কতা:</strong> পরীক্ষার সময় স্ক্রিন মিনিমাইজ বা ট্যাব বদলাবেন না। দুইবার বের হলে সব প্রশ্ন রিসেট হবে।"
    : "<strong>Warning:</strong> Do not minimize or switch tabs during the exam. Leaving twice resets all questions.";
  const sb = document.getElementById("runSubmitBtn");
  if (sb && !submittingExam) sb.textContent = t("btnSubmitExam");
  if (activeQuestions && activeQuestions.length) renderExamReviewBox();
  document.title = currentLang === "bn"
    ? "SIDHI — একীভূত বিদ্যালয় শিক্ষা ও পরীক্ষা পোর্টাল"
    : "SIDHI — Unified School Learning & Exam Portal";
  setSyncStatusForMode(backendOk);
  updateCredentialButtons();
  if (currentStudent) renderStudentDash();
  if (currentTeacher) renderTeacherDash();
  if (isAdmin) renderAdminDash();
}

/* ==================== DEMO DATA (WORKS WITHOUT BACKEND) ==================== */
function buildDemoDb() {
  const school = "TARACHAND MV SCHOOL";
  const students = [
    { userId: "A7K9P", password: "STU26", name: "Ananya Das", studentClass: "Class 10", school, phone: "9876543210", addedBy: "TCH26", birthYear: "2011", createdAt: nowStr() },
    { userId: "B3M8Q", password: "STU27", name: "Rohan Kapoor", studentClass: "Class 10", school, phone: "9876543211", addedBy: "TCH26", birthYear: "2010", createdAt: nowStr() },
    { userId: "C9P2L", password: "STU28", name: "Meera Singh", studentClass: "Class 9", school, phone: "9876543212", addedBy: "TCH26", birthYear: "2012", createdAt: nowStr() }
  ];
  const teachers = [
    { userId: "TCH26", password: "TEA26", name: "Sandip Chakraborty", school, cluster: "Kumarpara Nizjoynagar", district: "Cachar", phone: "8822388550", birthYear: "1990", createdAt: nowStr() }
  ];
  const chapters = [
    { chapterId: "DCH101", studentClass: "Class 10", subject: "Mathematics", chapterNo: "1", title: "Real Numbers", module: "Module 1", contentUrl: "", notes: "Euclid's division lemma, HCF and irrational numbers.", active: "Yes", builtin: "real-numbers" },
    { chapterId: "DCH102", studentClass: "Class 10", subject: "Mathematics", chapterNo: "2", title: "Quadratic Equations", module: "Module 1", contentUrl: "", notes: "Standard form, factorisation and the quadratic formula.", active: "Yes", builtin: "quadratic" },
    { chapterId: "DCH103", studentClass: "Class 10", subject: "Mathematics", chapterNo: "2", title: "Nature of Roots", module: "Module 2", contentUrl: "", notes: "Discriminant and nature of roots.", active: "Yes", builtin: "quadratic" },
    { chapterId: "DCH104", studentClass: "Class 10", subject: "Science", chapterNo: "1", title: "Chemical Reactions & Equations", module: "Module 1", contentUrl: "", notes: "Balancing equations and types of chemical reactions.", active: "Yes", builtin: "chemical" },
    { chapterId: "DCH105", studentClass: "Class 10", subject: "Science", chapterNo: "2", title: "Light — Reflection & Refraction", module: "Module 1", contentUrl: "", notes: "Laws of reflection, mirrors and refractive index.", active: "Yes", builtin: "light" },
    { chapterId: "DCH106", studentClass: "Class 10", subject: "English", chapterNo: "1", title: "Tenses & Grammar", module: "Module 1", contentUrl: "", notes: "Present, past and future tense usage.", active: "Yes", builtin: "tenses" },
    { chapterId: "DCH091", studentClass: "Class 9", subject: "Mathematics", chapterNo: "1", title: "Number Systems", module: "Module 1", contentUrl: "", notes: "Rational and irrational numbers.", active: "Yes", builtin: "real-numbers" }
  ];
  const exams = [
    { examId: "DEX01", studentClass: "Class 10", subject: "Mathematics", chapter: "Ch 1", title: "Real Numbers (Set 1)", setName: "Set 1", timeMin: 10, passPct: 40, negMarks: 0, minReset: true, active: "Yes", questions: [
      { type: "MCQ", question: "The HCF of 12 and 18 is:", options: ["2", "6", "9", "12"], answer: "B", marks: 1 },
      { type: "MCQ", question: "Which of the following is irrational?", options: ["√4", "0.25", "√2", "3/5"], answer: "C", marks: 1 },
      { type: "MCQ", question: "Euclid's division lemma states a = bq + r, where:", options: ["0 ≤ r < b", "0 < r ≤ b", "r = b", "r > b"], answer: "A", marks: 1 },
      { type: "MCQ", question: "The prime factorisation of 360 is:", options: ["2^3 × 3^2 × 5", "2^2 × 3^2 × 5", "2^4 × 3 × 5", "2 × 3^2 × 5"], answer: "A", marks: 1 },
      { type: "TF", question: "Every integer is a rational number.", options: [], answer: "True", marks: 1 }
    ]},
    { examId: "DEX02", studentClass: "Class 10", subject: "Mathematics", chapter: "Ch 2", title: "Quadratic Equations (Set 1)", setName: "Set 1", timeMin: 10, passPct: 40, negMarks: 0, minReset: true, active: "Yes", questions: [
      { type: "MCQ", question: "The standard form of a quadratic equation is:", options: ["ax + b = 0", "ax^2 + bx + c = 0", "ax^3 + bx = 0", "a/x + b = 0"], answer: "B", marks: 1 },
      { type: "MCQ", question: "For x^2 - 5x + 6 = 0, the roots are:", options: ["2, 3", "-2, -3", "1, 6", "-1, -6"], answer: "A", marks: 1 },
      { type: "MCQ", question: "If discriminant D > 0, the roots are:", options: ["Equal", "Real and distinct", "Imaginary", "Zero"], answer: "B", marks: 1 },
      { type: "MCQ", question: "The discriminant of 2x^2 + 3x + 1 = 0 is:", options: ["1", "5", "9", "17"], answer: "A", marks: 1 }
    ]},
    { examId: "DEX03", studentClass: "Class 10", subject: "Science", chapter: "Ch 1", title: "Chemical Reactions (Set 1)", setName: "Set 1", timeMin: 10, passPct: 40, negMarks: 0, minReset: true, active: "Yes", questions: [
      { type: "MCQ", question: "Which is a combination reaction?", options: ["2H_2O → 2H_2 + O_2", "CaO + H_2O → Ca(OH)_2", "Zn + CuSO_4 → ZnSO_4 + Cu", "CH_4 + 2O_2 → CO_2 + 2H_2O"], answer: "B", marks: 1 },
      { type: "MCQ", question: "The symbol of silver is:", options: ["Si", "Ag", "Au", "S"], answer: "B", marks: 1 },
      { type: "TF", question: "A balanced chemical equation obeys the law of conservation of mass.", options: [], answer: "True", marks: 1 }
    ]},
    { examId: "DEX09", studentClass: "Class 9", subject: "Mathematics", chapter: "Ch 1", title: "Number Systems (Set 1)", setName: "Set 1", timeMin: 10, passPct: 40, negMarks: 0, minReset: true, active: "Yes", questions: [
      { type: "MCQ", question: "√25 is:", options: ["3", "4", "5", "6"], answer: "C", marks: 1 },
      { type: "MCQ", question: "0 is a:", options: ["Natural number", "Whole number", "Irrational number", "None"], answer: "B", marks: 1 }
    ]}
  ];
  return {
    students, teachers, chapters, exams,
    logs: [{ timestamp: nowStr(), role: "Student", userId: "A7K9P", name: "Ananya Das", studentClass: "Class 10", school, cluster: "-", district: "-" }],
    notices: [{ id: "DN1", timestamp: nowStr(), message: "Welcome to SIDHI! Demo data is active — register a new account or sign in with your school credentials.", targetClass: "ALL" }],
    chapterProgress: [
      { timestamp: nowStr(), userId: "B3M8Q", name: "Rohan Kapoor", studentClass: "Class 10", school, subject: "Mathematics", chapterId: "DCH101", chapterTitle: "Real Numbers", status: "Completed" }
    ],
    quizResults: [
      { timestamp: nowStr(), userId: "B3M8Q", name: "Rohan Kapoor", studentClass: "Class 10", school, subject: "Mathematics", examId: "DEX01", quizTitle: "Real Numbers (Set 1)", score: "4/5", status: "Passed", breakdown: "[ID:DEMO-1]" },
      { timestamp: nowStr(), userId: "A7K9P", name: "Ananya Das", studentClass: "Class 10", school, subject: "Science", examId: "DEX03", quizTitle: "Chemical Reactions (Set 1)", score: "3/3", status: "Passed", breakdown: "[ID:DEMO-2]" }
    ]
  };
}
function loadDemoDb() {
  try {
    const raw = localStorage.getItem(DEMO_DB_KEY);
    if (raw) { const d = JSON.parse(raw); if (d && Array.isArray(d.students)) return d; }
  } catch {}
  const d = buildDemoDb();
  saveDemoDb(d);
  return d;
}
function saveDemoDb(data) {
  try { localStorage.setItem(DEMO_DB_KEY, JSON.stringify(data)); } catch {}
}
function enableDemoMode() {
  if (!demoMode) {
    demoMode = true;
    db = loadDemoDb();
    lastDbSignature = "";
    renderNotices();
    toast(t("toastDemoOn"), "info");
  }
  setSyncStatus("demo", t("syncDemo"));
}

/* ==================== BUILT-IN LESSON CONTENT ==================== */
const BUILTIN_LESSONS = {
  "real-numbers": `<h3>Real Numbers</h3>
    <p>Real numbers include all rational and irrational numbers. Every real number can be represented on a number line.</p>
    <h3>Euclid's Division Lemma</h3>
    <p>For any two positive integers <strong>a</strong> and <strong>b</strong>, there exist unique integers <strong>q</strong> and <strong>r</strong> such that:</p>
    <div class="formula">a = bq + r, &nbsp; 0 ≤ r &lt; b</div>
    <p>This lemma is the foundation of the Euclidean algorithm for finding the Highest Common Factor (HCF).</p>
    <h3>Fundamental Theorem of Arithmetic</h3>
    <p>Every composite number can be expressed as a product of primes, and this factorisation is unique apart from the order of factors.</p>
    <div class="formula">360 = 2<sup>3</sup> × 3<sup>2</sup> × 5</div>
    <h3>Irrational Numbers</h3>
    <p>A number that cannot be written as p/q (where p, q are integers and q ≠ 0) is irrational — for example √2, √3 and π.</p>
    <ul><li>The sum or difference of a rational and an irrational number is irrational.</li>
    <li>The product of a non-zero rational and an irrational number is irrational.</li></ul>`,
  "quadratic": `<h3>Quadratic Equations</h3>
    <p>A quadratic equation in variable x has the standard form:</p>
    <div class="formula">ax<sup>2</sup> + bx + c = 0, &nbsp; a ≠ 0</div>
    <h3>Solution by Factorisation</h3>
    <p>Example: x<sup>2</sup> − 5x + 6 = 0 → (x − 2)(x − 3) = 0 → x = 2 or x = 3.</p>
    <h3>Quadratic Formula</h3>
    <div class="formula">x = (−b ± √(b<sup>2</sup> − 4ac)) / 2a</div>
    <h3>Nature of Roots</h3>
    <p>The discriminant <strong>D = b<sup>2</sup> − 4ac</strong> determines the roots:</p>
    <ul><li>D &gt; 0 → two distinct real roots</li><li>D = 0 → two equal real roots</li><li>D &lt; 0 → no real roots</li></ul>`,
  "chemical": `<h3>Chemical Reactions &amp; Equations</h3>
    <p>A chemical reaction rearranges atoms to form new substances. A balanced equation has an equal number of atoms of each element on both sides.</p>
    <div class="formula">2Mg + O<sub>2</sub> → 2MgO</div>
    <h3>Types of Reactions</h3>
    <ul>
      <li><strong>Combination:</strong> Two or more reactants form one product. CaO + H<sub>2</sub>O → Ca(OH)<sub>2</sub></li>
      <li><strong>Decomposition:</strong> One reactant breaks into simpler products. 2H<sub>2</sub>O → 2H<sub>2</sub> + O<sub>2</sub></li>
      <li><strong>Displacement:</strong> A more reactive element replaces a less reactive one. Zn + CuSO<sub>4</sub> → ZnSO<sub>4</sub> + Cu</li>
      <li><strong>Double displacement:</strong> Ions exchange between two compounds. NaCl + AgNO<sub>3</sub> → AgCl + NaNO<sub>3</sub></li>
    </ul>
    <p><strong>Corrosion</strong> is slow oxidation of metals; <strong>rancidity</strong> is oxidation of fats and oils.</p>`,
  "light": `<h3>Light — Reflection &amp; Refraction</h3>
    <h3>Laws of Reflection</h3>
    <ol><li>The angle of incidence equals the angle of reflection (∠i = ∠r).</li>
    <li>The incident ray, reflected ray and normal all lie in the same plane.</li></ol>
    <h3>Spherical Mirrors</h3>
    <ul><li><strong>Concave mirror:</strong> converging; used in headlights, shaving mirrors and solar furnaces.</li>
    <li><strong>Convex mirror:</strong> diverging; gives a wide field of view, used as rear-view mirrors.</li></ul>
    <div class="formula">1/f = 1/v + 1/u &nbsp;|&nbsp; m = −v/u</div>
    <h3>Refraction</h3>
    <p>Light bends when it passes from one medium to another. The refractive index of a medium is:</p>
    <div class="formula">n = c / v</div>
    <p>Snell's law: n<sub>1</sub> sin i = n<sub>2</sub> sin r.</p>`,
  "tenses": `<h3>Tenses</h3>
    <p>A tense shows the time of an action or state.</p>
    <ul><li><strong>Present Simple:</strong> She <em>reads</em> every day.</li>
    <li><strong>Present Continuous:</strong> She <em>is reading</em> now.</li>
    <li><strong>Present Perfect:</strong> She <em>has read</em> the chapter.</li>
    <li><strong>Past Simple:</strong> They <em>visited</em> the school yesterday.</li>
    <li><strong>Future Simple:</strong> We <em>will attend</em> the exam tomorrow.</li></ul>
    <h3>Tips</h3>
    <p>Use <strong>since</strong> with a starting point (since 2020) and <strong>for</strong> with a duration (for three years).</p>`
};

/* ==================== SYNC & API ==================== */
function dbSignature(data) {
  try { return JSON.stringify(data); } catch { return String(Date.now()); }
}
function setSyncStatusForMode(ok) {
  if (demoMode) setSyncStatus("demo", t("syncDemo"));
  else setSyncStatus(ok ? "online" : "offline", t(ok ? "syncOnline" : "syncOffline"));
}
function enqueuePending(payload) {
  try {
    const q = JSON.parse(localStorage.getItem(PENDING_SYNC_KEY) || "[]");
    q.push(payload);
    localStorage.setItem(PENDING_SYNC_KEY, JSON.stringify(q));
  } catch {}
}
async function rawPost(payload, useDemo = demoMode) {
  if (useDemo) {
    applyDemoMutation(payload);
    return true;
  }
  const body = new URLSearchParams(payload).toString();
  // Google Apps Script requires POST with form content-type and no-cors (opaque response).
  await fetch(GOOGLE_SCRIPT_URL, {
    method: "POST", mode: "no-cors",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
    body
  });
  return true;
}
async function postApi(payload) {
  try {
    return await rawPost(payload);
  } catch (err) {
    if (!demoMode) enqueuePending(payload);
    setSyncStatus("offline", t("syncOffline"));
    throw err;
  }
}
// Verifies that a critical write actually appeared in the sheet; otherwise queues a retry.
async function postApiVerified(payload, predicate) {
  try {
    await postApi(payload);
    if (demoMode || !predicate) return true;
    for (let attempt = 0; attempt < 2; attempt++) {
      await new Promise(r => setTimeout(r, 500 + attempt * 700));
      const ok = await syncAll();
      if (!ok) break;
      if (predicate(db)) return true;
    }
    enqueuePending(payload);
    toast(t("offlineSaved"), "warn");
    return false;
  } catch {
    toast(t("offlineSaved"), "warn");
    return false;
  }
}
async function flushPendingSync() {
  let queue;
  try { queue = JSON.parse(localStorage.getItem(PENDING_SYNC_KEY) || "[]"); } catch { return; }
  if (!Array.isArray(queue) || !queue.length) return;
  const remaining = [];
  for (const item of queue) {
    try { await rawPost(item, false); } catch { remaining.push(item); }
  }
  if (remaining.length) localStorage.setItem(PENDING_SYNC_KEY, JSON.stringify(remaining));
  else localStorage.removeItem(PENDING_SYNC_KEY);
}
function applyDemoMutation(p) {
  const d = loadDemoDb();
  switch (p.action) {
    case "registerStudent": d.students.unshift({ userId: p.userId, password: p.password, name: p.name, studentClass: p.studentClass, school: p.school, phone: p.phone, birthYear: p.birthYear, addedBy: p.addedBy || "Self", createdAt: p.createdAt }); break;
    case "registerTeacher": d.teachers.unshift({ userId: p.userId, password: p.password, name: p.name, school: p.school, cluster: p.cluster, district: p.district, phone: p.phone, birthYear: p.birthYear, createdAt: p.createdAt }); break;
    case "logAccess": d.logs.unshift({ ...p }); break;
    case "logChapterProgress": d.chapterProgress.unshift({ ...p }); break;
    case "logQuizResult":
      if (!d.quizResults.some(r => String(r.breakdown || "").includes(p.submissionId))) d.quizResults.unshift({ ...p });
      break;
    case "addNotice": d.notices.unshift({ id: p.id, timestamp: p.timestamp, targetClass: normalizeClassKey(p.targetClass || "ALL"), message: p.message }); break;
    case "deleteNotice": d.notices = d.notices.filter(n => n.id !== p.id); break;
    case "addChapter": d.chapters.unshift({ chapterId: p.chapterId, studentClass: p.studentClass, subject: p.subject, chapterNo: p.chapterNo, title: p.title, module: p.module, contentUrl: p.contentUrl, notes: p.notes, active: p.active }); break;
    case "bulkChapters":
      (() => { try { d.chapters.push(...JSON.parse(p.items || "[]")); } catch {} })();
      break;
    case "deleteChapter": d.chapters = d.chapters.filter(c => c.chapterId !== p.chapterId); break;
    case "deleteSubject": {
      const cls = normalizeClassKey(p.studentClass), subj = String(p.subject || "").toLowerCase();
      d.chapters = d.chapters.filter(c => !(normalizeClassKey(c.studentClass) === cls && String(c.subject || "").toLowerCase() === subj));
      d.exams = d.exams.filter(e => !(normalizeClassKey(e.studentClass) === cls && String(e.subject || "").toLowerCase() === subj));
      break;
    }
    case "deleteChapterGroup": {
      const cls = normalizeClassKey(p.studentClass), subj = String(p.subject || "").toLowerCase(), ch = normalizeChapterNo(p.chapterNo);
      d.chapters = d.chapters.filter(c => !(normalizeClassKey(c.studentClass) === cls && String(c.subject || "").toLowerCase() === subj && normalizeChapterNo(c.chapterNo || c.title) === ch));
      d.exams = d.exams.filter(e => !(normalizeClassKey(e.studentClass) === cls && String(e.subject || "").toLowerCase() === subj && normalizeChapterNo(e.chapter) === ch));
      break;
    }
    case "toggleChapterActive": { const c = d.chapters.find(x => x.chapterId === p.chapterId); if (c) c.active = p.active; break; }
    case "addExam":
      d.exams.unshift({ examId: p.examId, studentClass: p.studentClass, subject: p.subject, chapter: p.chapter, title: p.title, setName: p.setName, timeMin: p.timeMin, passPct: p.passPct, negMarks: p.negMarks, minReset: true, questions: (() => { try { return typeof p.questionsJson === "string" ? JSON.parse(p.questionsJson) : (p.questions || []); } catch { return []; } })(), active: p.active || "Yes" });
      break;
    case "bulkExams":
      (() => { try { d.exams.unshift(...JSON.parse(p.items || "[]")); } catch {} })();
      break;
    case "deleteClass": {
      const cls = normalizeClassKey(p.studentClass);
      d.chapters = d.chapters.filter(c => normalizeClassKey(c.studentClass) !== cls);
      d.exams = d.exams.filter(e => normalizeClassKey(e.studentClass) !== cls);
      break;
    }
    case "deleteExam": d.exams = d.exams.filter(e => e.examId !== p.examId); break;
    case "deleteAllQuizResults": d.quizResults = []; break;
    case "deleteQuizResult": {
      const rowNo = Number(p.rowNo || 0);
      const subId = String(p.submissionId || "").trim();
      d.quizResults = d.quizResults.filter(r => {
        if (rowNo && Number(r.rowNo || 0) === rowNo) return false;
        if (subId && String(r.breakdown || "").includes(subId)) return false;
        return true;
      });
      break;
    }
    case "deleteExamGroup": {
      const cls = normalizeClassKey(p.studentClass), subj = String(p.subject || "").toLowerCase(), ch = normalizeChapterNo(p.chapter);
      d.exams = d.exams.filter(e => !(normalizeClassKey(e.studentClass) === cls && String(e.subject || "").toLowerCase() === subj && normalizeChapterNo(e.chapter) === ch));
      break;
    }
    case "toggleExamActive": { const e = d.exams.find(x => x.examId === p.examId); if (e) e.active = p.active; break; }
    case "promoteClass": {
      const school = String(p.school || "ALL"), allNext = String(p.allClasses || "") === "Yes";
      const to = normalizeClassKey(p.toClass || ""), from = normalizeClassKey(p.fromClass || "");
      d.students.forEach(s => {
        if (school !== "ALL" && !sameSchool(s.school, school)) return;
        const cur = normalizeClassKey(s.studentClass);
        const nxt = nextClassOf(cur);
        if (allNext) { if (nxt) s.studentClass = nxt; }
        else if ((from === "ALL" || cur === from) && to) s.studentClass = to;
      });
      break;
    }
    case "startNewSession": {
      let keys = []; try { keys = JSON.parse(p.sheets || "[]"); } catch {}
      if (keys.includes("students")) d.students = [];
      if (keys.includes("progress")) d.chapterProgress = [];
      if (keys.includes("quiz")) d.quizResults = [];
      if (keys.includes("logs")) d.logs = [];
      if (keys.includes("notices")) d.notices = [];
      if (keys.includes("chapters")) d.chapters = [];
      if (keys.includes("exams")) d.exams = [];
      break;
    }
    case "deleteStudent": d.students = d.students.filter(s => s.userId !== p.userId); break;
    case "deleteTeacher": d.teachers = d.teachers.filter(t => t.userId !== p.userId); break;
    case "sendContactQuery": d.logs.unshift({ timestamp: p.timestamp, role: p.role, userId: p.userId, name: p.name, studentClass: p.studentClass, school: p.school, cluster: "Contact", district: p.senderEmail }); break;
  }
  db = d;
  saveDemoDb(d);
  lastDbSignature = dbSignature(d);
  renderNotices();
}
async function syncAll() {
  if (demoMode) {
    db = loadDemoDb();
    renderNotices();
    lastDbSignature = dbSignature(db);
    setSyncStatus("demo", t("syncDemo"));
    return true;
  }
  setSyncStatus("syncing", t("syncSyncing"));
  try {
    const res = await fetch(`${GOOGLE_SCRIPT_URL}?action=getAll&t=${Date.now()}`, { cache: "no-store" });
    const data = await res.json();
    if (demoMode) { // demo mode was enabled while the request was in flight
      db = loadDemoDb();
      renderNotices();
      lastDbSignature = dbSignature(db);
      setSyncStatus("demo", t("syncDemo"));
      return true;
    }
    if (!data || data.status !== "success") throw new Error((data && data.message) || "Backend error");
    db = {
      students: data.students || [], teachers: data.teachers || [], logs: data.logs || [],
      notices: data.notices || [], chapters: data.chapters || [],
      chapterProgress: data.chapterProgress || [], exams: data.exams || [], quizResults: data.quizResults || []
    };
    backendOk = true;
    rebuildLiveSubjectsFromDb();
    renderNotices();
    setSyncStatus("online", t("syncOnline"));
    return true;
  } catch (err) {
    backendOk = false;
    if (SETTINGS.demoMode === "auto") enableDemoMode();
    else setSyncStatus("offline", t("syncOffline"));
    if (err && err.message && err.message !== "Backend error") console.warn("SIDHI sync:", err.message);
    return false;
  }
}
async function refreshAllAndRender(who) {
  await syncAll();
  lastDbSignature = dbSignature(db);
  if (who === "student" && currentStudent) renderStudentDash();
  if (who === "teacher" && currentTeacher) renderTeacherDash();
  if (who === "admin" && isAdmin) renderAdminDash();
  if (currentLang === "bn") translateTableHeaders(true);
}
function renderNotices() {
  const b = document.getElementById("noticeBoardBanner");
  const tx = document.getElementById("noticeListText");
  if (!b || !tx) return;
  const stuCls = currentStudent ? normalizeClassKey(currentStudent.studentClass) : "";
  const list = (db.notices || []).filter(n => {
    const target = normalizeClassKey(n.targetClass || "ALL");
    if (!target || target === "ALL") return true;
    // Class-targeted notices are only shown to logged-in students of that class.
    return Boolean(stuCls) && target === stuCls;
  });
  if (!list.length) { b.classList.add("hidden"); return; }
  tx.innerHTML = list.map(n => {
    const msg = String(n.message || "");
    const kind = /exam|test|পরীক্ষা/i.test(msg) ? "exam" : /result|score|ফলাফল|নম্বর/i.test(msg) ? "result" : "";
    const chip = `<span class="notice-chip ${kind}">${esc(t(kind === "exam" ? "noticeExam" : kind === "result" ? "noticeResult" : "noticeGeneral"))}</span>`;
    const target = n.targetClass && n.targetClass !== "ALL" ? `[${esc(fmtClass(n.targetClass))}] ` : "";
    return `<span>${chip}${target}${esc(msg)}</span>`;
  }).join("  •  ");
  b.classList.remove("hidden");
}
function updateHomeBottomNav() {
  const nav = document.getElementById("homeBottomNav");
  if (!nav) return;
  const loggedIn = Boolean(currentStudent || currentTeacher || isAdmin);
  nav.classList.toggle("hidden", loggedIn);
  document.body.classList.toggle("has-bottom-nav", !loggedIn);
}
/* ==================== PANEL SWITCHING ==================== */
function switchPanel(p) {
  ["student", "teacher", "admin", "contact"].forEach(x => {
    const el = document.getElementById(`${x}Panel`);
    if (el) el.classList.toggle("hidden", x !== p);
  });
  ["Student", "Teacher", "Admin", "Contact"].forEach(c => {
    const b = document.getElementById(`btn${c}Tab`);
    if (b) { b.classList.toggle("active", c.toLowerCase() === p); b.setAttribute("aria-selected", String(c.toLowerCase() === p)); }
  });
  if (p === "admin") loadGhSettings();
  if (p === "contact") resetContactVerify();
  updateHomeBottomNav();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function switchStudentAuthTab(tab) {
  ["login", "register", "forgot"].forEach(k => {
    const v = document.getElementById(`student${k[0].toUpperCase() + k.slice(1)}View`);
    const b = document.getElementById(`btnStu${k[0].toUpperCase() + k.slice(1)}Tab`);
    if (v) v.classList.toggle("hidden", k !== tab);
    if (b) b.classList.toggle("active", k === tab);
  });
}
function switchTeacherAuthTab(tab) {
  ["login", "register", "forgot"].forEach(k => {
    const v = document.getElementById(`teacher${k[0].toUpperCase() + k.slice(1)}View`);
    const b = document.getElementById(`btnTch${k[0].toUpperCase() + k.slice(1)}Tab`);
    if (v) v.classList.toggle("hidden", k !== tab);
    if (b) b.classList.toggle("active", k === tab);
  });
}
function switchStudentDashTab(tab) {
  const map = { home: "stuHomeView", chapters: "stuChaptersView", exams: "stuExamsView", history: "stuHistoryView" };
  Object.entries(map).forEach(([k, id]) => {
    const v = document.getElementById(id);
    if (v) v.classList.toggle("hidden", k !== tab);
  });
  const hub = document.getElementById("stuChoiceHub");
  if (hub) hub.classList.toggle("hidden", tab !== "home");
  ["Home", "Chapters", "Exams", "History"].forEach(k => {
    const b = document.getElementById(`btnStu${k}Tab`);
    if (b) b.classList.toggle("active", k.toLowerCase() === tab);
  });
}
function switchTeacherDashTab(tab) {
  ["org", "summary", "students", "progress", "quiz", "add"].forEach(k => {
    const cap = k === "add" ? "AddStu" : k === "org" ? "Org" : k.charAt(0).toUpperCase() + k.slice(1);
    const v = document.getElementById(`tch${cap}View`), b = document.getElementById(`btnTch${cap}Tab`);
    if (v) v.classList.toggle("hidden", k !== tab);
    if (b) b.classList.toggle("active", k === tab);
  });
  if (tab === "org") renderTeacherOrg();
}
function switchAdminTab(tab) {
  ["org", "builder", "chapters", "exams", "progress", "quiz", "students", "teachers", "session", "notices", "settings"].forEach(k => {
    const cap = k === "org" ? "Org" : k.charAt(0).toUpperCase() + k.slice(1);
    const v = document.getElementById(`adm${cap}View`), b = document.getElementById(`btnAdm${cap}Tab`);
    if (v) v.classList.toggle("hidden", k !== tab);
    if (b) b.classList.toggle("active", k === tab);
  });
  if (tab === "builder") renderAdminSubjectExplorer();
  if (tab === "org") renderAdminOrg();
  if (tab === "session") renderAdminSession();
}
function updateCredentialButtons() {
  document.querySelectorAll("#tchStudentsView [data-i18n='btnShowCreds'], #admStudentsView [data-i18n='btnShowCreds'], #admTeachersView [data-i18n='btnShowCreds']").forEach(b => {
    b.textContent = t(showCredentials ? "btnHideCreds" : "btnShowCreds");
  });
}
function toggleCredentialVisibility() {
  showCredentials = !showCredentials;
  updateCredentialButtons();
  if (currentTeacher) renderTeacherDash();
  if (isAdmin) renderAdminDash();
}

/* ==================== STUDENT AUTH & DASHBOARD ==================== */
document.getElementById("studentRegisterForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("stuRegName").value.trim();
  const school = document.getElementById("stuRegSchool").value.trim();
  const studentClass = document.getElementById("stuRegClass").value;
  const phone = document.getElementById("stuRegPhone").value.trim();
  const birthYear = document.getElementById("stuRegBirthYear").value.trim();
  if (!name || !school || !studentClass || !/^[0-9]{10}$/.test(phone) || !/^[0-9]{4}$/.test(birthYear)) {
    showMsg("studentMessage", t("msgFillFields"), "error"); return;
  }
  const userId = gen5(), password = gen5();
  const rec = { action: "registerStudent", userId, password, name, studentClass, school, phone, birthYear, addedBy: "Self", createdAt: nowStr() };
  const ok = await postApiVerified(rec, d => d.students.some(s => s.userId === userId));
  if (!demoMode) db.students.unshift(rec);
  document.getElementById("stuOutId").textContent = userId;
  document.getElementById("stuOutPass").textContent = password;
  document.getElementById("stuCredCard").classList.remove("hidden");
  showMsg("studentMessage", `${t("msgRegistered")} ${t("lblShortUid")}: ${userId} | ${t("lblShortPass")}: ${password}${ok ? "" : " (" + t("offlineSaved") + ")"}`, "success");
  lastDbSignature = dbSignature(db);
  e.target.reset();
});

document.getElementById("studentLoginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = document.getElementById("stuLoginId").value.trim().toUpperCase();
  const pass = document.getElementById("stuLoginPass").value.trim().toUpperCase();
  const btn = e.target.querySelector("button[type=submit]");
  if (btn) { btn.disabled = true; btn.textContent = "…"; }
  const ok = await syncAll();
  if (btn) { btn.disabled = false; btn.textContent = t("btnStuLogin"); }
  if (!ok && SETTINGS.demoMode === "off") { showMsg("studentMessage", t("syncOffline"), "error"); return; }
  const stu = db.students.find(s => String(s.userId).trim().toUpperCase() === id && String(s.password).trim().toUpperCase() === pass);
  if (!stu) { showMsg("studentMessage", t("msgInvalidLogin"), "error"); return; }
  currentStudent = stu;
  updateHomeBottomNav();
  stuNav = { view: "subjects", subject: "", chapterNo: "", mode: "learn" };
  postApi({ action: "logAccess", timestamp: nowStr(), role: "Student", userId: stu.userId, name: stu.name, studentClass: stu.studentClass, school: stu.school }).catch(() => {});
  document.getElementById("studentAuthView").classList.add("hidden");
  document.getElementById("studentExamRunner").classList.add("hidden");
  document.getElementById("studentExamResult").classList.add("hidden");
  document.getElementById("studentDashView").classList.remove("hidden");
  switchStudentDashTab("home");
  renderStudentDash();
});

document.getElementById("studentForgotForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const phone = document.getElementById("stuForgotPhone").value.trim();
  const pin = document.getElementById("stuForgotPin").value.trim();
  if (!/^[0-9]{10}$/.test(phone) || !/^[0-9]{4}$/.test(pin)) {
    showMsg("studentMessage", t("msgInvalidMobilePin"), "error"); return;
  }
  await syncAll();
  const m = db.students.filter(s => String(s.phone || "").replace(/\D/g, "").slice(-10) === phone && String(s.birthYear || "").trim() === pin);
  if (!m.length) { showMsg("studentMessage", t("msgNoMatch"), "error"); return; }
  showMsg("studentMessage", t("msgFound") + " " + m.map(x => `${x.name} (${fmtClass(x.studentClass)}) — ID: ${x.userId} | Pass: ${x.password}`).join(" • "), "success");
});

function studentLogout() {
  currentStudent = null;
  updateHomeBottomNav();
  stuNav = { view: "subjects", subject: "", chapterNo: "", mode: "learn" };
  examRunning = false;
  activeExam = null;
  if (examTimerInt) { clearInterval(examTimerInt); examTimerInt = null; }
  ["studentDashView", "studentExamRunner", "studentExamResult"].forEach(id => document.getElementById(id).classList.add("hidden"));
  document.getElementById("studentAuthView").classList.remove("hidden");
}
function baseChapterTitle(title) {
  return String(title || "").replace(/\s*[—–-]\s*Module\s*\d+\s*$/i, "").trim();
}
const CLASS_GOOGLE_SITES = {
  "Class 1": "https://sites.google.com/view/shikhasahay/class-1",
  "Class 2": "https://sites.google.com/view/shikhasahay/class-2",
  "Class 3": "https://sites.google.com/view/shikhasahay/class-3",
  "Class 4": "https://sites.google.com/view/shikhasahay/class-4",
  "Class 5": "https://sites.google.com/view/shikhasahay/class-5",
  "Class 6": "https://sites.google.com/view/tarachandclass6/home",
  "Class 7": "https://sites.google.com/view/tarachandclass7/home",
  "Class 8": "https://sites.google.com/view/tarachandclass8/home",
  "Class 9": "https://sites.google.com/view/shikhasahay/class-9",
  "Class 10": "https://sites.google.com/view/shikhasahay/class-10"
};
function getStudentGoogleSiteUrl() {
  if (!currentStudent) return "https://sites.google.com/view/shikhasahay/home";
  const raw = String(currentStudent.studentClass || "").trim();
  const key = /^class\s*\d+$/i.test(raw) ? "Class " + raw.replace(/\D+/g, "") : raw;
  return CLASS_GOOGLE_SITES[key] || "https://sites.google.com/view/shikhasahay/home";
}
function openStudentExtraLearn() {
  const url = getStudentGoogleSiteUrl();
  if (currentStudent) {
    postApi({
      action: "logAccess", timestamp: nowStr(), role: "Student",
      userId: currentStudent.userId, name: currentStudent.name,
      studentClass: currentStudent.studentClass, school: currentStudent.school,
      cluster: "ExtraLearn", district: "-"
    }).catch(() => {});
  }
  window.open(url, "_blank", "noopener");
}
function renderExamReviewBox() {
  const box = document.getElementById("resReviewBox");
  if (!box) return;
  if (!activeQuestions || !activeQuestions.length) { box.classList.add("hidden"); return; }
  const items = activeQuestions.map((q, idx) => {
    const ua = String(userAnswers[idx] || "").trim().toUpperCase();
    const ca = String(q._correctValue || q.answer || "").trim().toUpperCase();
    const ok = Boolean(ua && ca && ua === ca);
    const opts = Array.isArray(q._shuffledOpts) ? q._shuffledOpts : [];
    const pickObj = opts.find(o => String(o.value).toUpperCase() === ua);
    const corrObj = opts.find(o => String(o.value).toUpperCase() === ca);
    const yourTxt = pickObj ? `${pickObj.label}: ${plainMathText(pickObj.text)}` : (ua || "—");
    const corrTxt = corrObj ? `${corrObj.label}: ${plainMathText(corrObj.text)}` : (ca || "—");
    return `<div class="review-item">
      <div class="review-q">Q${idx + 1}. ${fmtMath(q.question)}</div>
      <div class="${ok ? "review-ok" : "review-bad"}">${ok ? "✓" : "✕"} ${esc(t("lblYourAnswer"))}: ${esc(yourTxt)}${ok ? "" : ` · ${esc(t("lblCorrectAnswer"))}: ${esc(corrTxt)}`}</div>
    </div>`;
  }).join("");
  box.innerHTML = `<strong style="display:block;margin-bottom:6px;">${esc(t("reviewHeading").replace("{n}", String(activeQuestions.length)))}</strong>${items}`;
  box.classList.remove("hidden");
}
function openStudentLearn() {
  stuNav.view = "subjects";
  stuNav.subject = "";
  stuNav.chapterNo = "";
  stuNav.mode = "learn";
  switchStudentDashTab("chapters");
  renderStudentDash();
}
function openStudentSubject(subject) {
  stuNav.view = "chapters";
  stuNav.subject = String(subject || "");
  stuNav.chapterNo = "";
  stuNav.mode = "learn";
  switchStudentDashTab("chapters");
  renderStudentDash();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function openStudentChapter(chapterNo) {
  rememberChapter(stuNav.subject, chapterNo);
  stuNav.view = "detail";
  stuNav.chapterNo = String(chapterNo || "1");
  stuNav.mode = "learn";
  renderStudentDash();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function setStudentChapterMode(mode) {
  stuNav.mode = mode === "test" ? "test" : "learn";
  renderStudentDash();
}
function backToSubjects() {
  stuNav.view = "subjects";
  stuNav.subject = "";
  stuNav.chapterNo = "";
  renderStudentDash();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function backToChapters() {
  stuNav.view = "chapters";
  stuNav.chapterNo = "";
  renderStudentDash();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function getStudentData() {
  if (!currentStudent) return null;
  const cls = normalizeClassKey(currentStudent.studentClass);
  const myClassCh = db.chapters.filter(c => normalizeClassKey(c.studentClass) === cls && c.active !== "No" && !isPlaceholderChapter(c));
  const myDoneIds = new Set(db.chapterProgress
    .filter(p => String(p.userId).trim().toUpperCase() === String(currentStudent.userId).trim().toUpperCase())
    .map(p => String(p.chapterId || p.chapterTitle)));
  const myExams = db.exams.filter(ex => normalizeClassKey(ex.studentClass) === cls && ex.active !== "No");
  const myRes = db.quizResults.filter(r => String(r.userId).trim().toUpperCase() === String(currentStudent.userId).trim().toUpperCase());
  const pcts = myRes.map(r => parseScore(r.score)).filter(Boolean).map(x => x.pct);
  const avgPct = pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) + "%" : "—";
  return { cls, myClassCh, myDoneIds, myExams, myRes, avgPct };
}
function renderStudentDash() {
  const data = getStudentData();
  if (!data) return;
  const { cls, myClassCh, myDoneIds, myExams, myRes, avgPct } = data;
  document.getElementById("stuDashName").textContent = `${t("homeWelcome")} ${currentStudent.name}`;
  document.getElementById("stuDashMeta").textContent = `${fmtClass(currentStudent.studentClass)} • ${currentStudent.school} • ID: ${currentStudent.userId}`;
  document.getElementById("stuStatChRead").textContent = myDoneIds.size;
  document.getElementById("stuStatChTotal").textContent = myClassCh.length;
  document.getElementById("stuStatExams").textContent = myRes.length;
  document.getElementById("stuStatAvg").textContent = avgPct;

  // Subject -> Chapter -> Modules + Test Sets maps
  const subjMap = {};
  myClassCh.forEach(c => {
    const sKey = String(c.subject || "General").trim();
    if (!subjMap[sKey]) subjMap[sKey] = {};
    const chKey = normalizeChapterNo(c.chapterNo);
    if (!subjMap[sKey][chKey]) subjMap[sKey][chKey] = { chapterNo: chKey, modules: [] };
    subjMap[sKey][chKey].modules.push(c);
  });
  const examBySubjCh = {};
  myExams.forEach(ex => {
    const sKey = String(ex.subject || "General").trim();
    const chKey = normalizeChapterNo(ex.chapter);
    if (!examBySubjCh[sKey]) examBySubjCh[sKey] = {};
    if (!examBySubjCh[sKey][chKey]) examBySubjCh[sKey][chKey] = [];
    examBySubjCh[sKey][chKey].push(ex);
  });
  const subjKeys = Object.keys(subjMap).sort((a, b) => a.localeCompare(b));
  // Include subjects that only have test papers
  Object.keys(examBySubjCh).forEach(s => { if (!subjMap[s]) { subjMap[s] = {}; if (!subjKeys.includes(s)) subjKeys.push(s); } });
  subjKeys.sort((a, b) => a.localeCompare(b));

  // Home view — subjects only (no chapter list here)
  const totalChapters = Object.values(subjMap).reduce((n, o) => n + Object.keys(o).length, 0);
  const progressPct = totalChapters ? Math.min(100, Math.round((myDoneIds.size / totalChapters) * 100)) : 0;
  const homeEl = document.getElementById("stuHomeView");
  let resume = null;
  try { resume = JSON.parse(localStorage.getItem(lastChapterKey()) || "null"); } catch {}
  const resumeValid = resume && (db.chapters || []).some(c => normalizeClassKey(c.studentClass) === cls
    && String(c.subject || "").trim().toLowerCase() === String(resume.subject || "").trim().toLowerCase()
    && normalizeChapterNo(c.chapterNo) === normalizeChapterNo(resume.chapterNo) && c.active !== "No");
  const nextUnfinished = (db.chapters || []).find(c => normalizeClassKey(c.studentClass) === cls
    && c.active !== "No" && !isPlaceholderChapter(c) && !myDoneIds.has(String(c.chapterId || c.title)));
  const contSubject = resumeValid ? resume.subject : (nextUnfinished ? nextUnfinished.subject : "");
  const contCh = resumeValid ? normalizeChapterNo(resume.chapterNo) : (nextUnfinished ? normalizeChapterNo(nextUnfinished.chapterNo) : "");
  const ach = studentAchievements();
  const circ = 2 * Math.PI * 26;
  if (homeEl) homeEl.innerHTML = (contSubject && contCh ? `<div class="continue-card">
      <div><div class="continue-title">🚀 ${esc(t("continueTitle"))}</div>
        <div class="continue-meta">${esc(contSubject)} · ${esc(t("lblChPrefix"))} ${esc(contCh)}</div></div>
      <button class="btn btn-primary btn-sm-exit" type="button" onclick="${resumeValid ? "resumeLastChapter()" : `openStudentSubject('${jsAttr(contSubject)}');openStudentChapter('${jsAttr(contCh)}')`}">${esc(t("btnResume"))} →</button>
    </div>` : "") + `<div class="home-grid">
    <div class="lms-card">
      <span class="lms-badge">${esc(t("lblYourProgress"))}</span>
      <div class="ring-wrap">
        <svg class="progress-ring" viewBox="0 0 66 66" aria-hidden="true">
          <circle class="progress-ring-bg" cx="33" cy="33" r="26"></circle>
          <circle class="progress-ring-fill" cx="33" cy="33" r="26" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${(circ * (1 - progressPct / 100)).toFixed(1)}"></circle>
        </svg>
        <div><span class="progress-ring-label">${progressPct}%</span>
          <div class="subtitle">${myDoneIds.size} / ${totalChapters} · ${esc(t("homeProgressTitle"))}</div></div>
      </div>
      <div class="badge-strip">${ach.map(a => `<span class="ach-chip${a.on ? "" : " locked"}">${a.icon} ${esc(a.label)}</span>`).join("")}</div>
      <p class="subtitle" style="margin-top:6px;">${esc(t("homeMarkDone"))}</p>
      <div class="toolbar" style="margin-top:6px;">
        <button class="btn btn-secondary" type="button" onclick="openStudentLearn()">📚 ${esc(t("homeBrowse"))}</button>
        <button class="btn btn-primary" type="button" onclick="switchStudentDashTab('exams')">📝 ${esc(t("homeTakeExam"))}</button>
      </div>
    </div>
    <div class="lms-card">
      <span class="lms-badge">${t("homeQuickTitle")}</span>
      <div class="quick-list">
        ${subjKeys.slice(0, 4).map(s => `<div class="quick-item"><span>📘 ${esc(s)}</span><button class="btn btn-outline btn-sm-exit" type="button" onclick="openStudentSubject('${jsAttr(s)}')">${esc(t("openChapters"))}</button></div>`).join("") || `<p class="subtitle">${esc(t("homeNoContent"))}</p>`}
      </div>
    </div>
  </div>`;

  // Learn banner follows the current drill-down level
  const learnBanner = document.getElementById("stuLearnBanner");
  if (learnBanner) {
    const crumbs = [];
    if (stuNav.view !== "subjects") crumbs.push(`<button type="button" class="btn btn-outline btn-sm-exit" onclick="backToSubjects()">${esc(t("crumbAllSubjects"))}</button>`);
    if (stuNav.view === "detail") crumbs.push(`<button type="button" class="btn btn-outline btn-sm-exit" onclick="backToChapters()">${esc(t("allChapters"))}</button>`);
    const title = stuNav.view === "subjects" ? `${esc(cls)} — ${esc(t("subjectsTitle"))}`
      : stuNav.view === "chapters" ? `${esc(fmtClass(cls))} → ${esc(stuNav.subject)}`
      : `${esc(fmtClass(cls))} → ${esc(stuNav.subject)} → ${esc(t("lblChapter"))} ${esc(stuNav.chapterNo)}`;
    const sub = stuNav.view === "subjects" ? esc(t("subjectsSub"))
      : stuNav.view === "chapters" ? `${esc(t("subjectsSub"))} (${esc(t("sortedAscBadge"))})`
      : esc(t("chooseLearnTest"));
    learnBanner.innerHTML = `<div>
      <div class="crumb-bar">${crumbs.join("")}<span class="crumb-current">${title}</span></div>
      <p class="subtitle">${sub}</p>
    </div>
    <button type="button" class="btn btn-secondary" onclick="refreshAllAndRender('student')">${esc(t("btnRefresh"))}</button>`;
  }

  let chaptersHtml = "";
  if (!subjKeys.length) {
    chaptersHtml = `<p class="subtitle">${esc(t("msgNoChapters"))}</p>`;
  } else if (stuNav.view === "subjects") {
    // LEVEL 1: Subjects ONLY — no chapters shown yet
    chaptersHtml = `<div class="subject-grid">${subjKeys.map(sKey => {
      const chKeys = Object.keys(subjMap[sKey] || {}).sort(compareChapterVal);
      const doneCount = chKeys.filter(ch => (subjMap[sKey][ch].modules || []).some(m => myDoneIds.has(String(m.chapterId || m.title)))).length;
      const paperCount = chKeys.reduce((n, ch) => n + ((examBySubjCh[sKey] && examBySubjCh[sKey][ch]) || []).length, 0);
      const pct = chKeys.length ? Math.round((doneCount / chKeys.length) * 100) : 0;
      return `<button type="button" class="subject-card" onclick="openStudentSubject('${jsAttr(sKey)}')">
        <div class="subject-card-top"><span class="subject-icon" aria-hidden="true">📘</span><span class="lms-badge">${chKeys.length} ${esc(t("unitChapters"))}</span></div>
        <strong>${esc(sKey)}</strong>
        <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
        <span class="subtitle">${doneCount}/${chKeys.length} ${esc(t("readProgressShort"))} · ${paperCount} ${esc(t("unitTests"))}</span>
        <span class="subject-open">${esc(t("openChapters"))}</span>
      </button>`;
    }).join("")}</div>`;
  } else if (stuNav.view === "chapters") {
    // LEVEL 2: Chapters of the selected subject ONLY, sorted 1 → last
    const sKey = stuNav.subject;
    const chKeys = Object.keys(subjMap[sKey] || {}).sort(compareChapterVal);
    chaptersHtml = chKeys.length ? `<div class="chapter-option-grid">${chKeys.map(chKey => {
      const chData = subjMap[sKey][chKey];
      const mods = chData.modules.slice().sort((a, b) =>
        moduleSortNum(a.module) - moduleSortNum(b.module) || String(a.title || "").localeCompare(String(b.title || ""), undefined, { numeric: true }));
      const title = baseChapterTitle(mods[0] ? mods[0].title : `${sKey} ${t("lblChapter")} ${chKey}`);
      const done = mods.length > 0 && mods.some(m => myDoneIds.has(String(m.chapterId || m.title)));
      const tests = (examBySubjCh[sKey] && examBySubjCh[sKey][chKey]) || [];
      return `<button type="button" class="chapter-card" onclick="openStudentChapter('${jsAttr(chKey)}')">
        <span class="lms-badge ${done ? "done-badge" : ""}">${esc(t("lblChapter"))} ${esc(chKey)} ${done ? "✓" : ""}</span>
        <strong>${fmtMath(title)}</strong>
        <span class="subtitle">${mods.length} ${esc(t("unitModules"))} · ${tests.length} ${esc(t("unitTests"))}</span>
        <span class="subject-open">${esc(t("chooseLearnTest"))}</span>
      </button>`;
    }).join("")}</div>` : `<p class="subtitle">${esc(t("msgNoChapters"))}</p>`;
  } else {
    // LEVEL 3: Chapter detail with TWO options — LEARN and TEST
    const sKey = stuNav.subject, chKey = stuNav.chapterNo;
    const mods = ((subjMap[sKey] && subjMap[sKey][chKey] && subjMap[sKey][chKey].modules) || []).slice().sort((a, b) =>
      moduleSortNum(a.module) - moduleSortNum(b.module) || String(a.title || "").localeCompare(String(b.title || ""), undefined, { numeric: true }));
    const chSets = ((examBySubjCh[sKey] && examBySubjCh[sKey][chKey]) || []).slice()
      .sort((a, b) => String(a.title || "").localeCompare(String(b.title || ""), undefined, { numeric: true }));
    const chapterTitle = baseChapterTitle(mods[0] ? mods[0].title : `${sKey} ${t("lblChapter")} ${chKey}`);
    const isLearn = stuNav.mode !== "test";
    const learnBody = mods.length ? `<div class="mod-list">${mods.map((m, mIdx) => {
      const isDone = myDoneIds.has(String(m.chapterId || m.title));
      const modLabel = fmtModule(m.module);
      const linkBtn = m.contentUrl ? `<a href="${esc(sanitizeHttpUrl(m.contentUrl))}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm-exit">${esc(t("btnOpen"))} ${esc(modLabel)}</a>` : "";
      return `<div class="mod-tile">
        <span class="lms-badge ${isDone ? "done-badge" : ""}">${esc(modLabel)} ${isDone ? "✓" : ""}</span>
        <strong style="font-size:0.88rem;">${fmtMath(m.title)}</strong>
        ${m.notes ? `<span class="subtitle">${esc(m.notes)}</span>` : ""}
        <div class="toolbar">
          <button class="btn btn-outline btn-sm-exit" type="button" onclick="openLesson('${jsAttr(m.chapterId)}')">${esc(t("btnReadLesson"))}</button>
          ${linkBtn}
          ${isDone ? `<span class="lms-badge done-badge">${esc(t("btnReadDone"))}</span>` : `<button class="btn-ok-sm" type="button" onclick="markChapterDone('${jsAttr(m.chapterId)}','${jsAttr(m.subject)}','${jsAttr(m.title)}')">${esc(t("btnMarkRead"))}</button>`}
        </div>
      </div>`;
    }).join("")}</div>` : `<p class="subtitle">${esc(t("noModulesForChapter"))}</p>`;
    const testBody = chSets.length ? `<div class="card-grid">${chSets.map(ex => `
      <div class="lms-card">
        <span class="lms-badge">${esc(ex.subject)} • ${esc(ex.chapter)}${ex.setName ? " • " + esc(ex.setName) : ""}</span>
        <strong>${fmtMath(ex.title)}</strong>
        <p class="subtitle">${(ex.questions || []).length ? (ex.questions || []).length + " " + t("lblQuestions") + " • " : "HTML/Folder Test • "}${ex.timeMin || 15} ${t("lblMin")} • ${t("lblPassPct")} ${ex.passPct || 40}%</p>
        ${ex.externalUrl ? `<a href="${esc(sanitizeHttpUrl(ex.externalUrl))}" target="_blank" rel="noopener" class="btn btn-primary">${esc(t("btnOpenTest"))}</a>` : `<button class="btn btn-primary" type="button" onclick="startBuiltInExam('${jsAttr(ex.examId)}')">${esc(t("btnStartExam"))}</button>`}
      </div>`).join("")}</div>` : `<p class="subtitle">${esc(t("noTestsForChapter"))}</p>`;
    chaptersHtml = `<div class="subj-block">
      <div class="subj-header"><span class="subj-title">📘 ${esc(sKey)} · ${esc(t("lblChapter"))} ${esc(chKey)}</span><span class="lms-badge">${fmtMath(chapterTitle)}</span></div>
      <div class="choice-hub chapter-choice-hub">
        <button type="button" class="choice-card choice-learn" onclick="setStudentChapterMode('learn')">
          <div class="choice-icon" aria-hidden="true">📚</div>
          <div class="choice-title">${esc(t("chapterLearnTitle"))}</div>
          <div class="choice-sub">${esc(t("chapterLearnSub"))}</div>
        </button>
        <button type="button" class="choice-card choice-test" onclick="setStudentChapterMode('test')">
          <div class="choice-icon" aria-hidden="true">📝</div>
          <div class="choice-title">${esc(t("chapterTestTitle"))}</div>
          <div class="choice-sub">${esc(t("chapterTestSub"))}</div>
        </button>
      </div>
      <div class="ch-block"><div class="ch-title">${isLearn ? esc(t("chapterLearnTitle")) : esc(t("chapterTestTitle"))} · ${esc(t("lblChapter"))} ${esc(chKey)}</div>
        ${isLearn ? learnBody : testBody}
      </div>
    </div>`;
  }
  document.getElementById("stuChaptersList").innerHTML = chaptersHtml;

  const sortedMyExams = myExams.slice().sort((a, b) =>
    compareChapterVal(a.chapter, b.chapter) ||
    String(a.subject || "").localeCompare(String(b.subject || "")) ||
    String(a.title || "").localeCompare(String(b.title || ""), undefined, { numeric: true })
  );
  document.getElementById("stuExamsList").innerHTML = sortedMyExams.length ? sortedMyExams.map(ex => `
    <div class="lms-card">
      <span class="lms-badge">${esc(ex.subject)} • ${esc(ex.chapter)}${ex.setName ? " • " + esc(ex.setName) : ""}</span>
      <strong>${fmtMath(ex.title)}</strong>
      <p class="subtitle">${(ex.questions || []).length ? (ex.questions || []).length + " " + t("lblQuestions") + " • " : "HTML/Folder Test • "}${ex.timeMin || 15} ${t("lblMin")} • ${t("lblPassPct")} ${ex.passPct || 40}%</p>
      ${ex.externalUrl ? `<a href="${esc(sanitizeHttpUrl(ex.externalUrl))}" target="_blank" rel="noopener" class="btn btn-primary">${esc(t("btnOpenTest"))}</a>` : `<button class="btn btn-primary" type="button" onclick="startBuiltInExam('${jsAttr(ex.examId)}')">${esc(t("btnStartExam"))}</button>`}
    </div>`).join("") : `<p class="subtitle">${esc(t("msgNoExams"))}</p>`;

  document.getElementById("stuHistoryBody").innerHTML = myRes.length ? myRes.map((r, i) => `
    <tr><td>${i + 1}</td><td>${esc(r.timestamp)}</td><td>${esc(r.subject)}</td><td>${fmtMath(r.quizTitle)}</td><td>${scoreBadge(r.score)}</td><td>${statusBadge(r.status)}</td></tr>
  `).join("") : `<tr><td colspan="6" class="empty-cell">${esc(t("msgNoHistory"))}</td></tr>`;
}

async function markChapterDone(chapterId, subject, title) {
  if (!currentStudent) return;
  const key = String(chapterId || title);
  if (db.chapterProgress.some(p => String(p.userId).toUpperCase() === String(currentStudent.userId).toUpperCase() && String(p.chapterId || p.chapterTitle) === key)) {
    renderStudentDash(); closeLesson(); return;
  }
  const rec = {
    action: "logChapterProgress", timestamp: nowStr(),
    userId: currentStudent.userId, name: currentStudent.name,
    studentClass: currentStudent.studentClass, school: currentStudent.school,
    subject, chapterId, chapterTitle: title, status: "Completed"
  };
  db.chapterProgress.unshift(rec);
  renderStudentDash();
  closeLesson();
  lastDbSignature = dbSignature(db);
  try { await postApi(rec); } catch { toast(t("offlineSaved"), "warn"); }
}

function openLesson(chapterId) {
  const c = db.chapters.find(x => x.chapterId === chapterId);
  if (!c) return;
  rememberChapter(c.subject, normalizeChapterNo(c.chapterNo));
  document.getElementById("lessonBadge").textContent = `${fmtClass(c.studentClass)} · ${c.subject} · ${t("lblChPrefix")} ${normalizeChapterNo(c.chapterNo)}`;
  document.getElementById("lessonTitle").textContent = c.title;
  const built = c.builtin && BUILTIN_LESSONS[c.builtin];
  document.getElementById("lessonBody").innerHTML = built || `<h3>${esc(c.title)}</h3>
    <p>${esc(c.notes || t("lessonFallback"))}</p>
    ${c.contentUrl ? `<p><a href="${esc(sanitizeHttpUrl(c.contentUrl))}" target="_blank" rel="noopener" class="btn btn-secondary">${esc(t("lessonOpenExternal"))} ↗</a></p>` : ""}`;
  const data = getStudentData();
  const done = data && data.myDoneIds.has(String(c.chapterId || c.title));
  const btn = document.getElementById("lessonMarkBtn");
  btn.textContent = t(done ? "lessonAlreadyRead" : "lessonMarkRead");
  btn.disabled = !!done;
  btn.onclick = () => markChapterDone(c.chapterId, c.subject, c.title);
  document.getElementById("lessonModal").classList.remove("hidden");
  document.body.style.overflow = "hidden";
}
function closeLesson() {
  const m = document.getElementById("lessonModal");
  if (m) m.classList.add("hidden");
  document.body.style.overflow = "";
}
document.getElementById("lessonModal").addEventListener("click", (e) => {
  if (e.target.id === "lessonModal") closeLesson();
});

/* ==================== BUILT-IN EXAM RUNNER ==================== */
function prepareShuffledQuestion(q) {
  const copy = Object.assign({}, q);
  const letters = ["A", "B", "C", "D"];
  if (copy.type === "TF" || !Array.isArray(copy.options) || !copy.options.length) {
    const tfOpts = shuffle([
      { label: "T", value: "True", text: "True" },
      { label: "F", value: "False", text: "False" }
    ]);
    copy._shuffledOpts = tfOpts;
    copy._correctValue = String(copy.answer || "").trim().toLowerCase() === "false" ? "False" : "True";
  } else {
    const rawOpts = copy.options.slice();
    const ansRaw = String(copy.answer || "").trim().toUpperCase();
    let ansIdx = letters.indexOf(ansRaw);
    if (ansIdx === -1 || ansIdx >= rawOpts.length) {
      ansIdx = rawOpts.findIndex(o => String(o || "").trim().toUpperCase() === ansRaw);
    }
    const paired = rawOpts.map((text, idx) => ({ text: text || `Option ${letters[idx] || idx + 1}`, isCorrect: idx === ansIdx }));
    const shuffled = shuffle(paired);
    copy._shuffledOpts = shuffled.map((item, idx) => ({
      label: letters[idx] || String(idx + 1), value: letters[idx] || String(idx + 1),
      text: item.text, isCorrect: item.isCorrect
    }));
    const correct = copy._shuffledOpts.find(o => o.isCorrect);
    copy._correctValue = correct ? correct.value : ansRaw;
  }
  return copy;
}
function startBuiltInExam(examId) {
  const ex = db.exams.find(x => x.examId === examId);
  if (!ex || !ex.questions || !ex.questions.length) { toast("Exam has no questions.", "error"); return; }
  activeExam = ex;
  submittingExam = false;
  document.getElementById("studentDashView").classList.add("hidden");
  document.getElementById("studentExamResult").classList.add("hidden");
  document.getElementById("studentExamRunner").classList.remove("hidden");
  document.getElementById("runExamTitle").textContent = ex.title;
  document.getElementById("runExamMeta").textContent = `${ex.subject} • ${ex.chapter} • ${ex.questions.length} ${t("lblQuestions")}`;
  document.getElementById("runResetAlert").classList.add("hidden");
  examRunning = true;
  examLeaveCount = 0;
  const sb = document.getElementById("runSubmitBtn");
  if (sb) { sb.disabled = false; sb.textContent = t("btnSubmitExam"); }
  resetRunnerQuestions(false);
  if (examTimerInt) { clearInterval(examTimerInt); examTimerInt = null; }
  const tb = document.getElementById("runTimer");
  if (Number(ex.timeMin) > 0) {
    examDeadline = Date.now() + Number(ex.timeMin) * 60000;
    tb.classList.remove("hidden");
    const tick = () => {
      const remain = Math.max(0, Math.ceil((examDeadline - Date.now()) / 1000));
      tb.textContent = String(Math.floor(remain / 60)).padStart(2, "0") + ":" + String(remain % 60).padStart(2, "0");
      tb.classList.toggle("urgent", remain <= 60);
      if (remain <= 0) {
        if (examTimerInt) { clearInterval(examTimerInt); examTimerInt = null; }
        showMsg("runResetAlert", t("msgTimeUp"), "warn");
        submitBuiltInExam();
      }
    };
    tick();
    examTimerInt = setInterval(tick, 250);
  } else {
    tb.classList.add("hidden");
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function resetRunnerQuestions(fromMin) {
  const rawPool = Array.isArray(activeExam.questions) ? activeExam.questions : [];
  activeQuestions = shuffle(rawPool).map(prepareShuffledQuestion);
  userAnswers = {};
  currentQIndex = 0;
  renderCurrentMcqCard();
  if (fromMin) {
    const alertEl = document.getElementById("runResetAlert");
    if (alertEl) {
      alertEl.textContent = t("msgTimeUp") === "" ? "" : "You left the exam screen twice! All questions have been reset.";
      alertEl.classList.remove("hidden");
    }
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
  const picked = userAnswers[currentQIndex];
  const opts = Array.isArray(q._shuffledOpts) ? q._shuffledOpts : [];
  const optsHtml = opts.map(o => `<button type="button" class="mcq-opt-pill ${picked === o.value ? "selected" : ""}" onclick="pickAns(${currentQIndex},'${jsAttr(o.value)}')"><span class="mcq-opt-key">${esc(o.label)}</span><span>${fmtMath(o.text)}</span></button>`).join("");
  const dotsHtml = activeQuestions.map((_, idx) => {
    const cls = ["q-dot-btn"];
    if (idx === currentQIndex) cls.push("current");
    else if (userAnswers[idx]) cls.push("answered");
    return `<button type="button" class="${cls.join(" ")}" onclick="jumpToQuestion(${idx})" aria-label="Question ${idx + 1}">${idx + 1}</button>`;
  }).join("");
  document.getElementById("runQArea").innerHTML = `
    <div class="mcq-hero-card">
      <div class="mcq-q-head">
        <span class="mcq-q-num">${esc(t("lblQuestionOf").replace("{a}", String(currentQIndex + 1)).replace("{b}", String(activeQuestions.length)))} • ${esc(q.type || "MCQ")}</span>
        <span class="mcq-q-marks">${q.marks || 1} Mark${(q.marks || 1) > 1 ? "s" : ""}</span>
      </div>
      <div class="mcq-q-text">${fmtMath(q.question)}</div>
      ${optsHtml}
    </div>
    <div class="q-jump-strip">${dotsHtml}</div>`;
  const prevBtn = document.getElementById("runPrevBtn"), nextBtn = document.getElementById("runNextBtn");
  if (prevBtn) prevBtn.disabled = currentQIndex === 0;
  if (nextBtn) nextBtn.disabled = currentQIndex >= activeQuestions.length - 1;
  updateAnsweredHud();
}
function pickAns(idx, val) {
  userAnswers[idx] = val;
  renderCurrentMcqCard();
}
document.addEventListener("visibilitychange", () => {
  if (!examRunning || !activeExam || document.hidden) return;
  const minReset = activeExam.minReset;
  if (minReset === false || minReset === "No") return;
  examLeaveCount++;
  const alertEl = document.getElementById("runResetAlert");
  if (examLeaveCount >= 2) {
    resetRunnerQuestions(true);
    if (alertEl) alertEl.textContent = currentLang === "bn"
      ? "আপনি দুইবার পরীক্ষার স্ক্রিন ছেড়েছেন! সব প্রশ্ন রিসেট হয়েছে।"
      : "You left the exam screen twice! All questions have been reset.";
  } else if (alertEl) {
    alertEl.textContent = currentLang === "bn"
      ? "সতর্কতা (১/২): আবার স্ক্রিন ছেড়ে গেলে সব প্রশ্ন রিসেট হবে!"
      : "Warning (1/2): Do not minimize or switch tabs again, or your exam will reset!";
    alertEl.classList.remove("hidden");
  }
});
document.addEventListener("keydown", (e) => {
  if (!examRunning || document.getElementById("studentExamRunner").classList.contains("hidden")) return;
  if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;
  const opts = (activeQuestions[currentQIndex] && activeQuestions[currentQIndex]._shuffledOpts) || [];
  if (/^[1-4]$/.test(e.key) && opts[Number(e.key) - 1]) { pickAns(currentQIndex, opts[Number(e.key) - 1].value); }
  else if (e.key === "ArrowLeft") { stepExamQuestion(-1); }
  else if (e.key === "ArrowRight") { stepExamQuestion(1); }
});
function exitExamRunner(force = false) {
  if (examRunning && !force && Object.keys(userAnswers).length > 0) {
    if (!window.confirm(t("msgExitConfirm"))) return;
  }
  examRunning = false;
  submittingExam = false;
  if (examTimerInt) { clearInterval(examTimerInt); examTimerInt = null; }
  document.getElementById("studentExamRunner").classList.add("hidden");
  document.getElementById("studentExamResult").classList.add("hidden");
  document.getElementById("studentDashView").classList.remove("hidden");
  renderStudentDash();
}
async function submitBuiltInExam() {
  if (!activeExam || !currentStudent || submittingExam) return;
  submittingExam = true;
  const sb = document.getElementById("runSubmitBtn");
  if (sb) { sb.disabled = true; sb.textContent = t("runSubmitting"); }
  examRunning = false;
  if (examTimerInt) { clearInterval(examTimerInt); examTimerInt = null; }
  const neg = Number(activeExam.negMarks) || 0;
  let got = 0, total = 0;
  activeQuestions.forEach((q, idx) => {
    const m = Number(q.marks) || 1;
    total += m;
    const ua = String(userAnswers[idx] || "").trim().toUpperCase();
    const ca = String(q._correctValue || q.answer || "").trim().toUpperCase();
    if (ua && ca && ua === ca) got += m;
    else if (ua && neg > 0) got -= neg;
  });
  got = Math.max(0, Math.round(got * 100) / 100);
  const pct = total ? Math.round((got / total) * 100) : 0;
  const status = pct >= (Number(activeExam.passPct) || 40) ? "Passed" : "Needs Practice";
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
  try { await postApi(rec); } catch { syncedOk = false; }
  document.getElementById("studentExamRunner").classList.add("hidden");
  document.getElementById("studentExamResult").classList.remove("hidden");
  document.getElementById("resScoreBig").textContent = `${got} / ${total} (${pct}%)`;
  document.getElementById("resStatusText").textContent = t(status === "Passed" ? "statusPassed" : "statusPractice");
  if (status === "Passed") celebratePass();
  document.getElementById("resStatusText").style.color = status === "Passed" ? "#86efac" : "#fde68a";
  const sm = document.getElementById("resSyncMsg");
  if (sm) sm.textContent = demoMode ? t("demoSaved") : (syncedOk ? t("syncedShort") : t("offlineSaved"));
  renderExamReviewBox();
  drawCertificate({
    name: currentStudent.name, userId: currentStudent.userId,
    studentClass: currentStudent.studentClass, school: currentStudent.school,
    quizTitle: activeExam.title, scoreText: `${got}/${total} (${pct}%)`, status, dateStr: nowStr()
  });
  lastDbSignature = dbSignature(db);
}
function fitText(ctx, text, x, y, maxSize, maxWidth, family = "Georgia, serif", weight = "bold") {
  let size = maxSize;
  do {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  } while (size > 14);
  ctx.fillText(text, x, y, maxWidth);
}
function drawCertificate(info) {
  const c = document.getElementById("certCanvas");
  const ctx = c.getContext("2d");
  const W = c.width, H = c.height;
  ctx.fillStyle = "#fffdf7"; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#8b0000"; ctx.lineWidth = 20; ctx.strokeRect(20, 20, W - 40, H - 40);
  ctx.strokeStyle = "#d4af37"; ctx.lineWidth = 4; ctx.strokeRect(48, 48, W - 96, H - 96);
  ctx.textAlign = "center";
  ctx.fillStyle = "#8b0000"; fitText(ctx, String(info.school || "SIDHI").toUpperCase(), W / 2, 130, 34, W - 180);
  ctx.fillStyle = "#1f2937"; fitText(ctx, "CERTIFICATE OF ACHIEVEMENT", W / 2, 240, 52, W - 180);
  ctx.fillStyle = "#4b5563"; ctx.font = "italic 24px Georgia, serif"; ctx.fillText("Presented to", W / 2, 300);
  ctx.fillStyle = "#8b0000"; fitText(ctx, info.name, W / 2, 370, 48, W - 200);
  ctx.fillStyle = "#111827"; fitText(ctx, `"${plainMathText(info.quizTitle)}"`, W / 2, 460, 28, W - 180);
  ctx.font = "bold 24px Arial, sans-serif";
  fitText(ctx, `ID: ${info.userId}  |  ${info.studentClass}  |  Score: ${info.scoreText}  |  ${info.status.toUpperCase()}`, W / 2, 560, 24, W - 160, "Arial, sans-serif");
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
    const img = c.toDataURL("image/jpeg", 0.95);
    pdf.addImage(img, "JPEG", 0, 0, 297, 210);
    pdf.save(`SIDHI_Cert_${(window._certInfo?.userId || "STU")}.pdf`);
  } else {
    toast("PDF library is unavailable offline — opening print dialog instead (choose 'Save as PDF').", "info");
    window.print();
  }
}

/* ==================== TEACHER PANEL ==================== */
document.getElementById("teacherRegisterForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const userId = gen5(), password = gen5();
  const rec = {
    action: "registerTeacher", userId, password,
    name: document.getElementById("tchRegName").value.trim(),
    school: document.getElementById("tchRegSchool").value.trim(),
    cluster: document.getElementById("tchRegCluster").value.trim(),
    district: document.getElementById("tchRegDistrict").value.trim(),
    phone: document.getElementById("tchRegPhone").value.trim(),
    birthYear: document.getElementById("tchRegBirthYear").value.trim(), createdAt: nowStr()
  };
  if (!rec.name || !rec.school || !rec.cluster || !rec.district || !/^[0-9]{10}$/.test(rec.phone) || !/^[0-9]{4}$/.test(rec.birthYear)) {
    showMsg("teacherAuthMessage", t("msgFillFields"), "error"); return;
  }
  const ok = await postApiVerified(rec, d => d.teachers.some(x => x.userId === userId));
  db.teachers.unshift(rec);
  document.getElementById("tchOutId").textContent = userId;
  document.getElementById("tchOutPass").textContent = password;
  document.getElementById("tchCredCard").classList.remove("hidden");
  showMsg("teacherAuthMessage", `${t("msgRegistered")} ${t("lblShortUid")}: ${userId} | ${t("lblShortPass")}: ${password}${ok ? "" : " (" + t("offlineSaved") + ")"}`, "success");
  lastDbSignature = dbSignature(db);
  e.target.reset();
});
document.getElementById("teacherLoginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = document.getElementById("tchLoginId").value.trim().toUpperCase();
  const pass = document.getElementById("tchLoginPass").value.trim().toUpperCase();
  const btn = e.target.querySelector("button[type=submit]");
  if (btn) { btn.disabled = true; btn.textContent = "…"; }
  const ok = await syncAll();
  if (btn) { btn.disabled = false; btn.textContent = t("btnTchLogin"); }
  if (!ok && SETTINGS.demoMode === "off") { showMsg("teacherAuthMessage", t("syncOffline"), "error"); return; }
  const tch = db.teachers.find(x => String(x.userId).trim().toUpperCase() === id && String(x.password).trim().toUpperCase() === pass);
  if (!tch) { showMsg("teacherAuthMessage", t("msgInvalidLogin"), "error"); return; }
  currentTeacher = tch;
  updateHomeBottomNav();
  document.getElementById("teacherAuthView").classList.add("hidden");
  document.getElementById("teacherDashboardView").classList.remove("hidden");
  renderTeacherDash();
});
document.getElementById("teacherForgotForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const phone = document.getElementById("tchForgotPhone").value.trim();
  const pin = document.getElementById("tchForgotPin").value.trim();
  if (!/^[0-9]{10}$/.test(phone) || !/^[0-9]{4}$/.test(pin)) { showMsg("teacherAuthMessage", t("msgInvalidMobilePin"), "error"); return; }
  await syncAll();
  const m = db.teachers.filter(x => String(x.phone || "").replace(/\D/g, "").slice(-10) === phone && String(x.birthYear || "").trim() === pin);
  if (!m.length) { showMsg("teacherAuthMessage", t("msgNoMatch"), "error"); return; }
  showMsg("teacherAuthMessage", t("msgFound") + " " + m.map(x => `${x.name} — ID: ${x.userId} | Pass: ${x.password}`).join(" • "), "success");
});
function teacherLogout() {
  currentTeacher = null;
  updateHomeBottomNav();
  document.getElementById("teacherDashboardView").classList.add("hidden");
  document.getElementById("teacherAuthView").classList.remove("hidden");
}
function emptyRow(colspan, msg) {
  return `<tr><td colspan="${colspan}" class="empty-cell">${esc(msg)}</td></tr>`;
}
function getAllOrgClasses() {
  const set = new Set();
  for (let i = 1; i <= 10; i++) set.add("Class " + i);
  (db.students || []).forEach(s => { if (s.studentClass) set.add(normalizeClassKey(s.studentClass)); });
  (db.chapters || []).forEach(c => { if (c.studentClass) set.add(normalizeClassKey(c.studentClass)); });
  (db.exams || []).forEach(e => { if (e.studentClass) set.add(normalizeClassKey(e.studentClass)); });
  (admCustomClasses || []).forEach(c => { if (c) set.add(normalizeClassKey(c)); });
  return Array.from(set).filter(Boolean).sort((a, b) => classSortNum(a) - classSortNum(b) || a.localeCompare(b, undefined, { numeric: true }));
}
function getSubjectsForOrg(cls) {
  const cKey = normalizeClassKey(cls), set = new Set();
  (db.chapters || []).forEach(c => { if (normalizeClassKey(c.studentClass) === cKey && c.subject) set.add(String(c.subject).trim()); });
  (db.exams || []).forEach(e => { if (normalizeClassKey(e.studentClass) === cKey && e.subject) set.add(String(e.subject).trim()); });
  return Array.from(set).filter(s => s && !/\(Subject Ready\)$/i.test(s)).sort((a, b) => a.localeCompare(b));
}
function syncFilterOptions(clsSel, subjSel) {
  const classes = getAllOrgClasses();
  const subjects = (clsSel && clsSel.value && clsSel.value !== "ALL") ? getSubjectsForOrg(clsSel.value) : Array.from(new Set([
    ...(db.chapters || []).map(c => String(c.subject || "").trim()),
    ...(db.exams || []).map(e => String(e.subject || "").trim())
  ])).filter(Boolean).sort((a, b) => a.localeCompare(b));
  const fill = (el, list, allLabel, isClass) => {
    if (!el) return;
    const cur = el.value || "ALL";
    el.innerHTML = `<option value="ALL">${esc(allLabel)}</option>` + list.map(x => `<option value="${escAttr(x)}">${esc(isClass ? fmtClass(x) : x)}</option>`).join("");
    el.value = list.includes(cur) ? cur : "ALL";
  };
  if (clsSel) fill(clsSel, classes, t("allClasses"), true);
  if (subjSel) fill(subjSel, subjects, t("allSubjects"));
}
function escAttr(s) { return esc(s).replace(/"/g, "&quot;"); }

/* ---------- Teacher Class → Subject → Progress / Results ---------- */
function openTchOrgClass(cls) {
  tchNav.view = "subjects"; tchNav.cls = normalizeClassKey(cls); tchNav.subject = ""; tchNav.mode = "progress";
  renderTeacherOrg();
}
function openTchOrgSubject(subj) {
  tchNav.view = "detail"; tchNav.subject = String(subj || ""); tchNav.mode = "progress";
  renderTeacherOrg();
}
function setTchOrgMode(mode) { tchNav.mode = mode === "results" ? "results" : "progress"; renderTeacherOrg(); }
function tchOrgBack() { tchNav.view = "subjects"; tchNav.subject = ""; renderTeacherOrg(); }
function tchOrgHome() { tchNav.view = "classes"; tchNav.cls = ""; tchNav.subject = ""; renderTeacherOrg(); }
function renderTeacherOrg() {
  if (!currentTeacher || !document.getElementById("tchOrgView")) return;
  const stus = db.students.filter(s => sameSchool(s.school, currentTeacher.school));
  const progs = db.chapterProgress.filter(p => sameSchool(p.school, currentTeacher.school));
  const qz = db.quizResults.filter(r => sameSchool(r.school, currentTeacher.school));
  const crumbs = [];
  if (tchNav.view !== "classes") crumbs.push(`<button type="button" class="btn btn-outline btn-sm-exit" onclick="tchOrgHome()">${esc(t("allClasses"))}</button>`);
  if (tchNav.view === "detail") crumbs.push(`<button type="button" class="btn btn-outline btn-sm-exit" onclick="tchOrgBack()">${esc(t("crumbAllSubjects"))}</button>`);
  const crumbBar = document.getElementById("tchOrgCrumbs");
  if (crumbBar) crumbBar.innerHTML = crumbs.join("");
  const titleEl = document.getElementById("tchOrgCrumbTitle"), subEl = document.getElementById("tchOrgCrumbSub");
  const cView = document.getElementById("tchOrgViewClasses"), sView = document.getElementById("tchOrgViewSubjects"), dView = document.getElementById("tchOrgViewDetail");
  cView.classList.add("hidden"); sView.classList.add("hidden"); dView.classList.add("hidden");
  const show = el => el.classList.remove("hidden");

  if (tchNav.view === "classes" || !tchNav.cls) {
    tchNav.view = "classes";
    show(cView);
    titleEl.textContent = t("tchOrgTitle");
    subEl.textContent = t("tchOrgSub");
    const clsList = Array.from(new Set([
      ...stus.map(s => normalizeClassKey(s.studentClass)),
      ...progs.map(p => normalizeClassKey(p.studentClass)),
      ...qz.map(r => normalizeClassKey(r.studentClass))
    ])).filter(Boolean).sort((a, b) => classSortNum(a) - classSortNum(b) || a.localeCompare(b, undefined, { numeric: true }));
    cView.innerHTML = clsList.length ? `<div class="subject-grid">${clsList.map(cls => {
      const clsStus = stus.filter(s => normalizeClassKey(s.studentClass) === cls);
      const clsProgs = progs.filter(p => normalizeClassKey(p.studentClass) === cls);
      const clsQz = qz.filter(r => normalizeClassKey(r.studentClass) === cls);
      const pcts = clsQz.map(r => parseScore(r.score)).filter(Boolean).map(x => x.pct);
      const avg = pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) + "%" : "—";
      return `<button type="button" class="subject-card org-card-class" onclick="openTchOrgClass('${jsAttr(cls)}')">
        <div class="subject-card-top"><span class="subject-icon" aria-hidden="true">🏫</span><span class="lms-badge">${clsStus.length} ${esc(t("statStudents"))}</span></div>
        <strong>${esc(fmtClass(cls))}</strong>
        <div class="org-pills"><span class="lms-badge">${clsProgs.length} ${esc(t("statReadingLogs"))}</span><span class="lms-badge">${clsQz.length} ${esc(t("statExamResults"))}</span><span class="lms-badge done-badge">${esc(t("statAvgScore"))}: ${avg}</span></div>
        <span class="subject-open">${esc(t("openSubjects"))}</span>
      </button>`;
    }).join("")}</div>` : `<p class="subtitle">${esc(t("msgNoStudents"))}</p>`;
    return;
  }
  const cls = tchNav.cls;
  const clsStus = stus.filter(s => normalizeClassKey(s.studentClass) === cls);
  const clsProgs = progs.filter(p => normalizeClassKey(p.studentClass) === cls);
  const clsQz = qz.filter(r => normalizeClassKey(r.studentClass) === cls);
  const subjList = Array.from(new Set([
    ...clsProgs.map(p => String(p.subject || "").trim()),
    ...clsQz.map(r => String(r.subject || "").trim()),
    ...getSubjectsForOrg(cls)
  ])).filter(Boolean).sort((a, b) => a.localeCompare(b));

  if (tchNav.view === "subjects" || !tchNav.subject) {
    tchNav.view = "subjects";
    show(sView);
    titleEl.textContent = `${fmtClass(cls)} — ${t("subjectsTitle")}`;
    subEl.textContent = t("tchOrgSub2");
    sView.innerHTML = subjList.length ? `<div class="chapter-option-grid">${subjList.map(subj => {
      const sProgs = clsProgs.filter(p => String(p.subject || "").trim().toLowerCase() === subj.toLowerCase());
      const sQz = clsQz.filter(r => String(r.subject || "").trim().toLowerCase() === subj.toLowerCase());
      const sChs = db.chapters.filter(c => normalizeClassKey(c.studentClass) === cls && String(c.subject || "").trim().toLowerCase() === subj.toLowerCase() && c.active !== "No" && !isPlaceholderChapter(c));
      const sExs = db.exams.filter(e => normalizeClassKey(e.studentClass) === cls && String(e.subject || "").trim().toLowerCase() === subj.toLowerCase() && e.active !== "No");
      const pcts = sQz.map(r => parseScore(r.score)).filter(Boolean).map(x => x.pct);
      const avg = pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) + "%" : "—";
      return `<button type="button" class="chapter-card org-card-subject" onclick="openTchOrgSubject('${jsAttr(subj)}')">
        <span class="lms-badge">📘 ${esc(subj)}</span>
        <strong>${esc(subj)}</strong>
        <div class="org-pills"><span class="lms-badge">${sChs.length} ${esc(t("statChapters"))}</span><span class="lms-badge">${sExs.length} ${esc(t("statExams"))}</span><span class="lms-badge">${sProgs.length} ${esc(t("statReadingLogs"))}</span><span class="lms-badge done-badge">${avg}</span></div>
        <span class="subject-open">${esc(t("chooseProgressResults"))}</span>
      </button>`;
    }).join("")}</div>` : `<p class="subtitle">${esc(t("msgNoChapters"))}</p>`;
    return;
  }

  const subj = tchNav.subject;
  show(dView);
  const sProgs = clsProgs.filter(p => String(p.subject || "").trim().toLowerCase() === subj.toLowerCase());
  const sQz = clsQz.filter(r => String(r.subject || "").trim().toLowerCase() === subj.toLowerCase());
  const sChs = db.chapters.filter(c => normalizeClassKey(c.studentClass) === cls && String(c.subject || "").trim().toLowerCase() === subj.toLowerCase() && c.active !== "No" && !isPlaceholderChapter(c));
  titleEl.textContent = `${fmtClass(cls)} → ${subj}`;
  subEl.textContent = t("chooseProgressResults");
  const isProgress = tchNav.mode !== "results";
  const progRows = clsStus.length ? clsStus.map(s => {
    const uid = String(s.userId).trim().toUpperCase();
    const mine = sProgs.filter(p => String(p.userId).trim().toUpperCase() === uid);
    const doneIds = new Set(mine.map(p => String(p.chapterId || p.chapterTitle)));
    const doneCount = sChs.filter(c => doneIds.has(String(c.chapterId || c.title))).length || mine.length;
    const pct = sChs.length ? Math.min(100, Math.round((doneCount / sChs.length) * 100)) : 0;
    const last = mine[0] ? mine[0].chapterTitle : "—";
    return `<tr><td><strong>${esc(s.name)}</strong></td><td class="mono">${esc(s.userId)}</td>
      <td>${doneCount}${sChs.length ? " / " + sChs.length : ""}</td>
      <td><div class="progress-bar" style="max-width:140px;"><div class="progress-fill" style="width:${pct}%"></div></div> <span class="subtitle">${pct}%</span></td>
      <td>${fmtMath(last)}</td><td>${statusBadge(mine[0] ? mine[0].status : "—")}</td></tr>`;
  }).join("") : emptyRow(6, t("msgNoStudents"));
  const pctsAll = sQz.map(r => parseScore(r.score)).filter(Boolean).map(x => x.pct);
  const avgAll = pctsAll.length ? Math.round(pctsAll.reduce((a, b) => a + b, 0) / pctsAll.length) + "%" : "—";
  const resRows = sQz.length ? sQz.map(r => `<tr><td>${esc(r.timestamp)}</td><td><strong>${esc(r.name)}</strong></td><td class="mono">${esc(r.userId)}</td>
    <td>${fmtMath(r.quizTitle)}</td><td>${scoreBadge(r.score)}</td><td>${statusBadge(r.status)}</td></tr>`).join("") : emptyRow(6, t("msgNoQuiz"));
  dView.innerHTML = `<div class="choice-hub chapter-choice-hub">
      <button type="button" id="btnTchOrgModeProgress" class="choice-card choice-learn" onclick="setTchOrgMode('progress')">
        <div class="choice-icon" aria-hidden="true">📊</div><div class="choice-title">${esc(t("orgProgressTitle"))}</div><div class="choice-sub">${esc(t("orgProgressSub"))}</div>
      </button>
      <button type="button" id="btnTchOrgModeResults" class="choice-card choice-test" onclick="setTchOrgMode('results')">
        <div class="choice-icon" aria-hidden="true">📝</div><div class="choice-title">${esc(t("orgResultsTitle"))}</div><div class="choice-sub">${esc(t("orgResultsSub"))}</div>
      </button>
    </div>
    <div class="lms-card">
      <div class="org-section-head"><strong>${isProgress ? esc(t("orgProgressTitle")) : esc(t("orgResultsTitle"))} · ${esc(subj)}</strong>
        <span class="lms-badge done-badge">${isProgress ? `${sProgs.length} ${esc(t("statReadingLogs"))}` : `${sQz.length} ${esc(t("statExamResults"))} · ${esc(t("statAvgScore"))} ${avgAll}`}</span></div>
      <div class="table-wrap"><table><thead><tr>${isProgress
        ? `<th>${esc(t("statStudents"))}</th><th>${esc(t("lblShortUid"))}</th><th>${esc(t("statChapters"))}</th><th>${esc(t("homeProgressTitle"))}</th><th>${esc(t("lblChNameOnly"))}</th><th>${esc(t("lblStatus"))}</th>`
        : `<th>${esc(t("lblDate"))}</th><th>${esc(t("statStudents"))}</th><th>${esc(t("lblShortUid"))}</th><th>${esc(t("admQuizTab"))}</th><th>${esc(t("lblScore"))}</th><th>${esc(t("lblStatus"))}</th>`}</tr></thead>
        <tbody>${isProgress ? progRows : resRows}</tbody></table></div>
    </div>`;
  if (currentLang === "bn") translateTableHeaders(true);
}
function renderTeacherDash() {
  if (!currentTeacher) return;
  document.getElementById("tchDashTitle").textContent = currentTeacher.name;
  document.getElementById("tchDashSub").textContent = `${currentTeacher.school} • ${currentTeacher.cluster}, ${currentTeacher.district}`;
  // FIX: normalised school matching (TARACHAND === TARACHAND MV SCHOOL)
  const stus = db.students.filter(s => sameSchool(s.school, currentTeacher.school));
  const progs = db.chapterProgress.filter(p => sameSchool(p.school, currentTeacher.school));
  const qz = db.quizResults.filter(r => sameSchool(r.school, currentTeacher.school));
  syncFilterOptions(document.getElementById("tchSumClassFilter"), document.getElementById("tchSumSubjectFilter"));
  syncFilterOptions(document.getElementById("tchProgClass"), document.getElementById("tchProgSubject"));
  syncFilterOptions(document.getElementById("tchQuizClass"), document.getElementById("tchQuizSubject"));
  const allScores = qz.map(r => parseScore(r.score)).filter(Boolean).map(x => x.pct);
  document.getElementById("tchStatStudents").textContent = stus.length;
  document.getElementById("tchStatReads").textContent = progs.length;
  document.getElementById("tchStatAttempts").textContent = qz.length;
  document.getElementById("tchStatAvg").textContent = allScores.length ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length) + "%" : "—";

  document.getElementById("tchStuBody").innerHTML = stus.length ? stus.map((s, i) => `
    <tr><td>${i + 1}</td><td>${esc(fmtClass(s.studentClass))}</td><td>${esc(s.name)}</td>
    <td class="mono">${esc(s.userId)}</td><td>${credCell(s.password)}</td><td>${esc(s.phone)}</td>
    <td><button class="btn-del-sm" onclick="delStu('${jsAttr(s.userId)}',this)">${esc(t("btnDelete"))}</button></td></tr>`).join("") : emptyRow(7, t("msgNoStudents"));

  const matchFilters = (r, clsSel, subjSel) =>
    (clsSel.value === "ALL" || normalizeClassKey(r.studentClass) === clsSel.value) &&
    (subjSel.value === "ALL" || String(r.subject || "").trim().toLowerCase() === subjSel.value.toLowerCase());
  const pCls = document.getElementById("tchProgClass"), pSub = document.getElementById("tchProgSubject");
  const qCls = document.getElementById("tchQuizClass"), qSub = document.getElementById("tchQuizSubject");
  const shownProgs = pCls && pSub ? progs.filter(r => matchFilters(r, pCls, pSub)) : progs;
  const shownQz = qCls && qSub ? qz.filter(r => matchFilters(r, qCls, qSub)) : qz;
  document.getElementById("tchProgressBody").innerHTML = shownProgs.length ? shownProgs.map((p, i) => `
    <tr><td>${i + 1}</td><td>${esc(p.timestamp)}</td><td class="mono">${esc(p.userId)}</td><td>${esc(p.name)}</td>
    <td>${esc(fmtClass(p.studentClass))}</td><td>${esc(p.subject)}</td><td>${esc(p.chapterTitle)}</td><td>${statusBadge(p.status)}</td></tr>`).join("") : emptyRow(8, t("msgNoProgress"));

  document.getElementById("tchQuizBody").innerHTML = shownQz.length ? shownQz.map((r, i) => `
    <tr><td>${i + 1}</td><td>${esc(r.timestamp)}</td><td class="mono">${esc(r.userId)}</td><td>${esc(r.name)}</td>
    <td>${esc(fmtClass(r.studentClass))}</td><td>${esc(r.subject)}</td><td>${fmtMath(r.quizTitle)}</td><td>${scoreBadge(r.score)}</td><td>${statusBadge(r.status)}</td></tr>`).join("") : emptyRow(9, t("msgNoQuiz"));

  const clsF = (document.getElementById("tchSumClassFilter") || {}).value || "ALL";
  const subjF = (document.getElementById("tchSumSubjectFilter") || {}).value || "ALL";
  const srch = String((document.getElementById("tchSumSearch") || {}).value || "").trim().toLowerCase();
  const filteredStus = stus.filter(s => {
    const okCls = clsF === "ALL" || normalizeClassKey(s.studentClass) === clsF;
    const uid = String(s.userId || "").trim().toUpperCase();
    const okSubj = subjF === "ALL" || progs.some(p => String(p.userId).trim().toUpperCase() === uid && String(p.subject || "").trim().toLowerCase() === subjF.toLowerCase())
      || qz.some(r => String(r.userId).trim().toUpperCase() === uid && String(r.subject || "").trim().toLowerCase() === subjF.toLowerCase());
    const okSrch = !srch || String(s.name).toLowerCase().includes(srch) || String(s.userId).toLowerCase().includes(srch);
    return okCls && okSubj && okSrch;
  });
  window._tchSummaryRows = filteredStus.map(s => {
    const uid = String(s.userId).trim().toUpperCase();
    const readSet = new Set(progs.filter(p => String(p.userId).trim().toUpperCase() === uid).map(p => String(p.chapterId || p.chapterTitle)));
    // FIX: normalised class + exclude placeholder "Subject Ready" chapters
    const classChTotal = db.chapters.filter(c => normalizeClassKey(c.studentClass) === normalizeClassKey(s.studentClass) && c.active !== "No" && !isPlaceholderChapter(c)).length;
    const stuQz = qz.filter(r => String(r.userId).trim().toUpperCase() === uid);
    const latestQz = stuQz[0];
    const pcts = stuQz.map(r => parseScore(r.score)).filter(Boolean).map(x => x.pct);
    const avgPct = pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) + "%" : "—";
    return {
      studentClass: s.studentClass, name: s.name, userId: s.userId,
      readText: `${readSet.size}${classChTotal ? " / " + classChTotal : ""}`,
      attempts: stuQz.length, avgPct,
      latestTitle: latestQz ? latestQz.quizTitle : "—",
      latestScore: latestQz ? latestQz.score : "—",
      latestStatus: latestQz ? latestQz.status : "—"
    };
  });
  const sumBody = document.getElementById("tchSummaryBody");
  if (sumBody) sumBody.innerHTML = window._tchSummaryRows.length ? window._tchSummaryRows.map((row, i) => `<tr>
    <td>${i + 1}</td><td>${esc(fmtClass(row.studentClass))}</td><td><strong>${esc(row.name)}</strong></td>
    <td class="mono">${esc(row.userId)}</td><td><strong>${esc(row.readText)}</strong></td><td>${row.attempts}</td>
    <td><strong>${esc(row.avgPct)}</strong></td><td>${fmtMath(row.latestTitle)}</td>
    <td>${scoreBadge(row.latestScore)}</td><td>${statusBadge(row.latestStatus)}</td></tr>`).join("") : emptyRow(10, t("msgNoMatchingStudents"));
  if (currentLang === "bn") translateTableHeaders(true);
  renderTeacherOrg();
}
document.getElementById("tchAddStuForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentTeacher) return;
  const userId = gen5(), password = gen5();
  const rec = {
    action: "registerStudent", userId, password,
    name: document.getElementById("tchNewStuName").value.trim(),
    studentClass: document.getElementById("tchNewStuClass").value,
    school: currentTeacher.school,
    phone: document.getElementById("tchNewStuPhone").value.trim(),
    birthYear: document.getElementById("tchNewStuBirthYear").value.trim(),
    addedBy: currentTeacher.userId, createdAt: nowStr()
  };
  if (!rec.name || !/^[0-9]{10}$/.test(rec.phone) || !/^[0-9]{4}$/.test(rec.birthYear)) {
    showMsg("tchDashMsg", t("msgFillFields"), "error"); return;
  }
  const ok = await postApiVerified(rec, d => d.students.some(s => s.userId === userId));
  if (!demoMode) db.students.unshift(rec);
  renderTeacherDash();
  showMsg("tchDashMsg", `${t("msgRegistered")} ${t("lblShortUid")}: ${userId} | ${t("lblShortPass")}: ${password}${ok ? "" : " (" + t("offlineSaved") + ")"}`, "success");
  lastDbSignature = dbSignature(db);
  e.target.reset();
});
function exportTeacherSummaryCsv() {
  const rows = window._tchSummaryRows || [];
  if (!rows.length) { toast(t("msgNoMatchingStudents"), "warn"); return; }
  const header = ["Class", "Student Name", "User ID", "Chapters Read", "Attempts", "Avg %", "Latest Exam", "Latest Score", "Status"];
  const data = [header, ...rows.map(r => [r.studentClass, r.name, r.userId, r.readText, r.attempts, r.avgPct, r.latestTitle, parseScore(r.latestScore) ? r.latestScore : "", r.latestStatus])];
  downloadDelimited("SIDHI_Teacher_Progress_Summary.csv", data);
}

/* ==================== ADMIN PANEL ==================== */
document.getElementById("adminLoginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const u = document.getElementById("admUser").value.trim();
  const p = document.getElementById("admPass").value;
  if (u === SETTINGS.adminUser && p === SETTINGS.adminPass) {
    isAdmin = true;
    updateHomeBottomNav();
    document.getElementById("adminLoginView").classList.add("hidden");
    document.getElementById("adminDashboardView").classList.remove("hidden");
    renderAdminDash();
    await syncAll();
    renderAdminDash();
    if (u === "admin" && p === "teacher2026") toast(t("toastDefaultPass"), "warn");
  } else {
    showMsg("adminLoginError", t("msgInvalidLogin"), "error");
  }
});
function adminLogout() {
  isAdmin = false;
  updateHomeBottomNav();
  document.getElementById("adminDashboardView").classList.add("hidden");
  document.getElementById("adminLoginView").classList.remove("hidden");
}

function getSubjectsForClass(cls) {
  const key = normalizeClassKey(cls);
  const set = new Set();
  (db.chapters || []).forEach(c => { if (normalizeClassKey(c.studentClass) === key && c.subject && !isPlaceholderChapter(c)) set.add(String(c.subject).trim()); });
  (db.exams || []).forEach(ex => { if (normalizeClassKey(ex.studentClass) === key && ex.subject) set.add(String(ex.subject).trim()); });
  Object.entries(liveSubjectsByClass).forEach(([k, arr]) => { if (k === key) arr.forEach(s => set.add(s)); });
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}
function toggleNewSubjectInput(prefix) {
  const sel = document.getElementById(prefix + "SubjectSelect");
  const inp = document.getElementById(prefix + "Subject");
  if (!sel || !inp) return;
  if (sel.value === "__NEW__") { inp.classList.remove("hidden"); inp.focus(); }
  else { inp.classList.add("hidden"); inp.value = sel.value; }
}
function refreshSubjectDropdowns() {
  ["bld", "exHtml"].forEach(prefix => {
    const clsEl = document.getElementById(prefix + "Class");
    const sel = document.getElementById(prefix + "SubjectSelect");
    const inp = document.getElementById(prefix + "Subject");
    if (!clsEl || !sel || !inp) return;
    const prev = sel.value;
    const subjects = getSubjectsForClass(clsEl.value);
    sel.innerHTML = subjects.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join("") + `<option value="__NEW__">${esc(t("lblAddNewSubjectOpt"))}</option>`;
    if (subjects.includes(prev)) sel.value = prev;
    else if (subjects.length) sel.value = subjects[0];
    else sel.value = "__NEW__";
    toggleNewSubjectInput(prefix);
  });
}
function getSelectedSubject(prefix) {
  const sel = document.getElementById(prefix + "SubjectSelect");
  const inp = document.getElementById(prefix + "Subject");
  if (sel && sel.value && sel.value !== "__NEW__") return sel.value.trim();
  return inp ? inp.value.trim() : "";
}
function loadGhSettings() {
  let cfg = {};
  try { cfg = JSON.parse(localStorage.getItem(GH_CFG_KEY) || "{}"); } catch {}
  if (cfg.repo && document.getElementById("ghOwnerRepo")) document.getElementById("ghOwnerRepo").value = cfg.repo;
  if (cfg.branch && document.getElementById("ghBranch")) document.getElementById("ghBranch").value = cfg.branch;
  if (cfg.token) sessionGhToken = cfg.token;
  if (cfg.token && document.getElementById("ghToken")) document.getElementById("ghToken").value = cfg.token;
  if (cfg.pagesBase && document.getElementById("ghPagesBase")) document.getElementById("ghPagesBase").value = cfg.pagesBase;
}
function saveGhSettings(showFlag = true) {
  const remember = (document.getElementById("ghTokenRemember") || {}).checked !== false;
  const token = (document.getElementById("ghToken").value || "").trim();
  sessionGhToken = token;
  const cfg = {
    repo: (document.getElementById("ghOwnerRepo").value || "").trim(),
    branch: (document.getElementById("ghBranch").value || "main").trim() || "main",
    token: remember ? token : "",
    pagesBase: (document.getElementById("ghPagesBase").value || "").trim().replace(/\/+$/, "")
  };
  if (remember) {
    try { localStorage.setItem(GH_CFG_KEY, JSON.stringify(cfg)); } catch {}
  } else {
    try { localStorage.removeItem(GH_CFG_KEY); } catch {}
  }
  if (showFlag) showMsg("bldMsg", remember ? t("msgStoredLocally") : "Settings applied for this session only — token not stored.", "success");
  return { ...cfg, token };
}
function slugify(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "item";
}
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => { const res = String(fr.result || ""); resolve(res.slice(res.indexOf(",") + 1)); };
    fr.onerror = reject;
    fr.readAsDataURL(file);
  });
}
async function ghPutFile(repo, branch, token, path, contentB64, message) {
  const apiUrl = `https://api.github.com/repos/${repo}/contents/${path}`;
  let sha = "";
  const headRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" }
  });
  if (headRes.ok) {
    const headJson = await headRes.json();
    if (headJson && headJson.sha) sha = headJson.sha;
  }
  const payload = { message, content: contentB64, branch };
  if (sha) payload.sha = sha;
  const putRes = await fetch(apiUrl, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!putRes.ok) throw new Error(`Cloud Repo upload failed (${path}): ${(await putRes.text()).slice(0, 180)}`);
}
function pickEntryHtml(files, singleFile) {
  const rels = files.map(f => singleFile ? f.name : (f.webkitRelativePath || f.name).replace(/^[^/]+\//, "").replace(/^\/+/, ""));
  return rels.find(r => /index\.html?$/i.test(r)) || rels.find(r => /\.html?$/i.test(r)) || "index.html";
}
async function publishChapterToCloudRepo() {
  const cfg = saveGhSettings(false);
  const cls = normalizeClassKey(document.getElementById("bldClass").value);
  const subj = getSelectedSubject("bld");
  const chNo = (document.getElementById("bldChapterNo").value || "").trim() || "1";
  const title = (document.getElementById("bldTitle").value || "").trim();
  const singleHtml = (document.getElementById("bldSingleHtml").files || [])[0] || null;
  const folderFiles = Array.from(document.getElementById("bldFiles").files || []);
  const files = singleHtml ? [singleHtml] : folderFiles;
  if (!cfg.repo || !cfg.token) { showMsg("bldMsg", t("msgNoRepos"), "error"); return; }
  if (!subj) { showMsg("bldMsg", t("msgBldFill"), "error"); return; }
  const clsSlug = "c" + cls.replace(/\D+/g, "");
  const folderPath = `content/${clsSlug}/${slugify(subj)}/ch-${slugify(chNo)}-${slugify(title).slice(0, 28)}`;
  showMsg("bldMsg", t("msgBldUploading").replace("{n}", String(files.length)).replace("{p}", cfg.repo + "/" + folderPath), "info");
  try {
    for (const f of files) {
      const rawRel = singleHtml ? f.name : (f.webkitRelativePath || f.name).replace(/^[^/]+\//, "");
      const cleanRel = rawRel.replace(/^\/+/, "");
      await ghPutFile(cfg.repo, cfg.branch, cfg.token, `${folderPath}/${cleanRel}`, await fileToBase64(f), `SIDHI: add ${cls} ${subj} Ch ${chNo} (${cleanRel})`);
    }
    const pagesBase = (cfg.pagesBase || "").replace(/\/+$/, "");
    if (!pagesBase) { showMsg("bldMsg", t("msgNeedBaseUrl"), "error"); return; }
    const contentUrl = `${pagesBase}/${folderPath}/${pickEntryHtml(files, singleHtml)}`;
    const modName = ((document.getElementById("bldModule") || {}).value || "Module 1").trim() || "Module 1";
    const notes = ((document.getElementById("bldNotes") || {}).value || "").trim();
    const rec = {
      action: "addChapter", chapterId: "CH" + Date.now(),
      studentClass: cls, subject: subj, chapterNo: normalizeChapterNo(chNo),
      title: `${title} — ${modName}`, module: modName, contentUrl,
      notes: notes || `Cloud Repo folder: ${folderPath}`, active: "Yes"
    };
    await postApi(rec);
    db.chapters.unshift(rec);
    renderAdminDash();
    showMsg("bldMsg", t("msgBldPublished").replace("{u}", contentUrl), "success");
  } catch (err) { showMsg("bldMsg", err && err.message ? err.message : t("msgUploadFailed"), "error"); }
}

/* ---------- Admin Systematic Hierarchy: Class → Subject → Content / Tests ---------- */
const ADM_CLASSES_KEY = "sidhi_v41_custom_classes";
function loadAdmCustomClasses() {
  try { admCustomClasses = JSON.parse(localStorage.getItem(ADM_CLASSES_KEY) || "[]"); } catch (e) { admCustomClasses = []; }
  if (!Array.isArray(admCustomClasses)) admCustomClasses = [];
}
function saveAdmCustomClasses() {
  try { localStorage.setItem(ADM_CLASSES_KEY, JSON.stringify(admCustomClasses)); } catch (e) {}
}
function openAdmClass(cls) {
  admNav.view = "subjects"; admNav.cls = normalizeClassKey(cls); admNav.subject = ""; admNav.mode = "learn";
  renderAdminOrg();
}
function openAdmSubject(subj) {
  admNav.view = "detail"; admNav.subject = String(subj || ""); admNav.mode = "learn";
  renderAdminOrg();
}
function setAdmOrgMode(mode) { admNav.mode = mode === "test" ? "test" : "learn"; renderAdminOrg(); }
function admOrgBack() { admNav.view = "subjects"; admNav.subject = ""; renderAdminOrg(); }
function admOrgHome() { admNav.view = "classes"; admNav.cls = ""; admNav.subject = ""; renderAdminOrg(); }
function orgMsg(txt, type = "success") { showMsg("orgMsg", txt, type); }

function addAdmClass() {
  const inp = document.getElementById("orgNewClass");
  const raw = String((inp || {}).value || "").trim();
  if (!raw) { orgMsg(t("msgEnterClassName"), "error"); return; }
  const cls = /^class\s*\d+/i.test(raw) ? normalizeClassKey(raw) : raw;
  const all = getAllOrgClasses();
  if (all.some(c => c.toLowerCase() === cls.toLowerCase())) { orgMsg(t("msgClassExists"), "error"); return; }
  admCustomClasses.push(cls); saveAdmCustomClasses();
  if (inp) inp.value = "";
  admNav.view = "classes";
  renderAdminDash();
  orgMsg(`${t("msgClassAdded")} ${fmtClass(cls)}`, "success");
}
async function delAdmClass(cls) {
  const cKey = normalizeClassKey(cls);
  if (!confirmDelete(`${t("msgConfirmDelClass")}\n${cKey}`)) return;
  admCustomClasses = admCustomClasses.filter(c => normalizeClassKey(c) !== cKey);
  saveAdmCustomClasses();
  const chIds = db.chapters.filter(c => normalizeClassKey(c.studentClass) === cKey).map(c => c.chapterId);
  const exIds = db.exams.filter(e => normalizeClassKey(e.studentClass) === cKey).map(e => e.examId);
  db.chapters = db.chapters.filter(c => normalizeClassKey(c.studentClass) !== cKey);
  db.exams = db.exams.filter(e => normalizeClassKey(e.studentClass) !== cKey);
  admNav = { view: "classes", cls: "", subject: "", mode: "learn" };
  rebuildLiveSubjectsFromDb();
  renderAdminDash();
  for (const id of chIds) await postApi({ action: "deleteChapter", chapterId: id });
  for (const id of exIds) await postApi({ action: "deleteExam", examId: id });
  orgMsg(`${t("msgClassDeleted")} ${cKey}`, "success");
  toast(t("toastDeleted"), "success");
}
async function addAdmSubjectOrg() {
  const cls = admNav.cls;
  const inp = document.getElementById("orgNewSubject");
  const subj = String((inp || {}).value || "").trim();
  if (!subj) { orgMsg(t("msgEnterSubjectName"), "error"); return; }
  const existing = getSubjectsForOrg(cls);
  if (existing.some(s => s.toLowerCase() === subj.toLowerCase())) { orgMsg(t("msgSubjectExists"), "error"); return; }
  const mgrCls = document.getElementById("mgrClass"), mgrInp = document.getElementById("mgrNewSubject");
  if (mgrCls) mgrCls.value = cls;
  if (mgrInp) mgrInp.value = subj;
  await addSubjectForClass();
  if (inp) inp.value = "";
  admNav.view = "subjects";
  renderAdminOrg();
  orgMsg(`${t("msgSubjectAdded")} ${subj}`, "success");
}
async function addAdmChapterOrg() {
  const cls = admNav.cls, subj = admNav.subject;
  if (!cls || !subj) { orgMsg(t("msgSelectSubjectFirst"), "error"); return; }
  const chNo = normalizeChapterNo((document.getElementById("orgChNo") || {}).value || "1");
  const title = String((document.getElementById("orgChTitle") || {}).value || "").trim();
  const module = String((document.getElementById("orgModule") || {}).value || "").trim() || "Module 1";
  const notes = String((document.getElementById("orgNotes") || {}).value || "").trim();
  const contentUrl = String((document.getElementById("orgContentUrl") || {}).value || "").trim();
  if (!title) { orgMsg(t("msgEnterChapterTitle"), "error"); return; }
  if (contentUrl && !sanitizeHttpUrl(contentUrl)) { orgMsg(t("msgInvalidUrl"), "error"); return; }
  const rec = {
    action: "addChapter", chapterId: "CH" + Date.now(),
    studentClass: cls, subject: subj, chapterNo: chNo, title, module,
    contentUrl: sanitizeHttpUrl(contentUrl) || "", notes, active: "Yes"
  };
  await postApi(rec);
  db.chapters.unshift(rec);
  ["orgChTitle", "orgNotes", "orgContentUrl"].forEach(id => { const el = document.getElementById(id); if (el) el.value = ""; });
  renderAdminDash();
  orgMsg(`${t("msgChapterSaved")} ${fmtClass(cls)} → ${subj} → ${t("lblChapter")} ${chNo}`, "success");
}
async function addAdmTestOrg() {
  const cls = admNav.cls, subj = admNav.subject;
  if (!cls || !subj) { orgMsg(t("msgSelectSubjectFirst"), "error"); return; }
  const ch = normalizeChapterNo((document.getElementById("orgTestChNo") || {}).value || "1");
  const title = String((document.getElementById("orgTestTitle") || {}).value || "").trim();
  const setName = String((document.getElementById("orgTestSet") || {}).value || "").trim();
  const timeMin = Number((document.getElementById("orgTestTime") || {}).value || 15) || 15;
  const passPct = Number((document.getElementById("orgTestPass") || {}).value || 40) || 40;
  const qText = String((document.getElementById("orgTestQ") || {}).value || "").trim();
  const opts = ["orgTestO1", "orgTestO2", "orgTestO3", "orgTestO4"].map(id => String((document.getElementById(id) || {}).value || "").trim()).filter(Boolean);
  const ansLetter = (document.getElementById("orgTestAns") || {}).value || "A";
  const marks = Number((document.getElementById("orgTestMarks") || {}).value || 1) || 1;
  if (!title) { orgMsg(t("msgEnterTestTitle"), "error"); return; }
  let questions = [];
  if (qText) {
    if (opts.length < 2) { orgMsg(t("msgNeedOptions"), "error"); return; }
    const answer = opts[Math.min(opts.length - 1, Math.max(0, "ABCD".indexOf(ansLetter)))] || opts[0];
    questions = [{ type: "MCQ", question: qText, options: opts, answer, marks }];
  }
  const rec = {
    action: "addExam", examId: "EX" + Date.now(),
    studentClass: cls, subject: subj, chapter: ch,
    title: setName && !title.toLowerCase().includes(setName.toLowerCase()) ? `${title} (${setName})` : title,
    timeMin, passPct, negMarks: 0, minReset: "Yes", questions, active: "Yes"
  };
  await postApi(rec);
  db.exams.unshift(rec);
  ["orgTestTitle", "orgTestQ", "orgTestO1", "orgTestO2", "orgTestO3", "orgTestO4"].forEach(id => { const el = document.getElementById(id); if (el) el.value = ""; });
  admNav.mode = "test";
  renderAdminDash();
  orgMsg(`${t("msgTestSaved")} ${fmtClass(cls)} → ${subj} → ${t("lblChapter")} ${ch}`, "success");
}
function renderAdminOrg() {
  if (!document.getElementById("admOrgView")) return;
  const classes = getAllOrgClasses();
  const crumbs = [];
  if (admNav.view !== "classes") crumbs.push(`<button type="button" class="btn btn-outline btn-sm-exit" onclick="admOrgHome()">${esc(t("allClasses"))}</button>`);
  if (admNav.view === "detail") crumbs.push(`<button type="button" class="btn btn-outline btn-sm-exit" onclick="admOrgBack()">${esc(t("crumbAllSubjects"))}</button>`);
  const crumbBar = document.getElementById("orgCrumbs");
  if (crumbBar) crumbBar.innerHTML = crumbs.join("");
  const titleEl = document.getElementById("orgCrumbTitle"), subEl = document.getElementById("orgCrumbSub");
  const vClasses = document.getElementById("orgViewClasses"), vSubjects = document.getElementById("orgViewSubjects"), vDetail = document.getElementById("orgViewDetail");
  vClasses.classList.add("hidden"); vSubjects.classList.add("hidden"); vDetail.classList.add("hidden");
  const show = el => el.classList.remove("hidden");
  if (admNav.view === "classes" || !admNav.cls) {
    admNav.view = "classes";
    show(vClasses);
    renderAdminActivity();
    const strip = document.getElementById("admActivityStrip"); if (strip) strip.classList.remove("hidden");
    titleEl.textContent = t("orgClassTitle");
    subEl.textContent = t("orgClassSub");
    document.getElementById("orgClassGrid").innerHTML = classes.map(cls => {
      const subs = getSubjectsForOrg(cls);
      const chs = db.chapters.filter(c => normalizeClassKey(c.studentClass) === cls && !isPlaceholderChapter(c)).length;
      const exs = db.exams.filter(e => normalizeClassKey(e.studentClass) === cls).length;
      return `<div class="subject-card org-card-class" role="button" tabindex="0" onclick="openAdmClass('${jsAttr(cls)}')" onkeydown="if(event.key==='Enter')openAdmClass('${jsAttr(cls)}')">
        <div class="subject-card-top"><span class="subject-icon" aria-hidden="true">🏫</span>
          <button type="button" class="btn-del-sm" title="${esc(t("msgConfirmDelClass"))}" onclick="event.stopPropagation();delAdmClass('${jsAttr(cls)}')">✕</button></div>
        <strong>${esc(fmtClass(cls))}</strong>
        <div class="org-pills"><span class="lms-badge">${subs.length} ${esc(t("subjectsTitle"))}</span><span class="lms-badge">${chs} ${esc(t("unitChapters"))}</span><span class="lms-badge">${exs} ${esc(t("unitTests"))}</span></div>
        <span class="subject-open">${esc(t("openSubjects"))}</span>
      </div>`;
    }).join("");
    return;
  }
  const strip0 = document.getElementById("admActivityStrip"); if (strip0) strip0.classList.add("hidden");
  const cls = admNav.cls;
  const subs = getSubjectsForOrg(cls);
  if (admNav.view === "subjects" || !admNav.subject || !subs.includes(admNav.subject)) {
    admNav.view = "subjects";
    admNav.subject = subs.includes(admNav.subject) ? admNav.subject : "";
    show(vSubjects);
    titleEl.textContent = `${fmtClass(cls)} — ${t("subjectsTitle")}`;
    subEl.textContent = t("orgSubjectsSub");
    document.getElementById("orgSubjectGrid").innerHTML = subs.length ? subs.map(subj => {
      const sLow = subj.toLowerCase();
      const chs = db.chapters.filter(c => normalizeClassKey(c.studentClass) === cls && String(c.subject || "").trim().toLowerCase() === sLow && !isPlaceholderChapter(c));
      const exs = db.exams.filter(e => normalizeClassKey(e.studentClass) === cls && String(e.subject || "").trim().toLowerCase() === sLow);
      return `<div class="chapter-card org-card-subject" style="cursor:default;" role="button" tabindex="0" onclick="openAdmSubject('${jsAttr(subj)}')" onkeydown="if(event.key==='Enter')openAdmSubject('${jsAttr(subj)}')">
        <span class="subject-card-top"><span class="lms-badge">📘 ${esc(t("lblSubject"))}</span>
          <button type="button" class="btn-del-sm" title="${esc(t("msgConfirmDelSubject"))}" onclick="event.stopPropagation();delSubject('${jsAttr(cls)}','${jsAttr(subj)}')">✕</button></span>
        <strong>${esc(subj)}</strong>
        <div class="org-pills"><span class="lms-badge">${chs.length} ${esc(t("unitChapters"))}</span><span class="lms-badge">${exs.length} ${esc(t("unitTests"))}</span></div>
        <span class="subject-open">${esc(t("chooseLearnTest"))}</span>
      </div>`;
    }).join("") : `<p class="subtitle">${esc(t("orgNoSubjects"))}</p>`;
    return;
  }
  const subj = admNav.subject, sLow = subj.toLowerCase();
  show(vDetail);
  titleEl.textContent = `${fmtClass(cls)} → ${subj}`;
  subEl.textContent = t("chooseLearnTest");
  const isLearn = admNav.mode !== "test";
  const chs = db.chapters.filter(c => normalizeClassKey(c.studentClass) === cls && String(c.subject || "").trim().toLowerCase() === sLow && !isPlaceholderChapter(c))
    .sort((a, b) => compareChapterVal(a.chapterNo, b.chapterNo) || moduleSortNum(a.module) - moduleSortNum(b.module) || String(a.title || "").localeCompare(String(b.title || ""), undefined, { numeric: true }));
  const exs = db.exams.filter(e => normalizeClassKey(e.studentClass) === cls && String(e.subject || "").trim().toLowerCase() === sLow)
    .sort((a, b) => compareChapterVal(a.chapter, b.chapter) || String(a.title || "").localeCompare(String(b.title || ""), undefined, { numeric: true }));
  const chNums = Array.from(new Set(chs.map(c => normalizeChapterNo(c.chapterNo)))).sort(compareChapterVal);
  const exChs = Array.from(new Set(exs.map(e => normalizeChapterNo(e.chapter)))).sort(compareChapterVal);
  const btnLearn = document.getElementById("btnOrgModeLearn"), btnTest = document.getElementById("btnOrgModeTest");
  if (btnLearn) btnLearn.classList.toggle("active", isLearn);
  if (btnTest) btnTest.classList.toggle("active", !isLearn);

  const learnForm = `<div class="lms-card">
      <div class="org-section-head"><strong>➕ ${esc(t("orgAddChTitle"))}</strong><span class="lms-badge">${esc(fmtClass(cls))} → ${esc(subj)}</span></div>
      <form id="orgAddChForm" class="form-row-2" onsubmit="event.preventDefault();addAdmChapterOrg();" novalidate>
        <div class="form-group"><label for="orgChNo">${esc(t("lblChNo"))}</label><input type="text" id="orgChNo" placeholder="${esc(t("phCh1Short"))}" value="${chNums.length ? esc(chNums[chNums.length - 1]) : "1"}" /></div>
        <div class="form-group"><label for="orgChTitle">${esc(t("lblChTitle"))}</label><input type="text" id="orgChTitle" placeholder="${esc(t("phChTitleShort"))}" /></div>
        <div class="form-group"><label for="orgModule">${esc(t("lblModule"))}</label><input type="text" id="orgModule" value="${esc(t("lblModule1"))}" /></div>
        <div class="form-group"><label for="orgContentUrl">${esc(t("lblContentUrl"))}</label><input type="url" id="orgContentUrl" placeholder="https://..." /></div>
        <div class="form-group" style="grid-column:1/-1;"><label for="orgNotes">${esc(t("lblNotes"))}</label><input type="text" id="orgNotes" placeholder="${esc(t("phNotes"))}" /></div>
        <div class="toolbar" style="grid-column:1/-1;"><button class="btn btn-primary" type="submit">${esc(t("btnOrgAddChapter"))}</button>
          <button class="btn btn-outline" type="button" onclick="switchAdminTab('builder')">${esc(t("admBuilderTab"))} →</button></div>
      </form>
    </div>`;
  const learnBody = chs.length ? chNums.map(ch => {
    const list = chs.filter(c => normalizeChapterNo(c.chapterNo) === ch);
    const baseTitle = baseChapterTitle(list[0] ? list[0].title : "");
    return `<div class="subj-block" style="margin-top:10px;">
      <div class="subj-header"><span class="subj-title">${esc(t("lblChapter"))} ${esc(ch)}${baseTitle ? " · " + fmtMath(baseTitle) : ""}</span>
        <button type="button" class="btn-del-sm" title="${esc(t("msgConfirmDelAllChapter"))}" onclick="delChGroup('${jsAttr(cls)}','${jsAttr(subj)}','${jsAttr(ch)}')">${esc(t("btnDelAllChapter"))}</button></div>
      <div class="mod-list">${list.map(c => {
        const isAct = c.active !== "No";
        return `<div class="mod-tile">
          <div class="toolbar toolbar-between"><span class="lms-badge ${isAct ? "" : "done-badge"}">${esc(fmtModule(c.module))}${isAct ? "" : " · " + esc(t("btnHidden"))}</span>
            <span class="toolbar" style="gap:5px;"><button type="button" class="btn-ok-sm" style="background:${isAct ? "#15803d" : "#4b5563"};" onclick="toggleChActive('${jsAttr(c.chapterId)}','${isAct ? "No" : "Yes"}')">${isAct ? t("btnActive") : t("btnHidden")}</button>
            <button type="button" class="btn-del-sm" title="${esc(t("msgConfirmDelChapter"))}" onclick="delCh('${jsAttr(c.chapterId)}')">✕</button></span></div>
          <strong style="font-size:0.9rem;">${fmtMath(c.title)}</strong>
          ${c.notes ? `<span class="subtitle">${esc(c.notes)}</span>` : ""}
          ${c.contentUrl ? `<a href="${esc(sanitizeHttpUrl(c.contentUrl))}" target="_blank" rel="noopener" class="btn btn-outline btn-sm-exit">${esc(t("btnOpen"))} ↗</a>` : ""}
        </div>`;
      }).join("")}</div>
    </div>`;
  }).join("") : `<p class="subtitle" style="margin-top:10px;">${esc(t("orgNoChapters"))}</p>`;

  const testForm = `<div class="lms-card">
      <div class="org-section-head"><strong>➕ ${esc(t("orgAddTestTitle"))}</strong><span class="lms-badge">${esc(fmtClass(cls))} → ${esc(subj)}</span></div>
      <form id="orgAddTestForm" onsubmit="event.preventDefault();addAdmTestOrg();" novalidate>
        <div class="form-row-2">
          <div class="form-group"><label for="orgTestChNo">${esc(t("lblChNo"))}</label><input type="text" id="orgTestChNo" placeholder="${esc(t("phCh1Short"))}" value="${exChs.length ? esc(exChs[exChs.length - 1]) : "1"}" /></div>
          <div class="form-group"><label for="orgTestTitle">${esc(t("lblTestTitle"))}</label><input type="text" id="orgTestTitle" placeholder="${esc(t("phCh1Mcq"))}" /></div>
          <div class="form-group"><label for="orgTestSet">${esc(t("lblSetLabel"))}</label><input type="text" id="orgTestSet" placeholder="${esc(t("phSet1"))}" value="Set 1" /></div>
          <div class="form-group"><label for="orgTestTime">${esc(t("lblMin"))}</label><input type="number" id="orgTestTime" value="15" min="1" /></div>
          <div class="form-group"><label for="orgTestPass">${esc(t("lblPassPct"))}</label><input type="number" id="orgTestPass" value="40" min="1" max="100" /></div>
        </div>
        <div class="form-group"><label for="orgTestQ">${esc(t("orgQ1Hint"))}</label><input type="text" id="orgTestQ" placeholder="${esc(t("orgQ1Hint"))}" /></div>
        <div class="form-row-2">
          <div class="form-group"><label for="orgTestO1">${esc(t("lblOpt1"))}</label><input type="text" id="orgTestO1" /></div>
          <div class="form-group"><label for="orgTestO2">${esc(t("lblOpt2"))}</label><input type="text" id="orgTestO2" /></div>
          <div class="form-group"><label for="orgTestO3">${esc(t("lblOpt3"))}</label><input type="text" id="orgTestO3" /></div>
          <div class="form-group"><label for="orgTestO4">${esc(t("lblOpt4"))}</label><input type="text" id="orgTestO4" /></div>
          <div class="form-group"><label for="orgTestAns">${esc(t("lblCorrect"))}</label><select id="orgTestAns"><option value="A">A</option><option value="B">B</option><option value="C">C</option><option value="D">D</option></select></div>
          <div class="form-group"><label for="orgTestMarks">${esc(t("lblMarks"))}</label><input type="number" id="orgTestMarks" value="1" min="1" /></div>
        </div>
        <div class="toolbar"><button class="btn btn-primary" type="submit">${esc(t("btnOrgAddTest"))}</button>
          <button class="btn btn-outline" type="button" onclick="switchAdminTab('exams')">${esc(t("btnImportEx"))} →</button></div>
      </form>
    </div>`;
  const testBody = exs.length ? exChs.map(ch => {
    const list = exs.filter(e => normalizeChapterNo(e.chapter) === ch);
    return `<div class="subj-block" style="margin-top:10px;">
      <div class="subj-header"><span class="subj-title">${esc(t("lblChapter"))} ${esc(ch)} · ${list.length} ${esc(t("unitTests"))}</span>
        <button type="button" class="btn-del-sm" title="${esc(t("msgConfirmDelAllPapers"))}" onclick="delExGroup('${jsAttr(cls)}','${jsAttr(subj)}','${jsAttr(ch)}')">${esc(t("btnDelAllPapers"))}</button></div>
      <div class="quick-list">${list.map(ex => {
        const isAct = ex.active !== "No";
        return `<div class="quick-item"><span>📝 ${fmtMath(ex.title)} · ${(ex.questions || []).length} ${esc(t("lblQuestions"))}${ex.setName ? " · " + esc(ex.setName) : ""}</span>
          <span class="toolbar" style="gap:5px;"><button type="button" class="btn-ok-sm" style="background:${isAct ? "#15803d" : "#4b5563"};" onclick="toggleExActive('${jsAttr(ex.examId)}','${isAct ? "No" : "Yes"}')">${isAct ? t("btnActive") : t("btnHidden")}</button>
          <button type="button" class="btn-del-sm" title="${esc(t("msgConfirmDelPaper"))}" onclick="delEx('${jsAttr(ex.examId)}')">✕</button></span></div>`;
      }).join("")}</div>
    </div>`;
  }).join("") : `<p class="subtitle" style="margin-top:10px;">${esc(t("orgNoTests"))}</p>`;

  document.getElementById("orgDetailBody").innerHTML = `<div class="choice-hub chapter-choice-hub">
      <button type="button" id="btnOrgModeLearn" class="choice-card choice-learn" onclick="setAdmOrgMode('learn')">
        <div class="choice-icon" aria-hidden="true">📚</div><div class="choice-title">${esc(t("orgLearnTitle"))}</div><div class="choice-sub">${esc(t("orgLearnSub"))}</div>
      </button>
      <button type="button" id="btnOrgModeTest" class="choice-card choice-test" onclick="setAdmOrgMode('test')">
        <div class="choice-icon" aria-hidden="true">📝</div><div class="choice-title">${esc(t("orgTestTitle"))}</div><div class="choice-sub">${esc(t("orgTestSub"))}</div>
      </button>
    </div>${isLearn ? learnForm + learnBody : testForm + testBody}`;
}
/* ---------- Admin Session & Promotion ---------- */
const YEAR_ARCHIVES_KEY = "sidhi_v41_year_archives";
function loadYearArchives() {
  try { const a = JSON.parse(localStorage.getItem(YEAR_ARCHIVES_KEY) || "[]"); return Array.isArray(a) ? a : []; } catch { return []; }
}
function saveYearArchiveRecord(rec) {
  try {
    const list = loadYearArchives();
    list.unshift(rec);
    localStorage.setItem(YEAR_ARCHIVES_KEY, JSON.stringify(list.slice(0, 5)));
    return true;
  } catch { return false; }
}
function downloadJsonObject(obj, filename) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function getPromotionTargets() {
  const from = (document.getElementById("sesFromClass") || {}).value || "Class 1";
  const school = (document.getElementById("sesSchool") || {}).value || "ALL";
  const to = (document.getElementById("sesToClass") || {}).value || "Class 2";
  return { from, school, to };
}
function matchingPromoteStudents(from, school) {
  return (db.students || []).filter(s =>
    normalizeClassKey(s.studentClass) === normalizeClassKey(from) &&
    (school === "ALL" || sameSchool(s.school, school))
  );
}
function nextClassOf(cls) {
  const m = String(cls || "").match(/^Class\s*(\d+)$/i);
  return m && Number(m[1]) >= 1 && Number(m[1]) < 10 ? "Class " + (Number(m[1]) + 1) : "";
}
function renderAdminSession() {
  if (!document.getElementById("admSessionView")) return;
  const schoolSel = document.getElementById("sesSchool");
  if (schoolSel) {
    const cur = schoolSel.value || "ALL";
    const schools = Array.from(new Set([
      ...(db.students || []).map(s => String(s.school || "").trim()),
      ...(db.teachers || []).map(x => String(x.school || "").trim())
    ])).filter(Boolean).sort((a, b) => a.localeCompare(b));
    schoolSel.innerHTML = `<option value="ALL">${esc(t("allSchools"))}</option>` + schools.map(s => `<option value="${escAttr(s)}">${esc(s)}</option>`).join("");
    schoolSel.value = schools.includes(cur) ? cur : "ALL";
  }
  const fromSel = document.getElementById("sesFromClass"), toSel = document.getElementById("sesToClass");
  if (fromSel && toSel) {
    const next = nextClassOf(fromSel.value);
    if (next) toSel.value = next;
    const { school } = getPromotionTargets();
    const matches = matchingPromoteStudents(fromSel.value, school);
    const info = document.getElementById("sesPromoteInfo");
    if (info) info.textContent = `${t("sesPromotePreview")} ${matches.length} · ${fmtClass(fromSel.value)} → ${fmtClass(toSel.value)}${school !== "ALL" ? " · " + school : ""}`;
  }
  const archEl = document.getElementById("sesArchiveList");
  if (archEl) {
    const archives = loadYearArchives();
    archEl.innerHTML = archives.length ? archives.map((a, i) => `<div class="quick-item">
      <span><strong>${esc(a.label || "-")}</strong> · ${esc(a.savedAt || "")} · ${(a.db && a.db.students || []).length} ${esc(t("statStudents"))} · ${(a.db && a.db.quizResults || []).length} ${esc(t("statExamResults"))}</span>
      <button type="button" class="btn btn-outline btn-sm-exit" onclick="downloadYearArchive(${i})">${esc(t("btnDownloadArchive"))}</button>
    </div>`).join("") : `<p class="subtitle">${esc(t("sesNoArchives"))}</p>`;
  }
}
async function promoteStudents() {
  const { from, school, to } = getPromotionTargets();
  const matches = matchingPromoteStudents(from, school);
  if (!matches.length) { showMsg("sesPromoteMsg", t("sesNoStudentsToPromote"), "error"); return; }
  if (!confirmDelete(`${t("msgConfirmPromote")}\n${matches.length} ${t("statStudents")}: ${fmtClass(from)} → ${fmtClass(to)}${school !== "ALL" ? " · " + school : ""}`)) return;
  const payload = { action: "promoteClass", fromClass: from, toClass: to, school };
  matches.forEach(s => { s.studentClass = to; });
  try {
    await postApi(payload);
    await syncAll();
    renderAdminDash();
    showMsg("sesPromoteMsg", `${t("msgPromoted")} ${matches.length} ${t("statStudents")} (${fmtClass(from)} → ${fmtClass(to)})`, "success");
    toast(t("toastSaved"), "success");
  } catch { showMsg("sesPromoteMsg", t("syncOffline"), "error"); }
}
async function promoteAllNext() {
  const { school } = getPromotionTargets();
  const matches = (db.students || []).filter(s =>
    nextClassOf(s.studentClass) && (school === "ALL" || sameSchool(s.school, school))
  );
  if (!matches.length) { showMsg("sesPromoteMsg", t("sesNoStudentsToPromote"), "error"); return; }
  if (!confirmDelete(`${t("msgConfirmPromoteAll")}\n${matches.length} ${t("statStudents")}${school !== "ALL" ? " · " + school : ""}`)) return;
  const payload = { action: "promoteClass", allClasses: "Yes", school };
  matches.forEach(s => { s.studentClass = nextClassOf(s.studentClass); });
  try {
    await postApi(payload);
    await syncAll();
    renderAdminDash();
    showMsg("sesPromoteMsg", `${t("msgPromoted")} ${matches.length} ${t("statStudents")}`, "success");
    toast(t("toastSaved"), "success");
  } catch { showMsg("sesPromoteMsg", t("syncOffline"), "error"); }
}
function saveYearRecords() {
  const raw = String((document.getElementById("sesYearLabel") || {}).value || "").trim();
  const label = raw || `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`;
  const record = { label, savedAt: nowStr(), db };
  const safe = label.replace(/[^A-Za-z0-9_-]+/g, "_");
  downloadJsonObject(record, `SIDHI_Year_Records_${safe}.json`);
  const stored = saveYearArchiveRecord(record);
  showMsg("sesBackupMsg", `${t("msgSavedYearRecords")} ${label}${stored ? " · " + t("msgArchiveStored") + " " + label : " · " + t("msgArchiveFull")}`, "success");
  renderAdminSession();
}
function downloadYearArchive(idx) {
  const a = loadYearArchives()[idx];
  if (!a) return;
  const safe = String(a.label || "archive").replace(/[^A-Za-z0-9_-]+/g, "_");
  downloadJsonObject(a, `SIDHI_Year_Records_${safe}.json`);
}
async function startNewSession() {
  const map = [
    ["sesClrStudents", "students", "students"],
    ["sesClrProgress", "progress", "chapterProgress"],
    ["sesClrResults", "quiz", "quizResults"],
    ["sesClrLogs", "logs", "logs"],
    ["sesClrNotices", "notices", "notices"],
    ["sesClrChapters", "chapters", "chapters"],
    ["sesClrExams", "exams", "exams"],
    ["sesClrQueries", "queries", ""]
  ];
  const keys = [], labels = [];
  map.forEach(([id, key, dbKey]) => {
    const el = document.getElementById(id);
    if (el && el.checked) {
      keys.push(key);
      labels.push(`${(document.querySelector(`label[for="${id}"]`) || {}).textContent || key}${dbKey ? " (" + ((db[dbKey] || []).length) + ")" : ""}`);
    }
  });
  if (!keys.length) { showMsg("sesClearMsg", t("msgNothingSelected"), "error"); return; }
  if (!confirmDelete(`${t("msgConfirmNewSession")}\n\n${labels.join("\n")}`)) return;
  map.forEach(([id, , dbKey]) => { const el = document.getElementById(id); if (el && el.checked && dbKey) db[dbKey] = []; });
  try {
    await postApi({ action: "startNewSession", sheets: JSON.stringify(keys) });
    await syncAll();
    renderAdminDash();
    showMsg("sesClearMsg", `${t("msgNewSessionStarted")} ${labels.join(", ")}`, "success");
    toast(t("toastDeleted"), "success");
  } catch { showMsg("sesClearMsg", t("syncOffline"), "error"); }
}
function renderAdminDash() {
  document.getElementById("admStatStu").textContent = db.students.length;
  document.getElementById("admStatCh").textContent = db.chapters.length;
  document.getElementById("admStatEx").textContent = db.exams.length;
  document.getElementById("admStatProg").textContent = db.chapterProgress.length;
  document.getElementById("admStatQuiz").textContent = db.quizResults.length;
  rebuildLiveSubjectsFromDb();
  refreshSubjectDropdowns();
  renderAdminSubjectExplorer();
  renderAdminOrg();
  renderAdminSession();

  const chSort = (document.getElementById("admChSort") || {}).value || "chapter";
  const sortedChapters = chSort === "recent" ? db.chapters.slice() : db.chapters.slice().sort((a, b) => {
    const byClass = classSortNum(a.studentClass) - classSortNum(b.studentClass) || String(a.studentClass || "").localeCompare(String(b.studentClass || ""));
    const bySubj = String(a.subject || "").localeCompare(String(b.subject || ""));
    const byCh = compareChapterVal(a.chapterNo, b.chapterNo);
    const byMod = moduleSortNum(a.module) - moduleSortNum(b.module);
    const byTitle = String(a.title || "").localeCompare(String(b.title || ""), undefined, { numeric: true });
    return chSort === "class" ? (byClass || byCh || bySubj || byMod || byTitle)
                              : (byClass || bySubj || byCh || byMod || byTitle);
  });
  document.getElementById("admChBody").innerHTML = sortedChapters.length ? sortedChapters.map((c, i) => {
    const isAct = c.active !== "No";
    return `<tr><td>${i + 1}</td><td>${esc(fmtClass(c.studentClass))}</td><td>${esc(c.subject)}</td><td>${esc(c.chapterNo)}</td><td>${fmtMath(c.title)}</td>
    <td>${c.contentUrl ? `<a href="${esc(sanitizeHttpUrl(c.contentUrl))}" target="_blank" rel="noopener" style="color:#93c5fd;">${esc(t("btnOpen"))}</a>` : "-"}</td>
    <td><button class="btn-ok-sm" style="background:${isAct ? "#15803d" : "#4b5563"};" onclick="toggleChActive('${jsAttr(c.chapterId)}','${isAct ? "No" : "Yes"}')">${isAct ? t("btnActive") : t("btnHidden")}</button></td>
    <td class="toolbar" style="gap:5px;"><button class="btn-del-sm" onclick="delCh('${jsAttr(c.chapterId)}',this)">${esc(t("btnDelete"))}</button>
    <button class="btn-del-sm" title="${esc(t("msgConfirmDelAllChapter"))}" onclick="delChGroup('${jsAttr(c.studentClass)}','${jsAttr(c.subject)}','${jsAttr(c.chapterNo)}',this)">${esc(t("btnDelAllChapter"))}</button></td></tr>`;
  }).join("") : emptyRow(8, t("msgNoChaptersYet"));

  const exSort = (document.getElementById("admExSort") || {}).value || "chapter";
  const sortedExams = exSort === "recent" ? db.exams.slice() : db.exams.slice().sort((a, b) => {
    const byClass = classSortNum(a.studentClass) - classSortNum(b.studentClass) || String(a.studentClass || "").localeCompare(String(b.studentClass || ""));
    const bySubj = String(a.subject || "").localeCompare(String(b.subject || ""));
    const byCh = compareChapterVal(a.chapter, b.chapter);
    const byTitle = String(a.title || "").localeCompare(String(b.title || ""), undefined, { numeric: true });
    return exSort === "class" ? (byClass || byCh || bySubj || byTitle)
                              : (byClass || bySubj || byCh || byTitle);
  });
  document.getElementById("admExBody").innerHTML = sortedExams.length ? sortedExams.map((ex, i) => {
    const isAct = ex.active !== "No";
    return `<tr><td>${i + 1}</td><td>${esc(fmtClass(ex.studentClass))}</td><td>${esc(ex.subject)}</td><td>${esc(ex.chapter)}</td><td>${fmtMath(ex.title)}</td><td>${(ex.questions || []).length} ${esc(t("lblQs"))}</td>
    <td><button class="btn-ok-sm" style="background:${isAct ? "#15803d" : "#4b5563"};" onclick="toggleExActive('${jsAttr(ex.examId)}','${isAct ? "No" : "Yes"}')">${isAct ? t("btnActive") : t("btnHidden")}</button></td>
    <td class="toolbar" style="gap:5px;"><button class="btn-del-sm" onclick="delEx('${jsAttr(ex.examId)}',this)">${esc(t("btnDelete"))}</button>
    <button class="btn-del-sm" title="${esc(t("msgConfirmDelAllPapers"))}" onclick="delExGroup('${jsAttr(ex.studentClass)}','${jsAttr(ex.subject)}','${jsAttr(ex.chapter)}',this)">${esc(t("btnDelAllPapers"))}</button></td></tr>`;
  }).join("") : emptyRow(8, t("msgNoExamsYet"));

  document.getElementById("admProgBody").innerHTML = db.chapterProgress.length ? db.chapterProgress.map((p, i) => `
    <tr><td>${i + 1}</td><td>${esc(p.timestamp)}</td><td class="mono">${esc(p.userId)}</td><td>${esc(p.name)}</td><td>${esc(fmtClass(p.studentClass))}</td><td>${esc(p.school)}</td><td>${esc(p.subject)}</td><td>${esc(p.chapterTitle)}</td><td>${statusBadge(p.status)}</td></tr>`).join("") : emptyRow(9, t("msgNoProgress"));

  document.getElementById("admQuizBody").innerHTML = db.quizResults.length ? db.quizResults.map((r, i) => `
    <tr><td>${i + 1}</td><td>${esc(r.timestamp)}</td><td class="mono">${esc(r.userId)}</td><td>${esc(r.name)}</td><td>${esc(fmtClass(r.studentClass))}</td><td>${esc(r.school)}</td><td>${esc(r.subject)}</td><td>${fmtMath(r.quizTitle)}</td><td>${scoreBadge(r.score)}</td><td>${statusBadge(r.status)}</td>
    <td><button type="button" class="btn-del-sm" title="${esc(t("msgConfirmDelResult"))}" onclick="delQuizResult('${esc(r.rowNo || "")}','${jsAttr(r.userId || "")}')">${esc(t("btnDelResult"))}</button></td></tr>`).join("") : emptyRow(11, t("msgNoQuiz"));

  document.getElementById("admStuBody").innerHTML = db.students.length ? db.students.map((s, i) => `
    <tr><td>${i + 1}</td><td class="mono">${esc(s.userId)}</td><td>${credCell(s.password)}</td><td>${esc(s.name)}</td><td>${esc(fmtClass(s.studentClass))}</td><td>${esc(s.school)}</td><td>${esc(s.phone)}</td>
    <td><button class="btn-del-sm" onclick="delStu('${jsAttr(s.userId)}',this)">${esc(t("btnDelete"))}</button></td></tr>`).join("") : emptyRow(8, t("msgNoStudents"));

  document.getElementById("admTchBody").innerHTML = db.teachers.length ? db.teachers.map((x, i) => `
    <tr><td>${i + 1}</td><td class="mono">${esc(x.userId)}</td><td>${credCell(x.password)}</td><td>${esc(x.name)}</td><td>${esc(x.school)}</td><td>${esc(x.cluster)}</td><td>${esc(x.district)}</td>
    <td><button class="btn-del-sm" onclick="delTch('${jsAttr(x.userId)}',this)">${esc(t("btnDelete"))}</button></td></tr>`).join("") : emptyRow(8, t("msgNoTeachers"));

  document.getElementById("admNoticesBody").innerHTML = db.notices.length ? db.notices.map((n, i) => `
    <tr><td>${i + 1}</td><td>${esc(n.timestamp)}</td><td>${esc(n.targetClass || "ALL")}</td><td>${esc(n.message)}</td><td><button class="btn-del-sm" onclick="delNotice('${jsAttr(n.id)}',this)">${esc(t("btnDelete"))}</button></td></tr>`).join("") : emptyRow(5, t("msgNoNotices"));
  if (currentLang === "bn") translateTableHeaders(true);
}

/* ---------- File import / export (works with or without XLSX CDN) ---------- */
function parseDelimited(text) {
  const t = String(text || "").replace(/^\uFEFF/, "");
  const rows = []; let row = [], cell = "", inQ = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (inQ) {
      if (ch === '"' && t[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') inQ = false;
      else cell += ch;
    } else if (ch === '"') inQ = true;
    else if (ch === "," || ch === "\t") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && t[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  const headers = rows.shift() || [];
  return rows.filter(r => r.some(c => String(c).trim() !== "")).map(r => {
    const o = {};
    headers.forEach((h, i) => { if (h) o[String(h).trim()] = String(r[i] ?? "").trim(); });
    return o;
  });
}
async function readSheetFile(file) {
  if (/\.csv$/i.test(file.name) || !window.XLSX) {
    return parseDelimited(await file.text());
  }
  const wb = XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: "array" });
  const name = wb.SheetNames.find(n => /exam|mcq|quiz|question|chapter/i.test(n)) || wb.SheetNames[0];
  return XLSX.utils.sheet_to_json(wb.Sheets[name], { defval: "" });
}
function downloadDelimited(filename, rows) {
  const csv = rows.map(arr => arr.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function downloadWorkbookOrCsv(filename, sheetName, rows) {
  if (window.XLSX) {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), sheetName);
    XLSX.writeFile(wb, filename.replace(/\.csv$/i, ".xlsx"));
  } else {
    downloadDelimited(filename, rows);
  }
}
function downloadChapterTemplate() {
  downloadWorkbookOrCsv("SIDHI_Chapters_Template.xlsx", "Chapters", [
    ["Class", "Subject", "ChapterNo", "Title", "ContentURL", "Notes"],
    ["Class 6", "Mathematics", "1", "Knowing Our Numbers", "", "Use Content Builder (Cloud Repo) to attach HTML"],
    ["Class 6", "Science", "1", "Food: Where Does It Come From?", "", "Use Content Builder (Cloud Repo) to attach HTML"]
  ]);
}
function downloadExamTemplate() {
  downloadWorkbookOrCsv("SIDHI_Exams_MultiSet_Template.xlsx", "Exams", [
    ["Class", "Subject", "Chapter", "ExamTitle", "Set", "TimeMin", "PassPct", "Type", "Question", "Option1", "Option2", "Option3", "Option4", "Answer", "Marks"],
    ["Class 10", "Mathematics", "Ch 1", "Class 10 Math Ch 1", "Set 1", "20", "40", "MCQ", "What is 10 + 15?", "20", "25", "30", "35", "B", "1"],
    ["Class 10", "Mathematics", "Ch 1", "Class 10 Math Ch 1", "Set 2", "20", "40", "MCQ", "What is 12 × 3?", "24", "30", "36", "42", "C", "1"],
    ["Class 10", "Mathematics", "Ch 1", "Class 10 Math Ch 1", "Set 3", "20", "40", "MCQ", "Square root of 49 is:", "5", "6", "7", "8", "C", "1"]
  ]);
}
function pickField(row, names) {
  const keys = Object.keys(row || {});
  for (const name of names) {
    const target = String(name).toLowerCase().replace(/[^a-z0-9]/g, "");
    const found = keys.find(k => k.toLowerCase().replace(/[^a-z0-9]/g, "") === target);
    if (found !== undefined && String(row[found] ?? "").trim() !== "") return String(row[found]).trim();
  }
  return "";
}
async function bulkUploadChapters() {
  const f = document.getElementById("admChExcel").files[0];
  if (!f) { showMsg("admChMsg", t("msgSelectExcelFirst"), "error"); return; }
  try {
    const rows = await readSheetFile(f);
    const items = rows.filter(x => pickField(x, ["Title"])).map((x, i) => ({
      chapterId: "CH" + (Date.now() + i),
      studentClass: normalizeClassKey(pickField(x, ["Class"]) || "Class 6"),
      subject: pickField(x, ["Subject"]) || "General",
      chapterNo: normalizeChapterNo(pickField(x, ["ChapterNo", "Chapter Number", "Chapter"]) || String(i + 1)),
      title: pickField(x, ["Title"]),
      contentUrl: pickField(x, ["ContentURL", "ContentUrl", "Link"]),
      notes: pickField(x, ["Notes"]),
      active: "Yes"
    }));
    if (!items.length) { showMsg("admChMsg", t("msgNoValidChapterRows"), "error"); return; }
    await postApi({ action: "bulkChapters", items: JSON.stringify(items) });
    db.chapters.push(...items);
    renderAdminDash();
    showMsg("admChMsg", t("msgUploadedChapters").replace("{n}", String(items.length)), "success");
    document.getElementById("admChExcel").value = "";
  } catch (err) { showMsg("admChMsg", t("msgImportFailed") + " " + err.message, "error"); }
}
async function bulkUploadExams() {
  const f = document.getElementById("admExExcel").files[0];
  if (!f) { showMsg("admExMsg", t("msgSelectExcelFirst"), "error"); return; }
  try {
    const rows = await readSheetFile(f);
    const map = {};
    const chapterKeysSeen = new Set(db.chapters.map(c =>
      `${normalizeClassKey(c.studentClass).toLowerCase()}|${String(c.subject || "").toLowerCase()}|${normalizeChapterNo(c.chapterNo || c.title).toLowerCase()}`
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
      const fullTitle = setName && !rawTitle.toLowerCase().includes(setName.toLowerCase()) ? `${rawTitle} (${setName})` : rawTitle;
      const key = `${cls}|${subj}|${ch}|${fullTitle}`;
      if (!map[key]) {
        map[key] = {
          examId: "EX" + (Date.now() + Object.keys(map).length),
          studentClass: cls, subject: subj, chapter: ch, title: fullTitle,
          timeMin: Number(pickField(x, ["TimeMin", "Duration", "Minutes"]) || 20),
          passPct: Number(pickField(x, ["PassPct", "PassPercent"]) || 40),
          negMarks: Number(pickField(x, ["NegMarks", "Negative"]) || 0),
          minReset: "Yes", questions: [], active: "Yes"
        };
      }
      // FIX: preserve option positions A–D so the answer letter never shifts
      const rawOpts = [
        pickField(x, ["Option1", "OptionA", "Opt1"]),
        pickField(x, ["Option2", "OptionB", "Opt2"]),
        pickField(x, ["Option3", "OptionC", "Opt3"]),
        pickField(x, ["Option4", "OptionD", "Opt4"])
      ];
      let last = rawOpts.length;
      while (last > 0 && !rawOpts[last - 1]) last--;
      const opts = rawOpts.slice(0, last);
      const qType = (pickField(x, ["Type", "QType"]) || (opts.length ? "MCQ" : "TF")).toUpperCase();
      const ans = pickField(x, ["Answer", "Ans", "Correct", "CorrectAnswer"]) || "A";
      const marks = Number(pickField(x, ["Marks", "Mark", "Points"]) || 1);
      map[key].questions.push({ type: qType, question: qText, options: opts, answer: ans, marks });

      // FIX: compare normalised chapter numbers to prevent duplicate auto-created chapters
      const chKey = `${cls.toLowerCase()}|${subj.toLowerCase()}|${normalizeChapterNo(ch).toLowerCase()}`;
      if (!chapterKeysSeen.has(chKey)) {
        chapterKeysSeen.add(chKey);
        autoChapters.push({
          chapterId: "CH" + (Date.now() + rowIdx),
          studentClass: cls, subject: subj, chapterNo: normalizeChapterNo(ch),
          title: `${subj} — ${ch}`, contentUrl: "",
          notes: "Auto-linked from uploaded MCQ bank", active: "Yes"
        });
      }
    });
    const items = Object.values(map);
    if (!items.length) { showMsg("admExMsg", t("msgNoValidMcq"), "error"); return; }
    if (autoChapters.length) {
      await postApi({ action: "bulkChapters", items: JSON.stringify(autoChapters) });
      db.chapters.push(...autoChapters);
    }
    await postApi({ action: "bulkExams", items: JSON.stringify(items) });
    db.exams.unshift(...items);
    renderAdminDash();
    showMsg("admExMsg", t("msgUploadedExams").replace("{n}", String(items.length)) + (autoChapters.length ? t("msgAutoChapters").replace("{n}", String(autoChapters.length)) : ""), "success");
    document.getElementById("admExExcel").value = "";
  } catch (err) { showMsg("admExMsg", t("msgImportFailed") + " " + err.message, "error"); }
}

function confirmInline(btn) {
  if (!btn.dataset.c) {
    btn.dataset.c = "1";
    btn.textContent = t("lblConfirmBtn");
    btn.classList.add("confirming");
    setTimeout(() => { if (btn.dataset.c) { delete btn.dataset.c; btn.textContent = "Delete"; btn.classList.remove("confirming"); } }, 5000);
    return false;
  }
  return true;
}
function hasPendingConfirm() { return !!document.querySelector(".btn-del-sm.confirming"); }
function isUserEditing() {
  const el = document.activeElement;
  return el && ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) && !document.querySelector(".modal-backdrop:not(.hidden)");
}
async function delStu(id, btn) { if (!confirmInline(btn)) return; db.students = db.students.filter(x => x.userId !== id); await postApi({ action: "deleteStudent", userId: id }); renderAdminDash(); if (currentTeacher) renderTeacherDash(); toast(t("toastDeleted"), "success"); }
async function delTch(id, btn) { if (!confirmInline(btn)) return; db.teachers = db.teachers.filter(x => x.userId !== id); await postApi({ action: "deleteTeacher", userId: id }); renderAdminDash(); toast(t("toastDeleted"), "success"); }
function confirmDelete(msg) { return window.confirm(msg + "\n" + t("msgCannotUndo")); }
async function delCh(id) {
  if (!confirmDelete(t("msgConfirmDelChapter"))) return;
  db.chapters = db.chapters.filter(x => x.chapterId !== id);
  await postApi({ action: "deleteChapter", chapterId: id });
  renderAdminDash(); toast(t("msgDeletedChapter"), "success");
}
async function delEx(id) {
  if (!confirmDelete(t("msgConfirmDelPaper"))) return;
  db.exams = db.exams.filter(x => x.examId !== id);
  await postApi({ action: "deleteExam", examId: id });
  renderAdminDash(); toast(t("msgDeletedPaper"), "success");
}
async function delQuizResult(rowNo, userId) {
  const row = (db.quizResults || []).find(r => Number(r.rowNo || 0) === Number(rowNo));
  const label = row ? `${row.name || ""} (${row.userId || ""}) — ${row.quizTitle || ""} · ${row.score || ""}` : `${userId || ""}`;
  if (!confirmDelete(`${t("msgConfirmDelResult")}\n${label}`)) return;
  const subMatch = row ? String(row.breakdown || "").match(/\[ID:([^\]]+)\]/) : null;
  const payload = {
    action: "deleteQuizResult",
    rowNo: Number(rowNo || 0),
    userId: String(userId || (row && row.userId) || ""),
    submissionId: subMatch ? subMatch[1] : ""
  };
  db.quizResults = db.quizResults.filter(r =>
    !(Number(r.rowNo || 0) === Number(rowNo) && String(r.userId || "").trim().toUpperCase() === String(userId || "").trim().toUpperCase()) &&
    !(subMatch && String(r.breakdown || "").includes(subMatch[1]))
  );
  renderAdminDash();
  try {
    await postApi(payload);
    // Refresh row numbers because deleting a Sheet row shifts all rows below it.
    await syncAll();
    renderAdminDash();
    toast(t("msgDeletedResult"), "success");
  } catch (err) {
    toast(t("syncOffline"), "warn");
  }
}
async function delAllQuizResults() {
  if (!confirmDelete(t("msgConfirmDelAllResults"))) return;
  db.quizResults = [];
  renderAdminDash();
  try {
    await postApi({ action: "deleteAllQuizResults" });
    await syncAll();
    renderAdminDash();
    toast(t("msgDeletedAllResults"), "success");
  } catch (err) {
    toast(t("syncOffline"), "warn");
  }
}
async function delSelectedSubject() {
  const cls = normalizeClassKey((document.getElementById("mgrClass") || {}).value || "Class 1");
  const subj = mgrSelectedSubject;
  if (!subj) { showMsg("mgrMsg", "Select or add a subject first.", "error"); return; }
  if (!confirmDelete(`${t("msgConfirmDelSubject")}\n${fmtClass(cls)} → ${subj}`)) return;
  const payload = { action: "deleteSubject", studentClass: cls, subject: subj };
  db.chapters = db.chapters.filter(c => !(normalizeClassKey(c.studentClass) === cls && String(c.subject || "").trim().toLowerCase() === subj.toLowerCase()));
  db.exams = db.exams.filter(e => !(normalizeClassKey(e.studentClass) === cls && String(e.subject || "").trim().toLowerCase() === subj.toLowerCase()));
  mgrSelectedSubject = "";
  rebuildLiveSubjectsFromDb();
  renderAdminDash();
  await postApi(payload);
  showMsg("mgrMsg", t("msgDeletedSubject"), "success");
  toast(t("msgDeletedSubject"), "success");
}
async function delSubject(cls, subj) {
  const sel = document.getElementById("mgrClass");
  if (sel) sel.value = normalizeClassKey(cls);
  mgrSelectedSubject = subj;
  return delSelectedSubject();
}
async function delChGroup(cls, subj, chapterNo) {
  const ch = normalizeChapterNo(chapterNo);
  if (!confirmDelete(`${t("msgConfirmDelAllChapter")}\n${fmtClass(cls)} → ${subj} → ${t("lblChPrefix")} ${ch}`)) return;
  const payload = { action: "deleteChapterGroup", studentClass: cls, subject: subj, chapterNo: ch };
  const sLow = String(subj || "").trim().toLowerCase();
  db.chapters = db.chapters.filter(c => !(normalizeClassKey(c.studentClass) === normalizeClassKey(cls) && String(c.subject || "").trim().toLowerCase() === sLow && normalizeChapterNo(c.chapterNo || c.title) === ch));
  db.exams = db.exams.filter(e => !(normalizeClassKey(e.studentClass) === normalizeClassKey(cls) && String(e.subject || "").trim().toLowerCase() === sLow && normalizeChapterNo(e.chapter) === ch));
  renderAdminDash();
  await postApi(payload);
  toast(t("msgDeletedChapter"), "success");
}
async function delExGroup(cls, subj, chapter) {
  const ch = normalizeChapterNo(chapter);
  if (!confirmDelete(`${t("msgConfirmDelAllPapers")}\n${fmtClass(cls)} → ${subj} → ${t("lblChPrefix")} ${ch}`)) return;
  const payload = { action: "deleteExamGroup", studentClass: cls, subject: subj, chapter: ch };
  const sLow = String(subj || "").trim().toLowerCase();
  db.exams = db.exams.filter(e => !(normalizeClassKey(e.studentClass) === normalizeClassKey(cls) && String(e.subject || "").trim().toLowerCase() === sLow && normalizeChapterNo(e.chapter) === ch));
  renderAdminDash();
  await postApi(payload);
  toast(t("msgDeletedAllPapers"), "success");
}
async function delNotice(id, btn) { if (!confirmInline(btn)) return; db.notices = db.notices.filter(x => x.id !== id); await postApi({ action: "deleteNotice", id }); renderNotices(); renderAdminDash(); toast(t("toastDeleted"), "success"); }
document.getElementById("admNoticeForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const message = document.getElementById("admNoticeText").value.trim();
  if (!message) return;
  const targetClass = normalizeClassKey((document.getElementById("admNoticeClass") || {}).value || "ALL");
  const item = { action: "addNotice", id: "N" + Date.now(), timestamp: nowStr(), targetClass, message };
  await postApi(item);
  if (!demoMode) db.notices.unshift(item);
  renderNotices(); renderAdminDash();
  showMsg("settingsMsg", "", "success");
  e.target.reset();
  toast(t("toastSaved"), "success");
});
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
  const cfg = loadGhSettings() || {};
  const token = sessionGhToken || cfg.token || (document.getElementById("ghToken").value || "").trim();
  const cls = normalizeClassKey((document.getElementById("exHtmlClass") || {}).value || "Class 10");
  const subj = getSelectedSubject("exHtml") || "General";
  const ch = ((document.getElementById("exHtmlChapter") || {}).value || "").trim() || "Ch 1";
  const title = ((document.getElementById("exHtmlTitle") || {}).value || "").trim();
  const singleFile = (document.getElementById("admExHtml").files || [])[0] || null;
  const folderFiles = Array.from(document.getElementById("admExFolder").files || []);
  const files = singleFile ? [singleFile] : folderFiles;
  if (!cfg.repo || !token) { showMsg("admExHtmlMsg", t("msgExCfgFirst"), "error"); return; }
  if (!files.length || !title) { showMsg("admExHtmlMsg", t("msgExFill"), "error"); return; }
  const folderPath = `exams/c${cls.replace(/\D+/g, "")}/${slugify(subj)}/${slugify(ch)}-${slugify(title).slice(0, 32)}`;
  showMsg("admExHtmlMsg", t("msgExSyncing").replace("{n}", String(files.length)).replace("{p}", cfg.repo + "/" + folderPath), "info");
  try {
    for (const f of files) {
      const rawRel = singleFile ? f.name : (f.webkitRelativePath || f.name).replace(/^[^/]+\//, "");
      const cleanRel = rawRel.replace(/^\/+/, "");
      await ghPutFile(cfg.repo, cfg.branch || "main", token, `${folderPath}/${cleanRel}`, await fileToBase64(f), `SIDHI: sync exam ${cls} ${subj} (${cleanRel})`);
    }
    const pagesBase = (cfg.pagesBase || "").replace(/\/+$/, "");
    if (!pagesBase) { showMsg("admExHtmlMsg", t("msgNeedBaseUrl"), "error"); return; }
    const examUrl = `${pagesBase}/${folderPath}/${pickEntryHtml(files, singleFile)}`;
    const setLabel = ((document.getElementById("exHtmlSet") || {}).value || "Set 1").trim() || "Set 1";
    const fullTitle = title.toLowerCase().includes(setLabel.toLowerCase()) ? title : `${title} (${setLabel})`;
    const examRec = {
      examId: "EX" + Date.now(), studentClass: cls, subject: subj, chapter: ch,
      setName: setLabel, title: fullTitle, timeMin: 20, passPct: 40, negMarks: 0, minReset: "Yes",
      externalUrl: examUrl, questions: [], active: "Yes"
    };
    await postApi({ action: "bulkExams", items: JSON.stringify([examRec]) });
    db.exams.unshift(examRec);
    renderAdminDash();
    showMsg("admExHtmlMsg", t("msgExSynced").replace("{u}", examUrl), "success");
    document.getElementById("admExHtml").value = "";
    document.getElementById("admExFolder").value = "";
  } catch (err) { showMsg("admExHtmlMsg", err && err.message ? err.message : t("msgSyncFailed"), "error"); }
}
async function publishSingleExamHtmlToCloudRepo() { return publishExamPackageToCloudRepo(); }

/* ---------- Admin Subject Explorer ---------- */
function rebuildLiveSubjectsFromDb() {
  const map = {};
  const add = (cls, subj) => {
    const cKey = normalizeClassKey(cls), sVal = String(subj || "").trim();
    if (!cKey || !sVal) return;
    if (!map[cKey]) map[cKey] = new Set();
    map[cKey].add(sVal);
  };
  (db.chapters || []).forEach(c => add(c.studentClass, c.subject));
  (db.exams || []).forEach(ex => add(ex.studentClass, ex.subject));
  const out = {};
  Object.keys(map).forEach(k => { out[k] = Array.from(map[k]).sort((a, b) => a.localeCompare(b)); });
  liveSubjectsByClass = out;
}
async function addSubjectForClass() {
  const cls = normalizeClassKey((document.getElementById("mgrClass") || {}).value || "Class 1");
  const subj = ((document.getElementById("mgrNewSubject") || {}).value || "").trim();
  if (!subj) { showMsg("mgrMsg", t("msgMgrEnterSubject"), "error"); return; }
  const placeholderChapter = {
    action: "addChapter", chapterId: "SUBJ_" + cls.replace(/\D+/g, "") + "_" + Date.now(),
    studentClass: cls, subject: subj, chapterNo: "0",
    title: subj + " (Subject Ready)", module: "Overview", contentUrl: "",
    notes: "Subject created by Admin (live synced)", active: "Yes"
  };
  await postApi(placeholderChapter);
  db.chapters.unshift(placeholderChapter);
  rebuildLiveSubjectsFromDb();
  mgrSelectedSubject = subj;
  document.getElementById("mgrNewSubject").value = "";
  renderAdminDash();
  showMsg("mgrMsg", t("msgMgrSubjectSaved").replace("{s}", subj).replace("{c}", fmtClass(cls)), "success");
}
function selectMgrSubject(subj) { mgrSelectedSubject = subj; renderAdminSubjectExplorer(); }
function renderAdminSubjectExplorer() {
  const clsEl = document.getElementById("mgrClass"), listEl = document.getElementById("mgrSubjectList");
  if (!clsEl || !listEl) return;
  const cls = normalizeClassKey(clsEl.value);
  const subjects = getSubjectsForClass(cls);
  if (!subjects.length) {
    mgrSelectedSubject = "";
    listEl.innerHTML = `<span class="subtitle">${esc(t("msgMgrNoSubjects").replace("{c}", fmtClass(cls)))}</span>`;
  } else {
    if (!mgrSelectedSubject || !subjects.includes(mgrSelectedSubject)) mgrSelectedSubject = subjects[0];
    listEl.innerHTML = subjects.map(s => `<span class="toolbar" style="gap:3px;">
      <button type="button" class="btn ${s === mgrSelectedSubject ? "btn-primary" : "btn-outline"}" style="padding:6px 12px;font-size:0.82rem;" onclick="selectMgrSubject('${jsAttr(s)}')">${esc(s)}</button>
      <button type="button" class="btn-del-sm" title="${esc(t("msgConfirmDelSubject"))}" onclick="delSubject('${jsAttr(cls)}','${jsAttr(s)}')">✕</button>
    </span>`).join("");
  }
  const titleEl = document.getElementById("mgrActiveSubjectTitle"), metaEl = document.getElementById("mgrActiveSubjectMeta"), chListEl = document.getElementById("mgrChaptersList");
  const delSubBtn = document.getElementById("btnDelSubject");
  if (delSubBtn) delSubBtn.classList.toggle("hidden", !mgrSelectedSubject);
  const papersSec = document.getElementById("mgrPapersSection"), papersEl = document.getElementById("mgrPapersList");
  if (!titleEl || !metaEl || !chListEl) return;
  if (!mgrSelectedSubject) {
    titleEl.textContent = t("msgMgrNoSubSel").replace("{c}", fmtClass(cls));
    metaEl.textContent = t("msgMgrAddSubjectHint");
    chListEl.innerHTML = "";
    if (papersSec) papersSec.classList.add("hidden");
    return;
  }
  const subjLow = mgrSelectedSubject.toLowerCase();
  titleEl.textContent = `${fmtClass(cls)} → ${mgrSelectedSubject}`;
  const matching = (db.chapters || []).filter(c => normalizeClassKey(c.studentClass) === cls && String(c.subject || "").trim().toLowerCase() === subjLow && !isPlaceholderChapter(c))
    .sort((a, b) => compareChapterVal(a.chapterNo, b.chapterNo) ||
      moduleSortNum(a.module) - moduleSortNum(b.module) ||
      String(a.title || "").localeCompare(String(b.title || ""), undefined, { numeric: true }));
  const papers = (db.exams || []).filter(e => normalizeClassKey(e.studentClass) === cls && String(e.subject || "").trim().toLowerCase() === subjLow)
    .sort((a, b) => compareChapterVal(a.chapter, b.chapter) ||
      String(a.title || "").localeCompare(String(b.title || ""), undefined, { numeric: true }));
  const chNums = Array.from(new Set(matching.map(c => normalizeChapterNo(c.chapterNo)))).sort(compareChapterVal);
  metaEl.textContent = `${chNums.length} ${t("unitChapters")} · ${papers.length} ${t("unitTests")} — ${mgrSelectedSubject}`;
  chListEl.innerHTML = matching.length
    ? `<div class="card-grid">${matching.map(c => `<div class="mod-tile">
        <div class="toolbar toolbar-between"><span class="lms-badge">${esc(t("lblChPrefix"))} ${esc(normalizeChapterNo(c.chapterNo))} · ${esc(fmtModule(c.module))}</span>
          <button type="button" class="btn-del-sm" title="${esc(t("msgConfirmDelChapter"))}" onclick="delCh('${jsAttr(c.chapterId)}')">✕</button></div>
        <strong>${fmtMath(c.title)}</strong>
        <span class="subtitle">${esc(c.notes || t("lblChapterNameOnly"))}</span>
        ${c.contentUrl ? `<a href="${esc(sanitizeHttpUrl(c.contentUrl))}" target="_blank" rel="noopener" class="btn btn-outline btn-sm-exit">${esc(t("btnOpen"))} ↗</a>` : ""}
      </div>`).join("")}</div>
      ${chNums.length ? `<div class="toolbar" style="margin-top:8px;">${chNums.map(ch => `<button type="button" class="btn-del-sm" title="${esc(t("msgConfirmDelAllChapter"))}" onclick="delChGroup('${jsAttr(cls)}','${jsAttr(mgrSelectedSubject)}','${jsAttr(ch)}')">${esc(t("btnDelAllChapter"))} · ${esc(t("lblChPrefix"))} ${esc(ch)}</button>`).join("")}</div>` : ""}`
    : `<p class="subtitle">${esc(t("msgMgrNoChaptersSaved"))}</p>`;
  if (papersSec && papersEl) {
    papersSec.classList.toggle("hidden", !papers.length);
    const paperChs = Array.from(new Set(papers.map(p => normalizeChapterNo(p.chapter)))).sort(compareChapterVal);
    papersEl.innerHTML = papers.map(ex => `<div class="quick-item">
      <span>📝 ${esc(t("lblChPrefix"))} ${esc(normalizeChapterNo(ex.chapter))} · ${fmtMath(ex.title)}</span>
      <button type="button" class="btn-del-sm" title="${esc(t("msgConfirmDelPaper"))}" onclick="delEx('${jsAttr(ex.examId)}')">${esc(t("btnDelPapers"))}</button>
    </div>`).join("") + (paperChs.length ? `<div class="toolbar" style="margin-top:6px;">${paperChs.map(ch => `<button type="button" class="btn-del-sm" title="${esc(t("msgConfirmDelAllPapers"))}" onclick="delExGroup('${jsAttr(cls)}','${jsAttr(mgrSelectedSubject)}','${jsAttr(ch)}')">${esc(t("btnDelAllPapers"))} · ${esc(t("lblChPrefix"))} ${esc(ch)}</button>`).join("")}</div>` : "");
  }
}
async function addChapterNameOnly() {
  const cls = normalizeClassKey((document.getElementById("mgrClass") || {}).value || "Class 1");
  const chNo = normalizeChapterNo((document.getElementById("mgrChNo") || {}).value || "1");
  const chName = ((document.getElementById("mgrChName") || {}).value || "").trim();
  if (!mgrSelectedSubject) { showMsg("mgrMsg", t("msgMgrSelectSubjectFirst"), "error"); return; }
  if (!chName) { showMsg("mgrMsg", t("msgMgrEnterChName"), "error"); return; }
  const rec = {
    action: "addChapter", chapterId: "CH" + Date.now(),
    studentClass: cls, subject: mgrSelectedSubject, chapterNo: chNo, title: chName,
    module: "Module 1", contentUrl: "", notes: "Chapter name saved by Admin (no HTML)", active: "Yes"
  };
  await postApi(rec);
  db.chapters.unshift(rec);
  document.getElementById("mgrChName").value = "";
  renderAdminDash();
  showMsg("mgrMsg", t("msgMgrChSaved").replace("{s}", chName).replace("{c}", fmtClass(cls)).replace("{sub}", mgrSelectedSubject), "success");
}

/* ---------- Settings ---------- */
function loadSettingsForm() {
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
  set("setSheetUrl", GOOGLE_SCRIPT_URL);
  set("setAdminUser", SETTINGS.adminUser);
  set("setAdminPass", SETTINGS.adminPass);
  set("setDemoMode", SETTINGS.demoMode);
  set("setSupportEmail", SETTINGS.supportEmail);
}
async function savePortalSettings() {
  SETTINGS.scriptUrl = (document.getElementById("setSheetUrl").value || "").trim() || DEFAULT_SCRIPT_URL;
  SETTINGS.adminUser = (document.getElementById("setAdminUser").value || "").trim() || "admin";
  SETTINGS.adminPass = document.getElementById("setAdminPass").value || "teacher2026";
  SETTINGS.demoMode = document.getElementById("setDemoMode").value || "auto";
  SETTINGS.supportEmail = (document.getElementById("setSupportEmail").value || "").trim();
  GOOGLE_SCRIPT_URL = SETTINGS.scriptUrl;
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(SETTINGS)); } catch {}
  demoMode = SETTINGS.demoMode === "on";
  lastDbSignature = "";
  const ok = await syncAll();
  renderAdminDash();
  showMsg("settingsMsg", t("msgStoredLocally") + (SETTINGS.demoMode === "on" ? " " + t("toastDemoOn") : (ok ? " " + t("toastCloudOn") : "")), "success");
}
function exportLocalBackup() {
  const blob = new Blob([JSON.stringify({ exportedAt: nowStr(), db }, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `SIDHI_Backup_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast(t("toastBackup"), "success");
}

/* ==================== CONTACT PANEL ==================== */
function resetContactVerify() {
  verifiedContactUser = null;
  const f = document.getElementById("contactForm"), v = document.getElementById("cntVerifyBox"), m = document.getElementById("contactMessage");
  if (f) f.classList.add("hidden");
  if (v) v.classList.remove("hidden");
  if (m) m.classList.add("hidden");
}
async function verifyContactAccount() {
  const role = (document.getElementById("cntRole").value || "Student").trim();
  const uid = (document.getElementById("cntUserId").value || "").trim().toUpperCase();
  const pass = (document.getElementById("cntPassword").value || "").trim().toUpperCase();
  if (!uid || !pass) { showMsg("contactMessage", currentLang === "bn" ? "ইউজার আইডি ও পাসওয়ার্ড দিন।" : "Enter User ID and Password.", "error"); return; }
  await syncAll();
  const list = role === "Teacher" ? db.teachers : db.students;
  const found = list.find(u => String(u.userId).trim().toUpperCase() === uid && String(u.password).trim().toUpperCase() === pass);
  if (!found) {
    verifiedContactUser = null;
    showMsg("contactMessage", currentLang === "bn" ? "ভূমিকা, ইউজার আইডি বা পাসওয়ার্ড মেলেনি।" : "Role, User ID, or Password did not match.", "error");
    return;
  }
  verifiedContactUser = Object.assign({}, found, { role });
  document.getElementById("cntVerifyBox").classList.add("hidden");
  document.getElementById("contactForm").classList.remove("hidden");
  document.getElementById("cntVerifiedInfo").innerHTML = `
    <strong>${esc(role)} ${esc(t("lblVerifiedInfo"))}</strong>
    <p class="subtitle">${esc(t("lblInfoName"))} <strong>${esc(found.name)}</strong> • ${esc(t("lblInfoId"))} <span class="mono">${esc(found.userId)}</span> • ${esc(t("lblInfoSchool"))} <strong>${esc(found.school)}</strong>${found.studentClass ? " • " + esc(fmtClass(found.studentClass)) : ""}</p>`;
  showMsg("contactMessage", currentLang === "bn" ? "যাচাই সফল! এবার আপনার ইমেইল আইডি ও প্রশ্ন লিখুন।" : "Verified! Now enter your Email ID and query.", "success");
}
document.getElementById("contactForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!verifiedContactUser) { showMsg("contactMessage", t("msgVerifyFirst"), "error"); return; }
  const senderEmail = (document.getElementById("cntSenderEmail").value || "").trim();
  const query = (document.getElementById("cntQuery").value || "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail) || !query) { showMsg("contactMessage", t("msgInvalidEmail"), "error"); return; }
  const rec = {
    action: "sendContactQuery", targetEmail: SETTINGS.supportEmail, senderEmail,
    role: verifiedContactUser.role, userId: verifiedContactUser.userId,
    name: verifiedContactUser.name, studentClass: verifiedContactUser.studentClass || "",
    school: verifiedContactUser.school || "", phone: verifiedContactUser.phone || "",
    query, timestamp: nowStr()
  };
  try { await postApi(rec); } catch { enqueuePending(rec); }
  const supportTo = SETTINGS.supportEmail;
  const subject = encodeURIComponent(`SIDHI ${verifiedContactUser.role} Query - ${verifiedContactUser.name} (${verifiedContactUser.userId})`);
  const body = encodeURIComponent(
    `Role: ${verifiedContactUser.role}\nName: ${verifiedContactUser.name}\nUser ID: ${verifiedContactUser.userId}\nClass: ${verifiedContactUser.studentClass || "-"}\nSchool: ${verifiedContactUser.school || "-"}\nPhone: ${verifiedContactUser.phone || "-"}\nEmail: ${senderEmail}\nDate: ${rec.timestamp}\n\nQuery:\n${query}`
  );
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportTo)) {
    window.open(`mailto:${supportTo}?subject=${subject}&body=${body}`, "_blank", "noopener");
  }
  showMsg("contactMessage", t("msgMailPrepared"), "success");
  e.target.reset();
});

/* ==================== POLLING & BOOT ==================== */
async function boot() {
  // Verify EN/BN key parity (catches missing translations in future edits)
  const enKeys = Object.keys(I18N.en), bnKeys = Object.keys(I18N.bn);
  const missing = enKeys.filter(k => !bnKeys.includes(k));
  if (missing.length) console.warn("SIDHI i18n missing BN keys:", missing);
  loadGhSettings();
  loadAdmCustomClasses();
  loadSettingsForm();
  setLanguageSafe();
  updateHomeBottomNav();
  await Promise.all([syncAll(), flushPendingSync()]);
  lastDbSignature = dbSignature(db);
  setInterval(async () => {
    if (document.hidden || demoMode) return;
    const ok = await syncAll();
    if (!ok || dbSignature(db) === lastDbSignature) return;
    if (isUserEditing() || hasPendingConfirm() || examRunning) { renderPending = true; return; }
    lastDbSignature = dbSignature(db);
    if (isAdmin) renderAdminDash();
    else if (currentTeacher) renderTeacherDash();
    else if (currentStudent) renderStudentDash();
    if (currentLang === "bn") translateTableHeaders(true);
  }, 25000);
  // Flush deferred renders once the user stops editing / confirming
  setInterval(() => {
    if (!renderPending || isUserEditing() || hasPendingConfirm() || examRunning) return;
    renderPending = false;
    lastDbSignature = dbSignature(db);
    if (isAdmin) renderAdminDash();
    else if (currentTeacher) renderTeacherDash();
    else if (currentStudent) renderStudentDash();
  }, 3000);
}
function setLanguageSafe() {
  let saved = "en";
  try { saved = localStorage.getItem(LANG_KEY) || "en"; } catch {}
  setLanguage(saved === "bn" ? "bn" : "en");
}
boot();

/* ---------- Bulk Student Import (validated, collision-safe, private credentials CSV) ---------- */
function downloadStudentTemplate(role) {
  const header = role === "teacher"
    ? ["Name", "Class", "Phone", "BirthYear"]
    : ["Name", "Class", "School", "Phone", "BirthYear"];
  downloadWorkbookOrCsv(`SIDHI_Students_Template_${role}.xlsx`, "Students", [header]);
}
async function bulkImportStudents(role) {
  const isTch = role === "teacher";
  const fileEl = document.getElementById(isTch ? "tchBulkStuFile" : "admBulkStuFile");
  const msgId = isTch ? "tchBulkStuMsg" : "admBulkStuMsg";
  const f = fileEl && fileEl.files && fileEl.files[0];
  if (!f) { showMsg(msgId, t("msgSelectImportFile"), "error"); return; }
  const defaultSchool = isTch ? String(currentTeacher.school || "").trim()
    : String((document.getElementById("admBulkSchool") || {}).value || "").trim();
  try {
    const rows = await readSheetFile(f);
    const created = [], usedIds = new Set(), seenRows = new Set();
    [...(db.students || []), ...(db.teachers || [])].forEach(u => usedIds.add(String(u.userId || "").trim().toUpperCase()));
    let skipped = 0;
    for (const r of rows) {
      const name = String(pickField(r, ["Name", "StudentName", "Student Name"]) || "").trim();
      if (!name) { skipped++; continue; }
      const cls = normalizeClassKey(pickField(r, ["Class", "StudentClass"]) || "");
      const school = isTch ? defaultSchool : (pickField(r, ["School", "SchoolName"]) || defaultSchool);
      const phone = (pickField(r, ["Phone", "Mobile", "WhatsApp"]) || "").replace(/\D/g, "");
      const birthYear = (pickField(r, ["BirthYear", "PIN", "BirthYearPIN"]) || "").replace(/\D/g, "");
      if (!cls || !school || !/^\d{10}$/.test(phone) || !/^\d{4}$/.test(birthYear)) { skipped++; continue; }
      const dupKey = normalizeSchoolKey(school) + "|" + name.toLowerCase() + "|" + phone;
      const exists = (db.students || []).some(s =>
        normalizeSchoolKey(s.school) === normalizeSchoolKey(school) &&
        String(s.name || "").trim().toLowerCase() === name.toLowerCase() &&
        String(s.phone || "").replace(/\D/g, "") === phone
      );
      if (seenRows.has(dupKey) || exists) { skipped++; continue; }
      seenRows.add(dupKey);
      let userId = gen5(), guard = 0;
      while (usedIds.has(userId) && guard++ < 200) userId = gen5();
      if (usedIds.has(userId)) { skipped++; continue; }
      usedIds.add(userId);
      const password = gen5();
      const rec = {
        action: "registerStudent", userId, password, name, studentClass: cls,
        school, phone, birthYear, addedBy: isTch ? currentTeacher.userId : "AdminBulk", createdAt: nowStr()
      };
      await postApi(rec);
      if (!demoMode) db.students.unshift(rec);
      created.push(rec);
    }
    if (!created.length) { showMsg(msgId, t("msgNoValidStuRows"), "error"); return; }
    let confirmed = created, pending = 0;
    if (!demoMode) {
      const ok = await syncAll();
      if (ok) {
        confirmed = created.filter(r => db.students.some(s => s.userId === r.userId));
        pending = created.length - confirmed.length;
        created.filter(r => !confirmed.includes(r)).forEach(r => enqueuePending(r));
      } else {
        confirmed = []; pending = created.length;
        created.forEach(r => enqueuePending(r));
      }
    }
    if (confirmed.length) {
      const rowsOut = [["Name", "Class", "School", "User ID", "Password", "Phone"],
        ...confirmed.map(r => [r.name, r.studentClass, r.school, r.userId, r.password, r.phone])];
      downloadDelimited(`SIDHI_New_Student_Credentials_${new Date().toISOString().slice(0, 10)}.csv`, rowsOut);
    }
    if (isTch) renderTeacherDash(); else renderAdminDash();
    let txt = t("msgBulkImportDone").replace("{n}", String(confirmed.length)).replace("{bad}", String(skipped));
    if (pending) txt += " " + t("msgBulkImportPending").replace("{n}", String(pending));
    if (confirmed.length) txt += " " + t("msgCredDownloaded");
    showMsg(msgId, txt, pending ? "warn" : "success");
    fileEl.value = "";
  } catch (err) {
    showMsg(msgId, t("msgBulkImportFailed") + " " + (err && err.message ? err.message : "Invalid file"), "error");
  }
}

/* ---------- PWA offline shell ---------- */
if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}
