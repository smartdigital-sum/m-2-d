// ================================================
// Springfield Academy — Admin Panel JavaScript
// ================================================

let currentSection = 'dashboard';
let deleteCallback  = null;

// ── Pagination State ─────────────────────────────
const PAGE_SIZE = 8;
let noticesPage = 1;
let resultsPage = 1;
let filteredResultsCache = null;

document.addEventListener('DOMContentLoaded', async function () {
  await loadAppData();   // wait for Firebase before anything
  checkAuth();
  // Re-render current section whenever Firestore data changes (onSnapshot)
  onDataChange(() => {
    loadDashboard();
    switch (currentSection) {
      case 'notices':    loadNoticesTable();    break;
      case 'results':    loadResultsTable();    break;
      case 'teachers':   loadTeachersGrid();    break;
      case 'classes':    loadClassesGrid();     break;
      case 'messages':   loadMessagesGrid();    break;
      case 'admissions': loadAdmissionsTable(); break;
    }
  });
});

// ── Auth (Firebase Auth + local fallback) ─────────
function checkAuth() {
  // Show login immediately, then check Firebase Auth state
  if (sessionStorage.getItem('adminLoggedIn') === 'true') {
    showDashboard();
  } else {
    auth.onAuthStateChanged(user => {
      if (user) { sessionStorage.setItem('adminLoggedIn', 'true'); showDashboard(); }
      else { showLogin(); }
    });
    showLogin();
  }
}

function showLogin() {
  document.getElementById('loginModal').style.display     = 'flex';
  document.getElementById('adminDashboard').style.display = 'none';
}

function showDashboard() {
  document.getElementById('loginModal').style.display     = 'none';
  document.getElementById('adminDashboard').style.display = 'flex';
  loadDashboard();
  loadSettingsForm();
}

async function handleLogin(event) {
  event.preventDefault();
  const identifier = document.getElementById('adminUsername').value.trim();
  const password   = document.getElementById('adminPassword').value;
  const errorDiv   = document.getElementById('loginError');
  errorDiv.textContent = '';

  // Build email: accept bare username or full email
  const email = identifier.includes('@') ? identifier : `${identifier}@springfieldacademy.edu`;

  try {
    // Attempt Firebase Auth first (proper session management)
    await auth.signInWithEmailAndPassword(email, password);
    sessionStorage.setItem('adminLoggedIn', 'true');
    showDashboard();
    showToast('Hey, welcome back!', 'success');
  } catch {
    // Fallback: local Firestore credential check (works in demo without Firebase Auth user)
    if (verifyAdmin(identifier, password)) {
      sessionStorage.setItem('adminLoggedIn', 'true');
      showDashboard();
      showToast('Hey, welcome back!', 'success');
    } else {
      errorDiv.textContent = 'Invalid username or password. Please try again.';
    }
  }
}

function logout() {
  auth.signOut().catch(() => {});
  sessionStorage.removeItem('adminLoggedIn');
  showLogin();
  document.getElementById('loginForm').reset();
}

// ── Section Navigation ───────────────────────────
function showSection(section) {
  currentSection = section;

  document.querySelectorAll('.sidebar-nav a').forEach(l => l.classList.remove('active'));
  const activeLink = document.querySelector(`.sidebar-nav a[onclick*="'${section}'"]`);
  if (activeLink) activeLink.classList.add('active');

  document.querySelectorAll('.admin-section').forEach(s => s.style.display = 'none');
  const sec = document.getElementById(`section-${section}`);
  if (sec) sec.style.display = 'block';

  const titles = { dashboard:'Dashboard', notices:'Manage Notices', results:'Manage Results', teachers:'Manage Teachers', classes:'Manage Classes', messages:'Contact Messages', admissions:'Admission Applications', settings:'Settings' };
  const el = document.getElementById('pageTitle');
  if (el) el.textContent = titles[section] || 'Dashboard';

  switch (section) {
    case 'dashboard':   loadDashboard();      break;
    case 'notices':     loadNoticesTable();   break;
    case 'results':     loadResultsTable();   break;
    case 'teachers':    loadTeachersGrid();   break;
    case 'classes':     loadClassesGrid();    break;
    case 'messages':    loadMessagesGrid();   break;
    case 'admissions':  loadAdmissionsTable(); break;
    case 'settings':    loadSettingsForm();   break;
  }
}

