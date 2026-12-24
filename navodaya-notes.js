/**
 * Navodaya Notes & PDF Study Hub
 * Manages study material repository, PDF viewing, and study material uploads
 */

const NavodayaNotes = {
  currentFilter: 'all',
  currentSearch: '',

  initialized: false,

  init() {
    if (this.initialized) return;
    this.initialized = true;
    this.setupListeners();
    this.renderNotes();
  },

  setupListeners() {
    // Subject filter pills
    document.querySelectorAll('.note-filter-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        document.querySelectorAll('.note-filter-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        this.currentFilter = pill.getAttribute('data-filter');
        this.renderNotes();
      });
    });

    // Notes Search
    const searchInput = document.getElementById('notesSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.currentSearch = e.target.value.toLowerCase().trim();
        this.renderNotes();
      });
    }

    // Add Note Form submit
    const addNoteForm = document.getElementById('addNoteUploadForm');
    if (addNoteForm) {
      addNoteForm.addEventListener('submit', (e) => this.handleAddNoteSubmit(e));
    }

    // File input handler for PDF/document
    const fileInput = document.getElementById('noteFileInput');
    const fileLabel = document.getElementById('noteFileLabel');
    if (fileInput && fileLabel) {
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
          fileLabel.innerHTML = `<i class="fa-solid fa-file-pdf" style="color:#ef4444;"></i> ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`;
        }
      });
    }
  },

  getNotes() {
    try {
      const data = localStorage.getItem(NavodayaApp.storageKeys.notes);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  },

  saveNotes(notes) {
    localStorage.setItem(NavodayaApp.storageKeys.notes, JSON.stringify(notes));
    if (window.NavodayaAPI && window.NavodayaAPI.mode === 'server') {
      window.NavodayaAPI.pushField('notes', notes);
    }
    NavodayaApp.updateLiveStats();
  },

  renderNotes() {
    const container = document.getElementById('notesGridContainer');
    if (!container) return;

    let notes = this.getNotes();

    // Subject/Category Filter
    if (this.currentFilter !== 'all') {
      notes = notes.filter(n => {
        return (n.subject && n.subject.toLowerCase().includes(this.currentFilter.toLowerCase())) ||
               (n.category && n.category.toLowerCase().includes(this.currentFilter.toLowerCase())) ||
               (n.classLevel && n.classLevel.toLowerCase().includes(this.currentFilter.toLowerCase()));
      });
    }

    // Search Query
    if (this.currentSearch) {
      notes = notes.filter(n => 
        (n.title && n.title.toLowerCase().includes(this.currentSearch)) ||
        (n.subject && n.subject.toLowerCase().includes(this.currentSearch)) ||
        (n.description && n.description.toLowerCase().includes(this.currentSearch))
      );
    }

    if (notes.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 40px; background: #fff; border-radius: 12px;">
          <i class="fa-solid fa-book-open" style="font-size: 2.5rem; color: #94a3b8; margin-bottom: 12px;"></i>
          <h4 style="color: #475569;">कोई नोट्स नहीं मिले (No notes found)</h4>
          <p style="color: #94a3b8; font-size: 0.9rem;">नया अध्ययन सामग्री जोड़ें या फ़िल्टर बदलें।</p>
        </div>
      `;
      return;
    }

    container.innerHTML = notes.map(note => {
      return `
        <div class="note-card" id="note-${note.id}">
          <div class="note-card-top">
            <div class="pdf-icon-badge">
              <i class="fa-solid fa-file-pdf"></i>
            </div>
            <span class="note-category-tag">${NavodayaApp.escapeHtml(note.classLevel)} • ${NavodayaApp.escapeHtml(note.subject)}</span>
          </div>

          <h4>${NavodayaApp.escapeHtml(note.title)}</h4>
          <p>${NavodayaApp.escapeHtml(note.description)}</p>

          <div class="note-meta-row">
            <span><i class="fa-solid fa-user-pen"></i> ${NavodayaApp.escapeHtml(note.uploader || 'Navodaya Faculty')}</span>
            <span><i class="fa-solid fa-file-lines"></i> ${note.pages || 25} पृष्ठ (${note.fileSize || '2 MB'})</span>
          </div>

          <div class="note-actions">
            <button class="btn-read-note" onclick="NavodayaNotes.viewNoteModal('${note.id}')">
              <i class="fa-solid fa-eye"></i> पढ़ें (Read)
            </button>
            <button class="btn-download-note" onclick="NavodayaNotes.downloadNoteFile('${note.id}')">
              <i class="fa-solid fa-cloud-arrow-down"></i> डाउनलोड (${note.downloadCount || 0})
            </button>
          </div>
        </div>
      `;
    }).join('');
  },

  // View formatted note content in modal
  viewNoteModal(noteId) {
    const note = this.getNotes().find(n => n.id === noteId);
    if (!note) return;

    const modal = document.getElementById('noteReaderModal');
    const titleEl = document.getElementById('noteReaderTitle');
    const contentEl = document.getElementById('noteReaderBody');
    const downloadBtn = document.getElementById('btnReaderDownload');

    if (!modal || !titleEl || !contentEl) return;

    titleEl.textContent = note.title;
    contentEl.innerHTML = `
      <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:20px; margin-bottom:20px;">
        <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:10px; font-size:0.85rem; color:#475569; margin-bottom:12px; border-bottom:1px solid #cbd5e1; padding-bottom:8px;">
          <span><strong>विषय (Subject):</strong> ${NavodayaApp.escapeHtml(note.subject)}</span>
          <span><strong>कक्षा (Class):</strong> ${NavodayaApp.escapeHtml(note.classLevel)}</span>
          <span><strong>संकलनकर्ता:</strong> ${NavodayaApp.escapeHtml(note.uploader || 'Navodaya Faculty')}</span>
        </div>
        <p style="font-size:0.92rem; color:#334155;">${NavodayaApp.escapeHtml(note.description)}</p>
      </div>

      <div style="background:#ffffff; border:1.5px solid #cbd5e1; border-radius:8px; padding:24px; font-family:'Courier New', monospace; font-size:0.92rem; white-space:pre-wrap; line-height:1.6; color:#0f172a; max-height:450px; overflow-y:auto; box-shadow:inset 0 2px 4px rgba(0,0,0,0.04);">
${NavodayaApp.escapeHtml(note.contentPreview || 'Navodaya Vidyalaya Samiti Official Study Material.\nDetailed notes available for free download.')}
      </div>
    `;

    if (downloadBtn) {
      downloadBtn.onclick = () => this.downloadNoteFile(note.id);
    }

    modal.classList.add('active');
  },

  // Download Note as text / printable file
  downloadNoteFile(noteId) {
    const notes = this.getNotes();
    const note = notes.find(n => n.id === noteId);
    if (!note) return;

    // Increment download counter
    note.downloadCount = (note.downloadCount || 0) + 1;
    this.saveNotes(notes);
    this.renderNotes();

    const fileContent = `=====================================================
JAWAHAR NAVODAYA VIDYALAYA (नवोदय परिवार)
Title: ${note.title}
Subject: ${note.subject} | Class: ${note.classLevel}
Faculty: ${note.uploader || 'NVS Mentors'}
Date: ${note.date || 'October 2026'}
=====================================================

DESCRIPTION:
${note.description}

CONTENT / FORMULAS / REVISION SUMMARY:
-----------------------------------------------------
${note.contentPreview || 'Download complete syllabus booklet from Navodaya Connect Portal.'}

-----------------------------------------------------
"एक बार नवोदय, सदा नवोदय - Once a Navodayan, Always a Navodayan"
Website: Navodaya Student & Alumni Connect Portal
`;

    const blob = new Blob([fileContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${note.title.replace(/[^a-zA-Z0-9]/g, '_')}_NavodayaNotes.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    NavodayaApp.showToast(`नोट्स डाउनलोड शुरू हुआ: ${note.title}`, 'success');
  },

  // Handle uploading / adding a new note
  handleAddNoteSubmit(e) {
    e.preventDefault();

    const title = document.getElementById('newNoteTitle').value.trim();
    const subject = document.getElementById('newNoteSubject').value.trim();
    const classLevel = document.getElementById('newNoteClass').value.trim();
    const description = document.getElementById('newNoteDesc').value.trim();
    const uploader = (document.getElementById('newNoteUploader')?.value || '').trim() || 'श्री चंदर प्रकाश सर';
    const contentText = (document.getElementById('newNoteContent')?.value || '').trim();
    const fileInput = document.getElementById('noteFileInput');

    if (!title || !subject) {
      NavodayaApp.showToast('कृपया शीर्षक और विषय भरें', 'warning');
      return;
    }

    const saveNewNote = (previewContent = '') => {
      const newNote = {
        id: 'NOTE-' + Date.now(),
        title,
        subject,
        classLevel: classLevel || 'General',
        category: 'Study Material',
        fileSize: '1.8 MB',
        fileType: 'PDF',
        description: description || 'Study and revision notes for Navodaya students.',
        pages: 30,
        downloadCount: 1,
        uploader,
        date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
        contentPreview: previewContent || contentText || `NAVODAYA STUDY MATERIAL: ${title}\nSubject: ${subject}\n\nKey Concepts & Highlights compiled for students.`
      };

      const notes = this.getNotes();
      notes.unshift(newNote);
      this.saveNotes(notes);

      // Close modal
      const modal = document.getElementById('addNoteModal');
      if (modal) modal.classList.remove('active');

      // Reset form
      e.target.reset();
      const fileLabel = document.getElementById('noteFileLabel');
      if (fileLabel) fileLabel.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> PDF फ़ाइल चुनें या यहाँ ड्रैग करें';

      NavodayaApp.showToast(`नया नोट्स सफलतापूर्वक जोड़ा गया: ${title}`, 'success');
      this.renderNotes();

      // Broadcast notification in chat
      if (window.NavodayaChat) {
        const now = new Date();
        const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const autoMsg = {
          id: 'MSG-' + Date.now(),
          senderName: 'Study Desk (Notice)',
          house: 'nilgiri',
          isOfficial: true,
          role: 'Study Material',
          avatar: 'images/chander-prakash.jpg',
          text: `📚 नया अध्ययन सामग्री उपलब्ध है: **"${title}"** (${subject} - ${classLevel})। सभी छात्र नोट्स सेक्शन से मुफ्त डाउनलोड कर सकते हैं!`,
          channel: 'study',
          time: timeStr,
          likes: 8
        };
        const msgs = window.NavodayaChat.getMessages();
        msgs.push(autoMsg);
        window.NavodayaChat.saveMessages(msgs);
      }
    };

    if (fileInput && fileInput.files && fileInput.files[0]) {
      const file = fileInput.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        const fileContent = event.target.result;
        saveNewNote(`[ATTACHED FILE: ${file.name} - ${(file.size / 1024).toFixed(1)} KB]\n\n` + (contentText || description));
      };
      reader.readAsText(file.slice(0, 5000)); // preview slice
    } else {
      saveNewNote();
    }
  }
};

window.NavodayaNotes = NavodayaNotes;
