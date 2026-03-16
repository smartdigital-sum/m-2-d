// ================================================
// Springfield Academy — Admin Panel JavaScript
// ================================================

let currentSection = 'dashboard';
let deleteCallback  = null;

document.addEventListener('DOMContentLoaded', async function () {
  await loadAppData();   // wait for Firebase before anything
  checkAuth();
});

// ── Auth ─────────────────────────────────────────
function checkAuth() {
  sessionStorage.getItem('adminLoggedIn') === 'true' ? showDashboard() : showLogin();
}

function showLogin() {
  document.getElementById('loginModal').style.display  = 'flex';
  document.getElementById('adminDashboard').style.display = 'none';
}

function showDashboard() {
  document.getElementById('loginModal').style.display  = 'none';
  document.getElementById('adminDashboard').style.display = 'flex';
  loadDashboard();
  loadSettingsForm();
}

function handleLogin(event) {
  event.preventDefault();
  const username = document.getElementById('adminUsername').value.trim();
  const password = document.getElementById('adminPassword').value;
  const errorDiv = document.getElementById('loginError');

  if (verifyAdmin(username, password)) {
    sessionStorage.setItem('adminLoggedIn', 'true');
    errorDiv.textContent = '';
    showDashboard();
    showToast('Welcome back, Administrator!', 'success');
  } else {
    errorDiv.textContent = 'Invalid username or password. Please try again.';
  }
}

function logout() {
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

  const titles = { dashboard:'Dashboard', notices:'Manage Notices', results:'Manage Results', teachers:'Manage Teachers', classes:'Manage Classes', messages:'Contact Messages', settings:'Settings' };
  const el = document.getElementById('pageTitle');
  if (el) el.textContent = titles[section] || 'Dashboard';

  switch (section) {
    case 'dashboard': loadDashboard();     break;
    case 'notices':   loadNoticesTable();  break;
    case 'results':   loadResultsTable();  break;
    case 'teachers':  loadTeachersGrid();  break;
    case 'classes':   loadClassesGrid();   break;
    case 'messages':  loadMessages();      break;
    case 'settings':  loadSettingsForm();  break;
  }
}

// ── Dashboard ────────────────────────────────────
function loadDashboard() {
  const data = getData();
  const set  = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

  set('totalNotices',  (data.notices  || []).length);
  set('totalStudents', (data.results  || []).length);
  set('totalTeachers', (data.teachers || []).length);
  set('totalMessages', (data.messages || []).length);

  const badge = document.getElementById('messageBadge');
  if (badge) {
    const count = (data.messages || []).length;
    badge.textContent    = count;
    badge.style.display  = count > 0 ? 'inline-block' : 'none';
  }

  const recentEl = document.getElementById('recentNotices');
  if (recentEl && data.notices) {
    const sorted = [...data.notices].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 4);
    recentEl.innerHTML = sorted.length === 0
      ? '<p style="color:var(--gray-400);text-align:center;padding:20px 0;">No notices yet.</p>'
      : sorted.map(n => `
          <div class="recent-item">
            <div class="recent-item-icon"><i class="fas ${getNoticeIcon(n.category)}"></i></div>
            <div class="recent-item-content">
              <h4>${escapeHtml(n.title)}</h4>
              <p>${formatDate(n.date)} &nbsp;·&nbsp; ${n.category}</p>
            </div>
          </div>
        `).join('');
  }
}

function getNoticeIcon(cat) {
  return { General:'fa-info-circle', Academic:'fa-book', Examination:'fa-file-alt', Event:'fa-calendar-alt', Holiday:'fa-umbrella-beach', Urgent:'fa-exclamation-triangle' }[cat] || 'fa-bullhorn';
}