function handleSaveSchoolInfo(event) {
  event.preventDefault();
  updateSchoolInfo({
    name:    document.getElementById('schoolName').value.trim(),
    address: document.getElementById('schoolAddress').value.trim(),
    phone:   document.getElementById('schoolPhone').value.trim(),
    email:   document.getElementById('schoolEmail').value.trim()
  });
  showToast('School information saved!', 'success');
}

// ── Delete Confirmation ──────────────────────────
function confirmDelete(type, id) {
  deleteCallback = () => {
    switch (type) {
      case 'notice':    deleteNotice(id);    loadNoticesTable();    break;
      case 'result':    deleteResult(id);    loadResultsTable();    break;
      case 'teacher':   deleteTeacher(id);   loadTeachersGrid();    break;
      case 'class':     deleteClass(id);     loadClassesGrid();     break;
      case 'message':   deleteMessage(id);   loadMessagesGrid();    break;
      case 'admission': deleteAdmission(id); loadAdmissionsTable(); break;
    }
    loadDashboard();
    showToast('Item deleted successfully.', 'success');
    closeModal('deleteModal');
  };
  document.getElementById('confirmDeleteBtn').onclick = deleteCallback;
  openModal('deleteModal');
}

// ── Modals ───────────────────────────────────────
function openModal(id)  { const m = document.getElementById(id); if (m) m.classList.add('active'); }
function closeModal(id) { const m = document.getElementById(id); if (m) m.classList.remove('active'); }

window.onclick = function (event) {
  if (event.target.classList.contains('modal')) event.target.classList.remove('active');
};

// ── Dashboard Data Loading ───────────────────────
function loadDashboard() {
  const notices = getNotices();
  const elTotalNotices = document.getElementById('totalNotices');
  if (elTotalNotices) elTotalNotices.textContent = notices.length;
  const elTotalStudents = document.getElementById('totalStudents');
  if (elTotalStudents) elTotalStudents.textContent = getResults().length;
  const elTotalTeachers = document.getElementById('totalTeachers');
  if (elTotalTeachers) elTotalTeachers.textContent = getTeachers().length;
  const elTotalMessages = document.getElementById('totalMessages');
  if (elTotalMessages) elTotalMessages.textContent = getMessages().length;
  const elTotalAdmissions = document.getElementById('totalAdmissions');
  if (elTotalAdmissions) elTotalAdmissions.textContent = getAdmissions().length;

  // Update admissions badge in sidebar
  const admCount  = getAdmissions().filter(a => a.status === 'Pending').length;
  const admBadge  = document.getElementById('admissionsBadge');
  if (admBadge) { admBadge.textContent = admCount; admBadge.style.display = admCount > 0 ? 'inline-flex' : 'none'; }

  const recentList = document.getElementById('recentNotices');
  if (recentList) {
    if (notices.length === 0) {
      recentList.innerHTML = '<p style="color:var(--gray-500);font-size:0.9rem;">No recent notices.</p>';
    } else {
      const recent = [...notices].sort((a,b) => new Date(b.date) - new Date(a.date)).slice(0,4);
      recentList.innerHTML = recent.map(n => `
        <div style="border-bottom:1px solid var(--gray-200);padding:12px 0;">
          <h4 style="font-size:0.9rem;margin-bottom:4px;color:var(--navy);">${escapeHtml(n.title)}</h4>
          <span style="font-size:0.75rem;color:var(--gray-500);">${formatDate(n.date)}</span>
        </div>
      `).join('');
    }
  }
}

function loadNoticesTable() {
  const notices = getNotices().sort((a,b) => new Date(b.date) - new Date(a.date));
  renderNoticesPage(notices, noticesPage);
}

function renderNoticesPage(notices, page) {
  const tbody  = document.getElementById('noticesTableBody');
  const pagBar = document.getElementById('noticesPagination');
  if (!tbody) return;

  const totalPages = Math.max(1, Math.ceil(notices.length / PAGE_SIZE));
  noticesPage = Math.min(page, totalPages);
  const start = (noticesPage - 1) * PAGE_SIZE;
  const slice = notices.slice(start, start + PAGE_SIZE);

  if (notices.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--gray-500);">No notices found.</td></tr>';
    if (pagBar) pagBar.innerHTML = '';
    return;
  }

  tbody.innerHTML = slice.map(n => `
    <tr>
      <td><strong>${escapeHtml(n.title)}</strong></td>
      <td><span class="notice-priority ${n.category.toLowerCase()}">${n.category}</span></td>
      <td>${formatDate(n.date)}</td>
      <td><span class="notice-priority ${n.priority.toLowerCase()}">${n.priority}</span></td>
      <td>
        <button onclick="confirmDelete('notice', '${n.id}')" class="btn btn-danger btn-sm" title="Delete"><i class="fas fa-trash"></i></button>
      </td>
    </tr>
  `).join('');

  if (pagBar) pagBar.innerHTML = buildPagination(noticesPage, totalPages, 'goNoticesPage', notices.length);
}

