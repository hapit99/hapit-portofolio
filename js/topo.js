/**
 * Animated Topographic Contour Lines + Hero Floating Atmospheric Particles + Magnetic Cursor
 * Gives both Dark & Light sections living, breathing depth (zero flat/plain backgrounds!)
 */

export function initHeroParticles(canvasId = 'hero-particles') {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let w = 0;
  let h = 0;
  let particles = [];

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    w = rect.width || window.innerWidth;
    h = rect.height || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    particles = Array.from({ length: 48 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.9 + Math.random() * 2.1,
      vx: (Math.random() - 0.5) * 0.32,
      vy: -0.15 - Math.random() * 0.42,
      alpha: 0.2 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
    }));
  }

  resize();
  window.addEventListener('resize', resize);

  function frame(now) {
    ctx.clearRect(0, 0, w, h);
    for (const p of particles) {
      p.x += p.vx + Math.sin(now * 0.0008 + p.phase) * 0.14;
      p.y += p.vy;
      if (p.y < -12) {
        p.y = h + 12;
        p.x = Math.random() * w;
      }
      if (p.x < -12) p.x = w + 12;
      if (p.x > w + 12) p.x = -12;

      const glow = 0.5 + 0.5 * Math.sin(now * 0.002 + p.phase);
      ctx.globalAlpha = p.alpha * glow;
      ctx.fillStyle = '#dbeafe';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = p.alpha * glow * 0.25;
      ctx.fillStyle = '#60a5fa';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/**
 * Custom smooth magnetic cursor (desktop fine pointer only)
 */
export function initMagneticCursor() {
  if (!window.matchMedia('(pointer: fine)').matches) return;

  const dot = document.getElementById('cursor-dot');
  const ring = document.getElementById('cursor-ring');
  if (!dot || !ring) return;

  let mx = window.innerWidth / 2;
  let my = window.innerHeight / 2;
  let rx = mx;
  let ry = my;
  let visible = false;

  window.addEventListener('pointermove', (e) => {
    mx = e.clientX;
    my = e.clientY;
    if (!visible) {
      visible = true;
      dot.classList.add('is-visible');
      ring.classList.add('is-visible');
    }
  }, { passive: true });

  window.addEventListener('pointerleave', () => {
    visible = false;
    dot.classList.remove('is-visible');
    ring.classList.remove('is-visible');
  });

  const interactiveSelector = 'a, button, .glass-folder, .project-card, .cert-card, .tech-tile, .social-row, .portrait-spotlight, .exp-item';

  document.addEventListener('pointerover', (e) => {
    if (e.target.closest(interactiveSelector)) {
      ring.classList.add('is-hover');
      dot.classList.add('is-hover');
    }
  });
  document.addEventListener('pointerout', (e) => {
    if (e.target.closest(interactiveSelector)) {
      ring.classList.remove('is-hover');
      dot.classList.remove('is-hover');
    }
  });

  function animate() {
    rx += (mx - rx) * 0.16;
    ry += (my - ry) * 0.16;
    dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
    ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
}

/**
 * Attach smooth 3D perspective tilt + specular light tracking to cards
 */
export function attachCardTilt(selector) {
  if (!window.matchMedia('(pointer: fine)').matches) return;
  document.querySelectorAll(selector).forEach((card) => {
    if (card.dataset.tiltBound === '1') return;
    card.dataset.tiltBound = '1';

    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rotY = (px - 0.5) * 10;
      const rotX = (0.5 - py) * 9;
      card.style.transform = `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-6px)`;
      card.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
      card.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
    });

    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
  });
}