// ── Notices ──────────────────────────────────────
function loadNoticesTable() {
  const tbody = document.getElementById('noticesTableBody');
  if (!tbody) return;
  const notices = [...getNotices()].sort((a, b) => new Date(b.date) - new Date(a.date));
  if (notices.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:48px;color:var(--gray-400);"><i class="fas fa-clipboard-list" style="font-size:2.5rem;display:block;margin-bottom:12px;"></i>No notices found. Click "Add Notice" to create one.</td></tr>`;
    return;
  }
  tbody.innerHTML = notices.map(n => `
    <tr>
      <td><strong style="color:var(--navy);">${escapeHtml(n.title)}</strong></td>
      <td><span class="category-badge ${n.category.toLowerCase()}">${n.category}</span></td>
      <td>${formatDate(n.date)}</td>
      <td><span class="priority-badge ${n.priority.toLowerCase()}">${n.priority}</span></td>
      <td>
        <div class="table-actions">
          <button class="btn-edit"   onclick="editNotice(${n.id})"              title="Edit"><i class="fas fa-edit"></i></button>
          <button class="btn-delete" onclick="confirmDelete('notice',${n.id})"  title="Delete"><i class="fas fa-trash"></i></button>
        </div>
      </td>
    </tr>
  `).join('');
}

function handleNoticeSubmit(event) {
  event.preventDefault();
  const id = document.getElementById('noticeId').value;
  const notice = {
    title:    document.getElementById('noticeTitle').value.trim(),
    category: document.getElementById('noticeCategory').value,
    priority: document.getElementById('noticePriority').value,
    content:  document.getElementById('noticeContent').value.trim(),
    author:   'Admin'
  };
  if (id) { updateNotice(parseInt(id), notice); showToast('Notice updated!', 'success'); }
  else    { addNotice(notice);                  showToast('Notice added!', 'success'); }
  closeModal('addNoticeModal');
  document.getElementById('noticeForm').reset();
  document.getElementById('noticeId').value = '';
  document.getElementById('noticeModalTitle').textContent = 'Add Notice';
  loadNoticesTable();
  loadDashboard();
}

function editNotice(id) {
  const n = getNotices().find(n => n.id === id);
  if (!n) return;
  document.getElementById('noticeId').value       = n.id;
  document.getElementById('noticeTitle').value    = n.title;
  document.getElementById('noticeCategory').value = n.category;
  document.getElementById('noticePriority').value = n.priority;
  document.getElementById('noticeContent').value  = n.content;
  document.getElementById('noticeModalTitle').textContent = 'Edit Notice';
  openModal('addNoticeModal');
}

// ── Results ──────────────────────────────────────
function loadResultsTable() {
  const tbody = document.getElementById('resultsTableBody');
  if (!tbody) return;
  const results = [...getResults()].sort((a, b) => new Date(b.date) - new Date(a.date));
  if (results.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:48px;color:var(--gray-400);"><i class="fas fa-chart-bar" style="font-size:2.5rem;display:block;margin-bottom:12px;"></i>No results found. Click "Add Result" to create one.</td></tr>`;
    return;
  }
  tbody.innerHTML = results.map(r => `
    <tr>
      <td><code style="background:var(--blue-pale);color:var(--blue);padding:3px 8px;border-radius:4px;font-size:0.8125rem;">${escapeHtml(r.studentId)}</code></td>
      <td><strong>${escapeHtml(r.studentName)}</strong></td>
      <td>${escapeHtml(r.class)}</td>
      <td>${escapeHtml(r.exam)}</td>
      <td><span class="grade-badge ${getGradeClass(r.grade)}">${r.grade}</span></td>
      <td><strong>${r.percentage}%</strong></td>
      <td>
        <div class="table-actions">
          <button class="btn-edit"   onclick="editResult(${r.id})"             title="Edit"><i class="fas fa-edit"></i></button>
          <button class="btn-delete" onclick="confirmDelete('result',${r.id})" title="Delete"><i class="fas fa-trash"></i></button>
        </div>
      </td>
    </tr>
  `).join('');
}

