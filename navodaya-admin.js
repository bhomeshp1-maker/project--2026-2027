/**
 * Navodaya Tuition Classes - Teacher Control Panel
 * Teacher: Shri Chander Prakash (श्री चंदर प्रकाश सर) | WhatsApp: 8239092704
 * Strict PIN protection (only visible after teacher enters PIN), Change PIN with
 * Current/New/Confirm verification, student search, CSV export (UTF-8 Excel safe).
 */

const NavodayaAdmin = {
  isUnlocked: false,
  initialized: false,

  init() {
    if (this.initialized) return;
    this.initialized = true;
    this.setupListeners();
  },

  setupListeners() {
    const pinForm = document.getElementById('adminPinLoginForm');
    if (pinForm) {
      pinForm.addEventListener('submit', (e) => this.handlePinSubmit(e));
    }

    const exportBtn = document.getElementById('btnExportStudentsCsv');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => this.exportStudentsToCsv());
    }

    const changePinForm = document.getElementById('adminChangePinForm');
    if (changePinForm) {
      changePinForm.addEventListener('submit', (e) => this.handleChangePin(e));
    }

    const searchAdmin = document.getElementById('adminStudentSearch');
    if (searchAdmin) {
      searchAdmin.addEventListener('input', (e) => {
        const q = e.target.value.toLowerCase().trim();
        if (window.NavodayaHomework) {
          window.NavodayaHomework.renderTeacherStudentsList(q);
        }
      });
    }
  },

  getSavedPin() {
    return (localStorage.getItem(NavodayaApp.storageKeys.adminPin) || '1234').trim();
  },

  checkAccessAndRender() {
    const lockScreen = document.getElementById('adminLockScreen');
    const dashboard = document.getElementById('adminDashboardContent');

    if (!this.isUnlocked) {
      if (lockScreen) lockScreen.style.display = 'block';
      if (dashboard) dashboard.style.display = 'none';
    } else {
      if (lockScreen) lockScreen.style.display = 'none';
      if (dashboard) dashboard.style.display = 'block';
      this.refreshDashboard();
    }
  },

  handlePinSubmit(e) {
    e.preventDefault();
    const pinInput = document.getElementById('adminPinInput');
    const errEl = document.getElementById('adminPinError');
    if (errEl) errEl.textContent = '';

    const entered = pinInput ? pinInput.value.trim() : '';
    const currentPin = this.getSavedPin();

    if (entered && entered === currentPin) {
      this.isUnlocked = true;
      if (pinInput) pinInput.value = '';
      NavodayaApp.showToast('शिक्षक पोर्टल अनलॉक हो गया! स्वागत है चंदर प्रकाश सर।', 'success');
      this.checkAccessAndRender();
      if (window.NavodayaChat) window.NavodayaChat.renderMessages();
    } else {
      const msg = 'गलत पिन! केवल शिक्षक श्री चंदर प्रकाश सर ही सही पिन से पोर्टल खोल सकते हैं।';
      if (errEl) errEl.textContent = msg;
      NavodayaApp.showToast(msg, 'error');
      if (pinInput) {
        pinInput.value = '';
        pinInput.focus();
      }
    }
  },

  lockPanel() {
    this.isUnlocked = false;
    NavodayaApp.showToast('शिक्षक पोर्टल सुरक्षित रूप से लॉक हो गया।', 'info');
    this.checkAccessAndRender();
    if (window.NavodayaChat) window.NavodayaChat.renderMessages();
  },

  refreshDashboard() {
    this.updateAdminMetrics();
    if (window.NavodayaHomework) {
      window.NavodayaHomework.renderAllViews();
    }
  },

  updateAdminMetrics() {
    const safeLen = (key) => {
      try {
        const arr = JSON.parse(localStorage.getItem(key) || '[]');
        return Array.isArray(arr) ? arr.length : 0;
      } catch (e) {
        return 0;
      }
    };

    document.querySelectorAll('.admin-metric-students').forEach(el => el.textContent = safeLen(NavodayaApp.storageKeys.students));
    document.querySelectorAll('.admin-metric-notes').forEach(el => el.textContent = safeLen(NavodayaApp.storageKeys.notes));
    document.querySelectorAll('.admin-metric-chat').forEach(el => el.textContent = safeLen(NavodayaApp.storageKeys.chat));
    document.querySelectorAll('.stat-count-homework').forEach(el => el.textContent = safeLen(NavodayaApp.storageKeys.homework));
    document.querySelectorAll('.stat-count-submissions').forEach(el => el.textContent = safeLen(NavodayaApp.storageKeys.submissions));
  },

  exportStudentsToCsv() {
    const students = NavodayaApp.getStudents();
    if (students.length === 0) {
      NavodayaApp.showToast('एक्सपोर्ट करने के लिए कोई छात्र डेटा नहीं है।', 'warning');
      return;
    }

    const homeworkList = window.NavodayaHomework ? window.NavodayaHomework.getHomeworkList() : [];
    const submissions = window.NavodayaHomework ? window.NavodayaHomework.getSubmissionsList() : [];

    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    let csv = '\uFEFFID,Student Name,Phone Number,Batch,Total Homework Assigned,Submitted,Graded,Average Score %,Last Active,Joined Date\n';

    students.forEach(s => {
      const phone = NavodayaApp.normalizePhone(s.phone);
      const mySubs = submissions.filter(sub => NavodayaApp.normalizePhone(sub.studentPhone) === phone);
      const graded = mySubs.filter(sub => sub.status === 'graded' && Number(sub.maxMarks) > 0);
      const totalObt = graded.reduce((acc, sub) => acc + (Number(sub.marksObtained) || 0), 0);
      const totalMax = graded.reduce((acc, sub) => acc + (Number(sub.maxMarks) || 0), 0);
      const avgPct = totalMax > 0 ? Math.round((totalObt / totalMax) * 100) + '%' : '-';

      csv += [
        esc(s.id || ''),
        esc(s.name || ''),
        esc(phone),
        esc(s.batch || ''),
        esc(homeworkList.length),
        esc(mySubs.length),
        esc(graded.length),
        esc(avgPct),
        esc(s.lastActive || ''),
        esc(s.joinedAt ? new Date(s.joinedAt).toLocaleDateString('en-IN') : '')
      ].join(',') + '\n';
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Navodaya_Students_ChanderPrakashSir_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    NavodayaApp.showToast('सभी छात्रों की संपूर्ण CSV रिपोर्ट डाउनलोड हो गई!', 'success');
  },

  handleChangePin(e) {
    e.preventDefault();
    const curEl = document.getElementById('adminCurrentPinInput');
    const newEl = document.getElementById('adminNewPinInput');
    const confirmEl = document.getElementById('adminConfirmPinInput');
    const errEl = document.getElementById('adminChangePinError');
    if (errEl) errEl.textContent = '';

    const currentSaved = this.getSavedPin();
    const enteredCur = curEl ? curEl.value.trim() : '';
    const newPin = newEl ? newEl.value.trim() : '';
    const confirmPin = confirmEl ? confirmEl.value.trim() : '';

    if (curEl && enteredCur !== currentSaved) {
      const msg = 'वर्तमान पिन गलत है!';
      if (errEl) errEl.textContent = msg;
      NavodayaApp.showToast(msg, 'error');
      return;
    }

    if (!/^[0-9A-Za-z]{4,12}$/.test(newPin)) {
      const msg = 'नया पिन कम से कम 4 अंकों/अक्षरों का होना चाहिए।';
      if (errEl) errEl.textContent = msg;
      NavodayaApp.showToast(msg, 'warning');
      return;
    }

    if (confirmEl && newPin !== confirmPin) {
      const msg = 'नया पिन और पुष्टि पिन मेल नहीं खा रहे हैं!';
      if (errEl) errEl.textContent = msg;
      NavodayaApp.showToast(msg, 'warning');
      return;
    }

    localStorage.setItem(NavodayaApp.storageKeys.adminPin, newPin);
    if (window.NavodayaAPI && window.NavodayaAPI.mode === 'server') {
      window.NavodayaAPI.pushField('adminPin', newPin);
    }
    NavodayaApp.showToast('शिक्षक पिन सफलतापूर्वक बदल दिया गया! अब केवल नया पिन ही मान्य होगा।', 'success');
    e.target.reset();
  }
};

window.NavodayaAdmin = NavodayaAdmin;
