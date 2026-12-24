/**
 * Navodaya Tuition Classes - Shared Backend Sync Client
 * Teacher: Shri Chander Prakash (श्री चंदर प्रकाश सर)
 *
 * Automatically connects to the local server API (/api/store, /api/sync, /api/students/login)
 * so ALL logged-in students and Teacher Chander Prakash share real-time accurate data
 * across browsers, tabs, and devices on the same network.
 *
 * Falls back gracefully to localStorage + BroadcastChannel when index.html
 * is opened directly via file:// without a server.
 */

const NavodayaAPI = {
  mode: 'checking', // 'server' | 'local' | 'checking'
  pollTimer: null,
  lastUpdatedAt: null,
  isSyncing: false,
  apiBase: '',

  keys: {
    students: 'navodaya_students_v1',
    teachers: 'navodaya_teachers_v1',
    notes: 'navodaya_notes_v1',
    chat: 'navodaya_chat_v1',
    adminPin: 'navodaya_admin_pin_v1',
    homework: 'navodaya_homework_v1',
    submissions: 'navodaya_submissions_v1',
    notices: 'navodaya_notices_v1'
  },

  canUseHttpApi() {
    return window.location.protocol === 'http:' || window.location.protocol === 'https:';
  },

  updateStatusBadge() {
    const badges = document.querySelectorAll('.sync-status-badge');
    badges.forEach(badge => {
      if (this.mode === 'server') {
        badge.className = 'sync-status-badge sync-online';
        badge.innerHTML = '<span class="sync-dot"></span> Live Server Sync';
        badge.title = 'सभी छात्र और शिक्षक चंदर प्रकाश सर का डेटा सर्वर पर लाइव सेव हो रहा है।';
      } else {
        badge.className = 'sync-status-badge sync-local';
        badge.innerHTML = '<span class="sync-dot"></span> Local Mode';
        badge.title = 'ब्राउज़र लोकल स्टोरेज सक्रिय। सभी डिवाइस में शेयर करने के लिए start.bat या start_server.ps1 चलाएं।';
      }
    });
  },

  getLocalSnapshot() {
    const safeRead = (k, fallback) => {
      try {
        const raw = localStorage.getItem(k);
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) {
        return fallback;
      }
    };
    return {
      students: safeRead(this.keys.students, []),
      homework: safeRead(this.keys.homework, []),
      submissions: safeRead(this.keys.submissions, []),
      notices: safeRead(this.keys.notices, []),
      notes: safeRead(this.keys.notes, []),
      chat: safeRead(this.keys.chat, []),
      teachers: safeRead(this.keys.teachers, []),
      adminPin: localStorage.getItem(this.keys.adminPin) || '1234'
    };
  },

  applyServerStore(store) {
    if (!store || typeof store !== 'object') return false;
    let changed = false;

    const arrayKeys = ['students', 'homework', 'submissions', 'notices', 'notes', 'chat', 'teachers'];
    arrayKeys.forEach(field => {
      if (Array.isArray(store[field])) {
        const incoming = JSON.stringify(store[field]);
        const current = localStorage.getItem(this.keys[field]);
        if (current !== incoming) {
          localStorage.setItem(this.keys[field], incoming);
          changed = true;
        }
      }
    });

    if (typeof store.adminPin === 'string' && store.adminPin.trim().length >= 4) {
      if (localStorage.getItem(this.keys.adminPin) !== store.adminPin) {
        localStorage.setItem(this.keys.adminPin, store.adminPin);
        changed = true;
      }
    }

    if (store.updatedAt) {
      this.lastUpdatedAt = store.updatedAt;
    }

    // Keep current logged-in student record fresh
    if (window.NavodayaApp && window.NavodayaApp.currentUser && Array.isArray(store.students)) {
      const fresh = store.students.find(
        s => String(s.phone).replace(/\D/g, '') === String(window.NavodayaApp.currentUser.phone).replace(/\D/g, '')
      );
      if (fresh) {
        window.NavodayaApp.currentUser = fresh;
        localStorage.setItem(window.NavodayaApp.storageKeys.userSession, JSON.stringify(fresh));
      }
    }

    return changed;
  },

  async init() {
    if (!this.canUseHttpApi()) {
      this.mode = 'local';
      this.updateStatusBadge();
      return false;
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);
      const res = await fetch('/api/store', { cache: 'no-store', signal: controller.signal });
      clearTimeout(timeoutId);

      if (!res.ok) throw new Error('API unavailable');
      const data = await res.json();

      this.mode = 'server';
      this.updateStatusBadge();

      // First run on fresh server: seed server with our initial local snapshot
      if (data && data.isEmpty) {
        await this.pushFullStore(this.getLocalSnapshot());
      } else if (data && data.store) {
        const changed = this.applyServerStore(data.store);
        if (changed) this.triggerUIRefresh();
      }

      this.startPolling();
      return true;
    } catch (e) {
      this.mode = 'local';
      this.updateStatusBadge();
      return false;
    }
  },

  startPolling() {
    if (this.pollTimer) clearInterval(this.pollTimer);
    this.pollTimer = setInterval(() => this.pullUpdates(), 5000);
  },

  async pullUpdates() {
    if (this.mode !== 'server' || this.isSyncing || document.hidden) return;
    try {
      const res = await fetch('/api/store', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.store) {
        if (data.store.updatedAt && data.store.updatedAt === this.lastUpdatedAt) {
          return;
        }
        const changed = this.applyServerStore(data.store);
        if (changed) {
          this.triggerUIRefresh();
        }
      }
    } catch (e) {
      // Quietly ignore transient network hiccups
    }
  },

  async pushFullStore(snapshot) {
    if (this.mode !== 'server') return false;
    try {
      this.isSyncing = true;
      const res = await fetch('/api/store', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(snapshot)
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.updatedAt) this.lastUpdatedAt = data.updatedAt;
        return true;
      }
    } catch (e) {
      // ignore
    } finally {
      this.isSyncing = false;
    }
    return false;
  },

  async pushField(field, value) {
    if (this.mode !== 'server') return false;
    try {
      this.isSyncing = true;
      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: field, value })
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.updatedAt) this.lastUpdatedAt = data.updatedAt;
        return true;
      }
    } catch (e) {
      // ignore
    } finally {
      this.isSyncing = false;
    }
    return false;
  },

  async atomicStudentLogin(payload) {
    if (this.mode !== 'server') return null;
    try {
      const res = await fetch('/api/students/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (data && data.store) {
        this.applyServerStore(data.store);
      }
      return data.student || null;
    } catch (e) {
      return null;
    }
  },

  triggerUIRefresh() {
    if (window.NavodayaApp) {
      window.NavodayaApp.updateLiveStats();
      window.NavodayaApp.renderStudentsList();
      window.NavodayaApp.updateUserGreeting();
    }
    if (window.NavodayaHomework) {
      window.NavodayaHomework.renderAllViews();
    }
    if (window.NavodayaNotes) {
      window.NavodayaNotes.renderNotes();
    }
    if (window.NavodayaChat) {
      window.NavodayaChat.renderMessages();
    }
    if (window.NavodayaAdmin && window.NavodayaAdmin.isUnlocked) {
      window.NavodayaAdmin.updateAdminMetrics();
    }
  }
};

window.NavodayaAPI = NavodayaAPI;