function goNoticesPage(page) {
  noticesPage = page;
  const notices = getNotices().sort((a,b) => new Date(b.date) - new Date(a.date));
  renderNoticesPage(notices, page);
}

function loadResultsTable() {
  filteredResultsCache = null;
  resultsPage = 1;
  const results = getResults().sort((a,b) => new Date(b.date) - new Date(a.date));
  renderResultsPage(results, 1);
}

function filterResults() {
  resultsPage = 1;
  const term = document.getElementById('resultSearch').value.toLowerCase();
  filteredResultsCache = getResults().filter(r =>
    r.studentId.toLowerCase().includes(term) || r.studentName.toLowerCase().includes(term)
  ).sort((a,b) => new Date(b.date) - new Date(a.date));
  renderResultsPage(filteredResultsCache, 1);
}

function renderResultsList(results) {
  renderResultsPage(results, resultsPage);
}

function renderResultsPage(results, page) {
  const tbody  = document.getElementById('resultsTableBody');
  const pagBar = document.getElementById('resultsPagination');
  if (!tbody) return;

  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  resultsPage = Math.min(page, totalPages);
  const start = (resultsPage - 1) * PAGE_SIZE;
  const slice = results.slice(start, start + PAGE_SIZE);

  if (results.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--gray-500);">No results found.</td></tr>';
    if (pagBar) pagBar.innerHTML = '';
    return;
  }

  tbody.innerHTML = slice.map(r => `
    <tr>
      <td><strong>${escapeHtml(r.studentId)}</strong></td>
      <td>${escapeHtml(r.studentName)}</td>
      <td>${escapeHtml(r.class)}</td>
      <td>${escapeHtml(r.exam)}</td>
      <td><span style="background:var(--blue-pale);color:var(--blue);padding:4px 8px;border-radius:4px;font-weight:bold;">${r.grade}</span></td>
      <td>${r.percentage}%</td>
      <td>
        <button onclick="confirmDelete('result', '${r.id}')" class="btn btn-danger btn-sm" title="Delete"><i class="fas fa-trash"></i></button>
      </td>
    </tr>
  `).join('');

  if (pagBar) pagBar.innerHTML = buildPagination(resultsPage, totalPages, 'goResultsPage', results.length);
}

function goResultsPage(page) {
  resultsPage = page;
  const list = filteredResultsCache || getResults().sort((a,b) => new Date(b.date) - new Date(a.date));
  renderResultsPage(list, page);
}

// ── Pagination Builder ───────────────────────────
function buildPagination(currentPage, totalPages, fnName, totalItems) {
  if (totalPages <= 1) return '';
  const start = (currentPage - 1) * PAGE_SIZE + 1;
  const end   = Math.min(currentPage * PAGE_SIZE, totalItems);
  let html = `<span class="pag-info">Showing ${start}–${end} of ${totalItems}</span>`;
  html += `<div class="pag-controls">`;
  html += `<button class="pag-btn" onclick="${fnName}(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}><i class="fas fa-chevron-left"></i></button>`;

  // Page numbers (show max 5 around current)
  const range = [];
  for (let i = Math.max(1, currentPage - 2); i <= Math.min(totalPages, currentPage + 2); i++) range.push(i);
  if (range[0] > 1) html += `<button class="pag-btn" onclick="${fnName}(1)">1</button>${range[0] > 2 ? '<span class="pag-ellipsis">…</span>' : ''}`;
  range.forEach(p => { html += `<button class="pag-btn${p === currentPage ? ' active' : ''}" onclick="${fnName}(${p})">${p}</button>`; });
  if (range[range.length-1] < totalPages) html += `${range[range.length-1] < totalPages - 1 ? '<span class="pag-ellipsis">…</span>' : ''}<button class="pag-btn" onclick="${fnName}(${totalPages})">${totalPages}</button>`;

  html += `<button class="pag-btn" onclick="${fnName}(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}><i class="fas fa-chevron-right"></i></button>`;
  html += `</div>`;
  return html;
}

