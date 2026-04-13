// ================================================
// Springfield Academy — Firebase Data Layer
// ================================================

const FIRESTORE_COL = 'springfieldData';
const FIRESTORE_DOC = 'main';

// ── Seed / Default Data ──────────────────────────
const SEED_DATA = {
  notices: [
    { id: 1, title: "Annual Sports Day — March 25, 2024", content: "We are excited to announce our Annual Sports Day. All students must participate. Parents are welcome to attend and cheer. Please ensure your child wears the proper sports uniform.", category: "Event", priority: "High", date: "2024-03-15", author: "Principal" },
    { id: 2, title: "Parent-Teacher Meeting — April 5", content: "The quarterly Parent-Teacher Meeting will be held on April 5th from 2:00 PM to 5:00 PM. This is an important opportunity to discuss your child's progress. Please confirm attendance.", category: "Academic", priority: "High", date: "2024-03-14", author: "Vice Principal" },
    { id: 3, title: "Spring Break Holiday Notice", content: "School will remain closed for Spring Break from April 10 to April 20, 2024. Classes resume on April 21st. Enjoy the holidays!", category: "Holiday", priority: "Medium", date: "2024-03-12", author: "Admin" },
    { id: 4, title: "Library Book Return Reminder", content: "All students must return borrowed library books by March 30, 2024. Late returns will incur a fine of $1 per day.", category: "General", priority: "Low", date: "2024-03-10", author: "Librarian" },
    { id: 5, title: "Final Examination Schedule Released", content: "The final examination schedule for 2023-2024 has been published. Students can check the notice board or download the schedule from the school website.", category: "Examination", priority: "High", date: "2024-03-08", author: "Examination Dept" }
  ],
  results: [
    { id: 1, studentId: "SA2024001", studentName: "Emma Johnson",   class: "Class 10", exam: "First Term",  grade: "A+", percentage: 95, remarks: "Excellent performance! Keep up the great work.", date: "2024-03-01" },
    { id: 2, studentId: "SA2024002", studentName: "Michael Smith",  class: "Class 10", exam: "First Term",  grade: "A",  percentage: 88, remarks: "Very good performance. Continue working hard.", date: "2024-03-01" },
    { id: 3, studentId: "SA2024003", studentName: "Sophia Williams",class: "Class 9",  exam: "First Term",  grade: "A+", percentage: 97, remarks: "Outstanding achievement!", date: "2024-03-01" },
    { id: 4, studentId: "SA2024004", studentName: "James Brown",    class: "Class 9",  exam: "First Term",  grade: "B+", percentage: 82, remarks: "Good effort. Room for improvement.", date: "2024-03-01" },
    { id: 5, studentId: "SA2024005", studentName: "Olivia Davis",   class: "Class 8",  exam: "First Term",  grade: "A",  percentage: 90, remarks: "Excellent progress.", date: "2024-03-01" },
    { id: 6, studentId: "SA2024006", studentName: "William Miller", class: "Class 8",  exam: "First Term",  grade: "B",  percentage: 78, remarks: "Satisfactory. More practice needed.", date: "2024-03-01" },
    { id: 7, studentId: "SA2024007", studentName: "Ava Wilson",     class: "Class 7",  exam: "First Term",  grade: "A+", percentage: 94, remarks: "Exceptional performance!", date: "2024-03-01" },
    { id: 8, studentId: "SA2024008", studentName: "Noah Moore",     class: "Class 7",  exam: "First Term",  grade: "B+", percentage: 85, remarks: "Good work. Keep improving.", date: "2024-03-01" }
  ],
  teachers: [
    { id: 1, name: "Dr. Sarah Anderson",  subject: "Mathematics",      qualification: "Ph.D. in Mathematics",     experience: 15, email: "s.anderson@springfield.edu",  bio: "Dr. Anderson has been teaching mathematics for over 15 years. She specialises in calculus and algebra and has published several research papers.", photo: null },
    { id: 2, name: "Mr. Robert Taylor",   subject: "Science",          qualification: "M.Sc. in Physics",         experience: 12, email: "r.taylor@springfield.edu",     bio: "Mr. Taylor brings science to life with engaging experiments and practical demonstrations. He has won the Best Science Teacher award twice.", photo: null },
    { id: 3, name: "Ms. Jennifer Martinez",subject: "English Literature",qualification: "M.A. in English",        experience: 10, email: "j.martinez@springfield.edu",   bio: "Ms. Martinez is passionate about literature and creative writing. She runs the school's literary magazine and debate club.", photo: null },
    { id: 4, name: "Mr. David Thompson",  subject: "History",          qualification: "M.A. in History",          experience: 8,  email: "d.thompson@springfield.edu",   bio: "Mr. Thompson makes history fascinating with his storytelling approach. He organises annual field trips to historical sites.", photo: null },
    { id: 5, name: "Ms. Lisa Chen",       subject: "Computer Science", qualification: "M.S. in Computer Science", experience: 6,  email: "l.chen@springfield.edu",       bio: "Ms. Chen is an expert in programming and robotics. She leads the school's robotics club and coding competitions.", photo: null },
    { id: 6, name: "Mr. James Wilson",    subject: "Physical Education",qualification: "M.P.Ed",                  experience: 14, email: "j.wilson@springfield.edu",     bio: "Coach Wilson is dedicated to promoting fitness and sportsmanship. He coaches the basketball and soccer teams.", photo: null }
  ],
  classes: [
    { id: 1, name: "Class 10 — Science",  grade: "10", section: "A", teacher: "Dr. Sarah Anderson",   capacity: 40, enrolled: 38, description: "Advanced science stream with focus on Physics, Chemistry and Biology for students preparing for competitive exams.", subjects: ["Physics", "Chemistry", "Biology", "Math", "English"] },
    { id: 2, name: "Class 10 — Commerce", grade: "10", section: "B", teacher: "Ms. Jennifer Martinez",capacity: 40, enrolled: 35, description: "Commerce stream covering Accountancy, Business Studies and Economics for future entrepreneurs.", subjects: ["Accountancy", "Business Studies", "Economics", "English", "Math"] },
    { id: 3, name: "Class 9",             grade: "9",  section: "A", teacher: "Mr. Robert Taylor",    capacity: 42, enrolled: 40, description: "Comprehensive curriculum preparing students for higher secondary board examinations.", subjects: ["Science", "Math", "English", "Social Studies", "Hindi"] },
    { id: 4, name: "Class 8",             grade: "8",  section: "A", teacher: "Mr. David Thompson",   capacity: 45, enrolled: 43, description: "Middle school curriculum with strong focus on foundational academic skills.", subjects: ["Science", "Math", "English", "History", "Art"] },
    { id: 5, name: "Class 7",             grade: "7",  section: "A", teacher: "Ms. Lisa Chen",        capacity: 45, enrolled: 42, description: "Diverse subject exposure encouraging curiosity and critical thinking.", subjects: ["Science", "Math", "English", "Geography", "Computer"] },
    { id: 6, name: "Class 6",             grade: "6",  section: "A", teacher: "Mr. David Thompson",   capacity: 45, enrolled: 41, description: "Introduction to secondary level education with strong foundational subjects.", subjects: ["Science", "Math", "English", "Social Studies", "Music"] }
  ],
  messages: [],
  admin: { username: "admin", password: "admin123", name: "Administrator" },
  schoolInfo: { name: "Springfield Academy", address: "123 Education Street, Springfield, ST 12345", phone: "+1 (555) 123-4567", email: "info@springfieldacademy.edu" }
};

