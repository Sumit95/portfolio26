/* Finishing Touch: a looping, pausable demo of how a reel gets made.
   Content lives in C so the real prompt, storyboard and feedback can be swapped in. */
(function () {
  var root = document.querySelector('[data-demo]');
  if (!root) return;
  var C = {
    pasteTitle: "Finishing Touch \u00b7 reel rules",
    pasteLines: ["Pick an everyday object people have \u201cseen 100 times\u201d but never understood.", "Verify every claim with a primary source: a law, standard or study.", "150 words or fewer. The hook always starts with \u201cWhy\u2026\u201d.", "Stay inside the Instagram safe zone. No video until I approve."],
    pasteMore: "+ 31 more rules",
    prompt: "Here are my rules. Send me a new storyboard every morning.",
    understood: "Understood. Each morning I'll pick a topic that passes your rules, verify every claim with a primary source, write a script under 150 words and storyboard it in the next palette. An independent reviewer checks it before it reaches you. No video until you approve.",
    sbTitle: "Today's storyboard: Why is there a tiny coloured glass bulb in ceiling sprinklers?",
    sbNote: "The bulb is the trigger: each head goes off on its own when its bulb bursts from heat. Checked by an independent reviewer \u00b7 sources attached \u00b7 2 backup topics.",
    sbImg: "assets/img/ft-sprinkler.jpg",
    gptTitle: "Finishing Touch \u00b7 creative feedback rules",
    gptLines: ["Act as my honest creative strategist and critical thinking partner.", "Review hook, story, accuracy, visuals, UX link and takeaway separately.", "Rate out of 10. Don't inflate. End with Ready, Revise or Rethink."],
    gptMore: "+ the rest of my 6 sections",
    gptPrompt: "Use these rules whenever I share a storyboard.",
    gptOk: "Got it. For every storyboard I'll rate each area out of 10, list exact changes by scene, and end with Ready, Revise or Rethink.",
    ask: "Here's today's storyboard. Review it.",
    verdict: "Strong idea with a real \u201cwhy\u201d. Two fixes before video.",
    ratings: [["Hook", "8"], ["Story", "7"], ["Accuracy", "7"], ["Visuals", "8"], ["UX link", "8"], ["Overall", "7.5"]],
    changes: ["Scene 4: name the subset behind the statistic on screen.", "Scene 6: phone UI spacing on an 8-pt grid."],
    decision: "Revise",
    generate: "Generate the video with this feedback: scene 4, name the subset on screen. Scene 6, 8-pt spacing in the phone UI.",
    fixed: "Fixed both. Rendering with your voice settings\u2026",
    videoTitle: "Why is there a tiny coloured glass bulb in sprinklers?",
    videoMeta: "56 s \u00b7 playful voice \u00b7 every frame checked",
    videoImg: "assets/img/ft-sprinkler.jpg"
  };
  var $ = function (s) { return root.querySelector(s); };
  var bw = $('.bw'), cursor = $('[data-cursor]'), clock = $('[data-clock]'), toast = $('[data-toast]'), notif = $('[data-notif]');
  var msgs = { a: $('[data-msgs="a"]'), b: $('[data-msgs="b"]') }, cmp = { a: $('[data-cmp="a"]'), b: $('[data-cmp="b"]') };
  var steps = [].slice.call(root.querySelectorAll('[data-jump]')), pauseBtn = $('[data-pause]');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var run = 0, fast = false, paused = false, visible = false, started = false, scene = 0, resumeFn = null;

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // wait that respects pause, cancel and fast-forward
  function wait(ms, id) {
    return new Promise(function (res, rej) {
      if (fast) return res();
      var left = ms, t0 = Date.now(), h = null;
      function tick() { if (id !== run) return rej('x'); if (paused) { left -= Date.now() - t0; resumeFn = function () { t0 = Date.now(); h = setTimeout(tick2, Math.max(0, left)); }; return; } res(); }
      function tick2() { tick(); }
      h = setTimeout(tick, ms);
    });
  }
  function check(id) { if (id !== run) throw 'x'; }
  function add(pane, node) { msgs[pane].appendChild(node); if (!fast) node.classList.add('in'); return node; }
  function who(name, cls) { return '<span class="who ' + cls + '">' + name + '</span>'; }
  async function type(pane, text, id, cps) {
    var box = cmp[pane]; box.textContent = '';
    if (fast) { box.textContent = ''; return; }
    var step = Math.max(1, Math.round(text.length / ((cps || 45) * 1.2)));
    for (var i = 0; i <= text.length; i += step) { check(id); box.textContent = text.slice(Math.max(0, i - 90), i); await wait(1000 / 1.2 / (cps || 45) * step, id); }
    box.textContent = text.slice(-90); await wait(350, id);
  }
  function sendUser(pane, html) { cmp[pane].textContent = ''; add(pane, el('div', 'm me', who('You', 'me') + '<div class="bub"><span class="cl4">' + html + '</span></div>')); }
  async function thinking(pane, id, name) {
    if (fast) return;
    var t = add(pane, el('div', 'm ai think', who(name, name === 'ChatGPT' ? 'gpt' : 'cl') + '<div class="bub"><i></i><i></i><i></i></div>'));
    await wait(900, id); t.remove();
  }
  async function moveTo(target, id) {
    var r = target.getBoundingClientRect(), b = bw.getBoundingClientRect();
    var x = r.left - b.left + r.width * 0.6, y = r.top - b.top + r.height * 0.6;
    cursor.style.opacity = 1;
    if (fast) { cursor.style.transition = 'none'; cursor.style.transform = 'translate(' + x + 'px,' + y + 'px)'; return; }
    cursor.style.transition = ''; cursor.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    await wait(800, id);
    cursor.classList.add('click'); await wait(220, id); cursor.classList.remove('click');
  }
  function tab(name) {
    root.querySelectorAll('.bw-tab').forEach(function (t) { t.classList.toggle('on', t.dataset.tab === name); });
    root.querySelectorAll('.pane').forEach(function (p) { p.classList.toggle('on', p.dataset.pane === name); });
  }
  function setScene(n) { scene = n; steps.forEach(function (s, i) { s.setAttribute('aria-current', i === n ? 'step' : 'false'); }); }
  function reset() {
    msgs.a.innerHTML = ''; msgs.b.innerHTML = ''; cmp.a.textContent = ''; cmp.b.textContent = '';
    tab('a'); clock.textContent = '9:41 am'; clock.classList.remove('jump');
    toast.classList.remove('show'); notif.classList.remove('show'); cursor.style.opacity = 0;
  }
  var S = [
    async function brief(id) {
      var comp = cmp.a.parentNode; comp.classList.add('has-att'); await wait(700, id); check(id);
      await type('a', C.prompt, id, 40); check(id);
      comp.classList.remove('has-att');
      sendUser('a', '<span class="paste"><b>' + esc(C.pasteTitle) + '</b>' + C.pasteLines.map(function (l) { return '<span>' + esc(l) + '</span>'; }).join('') + '<em>' + esc(C.pasteMore) + '</em></span>' + esc(C.prompt));
      await wait(400, id);
      await thinking('a', id, 'Claude'); check(id);
      add('a', el('div', 'm ai', who('Claude', 'cl') + '<div class="bub">' + esc(C.understood) + '<button class="auto" type="button" tabindex="-1">Automate this</button></div>'));
      await wait(2600, id);
    },
    async function automate(id) {
      var btn = msgs.a.querySelector('.auto'); await moveTo(btn, id); check(id);
      btn.classList.add('done'); btn.textContent = '\u2713 Automated';
      toast.classList.add('show'); await wait(2000, id); toast.classList.remove('show');
      await wait(300, id);
    },
    async function rules(id) {
      await moveTo(root.querySelector('.bw-tab[data-tab="b"]'), id); check(id); tab('b'); cursor.style.opacity = 0;
      var comp = cmp.b.parentNode; comp.classList.add('has-att'); await wait(700, id); check(id);
      await type('b', C.gptPrompt, id, 40); check(id); comp.classList.remove('has-att');
      sendUser('b', '<span class="paste"><b>' + esc(C.gptTitle) + '</b>' + C.gptLines.map(function (l) { return '<span>' + esc(l) + '</span>'; }).join('') + '<em class="g">' + esc(C.gptMore) + '</em></span>' + esc(C.gptPrompt));
      await wait(400, id);
      await thinking('b', id, 'ChatGPT'); check(id);
      add('b', el('div', 'm ai', who('ChatGPT', 'gpt') + '<div class="bub">' + esc(C.gptOk) + '</div>'));
      await wait(2400, id);
    },
    async function storyboard(id) {
      await moveTo(root.querySelector('.bw-tab[data-tab="a"]'), id); check(id); tab('a'); cursor.style.opacity = 0; await wait(400, id);
      clock.classList.add('jump'); clock.textContent = 'Next day \u00b7 10:00 am'; await wait(900, id); check(id);
      notif.classList.add('show'); await wait(1600, id); notif.classList.remove('show'); check(id);
      add('a', el('div', 'm ai', who('Claude', 'cl') + '<div class="bub"><b>' + esc(C.sbTitle) + '</b><img src="' + C.sbImg + '" alt="" class="sb"><span class="note">' + esc(C.sbNote) + '</span></div>'));
      await wait(2600, id);
    },
    async function second(id) {
      await moveTo(root.querySelector('.bw-tab[data-tab="b"]'), id); check(id); tab('b');
      await wait(700, id);
      await type('b', C.ask, id, 40); check(id);
      sendUser('b', '<img src="' + C.sbImg + '" alt="" class="att">' + esc(C.ask)); cursor.style.opacity = 0;
      await thinking('b', id, 'ChatGPT'); check(id);
      add('b', el('div', 'm ai', who('ChatGPT', 'gpt') + '<div class="bub"><b>' + esc(C.verdict) + '</b><span class="rates">' + C.ratings.map(function (r) { return '<span' + (r[0] === 'Overall' ? ' class="ov"' : '') + '>' + esc(r[0]) + ' <b>' + esc(r[1]) + '</b></span>'; }).join('') + '</span><ol>' + C.changes.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ol><span class="dec">Decision: ' + esc(C.decision) + '</span></div>'));
      await wait(3600, id);
    },
    async function video(id) {
      await moveTo(root.querySelector('.bw-tab[data-tab="a"]'), id); check(id); tab('a'); cursor.style.opacity = 0; await wait(400, id);
      await type('a', C.generate, id, 55); check(id);
      sendUser('a', esc(C.generate)); await wait(300, id);
      var r = add('a', el('div', 'm ai', who('Claude', 'cl') + '<div class="bub">' + esc(C.fixed) + '<span class="bar"><i></i></span></div>'));
      if (!fast) { await wait(60, id); r.querySelector('.bar i').style.width = '100%'; await wait(2200, id); }
      check(id); r.remove();
      add('a', el('div', 'm ai', who('Claude', 'cl') + '<div class="bub vid"><span class="thumb"><img src="' + C.videoImg + '" alt=""><i></i></span><span><b>' + esc(C.videoTitle) + '</b><span class="note">' + esc(C.videoMeta) + '</span><span class="ready">Ready to schedule</span></span></div>'));
      await wait(4200, id);
    }
  ];
  async function play(from) {
    var id = ++run; reset();
    try {
      fast = true; for (var i = 0; i < from; i++) { setScene(i); await S[i](id); } fast = false;
      cursor.style.opacity = 0;
      for (var k = from; k < S.length; k++) { setScene(k); await S[k](id); }
      await wait(600, id); if (id === run) play(0);
    } catch (e) { fast = false; }
  }
  steps.forEach(function (b, i) { b.addEventListener('click', function () { setPaused(false); play(i); }); });
  function setPaused(p) {
    paused = p; pauseBtn.setAttribute('aria-pressed', p ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', p ? 'Play animation' : 'Pause animation'); root.classList.toggle('paused', p);
    if (!p && resumeFn) { var f = resumeFn; resumeFn = null; f(); }
  }
  pauseBtn.addEventListener('click', function () { setPaused(!paused); });
  if (reduce) {
    // no motion: show the finished conversation; the step buttons still jump
    fast = true; (async function () { var id = ++run; try { for (var i = 0; i < S.length; i++) await S[i](id); } catch (e) {} fast = false; tab('a'); })();
    steps.forEach(function (b, i) { b.onclick = function (e) { e.stopImmediatePropagation(); fast = true; var id = ++run; reset(); (async function () { try { for (var k = 0; k <= i; k++) { setScene(k); await S[k](id); } } catch (e) {} fast = false; if (i === 3) tab('b'); })(); }; });
    pauseBtn.hidden = true; return;
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        visible = e.isIntersecting;
        if (visible && !started) { started = true; play(0); }
        else if (started && !root.classList.contains('user-paused')) setPaused(!visible ? true : false);
      });
    }, { threshold: 0.35 }).observe(root);
  } else { started = true; play(0); }
  pauseBtn.addEventListener('click', function () { root.classList.toggle('user-paused', paused); });
})();
