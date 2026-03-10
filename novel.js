// ═══════════════════════════════════════════════
//  دار الروايات — Novel Page JS
// ═══════════════════════════════════════════════

initParticles(50);

window.addEventListener('scroll', () => {
  document.getElementById('site-header')?.classList.toggle('scrolled', window.scrollY > 30);
}, { passive: true });

const menuBtn   = document.getElementById('menuBtn');
const mobileNav = document.getElementById('mobileNav');
if (menuBtn && mobileNav) {
  menuBtn.addEventListener('click', () => mobileNav.classList.toggle('open'));
  document.addEventListener('click', e => {
    if (!menuBtn.contains(e.target) && !mobileNav.contains(e.target))
      mobileNav.classList.remove('open');
  });
}

/* ── LOAD NOVEL ────────────────────────────────────────── */
const params      = new URLSearchParams(window.location.search);
const novelId     = params.get('id') || 'emperor-code';
const novels      = getStoredNovels();
const allChapters = getStoredChapters();

const novel       = novels.find(n => n.id === novelId) || novels[0];
const novChapters = novel
  ? allChapters.filter(c => c.novelId === novel.id).sort((a, b) => a.num - b.num)
  : [];

if (novel) {
  document.title = `${novel.title} — دار الروايات`;

  // Cover art — overrides the CSS fallback
  const coverEl = document.getElementById('novelCoverArt');
  if (coverEl) coverEl.style.background = novel.gradient;

  // Cover text — split title into two lines
  const titleWords = novel.title.split(' ');
  const midpoint   = Math.ceil(titleWords.length / 2);
  const txt1 = document.getElementById('coverText1');
  const txt2 = document.getElementById('coverText2');
  if (txt1) txt1.textContent = titleWords.slice(0, midpoint).join(' ');
  if (txt2) txt2.textContent = titleWords.slice(midpoint).join(' ');

  // Breadcrumb — was hardcoded to "كود الإمبراطور"
  const breadcrumb = document.getElementById('breadcrumbTitle');
  if (breadcrumb) breadcrumb.textContent = novel.title;

  // Dynamic meta fields
  const fieldMap = {
    novelTitleEl:   el => { el.textContent = novel.title; },
    novelDescEl:    el => { el.textContent = novel.desc || ''; },
    novelChCountEl: el => { el.textContent = `${novChapters.length} فصل`; },
    novelStatusEl:  el => {
      el.textContent = novel.status === 'ongoing' ? 'مستمرة' : 'مكتملة';
      el.className   = `tag ${novel.status === 'ongoing' ? 'status-ongoing' : 'status-completed'}`;
    },
    novelTagsEl: el => {
      el.innerHTML = (novel.tags || []).map(t => `<span class="tag">${escHtml(t)}</span>`).join('');
    },
  };

  Object.entries(fieldMap).forEach(([id, apply]) => {
    const el = document.getElementById(id);
    if (el) apply(el);
  });

  // Action buttons — these start as bare chapter.html links (a11y fallback)
  const startBtn = document.getElementById('startReadBtn');
  const lastBtn  = document.getElementById('lastChapterBtn');

  if (novChapters.length > 0) {
    const first = novChapters[0];
    const last  = novChapters[novChapters.length - 1];
    if (startBtn) startBtn.href = `chapter.html?id=${novel.id}&ch=${first.num}`;
    if (lastBtn)  {
      lastBtn.href        = `chapter.html?id=${novel.id}&ch=${last.num}`;
      lastBtn.textContent = `آخر فصل: ${last.num}`;
    }
  } else {
    // No chapters yet — disable buttons gracefully
    [startBtn, lastBtn].forEach(btn => {
      if (!btn) return;
      btn.removeAttribute('href');
      btn.style.opacity      = '0.4';
      btn.style.pointerEvents = 'none';
      btn.setAttribute('aria-disabled', 'true');
    });
  }
}

/* ── CHAPTERS LIST ─────────────────────────────────────── */
const ITEMS_PER_PAGE = 30;
let currentPage = 1;
let sortAsc     = true;
let searchQuery = '';

function getFiltered() {
  let list = [...novChapters];
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    list = list.filter(c =>
      c.title.toLowerCase().includes(q) || String(c.num).includes(q)
    );
  }
  return sortAsc ? list : list.slice().reverse();
}

function renderChapters() {
  const listEl = document.getElementById('chaptersList');
  const pageEl = document.getElementById('chaptersPagination');
  if (!listEl) return;

  const filtered   = getFiltered();
  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE) || 1;
  // Clamp currentPage in case data changed
  currentPage = Math.min(currentPage, totalPages);
  const page = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const frag = document.createDocumentFragment();

  if (!page.length) {
    const p = document.createElement('div');
    p.style.cssText  = 'padding:40px;text-align:center;color:var(--muted);grid-column:1/-1';
    p.textContent    = searchQuery ? 'لا توجد نتائج مطابقة' : 'لا توجد فصول بعد';
    frag.appendChild(p);
  } else {
    page.forEach(ch => {
      const a       = document.createElement('a');
      a.className   = 'chapter-item';
      a.href        = `chapter.html?id=${novel?.id}&ch=${ch.num}`;
      a.innerHTML   = `
        <div class="chapter-num-badge">${ch.num}</div>
        <div class="chapter-item-info">
          <div class="chapter-item-title">الفصل ${ch.num} — ${escHtml(ch.title)}</div>
          <div class="chapter-item-date">${formatDate(ch.createdAt)}</div>
        </div>
        <div class="chapter-item-arrow">←</div>
      `;
      frag.appendChild(a);
    });
  }

  listEl.innerHTML = '';
  listEl.appendChild(frag);

  // Pagination
  if (!pageEl) return;
  pageEl.innerHTML = '';
  if (totalPages <= 1) return;

  function addPageBtn(label, targetPage, active) {
    const btn       = document.createElement('button');
    btn.className   = 'page-btn' + (active ? ' active' : '');
    btn.textContent = label;
    btn.setAttribute('aria-label', `الصفحة ${targetPage}`);
    btn.addEventListener('click', () => {
      currentPage = targetPage;
      renderChapters();
      document.querySelector('.chapters-container')?.scrollIntoView({ behavior: 'smooth' });
    });
    pageEl.appendChild(btn);
  }

  if (currentPage > 1)          addPageBtn('←', currentPage - 1, false);
  const start = Math.max(1, currentPage - 3);
  const end   = Math.min(totalPages, start + 6);
  for (let i = start; i <= end; i++) addPageBtn(i, i, i === currentPage);
  if (currentPage < totalPages) addPageBtn('→', currentPage + 1, false);
}

/* ── SORT & SEARCH ─────────────────────────────────────── */
const sortAscBtn  = document.getElementById('sortAsc');
const sortDescBtn = document.getElementById('sortDesc');

sortAscBtn?.addEventListener('click', () => {
  if (sortAsc) return;
  sortAsc = true; currentPage = 1;
  sortAscBtn.classList.add('active');
  sortDescBtn?.classList.remove('active');
  renderChapters();
});

sortDescBtn?.addEventListener('click', () => {
  if (!sortAsc) return;
  sortAsc = false; currentPage = 1;
  sortDescBtn.classList.add('active');
  sortAscBtn?.classList.remove('active');
  renderChapters();
});

let searchTimer;
document.getElementById('chapterSearch')?.addEventListener('input', function () {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    searchQuery = this.value.trim();
    currentPage = 1;
    renderChapters();
  }, 300);
});

renderChapters();
