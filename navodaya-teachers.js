/**
 * Navodaya Teachers' Tribute Wall ("हमारे पूज्य गुरुजन")
 * Honoring beloved Navodaya teachers, mentors, and principals with photo upload & pranam tributes.
 * Includes direct Clipboard Paste (Ctrl+V) from WhatsApp and Drag-and-Drop support!
 */

const NavodayaTeachers = {
  pendingPhotoDataUrl: null,

  init() {
    this.setupListeners();
    this.setupClipboardPasteAndDrop();
    this.renderTeachers();
  },

  setupListeners() {
    // Add Teacher Form
    const addForm = document.getElementById('addTeacherForm');
    if (addForm) {
      addForm.addEventListener('submit', (e) => this.handleAddTeacherSubmit(e));
    }

    // Photo input live preview
    const photoInput = document.getElementById('teacherPhotoInput');
    const photoPreview = document.getElementById('teacherPhotoPreview');
    if (photoInput && photoPreview) {
      photoInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (event) => {
            photoPreview.src = event.target.result;
            photoPreview.style.display = 'block';
            this.pendingPhotoDataUrl = event.target.result;
          };
          reader.readAsDataURL(file);
        }
      });
    }
  },

  // Setup Clipboard Paste (Ctrl + V) from WhatsApp and Drag & Drop
  setupClipboardPasteAndDrop() {
    // 1. Paste event (User copies picture in WhatsApp Desktop and presses Ctrl+V on website)
    window.addEventListener('paste', (e) => {
      const items = (e.clipboardData || e.originalEvent.clipboardData)?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
              this.applyUploadedPhoto(event.target.result, "WhatsApp से कॉपी की गई शिक्षक की तस्वीर सफलतापूर्वक लोड हो गई!");
            };
            reader.readAsDataURL(file);
            break;
          }
        }
      }
    });

    // 2. Drag & Drop support on window/modal
    window.addEventListener('dragover', (e) => e.preventDefault(), false);
    window.addEventListener('drop', (e) => {
      e.preventDefault();
      const files = e.dataTransfer?.files;
      if (files && files.length > 0 && files[0].type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (event) => {
          this.applyUploadedPhoto(event.target.result, "ड्रैग की गई शिक्षक की तस्वीर लोड हो गई!");
        };
        reader.readAsDataURL(files[0]);
      }
    }, false);
  },

  // Apply photo to modal preview
  applyUploadedPhoto(dataUrl, message) {
    this.pendingPhotoDataUrl = dataUrl;
    const modal = document.getElementById('addTeacherModal');
    const preview = document.getElementById('teacherPhotoPreview');
    const photoInput = document.getElementById('teacherPhotoInput');

    if (preview) {
      preview.src = dataUrl;
      preview.style.display = 'block';
    }

    if (photoInput) {
      photoInput.removeAttribute('required'); // photo already loaded via paste/drop
    }

    if (modal) {
      modal.classList.add('active');
    }

    NavodayaApp.showToast(message || 'शिक्षक की तस्वीर प्राप्त हुई!', 'success');
  },

  getTeachers() {
    try {
      const data = localStorage.getItem(NavodayaApp.storageKeys.teachers);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  },

  saveTeachers(teachers) {
    localStorage.setItem(NavodayaApp.storageKeys.teachers, JSON.stringify(teachers));
    NavodayaApp.updateLiveStats();
  },

  renderTeachers() {
    const container = document.getElementById('teachersGridContainer');
    if (!container) return;

    const teachers = this.getTeachers();

    if (teachers.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 40px; background: #fff; border-radius: 12px;">
          <i class="fa-solid fa-chalkboard-user" style="font-size: 2.5rem; color: #94a3b8; margin-bottom: 12px;"></i>
          <h4 style="color: #475569;">कोई शिक्षक प्रोफाइल नहीं मिली</h4>
          <p style="color: #94a3b8; font-size: 0.9rem;">ऊपर दिए गए बटन से अपने शिक्षक की तस्वीर और विवरण जोड़ें।</p>
        </div>
      `;
      return;
    }

    container.innerHTML = teachers.map(teacher => {
      const isParmarSir = teacher.id === 'TCH-000' || (teacher.name && teacher.name.toLowerCase().includes('chander prakash parmar'));

      return `
        <div class="teacher-card ${isParmarSir ? 'featured-buster-card' : ''}" id="teacher-${teacher.id}" style="${isParmarSir ? 'border: 2.5px solid #f59e0b; box-shadow: 0 10px 25px rgba(245, 158, 11, 0.25);' : ''}">
          <div class="teacher-photo-wrapper">
            <img src="${NavodayaApp.escapeHtml(teacher.photo)}" alt="${NavodayaApp.escapeHtml(teacher.name)}" class="teacher-photo" onerror="this.src='https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&auto=format&fit=crop&q=80'">
            <span class="teacher-badge-overlay" style="${isParmarSir ? 'background:rgba(217, 119, 6, 0.95); font-weight:800;' : ''}">
              <i class="fa-solid fa-award" style="color:var(--saffron);"></i> ${isParmarSir ? '🌟 नवोदय बस्टर (NAVODAYA BUSTER)' : NavodayaApp.escapeHtml(teacher.jnv)}
            </span>
          </div>

          <div class="teacher-content">
            ${isParmarSir ? `
              <div style="margin-bottom:8px;">
                <span style="background:linear-gradient(135deg, #f59e0b, #d97706); color:#fff; font-size:0.75rem; font-weight:800; padding:3px 10px; border-radius:12px; display:inline-flex; align-items:center; gap:5px;">
                  <i class="fa-solid fa-crown"></i> नवोदय बस्टर ट्यूशन क्लासेज (Navodaya Buster)
                </span>
              </div>
            ` : ''}

            <h3 class="teacher-name">${NavodayaApp.escapeHtml(teacher.name)}</h3>
            <div class="teacher-post" style="${isParmarSir ? 'color:#d97706; font-weight:700;' : ''}">${NavodayaApp.escapeHtml(teacher.post)}</div>
            <div class="teacher-jnv">
              <i class="fa-solid fa-school"></i> ${NavodayaApp.escapeHtml(teacher.jnv)} • ${NavodayaApp.escapeHtml(teacher.experience || 'Dedicated Guru')}
            </div>

            <div class="teacher-quote" style="${isParmarSir ? 'border-left-color:#d97706; background:#fffbeb; color:#78350f;' : ''}">
              "${NavodayaApp.escapeHtml(teacher.quote)}"
            </div>

            <div class="teacher-actions">
              <button class="btn-pranam" onclick="NavodayaTeachers.pranamTeacher('${teacher.id}')">
                🙏 चरण स्पर्श / प्रणाम
              </button>
              <span class="pranam-counter">
                <i class="fa-solid fa-heart" style="color:#ef4444;"></i> ${teacher.pranamCount || 0} प्रणाम
              </span>
            </div>

            ${isParmarSir ? `
              <div style="margin-top:12px; padding-top:10px; border-top:1px dashed #fde68a; display:flex; justify-content:space-between; align-items:center;">
                <span style="font-size:0.75rem; color:#92400e; font-weight:600;"><i class="fa-solid fa-book-open"></i> नवोदय बस्टर स्टडी पैक उपलब्ध</span>
                <button onclick="NavodayaTeachers.triggerPhotoUpdateForParmar()" style="background:#fef3c7; border:1px solid #fde68a; color:#92400e; font-size:0.75rem; font-weight:700; padding:4px 10px; border-radius:6px; cursor:pointer;">
                  <i class="fa-solid fa-camera"></i> फ़ोटो अपलोड करें
                </button>
              </div>
            ` : ''}
          </div>
        </div>
      `;
    }).join('');
  },

  // Pranam / Salute counter increment
  pranamTeacher(teacherId) {
    const teachers = this.getTeachers();
    const teacher = teachers.find(t => t.id === teacherId);
    if (teacher) {
      teacher.pranamCount = (teacher.pranamCount || 0) + 1;
      this.saveTeachers(teachers);
      this.renderTeachers();
      NavodayaApp.showToast(`गुरुदेव ${teacher.name} के चरणों में आपका प्रणाम समर्पित हुआ! 🙏💐`, 'success');
      
      if (window.NavodayaChat) {
        window.NavodayaChat.playChime(650, 850);
      }
    }
  },

  triggerPhotoUpdateForParmar() {
    const modal = document.getElementById('addTeacherModal');
    const nameInput = document.getElementById('teacherNameInput');
    const postInput = document.getElementById('teacherPostInput');
    const jnvInput = document.getElementById('teacherJnvInput');
    const expInput = document.getElementById('teacherExpInput');
    const quoteInput = document.getElementById('teacherQuoteInput');

    if (nameInput) nameInput.value = 'Shri Chander Prakash Parmar';
    if (postInput) postInput.value = 'Founder & Lead Mentor (Navodaya Buster Tuition Classes)';
    if (jnvInput) jnvInput.value = 'Navodaya Buster Mentorship Cell';
    if (expInput) expInput.value = 'Expert Mentor - Navodaya Buster & JNVST Specialist';
    if (quoteInput) quoteInput.value = 'नवोदय प्रवेश परीक्षा और बोर्ड परीक्षा में सफलता केवल सही रणनीति, निरंतर अभ्यास और अटूट आत्मविश्वास से मिलती है। नवोदय बस्टर के हर विद्यार्थी को नवोदय के शिखर तक पहुँचाना ही हमारा परम ध्येय है!';

    if (modal) modal.classList.add('active');
    NavodayaApp.showToast('चंदर प्रकाश परमार सर (Navodaya Buster) की तस्वीर चुनें या Ctrl+V से पेस्ट करें!', 'info');
  },

  // Handle uploading / adding a teacher's picture and details
  handleAddTeacherSubmit(e) {
    e.preventDefault();

    const name = document.getElementById('teacherNameInput').value.trim();
    const post = document.getElementById('teacherPostInput').value.trim();
    const jnv = document.getElementById('teacherJnvInput').value.trim();
    const experience = document.getElementById('teacherExpInput').value.trim();
    const quote = document.getElementById('teacherQuoteInput').value.trim();
    const photoInput = document.getElementById('teacherPhotoInput');
    const photoPreview = document.getElementById('teacherPhotoPreview');

    if (!name || !post) {
      NavodayaApp.showToast('कृपया शिक्षक का नाम और पद दर्ज करें', 'warning');
      return;
    }

    const saveTeacherRecord = (photoUrl) => {
      let teachers = this.getTeachers();
      const existingIndex = teachers.findIndex(t => t.id === 'TCH-000' || (t.name && t.name.toLowerCase().includes('chander prakash parmar')));

      if (name.toLowerCase().includes('chander prakash parmar') && existingIndex !== -1) {
        // Update existing Chander Prakash Parmar record in place!
        teachers[existingIndex].photo = photoUrl;
        teachers[existingIndex].post = post;
        teachers[existingIndex].jnv = jnv || 'Navodaya Buster Mentorship Cell';
        teachers[existingIndex].quote = quote;
        teachers[existingIndex].experience = experience;
        this.saveTeachers(teachers);
        NavodayaApp.showToast(`चंदर प्रकाश परमार सर (नवोदय बस्टर) की तस्वीर सफलतापूर्वक अपडेट हो गई! 🌟`, 'success');
      } else {
        // New teacher entry
        const newTeacher = {
          id: 'TCH-' + Date.now(),
          name,
          post,
          jnv: jnv || 'Jawahar Navodaya Vidyalaya',
          photo: photoUrl,
          quote: quote || 'गुरुर्ब्रह्मा गुरुर्विष्णुः गुरुर्देवो महेश्वरः। गुरुः साक्षात् परं ब्रह्म तस्मै श्रीगुरवे नमः॥',
          experience: experience || 'Respected Navodaya Faculty',
          pranamCount: 1
        };
        teachers.unshift(newTeacher);
        this.saveTeachers(teachers);
        NavodayaApp.showToast(`शिक्षक ${name} की तस्वीर और विवरण सफलतापूर्वक जोड़ा गया! 🙏`, 'success');
      }

      // Close modal
      const modal = document.getElementById('addTeacherModal');
      if (modal) modal.classList.remove('active');

      // Reset form & state
      e.target.reset();
      this.pendingPhotoDataUrl = null;
      if (photoPreview) {
        photoPreview.src = '';
        photoPreview.style.display = 'none';
      }

      this.renderTeachers();

      // Post in Chat in Teachers-Gratitude channel
      if (window.NavodayaChat) {
        const now = new Date();
        const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const autoMsg = {
          id: 'MSG-' + Date.now(),
          senderName: 'Guru Vandana Desk',
          house: 'aravali',
          isOfficial: true,
          role: 'Teacher Wall',
          avatar: photoUrl,
          text: `💐 हमारे आदरणीय शिक्षक **${name}** (${post}, ${jnv}) की प्रोफाइल और तस्वीर टीचर्स वॉल पर जोड़ी गई है! सभी छात्र चरण स्पर्श कर आशीर्वाद लें। 🙏`,
          channel: 'teachers',
          time: timeStr,
          likes: 12
        };
        const msgs = window.NavodayaChat.getMessages();
        msgs.push(autoMsg);
        window.NavodayaChat.saveMessages(msgs);
      }
    };

    // If file input has file
    if (photoInput && photoInput.files && photoInput.files[0]) {
      const file = photoInput.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        saveTeacherRecord(event.target.result);
      };
      reader.readAsDataURL(file);
    } else if (this.pendingPhotoDataUrl) {
      // Use pasted/dragged photo
      saveTeacherRecord(this.pendingPhotoDataUrl);
    } else {
      // Default respectful portrait
      const defaultPhoto = 'images/chander-prakash.jpg';
      saveTeacherRecord(defaultPhoto);
    }
  }
};

// Only auto-init when the Teachers Tribute Wall container exists on the page
document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('teachersGridContainer')) {
    NavodayaTeachers.init();
  }
});
