// ═══════════════════════════════════════════════════════════
//  دار الروايات — Data Layer
//  Reads from localStorage with static fallback
// ═══════════════════════════════════════════════════════════

const STATIC_NOVELS = [
  {
    id: 'emperor-code',
    title: 'كود الإمبراطور',
    status: 'ongoing',
    tags: ['حياة ثانية', 'تقنية', 'بناء إمبراطوري'],
    gradient: 'linear-gradient(135deg, #1a0a2e, #2d1b4e, #0d1f3c)',
    desc: 'عاد لين هاو إلى جسده في الثانية والعشرين مع ذكريات عشرين سنة من المستقبل ونظام ذكاء اصطناعي في عقله.',
    createdAt: '2025-01-01T00:00:00.000Z',
  },
];

const STATIC_CHAPTERS = [
  {
    id: 'ch1', novelId: 'emperor-code', num: 1, title: 'العودة',
    createdAt: '2025-01-01T00:00:00.000Z',
    body: `<p>رنّ صوت كالرعد في رأسه ليين هاو.</p><p>ثمّ الألم — صاعقاً، شاملاً — اخترق كلّ خلية في جسده. وعندما انتهى كلّ شيء، فتح ليين هاو عينيه ببطء.</p><p>سقف أبيض. مألوف. سقف غرفته في سكن جامعة شنغهاي للتقنية.</p><div class="scene-break">✦ ✧ ✦</div><p>جلس ببطء، يتحسّس جسده بيدين مرتجفتين. نهض وتوجّه نحو المرآة.</p><div class="system-box"><div class="system-box-title">[ نظام NOVA — تهيئة مكتملة ]</div>المستخدم: ليين هاو<br/>التاريخ: ١٥ سبتمبر ٢٠٠٣<br/>الموقع: شنغهاي، الصين<br/>الحالة: ✓ نشط</div><p>توقّف قلبه للحظة.</p><p><span class="dialogue">"حسناً يا نوفا،"</span> قالها همساً. <span class="dialogue">"لنبدأ من الصفر."</span></p>`
  },
  {
    id: 'ch2', novelId: 'emperor-code', num: 2, title: 'نوفا',
    createdAt: '2025-01-03T00:00:00.000Z',
    body: `<p>جلس ليين هاو أمام الحاسوب القديم وفتح مجلد ملاحظاته الفارغ.</p><p>كتب ثلاث كلمات: <strong>ما الذي تستطيع فعله؟</strong></p><div class="system-box"><div class="system-box-title">[ NOVA — استجابة ]</div>أستطيع معالجة المعلومات.<br/>أستطيع تحليل الأنماط وتقديم توصيات.<br/>أستطيع تذكّر كلّ ما تشاركه معي.<br/><br/>ما الذي تحتاجه؟</div><p><span class="dialogue">"أريد أن أبني شركة تقنية. في شنغهاي. الآن."</span></p><div class="system-box"><div class="system-box-title">[ NOVA — تقييم أولي ]</div>المشكلة الفورية: رأس المال.<br/>رصيدك الحالي: ٢٨٠ يوان.<br/>اقتراح: حدِّد مصدر التمويل أولاً.</div><p>ابتسم ليين هاو. للمرة الأولى منذ زمن طويل، شعر بشيء يشبه الإثارة.</p>`
  },
  {
    id: 'ch3', novelId: 'emperor-code', num: 3, title: 'البداية الحقيقية',
    createdAt: '2025-01-06T00:00:00.000Z',
    body: `<p>في المقهى الصغير قرب البوابة الشرقية، كان ليين هاو يجلس وأمامه ورقة مليئة بالأرقام.</p><div class="system-box"><div class="system-box-title">[ NOVA — تحليل مقارن ]</div>الخيار الأول: عالي العائد، منخفض الاحتمال.<br/>الخيار الثالث: يبني ما تحتاجه: سمعة، علاقات، فريق.<br/><br/>توصية: ابدأ بالثالث.</div><p>أخذ رشفة من القهوة الباردة. كان ذهنه يرسم خريطة السنوات العشرين القادمة بهدوء.</p>`
  },
];

// ── Safe localStorage helpers ──────────────────────────────
function _readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return (Array.isArray(parsed) ? parsed.length > 0 : parsed !== null) ? parsed : fallback;
  } catch (e) {
    return fallback;
  }
}

function getStoredNovels()   { return _readStorage('dar_novels',   STATIC_NOVELS); }
function getStoredChapters() { return _readStorage('dar_chapters', STATIC_CHAPTERS); }
function getSiteSettings()   {
  return _readStorage('dar_settings', {
    name: 'دار الروايات',
    desc: 'اكتشف روايات استثنائية، من الحياة الثانية إلى البناء الإمبراطوري',
  });
}

// ── Shared utilities ───────────────────────────────────────
function escHtml(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' });
}

// ── Shared particles initialiser ──────────────────────────
function initParticles(count) {
  const canvas = document.getElementById('particles');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W, H;
  const ps = [];

  function resize() { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; }

  function Particle() {
    this.respawn = function () {
      this.x       = Math.random() * W;
      this.y       = H + 5;
      this.size    = Math.random() * 1.4 + 0.3;
      this.speedY  = -(Math.random() * 0.35 + 0.1);
      this.speedX  = (Math.random() - 0.5) * 0.18;
      this.opacity = Math.random() * 0.45 + 0.1;
      this.life    = 0;
      this.maxLife = Math.random() * 280 + 120;
    };
    this.respawn();
    // Scatter on first frame instead of all starting at the bottom
    this.y    = Math.random() * H;
    this.life = Math.random() * this.maxLife;
  }

  Particle.prototype.update = function () {
    this.x += this.speedX;
    this.y += this.speedY;
    this.life++;
    if (this.life > this.maxLife) this.respawn();
  };

  Particle.prototype.draw = function () {
    const t = this.life / this.maxLife;
    const fade = t < 0.1 ? t / 0.1 : t > 0.9 ? (1 - t) / 0.1 : 1;
    ctx.globalAlpha = this.opacity * fade;
    ctx.fillStyle   = '#c8903a';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
  };

  resize();
  for (let i = 0; i < count; i++) ps.push(new Particle());

  (function animate() {
    ctx.clearRect(0, 0, W, H);
    ps.forEach(p => { p.update(); p.draw(); });
    ctx.globalAlpha = 1;
    requestAnimationFrame(animate);
  })();

  window.addEventListener('resize', resize);
}
