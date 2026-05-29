/* =========================================================
   Global state + localStorage persistence
   ========================================================= */
(function () {
  'use strict';

  var STORAGE_KEY = 'tt-app-v1';
  var DEFAULT_STATE = {
    version: 1,
    language: 'he',
    bestWpm: 0,
    bestAccuracy: 0,
    totalCharsTyped: 0,
    totalSeconds: 0,
    lessonsCompleted: 0,
    perfectLessons: 0,
    gamesWon: 0,
    bestCombo: 0,
    bestSpeedTest: 0,
    streakDays: 0,
    lastPlayedDate: '',
    lessons: {},
    achievements: {},
    recentWpms: [],
    gameHighscores: { cascade: 0, speed: 0, accuracy: 0, combo: 0 }
  };

  var state = loadState();

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return clone(DEFAULT_STATE);
      var parsed = JSON.parse(raw);
      // shallow-merge to handle added fields
      var merged = clone(DEFAULT_STATE);
      Object.keys(parsed).forEach(function (k) {
        if (k in merged) merged[k] = parsed[k];
      });
      // ensure nested defaults
      if (!merged.lessons) merged.lessons = {};
      if (!merged.achievements) merged.achievements = {};
      if (!merged.recentWpms) merged.recentWpms = [];
      if (!merged.gameHighscores) merged.gameHighscores = { cascade: 0, speed: 0, accuracy: 0, combo: 0 };
      return merged;
    } catch (e) {
      console.warn('State load failed; resetting.', e);
      return clone(DEFAULT_STATE);
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('State save failed.', e);
    }
  }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function todayKey() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function bumpStreak() {
    var today = todayKey();
    if (state.lastPlayedDate === today) return; // already counted today
    // compute yesterday
    var d = new Date();
    d.setDate(d.getDate() - 1);
    var yKey = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    if (state.lastPlayedDate === yKey) {
      state.streakDays = (state.streakDays || 0) + 1;
    } else {
      state.streakDays = 1;
    }
    state.lastPlayedDate = today;
    save();
  }

  function recordSession(opts) {
    // opts: { wpm, accuracy, chars, seconds }
    bumpStreak();
    if (opts.wpm > state.bestWpm) state.bestWpm = opts.wpm;
    if (opts.accuracy > state.bestAccuracy) state.bestAccuracy = opts.accuracy;
    state.totalCharsTyped += (opts.chars || 0);
    state.totalSeconds += (opts.seconds || 0);
    state.recentWpms.push(opts.wpm);
    if (state.recentWpms.length > 10) state.recentWpms.shift();
    save();
  }

  function recordLessonCompletion(lessonId, wpm, accuracy, stars) {
    var prev = state.lessons[lessonId];
    var wasPerfect = prev && prev.bestAcc >= 100;
    var isFirst = !prev || prev.stars === 0;
    state.lessons[lessonId] = {
      stars: Math.max(prev ? prev.stars : 0, stars),
      bestWpm: Math.max(prev ? prev.bestWpm : 0, wpm),
      bestAcc: Math.max(prev ? prev.bestAcc : 0, accuracy),
      lastCompleted: Date.now()
    };
    if (isFirst && stars > 0) state.lessonsCompleted++;
    if (accuracy >= 100 && !wasPerfect) state.perfectLessons++;
    save();
  }

  function recordGameResult(gameId, score, won) {
    if (won) state.gamesWon++;
    var hi = state.gameHighscores[gameId] || 0;
    if (score > hi) state.gameHighscores[gameId] = score;
    if (gameId === 'speed' && score > state.bestSpeedTest) state.bestSpeedTest = score;
    if (gameId === 'combo' && score > state.bestCombo) state.bestCombo = score;
    save();
  }

  function recordCombo(combo) {
    if (combo > state.bestCombo) {
      state.bestCombo = combo;
      save();
    }
  }

  function unlockAchievement(id) {
    if (state.achievements[id]) return false; // already unlocked
    state.achievements[id] = { unlockedAt: Date.now() };
    save();
    return true;
  }

  function setLanguage(lang) {
    state.language = lang;
    save();
  }

  function reset() {
    state = clone(DEFAULT_STATE);
    save();
  }

  // listeners (lightweight pub/sub)
  var listeners = [];
  function subscribe(fn) { listeners.push(fn); }
  function notify() { listeners.forEach(function (fn) { try { fn(state); } catch (e) {} }); }

  function update(patch) {
    Object.keys(patch).forEach(function (k) { state[k] = patch[k]; });
    save();
    notify();
  }

  window.State = {
    get: function () { return state; },
    save: function () { save(); notify(); },
    update: update,
    subscribe: subscribe,
    notify: notify,
    bumpStreak: bumpStreak,
    recordSession: recordSession,
    recordLessonCompletion: recordLessonCompletion,
    recordGameResult: recordGameResult,
    recordCombo: recordCombo,
    unlockAchievement: unlockAchievement,
    setLanguage: setLanguage,
    reset: reset,
    todayKey: todayKey
  };
})();
