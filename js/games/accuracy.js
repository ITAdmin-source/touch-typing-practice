/* =========================================================
   Game: Accuracy Challenge — type with 98%+ accuracy
   ========================================================= */
(function () {
  'use strict';

  var HE_PASSAGES = [
    'הקלדה מדויקת חשובה יותר ממהירות. אדם שמקליד מהר עם שגיאות רבות יבזבז זמן רב יותר בתיקונים מאשר אדם שמקליד לאט ובדיוק.',
    'בעולם הדיגיטלי של היום, רוב התקשורת שלנו עוברת דרך מקלדת. לכן, להפוך לכותב מדויק זה לא רק מיומנות נחמדה אלא כלי חיוני בחיי היומיום.',
    'תרגול הוא המפתח לשליטה במקלדת. כשם שספורטאים מתאמנים בכל יום, גם הקלדנים הטובים בעולם מקדישים זמן יומי לשמירה על המיומנות שלהם.'
  ];
  var EN_PASSAGES = [
    'Accuracy matters more than speed. A person who types quickly with many errors will spend more time fixing mistakes than someone who types slowly and accurately.',
    'In our digital world, most of our communication goes through a keyboard. Becoming an accurate writer is not just a nice skill but an essential tool for daily life.'
  ];

  var state = null;

  function start() {
    var arr = State.get().language === 'he' ? HE_PASSAGES : EN_PASSAGES;
    var text = arr[Math.floor(Math.random() * arr.length)];
    state = {
      text: text,
      chars: Array.from(text),
      index: 0,
      stats: new Stats(),
      errors: 0,
      maxErrors: 3, // 3 strikes
      isRunning: true,
      isOver: false
    };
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
          '<span class="pill pill-hot">❤ <strong data-bind="acc-lives">3</strong></span>' +
          '<span class="pill">🎯 <strong data-bind="acc-accuracy">100%</strong></span>' +
          '<span class="pill">⚡ <strong data-bind="acc-wpm">0</strong> WPM</span>' +
        '</div>' +
        '<div class="type-area" data-game-typearea>' + html + '</div>' +
      '</div>';
    document.querySelector('[data-bind-html="gameLiveStats"]').innerHTML = '';
  }

  function renderHud() {
    var l = document.querySelector('[data-bind="acc-lives"]');
    var a = document.querySelector('[data-bind="acc-accuracy"]');
    var w = document.querySelector('[data-bind="acc-wpm"]');
    if (l) l.textContent = '♥'.repeat(state.maxErrors - state.errors) + '♡'.repeat(state.errors);
    if (a) a.textContent = state.stats.getAccuracy() + '%';
    if (w) w.textContent = state.stats.getWpm();
  }

  function handleKey(e) {
    if (!state || !state.isRunning) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    if (!k || (k.length !== 1 && k !== 'Backspace')) return;
    e.preventDefault();

    if (k === 'Backspace') {
      if (state.index > 0) {
        var prevSpan = document.querySelector('[data-game-typearea] [data-i="' + (state.index - 1) + '"]');
        var curSpan  = document.querySelector('[data-game-typearea] [data-i="' + state.index + '"]');
        if (curSpan) { curSpan.classList.remove('ch-current', 'ch-error'); curSpan.classList.add('ch-pending'); }
        if (prevSpan) { prevSpan.classList.remove('ch-done', 'ch-error'); prevSpan.classList.add('ch-current'); }
        state.index--;
      }
      return;
    }

    state.stats.start();
    var expected = state.chars[state.index];
    var correct = k === expected;
    state.stats.record(correct);
    var span = document.querySelector('[data-game-typearea] [data-i="' + state.index + '"]');

    if (correct) {
      if (span) { span.classList.remove('ch-current', 'ch-pending', 'ch-error'); span.classList.add('ch-done'); }
      state.index++;
      if (state.index < state.chars.length) {
        var next = document.querySelector('[data-game-typearea] [data-i="' + state.index + '"]');
        if (next) { next.classList.remove('ch-pending'); next.classList.add('ch-current'); }
      } else {
        win();
      }
    } else {
      if (span) span.classList.add('ch-error');
      state.errors++;
      if (state.errors >= state.maxErrors) {
        lose();
        return;
      }
    }
    renderHud();
  }

  function win() {
    state.isRunning = false;
    state.isOver = true;
    var wpm = state.stats.getWpm();
    var acc = state.stats.getAccuracy();
    State.recordGameResult('accuracy', acc, true);
    State.recordSession({ wpm: wpm, accuracy: acc, chars: state.chars.length, seconds: state.stats.getElapsedSeconds() });
    State.recordCombo(state.stats.bestCombo);
    showOverlay('ניצחון! 🎯', wpm, acc, true);
    if (window.AchievementsManager) AchievementsManager.checkAndUnlock();
    if (window.App && App.refreshBindings) App.refreshBindings();
  }

  function lose() {
    state.isRunning = false;
    state.isOver = true;
    var wpm = state.stats.getWpm();
    var acc = state.stats.getAccuracy();
    State.recordGameResult('accuracy', acc, false);
    showOverlay('שלוש שגיאות — נסה שוב', wpm, acc, false);
    if (window.App && App.refreshBindings) App.refreshBindings();
  }

  function showOverlay(title, wpm, acc, won) {
    var overlay = document.querySelector('[data-bind-attr="gameOver"]');
    var t = document.querySelector('[data-bind="gameOverTitle"]');
    var s = document.querySelector('[data-bind-html="gameOverStats"]');
    if (t) t.textContent = title;
    if (s) s.innerHTML =
      '<div><span class="big">' + acc + '%</span><span>דיוק</span></div>' +
      '<div><span class="big">' + wpm + '</span><span>WPM</span></div>' +
      '<div><span class="big">' + (won ? '✓' : '✗') + '</span><span>' + (won ? 'הצלחה' : 'כישלון') + '</span></div>';
    if (overlay) overlay.classList.add('is-visible');
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  window.AccuracyGame = {
    start: start,
    stop: stop,
    handleKey: handleKey,
    title: function () { return 'אתגר דיוק'; }
  };
})();
