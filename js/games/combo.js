/* =========================================================
   Game: Combo Master — build the longest correct streak
   Endless stream; wrong key resets combo.
   ========================================================= */
(function () {
  'use strict';

  var HE_BANK = [
    'שלום','בית','ספר','ילד','יום','אור','עץ','ים','חם','קר','רץ','שר','שמש','כלב','חתול','מים',
    'חיל','רוח','ארץ','אדם','ילדה','בוקר','ערב','לילה','חבר','אמא','אבא','אחות','אח','יד','רגל',
    'עין','אוזן','ראש','דרך','עיר','כפר','שדה','גן','פרח','עלה','ענן','גשם','שלג','אביב','קיץ','סתיו','חורף'
  ];
  var EN_BANK = [
    'the','quick','brown','fox','jumps','over','lazy','dog','code','play','game','word','keys','type',
    'home','star','moon','tree','book','desk','lamp','door','wall','time','rain','snow','wind','fast','jump'
  ];

  var BURST = 8;
  var state = null;

  function makeBurst() {
    var bank = State.get().language === 'he' ? HE_BANK : EN_BANK;
    var out = [];
    for (var i = 0; i < BURST; i++) {
      out.push(bank[Math.floor(Math.random() * bank.length)]);
    }
    return out.join(' ');
  }

  function start() {
    state = {
      text: makeBurst(),
      chars: [],
      index: 0,
      combo: 0,
      bestCombo: 0,
      totalCorrect: 0,
      stats: new Stats(),
      isRunning: true
    };
    state.chars = Array.from(state.text);
    renderStage();
    renderHud();
  }

  function stop() { if (state) state.isRunning = false; }

  function renderStage() {
    var stage = document.querySelector('[data-bind-html="gameStage"]');
    var html = '';
    for (var i = 0; i < state.chars.length; i++) {
      var c = state.chars[i];
      var classes = ['ch'];
      if (c === ' ') classes.push('ch-space');
      if (i === 0) classes.push('ch-current');
      else classes.push('ch-pending');
      var display = c === ' ' ? ' ' : escapeHtml(c);
      html += '<span class="' + classes.join(' ') + '" data-i="' + i + '">' + display + '</span>';
    }
    stage.innerHTML =
      '<div class="simple-game">' +
        '<div class="game-meta-row">' +
          '<span class="pill pill-hot">🔥 רצף: <strong data-bind="combo-current">0</strong></span>' +
          '<span class="pill">🏆 שיא: <strong data-bind="combo-best">0</strong></span>' +
          '<span class="pill">⚡ <strong data-bind="combo-wpm">0</strong> WPM</span>' +
          '<button class="btn btn-ghost" data-action="combo-end" type="button">סיים</button>' +
        '</div>' +
        '<div class="combo-bar"><div class="combo-bar-fill" data-bind="combo-bar" style="width:0%"></div></div>' +
        '<div class="type-area" data-game-typearea>' + html + '</div>' +
      '</div>';
    document.querySelector('[data-bind-html="gameLiveStats"]').innerHTML = '';
  }

  function renderHud() {
    var c = document.querySelector('[data-bind="combo-current"]');
    var b = document.querySelector('[data-bind="combo-best"]');
    var w = document.querySelector('[data-bind="combo-wpm"]');
    var bar = document.querySelector('[data-bind="combo-bar"]');
    if (c) c.textContent = state.combo;
    if (b) b.textContent = state.bestCombo;
    if (w) w.textContent = state.stats.getWpm();
    if (bar) bar.style.width = Math.min(100, state.combo / 2) + '%'; // fills around 200 combo
  }

  function refillIfNeeded() {
    // when 6 chars left, append more
    if (state.index >= state.chars.length - 6) {
      var extra = ' ' + makeBurst();
      var startI = state.chars.length;
      var extras = Array.from(extra);
      state.text += extra;
      state.chars = state.chars.concat(extras);
      var stage = document.querySelector('[data-game-typearea]');
      var addHtml = '';
      for (var i = 0; i < extras.length; i++) {
        var c = extras[i];
        var classes = ['ch', 'ch-pending'];
        if (c === ' ') classes.push('ch-space');
        var display = c === ' ' ? ' ' : escapeHtml(c);
        addHtml += '<span class="' + classes.join(' ') + '" data-i="' + (startI + i) + '">' + display + '</span>';
      }
      if (stage) stage.insertAdjacentHTML('beforeend', addHtml);
    }
  }

  function handleKey(e) {
    if (!state || !state.isRunning) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    if (!k || k.length !== 1) return;
    e.preventDefault();

    state.stats.start();
    var expected = state.chars[state.index];
    var correct = k === expected;
    state.stats.record(correct);
    var span = document.querySelector('[data-game-typearea] [data-i="' + state.index + '"]');

    if (correct) {
      if (span) { span.classList.remove('ch-current', 'ch-pending', 'ch-error'); span.classList.add('ch-done'); }
      state.combo++;
      state.totalCorrect++;
      if (state.combo > state.bestCombo) state.bestCombo = state.combo;
      state.index++;
      if (state.index < state.chars.length) {
        var next = document.querySelector('[data-game-typearea] [data-i="' + state.index + '"]');
        if (next) { next.classList.remove('ch-pending'); next.classList.add('ch-current'); }
      }
      refillIfNeeded();
    } else {
      if (span) span.classList.add('ch-error');
      state.combo = 0;
    }
    renderHud();
  }

  function end() {
    if (!state) return;
    state.isRunning = false;
    var combo = state.bestCombo;
    State.recordGameResult('combo', combo, combo >= 30);
    State.recordCombo(combo);
    State.recordSession({
      wpm: state.stats.getWpm(),
      accuracy: state.stats.getAccuracy(),
      chars: state.totalCorrect,
      seconds: state.stats.getElapsedSeconds()
    });
    var overlay = document.querySelector('[data-bind-attr="gameOver"]');
    var t = document.querySelector('[data-bind="gameOverTitle"]');
    var s = document.querySelector('[data-bind-html="gameOverStats"]');
    if (t) t.textContent = 'סיכום רצף';
    if (s) s.innerHTML =
      '<div><span class="big">' + combo + '</span><span>שיא רצף</span></div>' +
      '<div><span class="big">' + state.stats.getWpm() + '</span><span>WPM</span></div>' +
      '<div><span class="big">' + state.stats.getAccuracy() + '%</span><span>דיוק</span></div>';
    if (overlay) overlay.classList.add('is-visible');
    if (window.AchievementsManager) AchievementsManager.checkAndUnlock();
    if (window.App && App.refreshBindings) App.refreshBindings();
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  window.ComboGame = {
    start: start,
    stop: stop,
    end: end,
    handleKey: handleKey,
    title: function () { return 'שומר הרצף'; }
  };
})();
