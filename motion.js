/* طبقة الحركة — المستوى من <html data-motion="1|2|3"> */
(() => {
  const level = Number(document.documentElement.dataset.motion || 0);
  if (!level) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  /* ---------- 1. عداد التحميل داخل شاشة الإقلاع ---------- */
  const boot = document.getElementById('boot');
  if (boot && !reduced) {
    const pct = document.createElement('div');
    pct.className = 'm-pct';
    pct.setAttribute('aria-hidden', 'true');
    pct.innerHTML = '<span>0</span><small>%</small>';
    boot.querySelector('.boot-inner')?.appendChild(pct);
    const num = pct.querySelector('span');
    const t0 = performance.now(), dur = 1100;
    const tick = t => {
      const p = Math.min(1, (t - t0) / dur);
      num.textContent = Math.round(100 * (1 - Math.pow(1 - p, 2)));
      if (p < 1 && document.body.contains(pct)) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------- 1. نقاط التنقل بين الأقسام ---------- */
  const SECTIONS = [
    ['.hero', 'الرئيسية'],
    ['#summary', 'الإحاطة'],
    ['#camps', 'المعسكرات'],
    ['#objectives', 'الأهداف'],
    ['#journey', 'الرحلة'],
    ['#methodology', 'المنهجية'],
    ['.tiers-band', 'المستويات'],
    ['#value', 'الأثر'],
    ['#register', 'سجّل'],
  ].map(([sel, label]) => ({ el: document.querySelector(sel), label })).filter(s => s.el);

  const nav = document.createElement('nav');
  nav.className = 'm-dots';
  nav.setAttribute('aria-label', 'أقسام الصفحة');
  SECTIONS.forEach((s, i) => {
    if (!s.el.id) s.el.id = `m-sec-${i}`;
    const a = document.createElement('a');
    a.href = `#${s.el.id}`;
    a.innerHTML = `<i aria-hidden="true"></i><span>${s.label}</span>`;
    a.setAttribute('aria-label', s.label);
    s.link = a;
    nav.appendChild(a);
  });
  document.body.appendChild(nav);

  let activeIndex = 0;
  const setActive = i => {
    activeIndex = i;
    SECTIONS.forEach((s, j) => s.link.setAttribute('aria-current', String(j === i)));
    document.dispatchEvent(new CustomEvent('m:section', { detail: i }));
  };
  const updateActive = () => {
    const mid = innerHeight * 0.45;
    let best = 0;
    SECTIONS.forEach((s, i) => { if (s.el.getBoundingClientRect().top <= mid) best = i; });
    if (best !== activeIndex || !SECTIONS[0].link.hasAttribute('aria-current')) setActive(best);
  };

  /* ---------- 1. العد التنازلي لأقرب معسكر ---------- */
  const STARTS = [
    { at: Date.parse('2026-12-06T18:00:00+03:00'), label: 'الشؤون الصحية وجامعة الملك سعود للعلوم الصحية' },
    { at: Date.parse('2026-12-13T18:00:00+03:00'), label: 'شؤون الأفراد والتجنيد وكلية الملك خالد العسكرية' },
  ];
  let dismissed = false;
  try { dismissed = sessionStorage.getItem('m-cd-closed') === '1'; } catch (e) {}
  if (!dismissed) {
    const box = document.createElement('aside');
    box.className = 'm-countdown';
    box.setAttribute('aria-label', 'العد التنازلي لبدء المعسكرات');
    box.innerHTML = `
      <div class="m-cd-label"><b>يبدأ أقرب معسكر خلال</b><span></span></div>
      <div class="m-cd-units" aria-live="off">
        <span><strong data-u="d">0</strong><small>يوم</small></span>
        <span><strong data-u="h">0</strong><small>ساعة</small></span>
        <span><strong data-u="m">0</strong><small>دقيقة</small></span>
      </div>
      <a href="#camps">سجّل</a>
      <button type="button" aria-label="إغلاق العد التنازلي">×</button>`;
    document.body.appendChild(box);
    const sub = box.querySelector('.m-cd-label span');
    const u = k => box.querySelector(`[data-u="${k}"]`);
    // صيغة التمييز العربية: 1 يوم، 2 يومان، 3–10 أيام، 11+ يومًا
    const FORMS = { d: ['يوم', 'يومان', 'أيام', 'يومًا'], h: ['ساعة', 'ساعتان', 'ساعات', 'ساعة'], m: ['دقيقة', 'دقيقتان', 'دقائق', 'دقيقة'] };
    const form = (k, n) => FORMS[k][n === 1 ? 0 : n === 2 ? 1 : (n >= 3 && n <= 10) || n === 0 ? 2 : 3];
    const set = (k, n) => { u(k).textContent = n; u(k).nextElementSibling.textContent = form(k, n); };
    const render = () => {
      const now = Date.now();
      const next = STARTS.find(s => s.at > now);
      if (!next) { box.hidden = true; return false; }
      const diff = next.at - now;
      set('d', Math.floor(diff / 864e5));
      set('h', Math.floor(diff / 36e5) % 24);
      set('m', Math.floor(diff / 6e4) % 60);
      sub.textContent = next.label;
      return true;
    };
    if (render()) {
      const timer = setInterval(() => { if (!render()) clearInterval(timer); }, 30000);
      box.querySelector('button').addEventListener('click', () => {
        box.hidden = true;
        clearInterval(timer);
        try { sessionStorage.setItem('m-cd-closed', '1'); } catch (e) {}
      });
    }
  }

  /* ---------- 2. حركة مرتبطة بالتمرير ---------- */
  const hero = document.querySelector('.hero .wrap');
  const jpath = document.querySelector('.jpath');
  const jsteps = [...document.querySelectorAll('.jstep')];
  let jfill = null;
  if (level >= 2) {
    // العناوين كلمة كلمة
    document.querySelectorAll('.sec-head h2').forEach(h => {
      if (h.querySelector('.m-w')) return;
      const words = h.textContent.trim().split(/\s+/);
      h.setAttribute('aria-label', h.textContent.trim());
      h.innerHTML = words.map((w, i) => `<span class="m-w" aria-hidden="true" style="--i:${i}">${w}</span>`).join(' ');
    });
    // خط الرحلة
    if (jpath && jsteps.length) {
      const line = document.createElement('div');
      line.className = 'm-jline';
      line.setAttribute('aria-hidden', 'true');
      line.innerHTML = '<i></i>';
      jpath.querySelector('.journey')?.prepend(line);
      jpath.querySelector('.journey').style.position = 'relative';
      jfill = line;
    }
  }

  const onScroll = () => {
    updateActive();
    if (level < 2) return;
    if (hero && !reduced) {
      const y = Math.min(scrollY, innerHeight);
      hero.style.transform = `translateY(${y * 0.28}px) scale(${1 - y / innerHeight * 0.06})`;
      hero.style.opacity = String(Math.max(0, 1 - y / (innerHeight * 0.75)));
    }
    if (jfill) {
      const r = jpath.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (innerHeight * 0.8 - r.top) / (r.height + innerHeight * 0.3)));
      jfill.style.setProperty('--p', reduced ? 1 : p.toFixed(3));
      jsteps.forEach((s, i) => s.classList.toggle('m-on', reduced || p >= i / jsteps.length));
    }
  };
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; onScroll(); });
  }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- 3. مشهد ثلاثي الأبعاد ----------
     data-scene على <html>: network (شبكة) | shield (درع وقفل) | globe (كرة اتصالات) */
  if (level >= 3 && !reduced && window.THREE) {
    const THREE = window.THREE;
    const kind = document.documentElement.dataset.scene || 'network';
    const small = matchMedia('(max-width: 760px)').matches;
    const canvas = document.createElement('canvas');
    canvas.id = 'm-scene';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !small });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 0, 8);
    const group = new THREE.Group();
    scene.add(group);

    const C1 = new THREE.Color(css('--green-bright') || '#42f5a1');
    const C2 = new THREE.Color(css('--cyan') || '#45dbff');
    const C3 = new THREE.Color(css('--gold') || '#ffc95c');
    const dots = (arr, color, size, opacity) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      const p = new THREE.Points(g, new THREE.PointsMaterial({ color, size, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
      group.add(p);
      return p;
    };
    const lines = (arr, color, opacity, segments = true) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      const m = new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending });
      const l = segments ? new THREE.LineSegments(g, m) : new THREE.Line(g, m);
      group.add(l);
      return l;
    };
    const golden = Math.PI * (3 - Math.sqrt(5));
    const onSphere = (i, n, r) => {
      const y = 1 - (i / (n - 1)) * 2, rad = Math.sqrt(1 - y * y), t = golden * i;
      return new THREE.Vector3(Math.cos(t) * rad * r, y * r, Math.sin(t) * rad * r);
    };
    let update = () => {};

    if (kind === 'network') {
      /* شبكة عُقد متصلة وحزم بيانات تتنقّل بينها */
      const N = small ? 46 : 80;
      const nodes = Array.from({ length: N }, (_, i) => onSphere(i, N, 2.5).multiplyScalar(0.75 + ((i * 0.37) % 1) * 0.35));
      const edges = [];
      nodes.forEach((a, i) => {
        nodes.map((b, j) => [j, a.distanceTo(b)]).filter(([j]) => j !== i).sort((x, y) => x[1] - y[1]).slice(0, 3)
          .forEach(([j]) => { if (!edges.some(([p, q]) => (p === j && q === i) || (p === i && q === j))) edges.push([i, j]); });
      });
      const nodeArr = new Float32Array(N * 3); nodes.forEach((v, i) => v.toArray(nodeArr, i * 3));
      dots(nodeArr, C1, small ? 0.11 : 0.09, 0.95);
      const edgeArr = new Float32Array(edges.length * 6);
      edges.forEach(([a, b], k) => { nodes[a].toArray(edgeArr, k * 6); nodes[b].toArray(edgeArr, k * 6 + 3); });
      lines(edgeArr, C2, 0.22);
      const P = small ? 14 : 26;
      const packets = Array.from({ length: P }, () => ({ e: Math.floor(Math.random() * edges.length), t: Math.random(), dir: Math.random() < 0.5 ? 1 : -1, speed: 0.004 + Math.random() * 0.006 }));
      const pArr = new Float32Array(P * 3);
      const pPoints = dots(pArr, C3, small ? 0.12 : 0.1, 1);
      const tmp = new THREE.Vector3();
      update = () => {
        packets.forEach((p, k) => {
          p.t += p.speed;
          if (p.t >= 1) {
            const end = p.dir > 0 ? edges[p.e][1] : edges[p.e][0];
            const next = edges.map((e, idx) => [e, idx]).filter(([e]) => e[0] === end || e[1] === end);
            const [e, idx] = next[Math.floor(Math.random() * next.length)];
            p.e = idx; p.dir = e[0] === end ? 1 : -1; p.t = 0;
          }
          const [a, b] = edges[p.e];
          const from = p.dir > 0 ? nodes[a] : nodes[b], to = p.dir > 0 ? nodes[b] : nodes[a];
          tmp.copy(from).lerp(to, p.t).toArray(pArr, k * 3);
        });
        pPoints.geometry.attributes.position.needsUpdate = true;
      };
    }

    if (kind === 'shield') {
      /* درع رقمي بداخله قفل، وخط مسح يمر عليه */
      const shield = new THREE.Shape();
      shield.moveTo(0, 2.1);
      shield.quadraticCurveTo(0.9, 1.75, 1.75, 1.85);
      shield.lineTo(1.75, 0.3);
      shield.quadraticCurveTo(1.6, -1.35, 0, -2.25);
      shield.quadraticCurveTo(-1.6, -1.35, -1.75, 0.3);
      shield.lineTo(-1.75, 1.85);
      shield.quadraticCurveTo(-0.9, 1.75, 0, 2.1);
      const layers = small ? [[1, 0]] : [[1, 0.18], [1, -0.18], [0.86, 0]];
      const per = small ? 160 : 220;
      const sArr = new Float32Array(layers.length * per * 3);
      layers.forEach(([sc, z], L) => shield.getSpacedPoints(per - 1).forEach((v, i) => sArr.set([v.x * sc, v.y * sc, z], (L * per + i) * 3)));
      dots(sArr, C1, small ? 0.06 : 0.05, 0.9);
      // القفل
      const body = new THREE.Shape();
      body.moveTo(-0.62, -0.05); body.lineTo(0.62, -0.05); body.lineTo(0.62, -1.05); body.lineTo(-0.62, -1.05); body.lineTo(-0.62, -0.05);
      const shackle = new THREE.Path();
      shackle.moveTo(-0.38, -0.05); shackle.lineTo(-0.38, 0.35); shackle.absarc(0, 0.35, 0.38, Math.PI, 0, true); shackle.lineTo(0.38, -0.05);
      const keyhole = new THREE.Path();
      keyhole.absarc(0, -0.45, 0.11, 0, Math.PI * 2, false);
      const lockPts = [...body.getSpacedPoints(90), ...shackle.getSpacedPoints(60), ...keyhole.getSpacedPoints(16)];
      const lArr = new Float32Array(lockPts.length * 3);
      lockPts.forEach((v, i) => lArr.set([v.x, v.y, 0], i * 3));
      dots(lArr, C3, small ? 0.06 : 0.05, 0.95);
      // خط المسح
      const scan = lines(new Float32Array([-2, 0, 0, 2, 0, 0]), C2, 0.55);
      update = t => { scan.position.y = Math.sin(t * 0.0012) * 2.1; };
    }

    if (kind === 'globe') {
      /* كرة نقطية وأقواس اتصال تمر فيها نبضات بيانات */
      const R = 2.3, N = small ? 520 : 900;
      const gArr = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) onSphere(i, N, R).toArray(gArr, i * 3);
      dots(gArr, C2, small ? 0.035 : 0.03, 0.55);
      const A = small ? 8 : 14, SEG = 48;
      const curves = [];
      for (let k = 0; k < A; k++) {
        const a = onSphere(Math.floor(Math.random() * N), N, R), b = onSphere(Math.floor(Math.random() * N), N, R);
        if (a.distanceTo(b) < 1.4) { k--; continue; }
        const mid = a.clone().add(b).normalize().multiplyScalar(R * (1.25 + a.distanceTo(b) * 0.08));
        const c = new THREE.QuadraticBezierCurve3(a, mid, b);
        curves.push(c);
        const arr = new Float32Array((SEG + 1) * 3);
        c.getPoints(SEG).forEach((v, i) => v.toArray(arr, i * 3));
        lines(arr, C1, 0.35, false);
      }
      const pArr = new Float32Array(A * 3);
      const pPoints = dots(pArr, C3, small ? 0.13 : 0.11, 1);
      const offs = curves.map(() => Math.random());
      const tmp = new THREE.Vector3();
      update = t => {
        curves.forEach((c, k) => c.getPoint((t * 0.00025 + offs[k]) % 1, tmp).toArray(pArr, k * 3));
        pPoints.geometry.attributes.position.needsUpdate = true;
      };
    }

    const pointer = { x: 0, y: 0 };
    addEventListener('pointermove', e => { pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5; }, { passive: true });
    const resize = () => {
      renderer.setSize(innerWidth, innerHeight, false);
      camera.aspect = innerWidth / innerHeight;
      camera.updateProjectionMatrix();
    };
    addEventListener('resize', resize);
    resize();

    const baseX = small ? 0 : kind === 'shield' ? -4.4 : -3.6;
    if (kind === 'shield') group.scale.setScalar(small ? 0.9 : 0.82);
    const loop = t => {
      update(t);
      const swing = kind === 'shield' ? Math.sin(t * 0.0004) * 0.45 : t * 0.00012;
      group.rotation.y = swing + scrollY * (kind === 'shield' ? 0.0004 : 0.0008);
      group.rotation.x = pointer.y * 0.25 + (kind === 'globe' ? 0.35 : 0);
      group.position.x = baseX;
      camera.position.x += (pointer.x * 1.2 - camera.position.x) * 0.04;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
})();
