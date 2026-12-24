/**
 * Navodaya Tuition Classes - Core Application Logic
 * Conducted by Teacher: Shri Chander Prakash (श्री चंदर प्रकाश सर)
 * Student Login by Name & Phone No. | Data From Teacher | Homework System
 */

const NavodayaApp = {
  activeTab: 'home',
  currentUser: null,
  pendingHwTargetId: null,
  storageKeys: {
    students: 'navodaya_students_v1',
    teachers: 'navodaya_teachers_v1',
    notes: 'navodaya_notes_v1',
    chat: 'navodaya_chat_v1',
    adminPin: 'navodaya_admin_pin_v1',
    userSession: 'navodaya_active_user_v1',
    homework: 'navodaya_homework_v1',
    submissions: 'navodaya_submissions_v1',
    notices: 'navodaya_notices_v1'
  },

  async init() {
    this.seedStorage();
    this.loadActiveUser();
    this.setupEventListeners();
    this.renderAll();
    this.updateLiveStats();

    // Initialize sibling modules once (avoid double init)
    if (window.NavodayaHomework) window.NavodayaHomework.init();
    if (window.NavodayaChat) window.NavodayaChat.init();
    if (window.NavodayaNotes) window.NavodayaNotes.init();
    if (window.NavodayaTeachers && document.getElementById('teachersGridContainer')) {
      window.NavodayaTeachers.init();
    }
    if (window.NavodayaAdmin) window.NavodayaAdmin.init();

    // Connect to live shared server store if running via HTTP server
    if (window.NavodayaAPI) {
      await window.NavodayaAPI.init();
      this.loadActiveUser();
      this.renderAll();
      this.updateLiveStats();
    }

    console.log('Navodaya Tuition Classes Portal Ready! Teacher: Shri Chander Prakash');
  },

  // Seed default data if storage is fresh
  seedStorage() {
    const initial = window.NAVODAYA_INITIAL_DATA || {};
    if (!localStorage.getItem(this.storageKeys.students)) {
      localStorage.setItem(this.storageKeys.students, JSON.stringify(initial.students || []));
    }
    if (!localStorage.getItem(this.storageKeys.teachers)) {
      localStorage.setItem(this.storageKeys.teachers, JSON.stringify(initial.teachers || []));
    }
    if (!localStorage.getItem(this.storageKeys.notes)) {
      localStorage.setItem(this.storageKeys.notes, JSON.stringify(initial.notes || []));
    }
    if (!localStorage.getItem(this.storageKeys.chat)) {
      localStorage.setItem(this.storageKeys.chat, JSON.stringify(initial.chatMessages || []));
    }
    if (!localStorage.getItem(this.storageKeys.homework)) {
      localStorage.setItem(this.storageKeys.homework, JSON.stringify(initial.homework || []));
    }
    if (!localStorage.getItem(this.storageKeys.submissions)) {
      localStorage.setItem(this.storageKeys.submissions, JSON.stringify(initial.submissions || []));
    }
    if (!localStorage.getItem(this.storageKeys.notices)) {
      localStorage.setItem(this.storageKeys.notices, JSON.stringify(initial.teacherNotices || []));
    }
    if (!localStorage.getItem(this.storageKeys.adminPin)) {
      localStorage.setItem(this.storageKeys.adminPin, '1234');
    }
  },

  // Strict Indian 10-digit mobile number normalization
  normalizePhone(phone) {
    let digits = String(phone || '').replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('91')) {
      digits = digits.slice(2);
    }
    if (digits.length === 11 && digits.startsWith('0')) {
      digits = digits.slice(1);
    }
    return digits;
  },

  // Format initials safely for offline-ready avatars
  getInitials(name) {
    const clean = String(name || 'S').replace(/\([^)]*\)/g, '').trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase() || 'S';
  },

  getAvatarColor(seed) {
    const palettes = [
      ['#1e3a8a', '#3b82f6'],
      ['#065f46', '#10b981'],
      ['#9a3412', '#f59e0b'],
      ['#6b21a8', '#a855f7'],
      ['#991b1b', '#ef4444'],
      ['#0f766e', '#14b8a6']
    ];
    const s = String(seed || '0');
    let hash = 0;
    for (let i = 0; i < s.length; i++) {
      hash = (hash * 31 + s.charCodeAt(i)) % 100000;
    }
    return palettes[Math.abs(hash) % palettes.length];
  },

  getAvatarHtml(name, seed, size = 40, extraClass = '') {
    const [c1, c2] = this.getAvatarColor(seed || name);
    const initials = this.escapeHtml(this.getInitials(name));
    const fontSize = Math.max(11, Math.round(size * 0.38));
    return `<span class="initials-avatar ${extraClass}" style="width:${size}px;height:${size}px;font-size:${fontSize}px;background:linear-gradient(135deg, ${c1}, ${c2});" aria-hidden="true">${initials}</span>`;
  },

  // Load active student session if logged in earlier
  loadActiveUser() {
    const saved = localStorage.getItem(this.storageKeys.userSession);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const students = this.getStudents();
        const match = students.find(
          s => this.normalizePhone(s.phone) === this.normalizePhone(parsed.phone)
        );
        this.currentUser = match || parsed;
      } catch (e) {
        this.currentUser = null;
      }
    } else {
      this.currentUser = null;
    }
    this.updateUserGreeting();
  },

  getCurrentUser() {
    return this.currentUser;
  },

  // Event Listeners setup
  setupEventListeners() {
    // Tab switching
    document.querySelectorAll('[data-nav-target]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        if (btn.tagName === 'A') e.preventDefault();
        const target = btn.getAttribute('data-nav-target');
        if (target) this.switchTab(target);
      });
    });

    // Mobile nav toggle
    const mobileBtn = document.getElementById('btnMobileMenu');
    if (mobileBtn) {
      mobileBtn.addEventListener('click', () => {
        const nav = document.querySelector('.nav-links');
        if (nav) nav.classList.toggle('mobile-open');
      });
    }

    // Live phone digits cleanup on login inputs
    ['heroStudentPhone', 'modalLoginPhone'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', () => {
          const digits = el.value.replace(/\D/g, '');
          if (digits.length <= 12) {
            el.value = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits.slice(0, 10);
          } else {
            el.value = digits.slice(0, 10);
          }
          const errEl = document.getElementById(id + 'Error');
          if (errEl) errEl.textContent = '';
        });
      }
    });

    // Hero Quick Student Login Form (Name & Phone Number)
    const heroLoginForm = document.getElementById('heroStudentLoginForm');
    if (heroLoginForm) {
      heroLoginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('heroStudentName').value.trim();
        const phone = document.getElementById('heroStudentPhone').value.trim();
        const batch = document.getElementById('heroStudentBatch').value;
        this.loginStudentByNameAndPhone(name, phone, batch, 'heroStudentPhoneError');
      });
    }

    // Modal Student Login Form
    const modalLoginForm = document.getElementById('modalStudentLoginForm');
    if (modalLoginForm) {
      modalLoginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('modalLoginName').value.trim();
        const phone = document.getElementById('modalLoginPhone').value.trim();
        const batch = document.getElementById('modalLoginBatch').value;
        const ok = await this.loginStudentByNameAndPhone(name, phone, batch, 'modalLoginPhoneError');
        if (ok) {
          const modal = document.getElementById('studentLoginModal');
          if (modal) modal.classList.remove('active');
        }
      });
    }

    // Student Directory Search & Filters
    const searchInput = document.getElementById('studentSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', () => this.filterStudents());
    }

    const houseFilterPills = document.querySelectorAll('.house-filter-pill');
    houseFilterPills.forEach(pill => {
      pill.addEventListener('click', () => {
        houseFilterPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        this.filterStudents();
      });
    });

    // Modal Close buttons
    document.querySelectorAll('.btn-close-modal, .btn-modal-dismiss').forEach(btn => {
      btn.addEventListener('click', () => {
        const modal = btn.closest('.modal-overlay');
        if (modal) modal.classList.remove('active');
      });
    });

    // Close modal on clicking overlay backdrop
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.classList.remove('active');
      });
    });

    // Close active modal on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
      }
    });
  },

  // -------------------------------------------------------------
  // STUDENT LOGIN BY NAME & PHONE NUMBER (Server + Local Sync)
  // -------------------------------------------------------------
  async loginStudentByNameAndPhone(name, phone, batch = 'नवोदय प्रवेश परीक्षा 2026-27 (कक्षा 6 बैच)', errorId = '') {
    const errEl = errorId ? document.getElementById(errorId) : null;
    if (errEl) errEl.textContent = '';

    const cleanName = String(name || '').trim().replace(/\s+/g, ' ');
    if (cleanName.length < 2) {
      const msg = 'कृपया विद्यार्थी का पूरा नाम (कम से कम 2 अक्षर) दर्ज करें।';
      if (errEl) errEl.textContent = msg;
      this.showToast(msg, 'warning');
      return false;
    }

    const cleanPhone = this.normalizePhone(phone);
    if (!/^[0-9]{10}$/.test(cleanPhone)) {
      const msg = 'कृपया सही 10 अंकों का मोबाइल नंबर दर्ज करें (जैसे: 9876543210)।';
      if (errEl) errEl.textContent = msg;
      this.showToast(msg, 'warning');
      return false;
    }

    let student = null;
    let isReturning = false;

    const existingBefore = this.getStudents().find(s => this.normalizePhone(s.phone) === cleanPhone);
    isReturning = Boolean(existingBefore);

    // Try atomic server login first if live sync is active
    if (window.NavodayaAPI && window.NavodayaAPI.mode === 'server') {
      student = await window.NavodayaAPI.atomicStudentLogin({
        name: cleanName,
        phone: cleanPhone,
        batch
      });
    }

    // Fallback or local update
    if (!student) {
      const students = this.getStudents();
      const idx = students.findIndex(s => this.normalizePhone(s.phone) === cleanPhone);
      const nowTime = 'आज, ' + new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

      if (idx >= 0) {
        isReturning = true;
        students[idx].name = cleanName;
        if (batch) students[idx].batch = batch;
        students[idx].lastActive = nowTime;
        students[idx].lastLoginAt = new Date().toISOString();
        students[idx].loginCount = (Number(students[idx].loginCount) || 1) + 1;
        student = students[idx];
      } else {
        const houses = ['aravali', 'nilgiri', 'shivalik', 'udaygiri'];
        student = {
          id: `NVT-${new Date().getFullYear()}-${String(students.length + 1).padStart(3, '0')}`,
          name: cleanName,
          phone: cleanPhone,
          whatsapp: cleanPhone,
          batch: batch || 'नवोदय प्रवेश परीक्षा 2026-27 (कक्षा 6 बैच)',
          classYear: batch && batch.includes('कक्षा 9') ? 'Class 8th' : (batch && batch.includes('10वीं') ? 'Class 10th' : 'Class 5th'),
          targetJnv: 'JNV (नवोदय विद्यालय)',
          house: houses[students.length % houses.length],
          joinedAt: new Date().toISOString(),
          lastLoginAt: new Date().toISOString(),
          lastActive: nowTime,
          loginCount: 1,
          totalSubmitted: 0
        };
        students.unshift(student);
      }

      localStorage.setItem(this.storageKeys.students, JSON.stringify(students));
      if (window.NavodayaAPI && window.NavodayaAPI.mode === 'server') {
        window.NavodayaAPI.pushField('students', students);
      }
    }

    // Save active session
    this.currentUser = student;
    localStorage.setItem(this.storageKeys.userSession, JSON.stringify(student));

    // Refresh UI everywhere
    this.updateUserGreeting();
    this.updateLiveStats();
    this.renderStudentsList();

    if (window.NavodayaHomework) {
      window.NavodayaHomework.broadcastChange();
    }

    const greetPrefix = isReturning ? 'पुनः स्वागत है' : 'हार्दिक स्वागत है';
    this.showToast(`${greetPrefix} ${cleanName}! चंदर प्रकाश सर की नवोदय ट्यूशन क्लास में आपका डेटा लोड हो गया है।`, 'success');

    // Clear hero login inputs cleanly
    const heroName = document.getElementById('heroStudentName');
    const heroPhone = document.getElementById('heroStudentPhone');
    if (heroName) heroName.value = '';
    if (heroPhone) heroPhone.value = '';

    // Switch to Student Portal (Data from Teacher)
    const targetHwId = this.pendingHwTargetId;
    this.pendingHwTargetId = null;
    this.switchTab('student-portal');

    // If user clicked Submit Homework before logging in, open that exact modal immediately
    if (targetHwId && window.NavodayaHomework) {
      setTimeout(() => {
        window.NavodayaHomework.openSubmitHomeworkModal(targetHwId);
      }, 220);
    }

    return true;
  },

  // Logout Student
  logoutStudent() {
    this.currentUser = null;
    localStorage.removeItem(this.storageKeys.userSession);
    this.updateUserGreeting();
    if (window.NavodayaHomework) {
      window.NavodayaHomework.renderAllViews();
    }
    this.showToast('आप सफलतापूर्वक लॉगआउट हो गए हैं।', 'info');
    this.switchTab('home');
  },

  // Prompt Student Login Modal
  promptStudentLogin(targetHwId = null) {
    this.pendingHwTargetId = targetHwId;
    const modal = document.getElementById('studentLoginModal');
    if (modal) {
      const errEl = document.getElementById('modalLoginPhoneError');
      if (errEl) errEl.textContent = '';
      modal.classList.add('active');
      setTimeout(() => {
        const nameInput = document.getElementById('modalLoginName');
        if (nameInput) nameInput.focus();
      }, 100);
    }
  },

  // Update greeting and user badges in header & student portal
  updateUserGreeting() {
    const greetingEl = document.getElementById('headerUserGreeting');
    if (greetingEl) {
      if (this.currentUser) {
        greetingEl.innerHTML = `
          <div class="user-session-pill">
            <div class="user-session-info" onclick="NavodayaApp.switchTab('student-portal')" title="मेरा छात्र पोर्टल खोलें">
              ${this.getAvatarHtml(this.currentUser.name, this.currentUser.phone, 32, 'user-pill-avatar')}
              <div class="user-pill-text">
                <span class="user-pill-name">${this.escapeHtml(this.currentUser.name)}</span>
                <span class="user-pill-phone"><i class="fa-solid fa-phone"></i> ${this.escapeHtml(this.currentUser.phone)}</span>
              </div>
            </div>
            <button class="btn-logout" onclick="NavodayaApp.logoutStudent()" title="लॉगआउट (Logout)">
              <i class="fa-solid fa-arrow-right-from-bracket"></i>
            </button>
          </div>
        `;
      } else {
        greetingEl.innerHTML = `
          <button class="btn-login-header" onclick="NavodayaApp.promptStudentLogin()">
            <i class="fa-solid fa-user-check"></i> <span>छात्र लॉगिन</span>
          </button>
        `;
      }
    }

    // Update personalized student banner if on student portal
    const studentBannerName = document.getElementById('studentPortalWelcomeName');
    const studentBannerPhone = document.getElementById('studentPortalWelcomePhone');
    const studentBannerBatch = document.getElementById('studentPortalWelcomeBatch');
    const studentBannerId = document.getElementById('studentPortalWelcomeId');
    const studentPromptBox = document.getElementById('studentLoginPromptBox');
    const studentMainContent = document.getElementById('studentPortalMainContent');

    if (this.currentUser) {
      if (studentBannerName) studentBannerName.textContent = this.currentUser.name;
      if (studentBannerPhone) studentBannerPhone.innerHTML = `<i class="fa-solid fa-phone"></i> ${this.escapeHtml(this.currentUser.phone)}`;
      if (studentBannerBatch) studentBannerBatch.innerHTML = `<i class="fa-solid fa-graduation-cap"></i> ${this.escapeHtml(this.currentUser.batch || 'नवोदय ट्यूशन बैच')}`;
      if (studentBannerId) studentBannerId.innerHTML = `<i class="fa-solid fa-id-card"></i> ID: ${this.escapeHtml(this.currentUser.id || 'NVT-STUDENT')}`;
      if (studentPromptBox) studentPromptBox.style.display = 'none';
      if (studentMainContent) studentMainContent.style.display = 'block';
    } else {
      if (studentPromptBox) studentPromptBox.style.display = 'block';
      if (studentMainContent) studentMainContent.style.display = 'none';
    }

    // Show active student welcome chip inside hero card if already logged in
    const heroLoggedBox = document.getElementById('heroAlreadyLoggedBox');
    const heroForm = document.getElementById('heroStudentLoginForm');
    if (heroLoggedBox && heroForm) {
      if (this.currentUser) {
        heroLoggedBox.style.display = 'block';
        heroForm.style.display = 'none';
        const nm = document.getElementById('heroLoggedStudentName');
        const ph = document.getElementById('heroLoggedStudentPhone');
        if (nm) nm.textContent = this.currentUser.name;
        if (ph) ph.textContent = this.currentUser.phone;
      } else {
        heroLoggedBox.style.display = 'none';
        heroForm.style.display = 'block';
      }
    }
  },

  // Switch Active Tab / Section
  switchTab(tabId) {
    this.activeTab = tabId;

    document.querySelectorAll('[data-nav-target]').forEach(btn => {
      if (btn.getAttribute('data-nav-target') === tabId) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    const nav = document.querySelector('.nav-links');
    if (nav) nav.classList.remove('mobile-open');

    document.querySelectorAll('.tab-content').forEach(section => {
      if (section.id === `tab-${tabId}`) {
        section.classList.add('active');
      } else {
        section.classList.remove('active');
      }
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (tabId === 'students') this.renderStudentsList();
    if (tabId === 'student-portal' && window.NavodayaHomework) {
      window.NavodayaHomework.renderAllViews();
    }
    if (tabId === 'teacher-portal') {
      if (window.NavodayaAdmin) window.NavodayaAdmin.checkAccessAndRender();
      if (window.NavodayaHomework) window.NavodayaHomework.renderAllViews();
    }
    if (tabId === 'homework' && window.NavodayaHomework) {
      window.NavodayaHomework.renderStudentHomeworkList();
      window.NavodayaHomework.renderPublicHomeworkList();
    }
    if (tabId === 'notes' && window.NavodayaNotes) {
      window.NavodayaNotes.renderNotes();
    }
    if (tabId === 'chat' && window.NavodayaChat) {
      window.NavodayaChat.renderMessages();
      window.NavodayaChat.scrollToBottom();
    }
  },

  // Get Students list from storage
  getStudents() {
    try {
      const data = localStorage.getItem(this.storageKeys.students);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  },

  saveStudents(students) {
    localStorage.setItem(this.storageKeys.students, JSON.stringify(students));
    if (window.NavodayaAPI && window.NavodayaAPI.mode === 'server') {
      window.NavodayaAPI.pushField('students', students);
    }
    this.updateLiveStats();
  },

  // Filter Students in Directory
  filterStudents() {
    const searchInput = document.getElementById('studentSearchInput');
    const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
    const activePill = document.querySelector('.house-filter-pill.active');
    const house = activePill ? activePill.getAttribute('data-house') : 'all';

    let students = this.getStudents();

    if (house && house !== 'all') {
      students = students.filter(s => s.house === house);
    }

    if (query) {
      students = students.filter(s =>
        (s.name && s.name.toLowerCase().includes(query)) ||
        (s.phone && String(s.phone).includes(query)) ||
        (s.batch && s.batch.toLowerCase().includes(query)) ||
        (s.id && s.id.toLowerCase().includes(query))
      );
    }

    this.renderStudentsList(students);
  },

  // Render Students Grid Directory
  renderStudentsList(listToRender = null) {
    const container = document.getElementById('studentsGridContainer');
    if (!container) return;

    const students = listToRender || this.getStudents();
    if (students.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 48px 20px; background: #fff; border-radius: 16px; border: 1px dashed var(--border-color);">
          <i class="fa-solid fa-user-slash" style="font-size: 2.5rem; color: #94a3b8; margin-bottom: 12px;"></i>
          <h4 style="color: #475569;">कोई छात्र नहीं मिला</h4>
          <p style="color: #94a3b8; font-size: 0.9rem;">नया छात्र लॉगिन करें या खोज फ़िल्टर बदलें।</p>
        </div>
      `;
      return;
    }

    const submissions = window.NavodayaHomework ? window.NavodayaHomework.getSubmissionsList() : [];
    const currentPhone = this.currentUser ? this.normalizePhone(this.currentUser.phone) : null;

    container.innerHTML = students.map(student => {
      const stPhone = this.normalizePhone(student.phone);
      const isMe = currentPhone && stPhone === currentPhone;
      const studentSubs = submissions.filter(s => this.normalizePhone(s.studentPhone) === stPhone);
      const gradedSubs = studentSubs.filter(s => s.status === 'graded');
      const waLink = `https://wa.me/91${stPhone}?text=${encodeURIComponent(`जय नवोदय ${student.name}! मैं नवोदय ट्यूशन क्लास (शिक्षक: श्री चंदर प्रकाश सर) से जुड़ा हूँ।`)}`;
      const telLink = `tel:${stPhone}`;

      return `
        <div class="student-card ${isMe ? 'is-me-card' : ''}" data-house="${this.escapeHtml(student.house || 'aravali')}">
          <div class="card-top">
            ${this.getAvatarHtml(student.name, stPhone, 52, 'student-avatar-initials')}
            <div class="student-meta">
              <h4>
                ${this.escapeHtml(student.name)}
                ${isMe ? '<span class="me-chip">आप (You)</span>' : ''}
              </h4>
              <span class="badge-house ${this.escapeHtml(student.house || 'aravali')}">
                <i class="fa-solid fa-graduation-cap"></i> ${this.escapeHtml(student.batch || 'नवोदय ट्यूशन')}
              </span>
              <div class="jnv-loc">
                <i class="fa-regular fa-clock"></i> अंतिम सक्रिय: ${this.escapeHtml(student.lastActive || 'सक्रिय')}
              </div>
            </div>
          </div>

          <div class="student-contact-box">
            <div class="contact-row">
              <span class="label"><i class="fa-solid fa-id-badge"></i> छात्र ID:</span>
              <span class="val" style="font-weight:700;">${this.escapeHtml(student.id || 'NVT')}</span>
            </div>
            <div class="contact-row">
              <span class="label"><i class="fa-solid fa-phone"></i> फोन:</span>
              <span class="val"><a href="${telLink}">${this.escapeHtml(stPhone)}</a></span>
            </div>
            <div class="contact-row">
              <span class="label"><i class="fa-solid fa-clipboard-check"></i> होमवर्क सबमिट:</span>
              <span class="val" style="color:#2563eb; font-weight:700;">${studentSubs.length} (${gradedSubs.length} जांचे गए)</span>
            </div>
          </div>

          <div class="student-card-footer">
            <button class="btn-student-action" onclick="window.open('${waLink}', '_blank')">
              <i class="fa-brands fa-whatsapp"></i> WhatsApp चैट
            </button>
            <a href="${telLink}" class="btn-student-call" title="कॉल करें">
              <i class="fa-solid fa-phone"></i>
            </a>
          </div>
        </div>
      `;
    }).join('');
  },

  // Update Live Metric Counts across website
  updateLiveStats() {
    const safeLen = (key) => {
      try {
        const arr = JSON.parse(localStorage.getItem(key) || '[]');
        return Array.isArray(arr) ? arr.length : 0;
      } catch (e) {
        return 0;
      }
    };

    document.querySelectorAll('.stat-count-students').forEach(el => el.textContent = safeLen(this.storageKeys.students));
    document.querySelectorAll('.stat-count-notes').forEach(el => el.textContent = safeLen(this.storageKeys.notes));
    document.querySelectorAll('.stat-count-chat').forEach(el => el.textContent = safeLen(this.storageKeys.chat));
    document.querySelectorAll('.stat-count-homework').forEach(el => el.textContent = safeLen(this.storageKeys.homework));
    document.querySelectorAll('.stat-count-submissions').forEach(el => el.textContent = safeLen(this.storageKeys.submissions));
  },

  // Render everything on init / sync
  renderAll() {
    this.renderStudentsList();
    if (window.NavodayaHomework) {
      window.NavodayaHomework.renderAllViews();
    }
  },

  // Toast Notification
  showToast(message, type = 'info') {
    const existing = document.querySelector('.navodaya-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `navodaya-toast ${type}`;

    let icon = 'fa-circle-info';
    if (type === 'success') icon = 'fa-circle-check';
    if (type === 'warning') icon = 'fa-triangle-exclamation';
    if (type === 'error') icon = 'fa-circle-xmark';

    toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${this.escapeHtml(message)}</span>`;
    document.body.appendChild(toast);

    setTimeout(() => toast.classList.add('visible'), 10);
    setTimeout(() => {
      toast.classList.remove('visible');
      setTimeout(() => toast.remove(), 300);
    }, 4500);
  },

  escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
};

window.NavodayaApp = NavodayaApp;

document.addEventListener('DOMContentLoaded', () => {
  NavodayaApp.init();
});
