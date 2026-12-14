import { PROFILE, I18N, PROJECTS, CERTIFICATES, TECH_STACK, DEFAULT_COMMENTS } from './data.js';
import { initHeroParticles, initMagneticCursor, attachCardTilt } from './topo.js';
import { SpaceAudio } from './audio.js';

const STORAGE_KEY_COMMENTS = 'nazher_portfolio_comments_v2';

let currentLang = 'id';
let activeTab = 'projects';
let activeNavId = 'home';
let selectedAvatarDataUrl = null;
const audio = new SpaceAudio();

// ============================================================================
// Utilities
// ============================================================================
function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatDate(ts) {
  try {
    return new Intl.DateTimeFormat(currentLang === 'id' ? 'id-ID' : 'en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(ts));
  } catch {
    return '2026';
  }
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3400);
}

// ============================================================================
// 1. Cinematic Preloader (0% -> 100% + Split Curtain Reveal)
// ============================================================================
function runPreloader() {
  const preloader = document.getElementById('preloader');
  const numEl = document.getElementById('preloader-num');
  const fillEl = document.getElementById('preloader-fill');
  if (!preloader || !numEl || !fillEl) {
    document.body.classList.remove('is-loading');
    document.body.classList.add('is-ready');
    return;
  }

  let pct = 0;
  let loaded = false;

  const markLoaded = () => { loaded = true; };
  if (document.readyState === 'complete') {
    setTimeout(markLoaded, 550);
  } else {
    window.addEventListener('load', () => setTimeout(markLoaded, 400), { once: true });
    setTimeout(markLoaded, 1600);
  }

  const start = performance.now();
  function tick(now) {
    const elapsed = now - start;
    const target = loaded ? 100 : Math.min(86, Math.floor((elapsed / 1000) * 86));
    pct += (target - pct) * (loaded ? 0.24 : 0.15);
    if (loaded && pct > 99.1) pct = 100;

    const val = Math.min(100, Math.round(pct));
    numEl.textContent = String(val);
    fillEl.style.width = `${val}%`;

    if (val >= 100) {
      setTimeout(() => {
        preloader.classList.add('is-done');
        document.body.classList.remove('is-loading');
        document.body.classList.add('is-ready');
        moveNavIndicator(activeNavId, false);
        setTimeout(() => { preloader.style.display = 'none'; }, 920);
      }, 200);
      return;
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

// ============================================================================
// 2. Floating Adaptive Navbar + Cute Bouncing Mascot Buddy (Pixel-Perfect Center)
// ============================================================================
function moveNavIndicator(sectionId, triggerHop = false) {
  const pill = document.getElementById('nav-active-pill');
  const mascot = document.getElementById('nav-mascot');
  const wrap = document.getElementById('nav-links-wrap');
  const link = document.querySelector(`.nav-link[data-section="${sectionId}"]`);
  if (!pill || !mascot || !link || !wrap) return;

  document.querySelectorAll('.nav-link').forEach((l) => {
    l.classList.toggle('active', l === link);
  });

  const wrapRect = wrap.getBoundingClientRect();
  const linkRect = link.getBoundingClientRect();
  const left = linkRect.left - wrapRect.left;
  const width = linkRect.width;

  pill.style.width = `${width.toFixed(1)}px`;
  pill.style.transform = `translate3d(${left.toFixed(1)}px, 0, 0)`;

  const mascotWidth = mascot.getBoundingClientRect().width || 34;
  const mascotX = left + width / 2 - mascotWidth / 2;
  mascot.style.transform = `translate3d(${mascotX.toFixed(1)}px, 0, 0)`;

  if (triggerHop && sectionId !== activeNavId) {
    mascot.classList.remove('is-hopping');
    void mascot.offsetWidth;
    mascot.classList.add('is-hopping');
  }
  activeNavId = sectionId;
}

function initMascotEyeTrack() {
  const pupils = document.querySelectorAll('.mascot-pupil');
  if (!pupils.length) return;
  window.addEventListener('pointermove', (e) => {
    const nx = (e.clientX / window.innerWidth - 0.5) * 3.2;
    const ny = (e.clientY / window.innerHeight - 0.5) * 2.4;
    pupils.forEach((p) => {
      p.setAttribute('transform', `translate(${nx.toFixed(2)}, ${ny.toFixed(2)})`);
    });
  }, { passive: true });
}

// ============================================================================
// 3. Scroll-Driven Animations (Hero Parallax + Dark->Light Portal + Collage)
// ============================================================================
function initScrollChoreography() {
  const progressBar = document.getElementById('scroll-progress');
  const navbarPill = document.getElementById('navbar-pill');

  // Hero parallax elements
  const heroWrap = document.getElementById('home');
  const heroBg = document.getElementById('hero-bg-mountain');
  const heroTitle = document.getElementById('hero-title-layer');
  const heroSubject = document.getElementById('hero-subject-layer');
  const foliageL = document.getElementById('hero-foliage-left');
  const foliageR = document.getElementById('hero-foliage-right');
  const scrollCue = document.getElementById('hero-scroll-cue');

  // Giant PORTFOLIO Dark->Light Portal elements
  const portalWrap = document.getElementById('portal-transition');
  const portalWord = document.getElementById('portal-word');
  const portalFlash = document.getElementById('portal-flash');
  const lightZone = document.getElementById('light-topo-zone');

  // Floating Scattered Gallery elements
  const collageWrap = document.getElementById('collage-stage');
  const scatterCards = Array.from(document.querySelectorAll('.scatter-card'));

  const navSections = ['home', 'about', 'portfolio', 'contact']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  function updateOnScroll() {
    const scrollY = window.scrollY;
    const vh = window.innerHeight;
    const docH = Math.max(1, document.documentElement.scrollHeight - vh);

    // 1. Top laser scroll progress bar
    if (progressBar) {
      progressBar.style.width = `${Math.min(100, (scrollY / docH) * 100)}%`;
    }

    // 2. Hero Multi-Layer Depth Parallax (Crisp & Legible at Scroll=0!)
    if (heroWrap) {
      const maxHeroScroll = Math.max(1, heroWrap.offsetHeight - vh);
      const p = Math.max(0, Math.min(1, scrollY / maxHeroScroll));

      if (heroBg) {
        heroBg.style.transform = `scale(${(1.04 + p * 0.1).toFixed(4)}) translate3d(0, ${(p * 32).toFixed(1)}px, 0)`;
      }
      if (heroTitle) {
        // Starts clearly above subject's head at p=0 and rises smoothly on scroll
        const ty = -8 - p * 84;
        const sc = 0.96 + p * 0.1;
        const op = p < 0.72 ? 1 : Math.max(0.18, 1 - (p - 0.72) * 2.8);
        heroTitle.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
        heroTitle.style.opacity = String(op.toFixed(3));
      }
      if (heroSubject) {
        heroSubject.style.transform = `translate3d(-50%, ${(p * 26).toFixed(1)}px, 0) scale(${(1 + p * 0.08).toFixed(4)})`;
      }
      if (foliageL) {
        foliageL.style.transform = `translate3d(${(-p * 60).toFixed(1)}px, ${(p * 16).toFixed(1)}px, 0) scale(${(1 + p * 0.12).toFixed(4)})`;
      }
      if (foliageR) {
        foliageR.style.transform = `scaleX(-1) translate3d(${(-p * 60).toFixed(1)}px, ${(p * 16).toFixed(1)}px, 0) scale(${(1 + p * 0.12).toFixed(4)})`;
      }
      if (scrollCue) {
        scrollCue.style.opacity = String(Math.max(0, 1 - p * 3.5));
      }
    }

    // 3. Giant PORTFOLIO Dark -> Light Portal Transition (Tight, Smooth, Zero Dead Gap!)
    let portalFlashOp = 0;
    if (portalWrap && portalWord && portalFlash) {
      const rect = portalWrap.getBoundingClientRect();
      const total = Math.max(1, portalWrap.offsetHeight - vh * 0.45);
      const p = Math.max(0, Math.min(1, (vh * 0.32 - rect.top) / total));

      const scale = 0.86 + Math.pow(p, 1.45) * 2.9;
      const wordOpacity = p < 0.65 ? 1 : Math.max(0, 1 - (p - 0.65) / 0.28);
      portalWord.style.transform = `scale(${scale.toFixed(3)})`;
      portalWord.style.opacity = String(wordOpacity.toFixed(3));

      portalFlashOp = Math.max(0, Math.min(1, (p - 0.34) / 0.46));
      portalFlash.style.opacity = String(portalFlashOp.toFixed(3));
    }

    // 4. Adaptive Dark / Light Glass Navbar (Synced directly with Portal Flash!)
    if (navbarPill && lightZone) {
      const lightTop = lightZone.getBoundingClientRect().top;
      navbarPill.classList.toggle('is-light', lightTop <= 96 || portalFlashOp >= 0.55);
    }

    // 5. Scroll-Driven Floating Scattered Collage (CSS custom properties so :hover pops cleanly!)
    if (collageWrap && scatterCards.length) {
      const rect = collageWrap.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, (vh - rect.top) / (vh + rect.height)));
      const spread = Math.sin(progress * Math.PI);
      const scaleX = Math.min(1, Math.max(0.32, (collageWrap.clientWidth - 110) / 760));
      const scaleY = Math.min(1, Math.max(0.55, collageWrap.clientHeight / 420));
      scatterCards.forEach((card) => {
        const tx = parseFloat(card.dataset.tx || '0') * spread * scaleX;
        const ty = parseFloat(card.dataset.ty || '0') * spread * scaleY;
        const rot = parseFloat(card.dataset.rot || '0') * (0.4 + 0.6 * spread);
        const sc = 0.9 + 0.12 * spread;
        card.style.setProperty('--tx', `${tx.toFixed(1)}px`);
        card.style.setProperty('--ty', `${ty.toFixed(1)}px`);
        card.style.setProperty('--rot', `${rot.toFixed(1)}deg`);
        card.style.setProperty('--sc', sc.toFixed(3));
      });
    }

    // 6. Scroll-Spy Active Nav + Mascot Hop (Synced with Portal & Light Zone!)
    const spyPos = scrollY + vh * 0.42;
    let current = 'home';
    for (const sec of navSections) {
      const docTop = sec.getBoundingClientRect().top + scrollY;
      if (spyPos >= docTop) current = sec.id;
    }
    if (current === 'about' && portalFlashOp >= 0.68) {
      current = 'portfolio';
    }
    if (current !== activeNavId) {
      moveNavIndicator(current, true);
    }
  }

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(() => {
        updateOnScroll();
        ticking = false;
      });
    }
  }, { passive: true });

  window.addEventListener('resize', () => {
    moveNavIndicator(activeNavId, false);
    movePortfolioTabIndicator(activeTab);
    updateOnScroll();
  });

  // Re-align navbar indicator once web fonts finish loading or nav width changes
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      moveNavIndicator(activeNavId, false);
      movePortfolioTabIndicator(activeTab);
    });
  }
  const navWrap = document.getElementById('nav-links-wrap');
  if (navWrap && 'ResizeObserver' in window) {
    new ResizeObserver(() => moveNavIndicator(activeNavId, false)).observe(navWrap);
  }

  updateOnScroll();
  requestAnimationFrame(() => moveNavIndicator('home', false));
}

