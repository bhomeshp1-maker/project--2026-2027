/**
 * Navodaya Tuition Classes - Homework & Student-Teacher Portal Engine
 * Teacher: Shri Chander Prakash (श्री चंदर प्रकाश सर) | WhatsApp: 8239092704
 *
 * Phone-First Teaching & Learning Workflow:
 * 1. Teacher sends questions using Camera Photo, Gallery Photo/PDF, Question Link, and/or Text.
 * 2. Optional Link Answer Key auto-grades students accurately & shows marks immediately on submit!
 * 3. External quiz links (Google Form, Test, etc.) track link attempts & show link marks right after submit.
 * 4. Students submit answers using Camera Photo, Gallery Photo/PDF, Written Answer, and/or Link Attempt.
 * 5. Teacher evaluates, grades, views full Student Progress Report & manages notices.
 */

const NavodayaHomework = {
  storageKeys: {
    homework: 'navodaya_homework_v1',
    submissions: 'navodaya_submissions_v1',
    notices: 'navodaya_notices_v1',
    students: 'navodaya_students_v1'
  },

  activeFilter: 'all',
  activeSubjectFilter: 'all',
  teacherSubmissionStatusFilter: 'all',
  teacherSubmissionHwFilter: null,
  teacherStudentSearchQuery: '',
  currentSubmissionFile: null, // { dataUrl, mimeType, fileName }
  currentTeacherQuestionFile: null, // { dataUrl, mimeType, fileName }
  currentLinkAttempted: false,
  currentLinkAnswerKeyParsed: [], // [{ q, answer }]
  initialized: false,

  init() {
    if (this.initialized) return;
    this.initialized = true;
    this.seedHomeworkData();
    this.setupListeners();
    this.renderAllViews();
    this.setupLiveSync();
  },

  seedHomeworkData() {
    const initial = window.NAVODAYA_INITIAL_DATA || {};
    if (!localStorage.getItem(this.storageKeys.homework)) {
      localStorage.setItem(this.storageKeys.homework, JSON.stringify(initial.homework || []));
    }
    if (!localStorage.getItem(this.storageKeys.submissions)) {
      localStorage.setItem(this.storageKeys.submissions, JSON.stringify(initial.submissions || []));
    }
    if (!localStorage.getItem(this.storageKeys.notices)) {
      localStorage.setItem(this.storageKeys.notices, JSON.stringify(initial.teacherNotices || []));
    }
  },

  getHomeworkList() {
    try {
      const arr = JSON.parse(localStorage.getItem(this.storageKeys.homework) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  },

  getSubmissionsList() {
    try {
      const arr = JSON.parse(localStorage.getItem(this.storageKeys.submissions) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  },

  getNoticesList() {
    try {
      const arr = JSON.parse(localStorage.getItem(this.storageKeys.notices) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  },

  getStudentsList() {
    try {
      const arr = JSON.parse(localStorage.getItem(this.storageKeys.students) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  },

  saveHomeworkList(list) {
    localStorage.setItem(this.storageKeys.homework, JSON.stringify(list));
    if (window.NavodayaAPI && window.NavodayaAPI.mode === 'server') {
      window.NavodayaAPI.pushField('homework', list);
    }
    this.broadcastChange();
  },

  saveSubmissionsList(list) {
    localStorage.setItem(this.storageKeys.submissions, JSON.stringify(list));
    if (window.NavodayaAPI && window.NavodayaAPI.mode === 'server') {
      window.NavodayaAPI.pushField('submissions', list);
    }
    this.broadcastChange();
  },

  saveNoticesList(list) {
    localStorage.setItem(this.storageKeys.notices, JSON.stringify(list));
    if (window.NavodayaAPI && window.NavodayaAPI.mode === 'server') {
      window.NavodayaAPI.pushField('notices', list);
    }
    this.broadcastChange();
  },

  normPhone(phone) {
    if (window.NavodayaApp && window.NavodayaApp.normalizePhone) {
      return window.NavodayaApp.normalizePhone(phone);
    }
    return String(phone || '').replace(/\D/g, '').slice(-10);
  },

  sanitizeUrl(url) {
    const raw = String(url || '').trim();
    if (!raw) return '';
    let candidate = raw;
    if (!/^https?:\/\//i.test(candidate)) {
      candidate = 'https://' + candidate;
    }
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.href;
      }
    } catch (e) {
      return '';
    }
    return '';
  },

  // Parse Teacher's quick Answer Key: supports "A,B,C,D" OR "1:A, 2:B, 3:45" OR "1=A\n2=B"
  parseAnswerKey(raw) {
    const text = String(raw || '').trim();
    if (!text) return [];
    const tokens = text.split(/[,\n;]+/).map(t => t.trim()).filter(Boolean);
    const parsed = [];
    tokens.forEach((tok, idx) => {
      const match = tok.match(/^(\d+)\s*[:=\-.)]\s*(.+)$/);
      if (match) {
        parsed.push({ q: Number(match[1]), answer: match[2].trim().toUpperCase() });
      } else {
        parsed.push({ q: idx + 1, answer: tok.trim().toUpperCase() });
      }
    });
    return parsed;
  },

  isPdfDataUrl(val) {
    return typeof val === 'string' && val.startsWith('data:application/pdf');
  },

  getSubmissionFileUrl(sub) {
    if (!sub) return null;
    if (typeof sub.fileAttachment === 'string' && sub.fileAttachment) return sub.fileAttachment;
    if (sub.fileAttachment && typeof sub.fileAttachment === 'object' && sub.fileAttachment.dataUrl) {
      return sub.fileAttachment.dataUrl;
    }
    return null;
  },

  getSubmissionFileName(sub) {
    if (sub && sub.fileName) return sub.fileName;
    const url = this.getSubmissionFileUrl(sub);
    return this.isPdfDataUrl(url) ? 'Homework_Submission.pdf' : 'Notebook_Photo.jpg';
  },

  setupLiveSync() {
    window.addEventListener('storage', (e) => {
      if (
        e.key === this.storageKeys.homework ||
        e.key === this.storageKeys.submissions ||
        e.key === this.storageKeys.notices ||
        e.key === this.storageKeys.students
      ) {
        this.renderAllViews();
        if (window.NavodayaApp) {
          window.NavodayaApp.updateLiveStats();
          window.NavodayaApp.renderStudentsList();
        }
      }
    });

    if ('BroadcastChannel' in window) {
      this.channel = new BroadcastChannel('navodaya_sync_channel');
      this.channel.onmessage = (msg) => {
        if (msg.data && msg.data.type === 'REFRESH_HOMEWORK') {
          this.renderAllViews();
          if (window.NavodayaApp) {
            window.NavodayaApp.updateLiveStats();
            window.NavodayaApp.renderStudentsList();
          }
        }
      };
    }
  },

  broadcastChange() {
    if (this.channel) {
      this.channel.postMessage({ type: 'REFRESH_HOMEWORK', timestamp: Date.now() });
    }
    this.renderAllViews();
    if (window.NavodayaApp) {
      window.NavodayaApp.updateLiveStats();
      window.NavodayaApp.renderStudentsList();
    }
  },

  setupListeners() {
    document.querySelectorAll('.hw-subject-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        document.querySelectorAll('.hw-subject-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        this.activeSubjectFilter = pill.getAttribute('data-subject') || 'all';
        this.renderStudentHomeworkList();
      });
    });

    document.querySelectorAll('.hw-status-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.hw-status-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        this.activeFilter = tab.getAttribute('data-filter') || 'all';
        this.renderStudentHomeworkList();
      });
    });

    const submitHwForm = document.getElementById('studentSubmitHomeworkForm');
    if (submitHwForm) {
      submitHwForm.addEventListener('submit', (e) => this.handleHomeworkSubmission(e));
    }

    // Student Camera + Gallery inputs
    ['hwNotebookCameraInput', 'hwNotebookPhotoInput'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', (e) => this.handleStudentFileSelection(e));
    });

    // Teacher Camera + Gallery inputs for sending question photos
    ['newHwCameraInput', 'newHwGalleryInput'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', (e) => this.handleTeacherFileSelection(e));
    });

    const createHwForm = document.getElementById('teacherCreateHomeworkForm');
    if (createHwForm) {
      createHwForm.addEventListener('submit', (e) => this.handleTeacherCreateHomework(e));
    }

    const createNoticeForm = document.getElementById('teacherCreateNoticeForm');
    if (createNoticeForm) {
      createNoticeForm.addEventListener('submit', (e) => this.handleTeacherCreateNotice(e));
    }

    const gradeForm = document.getElementById('teacherGradeSubmissionForm');
    if (gradeForm) {
      gradeForm.addEventListener('submit', (e) => this.handleTeacherGradeSubmit(e));
    }

    const filterSubmissions = document.getElementById('teacherSubmissionsFilter');
    if (filterSubmissions) {
      filterSubmissions.addEventListener('change', (e) => {
        this.teacherSubmissionStatusFilter = e.target.value;
        this.renderTeacherSubmissionsTable(this.teacherSubmissionStatusFilter);
      });
    }

    const dueInput = document.getElementById('newHwDueDate');
    if (dueInput && !dueInput.value) {
      dueInput.value = new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0];
    }
  },

  readAndCompressFile(file, callback) {
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      NavodayaApp.showToast('फ़ाइल 6 MB से छोटी चुनें ताकि अपलोड तेज और सुरक्षित रहे।', 'warning');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const rawUrl = event.target.result;
      if (file.type && file.type.startsWith('image/')) {
        this.compressImage(rawUrl, 1280, 0.80, (compressedUrl) => {
          callback({
            dataUrl: compressedUrl,
            mimeType: 'image/jpeg',
            fileName: file.name || 'camera_photo.jpg',
            sizeLabel: (file.size / 1024).toFixed(0) + ' KB'
          });
        });
      } else {
        callback({
          dataUrl: rawUrl,
          mimeType: file.type || 'application/pdf',
          fileName: file.name || 'document.pdf',
          sizeLabel: (file.size / 1024).toFixed(0) + ' KB'
        });
      }
    };
    reader.readAsDataURL(file);
  },

  compressImage(dataUrl, maxWidth, quality, cb) {
    const img = new Image();
    img.onload = () => {
      try {
        let w = img.width;
        let h = img.height;
        if (w > maxWidth) {
          h = Math.round((h * maxWidth) / w);
          w = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        cb(canvas.toDataURL('image/jpeg', quality));
      } catch (err) {
        cb(dataUrl);
      }
    };
    img.onerror = () => cb(dataUrl);
    img.src = dataUrl;
  },

  handleTeacherFileSelection(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    this.readAndCompressFile(file, (result) => {
      this.currentTeacherQuestionFile = result;
      const previewImg = document.getElementById('newHwPhotoPreview');
      const previewPdf = document.getElementById('newHwPdfPreview');
      const wrap = document.getElementById('newHwPhotoPreviewWrap');
      if (this.isPdfDataUrl(result.dataUrl)) {
        if (previewImg) previewImg.style.display = 'none';
        if (previewPdf) {
          previewPdf.innerHTML = `<i class="fa-solid fa-file-pdf" style="color:#dc2626; font-size:1.4rem;"></i> <strong>${this.escapeHtml(result.fileName)}</strong>`;
          previewPdf.style.display = 'flex';
        }
      } else {
        if (previewImg) {
          previewImg.src = result.dataUrl;
          previewImg.style.display = 'inline-block';
        }
        if (previewPdf) previewPdf.style.display = 'none';
      }
      if (wrap) wrap.style.display = 'block';
    });
  },

  removeTeacherQuestionFile() {
    this.currentTeacherQuestionFile = null;
    ['newHwCameraInput', 'newHwGalleryInput'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    const wrap = document.getElementById('newHwPhotoPreviewWrap');
    if (wrap) wrap.style.display = 'none';
  },

  handleStudentFileSelection(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    this.readAndCompressFile(file, (result) => {
      this.currentSubmissionFile = result;
      const previewImg = document.getElementById('hwNotebookPhotoPreview');
      const previewPdf = document.getElementById('hwPdfPreviewBadge');
      const previewContainer = document.getElementById('hwPhotoPreviewContainer');

      if (this.isPdfDataUrl(result.dataUrl)) {
        if (previewImg) previewImg.style.display = 'none';
        if (previewPdf) {
          previewPdf.innerHTML = `<i class="fa-solid fa-file-pdf" style="color:#dc2626; font-size:1.5rem;"></i> <div><strong>${this.escapeHtml(result.fileName)}</strong><div style="font-size:0.75rem; color:#64748b;">PDF तैयार (${result.sizeLabel})</div></div>`;
          previewPdf.style.display = 'flex';
        }
      } else {
        if (previewImg) {
          previewImg.src = result.dataUrl;
          previewImg.style.display = 'inline-block';
        }
        if (previewPdf) previewPdf.style.display = 'none';
      }
      if (previewContainer) previewContainer.style.display = 'block';
    });
  },

  removeSelectedFile() {
    this.currentSubmissionFile = null;
    ['hwNotebookCameraInput', 'hwNotebookPhotoInput'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    const container = document.getElementById('hwPhotoPreviewContainer');
    if (container) container.style.display = 'none';
  },

  renderAllViews() {
    this.renderStudentHomeworkList();
    this.renderPublicHomeworkList();
    this.renderStudentDashboardSummary();
    this.renderTeacherNotices();
    this.renderTeacherNoticesManageList();
    this.renderTeacherHomeworkTable();
    this.renderTeacherSubmissionsTable(this.teacherSubmissionStatusFilter);
    this.renderTeacherStudentsList(this.teacherStudentSearchQuery);
    this.updateGlobalHomeworkBadges();
  },

  buildHomeworkCardHtml(hw, loggedStudent, submissions) {
    const studentPhone = loggedStudent ? this.normPhone(loggedStudent.phone) : null;
    const studentSub = loggedStudent
      ? submissions.find(s => s.homeworkId === hw.id && this.normPhone(s.studentPhone) === studentPhone)
      : null;

    const safeLink = this.sanitizeUrl(hw.questionLink);
    const hasAnswerKey = this.parseAnswerKey(hw.linkAnswerKey).length > 0;
    let statusBadge = '';
    let actionButton = '';

    if (!loggedStudent) {
      statusBadge = `<span class="badge-hw-status pending"><i class="fa-solid fa-lock"></i> लॉगिन आवश्यक</span>`;
      actionButton = `
        <button class="btn-saffron" style="width: 100%; justify-content: center;" onclick="NavodayaApp.promptStudentLogin('${hw.id}')">
          <i class="fa-solid fa-right-to-bracket"></i> हल सबमिट करने हेतु लॉगिन करें
        </button>
      `;
    } else if (!studentSub) {
      statusBadge = `<span class="badge-hw-status pending"><i class="fa-solid fa-clock"></i> जमा करना बाकी (Pending)</span>`;
      actionButton = `
        <button class="btn-saffron" style="width: 100%; justify-content: center;" onclick="NavodayaHomework.openSubmitHomeworkModal('${hw.id}')">
          <i class="fa-solid fa-paper-plane"></i> ${safeLink ? 'लिंक हल करें व सबमिट करें' : 'उत्तर / फोटो सबमिट करें'}
        </button>
      `;
    } else if (studentSub.status === 'submitted') {
      statusBadge = `<span class="badge-hw-status submitted"><i class="fa-solid fa-hourglass-half"></i> जमा किया गया (जांच प्रतीक्षारत)</span>`;
      actionButton = `
        <div style="display:flex; gap:8px;">
          <button class="btn-primary" style="flex:1; justify-content: center; background: #2563eb;" onclick="NavodayaHomework.viewStudentSubmission('${studentSub.id}')">
            <i class="fa-solid fa-eye"></i> सबमिशन देखें
          </button>
          <button class="btn-primary" style="background:#f1f5f9; color:#334155; border:1px solid #cbd5e1;" title="उत्तर अपडेट करें" onclick="NavodayaHomework.openSubmitHomeworkModal('${hw.id}')">
            <i class="fa-solid fa-pen"></i>
          </button>
        </div>
      `;
    } else {
      statusBadge = `<span class="badge-hw-status graded"><i class="fa-solid fa-star"></i> अंक: ${studentSub.marksObtained}/${studentSub.maxMarks}${studentSub.autoGraded ? ' (Auto)' : ''}</span>`;
      actionButton = `
        <button class="btn-primary" style="width: 100%; justify-content: center; background: #059669;" onclick="NavodayaHomework.viewStudentSubmission('${studentSub.id}')">
          <i class="fa-solid fa-award"></i> अंक व परिणाम देखें (${studentSub.marksObtained}/${studentSub.maxMarks})
        </button>
      `;
    }

    let subjIcon = 'fa-brain';
    let subjColor = '#2563eb';
    const subjText = hw.subject || '';
    if (subjText.includes('अंकगणित') || subjText.includes('Arithmetic') || subjText.includes('Maths')) {
      subjIcon = 'fa-calculator';
      subjColor = '#d97706';
    } else if (subjText.includes('भाषा') || subjText.includes('Language') || subjText.includes('Hindi')) {
      subjIcon = 'fa-book-open-reader';
      subjColor = '#059669';
    } else if (subjText.includes('मॉक') || subjText.includes('Mock')) {
      subjIcon = 'fa-trophy';
      subjColor = '#7c3aed';
    }

    const qPhotoHtml = hw.questionPhoto ? (
      this.isPdfDataUrl(hw.questionPhoto)
        ? `<div class="hw-q-attachment">
             <a href="${hw.questionPhoto}" download="${this.escapeHtml(hw.questionPhotoName || 'Question.pdf')}" class="btn-primary" style="padding:7px 14px; font-size:0.82rem; background:#dc2626;">
               <i class="fa-solid fa-file-pdf"></i> प्रश्न PDF डाउनलोड करें
             </a>
           </div>`
        : `<div class="hw-q-attachment">
             <img src="${hw.questionPhoto}" alt="प्रश्न फोटो" class="hw-q-photo-thumb" onclick="NavodayaHomework.previewRawAttachment('${hw.id}', 'question')">
             <span class="hw-q-photo-hint"><i class="fa-solid fa-magnifying-glass-plus"></i> फोटो बड़ा करने के लिए टैप करें</span>
           </div>`
    ) : '';

    const qLinkHtml = safeLink ? `
      <div class="hw-link-banner">
        <div style="display:flex; align-items:center; gap:8px; flex:1; min-width:0;">
          <i class="fa-solid fa-link" style="color:#2563eb; font-size:1.1rem;"></i>
          <div style="min-width:0;">
            <strong style="font-size:0.84rem; color:#1e3a8a; display:block;">ऑनलाइन प्रश्न लिंक (${Number(hw.maxMarks) || 20} अंक)</strong>
            <span style="font-size:0.74rem; color:#475569;">${hasAnswerKey ? '✅ Answer Key उपलब्ध — सबमिट करते ही ऑटो-अंक दिखेंगे!' : 'लिंक खोलकर प्रश्न हल करें और सबमिट करें'}</span>
          </div>
        </div>
        <a href="${this.escapeHtml(safeLink)}" target="_blank" rel="noopener noreferrer" class="btn-primary" style="padding:6px 12px; font-size:0.8rem; background:#2563eb; white-space:nowrap;">
          <i class="fa-solid fa-arrow-up-right-from-square"></i> लिंक खोलें
        </a>
      </div>
    ` : '';

    return `
      <div class="hw-card" data-hw-id="${this.escapeHtml(hw.id)}">
        <div class="hw-card-header">
          <div class="hw-subject-tag" style="background:${subjColor}15; color:${subjColor}; border:1px solid ${subjColor}30;">
            <i class="fa-solid ${subjIcon}"></i> ${this.escapeHtml(hw.subject)}
          </div>
          ${statusBadge}
        </div>

        <h3 class="hw-title">${this.escapeHtml(hw.title)}</h3>

        <div class="hw-meta-row">
          <span><i class="fa-regular fa-calendar-check" style="color:var(--saffron-dark);"></i> दिया गया: <strong>${this.escapeHtml(hw.assignedDate || '-')}</strong></span>
          <span><i class="fa-solid fa-hourglass-end" style="color:#ef4444;"></i> अंतिम तिथि: <strong>${this.escapeHtml(hw.dueDate || '-')}</strong></span>
          <span><i class="fa-solid fa-medal" style="color:#10b981;"></i> पूर्णांक: <strong>${Number(hw.maxMarks) || 20} अंक</strong></span>
        </div>

        <div class="hw-teacher-badge">
          <img src="images/chander-prakash.jpg" alt="श्री चंदर प्रकाश सर" style="width:22px; height:22px; border-radius:50%; object-fit:cover; object-position:center 15%; border:1.5px solid var(--saffron);">
          <span>मार्गदर्शक शिक्षक: <strong>${this.escapeHtml(hw.assignedBy || 'श्री चंदर प्रकाश सर')}</strong></span>
        </div>

        ${qPhotoHtml}
        ${qLinkHtml}

        ${hw.description ? `
          <div class="hw-description-box">
            <pre class="hw-desc-text">${this.escapeHtml(hw.description)}</pre>
          </div>
        ` : ''}

        ${hw.referenceNote ? `
          <div class="hw-ref-note">
            <i class="fa-solid fa-circle-info"></i> ${this.escapeHtml(hw.referenceNote)}
          </div>
        ` : ''}

        <div class="hw-card-actions">
          ${actionButton}
        </div>
      </div>
    `;
  },

  renderStudentHomeworkList() {
    const container = document.getElementById('studentHomeworkCardsContainer');
    if (!container) return;

    const loggedStudent = NavodayaApp.getCurrentUser();
    const homeworkList = this.getHomeworkList();
    const submissions = this.getSubmissionsList();

    let filtered = homeworkList.filter(hw => {
      if (this.activeSubjectFilter !== 'all' && hw.subject && !hw.subject.includes(this.activeSubjectFilter)) {
        return false;
      }
      return true;
    });

    if (loggedStudent) {
      const phone = this.normPhone(loggedStudent.phone);
      filtered = filtered.filter(hw => {
        const sub = submissions.find(s => s.homeworkId === hw.id && this.normPhone(s.studentPhone) === phone);
        const status = sub ? (sub.status === 'graded' ? 'graded' : 'submitted') : 'pending';
        if (this.activeFilter === 'pending') return status === 'pending';
        if (this.activeFilter === 'submitted') return status === 'submitted';
        if (this.activeFilter === 'graded') return status === 'graded';
        return true;
      });
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 48px 20px; background: #ffffff; border: 1px dashed var(--border-color); border-radius: 16px;">
          <div style="width: 60px; height: 60px; border-radius: 50%; background: #fef3c7; color: #d97706; display: flex; align-items: center; justify-content: center; font-size: 1.8rem; margin: 0 auto 14px;">
            <i class="fa-solid fa-clipboard-check"></i>
          </div>
          <h4 style="font-size: 1.2rem; color: var(--primary); margin-bottom: 6px;">कोई गृहकार्य नहीं मिला</h4>
          <p style="color: #64748b; font-size: 0.9rem;">चयनित फ़िल्टर के अनुसार वर्तमान में कोई गृहकार्य उपलब्ध नहीं है।</p>
        </div>
      `;
    } else {
      container.innerHTML = filtered.map(hw => this.buildHomeworkCardHtml(hw, loggedStudent, submissions)).join('');
    }

    this.renderStudentDirectSubmissions();
  },

  renderStudentDirectSubmissions() {
    const container = document.getElementById('studentDirectSubsContainer');
    const wrap = document.getElementById('studentDirectSubsSection');
    if (!container || !wrap) return;

    const loggedStudent = NavodayaApp.getCurrentUser();
    if (!loggedStudent) {
      wrap.style.display = 'none';
      return;
    }

    const phone = this.normPhone(loggedStudent.phone);
    const hwIds = new Set(this.getHomeworkList().map(h => h.id));
    const directSubs = this.getSubmissionsList().filter(
      s => this.normPhone(s.studentPhone) === phone && (s.homeworkId === 'DIRECT' || !hwIds.has(s.homeworkId))
    );

    if (directSubs.length === 0) {
      wrap.style.display = 'none';
      return;
    }

    wrap.style.display = 'block';
    container.innerHTML = directSubs.map(sub => {
      const statusHtml = sub.status === 'graded'
        ? `<span class="badge-hw-status graded"><i class="fa-solid fa-star"></i> ${sub.marksObtained}/${sub.maxMarks} अंक</span>`
        : `<span class="badge-hw-status submitted"><i class="fa-solid fa-clock"></i> जांच प्रतीक्षारत</span>`;
      return `
        <div class="direct-sub-item">
          <div>
            <strong>${this.escapeHtml(sub.homeworkTitle || 'अतिरिक्त गृहकार्य')}</strong>
            <div style="font-size:0.78rem; color:#64748b;">
              ${new Date(sub.submittedAt).toLocaleString('hi-IN', { dateStyle: 'medium', timeStyle: 'short' })}
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:10px;">
            ${statusHtml}
            <button class="btn-primary" style="padding:6px 12px; font-size:0.8rem;" onclick="NavodayaHomework.viewStudentSubmission('${sub.id}')">
              <i class="fa-solid fa-eye"></i> देखें
            </button>
          </div>
        </div>
      `;
    }).join('');
  },

  renderPublicHomeworkList() {
    const container = document.getElementById('publicHomeworkCardsContainer');
    if (!container) return;

    const loggedStudent = NavodayaApp.getCurrentUser();
    const homeworkList = this.getHomeworkList();
    const submissions = this.getSubmissionsList();

    if (homeworkList.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 48px 20px; background: #fff; border: 1px dashed var(--border-color); border-radius: 16px;">
          <h4 style="color:var(--primary);">अभी कोई गृहकार्य जारी नहीं किया गया है</h4>
          <p style="color:#64748b; font-size:0.9rem;">शिक्षक श्री चंदर प्रकाश सर द्वारा नया प्रश्न फोटो या लिंक भेजते ही वह यहाँ दिखाई देगा।</p>
        </div>
      `;
      return;
    }

    container.innerHTML = homeworkList.map(hw => this.buildHomeworkCardHtml(hw, loggedStudent, submissions)).join('');
  },

  renderStudentDashboardSummary() {
    const loggedStudent = NavodayaApp.getCurrentUser();
    const homeworkList = this.getHomeworkList();
    const submissions = this.getSubmissionsList();
    const activeHwIds = new Set(homeworkList.map(h => h.id));

    document.querySelectorAll('.stat-total-homework').forEach(el => el.textContent = homeworkList.length);

    const mySubmissionsEl = document.querySelectorAll('.stat-my-submissions');
    const myPendingEl = document.querySelectorAll('.stat-my-pending');
    const myScoreEl = document.querySelectorAll('.stat-my-score');

    if (loggedStudent) {
      const phone = this.normPhone(loggedStudent.phone);
      const mySubs = submissions.filter(s => this.normPhone(s.studentPhone) === phone);
      const submittedActiveIds = new Set(
        mySubs.filter(s => activeHwIds.has(s.homeworkId)).map(s => s.homeworkId)
      );
      const pendingCount = Math.max(0, homeworkList.length - submittedActiveIds.size);
      const gradedSubs = mySubs.filter(s => s.status === 'graded' && Number(s.maxMarks) > 0);

      mySubmissionsEl.forEach(el => el.textContent = mySubs.length);
      myPendingEl.forEach(el => el.textContent = pendingCount);

      if (gradedSubs.length > 0) {
        const totalObt = gradedSubs.reduce((acc, s) => acc + (Number(s.marksObtained) || 0), 0);
        const totalMax = gradedSubs.reduce((acc, s) => acc + (Number(s.maxMarks) || 0), 0);
        const pct = totalMax > 0 ? Math.round((totalObt / totalMax) * 100) : 0;
        myScoreEl.forEach(el => el.textContent = `${pct}%`);
      } else {
        myScoreEl.forEach(el => el.textContent = 'प्रतीक्षारत');
      }
    } else {
      mySubmissionsEl.forEach(el => el.textContent = '0');
      myPendingEl.forEach(el => el.textContent = homeworkList.length);
      myScoreEl.forEach(el => el.textContent = '-');
    }
  },

  renderTeacherNotices() {
    const notices = this.getNoticesList();
    const container = document.getElementById('teacherNoticesFeedContainer');
    const marqueeEl = document.getElementById('topTickerMessage');

    if (marqueeEl && notices.length > 0) {
      const latest = notices[0];
      marqueeEl.innerHTML = `${this.escapeHtml(latest.title)} — ${this.escapeHtml(latest.content)} (शिक्षक: श्री चंदर प्रकाश सर • WhatsApp: 8239092704)`;
    }

    if (!container) return;

    if (notices.length === 0) {
      container.innerHTML = `<p style="color:#64748b; font-size:0.9rem; padding:16px; background:#fff; border-radius:12px; border:1px dashed var(--border-color);">वर्तमान में कोई नई सूचना नहीं है।</p>`;
      return;
    }

    container.innerHTML = notices.map(notice => {
      let icon = 'fa-bullhorn';
      let badgeBg = '#fef3c7';
      let badgeColor = '#b45309';

      if (notice.type === 'exam') {
        icon = 'fa-file-signature';
        badgeBg = '#fee2e2';
        badgeColor = '#dc2626';
      } else if (notice.type === 'class') {
        icon = 'fa-laptop-code';
        badgeBg = '#dbeafe';
        badgeColor = '#1e40af';
      }

      return `
        <div class="notice-card-item">
          <div class="notice-header-row">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <span class="notice-type-pill" style="background:${badgeBg}; color:${badgeColor};">
                <i class="fa-solid ${icon}"></i> ${this.escapeHtml(notice.badge || 'सूचना')}
              </span>
              <span class="notice-date"><i class="fa-regular fa-calendar"></i> ${this.escapeHtml(notice.date || '')} ${notice.time ? '| ' + this.escapeHtml(notice.time) : ''}</span>
            </div>
            <span style="font-size:0.8rem; font-weight:700; color:#d97706;">${this.escapeHtml(notice.author || 'श्री चंदर प्रकाश सर')}</span>
          </div>
          <h4 class="notice-title">${this.escapeHtml(notice.title)}</h4>
          <p class="notice-body">${this.escapeHtml(notice.content)}</p>
        </div>
      `;
    }).join('');
  },

  renderTeacherNoticesManageList() {
    const listEl = document.getElementById('teacherNoticesManageList');
    if (!listEl) return;

    const notices = this.getNoticesList();
    if (notices.length === 0) {
      listEl.innerHTML = `<div style="color:#94a3b8; font-size:0.84rem; padding:10px 0;">अभी कोई सूचना प्रकाशित नहीं है।</div>`;
      return;
    }

    listEl.innerHTML = notices.map(n => `
      <div class="teacher-notice-row">
        <div style="flex:1; min-width:0;">
          <strong style="font-size:0.86rem; color:var(--primary); display:block;">${this.escapeHtml(n.title)}</strong>
          <span style="font-size:0.74rem; color:#64748b;">${this.escapeHtml(n.date || '')} ${n.time ? '• ' + this.escapeHtml(n.time) : ''}</span>
        </div>
        <button class="btn-table-action" style="background:#fef2f2; color:#dc2626;" title="सूचना हटाएं" onclick="NavodayaHomework.deleteNotice('${this.escapeHtml(n.id)}')">
          <i class="fa-solid fa-trash"></i>
        </button>
      </div>
    `).join('');
  },

  openQuickSubmitModal() {
    const loggedStudent = NavodayaApp.getCurrentUser();
    if (!loggedStudent) {
      NavodayaApp.promptStudentLogin('DIRECT');
      return;
    }
    const homeworkList = this.getHomeworkList();
    const submissions = this.getSubmissionsList();
    const phone = this.normPhone(loggedStudent.phone);
    const firstPending = homeworkList.find(
      hw => !submissions.some(s => s.homeworkId === hw.id && this.normPhone(s.studentPhone) === phone)
    );
    this.openSubmitHomeworkModal(firstPending ? firstPending.id : 'DIRECT');
  },

  markLinkAttempted() {
    this.currentLinkAttempted = true;
    const statusEl = document.getElementById('modalLinkAttemptStatus');
    if (statusEl) {
      statusEl.innerHTML = `<span style="color:#059669; font-weight:700;"><i class="fa-solid fa-circle-check"></i> लिंक खोला गया (Attempted ✓)</span>`;
    }
  },

  openSubmitHomeworkModal(homeworkId = 'DIRECT') {
    const loggedStudent = NavodayaApp.getCurrentUser();
    if (!loggedStudent) {
      NavodayaApp.promptStudentLogin(homeworkId);
      return;
    }

    const isDirect = homeworkId === 'DIRECT';
    const hw = isDirect ? null : this.getHomeworkList().find(h => h.id === homeworkId);

    if (!isDirect && !hw) {
      this.openSubmitHomeworkModal('DIRECT');
      return;
    }

    const directFieldsWrap = document.getElementById('modalDirectHwFields');
    const assignedBox = document.getElementById('modalAssignedHwInfoBox');
    const qPhotoWrap = document.getElementById('modalHwQuestionPhotoWrap');
    const linkAttemptWrap = document.getElementById('modalLinkAttemptSection');
    const answerKeyWrap = document.getElementById('modalLinkAnswerKeyInputs');
    const manualScoreWrap = document.getElementById('modalLinkManualScoreWrap');
    const hwIdInput = document.getElementById('modalHwId');

    this.currentLinkAttempted = false;
    this.currentLinkAnswerKeyParsed = [];

    if (isDirect) {
      hwIdInput.value = 'DIRECT';
      document.getElementById('modalHwSubjectBadge').textContent = 'सीधा / अतिरिक्त गृहकार्य';
      document.getElementById('modalHwTitleHeader').textContent = 'शिक्षक को फोटो / उत्तर भेजें';
      if (directFieldsWrap) directFieldsWrap.style.display = 'block';
      if (assignedBox) assignedBox.style.display = 'none';
      if (linkAttemptWrap) linkAttemptWrap.style.display = 'none';
      const titleInput = document.getElementById('modalDirectHwTitle');
      if (titleInput) titleInput.value = '';
    } else {
      hwIdInput.value = hw.id;
      document.getElementById('modalHwTitleHeader').textContent = hw.title;
      document.getElementById('modalHwSubjectBadge').textContent = hw.subject;
      document.getElementById('modalHwMaxMarks').textContent = `${hw.maxMarks} अंक`;
      document.getElementById('modalHwDueDate').textContent = hw.dueDate;
      const qTextEl = document.getElementById('modalHwQuestionsText');
      if (qTextEl) {
        qTextEl.textContent = hw.description || '';
        qTextEl.style.display = hw.description ? 'block' : 'none';
      }

      if (qPhotoWrap) {
        if (hw.questionPhoto) {
          qPhotoWrap.style.display = 'block';
          qPhotoWrap.innerHTML = this.isPdfDataUrl(hw.questionPhoto)
            ? `<a href="${hw.questionPhoto}" download="${this.escapeHtml(hw.questionPhotoName || 'Question.pdf')}" class="btn-primary" style="display:inline-flex; padding:7px 14px; font-size:0.82rem; background:#dc2626;"><i class="fa-solid fa-file-pdf"></i> प्रश्न PDF डाउनलोड करें</a>`
            : `<img src="${hw.questionPhoto}" alt="प्रश्न फोटो" style="max-height:190px; max-width:100%; border-radius:8px; border:1px solid #cbd5e1; cursor:zoom-in;" onclick="NavodayaHomework.previewRawAttachment('${hw.id}', 'question')"><div style="font-size:0.74rem; color:#64748b; margin-top:4px;">प्रश्न फोटो बड़ा करने हेतु टैप करें</div>`;
        } else {
          qPhotoWrap.style.display = 'none';
        }
      }

      const safeLink = this.sanitizeUrl(hw.questionLink);
      if (linkAttemptWrap && safeLink) {
        linkAttemptWrap.style.display = 'block';
        const openLinkBtn = document.getElementById('modalOpenQuestionLinkBtn');
        if (openLinkBtn) {
          openLinkBtn.href = safeLink;
          openLinkBtn.onclick = () => this.markLinkAttempted();
        }
        const statusEl = document.getElementById('modalLinkAttemptStatus');
        if (statusEl) {
          statusEl.innerHTML = `<span style="color:#64748b;"><i class="fa-solid fa-circle-info"></i> पहले लिंक खोलें और प्रश्न हल करें</span>`;
        }

        const keyItems = this.parseAnswerKey(hw.linkAnswerKey);
        this.currentLinkAnswerKeyParsed = keyItems;

        if (keyItems.length > 0 && answerKeyWrap) {
          answerKeyWrap.style.display = 'block';
          answerKeyWrap.innerHTML = `
            <div style="font-size:0.84rem; font-weight:700; color:#047857; margin-bottom:8px;">
              <i class="fa-solid fa-bolt"></i> उत्तर कुंजी (Answer Key) सक्रिय — नीचे अपने उत्तर भरें, सबमिट करते ही तुरंत सटीक अंक दिखेंगे:
            </div>
            <div class="answer-key-grid">
              ${keyItems.map(item => `
                <label class="ak-item">
                  <span>प्र. ${item.q}</span>
                  <input type="text" class="input-control ak-input" data-q="${item.q}" placeholder="A/B/उत्तर" maxlength="20">
                </label>
              `).join('')}
            </div>
          `;
          if (manualScoreWrap) manualScoreWrap.style.display = 'none';
        } else {
          if (answerKeyWrap) answerKeyWrap.style.display = 'none';
          if (manualScoreWrap) {
            manualScoreWrap.style.display = 'block';
            const scoreInput = document.getElementById('modalLinkObtainedMarks');
            const maxLabel = document.getElementById('modalLinkMaxMarksLabel');
            if (scoreInput) {
              scoreInput.max = Number(hw.maxMarks) || 20;
              scoreInput.value = '';
            }
            if (maxLabel) maxLabel.textContent = Number(hw.maxMarks) || 20;
          }
        }
      } else if (linkAttemptWrap) {
        linkAttemptWrap.style.display = 'none';
      }

      if (directFieldsWrap) directFieldsWrap.style.display = 'none';
      if (assignedBox) assignedBox.style.display = 'block';
    }

    document.getElementById('modalStudentNameInput').value = loggedStudent.name;
    document.getElementById('modalStudentPhoneInput').value = loggedStudent.phone;

    const existingSub = !isDirect
      ? this.getSubmissionsList().find(
          s => s.homeworkId === hw.id && this.normPhone(s.studentPhone) === this.normPhone(loggedStudent.phone)
        )
      : null;

    document.getElementById('hwStudentAnswerText').value = existingSub ? (existingSub.answerText || '') : '';
    document.getElementById('hwStudentNoteInput').value = existingSub ? (existingSub.studentNote || '') : '';
    const linkCheck = document.getElementById('modalLinkDoneCheckbox');
    if (linkCheck) linkCheck.checked = false;
    this.removeSelectedFile();

    const modal = document.getElementById('submitHomeworkModal');
    if (modal) modal.classList.add('active');
  },

  handleHomeworkSubmission(e) {
    e.preventDefault();
    const loggedStudent = NavodayaApp.getCurrentUser();
    if (!loggedStudent) {
      NavodayaApp.promptStudentLogin();
      return;
    }

    const hwId = document.getElementById('modalHwId').value;
    const isDirect = hwId === 'DIRECT';
    const answerText = document.getElementById('hwStudentAnswerText').value.trim();
    const studentNote = document.getElementById('hwStudentNoteInput').value.trim();

    let hw = null;
    let hwTitle = 'गृहकार्य';
    let hwSubject = 'सामान्य';
    let maxMarks = 20;

    if (isDirect) {
      const customTitle = (document.getElementById('modalDirectHwTitle')?.value || '').trim();
      const customSubj = (document.getElementById('modalDirectHwSubject')?.value || 'मानसिक योग्यता (Mental Ability)').trim();
      if (!customTitle) {
        NavodayaApp.showToast('कृपया गृहकार्य का शीर्षक लिखें।', 'warning');
        return;
      }
      hwTitle = customTitle;
      hwSubject = customSubj;
    } else {
      hw = this.getHomeworkList().find(h => h.id === hwId);
      if (hw) {
        hwTitle = hw.title;
        hwSubject = hw.subject;
        maxMarks = Number(hw.maxMarks) || 20;
      }
    }

    const hasLink = Boolean(hw && this.sanitizeUrl(hw.questionLink));
    const linkDoneChecked = Boolean(document.getElementById('modalLinkDoneCheckbox')?.checked);
    const linkAttempted = hasLink && (this.currentLinkAttempted || linkDoneChecked);

    // Check Answer Key auto-grading if applicable
    let autoGraded = false;
    let autoGradeDetails = [];
    let marksObtained = null;
    let status = 'submitted';
    let teacherFeedback = null;
    let gradedAt = null;
    let gradedBy = null;
    let linkScoreReported = null;

    const akInputs = Array.from(document.querySelectorAll('#modalLinkAnswerKeyInputs .ak-input'));
    const hasStudentAkEntries = akInputs.some(inp => inp.value.trim().length > 0);

    if (hasLink && this.currentLinkAnswerKeyParsed.length > 0 && hasStudentAkEntries) {
      let correctCount = 0;
      autoGradeDetails = this.currentLinkAnswerKeyParsed.map(item => {
        const inp = akInputs.find(el => Number(el.getAttribute('data-q')) === item.q);
        const given = inp ? inp.value.trim().toUpperCase() : '';
        const isCorrect = given !== '' && given === item.answer;
        if (isCorrect) correctCount++;
        return { q: item.q, given: given || '-', correct: item.answer, isCorrect };
      });

      const totalQ = this.currentLinkAnswerKeyParsed.length;
      marksObtained = Math.round((correctCount / totalQ) * maxMarks * 10) / 10;
      autoGraded = true;
      status = 'graded';
      gradedAt = new Date().toISOString();
      gradedBy = 'ऑटो-मूल्यांकन (Answer Key by श्री चंदर प्रकाश सर)';
      teacherFeedback = `लिंक प्रश्न परिणाम: ${totalQ} में से ${correctCount} उत्तर सही हैं (${marksObtained}/${maxMarks} अंक)।`;
    } else if (hasLink && this.currentLinkAnswerKeyParsed.length === 0) {
      const manualScoreRaw = (document.getElementById('modalLinkObtainedMarks')?.value || '').trim();
      if (manualScoreRaw !== '') {
        const parsedScore = Number(manualScoreRaw);
        if (!isNaN(parsedScore)) {
          linkScoreReported = Math.max(0, Math.min(maxMarks, parsedScore));
          marksObtained = linkScoreReported;
          status = 'graded';
          gradedAt = new Date().toISOString();
          gradedBy = 'लिंक स्कोर (शिक्षक समीक्षा हेतु)';
          teacherFeedback = `छात्र द्वारा लिंक प्रश्न में प्राप्त अंक दर्ज: ${linkScoreReported}/${maxMarks}। शिक्षक चंदर प्रकाश सर इसे सत्यापित या बदल सकते हैं।`;
        }
      } else if (linkAttempted) {
        marksObtained = maxMarks;
        status = 'graded';
        gradedAt = new Date().toISOString();
        gradedBy = 'लिंक पूर्णता अंक (शिक्षक समीक्षा हेतु)';
        teacherFeedback = `छात्र ने लिंक प्रश्न पूरा हल किया है (${maxMarks}/${maxMarks} लिंक पूर्णता अंक)। अंतिम जांच शिक्षक चंदर प्रकाश सर द्वारा की जा सकती है।`;
      }
    }

    const studentPhone = this.normPhone(loggedStudent.phone);
    const submissions = this.getSubmissionsList();
    const existingIndex = !isDirect
      ? submissions.findIndex(s => s.homeworkId === hwId && this.normPhone(s.studentPhone) === studentPhone)
      : -1;

    const existingFile = existingIndex >= 0 ? this.getSubmissionFileUrl(submissions[existingIndex]) : null;
    if (!answerText && !this.currentSubmissionFile && !existingFile && !linkAttempted && !hasStudentAkEntries && linkScoreReported === null) {
      NavodayaApp.showToast('कृपया फोटो अपलोड करें, उत्तर लिखें, या लिंक प्रश्न हल करें!', 'error');
      return;
    }

    const attachmentUrl = this.currentSubmissionFile ? this.currentSubmissionFile.dataUrl : existingFile;
    const attachmentName = this.currentSubmissionFile
      ? this.currentSubmissionFile.fileName
      : (existingIndex >= 0 ? this.getSubmissionFileName(submissions[existingIndex]) : null);

    const submissionRecord = {
      id: existingIndex >= 0 ? submissions[existingIndex].id : 'SUB-' + Date.now(),
      homeworkId: hwId,
      homeworkTitle: hwTitle,
      subject: hwSubject,
      studentId: loggedStudent.id || ('NVT-' + Date.now().toString().slice(-4)),
      studentName: loggedStudent.name,
      studentPhone,
      studentBatch: loggedStudent.batch || loggedStudent.classYear || 'नवोदय ट्यूशन बैच',
      submittedAt: new Date().toISOString(),
      answerText,
      studentNote,
      fileAttachment: attachmentUrl || null,
      fileName: attachmentName || null,
      linkAttempted,
      linkScoreReported,
      autoGraded,
      autoGradeDetails,
      status,
      marksObtained,
      maxMarks,
      teacherFeedback,
      gradedAt,
      gradedBy
    };

    if (existingIndex >= 0) {
      submissions[existingIndex] = submissionRecord;
    } else {
      submissions.unshift(submissionRecord);
    }

    this.saveSubmissionsList(submissions);

    const students = this.getStudentsList();
    const studentIdx = students.findIndex(st => this.normPhone(st.phone) === studentPhone);
    if (studentIdx >= 0) {
      students[studentIdx].totalSubmitted = submissions.filter(s => this.normPhone(s.studentPhone) === studentPhone).length;
      students[studentIdx].lastActive = 'आज, ' + new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
      localStorage.setItem(this.storageKeys.students, JSON.stringify(students));
      if (window.NavodayaAPI && window.NavodayaAPI.mode === 'server') {
        window.NavodayaAPI.pushField('students', students);
      }
    }

    const modal = document.getElementById('submitHomeworkModal');
    if (modal) modal.classList.remove('active');

    this.broadcastChange();

    if (status === 'graded') {
      NavodayaApp.showToast(`सबमिट सफल! आपके अंक: ${marksObtained}/${maxMarks}`, 'success');
      // Immediately show the marks result card to the student!
      setTimeout(() => this.viewStudentSubmission(submissionRecord.id), 180);
    } else {
      NavodayaApp.showToast('आपका गृहकार्य शिक्षक श्री चंदर प्रकाश सर को सफलतापूर्वक भेज दिया गया!', 'success');
    }
  },

  renderAttachmentDisplay(sub, maxHeight = 220) {
    const url = this.getSubmissionFileUrl(sub);
    if (!url) return '';
    const fileName = this.getSubmissionFileName(sub);

    if (this.isPdfDataUrl(url)) {
      return `
        <div class="pdf-attachment-card">
          <i class="fa-solid fa-file-pdf" style="color:#dc2626; font-size:1.8rem;"></i>
          <div style="flex:1; min-width:0; text-align:left;">
            <strong>${this.escapeHtml(fileName)}</strong>
            <div style="font-size:0.76rem; color:#64748b;">PDF दस्तावेज़ संलग्न</div>
          </div>
          <a href="${url}" download="${this.escapeHtml(fileName)}" class="btn-primary" style="padding:7px 14px; font-size:0.82rem;">
            <i class="fa-solid fa-download"></i> डाउनलोड
          </a>
        </div>
      `;
    }

    return `
      <img src="${url}" style="max-height:${maxHeight}px; max-width:100%; border-radius:10px; border:1px solid #cbd5e1; object-fit:contain; cursor:zoom-in;" alt="${this.escapeHtml(fileName)}" onclick="NavodayaHomework.previewAttachment('${sub.id}')">
    `;
  },

  viewStudentSubmission(submissionId) {
    const sub = this.getSubmissionsList().find(s => s.id === submissionId);
    if (!sub) return;

    const modal = document.getElementById('viewSubmissionModal');
    if (!modal) return;

    document.getElementById('viewSubHwTitle').textContent = sub.homeworkTitle || 'गृहकार्य विवरण';
    document.getElementById('viewSubStudentMeta').textContent = `${sub.studentName} | फोन: ${sub.studentPhone} | दिनांक: ${new Date(sub.submittedAt).toLocaleString('hi-IN', { dateStyle: 'medium', timeStyle: 'short' })}`;
    document.getElementById('viewSubStatusBadge').innerHTML = sub.status === 'graded'
      ? `<span class="badge-hw-status graded"><i class="fa-solid fa-star"></i> प्राप्त अंक: ${sub.marksObtained}/${sub.maxMarks}</span>`
      : `<span class="badge-hw-status submitted"><i class="fa-solid fa-clock"></i> जमा हो चुका (शिक्षक समीक्षा प्रतीक्षारत)</span>`;

    const ansEl = document.getElementById('viewSubAnswerText');
    if (sub.answerText) {
      ansEl.textContent = sub.answerText;
    } else if (sub.autoGraded) {
      ansEl.textContent = 'लिंक प्रश्न उत्तर कुंजी द्वारा हल किया गया।';
    } else if (sub.linkAttempted) {
      ansEl.textContent = 'लिंक प्रश्न खोला गया और हल किया गया।';
    } else {
      ansEl.textContent = '(कोई लिखित उत्तर नहीं, फ़ोटो/फ़ाइल संलग्न है)';
    }

    // Show Auto-Grade Q-by-Q table if available
    const akDetailsWrap = document.getElementById('viewSubAutoGradeDetails');
    if (akDetailsWrap) {
      if (Array.isArray(sub.autoGradeDetails) && sub.autoGradeDetails.length > 0) {
        akDetailsWrap.style.display = 'block';
        akDetailsWrap.innerHTML = `
          <h5 style="font-size:0.84rem; color:var(--primary); margin:12px 0 6px;">प्रश्न-वार परिणाम (Auto-Check):</h5>
          <div class="ak-results-grid">
            ${sub.autoGradeDetails.map(d => `
              <div class="ak-result-pill ${d.isCorrect ? 'ak-ok' : 'ak-bad'}">
                <strong>प्र.${d.q}</strong>: ${this.escapeHtml(d.given)} ${d.isCorrect ? '✅' : `❌ (${this.escapeHtml(d.correct)})`}
              </div>
            `).join('')}
          </div>
        `;
      } else {
        akDetailsWrap.style.display = 'none';
      }
    }

    const noteWrap = document.getElementById('viewSubStudentNoteWrap');
    const noteText = document.getElementById('viewSubStudentNoteText');
    if (noteWrap && noteText) {
      if (sub.studentNote) {
        noteText.textContent = sub.studentNote;
        noteWrap.style.display = 'block';
      } else {
        noteWrap.style.display = 'none';
      }
    }

    const photoWrap = document.getElementById('viewSubPhotoWrap');
    if (photoWrap) {
      const attachHtml = this.renderAttachmentDisplay(sub, 260);
      if (attachHtml) {
        photoWrap.innerHTML = `<h5 style="font-size:0.85rem; color:#64748b; margin-bottom:8px;">संलग्न कॉपी / फ़ाइल:</h5>${attachHtml}`;
        photoWrap.style.display = 'block';
      } else {
        photoWrap.style.display = 'none';
      }
    }

    const feedbackBox = document.getElementById('viewSubTeacherFeedbackBox');
    if (sub.status === 'graded') {
      feedbackBox.style.display = 'block';
      document.getElementById('viewSubMarksDisplay').textContent = `${sub.marksObtained} / ${sub.maxMarks} अंक`;
      document.getElementById('viewSubFeedbackText').textContent = sub.teacherFeedback || 'बहुत अच्छा प्रयास! — चंदर प्रकाश सर';
      document.getElementById('viewSubGradedMeta').textContent = `मूल्यांकन: ${sub.gradedBy || 'श्री चंदर प्रकाश सर'}${sub.gradedAt ? ' • ' + new Date(sub.gradedAt).toLocaleString('hi-IN', { dateStyle: 'medium', timeStyle: 'short' }) : ''}`;
    } else {
      feedbackBox.style.display = 'none';
    }

    modal.classList.add('active');
  },

  renderTeacherHomeworkTable() {
    const tbody = document.getElementById('teacherHomeworkTableBody');
    if (!tbody) return;

    const homeworkList = this.getHomeworkList();
    const submissions = this.getSubmissionsList();

    if (homeworkList.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:22px; color:#64748b;">कोई गृहकार्य नहीं मिला। ऊपर से नया प्रश्न फोटो या लिंक भेजें।</td></tr>`;
      return;
    }

    tbody.innerHTML = homeworkList.map((hw, idx) => {
      const subsForHw = submissions.filter(s => s.homeworkId === hw.id);
      const gradedCount = subsForHw.filter(s => s.status === 'graded').length;
      const tags = [];
      if (hw.questionPhoto) tags.push('<span class="hw-mini-tag"><i class="fa-solid fa-camera"></i> फोटो</span>');
      if (hw.questionLink) tags.push('<span class="hw-mini-tag link"><i class="fa-solid fa-link"></i> लिंक</span>');
      if (this.parseAnswerKey(hw.linkAnswerKey).length > 0) tags.push('<span class="hw-mini-tag key"><i class="fa-solid fa-bolt"></i> Auto Key</span>');

      return `
        <tr>
          <td>${idx + 1}</td>
          <td>
            <strong>${this.escapeHtml(hw.title)}</strong>
            <div style="font-size:0.76rem; color:#64748b; display:flex; gap:6px; flex-wrap:wrap; margin-top:3px;">
              <span>अंतिम तिथि: ${this.escapeHtml(hw.dueDate || '-')}</span>
              ${tags.join('')}
            </div>
          </td>
          <td><span class="badge-subject">${this.escapeHtml(hw.subject)}</span></td>
          <td>${Number(hw.maxMarks) || 20} अंक</td>
          <td>
            <span style="font-weight:700; color:#2563eb;">${subsForHw.length} प्राप्त</span>
            <span style="font-size:0.75rem; color:#059669;">(${gradedCount} जाँचा गया)</span>
          </td>
          <td>
            <div class="table-actions">
              <button class="btn-table-action" style="background:#eff6ff; color:#2563eb;" title="इस गृहकार्य के सबमिशन देखें" onclick="NavodayaHomework.filterTeacherSubmissionsByHw('${hw.id}')">
                <i class="fa-solid fa-list-check"></i> सबमिशन
              </button>
              <button class="btn-table-action" style="background:#fef2f2; color:#dc2626;" title="हटाएं" onclick="NavodayaHomework.deleteHomework('${hw.id}')">
                <i class="fa-solid fa-trash"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  },

  renderTeacherSubmissionsTable(filterType = 'all') {
    const tbody = document.getElementById('teacherSubmissionsTableBody');
    const filterChip = document.getElementById('teacherHwFilterChip');
    if (!tbody) return;

    this.teacherSubmissionStatusFilter = filterType;
    const submissions = this.getSubmissionsList();
    let filtered = [...submissions];

    if (this.teacherSubmissionHwFilter) {
      filtered = filtered.filter(s => s.homeworkId === this.teacherSubmissionHwFilter);
      if (filterChip) {
        const hw = this.getHomeworkList().find(h => h.id === this.teacherSubmissionHwFilter);
        filterChip.style.display = 'inline-flex';
        filterChip.innerHTML = `<i class="fa-solid fa-filter"></i> ${this.escapeHtml(hw ? hw.title : this.teacherSubmissionHwFilter)} <button type="button" onclick="NavodayaHomework.clearHwSubmissionFilter()" title="फ़िल्टर हटाएं">&times;</button>`;
      }
    } else if (filterChip) {
      filterChip.style.display = 'none';
    }

    if (filterType === 'pending') {
      filtered = filtered.filter(s => s.status === 'submitted');
    } else if (filterType === 'graded') {
      filtered = filtered.filter(s => s.status === 'graded');
    }

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:24px; color:#64748b;">चयनित फ़िल्टर में कोई छात्र सबमिशन नहीं मिला।</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map((sub, idx) => {
      const cleanPhone = this.normPhone(sub.studentPhone);
      const waLink = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(`नमस्ते ${sub.studentName}, नवोदय ट्यूशन क्लास (शिक्षक: श्री चंदर प्रकाश सर) की ओर से आपके गृहकार्य "${sub.homeworkTitle || ''}" पर प्रतिक्रिया:`)}`;
      const telLink = `tel:${cleanPhone}`;
      const attachUrl = this.getSubmissionFileUrl(sub);
      const isPdf = this.isPdfDataUrl(attachUrl);

      return `
        <tr>
          <td>${idx + 1}</td>
          <td>
            <div style="display:flex; align-items:center; gap:8px;">
              ${NavodayaApp.getAvatarHtml(sub.studentName, cleanPhone, 34)}
              <div>
                <strong>${this.escapeHtml(sub.studentName)}</strong>
                <div style="font-size:0.74rem; color:#64748b;">${this.escapeHtml(sub.studentBatch || 'नवोदय बैच')}</div>
              </div>
            </div>
          </td>
          <td>
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <a href="${telLink}" class="btn-table-action" style="background:#f1f5f9; color:#0f2b5c;" title="कॉल करें">
                <i class="fa-solid fa-phone"></i> ${this.escapeHtml(cleanPhone)}
              </a>
              <a href="${waLink}" target="_blank" class="btn-table-action" style="background:#ecfdf5; color:#16a34a;" title="WhatsApp">
                <i class="fa-brands fa-whatsapp"></i>
              </a>
            </div>
          </td>
          <td>
            <span style="font-size:0.85rem; font-weight:600; display:block;">${this.escapeHtml(sub.homeworkTitle || 'गृहकार्य')}</span>
            <div style="font-size:0.74rem; color:#64748b;">
              ${new Date(sub.submittedAt).toLocaleString('hi-IN', { dateStyle: 'short', timeStyle: 'short' })}
              ${sub.linkAttempted ? ' • <span style="color:#2563eb;font-weight:600;">लिंक हल</span>' : ''}
            </div>
          </td>
          <td>
            ${attachUrl ? `
              <button type="button" class="badge-attachment" onclick="NavodayaHomework.previewAttachment('${sub.id}')" title="फ़ाइल देखें">
                <i class="fa-solid ${isPdf ? 'fa-file-pdf' : 'fa-image'}"></i> ${isPdf ? 'PDF देखें' : 'फोटो देखें'}
              </button>
            ` : '<span style="font-size:0.8rem; color:#94a3b8;">टेक्स्ट / लिंक हल</span>'}
          </td>
          <td>
            ${sub.status === 'graded'
              ? `<span class="badge-hw-status graded"><i class="fa-solid fa-check-double"></i> ${sub.marksObtained}/${sub.maxMarks}${sub.autoGraded ? ' Auto' : ''}</span>`
              : `<span class="badge-hw-status submitted"><i class="fa-solid fa-clock"></i> जांच प्रतीक्षारत</span>`}
          </td>
          <td>
            <button class="btn-saffron" style="padding:6px 12px; font-size:0.8rem;" onclick="NavodayaHomework.openTeacherGradingModal('${sub.id}')">
              <i class="fa-solid fa-pen-to-square"></i> ${sub.status === 'graded' ? 'अंक बदलें' : 'जांचें व अंक दें'}
            </button>
          </td>
        </tr>
      `;
    }).join('');
  },

  renderTeacherStudentsList(searchQuery = null) {
    const tbody = document.getElementById('teacherStudentsMasterTableBody');
    if (!tbody) return;

    if (searchQuery !== null) {
      this.teacherStudentSearchQuery = String(searchQuery).toLowerCase().trim();
    }

    let students = this.getStudentsList();
    const submissions = this.getSubmissionsList();
    const homeworkList = this.getHomeworkList();

    if (this.teacherStudentSearchQuery) {
      const q = this.teacherStudentSearchQuery;
      students = students.filter(st =>
        (st.name && st.name.toLowerCase().includes(q)) ||
        (st.phone && String(st.phone).includes(q)) ||
        (st.batch && st.batch.toLowerCase().includes(q)) ||
        (st.id && st.id.toLowerCase().includes(q))
      );
    }

    if (students.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:22px; color:#64748b;">${this.teacherStudentSearchQuery ? 'खोज के अनुसार कोई छात्र नहीं मिला।' : 'अभी तक कोई छात्र लॉगिन नहीं हुआ है।'}</td></tr>`;
      return;
    }

    tbody.innerHTML = students.map((st, idx) => {
      const cleanPhone = this.normPhone(st.phone);
      const studentSubs = submissions.filter(s => this.normPhone(s.studentPhone) === cleanPhone);
      const gradedSubs = studentSubs.filter(s => s.status === 'graded');
      const waLink = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(`नमस्ते ${st.name}, नवोदय ट्यूशन क्लास (शिक्षक: श्री चंदर प्रकाश सर)`)}`;

      return `
        <tr>
          <td>${idx + 1}</td>
          <td>
            <div style="display:flex; align-items:center; gap:10px;">
              ${NavodayaApp.getAvatarHtml(st.name, cleanPhone, 36)}
              <div>
                <strong>${this.escapeHtml(st.name)}</strong>
                <div style="font-size:0.74rem; color:#64748b;">ID: ${this.escapeHtml(st.id || 'NVT-' + (idx + 1))}</div>
              </div>
            </div>
          </td>
          <td>
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <a href="tel:${cleanPhone}" class="btn-table-action" style="background:#eff6ff; color:#2563eb;" title="कॉल करें">
                <i class="fa-solid fa-phone"></i> ${this.escapeHtml(cleanPhone)}
              </a>
              <a href="${waLink}" target="_blank" class="btn-table-action" style="background:#ecfdf5; color:#16a34a;" title="WhatsApp चैट">
                <i class="fa-brands fa-whatsapp"></i>
              </a>
            </div>
          </td>
          <td><span style="font-size:0.84rem;">${this.escapeHtml(st.batch || st.classYear || 'नवोदय प्रवेश बैच')}</span></td>
          <td>
            <span style="font-weight:700; color:#2563eb;">${studentSubs.length} सबमिट</span>
            <div style="font-size:0.74rem; color:#059669;">${gradedSubs.length} जाँचा गया / कुल ${homeworkList.length} कार्य</div>
          </td>
          <td>
            <span style="font-size:0.8rem; color:#64748b;">${this.escapeHtml(st.lastActive || 'सक्रिय')}</span>
          </td>
          <td>
            <div class="table-actions">
              <button class="btn-primary" style="padding:5px 10px; font-size:0.78rem;" onclick="NavodayaHomework.viewStudentFullHistory('${cleanPhone}')">
                <i class="fa-solid fa-chart-line"></i> रिपोर्ट
              </button>
              <button class="btn-table-action" style="background:#fef2f2; color:#dc2626;" title="छात्र हटाएं" onclick="NavodayaHomework.deleteStudentRecord('${cleanPhone}')">
                <i class="fa-solid fa-trash"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  },

  deleteStudentRecord(studentPhone) {
    const cleanPhone = this.normPhone(studentPhone);
    const students = this.getStudentsList();
    const target = students.find(s => this.normPhone(s.phone) === cleanPhone);
    if (!target) return;
    if (!confirm(`क्या आप छात्र "${target.name}" (${cleanPhone}) को सूची से हटाना चाहते हैं?`)) return;

    const updated = students.filter(s => this.normPhone(s.phone) !== cleanPhone);
    localStorage.setItem(this.storageKeys.students, JSON.stringify(updated));
    if (window.NavodayaAPI && window.NavodayaAPI.mode === 'server') {
      window.NavodayaAPI.pushField('students', updated);
    }

    NavodayaApp.showToast(`छात्र ${target.name} हटा दिया गया।`, 'info');
    this.broadcastChange();
  },

  openTeacherGradingModal(submissionId) {
    const sub = this.getSubmissionsList().find(s => s.id === submissionId);
    if (!sub) return;

    document.getElementById('gradeModalSubmissionId').value = sub.id;
    document.getElementById('gradeModalStudentName').textContent = sub.studentName;
    document.getElementById('gradeModalStudentPhone').textContent = sub.studentPhone;
    document.getElementById('gradeModalHwTitle').textContent = sub.homeworkTitle || 'गृहकार्य';
    document.getElementById('gradeModalSubmittedAt').textContent = new Date(sub.submittedAt).toLocaleString('hi-IN', { dateStyle: 'medium', timeStyle: 'short' });
    document.getElementById('gradeModalMaxMarksLabel').textContent = `${sub.maxMarks} अंक`;
    document.getElementById('gradeModalStudentAnswer').textContent = sub.answerText || (sub.linkAttempted ? '(लिंक प्रश्न हल किया गया)' : '(कोई लिखित टेक्स्ट नहीं है)');

    const noteRow = document.getElementById('gradeModalStudentNoteRow');
    const noteEl = document.getElementById('gradeModalStudentNote');
    if (noteRow && noteEl) {
      if (sub.studentNote) {
        noteEl.textContent = sub.studentNote;
        noteRow.style.display = 'block';
      } else {
        noteRow.style.display = 'none';
      }
    }

    const photoContainer = document.getElementById('gradeModalPhotoContainer');
    if (photoContainer) {
      const attachHtml = this.renderAttachmentDisplay(sub, 240);
      if (attachHtml) {
        photoContainer.innerHTML = `<span style="font-weight:700; color:var(--primary); display:block; margin-bottom:6px;">संलग्न कॉपी / फ़ाइल:</span><div style="text-align:center;">${attachHtml}</div>`;
        photoContainer.style.display = 'block';
      } else {
        photoContainer.style.display = 'none';
      }
    }

    const marksInput = document.getElementById('gradeModalMarksInput');
    marksInput.max = sub.maxMarks;
    marksInput.min = 0;
    marksInput.value = sub.marksObtained !== null && sub.marksObtained !== undefined ? sub.marksObtained : sub.maxMarks;
    document.getElementById('gradeModalFeedbackInput').value = sub.teacherFeedback || 'बहुत अच्छा प्रयास! ऐसे ही निरंतर अभ्यास करते रहो। — श्री चंदर प्रकाश सर';

    const modal = document.getElementById('teacherGradeModal');
    if (modal) modal.classList.add('active');
  },

  handleTeacherGradeSubmit(e) {
    e.preventDefault();
    const subId = document.getElementById('gradeModalSubmissionId').value;
    const rawMarks = Number(document.getElementById('gradeModalMarksInput').value);
    const feedback = document.getElementById('gradeModalFeedbackInput').value.trim();

    const submissions = this.getSubmissionsList();
    const idx = submissions.findIndex(s => s.id === subId);
    if (idx < 0) return;

    const maxMarks = Number(submissions[idx].maxMarks) || 20;
    const marks = Math.max(0, Math.min(maxMarks, isNaN(rawMarks) ? 0 : rawMarks));

    submissions[idx].marksObtained = marks;
    submissions[idx].teacherFeedback = feedback || 'अच्छा प्रयास! — श्री चंदर प्रकाश सर';
    submissions[idx].status = 'graded';
    submissions[idx].autoGraded = false;
    submissions[idx].gradedAt = new Date().toISOString();
    submissions[idx].gradedBy = 'श्री चंदर प्रकाश सर';

    this.saveSubmissionsList(submissions);

    const modal = document.getElementById('teacherGradeModal');
    if (modal) modal.classList.remove('active');

    NavodayaApp.showToast(`छात्र ${submissions[idx].studentName} को ${marks}/${maxMarks} अंक दिए गए!`, 'success');
    this.broadcastChange();
  },

  // Teacher Create Homework via Camera / Gallery Photo / Question Link / Text
  handleTeacherCreateHomework(e) {
    e.preventDefault();
    const title = document.getElementById('newHwTitle').value.trim();
    const subject = document.getElementById('newHwSubject').value.trim();
    const dueDate = document.getElementById('newHwDueDate').value;
    const maxMarks = Math.max(1, Math.min(200, Number(document.getElementById('newHwMaxMarks').value) || 20));
    const description = (document.getElementById('newHwDescription')?.value || '').trim();
    const rawLink = (document.getElementById('newHwQuestionLink')?.value || '').trim();
    const linkAnswerKey = (document.getElementById('newHwAnswerKey')?.value || '').trim();
    const referenceNote = (document.getElementById('newHwRefNote')?.value || '').trim();

    const cleanLink = rawLink ? this.sanitizeUrl(rawLink) : '';
    if (rawLink && !cleanLink) {
      NavodayaApp.showToast('कृपया सही प्रश्न लिंक (URL) दर्ज करें (जैसे: https://forms.gle/...)', 'warning');
      return;
    }

    if (!title) {
      NavodayaApp.showToast('कृपया गृहकार्य / प्रश्न का शीर्षक लिखें।', 'error');
      return;
    }

    if (!description && !this.currentTeacherQuestionFile && !cleanLink) {
      NavodayaApp.showToast('कृपया प्रश्न का फोटो लें/चुनें, या लिंक जोड़ें, या प्रश्न लिखें!', 'error');
      return;
    }

    const homeworkList = this.getHomeworkList();
    const newHw = {
      id: 'HW-' + Date.now(),
      title,
      subject,
      batchId: 'BATCH-JNVST-6',
      assignedDate: new Date().toISOString().split('T')[0],
      dueDate: dueDate || new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0],
      maxMarks,
      assignedBy: 'श्री चंदर प्रकाश सर',
      status: 'active',
      description: description || '',
      questionPhoto: this.currentTeacherQuestionFile ? this.currentTeacherQuestionFile.dataUrl : null,
      questionPhotoName: this.currentTeacherQuestionFile ? this.currentTeacherQuestionFile.fileName : null,
      questionLink: cleanLink || null,
      linkAnswerKey: linkAnswerKey || null,
      referenceNote: referenceNote || (cleanLink ? 'प्रश्न लिंक खोलकर हल करें और तुरंत सबमिट करें।' : 'अपनी कॉपी का स्पष्ट फोटो खींचकर भेजें।')
    };

    homeworkList.unshift(newHw);
    this.saveHomeworkList(homeworkList);

    const form = document.getElementById('teacherCreateHomeworkForm');
    if (form) form.reset();
    this.removeTeacherQuestionFile();
    const dueInput = document.getElementById('newHwDueDate');
    if (dueInput) dueInput.value = new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0];

    const modal = document.getElementById('createHomeworkModal');
    if (modal) modal.classList.remove('active');

    NavodayaApp.showToast('नया प्रश्न/गृहकार्य सभी छात्रों को भेज दिया गया!', 'success');
    this.broadcastChange();
  },

  handleTeacherCreateNotice(e) {
    e.preventDefault();
    const title = document.getElementById('newNoticeTitle').value.trim();
    const type = document.getElementById('newNoticeType').value;
    const content = document.getElementById('newNoticeContent').value.trim();

    if (!title || !content) {
      NavodayaApp.showToast('कृपया सूचना का शीर्षक और सामग्री दर्ज करें!', 'error');
      return;
    }

    const notices = this.getNoticesList();
    notices.unshift({
      id: 'NOT-' + Date.now(),
      title,
      date: new Date().toISOString().split('T')[0],
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      author: 'श्री चंदर प्रकाश सर',
      content,
      badge: type === 'exam' ? 'परीक्षा सूचना' : (type === 'class' ? 'लाइव क्लास' : 'महत्वपूर्ण सूचना'),
      type
    });

    this.saveNoticesList(notices);
    const form = document.getElementById('teacherCreateNoticeForm');
    if (form) form.reset();

    NavodayaApp.showToast('नई सूचना सफलतापूर्वक प्रसारित की गई!', 'success');
    this.broadcastChange();
  },

  deleteNotice(noticeId) {
    if (!confirm('क्या आप इस सूचना को हटाना चाहते हैं?')) return;
    const notices = this.getNoticesList().filter(n => n.id !== noticeId);
    this.saveNoticesList(notices);
    NavodayaApp.showToast('सूचना हटा दी गई।', 'info');
  },

  deleteHomework(hwId) {
    if (!confirm('क्या आप सचमुच इस गृहकार्य को हटाना चाहते हैं?')) return;
    const homeworkList = this.getHomeworkList().filter(h => h.id !== hwId);
    if (this.teacherSubmissionHwFilter === hwId) {
      this.teacherSubmissionHwFilter = null;
    }
    this.saveHomeworkList(homeworkList);
    NavodayaApp.showToast('गृहकार्य हटा दिया गया।', 'info');
  },

  filterTeacherSubmissionsByHw(hwId) {
    this.teacherSubmissionHwFilter = hwId;
    this.teacherSubmissionStatusFilter = 'all';
    const select = document.getElementById('teacherSubmissionsFilter');
    if (select) select.value = 'all';
    this.renderTeacherSubmissionsTable('all');
    const sec = document.getElementById('teacherSubmissionsSection');
    if (sec) sec.scrollIntoView({ behavior: 'smooth' });
  },

  clearHwSubmissionFilter() {
    this.teacherSubmissionHwFilter = null;
    this.renderTeacherSubmissionsTable(this.teacherSubmissionStatusFilter);
  },

  viewStudentFullHistory(studentPhone) {
    const cleanPhone = this.normPhone(studentPhone);
    const st = this.getStudentsList().find(s => this.normPhone(s.phone) === cleanPhone);
    const homeworkList = this.getHomeworkList();
    const studentSubs = this.getSubmissionsList().filter(s => this.normPhone(s.studentPhone) === cleanPhone);
    const gradedSubs = studentSubs.filter(s => s.status === 'graded' && Number(s.maxMarks) > 0);
    const totalObt = gradedSubs.reduce((a, s) => a + (Number(s.marksObtained) || 0), 0);
    const totalMax = gradedSubs.reduce((a, s) => a + (Number(s.maxMarks) || 0), 0);
    const avgPct = totalMax > 0 ? Math.round((totalObt / totalMax) * 100) + '%' : '-';

    const modal = document.getElementById('studentReportModal');
    const body = document.getElementById('studentReportModalBody');
    const title = document.getElementById('studentReportModalTitle');
    if (!modal || !body) return;

    if (title) title.textContent = `छात्र प्रगति रिपोर्ट — ${st ? st.name : cleanPhone}`;

    const rowsHtml = studentSubs.length === 0
      ? `<p style="text-align:center; color:#64748b; padding:18px;">इस छात्र ने अभी तक कोई गृहकार्य सबमिट नहीं किया है।</p>`
      : studentSubs.map(sub => `
          <div class="report-sub-row">
            <div style="flex:1; min-width:0;">
              <strong>${this.escapeHtml(sub.homeworkTitle || 'गृहकार्य')}</strong>
              <div style="font-size:0.76rem; color:#64748b;">
                ${new Date(sub.submittedAt).toLocaleString('hi-IN', { dateStyle: 'medium', timeStyle: 'short' })}
              </div>
              ${sub.teacherFeedback ? `<div style="font-size:0.8rem; color:#065f46; margin-top:4px;"><i class="fa-solid fa-comment-dots"></i> ${this.escapeHtml(sub.teacherFeedback)}</div>` : ''}
            </div>
            <div>
              ${sub.status === 'graded'
                ? `<span class="badge-hw-status graded">${sub.marksObtained}/${sub.maxMarks}</span>`
                : `<span class="badge-hw-status submitted">जांच बाकी</span>`}
            </div>
          </div>
        `).join('');

    body.innerHTML = `
      <div class="report-header-card">
        ${NavodayaApp.getAvatarHtml(st ? st.name : cleanPhone, cleanPhone, 54)}
        <div>
          <h4 style="margin-bottom:2px;">${this.escapeHtml(st ? st.name : 'छात्र')}</h4>
          <div style="font-size:0.84rem; color:#475569;">
            📞 ${this.escapeHtml(cleanPhone)} &bull; ${this.escapeHtml(st ? (st.batch || 'नवोदय बैच') : 'नवोदय बैच')}
          </div>
          <div style="font-size:0.78rem; color:#64748b;">अंतिम सक्रिय: ${this.escapeHtml(st ? (st.lastActive || '-') : '-')}</div>
        </div>
      </div>

      <div class="report-metrics-grid">
        <div class="report-metric"><span>कुल कार्य</span><strong>${homeworkList.length}</strong></div>
        <div class="report-metric"><span>सबमिट किए</span><strong>${studentSubs.length}</strong></div>
        <div class="report-metric"><span>जांचे गए</span><strong>${gradedSubs.length}</strong></div>
        <div class="report-metric"><span>औसत स्कोर</span><strong>${avgPct}</strong></div>
      </div>

      <h5 style="font-size:0.95rem; margin:16px 0 8px; color:var(--primary);">सबमिशन विवरण:</h5>
      <div class="report-subs-list">${rowsHtml}</div>
    `;

    modal.classList.add('active');
  },

  previewImageUrl(url, heading = 'फ़ोटो देखें') {
    const modal = document.getElementById('attachmentPreviewModal');
    const content = document.getElementById('attachmentPreviewContent');
    const title = document.getElementById('attachmentPreviewTitle');
    if (!modal || !content || !url) return;

    if (title) title.textContent = heading;
    content.innerHTML = `
      <div style="text-align:center;">
        <img src="${url}" style="max-width:100%; max-height:72vh; border-radius:10px; border:1px solid #e2e8f0;" alt="${this.escapeHtml(heading)}">
        <div style="margin-top:12px;">
          <a href="${url}" download="navodaya_photo.jpg" class="btn-primary" style="display:inline-flex; padding:8px 16px; font-size:0.86rem;">
            <i class="fa-solid fa-download"></i> फोटो डाउनलोड करें
          </a>
        </div>
      </div>
    `;
    modal.classList.add('active');
  },

  previewRawAttachment(hwId, kind = 'question') {
    if (kind === 'question') {
      const hw = this.getHomeworkList().find(h => h.id === hwId);
      if (hw && hw.questionPhoto) {
        this.previewImageUrl(hw.questionPhoto, `प्रश्न फोटो — ${hw.title}`);
      }
    }
  },

  previewAttachment(subId) {
    const sub = this.getSubmissionsList().find(s => s.id === subId);
    const url = this.getSubmissionFileUrl(sub);
    if (!url) return;

    if (this.isPdfDataUrl(url)) {
      const modal = document.getElementById('attachmentPreviewModal');
      const content = document.getElementById('attachmentPreviewContent');
      const title = document.getElementById('attachmentPreviewTitle');
      if (title) title.textContent = `${sub.studentName} — ${this.getSubmissionFileName(sub)}`;
      if (content) content.innerHTML = this.renderAttachmentDisplay(sub, 480);
      if (modal) modal.classList.add('active');
    } else {
      this.previewImageUrl(url, `${sub.studentName} — ${this.getSubmissionFileName(sub)}`);
    }
  },

  updateGlobalHomeworkBadges() {
    const homeworkList = this.getHomeworkList();
    const submissions = this.getSubmissionsList();
    document.querySelectorAll('.stat-count-homework').forEach(el => el.textContent = homeworkList.length);
    document.querySelectorAll('.stat-count-submissions').forEach(el => el.textContent = submissions.length);
  },

  escapeHtml(str) {
    if (window.NavodayaApp && window.NavodayaApp.escapeHtml) {
      return window.NavodayaApp.escapeHtml(str);
    }
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
};

window.NavodayaHomework = NavodayaHomework;
