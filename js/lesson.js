/* =========================================================
   Lesson player — typing engine
   ========================================================= */
(function () {
  'use strict';

  var Lesson = {
    currentLesson: null,
    currentIndex: 0,
    chars: [],
    stats: null,
    isActive: false,
    timerInterval: null,
    typeAreaEl: null,
    keyboardEl: null
  };

  function getLessons() {
    return State.get().language === 'he' ? window.HEBREW_LESSONS : window.ENGLISH_LESSONS;
  }

  function findLessonIndex(id) {
    var arr = getLessons();
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return i;
    return -1;
  }

  function $(sel, parent) { return (parent || document).querySelector(sel); }

  Lesson.start = function (lessonId) {
    var lessons = getLessons();
    var lesson = null;
    for (var i = 0; i < lessons.length; i++) if (lessons[i].id === lessonId) { lesson = lessons[i]; break; }
    if (!lesson) return false;

    this.currentLesson = lesson;
    this.currentIndex = 0;
    this.chars = Array.from(lesson.text);
    this.stats = new Stats();
    this.isActive = true;

    this.typeAreaEl = $('[data-bind-html="typeArea"]');
    this.keyboardEl = $('[data-bind-html="keyboard"]');

    var lessonNumEl = $('[data-bind="currentLessonNum"]');
    if (lessonNumEl) lessonNumEl.textContent = lesson.section || ('שיעור ' + (findLessonIndex(lessonId) + 1));
    $('[data-bind="currentLessonTitle"]').textContent = lesson.title;
    $('[data-bind="lessonGoal"]').textContent = lesson.goal || '';

    this.renderText();
    Keyboard.render(this.keyboardEl, State.get().language);
    Keyboard.highlightTarget(this.keyboardEl, this.chars[0]);

    this.resetLiveStats();
    this.startTimer();

    // Move focus to type-area so screen readers and keyboard users land in the right spot
    if (this.typeAreaEl && this.typeAreaEl.focus) {
      try { this.typeAreaEl.focus({ preventScroll: true }); } catch (e) { this.typeAreaEl.focus(); }
    }

    return true;
  };

  Lesson.renderText = function () {
    var html = '';
    for (var i = 0; i < this.chars.length; i++) {
      var c = this.chars[i];
      var classes = ['ch'];
      if (c === ' ') classes.push('ch-space');
      if (i === 0) classes.push('ch-current');
      else classes.push('ch-pending');
      var display = c === ' ' ? ' ' : escapeHtml(c);
      html += '<span class="' + classes.join(' ') + '" data-i="' + i + '">' + display + '</span>';
    }
    this.typeAreaEl.innerHTML = html;
  };

  Lesson.resetLiveStats = function () {
    $('[data-bind="liveWpm"]').textContent = '0';
    $('[data-bind="liveAccuracy"]').textContent = '100%';
    $('[data-bind="liveTime"]').textContent = '0:00';
  };

  Lesson.startTimer = function () {
    var self = this;
    if (this.timerInterval) clearInterval(this.timerInterval);
    this.timerInterval = setInterval(function () {
      if (!self.isActive || !self.stats.startTime) return;
      $('[data-bind="liveTime"]').textContent = self.stats.formatTime();
      $('[data-bind="liveWpm"]').textContent = self.stats.getWpm();
      $('[data-bind="liveAccuracy"]').textContent = self.stats.getAccuracy() + '%';
    }, 200);
  };

  Lesson.handleKey = function (e) {
    if (!this.isActive) return;

    // Ignore modifier-only or control keys
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    if (!k) return;
    if (k.length !== 1 && k !== 'Enter' && k !== 'Backspace') return;
    if (k === 'Shift' || k === 'Control' || k === 'Alt' || k === 'Meta' || k === 'CapsLock') return;

    e.preventDefault();

    // Backspace: allow going back one position to fix errors
    if (k === 'Backspace') {
      if (this.currentIndex > 0) {
        var prevSpan = $('[data-i="' + (this.currentIndex - 1) + '"]', this.typeAreaEl);
        var curSpan = $('[data-i="' + this.currentIndex + '"]', this.typeAreaEl);
        if (curSpan) {
          curSpan.classList.remove('ch-current', 'ch-error');
          curSpan.classList.add('ch-pending');
        }
        if (prevSpan) {
          prevSpan.classList.remove('ch-done', 'ch-error');
          prevSpan.classList.add('ch-current');
        }
        this.currentIndex--;
        Keyboard.highlightTarget(this.keyboardEl, this.chars[this.currentIndex]);
      }
      return;
    }

    if (k === 'Enter') return;

    this.stats.start();
    var expected = this.chars[this.currentIndex];
    var correct = k === expected;
    this.stats.record(correct);

    var span = $('[data-i="' + this.currentIndex + '"]', this.typeAreaEl);

    if (correct) {
      if (span) {
        span.classList.remove('ch-current', 'ch-error', 'ch-pending');
        span.classList.add('ch-done');
      }
      this.currentIndex++;
      if (this.currentIndex < this.chars.length) {
        var nextSpan = $('[data-i="' + this.currentIndex + '"]', this.typeAreaEl);
        if (nextSpan) {
          nextSpan.classList.remove('ch-pending');
          nextSpan.classList.add('ch-current');
        }
        Keyboard.highlightTarget(this.keyboardEl, this.chars[this.currentIndex]);
        Keyboard.flashKey(this.keyboardEl, k, true);
      } else {
        Keyboard.flashKey(this.keyboardEl, k, true);
        this.finish();
      }
    } else {
      if (span) {
        span.classList.add('ch-error');
      }
      Keyboard.flashKey(this.keyboardEl, k, false);
    }
  };

  Lesson.finish = function () {
    this.isActive = false;
    if (this.timerInterval) clearInterval(this.timerInterval);

    var wpm = this.stats.getWpm();
    var accuracy = this.stats.getAccuracy();
    var elapsed = this.stats.getElapsedSeconds();
    var stars = this.stats.starsFor(this.currentLesson.targetWpm, this.currentLesson.targetAcc);

    State.recordSession({
      wpm: wpm,
      accuracy: accuracy,
      chars: this.currentLesson.text.length,
      seconds: elapsed
    });
    State.recordLessonCompletion(this.currentLesson.id, wpm, accuracy, stars);
    State.recordCombo(this.stats.bestCombo);

    var overlay = $('[data-bind-attr="lessonComplete"]');
    $('[data-bind="finalWpm"]').textContent = wpm;
    $('[data-bind="finalAccuracy"]').textContent = accuracy + '%';
    $('[data-bind="finalStars"]').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    overlay.classList.add('is-visible');

    if (window.AchievementsManager) AchievementsManager.checkAndUnlock();
    if (window.App && App.refreshBindings) App.refreshBindings();
  };

  Lesson.stop = function () {
    this.isActive = false;
    if (this.timerInterval) clearInterval(this.timerInterval);
    var overlay = $('[data-bind-attr="lessonComplete"]');
    if (overlay) overlay.classList.remove('is-visible');
  };

  Lesson.retry = function () {
    if (!this.currentLesson) return;
    var id = this.currentLesson.id;
    this.stop();
    this.start(id);
  };

  Lesson.next = function () {
    if (!this.currentLesson) return;
    var idx = findLessonIndex(this.currentLesson.id);
    var lessons = getLessons();
    this.stop();
    if (idx >= 0 && idx + 1 < lessons.length) {
      this.start(lessons[idx + 1].id);
    } else {
      if (window.App) App.navigate('lessons');
    }
  };

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  window.Lesson = Lesson;
})();
