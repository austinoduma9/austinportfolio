/* Austin Oduma portfolio. Plain JavaScript, no dependencies. */
(function () {
  'use strict';

  var root = document.documentElement;
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduced = motionQuery.matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var hasIO = 'IntersectionObserver' in window;

  function store(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* storage blocked */ }
  }

  /* Calls cb(isVisible) whenever an element enters or leaves the screen. */
  function watch(el, cb, threshold) {
    if (!hasIO) { cb(true); return; }
    new IntersectionObserver(function (entries) {
      cb(entries[entries.length - 1].isIntersecting);
    }, { threshold: threshold || 0 }).observe(el);
  }

  /* ---------- Loader ---------- */
  if (root.classList.contains('show-loader')) {
    setTimeout(function () { root.classList.remove('show-loader'); }, 950);
  }

  /* ---------- Theme ---------- */
  var themeBtn = $('#themeToggle');
  var themeMeta = $('meta[name="theme-color"]');
  var onThemeChange = [];

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    themeMeta.setAttribute('content', theme === 'light' ? '#F4F7FC' : '#0A0F1F');
    themeBtn.setAttribute('aria-label', theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
    onThemeChange.forEach(function (fn) { fn(); });
  }
  applyTheme(root.getAttribute('data-theme'));
  themeBtn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    store('ao-theme', next);
    applyTheme(next);
  });

  /* ---------- Mobile menu ---------- */
  var menuBtn = $('#menuBtn');
  var navLinks = $('#navLinks');

  function setMenu(open) {
    navLinks.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  menuBtn.addEventListener('click', function () {
    setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
  });
  navLinks.addEventListener('click', function (e) {
    if (e.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && navLinks.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('#navbar')) setMenu(false);
  });

  /* ---------- Scroll progress and active section ---------- */
  var progress = $('#progress');
  var navbar = $('#navbar');
  var spy = $$('#navLinks a').map(function (a) {
    return { link: a, section: $(a.getAttribute('href')) };
  });
  var ticking = false;

  function onScroll() {
    ticking = false;
    var max = root.scrollHeight - window.innerHeight;
    var y = window.pageYOffset;
    progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';

    var line = window.innerHeight * 0.35;
    var current = null;
    spy.forEach(function (item) {
      if (item.section.getBoundingClientRect().top <= line) current = item;
    });
    if (max > 0 && y >= max - 4) current = spy[spy.length - 1];
    spy.forEach(function (item) {
      if (item === current) item.link.setAttribute('aria-current', 'true');
      else item.link.removeAttribute('aria-current');
    });
    navbar.classList.toggle('scrolled', y > 12);
    moveHighlight(current && current.link);
  }

  function moveHighlight(link) {
    navLinks.style.setProperty('--o', link ? 1 : 0);
    if (!link) return;
    navLinks.style.setProperty('--x', link.offsetLeft + 'px');
    navLinks.style.setProperty('--w', link.offsetWidth + 'px');
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  if (document.fonts) document.fonts.ready.then(onScroll);
  onScroll();

  /* ---------- Backbone: one cable from the menu logo through every section ---------- */
  (function backbone() {
    var targets = ['#switch', '#snapshot .snapshot', '.stats', '#aboutTitle', '#experienceTitle', '#skillsTitle',
      '#projectsTitle', '#certsTitle', '#educationTitle', '#contactTitle'];
    function el(className, parent) {
      var node = document.createElement('div');
      node.className = className;
      node.setAttribute('aria-hidden', 'true');
      parent.appendChild(node);
      return node;
    }
    var trunk = el('trunk', document.body);
    var lit = el('trunk-lit', trunk);
    var head = el('trunk-head', trunk);
    var drops = targets.map(function (sel) {
      var node = el('trunk-drop', trunk);
      return { node: node, target: $(sel), y: 0, on: false };
    });

    /* The short lead that joins the logo to the cable */
    var NS = 'http://www.w3.org/2000/svg';
    var feed = document.createElementNS(NS, 'svg');
    feed.setAttribute('class', 'feed');
    feed.setAttribute('aria-hidden', 'true');
    var feedPath = document.createElementNS(NS, 'path');
    var feedSignal = document.createElementNS(NS, 'path');
    feedSignal.setAttribute('class', 'feed-signal');
    feed.appendChild(feedPath);
    feed.appendChild(feedSignal);
    var navbar = $('#navbar');
    navbar.insertBefore(feed, navbar.firstChild);

    var top = 0, length = 0, queued = false;

    /* Layout position that ignores the scroll-reveal offsets */
    function pageTop(node) {
      var y = 0;
      while (node) { y += node.offsetTop; node = node.offsetParent; }
      return y;
    }

    function layout() {
      var gutter = $('#about .container').getBoundingClientRect().left;
      var x = Math.max(9, gutter - 36);
      var mark = $('.logo-mark').getBoundingClientRect();
      var navH = navbar.offsetHeight;
      var lx = mark.left + mark.width / 2;
      top = navH + 22;
      var d = 'M' + lx + ' ' + (navH / 2 + mark.height / 2) + ' V' + (navH - 6) +
        ' C' + lx + ' ' + (navH + 12) + ' ' + x + ' ' + (navH + 4) + ' ' + x + ' ' + top;
      feedPath.setAttribute('d', d);
      feedSignal.setAttribute('d', d);

      drops.forEach(function (drop) {
        var t = drop.target;
        var isHeading = t.tagName === 'H2';
        var offset = isHeading ? parseFloat(getComputedStyle(t).fontSize) * 0.6 : 22;
        drop.y = pageTop(t) + offset - top;
        drop.node.style.top = drop.y + 'px';
        drop.node.style.width = Math.max(gutter - x, 6) + 'px';
      });
      length = drops[drops.length - 1].y;
      trunk.style.left = x + 'px';
      trunk.style.top = top + 'px';
      trunk.style.height = length + 'px';
      update();
    }

    /* The signal follows the reader, a little below the middle of the screen. */
    function update() {
      queued = false;
      var y = window.pageYOffset;
      var max = root.scrollHeight - window.innerHeight;
      var tip = y >= max - 4 ? length : Math.max(0, Math.min(length, y + window.innerHeight * 0.6 - top));
      lit.style.height = tip + 'px';
      head.style.transform = 'translateY(' + tip + 'px)';
      drops.forEach(function (drop) {
        var on = tip >= drop.y - 1;
        if (on === drop.on) return;
        drop.on = on;
        drop.node.classList.toggle('on', on);
        var section = drop.target.closest('section');
        section.classList.toggle('linked', on);
        var link = section.id && $('#navLinks a[href="#' + section.id + '"]');
        if (link) link.classList.toggle('reached', on);
      });
    }

    window.addEventListener('scroll', function () {
      if (!queued) { queued = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', layout);
    window.addEventListener('load', layout);
    if (document.fonts) document.fonts.ready.then(layout);
    /* Expanding a role or filtering skills moves everything below it. */
    if ('ResizeObserver' in window) new ResizeObserver(layout).observe($('#main'));
    layout();
  })();

  /* ---------- Scroll reveal ---------- */
  $$('.stagger').forEach(function (group) {
    Array.prototype.forEach.call(group.children, function (child, i) { child.style.setProperty('--i', i); });
  });
  var revealItems = $$('.reveal, .stagger');
  if (hasIO && !reduced) {
    var revealer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in-view');
        revealer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
    revealItems.forEach(function (el) { revealer.observe(el); });
  } else {
    revealItems.forEach(function (el) { el.classList.add('in-view'); });
  }

  /* ---------- Stats: squares regroup to draw each number ---------- */
  (function impact() {
    var box = $('#impact');
    var canvas = $('#impactCanvas');
    var ctx = canvas && canvas.getContext('2d');
    if (!ctx) return;
    var buttons = $$('button', box);
    var num = $('#impactNum'), label = $('#impactLabel'), key = $('#impactKey');
    var dots = [], w = 0, h = 0, current = 2, shown = 0;
    var frame = null, timer = null, countFrame = null;
    var visible = false, hovering = false, chosen = false;
    var palette = {}, litColor, dimColor, icon = 'person', pointer = null;
    for (var i = 0; i < 400; i++) dots.push({ x: 0, y: 0, s: 0, a: 0, tx: 0, ty: 0, ts: 0, ta: 0, ox: 0, oy: 0, wait: 0, lit: true });

    function readColors() {
      var css = getComputedStyle(root);
      ['cyan', 'emerald'].forEach(function (n) { palette[n] = css.getPropertyValue('--' + n).trim(); });
      palette.violet = css.getPropertyValue('--violet-text').trim();
      litColor = palette[buttons[current].dataset.color];
      dimColor = css.getPropertyValue('--field-border').trim();
    }

    /* Work out where each square belongs for the selected figure. */
    function arrange() {
      var data = buttons[current].dataset;
      var value = Number(data.value), percent = data.suffix === '%';
      var count = percent ? 100 : value;
      var cols = percent ? 10 : Math.max(1, Math.ceil(Math.sqrt(count * w / h)));
      if (count === 4) cols = 4;
      var rows = Math.ceil(count / cols);
      var cell = Math.min(w / cols, h / rows, 80);
      var left = (w - cols * cell) / 2, top = (h - rows * cell) / 2;
      dots.forEach(function (d, i) {
        if (i < count) {
          d.tx = left + (i % cols + 0.5) * cell;
          d.ty = top + (Math.floor(i / cols) + 0.5) * cell;
          d.ts = cell * (count > 150 ? 0.82 : 0.7);
          d.lit = !percent || i < value;
          d.ta = d.lit ? 1 : 0.35;
        } else {
          d.tx = w / 2; d.ty = h / 2; d.ts = 0; d.ta = 0;
        }
        d.wait = Math.floor(i / count * 18);
      });
    }

    /* One small icon per unit, centred on (x, y) with size s. */
    function glyph(x, y, s, n) {
      var r = s / 2;
      ctx.beginPath();
      if (icon === 'person') {
        ctx.arc(x, y - r * 0.48, r * 0.42, 0, Math.PI * 2);
        ctx.moveTo(x - r * 0.8, y + r);
        ctx.arc(x, y + r * 0.78, r * 0.8, Math.PI, 0);
        ctx.lineTo(x + r * 0.8, y + r);
        ctx.fill();
      } else if (icon === 'wifi') {
        ctx.lineWidth = s * 0.12;
        [0.5, 0.95, 1.4].forEach(function (k) {
          ctx.beginPath(); ctx.arc(x, y + r * 0.7, r * k, Math.PI * 1.25, Math.PI * 1.75); ctx.stroke();
        });
        ctx.beginPath(); ctx.arc(x, y + r * 0.65, s * 0.09, 0, Math.PI * 2); ctx.fill();
      } else if (icon === 'check') {
        ctx.lineWidth = s * 0.18;
        ctx.moveTo(x - r * 0.75, y); ctx.lineTo(x - r * 0.15, y + r * 0.6); ctx.lineTo(x + r * 0.8, y - r * 0.55);
        ctx.stroke();
      } else if (icon === 'shield') {
        ctx.moveTo(x, y - r);
        ctx.lineTo(x + r * 0.85, y - r * 0.6);
        ctx.quadraticCurveTo(x + r * 0.85, y + r * 0.55, x, y + r);
        ctx.quadraticCurveTo(x - r * 0.85, y + r * 0.55, x - r * 0.85, y - r * 0.6);
        ctx.fill();
      } else if (icon === 'device') {
        ctx.fillRect(x - r, y + r * 0.1, s, s * 0.34);
        ctx.fillRect(x - r * 0.65, y - r * 0.8, s * 0.09, s * 0.45);
        ctx.fillRect(x + r * 0.48, y - r * 0.8, s * 0.09, s * 0.45);
      } else if (icon === 'cube') {
        ctx.lineWidth = s * 0.07;
        ctx.lineJoin = 'round';
        ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.9, y - r * 0.5); ctx.lineTo(x + r * 0.9, y + r * 0.5);
        ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.9, y + r * 0.5); ctx.lineTo(x - r * 0.9, y - r * 0.5); ctx.closePath();
        ctx.moveTo(x - r * 0.9, y - r * 0.5); ctx.lineTo(x, y); ctx.lineTo(x + r * 0.9, y - r * 0.5);
        ctx.moveTo(x, y); ctx.lineTo(x, y + r);
        ctx.stroke();
      } else if (icon === 'year') {
        ctx.lineWidth = 3;
        ctx.strokeRect(x - r, y - r, s, s);
        ctx.font = '800 ' + Math.max(1, s * 0.5) + 'px Archivo, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(n + 1, x, y);
      } else {
        ctx.fillRect(x - r, y - r, s, s);
      }
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      dots.forEach(function (d, n) {
        if (d.a < 0.02 || d.s < 0.5) return;
        ctx.globalAlpha = d.a;
        ctx.fillStyle = ctx.strokeStyle = d.lit ? litColor : dimColor;
        glyph(d.x + d.ox, d.y + d.oy, d.s, n);
      });
      ctx.globalAlpha = 1;
    }

    function tick() {
      var moving = false;
      dots.forEach(function (d) {
        /* Icons dodge the cursor, then spring back. */
        var px = 0, py = 0;
        if (pointer && d.a > 0.02) {
          var dx = d.x - pointer.x, dy = d.y - pointer.y, dist = Math.hypot(dx, dy) || 1;
          if (dist < 70) { var push = (70 - dist) * 0.6; px = dx / dist * push; py = dy / dist * push; }
        }
        d.ox += (px - d.ox) * 0.2;
        d.oy += (py - d.oy) * 0.2;
        if (Math.abs(px - d.ox) + Math.abs(py - d.oy) > 0.1) moving = true;
        if (d.wait > 0) { d.wait--; moving = true; return; }
        ['x', 'y', 's', 'a'].forEach(function (p) {
          var gap = d['t' + p] - d[p];
          if (Math.abs(gap) > 0.05) { d[p] += gap * 0.14; moving = true; }
          else d[p] = d['t' + p];
        });
      });
      draw();
      frame = moving ? requestAnimationFrame(tick) : null;
    }

    function settle() {
      if (reduced) {
        dots.forEach(function (d) { d.x = d.tx; d.y = d.ty; d.s = d.ts; d.a = d.ta; });
        draw();
      } else if (frame === null) {
        frame = requestAnimationFrame(tick);
      }
    }

    function count(value, suffix) {
      cancelAnimationFrame(countFrame);
      var from = shown, start = null;
      if (reduced) { shown = value; num.textContent = value + suffix; return; }
      countFrame = requestAnimationFrame(function step(now) {
        if (start === null) start = now;
        var t = Math.min((now - start) / 800, 1);
        shown = Math.round(from + (value - from) * (1 - Math.pow(1 - t, 3)));
        num.textContent = shown + suffix;
        if (t < 1) countFrame = requestAnimationFrame(step);
      });
    }

    function show(i) {
      current = i;
      var button = buttons[i];
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
      label.textContent = $('span', button).textContent;
      key.textContent = button.dataset.key;
      icon = button.dataset.icon;
      litColor = palette[button.dataset.color];
      box.style.setProperty('--accent', litColor);
      count(Number(button.dataset.value), button.dataset.suffix);
      arrange();
      settle();
    }

    function schedule() {
      clearTimeout(timer);
      box.classList.remove('auto');
      if (reduced || chosen || hovering || !visible || document.hidden) return;
      void box.offsetWidth; /* restart the timer bar */
      box.classList.add('auto');
      timer = setTimeout(function () { show((current + 1) % buttons.length); schedule(); }, 3500);
    }

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var newW = canvas.clientWidth, newH = canvas.clientHeight;
      if (!newW || !newH || (newW === w && newH === h)) return;
      w = newW; h = newH;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      arrange();
      settle();
      draw();
    }

    /* A visitor's choice stays on screen. */
    buttons.forEach(function (button, i) {
      button.addEventListener('click', function () { chosen = true; show(i); schedule(); });
    });
    box.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hovering = true; schedule(); } });
    box.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { hovering = false; schedule(); } });
    box.addEventListener('focusin', function () { hovering = true; schedule(); });
    box.addEventListener('focusout', function () { hovering = false; schedule(); });
    if (!reduced) {
      var move = function (e) {
        var rect = canvas.getBoundingClientRect();
        var p = e.touches ? e.touches[0] : e;
        pointer = { x: p.clientX - rect.left, y: p.clientY - rect.top };
        settle();
      };
      var leave = function () { pointer = null; settle(); };
      canvas.addEventListener('mousemove', move);
      canvas.addEventListener('mouseleave', leave);
      canvas.addEventListener('touchstart', move, { passive: true });
      canvas.addEventListener('touchmove', move, { passive: true });
      canvas.addEventListener('touchend', leave);
      canvas.addEventListener('touchcancel', leave);
    }
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', schedule);
    onThemeChange.push(function () {
      readColors();
      box.style.setProperty('--accent', litColor);
      draw();
    });
    readColors();
    resize();

    var introduced = false;
    watch(canvas, function (v) {
      visible = v;
      if (v && !introduced) {
        introduced = true;
        /* First view: squares fly in from all over. */
        dots.forEach(function (d) { d.x = Math.random() * w; d.y = Math.random() * h; d.s = 2; d.a = 0; });
        shown = 0;
        show(current);
      }
      schedule();
    }, 0.4);
  })();

  /* ---------- Hero roles: patch lead moves between switch ports ---------- */
  (function patchPanel() {
    var hero = $('#home'), svg = $('#patch'), badge = $('#badge'), panel = $('#switch');
    var ports = $$('.port', panel);
    var jacket = $('.patch-jacket', svg), signal = $('.patch-signal', svg), plug = $('.patch-plug', svg);
    var active = 0, x = null, anim = null, timer = null, held = false, visible = true;

    function target() {
      var h = hero.getBoundingClientRect();
      var jack = $('.jack', ports[active]).getBoundingClientRect();
      return jack.left - h.left + jack.width / 2;
    }

    /* Draws the lead: down from the badge, along a cable run, into the port. */
    function draw(px) {
      var h = hero.getBoundingClientRect();
      var b = badge.getBoundingClientRect();
      var jack = $('.jack', ports[active]).getBoundingClientRect();
      var bx = b.left - h.left + b.width / 2, by = b.bottom - h.top;
      var py = jack.top - h.top + 6;
      var run = panel.getBoundingClientRect().top - h.top - 20;
      var dir = px < bx ? -1 : 1;
      var r = Math.min(12, Math.abs(px - bx) / 2);
      var d = 'M' + bx + ' ' + by + ' V' + (run - r) +
        ' Q' + bx + ' ' + run + ' ' + (bx + dir * r) + ' ' + run +
        ' H' + (px - dir * r) +
        ' Q' + px + ' ' + run + ' ' + px + ' ' + (run + r) + ' V' + py;
      jacket.setAttribute('d', d);
      signal.setAttribute('d', d);
      plug.setAttribute('x', px - 11);
      plug.setAttribute('y', py - 6);
      x = px;
    }

    function select(i) {
      active = i;
      ports.forEach(function (p, n) { p.classList.toggle('active', n === i); });
      cancelAnimationFrame(anim);
      var from = x, to = target(), start = null;
      if (from === null || reduced) { draw(to); return; }
      anim = requestAnimationFrame(function step(now) {
        if (start === null) start = now;
        var t = Math.min((now - start) / 450, 1);
        draw(from + (to - from) * (1 - Math.pow(1 - t, 3)));
        if (t < 1) anim = requestAnimationFrame(step);
      });
    }

    function schedule() {
      clearTimeout(timer);
      if (reduced || held || !visible || document.hidden) return;
      timer = setTimeout(function () { select((active + 1) % ports.length); schedule(); }, 3000);
    }

    ports.forEach(function (port, i) {
      var pick = function () { select(i); };
      port.addEventListener('mouseenter', pick);
      port.addEventListener('focus', pick);
    });
    panel.addEventListener('mouseenter', function () { held = true; schedule(); });
    panel.addEventListener('mouseleave', function () { held = false; schedule(); });
    panel.addEventListener('focusin', function () { held = true; schedule(); });
    panel.addEventListener('focusout', function () { held = false; schedule(); });

    function redraw() { cancelAnimationFrame(anim); draw(target()); }
    window.addEventListener('resize', redraw);
    window.addEventListener('load', redraw);
    if (document.fonts) document.fonts.ready.then(redraw);
    if ('ResizeObserver' in window) new ResizeObserver(redraw).observe(hero);
    document.addEventListener('visibilitychange', schedule);
    watch(hero, function (v) { visible = v; schedule(); });
    redraw();
    schedule();
  })();

  /* ---------- Hero background: cable routes carrying packets ---------- */
  (function cableRoutes() {
    var canvas = $('#network');
    var ctx = canvas && canvas.getContext('2d');
    if (!ctx) return;

    var CELL = 44, routes = [], w = 0, h = 0, frame = null, last = null, onScreen = true;
    var pointer = null, colors = [];

    function readColors() {
      var css = getComputedStyle(root);
      colors = ['--cyan', '--emerald', '--violet'].map(function (n) { return css.getPropertyValue(n).trim(); });
    }
    function rand(n) { return Math.floor(Math.random() * n); }

    /* A route is a run of horizontal and vertical segments on the grid. */
    function makeRoute(i) {
      var x = rand(Math.ceil(w / CELL)) * CELL, y = rand(Math.ceil(h / CELL)) * CELL;
      var points = [{ x: x, y: y }], length = 0, across = i % 2 === 0;
      var sx = x < w / 2 ? 1 : -1, sy = y < h / 2 ? 1 : -1;
      for (var s = 0; s < 3 + rand(2); s++) {
        var step = (2 + rand(4)) * CELL;
        if (across) x += sx * step; else y += sy * step;
        across = !across;
        points.push({ x: x, y: y });
        length += step;
      }
      return { points: points, length: length, at: Math.random() * length, speed: 40 + rand(60), color: i % 3 };
    }

    function pointAt(route, dist) {
      for (var i = 1; i < route.points.length; i++) {
        var a = route.points[i - 1], b = route.points[i];
        var len = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
        if (dist <= len) return { x: a.x + (b.x - a.x) * dist / len, y: a.y + (b.y - a.y) * dist / len };
        dist -= len;
      }
      return route.points[route.points.length - 1];
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      routes.forEach(function (route) {
        var head = pointAt(route, route.at);
        var near = pointer && Math.hypot(head.x - pointer.x, head.y - pointer.y) < 190;
        var color = colors[route.color];
        ctx.strokeStyle = ctx.fillStyle = color;
        ctx.lineWidth = near ? 2 : 1;
        ctx.globalAlpha = near ? 0.6 : 0.17;
        ctx.beginPath();
        route.points.forEach(function (p, i) { if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); });
        ctx.stroke();
        [route.points[0], route.points[route.points.length - 1]].forEach(function (p) {
          ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
        });
        /* Packet with a short trail */
        for (var t = 0; t < 5; t++) {
          if (route.at - t * 6 < 0) break;
          var q = pointAt(route, route.at - t * 6);
          ctx.globalAlpha = (near ? 1 : 0.65) * (1 - t / 5);
          ctx.fillRect(q.x - 2, q.y - 2, 4, 4);
        }
      });
      ctx.globalAlpha = 1;
    }

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var newW = canvas.clientWidth;
      var rebuild = newW !== w || !routes.length;
      w = newW; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (rebuild) {
        var count = w < 768 ? 10 : Math.min(Math.round(w / 55), 28);
        routes = [];
        for (var i = 0; i < count; i++) routes.push(makeRoute(i));
      }
      draw();
    }

    function tick(now) {
      var dt = last === null ? 0 : Math.min((now - last) / 1000, 0.05);
      last = now;
      routes.forEach(function (r) { r.at = (r.at + r.speed * dt) % r.length; });
      draw();
      frame = requestAnimationFrame(tick);
    }

    function update() {
      var run = onScreen && !document.hidden && !reduced;
      if (run && frame === null) { last = null; frame = requestAnimationFrame(tick); }
      else if (!run && frame !== null) { cancelAnimationFrame(frame); frame = null; }
    }

    function move(e) {
      var rect = canvas.getBoundingClientRect();
      var p = e.touches ? e.touches[0] : e;
      pointer = { x: p.clientX - rect.left, y: p.clientY - rect.top };
    }
    function leave() { pointer = null; }

    readColors();
    resize();
    if (!reduced) {
      var hero = $('#home');
      hero.addEventListener('mousemove', move);
      hero.addEventListener('mouseleave', leave);
      hero.addEventListener('touchstart', move, { passive: true });
      hero.addEventListener('touchmove', move, { passive: true });
      hero.addEventListener('touchend', leave);
      hero.addEventListener('touchcancel', leave);
    }
    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 150);
    });
    window.addEventListener('load', resize);
    document.addEventListener('visibilitychange', update);
    onThemeChange.push(function () { readColors(); draw(); });
    watch(canvas, function (visible) { onScreen = visible; update(); });
    update();
  })();

  /* ---------- Cursor glow (desktop only) ---------- */
  if (finePointer && !reduced) {
    var glow = $('#cursorGlow');
    var gx = 0, gy = 0, queued = false;
    window.addEventListener('mousemove', function (e) {
      gx = e.clientX; gy = e.clientY;
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () {
        queued = false;
        glow.style.transform = 'translate(' + gx + 'px,' + gy + 'px)';
        glow.classList.add('on');
      });
    }, { passive: true });
    root.addEventListener('mouseleave', function () { glow.classList.remove('on'); });
  }

  /* ---------- Skill filters ---------- */
  var chips = $$('.chip');
  var skillCards = $$('.skill');
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var filter = chip.dataset.filter;
      var shown = 0;
      chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
      skillCards.forEach(function (card) {
        card.hidden = filter !== 'all' && card.dataset.category !== filter;
        card.style.setProperty('--i', card.hidden ? 0 : shown);
        if (!card.hidden) shown++;
      });
      $('#filterStatus').textContent = 'Showing ' + shown + ' skill ' + (shown === 1 ? 'category' : 'categories');
    });
  });

  /* ---------- Project carousel ---------- */
  (function carousel() {
    var box = $('#carousel');
    if (!box) return;
    var track = $('#track', box);
    var slides = $$('.slide', box);
    var dotsWrap = $('#dots', box);
    var toggle = $('#autoplayBtn', box);
    var index = 0, timer = null;
    var hovering = false, focused = false, visible = false, stopped = false;

    var dots = slides.map(function (slide, i) {
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'dot';
      dot.setAttribute('aria-label', 'Show project ' + (i + 1) + ' of ' + slides.length);
      dot.addEventListener('click', function () { go(i); });
      dotsWrap.appendChild(dot);
      return dot;
    });

    function mark(i) {
      index = i;
      dots.forEach(function (d, n) {
        if (n === i) d.setAttribute('aria-current', 'true');
        else d.removeAttribute('aria-current');
      });
      /* Off-screen slides are removed from the tab order. */
      slides.forEach(function (s, n) { s.inert = n !== i; });
    }

    function go(i) {
      var next = (i + slides.length) % slides.length;
      /* Don't lose keyboard focus when the current slide becomes inert. */
      if (next !== index && slides[index].contains(document.activeElement)) track.focus({ preventScroll: true });
      track.scrollTo({ left: next * track.clientWidth, behavior: reduced ? 'auto' : 'smooth' });
      mark(next);
      schedule();
    }

    function schedule() {
      clearTimeout(timer);
      if (reduced || stopped || hovering || focused || !visible || document.hidden) return;
      timer = setTimeout(function () { go(index + 1); }, 5500);
    }

    /* Keep dots in step with swipes and trackpad scrolling. */
    var settle;
    track.addEventListener('scroll', function () {
      clearTimeout(settle);
      settle = setTimeout(function () {
        var i = Math.round(track.scrollLeft / track.clientWidth);
        if (i !== index && i >= 0 && i < slides.length) { mark(i); schedule(); }
      }, 120);
    }, { passive: true });

    $('#prevSlide', box).addEventListener('click', function () { go(index - 1); });
    $('#nextSlide', box).addEventListener('click', function () { go(index + 1); });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
      else if (e.key === 'Home') { e.preventDefault(); go(0); }
      else if (e.key === 'End') { e.preventDefault(); go(slides.length - 1); }
    });

    box.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hovering = true; schedule(); } });
    box.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { hovering = false; schedule(); } });
    box.addEventListener('focusin', function () { focused = true; schedule(); });
    box.addEventListener('focusout', function (e) {
      if (!box.contains(e.relatedTarget)) { focused = false; schedule(); }
    });
    /* A swipe means the visitor is in control: stop autoplay. */
    track.addEventListener('touchstart', function () { setStopped(true); }, { passive: true });

    function setStopped(value) {
      stopped = value;
      toggle.textContent = value ? 'Play' : 'Pause';
      toggle.setAttribute('aria-label', value ? 'Start automatic slide show' : 'Pause automatic slide show');
      schedule();
    }
    toggle.addEventListener('click', function () { setStopped(!stopped); });
    if (reduced) toggle.hidden = true;
    else setStopped(false);

    window.addEventListener('resize', function () { track.scrollTo({ left: index * track.clientWidth }); });
    document.addEventListener('visibilitychange', schedule);
    mark(0);
    watch(box, function (v) { visible = v; schedule(); }, 0.35);

    /* 3D tilt (mouse only) */
    if (finePointer && !reduced) {
      $$('.tilt', box).forEach(function (card) {
        card.addEventListener('mousemove', function (e) {
          var r = card.getBoundingClientRect();
          var x = (e.clientX - r.left) / r.width - 0.5;
          var y = (e.clientY - r.top) / r.height - 0.5;
          card.style.transform = 'rotateX(' + (-y * 5).toFixed(2) + 'deg) rotateY(' + (x * 6).toFixed(2) + 'deg)';
        });
        card.addEventListener('mouseleave', function () { card.style.transform = ''; });
      });
    }
  })();

  /* ---------- Project video: plays only while on screen ---------- */
  $$('.clip').forEach(function (clip) {
    var video = $('video', clip), btn = $('.clip-btn', clip);
    var wanted = !reduced, visible = false; /* reduced motion: starts only on request */
    video.muted = true;
    function label() {
      btn.textContent = video.paused ? 'Play' : 'Pause';
      btn.setAttribute('aria-label', (video.paused ? 'Play' : 'Pause') + ' animation');
    }
    function sync() {
      if (wanted && visible && !document.hidden) {
        var started = video.play();
        if (started) started.catch(label); /* autoplay blocked: the button still works */
      } else {
        video.pause();
      }
    }
    btn.addEventListener('click', function () { wanted = video.paused; visible = true; sync(); });
    video.addEventListener('play', label);
    video.addEventListener('pause', label);
    document.addEventListener('visibilitychange', sync);
    label();
    watch(video, function (v) { visible = v; sync(); }, 0.35);
  });

  /* ---------- Certification marquee ---------- */
  (function marquee() {
    var box = $('#marquee');
    var btn = $('#marqueeBtn');
    if (!box || reduced) { if (btn) btn.hidden = true; return; }
    var track = $('#marqueeTrack');
    var list = track.firstElementChild;
    /* Repeat badges so one half is always wider than large screens. */
    $$('li', list).forEach(function (li) {
      var copy = li.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      list.appendChild(copy);
    });
    var second = list.cloneNode(true);
    second.setAttribute('aria-hidden', 'true');
    track.appendChild(second);
    box.classList.add('is-running');

    btn.addEventListener('click', function () {
      var paused = box.classList.toggle('is-paused');
      btn.textContent = paused ? 'Resume scrolling' : 'Pause scrolling';
    });
  })();

  /* ---------- Toast and copy email ---------- */
  var toastEl = $('#toast');
  var toastTimer;
  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }

  function fallbackCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    area.remove();
    return ok;
  }

  var copyBtn = $('#copyEmail');
  copyBtn.addEventListener('click', function () {
    var text = copyBtn.dataset.copy;
    var done = function () { toast('Email copied to clipboard'); };
    var failed = function () {
      if (fallbackCopy(text)) done();
      else toast('Copy failed. Email: ' + text);
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, failed);
    else failed();
  });

  /* ---------- Contact form (mailto) ---------- */
  var form = $('#contactForm');
  form.addEventListener('submit', function (e) {
    if (form.dataset.mode !== 'mailto') return; /* Formspree: normal submit */
    e.preventDefault();
    var name = $('#cfName').value.trim();
    var email = $('#cfEmail').value.trim();
    var message = $('#cfMessage').value.trim();
    var subject = 'Portfolio enquiry from ' + name;
    var body = message + '\n\nFrom: ' + name + '\nReply to: ' + email;
    window.location.href = 'mailto:austinoduma9@gmail.com?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(body);
    toast('Opening your email app…');
  });

  /* ---------- Mini terminal ---------- */
  (function terminal() {
    var dialog = $('#terminal');
    var openBtn = $('#terminalBtn');
    if (!dialog || typeof dialog.showModal !== 'function') { openBtn.hidden = true; return; }
    var output = $('#terminalOutput');
    var input = $('#terminalInput');
    var history = [], cursor = 0;

    var commands = {
      help: [
        'Commands: whoami, skills, experience, contact, cv, clear, exit'
      ],
      whoami: [
        'Austin Oduma',
        'Network Engineer | Cybersecurity Analyst | ICT Support Specialist | Founder, Oduma Corp',
        'Nairobi, Kenya',
        '4+ years of experience. Open to opportunities: remote, on-site & relocation.'
      ],
      skills: [
        'Networking: routers, switches, access points, Wi-Fi, LAN/WAN, telephony, surveillance systems, patch management, MDM, cable termination, Wi-Fi mapping, EDR, Cisco Packet Tracer',
        'IT Support: Active Directory, SCCM, Windows Server, preventive maintenance, VPNs, Microsoft 365, Tier 2 & 3 support',
        'Security: BitLocker, Fortinet, Kaspersky, firewalls, Wireshark, Nmap, Burp Suite, OSINT tools, endpoint protection, CS-Labs',
        'Web: WordPress, HTML/CSS, Render, GitHub, cPanel, PostgreSQL',
        'Data: MS Excel, Power BI, Tableau',
        'Design: Canva, Figma, Blender, Asana, MS Office',
        'Soft: critical thinking, communication, problem solving, leadership, innovation, organisation, teamwork'
      ],
      experience: [
        'Aug 2025 – Present   Network Engineer, NetworX, Kuwait City',
        'Dec 2023 – Present   Founder, Oduma Corp, Nairobi',
        'Jan 2023 – May 2024  Cybersecurity & IT Associate, South-End Tech Limited, Nairobi',
        'Jul 2021 – Sep 2021  Infrastructure Management Intern, Sanlam PLC, Nairobi'
      ],
      contact: [
        { text: 'Email: austinoduma9@gmail.com', href: 'mailto:austinoduma9@gmail.com' },
        { text: 'Phone/WhatsApp: +254 182759166', href: 'tel:+254182759166' },
        { text: 'LinkedIn: https://www.linkedin.com/in/austin-oduma', href: 'https://www.linkedin.com/in/austin-oduma' },
        { text: 'GitHub: https://github.com/austinoduma9', href: 'https://github.com/austinoduma9' }
      ],
      cv: [
        { text: 'Download CV (PDF)', href: 'assets/Austin_Oduma_CV.pdf', download: 'Austin_Oduma_CV.pdf' }
      ]
    };

    /* All output is built with textContent, so typed input is never run as HTML. */
    function print(item, className) {
      var p = document.createElement('p');
      if (className) p.className = className;
      if (typeof item === 'string') {
        p.textContent = item;
      } else {
        var a = document.createElement('a');
        a.textContent = item.text;
        a.href = item.href;
        if (item.download) a.download = item.download;
        else if (item.href.indexOf('http') === 0) { a.target = '_blank'; a.rel = 'noopener'; }
        p.appendChild(a);
      }
      output.appendChild(p);
    }

    function welcome() { print('Secure shell ready. Type "help" to list commands.'); }

    function run(raw) {
      var cmd = raw.trim().toLowerCase();
      if (!cmd) return;
      history.push(cmd); cursor = history.length;
      if (cmd === 'clear') { output.textContent = ''; welcome(); return; }
      if (cmd === 'exit') { dialog.close(); return; }
      print('$ ' + cmd, 'cmd');
      if (Object.prototype.hasOwnProperty.call(commands, cmd)) {
        commands[cmd].forEach(function (item) { print(item); });
      } else {
        print('command not found: ' + cmd + '. Try "help".');
      }
      output.scrollTop = output.scrollHeight;
    }

    function open() {
      if (dialog.open) return;
      setMenu(false);
      if (!output.childElementCount) welcome();
      dialog.showModal();
      input.focus();
    }

    openBtn.addEventListener('click', open);
    $('#terminalClose').addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
    $('#terminalForm').addEventListener('submit', function (e) {
      e.preventDefault();
      run(input.value);
      input.value = '';
    });
    input.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      cursor = Math.max(0, Math.min(history.length, cursor + (e.key === 'ArrowUp' ? -1 : 1)));
      input.value = history[cursor] || '';
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== '~' && e.key !== '`') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
      e.preventDefault();
      open();
    });
  })();
})();
