/**
 * BeSecure Anti-Exfiltration & Tamper Defense Engine
 * Disables copy, paste, screenshot, print, devtools and screen capture attempts.
 */

const AntiExfiltration = (() => {
  let isShieldActive = true;
  let violationCount = 0;

  function init() {
    setupClipboardTraps();
    setupScreenshotTraps();
    setupDevToolsTraps();
    setupWindowBlurShield();
    setupWatermark();
  }

  /**
   * Block Right Click Context Menu
   */
  document.addEventListener('contextmenu', (e) => {
    if (!isShieldActive) return;
    e.preventDefault();
    triggerWarning('Right-click context menu is restricted in BeSecure Zero-Trust mode.');
  });

  /**
   * Traps copy, cut, and paste events
   */
  function setupClipboardTraps() {
    ['copy', 'cut', 'paste'].forEach(evtType => {
      document.addEventListener(evtType, (e) => {
        // Allow typing into search or form inputs, but prevent copying out of revealed secrets
        const target = e.target;
        const isSecretViewer = target.closest('#revealedSecretContent') || target.classList.contains('secret-display-box');

        if (isSecretViewer || evtType === 'copy' || evtType === 'cut') {
          e.preventDefault();
          if (e.clipboardData) {
            e.clipboardData.setData('text/plain', '[BE-SECURE-ANTI-EXFILTRATION: PAYLOAD RESTRICTED]');
          }
          triggerWarning(`Clipboard operation (${evtType.toUpperCase()}) blocked by Anti-Exfiltration Shield.`);
        }
      });
    });
  }

  /**
   * Intercept PrintScreen and screenshot-related keys
   */
  function setupScreenshotTraps() {
    window.addEventListener('keyup', (e) => {
      if (e.key === 'PrintScreen' || e.keyCode === 44) {
        e.preventDefault();
        // Clear clipboard content immediately
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText('[BE-SECURE: SCREENSHOT EXFILTRATION PREVENTED]').catch(() => {});
        }
        triggerWarning('Screenshot capture detected! Clipboard incinerated and view protected.');
        briefObfuscate();
      }
    });

    // Keyboard shortcut traps
    window.addEventListener('keydown', (e) => {
      // Ctrl+P or Cmd+P (Print)
      if ((e.ctrlKey || e.metaKey) && (e.key === 'p' || e.key === 'P')) {
        e.preventDefault();
        triggerWarning('Printing document is disabled in BeSecure Zero-Trust mode.');
        return false;
      }

      // Ctrl+S or Cmd+S (Save Page)
      if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        triggerWarning('Saving encrypted page DOM is disabled.');
        return false;
      }

      // Ctrl+U (View Source)
      if ((e.ctrlKey || e.metaKey) && (e.key === 'u' || e.key === 'U')) {
        e.preventDefault();
        triggerWarning('Source inspection is restricted.');
        return false;
      }

      // Ctrl+C on revealed secrets
      if ((e.ctrlKey || e.metaKey) && (e.key === 'c' || e.key === 'C')) {
        const selection = window.getSelection().toString();
        if (selection.length > 0) {
          e.preventDefault();
          window.getSelection().removeAllRanges();
          triggerWarning('Copying text from BeSecure is prohibited.');
          return false;
        }
      }
    });
  }

  /**
   * Traps DevTools F12 and Ctrl+Shift+I
   */
  function setupDevToolsTraps() {
    window.addEventListener('keydown', (e) => {
      // F12
      if (e.key === 'F12' || e.keyCode === 123) {
        e.preventDefault();
        triggerWarning('Developer Tools access restricted in High-Assurance Mode.');
        return false;
      }
      // Ctrl+Shift+I / J / C
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'I', 'j', 'J', 'c', 'C'].includes(e.key)) {
        e.preventDefault();
        triggerWarning('Developer Console inspection blocked.');
        return false;
      }
    });
  }

  /**
   * Obfuscates content when window loses focus (e.g. Snipping tool, recording overlay)
   */
  function setupWindowBlurShield() {
    const shield = document.getElementById('unfocusBlurShield');

    window.addEventListener('blur', () => {
      const receiverView = document.getElementById('receiverSection');
      if (receiverView && receiverView.classList.contains('active')) {
        if (shield) shield.classList.add('active');
      }
    });

    window.addEventListener('focus', () => {
      if (shield) shield.classList.remove('active');
    });

    document.addEventListener('visibilitychange', () => {
      const receiverView = document.getElementById('receiverSection');
      if (document.hidden && receiverView && receiverView.classList.contains('active')) {
        if (shield) shield.classList.add('active');
      } else if (!document.hidden && shield) {
        shield.classList.remove('active');
      }
    });
  }

  /**
   * Watermarking generator
   */
  function setupWatermark() {
    const watermarkContainer = document.getElementById('vaultWatermark');
    if (!watermarkContainer) return;

    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const sessionSeed = Math.floor(1000 + Math.random() * 9000);
    const mockIP = `10.14.${Math.floor(Math.random() * 200)}.${Math.floor(Math.random() * 200)}`;

    watermarkContainer.innerHTML = `
      <div class="watermark-text">
        BESECURE ZERO-TRUST • IP: ${mockIP} • SESSION: #BS-${sessionSeed} • ${timestamp} • DO NOT CAPTURE
      </div>
    `;
  }

  /**
   * Temporary flicker flash to disrupt capture
   */
  function briefObfuscate() {
    const target = document.querySelector('.receiver-vault-card');
    if (target) {
      target.style.filter = 'blur(20px)';
      setTimeout(() => {
        target.style.filter = 'none';
      }, 1200);
    }
  }

  function triggerWarning(msg) {
    violationCount++;
    if (window.App && window.App.showToast) {
      window.App.showToast(msg, 'warning');
    }
    const violationCounter = document.getElementById('metricViolationsCount');
    if (violationCounter) {
      violationCounter.innerText = violationCount;
    }
  }

  return {
    init,
    setupWatermark,
    getViolationCount: () => violationCount
  };
})();
