// ═══════════════════════════════════════════════
//  دار الروايات — Main Page JS
// ═══════════════════════════════════════════════

initParticles(70);

/* ── HEADER SCROLL ─────────────────────────────────────── */
window.addEventListener('scroll', () => {
  document.getElementById('site-header')?.classList.toggle('scrolled', window.scrollY > 30);
}, { passive: true });

/* ── MOBILE MENU ───────────────────────────────────────── */
const menuBtn   = document.getElementById('menuBtn');
const mobileNav = document.getElementById('mobileNav');
if (menuBtn && mobileNav) {
  menuBtn.addEventListener('click', () => mobileNav.classList.toggle('open'));
  document.addEventListener('click', e => {
    if (!menuBtn.contains(e.target) && !mobileNav.contains(e.target))
      mobileNav.classList.remove('open');
  });
}

/* ── DATA ──────────────────────────────────────────────── */
const novels   = getStoredNovels();
const chapters = getStoredChapters();

/* ── SITE SETTINGS ─────────────────────────────────────── */
(function applySiteSettings() {
  const s = getSiteSettings();
  const heroDesc = document.getElementById('heroDesc');
  if (heroDesc) heroDesc.textContent = s.desc;
  document.title = s.name;
})();

/* ── ANIMATED COUNTERS ─────────────────────────────────── */
function animateCounter(el, target) {
  const startTime = performance.now();
  const duration  = 1800;
  (function step(now) {
    const p     = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.floor(eased * target).toLocaleString('ar-SA');
    if (p < 1) requestAnimationFrame(step);
  })(startTime);
}

// Override the two dynamic targets before observer runs
const novelCountEl   = document.querySelector('[data-target="12"]');
const chapterCountEl = document.querySelector('[data-target="284"]');
if (novelCountEl)   novelCountEl.setAttribute('data-target',   novels.length);
if (chapterCountEl) chapterCountEl.setAttribute('data-target', chapters.length);

const counterObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    animateCounter(entry.target, parseInt(entry.target.dataset.target, 10));
    counterObserver.unobserve(entry.target);
  });
}, { threshold: 0.5 });

document.querySelectorAll('.stat-num[data-target]').forEach(el => counterObserver.observe(el));

/* ── FEATURED NOVEL ────────────────────────────────────── */
(function renderFeatured() {
  const featured = novels[0];
  if (!featured) return;

  const novelChapters = chapters.filter(c => c.novelId === featured.id);
  const statusLabel   = featured.status === 'ongoing' ? 'مستمرة' : 'مكتملة';
  const statusClass   = featured.status === 'ongoing' ? 'status-ongoing' : 'status-completed';

  // Wire up the card and its "ابدأ القراءة" button with the correct novel URL
  const card      = document.getElementById('featuredCard');
  const featuredBtn = document.getElementById('featuredBtn');
  const novelUrl  = `novel.html?id=${featured.id}`;

  if (card)        card.onclick = () => { location.href = novelUrl; };
  if (featuredBtn) featuredBtn.href = novelUrl;

  const elMap = {
    featuredImg:     el => { el.style.background = featured.gradient; },
    featuredImgText: el => { el.textContent = featured.title; },
    featuredTitle:   el => { el.textContent = featured.title; },
    featuredDesc:    el => { el.textContent = featured.desc || ''; },
    featuredChapters:el => { el.textContent = `📖 ${novelChapters.length} فصل`; },
    featuredTags:    el => {
      el.innerHTML =
        (featured.tags || []).map(t => `<span class="tag">${escHtml(t)}</span>`).join('') +
        `<span class="tag ${statusClass}">${statusLabel}</span>`;
    },
  };

  Object.entries(elMap).forEach(([id, apply]) => {
    const el = document.getElementById(id);
    if (el) apply(el);
  });
})();

/* ── GENRES ────────────────────────────────────────────── */
// Genre cards filter the novels grid instead of doing nothing
document.querySelectorAll('.genre-card').forEach(card => {
  card.setAttribute('role', 'button');
  card.setAttribute('tabindex', '0');
  card.addEventListener('click', () => {
    const genre = card.dataset.genre;
    // Scroll to novels section and apply matching tag filter
    document.getElementById('novels')?.scrollIntoView({ behavior: 'smooth' });
    // Give the scroll a moment, then highlight cards with this genre tag
    setTimeout(() => highlightGenre(genre), 400);
  });
  card.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); card.click(); }
  });
});

function highlightGenre(genre) {
  const genreMap = {
    reborn:      'حياة ثانية',
    cultivation: 'تنمية القوة',
    empire:      'بناء إمبراطوري',
    system:      'نظام خاص',
    romance:     'رومانسي',
    action:      'أكشن',
  };
  const keyword = genreMap[genre];
  if (!keyword) return;

  // Build a Set of matching novel IDs for O(1) lookup
  const matchIds = new Set(
    novels.filter(n => (n.tags || []).some(t => t.includes(keyword))).map(n => n.id)
  );

  document.querySelectorAll('.novel-card').forEach(card => {
    card.style.opacity = matchIds.has(card.dataset.novelId) ? '1' : '0.35';
  });

  // Keep "all" filter button active
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  document.querySelector('.filter-btn[data-filter="all"]')?.classList.add('active');
}

/* ── NOVELS GRID ───────────────────────────────────────── */
const grid = document.getElementById('novelsGrid');

function renderNovels(filter) {
  if (!grid) return;

  const ONE_WEEK = 7 * 24 * 60 * 60 * 1000;
  const filtered = novels.filter(n => {
    switch (filter) {
      case 'ongoing':   return n.status === 'ongoing';
      case 'completed': return n.status === 'completed';
      case 'new':       return (Date.now() - new Date(n.createdAt).getTime()) < ONE_WEEK;
      default:          return true;
    }
  });

  if (!filtered.length) {
    grid.innerHTML = '<p style="color:var(--muted);text-align:center;padding:40px;grid-column:1/-1">لا توجد روايات في هذا التصنيف</p>';
    return;
  }

  const frag = document.createDocumentFragment();
  filtered.forEach((novel, i) => {
    const novelChapters = chapters.filter(c => c.novelId === novel.id);
    const card = document.createElement('div');
    card.className = 'novel-card';
    card.dataset.novelId = novel.id;
    card.style.animationDelay = `${i * 0.06}s`;
    card.innerHTML = `
      <div class="novel-card-cover">
        <div class="novel-card-cover-art" style="background:${novel.gradient}">${escHtml(novel.title)}</div>
        <div class="novel-card-cover-overlay"></div>
        <div class="novel-card-status">${novel.status === 'ongoing' ? 'مستمرة' : 'مكتملة'}</div>
      </div>
      <div class="novel-card-body">
        <div class="novel-card-title">${escHtml(novel.title)}</div>
        <div class="novel-card-meta">
          <span>📖 ${novelChapters.length}</span>
          <span>${escHtml((novel.tags || [])[0] || '')}</span>
        </div>
      </div>
    `;
    card.addEventListener('click', () => { location.href = `novel.html?id=${novel.id}`; });
    frag.appendChild(card);
  });

  grid.innerHTML = '';
  grid.appendChild(frag);

  // Reset any genre highlight opacity
  document.querySelectorAll('.novel-card').forEach(c => { c.style.opacity = ''; });
}

document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderNovels(btn.dataset.filter);
  });
});

renderNovels('all');

/* ── SMOOTH SCROLL ─────────────────────────────────────── */
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const target = document.querySelector(a.getAttribute('href'));
    if (target) { e.preventDefault(); target.scrollIntoView({ behavior: 'smooth' }); }
  });
});
