// ═══════════════════════════════════════════════
//  دار الروايات — Chapter Reading Page JS
// ═══════════════════════════════════════════════

initParticles(45);

/* ── SETUP ─────────────────────────────────────────────── */
const params      = new URLSearchParams(window.location.search);
const novelId     = params.get('id') || 'emperor-code';
let   currentNum  = parseInt(params.get('ch'), 10) || 1;

const allChapters = getStoredChapters()
  .filter(c => c.novelId === novelId)
  .sort((a, b) => a.num - b.num);

// Cache DOM references — all resolved once
const DOM = {
  title:       document.getElementById('chapterTitle'),
  body:        document.getElementById('chapterBody'),
  chapterNum:  document.getElementById('chapterNum'),      // now has id
  toolbarTitle:document.getElementById('toolbarTitle'),
  prevBtn:     document.getElementById('prevChapter'),
  nextBtn:     document.getElementById('nextChapter'),
  prevTitle:   document.getElementById('prevTitle'),
  nextTitle:   document.getElementById('nextTitle'),
  homeLink:    document.querySelector('.chapter-nav-home'),
  toolbarBack: document.querySelector('.toolbar-back'),
  progressFill:document.getElementById('progressFill'),
  scrollTopBtn:document.getElementById('scrollTop'),
};

/* ── LOAD CHAPTER ──────────────────────────────────────── */
function loadChapter(num) {
  const ch = allChapters.find(c => c.num === num);
  if (!ch) {
    // Fallback: load first available chapter
    const first = allChapters[0];
    if (first) loadChapter(first.num);
    return;
  }
  currentNum = num;

  document.title = `الفصل ${num} — ${ch.title}`;
  if (DOM.chapterNum)   DOM.chapterNum.textContent   = `الفصل ${num}`;
  if (DOM.title)        DOM.title.textContent        = ch.title;
  if (DOM.toolbarTitle) DOM.toolbarTitle.textContent = `الفصل ${num} — ${ch.title}`;
  if (DOM.body)         DOM.body.innerHTML           = ch.body;

  const prev = allChapters.find(c => c.num === num - 1) ?? null;
  const next = allChapters.find(c => c.num === num + 1) ?? null;
  setNavBtn(DOM.prevBtn, DOM.prevTitle, prev);
  setNavBtn(DOM.nextBtn, DOM.nextTitle, next);

  if (DOM.homeLink)    DOM.homeLink.href    = `novel.html?id=${novelId}`;
  if (DOM.toolbarBack) DOM.toolbarBack.href = `novel.html?id=${novelId}`;

  // replaceState keeps the URL current without breaking back-button history
  history.replaceState({ num }, '', `chapter.html?id=${novelId}&ch=${num}`);

  window.scrollTo({ top: 0, behavior: 'smooth' });
  loadComments(num);
}

function setNavBtn(btn, titleEl, chapter) {
  if (!btn) return;
  if (chapter) {
    btn.href                = `chapter.html?id=${novelId}&ch=${chapter.num}`;
    btn.style.opacity       = '';
    btn.style.pointerEvents = '';
    btn.setAttribute('aria-disabled', 'false');
    if (titleEl) titleEl.textContent = chapter.title;
  } else {
    btn.removeAttribute('href');
    btn.style.opacity       = '0.3';
    btn.style.pointerEvents = 'none';
    btn.setAttribute('aria-disabled', 'true');
    if (titleEl) titleEl.textContent = '—';
  }
}

/* ── READING PROGRESS ──────────────────────────────────── */
let lastScrollY = 0;

window.addEventListener('scroll', () => {
  const { scrollY } = window;
  const total = document.documentElement.scrollHeight - window.innerHeight;

  if (DOM.progressFill)
    DOM.progressFill.style.width = (total > 0 ? Math.min(scrollY / total * 100, 100) : 0) + '%';

  DOM.scrollTopBtn?.classList.toggle('visible', scrollY > 300);
  lastScrollY = scrollY;
}, { passive: true });

DOM.scrollTopBtn?.addEventListener('click', () =>
  window.scrollTo({ top: 0, behavior: 'smooth' })
);

/* ── FONT SIZE ─────────────────────────────────────────── */
const FONT_MIN  = 0.85;
const FONT_MAX  = 1.60;
const FONT_STEP = 0.08;
let fontSize = Math.min(FONT_MAX, Math.max(FONT_MIN,
  parseFloat(localStorage.getItem('dar_fontSize') || '1.08')
));

