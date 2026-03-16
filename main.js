// ================================================
// Springfield Academy — Main Frontend JavaScript
// ================================================

document.addEventListener('DOMContentLoaded', async function () {
  // Load Firebase data first, then render
  await loadAppData();
  initTheme();
  initNavigation();
  loadNotices();
  loadTeachers();
  loadClasses();
  initScrollReveal();
  initLanguageLoader();
});

// ── Theme Management ──────────────────────────────
function initTheme() {
  const themeToggle = document.getElementById('themeToggle');
  const body = document.body;
  const icon = themeToggle ? themeToggle.querySelector('i') : null;
  
  const savedTheme = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);
  updateThemeIcon(savedTheme, icon);

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const currentTheme = document.documentElement.getAttribute('data-theme');
      const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
      
      document.documentElement.setAttribute('data-theme', newTheme);
      localStorage.setItem('theme', newTheme);
      updateThemeIcon(newTheme, icon);
      
      showToast(`Switched to ${newTheme} mode`, 'info');
    });
  }
}

function updateThemeIcon(theme, icon) {
  if (!icon) return;
  if (theme === 'dark') {
    icon.classList.remove('fa-moon');
    icon.classList.add('fa-sun');
  } else {
    icon.classList.remove('fa-sun');
    icon.classList.add('fa-moon');
  }
}

// ── Navigation ───────────────────────────────────
function initNavigation() {
  const hamburger = document.querySelector('.hamburger');
  const navMenu   = document.querySelector('.nav-menu');
  const navLinks  = document.querySelectorAll('.nav-menu a:not(.admin-link)');

  if (hamburger) {
    hamburger.addEventListener('click', () => {
      hamburger.classList.toggle('active');
      navMenu.classList.toggle('active');
    });
  }

  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      hamburger && hamburger.classList.remove('active');
      navMenu && navMenu.classList.remove('active');
      navLinks.forEach(l => l.classList.remove('active'));
      link.classList.add('active');
    });
  });

  // Active link on scroll
  window.addEventListener('scroll', () => {
    const pos = window.scrollY + 100;
    document.querySelectorAll('section[id]').forEach(section => {
      if (pos >= section.offsetTop && pos < section.offsetTop + section.offsetHeight) {
        navLinks.forEach(link => {
          link.classList.remove('active');
          if (link.getAttribute('href') === `#${section.id}`) link.classList.add('active');
        });
      }
    });
    // Navbar shadow on scroll
    const navbar = document.querySelector('.navbar');
    if (navbar) navbar.style.boxShadow = window.scrollY > 10 ? '0 2px 20px rgba(0,0,0,0.1)' : '0 1px 4px rgba(0,0,0,0.06)';
  });
}

// ── Scroll Reveal ────────────────────────────────
function initScrollReveal() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });

  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}

// ── Notices ──────────────────────────────────────
function loadNotices() {
  const container = document.getElementById('noticesContainer');
  if (!container) return;

  const notices = getNotices();
  if (notices.length === 0) {
    container.innerHTML = `<div class="empty-state"><i class="fas fa-clipboard-list"></i><p>No notices at the moment.</p></div>`;
    return;
  }

  const sorted = [...notices].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 6);

  container.innerHTML = sorted.map(notice => `
    <div class="notice-card ${notice.category.toLowerCase()} reveal">
      <div class="notice-icon ${notice.category.toLowerCase()}">
        <i class="fas ${getNoticeIcon(notice.category)}"></i>
      </div>
      <div class="notice-content">
        <h3>${escapeHtml(notice.title)}</h3>
        <p>${escapeHtml(notice.content)}</p>
        <div class="notice-meta">
          <span><i class="fas fa-calendar-alt"></i> ${formatDate(notice.date)}</span>
          <span><i class="fas fa-user"></i> ${escapeHtml(notice.author)}</span>
          <span class="notice-priority ${notice.priority.toLowerCase()}">${notice.priority}</span>
        </div>
      </div>
    </div>
  `).join('');

  // Trigger reveal for newly added elements
  setTimeout(() => initScrollReveal(), 100);
}

function getNoticeIcon(category) {
  return { General:'fa-info-circle', Academic:'fa-book', Examination:'fa-file-alt', Event:'fa-calendar-alt', Holiday:'fa-umbrella-beach', Urgent:'fa-exclamation-triangle' }[category] || 'fa-bullhorn';
}

// ── Results Search ───────────────────────────────
function searchResults() {
  const input     = document.getElementById('studentIdInput');
  const container = document.getElementById('resultsContainer');
  if (!input || !container) return;

  const studentId = input.value.trim();
  if (!studentId) { showToast('Please enter a Student ID', 'error'); return; }

  const results = getResultByStudentId(studentId);

  if (results.length === 0) {
    container.innerHTML = `
      <div class="no-results reveal">
        <i class="fas fa-search-minus"></i>
        <h3>No results found</h3>
        <p>No records found for Student ID: <strong>${escapeHtml(studentId)}</strong></p>
        <p style="margin-top:8px;">Please check the ID and try again, or contact the school office.</p>
      </div>
    `;
    setTimeout(() => initScrollReveal(), 50);
    return;
  }

  const sorted = [...results].sort((a, b) => new Date(b.date) - new Date(a.date));

  container.innerHTML = sorted.map(result => `
    <div class="result-card reveal">
      <div class="result-header">
        <div class="result-student">
          <h3>${escapeHtml(result.studentName)}</h3>
          <p>ID: <strong>${escapeHtml(result.studentId)}</strong> &nbsp;|&nbsp; ${escapeHtml(result.class)}</p>
        </div>
        <div class="result-grade">
          <div class="grade-badge ${getGradeClass(result.grade)}">${result.grade}</div>
          <small style="color:var(--gray-400);font-size:0.75rem;display:block;margin-top:4px;">Grade</small>
        </div>
      </div>
      <div class="result-details">
        <div class="result-item"><label>Exam</label><span>${escapeHtml(result.exam)}</span></div>
        <div class="result-item"><label>Percentage</label><span>${result.percentage}%</span></div>
        <div class="result-item"><label>Date</label><span>${formatDate(result.date)}</span></div>
      </div>
      ${result.remarks ? `
        <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--gray-200);">
          <p style="font-size:0.75rem;text-transform:uppercase;letter-spacing:0.05em;color:var(--gray-400);font-weight:700;margin-bottom:6px;">Teacher's Remarks</p>
          <p style="color:var(--gray-600);font-style:italic;">"${escapeHtml(result.remarks)}"</p>
        </div>
      ` : ''}
    </div>
  `).join('');

  setTimeout(() => initScrollReveal(), 50);
}

