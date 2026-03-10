// ═══════════════════════════════════════════════════════════
//  دار الروايات — Admin Panel JS
// ═══════════════════════════════════════════════════════════

/* ── DB ──────────────────────────────────────────────────── */
const DB = {
  KEYS: {
    novels:   'dar_novels',
    chapters: 'dar_chapters',
    password: 'dar_password',
    settings: 'dar_settings',
    auth:     'dar_auth',
  },

  _read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  },

  _write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch (e) { console.error('Storage write failed:', key, e); }
  },

  getNovels()    { return this._read(this.KEYS.novels,   []); },
  getChapters()  { return this._read(this.KEYS.chapters, []); },
  getSettings()  { return this._read(this.KEYS.settings, { name: 'دار الروايات', desc: 'اكتشف روايات استثنائية' }); },
  getPass()      { return localStorage.getItem(this.KEYS.password) || 'admin123'; },

  saveNovels(d)   { this._write(this.KEYS.novels,   d); },
  saveChapters(d) { this._write(this.KEYS.chapters, d); },
  saveSettings(d) { this._write(this.KEYS.settings, d); },
  savePass(p)     { localStorage.setItem(this.KEYS.password, p); },

  isAuth()  { return sessionStorage.getItem(this.KEYS.auth) === '1'; },
  login()   { sessionStorage.setItem(this.KEYS.auth, '1'); },
  logout()  { sessionStorage.removeItem(this.KEYS.auth); },

  genId()   { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); },

  seed() {
    if (this.getNovels().length > 0) return;
    this.saveNovels([{
      id: 'emperor-code',
      title: 'كود الإمبراطور',
      status: 'ongoing',
      tags: ['حياة ثانية', 'تقنية', 'بناء إمبراطوري'],
      gradient: 'linear-gradient(135deg,#1a0a2e,#2d1b4e,#0d1f3c)',
      desc: 'عاد لين هاو إلى جسده في الثانية والعشرين مع ذكريات عشرين سنة من المستقبل ونظام ذكاء اصطناعي في عقله.',
      createdAt: new Date().toISOString(),
    }]);
    // Seed static chapters with correct num (not id)
    this.saveChapters(STATIC_CHAPTERS.map(c => ({
      id: this.genId(),
      novelId: 'emperor-code',
      num: c.num,
      title: c.title,
      body: c.body,
      createdAt: new Date().toISOString(),
    })));
  },
};

/* ── UI HELPERS ──────────────────────────────────────────── */
let toastTimer;
function toast(msg, type = 'success') {
  clearTimeout(toastTimer);
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className   = `toast ${type} show`;
  toastTimer = setTimeout(() => el.classList.remove('show'), 3000);
}

function modal(title, body, onConfirm) {
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalBody').textContent  = body;
  document.getElementById('modalOverlay').style.display = 'flex';
  // Replace listener each time to avoid stacking
  const confirmBtn = document.getElementById('modalConfirm');
  const newBtn = confirmBtn.cloneNode(true);
  confirmBtn.replaceWith(newBtn);
  newBtn.addEventListener('click', () => { closeModal(); onConfirm(); });
}

function closeModal() {
  document.getElementById('modalOverlay').style.display = 'none';
}

document.getElementById('modalCancel').addEventListener('click', closeModal);
document.getElementById('modalOverlay').addEventListener('click', e => {
  if (e.target === e.currentTarget) closeModal();
});

/* ── LOGIN ───────────────────────────────────────────────── */
function checkAuth() {
  if (!DB.isAuth()) return;
  document.getElementById('loginScreen').style.display = 'none';
  document.getElementById('adminPanel').style.display  = 'flex';
  initAdmin();
}

function doLogin() {
  const passEl = document.getElementById('loginPassword');
  if (passEl.value === DB.getPass()) {
    DB.login();
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('adminPanel').style.display  = 'flex';
    passEl.value = '';
    initAdmin();
  } else {
    toast('كلمة المرور غير صحيحة', 'error');
    passEl.value = '';
    passEl.focus();
  }
}

document.getElementById('loginBtn').addEventListener('click', doLogin);
document.getElementById('loginPassword').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
document.getElementById('logoutBtn').addEventListener('click', () => { DB.logout(); location.reload(); });

/* ── TABS ────────────────────────────────────────────────── */
const TAB_RENDERERS = {
  dashboard: renderDashboard,
  novels:    renderNovelsTable,
  chapters:  renderChaptersTable,
  settings:  renderSettings,
};

document.querySelectorAll('.admin-nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.admin-nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
    TAB_RENDERERS[btn.dataset.tab]?.();
  });
});

