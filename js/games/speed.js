/* =========================================================
   Game: Speed Test — 60 seconds of typing
   ========================================================= */
(function () {
  'use strict';

  var DURATION_SEC = 60;

  var HE_PARAGRAPH =
    'בוקר טוב לכולם היום אנחנו הולכים ללמוד הקלדה עיוורת בעברית התרגול הוא הדרך להצלחה ' +
    'כל אדם יכול ללמוד אם הוא משקיע זמן ומאמץ בכל יום במשך כמה דקות הילדים יוצאים ' +
    'מהבית בבוקר בדרך לבית הספר ובערב חוזרים בשמחה לארוחה משפחתית טעימה אצל סבתא ' +
    'בקיץ אנחנו אוהבים לטייל בצפון הארץ ולראות נופים יפים של הרים ונחלים ופרחים ' +
    'הים תמיד שם בשבילנו עם גלים כחולים וחול חם ושמש זוהרת על הפנים שלנו';

  var EN_PARAGRAPH =
    'the quick brown fox jumps over the lazy dog every morning we practice typing ' +
    'with our fingers and we get faster every day touch typing is a useful skill ' +
    'for anyone who works with a computer the secret is consistent practice and ' +
    'good finger placement on the home row keys you should never look at your ' +
    'fingers while typing always keep your eyes on the screen and trust your hands';

  var state = null;
  var timerId = null;

  function start() {
    var text = State.get().language === 'he' ? HE_PARAGRAPH : EN_PARAGRAPH;
    state = {
      text: text,
      chars: Array.from(text),
      index: 0,
      stats: new Stats(),
      timeLeft: DURATION_SEC,
      isRunning: true,
      isOver: false
    };

    renderStage();
    renderHud();
    timerId = setInterval(tick, 200);
  }

  function stop() {
    if (state) state.isRunning = false;
    if (timerId) { clearInterval(timerId); timerId = null; }
  }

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
          '<span class="pill pill-hot">⏱ <strong data-bind="speed-time">' + DURATION_SEC + '</strong></span>' +
          '<span class="pill">⚡ <strong data-bind="speed-wpm">0</strong> WPM</span>' +
          '<span class="pill">🎯 <strong data-bind="speed-acc">100%</strong></span>' +
        '</div>' +
        '<div class="type-area" data-game-typearea>' + html + '</div>' +
      '</div>';
    document.querySelector('[data-bind-html="gameLiveStats"]').innerHTML = '';
  }

  function renderHud() {
    var t = document.querySelector('[data-bind="speed-time"]');
    var w = document.querySelector('[data-bind="speed-wpm"]');
    var a = document.querySelector('[data-bind="speed-acc"]');
    if (t) t.textContent = state.timeLeft;
    if (w) w.textContent = state.stats.getWpm();
    if (a) a.textContent = state.stats.getAccuracy() + '%';
  }

  function tick() {
    if (!state || !state.isRunning) return;
    if (state.stats.startTime) {
      state.timeLeft = Math.max(0, DURATION_SEC - Math.floor(state.stats.getElapsedSeconds()));
      if (state.timeLeft <= 0) gameOver();
    }
    renderHud();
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
        // Loop back to start; useful if user finishes quickly
        // Or just stop. Let's loop.
        state.index = 0;
        // refresh marks
        var spans = document.querySelectorAll('[data-game-typearea] .ch');
        for (var j = 0; j < spans.length; j++) {
          spans[j].classList.remove('ch-done', 'ch-error', 'ch-current');
          spans[j].classList.add('ch-pending');
        }
        var first = document.querySelector('[data-game-typearea] [data-i="0"]');
        if (first) { first.classList.remove('ch-pending'); first.classList.add('ch-current'); }
      }
    } else {
      if (span) span.classList.add('ch-error');
    }
    renderHud();
  }

  function gameOver() {
    state.isRunning = false;
    state.isOver = true;
    if (timerId) { clearInterval(timerId); timerId = null; }

    var wpm = state.stats.getWpm();
    var acc = state.stats.getAccuracy();
    var combo = state.stats.bestCombo;
    State.recordGameResult('speed', wpm, wpm >= 20);
    State.recordCombo(combo);
    State.recordSession({ wpm: wpm, accuracy: acc, chars: state.stats.correctChars, seconds: DURATION_SEC });

    var overlay = document.querySelector('[data-bind-attr="gameOver"]');
    var title = document.querySelector('[data-bind="gameOverTitle"]');
    var stats = document.querySelector('[data-bind-html="gameOverStats"]');
    if (title) title.textContent = '60 שניות חלפו!';
    if (stats) stats.innerHTML =
      '<div><span class="big">' + wpm + '</span><span>WPM</span></div>' +
      '<div><span class="big">' + acc + '%</span><span>דיוק</span></div>' +
      '<div><span class="big">' + state.stats.correctChars + '</span><span>תווים</span></div>';
    if (overlay) overlay.classList.add('is-visible');

    if (window.AchievementsManager) AchievementsManager.checkAndUnlock();
    if (window.App && App.refreshBindings) App.refreshBindings();
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  window.SpeedGame = {
    start: start,
    stop: stop,
    handleKey: handleKey,
    title: function () { return 'מבחן מהירות 60 שניות'; }
  };
})();