function filterResults() {
  const term  = (document.getElementById('resultSearch').value || '').toLowerCase();
  const rows  = document.querySelectorAll('#resultsTableBody tr');
  rows.forEach(row => { row.style.display = row.textContent.toLowerCase().includes(term) ? '' : 'none'; });
}

function handleResultSubmit(event) {
  event.preventDefault();
  const id = document.getElementById('resultId').value;
  const result = {
    studentId:   document.getElementById('resultStudentId').value.trim(),
    studentName: document.getElementById('resultStudentName').value.trim(),
    class:       document.getElementById('resultClass').value,
    exam:        document.getElementById('resultExam').value,
    grade:       document.getElementById('resultGrade').value,
    percentage:  parseInt(document.getElementById('resultPercentage').value),
    remarks:     document.getElementById('resultRemarks').value.trim()
  };
  if (id) { updateResult(parseInt(id), result); showToast('Result updated!', 'success'); }
  else    { addResult(result);                  showToast('Result added!', 'success'); }
  closeModal('addResultModal');
  document.getElementById('resultForm').reset();
  document.getElementById('resultId').value = '';
  document.getElementById('resultModalTitle').textContent = 'Add Result';
  loadResultsTable();
  loadDashboard();
}

function editResult(id) {
  const r = getResults().find(r => r.id === id);
  if (!r) return;
  document.getElementById('resultId').value         = r.id;
  document.getElementById('resultStudentId').value  = r.studentId;
  document.getElementById('resultStudentName').value= r.studentName;
  document.getElementById('resultClass').value      = r.class;
  document.getElementById('resultExam').value       = r.exam;
  document.getElementById('resultGrade').value      = r.grade;
  document.getElementById('resultPercentage').value = r.percentage;
  document.getElementById('resultRemarks').value    = r.remarks || '';
  document.getElementById('resultModalTitle').textContent = 'Edit Result';
  openModal('addResultModal');
}

function getGradeClass(grade) {
  return { 'A+':'a-plus','A':'a','B+':'b-plus','B':'b','C+':'c','C':'c','D':'d','F':'f' }[grade] || 'b';
}