function applyFont() {
  fontSize = Math.round(fontSize * 100) / 100;
  document.documentElement.style.setProperty('--reading-size', fontSize + 'rem');
  localStorage.setItem('dar_fontSize', fontSize);
}

document.getElementById('fontIncBtn')?.addEventListener('click', () => {
  if (fontSize < FONT_MAX) { fontSize = Math.min(FONT_MAX, fontSize + FONT_STEP); applyFont(); }
});
document.getElementById('fontDecBtn')?.addEventListener('click', () => {
  if (fontSize > FONT_MIN) { fontSize = Math.max(FONT_MIN, fontSize - FONT_STEP); applyFont(); }
});

applyFont();

/* ── THEME ─────────────────────────────────────────────── */
const THEMES = [
  { cls: '',            icon: '☀' },   // dark (default)
  { cls: 'theme-sepia', icon: '📜' },
  { cls: 'theme-light', icon: '🌙' },
];
let themeIdx = parseInt(localStorage.getItem('dar_theme') || '0', 10);
if (themeIdx < 0 || themeIdx >= THEMES.length) themeIdx = 0;

function applyTheme() {
  document.body.classList.remove(...THEMES.map(t => t.cls).filter(Boolean));
  const theme = THEMES[themeIdx];
  if (theme.cls) document.body.classList.add(theme.cls);
  const btn = document.getElementById('themeBtn');
  if (btn) btn.textContent = theme.icon;
  localStorage.setItem('dar_theme', themeIdx);
}

document.getElementById('themeBtn')?.addEventListener('click', () => {
  themeIdx = (themeIdx + 1) % THEMES.length;
  applyTheme();
});

applyTheme();

/* ── COMMENTS ──────────────────────────────────────────── */
function commentsKey(num) { return `dar_comments_${novelId}_${num}`; }

function readComments(num) {
  try { return JSON.parse(localStorage.getItem(commentsKey(num)) || '[]'); }
  catch (e) { return []; }
}

function loadComments(num) {
  const listEl = document.getElementById('commentsList');
  if (!listEl) return;

  const saved = readComments(num);

  if (!saved.length) {
    listEl.innerHTML = '<p style="color:var(--muted);font-size:.88rem;text-align:center;padding:20px">لا توجد تعليقات بعد.</p>';
    return;
  }

  const frag = document.createDocumentFragment();
  saved.forEach(c => {
    const card = document.createElement('div');
    card.className = 'comment-card';
    card.innerHTML = `
      <div class="comment-card-author">${escHtml(c.name)}</div>
      <div class="comment-card-text">${escHtml(c.text)}</div>
      <div class="comment-card-date">${escHtml(c.date)}</div>
    `;
    frag.appendChild(card);
  });

  listEl.innerHTML = '';
  listEl.appendChild(frag);
}

document.getElementById('commentSubmit')?.addEventListener('click', () => {
  const nameEl = document.getElementById('commentName');
  const textEl = document.getElementById('commentText');
  const hintEl = document.getElementById('commentHint');
  const name   = nameEl?.value.trim();
  const text   = textEl?.value.trim();

  if (!name || !text) {
    if (hintEl) { hintEl.textContent = 'يرجى كتابة اسمك وتعليقك'; hintEl.style.display = 'block'; }
    return;
  }

  if (hintEl) hintEl.style.display = 'none';

  const data = readComments(currentNum);
  data.push({
    name,
    text,
    date: new Date().toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' }),
  });

  try {
    localStorage.setItem(commentsKey(currentNum), JSON.stringify(data));
  } catch (e) {
    if (hintEl) { hintEl.textContent = 'تعذّر حفظ التعليق'; hintEl.style.display = 'block'; }
    return;
  }

  if (nameEl) nameEl.value = '';
  if (textEl) textEl.value = '';
  loadComments(currentNum);
});

/* ── KEYBOARD NAV ──────────────────────────────────────── */
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  if (e.altKey || e.ctrlKey || e.metaKey) return; // don't intercept browser shortcuts

  if (e.key === 'ArrowLeft'  || e.key === 'ArrowDown') {
    const next = allChapters.find(c => c.num === currentNum + 1);
    if (next) { e.preventDefault(); loadChapter(next.num); }
  }
  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
    const prev = allChapters.find(c => c.num === currentNum - 1);
    if (prev) { e.preventDefault(); loadChapter(prev.num); }
  }
});

/* ── INIT ──────────────────────────────────────────────── */
loadChapter(currentNum);
