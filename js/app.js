/* =========================================================
   App entry — navigation, bindings, key dispatch
   ========================================================= */
(function () {
  'use strict';

  var App = {
    currentScreen: 'home',
    currentGameId: null,
    currentGame: null
  };

  // ---------- Navigation ----------
  function navigate(screen) {
    App.currentScreen = screen;
    var screens = document.querySelectorAll('.screen');
    for (var i = 0; i < screens.length; i++) {
      screens[i].hidden = (screens[i].dataset.screen !== screen);
    }
    // update nav tabs
    var tabs = document.querySelectorAll('.nav-tab');
    for (var j = 0; j < tabs.length; j++) {
      tabs[j].classList.toggle('is-active', tabs[j].dataset.nav === screen);
    }
    // stop any lesson/game in progress when leaving
    if (screen !== 'lesson' && Lesson.isActive) Lesson.stop();
    if (screen !== 'game' && App.currentGame && App.currentGame.stop) App.currentGame.stop();

    // hide overlays on navigation
    var overlays = document.querySelectorAll('.lesson-overlay');
    for (var o = 0; o < overlays.length; o++) overlays[o].classList.remove('is-visible');

    // render dynamic content for screens
    if (screen === 'lessons') renderLessonCards();
    if (screen === 'achievements') AchievementsManager.renderAchievementCards();
    if (screen === 'stats') renderStatsChart();
    if (screen === 'home') refreshHomeProgress();

    // close any overlays on nav
    refreshBindings();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  App.navigate = navigate;

  // ---------- Bindings ----------
  function setBinding(key, value) {
    var els = document.querySelectorAll('[data-bind="' + key + '"]');
    for (var i = 0; i < els.length; i++) els[i].textContent = value;
  }

  function refreshBindings() {
    var s = State.get();
    setBinding('bestWpm', s.bestWpm || 0);
    setBinding('bestAccuracy', (s.bestAccuracy || 0) + '%');
    setBinding('streakDays', s.streakDays || 0);
    setBinding('lessonsCompleted', s.lessonsCompleted || 0);
    setBinding('achievementsCount', Object.keys(s.achievements || {}).length);
    setBinding('achievementsTotal', (window.ACHIEVEMENTS || []).length);
    setBinding('totalMinutes', Math.floor((s.totalSeconds || 0) / 60));
    setBinding('totalCharsTyped', s.totalCharsTyped || 0);
    setBinding('langLabel', s.language === 'he' ? 'עברית' : 'English');
    setBinding('hsCascade', (s.gameHighscores && s.gameHighscores.cascade) || 0);
    setBinding('hsSpeed', (s.gameHighscores && s.gameHighscores.speed) || 0);
    setBinding('hsAccuracy', ((s.gameHighscores && s.gameHighscores.accuracy) || 0) + '%');
    setBinding('hsCombo', (s.gameHighscores && s.gameHighscores.combo) || 0);

    // track progress
    var total = getLessons().length;
    var done = s.lessonsCompleted || 0;
    var pct = total ? Math.round((done / total) * 100) : 0;
    var fill = document.querySelector('[data-bind-style="trackProgress"]');
    if (fill) fill.style.width = pct + '%';
    setBinding('trackProgressLabel', done + ' מתוך ' + total + ' שיעורים');
  }
  App.refreshBindings = refreshBindings;

  function refreshHomeProgress() {
    refreshBindings();
  }

  // ---------- Lessons grid ----------
  function getLessons() {
    return State.get().language === 'he' ? (window.HEBREW_LESSONS || []) : (window.ENGLISH_LESSONS || []);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function renderLessonCards() {
    var lessons = getLessons();
    var s = State.get();
    var grid = document.querySelector('[data-bind-list="lessonCards"]');
    if (!grid) return;
    var html = '';
    var currentSection = null;
    for (var i = 0; i < lessons.length; i++) {
      var l = lessons[i];
      if (l.section && l.section !== currentSection) {
        currentSection = l.section;
        html += '<h3 class="section-divider">' + esc(l.section) + '</h3>';
      }
      var prog = s.lessons[l.id];
      var stars = prog ? prog.stars : 0;
      var bestWpm = prog ? prog.bestWpm : 0;
      html +=
        '<article class="lesson-card" data-lesson-id="' + esc(l.id) + '">' +
          '<span class="lesson-num">שיעור ' + (i + 1) + '</span>' +
          '<h3>' + esc(l.title) + '</h3>' +
          '<p>' + esc(l.goal || '') + '</p>' +
          '<div class="lesson-card-foot">' +
            '<span class="stars">' +
              '★'.repeat(stars) +
              '<span class="stars-empty">' + '★'.repeat(3 - stars) + '</span>' +
            '</span>' +
            (bestWpm ? '<span class="lesson-card-best">' + bestWpm + ' WPM</span>' : '<span class="lesson-card-best">חדש</span>') +
          '</div>' +
        '</article>';
    }
    grid.innerHTML = html;
  }

  function startLesson(id) {
    navigate('lesson');
    Lesson.start(id);
  }

  function continueLearning() {
    var lessons = getLessons();
    var s = State.get();
    // find first not-yet-completed (stars < 1) lesson
    for (var i = 0; i < lessons.length; i++) {
      var prog = s.lessons[lessons[i].id];
      if (!prog || prog.stars < 1) {
        startLesson(lessons[i].id);
        return;
      }
    }
    // all completed; start the first one
    if (lessons.length > 0) startLesson(lessons[0].id);
  }

  // ---------- Games ----------
  var GAMES = {
    cascade: function () { return window.CascadeGame; },
    speed:   function () { return window.SpeedGame; },
    accuracy:function () { return window.AccuracyGame; },
    combo:   function () { return window.ComboGame; }
  };

  function startGame(id) {
    App.currentGameId = id;
    App.currentGame = GAMES[id] ? GAMES[id]() : null;
    if (!App.currentGame) return;
    navigate('game');
    setBinding('currentGameTitle', App.currentGame.title());
    App.currentGame.start();
  }

  function retryGame() {
    if (!App.currentGameId) return;
    // Stop the previous game first to clear intervals/rAF and avoid double gameOver
    if (App.currentGame && App.currentGame.stop) App.currentGame.stop();
    var overlay = document.querySelector('[data-bind-attr="gameOver"]');
    if (overlay) overlay.classList.remove('is-visible');
    startGame(App.currentGameId);
  }

  // ---------- Stats chart ----------
  function renderStatsChart() {
    var s = State.get();
    var data = (s.recentWpms || []).slice();
    var svg = document.querySelector('[data-bind-html="wpmChart"]');
    if (!svg) return;
    var w = 600, h = 200, pad = 24;
    if (data.length === 0) {
      svg.innerHTML = '<text x="' + (w / 2) + '" y="' + (h / 2) + '" text-anchor="middle" fill="#94a3b8" font-size="14">אין נתונים עדיין — סיים שיעור או משחק כדי לראות גרף</text>';
      return;
    }
    var max = Math.max.apply(null, data.concat([10]));
    var min = 0;
    var range = max - min || 1;
    var stepX = data.length > 1 ? (w - pad * 2) / (data.length - 1) : 0;
    var points = '';
    var areaPts = '';
    for (var i = 0; i < data.length; i++) {
      var x = pad + i * stepX;
      var y = h - pad - ((data[i] - min) / range) * (h - pad * 2);
      points += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1) + ' ';
      areaPts += (i === 0 ? 'M' + pad + ',' + (h - pad) + ' L' : 'L') + x.toFixed(1) + ',' + y.toFixed(1) + ' ';
    }
    areaPts += 'L' + (pad + (data.length - 1) * stepX).toFixed(1) + ',' + (h - pad) + ' Z';

    // Grid lines
    var grid = '';
    for (var g = 0; g <= 4; g++) {
      var gy = pad + (g * (h - pad * 2) / 4);
      grid += '<line x1="' + pad + '" x2="' + (w - pad) + '" y1="' + gy + '" y2="' + gy + '" stroke="#e5e7eb" stroke-dasharray="2,4" />';
    }

    // Points + axis labels
    var dots = '';
    for (var k = 0; k < data.length; k++) {
      var px = pad + k * stepX;
      var py = h - pad - ((data[k] - min) / range) * (h - pad * 2);
      dots += '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="4" fill="#6366f1" stroke="white" stroke-width="2"/>';
    }

    svg.innerHTML =
      '<defs>' +
        '<linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#6366f1" stop-opacity="0.35"/>' +
          '<stop offset="100%" stop-color="#6366f1" stop-opacity="0"/>' +
        '</linearGradient>' +
      '</defs>' +
      grid +
      '<path d="' + areaPts + '" fill="url(#grad)"/>' +
      '<path d="' + points + '" fill="none" stroke="#6366f1" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>' +
      dots +
      '<text x="' + pad + '" y="' + (h - 4) + '" fill="#94a3b8" font-size="11">ניסיון ראשון</text>' +
      '<text x="' + (w - pad) + '" y="' + (h - 4) + '" fill="#94a3b8" font-size="11" text-anchor="end">אחרון</text>' +
      '<text x="' + (pad - 4) + '" y="' + (pad + 4) + '" fill="#94a3b8" font-size="11" text-anchor="end">' + max + '</text>';
  }

  // ---------- Click handler ----------
  function handleClick(e) {
    var target = e.target;
    while (target && target !== document.body) {
      if (target.dataset && target.dataset.lessonId) {
        startLesson(target.dataset.lessonId);
        return;
      }
      if (target.dataset && target.dataset.nav) {
        navigate(target.dataset.nav);
        return;
      }
      if (target.dataset && target.dataset.action) {
        var a = target.dataset.action;
        switch (a) {
          case 'continue-learning': continueLearning(); return;
          case 'back-to-lessons': navigate('lessons'); return;
          case 'back-to-games': navigate('games'); return;
          case 'lesson-retry': Lesson.retry(); return;
          case 'lesson-next': Lesson.next(); return;
          case 'game-start': startGame(target.dataset.game); return;
          case 'game-retry': retryGame(); return;
          case 'combo-end':
            if (window.ComboGame) ComboGame.end();
            return;
          case 'toggle-lang':
            State.setLanguage(State.get().language === 'he' ? 'en' : 'he');
            // Keep document RTL (Hebrew UI); only lesson content direction adapts
            document.documentElement.lang = State.get().language;
            refreshBindings();
            renderLessonCards();
            navigate('home');
            return;
          case 'reset-progress':
            if (confirm('זה ימחק את כל ההתקדמות שלך לצמיתות. להמשיך?')) {
              State.reset();
              refreshBindings();
              renderLessonCards();
              AchievementsManager.renderAchievementCards();
              renderStatsChart();
              navigate('home');
            }
            return;
        }
      }
      target = target.parentElement;
    }
  }

  // ---------- Keyboard dispatcher ----------
  function handleKey(e) {
    // Don't process when typing in inputs/textareas
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;

    if (App.currentScreen === 'lesson' && Lesson.isActive) {
      // Escape during an active lesson would discard progress silently — block it.
      if (e.key === 'Escape') { e.preventDefault(); return; }
      Lesson.handleKey(e);
      return;
    }
    if (App.currentScreen === 'game' && App.currentGame && App.currentGame.handleKey) {
      if (e.key === 'Escape') { e.preventDefault(); return; }
      App.currentGame.handleKey(e);
      return;
    }
    // Escape: go back home
    if (e.key === 'Escape' && App.currentScreen !== 'home') {
      navigate('home');
    }
  }

  // ---------- Init ----------
  function init() {
    // Document direction stays RTL (Hebrew UI). Language attr reflects active lesson language.
    var lang = State.get().language || 'he';
    document.documentElement.lang = lang;

    document.addEventListener('click', handleClick);
    document.addEventListener('keydown', handleKey);

    // brand keyboard activation
    var brand = document.querySelector('.brand');
    if (brand) brand.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate('home'); }
    });

    refreshBindings();
    renderLessonCards();
    AchievementsManager.renderAchievementCards();
    navigate('home');
  }

  window.App = App;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