// ============================================================================
// 4. Cursor-Following Circular X-Ray Spotlight Portrait
// ============================================================================
function initPortraitSpotlight() {
  const stage = document.getElementById('portrait-spotlight');
  if (!stage) return;

  let active = false;
  let targetX = 185;
  let targetY = 175;
  let curX = 185;
  let curY = 175;
  let curR = 0;
  let targetR = 0;

  stage.addEventListener('pointerenter', () => {
    active = true;
    targetR = 94;
    stage.classList.add('is-scanning');
  });

  stage.addEventListener('pointermove', (e) => {
    const rect = stage.getBoundingClientRect();
    targetX = e.clientX - rect.left;
    targetY = e.clientY - rect.top;
    if (!active) {
      active = true;
      targetR = 94;
      stage.classList.add('is-scanning');
    }
  });

  stage.addEventListener('pointerleave', () => {
    active = false;
    targetR = 0;
    stage.classList.remove('is-scanning');
  });

  stage.addEventListener('touchstart', (e) => {
    const touch = e.touches[0];
    if (!touch) return;
    const rect = stage.getBoundingClientRect();
    targetX = touch.clientX - rect.left;
    targetY = touch.clientY - rect.top;
    active = true;
    targetR = 86;
    stage.classList.add('is-scanning');
  }, { passive: true });

  stage.addEventListener('touchmove', (e) => {
    const touch = e.touches[0];
    if (!touch) return;
    const rect = stage.getBoundingClientRect();
    targetX = Math.max(0, Math.min(rect.width, touch.clientX - rect.left));
    targetY = Math.max(0, Math.min(rect.height, touch.clientY - rect.top));
    active = true;
    targetR = 86;
  }, { passive: true });

  stage.addEventListener('touchend', () => {
    setTimeout(() => {
      active = false;
      targetR = 0;
      stage.classList.remove('is-scanning');
    }, 900);
  }, { passive: true });

  function animate() {
    curX += (targetX - curX) * 0.18;
    curY += (targetY - curY) * 0.18;
    curR += (targetR - curR) * 0.16;

    stage.style.setProperty('--mx', `${curX.toFixed(1)}px`);
    stage.style.setProperty('--my', `${curY.toFixed(1)}px`);
    stage.style.setProperty('--mr', `${curR.toFixed(1)}px`);
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
}

// ============================================================================
// 5. Render Dynamic Sections (About, 3D Glass Folders, Portfolio, Comments)
// ============================================================================
function renderAboutDynamic() {
  const t = I18N[currentLang].about;

  // Language chips
  const langsEl = document.getElementById('lang-chips');
  if (langsEl) {
    langsEl.innerHTML = t.langs.map((l) => `
      <span class="lang-chip">
        <span>${escapeHtml(l.name)}</span>
        <span class="badge ${l.learning ? 'is-learning' : ''}">${escapeHtml(l.level)}</span>
      </span>
    `).join('');
  }

  // Education numbered timeline
  const eduEl = document.getElementById('edu-timeline');
  if (eduEl) {
    eduEl.innerHTML = t.education.map((e) => `
      <div class="exp-item">
        <span class="exp-num">${e.num}</span>
        <div class="exp-top">
          <span class="exp-org">${escapeHtml(e.title)}</span>
          <span class="exp-period">${escapeHtml(e.period)}</span>
        </div>
        <div class="exp-role">${escapeHtml(e.role)}</div>
        <div class="exp-meta">${escapeHtml(e.meta)}</div>
      </div>
    `).join('');
  }

  // Education Focus Card (Balances Education column height with Experience column)
  const focusEl = document.getElementById('edu-focus-card');
  if (focusEl && t.eduFocus) {
    focusEl.innerHTML = `
      <div class="edu-focus-eyebrow">${escapeHtml(t.eduFocus.eyebrow)}</div>
      <div class="edu-focus-title">${escapeHtml(t.eduFocus.title)}</div>
      <p class="edu-focus-desc">${escapeHtml(t.eduFocus.desc)}</p>
      <div class="edu-focus-tags">
        ${t.eduFocus.tags.map((tag) => `<span class="edu-focus-tag">${escapeHtml(tag)}</span>`).join('')}
      </div>
    `;
  }

  // Experience numbered hover-focus timeline
  const expEl = document.getElementById('exp-timeline');
  if (expEl) {
    expEl.innerHTML = t.experience.map((e) => `
      <div class="exp-item">
        <span class="exp-num">${e.num}</span>
        <div class="exp-top">
          <span class="exp-org">${escapeHtml(e.org)}</span>
          <span class="exp-period">${escapeHtml(e.period)}</span>
        </div>
        <div class="exp-role">${escapeHtml(e.role)}</div>
        <div class="exp-meta">${escapeHtml(e.meta)}</div>
      </div>
    `).join('');
  }

  // 3 Interactive 3D Frosted Glass Folders (Projects, Certificates, Tech Stack 8+)
  const foldersEl = document.getElementById('folders-grid');
  if (foldersEl) {
    const folderAssets = {
      projects: PROJECTS.map((p) => p.image),
      certificates: CERTIFICATES.map((c) => c.image),
    };

    foldersEl.innerHTML = t.folders.map((f) => {
      let papersHtml = '';
      if (f.key === 'tech') {
        const techPreviewGroups = [
          [TECH_STACK[0], TECH_STACK[1]],
          [TECH_STACK[2], TECH_STACK[3], TECH_STACK[4]],
          [TECH_STACK[5], TECH_STACK[6], TECH_STACK[7]],
        ];
        papersHtml = techPreviewGroups.map((group, i) => `
          <div class="folder-paper folder-paper--${i + 1} folder-tech-paper">
            <div class="folder-tech-icons">
              ${group.map((item) => `<span class="folder-tech-badge" title="${escapeHtml(item.name)}">${item.svg}</span>`).join('')}
            </div>
            <span class="folder-tech-label">${group.map((item) => escapeHtml(item.name)).join(' • ')}</span>
          </div>
        `).join('');
      } else {
        const imgs = folderAssets[f.key] || [];
        papersHtml = imgs.slice(0, 3).map((src, i) => `
          <div class="folder-paper folder-paper--${i + 1}">
            <img src="${src}" alt="${escapeHtml(f.label)} preview ${i + 1}" loading="lazy" />
          </div>
        `).join('');
      }

      return `
        <div class="glass-folder" data-jump-tab="${f.key}" role="button" tabindex="0" aria-label="${escapeHtml(f.count)} ${escapeHtml(f.label)}">
          <div class="folder-tab"></div>
          <div class="folder-back"></div>
          <div class="folder-papers">${papersHtml}</div>
          <div class="folder-front">
            <div>
              <div class="folder-count">${escapeHtml(f.count)}</div>
              <div class="folder-label">${escapeHtml(f.label)}</div>
            </div>
            <div class="folder-dots" aria-hidden="true"><span></span><span></span><span></span></div>
          </div>
        </div>
      `;
    }).join('');

    foldersEl.querySelectorAll('.glass-folder').forEach((folder) => {
      const go = () => {
        audio.playTick();
        renderPortfolioTab(folder.dataset.jumpTab);
        document.getElementById('portfolio')?.scrollIntoView({ behavior: 'smooth' });
      };
      folder.addEventListener('click', go);
      folder.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); }
      });
    });

    attachCardTilt('.glass-folder');

    if (window.matchMedia('(pointer: coarse), (max-width: 900px)').matches) {
      const folderObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            entry.target.classList.toggle('is-peek', entry.isIntersecting);
          });
        },
        { threshold: 0.65 }
      );
      foldersEl.querySelectorAll('.glass-folder').forEach((f) => folderObs.observe(f));
    }
  }
}

