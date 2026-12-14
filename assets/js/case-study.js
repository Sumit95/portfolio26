/* Case study only: coin calculator, steppers and copy buttons. Shared helpers repeated so this file stands alone. */
(function () {
  var doc = document, root = doc.documentElement, win = window;
  var mq = function (q) { return win.matchMedia ? win.matchMedia(q) : { matches: false }; };
  var reduce = mq('(prefers-reduced-motion: reduce)');
  var dark = mq('(prefers-color-scheme: dark)');
  var raf = win.requestAnimationFrame || function (f) { return setTimeout(function () { f(+new Date()); }, 33); };
  var caf = win.cancelAnimationFrame || clearTimeout;
  var now = function () { return win.performance && performance.now ? performance.now() : +new Date(); };
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }
  function onChange(m, fn) { if (!m) return; if (m.addEventListener) m.addEventListener('change', fn); else if (m.addListener) m.addListener(fn); }
  function isDark() { var t = root.getAttribute('data-theme'); return t ? t === 'dark' : !!dark.matches; }

  /* ---------- Coin calculator: save X a day for Y years, see the grams stack up ---------- */
  (function () {
    var box = doc.getElementById('coins'); if (!box) return;
    var pile = box.querySelector('.coins-pile'), outG = box.querySelector('.coins-g'), outV = box.querySelector('.coins-v');
    var PRICE = 8000, amt = 10, yrs = 1, shown = 0;
    function inr(n) { var s = String(Math.round(n)), last = s.slice(-3), rest = s.slice(0, -3); return '₹' + (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last; }
    function draw(animate) {
      var saved = amt * 365 * yrs, grams = saved / PRICE;
      var coins = Math.max(1, Math.min(24, Math.round(Math.sqrt(grams) * 2.2)));
      outG.textContent = (grams < 10 ? grams.toFixed(2) : grams < 100 ? grams.toFixed(1) : Math.round(grams)) + ' g';
      outV.textContent = 'of gold, from ' + inr(saved) + ' saved';
      var cols = coins <= 8 ? 1 : coins <= 16 ? 2 : 3, per = Math.ceil(coins / cols);
      pile.innerHTML = '';
      for (var c = 0, made = 0; c < cols; c++) {
        var st = doc.createElement('div'); st.className = 'stack';
        for (var i = 0; i < per && made < coins; i++, made++) {
          var co = doc.createElement('span'); co.className = 'coin';
          if (animate && made >= shown && !reduce.matches) { co.className += ' drop'; co.style.animationDelay = ((made - shown) * 45) + 'ms'; }
          st.appendChild(co);
        }
        pile.appendChild(st);
      }
      shown = coins;
    }
    each(box.querySelectorAll('.chips'), function (group) {
      var set = group.getAttribute('data-set');
      each(group.querySelectorAll('button'), function (btn) {
        btn.addEventListener('click', function () {
          each(group.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
          var v = +btn.getAttribute('data-v'); if (set === 'amt') amt = v; else yrs = v;
          draw(true);
        });
      });
    });
    draw(false);
  })();

  /* ---------- Steppers (onboarding and Gold Rush): steps light up in turn, the phone slides to each step's screen ---------- */
  each(doc.querySelectorAll('[data-stepper]'), function (root) {
    var list = root.querySelector('.steps'), track = root.querySelector('.track'), viewer = root.querySelector('.viewer');
    if (!list || !track) return;
    var items = list.querySelectorAll('li'), n = items.length, conf = root.querySelector('.confetti'), hasConf = root.hasAttribute('data-confetti');
    var STEP = 3200, cur = 0, auto = !reduce.matches, hov = false, off = true, paused = true, t = 0, startT = 0, remaining = STEP;
    root.style.setProperty('--step', (STEP / 1000) + 's');
    if (!auto) root.classList.add('is-manual');

    function burst() {
      if (!conf || reduce.matches) return;
      conf.innerHTML = '';
      var cols = ['#FFD24A', '#FFB547', '#FFFFFF', '#8EA6FF', '#F2B632'];
      for (var i = 0; i < 26; i++) {
        var p = doc.createElement('i'), ang = Math.random() * Math.PI - Math.PI, dist = 50 + Math.random() * 70;
        p.style.background = cols[i % cols.length];
        p.style.setProperty('--x', (Math.cos(ang) * dist).toFixed(0) + 'px');
        p.style.setProperty('--y', (Math.sin(ang) * dist + 60).toFixed(0) + 'px');
        p.style.setProperty('--r', (Math.random() * 540 - 270).toFixed(0) + 'deg');
        p.style.animationDelay = (Math.random() * 120).toFixed(0) + 'ms';
        conf.appendChild(p);
      }
      setTimeout(function () { conf.innerHTML = ''; }, 1900);
    }
    function keepInView(li) {
      if (list.scrollWidth <= list.clientWidth + 2) return;            /* only when the steps scroll sideways (phones) */
      var pad = parseFloat(getComputedStyle(list).paddingLeft) || 0;
      var left = list.scrollLeft + (li.getBoundingClientRect().left - list.getBoundingClientRect().left) - pad;  /* line the box up with the page's text edge */
      left = Math.max(0, Math.min(left, list.scrollWidth - list.clientWidth));
      if (list.scrollTo) { try { list.scrollTo({ left: left, behavior: reduce.matches ? 'auto' : 'smooth' }); return; } catch (e) {} }
      list.scrollLeft = left;
    }
    function go(i) {
      cur = (i + n) % n;
      each(items, function (li, k) {
        li.classList.remove('run');
        if (k === cur) li.classList.add('on'); else li.classList.remove('on');
      });
      track.style.transform = 'translateX(' + (-100 * cur) + '%)';
      list.style.setProperty('--fill', n > 1 ? (cur / (n - 1)).toFixed(3) : '0');
      if (auto) { void items[cur].offsetWidth; items[cur].classList.add('run'); }
      keepInView(items[cur]);
      if (cur === n - 1 && hasConf) burst();
    }
    function schedule(ms) { clearTimeout(t); startT = now(); remaining = ms; t = setTimeout(function () { go(cur + 1); schedule(STEP); }, ms); }
    function update() {
      var should = auto && !hov && !off;
      if (should && paused) { paused = false; root.classList.remove('is-paused'); schedule(Math.max(150, remaining)); }
      else if (!should && !paused) { paused = true; root.classList.add('is-paused'); clearTimeout(t); remaining -= now() - startT; }
    }
    function manual() { auto = false; clearTimeout(t); root.classList.add('is-manual'); each(items, function (li) { li.classList.remove('run'); }); }

    each(items, function (li, k) { li.querySelector('button').addEventListener('click', function () { manual(); go(k); }); });
    list.addEventListener('mouseenter', function () { hov = true; update(); });
    list.addEventListener('mouseleave', function () { hov = false; update(); });
    if (viewer) {
      viewer.addEventListener('mouseenter', function () { hov = true; update(); });
      viewer.addEventListener('mouseleave', function () { hov = false; update(); });
      var x0 = null;
      viewer.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
      viewer.addEventListener('touchend', function (e) {
        if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null;
        if (Math.abs(dx) > 40) { manual(); go(cur + (dx < 0 ? 1 : -1)); }
      });
    }
    list.addEventListener('touchstart', function () { if (auto) manual(); }, { passive: true });

    /* Scroll-driven mode (section 02, desktop): the panel sticks and the steps follow the reader's scroll */
    var sy = root.parentNode && root.parentNode.classList && root.parentNode.classList.contains('ob-scrolly') ? root.parentNode : null;
    var syOn = false, syTop = 0, syTicking = false, wide = mq('(min-width: 901px)');
    var PER = 0.55, HOLD = 0.8;   /* scroll per step (share of the screen height), and extra hold on the last step */
    function header() { var h = doc.querySelector('.site-header, header'); return h ? h.getBoundingClientRect().height : 64; }
    function syMeasure() {
      var ph = root.offsetHeight, vh = win.innerHeight, hh = header();
      var fits = ph + hh + 32 <= vh;
      var want = !!sy && wide.matches && !reduce.matches && fits;
      if (want !== syOn) {
        syOn = want;
        sy.classList.toggle('scrolly-on', syOn);
        if (syOn) { manual(); root.classList.add('is-scrolly'); } else { root.classList.remove('is-scrolly'); }
      }
      if (syOn) {
        syTop = Math.max(hh + 16, Math.round(hh / 2 + (vh - ph) / 2));
        sy.style.setProperty('--sy-top', syTop + 'px');
        sy.style.setProperty('--sy-h', (ph + Math.round((n + HOLD) * vh * PER)) + 'px');
        syUpdate();
      } else if (sy) { sy.style.removeProperty('--sy-h'); }
    }
    function syProgress() {
      var r = sy.getBoundingClientRect(), travel = r.height - root.offsetHeight;
      return travel > 0 ? Math.min(1, Math.max(0, (syTop - r.top) / travel)) : 0;
    }
    function syUpdate() {
      syTicking = false;
      if (!syOn) return;
      var i = Math.min(n - 1, Math.floor(syProgress() * (n + HOLD)));
      if (i !== cur) go(i);
    }
    if (sy) {
      win.addEventListener('scroll', function () { if (syOn && !syTicking) { syTicking = true; raf(syUpdate); } }, { passive: true });
      win.addEventListener('resize', syMeasure);
      onChange(wide, syMeasure); onChange(reduce, syMeasure);
      if (win.addEventListener) win.addEventListener('load', syMeasure);
      /* clicking a step scrolls to it, so the page and the steps never disagree */
      each(items, function (li, k) {
        li.querySelector('button').addEventListener('click', function () {
          if (!syOn) return;
          var r = sy.getBoundingClientRect(), travel = r.height - root.offsetHeight;
          var y = win.pageYOffset + r.top - syTop + ((k + 0.5) / (n + HOLD)) * travel;
          try { win.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { win.scrollTo(0, y); }
        });
      });
    }

    go(0);
    root.classList.add('is-paused');
    syMeasure();
    if (win.IntersectionObserver) new IntersectionObserver(function (en) { off = !en[0].isIntersecting; update(); }, { threshold: 0.3 }).observe(root);
    else { off = false; update(); }
  });

  /* ---------- Story beats: section 02 unfolds as it is read. Content is never hidden without JS or with reduced motion. ---------- */
  (function () {
    var beats = doc.querySelectorAll('.beat');
    if (!beats.length || !win.IntersectionObserver || reduce.matches) return;
    root.classList.add('story-on');
    function countUp(el) {
      var to = el.querySelector('.to'); if (!to) return;
      var end = parseFloat(to.textContent), start = 5, t0 = 0, dur = 900;
      if (isNaN(end)) return;
      function step(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        to.textContent = Math.round(start + (end - start) * e) + '%'; if (k < 1) raf(step); }
      to.textContent = start + '%'; setTimeout(function () { raf(step); }, 350);
    }
    var io = new IntersectionObserver(function (en) {
      each(en, function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in'); io.unobserve(e.target);
        if (e.target.classList.contains('beat-result')) countUp(e.target);
      });
    }, { rootMargin: '0px 0px -15% 0px' });
    each(beats, function (b) { io.observe(b); });
  })();

  /* ---------- Gold Rush Gantt: show dates for the bar being hovered, focused or tapped ---------- */
  each(doc.querySelectorAll('.gantt'), function (g) {
    var out = g.querySelector('.g-read'); if (!out) return;
    var def = out.getAttribute('data-default') || '';
    each(g.querySelectorAll('[data-info]'), function (el) {
      function show() { out.textContent = el.getAttribute('data-info'); }
      function hide() { out.textContent = def; }
      el.addEventListener('mouseenter', show); el.addEventListener('focus', show); el.addEventListener('click', show);
      el.addEventListener('mouseleave', hide); el.addEventListener('blur', hide);
    });
  });

  /* ---------- Copy email buttons ---------- */
  each(doc.querySelectorAll('.copy-inline'), function (btn) {
    var label = btn.querySelector('span'), text = btn.getAttribute('data-copy'), tm = 0;
    function done(ok) { clearTimeout(tm); if (label) label.textContent = ok ? 'Copied' : 'Press Ctrl+C'; btn.classList.toggle('done', !!ok); tm = setTimeout(function () { if (label) label.textContent = 'Copy'; btn.classList.remove('done'); }, 1800); }
    function legacy() { var ta = doc.createElement('textarea'); ta.value = text; ta.style.position = 'absolute'; ta.style.left = '-9999px'; doc.body.appendChild(ta); ta.select(); var ok = false; try { ok = doc.execCommand('copy'); } catch (e) {} doc.body.removeChild(ta); done(ok); }
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, legacy); else legacy();
    });
  });

})();