function loadTeachersGrid() {
  const grid = document.getElementById('teachersAdminGrid');
  if (!grid) return;
  const teachers = getTeachers();
  if (teachers.length === 0) {
    grid.innerHTML = '<div style="grid-column:1/-1;">No teachers found.</div>';
    return;
  }
  grid.innerHTML = teachers.map(t => `
    <div style="background:var(--white);padding:24px;border-radius:var(--radius-lg);box-shadow:var(--shadow-sm);border:1px solid var(--gray-200);">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;">
        <h4 style="font-size:1.1rem;color:var(--navy);margin-bottom:6px;">${escapeHtml(t.name)}</h4>
        <button onclick="confirmDelete('teacher', '${t.id}')" class="btn btn-danger btn-sm" style="padding:4px 8px;font-size:0.75rem;"><i class="fas fa-trash"></i></button>
      </div>
      <p style="color:var(--blue);font-size:0.85rem;font-weight:600;margin-bottom:12px;">${escapeHtml(t.subject)}</p>
      <p style="font-size:0.85rem;color:var(--gray-600);"><i class="fas fa-graduation-cap"></i> ${escapeHtml(t.qualification)}</p>
    </div>
  `).join('');
}

function loadClassesGrid() {
  const grid = document.getElementById('classesAdminGrid');
  if (!grid) return;
  const classes = getClasses();
  if (classes.length === 0) {
    grid.innerHTML = '<div style="grid-column:1/-1;">No classes found.</div>';
    return;
  }
  grid.innerHTML = classes.map(c => `
    <div style="background:var(--white);padding:24px;border-radius:var(--radius-lg);box-shadow:var(--shadow-sm);border:1px solid var(--gray-200);">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;">
        <h4 style="font-size:1.1rem;color:var(--navy);margin-bottom:6px;">${escapeHtml(c.name)}</h4>
        <button onclick="confirmDelete('class', '${c.id}')" class="btn btn-danger btn-sm" style="padding:4px 8px;font-size:0.75rem;"><i class="fas fa-trash"></i></button>
      </div>
      <p style="color:var(--blue);font-size:0.85rem;font-weight:600;margin-bottom:12px;">Grade ${c.grade} — ${escapeHtml(c.teacher)}</p>
      <div style="display:flex;flex-wrap:wrap;gap:6px;">
        ${c.subjects.map(s => `<span style="font-size:0.7rem;background:var(--gray-100);color:var(--gray-600);padding:4px 8px;border-radius:4px;">${escapeHtml(s)}</span>`).join('')}
      </div>
    </div>
  `).join('');
}

