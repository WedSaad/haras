/* =====================================================================
   نسخة «المصفوفة النقطية» — محرك نقاط LED وسلوك الصفحة
   - المشهد الرئيسي: شبكة نقاط يتشكّل منها شعار تحت شعاع ضوء، ويتحوّل مع التمرير
   - شاشات صغيرة: أرقام وتواريخ وأعمدة بنقاط مضيئة
   ===================================================================== */
(async () => {
  'use strict';
  const root = document.documentElement;
  root.classList.add('js');
  const params = new URLSearchParams(location.search);
  const assetBase = document.currentScript ? new URL('.', document.currentScript.src).href : './';
  // وضع اللمس: لا يوجد مرور بالماوس. (?touch=1 وإطار معاينة الجوال يحاكيانه من الكمبيوتر، ويبقى مع التنقل داخل الإطار)
  const TOUCH = !matchMedia('(hover: hover)').matches || params.get('touch') === '1' || window.name === 'mx-phone';
  // ?theme=black يعرض الألوان السابقة للمقارنة
  if (params.get('theme') === 'black') root.dataset.theme = 'black';

  // ?motion=off يعرض نسخة «تقليل الحركة» للمعاينة
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || params.get('motion') === 'off';
  const css = n => getComputedStyle(root).getPropertyValue(n).trim();
  const hexRgb = h => {
    h = h.replace('#', '');
    if (h.length === 3) h = [...h].map(c => c + c).join('');
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  };
  const ACC = hexRgb(css('--accent') || '#d6ba95');
  const COL = {
    deep: css('--deep') || '#001c1a', mist: css('--mist') || '#faf8f3', green: css('--accent-ink') || '#00635d',
    a: css('--dot-a') || '#d6ba95', b: css('--dot-b') || '#1a9388',
  };
  const acc = a => `rgba(${ACC[0]},${ACC[1]},${ACC[2]},${a.toFixed(3)})`;
  // لون ثانٍ يُدمج مع الرملي (إن وُجد): k=0 رملي، k=1 اللون الثاني، ويميل للأبيض عند اشتداد السطوع
  const MIXED = !!css('--accent-2');
  const ACC2 = MIXED ? hexRgb(css('--accent-2')) : ACC;
  const acc2 = a => `rgba(${ACC2[0]},${ACC2[1]},${ACC2[2]},${a.toFixed(3)})`;
  const led2 = (v, k) => {
    const w = clamp((v - 0.95) / 0.6), c = j => { const q = ACC[j] + (ACC2[j] - ACC[j]) * clamp(k); return Math.round(q + (255 - q) * w); };
    return `rgba(${c(0)},${c(1)},${c(2)},${clamp(v).toFixed(3)})`;
  };
  const INK = hexRgb(css('--ink') || '#0a2a27'), SANDC = hexRgb(COL.a);
  // نقاط الإبراز في الانتقال بين الأقسام بألوان شعار الوزارة: سماوي، أزرق، بني
  const WAVE = { cols: [css('--wave-a') || '#77B4DD', css('--wave-b') || '#2364A7', css('--wave-c') || '#DAAA72'], cut: [0.1, 0.2, 0.3] };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); };
  // لون النقطة: لون الإبراز، ويميل للأبيض كلما اشتدّ السطوع
  const ledColor = v => {
    const w = clamp((v - 0.85) / 0.6);
    const r = Math.round(ACC[0] + (255 - ACC[0]) * w);
    const g = Math.round(ACC[1] + (255 - ACC[1]) * w);
    const b = Math.round(ACC[2] + (255 - ACC[2]) * w);
    return `rgba(${r},${g},${b},${clamp(v).toFixed(3)})`;
  };
  const TAU = Math.PI * 2;
  const pxRatio = () => Math.min(window.devicePixelRatio || 1, 2);

  /* ---------- محرّك واحد لكل الرسوم المتحركة: يرسم الظاهر منها فقط ---------- */
  const anims = [];
  let lastRaf = 0, lastTick = 0;
  const inView = el => { const r = el.getBoundingClientRect(); return r.bottom > -80 && r.top < innerHeight + 80; };
  const addAnim = (el, build, draw, onShow) => anims.push({ el, build, draw, onShow, visible: false, shown: false });
  const reveal = (a, now) => { if (!a.shown) { a.shown = true; if (a.onShow) a.onShow(now); } };

  /* ---------- خط أرقام 5×7 ---------- */
  const GLYPHS = {
    '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
    '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
    '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
    '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
    '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
    '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
    '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
    '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
    '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
    '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
    ':': ['00000', '00100', '00100', '00000', '00100', '00100', '00000'],
    '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
    'E': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    'N': ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
    'A': ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    'B': ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
    'C': ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
    'D': ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
    'F': ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
    'X': ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
    ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  };
  const textMask = (str, cols, rows) => {
    const m = new Float32Array(cols * rows);
    const chars = [...String(str)];
    const width = chars.length * 5 + (chars.length - 1);
    const x0 = Math.floor((cols - width) / 2), y0 = Math.floor((rows - 7) / 2);
    chars.forEach((ch, gi) => {
      const g = GLYPHS[ch] || GLYPHS[' '];
      for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) {
        if (g[r][c] !== '1') continue;
        const x = x0 + gi * 6 + c, y = y0 + r;
        if (x >= 0 && x < cols && y >= 0 && y < rows) m[y * cols + x] = 1;
      }
    });
    return m;
  };
  // أعمدة تصاعدية (من اليمين لليسار): k أعمدة مضيئة والباقي خافت
  const barsMask = (cols, rows, k) => {
    const m = new Float32Array(cols * rows);
    const heights = [2, 4, 6, 8];
    for (let j = 0; j < 4; j++) {
      const x0 = cols - 4 - j * 4;           // j=0 أقصر عمود على اليمين
      const hgt = Math.min(rows - 1, heights[j]);
      for (let y = rows - 1; y > rows - 1 - hgt; y--) for (let x = x0; x < x0 + 3; x++) {
        if (x >= 0 && x < cols) m[y * cols + x] = j < k ? 1 : 0.16;
      }
    }
    return m;
  };

  /* ---------- الأشكال: تُرسم كمتجهات ثم تُحوَّل إلى نقاط ----------
     اللون HI يعلّم عناصر الإبراز (تظهر رملية في الأقسام الفاتحة). */
  const HI = '#ff0000';
  const rr = (x, a, b, w, h, r) => {
    x.beginPath(); x.moveTo(a + r, b); x.lineTo(a + w - r, b); x.quadraticCurveTo(a + w, b, a + w, b + r);
    x.lineTo(a + w, b + h - r); x.quadraticCurveTo(a + w, b + h, a + w - r, b + h); x.lineTo(a + r, b + h);
    x.quadraticCurveTo(a, b + h, a, b + h - r); x.lineTo(a, b + r); x.quadraticCurveTo(a, b, a + r, b); x.closePath();
  };
  const dot = (x, a, b, r) => { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); };
  const SHAPES = {
    shield: x => {
      const p = new Path2D('M50 6 C62 12 76 15 88 15 V50 C88 72 72 86 50 95 C28 86 12 72 12 50 V15 C24 15 38 12 50 6 Z');
      x.fillStyle = 'rgba(255,255,255,.13)'; x.fill(p);
      x.strokeStyle = 'rgba(255,255,255,.96)'; x.lineWidth = 4.4; x.lineJoin = 'round'; x.stroke(p);
      x.fillStyle = '#fff'; dot(x, 50, 40, 10);
      x.beginPath(); x.moveTo(45, 46); x.lineTo(55, 46); x.lineTo(60, 70); x.lineTo(40, 70); x.closePath(); x.fill();
    },
    radar: x => {
      x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 3.4;
      [44, 30, 16].forEach(r => { x.beginPath(); x.arc(50, 50, r, 0, TAU); x.stroke(); });
      x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = 2.4;
      x.beginPath(); x.moveTo(6, 50); x.lineTo(94, 50); x.moveTo(50, 6); x.lineTo(50, 94); x.stroke();
      x.fillStyle = '#fff'; dot(x, 50, 50, 4.6);
      x.fillStyle = HI; dot(x, 71, 29, 5); dot(x, 27, 62, 5); dot(x, 63, 75, 4.6);
    },
    bars: x => {
      [78, 60, 42, 24].forEach((hh, i) => {
        const bx = 14 + i * 20;
        x.fillStyle = 'rgba(255,255,255,.62)'; x.fillRect(bx, 90 - hh, 14, hh);
        x.fillStyle = HI; x.fillRect(bx, 90 - hh, 14, 4.6);
      });
      x.fillStyle = 'rgba(255,255,255,.34)'; x.fillRect(8, 92, 84, 2.8);
    },
    routes: x => {
      x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 4; x.lineCap = 'round'; x.lineJoin = 'round';
      x.beginPath();
      x.moveTo(86, 50); x.lineTo(62, 50);
      x.moveTo(62, 50); x.bezierCurveTo(52, 50, 50, 22, 38, 22); x.lineTo(18, 22);
      x.moveTo(62, 50); x.lineTo(18, 50);
      x.moveTo(62, 50); x.bezierCurveTo(52, 50, 50, 78, 38, 78); x.lineTo(18, 78);
      x.stroke();
      x.fillStyle = '#fff'; dot(x, 88, 50, 5.6);
      x.fillStyle = HI; dot(x, 15, 22, 6); dot(x, 15, 50, 6); dot(x, 15, 78, 6);
    },
    doc: x => {
      rr(x, 24, 8, 52, 84, 7); x.fillStyle = 'rgba(255,255,255,.16)'; x.fill();
      x.strokeStyle = 'rgba(255,255,255,.94)'; x.lineWidth = 4; x.lineJoin = 'round'; x.stroke();
      x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 3.2; x.lineCap = 'round';
      x.beginPath(); x.moveTo(35, 26); x.lineTo(65, 26); x.moveTo(35, 38); x.lineTo(65, 38); x.moveTo(35, 50); x.lineTo(54, 50); x.stroke();
      x.strokeStyle = HI; x.lineWidth = 5;
      x.beginPath(); x.moveTo(36, 69); x.lineTo(46, 78); x.lineTo(65, 61); x.stroke();
    },
    // مصفوفة 4×4 بخلايا مميّزة
    matrix: x => {
      const on = { '0,3': 1, '1,1': 1, '2,2': 1, '3,0': 1 };
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
        x.fillStyle = on[`${r},${c}`] ? HI : 'rgba(255,255,255,.5)';
        x.fillRect(12 + c * 20, 12 + r * 20, 15, 15);
      }
    },
  };
  // أيقونات صغيرة من نقاط (11×11): كل خانة نقطة واحدة — # نقطة، H نقطة إبراز
  const bits = rows => x => {
    const u = 100 / rows.length;
    rows.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === '.') return; x.fillStyle = ch === 'H' ? HI : '#fff'; x.fillRect(c * u, r * u, u, u); }));
  };
  Object.assign(SHAPES, {
    'i-target': bits(['...#####...', '.##.....##.', '.#.......#.', '#...###...#', '#..#...#..#', '#..#.H.#..#', '#..#...#..#', '#...###...#', '.#.......#.', '.##.....##.', '...#####...']),
    'i-shield': bits(['.#########.', '.#.......#.', '.#.......#.', '.#..HHH..#.', '.#..HHH..#.', '.#...H...#.', '.#...H...#.', '..#.....#..', '...#...#...', '....#.#....', '.....#.....']),
    'i-check': bits(['...........', '.........H.', '........HH.', '.......##..', '......##...', '.#...##....', '.##.##.....', '..###......', '...#.......', '...........', '...........']),
    'i-tick': bits(['.....', '....#', '...#.', '#.#..', '.#...']),      // علامة صح صغيرة 5×5 (مثل أيقونة الشريط)
    'i-chart': bits(['#..........', '#.........H', '#........#.', '#.......#..', '#...#..#...', '#..#.##....', '#.#........', '##.........', '#..........', '###########', '...........']),
  });
  // حركة كل شكل: معامل سطوع حسب موضع النقطة والزمن
  const scan = (ux, uy, t) => 1 + 0.38 * Math.max(0, 1 - Math.abs(uy - ((t * 26) % 150 - 20)) / 9);
  const MODS = {
    shield: scan,
    doc: scan,
    radar: (ux, uy, t) => {
      const a = Math.atan2(uy - 50, ux - 50);
      const d = ((((t * 1.4) - a) % TAU) + TAU) % TAU / TAU;
      return 0.5 + 0.95 * Math.pow(1 - d, 2.2);
    },
    bars: (ux, uy, t) => 0.78 + 0.4 * Math.max(0, Math.sin(uy * 0.16 + t * 2.6)),
    routes: (ux, uy, t) => 0.74 + 0.6 * Math.pow(Math.max(0, Math.sin(ux * 0.13 + t * 3.2)), 3),
    matrix: (ux, uy, t) => 0.72 + 0.5 * Math.max(0, Math.sin(t * 1.9 + Math.floor(ux / 20) * 1.7 + Math.floor(uy / 20) * 2.3)),
    'i-target': scan, 'i-shield': scan, 'i-check': scan, 'i-chart': scan, 'i-tick': scan,
  };
  // يعيد شدة كل نقطة (m)، وهل هي من عناصر الإبراز (hi)، ولونها الغالب إن كان الشكل صورة (rgb)
  const shapeMask = (n, draw, withColor) => {
    const S = 6, c = document.createElement('canvas');
    c.width = c.height = n * S;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.scale((n * S) / 100, (n * S) / 100);
    draw(x);
    const d = x.getImageData(0, 0, n * S, n * S).data, m = new Float32Array(n * n), hi = new Uint8Array(n * n);
    const rgb = withColor ? new Float32Array(n * n * 3) : null;
    for (let cy = 0; cy < n; cy++) for (let cx = 0; cx < n; cx++) {
      let sum = 0, red = 0, wr = 0, wg = 0, wb = 0, ws = 0;
      for (let sy = 0; sy < S; sy++) for (let sx = 0; sx < S; sx++) {
        const k = ((cy * S + sy) * n * S + cx * S + sx) * 4, al = d[k + 3];
        sum += al;
        if (d[k] > 200 && d[k + 1] < 90) red += al;
        if (rgb && al) {
          // اللون الغالب: الألوان المشبعة تُرجَّح على خطوط التحديد السوداء
          const mx = Math.max(d[k], d[k + 1], d[k + 2]), mn = Math.min(d[k], d[k + 1], d[k + 2]), sat = mx ? (mx - mn) / mx : 0;
          const w = al * (0.06 + sat * sat * 1.7 + (mn > 205 ? 0.35 : 0));
          wr += d[k] * w; wg += d[k + 1] * w; wb += d[k + 2] * w; ws += w;
        }
      }
      const i = cy * n + cx;
      m[i] = sum / (S * S * 255);
      hi[i] = sum > 0 && red / sum > 0.5 ? 1 : 0;
      if (rgb && ws) { rgb[i * 3] = wr / ws; rgb[i * 3 + 1] = wg / ws; rgb[i * 3 + 2] = wb / ws; }
    }
    return { m, hi, rgb };
  };
  // ألوان العرض: الأسود يأخذ لون حبر الموقع، والألوان تُفتَّح قليلًا على الأخضر الغامق
  const displayColors = (rgb, dark) => {
    const out = new Uint8ClampedArray(rgb.length);
    for (let i = 0; i < rgb.length; i += 3) {
      let r = rgb[i], g = rgb[i + 1], b = rgb[i + 2];
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      if (mx < 84 || (mx - mn < 40 && mx < 150)) [r, g, b] = dark ? ACC : INK;
      else if (!dark && mn > 205) [r, g, b] = SANDC;
      else if (dark) { const k = mx < 160 ? 0.34 : 0.12; r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
      out[i] = r; out[i + 1] = g; out[i + 2] = b;
    }
    return out;
  };

  /* ---------- رموز شعار الوزارة: صور تتحوّل إلى نقاط، وتُحمَّل فقط إذا طُلبت ---------- */
  const EMBLEMS = ['crown', 'wings', 'arms', 'lav', 'sword', 'rifle'];
  const stageWraps = [...document.querySelectorAll('.stage-wrap')];
  const IMGS = {};
  {
    const wanted = new Set();
    stageWraps.forEach(w => (w.dataset.shapes || '').split(',').forEach(v => wanted.add(v.trim())));
    document.querySelectorAll('canvas.art').forEach(cv => wanted.add(cv.dataset.shape));
    const need = [...wanted].filter(nm => EMBLEMS.includes(nm));
    if (need.length) await Promise.all(need.map(nm => new Promise(res => {
      const im = new Image();
      im.onload = () => { IMGS[nm] = im; SHAPES[nm] = x => x.drawImage(im, 0, 0, 100, 100); MODS[nm] = scan; res(); };
      im.onerror = res;
      im.src = `${assetBase}emblems/${nm}.png`;
    })));
  }

  /* ---------- المشهد الرئيسي: شعار من نقاط، ضوء ناعم من الأعلى، ونبضات تخرج منه ---------- */
  let heroGeo = null, heroT0 = 0;          // موضع شعار الهيرو، ولحظة بدء دورة الأشكال (بعد شاشة الدخول)
  stageWraps.forEach(wrap => {
    const stage = wrap.querySelector('.stage');
    const canvas = stage && stage.querySelector('canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let names = (wrap.dataset.shapes || '').split(',').map(v => v.trim()).filter(v => SHAPES[v]);
    if (!names.length) names = ['shield'];
    const HOLD = 2300, MORPH = 950;         // مدة ثبات كل شكل ثم مدة تحوّله إلى التالي
    const tint = wrap.dataset.tint === 'logo';
    let w = 0, h = 0, dpr = 1, pitch = 10, cols = 0, rows = 0, n = 30, ex0 = 0, ey0 = 0, ox = 0, gx = 0, gy = 0, maxR = 1;
    let base = null, masks = [], delays = null, dist = null, fadeB = null;

    const build = () => {
      w = canvas.clientWidth;
      if (!w) return;
      pitch = w < 700 ? 8 : 10;
      const vh = Math.min(parseFloat(getComputedStyle(stage).minHeight) || innerHeight, innerHeight || 9999);
      // مقاس الشعار وموضعه يُختاران بحيث يبقى النص تحته (والزر) ظاهرًا كله في أول شاشة
      const kids = [...stage.querySelectorAll('.st > *')];
      const textH = kids.length ? kids[kids.length - 1].getBoundingClientRect().bottom - kids[0].getBoundingClientRect().top : 300;
      const minRow = Math.ceil(84 / pitch), cyK = +(wrap.dataset.cy || 0.36);      // لا يعلو الشعار فوق شعارَي الرأس
      const reserve = parseFloat(getComputedStyle(stage).getPropertyValue('--hero-bottom')) || 28;   // مساحة تُترك أسفل الشاشة
      const sizes = w < 700 ? [26, 22, 18] : [30, 26, 22, 18];
      n = sizes[sizes.length - 1]; ey0 = minRow;
      for (const size of sizes) {
        const maxRow = Math.floor((vh - reserve - textH - 34) / pitch) - size;
        if (maxRow < minRow) continue;
        n = size; ey0 = Math.max(minRow, Math.min(Math.round((vh / pitch) * cyK - size / 2), maxRow));
        break;
      }
      cols = Math.floor(w / pitch) + 1;
      ox = (w - (cols - 1) * pitch) / 2;
      ex0 = Math.round((cols - n) / 2);
      if (!heroGeo || heroGeo.wrap === wrap) heroGeo = { wrap, pitch, n, ex0, ey0, ox };
      stage.style.setProperty('--text-top', `${Math.round((ey0 + n) * pitch + 34)}px`);
      h = canvas.clientHeight;                 // بعد ضبط موضع النص
      dpr = pxRatio();
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      rows = Math.floor(h / pitch) + 1;
      gx = (ex0 + (n - 1) / 2) * pitch + ox; gy = (ey0 + (n - 1) / 2) * pitch + pitch / 2;
      maxR = Math.hypot(Math.max(gx, w - gx), Math.max(gy, h - gy));
      // شبكة النقاط الخافتة الثابتة
      base = document.createElement('canvas'); base.width = canvas.width; base.height = canvas.height;
      const b = base.getContext('2d'); b.scale(dpr, dpr);
      dist = new Float32Array(cols * rows);
      fadeB = new Float32Array(rows);         // النقاط تتلاشى قرب أسفل المشهد فلا يظهر حدّ عند نهايته
      for (let y = 0; y < rows; y++) {
        const py = y * pitch + pitch / 2;
        fadeB[y] = smooth((h - py) / Math.min(190, h * 0.22));
        for (let x = 0; x < cols; x++) {
          const px = x * pitch + ox, d = Math.hypot(px - gx, py - gy);
          dist[y * cols + x] = d;
          const al = (0.1 * Math.pow(1 - clamp(d / (maxR * 0.92)), 1.6) + 0.022) * fadeB[y];
          if (al < 0.004) continue;
          b.fillStyle = `rgba(255,255,255,${al.toFixed(3)})`;
          b.fillRect(px - 0.9, py - 0.9, 1.8, 1.8);
        }
      }
      masks = names.map(nm => { const q = shapeMask(n, SHAPES[nm], tint && !!IMGS[nm]); return { m: q.m, c: q.rgb ? displayColors(q.rgb, true) : null }; });
      delays = Float32Array.from({ length: n * n }, () => Math.random());
    };

    const draw = now => {
      if (!base) return;
      const t = reduced ? 0.6 : now / 1000;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(base, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const r0 = pitch * 0.2, oy = pitch / 2;
      // نبضات هادئة تنتشر من الشعار عبر شبكة النقاط
      if (!reduced) {
        const GAP = Math.max(430, maxR * 0.6), W = 34, front = t * 64, inner = n * pitch * 0.5;
        ctx.fillStyle = `rgb(${ACC2[0]},${ACC2[1]},${ACC2[2]})`;
        for (let i = 0; i < dist.length; i++) {
          const d = dist[i];
          if (d < inner) continue;
          let q = (d - front) % GAP; if (q < 0) q += GAP; if (q > GAP / 2) q = GAP - q;
          if (q > W) continue;
          const k = 1 - q / W, v = k * k * 0.62 * Math.pow(1 - Math.min(1, d / maxR), 1.25) * fadeB[(i / cols) | 0];
          if (v < 0.025) continue;
          ctx.globalAlpha = v;
          ctx.fillRect((i % cols) * pitch + ox - 1.15, ((i / cols) | 0) * pitch + oy - 1.15, 2.3, 2.3);
        }
        ctx.globalAlpha = 1;
      }
      // نقاط الشعار: يثبت الشكل ثم يتحوّل نقطةً نقطة إلى الشكل التالي (بدون تمرير)
      let a = 0, bI = 0, tau = 0;
      if (!reduced && masks.length > 1) {
        const c = Math.max(0, now - heroT0) / (HOLD + MORPH);
        a = Math.floor(c) % masks.length; bI = (a + 1) % masks.length;
        tau = clamp(((c % 1) * (HOLD + MORPH) - HOLD) / MORPH);
      }
      const Ma = masks[a].m, Mb = masks[bI].m, Ca = masks[a].c, Cb = masks[bI].c, modA = MODS[names[a]], modB = MODS[names[bI]];
      for (let i = 0; i < n * n; i++) {
        const va = Ma[i], vb = tau > 0 ? Mb[i] : 0;
        if (va < 0.015 && vb < 0.015) continue;
        const cx = i % n, cy = (i / n) | 0, ux = ((cx + 0.5) / n) * 100, uy = ((cy + 0.5) / n) * 100;
        const ti = tau <= 0 ? 0 : tau >= 1 ? 1 : smooth((tau - delays[i] * 0.45) / 0.55);
        const ma = modA ? modA(ux, uy, t) : 1, mb = ti > 0 && modB ? modB(ux, uy, t) : 1;
        const v = va * ma * (1 - ti) + (ti > 0 ? vb * mb * ti : 0);
        if (v < 0.03) continue;
        if (Ca || Cb) {
          // لون النقطة من الشعار (ويمتزج لونا الشكلين أثناء التحوّل)، ويميل للأبيض عند اشتداد السطوع
          const k = i * 3, wB = ti <= 0 ? 0 : (vb * ti) / (va * (1 - ti) + vb * ti + 1e-6), hot = clamp((v - 0.95) / 0.7);
          const mix = j => { const A = Ca ? Ca[k + j] : ACC[j], B = Cb ? Cb[k + j] : ACC[j], q = A + (B - A) * wB; return Math.round(q + (255 - q) * hot); };
          ctx.fillStyle = `rgba(${mix(0)},${mix(1)},${mix(2)},${clamp(v * 1.1 + 0.08).toFixed(3)})`;
        } else if (MIXED) ctx.fillStyle = led2(v, 0.85 * smooth((uy - 20) / 68) + clamp((ma * (1 - ti) + mb * ti - 0.98) / 0.3));
        else ctx.fillStyle = ledColor(v);
        ctx.beginPath(); ctx.arc((ex0 + cx) * pitch + ox, (ey0 + cy) * pitch + oy, r0 * (0.8 + 0.5 * clamp(v)), 0, TAU); ctx.fill();
      }
      // الضوء: توهّج حول الشعار ومخروط ناعم من الأعلى — كلاهما يتلاشى تدريجيًا بلا حواف
      const breathe = reduced ? 1 : 0.9 + 0.1 * Math.sin(t * 0.9);
      ctx.globalCompositeOperation = 'lighter';
      const R = n * pitch * 1.05;
      const rg = ctx.createRadialGradient(gx, gy, 0, gx, gy, R);
      rg.addColorStop(0, acc(0.2 * breathe)); rg.addColorStop(0.5, acc(0.07 * breathe)); rg.addColorStop(1, acc(0));
      ctx.fillStyle = rg; ctx.fillRect(gx - R, gy - R, R * 2, R * 2);
      if (wrap.dataset.beam !== 'off') {
        ctx.save();
        ctx.translate(gx, 0); ctx.scale(n * pitch * 0.56, gy + n * pitch * 0.3);
        const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        sg.addColorStop(0, acc2(0.15 * breathe)); sg.addColorStop(0.55, acc2(0.05 * breathe)); sg.addColorStop(1, acc2(0));
        ctx.fillStyle = sg; ctx.fillRect(-1, 0, 2, 1);
        ctx.restore();
      }
      ctx.globalCompositeOperation = 'source-over';
    };
    addAnim(wrap, build, draw);
  });

  /* ---------- الانتقال بين الأقسام: حافة متموّجة من نقاط تكبر حتى تلتحم ---------- */
  document.querySelectorAll('.wave').forEach((el, idx) => {
    const cv = el.querySelector('canvas') || el.appendChild(document.createElement('canvas'));
    const ctx = cv.getContext('2d');
    const up = el.dataset.dir === 'up';        // اللون الغامق في الأعلى
    const seed = idx * 1.9 + 0.7;
    let w = 0, h = 0, dpr = 1, p = 10, cols = 0, rows = 0, ox = 0, noise = null;
    const build = () => {
      w = el.clientWidth; h = el.clientHeight;
      if (!w || !h) return;
      dpr = pxRatio();
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      p = w < 700 ? 8 : 10;
      cols = Math.ceil(w / p) + 1; rows = Math.ceil(h / p) + 1; ox = (w - (cols - 1) * p) / 2;
      noise = Float32Array.from({ length: cols * rows }, () => Math.random());
    };
    const draw = now => {
      if (!noise) return;
      const t = reduced ? 2 : now / 1000;
      let par = 0;
      if (!reduced) { const r = el.getBoundingClientRect(); par = clamp((innerHeight - r.top) / (innerHeight + r.height)) - 0.5; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = 1;
      ctx.fillStyle = COL.mist; ctx.fillRect(0, 0, w, h);
      const fade = h * 0.4, big = p * 0.74, k = 700 / Math.max(700, w) * 0.0052 + 0.0018;
      const pd = new Path2D(), pacc = WAVE.cols.map(() => new Path2D());
      ctx.fillStyle = COL.deep;
      for (let x = 0; x < cols; x++) {
        const px = x * p + ox;
        const e = h * clamp(0.27 + 0.125 * Math.sin(px * k + t * 0.34 + seed) + 0.06 * Math.sin(px * k * 2.6 - t * 0.5 + seed * 2.3)
          + 0.03 * Math.sin(px * k * 6.1 + t * 0.9 + seed) + par * 0.1, 0.04, 0.5);
        // العمق الذي التحمت نقاطه تمامًا يُملأ مباشرة (والنقاط الملتحمة تغطي حافته)
        const solid = e + fade * 1.3 + p;
        if (solid - p < h) { if (up) ctx.fillRect(px - p / 2 - 0.5, 0, p + 1, h - solid + p); else ctx.fillRect(px - p / 2 - 0.5, solid - p, p + 1, h - solid + p); }
        for (let y = 0; y < rows; y++) {
          const py = y * p + p / 2, yy = up ? h - py : py;
          if (yy >= solid) continue;
          const nz = noise[y * cols + x], d = (yy - e) / fade + (nz - 0.5) * 0.15;
          if (d <= 0) {
            // نقاط الورق الخافتة قبل الحافة
            const al = 0.34 * Math.exp(d * 3.6);
            if (al < 0.03) continue;
            ctx.globalAlpha = al; ctx.fillRect(px - 0.8, py - 0.8, 1.6, 1.6); ctx.globalAlpha = 1;
            continue;
          }
          const r = big * Math.pow(Math.min(1, d), 0.8);
          const pick = (nz * 7.31) % 1;
          if (d < 0.42 && pick < 0.3 && (reduced || Math.sin(t * 1.3 + nz * 50) > -0.6)) {
            const path = pacc[WAVE.cut.findIndex(c => pick < c)], ra = Math.max(r, p * 0.22);
            path.moveTo(px + ra, py); path.arc(px, py, ra, 0, TAU);
          } else { pd.moveTo(px + r, py); pd.arc(px, py, r, 0, TAU); }
        }
      }
      ctx.fill(pd);
      pacc.forEach((path, j) => { ctx.fillStyle = WAVE.cols[j]; ctx.fill(path); });
    };
    addAnim(el, build, draw);
  });

  /* ---------- رسوم الأقسام: نفس الأشكال بنقاط متفاوتة الحجم ----------
     data-style="led" للخلفية الغامقة، و data-tint="logo" لألوان الشعار (للرموز المصوّرة) */
  document.querySelectorAll('canvas.art').forEach(cv => {
    const name = cv.dataset.shape;
    if (!SHAPES[name]) return;
    const ctx = cv.getContext('2d'), n = +cv.dataset.n || 22, mod = MODS[name];
    const led = cv.dataset.style === 'led', tint = cv.dataset.tint === 'logo';
    const { m, hi, rgb } = shapeMask(n, SHAPES[name], !!IMGS[name]);
    const C = tint && rgb ? displayColors(rgb, led) : null;
    const delays = Float32Array.from({ length: n * n }, () => Math.random());
    let size = 0, dpr = 1, t0 = -1;
    const build = () => {
      size = cv.clientWidth;
      if (!size) return;
      dpr = pxRatio();
      cv.width = cv.height = Math.round(size * dpr);
    };
    const draw = (now, still) => {
      if (!size) return;
      const t = reduced ? 0.6 : now / 1000;
      const k = still ? 1 : t0 < 0 ? 0 : clamp((now - t0) / 1300);   // تجمّع النقاط عند الظهور
      const p = size / n, c = (n - 1) / 2;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = led ? '#fff' : COL.green;
      const pg = new Path2D(), ps = new Path2D();
      for (let i = 0; i < n * n; i++) {
        const cx = i % n, cy = (i / n) | 0, px = (cx + 0.5) * p, py = (cy + 0.5) * p;
        const fall = 1 - Math.hypot(cx - c, cy - c) / (n * 0.66);
        if (fall > 0 && n > 9) { ctx.globalAlpha = (led ? 0.11 : 0.3) * fall; ctx.fillRect(px - 0.8, py - 0.8, 1.6, 1.6); }
        const va = m[i];
        if (va < 0.03) continue;
        const ap = k >= 1 ? 1 : smooth((k - delays[i] * 0.6) / 0.4);
        if (ap <= 0) continue;
        const v = va * (mod ? mod(((cx + 0.5) / n) * 100, ((cy + 0.5) / n) * 100, t) : 1);
        const r = (led ? p * ((n > 9 ? 0.2 : 0.3) + 0.14 * clamp(v)) : p * (0.09 + 0.34 * Math.min(1.2, v))) * ap;
        if (C || led) {
          const j = i * 3, gk = 0.85 * smooth((cy / n - 0.2) / 0.68), hot = led ? clamp((v - 0.95) / 0.7) : 0;
          const col = C ? [C[j], C[j + 1], C[j + 2]] : [0, 1, 2].map(q => ACC[q] + (ACC2[q] - ACC[q]) * gk);
          ctx.globalAlpha = led ? clamp(v * 1.1 + 0.08) * ap : 1;
          ctx.fillStyle = `rgb(${Math.round(col[0] + (255 - col[0]) * hot)},${Math.round(col[1] + (255 - col[1]) * hot)},${Math.round(col[2] + (255 - col[2]) * hot)})`;
          ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
          ctx.fillStyle = led ? '#fff' : COL.green;
        } else {
          const path = hi[i] ? ps : pg;
          path.moveTo(px + r, py); path.arc(px, py, r, 0, TAU);
        }
      }
      ctx.globalAlpha = 1;
      if (!C && !led) { ctx.fillStyle = COL.green; ctx.fill(pg); ctx.fillStyle = COL.a; ctx.fill(ps); }
    };
    addAnim(cv, build, draw, now => { t0 = now; });
  });

  /* ---------- تشغيل المحرّك ---------- */
  // every: ارسم الكل حتى غير الظاهر (في وضع تقليل الحركة لا يوجد محرّك يرسمها لاحقًا)
  const drawAll = (still, every) => { const now = performance.now(); anims.forEach(a => { a.visible = inView(a.el); if (a.visible || every) { reveal(a, now); a.draw(now, still); } }); };
  anims.forEach(a => a.build());
  drawAll(reduced, reduced);
  if (!reduced) {
    const tick = now => {
      lastRaf = now;
      if (!document.hidden && now - lastTick > 30) { lastTick = now; for (const a of anims) if (a.visible) a.draw(now, false); }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(e => {
        const a = anims.find(q => q.el === e.target);
        if (!a) return;
        a.visible = e.isIntersecting;
        if (a.visible) reveal(a, performance.now());
      }), { rootMargin: '80px 0px' });
      anims.forEach(a => io.observe(a.el));
    }
  }
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { anims.forEach(a => a.build()); drawAll(true, reduced); }, 150); });
  // لو توقّفت الإطارات المتحركة (نافذة مخفية مثلًا) نرسم الحالة النهائية مع التمرير
  const stages = [() => { if (!reduced && performance.now() - lastRaf > 250) drawAll(true); }];

  /* ---------- شاشة الدخول ----------
     الدرع يتجمّع نقطةً نقطة وعدّاد LED يصعد إلى 100%، ثم يومض الدرع وتنحلّ الشاشة
     بنقاط تنفتح من مركزه على الهيرو (والدرع في نفس موضع درع الهيرو فيبدو استمرارًا له). */
  const loaderEl = document.getElementById('loader');
  if (loaderEl) {
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true; heroT0 = performance.now();
      root.classList.remove('preload'); loaderEl.remove();
      try { sessionStorage.setItem('mx-in', '1'); } catch (e) {}
    };
    if (!root.classList.contains('preload') || reduced || !heroGeo) done();
    else {
      heroT0 = Infinity;                       // درع الهيرو يبقى ثابتًا تحت الشاشة حتى تنتهي
      const cv = loaderEl.querySelector('canvas'), ctx = cv.getContext('2d');
      const w = innerWidth, h = innerHeight, dpr = pxRatio();
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      const { pitch, n, ex0, ey0, ox } = heroGeo, oy = pitch / 2;
      const cols = Math.floor(w / pitch) + 1, rows = Math.floor(h / pitch) + 2;
      const gx = (ex0 + (n - 1) / 2) * pitch + ox, gy = (ey0 + (n - 1) / 2) * pitch + oy;
      const maxR = Math.hypot(Math.max(gx, w - gx), Math.max(gy, h - gy));
      const mask = shapeMask(n, SHAPES.shield).m;
      const order = Float32Array.from({ length: n * n }, () => Math.random());
      const jit = Float32Array.from({ length: cols * rows }, () => Math.random());
      // الخلفية الثابتة: لون القسم وشبكة النقاط الخافتة
      const base = document.createElement('canvas'); base.width = cv.width; base.height = cv.height;
      const b = base.getContext('2d'); b.scale(dpr, dpr); b.fillStyle = COL.deep; b.fillRect(0, 0, w, h);
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const px = x * pitch + ox, py = y * pitch + oy;
        b.fillStyle = `rgba(255,255,255,${(0.1 * Math.pow(1 - clamp(Math.hypot(px - gx, py - gy) / (maxR * 0.92)), 1.6) + 0.022).toFixed(3)})`;
        b.fillRect(px - 0.9, py - 0.9, 1.8, 1.8);
      }
      const T_COUNT = 1900, T_HOLD = 460, T_OUT = 820, cy0 = ey0 + n + 4, r0 = pitch * 0.2, big = pitch * 0.74;
      let prog = 0, last = 0, tDone = 0, ready = false;
      const loaded = new Promise(r => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })));
      Promise.race([Promise.all([document.fonts ? document.fonts.ready : 0, loaded]), new Promise(r => setTimeout(r, 3500))]).then(() => { ready = true; });
      const frame = now => {
        if (finished) return;
        const dt = last ? Math.min(60, now - last) : 16; last = now;
        // العدّاد يقف عند 92% حتى تكتمل الصفحة فعلًا
        if (prog < 1) { prog = Math.min(ready ? 1 : 0.92, prog + dt / T_COUNT); if (prog >= 1) tDone = now; }
        const after = tDone ? now - tDone : 0, flash = tDone ? Math.max(0, 1 - after / T_HOLD) : 0, out = tDone ? clamp((after - T_HOLD) / T_OUT) : 0;
        const t = now / 1000;
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(base, 0, 0);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        // نبضات تخرج من الدرع، وتتسارع مع اقتراب الاكتمال
        ctx.fillStyle = `rgb(${ACC2[0]},${ACC2[1]},${ACC2[2]})`;
        const GAP = 300, front = t * (120 + 160 * prog), inner = n * pitch * 0.52;
        for (let i = 0; i < cols * rows; i++) {
          const px = (i % cols) * pitch + ox, py = ((i / cols) | 0) * pitch + oy, d = Math.hypot(px - gx, py - gy);
          if (d < inner) continue;
          let q = (d - front) % GAP; if (q < 0) q += GAP; if (q > GAP / 2) q = GAP - q;
          if (q > 30) continue;
          const k = 1 - q / 30, v = k * k * (0.35 + 0.5 * prog) * Math.pow(1 - Math.min(1, d / maxR), 1.2);
          if (v < 0.03) continue;
          ctx.globalAlpha = v; ctx.fillRect(px - 1.2, py - 1.2, 2.4, 2.4);
        }
        ctx.globalAlpha = 1;
        // الدرع: كل نقطة تظهر بوميض أبيض ثم تستقر على لونها
        const edge = prog * 1.12;
        for (let i = 0; i < n * n; i++) {
          const va = mask[i];
          if (va < 0.015) continue;
          const rev = (edge - order[i]) / 0.1;
          if (rev <= 0) continue;
          const cx = i % n, cyy = (i / n) | 0, spark = rev < 1 ? 1 - rev : 0;
          const v = va * Math.min(1, rev) * (1 + 0.9 * spark + 0.7 * flash) * (0.92 + 0.08 * Math.sin(t * 9 + order[i] * 40));
          if (v < 0.03) continue;
          ctx.fillStyle = led2(v, tDone && va > 0.9 ? 1 - flash * 0.4 : 0.85 * smooth((cyy / n * 100 - 20) / 68));
          ctx.beginPath(); ctx.arc((ex0 + cx) * pitch + ox, (ey0 + cyy) * pitch + oy, r0 * (0.8 + 0.5 * clamp(v)), 0, TAU); ctx.fill();
        }
        // العدّاد بنفس شبكة النقاط
        const tm = textMask(`${String(Math.round(prog * 100)).padStart(2, '0')}%`, n, 7);
        for (let i = 0; i < n * 7; i++) {
          if (!tm[i]) continue;
          const cx = i % n, ry = (i / n) | 0;
          ctx.fillStyle = led2(1 + 0.5 * flash, smooth(ry / 6));
          ctx.beginPath(); ctx.arc((ex0 + cx) * pitch + ox, (cy0 + ry) * pitch + oy, r0 * 1.28, 0, TAU); ctx.fill();
        }
        // التوهّج
        ctx.globalCompositeOperation = 'lighter';
        const R = n * pitch * (1.05 + 0.5 * flash), rg = ctx.createRadialGradient(gx, gy, 0, gx, gy, R);
        rg.addColorStop(0, acc2(0.1 + 0.16 * prog + 0.3 * flash)); rg.addColorStop(0.5, acc(0.04 + 0.05 * prog + 0.1 * flash)); rg.addColorStop(1, acc(0));
        ctx.fillStyle = rg; ctx.fillRect(gx - R, gy - R, R * 2, R * 2);
        // الانحلال: ثقوب نقطية تكبر من مركز الدرع إلى الأطراف حتى تختفي الشاشة
        if (out > 0) {
          loaderEl.style.background = 'transparent';
          ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000';
          const Rf = Math.pow(out, 0.85) * (maxR + 260);
          for (let i = 0; i < cols * rows; i++) {
            const x = i % cols, y = (i / cols) | 0, px = x * pitch + ox, py = y * pitch + oy;
            const q = (Rf - Math.hypot(px - gx, py - gy)) / 210 + (jit[i] - 0.5) * 0.3;
            if (q <= 0) continue;
            if (q >= 1.25) { ctx.fillRect(px - pitch / 2 - 0.5, py - pitch / 2 - 0.5, pitch + 1, pitch + 1); continue; }
            ctx.beginPath(); ctx.arc(px, py, big * Math.pow(Math.min(1, q), 0.8), 0, TAU); ctx.fill();
          }
        }
        ctx.globalCompositeOperation = 'source-over';
        if (out >= 1) { done(); return; }
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
      setTimeout(() => { if (!last) done(); }, 1500);      // الإطارات متوقفة (نافذة مخفية): لا تحبس الزائر
      setTimeout(done, 7000);
    }
  }

  /* ---------- الشاشات الصغيرة ---------- */
  const panels = new Map();
  const initLed = cv => {
    const cols = +cv.dataset.cols || 23, rows = +cv.dataset.rows || 11;
    cv.style.aspectRatio = `${cols} / ${rows}`;
    const ctx = cv.getContext('2d');
    let cur = new Float32Array(cols * rows), from = cur, to = cur, t0 = 0, running = false;
    const delays = Float32Array.from({ length: cols * rows }, () => Math.random());
    const size = () => {
      const wd = cv.clientWidth; if (!wd) return;
      const dpr = pxRatio();
      cv.width = Math.round(wd * dpr); cv.height = Math.round((wd * rows / cols) * dpr);
    };
    const draw = () => {
      if (!cv.width) size();
      const p = cv.width / cols, r = p * 0.3;
      ctx.clearRect(0, 0, cv.width, cv.height);
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const v = cur[y * cols + x], px = (x + 0.5) * p, py = (y + 0.5) * p;
        if (v > 0.05) {
          ctx.fillStyle = acc2(0.17 * v);
          ctx.beginPath(); ctx.arc(px, py, r * 2.3, 0, TAU); ctx.fill();
          ctx.fillStyle = MIXED ? led2(v > 0.5 ? v + 0.08 : v, smooth(y / (rows - 1))) : ledColor(v > 0.5 ? v + 0.08 : v);
          ctx.beginPath(); ctx.arc(px, py, r * (1 + 0.12 * v), 0, TAU); ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(255,255,255,.075)';
          ctx.beginPath(); ctx.arc(px, py, r * 0.82, 0, TAU); ctx.fill();
        }
      }
    };
    const step = now => {
      const k = clamp((now - t0) / 520);
      for (let i = 0; i < cur.length; i++) cur[i] = from[i] + (to[i] - from[i]) * smooth((k - delays[i] * 0.5) / 0.5);
      draw();
      if (k < 1) requestAnimationFrame(step); else { cur = to; running = false; }
    };
    const set = (mask, instant) => {
      if (instant || reduced || document.hidden) { cur = to = mask; draw(); return; }
      from = Float32Array.from(cur); to = mask; cur = Float32Array.from(cur); t0 = performance.now();
      if (!running) { running = true; requestAnimationFrame(step); }
      // لو توقّفت الإطارات المتحركة نثبّت الحالة النهائية مباشرة
      setTimeout(() => { if (running && to === mask) { cur = to; running = false; draw(); } }, 900);
    };
    const api = {
      text: (s, instant) => set(textMask(s, cols, rows), instant),
      bars: (k, instant) => set(barsMask(cols, rows, k), instant),
    };
    panels.set(cv, api);
    size();
    if (cv.dataset.text != null) api.text(cv.dataset.text, true);
    else if (cv.dataset.bars != null) api.bars(+cv.dataset.bars, true);
    else draw();
    if ('ResizeObserver' in window) new ResizeObserver(() => { size(); draw(); }).observe(cv);
  };
  document.querySelectorAll('canvas.led').forEach(initLed);

  /* ---------- الاختبارات ----------
     بالماوس أو لوحة المفاتيح: الشاشة تعرض تاريخ السطر النشط.
     باللمس (لا يوجد مرور): تُخفى شاشة التاريخ، وتاريخ كل اختبار مكتوب في سطره. */
  const campLed = document.getElementById('campLed');
  const campCap = document.getElementById('campLedCap');
  const campRows = [...document.querySelectorAll('.camp-row')];
  if (campLed && campRows.length) {
    const showRow = (row, instant) => {
      panels.get(campLed)?.text(row.dataset.date, instant);
      if (campCap) campCap.textContent = row.dataset.label;
    };
    const activate = row => {
      if (row.classList.contains('is-active') && campRows.filter(r => r.classList.contains('is-active')).length === 1) return;
      campRows.forEach(r => r.classList.toggle('is-active', r === row));
      showRow(row);
    };
    if (!TOUCH) {
      campRows.forEach(row => row.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') activate(row); }));
    } else {
      campRows.forEach(r => r.classList.remove('is-active'));
      campLed.closest('.device').classList.add('no-date');
    }
    campRows.forEach(row => row.addEventListener('focusin', () => activate(row)));
  }

  /* ---------- العد التنازلي لأقرب اختبار ---------- */
  const cd = document.getElementById('cdLed');
  if (cd) {
    const STARTS = [Date.parse('2026-12-06T18:00:00+03:00'), Date.parse('2026-12-13T18:00:00+03:00')];
    const box = cd.closest('.countdown');
    const pad = v => String(v).padStart(2, '0');
    let last = '';
    const tick = () => {
      const next = STARTS.find(s => s > Date.now());
      if (!next) { if (box) box.hidden = true; return false; }
      const d = next - Date.now();
      const s = `${pad(Math.min(99, Math.floor(d / 864e5)))}:${pad(Math.floor(d / 36e5) % 24)}:${pad(Math.floor(d / 6e4) % 60)}`;
      if (s !== last) { panels.get(cd)?.text(s, !last); last = s; }
      return true;
    };
    if (tick()) setInterval(tick, 15000);
  }

  /* ---------- أيقونة النقاط في شريط التنقل ---------- */
  const MINI = {
    shield: '11111100011000101010 00100', list: '1011100000101110000010111', grid: '1101111011000001101111011',
    steps: '0000100011001110111111111', target: '0111010001101011000101110', percent: '1100111010001000101110011',
    bars: '0000100101001011010110101', check: '0000000001000101010001000', arrow: '0010001000111110100000100',
    doc: '1111110001101011000111111',
  };
  const mini = document.querySelector('.mini');
  let miniName = '';
  const setMini = name => {
    if (!mini || name === miniName || !MINI[name]) return;
    miniName = name;
    const bits = MINI[name].replace(/\s/g, '');
    [...mini.children].forEach((d, i) => d.classList.toggle('on', bits[i] === '1'));
  };
  if (mini) { mini.innerHTML = '<i></i>'.repeat(25); }
  const miniSecs = [...document.querySelectorAll('[data-mini]')];

  /* ---------- خط الرحلة ---------- */
  const stepsEl = document.querySelector('.steps');
  const stepEls = stepsEl ? [...stepsEl.querySelectorAll('.step')] : [];
  const vertical = matchMedia('(max-width: 860px)');

  /* ---------- الظهور ----------
     العنصر يظهر حين يتجاوز أعلاه خط 88% من ارتفاع الشاشة، فتُرى الحركة داخل الشاشة لا عند حافتها. */
  const REVEAL_AT = 0.88;
  const reveals = [...document.querySelectorAll('.reveal, .stagger')];
  document.querySelectorAll('.stagger').forEach(g => [...g.children].forEach((c, i) => c.style.setProperty('--i', i)));
  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: `0px 0px -${Math.round((1 - REVEAL_AT) * 100)}% 0px` });
    reveals.forEach(el => io.observe(el));
  } else reveals.forEach(el => el.classList.add('in'));

  /* ---------- الشعاران: أعلى الصفحة في البداية، ومع التمرير ينزلان داخل شريط التنقل ---------- */
  const dock = document.querySelector('.dock');
  const topBrand = document.querySelector('.top .brand');
  const footBrand = document.querySelector('.foot .brand');
  const updateBrand = () => {
    if (!dock) return;
    const away = !topBrand || topBrand.getBoundingClientRect().bottom < 12;
    // عند التذييل يظهر الشعاران فيه، فيرجع الشريط لأيقونته
    const atFoot = !!footBrand && footBrand.getBoundingClientRect().top < innerHeight - 30;
    dock.classList.toggle('has-brand', away && !atFoot);
    // الشريط نفسه يظهر بعد تمرير واضح
    dock.classList.toggle('is-shown', scrollY > Math.min(innerHeight * 0.3, 240));
  };

  /* ---------- نص الأزرار في عنصر خاص ليومض عند المرور بالماوس (الأنماط في matrix.css) ---------- */
  document.querySelectorAll('.pill, .dock-cta').forEach(btn => {
    const node = [...btn.childNodes].find(nd => nd.nodeType === 3 && nd.textContent.trim());
    if (!node) return;
    const sp = document.createElement('span'); sp.className = 'btn-t'; sp.dataset.text = sp.textContent = node.textContent.trim();
    node.replaceWith(sp);
  });

  /* ---------- وميض «التشويش» على الجزء الملوّن من العناوين: مرة مع كل دخول للشاشة ---------- */
  const glitchEls = [...document.querySelectorAll('.h2 span, .st h1 em')];
  if (!reduced && 'IntersectionObserver' in window) {
    glitchEls.forEach((el, i) => { el.dataset.glitch = ''; el.dataset.text = el.textContent.trim(); el.style.setProperty('--gd', `${(0.3 + (i * 0.47) % 1.4).toFixed(2)}s`); });
    const gio = new IntersectionObserver(es => es.forEach(e => {
      if (e.intersectionRatio >= 0.6) e.target.setAttribute('data-seen', '');
      else if (!e.isIntersecting) e.target.removeAttribute('data-seen');
    }), { threshold: [0, 0.6] });
    glitchEls.forEach(el => gio.observe(el));
  }

  /* ---------- التمرير ---------- */
  const onScroll = () => {
    stages.forEach(fn => fn());
    updateBrand();
    const vh = innerHeight;
    let name = miniSecs[0]?.dataset.mini;
    miniSecs.forEach(s => { if (s.getBoundingClientRect().top <= vh * 0.5) name = s.dataset.mini; });
    if (name) setMini(name);
    if (stepsEl) {
      const r = stepsEl.getBoundingClientRect();
      const p = vertical.matches ? clamp((vh * 0.7 - r.top) / r.height) : clamp((vh * 0.82 - r.top) / (vh * 0.5));
      stepsEl.style.setProperty('--p', (reduced ? 1 : p).toFixed(3));
      stepEls.forEach((s, i) => s.classList.toggle('on', reduced || p >= i / (stepEls.length - 1) - 0.02));
    }
    // إظهار العناصر حتى لو تعطّل المراقب (نافذة مخفية)
    reveals.forEach(el => { if (!el.classList.contains('in') && el.getBoundingClientRect().top < vh * REVEAL_AT) el.classList.add('in'); });
  };
  let queued = false;
  addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    const run = () => { queued = false; onScroll(); };
    if (document.hidden) run(); else { requestAnimationFrame(run); setTimeout(() => { if (queued) run(); }, 120); }
  }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();
})();
