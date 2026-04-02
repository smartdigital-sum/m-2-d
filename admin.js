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
    showToast('Hey, welcome back!', 'success');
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
    case 'messages':  loadMessagesGrid();   break;
    case 'settings':  loadSettingsForm();   break;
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