// ── App Data Cache ───────────────────────────────
let appData = null;

// ── Real-time change callbacks ────────────────────
const _dataChangeCallbacks = [];
let _firestoreUnsubscribe  = null;

function onDataChange(cb) { _dataChangeCallbacks.push(cb); }
function _notifyDataChange() { _dataChangeCallbacks.forEach(cb => cb()); }

// ── Load from Firestore (with onSnapshot) ─────────
async function loadAppData() {
  const docRef = db.collection(FIRESTORE_COL).doc(FIRESTORE_DOC);

  // Clean up any previous listener
  if (_firestoreUnsubscribe) { _firestoreUnsubscribe(); _firestoreUnsubscribe = null; }

  // Ensure document exists (seed on first visit)
  try {
    const snap = await docRef.get();
    if (!snap.exists) {
      appData = JSON.parse(JSON.stringify(SEED_DATA));
      await docRef.set(appData);
    }
  } catch (e) {
    console.warn('Firestore unavailable, using seed data:', e);
    appData = JSON.parse(JSON.stringify(SEED_DATA));
    return appData;
  }

  // Set up real-time listener; resolve promise on first snapshot
  return new Promise((resolve) => {
    let firstCall = true;
    _firestoreUnsubscribe = docRef.onSnapshot(
      snap => {
        if (snap.exists) appData = snap.data();
        if (firstCall) { firstCall = false; resolve(appData); }
        else { _notifyDataChange(); }
      },
      err => {
        console.warn('onSnapshot error:', err);
        if (firstCall) { firstCall = false; resolve(appData || JSON.parse(JSON.stringify(SEED_DATA))); }
      }
    );
  });
}

// ── Save to Firestore ────────────────────────────
async function saveAppData() {
  try {
    await db.collection(FIRESTORE_COL).doc(FIRESTORE_DOC).set(appData);
  } catch (e) {
    console.error('Firestore save error:', e);
  }
}

// ── getData / saveData shims (for admin.js compatibility) ──
function getData() { return appData || JSON.parse(JSON.stringify(SEED_DATA)); }
function saveData(data) { appData = data; saveAppData(); }

// ── Notices ──────────────────────────────────────
function getNotices()  { return (appData || {}).notices || []; }