function movePortfolioTabIndicator(tab) {
  const indicator = document.getElementById('light-tabs-indicator');
  const wrap = document.getElementById('light-tabs');
  const btn = wrap?.querySelector(`.light-tab-btn[data-tab="${tab}"]`);
  if (!indicator || !wrap || !btn) return;

  const wrapRect = wrap.getBoundingClientRect();
  const btnRect = btn.getBoundingClientRect();
  const left = btnRect.left - wrapRect.left;
  const top = btnRect.top - wrapRect.top;

  indicator.style.width = `${btnRect.width.toFixed(1)}px`;
  indicator.style.height = `${btnRect.height.toFixed(1)}px`;
  indicator.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
  indicator.style.opacity = '1';
}

function renderPortfolioTab(tab) {
  activeTab = tab;
  const stage = document.getElementById('portfolio-stage');
  const t = I18N[currentLang].portfolio;
  if (!stage) return;

  document.querySelectorAll('.light-tab-btn').forEach((b) => {
    const isActive = b.dataset.tab === tab;
    b.classList.toggle('active', isActive);
    b.setAttribute('aria-selected', String(isActive));
  });
  requestAnimationFrame(() => movePortfolioTabIndicator(tab));

  if (tab === 'projects') {
    stage.innerHTML = `
      <div class="carousel-shell">
        <button class="carousel-arrow carousel-arrow--prev" type="button" aria-label="Previous" data-dir="-1">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <div class="carousel-track" id="carousel-track">
          ${PROJECTS.map((p, idx) => `
            <article class="project-card stagger-enter" style="--stagger:${idx}">
              <div class="project-card-img">
                <img src="${p.image}" alt="${escapeHtml(p.title)}" loading="lazy" />
              </div>
              <div class="project-card-body">
                <h3>${escapeHtml(p.title)}</h3>
                <p>${escapeHtml(p.shortDesc[currentLang])}</p>
                <button class="btn-blue" type="button" data-slug="${p.slug}">
                  <span>${escapeHtml(t.detailsBtn)}</span>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
                </button>
              </div>
            </article>
          `).join('')}
        </div>
        <button class="carousel-arrow carousel-arrow--next" type="button" aria-label="Next" data-dir="1">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
      </div>
    `;
    stage.querySelectorAll('[data-slug]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playTick();
        openProjectDetail(btn.dataset.slug);
      });
    });
    bindCarouselArrows(stage);
    attachCardTilt('.project-card');
  } else if (tab === 'certificates') {
    stage.innerHTML = `
      <div class="carousel-shell">
        <button class="carousel-arrow carousel-arrow--prev" type="button" aria-label="Previous" data-dir="-1">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <div class="carousel-track" id="carousel-track">
          ${CERTIFICATES.map((c, idx) => `
            <article class="cert-card stagger-enter" style="--stagger:${idx}" data-cert-idx="${idx}">
              <div class="cert-card-img">
                <img src="${c.image}" alt="${escapeHtml(c.title)}" loading="lazy" />
                <div class="cert-hover-cta">
                  <span class="btn-blue">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                    <span>${escapeHtml(t.viewCertBtn)}</span>
                  </span>
                </div>
              </div>
              <div class="cert-card-foot">
                <h4>${escapeHtml(c.title)}</h4>
                <span>${escapeHtml(c.issuer)}</span>
              </div>
            </article>
          `).join('')}
        </div>
        <button class="carousel-arrow carousel-arrow--next" type="button" aria-label="Next" data-dir="1">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
      </div>
    `;
    stage.querySelectorAll('.cert-card').forEach((card) => {
      card.addEventListener('click', () => {
        audio.playTick();
        const c = CERTIFICATES[Number(card.dataset.certIdx)];
        if (c) openLightbox(c.image, c.title);
      });
    });
    bindCarouselArrows(stage);
    attachCardTilt('.cert-card');
  } else if (tab === 'awards') {
    stage.innerHTML = `
      <div class="empty-light-card stagger-enter" style="--stagger:0">
        <div class="empty-light-icon">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>
        </div>
        <h3>${escapeHtml(t.emptyAwardsTitle)}</h3>
        <p>${escapeHtml(t.emptyAwardsDesc)}</p>
      </div>
    `;
  } else if (tab === 'tech') {
    stage.innerHTML = `
      <div class="tech-grid-light">
        ${TECH_STACK.map((item, idx) => `
          <div class="tech-tile stagger-enter" style="--stagger:${idx}">
            <div class="tech-tile-icon">${item.svg}</div>
            <div class="tech-tile-name">${escapeHtml(item.name)}</div>
            <div class="tech-tile-cat">${escapeHtml(item.category)}</div>
          </div>
        `).join('')}
      </div>
    `;
    attachCardTilt('.tech-tile');
  }
}

