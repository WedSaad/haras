(() => {
  'use strict';

  const root = document.documentElement;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover:hover) and (pointer:fine)').matches;

  /* Scroll-linked system status */
  const progress = document.querySelector('.scroll-progress');
  const railSection = document.getElementById('railSection');
  let scrollQueued = false;
  const updateScroll = () => {
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const value = Math.min(100, Math.max(0, scrollY / max * 100));
    progress?.style.setProperty('--scroll', `${value}%`);
    scrollQueued = false;
  };
  addEventListener('scroll', () => {
    if (!scrollQueued) {
      scrollQueued = true;
      requestAnimationFrame(updateScroll);
    }
  }, { passive:true });
  updateScroll();

  /* Pointer aura and shared cursor coordinates */
  if (finePointer && !reducedMotion) {
    let pointerFrame = 0;
    let pointerX = innerWidth / 2;
    let pointerY = innerHeight / 3;
    addEventListener('pointermove', event => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (pointerFrame) return;
      pointerFrame = requestAnimationFrame(() => {
        root.style.setProperty('--mx', `${pointerX}px`);
        root.style.setProperty('--my', `${pointerY}px`);
        pointerFrame = 0;
      });
    }, { passive:true });
  }

  /* A lightweight, connected talent-signal field */
  const canvas = document.getElementById('cyberParticles');
  if (canvas && !reducedMotion) {
    const ctx = canvas.getContext('2d', { alpha:true });
    const pointer = { x:-9999, y:-9999 };
    let width = 0;
    let height = 0;
    let dpr = 1;
    let particles = [];
    let frame = 0;
    let running = !document.hidden;

    const makeParticle = () => ({
      x:Math.random() * width,
      y:Math.random() * height,
      vx:(Math.random() - .5) * .18,
      vy:(Math.random() - .5) * .18,
      r:Math.random() * 1.25 + .45,
      phase:Math.random() * Math.PI * 2
    });

    const resize = () => {
      width = innerWidth;
      height = innerHeight;
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(58, Math.max(24, Math.round(width / 28)));
      particles = Array.from({ length:count }, makeParticle);
    };

    const draw = time => {
      if (!running) return;
      ctx.clearRect(0, 0, width, height);
      const connection = width < 700 ? 92 : 126;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const distanceToPointer = Math.hypot(dx, dy);
        if (distanceToPointer < 130) {
          const force = (130 - distanceToPointer) / 130 * .035;
          p.vx += dx / Math.max(distanceToPointer, 1) * force;
          p.vy += dy / Math.max(distanceToPointer, 1) * force;
        }
        p.vx *= .992;
        p.vy *= .992;
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
        if (p.y < -10) p.y = height + 10;
        if (p.y > height + 10) p.y = -10;

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dist = Math.hypot(p.x - q.x, p.y - q.y);
          if (dist < connection) {
            const alpha = (1 - dist / connection) * .13;
            ctx.strokeStyle = `rgba(77, 245, 167, ${alpha})`;
            ctx.lineWidth = .7;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }

        const pulse = .55 + Math.sin(time * .0015 + p.phase) * .3;
        ctx.fillStyle = `rgba(104, 255, 177, ${pulse})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      frame = requestAnimationFrame(draw);
    };

    addEventListener('resize', resize, { passive:true });
    addEventListener('pointermove', event => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    }, { passive:true });
    addEventListener('pointerleave', () => {
      pointer.x = -9999;
      pointer.y = -9999;
    });
    document.addEventListener('visibilitychange', () => {
      running = !document.hidden;
      cancelAnimationFrame(frame);
      if (running) frame = requestAnimationFrame(draw);
    });
    resize();
    frame = requestAnimationFrame(draw);
  }

  /* Active chapter in navigation and side rail */
  const chapterNames = {
    summary:'٠١ / الإحاطة',
    objectives:'٠٢ / التنفيذ',
    timeline:'٠٣ / المسار',
    journey:'٠٤ / المهام',
    methodology:'٠٥ / المعايرة',
    tiers:'٠٦ / الرتب',
    value:'٠٧ / الأثر',
    register:'٠٨ / التسجيل'
  };
  const navLinks = [...document.querySelectorAll('.nav-links a[href^="#"]')];
  const chapters = Object.keys(chapterNames).map(id => document.getElementById(id)).filter(Boolean);
  const chapterObserver = new IntersectionObserver(entries => {
    const visible = entries.filter(entry => entry.isIntersecting).sort((a,b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!visible) return;
    const id = visible.target.id;
    navLinks.forEach(link => link.classList.toggle('active', link.getAttribute('href') === `#${id}`));
    if (railSection) railSection.textContent = chapterNames[id] || '٠٠ / الإشارة';
  }, { rootMargin:'-24% 0px -58% 0px', threshold:[0,.12,.35,.65] });
  chapters.forEach(chapter => chapterObserver.observe(chapter));

  /* Tactile cards, pointer light and magnetic actions */
  const tiltTargets = [...document.querySelectorAll('.screen,.folder,.jstep,.tier,.kpi')];
  if (finePointer && !reducedMotion) {
    tiltTargets.forEach(card => {
      card.classList.add('tiltable');
      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        card.style.setProperty('--ry', `${(x - .5) * 5.5}deg`);
        card.style.setProperty('--rx', `${(.5 - y) * 5.5}deg`);
        card.style.setProperty('--card-x', `${x * 100}%`);
        card.style.setProperty('--card-y', `${y * 100}%`);
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--ry', '0deg');
        card.style.setProperty('--rx', '0deg');
      });
    });

    document.querySelectorAll('.btn').forEach(button => {
      button.addEventListener('pointermove', event => {
        const rect = button.getBoundingClientRect();
        const x = (event.clientX - rect.left - rect.width / 2) * .1;
        const y = (event.clientY - rect.top - rect.height / 2) * .14;
        button.style.translate = `${x}px ${y}px`;
      });
      button.addEventListener('pointerleave', () => { button.style.translate = ''; });
    });
  }

  document.querySelectorAll('.btn').forEach(button => {
    button.addEventListener('pointerdown', event => {
      const rect = button.getBoundingClientRect();
      const ripple = document.createElement('span');
      ripple.className = 'ripple';
      ripple.style.left = `${event.clientX - rect.left}px`;
      ripple.style.top = `${event.clientY - rect.top}px`;
      ripple.style.width = ripple.style.height = `${Math.max(rect.width, rect.height) / 2}px`;
      button.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove(), { once:true });
    });
  });

  /* Encrypted briefing files and mission cards work by touch/keyboard too */
  document.querySelectorAll('.folder,.jstep').forEach(card => {
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-pressed', 'false');
    const toggle = () => {
      const group = card.parentElement;
      group?.querySelectorAll('.active').forEach(other => {
        if (other !== card) {
          other.classList.remove('active');
          other.setAttribute('aria-pressed', 'false');
        }
      });
      const active = card.classList.toggle('active');
      card.setAttribute('aria-pressed', String(active));
    };
    card.addEventListener('click', toggle);
    card.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggle();
      }
    });
  });

  /* Accessible, executable objectives */
  const objectiveRows = [...document.querySelectorAll('.crow')];
  objectiveRows.forEach((row, index) => {
    row.tabIndex = 0;
    row.setAttribute('role', 'button');
    row.setAttribute('aria-expanded', String(row.classList.contains('open')));
    const output = document.createElement('div');
    output.className = 'execution-output';
    output.setAttribute('aria-hidden', 'true');
    output.textContent = `✓ MODULE_${String(index + 1).padStart(2,'0')} VERIFIED / CHECKSUM OK`;
    row.appendChild(output);
    row.addEventListener('click', () => {
      queueMicrotask(() => objectiveRows.forEach(item => item.setAttribute('aria-expanded', String(item.classList.contains('open')))));
    });
    row.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        row.click();
      }
    });
  });

  const runButton = document.getElementById('runObjectives');
  const runtimeState = document.getElementById('runtimeState');
  let objectivesRunning = false;
  const delay = duration => new Promise(resolve => setTimeout(resolve, reducedMotion ? 15 : duration));
  runButton?.addEventListener('click', async () => {
    if (objectivesRunning) return;
    objectivesRunning = true;
    runButton.classList.add('running');
    runButton.textContent = 'EXECUTING PROTOCOL';
    if (runtimeState) runtimeState.textContent = 'RUNNING';
    objectiveRows.forEach(row => row.classList.remove('complete','executing','open'));
    for (let index = 0; index < objectiveRows.length; index++) {
      const row = objectiveRows[index];
      row.classList.add('executing','open');
      row.scrollIntoView({ block:'nearest', behavior:reducedMotion ? 'auto' : 'smooth' });
      await delay(440);
      row.classList.remove('executing');
      row.classList.add('complete');
      row.setAttribute('aria-expanded','true');
      await delay(160);
    }
    if (runtimeState) runtimeState.textContent = '5/5 VERIFIED';
    runButton.classList.remove('running');
    runButton.textContent = 'RUN AGAIN';
    objectivesRunning = false;
  });

  /* Psychometric chart: legend drives the calibrated segment */
  const legends = [...document.querySelectorAll('#donutSec .leg')];
  const segments = [...document.querySelectorAll('#donutSec .seg')];
  const donutNumber = document.querySelector('.donut-center b');
  const donutLabel = document.querySelector('.donut-center small');
  const resetDonut = () => {
    legends.forEach(item => item.classList.remove('active'));
    segments.forEach(item => item.classList.remove('dim','hot'));
    if (donutNumber) donutNumber.textContent = '100%';
    if (donutLabel) donutLabel.textContent = 'الوزن الكلي للتقييم';
  };
  const activateLegend = index => {
    legends.forEach((item, i) => item.classList.toggle('active', i === index));
    segments.forEach((segment, i) => {
      segment.classList.toggle('hot', i === index);
      segment.classList.toggle('dim', i !== index);
    });
    const legend = legends[index];
    if (donutNumber) donutNumber.textContent = legend.querySelector('.pct')?.textContent || '';
    if (donutLabel) donutLabel.textContent = legend.querySelector('.lab')?.childNodes[0]?.textContent?.trim() || 'بعد التقييم';
  };
  legends.forEach((legend, index) => {
    legend.tabIndex = 0;
    legend.setAttribute('role','button');
    legend.addEventListener('mouseenter', () => activateLegend(index));
    legend.addEventListener('focus', () => activateLegend(index));
    legend.addEventListener('mouseleave', resetDonut);
    legend.addEventListener('blur', resetDonut);
    legend.addEventListener('click', () => activateLegend(index));
    legend.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        activateLegend(index);
      }
    });
  });

  /* Live capability rank calibration */
  const rankSlider = document.getElementById('rankSlider');
  const rankReadout = document.getElementById('rankReadout');


  /* Mobile navigation accessibility */
  const burger = document.querySelector('.burger');
  const nav = document.querySelector('.nav-links');
  const shell = document.querySelector('.nav-shell');
  if (burger && nav && shell) {
    nav.id = 'primaryNavigation';
    burger.setAttribute('aria-controls', nav.id);
    burger.setAttribute('aria-expanded', 'false');
    burger.addEventListener('click', () => requestAnimationFrame(() => burger.setAttribute('aria-expanded', String(shell.classList.contains('nav-open')))));
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => burger.setAttribute('aria-expanded','false')));
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && shell.classList.contains('nav-open')) {
        shell.classList.remove('nav-open');
        burger.setAttribute('aria-expanded', 'false');
        burger.focus();
      }
    });
  }

})();
