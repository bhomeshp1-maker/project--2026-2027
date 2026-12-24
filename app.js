/**
 * BeSecure Main Application Controller
 * Spotify-inspired UI/UX, Navigation Router, Real-Time Search & Event Orchestration
 */

const App = (() => {
  let currentView = 'dashboard';
  let activeSecretId = null;

  function init() {
    // Initialize subsystem modules
    CryptoEngine.getRandomBytes(4); // warm up CSPRNG
    Vault.init();
    AntiExfiltration.init();
    PasswordLab.init();

    setupNavigation();
    setupCreateSecretForm();
    setupReceiverForm();
    setupGlobalSearch();
    setupThemeSwitch();
    setupLiveTicker();

    // Check URL hash for direct links (e.g., #view/sec_123)
    handleHashRouting();
    window.addEventListener('hashchange', handleHashRouting);
  }

  /**
   * Router and Tab Navigation
   */
  function setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item[data-target]');
    navItems.forEach(item => {
      item.addEventListener('click', () => {
        const targetView = item.getAttribute('data-target');
        switchView(targetView);
      });
    });

    const createBtnTop = document.getElementById('topbarCreateBtn');
    if (createBtnTop) {
      createBtnTop.addEventListener('click', () => switchView('create'));
    }
  }

  function switchView(viewName) {
    currentView = viewName;

    // Update Sidebar Navigation active status
    document.querySelectorAll('.nav-item').forEach(item => {
      if (item.getAttribute('data-target') === viewName) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    // Update Page View Sections
    document.querySelectorAll('.view-section').forEach(sec => {
      sec.classList.remove('active');
    });

    const targetSection = document.getElementById(`${viewName}Section`);
    if (targetSection) {
      targetSection.classList.add('active');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Refresh watermark if entering receiver view
    if (viewName === 'receiver') {
      AntiExfiltration.setupWatermark();
    }
  }

  /**
   * Handles Hash routing for secret viewing e.g. #view/sec_abcdef
   */
  function handleHashRouting() {
    const hash = window.location.hash;
    if (hash.startsWith('#view/')) {
      const secretId = hash.replace('#view/', '').trim();
      loadReceiverView(secretId);
    } else if (hash === '#create') {
      switchView('create');
    } else if (hash === '#password-lab') {
      switchView('password-lab');
    } else if (hash === '#comparison') {
      switchView('comparison');
    } else if (hash === '#team') {
      switchView('team');
    } else if (hash === '#dashboard' || hash === '') {
      switchView('dashboard');
    }
  }

  /**
   * Create Secret Form Logic
   */
  function setupCreateSecretForm() {
    const form = document.getElementById('createSecretForm');
    const stepperMinus = document.getElementById('stepperMinus');
    const stepperPlus = document.getElementById('stepperPlus');
    const viewsInput = document.getElementById('secretMaxViewsInput');

    if (stepperMinus && viewsInput) {
      stepperMinus.addEventListener('click', () => {
        let val = parseInt(viewsInput.value, 10) || 1;
        if (val > 1) viewsInput.value = val - 1;
      });
    }

    if (stepperPlus && viewsInput) {
      stepperPlus.addEventListener('click', () => {
        let val = parseInt(viewsInput.value, 10) || 1;
        viewsInput.value = val + 1;
      });
    }

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const text = document.getElementById('secretPayloadText').value;
        const passphrase = document.getElementById('secretPassphrase').value;
        const maxViews = viewsInput.value;
        const expiryValue = document.getElementById('expiryDurationInput').value;
        const expiryUnit = document.getElementById('expiryUnitSelect').value;

        try {
          const result = await Vault.createSecret({
            text,
            passphrase,
            maxViews,
            expiryValue,
            expiryUnit
          });

          // Show generated link box with running tick animation
          displaySecretResult(result);
          showToast('Zero-knowledge encrypted secret created successfully!', 'success');
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    }

    // Copy Generated Link Button
    const copyLinkBtn = document.getElementById('copyGeneratedLinkBtn');
    if (copyLinkBtn) {
      copyLinkBtn.addEventListener('click', () => {
        const linkInput = document.getElementById('generatedLinkInput');
        if (linkInput) {
          navigator.clipboard.writeText(linkInput.value).then(() => {
            showToast('Secure link copied to clipboard!', 'success');
          });
        }
      });
    }

    // Test in Receiver View Button
    const testLinkBtn = document.getElementById('testInReceiverBtn');
    if (testLinkBtn) {
      testLinkBtn.addEventListener('click', () => {
        if (activeSecretId) {
          window.location.hash = `#view/${activeSecretId}`;
        }
      });
    }
  }

  function displaySecretResult(result) {
    activeSecretId = result.secretId;
    const resultBox = document.getElementById('secretResultBox');
    const linkInput = document.getElementById('generatedLinkInput');
    const tickSlot = document.getElementById('linkSuccessTickSlot');

    if (linkInput) linkInput.value = result.shareUrl;

    // Running tick animation
    if (tickSlot) {
      tickSlot.innerHTML = `
        <div class="running-tick-wrapper" style="width:32px; height:32px;">
          <div class="running-tick-pulse"></div>
          <svg class="running-tick-svg" viewBox="0 0 52 52">
            <circle class="running-tick-circle" cx="26" cy="26" r="23"/>
            <path class="running-tick-check" d="M14 27l7 8 16-18"/>
          </svg>
        </div>
      `;
    }

    if (resultBox) {
      resultBox.classList.add('active');
      resultBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  /**
   * Receiver Secret View Logic
   */
  function loadReceiverView(secretId) {
    activeSecretId = secretId;
    switchView('receiver');

    const burntCard = document.getElementById('burntScreenCard');
    const gateView = document.getElementById('receiverGateView');
    const revealedBox = document.getElementById('revealedSecretContent');
    const passwordInputGroup = document.getElementById('receiverPassGroup');

    // Reset view states
    if (burntCard) burntCard.classList.remove('active');
    BurnEffect.stop();

    const meta = Vault.getSecretMetadata(secretId);

    if (meta.status === 'NOT_FOUND') {
      BurnEffect.triggerIncinerationSequence('SECRET NOT FOUND. The payload has either expired or never existed.');
      return;
    }

    if (meta.status === 'BURNT') {
      BurnEffect.triggerIncinerationSequence(meta.reason || 'This secret has already been incinerated.');
      return;
    }

    // Active secret found
    if (meta.hasPassword) {
      if (gateView) gateView.style.display = 'flex';
      if (revealedBox) revealedBox.classList.remove('active');
      if (passwordInputGroup) passwordInputGroup.style.display = 'block';

      const passInput = document.getElementById('receiverPassInput');
      if (passInput) {
        passInput.value = '';
        passInput.focus();
      }
    } else {
      // No passphrase required: unlock directly
      unlockAndDisplaySecret(secretId, '');
    }
  }

  function setupReceiverForm() {
    const unlockBtn = document.getElementById('receiverUnlockBtn');
    const passInput = document.getElementById('receiverPassInput');

    const handleUnlock = async () => {
      if (!activeSecretId) return;
      const pass = passInput ? passInput.value : '';
      await unlockAndDisplaySecret(activeSecretId, pass);
    };

    if (unlockBtn) unlockBtn.addEventListener('click', handleUnlock);
    if (passInput) {
      passInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') handleUnlock();
      });
    }
  }

  async function unlockAndDisplaySecret(secretId, passphrase) {
    const result = await Vault.unlockSecret(secretId, passphrase);

    if (!result.success) {
      if (result.status === 'BURNT_IMMEDIATELY') {
        // Wrong password on 1st attempt -> INSTANT BURN ANIMATION!
        BurnEffect.triggerIncinerationSequence(result.reason);
        showToast('INTRUSION DEFENSE: Wrong passphrase! Secret incinerated immediately.', 'error');
      } else {
        BurnEffect.triggerIncinerationSequence(result.reason || 'Secret destroyed.');
      }
      return;
    }

    // Success! Show decrypted secret
    const gateView = document.getElementById('receiverGateView');
    const revealedBox = document.getElementById('revealedSecretContent');
    const secretTextEl = document.getElementById('secretPlaintextDisplay');
    const viewsBadge = document.getElementById('revealedRemainingViews');

    if (gateView) gateView.style.display = 'none';
    if (revealedBox) revealedBox.classList.add('active');
    if (secretTextEl) secretTextEl.innerText = result.plaintext;

    if (viewsBadge) {
      if (result.isFinalView) {
        viewsBadge.innerHTML = '<span style="color:var(--accent-danger); font-weight:700;"><i class="fa-solid fa-fire"></i> FINAL VIEW - Burnt upon closing</span>';
      } else {
        viewsBadge.innerHTML = `<i class="fa-solid fa-eye"></i> ${result.viewsRemaining} view(s) remaining`;
      }
    }

    showToast('Secret decrypted via AES-256-GCM', 'success');
  }

  /**
   * Top Global Search Bar with Live Instant Dropdown
   */
  function setupGlobalSearch() {
    const searchInput = document.getElementById('globalSearchInput');
    const searchDropdown = document.getElementById('searchDropdown');

    const searchableItems = [
      { title: 'Create Ephemeral Secret', desc: 'Zero-knowledge AES-256-GCM encrypted payload', target: 'create', icon: 'fa-lock' },
      { title: 'Password Security Lab', desc: 'Entropy analysis & time-to-crack quantum simulator', target: 'password-lab', icon: 'fa-shield-halved' },
      { title: 'System Security Metrics', desc: 'Live operational telemetry & incinerator counter', target: 'dashboard', icon: 'fa-chart-pie' },
      { title: 'Solution Comparison', desc: 'BeSecure vs Bitwarden, Privnote, 1Password & Pastebin', target: 'comparison', icon: 'fa-scale-balanced' },
      { title: 'Team Sentinel & Contributions', desc: 'Aryan Sharma, Lavyansh Gupta, Hitesh Gupta, Bhoma Ram', target: 'team', icon: 'fa-users' },
      { title: 'Anti-Exfiltration Shield', desc: 'Screen capture, screenshot & clipboard defenses', target: 'dashboard', icon: 'fa-ban' }
    ];

    if (!searchInput || !searchDropdown) return;

    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim().toLowerCase();
      if (q.length === 0) {
        searchDropdown.classList.remove('active');
        searchDropdown.innerHTML = '';
        return;
      }

      const matches = searchableItems.filter(item =>
        item.title.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q)
      );

      if (matches.length > 0) {
        searchDropdown.innerHTML = matches.map(m => `
          <div class="search-result-item" onclick="App.navigateTo('${m.target}')">
            <div class="search-res-icon"><i class="fa-solid ${m.icon}"></i></div>
            <div class="search-res-text">
              <h4>${m.title}</h4>
              <p>${m.desc}</p>
            </div>
          </div>
        `).join('');
        searchDropdown.classList.add('active');
      } else {
        searchDropdown.innerHTML = `
          <div style="padding:16px; text-align:center; color:var(--text-muted); font-size:12px;">
            No features found matching "${q}"
          </div>
        `;
        searchDropdown.classList.add('active');
      }
    });

    document.addEventListener('click', (e) => {
      if (!searchInput.contains(e.target) && !searchDropdown.contains(e.target)) {
        searchDropdown.classList.remove('active');
      }
    });
  }

  /**
   * Theme Switcher
   */
  function setupThemeSwitch() {
    const themeButtons = document.querySelectorAll('.theme-btn');
    themeButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        themeButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const theme = btn.getAttribute('data-theme-val');
        if (theme === 'default') {
          document.documentElement.removeAttribute('data-theme');
        } else {
          document.documentElement.setAttribute('data-theme', theme);
        }
        showToast(`Theme switched: ${btn.innerText.trim()}`, 'success');
      });
    });
  }

  /**
   * Live Ticker simulation for latency, network pulse
   */
  function setupLiveTicker() {
    const pingEl = document.getElementById('livePingMetric');
    setInterval(() => {
      if (pingEl) {
        const ping = 14 + Math.floor(Math.random() * 8);
        pingEl.innerText = `${ping}ms`;
      }
    }, 4000);
  }

  /**
   * Toast notification system
   */
  function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    let icon = 'fa-circle-info';
    if (type === 'success') icon = 'fa-circle-check';
    if (type === 'error') icon = 'fa-triangle-exclamation';
    if (type === 'warning') icon = 'fa-shield-halved';

    toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  return {
    init,
    navigateTo: (target) => {
      switchView(target);
      const dropdown = document.getElementById('searchDropdown');
      if (dropdown) dropdown.classList.remove('active');
    },
    showToast
  };
})();

// Bootstrap on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