function bindCarouselArrows(scope) {
  const track = scope.querySelector('#carousel-track');
  const prevBtn = scope.querySelector('.carousel-arrow--prev');
  const nextBtn = scope.querySelector('.carousel-arrow--next');
  if (!track || !prevBtn || !nextBtn) return;

  const updateArrowVisibility = () => {
    const canScroll = track.scrollWidth > track.clientWidth + 6;
    if (!canScroll) {
      prevBtn.classList.add('is-hidden');
      nextBtn.classList.add('is-hidden');
      return;
    }
    prevBtn.classList.toggle('is-hidden', track.scrollLeft <= 4);
    nextBtn.classList.toggle('is-hidden', track.scrollLeft + track.clientWidth >= track.scrollWidth - 4);
  };

  scope.querySelectorAll('.carousel-arrow').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.playTick();
      const dir = Number(btn.dataset.dir || 1);
      track.scrollBy({ left: dir * 360, behavior: 'smooth' });
    });
  });

  track.addEventListener('scroll', updateArrowVisibility, { passive: true });
  if ('ResizeObserver' in window) {
    new ResizeObserver(updateArrowVisibility).observe(track);
  }
  requestAnimationFrame(updateArrowVisibility);
}

// ============================================================================
// 6. Modals (Project Detail, Certificate Lightbox, Profile/CV)
// ============================================================================
function openProjectDetail(slug) {
  const p = PROJECTS.find((x) => x.slug === slug);
  if (!p) return;
  const modal = document.getElementById('detail-modal-backdrop');
  const t = I18N[currentLang].portfolio;
  document.getElementById('detail-title').textContent = p.title;
  document.getElementById('detail-desc').textContent = p.fullDesc[currentLang];
  document.getElementById('detail-img').src = p.image;
  document.getElementById('detail-img').alt = p.title;
  document.getElementById('detail-github').href = p.githubUrl;
  document.getElementById('detail-github-label').textContent = t.viewGithub;

  document.getElementById('detail-pills').innerHTML = p.tech.map((name) => {
    const found = TECH_STACK.find((x) => x.name.toLowerCase() === name.toLowerCase());
    return `<span class="detail-pill"><span style="width:8px;height:8px;border-radius:50%;background:${found?.color || '#3b82f6'}"></span>${escapeHtml(name)}</span>`;
  }).join('');

  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function openLightbox(src, title) {
  const modal = document.getElementById('lightbox-backdrop');
  const img = document.getElementById('lightbox-img');
  img.src = src;
  img.alt = title;
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeAllModals() {
  document.querySelectorAll('.modal-backdrop').forEach((m) => m.classList.remove('open'));
  document.body.style.overflow = '';
}

// ============================================================================
// 7. Guestbook Comments & Contact Form
// ============================================================================
function loadComments() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_COMMENTS);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length > 0) return arr;
    }
  } catch { /* ignore */ }
  return [...DEFAULT_COMMENTS];
}