// ── Teachers ─────────────────────────────────────
function loadTeachersGrid() {
  const container = document.getElementById('teachersAdminGrid');
  if (!container) return;
  const teachers = getTeachers();
  if (teachers.length === 0) {
    container.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><i class="fas fa-chalkboard-teacher"></i><p>No teachers found. Click "Add Teacher".</p></div>`;
    return;
  }
  container.innerHTML = teachers.map(t => `
    <div class="admin-card">
      <div class="admin-card-header">
        <div>
          <h4 class="admin-card-title">${escapeHtml(t.name)}</h4>
          <p class="admin-card-subtitle" style="color:var(--blue);">${escapeHtml(t.subject)}</p>
        </div>
        <div class="admin-card-actions">
          <button class="btn-edit"   onclick="editTeacher(${t.id})"             title="Edit"><i class="fas fa-edit"></i></button>
          <button class="btn-delete" onclick="confirmDelete('teacher',${t.id})" title="Delete"><i class="fas fa-trash"></i></button>
        </div>
      </div>
      <p style="color:var(--gray-500);font-size:0.8125rem;margin-bottom:8px;"><i class="fas fa-graduation-cap" style="margin-right:6px;color:var(--blue);"></i>${escapeHtml(t.qualification)}</p>
      <p style="color:var(--gray-500);font-size:0.8125rem;margin-bottom:10px;"><i class="fas fa-briefcase" style="margin-right:6px;color:var(--blue);"></i>${t.experience} years experience</p>
      <p style="color:var(--gray-600);font-size:0.875rem;line-height:1.55;">${escapeHtml(t.bio.substring(0, 110))}${t.bio.length > 110 ? '…' : ''}</p>
    </div>
  `).join('');
}

function handleTeacherSubmit(event) {
  event.preventDefault();
  const id = document.getElementById('teacherId').value;
  const teacher = {
    name:          document.getElementById('teacherName').value.trim(),
    subject:       document.getElementById('teacherSubject').value.trim(),
    qualification: document.getElementById('teacherQualification').value.trim(),
    experience:    parseInt(document.getElementById('teacherExperience').value),
    email:         document.getElementById('teacherEmail').value.trim(),
    bio:           document.getElementById('teacherBio').value.trim(),
    photo:         document.getElementById('teacherPhoto').value.trim() || null
  };
  if (id) { updateTeacher(parseInt(id), teacher); showToast('Teacher updated!', 'success'); }
  else    { addTeacher(teacher);                  showToast('Teacher added!', 'success'); }
  closeModal('addTeacherModal');
  document.getElementById('teacherForm').reset();
  document.getElementById('teacherId').value = '';
  document.getElementById('teacherModalTitle').textContent = 'Add Teacher';
  loadTeachersGrid();
  loadDashboard();
}

function editTeacher(id) {
  const t = getTeachers().find(t => t.id === id);
  if (!t) return;
  document.getElementById('teacherId').value            = t.id;
  document.getElementById('teacherName').value          = t.name;
  document.getElementById('teacherSubject').value       = t.subject;
  document.getElementById('teacherQualification').value = t.qualification;
  document.getElementById('teacherExperience').value    = t.experience;
  document.getElementById('teacherEmail').value         = t.email;
  document.getElementById('teacherBio').value           = t.bio;
  document.getElementById('teacherPhoto').value         = t.photo || '';
  document.getElementById('teacherModalTitle').textContent = 'Edit Teacher';
  openModal('addTeacherModal');
}

// ── Classes ──────────────────────────────────────
function loadClassesGrid() {
  const container = document.getElementById('classesAdminGrid');
  if (!container) return;
  const classes = getClasses();
  if (classes.length === 0) {
    container.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><i class="fas fa-school"></i><p>No classes found. Click "Add Class".</p></div>`;
    return;
  }
  container.innerHTML = classes.map(c => `
    <div class="admin-card">
      <div class="admin-card-header">
        <div>
          <h4 class="admin-card-title">${escapeHtml(c.name)}</h4>
          <p class="admin-card-subtitle">Grade ${c.grade}, Section ${c.section}</p>
        </div>
        <div class="admin-card-actions">
          <button class="btn-edit"   onclick="editClass(${c.id})"             title="Edit"><i class="fas fa-edit"></i></button>
          <button class="btn-delete" onclick="confirmDelete('class',${c.id})" title="Delete"><i class="fas fa-trash"></i></button>
        </div>
      </div>
      <p style="color:var(--gray-500);font-size:0.8125rem;margin-bottom:8px;"><i class="fas fa-user-tie" style="margin-right:6px;color:var(--blue);"></i>${escapeHtml(c.teacher)}</p>
      <p style="color:var(--gray-500);font-size:0.8125rem;margin-bottom:10px;"><i class="fas fa-users" style="margin-right:6px;color:var(--blue);"></i>${c.enrolled || 0}/${c.capacity} students</p>
      <p style="color:var(--gray-600);font-size:0.875rem;line-height:1.55;margin-bottom:12px;">${escapeHtml(c.description)}</p>
      <div style="display:flex;flex-wrap:wrap;gap:5px;">
        ${c.subjects.map(s => `<span style="padding:3px 10px;background:var(--blue-pale);color:var(--blue);border-radius:10px;font-size:0.75rem;font-weight:500;">${escapeHtml(s)}</span>`).join('')}
      </div>
    </div>
  `).join('');
}

