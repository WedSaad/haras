/* خيارات الواجهة — الوضع من ?hero=… أو <html data-hero="…"> */
(() => {
  const root = document.documentElement;
  const mode = new URLSearchParams(location.search).get('hero') || root.dataset.hero || 'none';
  root.dataset.hero = mode;
  const hero = document.querySelector('.hero');
  if (!hero || mode === 'none') return;
  const small = matchMedia('(max-width: 760px)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const layer = () => {
    const d = document.createElement('div');
    d.className = 'h-layer';
    d.setAttribute('aria-hidden', 'true');
    hero.prepend(d);
    return d;
  };

  /* ---------- radar ---------- */
  if (mode === 'radar') {
    const radar = document.createElement('div');
    radar.className = 'h-radar';
    radar.innerHTML = '<div class="rings"></div><div class="axis"></div><div class="sweep"></div>';
    const PERIOD = 7;
    const blips = [[38, .62], [74, .38], [121, .8], [163, .55], [205, .7], [248, .32], [292, .66], [331, .48]];
    blips.forEach(([deg, r], i) => {
      const b = document.createElement('i');
      b.className = 'h-blip' + (i % 3 === 1 ? ' gold' : '');
      const rad = deg * Math.PI / 180;
      b.style.left = `${50 + Math.sin(rad) * r * 50}%`;
      b.style.top = `${50 - Math.cos(rad) * r * 50}%`;
      b.style.animationDelay = `${(deg / 360) * PERIOD}s`;
      radar.appendChild(b);
    });
    layer().appendChild(radar);
  }

  /* ---------- circuit ---------- */
  if (mode === 'circuit') {
    const host = layer();
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'h-circuit');
    host.appendChild(svg);
    const build = () => {
      svg.innerHTML = '';
      const w = hero.clientWidth, h = hero.clientHeight;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      const per = small ? 3 : 6;
      const reach = small ? w * 0.2 : w * 0.34;
      const add = (tag, attrs) => { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); svg.appendChild(el); return el; };
      [-1, 1].forEach(side => {
        for (let i = 0; i < per; i++) {
          const y = h * (0.18 + (0.62 * i) / Math.max(1, per - 1));
          const x0 = side < 0 ? 0 : w;
          const len = reach * (0.55 + ((i * 37) % 45) / 100);
          const bend = 22 + (i % 3) * 14;
          const dir = i % 2 ? 1 : -1;
          const x1 = x0 - side * len * 0.6, x2 = x0 - side * len;
          const y2 = y + dir * bend;
          const d = `M${x0},${y} H${x1} L${x1 - side * bend},${y2} H${x2}`;
          const delay = (i * 0.12 + (side > 0 ? 0.06 : 0)).toFixed(2);
          add('path', { d, class: 'trace', pathLength: 1, style: `animation-delay:${delay}s` });
          add('circle', { cx: x2, cy: y2, r: 4, class: 'pad', style: `animation-delay:${(+delay + 1.4).toFixed(2)}s` });
          add('path', { d, class: 'pulse' + (i % 2 ? ' cyan' : ''), pathLength: 1, style: `animation-delay:${(1.8 + i * 0.55 + (side > 0 ? 0.3 : 0)).toFixed(2)}s` });
        }
      });
    };
    build();
    let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(build, 200); });
  }

  /* ---------- shield ---------- */
  if (mode === 'shield') {
    const host = layer();
    const shieldPath = 'M100 10 C130 22 160 26 186 26 V112 C186 168 148 206 100 230 C52 206 14 168 14 112 V26 C40 26 70 22 100 10 Z';
    const innerPath = 'M100 30 C124 40 148 43 168 43 V112 C168 158 138 190 100 210 C62 190 32 158 32 112 V43 C52 43 76 40 100 30 Z';
    host.innerHTML = `
      <svg class="h-shield" viewBox="0 0 200 240">
        <path class="outer draw" pathLength="1" d="${shieldPath}"/>
        <path class="inner draw" pathLength="1" style="animation-delay:.3s" d="${innerPath}"/>
        <g class="net">
          <path class="draw" pathLength="1" style="animation-delay:.8s" d="M100 60 V96 M100 96 L70 116 M100 96 L130 116 M70 116 V150 M130 116 V150 M70 150 L100 176 L130 150"/>
          <path class="draw" pathLength="1" style="animation-delay:1s" d="M50 80 H74 L100 60 L126 80 H150"/>
        </g>
        <circle class="node" cx="100" cy="60" r="4"/><circle class="node" cx="100" cy="96" r="4"/>
        <circle class="node" cx="70" cy="116" r="3.5"/><circle class="node" cx="130" cy="116" r="3.5"/>
        <circle class="node" cx="70" cy="150" r="3.5"/><circle class="node" cx="130" cy="150" r="3.5"/>
        <circle class="node" cx="100" cy="176" r="4"/><circle class="node" cx="50" cy="80" r="3"/><circle class="node" cx="150" cy="80" r="3"/>
        <path class="run" pathLength="1" d="${shieldPath}"/>
      </svg>`;
  }

  /* ---------- panel: لوحة الاستكشاف الحيّة بجانب النص ---------- */
  if (mode === 'panel') {
    const screen = document.getElementById('liveScreen');
    if (screen) {
      const title = screen.querySelector('.screen-title');
      if (title) { title.textContent = 'لوحة استكشاف المواهب · مباشر'; title.classList.remove('mono'); }
      screen.setAttribute('aria-label', 'مثال توضيحي لمراحل التقييم');
    }
  }
})();