function saveComments(arr) {
  try { localStorage.setItem(STORAGE_KEY_COMMENTS, JSON.stringify(arr)); } catch { /* ignore */ }
}

function renderComments() {
  const list = loadComments();
  const countEl = document.getElementById('comments-count');
  const stackEl = document.getElementById('comments-stack');
  if (countEl) countEl.textContent = `(${list.length})`;
  if (!stackEl) return;

  stackEl.innerHTML = list.map((c) => {
    const init = (c.name || '?').trim().charAt(0).toUpperCase();
    const ava = c.avatar
      ? `<div class="comment-ava"><img src="${escapeHtml(c.avatar)}" alt="${escapeHtml(c.name)}" /></div>`
      : `<div class="comment-ava">${escapeHtml(init)}</div>`;
    return `
      <div class="comment-card">
        ${ava}
        <div class="comment-main">
          <div class="comment-head">
            <span class="comment-name">
              ${escapeHtml(c.name)}
              ${c.isOwner ? '<span class="owner-badge">Owner</span>' : ''}
            </span>
            <span class="comment-date">${escapeHtml(formatDate(c.timestamp))}</span>
          </div>
          <p class="comment-msg">${escapeHtml(c.text)}</p>
        </div>
      </div>
    `;
  }).join('');
}

function initForms() {
  const contactForm = document.getElementById('contact-form');
  contactForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    audio.playTick();
    contactForm.reset();
    showToast(I18N[currentLang].contact.toastContactOk);
  });

  const fileInput = document.getElementById('comment-avatar-input');
  const bar = document.getElementById('avatar-preview-bar');
  const previewImg = document.getElementById('avatar-preview-img');
  const previewName = document.getElementById('avatar-preview-name');
  const removeBtn = document.getElementById('avatar-remove-btn');

  fileInput?.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
      showToast(I18N[currentLang].contact.toastAvatarErr);
      fileInput.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = 140; c.height = 140;
        const ctx = c.getContext('2d');
        const min = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - min) / 2, (img.height - min) / 2, min, min, 0, 0, 140, 140);
        selectedAvatarDataUrl = c.toDataURL('image/jpeg', 0.82);
        previewImg.src = selectedAvatarDataUrl;
        previewName.textContent = file.name;
        bar.classList.add('has-file');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  removeBtn?.addEventListener('click', () => {
    selectedAvatarDataUrl = null;
    if (fileInput) fileInput.value = '';
    bar?.classList.remove('has-file');
  });

  const commentForm = document.getElementById('comment-form');
  commentForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('comment-name').value.trim();
    const text = document.getElementById('comment-text').value.trim();
    if (!name || !text) return;

    const list = loadComments();
    list.unshift({
      id: `c-${Date.now()}`,
      name,
      isOwner: false,
      avatar: selectedAvatarDataUrl,
      text,
      timestamp: Date.now(),
    });
    saveComments(list);
    renderComments();
    commentForm.reset();
    selectedAvatarDataUrl = null;
    bar?.classList.remove('has-file');
    audio.playTick();
    showToast(I18N[currentLang].contact.toastCommentOk);
  });
}

