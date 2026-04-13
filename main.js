// ================================================
// Springfield Academy — Main Frontend JavaScript
// ================================================

document.addEventListener('DOMContentLoaded', async function () {
  // Load Firebase data first, then render
  await loadAppData();

  // Re-render public sections whenever Firestore data changes (onSnapshot)
  onDataChange(() => {
    loadNotices();
    loadTeachers();
    loadClasses();
  });

  initTheme();
  initNavigation();
  loadNotices();
  loadTeachers();
  loadClasses();
  initScrollReveal();
  initLanguageLoader();
  initEmailProtection();
});

window.addEventListener('load', () => {
  const loadingScreen = document.getElementById('loadingScreen');
  if (loadingScreen) {
    loadingScreen.style.opacity = '0';
    loadingScreen.style.visibility = 'hidden';
    setTimeout(() => loadingScreen.remove(), 500);
  }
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
    <div class="result-card reveal" id="result-${result.id}">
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
      <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--gray-200);text-align:right;">
        <button class="btn btn-outline btn-sm print-result-btn" onclick="printResult('result-${result.id}','${escapeHtml(result.studentName)}','${escapeHtml(result.studentId)}')">
          <i class="fas fa-print"></i> Print Result Card
        </button>
      </div>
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
function initEmailProtection() {
  document.querySelectorAll('[data-email-user]').forEach(el => {
    const user = el.getAttribute('data-email-user');
    const domain = el.getAttribute('data-email-domain');
    if (user && domain) {
      const email = `${user}@${domain}`;
      el.setAttribute('href', `mailto:${email}`);
      if (!el.innerHTML.trim()) {
        el.textContent = email;
      }
    }
  });
}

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

// ── Gallery Lightbox ─────────────────────────────
const GALLERY_ITEMS = [
  { src: 'https://images.unsplash.com/photo-1577896851231-70ef18881754?w=1200&auto=format&fit=crop&q=80', caption: 'Interactive Smart Classrooms' },
  { src: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=1200&auto=format&fit=crop&q=80', caption: 'Extensive Digital Library' },
  { src: 'https://images.unsplash.com/photo-1564415315949-27aa52c7e48b?w=1200&auto=format&fit=crop&q=80', caption: 'Advanced Computer Labs' },
  { src: 'https://images.unsplash.com/photo-1576669801775-ff43c5b52bf4?w=1200&auto=format&fit=crop&q=80', caption: 'Fully Equipped Science Labs' },
  { src: 'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?w=1200&auto=format&fit=crop&q=80', caption: 'Olympic Size Sports Arena' },
  { src: 'https://images.unsplash.com/photo-1593013820725-ca0b60765fcb?w=1200&auto=format&fit=crop&q=80', caption: 'Grand Auditorium' }
];
let galleryIndex = 0;

function openGallery(index) {
  galleryIndex = index;
  renderGalleryItem();
  document.getElementById('galleryLightbox').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeGallery() {
  document.getElementById('galleryLightbox').classList.remove('active');
  document.body.style.overflow = '';
}

function galleryNav(dir) {
  galleryIndex = (galleryIndex + dir + GALLERY_ITEMS.length) % GALLERY_ITEMS.length;
  renderGalleryItem();
}

function renderGalleryItem() {
  const item = GALLERY_ITEMS[galleryIndex];
  document.getElementById('glbImg').src = item.src;
  document.getElementById('glbImg').alt = item.caption;
  document.getElementById('glbCaption').textContent = item.caption;
  document.getElementById('glbCounter').textContent = `${galleryIndex + 1} / ${GALLERY_ITEMS.length}`;
}

document.addEventListener('keydown', e => {
  const lb = document.getElementById('galleryLightbox');
  if (!lb || !lb.classList.contains('active')) return;
  if (e.key === 'ArrowRight') galleryNav(1);
  if (e.key === 'ArrowLeft')  galleryNav(-1);
  if (e.key === 'Escape')     closeGallery();
});

document.addEventListener('click', e => {
  if (e.target.id === 'galleryLightbox') closeGallery();
});

// ── Print Result Card ────────────────────────────
function printResult(cardId, studentName, studentId) {
  const card = document.getElementById(cardId);
  if (!card) return;
  const printWin = window.open('', '_blank', 'width=800,height=600');
  printWin.document.write(`
    <!DOCTYPE html><html><head>
    <meta charset="UTF-8">
    <title>Result Card — ${studentName}</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <style>
      body { font-family: 'Inter', Arial, sans-serif; padding: 32px; color: #1f2937; }
      .print-header { text-align: center; border-bottom: 3px solid #2563eb; padding-bottom: 16px; margin-bottom: 24px; }
      .print-header h1 { color: #0f2447; font-size: 1.6rem; margin-bottom: 4px; }
      .print-header p { color: #6b7280; font-size: 0.9rem; }
      .result-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
      .result-header h3 { font-size: 1.3rem; color: #0f2447; }
      .result-header p { color: #6b7280; font-size: 0.9rem; }
      .grade-badge { background: #2563eb; color: white; font-size: 1.5rem; font-weight: 800; padding: 12px 20px; border-radius: 8px; }
      .result-details { display: flex; gap: 24px; background: #f9fafb; padding: 16px; border-radius: 8px; margin-bottom: 20px; }
      .result-item label { font-size: 0.75rem; text-transform: uppercase; color: #9ca3af; display: block; margin-bottom: 4px; }
      .result-item span { font-weight: 700; color: #1f2937; }
      .remarks { background: #eff6ff; border-left: 4px solid #2563eb; padding: 12px 16px; border-radius: 4px; font-style: italic; color: #374151; }
      .footer { text-align: center; margin-top: 32px; color: #9ca3af; font-size: 0.75rem; border-top: 1px solid #e5e7eb; padding-top: 12px; }
      .print-result-btn { display: none; }
    </style>
    </head><body>
    <div class="print-header">
      <h1><i class="fas fa-graduation-cap" style="color:#f59e0b;"></i> Springfield Academy</h1>
      <p>123 Education Street, Springfield &nbsp;|&nbsp; info@springfieldacademy.edu</p>
    </div>
    <h2 style="margin-bottom:16px;color:#0f2447;">Student Result Card</h2>
    ${card.innerHTML}
    <div class="footer">Printed on ${new Date().toLocaleDateString('en-IN', {day:'numeric',month:'long',year:'numeric'})} &nbsp;·&nbsp; Springfield Academy — Official Result Card</div>
    </body></html>
  `);
  printWin.document.close();
  printWin.focus();
  setTimeout(() => { printWin.print(); printWin.close(); }, 500);
}

// ── Admission Form (Multi-Step) ──────────────────
let _admCurrentStep = 1;

function openAdmissionModal() {
  _admCurrentStep = 1;
  _admShowStep(1);
  document.getElementById('admissionModal').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeAdmissionModal() {
  document.getElementById('admissionModal').classList.remove('active');
  document.body.style.overflow = '';
  // Reset all panels and form fields
  document.getElementById('admPanel4').style.display = 'none';
  _admShowStep(1);
  ['admStudentName','admDOB','admGender','admClass','admPrevSchool',
   'admParentName','admRelation','admPhone','admEmail','admAddress',
   'admMedical','admSource','admMessage'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
}

function _admShowStep(step) {
  for (let i = 1; i <= 3; i++) {
    const panel = document.getElementById(`admPanel${i}`);
    const ind   = document.getElementById(`admStep${i}Indicator`);
    if (panel) panel.style.display = i === step ? 'block' : 'none';
    if (ind) {
      ind.classList.toggle('active',    i === step);
      ind.classList.toggle('completed', i < step);
    }
  }
  _admCurrentStep = step;
}

function admNextStep(currentStep) {
  // Validate current step fields
  if (currentStep === 1) {
    const name = document.getElementById('admStudentName').value.trim();
    const dob  = document.getElementById('admDOB').value;
    const gen  = document.getElementById('admGender').value;
    const cls  = document.getElementById('admClass').value;
    if (!name || !dob || !gen || !cls) { showToast('Please fill all required fields.', 'error'); return; }
  }
  if (currentStep === 2) {
    const pname = document.getElementById('admParentName').value.trim();
    const rel   = document.getElementById('admRelation').value;
    const phone = document.getElementById('admPhone').value.trim();
    const email = document.getElementById('admEmail').value.trim();
    const addr  = document.getElementById('admAddress').value.trim();
    if (!pname || !rel || !phone || !email || !addr) { showToast('Please fill all required fields.', 'error'); return; }
  }
  _admShowStep(currentStep + 1);
}

function admPrevStep(currentStep) { _admShowStep(currentStep - 1); }

async function submitAdmission() {
  const source = document.getElementById('admSource').value;
  if (!source) { showToast('Please tell us how you heard about us.', 'error'); return; }

  const btn = document.getElementById('admSubmitBtn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting…';

  try {
    const admission = addAdmission({
      studentName:  document.getElementById('admStudentName').value.trim(),
      dob:          document.getElementById('admDOB').value,
      gender:       document.getElementById('admGender').value,
      classApplying:document.getElementById('admClass').value,
      prevSchool:   document.getElementById('admPrevSchool').value.trim(),
      parentName:   document.getElementById('admParentName').value.trim(),
      relation:     document.getElementById('admRelation').value,
      phone:        document.getElementById('admPhone').value.trim(),
      email:        document.getElementById('admEmail').value.trim(),
      address:      document.getElementById('admAddress').value.trim(),
      medical:      document.getElementById('admMedical').value.trim(),
      source,
      message:      document.getElementById('admMessage').value.trim()
    });

    // Show success panel
    document.getElementById('admRefNo').textContent = admission.refNo;
    for (let i = 1; i <= 3; i++) {
      const p = document.getElementById(`admPanel${i}`);
      if (p) p.style.display = 'none';
    }
    document.getElementById('admPanel4').style.display = 'block';
    // Mark all step indicators as completed
    for (let i = 1; i <= 3; i++) {
      const ind = document.getElementById(`admStep${i}Indicator`);
      if (ind) { ind.classList.remove('active'); ind.classList.add('completed'); }
    }
  } catch (e) {
    showToast('Submission failed. Please try again.', 'error');
    console.error(e);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Application';
  }
}

document.addEventListener('click', e => {
  const modal = document.getElementById('admissionModal');
  if (modal && e.target === modal) closeAdmissionModal();
});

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