/* ── INIT ────────────────────────────────────────────────── */
function initAdmin() {
  DB.seed();
  document.getElementById('dashDate').textContent = new Date().toLocaleDateString('ar-SA', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });
  renderDashboard();
  initNovelsTab();
  initChaptersTab();
  initSettingsTab();
}

/* ── DASHBOARD ───────────────────────────────────────────── */
function renderDashboard() {
  const novels   = DB.getNovels();
  const chapters = DB.getChapters();

  document.getElementById('statNovels').textContent    = novels.length;
  document.getElementById('statChapters').textContent  = chapters.length;
  document.getElementById('statCompleted').textContent = novels.filter(n => n.status === 'completed').length;
  document.getElementById('statOngoing').textContent   = novels.filter(n => n.status === 'ongoing').length;

  function renderRecentList(elId, items, renderItem, emptyMsg) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.innerHTML = items.length
      ? items.map(renderItem).join('')
      : `<p style="color:var(--muted);font-size:.85rem">${emptyMsg}</p>`;
  }

  const latestNovels = [...novels].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
  renderRecentList('recentNovels', latestNovels, n => `
    <div class="recent-item">
      <div class="recent-item-title">${escHtml(n.title)}</div>
      <div class="recent-item-meta">${formatDate(n.createdAt)}</div>
    </div>`, 'لا توجد روايات بعد');

  const latestChaps = [...chapters].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
  renderRecentList('recentChapters', latestChaps, c => {
    const novel = novels.find(n => n.id === c.novelId);
    return `
      <div class="recent-item">
        <div class="recent-item-title">ف${c.num} — ${escHtml(c.title)}</div>
        <div class="recent-item-meta">${novel ? escHtml(novel.title) : '—'}</div>
      </div>`;
  }, 'لا توجد فصول بعد');
}

/* ══════════════════════════════════════════════════════════
   NOVELS TAB
══════════════════════════════════════════════════════════ */
let editingNovelId = null;

function initNovelsTab() {
  document.getElementById('addNovelBtn').addEventListener('click', () => openNovelForm(null));
  document.getElementById('cancelNovelBtn').addEventListener('click', closeNovelForm);
  document.getElementById('saveNovelBtn').addEventListener('click', saveNovel);

  document.querySelectorAll('.color-preset').forEach(el => {
    el.addEventListener('click', () => {
      document.querySelectorAll('.color-preset').forEach(e => e.classList.remove('active'));
      el.classList.add('active');
      document.getElementById('novelGradient').value = el.dataset.gradient;
    });
  });

  renderNovelsTable();
}

function openNovelForm(novelId) {
  editingNovelId = novelId || null;
  const isEdit = Boolean(novelId);

  if (isEdit) {
    const novel = DB.getNovels().find(n => n.id === novelId);
    if (!novel) return;
    document.getElementById('novelTitle').value    = novel.title;
    document.getElementById('novelStatus').value   = novel.status;
    document.getElementById('novelTags').value     = (novel.tags || []).join(', ');
    document.getElementById('novelDesc').value     = novel.desc || '';
    document.getElementById('novelGradient').value = novel.gradient;
    document.querySelectorAll('.color-preset').forEach(el => {
      el.classList.toggle('active', el.dataset.gradient === novel.gradient);
    });
  } else {
    document.getElementById('novelTitle').value    = '';
    document.getElementById('novelStatus').value   = 'ongoing';
    document.getElementById('novelTags').value     = '';
    document.getElementById('novelDesc').value     = '';
    document.getElementById('novelGradient').value = 'linear-gradient(135deg,#1a0a2e,#2d1b4e,#0d1f3c)';
    document.querySelectorAll('.color-preset').forEach((el, i) => el.classList.toggle('active', i === 0));
  }

  document.getElementById('novelFormTitle').textContent = isEdit ? 'تعديل الرواية' : 'إضافة رواية جديدة';
  const form = document.getElementById('novelForm');
  form.style.display = 'block';
  form.scrollIntoView({ behavior: 'smooth' });
}

function closeNovelForm() {
  document.getElementById('novelForm').style.display = 'none';
  editingNovelId = null;
}

