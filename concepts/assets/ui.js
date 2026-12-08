/* Shared vanilla UI for the home-page concepts: tabs, sliders, menu, rotating word, countdown, quiz preview, stepper, count-up, demo form. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* Tabs (WAI-ARIA): [data-tabs] > [role=tablist] > [role=tab][aria-controls] */
  $$('[data-tabs]').forEach(function (root) {
    var list = root.querySelector('[role=tablist]');
    if (!list) return;
    var tabs = $$('[role=tab]', list);
    var ind = list.querySelector('.tab-ind');
    function place(t) {
      if (!ind || !t) return;
      ind.style.width = t.offsetWidth + 'px';
      ind.style.height = t.offsetHeight + 'px';
      ind.style.transform = 'translate(' + t.offsetLeft + 'px,' + t.offsetTop + 'px)';
    }
    function select(t, focus) {
      tabs.forEach(function (x) {
        var on = x === t;
        x.setAttribute('aria-selected', String(on));
        x.tabIndex = on ? 0 : -1;
        var p = document.getElementById(x.getAttribute('aria-controls'));
        if (p) { p.hidden = !on; if (on) { p.classList.remove('is-in'); void p.offsetWidth; p.classList.add('is-in'); } }
      });
      if (root.hasAttribute('data-tone')) root.setAttribute('data-active', t.dataset.tone || '');
      place(t);
      if (focus) t.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (ev) {
        var k = ev.key, n = null;
        if (k === 'ArrowRight' || k === 'ArrowDown') n = tabs[(i + 1) % tabs.length];
        if (k === 'ArrowLeft' || k === 'ArrowUp') n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (k === 'Home') n = tabs[0];
        if (k === 'End') n = tabs[tabs.length - 1];
        if (n) { ev.preventDefault(); select(n, true); }
      });
    });
    var cur = tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || tabs[0];
    requestAnimationFrame(function () { place(cur); });
    window.addEventListener('resize', function () { place(tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0]); });
    if (document.fonts) document.fonts.ready.then(function () { place(tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0]); });
  });

  /* Sliders: [data-slider] .track + [data-prev]/[data-next] + optional [data-progress] / [data-count] */
  $$('[data-slider]').forEach(function (root) {
    var track = root.querySelector('.track');
    var prev = root.querySelector('[data-prev]'), next = root.querySelector('[data-next]');
    var bar = root.querySelector('[data-progress]'), cnt = root.querySelector('[data-counter]');
    var dots = $$('[data-goto]', root);
    if (!track) return;
    var items = $$(':scope > *', track);
    function step() {
      var it = items[0]; if (!it) return track.clientWidth;
      var gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 0;
      return it.getBoundingClientRect().width + gap;
    }
    function current() { return Math.round(track.scrollLeft / step()); }
    function update() {
      var max = track.scrollWidth - track.clientWidth - 2;
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft >= max;
      if (bar) {
        var vis = track.clientWidth / track.scrollWidth;
        bar.style.width = Math.max(vis * 100, 8) + '%';
        bar.style.transform = 'translateX(' + (max > 0 ? (track.scrollLeft / max) * (100 / Math.max(vis, .08) - 100) : 0) + '%)';
      }
      var c = Math.min(current(), items.length - 1);
      if (cnt) cnt.textContent = String(c + 1).padStart(2, '0') + ' / ' + String(items.length).padStart(2, '0');
      dots.forEach(function (d, i) { d.setAttribute('aria-current', i === c ? 'true' : 'false'); });
      root.dispatchEvent(new CustomEvent('slide', { detail: c }));
    }
    function go(i) { track.scrollTo({ left: i * step(), behavior: reduce ? 'auto' : 'smooth' }); }
    if (prev) prev.addEventListener('click', function () { go(Math.max(current() - 1, 0)); });
    if (next) next.addEventListener('click', function () { go(current() + 1); });
    dots.forEach(function (d) { d.addEventListener('click', function () { go(+d.dataset.goto); }); });
    track.addEventListener('scroll', function () { window.requestAnimationFrame(update); }, { passive: true });
    window.addEventListener('resize', update);
    update();
  });

  /* Mobile menu */
  $$('[data-menu-toggle]').forEach(function (b) {
    b.addEventListener('click', function () {
      var open = document.documentElement.classList.toggle('menu-open');
      $$('[data-menu-toggle]').forEach(function (x) { x.setAttribute('aria-expanded', String(open)); });
    });
  });
  $$('.mnav a').forEach(function (a) { a.addEventListener('click', function () { document.documentElement.classList.remove('menu-open'); }); });

  /* Header state on scroll */
  var hdr = document.querySelector('[data-header]');
  if (hdr) {
    var onS = function () { hdr.classList.toggle('scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onS, { passive: true }); onS();
  }

  /* Rotating word */
  $$('[data-rotate]').forEach(function (el) {
    var words = $$('span', el); if (words.length < 2 || reduce) return;
    var i = 0;
    setInterval(function () {
      words[i].classList.remove('on'); words[i].classList.add('off');
      var was = words[i];
      setTimeout(function () { was.classList.remove('off'); }, 600);
      i = (i + 1) % words.length; words[i].classList.add('on');
    }, 2600);
  });

  /* Countdown: [data-countdown="ISO"] with [data-d],[data-h],[data-m] */
  $$('[data-countdown]').forEach(function (el) {
    var t = new Date(el.dataset.countdown).getTime();
    function pad(n) { return String(n).padStart(2, '0'); }
    function tick() {
      var s = Math.max(0, Math.floor((t - Date.now()) / 1000));
      if (s === 0) { el.classList.add('is-live'); }
      var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
      var q = function (k, v) { var n = el.querySelector('[data-' + k + ']'); if (n) n.textContent = pad(v); };
      q('d', d); q('h', h); q('m', m); q('s', sec);
    }
    tick(); setInterval(tick, 1000);
  });

  /* Quiz preview */
  $$('[data-quiz]').forEach(function (q) {
    var opts = $$('[data-opt]', q), res = q.querySelector('[data-result]');
    opts.forEach(function (o) {
      o.addEventListener('click', function () {
        opts.forEach(function (x) { x.setAttribute('aria-pressed', String(x === o)); });
        q.classList.add('answered');
        if (res) { res.hidden = false; }
        var bar = q.querySelector('[data-qbar]'); if (bar) bar.style.width = '20%';
      });
    });
  });

  /* Stepper (path) */
  $$('[data-stepper]').forEach(function (s) {
    var btns = $$('[data-step]', s);
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        btns.forEach(function (x) { x.setAttribute('aria-expanded', String(x === b)); });
        s.style.setProperty('--at', b.dataset.step);
      });
    });
  });

  /* Count-up when visible */
  var counters = $$('[data-countup]');
  if (counters.length && 'IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return; io.unobserve(en.target);
        var el = en.target, to = +el.dataset.countup, fmt = el.dataset.fmt || '', t0 = performance.now(), dur = 1400;
        function f(n) { var s = String(Math.round(n)); if (fmt === 'space') s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ' '); return s; }
        (function frame(now) {
          var p = Math.min(1, (now - t0) / dur); p = 1 - Math.pow(1 - p, 4);
          el.textContent = f(to * p); if (p < 1) requestAnimationFrame(frame);
        })(t0);
      });
    }, { threshold: .4 });
    counters.forEach(function (c) { io.observe(c); });
  }

  /* Demo form: validates, shows confirmation, does not send anything */
  $$('form[data-demo]').forEach(function (f) {
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var bad = $$('[required]', f).filter(function (i) { return !i.value.trim() || (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value)); });
      $$('[required]', f).forEach(function (i) { i.setAttribute('aria-invalid', String(bad.indexOf(i) > -1)); });
      var err = f.querySelector('[data-error]');
      if (bad.length) { if (err) { err.hidden = false; } bad[0].focus(); return; }
      if (err) err.hidden = true;
      f.classList.add('sent');
      var ok = f.querySelector('[data-ok]'); if (ok) { ok.hidden = false; ok.focus(); }
    });
  });
})();
