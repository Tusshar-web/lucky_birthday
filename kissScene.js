/*!
 * kissScene.js — "The Kiss" (Klimt, 1908) as a golden, particle-built ASCII animation.
 * Canvas + requestAnimationFrame. Self-contained, no dependencies.
 *
 * Usage:
 *   KissScene.init({ element: '#kiss-scene', audioSrc: 'assets/kiss-scene-audio.mp3' });
 *
 * The scene starts (and its audio starts) when it scrolls into view and stops
 * (canvas loop + audio) when it scrolls away. See the API at the bottom.
 */
(function (global) {
  'use strict';

  /* ---------- Configurable Romantic Messages (displayed on right) ---------- */
  var KISS_MESSAGES = [
    {
      text: 'If I could choose one beautiful thing to look at forever, it would be you.',
      holdSeconds: 4.5
    },
    {
      text: 'You make ordinary moments feel like something worth remembering.',
      holdSeconds: 4.2
    },
    {
      text: 'I hope you never forget how special you are, even on the days you don\u2019t feel it.',
      holdSeconds: 4.8
    },
    {
      text: 'The world is a little more beautiful simply because you\u2019re in it.',
      holdSeconds: 4.3
    },
    {
      text: 'You deserve all the happiness you quietly wish for.',
      holdSeconds: 4.2
    },
    {
      text: 'And if I had to make one wish tonight, it would be to see you smile like this, always.',
      holdSeconds: 4.8
    },
    {
      text: 'Happy 20th Birthday, to my favourite person\n\nKeep shining, keep smiling, and never stop being you. \u2661',
      isFinal: true
    }
  ];

  var DEFAULTS = {
    element: null,                         // element or selector; created + appended to <body> if missing
    audioSrc: 'assets/kiss-scene-audio.mp3',
    volume: 0.9,
    loopAudio: true,                       // the scene holds its final frame, so the track loops
    autoObserve: true,                     // start/stop automatically via IntersectionObserver
    enterThreshold: 0.55,                  // visible ratio needed to start
    exitThreshold: 0.2,                    // visible ratio below which it stops
    messages: KISS_MESSAGES,               // configurable array of romantic messages
    onEnter: null,
    onExit: null
  };

  /* ---------- Timeline (seconds), mirrors the reference progression ---------- */
  var TL = {
    flakes: [0.0, 3.4],   // gold leaf lands flake by flake
    meadow: [2.6, 6.4],   // flowers & grass grow up
    aura:   [6.0, 9.0],   // golden bell silhouette pours down
    robe:   [8.8, 12.2],  // black / grey / white blocks
    dress:  [12.0, 15.4], // rings and flowers
    lovers: [15.2, 19.2], // faces, hair, crown
    finish: [19.0, 23.6]  // hem, vines
  };
  var FINAL_T = 24;

  /* ---------- helpers ---------- */
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function hash(x, y, s) {
    var h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul((s || 0) | 0, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function pick(arr, r) { return arr[Math.min(arr.length - 1, Math.floor(r * arr.length))]; }
  function ell(u, v, cu, cv, ru, rv) { var a = (u - cu) / ru, b = (v - cv) / rv; return Math.sqrt(a * a + b * b); }
  function inR(u, v, r) { return u >= r[0] && u < r[2] && v >= r[1] && v < r[3]; }

  var rgbCache = {};
  function rgb(hex) {
    var c = rgbCache[hex];
    if (!c) { c = rgbCache[hex] = [parseInt(hex.substr(1, 2), 16), parseInt(hex.substr(3, 2), 16), parseInt(hex.substr(5, 2), 16)]; }
    return c;
  }
  function mix(hex, to, f) {
    var a = rgb(hex), b = rgb(to);
    return 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * f) + ',' + Math.round(a[1] + (b[1] - a[1]) * f) + ',' + Math.round(a[2] + (b[2] - a[2]) * f) + ')';
  }

  /* ---------- glyph sprite cache (fast per-character drawing) ---------- */
  var LIGHT = '#fff7cf', LVLMIX = [0, 0.35, 0.65, 0.92];
  function Sprites() { this.map = new Map(); this.w = 8; this.h = 10; this.fs = 10; }
  Sprites.prototype.reset = function (w, h) { this.map.clear(); this.w = w; this.h = h; this.fs = Math.round(h * 0.94); };
  Sprites.prototype.get = function (ch, col, lvl) {
    var key = ch + col + lvl, s = this.map.get(key);
    if (s) return s;
    s = document.createElement('canvas'); s.width = this.w; s.height = this.h;
    var g = s.getContext('2d');
    g.font = '700 ' + this.fs + 'px "Courier New", Courier, monospace';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = lvl ? mix(col, LIGHT, LVLMIX[lvl]) : col;
    g.fillText(ch, this.w / 2, this.h / 2 + this.fs * 0.06);
    this.map.set(key, s);
    return s;
  };

  /* ---------- painting geometry (normalised: u across, v down) ---------- */
  function inMask(u, v) {
    if (u < 0 || u >= 1 || v < 0 || v >= 1) return false;
    var top = u < 0.4 ? 0.12 - 0.10 * smooth(0, 0.4, u) : (u < 0.66 ? 0.02 : 0.02 + 0.10 * smooth(0.66, 0.78, u));
    if (v < top) return false;
    var R = v < 0.45 ? 0.76 : 0.76 + 0.2 * Math.pow((v - 0.45) / 0.55, 1.1);
    return u < R;
  }

  // robe blocks: [u0, v0, u1, v1]
  var BLACK = [[.04,.13,.09,.23],[.21,.395,.275,.495],[.09,.605,.16,.76],[.01,.66,.05,.745],[.16,.533,.21,.567],
               [.21,.605,.24,.71],[.36,.87,.39,.917],[.075,.27,.095,.32],[.325,.33,.34,.44],[.28,.80,.31,.84]];
  var GREY  = [[.14,.16,.19,.26],[.31,.49,.36,.63],[0,.38,.06,.41],[0,.47,.06,.58],[.02,.82,.11,.89],
               [.34,.70,.375,.745],[.19,.77,.225,.83],[.09,.80,.135,.87],[.14,.30,.17,.36]];
  var WHITE = [[.26,.12,.30,.22],[.255,.29,.30,.335],[.27,.62,.30,.68]];
  var GREYC = ['#8f949a', '#b9bdc2', '#a3a8ad'];
  var GOLDS = ['#f7c948', '#e9b824', '#d9a81c', '#ffd966', '#c99a17', '#f2bf3a', '#b8860b', '#ffcf40'];
  var GREENS = ['#1f8f48', '#2fb560', '#3fcf6e', '#16743a'];
  var FLORA = ['#a56bff', '#ff6fb5', '#4aa3ff', '#ffd21f', '#ffffff', '#ff4a3a', '#c48bf0'];
  var CROWN = ['#ff4a2a', '#ff7a2a', '#3b6cff', '#ffffff', '#ffd21f', '#e0382a'];
  var SKIN = ['#f4d6c8', '#e8b4a0', '#ffffff', '#f9e4d8', '#d9a08c'];
  var SCRAMBLE = '.:;+*#%@&=o0';

  /* =====================================================================
   *  Scene
   * ===================================================================== */
  function Scene(opts) {
    this.o = Object.assign({}, DEFAULTS, opts || {});
    this.root = typeof this.o.element === 'string' ? document.querySelector(this.o.element) : this.o.element;
    this.ownsRoot = false;
    if (!this.root) {
      this.root = document.createElement('section');
      this.root.id = 'kiss-scene';
      document.body.appendChild(this.root);
      this.ownsRoot = true;
    }
    this.reduced = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    this.sparkles = []; this.sparkT = 0;
    this.active = false; this.running = false; this.raf = 0; this.t0 = 0; this.last = 0;
    this.muted = false;
    try { this.muted = global.localStorage.getItem('kissSceneMuted') === '1'; } catch (e) {}
    this.audioWanted = false; this.audioPlaying = false; this.gestureFns = null;
    this.sprites = new Sprites();
    this.frameAvg = 16; this.low = false; this.frameN = 0;
    this._buildDom();
    this._bind();
    this._resize();
    if (this.o.autoObserve) this._observe();
  }

  var P = Scene.prototype;

  /* ---------- DOM ---------- */
  P._buildDom = function () {
    var r = this.root;
    r.classList.add('kiss-scene');
    r.setAttribute('role', 'img');
    r.setAttribute('aria-label', 'Animated golden ASCII recreation of Gustav Klimt\u2019s The Kiss');
    this.stage = document.createElement('div'); this.stage.className = 'kiss-scene__stage';
    this.canvas = document.createElement('canvas'); this.canvas.className = 'kiss-scene__canvas';
    this.stage.appendChild(this.canvas);
    var vig = document.createElement('div'); vig.className = 'kiss-scene__vignette';
    this.stage.appendChild(vig);
    r.appendChild(this.stage);

    // Right-side (desktop) / bottom (mobile) romantic message panel
    this.msgPanel = document.createElement('aside');
    this.msgPanel.className = 'kiss-scene__messages';
    this.msgPanel.setAttribute('aria-live', 'polite');
    this.msgPanel.innerHTML =
      '<div class="kiss-msg-motes" aria-hidden="true">' +
        '<span class="kiss-msg-mote kiss-msg-mote--1"></span>' +
        '<span class="kiss-msg-mote kiss-msg-mote--2"></span>' +
        '<span class="kiss-msg-mote kiss-msg-mote--3"></span>' +
        '<span class="kiss-msg-mote kiss-msg-mote--4"></span>' +
      '</div>' +
      '<div class="kiss-msg-ornament" aria-hidden="true">' +
        '<span class="kiss-msg-line"></span>' +
        '<span class="kiss-msg-heart">\u2661</span>' +
        '<span class="kiss-msg-line"></span>' +
      '</div>' +
      '<div class="kiss-msg-stage"><p class="kiss-msg-text"></p></div>' +
      '<div class="kiss-msg-ornament" aria-hidden="true">' +
        '<span class="kiss-msg-line"></span>' +
        '<span class="kiss-msg-heart">\u2661</span>' +
        '<span class="kiss-msg-line"></span>' +
      '</div>';
    this.msgTextEl = this.msgPanel.querySelector('.kiss-msg-text');
    this._msgTimeline = null;
    this._msgTimers = [];
    r.appendChild(this.msgPanel);

    this.hint = document.createElement('div'); this.hint.className = 'kiss-scene__hint';
    this.hint.textContent = 'Tap anywhere for sound';
    r.appendChild(this.hint);

    this.btn = document.createElement('button');
    this.btn.type = 'button'; this.btn.className = 'kiss-scene__sound';
    this.btn.innerHTML =
      '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none"/>' +
      '<path class="kiss-scene__waves" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>' +
      '<path class="kiss-scene__x" d="M17 9l5 6M22 9l-5 6"/></svg>';
    r.appendChild(this.btn);
    this._syncBtn();
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.bcan = document.createElement('canvas'); this.bctx = this.bcan.getContext('2d');
    this.b2can = document.createElement('canvas'); this.b2ctx = this.b2can.getContext('2d');
    this.bgcan = document.createElement('canvas'); this.bgctx = this.bgcan.getContext('2d', { alpha: false });
    this._makeGlowSprites();
  };

  P._syncBtn = function () {
    this.btn.setAttribute('aria-pressed', this.muted ? 'true' : 'false');
    this.btn.setAttribute('aria-label', this.muted ? 'Unmute sound' : 'Mute sound');
    this.root.classList.toggle('is-muted', this.muted);
  };

  P._makeGlowSprites = function () {
    var g, c = document.createElement('canvas'); c.width = c.height = 64; g = c.getContext('2d');
    var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,250,215,1)'); gr.addColorStop(0.25, 'rgba(255,214,102,.65)');
    gr.addColorStop(1, 'rgba(255,190,60,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    this.glow = c;
    var s = document.createElement('canvas'); s.width = s.height = 96; g = s.getContext('2d');
    g.drawImage(c, 16, 16, 64, 64);
    g.strokeStyle = 'rgba(255,248,220,.95)'; g.lineCap = 'round';
    g.lineWidth = 2.2; g.beginPath(); g.moveTo(48, 4); g.lineTo(48, 92); g.stroke();
    g.beginPath(); g.moveTo(4, 48); g.lineTo(92, 48); g.stroke();
    g.lineWidth = 1.2; g.beginPath(); g.moveTo(24, 24); g.lineTo(72, 72); g.moveTo(72, 24); g.lineTo(24, 72); g.stroke();
    this.star = s;
  };

  /* ---------- events / observers ---------- */
  P._bind = function () {
    var self = this;
    this._onBtn = function (e) {
      e.stopPropagation();
      self.setMuted(!self.muted);
      if (self.active && self.audioWanted && !self.audioPlaying) self._tryPlay();
    };
    this.btn.addEventListener('click', this._onBtn);
    this._onVis = function () {
      if (document.hidden) { self._pauseLoop(); if (self.audioPlaying) { var a = self._audio(); a.pause(); self.audioPlaying = false; } }
      else if (self.active) { self._startLoop(true); if (self.audioWanted) self._tryPlay(); }
    };
    document.addEventListener('visibilitychange', this._onVis);
    var timer = 0;
    this._rs = function () { clearTimeout(timer); timer = setTimeout(function () { self._resize(); }, 120); };
    if (global.ResizeObserver) { this.ro = new ResizeObserver(this._rs); this.ro.observe(this.root); }
    else global.addEventListener('resize', this._rs);
  };

  P._observe = function () {
    var self = this;
    if (!('IntersectionObserver' in global)) { this.enter(); return; }
    this.io = new IntersectionObserver(function (entries) {
      var e = entries[entries.length - 1], r = e.intersectionRatio;
      if (!self.active && r >= self.o.enterThreshold) self.enter();
      else if (self.active && r < self.o.exitThreshold) self.exit();
    }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.55, 0.7, 0.85, 1] });
    this.io.observe(this.root);
  };

  /* ---------- lifecycle ---------- */
  P._stopMessages = function () {
    if (this._msgTimeline) {
      this._msgTimeline.kill();
      this._msgTimeline = null;
    }
    if (this._msgTimers && this._msgTimers.length) {
      this._msgTimers.forEach(function (id) { clearTimeout(id); });
      this._msgTimers = [];
    }
    if (global.gsap && this.msgTextEl) {
      global.gsap.killTweensOf(this.msgTextEl);
    }
    if (this.msgTextEl) {
      this.msgTextEl.style.opacity = '0';
      this.msgTextEl.style.transform = '';
      this.msgTextEl.classList.remove('is-final');
      this.msgTextEl.textContent = '';
    }
  };

  P._startMessages = function () {
    this._stopMessages();
    var list = Array.isArray(this.o.messages) && this.o.messages.length ? this.o.messages : KISS_MESSAGES;
    var el = this.msgTextEl;
    if (!el || !list.length) return;

    if (this.reduced) {
      var finalItem = list[list.length - 1];
      el.textContent = finalItem.text;
      if (finalItem.isFinal) el.classList.add('is-final');
      el.style.opacity = '1';
      return;
    }

    if (global.gsap) {
      var tl = global.gsap.timeline({ delay: 3.1 });
      list.forEach(function (item, idx) {
        var isLast = !!item.isFinal || idx === list.length - 1;
        tl.call(function () {
          el.textContent = item.text;
          el.classList.toggle('is-final', isLast);
        })
          .fromTo(
            el,
            { opacity: 0, y: 14 },
            { opacity: 1, y: 0, duration: isLast ? 1.3 : 1.05, ease: 'power2.out' }
          );

        if (!isLast) {
          tl.to(el, {
            opacity: 0,
            y: -10,
            duration: 0.85,
            ease: 'power2.inOut'
          }, '+=' + (item.holdSeconds || 4.4));
        }
      });
      this._msgTimeline = tl;
      return;
    }

    // Native fallback if GSAP is not present (e.g., standalone demo)
    var self = this;
    var cursorMs = 3100;
    list.forEach(function (item, idx) {
      var isLast = !!item.isFinal || idx === list.length - 1;
      self._msgTimers.push(setTimeout(function () {
        if (!self.active) return;
        el.textContent = item.text;
        el.classList.toggle('is-final', isLast);
        el.style.transition = 'opacity 1s ease, transform 1s ease';
        el.style.opacity = '1';
        el.style.transform = 'translateY(0)';
      }, cursorMs));

      if (!isLast) {
        var holdMs = (item.holdSeconds || 4.4) * 1000;
        self._msgTimers.push(setTimeout(function () {
          if (!self.active) return;
          el.style.opacity = '0';
          el.style.transform = 'translateY(-10px)';
        }, cursorMs + 1000 + holdMs));
        cursorMs += 1000 + holdMs + 900;
      }
    });
  };

  P.enter = function () {
    if (this.active) return;
    this.active = true;
    clearTimeout(this._stopTimer);
    this.root.classList.add('is-active');
    this.t0 = performance.now() - (this.reduced ? FINAL_T * 1000 : 0);
    this.sparkles = []; this.sparkT = 0;
    this._startLoop(false);
    this._startAudio();
    this._startMessages();
    if (this.o.onEnter) this.o.onEnter(this);
  };

  P.exit = function () {
    if (!this.active) return;
    this.active = false;
    this.root.classList.remove('is-active');
    this._stopAudio();
    this._stopMessages();
    var self = this;
    clearTimeout(this._stopTimer);
    this._stopTimer = setTimeout(function () { if (!self.active) self._pauseLoop(); }, 1400); // let the fade-out finish
    if (this.o.onExit) this.o.onExit(this);
  };

  P.destroy = function () {
    this.active = false;
    clearTimeout(this._stopTimer);
    this._pauseLoop();
    this._stopAudio(true);
    this._stopMessages();
    if (this.io) this.io.disconnect();
    if (this.ro) this.ro.disconnect(); else global.removeEventListener('resize', this._rs);
    document.removeEventListener('visibilitychange', this._onVis);
    this.btn.removeEventListener('click', this._onBtn);
    this.stage.remove(); if (this.msgPanel) this.msgPanel.remove(); this.hint.remove(); this.btn.remove();
    this.root.classList.remove('kiss-scene', 'is-active', 'is-muted');
    if (this.ownsRoot) this.root.remove();
    this.sprites.map.clear();
    if (Scene.instance === this) Scene.instance = null;
  };

  P._startLoop = function (keepClock) {
    if (this.running) return;
    this.running = true;
    var self = this, now = performance.now();
    if (keepClock && this._pausedAt) this.t0 += now - this._pausedAt;
    this.last = now;
    var loop = function (ts) {
      if (!self.running) return;
      self.raf = requestAnimationFrame(loop);
      self._frame(ts);
    };
    this.raf = requestAnimationFrame(loop);
  };
  P._pauseLoop = function () {
    if (!this.running) return;
    this.running = false; cancelAnimationFrame(this.raf); this._pausedAt = performance.now();
  };
  P._time = function () { return (performance.now() - this.t0) / 1000; };

  /* =====================================================================
   *  Audio — one shared <audio>, started on enter, stopped on exit
   * ===================================================================== */
  P._audio = function () {
    var a = global.__kissSceneAudio;                     // singleton: never two copies
    if (!a) {
      a = new Audio(); a.preload = 'auto'; a.setAttribute('playsinline', '');
      global.__kissSceneAudio = a;
    }
    if (a.getAttribute('data-src') !== this.o.audioSrc) { a.src = this.o.audioSrc; a.setAttribute('data-src', this.o.audioSrc); }
    a.loop = !!this.o.loopAudio;
    return a;
  };
  P._fade = function (a, to, ms, done) {
    clearInterval(a.__kf);
    var from = a.volume, t0 = performance.now();
    a.__kf = setInterval(function () {
      var k = clamp((performance.now() - t0) / ms, 0, 1);
      try { a.volume = clamp(from + (to - from) * k, 0, 1); } catch (e) {}
      if (k >= 1) { clearInterval(a.__kf); if (done) done(); }
    }, 30);
  };
  P._startAudio = function () {
    var a = this._audio();
    this.audioWanted = true; this.audioPlaying = false;
    clearInterval(a.__kf);
    a.muted = this.muted;
    try { a.volume = 0; a.currentTime = 0; } catch (e) {}
    this.hint.classList.remove('is-visible');
    this._tryPlay();
  };
  P._tryPlay = function () {
    var self = this, a = this._audio();
    if (!this.audioWanted) return;
    a.muted = this.muted;
    var p;
    try { p = a.play(); } catch (e) { p = null; }
    var ok = function () {
      if (!self.audioWanted) { a.pause(); return; }
      self.audioPlaying = true; self._disarmGesture(); self.hint.classList.remove('is-visible');
      // keep the soundtrack aligned with the animation clock (matters after a delayed unlock)
      var st = self._time(), d = a.duration;
      var want = isFinite(d) && d > 0 ? st % d : st;
      if (st > 0.4 && Math.abs(a.currentTime - want) > 0.3) { try { a.currentTime = want; } catch (e) {} }
      self._fade(a, self.o.volume, 900);
    };
    var blocked = function () {
      self.audioPlaying = false;
      if (self.audioWanted && !self.muted) { self._armGesture(); self.hint.classList.add('is-visible'); }
    };
    if (p && p.then) p.then(ok, blocked); else ok();
  };
  P._armGesture = function () {
    if (this.gestureFns) return;
    var self = this, evs = ['pointerdown', 'touchend', 'click', 'keydown'];
    var fn = function () { if (self.active && self.audioWanted) self._tryPlay(); };
    this.gestureFns = { evs: evs, fn: fn };
    evs.forEach(function (e) { document.addEventListener(e, fn, { capture: true, passive: true }); });
  };
  P._disarmGesture = function () {
    if (!this.gestureFns) return;
    var g = this.gestureFns;
    g.evs.forEach(function (e) { document.removeEventListener(e, g.fn, { capture: true }); });
    this.gestureFns = null;
  };
  P._stopAudio = function (immediate) {
    this.audioWanted = false; this.audioPlaying = false;
    this._disarmGesture();
    this.hint.classList.remove('is-visible');
    var a = global.__kissSceneAudio;
    if (!a) return;
    var kill = function () { a.pause(); try { a.currentTime = 0; } catch (e) {} };
    if (immediate) { clearInterval(a.__kf); kill(); } else this._fade(a, 0, 700, kill);
  };
  P.setMuted = function (m) {
    this.muted = !!m;
    var a = global.__kissSceneAudio; if (a) a.muted = this.muted;
    try { global.localStorage.setItem('kissSceneMuted', this.muted ? '1' : '0'); } catch (e) {}
    this._syncBtn();
    if (!this.muted && this.active && this.audioWanted && !this.audioPlaying) this._tryPlay();
    if (this.muted) this.hint.classList.remove('is-visible');
  };

  /* =====================================================================
   *  Layout + data build
   * ===================================================================== */
  P._resize = function () {
    var W = this.root.clientWidth || global.innerWidth, H = this.root.clientHeight || global.innerHeight;
    if (!W || !H) return;
    var small = W < 700;
    var dpr = Math.min(global.devicePixelRatio || 1, small ? 1.75 : 2) * (this.low ? 0.75 : 1);
    var Wp = Math.round(W * dpr), Hp = Math.round(H * dpr);
    this.W = W; this.H = H; this.dpr = dpr; this.Wp = Wp; this.Hp = Hp; this.small = small;
    this.canvas.width = Wp; this.canvas.height = Hp;

    var artH = small ? Hp * 0.68 : Hp * 0.88;
    var artW = small ? Math.min(Wp * 0.88, artH * 0.66) : Math.min(Wp * 0.56, artH * 0.66);
    var cwp = clamp(Math.round(artW / 62), Math.round(5.5 * dpr), Math.round(12 * dpr));
    var chp = Math.round(cwp * 1.2);
    this.cwp = cwp; this.chp = chp;
    this.cols = Math.ceil(Wp / cwp); this.rows = Math.ceil(Hp / chp);
    this.aw = Math.min(this.cols - 2, Math.round(artW / cwp));
    this.ah = Math.min(this.rows - 1, Math.round(artH / chp));
    if (small) {
      this.ax0 = Math.round((this.cols - this.aw * 0.98) / 2 - 0.5);
      this.ay0 = Math.max(1, Math.round(this.rows * 0.72) - this.ah);
    } else {
      var leftCols = Math.round(this.cols * 0.62);
      this.ax0 = Math.max(1, Math.round((leftCols - this.aw * 0.98) / 2));
      this.ay0 = this.rows - this.ah;
    }
    this.sprites.reset(cwp, chp);

    this.bcan.width = Math.ceil(Wp / 4); this.bcan.height = Math.ceil(Hp / 4);
    this.b2can.width = Math.ceil(Wp / 12); this.b2can.height = Math.ceil(Hp / 12);

    this._buildArt();
    this._buildMeadow();
    this._buildBg();
    this._buildParticles();
    this.bgDirty = true; this.bgFrame = 0;
    if (!this.running) this._drawOnce();
  };

  P._drawOnce = function () { if (this.cells) this._render(this.active ? this._time() : 0); };

  /* ---- the painting ---- */
  P._buildArt = function () {
    var aw = this.aw, ah = this.ah, ax0 = this.ax0, ay0 = this.ay0, cells = [], set = new Set(), i, j;
    for (j = 0; j < ah; j++) for (i = 0; i < aw; i++) {
      var u = (i + 0.5) / aw, v = (j + 0.5) / ah;
      if (!inMask(u, v)) continue;
      cells.push({ i: i, j: j, x: ax0 + i, y: ay0 + j, u: u, v: v, r: hash(i, j, 1), ph: hash(i, j, 9) * 6.283, id: cells.length, L: [null, null, null, null, null] });
      set.add(j * aw + i);
    }
    var has = function (a, b) { return set.has(b * aw + a); };
    var T = TL, cwpx = this.cwp, chpx = this.chp;
    var spacing = Math.max(5.2, aw / 9.2) * cwpx;               // dress ring lattice (device px)
    var edgeCells = [];

    cells.forEach(function (c) {
      var u = c.u, v = c.v, r = c.r, i = c.i, j = c.j, k;

      /* L0 — golden bell, pours down from the top */
      var z = hash((i / 3) | 0, (j / 2) | 0, 2);
      var ch = z < .30 ? 'o' : z < .55 ? '@' : z < .70 ? '~' : z < .82 ? '=' : z < .92 ? '0' : '%';
      c.L[0] = { ch: ch, col: pick(GOLDS, hash(i, j, 3)), t: T.aura[0] + (v * 0.78 + r * 0.22) * (T.aura[1] - T.aura[0]) };

      /* L1 — robe blocks, thin outline */
      var tr = T.robe[0] + r * (T.robe[1] - T.robe[0]), l1 = null;
      for (k = 0; k < BLACK.length; k++) if (inR(u, v, BLACK[k])) l1 = { ch: null, bg: '#0b0804', t: tr };
      if (!l1) for (k = 0; k < GREY.length; k++) if (inR(u, v, GREY[k])) l1 = { ch: (i & 1) ? '=' : '#', col: pick(GREYC, hash(i, j, 4)), t: tr };
      if (!l1) for (k = 0; k < WHITE.length; k++) if (inR(u, v, WHITE[k])) l1 = { ch: '=', col: '#f4f4ee', t: tr };
      if (!l1 && u < 0.5 && v > 0.3 && hash(i, j, 5) < 0.012) l1 = { ch: 'o', col: pick(['#d0382a', '#2d5bd6', '#ffffff'], hash(i, j, 6)), t: tr };
      var eL = !has(i - 1, j) || !has(i + 1, j), eT = !has(i, j - 1);
      if (!l1 && (eL || eT)) {
        l1 = { ch: eL ? '|' : '=', col: '#fff4c2', t: T.robe[0] + 0.3 + c.v * 2.4 };
        edgeCells.push(c);
      }
      c.L[1] = l1;

      /* L2 — the woman's gown: rings and flowers */
      var l2 = null, tD = T.dress[0] + clamp(ell(u, v, .7, .6, .6, .6) * 0.8 + r * 0.25, 0, 1) * (T.dress[1] - T.dress[0]);
      var db = 0.53 - 0.05 * (v - 0.3);
      if (v > 0.28 && u > db) {
        var px = i * cwpx, py = j * chpx, rowH = spacing * 0.62, ry = Math.floor(py / rowH), off = (ry & 1) ? spacing / 2 : 0;
        var cx = (Math.floor((px + off) / spacing) + 0.5) * spacing - off, cy = (ry + 0.5) * rowH;
        var d = Math.sqrt((px - cx) * (px - cx) + ((py - cy) * 1.3) * ((py - cy) * 1.3)) / spacing;
        if (d < 0.15) l2 = { ch: '0', col: '#fffaf0', t: tD };
        else if (d < 0.27) l2 = { ch: r < .5 ? 'O' : '0', col: pick(['#f1e2c0', '#d8c79a', '#efe0bd'], hash(i, j, 7)), t: tD };
        else if (d < 0.35) l2 = { ch: '0', col: '#8a6522', t: tD };
        else l2 = { ch: r < .08 ? '@' : 'o', col: pick(['#b8891a', '#d9a81c', '#9a6f12'], hash(i, j, 8)), t: tD };
        if (hash(i, j, 10) < 0.03) l2 = { ch: '*', col: pick(FLORA, hash(i, j, 11)), t: tD };
      }
      // colour patches along the embrace
      var tp = tD + 0.2;
      if (inR(u, v, [.42, .29, .50, .35])) l2 = { ch: r < .5 ? '%' : '#', col: r < .3 ? '#ff5a3c' : '#e0382a', t: tp };
      if (inR(u, v, [.42, .90, .49, .955])) l2 = { ch: '%', col: '#e0382a', t: tp };
      var dp = Math.min(ell(u, v, .46, .455, .055, .038), ell(u, v, .46, .68, .055, .038));
      if (dp < 1) l2 = { ch: dp < .3 ? '@' : '*', col: dp < .3 ? '#ffffff' : pick(['#9a5fd0', '#c48bf0', '#b074e8'], r), t: tp };
      var db1 = Math.min(ell(u, v, .41, .58, .036, .03), ell(u, v, .41, .79, .046, .036));
      if (db1 < 1) l2 = { ch: r < .5 ? '#' : '%', col: pick(['#2d5bd6', '#3b72ff', '#1e45b8'], r), t: tp };
      c.L[2] = l2;

      /* L3 — the lovers: hair, wreath, faces, crown */
      var tL = T.lovers[0] + clamp(ell(u, v, .5, .2, .5, .5) * 0.9 + r * 0.25, 0, 1) * (T.lovers[1] - T.lovers[0]), l3 = null;
      if (ell(u, v, .48, .085, .165, .115) < 1) {
        l3 = { ch: r < .16 ? pick(['@', '%', '&'], hash(i, j, 12)) : null, col: pick(GREENS, hash(i, j, 13)), bg: '#070503', t: tL };
      } else if (ell(u, v, .70, .175, .075, .115) < 1) {
        l3 = { ch: pick(['*', '#', '%', '@', '*'], hash(i, j, 14)), col: pick(CROWN, hash(i, j, 15)), t: tL };
      } else if (ell(u, v, .50, .20, .18, .07) < 1 || ell(u, v, .44, .27, .10, .055) < 1) {
        l3 = { ch: pick(['%', '&', '%', '.', ':', ')', '&'], hash(i, j, 16)), col: pick(SKIN, hash(i, j, 17)), t: tL };
        if (u > .43 && u < .52 && v > .215 && v < .24) l3 = { ch: '%', col: '#d9473a', t: tL };
      } else if (ell(u, v, .48, .37, .08, .05) < 1 && r < .55) {
        l3 = { ch: r < .27 ? ')' : '(', col: pick(SKIN, hash(i, j, 18)), t: tL };
      }
      c.L[3] = l3;

      /* L4 — hem, vines, final glints */
      var tF = T.finish[0] + (1 - v) * 0.7 * (T.finish[1] - T.finish[0]) + r * 0.6, l4 = null;
      if (u > .68 && v > .84) {
        if (v > .93 && hash(i, 0, 19) < .55 && v > 1 - 0.12 * hash(i, 0, 20) - 0.03) l4 = { ch: r < .5 ? '|' : '/', col: pick(['#b6e04a', '#7bc74a', '#e8e06a'], hash(i, j, 21)), t: tF };
        else if (v < .93) l4 = { ch: (((i + (j & 1) * 2) & 3) < 2) ? '(' : ')', col: '#fff0a0', t: tF };
      }
      if (u > .5 && u < .58 && v > .95) l4 = { ch: '|', col: '#f2e08a', t: tF };
      if (u > .15 && u < .3 && v < .06 && c.j < 3) l4 = { ch: '|', col: '#fff4c2', t: tF };
      c.L[4] = l4;
    });

    this.cells = cells; this.cellSet = set;

    // contour order (for particles that run along the painting's edge)
    this.edge = edgeCells.map(function (c) { return { c: c, a: Math.atan2(c.v - .55, (c.u - .48) * 1.4) }; })
      .sort(function (a, b) { return a.a - b.a; }).map(function (e) { return e.c; });
  };

  /* ---- the flower bed ---- */
  P._buildMeadow = function () {
    var cols = this.cols, rows = this.rows, aw = this.aw, ax0 = this.ax0, ay0 = this.ay0, set = this.cellSet, m = [], x, d;
    for (x = 0; x < cols; x++) {
      var n = Math.sin(x * 0.13) * 0.5 + Math.sin(x * 0.37 + 1) * 0.3 + hash(x, 0, 30) * 0.4;
      var hm = Math.max(5, Math.round(rows * 0.135 + n * rows * 0.04));
      for (d = 0; d < hm; d++) {
        var y = rows - 1 - d, ai = x - ax0, aj = y - ay0;
        var inArt = ai >= 0 && ai < aw && set.has(aj * aw + ai);
        if (inArt && (y < rows - 3 || hash(x, y, 31) < 0.45)) continue;
        var r = hash(x, y, 32), fr = d / hm, kind = 0, col, ch = '|';
        if (r < 0.13 * (0.55 + fr)) { kind = 1; ch = pick(['*', '@', 'o', 'O', '+'], hash(x, y, 33)); col = pick(FLORA, hash(x, y, 34)); }
        else if (r < 0.16) { kind = 2; ch = 'o'; col = pick(['#ffffff', '#ffe36a', '#8affc1'], hash(x, y, 35)); }
        else col = pick(['#2f9a45', '#3fcf6e', '#5cd65c', '#9be564', '#1f8f48', '#2fb560'], hash(x, y, 36));
        m.push({ x: x, y: y, kind: kind, ch: ch, col: col, ph: hash(x, y, 37) * 6.28,
                 t: TL.meadow[0] + (fr * 0.85 + hash(x, y, 38) * 0.15) * (TL.meadow[1] - TL.meadow[0]) });
      }
    }
    this.meadow = m;
  };

  /* ---- gold-mosaic background ---- */
  P._buildBg = function () {
    var cols = this.cols + 4, rows = this.rows + 4, cwp = this.cwp, chp = this.chp, i, j;
    this.bgCols = cols; this.bgRows = rows;
    this.bgcan.width = cols * cwp; this.bgcan.height = rows * chp;
    var bs = Math.max(6, Math.round(cols / (this.small ? 7 : 12))), bsy = Math.max(5, Math.round(bs * cwp / chp));
    var DENS = [0.18, 0.34, 0.52, 0.74, 0.92];
    var blocks = {}, groups = [], g;
    for (g = 0; g < 10; g++) groups.push([]);
    for (j = 0; j < rows; j++) for (i = 0; i < cols; i++) {
      var bx = (i / bs) | 0, by = (j / bsy) | 0, key = bx + ',' + by, b = blocks[key];
      if (!b) {
        var lv = hash(bx, by, 40), mg = hash(bx >> 1, by >> 1, 41) < 0.35 ? hash(bx >> 1, by >> 1, 42) : lv;
        b = blocks[key] = { x: bx * bs, y: by * bsy, w: bs, h: bsy, lvl: Math.min(4, Math.floor(mg * 5)), t: 0.1 + hash(bx, by, 43) * 3.0 };
      }
      var r = hash(i, j, 44);
      if (r < DENS[b.lvl]) {
        var li = clamp(b.lvl + (hash(i, j, 45) < .2 ? 1 : 0) - (hash(i, j, 46) > .8 ? 1 : 0), 0, 4);
        groups[li * 2 + (hash(i, j, 47) < .5 ? 0 : 1)].push({ i: i, j: j, t: b.t + r / DENS[b.lvl] * 0.9 });
      }
    }
    this.bgBlocks = Object.keys(blocks).map(function (k) { return blocks[k]; });
    this.bgGroups = groups;
    var all = []; groups.forEach(function (gr) { gr.forEach(function (d) { all.push(d); }); });
    this.bgDots = all;
  };

  var BG_FILL = ['#0b0702', '#110b04', '#190f05', '#211608', '#2c1e09'];
  var BG_DOT = ['#4a330c', '#664610', '#8a6114', '#b0801a', '#d9a81c'];
  P._drawBg = function (t) {
    var g = this.bgctx, cwp = this.cwp, chp = this.chp, k;
    g.fillStyle = '#080603'; g.fillRect(0, 0, this.bgcan.width, this.bgcan.height);
    this.bgBlocks.forEach(function (b) {
      var a = smooth(b.t, b.t + 1.2, t); if (a <= 0) return;
      g.globalAlpha = a; g.fillStyle = BG_FILL[b.lvl];
      g.fillRect(b.x * cwp, b.y * chp, b.w * cwp, b.h * chp);
    });
    g.globalAlpha = 1;
    var s = Math.max(1, Math.round(cwp * 0.3)), ox = (cwp - s) >> 1, oy = (chp - s) >> 1;
    for (k = 0; k < this.bgGroups.length; k++) {
      var list = this.bgGroups[k];
      g.fillStyle = BG_DOT[k >> 1]; g.globalAlpha = (k & 1) ? 0.55 : 0.95;
      for (var n = 0; n < list.length; n++) { var d = list[n]; if (t >= d.t) g.fillRect(d.i * cwp + ox, d.j * chp + oy, s, s); }
    }
    g.globalAlpha = 1;
  };

  P._buildParticles = function () {
    var n = Math.round(clamp(this.cols * this.rows / (this.small ? 330 : 240), 30, 130)), a = [];
    for (var i = 0; i < n; i++) a.push({
      x: Math.random() * this.Wp, y: Math.random() * this.Hp, vy: -(4 + Math.random() * 14) * this.dpr,
      vx: (Math.random() - .5) * 6 * this.dpr, s: (0.6 + Math.random() * 1.6) * this.dpr, ph: Math.random() * 6.28
    });
    this.parts = a;
  };

  /* =====================================================================
   *  Frame
   * ===================================================================== */
  P._frame = function (ts) {
    var dt = Math.min(0.05, (ts - this.last) / 1000); this.last = ts;
    // adaptive quality: drop the heavy bloom pass / resolution on slow devices
    this.frameAvg += (dt * 1000 - this.frameAvg) * 0.05;
    if (++this.frameN === 90 && this.frameAvg > 30 && !this.low) { this.low = true; this._resize(); }
    this._render(this._time(), dt);
  };

  P._sweeps = function (t) {
    if (t < 6.6) return null;
    var ph = (t - 6.6) % 3.6;
    return ph < 1.5 ? -0.25 + ph * 1.25 : null;
  };

  P._render = function (t, dt) {
    dt = dt || 0.016;
    var g = this.ctx, W = this.Wp, H = this.Hp, cwp = this.cwp, chp = this.chp, sp = this.sprites;

    // background: re-rasterise while the gold leaf is still landing, then keep it static
    var revealing = t < TL.flakes[1] + 1.4;
    if (this.bgDirty || (revealing && (this.bgFrame++ & 1) === 0)) { this._drawBg(t); this.bgDirty = false; }
    var ox = Math.sin(t * 0.25) * cwp * 0.8 - 2 * cwp, oy = Math.cos(t * 0.19) * chp * 0.6 - 2 * chp;
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.drawImage(this.bgcan, ox, oy);

    // twinkling background dots
    var dots = this.bgDots, nf = this.small ? 70 : 200, n, d;
    g.globalCompositeOperation = 'lighter';
    for (n = 0; n < nf && dots.length; n++) {
      d = dots[(Math.random() * dots.length) | 0];
      if (t < d.t) continue;
      g.globalAlpha = 0.25 + Math.random() * 0.45; g.fillStyle = '#ffd35a';
      g.fillRect(d.i * cwp + ox + 1, d.j * chp + oy + 1, Math.max(1, cwp * 0.3), Math.max(1, cwp * 0.3));
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;

    // painting
    var sw = this._sweeps(t), cells = this.cells, L, c, k, l, age, a, lvl, p, q, ch, col;
    for (n = 0; n < cells.length; n++) {
      c = cells[n]; L = c.L; k = -1;
      for (q = 4; q >= 0; q--) { l = L[q]; if (l && t >= l.t) { k = q; break; } }
      if (k < 0) continue;
      l = L[k]; age = t - l.t;
      var px = c.x * cwp, py = c.y * chp;
      lvl = 0;
      if (sw !== null) { p = (c.u + c.v * 0.55 - sw) / 0.075; var I = Math.exp(-p * p); lvl = I > .62 ? 3 : I > .38 ? 2 : I > .16 ? 1 : 0; }
      if (!lvl && Math.sin(c.u * 9 + c.v * 6 - t * 1.8 + c.ph * 0.15) > 0.975) lvl = 1;   // idle shimmer
      a = 0.86 + 0.14 * Math.sin(t * 5 + c.ph);
      if (l.bg) { g.globalAlpha = Math.min(1, age * 3) * 0.95; g.fillStyle = l.bg; g.fillRect(px, py, cwp, chp); }
      if (l.ch) {
        ch = l.ch; col = l.col;
        if (age < 0.28) { ch = SCRAMBLE.charAt((c.id * 7 + Math.floor(t * 24)) % SCRAMBLE.length); col = '#fff3b0'; lvl = 3; a *= 0.9; }
        g.globalAlpha = a; g.drawImage(sp.get(ch, col, lvl), px, py);
      }
    }

    // flower bed (grass sways, flowers breathe)
    var mm = this.meadow;
    for (n = 0; n < mm.length; n++) {
      var m = mm[n]; if (t < m.t) continue;
      if (m.kind === 0) {
        var s = Math.sin(t * 1.7 + m.x * 0.33 + m.y * 0.15);
        ch = s > .35 ? '/' : s < -.35 ? '\\' : '|'; a = 0.95;
      } else if (m.kind === 1) { ch = m.ch; a = 0.65 + 0.35 * Math.sin(t * 3 + m.ph); }
      else { ch = m.ch; a = 0.35 + 0.65 * Math.max(0, Math.sin(t * 2.2 + m.ph)); }
      g.globalAlpha = a * Math.min(1, (t - m.t) * 3);
      g.drawImage(sp.get(ch, m.col, m.kind === 2 ? 3 : 0), m.x * cwp, m.y * chp);
    }
    g.globalAlpha = 1;

    this._bloom();
    this._overlays(t, dt, sw);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  };

  P._bloom = function () {
    var g = this.ctx, W = this.Wp, H = this.Hp;
    this.bctx.imageSmoothingQuality = 'high';
    this.bctx.drawImage(this.canvas, 0, 0, this.bcan.width, this.bcan.height);
    g.save(); g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.globalAlpha = 0.26; g.drawImage(this.bcan, 0, 0, W, H);
    if (!this.low) {
      this.b2ctx.imageSmoothingQuality = 'high';
      this.b2ctx.drawImage(this.bcan, 0, 0, this.b2can.width, this.b2can.height);
      g.globalAlpha = 0.24; g.drawImage(this.b2can, 0, 0, W, H);
    }
    g.restore();
  };

  P._overlays = function (t, dt, sw) {
    var g = this.ctx, dpr = this.dpr, cwp = this.cwp, chp = this.chp, i, p;
    g.globalCompositeOperation = 'lighter';

    // floating golden particles
    var ps = this.parts;
    for (i = 0; i < ps.length; i++) {
      p = ps[i]; p.y += p.vy * dt; p.x += (p.vx + Math.sin(t * 0.6 + p.ph) * 4 * dpr) * dt;
      if (p.y < -10) { p.y = this.Hp + 10; p.x = Math.random() * this.Wp; }
      if (p.x < -10) p.x = this.Wp + 10; else if (p.x > this.Wp + 10) p.x = -10;
      var tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + p.ph)), sz = p.s * 5;
      g.globalAlpha = tw * 0.8 * smooth(0.4, 2.2, t);
      g.drawImage(this.glow, p.x - sz / 2, p.y - sz / 2, sz, sz);
    }

    // particles running along the painting's edge
    if (t > 9.8 && this.edge.length > 10) {
      var E = this.edge, N = E.length, trail = 9, head = (t - 9.8) * 26;
      for (var k = 0; k < 3; k++) {
        for (var s = 0; s < trail; s++) {
          var e = E[Math.floor(((head + k * N / 3 - s) % N + N) % N)], f = 1 - s / trail, sz2 = cwp * (1.2 + 2.2 * f);
          g.globalAlpha = f * 0.95;
          g.drawImage(this.glow, (e.x + .5) * cwp - sz2 / 2, (e.y + .5) * chp - sz2 / 2, sz2, sz2);
        }
      }
    }

    // sparkles (bright four-point stars)
    this.sparkT -= dt;
    if (this.sparkT <= 0 && t > 0.3) {
      this.sparkT = (this.small ? 0.22 : 0.12) + Math.random() * 0.25 - (sw !== null ? 0.08 : 0);
      var onArt = t > 6.5 && Math.random() < 0.35 && this.cells.length, sx, sy;
      if (onArt) { var cc = this.cells[(Math.random() * this.cells.length) | 0]; sx = (cc.x + .5) * cwp; sy = (cc.y + .5) * chp; }
      else { sx = Math.random() * this.Wp; sy = Math.random() * this.Hp * 0.92; }
      this.sparkles.push({ x: sx, y: sy, age: 0, life: 0.5 + Math.random() * 1.0, size: (7 + Math.random() * 16) * dpr });
    }
    for (i = this.sparkles.length - 1; i >= 0; i--) {
      var sp = this.sparkles[i]; sp.age += dt;
      if (sp.age >= sp.life) { this.sparkles.splice(i, 1); continue; }
      var ph = Math.sin(Math.PI * sp.age / sp.life), sz3 = sp.size * (0.4 + ph);
      g.globalAlpha = ph;
      g.drawImage(this.star, sp.x - sz3 / 2, sp.y - sz3 / 2, sz3, sz3);
    }
  };

  /* ---------- public API ---------- */
  var api = {
    init: function (opts) {
      if (Scene.instance) Scene.instance.destroy();
      Scene.instance = new Scene(opts);
      return api._wrap(Scene.instance);
    },
    _wrap: function (s) {
      return {
        enter: function () { s.enter(); }, exit: function () { s.exit(); }, destroy: function () { s.destroy(); },
        mute: function () { s.setMuted(true); }, unmute: function () { s.setMuted(false); },
        toggleMute: function () { s.setMuted(!s.muted); }, isActive: function () { return s.active; }, element: s.root
      };
    },
    destroy: function () { if (Scene.instance) Scene.instance.destroy(); }
  };
  global.KissScene = api;
})(window);