function loadMessagesGrid() {
  const container = document.getElementById('messagesContainer');
  if (!container) return;
  const messages = getMessages().sort((a,b) => new Date(b.date) - new Date(a.date));
  if (messages.length === 0) {
    container.innerHTML = '<div style="padding:24px;text-align:center;background:var(--white);border-radius:var(--radius-lg);">No messages received.</div>';
    return;
  }
  container.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(300px, 1fr));gap:24px;">
    ${messages.map(m => `
      <div style="background:var(--white);padding:24px;border-radius:var(--radius-lg);box-shadow:var(--shadow-sm);border:1px solid var(--gray-200);display:flex;flex-direction:column;">
        <div style="display:flex;justify-content:space-between;margin-bottom:12px;">
          <strong style="color:var(--navy);">${escapeHtml(m.name)}</strong>
          <span style="font-size:0.75rem;color:var(--gray-500);">${formatDate(m.date)}</span>
        </div>
        <div style="font-size:0.85rem;color:var(--blue);margin-bottom:12px;"><a href="mailto:${escapeHtml(m.email)}">${escapeHtml(m.email)}</a></div>
        <div style="font-weight:600;font-size:0.9rem;margin-bottom:8px;">${escapeHtml(m.subject)}</div>
        <p style="font-size:0.85rem;color:var(--gray-600);flex:1;">${escapeHtml(m.message)}</p>
        <div style="margin-top:16px;text-align:right;">
          <button onclick="confirmDelete('message', '${m.id}')" class="btn btn-danger btn-sm" title="Delete"><i class="fas fa-trash"></i></button>
        </div>
      </div>
    `).join('')}
  </div>`;
}

// ── Admissions Table ──────────────────────────────
function loadAdmissionsTable() {
  const container = document.getElementById('admissionsContainer');
  if (!container) return;

  const admissions = getAdmissions().sort((a, b) => new Date(b.date) - new Date(a.date));
  if (admissions.length === 0) {
    container.innerHTML = '<div style="padding:40px;text-align:center;background:var(--white);border-radius:var(--radius-lg);color:var(--gray-500);">No admission applications yet. They will appear here once parents submit the online form.</div>';
    return;
  }

  const statusColors = { Pending:'#f59e0b', 'Under Review':'#3b82f6', Accepted:'#10b981', Rejected:'#ef4444' };

  container.innerHTML = `
    <div class="data-table-container">
      <table class="data-table">
        <thead>
          <tr>
            <th>Ref No.</th>
            <th>Student</th>
            <th>Class</th>
            <th>Parent</th>
            <th>Phone</th>
            <th>Date</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          ${admissions.map(a => `
            <tr>
              <td><strong style="color:var(--blue);font-size:0.82rem;">${escapeHtml(a.refNo)}</strong></td>
              <td>${escapeHtml(a.studentName)}</td>
              <td>${escapeHtml(a.classApplying)}</td>
              <td>${escapeHtml(a.parentName)}</td>
              <td>${escapeHtml(a.phone)}</td>
              <td style="font-size:0.82rem;">${formatDate(a.date)}</td>
              <td>
                <select onchange="updateAdmissionStatus(${a.id}, this.value)"
                  style="font-size:0.8rem;padding:4px 8px;border-radius:4px;border:1px solid var(--gray-300);color:${statusColors[a.status] || 'inherit'};font-weight:600;">
                  <option value="Pending"       ${a.status==='Pending'?'selected':''}>Pending</option>
                  <option value="Under Review"  ${a.status==='Under Review'?'selected':''}>Under Review</option>
                  <option value="Accepted"      ${a.status==='Accepted'?'selected':''}>Accepted</option>
                  <option value="Rejected"      ${a.status==='Rejected'?'selected':''}>Rejected</option>
                </select>
              </td>
              <td>
                <button onclick="confirmDelete('admission', '${a.id}')" class="btn btn-danger btn-sm" title="Delete">
                  <i class="fas fa-trash"></i>
                </button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

// ── Teacher Photo Upload ──────────────────────────
function previewTeacherPhoto(input) {
  const file = input.files[0];
  if (!file) return;
  document.getElementById('teacherPhotoFileName').textContent = file.name;
  const reader = new FileReader();
  reader.onload = e => {
    document.getElementById('teacherPhotoPreviewImg').src = e.target.result;
    document.getElementById('teacherPhotoPreview').style.display = 'block';
  };
  reader.readAsDataURL(file);
}

async function uploadTeacherPhoto() {
  const fileInput = document.getElementById('teacherPhotoFile');
  const file      = fileInput ? fileInput.files[0] : null;

  if (!file) {
    // Fall back to manually entered URL
    return document.getElementById('teacherPhoto').value.trim() || null;
  }

  try {
    showToast('Uploading photo…', 'info');
    const safeName  = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const photoRef  = storage.ref(`teachers/${Date.now()}_${safeName}`);
    const snapshot  = await photoRef.put(file);
    const downloadURL = await snapshot.ref.getDownloadURL();
    showToast('Photo uploaded successfully', 'success');
    return downloadURL;
  } catch (e) {
    console.warn('Photo upload failed, using URL field:', e);
    showToast('Photo upload failed — using URL if provided.', 'error');
    return document.getElementById('teacherPhoto').value.trim() || null;
  }
}

function loadSettingsForm() {
  const info = getSchoolInfo();
  const elName = document.getElementById('schoolName');
  if(elName) {
    elName.value = info.name || '';
    document.getElementById('schoolAddress').value = info.address || '';
    document.getElementById('schoolPhone').value = info.phone || '';
    document.getElementById('schoolEmail').value = info.email || '';
  }
}

// ── Form Handlers ────────────────────────────────
function handleNoticeSubmit(event) {
  event.preventDefault();
  const title = document.getElementById('noticeTitle').value.trim();
  const category = document.getElementById('noticeCategory').value;
  const priority = document.getElementById('noticePriority').value;
  const content = document.getElementById('noticeContent').value.trim();
  if(!title || !content) return;
  
  addNotice({ title, category, priority, content, date: new Date().toISOString(), author: 'Administrator' });
  closeModal('addNoticeModal');
  document.getElementById('noticeForm').reset();
  loadNoticesTable();
  loadDashboard();
  showToast('Notice added successfully', 'success');
}

function handleResultSubmit(event) {
  event.preventDefault();
  addResult({
    studentId: document.getElementById('resultStudentId').value.trim(),
    studentName: document.getElementById('resultStudentName').value.trim(),
    class: document.getElementById('resultClass').value.trim(),
    exam: document.getElementById('resultExam').value.trim(),
    grade: document.getElementById('resultGrade').value,
    percentage: document.getElementById('resultPercentage').value,
    remarks: document.getElementById('resultRemarks').value.trim(),
    date: new Date().toISOString()
  });
  closeModal('addResultModal');
  document.getElementById('resultForm').reset();
  loadResultsTable();
  loadDashboard();
  showToast('Result added successfully', 'success');
}

async function handleTeacherSubmit(event) {
  event.preventDefault();
  const submitBtn = event.target.querySelector('[type="submit"]');
  if (submitBtn) { submitBtn.disabled = true; submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving…'; }

  const photoUrl = await uploadTeacherPhoto();

  addTeacher({
    name:          document.getElementById('teacherName').value.trim(),
    subject:       document.getElementById('teacherSubject').value.trim(),
    qualification: document.getElementById('teacherQualification').value.trim(),
    experience:    document.getElementById('teacherExperience').value.trim(),
    email:         document.getElementById('teacherEmail').value.trim(),
    bio:           document.getElementById('teacherBio').value.trim(),
    photo:         photoUrl
  });

  closeModal('addTeacherModal');
  document.getElementById('teacherForm').reset();
  // Reset photo UI
  const preview = document.getElementById('teacherPhotoPreview');
  if (preview) preview.style.display = 'none';
  const nameEl = document.getElementById('teacherPhotoFileName');
  if (nameEl) nameEl.textContent = 'No file chosen';

  if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = '<i class="fas fa-save"></i> Save Teacher'; }
  loadTeachersGrid();
  loadDashboard();
  showToast('Teacher added successfully', 'success');
}

function handleClassSubmit(event) {
  event.preventDefault();
  const subjectsStr = document.getElementById('classSubjects').value.trim();
  addClass({
    name: document.getElementById('className').value.trim(),
    grade: document.getElementById('classGrade').value,
    section: document.getElementById('classSection').value,
    teacher: document.getElementById('classTeacher').value.trim(),
    capacity: document.getElementById('classCapacity').value,
    description: document.getElementById('classDescription').value.trim(),
    subjects: subjectsStr ? subjectsStr.split(',').map(s=>s.trim()) : []
  });
  closeModal('addClassModal');
  document.getElementById('classForm').reset();
  loadClassesGrid();
  loadDashboard();
  showToast('Class added successfully', 'success');
}

function handleChangePassword(event) {
  event.preventDefault();
  const current = document.getElementById('currentPassword').value;
  const newPass = document.getElementById('newPassword').value;
  const confirm = document.getElementById('confirmPassword').value;

  const admin = getAdmin();
  if (current !== admin.password) { showToast('Current password incorrect', 'error'); return; }
  if (newPass !== confirm) { showToast('New passwords do not match', 'error'); return; }

  updateAdminPassword(newPass);
  document.getElementById('changePasswordForm').reset();
  showToast('Password updated successfully', 'success');
}

// ── Utilities ────────────────────────────────────
function escapeHtml(text) {
  if (!text && text !== 0) return '';
  const d = document.createElement('div');
  d.textContent = String(text);
  return d.innerHTML;
}

function formatDate(dateString) {
  if (!dateString) return '';
  return new Date(dateString).toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' });
}

function formatDateTime(dateString) {
  if (!dateString) return '';
  return new Date(dateString).toLocaleString('en-US', { year:'numeric', month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' });
}

function showToast(message, type = 'info') {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icons = { success:'fa-check-circle', error:'fa-exclamation-circle', info:'fa-info-circle' };
  toast.innerHTML = `<i class="fas ${icons[type] || icons.info}"></i> ${escapeHtml(message)}`;
  document.body.appendChild(toast);
  setTimeout(() => { toast.style.opacity='0'; toast.style.transition='opacity 0.4s'; setTimeout(()=>toast.remove(),400); }, 3200);
}
