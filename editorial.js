/* النمط التحريري الهادئ — عناصر إضافية خفيفة وحركة دخول الخطوط */
(() => {
  if (!['editorial', 'blend'].includes(document.documentElement.dataset.style)) return;
  const el = (tag, cls, html) => { const e = document.createElement(tag); e.className = cls; if (html) e.innerHTML = html; return e; };

  /* سطر تعريفي فوق عنوان الواجهة + شريط المحاور أسفلها */
  const hero = document.querySelector('.hero .wrap');
  const h1 = hero?.querySelector('h1');
  if (h1) {
    h1.before(el('div', 'e-meta', '<span>وزارة الحرس الوطني × أكاديمية طويق</span><span><span class="mono">2026</span> · عن بعد</span>'));
    const strip = el('div', 'e-strip', '<i class="e-rule" aria-hidden="true"></i>' +
      ['اكتشاف المواهب', 'تصنيف الجدارات', 'توجيه المسارات', 'تطوير مستمر']
        .map((t, i) => `<span data-n="0${i + 1}">${t}</span>`).join(''));
    (hero.querySelector('.hero-actions') || h1).after(strip);
  }

  /* عنوان صغير مرقّم فوق كل قسم */
  const LABELS = {
    summary: 'الإحاطة التنفيذية', camps: 'المعسكرات', objectives: 'الأهداف', journey: 'رحلة الموظف',
    methodology: 'المنهجية', tiers: 'المستويات', value: 'الأثر',
  };
  const heads = [...document.querySelectorAll('main .sec-head')];
  heads.forEach((head, i) => {
    const sec = head.closest('section');
    const host = head.closest('.tl-band,.tiers-band');
    const id = sec?.id || host?.id || (host?.classList.contains('tiers-band') || sec?.dataset.module === 'RANKS' ? 'ranks' : '');
    const label = LABELS[id] || (id === 'ranks' ? 'المستويات' : '');
    const n = String(i + 1).padStart(2, '0');
    const eyebrow = el('div', 'e-eyebrow', '<i class="e-rule" aria-hidden="true"></i>' + (label
      ? `<span><span class="mono">${n}</span><b>${label}</b></span><span class="mono">${n} / ${String(heads.length).padStart(2, '0')}</span>`
      : ''));
    eyebrow.setAttribute('aria-hidden', 'true');
    head.before(eyebrow);
  });

  /* تشغيل دخول العناوين ورسم الخطوط عند ظهورها */
  const targets = document.querySelectorAll('.e-eyebrow,.e-strip');
  if (!('IntersectionObserver' in window)) { targets.forEach(t => t.classList.add('e-in')); return; }
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('e-in'); io.unobserve(e.target); }
  }), { threshold: 0.2 });
  targets.forEach(t => io.observe(t));
})();