function addNotice(notice) {
  notice.id   = Date.now();
  notice.date = new Date().toISOString().split('T')[0];
  appData.notices.unshift(notice);
  saveAppData();
  return notice;
}

function updateNotice(id, updated) {
  const idx = appData.notices.findIndex(n => n.id === id);
  if (idx !== -1) { appData.notices[idx] = { ...appData.notices[idx], ...updated }; saveAppData(); return appData.notices[idx]; }
  return null;
}

function deleteNotice(id) { appData.notices = appData.notices.filter(n => n.id !== id); saveAppData(); }

// ── Results ──────────────────────────────────────
function getResults() { return (appData || {}).results || []; }

function getResultByStudentId(studentId) {
  return getResults().filter(r => r.studentId.toLowerCase() === studentId.toLowerCase());
}

function addResult(result) {
  result.id   = Date.now();
  result.date = new Date().toISOString().split('T')[0];
  appData.results.push(result);
  saveAppData();
  return result;
}

function updateResult(id, updated) {
  const idx = appData.results.findIndex(r => r.id === id);
  if (idx !== -1) { appData.results[idx] = { ...appData.results[idx], ...updated }; saveAppData(); return appData.results[idx]; }
  return null;
}

function deleteResult(id) { appData.results = appData.results.filter(r => r.id !== id); saveAppData(); }

// ── Teachers ─────────────────────────────────────
function getTeachers() { return (appData || {}).teachers || []; }

function addTeacher(teacher) {
  teacher.id = Date.now();
  appData.teachers.push(teacher);
  saveAppData();
  return teacher;
}

function updateTeacher(id, updated) {
  const idx = appData.teachers.findIndex(t => t.id === id);
  if (idx !== -1) { appData.teachers[idx] = { ...appData.teachers[idx], ...updated }; saveAppData(); return appData.teachers[idx]; }
  return null;
}

function deleteTeacher(id) { appData.teachers = appData.teachers.filter(t => t.id !== id); saveAppData(); }

// ── Classes ──────────────────────────────────────
function getClasses() { return (appData || {}).classes || []; }

function addClass(cls) {
  cls.id = Date.now();
  appData.classes.push(cls);
  saveAppData();
  return cls;
}

function updateClass(id, updated) {
  const idx = appData.classes.findIndex(c => c.id === id);
  if (idx !== -1) { appData.classes[idx] = { ...appData.classes[idx], ...updated }; saveAppData(); return appData.classes[idx]; }
  return null;
}

function deleteClass(id) { appData.classes = appData.classes.filter(c => c.id !== id); saveAppData(); }

// ── Messages ─────────────────────────────────────
function getMessages() { return (appData || {}).messages || []; }

function addMessage(message) {
  message.id   = Date.now();
  message.date = new Date().toISOString();
  appData.messages.unshift(message);
  saveAppData();
  return message;
}

function deleteMessage(id) { appData.messages = appData.messages.filter(m => m.id !== id); saveAppData(); }

// ── Admissions ────────────────────────────────────
function getAdmissions() { return (appData || {}).admissions || []; }

function addAdmission(admission) {
  if (!appData.admissions) appData.admissions = [];
  admission.id     = Date.now();
  admission.date   = new Date().toISOString();
  admission.status = 'Pending';
  const dateStr    = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  admission.refNo  = `SA-ADM-${dateStr}-${String(admission.id).slice(-4)}`;
  appData.admissions.unshift(admission);
  saveAppData();
  return admission;
}

function updateAdmissionStatus(id, status) {
  const idx = (appData.admissions || []).findIndex(a => a.id === id);
  if (idx !== -1) { appData.admissions[idx].status = status; saveAppData(); return appData.admissions[idx]; }
  return null;
}

function deleteAdmission(id) {
  appData.admissions = (appData.admissions || []).filter(a => a.id !== id);
  saveAppData();
}

// ── Admin Auth ───────────────────────────────────
function getAdmin() { return (appData || {}).admin || { username: 'admin', password: 'admin123' }; }

function verifyAdmin(username, password) {
  const admin = getAdmin();
  return admin.username === username && admin.password === password;
}

function updateAdminPassword(newPassword) { appData.admin.password = newPassword; saveAppData(); }

// ── School Info ──────────────────────────────────
function getSchoolInfo() { return (appData || {}).schoolInfo || {}; }

function updateSchoolInfo(info) {
  appData.schoolInfo = { ...appData.schoolInfo, ...info };
  saveAppData();
}

// ── Reset ────────────────────────────────────────
async function resetToSeedData() {
  if (confirm('This will erase all custom data and restore the original demo. Are you sure?')) {
    appData = JSON.parse(JSON.stringify(SEED_DATA));
    await saveAppData();
    showToast('Data reset to demo state!', 'success');
    setTimeout(() => location.reload(), 1400);
  }
}
