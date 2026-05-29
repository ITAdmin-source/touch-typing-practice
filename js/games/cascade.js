/* =========================================================
   Game: Cascade — falling words
   ========================================================= */
(function () {
  'use strict';

  var HEBREW_WORDS = [
    'שלום','בית','ספר','ילד','יום','אור','עץ','ים','חם','קר','רץ','שר',
    'שמש','כלב','חתול','מים','אש','חיל','רוח','ארץ','אדם','ילדה','בוקר',
    'ערב','לילה','חבר','אמא','אבא','אחות','אח','יד','רגל','עין','אוזן',
    'ראש','דרך','עיר','כפר','שדה','גן','פרח','עלה','ענן','גשם','שלג',
    'אביב','קיץ','סתיו','חורף','אהבה','שמחה','עצוב','גדול','קטן','מהיר','חזק'
  ];
  var ENGLISH_WORDS = [
    'cat','dog','sun','sky','run','fast','jump','code','game','play','word',
    'quick','brown','fox','lazy','keys','type','home','work','star','moon',
    'tree','book','desk','lamp','door','wall','time','rain','snow','wind'
  ];

  var state = null;
  var pitEl = null;
  var rafId = null;
  var lastTs = 0;

  function pickWord() {
    var lang = State.get().language;
    var arr = lang === 'he' ? HEBREW_WORDS : ENGLISH_WORDS;
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function start() {
    state = {
      words: [],
      score: 0,
      lives: 3,
      level: 1,
      activeId: null,
      typedCount: 0,
      spawnTimerMs: 0,
      spawnIntervalMs: 1800,
      baseSpeed: 26, // px per second
      nextWordId: 1,
      isRunning: true,
      isOver: false,
      bestCombo: 0,
      combo: 0
    };

    renderStage();
    pitEl = document.querySelector('.cascade-pit');
    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);
    renderHud();
  }

  function stop() {
    if (state) state.isRunning = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
  }

  function renderStage() {
    var stage = document.querySelector('[data-bind-html="gameStage"]');
    stage.innerHTML =
      '<div class="cascade-pit"></div>' +
      '<div class="cascade-foot">' +
        '<div class="pill">לב: <strong data-bind="cascade-lives">3</strong></div>' +
        '<div class="pill pill-hot">ניקוד: <strong data-bind="cascade-score">0</strong></div>' +
        '<div class="pill">רמה: <strong data-bind="cascade-level">1</strong></div>' +
      '</div>';
    document.querySelector('[data-bind-html="gameLiveStats"]').innerHTML = '';
  }

  function renderHud() {
    if (!state) return;
    var l = document.querySelector('[data-bind="cascade-lives"]');
    var s = document.querySelector('[data-bind="cascade-score"]');
    var lv = document.querySelector('[data-bind="cascade-level"]');
    if (l) l.textContent = '♥'.repeat(state.lives) + '♡'.repeat(3 - state.lives);
    if (s) s.textContent = state.score;
    if (lv) lv.textContent = state.level;
  }

  function spawnWord() {
    if (!pitEl) return;
    var pitRect = pitEl.getBoundingClientRect();
    var word = pickWord();
    var el = document.createElement('div');
    el.className = 'falling-word';
    el.dataset.wid = state.nextWordId;
    el.innerHTML = '<span class="typed"></span><span class="remain">' + word + '</span>';
    var x = 60 + Math.random() * Math.max(40, pitRect.width - 220);
    el.style.left = x + 'px';
    el.style.top = '-30px';
    el.style.transform = 'translateX(0)';
    pitEl.appendChild(el);
    state.words.push({
      id: state.nextWordId++,
      text: word,
      x: x, y: -30,
      speed: state.baseSpeed * (1 + (state.level - 1) * 0.15),
      el: el,
      typedCount: 0
    });
  }

  function loop(ts) {
    if (!state || !state.isRunning) return;
    var dt = (ts - lastTs) / 1000;
    lastTs = ts;

    state.spawnTimerMs += dt * 1000;
    if (state.spawnTimerMs >= state.spawnIntervalMs) {
      state.spawnTimerMs = 0;
      spawnWord();
    }

    var pitRect = pitEl ? pitEl.getBoundingClientRect() : { height: 460 };
    var maxY = pitRect.height - 36;

    var survivors = [];
    for (var i = 0; i < state.words.length; i++) {
      var w = state.words[i];
      w.y += w.speed * dt;
      w.el.style.top = w.y + 'px';
      if (w.y >= maxY) {
        // Word reached bottom → lose life
        w.el.remove();
        if (state.activeId === w.id) {
          state.activeId = null;
          state.typedCount = 0;
        }
        state.lives--;
        state.combo = 0;
        if (state.lives <= 0) {
          gameOver();
          return;
        }
      } else {
        survivors.push(w);
      }
    }
    state.words = survivors;
    renderHud();
    rafId = requestAnimationFrame(loop);
  }

  function handleKey(e) {
    if (!state || !state.isRunning) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    if (!k || k.length !== 1) return;
    e.preventDefault();

    var active = state.activeId ? findWord(state.activeId) : null;

    if (!active) {
      // find word whose first char matches
      for (var i = 0; i < state.words.length; i++) {
        if (state.words[i].text.charAt(0) === k) {
          active = state.words[i];
          state.activeId = active.id;
          state.typedCount = 0;
          active.el.classList.add('is-active');
          break;
        }
      }
      if (!active) {
        state.combo = 0;
        return;
      }
    }

    var expected = active.text.charAt(state.typedCount);
    if (k === expected) {
      state.typedCount++;
      state.combo++;
      if (state.combo > state.bestCombo) state.bestCombo = state.combo;
      updateWordEl(active);
      if (state.typedCount >= active.text.length) {
        // destroyed
        active.el.remove();
        state.words = state.words.filter(function (w) { return w.id !== active.id; });
        state.activeId = null;
        state.typedCount = 0;
        state.score++;
        if (state.score % 5 === 0) levelUp();
        renderHud();
      }
    } else {
      // Wrong → release active, reset combo
      active.el.classList.remove('is-active');
      var typedSpan = active.el.querySelector('.typed');
      var remainSpan = active.el.querySelector('.remain');
      if (typedSpan) typedSpan.textContent = '';
      if (remainSpan) remainSpan.textContent = active.text;
      active.typedCount = 0;
      state.activeId = null;
      state.typedCount = 0;
      state.combo = 0;
    }
  }

  function updateWordEl(w) {
    var typedSpan = w.el.querySelector('.typed');
    var remainSpan = w.el.querySelector('.remain');
    if (typedSpan) typedSpan.textContent = w.text.substring(0, state.typedCount);
    if (remainSpan) remainSpan.textContent = w.text.substring(state.typedCount);
  }

  function findWord(id) {
    for (var i = 0; i < state.words.length; i++) if (state.words[i].id === id) return state.words[i];
    return null;
  }

  function levelUp() {
    state.level++;
    state.spawnIntervalMs = Math.max(700, state.spawnIntervalMs - 120);
    state.baseSpeed += 6;
  }

  function gameOver() {
    state.isRunning = false;
    state.isOver = true;
    if (rafId) cancelAnimationFrame(rafId);

    var score = state.score;
    var combo = state.bestCombo;
    State.recordGameResult('cascade', score, score >= 10);
    State.recordCombo(combo);

    var overlay = document.querySelector('[data-bind-attr="gameOver"]');
    var title = document.querySelector('[data-bind="gameOverTitle"]');
    var stats = document.querySelector('[data-bind-html="gameOverStats"]');
    if (title) title.textContent = 'משחק הסתיים';
    if (stats) stats.innerHTML =
      '<div><span class="big">' + score + '</span><span>ניקוד</span></div>' +
      '<div><span class="big">' + state.level + '</span><span>רמה</span></div>' +
      '<div><span class="big">' + combo + '</span><span>רצף שיא</span></div>';
    if (overlay) overlay.classList.add('is-visible');

    if (window.AchievementsManager) AchievementsManager.checkAndUnlock();
    if (window.App && App.refreshBindings) App.refreshBindings();
  }

  window.CascadeGame = {
    start: start,
    stop: stop,
    handleKey: handleKey,
    title: function () { return 'מילים נופלות'; }
  };
})();