function getGradeClass(grade) {
  return { 'A+':'a-plus', 'A':'a', 'B+':'b-plus', 'B':'b', 'C+':'c', 'C':'c', 'D':'d', 'F':'f' }[grade] || 'b';
}

// ── Teachers ─────────────────────────────────────
function loadTeachers() {
  const container = document.getElementById('teachersContainer');
  if (!container) return;

  const teachers = getTeachers();
  if (teachers.length === 0) {
    container.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><i class="fas fa-chalkboard-teacher"></i><p>No teacher information available.</p></div>`;
    return;
  }

  container.innerHTML = teachers.map(teacher => `
    <div class="teacher-card reveal">
      <div class="teacher-photo">
        ${teacher.photo
          ? `<img src="${escapeHtml(teacher.photo)}" alt="${escapeHtml(teacher.name)}">`
          : `<i class="fas fa-user-tie"></i>`}
      </div>
      <div class="teacher-info">
        <h3>${escapeHtml(teacher.name)}</h3>
        <p class="teacher-subject">${escapeHtml(teacher.subject)}</p>
        <p class="teacher-qualification"><i class="fas fa-graduation-cap"></i> ${escapeHtml(teacher.qualification)}</p>
        <p class="teacher-bio">${escapeHtml(teacher.bio)}</p>
      </div>
    </div>
  `).join('');

  setTimeout(() => initScrollReveal(), 100);
}

// ── Classes ──────────────────────────────────────
function loadClasses() {
  const container = document.getElementById('classesContainer');
  if (!container) return;

  const classes = getClasses();
  if (classes.length === 0) {
    container.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><i class="fas fa-school"></i><p>No class information available.</p></div>`;
    return;
  }

  container.innerHTML = classes.map(cls => `
    <div class="class-card reveal">
      <div class="class-header">
        <h3>${escapeHtml(cls.name)}</h3>
        <span class="class-badge">Grade ${cls.grade}</span>
      </div>
      <div class="class-teacher">
        <i class="fas fa-user-tie"></i>
        <span>${escapeHtml(cls.teacher)}</span>
      </div>
      <p class="class-description">${escapeHtml(cls.description)}</p>
      <div class="class-subjects">
        ${cls.subjects.map(s => `<span class="class-subject-tag">${escapeHtml(s)}</span>`).join('')}
      </div>
    </div>
  `).join('');

  setTimeout(() => initScrollReveal(), 100);
}

// ── Contact Form ─────────────────────────────────
function handleContactSubmit(event) {
  event.preventDefault();
  const name    = document.getElementById('contactName').value.trim();
  const email   = document.getElementById('contactEmail').value.trim();
  const subject = document.getElementById('contactSubject').value.trim();
  const message = document.getElementById('contactMessage').value.trim();

  if (!name || !email || !subject || !message) { showToast('Please fill in all fields', 'error'); return; }

  addMessage({ name, email, subject, message });
  document.getElementById('contactForm').reset();
  showToast('Message sent! We will get back to you soon.', 'success');
}

// ── Enter key on search ──────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const searchInput = document.getElementById('studentIdInput');
  if (searchInput) searchInput.addEventListener('keypress', e => { if (e.key === 'Enter') searchResults(); });
});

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

function showToast(message, type = 'info') {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icons = { success:'fa-check-circle', error:'fa-exclamation-circle', info:'fa-info-circle' };
  toast.innerHTML = `<i class="fas ${icons[type] || icons.info}"></i> ${escapeHtml(message)}`;
  document.body.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transition = 'opacity 0.4s'; setTimeout(() => toast.remove(), 400); }, 3200);
}

// ── Language Loader (Lazy Load Google Translate) ──
function initLanguageLoader() {
  const translateBtn = document.getElementById('translateInitBtn');
  const googleElement = document.getElementById('google_translate_element');
  
  if (!translateBtn || !googleElement) return;

  translateBtn.addEventListener('click', function() {
    // 1. Update button state
    translateBtn.classList.add('loading');
    translateBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>Loading...</span>';
    
    // 2. Define the global callback for Google Translate
    window.googleTranslateElementInit = function() {
      new google.translate.TranslateElement({
        pageLanguage: 'en',
        layout: google.translate.TranslateElement.InlineLayout.SIMPLE,
        autoDisplay: false
      }, 'google_translate_element');
      
      // 3. UI Transition
      googleElement.style.display = 'block';
      translateBtn.style.display = 'none';
      showToast('Translator loaded successfully', 'success');
    };

    // 4. Load the Google Translate script dynamically
    const script = document.createElement('script');
    script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    script.onerror = function() {
      translateBtn.classList.remove('loading');
      translateBtn.innerHTML = '<i class="fas fa-language"></i> <span>Retry Translate</span>';
      showToast('Failed to load translator. Please check your connection.', 'error');
    };
    document.body.appendChild(script);
  });
}
