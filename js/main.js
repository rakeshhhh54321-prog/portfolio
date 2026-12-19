/* =========================================================================
   Rishabh Kumar Das — Portfolio interactions
   ========================================================================= */
(() => {
  'use strict';

  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasIO = 'IntersectionObserver' in window;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ---------- Boot intro ---------- */
  function initBoot() {
    const boot = $('.boot');
    if (!boot) return;
    if (root.classList.contains('boot-skip')) {
      boot.remove();
      return;
    }
    const cleanup = () => window.removeEventListener('keydown', skip);
    function skip() {
      root.classList.add('boot-skip');
      boot.remove();
      cleanup();
    }
    boot.addEventListener('animationend', (e) => {
      if (e.target === boot && e.animationName === 'boot-out') {
        boot.remove();
        cleanup();
      }
    });
    boot.addEventListener('click', skip);
    window.addEventListener('keydown', skip);
  }

  /* ---------- Navigation ---------- */
  function initNav() {
    const nav = $('#nav');
    const toggle = $('.nav-toggle');
    const menu = $('#nav-menu');
    if (!nav || !toggle || !menu) return;

    const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    const setOpen = (open) => {
      nav.classList.toggle('is-open', open);
      document.body.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
    menu.addEventListener('click', (e) => {
      if (e.target.closest('a')) setOpen(false);
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setOpen(false);
        toggle.focus();
      }
    });
    window.matchMedia('(min-width: 1061px)').addEventListener('change', (e) => {
      if (e.matches) setOpen(false);
    });

    // Highlight the link of the section in the middle of the screen.
    const links = $$('.nav-links ul a[href^="#"]');
    const sections = [$('#hero'), ...links.map((a) => $(a.getAttribute('href')))].filter(Boolean);
    if (!hasIO) return;
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = '#' + entry.target.id;
        links.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => spy.observe(s));
  }

  /* ---------- Scroll progress ---------- */
  function initProgress() {
    const bar = $('.scroll-progress span');
    if (!bar) return;
    let ticking = false;
    const update = () => {
      const max = root.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = `scaleX(${p})`;
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* ---------- Reveal on scroll ---------- */
  function initReveal() {
    $$('[data-stagger]').forEach((group) => {
      $$(':scope > .reveal', group).forEach((el, i) => el.style.setProperty('--delay', `${i * 90}ms`));
    });
    $$('.terminal .ln').forEach((el, i) => el.style.setProperty('--i', i));

    const targets = $$('.reveal');
    if (!hasIO) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    targets.forEach((el) => io.observe(el));
  }

  /* ---------- Heading text scramble ---------- */
  const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&$<>/';
  function scramble(el) {
    const finalText = el.dataset.final;
    const chars = Array.from(finalText);
    const ends = chars.map((_, i) => 6 + i * 2 + Math.floor(Math.random() * 10));
    const lastFrame = Math.max(...ends);
    el.style.minHeight = `${el.offsetHeight}px`;
    let frame = 0;
    const tick = () => {
      let out = '';
      chars.forEach((ch, i) => {
        if (ch === ' ' || frame >= ends[i]) out += ch;
        else out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      });
      el.textContent = out;
      if (frame < lastFrame) {
        frame += 1;
        requestAnimationFrame(tick);
      } else {
        el.textContent = finalText;
        el.style.minHeight = '';
      }
    };
    tick();
  }
  function initScramble() {
    if (reduceMotion || !hasIO) return;
    const els = $$('[data-scramble]');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        scramble(entry.target);
      });
    }, { threshold: 0.6 });
    els.forEach((el) => {
      el.dataset.final = el.textContent.trim();
      el.setAttribute('aria-label', el.dataset.final);
      io.observe(el);
    });
  }

  /* ---------- Typing roles ---------- */
  function initTyped() {
    const el = $('#typed');
    if (!el || reduceMotion) return;
    let roles;
    try {
      roles = JSON.parse(el.dataset.roles || '[]');
    } catch (e) {
      return;
    }
    if (roles.length < 2) return;

    let r = 0;
    let i = roles[0].length;
    let deleting = true;
    const loop = () => {
      if (deleting) {
        i -= 1;
        el.textContent = roles[r].slice(0, i);
        if (i <= 0) {
          deleting = false;
          r = (r + 1) % roles.length;
          setTimeout(loop, 280);
          return;
        }
        setTimeout(loop, 32);
      } else {
        i += 1;
        el.textContent = roles[r].slice(0, i);
        if (i >= roles[r].length) {
          deleting = true;
          setTimeout(loop, 1900);
          return;
        }
        setTimeout(loop, 65 + Math.random() * 40);
      }
    };
    const bootDelay = root.classList.contains('boot-skip') ? 0 : 1500;
    setTimeout(loop, 2200 + bootDelay);
  }

  /* ---------- Count-up stats ---------- */
  function initCounters() {
    const els = $$('[data-count]');
    if (!els.length || reduceMotion || !hasIO) return; // HTML already shows final values
    const format = (el, v) => {
      const decimals = Number(el.dataset.decimals || 0);
      const pad = Number(el.dataset.pad || 0);
      let s = v.toFixed(decimals);
      if (pad) s = s.padStart(pad, '0');
      return s + (el.dataset.suffix || '');
    };
    els.forEach((el) => { el.textContent = format(el, 0); });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        const el = entry.target;
        const target = parseFloat(el.dataset.count);
        const duration = 1600;
        const t0 = performance.now();
        const step = (now) => {
          const p = Math.min(1, (now - t0) / duration);
          const eased = 1 - Math.pow(1 - p, 4);
          el.textContent = format(el, target * eased);
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    els.forEach((el) => io.observe(el));
  }

  /* ---------- Card spotlight + 3D tilt ---------- */
  function initCards() {
    if (!finePointer) return;
    $$('.frame').forEach((card) => {
      const canTilt = card.hasAttribute('data-tilt') && !reduceMotion;
      const max = 7;
      let raf = 0;
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
        if (!canTilt) return;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          card.style.transform = `perspective(1000px) rotateX(${((0.5 - y) * max).toFixed(2)}deg) rotateY(${((x - 0.5) * max).toFixed(2)}deg)`;
        });
      });
      card.addEventListener('pointerleave', () => {
        cancelAnimationFrame(raf);
        card.style.transform = '';
      });
    });
  }

  /* ---------- Cursor glow ---------- */
  function initCursorGlow() {
    const glow = $('.cursor-glow');
    if (!glow || !finePointer || reduceMotion) return;
    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let tx = x;
    let ty = y;
    let running = false;
    const loop = () => {
      x += (tx - x) * 0.12;
      y += (ty - y) * 0.12;
      glow.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      if (Math.abs(tx - x) > 0.4 || Math.abs(ty - y) > 0.4) requestAnimationFrame(loop);
      else running = false;
    };
    window.addEventListener('pointermove', (e) => {
      tx = e.clientX;
      ty = e.clientY;
      glow.classList.add('is-active');
      if (!running) {
        running = true;
        requestAnimationFrame(loop);
      }
    }, { passive: true });
    root.addEventListener('mouseleave', () => glow.classList.remove('is-active'));
  }

  /* ---------- Neural-network background ---------- */
  function initNeural() {
    const canvas = $('#neural-bg');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const mouse = { x: -1e4, y: -1e4 };
    const LINK = 150;
    const MOUSE_LINK = 190;
    let w = 0;
    let h = 0;
    let nodes = [];
    let raf = 0;
    let running = false;

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const seed = () => {
      const count = Math.round(Math.min(95, Math.max(28, (w * h) / 15000)));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        r: Math.random() * 1.5 + 0.5,
        c: Math.random() < 0.72 ? '0,240,255' : '167,139,250',
      }));
    };

    const update = () => {
      for (const n of nodes) {
        n.x += n.vx;
        n.y += n.vy;
        const dx = n.x - mouse.x;
        const dy = n.y - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 14400 && d2 > 0.01) { // gently push nodes away from the cursor
          const d = Math.sqrt(d2);
          const f = (1 - d / 120) * 0.6;
          n.x += (dx / d) * f;
          n.y += (dy / d) * f;
        }
        if (n.x < -30) n.x = w + 30; else if (n.x > w + 30) n.x = -30;
        if (n.y < -30) n.y = h + 30; else if (n.y > h + 30) n.y = -30;
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 0.7;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > LINK * LINK) continue;
          ctx.strokeStyle = `rgba(${a.c},${((1 - Math.sqrt(d2) / LINK) * 0.22).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
        const mx = a.x - mouse.x;
        const my = a.y - mouse.y;
        const md2 = mx * mx + my * my;
        if (md2 < MOUSE_LINK * MOUSE_LINK) {
          ctx.strokeStyle = `rgba(255,43,214,${((1 - Math.sqrt(md2) / MOUSE_LINK) * 0.5).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }
      for (const n of nodes) {
        ctx.fillStyle = `rgba(${n.c},0.85)`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = () => {
      update();
      draw();
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (running || reduceMotion) return;
      running = true;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    size();
    seed();
    draw();
    start();

    let lastW = w;
    let resizeTimer = 0;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        size();
        // Mobile URL bars change the height constantly; only reseed on real width changes.
        if (Math.abs(w - lastW) > 40) seed();
        lastW = w;
        draw();
      }, 150);
    });
    if (finePointer) {
      window.addEventListener('pointermove', (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
      }, { passive: true });
      root.addEventListener('mouseleave', () => {
        mouse.x = -1e4;
        mouse.y = -1e4;
      });
    }
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  }

  /* ---------- Copy email ---------- */
  function initCopy() {
    const btn = $('#copy-email');
    const toast = $('#toast');
    if (!btn || !toast) return;
    const msg = $('.toast-msg', toast);
    let timer = 0;
    const show = (text) => {
      msg.textContent = text;
      toast.classList.add('is-shown');
      clearTimeout(timer);
      timer = setTimeout(() => toast.classList.remove('is-shown'), 2600);
    };
    const legacyCopy = (text) => {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch (e) {
        ok = false;
      }
      ta.remove();
      return ok;
    };
    btn.addEventListener('click', async () => {
      const email = btn.dataset.email;
      let ok = false;
      try {
        await navigator.clipboard.writeText(email);
        ok = true;
      } catch (e) {
        ok = legacyCopy(email);
      }
      show(ok ? 'Email copied to clipboard' : email);
    });
  }

  /* ---------- Footer year ---------- */
  function initYear() {
    const el = $('#year');
    if (el) el.textContent = String(new Date().getFullYear());
  }

  initBoot();
  initNav();
  initProgress();
  initReveal();
  initScramble();
  initTyped();
  initCounters();
  initCards();
  initCursorGlow();
  initNeural();
  initCopy();
  initYear();
})();