// ============================================================================
// 8. Bilingual Translation Apply
// ============================================================================
function applyTranslations() {
  const dict = I18N[currentLang];
  document.documentElement.lang = currentLang;

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const keys = el.dataset.i18n.split('.');
    let v = dict;
    for (const k of keys) v = v?.[k];
    if (typeof v === 'string') {
      if (el.dataset.i18nHtml === 'true') el.innerHTML = v;
      else el.textContent = v;
    }
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const keys = el.dataset.i18nPlaceholder.split('.');
    let v = dict;
    for (const k of keys) v = v?.[k];
    if (typeof v === 'string') el.placeholder = v;
  });

  const langBtn = document.getElementById('lang-toggle');
  if (langBtn) langBtn.textContent = currentLang.toUpperCase();

  renderAboutDynamic();
  renderPortfolioTab(activeTab);
  renderComments();
  requestAnimationFrame(() => {
    moveNavIndicator(activeNavId, false);
    movePortfolioTabIndicator(activeTab);
  });
}

// ============================================================================
// 9. Bootstrap Everything Smoothly
// ============================================================================
document.addEventListener('DOMContentLoaded', () => {
  runPreloader();
  initHeroParticles('hero-particles');
  initMagneticCursor();
  initMascotEyeTrack();
  initPortraitSpotlight();
  applyTranslations();
  initForms();
  initScrollChoreography();

  // Reveal observer
  const revealObs = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
  );
  document.querySelectorAll('.reveal').forEach((el) => revealObs.observe(el));

  // Nav link clicks (smooth scroll + immediate mascot hop)
  document.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', () => {
      audio.playTick();
      moveNavIndicator(link.dataset.section, true);
    });
  });

  // Portfolio tabs
  document.querySelectorAll('.light-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.playTick();
      renderPortfolioTab(btn.dataset.tab);
    });
  });

  // Language switch
  document.getElementById('lang-toggle')?.addEventListener('click', () => {
    currentLang = currentLang === 'id' ? 'en' : 'id';
    audio.playTick();
    applyTranslations();
  });

  // Ambient Audio toggle
  const audioBtn = document.getElementById('audio-toggle');
  audioBtn?.addEventListener('click', () => {
    const playing = audio.toggle();
    audioBtn.classList.toggle('is-active', playing);
    audioBtn.setAttribute('aria-pressed', String(playing));
    audioBtn.querySelector('.icon-on').style.display = playing ? 'block' : 'none';
    audioBtn.querySelector('.icon-off').style.display = playing ? 'none' : 'block';
  });

  // View Profile / CV Modal
  document.getElementById('open-cv-btn')?.addEventListener('click', () => {
    audio.playTick();
    document.getElementById('cv-modal-backdrop')?.classList.add('open');
    document.body.style.overflow = 'hidden';
  });

  // Close modals
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.playTick();
      closeAllModals();
    });
  });
  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeAllModals();
    });
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllModals();
  });

  // Back to top
  document.getElementById('back-top-btn')?.addEventListener('click', () => {
    audio.playTick();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
});
