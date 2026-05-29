/* =========================================================
   Typing stats — WPM, accuracy, timing
   WPM definition: (correct chars / 5) / minutes
   ========================================================= */
(function () {
  'use strict';

  function Stats() {
    this.startTime = null;
    this.correctChars = 0;
    this.wrongChars = 0;
    this.totalKeystrokes = 0;
    this.combo = 0;
    this.bestCombo = 0;
  }

  Stats.prototype.start = function () {
    if (!this.startTime) this.startTime = Date.now();
  };

  Stats.prototype.record = function (correct) {
    if (!this.startTime) this.start();
    this.totalKeystrokes++;
    if (correct) {
      this.correctChars++;
      this.combo++;
      if (this.combo > this.bestCombo) this.bestCombo = this.combo;
    } else {
      this.wrongChars++;
      this.combo = 0;
    }
  };

  Stats.prototype.getElapsedSeconds = function () {
    if (!this.startTime) return 0;
    return (Date.now() - this.startTime) / 1000;
  };

  Stats.prototype.getWpm = function () {
    var secs = this.getElapsedSeconds();
    if (secs < 1) return 0;
    return Math.round((this.correctChars / 5) / (secs / 60));
  };

  Stats.prototype.getAccuracy = function () {
    if (this.totalKeystrokes === 0) return 100;
    return Math.round((this.correctChars / this.totalKeystrokes) * 100);
  };

  Stats.prototype.formatTime = function () {
    var secs = Math.floor(this.getElapsedSeconds());
    var m = Math.floor(secs / 60);
    var s = secs % 60;
    return m + ':' + String(s).padStart(2, '0');
  };

  Stats.prototype.starsFor = function (targetWpm, targetAcc) {
    var wpm = this.getWpm();
    var acc = this.getAccuracy();
    var stars = 0;
    if (acc >= (targetAcc || 90)) stars++;
    if (wpm >= (targetWpm || 20)) stars++;
    if (wpm >= (targetWpm || 20) * 1.3 && acc >= 95) stars++;
    return Math.min(3, Math.max(0, stars));
  };

  window.Stats = Stats;
})();
