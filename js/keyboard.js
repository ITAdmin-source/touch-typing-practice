/* =========================================================
   Virtual keyboard — Hebrew (SI 1452) + English (QWERTY)
   Each key has: k (output char), he/en (display), f (finger code), w (width units)
   Finger codes: lp lr lm li ri rm rr rp th
   ========================================================= */
(function () {
  'use strict';

  var FINGER_COLOR = {
    lp: 'var(--c-finger-pinky)',
    lr: 'var(--c-finger-ring)',
    lm: 'var(--c-finger-middle)',
    li: 'var(--c-finger-index)',
    ri: 'var(--c-finger-index-r)',
    rm: 'var(--c-finger-middle)',
    rr: 'var(--c-finger-ring)',
    rp: 'var(--c-finger-pinky)',
    th: 'var(--c-finger-thumb)'
  };

  // Hebrew layout (SI 1452). 'he' shows on key in HE mode, 'en' in EN mode.
  var LAYOUT_HE = [
    // number row
    [
      { he: '~',  en: '~',  k: '~',  f: 'lp' },
      { he: '1',  en: '1',  k: '1',  f: 'lp' },
      { he: '2',  en: '2',  k: '2',  f: 'lr' },
      { he: '3',  en: '3',  k: '3',  f: 'lm' },
      { he: '4',  en: '4',  k: '4',  f: 'li' },
      { he: '5',  en: '5',  k: '5',  f: 'li' },
      { he: '6',  en: '6',  k: '6',  f: 'li' },
      { he: '7',  en: '7',  k: '7',  f: 'ri' },
      { he: '8',  en: '8',  k: '8',  f: 'rm' },
      { he: '9',  en: '9',  k: '9',  f: 'rr' },
      { he: '0',  en: '0',  k: '0',  f: 'rp' },
      { he: '-',  en: '-',  k: '-',  f: 'rp' },
      { he: '=',  en: '=',  k: '=',  f: 'rp' },
      { he: '⌫',  en: '⌫',  k: 'Backspace', f: 'rp', w: 2, wide: true }
    ],
    // top row
    [
      { he: 'Tab',  en: 'Tab',  k: 'Tab', f: 'lp', w: 1.5, wide: true },
      { he: '/',  en: 'q',  k: '/',  k2: 'q',  f: 'lp' },
      { he: "'",  en: 'w',  k: "'",  k2: 'w',  f: 'lr' },
      { he: 'ק',  en: 'e',  k: 'ק',  k2: 'e',  f: 'lm' },
      { he: 'ר',  en: 'r',  k: 'ר',  k2: 'r',  f: 'li' },
      { he: 'א',  en: 't',  k: 'א',  k2: 't',  f: 'li' },
      { he: 'ט',  en: 'y',  k: 'ט',  k2: 'y',  f: 'ri' },
      { he: 'ו',  en: 'u',  k: 'ו',  k2: 'u',  f: 'ri' },
      { he: 'ן',  en: 'i',  k: 'ן',  k2: 'i',  f: 'rm' },
      { he: 'ם',  en: 'o',  k: 'ם',  k2: 'o',  f: 'rr' },
      { he: 'פ',  en: 'p',  k: 'פ',  k2: 'p',  f: 'rp' },
      { he: ']',  en: '[',  k: ']',  k2: '[',  f: 'rp' },
      { he: '[',  en: ']',  k: '[',  k2: ']',  f: 'rp' },
      { he: '\\', en: '\\', k: '\\', f: 'rp', w: 1.5, wide: true }
    ],
    // home row
    [
      { he: 'Caps',  en: 'Caps',  k: 'CapsLock', f: 'lp', w: 1.75, wide: true },
      { he: 'ש',  en: 'a',  k: 'ש',  k2: 'a',  f: 'lp', home: true },
      { he: 'ד',  en: 's',  k: 'ד',  k2: 's',  f: 'lr', home: true },
      { he: 'ג',  en: 'd',  k: 'ג',  k2: 'd',  f: 'lm', home: true },
      { he: 'כ',  en: 'f',  k: 'כ',  k2: 'f',  f: 'li', home: true, mark: true },
      { he: 'ע',  en: 'g',  k: 'ע',  k2: 'g',  f: 'li', home: true },
      { he: 'י',  en: 'h',  k: 'י',  k2: 'h',  f: 'ri', home: true },
      { he: 'ח',  en: 'j',  k: 'ח',  k2: 'j',  f: 'ri', home: true, mark: true },
      { he: 'ל',  en: 'k',  k: 'ל',  k2: 'k',  f: 'rm', home: true },
      { he: 'ך',  en: 'l',  k: 'ך',  k2: 'l',  f: 'rr', home: true },
      { he: 'ף',  en: ';',  k: 'ף',  k2: ';',  f: 'rp', home: true },
      { he: ',',  en: "'",  k: ',',  k2: "'",  f: 'rp' },
      { he: '⏎',  en: '⏎',  k: 'Enter', f: 'rp', w: 2.25, wide: true }
    ],
    // bottom row
    [
      { he: 'Shift', en: 'Shift', k: 'Shift', f: 'lp', w: 2.25, wide: true },
      { he: 'ז',  en: 'z',  k: 'ז',  k2: 'z',  f: 'lp' },
      { he: 'ס',  en: 'x',  k: 'ס',  k2: 'x',  f: 'lr' },
      { he: 'ב',  en: 'c',  k: 'ב',  k2: 'c',  f: 'lm' },
      { he: 'ה',  en: 'v',  k: 'ה',  k2: 'v',  f: 'li' },
      { he: 'נ',  en: 'b',  k: 'נ',  k2: 'b',  f: 'li' },
      { he: 'מ',  en: 'n',  k: 'מ',  k2: 'n',  f: 'ri' },
      { he: 'צ',  en: 'm',  k: 'צ',  k2: 'm',  f: 'ri' },
      { he: 'ת',  en: ',',  k: 'ת',  k2: ',',  f: 'rm' },
      { he: 'ץ',  en: '.',  k: 'ץ',  k2: '.',  f: 'rr' },
      { he: '.',  en: '/',  k: '.',  k2: '/',  f: 'rp' },
      { he: 'Shift', en: 'Shift', k: 'Shift', f: 'rp', w: 2.75, wide: true }
    ],
    // space row
    [
      { he: 'רווח', en: 'Space', k: ' ', f: 'th', w: 6.5, wide: true, space: true }
    ]
  ];

  // map: each output char → DOM key id
  // build once when rendered. Allows highlightKey(' ש') quickly.
  var keyIndex = {};

  function buildHTML(lang) {
    keyIndex = {};
    var rowsHtml = '';
    LAYOUT_HE.forEach(function (row, rIdx) {
      var keysHtml = '';
      row.forEach(function (key, kIdx) {
        var label = lang === 'he' ? key.he : key.en;
        var units = key.w || 1;
        var keyId = 'r' + rIdx + 'k' + kIdx;
        var classes = ['kb-key'];
        if (key.wide) classes.push('is-wide');
        if (key.space) classes.push('is-space');
        if (key.home) classes.push('is-home');
        if (key.mark) classes.push('is-mark');
        var fingerCol = FINGER_COLOR[key.f] || 'var(--c-finger-thumb)';
        // Width is calc-based so CSS can override --kb-unit at smaller viewports.
        keysHtml += '<div class="' + classes.join(' ') +
          '" data-key-id="' + keyId + '"' +
          ' style="--key-units:' + units + '; --kc:' + fingerCol + '"' +
          ' data-finger="' + key.f + '">' +
          escapeHtml(label) +
          (key.mark ? '<span class="key-bump" aria-hidden="true"></span>' : '') +
          '</div>';

        // Index by output char (lowercase + lower for symbols)
        var outChar = lang === 'he' ? key.k : (key.k2 || key.k);
        if (outChar) {
          keyIndex[outChar] = keyId;
          if (outChar.length === 1) keyIndex[outChar.toLowerCase()] = keyId;
        }
      });
      rowsHtml += '<div class="kb-row">' + keysHtml + '</div>';
    });
    return rowsHtml;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function clearAll(root) {
    if (!root) return;
    var keys = root.querySelectorAll('.kb-key');
    for (var i = 0; i < keys.length; i++) {
      keys[i].classList.remove('is-target', 'is-pressed', 'is-correct', 'is-wrong');
    }
  }

  function highlightTarget(root, char) {
    if (!root) return;
    var keys = root.querySelectorAll('.kb-key.is-target');
    for (var i = 0; i < keys.length; i++) keys[i].classList.remove('is-target');
    if (!char) return;
    var id = keyIndex[char] || (typeof char === 'string' ? keyIndex[char.toLowerCase()] : null);
    if (!id) return;
    var el = root.querySelector('[data-key-id="' + id + '"]');
    if (el) el.classList.add('is-target');
  }

  function flashKey(root, char, ok) {
    if (!root) return;
    var id = keyIndex[char] || (typeof char === 'string' ? keyIndex[char.toLowerCase()] : null);
    if (!id) return;
    var el = root.querySelector('[data-key-id="' + id + '"]');
    if (!el) return;
    var cls = ok ? 'is-correct' : 'is-wrong';
    el.classList.add(cls, 'is-pressed');
    setTimeout(function () {
      el.classList.remove(cls, 'is-pressed');
    }, 260);
  }

  // Public API
  window.Keyboard = {
    render: function (root, lang) {
      if (!root) return;
      root.innerHTML = buildHTML(lang || 'he');
    },
    highlightTarget: highlightTarget,
    flashKey: flashKey,
    clearAll: clearAll,
    fingerColor: function (f) { return FINGER_COLOR[f] || 'var(--c-finger-thumb)'; }
  };
})();
