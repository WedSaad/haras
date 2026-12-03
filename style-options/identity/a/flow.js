/* التفاعل بين الأقسام — <html data-flow="glow|recede|chapter"> */
(() => {
  const modes = (document.documentElement.dataset.flow || '').split(/\s+/).filter(Boolean);
  if (!modes.length) return;
  const has = m => modes.includes(m);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  const SECTIONS = [
    ['.hero', 'الرئيسية'], ['#summary', 'الإحاطة التنفيذية'], ['#camps', 'المعسكرات المتاحة'],
    ['#objectives', 'أهداف المبادرة'], ['#journey', 'رحلة بناء الكفاءات'], ['#methodology', 'المنهجية والوزن النسبي'],
    ['.tiers-band', 'مستويات الكفاءة'], ['#value', 'لوحة الأثر'], ['#register', 'سجّل الآن'],
  ].map(([sel, label]) => ({ el: document.querySelector(sel), label })).filter(s => s.el);
  SECTIONS.forEach((s, i) => { if (!s.el.id) s.el.id = `f-sec-${i}`; });

  let active = -1;
  const listeners = [];
  const onActive = fn => listeners.push(fn);
  const measure = () => {
    const line = innerHeight * 0.45;
    let idx = 0;
    SECTIONS.forEach((s, i) => { if (s.el.getBoundingClientRect().top <= line) idx = i; });
    if (idx !== active) { active = idx; listeners.forEach(fn => fn(idx)); }
    return idx;
  };

  /* ---------- glow: توهّج يتنقّل بين الأقسام ---------- */
  if (has('glow')) {
    const glow = document.createElement('div');
    glow.className = 'f-glow';
    glow.setAttribute('aria-hidden', 'true');
    document.body.prepend(glow);
    const colors = ['--green-bright', '--cyan', '--gold', '--green-bright', '--cyan', '--violet', '--gold', '--cyan', '--green-bright']
      .map(v => css(v) || css('--green-bright'));
    const spots = [['-50%', '-70%'], ['-95%', '-40%'], ['-5%', '-55%'], ['-90%', '-35%'], ['-10%', '-60%'], ['-85%', '-50%'], ['-20%', '-40%'], ['-75%', '-55%'], ['-50%', '-45%']];
    onActive(i => {
      glow.style.setProperty('--fc', colors[i % colors.length]);
      glow.style.setProperty('--fx', spots[i % spots.length][0]);
      glow.style.setProperty('--fy', spots[i % spots.length][1]);
    });
  }

  /* ---------- recede: القسم السابق يتراجع ---------- */
  let blocks = [];
  if (has('recede') && !reduced) {
    blocks = [...document.querySelectorAll('main > section, main > .tl-band, main > .tiers-band')]
      .map(b => b.querySelector(':scope > .wrap, :scope > section > .wrap') || b);
    blocks.forEach(b => b.classList.add('f-block'));
  }
  const recede = () => {
    const vh = innerHeight;
    blocks.forEach(b => {
      const r = b.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (vh * 0.55 - r.bottom) / (vh * 0.55)));
      b.style.opacity = (1 - p * 0.65).toFixed(3);
      b.style.scale = (1 - p * 0.05).toFixed(4);
    });
  };

  /* ---------- chapter: مؤشر القسم الحالي ---------- */
  let chapter, bar, list, btn;
  if (has('chapter')) {
    chapter = document.createElement('div');
    chapter.className = 'f-chapter';
    chapter.innerHTML = '<span class="n"></span><span class="name" aria-live="polite"></span>' +
      '<button type="button" aria-expanded="false" aria-controls="fChapterList" aria-label="عرض أقسام الصفحة">' +
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>' +
      '<span class="bar" aria-hidden="true"><i></i></span>';
    list = document.createElement('nav');
    list.className = 'f-chapter-list';
    list.id = 'fChapterList';
    list.hidden = true;
    list.setAttribute('aria-label', 'أقسام الصفحة');
    list.innerHTML = SECTIONS.map((s, i) => `<a href="#${s.el.id}"><span class="n">${String(i).padStart(2, '0')}</span>${s.label}</a>`).join('');
    document.body.append(chapter, list);
    bar = chapter.querySelector('.bar i');
    btn = chapter.querySelector('button');
    const close = () => { list.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', () => { list.hidden = !list.hidden; btn.setAttribute('aria-expanded', String(!list.hidden)); });
    list.addEventListener('click', e => { if (e.target.closest('a')) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !list.hidden) { close(); btn.focus(); } });
    document.addEventListener('click', e => { if (!list.hidden && !chapter.contains(e.target) && !list.contains(e.target)) close(); });
    onActive(i => {
      chapter.querySelector('.n').textContent = `${String(i).padStart(2, '0')} / ${String(SECTIONS.length - 1).padStart(2, '0')}`;
      chapter.querySelector('.name').textContent = SECTIONS[i].label;
      list.querySelectorAll('a').forEach((a, j) => a.setAttribute('aria-current', String(j === i)));
    });
  }
  const chapterProgress = () => {
    const s = SECTIONS[active]?.el;
    if (!s) return;
    const r = s.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (innerHeight * 0.45 - r.top) / r.height));
    bar.style.setProperty('--p', p.toFixed(3));
    chapter.classList.toggle('on', active > 0);
    if (active === 0 && !list.hidden) { list.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
  };

  /* ---------- snap: كل قسم شريحة تثبت عليها الشاشة ---------- */
  if (has('snap')) {
    SECTIONS.forEach(s => s.el.classList.add('f-slide'));
    onActive(i => SECTIONS.forEach((s, j) => s.el.classList.toggle('f-active', j === i)));
    // بعد ما يوقف التمرير، تنتقل الصفحة للشريحة التالية أو السابقة حسب اتجاهك
    const desktop = matchMedia('(min-width: 901px) and (min-height: 620px)');
    let lastY = scrollY, dir = 1, timer = 0, gliding = false;
    const settle = () => {
      if (gliding || reduced || !desktop.matches) return;
      const vh = innerHeight;
      const rects = SECTIONS.map(s => s.el.getBoundingClientRect());
      const tall = rects.findIndex(r => r.top < -4 && r.bottom > vh + 4);
      let target = null;
      if (tall >= 0) {
        if (dir > 0 && rects[tall].bottom < vh * 0.55 && rects[tall + 1]) target = rects[tall + 1];
      } else if (dir > 0) {
        target = rects.find(r => r.top > 4 && r.top < vh * 0.85);
      } else {
        target = [...rects].reverse().find(r => r.top < -4 && r.top > -vh * 0.85);
      }
      if (!target || Math.abs(target.top) < 4) return;
      gliding = true;
      scrollBy({ top: target.top, behavior: 'smooth' });
      setTimeout(() => { gliding = false; lastY = scrollY; }, 750);
    };
    addEventListener('scroll', () => {
      if (gliding) return;
      dir = scrollY >= lastY ? 1 : -1;
      lastY = scrollY;
      clearTimeout(timer);
      timer = setTimeout(settle, 150);
    }, { passive: true });
  }

  /* ---------- stack: شرائح متراكبة، كل قسم يغطي اللي قبله ---------- */
  let sheets = [];
  const stackOn = has('stack') && !reduced;
  if (stackOn) {
    sheets = [...document.querySelectorAll('main > section, main > .tl-band, main > .tiers-band')];
    sheets.forEach((el, i) => {
      el.classList.add('f-sheet');
      el.style.zIndex = String(i + 1);
      el.fInner = el.querySelector(':scope > .wrap, :scope > section > .wrap') || el;
    });
  }
  const placeSheets = () => {
    sheets.forEach(el => { el.style.top = `${Math.min(0, innerHeight - el.offsetHeight)}px`; });
  };
  const stack = () => {
    sheets.forEach((el, i) => {
      const next = sheets[i + 1];
      if (!next) return;
      const p = Math.max(0, Math.min(1, 1 - next.getBoundingClientRect().top / innerHeight));
      el.fInner.style.opacity = (1 - p * 0.55).toFixed(3);
      el.fInner.style.scale = (1 - p * 0.04).toFixed(4);
    });
  };

  /* ---------- tint: لون الخلفية كله يتبدّل بهدوء مع كل قسم ---------- */
  if (has('tint')) {
    const tint = document.createElement('div');
    tint.className = 'f-tint';
    tint.setAttribute('aria-hidden', 'true');
    document.body.prepend(tint);
    const rgbOf = hex => {
      const h = hex.replace('#', ''); const n = h.length === 3 ? h.replace(/./g, c => c + c) : h;
      return [0, 2, 4].map(i => parseInt(n.slice(i, i + 2), 16));
    };
    const base = rgbOf(css('--paper') || '#020806');
    tint.style.backgroundColor = `rgb(${base.join(',')})`;
    const mix = (hex, a) => {
      const [r, g, b] = rgbOf(hex);
      return `rgb(${Math.round(base[0] + r * a)},${Math.round(base[1] + g * a)},${Math.round(base[2] + b * a)})`;
    };
    const palette = ['--green-bright', '--cyan', '--gold', '--green-bright', '--violet', '--cyan', '--gold', '--cyan', '--green-bright']
      .map(v => mix(css(v) || '#c6ac8a', 0.085));
    onActive(i => { tint.style.backgroundColor = palette[i % palette.length]; });
  }

  /* ---------- thread: خيط على جانب الصفحة يربط الأقسام ويمتلئ مع التمرير ---------- */
  let thread = null, threadFill = null, threadNodes = [];
  if (has('thread')) {
    const main = document.querySelector('main');
    thread = document.createElement('div');
    thread.className = 'f-thread';
    thread.setAttribute('aria-hidden', 'true');
    thread.innerHTML = '<i class="f-thread-fill"></i>';
    main.appendChild(thread);
    threadFill = thread.firstChild;
    threadNodes = [...main.querySelectorAll('.sec-head')].map(head => {
      const dot = document.createElement('span');
      dot.className = 'f-node';
      thread.appendChild(dot);
      return { head, dot };
    });
  }
  const placeThread = () => {
    if (!thread) return;
    const main = thread.parentElement, mr = main.getBoundingClientRect();
    const first = threadNodes[0]?.head.getBoundingClientRect();
    const last = threadNodes[threadNodes.length - 1]?.head.getBoundingClientRect();
    if (!first || !last) return;
    const top = first.top - mr.top + 14, bottom = last.top - mr.top + 14;
    thread.style.top = `${top}px`;
    thread.style.height = `${bottom - top}px`;
    threadNodes.forEach(n => { n.y = n.head.getBoundingClientRect().top - mr.top + 14 - top; n.dot.style.top = `${n.y}px`; });
  };
  const runThread = () => {
    if (!thread) return;
    const r = thread.getBoundingClientRect();
    const reach = Math.max(0, Math.min(r.height, innerHeight * 0.5 - r.top));
    threadFill.style.height = `${reach}px`;
    threadNodes.forEach(n => {
      const on = reach >= n.y - 2;
      n.dot.classList.toggle('on', on);
      n.head.classList.toggle('f-lit', on);
    });
  };

  /* ---------- hscroll: رحلة بناء الكفاءات تتحرك أفقيًا وأنت تنزل ---------- */
  let hs = null;
  if (has('hscroll') && !reduced) {
    const sec = document.getElementById('journey');
    const track = sec?.querySelector('.journey');
    if (sec && track) {
      sec.classList.add('f-hs');
      hs = { sec, track, wrap: sec.querySelector(':scope > .wrap'), dist: 0 };
    }
  }
  const hsWide = matchMedia('(min-width: 901px)');
  const placeHs = () => {
    if (!hs) return;
    if (!hsWide.matches) { hs.sec.style.height = ''; hs.track.style.transform = ''; hs.sec.classList.remove('f-hs-on'); return; }
    hs.sec.classList.add('f-hs-on');
    hs.dist = Math.max(0, hs.track.scrollWidth - hs.track.clientWidth);
    hs.sec.style.height = `${innerHeight + hs.dist * 1.1}px`;
  };
  const runHs = () => {
    if (!hs || !hsWide.matches) return;
    const r = hs.sec.getBoundingClientRect();
    const span = r.height - innerHeight;
    const p = span > 0 ? Math.max(0, Math.min(1, -r.top / span)) : 0;
    hs.track.style.transform = `translateX(${(p * hs.dist).toFixed(1)}px)`;
    hs.track.querySelectorAll('.jstep').forEach((st, i, all) => st.classList.toggle('active', p >= i / all.length - 0.02 && p < (i + 1) / all.length + 0.02));
  };

  const frame = () => {
    measure();
    if (thread) runThread();
    if (hs) runHs();
    if (blocks.length) recede();
    if (sheets.length) stack();
    if (chapter) chapterProgress();
  };
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; frame(); });
  }, { passive: true });
  const placeAll = () => { if (stackOn) placeSheets(); placeHs(); placeThread(); };
  addEventListener('resize', () => { placeAll(); frame(); });
  addEventListener('load', () => { placeAll(); frame(); });
  placeAll();
  if (stackOn) { placeSheets(); addEventListener('load', placeSheets); }
  frame();
})();