function handleClassSubmit(event) {
  event.preventDefault();
  const id       = document.getElementById('classId').value;
  const subjects = document.getElementById('classSubjects').value.split(',').map(s => s.trim()).filter(Boolean);
  const cls = {
    name:        document.getElementById('className').value.trim(),
    grade:       document.getElementById('classGrade').value,
    section:     document.getElementById('classSection').value,
    teacher:     document.getElementById('classTeacher').value.trim(),
    capacity:    parseInt(document.getElementById('classCapacity').value),
    description: document.getElementById('classDescription').value.trim(),
    subjects,
    enrolled: id ? (getClasses().find(c => c.id === parseInt(id))?.enrolled || 0) : 0
  };
  if (id) { updateClass(parseInt(id), cls); showToast('Class updated!', 'success'); }
  else    { addClass(cls);                  showToast('Class added!', 'success'); }
  closeModal('addClassModal');
  document.getElementById('classForm').reset();
  document.getElementById('classId').value = '';
  document.getElementById('classModalTitle').textContent = 'Add Class';
  loadClassesGrid();
  loadDashboard();
}

function editClass(id) {
  const c = getClasses().find(c => c.id === id);
  if (!c) return;
  document.getElementById('classId').value          = c.id;
  document.getElementById('className').value        = c.name;
  document.getElementById('classGrade').value       = c.grade;
  document.getElementById('classSection').value     = c.section;
  document.getElementById('classTeacher').value     = c.teacher;
  document.getElementById('classCapacity').value    = c.capacity;
  document.getElementById('classDescription').value = c.description;
  document.getElementById('classSubjects').value    = c.subjects.join(', ');
  document.getElementById('classModalTitle').textContent = 'Edit Class';
  openModal('addClassModal');
}

// ── Messages ─────────────────────────────────────
function loadMessages() {
  const container = document.getElementById('messagesContainer');
  if (!container) return;
  const messages = getMessages();
  if (messages.length === 0) {
    container.innerHTML = `<div class="empty-state"><i class="fas fa-envelope-open"></i><p>No messages yet.</p></div>`;
    return;
  }
  container.innerHTML = messages.map(msg => `
    <div class="message-card">
      <div class="message-header">
        <div>
          <span class="message-sender">${escapeHtml(msg.name)}</span>
          <span class="message-email"> &lt;${escapeHtml(msg.email)}&gt;</span>
        </div>
        <span class="message-date">${formatDateTime(msg.date)}</span>
      </div>
      <div class="message-subject">${escapeHtml(msg.subject)}</div>
      <div class="message-content">${escapeHtml(msg.message)}</div>
      <div style="margin-top:16px;text-align:right;">
        <button class="btn btn-danger btn-sm" onclick="deleteMessageItem(${msg.id})">
          <i class="fas fa-trash"></i> Delete
        </button>
      </div>
    </div>
  `).join('');
}

function deleteMessageItem(id) {
  if (confirm('Delete this message?')) {
    deleteMessage(id);
    loadMessages();
    loadDashboard();
    showToast('Message deleted.', 'success');
  }
}

// ── Settings ─────────────────────────────────────
function loadSettingsForm() {
  const info = getSchoolInfo();
  const set  = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
  set('schoolName',    info.name);
  set('schoolAddress', info.address);
  set('schoolPhone',   info.phone);
  set('schoolEmail',   info.email);
}

function handleChangePassword(event) {
  event.preventDefault();
  const current  = document.getElementById('currentPassword').value;
  const newPass  = document.getElementById('newPassword').value;
  const confirm  = document.getElementById('confirmPassword').value;
  const admin    = getAdmin();
  if (current !== admin.password)   { showToast('Current password is incorrect', 'error');     return; }
  if (newPass !== confirm)           { showToast('New passwords do not match', 'error');         return; }
  if (newPass.length < 6)            { showToast('Password must be at least 6 characters', 'error'); return; }
  updateAdminPassword(newPass);
  document.getElementById('changePasswordForm').reset();
  showToast('Password changed successfully!', 'success');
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
      case 'notice':  deleteNotice(id);  loadNoticesTable();  break;
      case 'result':  deleteResult(id);  loadResultsTable();  break;
      case 'teacher': deleteTeacher(id); loadTeachersGrid();  break;
      case 'class':   deleteClass(id);   loadClassesGrid();   break;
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
