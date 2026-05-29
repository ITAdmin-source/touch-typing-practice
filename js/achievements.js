/* =========================================================
   Achievements manager — check & unlock
   ========================================================= */
(function () {
  'use strict';

  function evalMetric(ach, s) {
    switch (ach.metric) {
      case 'lessonsCompleted': return s.lessonsCompleted || 0;
      case 'bestWpm':          return s.bestWpm || 0;
      case 'perfectLessons':   return s.perfectLessons || 0;
      case 'streakDays':       return s.streakDays || 0;
      case 'gamesWon':         return s.gamesWon || 0;
      case 'bestCombo':        return s.bestCombo || 0;
      case 'bestSpeedTest':    return s.bestSpeedTest || 0;
      case 'totalMinutes':     return Math.floor((s.totalSeconds || 0) / 60);
    }
    return 0;
  }

  function checkAndUnlock() {
    var s = State.get();
    var list = window.ACHIEVEMENTS || [];
    var newlyUnlocked = [];
    for (var i = 0; i < list.length; i++) {
      var ach = list[i];
      if (s.achievements[ach.id]) continue;
      var val = evalMetric(ach, s);
      if (val >= ach.target) {
        var ok = State.unlockAchievement(ach.id);
        if (ok) newlyUnlocked.push(ach);
      }
    }
    for (var j = 0; j < newlyUnlocked.length; j++) toast(newlyUnlocked[j]);
    return newlyUnlocked.length;
  }

  function progressFor(achId) {
    var s = State.get();
    var ach = (window.ACHIEVEMENTS || []).find(function (a) { return a.id === achId; });
    if (!ach) return { val: 0, target: 1, pct: 0 };
    var val = evalMetric(ach, s);
    var pct = Math.min(100, Math.round((val / ach.target) * 100));
    return { val: val, target: ach.target, pct: pct };
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function toast(ach) {
    var container = document.querySelector('.toasts');
    if (!container) return;
    var el = document.createElement('div');
    el.className = 'toast toast-achievement';
    el.innerHTML = '<span class="ti">' + esc(ach.icon) + '</span> הישג חדש: <strong>' + esc(ach.title) + '</strong>';
    container.appendChild(el);
    setTimeout(function () {
      el.style.transition = 'opacity 300ms, transform 300ms';
      el.style.opacity = '0';
      el.style.transform = 'translateY(-8px) translateX(-50%)';
      setTimeout(function () { el.remove(); }, 320);
    }, 3200);
  }

  function renderAchievementCards() {
    var s = State.get();
    var list = window.ACHIEVEMENTS || [];
    var grid = document.querySelector('[data-bind-list="achievementCards"]');
    if (!grid) return;
    var html = '';
    for (var i = 0; i < list.length; i++) {
      var ach = list[i];
      var unlocked = !!s.achievements[ach.id];
      var prog = progressFor(ach.id);
      html +=
        '<article class="achievement-card ' + (unlocked ? 'is-unlocked' : 'is-locked') + '">' +
          '<div class="ach-icon">' + esc(ach.icon) + '</div>' +
          '<div class="ach-title">' + esc(ach.title) + '</div>' +
          '<div class="ach-desc">' + esc(ach.desc) + '</div>' +
          (unlocked ? '' :
            '<div class="ach-progress"><div class="ach-progress-fill" style="width:' + prog.pct + '%"></div></div>' +
            '<div class="ach-progress-label">' + prog.val + ' / ' + prog.target + '</div>'
          ) +
        '</article>';
    }
    grid.innerHTML = html;
  }

  window.AchievementsManager = {
    checkAndUnlock: checkAndUnlock,
    progressFor: progressFor,
    renderAchievementCards: renderAchievementCards,
    toast: toast
  };
})();
