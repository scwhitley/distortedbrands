// Motion effects and transitions for distortedbrands.com.
// Everything here is decoration: the pages work the same without it, and it all
// stays off for visitors who ask their device to reduce motion.
// "Maybe" effects only run in review mode: open any page with ?review to turn it on
// (it sticks in this browser), and ?review=off to turn it off.
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // ---------- Review mode ----------
  var review = false;
  try {
    var q = new URLSearchParams(location.search).get('review');
    if (q === 'off') localStorage.removeItem('db-review');
    else if (q !== null) localStorage.setItem('db-review', '1');
    review = localStorage.getItem('db-review') === '1';
  } catch (e) { review = /[?&]review(?!=off)/.test(location.search); }
  if (review) {
    document.documentElement.classList.add('review');
    var bar = document.createElement('div');
    bar.className = 'review-bar mono';
    bar.innerHTML = 'Review mode · red circles mark effects to approve · <a href="?review=off">Turn off</a>';
    document.body.appendChild(bar);
  }
  function markReview(el, label) {
    if (!el) return;
    el.classList.add('review-ring');
    el.setAttribute('data-review', 'Review: ' + label);
  }

  function lettersOf(el) {
    // Wrap each letter in a span (words kept together so lines still wrap), keep the text readable for screen readers.
    var text = el.textContent;
    el.setAttribute('aria-label', text);
    el.textContent = '';
    text.split(/(\s+)/).forEach(function (part) {
      if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(' ')); return; }
      if (!part) return;
      var w = document.createElement('span');
      w.className = 'fx-word'; w.setAttribute('aria-hidden', 'true');
      part.split('').forEach(function (ch) {
        var s = document.createElement('span');
        s.className = 'fx-letter'; s.textContent = ch;
        w.appendChild(s);
      });
      el.appendChild(w);
    });
    return el.querySelectorAll('.fx-letter');
  }

  // ---------- Origin-aware phone menu (CSS does the animation; set its origin here) ----------
  var menuBtn = document.querySelector('.menu-btn');
  var nav = document.getElementById('menu');
  if (menuBtn && nav) {
    var setOrigin = function () {
      var b = menuBtn.getBoundingClientRect(), n = nav.getBoundingClientRect();
      nav.style.transformOrigin = (b.left + b.width / 2 - n.left) + 'px 0px';
    };
    menuBtn.addEventListener('click', function () { requestAnimationFrame(setOrigin); });
  }

  // ---------- Pill glide (Web page section bar) ----------
  var pills = document.querySelector('.pill-bar');
  if (pills) {
    var links = Array.prototype.slice.call(pills.querySelectorAll('a'));
    var glide = pills.querySelector('.pill-glide');
    var move = function (a) {
      links.forEach(function (l) { l.classList.toggle('on', l === a); });
      glide.style.width = a.offsetWidth + 'px';
      glide.style.transform = 'translateX(' + a.offsetLeft + 'px)';
      var sc = pills.querySelector('.pill-track');
      if (sc && (a.offsetLeft < sc.scrollLeft || a.offsetLeft + a.offsetWidth > sc.scrollLeft + sc.clientWidth)) {
        sc.scrollTo({ left: a.offsetLeft - 16, behavior: reduce ? 'auto' : 'smooth' });
      }
    };
    var current = links[0];
    move(current);
    window.addEventListener('resize', function () { move(current); });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          var a = pills.querySelector('a[href="#' + e.target.id + '"]');
          if (a && a !== current) { current = a; move(a); }
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      links.forEach(function (l) { var t = document.querySelector(l.getAttribute('href')); if (t) io.observe(t); });
    }
    links.forEach(function (l) { l.addEventListener('click', function () { current = l; move(l); }); });
  }

  if (reduce) return; // Everything below is pure motion.

  // ---------- Magnetic buttons (desktop only) ----------
  if (finePointer) {
    document.querySelectorAll('.bhero .btn, .hero .btn, .deal .btn').forEach(function (b) {
      b.classList.add('magnetic');
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * 0.3, y = (e.clientY - r.top - r.height / 2) * 0.4;
        b.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  }

  // ---------- Velocity tilt on cards while scrolling ----------
  var tiltEls = document.querySelectorAll('.tier, .plat-btns a, .md-stat, .md-prog, .tile');
  if (tiltEls.length) {
    var lastY = window.scrollY, lastT = performance.now(), tilt = 0, raf = 0;
    var step = function () {
      var now = performance.now(), y = window.scrollY;
      var v = (y - lastY) / Math.max(16, now - lastT); // px per ms
      lastY = y; lastT = now;
      var target = Math.max(-3, Math.min(3, v * 2.2));
      tilt += (target - tilt) * 0.18;
      if (Math.abs(tilt) < 0.02 && Math.abs(target) < 0.02) { tilt = 0; document.documentElement.style.setProperty('--tilt', '0deg'); raf = 0; return; }
      document.documentElement.style.setProperty('--tilt', tilt.toFixed(2) + 'deg');
      raf = requestAnimationFrame(step);
    };
    tiltEls.forEach(function (el) { el.classList.add('vtilt'); });
    window.addEventListener('scroll', function () { if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(step); } }, { passive: true });
  }

  // ---------- Split-flap headline (Web) ----------
  var flap = document.querySelector('.flap');
  if (flap) {
    var words = JSON.parse(flap.getAttribute('data-words'));
    var size = words.reduce(function (m, w) { return Math.max(m, w.length); }, 0);
    var board = flap.querySelector('.flap-board');
    var cells = [];
    for (var i = 0; i < size; i++) { var c = document.createElement('span'); c.className = 'flap-cell'; c.textContent = ' '; board.appendChild(c); cells.push(c); }
    var CH = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ-';
    var show = function (word) {
      var padded = word.toUpperCase();
      cells.forEach(function (cell, k) {
        var to = padded[k] || ' ';
        var from = cell.textContent;
        var a = Math.max(0, CH.indexOf(from)), bI = Math.max(0, CH.indexOf(to));
        var steps = (bI - a + CH.length) % CH.length;
        steps = Math.min(steps, 6 + k % 4); // flip a few times, then land
        var n = 0;
        var tick = function () {
          if (n >= steps) { cell.textContent = to; cell.classList.toggle('blank', to === ' '); return; }
          cell.textContent = CH[(a + n + 1) % CH.length] || ' ';
          cell.classList.remove('flip'); void cell.offsetWidth; cell.classList.add('flip');
          n++;
          setTimeout(tick, 55);
        };
        setTimeout(tick, k * 40);
      });
    };
    var wi = 0;
    show(words[0]);
    setInterval(function () { if (document.hidden) return; wi = (wi + 1) % words.length; show(words[wi]); }, 2800);
  }

  // ---------- Before/after slider (Web) ----------
  document.querySelectorAll('.ba').forEach(function (ba) {
    var range = ba.querySelector('input[type=range]');
    var set = function () { ba.style.setProperty('--pos', range.value + '%'); };
    range.addEventListener('input', set); set();
    // A short nudge the first time it scrolls into view, so people know it moves.
    if ('IntersectionObserver' in window) {
      var seen = false;
      new IntersectionObserver(function (e, o) {
        if (seen || !e[0].isIntersecting) return; seen = true; o.disconnect();
        var t0 = performance.now();
        (function anim(t) { var p = Math.min(1, (t - t0) / 1400); range.value = 50 + Math.sin(p * Math.PI * 2) * 18 * (1 - p); set(); if (p < 1) requestAnimationFrame(anim); })(t0);
      }, { threshold: 0.6 }).observe(ba);
    }
  });

  // ---------- Liquid bars (home hero) ----------
  var turb = document.getElementById('liquid-turb');
  var disp = document.getElementById('liquid-disp');
  if (turb && disp) {
    var active = null, amp = 0, t = 0, run = 0;
    var loop = function () {
      t += 0.012;
      amp += ((active ? 18 : 0) - amp) * 0.12;
      turb.setAttribute('baseFrequency', (0.012 + Math.sin(t) * 0.004).toFixed(4) + ' ' + (0.06 + Math.cos(t * 1.3) * 0.02).toFixed(4));
      disp.setAttribute('scale', amp.toFixed(2));
      if (!active && amp < 0.3) { disp.setAttribute('scale', 0); document.querySelectorAll('.hero-bars a.liquid').forEach(function (a) { a.classList.remove('liquid'); }); run = 0; return; }
      run = requestAnimationFrame(loop);
    };
    document.querySelectorAll('.hero-bars a').forEach(function (a) {
      var on = function () { document.querySelectorAll('.hero-bars a.liquid').forEach(function (x) { if (x !== a) x.classList.remove('liquid'); }); active = a; a.classList.add('liquid'); if (!run) run = requestAnimationFrame(loop); };
      var off = function () { if (active === a) active = null; };
      a.addEventListener('pointerenter', on); a.addEventListener('pointerleave', off);
      a.addEventListener('focus', on); a.addEventListener('blur', off);
    });
  }

  // ---------- Gravity headline (Games) ----------
  var grav = document.querySelector('[data-fx="gravity"]');
  if (grav) {
    var gl = lettersOf(grav);
    gl.forEach(function (s, k) { s.style.animationDelay = (k * 0.045) + 's'; s.classList.add('drop'); });
    gl.forEach(function (s) {
      s.addEventListener('pointerenter', function () { knock(s); });
      s.addEventListener('pointerdown', function () { knock(s); });
    });
    function knock(s) {
      if (s.classList.contains('drop') && !s.dataset.landed) return;
      var r = (Math.random() * 40 - 20).toFixed(0);
      s.style.setProperty('--r', r + 'deg');
      s.classList.remove('hop'); void s.offsetWidth; s.classList.add('hop');
    }
    gl.forEach(function (s) { s.addEventListener('animationend', function (e) { if (e.animationName === 'fx-drop') s.dataset.landed = '1'; }); });
  }

  // ---------- Particle logo (Mr. Distort) and dither explosion (Games, review) ----------
  function particles(canvas, src, opts) {
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var pts = [], W = 0, H = 0, mouse = { x: -9999, y: -9999 }, img = new Image(), running = false, visible = true;
    img.onload = build;
    img.src = src;
    function build() {
      var r = canvas.getBoundingClientRect();
      W = Math.round(r.width); H = Math.round(r.height);
      canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var off = document.createElement('canvas'), oc = off.getContext('2d');
      var s = Math.min(W, H) * (opts.fill || 0.8);
      var nw = img.naturalWidth || img.width || 300, nh = img.naturalHeight || img.height || 300;
      var iw = s * (nw / Math.max(nw, nh)), ih = s * (nh / Math.max(nw, nh));
      off.width = W; off.height = H;
      oc.drawImage(img, (W - iw) / 2, (H - ih) / 2, iw, ih);
      var data = oc.getImageData(0, 0, W, H).data, gap = opts.gap;
      var bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
      pts = [];
      for (var y = 0; y < H; y += gap) for (var x = 0; x < W; x += gap) {
        var i = ((y | 0) * W + (x | 0)) * 4;
        if (data[i + 3] < 128) continue;
        if (opts.dither) {
          var lum = (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 255;
          var th = (bayer[((y / gap) % 4) * 4 + ((x / gap) % 4)] + 0.5) / 16;
          if (lum < th * 0.9) continue;
        }
        var sx = opts.scatter ? Math.random() * W : x, sy = opts.scatter ? Math.random() * H : y;
        pts.push({ hx: x, hy: y, x: sx, y: sy, vx: 0, vy: 0, c: 'rgb(' + data[i] + ',' + data[i + 1] + ',' + data[i + 2] + ')' });
      }
      start();
    }
    function start() { if (!running && visible) { running = true; requestAnimationFrame(frame); } }
    function frame() {
      ctx.clearRect(0, 0, W, H);
      var moving = false, R = opts.radius;
      for (var k = 0; k < pts.length; k++) {
        var p = pts[k];
        var dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < R * R) { var d = Math.sqrt(d2) || 1, f = (R - d) / R * opts.force; p.vx += dx / d * f; p.vy += dy / d * f; }
        p.vx += (p.hx - p.x) * opts.spring; p.vy += (p.hy - p.y) * opts.spring;
        p.vx *= opts.damp; p.vy *= opts.damp;
        p.x += p.vx; p.y += p.vy;
        if (Math.abs(p.vx) + Math.abs(p.vy) > 0.05 || Math.abs(p.hx - p.x) > 0.5) moving = true;
        ctx.fillStyle = p.c;
        ctx.fillRect(p.x, p.y, opts.size, opts.size);
      }
      if (moving || mouse.x > -9999) requestAnimationFrame(frame); else running = false;
    }
    function point(e) { var r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; start(); }
    canvas.addEventListener('pointermove', point);
    canvas.addEventListener('pointerdown', point);
    canvas.addEventListener('pointerleave', function () { mouse.x = mouse.y = -9999; });
    canvas.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') { mouse.x = mouse.y = -9999; } });
    if (opts.explodeOnTap) canvas.addEventListener('click', function () { pts.forEach(function (p) { p.vx += (Math.random() - 0.5) * 40; p.vy += (Math.random() - 0.5) * 40; }); start(); });
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (img.complete) build(); }, 200); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) start(); }).observe(canvas);
  }
  document.querySelectorAll('canvas[data-fx="particles"]').forEach(function (c) {
    c.hidden = false;
    particles(c, c.getAttribute('data-src'), { gap: 4, size: 2.4, radius: 70, force: 3.2, spring: 0.045, damp: 0.86, scatter: true, fill: 0.78 });
  });
  if (review) {
    var dith = document.querySelector('[data-fx-review="dither"]');
    if (dith) {
      dith.hidden = false;
      markReview(dith.parentNode, 'dither explosion (tap or hover it)');
      particles(dith, dith.getAttribute('data-src'), { gap: 5, size: 5, radius: 90, force: 6, spring: 0.03, damp: 0.84, scatter: false, dither: true, fill: 0.7, explodeOnTap: true });
    }

    // Magnetic type (Mr. Distort headline)
    var mag = document.querySelector('[data-fx-review="magnetic-type"]');
    if (mag && finePointer) {
      var ml = lettersOf(mag);
      markReview(mag, 'magnetic type (move your cursor near it)');
      document.addEventListener('pointermove', function (e) {
        ml.forEach(function (s) {
          var r = s.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          var dx = e.clientX - cx, dy = e.clientY - cy, d = Math.sqrt(dx * dx + dy * dy);
          var pull = Math.max(0, 1 - d / 160);
          s.style.transform = 'translate(' + (dx * pull * 0.35).toFixed(1) + 'px,' + (dy * pull * 0.35).toFixed(1) + 'px)';
        });
      });
    } else if (mag) { markReview(mag, 'magnetic type (desktop only, needs a mouse)'); }

    // Spotlight reveal (Bass rig)
    var spot = document.querySelector('[data-fx-review="spotlight"]');
    if (spot) {
      spot.classList.add('spotlight');
      markReview(spot, 'spotlight reveal (move your cursor or finger over it)');
      var mv = function (e) { var r = spot.getBoundingClientRect(); spot.style.setProperty('--sx', (e.clientX - r.left) + 'px'); spot.style.setProperty('--sy', (e.clientY - r.top) + 'px'); };
      spot.addEventListener('pointermove', mv); spot.addEventListener('pointerdown', mv);
    }
  }
})();
