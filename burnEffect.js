/**
 * BeSecure Dynamic Burn & Incineration Particle Engine
 * Realistic canvas fire sparks, glowing embers, rising ash & heat distortion
 */

const BurnEffect = (() => {
  let canvas, ctx;
  let particles = [];
  let animationId = null;
  let isActive = false;

  function init(canvasId) {
    canvas = document.getElementById(canvasId);
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
  }

  function resizeCanvas() {
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (parent) {
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
    }
  }

  class FireParticle {
    constructor(w, h) {
      this.reset(w, h);
    }

    reset(w, h) {
      this.x = Math.random() * w;
      this.y = h + Math.random() * 20;
      this.size = Math.random() * 5 + 2;
      this.speedY = Math.random() * 4 + 2;
      this.speedX = (Math.random() - 0.5) * 3;
      this.life = Math.random() * 60 + 40;
      this.maxLife = this.life;
      this.type = Math.random() > 0.4 ? 'ember' : 'ash'; // Ember or Ash
    }

    update(w, h) {
      this.y -= this.speedY;
      this.x += this.speedX + Math.sin(this.y * 0.05) * 0.8;
      this.life--;

      if (this.life <= 0 || this.y < -10) {
        this.reset(w, h);
      }
    }

    draw(ctx) {
      const progress = this.life / this.maxLife;
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size * progress, 0, Math.PI * 2);

      if (this.type === 'ember') {
        // Glowing Fire Color: Yellow -> Orange -> Red
        const r = 255;
        const g = Math.floor(progress * 180);
        const b = 20;
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${progress * 0.85})`;
        ctx.shadowColor = '#ff4b2b';
        ctx.shadowBlur = 12;
      } else {
        // Incinerated Ash particle: Charcoal gray
        ctx.fillStyle = `rgba(180, 180, 180, ${progress * 0.4})`;
        ctx.shadowBlur = 0;
      }

      ctx.fill();
      ctx.restore();
    }
  }

  /**
   * Starts the particle fire simulation
   */
  function start() {
    if (!canvas) return;
    resizeCanvas();
    particles = [];
    const count = Math.floor((canvas.width * canvas.height) / 4000);
    for (let i = 0; i < Math.min(count, 120); i++) {
      particles.push(new FireParticle(canvas.width, canvas.height));
    }
    isActive = true;
    animate();
  }

  function animate() {
    if (!isActive || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let p of particles) {
      p.update(canvas.width, canvas.height);
      p.draw(ctx);
    }

    animationId = requestAnimationFrame(animate);
  }

  function stop() {
    isActive = false;
    if (animationId) cancelAnimationFrame(animationId);
    if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  /**
   * Dramatic full-screen incineration event
   */
  function triggerIncinerationSequence(reasonText, callback) {
    // 1. Red flash burst
    const flash = document.createElement('div');
    flash.className = 'incinerate-flash';
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 700);

    // 2. Play audio feedback if supported or vibration
    if (navigator.vibrate) {
      navigator.vibrate([100, 50, 200]);
    }

    // 3. Show burnt screen and start fire canvas
    const burntCard = document.getElementById('burntScreenCard');
    const reasonElement = document.getElementById('burntReasonText');
    const revealedBox = document.getElementById('revealedSecretContent');
    const gateView = document.getElementById('receiverGateView');

    if (gateView) gateView.style.display = 'none';
    if (revealedBox) revealedBox.classList.remove('active');

    if (reasonElement) {
      reasonElement.innerText = reasonText || 'PAYLOAD DESTROYED. Cryptographic key purged from memory.';
    }

    if (burntCard) {
      burntCard.classList.add('active');
      const stamp = burntCard.querySelector('.burnt-stamp');
      if (stamp) {
        stamp.classList.remove('burnt-stamp-animated');
        void stamp.offsetWidth; // trigger reflow
        stamp.classList.add('burnt-stamp-animated');
      }
      init('burntCanvas');
      start();
    }

    if (callback) callback();
  }

  return {
    init,
    start,
    stop,
    triggerIncinerationSequence
  };
})();