function saveNovel() {
  const title    = document.getElementById('novelTitle').value.trim();
  const status   = document.getElementById('novelStatus').value;
  const tagsRaw  = document.getElementById('novelTags').value.trim();
  const desc     = document.getElementById('novelDesc').value.trim();
  const gradient = document.getElementById('novelGradient').value;

  if (!title) { toast('يرجى كتابة عنوان الرواية', 'error'); return; }

  const tags   = tagsRaw ? tagsRaw.split(',').map(t => t.trim()).filter(Boolean) : [];
  const novels = DB.getNovels();

  if (editingNovelId) {
    const idx = novels.findIndex(n => n.id === editingNovelId);
    if (idx !== -1) novels[idx] = { ...novels[idx], title, status, tags, desc, gradient };
    toast('✅ تم تحديث الرواية');
  } else {
    const id = Date.now().toString(36); // Simple unique ID
    novels.push({ id, title, status, tags, desc, gradient, createdAt: new Date().toISOString() });
    toast('✅ تمت إضافة الرواية');
  }

  DB.saveNovels(novels);
  closeNovelForm();
  renderNovelsTable();
  updateNovelSelects();
}

function renderNovelsTable() {
  const novels   = DB.getNovels();
  const chapters = DB.getChapters();
  const tbody    = document.getElementById('novelsTableBody');
  const empty    = document.getElementById('novelsEmpty');

  empty.style.display  = novels.length ? 'none' : 'block';
  if (!novels.length) { tbody.innerHTML = ''; return; }

  tbody.innerHTML = novels.map(n => {
    const chCount   = chapters.filter(c => c.novelId === n.id).length;
    const statusHtml = n.status === 'ongoing'
      ? '<span style="color:var(--green)">مستمرة</span>'
      : '<span style="color:#9090e8">مكتملة</span>';
    const tagsHtml  = (n.tags || []).map(t => `<span class="tag" style="font-size:.72rem">${escHtml(t)}</span>`).join(' ');

    return `
      <tr>
        <td><div class="table-cover" style="background:${n.gradient}">${escHtml(n.title.slice(0, 8))}</div></td>
        <td class="table-title">${escHtml(n.title)}</td>
        <td>${chCount} فصل</td>
        <td>${statusHtml}</td>
        <td>${tagsHtml || '—'}</td>
        <td>
          <div class="table-actions">
            <button class="tbl-btn" data-action="edit-novel" data-id="${escHtml(n.id)}">✏ تعديل</button>
            <button class="tbl-btn del" data-action="delete-novel" data-id="${escHtml(n.id)}">🗑 حذف</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// Event delegation — no inline onclick
document.getElementById('novelsTableBody').addEventListener('click', e => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const { action, id } = btn.dataset;
  if (action === 'edit-novel')   openNovelForm(id);
  if (action === 'delete-novel') confirmDeleteNovel(id);
});

function confirmDeleteNovel(id) {
  const novel = DB.getNovels().find(n => n.id === id);
  if (!novel) return;
  modal('حذف الرواية', `هل أنت متأكد من حذف "${novel.title}"؟ سيتم حذف جميع فصولها أيضاً.`, () => {
    DB.saveNovels(DB.getNovels().filter(n => n.id !== id));
    DB.saveChapters(DB.getChapters().filter(c => c.novelId !== id));
    renderNovelsTable();
    renderChaptersTable();
    updateNovelSelects();
    toast('🗑 تم حذف الرواية');
  });
}

/* ══════════════════════════════════════════════════════════
   CHAPTERS TAB
══════════════════════════════════════════════════════════ */
let editingChapterId = null;
let chaptersFilter   = 'all';

function initChaptersTab() {
  document.getElementById('addChapterBtn').addEventListener('click', () => openChapterForm(null));
  document.getElementById('cancelChapterBtn').addEventListener('click', closeChapterForm);
  document.getElementById('saveChapterBtn').addEventListener('click', saveChapter);
  document.getElementById('chapterNovelId').addEventListener('change', autoFillChapterNum);
  document.getElementById('chapterFilterNovel').addEventListener('change', function () {
    chaptersFilter = this.value;
    renderChaptersTable();
  });

  document.querySelectorAll('.editor-btn').forEach(btn => {
    btn.addEventListener('click', () => insertEditorTag(btn.dataset.tag));
  });

  updateNovelSelects();
  renderChaptersTable();
}

function insertEditorTag(tag) {
  const area  = document.getElementById('chapterBody');
  const start = area.selectionStart;
  const end   = area.selectionEnd;
  const sel   = area.value.slice(start, end);
  const inserts = {
    'p':          `\n\n${sel || 'نص الفقرة هنا'}\n\n`,
    'dialogue':   `"${sel || 'الحوار هنا'}"`,
    'scene-break':`\n\n✦ ✧ ✦\n\n`,
    'system-box': `\n\n[نظام: ${sel || 'محتوى مربع النظام'}]\n\n`,
  };
  const insert = inserts[tag] || '';
  area.value = area.value.slice(0, start) + insert + area.value.slice(end);
  area.focus();
  area.selectionStart = area.selectionEnd = start + insert.length;
}

function updateNovelSelects() {
  const novels = DB.getNovels();
  ['chapterNovelId', 'chapterFilterNovel'].forEach(id => {
    const sel = document.getElementById(id);
    if (!sel) return;
    const isFilter = id === 'chapterFilterNovel';
    const current  = sel.value;
    sel.innerHTML  = isFilter ? '<option value="all">جميع الروايات</option>' : '';
    novels.forEach(n => {
      const opt = document.createElement('option');
      opt.value = n.id; opt.textContent = n.title;
      sel.appendChild(opt);
    });
    if (current) sel.value = current;
  });
}

function autoFillChapterNum() {
  if (editingChapterId) return;
  const novelId = document.getElementById('chapterNovelId').value;
  if (!novelId) return;
  const chapters = DB.getChapters().filter(c => c.novelId === novelId);
  const maxNum   = chapters.reduce((m, c) => Math.max(m, c.num || 0), 0);
  document.getElementById('chapterNum').value = maxNum + 1;
}

function openChapterForm(chapterId) {
  editingChapterId = chapterId;

  if (chapterId) {
    const ch = DB.getChapters().find(c => c.id === chapterId);
    if (!ch) return;
    document.getElementById('chapterNovelId').value = ch.novelId;
    document.getElementById('chapterNum').value     = ch.num;
    document.getElementById('chapterTitle').value   = ch.title;
    // Strip HTML for editing
    const tmp = document.createElement('div');
    tmp.innerHTML = ch.body;
    document.getElementById('chapterBody').value = tmp.innerText || tmp.textContent;
    document.getElementById('chapterFormTitle').textContent = 'تعديل الفصل';
  } else {
    document.getElementById('chapterNum').value   = '';
    document.getElementById('chapterTitle').value = '';
    document.getElementById('chapterBody').value  = '';
    const novels = DB.getNovels();
    if (novels.length) document.getElementById('chapterNovelId').value = novels[0].id;
    document.getElementById('chapterFormTitle').textContent = 'إضافة فصل جديد';
    autoFillChapterNum();
  }

  const form = document.getElementById('chapterForm');
  form.style.display = 'block';
  form.scrollIntoView({ behavior: 'smooth' });
}

function closeChapterForm() {
  document.getElementById('chapterForm').style.display = 'none';
  editingChapterId = null;
}

function plainTextToHtml(raw) {
  return raw
    .replace(/\n\n✦ ✧ ✦\n\n/g, '\n\n__SCENEBREAK__\n\n')
    .replace(/\[نظام: ([^\]]+)\]/g, '__SYSBOX__$1__ENDSYS__')
    .split(/\n\s*\n/)
    .map(para => {
      para = para.trim();
      if (!para) return '';
      if (para === '__SCENEBREAK__') return '<div class="scene-break">✦ ✧ ✦</div>';
      const sysMatch = para.match(/^__SYSBOX__([\s\S]+)__ENDSYS__$/);
      if (sysMatch) return `<div class="system-box"><div class="system-box-title">[ نظام NOVA ]</div>${escHtml(sysMatch[1])}</div>`;
      para = para.replace(/"([^"]+)"/g, '<span class="dialogue">"$1"</span>');
      return `<p>${para}</p>`;
    })
    .filter(Boolean)
    .join('\n');
}

function saveChapter() {
  const novelId = document.getElementById('chapterNovelId').value;
  const num     = parseInt(document.getElementById('chapterNum').value, 10);
  const title   = document.getElementById('chapterTitle').value.trim();
  const rawBody = document.getElementById('chapterBody').value.trim();

  if (!novelId)        { toast('يرجى اختيار الرواية', 'error');      return; }
  if (!num || isNaN(num)) { toast('يرجى كتابة رقم الفصل', 'error'); return; }
  if (!title)          { toast('يرجى كتابة عنوان الفصل', 'error');   return; }
  if (!rawBody)        { toast('يرجى كتابة نص الفصل', 'error');      return; }

  const body     = plainTextToHtml(rawBody);
  const chapters = DB.getChapters();

  if (editingChapterId) {
    const idx = chapters.findIndex(c => c.id === editingChapterId);
    if (idx !== -1) chapters[idx] = { ...chapters[idx], novelId, num, title, body };
    toast('✅ تم تحديث الفصل');
  } else {
    const dup = chapters.find(c => c.novelId === novelId && c.num === num);
    if (dup) { toast(`الفصل ${num} موجود بالفعل في هذه الرواية`, 'error'); return; }
    chapters.push({ id: DB.genId(), novelId, num, title, body, createdAt: new Date().toISOString() });
    toast('✅ تم نشر الفصل');
  }

  DB.saveChapters(chapters);
  closeChapterForm();
  renderChaptersTable();
  renderNovelsTable();
}

function renderChaptersTable() {
  let chapters = DB.getChapters();
  const novels = DB.getNovels();

  if (chaptersFilter !== 'all') chapters = chapters.filter(c => c.novelId === chaptersFilter);

  chapters.sort((a, b) => a.novelId.localeCompare(b.novelId) || a.num - b.num);

  const tbody = document.getElementById('chaptersTableBody');
  const empty = document.getElementById('chaptersEmpty');

  empty.style.display = chapters.length ? 'none' : 'block';
  if (!chapters.length) { tbody.innerHTML = ''; return; }

  tbody.innerHTML = chapters.map(c => {
    const novel = novels.find(n => n.id === c.novelId);
    return `
      <tr>
        <td><div class="chapter-num-badge" style="display:inline-flex">${c.num}</div></td>
        <td style="color:var(--txt2);font-size:.85rem">${novel ? escHtml(novel.title) : '—'}</td>
        <td class="table-title">${escHtml(c.title)}</td>
        <td style="font-size:.8rem;color:var(--muted)">${formatDate(c.createdAt)}</td>
        <td>
          <div class="table-actions">
            <button class="tbl-btn" data-action="edit-chapter" data-id="${escHtml(c.id)}">✏ تعديل</button>
            <button class="tbl-btn del" data-action="delete-chapter" data-id="${escHtml(c.id)}">🗑 حذف</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// Event delegation — no inline onclick
document.getElementById('chaptersTableBody').addEventListener('click', e => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const { action, id } = btn.dataset;
  if (action === 'edit-chapter')   openChapterForm(id);
  if (action === 'delete-chapter') confirmDeleteChapter(id);
});

function confirmDeleteChapter(id) {
  const ch = DB.getChapters().find(c => c.id === id);
  if (!ch) return;
  modal('حذف الفصل', `هل أنت متأكد من حذف الفصل ${ch.num} — "${ch.title}"؟`, () => {
    DB.saveChapters(DB.getChapters().filter(c => c.id !== id));
    renderChaptersTable();
    toast('🗑 تم حذف الفصل');
  });
}

/* ══════════════════════════════════════════════════════════
   SETTINGS TAB
══════════════════════════════════════════════════════════ */
function renderSettings() {
  const s = DB.getSettings();
  document.getElementById('siteName').value = s.name || '';
  document.getElementById('siteDesc').value = s.desc || '';
}

function initSettingsTab() {
  document.getElementById('saveSiteSettings').addEventListener('click', () => {
    DB.saveSettings({
      name: document.getElementById('siteName').value.trim() || 'دار الروايات',
      desc: document.getElementById('siteDesc').value.trim(),
    });
    toast('✅ تم حفظ الإعدادات');
  });

  document.getElementById('changePassBtn').addEventListener('click', () => {
    const cur  = document.getElementById('currentPass').value;
    const nw   = document.getElementById('newPass').value;
    const conf = document.getElementById('confirmPass').value;

    if (cur !== DB.getPass())  { toast('كلمة المرور الحالية غير صحيحة', 'error'); return; }
    if (!nw)                   { toast('يرجى كتابة كلمة المرور الجديدة', 'error'); return; }
    if (nw !== conf)           { toast('كلمتا المرور غير متطابقتين', 'error'); return; }
    if (nw.length < 6)         { toast('كلمة المرور يجب أن تكون 6 أحرف على الأقل', 'error'); return; }

    DB.savePass(nw);
    ['currentPass', 'newPass', 'confirmPass'].forEach(id => {
      document.getElementById(id).value = '';
    });
    toast('✅ تم تغيير كلمة المرور');
  });

  document.getElementById('clearAllBtn').addEventListener('click', () => {
    modal('حذف جميع البيانات', 'سيتم حذف جميع الروايات والفصول والإعدادات. هذا الإجراء لا يمكن التراجع عنه!', () => {
      [DB.KEYS.novels, DB.KEYS.chapters, DB.KEYS.settings].forEach(k => localStorage.removeItem(k));
      toast('تم حذف جميع البيانات');
      setTimeout(() => location.reload(), 1000);
    });
  });
}

/* ── BOOTSTRAP ────────────────────────────────────────────── */
checkAuth();
