/**
 * Navodaya Tuition Classes - Doubt Chat (Text + Photo Doubt + Video Call)
 * Teacher: Shri Chander Prakash (श्री चंदर प्रकाश सर) | WhatsApp: 8239092704
 */

const NavodayaChat = {
  activeChannel: 'all',
  soundEnabled: true,
  pendingPhoto: null, // { dataUrl, fileName }
  initialized: false,

  init() {
    if (this.initialized) return;
    this.initialized = true;
    this.setupListeners();
    this.renderMessages();
    this.updateOnlineCount();
  },

  setupListeners() {
    document.querySelectorAll('.channel-item').forEach(item => {
      item.addEventListener('click', () => {
        document.querySelectorAll('.channel-item').forEach(i => i.classList.remove('active'));
        item.classList.add('active');
        this.activeChannel = item.getAttribute('data-channel');

        const titleEl = document.getElementById('chatCurrentChannelTitle');
        if (titleEl) {
          titleEl.textContent = item.querySelector('.channel-name').textContent.trim();
        }
        this.renderMessages();
      });
    });

    const sendBtn = document.getElementById('btnSendChatMessage');
    const inputField = document.getElementById('chatMessageInput');

    if (sendBtn && inputField) {
      sendBtn.addEventListener('click', () => this.sendMessage());
      inputField.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          this.sendMessage();
        }
      });
    }

    // Doubt Photo Uploads (Camera & Gallery)
    ['chatCameraInput', 'chatGalleryInput'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', (e) => this.handlePhotoSelect(e));
    });

    document.querySelectorAll('.quick-emojis .emoji-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const input = document.getElementById('chatMessageInput');
        if (input) {
          input.value += btn.textContent;
          input.focus();
        }
      });
    });
  },

  handlePhotoSelect(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    if (!file.type || !file.type.startsWith('image/')) {
      NavodayaApp.showToast('कृपया डाउट के लिए केवल फोटो (JPG/PNG) चुनें।', 'warning');
      return;
    }

    const done = (dataUrl) => {
      this.pendingPhoto = { dataUrl, fileName: file.name || 'doubt_photo.jpg' };
      const wrap = document.getElementById('chatPhotoPreviewBar');
      const img = document.getElementById('chatPhotoPreviewThumb');
      if (img) img.src = dataUrl;
      if (wrap) wrap.style.display = 'flex';
    };

    if (window.NavodayaHomework && window.NavodayaHomework.readAndCompressFile) {
      window.NavodayaHomework.readAndCompressFile(file, (res) => done(res.dataUrl));
    } else {
      const reader = new FileReader();
      reader.onload = (ev) => done(ev.target.result);
      reader.readAsDataURL(file);
    }
  },

  clearPendingPhoto() {
    this.pendingPhoto = null;
    ['chatCameraInput', 'chatGalleryInput'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    const wrap = document.getElementById('chatPhotoPreviewBar');
    if (wrap) wrap.style.display = 'none';
  },

  openVideoCallModal() {
    const modal = document.getElementById('videoCallModal');
    if (modal) modal.classList.add('active');
  },

  getMessages() {
    try {
      const data = localStorage.getItem(NavodayaApp.storageKeys.chat);
      const parsed = data ? JSON.parse(data) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  },

  saveMessages(messages) {
    localStorage.setItem(NavodayaApp.storageKeys.chat, JSON.stringify(messages));
    if (window.NavodayaAPI && window.NavodayaAPI.mode === 'server') {
      window.NavodayaAPI.pushField('chat', messages);
    }
    NavodayaApp.updateLiveStats();
  },

  updateOnlineCount() {
    const el = document.getElementById('chatOnlineCount');
    if (!el) return;
    const count = NavodayaApp.getStudents().length;
    el.textContent = `${count} पंजीकृत छात्र व शिक्षक`;
  },

  renderMessages() {
    const container = document.getElementById('chatMessagesContainer');
    if (!container) return;

    this.updateOnlineCount();
    let messages = this.getMessages();

    if (this.activeChannel !== 'all') {
      messages = messages.filter(m => m.channel === this.activeChannel || m.channel === 'all');
    }

    if (messages.length === 0) {
      container.innerHTML = `
        <div style="text-align:center; padding:50px 20px; color:#94a3b8;">
          <i class="fa-regular fa-comments" style="font-size:2.5rem; margin-bottom:12px;"></i>
          <p>इस कक्ष में अभी कोई संदेश नहीं है। अपना पहला प्रश्न या डाउट फोटो भेजें!</p>
        </div>
      `;
      return;
    }

    const currentUserName = NavodayaApp.currentUser ? NavodayaApp.currentUser.name : null;

    container.innerHTML = messages.map(msg => {
      const isTeacher = msg.isOfficial || (msg.role && msg.role.toLowerCase().includes('teacher'));
      const isMine = (window.NavodayaAdmin && window.NavodayaAdmin.isUnlocked && isTeacher)
        || (currentUserName && msg.senderName === currentUserName && !isTeacher);

      const photoHtml = msg.photo
        ? `<div class="chat-msg-photo-wrap">
             <img src="${msg.photo}" alt="Doubt Photo" class="chat-msg-photo" onclick="NavodayaChat.previewChatPhoto('${NavodayaApp.escapeHtml(msg.id)}')">
           </div>`
        : '';

      return `
        <div class="chat-message-bubble ${isMine ? 'my-message' : ''}" id="chat-msg-${NavodayaApp.escapeHtml(msg.id)}">
          ${isTeacher
            ? '<img src="images/chander-prakash.jpg" alt="श्री चंदर प्रकाश सर" class="teacher-chat-avatar">'
            : NavodayaApp.getAvatarHtml(msg.senderName, msg.senderName, 36, 'chat-avatar-initials')}
          <div class="message-card ${isTeacher ? 'official-msg' : ''}">
            <div class="message-header">
              <span class="sender-name">${NavodayaApp.escapeHtml(msg.senderName)}</span>
              ${isTeacher ? '<span style="background:var(--saffron); color:#0f172a; font-size:0.68rem; font-weight:800; padding:1px 7px; border-radius:4px;"><i class="fa-solid fa-chalkboard-user"></i> TEACHER</span>' : ''}
              <span class="message-time">${NavodayaApp.escapeHtml(msg.time || '')}</span>
            </div>
            ${photoHtml}
            ${msg.text ? `<div class="message-body" style="white-space:pre-wrap;">${NavodayaApp.escapeHtml(msg.text)}</div>` : ''}
            <div class="message-footer">
              <button class="like-btn" onclick="NavodayaChat.likeMessage('${NavodayaApp.escapeHtml(msg.id)}')">
                <i class="fa-solid fa-heart"></i> <span>${msg.likes || 0}</span>
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    this.scrollToBottom();
  },

  previewChatPhoto(msgId) {
    const msg = this.getMessages().find(m => m.id === msgId);
    if (!msg || !msg.photo) return;
    if (window.NavodayaHomework && window.NavodayaHomework.previewImageUrl) {
      window.NavodayaHomework.previewImageUrl(msg.photo, `डाउट फोटो — ${msg.senderName}`);
    }
  },

  scrollToBottom() {
    const container = document.getElementById('chatMessagesContainer');
    if (container) container.scrollTop = container.scrollHeight;
  },

  sendMessage() {
    const input = document.getElementById('chatMessageInput');
    const text = input ? input.value.trim() : '';
    const photo = this.pendingPhoto;

    if (!text && !photo) return;

    const isTeacherUnlocked = Boolean(window.NavodayaAdmin && window.NavodayaAdmin.isUnlocked);

    if (!NavodayaApp.currentUser && !isTeacherUnlocked) {
      NavodayaApp.showToast('संदेश या डाउट फोटो भेजने के लिए कृपया नाम व फोन नंबर से लॉगिन करें।', 'warning');
      NavodayaApp.promptStudentLogin();
      return;
    }

    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    const useTeacherIdentity = isTeacherUnlocked && !NavodayaApp.currentUser;
    const newMsg = {
      id: 'MSG-' + Date.now(),
      senderName: useTeacherIdentity ? 'श्री चंदर प्रकाश सर (Teacher)' : NavodayaApp.currentUser.name,
      house: useTeacherIdentity ? 'aravali' : (NavodayaApp.currentUser.house || 'aravali'),
      isOfficial: useTeacherIdentity,
      role: useTeacherIdentity ? 'Teacher' : 'Student',
      text,
      photo: photo ? photo.dataUrl : null,
      photoName: photo ? photo.fileName : null,
      channel: this.activeChannel,
      time: timeStr,
      likes: 0
    };

    const messages = this.getMessages();
    messages.push(newMsg);
    this.saveMessages(messages);

    if (input) input.value = '';
    this.clearPendingPhoto();
    this.playChime(600, 800);
    this.renderMessages();
  },

  likeMessage(msgId) {
    const messages = this.getMessages();
    const target = messages.find(m => m.id === msgId);
    if (target) {
      target.likes = (target.likes || 0) + 1;
      this.saveMessages(messages);
      this.renderMessages();
      this.playChime(750, 950);
    }
  },

  playChime(freq1 = 520, freq2 = 680) {
    if (!this.soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq1, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq2, audioCtx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.22);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.22);
    } catch (e) {
      // ignore if muted/blocked
    }
  }
};

window.NavodayaChat = NavodayaChat;
