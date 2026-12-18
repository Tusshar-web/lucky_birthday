/* ==========================================================================
   fireworksScene.js
   A self-contained, particle-based fireworks night-sky scene (HTML5 Canvas).

   Public API (works as <script> global, CommonJS or via a bundler import):

     FireworksScene.start(options)  -> mounts the scene and starts the show
     FireworksScene.stop(options)   -> stops, removes DOM + listeners (fades out)
     FireworksScene.isRunning()     -> boolean
     FireworksScene.destroy()       -> alias of stop({ immediate: true })

   options (all optional):
     container   HTMLElement to mount into (default: fixed full-viewport layer on <body>)
     duration    show length in seconds (default 32)
     loop        restart automatically when the show ends (default false)
     bloom       soft glow layer (default true, auto-disabled on slow devices)
     lockScroll  hide page scrollbars while running (default true)
     onEnd       callback fired when the show finishes by itself (not on stop())
     onStart     callback fired when the first frame is drawn

   A 'fireworks:end' CustomEvent is also dispatched on the scene element when
   the show finishes, bubbling up to document.
   ========================================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FireworksScene = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TAU = Math.PI * 2;

  /* ------------------------------------------------------------------ colours */
  var RGB = {
    white:    [255, 250, 238],
    blue:     [55, 110, 255],
    electric: [80, 165, 255],
    cyan:     [70, 235, 255],
    pink:     [255, 85, 185],
    magenta:  [236, 60, 255],
    purple:   [165, 100, 255],
    red:      [255, 70, 70],
    orange:   [255, 150, 50],
    gold:     [255, 184, 70],
    yellow:   [255, 236, 90],
    green:    [80, 255, 125]
  };
  var colourCache = {};

  function makeSprite(rgb) {
    var c = document.createElement('canvas');
    c.width = c.height = 64;
    var g = c.getContext('2d');
    var r = rgb[0], gg = rgb[1], b = rgb[2];
    var mr = (r + 255) >> 1, mg = (gg + 255) >> 1, mb = (b + 255) >> 1;
    var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0,    'rgba(255,255,255,1)');
    gr.addColorStop(0.12, 'rgba(' + mr + ',' + mg + ',' + mb + ',0.95)');
    gr.addColorStop(0.34, 'rgba(' + r + ',' + gg + ',' + b + ',0.5)');
    gr.addColorStop(1,    'rgba(' + r + ',' + gg + ',' + b + ',0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    return c;
  }

  function colour(name) {
    var c = colourCache[name];
    if (!c) {
      var rgb = RGB[name] || RGB.white;
      c = colourCache[name] = {
        css: 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')',
        rgb: rgb,
        spr: makeSprite(rgb)
      };
    }
    return c;
  }

  /* ------------------------------------------------------------------- the show
     [burst time (s), x (0-1), y (0-1), type, colours, size]
     Phases follow the reference: a small white shell, blue, pink/magenta,
     big layered shells with rings / spirals / flowers, a dense finale with
     golden willows, then a slow golden fall-out.                              */
  var SHOW = [
    // phase 1 — first spark
    [2.6, .50, .50, 'peony',   ['white'], .11],
    // phase 2 — blue, then pink / magenta
    [3.6, .28, .50, 'peony',   ['electric'], .17],
    [4.3, .50, .42, 'peony',   ['blue', 'white'], .30],
    [5.2, .76, .55, 'peony',   ['electric', 'white'], .20],
    [5.9, .52, .40, 'chrys',   ['white', 'pink', 'magenta'], .30],
    [6.4, .74, .42, 'peony',   ['red', 'orange'], .22],
    [7.0, .24, .38, 'peony',   ['magenta', 'pink'], .26],
    [7.8, .50, .34, 'chrys',   ['white'], .28],
    // phase 3 — elaborate, layered
    [8.4, .22, .45, 'peony',   ['green', 'yellow'], .34],
    [8.9, .52, .50, 'chrys',   ['gold', 'white'], .30],
    [9.6, .34, .40, 'ring',    ['pink'], .26, 1.1],
    [9.9, .36, .46, 'saturn',  ['white', 'green'], .30],
    [10.4, .76, .40, 'peony',  ['white'], .20],
    [11.0, .28, .35, 'willow', ['gold'], .42],
    [11.6, .80, .40, 'peony',  ['green', 'yellow'], .30],
    [12.0, .66, .32, 'ring',   ['magenta'], .28, 0.35],
    [12.8, .55, .30, 'willow', ['gold'], .38],
    [13.5, .25, .45, 'spiral', ['yellow', 'pink'], .28],
    [14.2, .55, .40, 'chrys',  ['white', 'green'], .32],
    [14.8, .80, .40, 'flower', ['white', 'gold'], .28],
    [15.4, .30, .35, 'peony',  ['cyan', 'green'], .24],
    [16.0, .50, .55, 'star',   ['yellow', 'white'], .22],
    [16.6, .70, .45, 'peony',  ['purple', 'pink'], .30],
    [17.2, .20, .50, 'peony',  ['green', 'cyan'], .26],
    [17.8, .45, .40, 'flower', ['pink', 'white'], .30],
    // grand finale
    [18.4, .60, .35, 'chrys',  ['white'], .36],
    [18.9, .30, .40, 'peony',  ['magenta', 'pink', 'white'], .34],
    [19.4, .78, .40, 'saturn', ['white', 'cyan'], .30],
    [19.9, .50, .40, 'chrys',  ['white', 'gold'], .42],
    [20.5, .20, .30, 'willow', ['gold'], .46],
    [20.9, .82, .30, 'willow', ['gold'], .46],
    [21.5, .50, .38, 'peony',  ['pink', 'purple', 'cyan', 'green', 'yellow', 'orange', 'white'], .38],
    [22.8, .50, .40, 'chrys',  ['white', 'white', 'gold'], .42],
    [23.6, .15, .40, 'peony',  ['pink', 'magenta'], .30],
    [24.4, .85, .40, 'peony',  ['gold', 'white'], .30],
    // fall-out — one long golden willow that drifts down and dies out
    [26.0, .50, .24, 'willow', ['gold'], .52, 0, 5.2]
  ];

  var FILLERS = ['peony', 'chrys', 'peony', 'flower', 'star'];
  var FILLER_COLS = [
    ['pink', 'magenta'], ['green', 'yellow'], ['cyan', 'white'], ['orange', 'gold'],
    ['purple', 'pink'], ['white'], ['electric', 'cyan'], ['yellow', 'orange']
  ];

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* ------------------------------------------------------------ scene instance */
  function createScene(opts) {
    opts = opts || {};
    var cfg = {
      container: opts.container || null,
      duration: opts.duration || 32,
      loop: !!opts.loop,
      bloom: opts.bloom !== false,
      lockScroll: opts.lockScroll !== false,
      onEnd: opts.onEnd || null,
      onStart: opts.onStart || null
    };

    var el, bgCv, fxCv, skyCv, glowCv;
    var bg, fx, sky, glow;
    var bgBase = null, skyCache = null;
    var W = 0, H = 0, dpr = 1, unit = 600;
    var raf = 0, running = false, mounted = false, destroyed = false;
    var lastT = 0, elapsed = 0, firstFrame = true, endedAt = -1;
    var quality = 1, maxP = 9000, frameAvg = 16.7, frameCount = 0, bloomOn = cfg.bloom;
    var P = [], free = [], rockets = [], schedule = [], schedIdx = 0;
    var stars = [], buildingsNear = [], beacons = [], litWindows = [];
    var lastBg = 0, lastBlink = -1, resizeRaf = 0, timers = [], frameNo = 0;

    /* ---------- DOM ---------- */
    function mount() {
      el = document.createElement('div');
      el.className = 'fw-scene' + (cfg.container ? ' fw-scene--embedded' : '');
      el.setAttribute('aria-hidden', 'true');

      function mk(cls) {
        var c = document.createElement('canvas');
        c.className = 'fw-canvas ' + (cls || '');
        el.appendChild(c);
        return c;
      }
      bgCv = mk('fw-canvas--bg');
      fxCv = mk('fw-canvas--fx');
      glowCv = mk('fw-canvas--bloom');
      skyCv = mk('fw-canvas--skyline');

      bg = bgCv.getContext('2d');
      fx = fxCv.getContext('2d');
      glow = glowCv.getContext('2d');
      sky = skyCv.getContext('2d');

      (cfg.container || document.body).appendChild(el);
      if (cfg.lockScroll) document.documentElement.classList.add('fw-scene-lock');
      mounted = true;

      resize();
      window.addEventListener('resize', onResize, false);
      window.addEventListener('orientationchange', onResize, false);
      document.addEventListener('visibilitychange', onVisibility, false);
      // fade in on next frame so the CSS transition runs
      timers.push(setTimeout(function () { el && el.classList.add('is-visible'); }, 30));
    }

    function onResize() {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(function () { resizeRaf = 0; resize(); });
    }

    function onVisibility() {
      if (document.hidden) {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
      } else if (running && !raf) {
        lastT = 0;
        raf = requestAnimationFrame(tick);
      }
    }

    function resize() {
      if (!mounted) return;
      var r = el.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width));
      H = Math.max(1, Math.round(r.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      unit = Math.min(W, H * 1.1);

      [bgCv, fxCv, skyCv].forEach(function (c) {
        c.width = Math.round(W * dpr);
        c.height = Math.round(H * dpr);
      });
      glowCv.width = Math.max(2, Math.round(W / 4));
      glowCv.height = Math.max(2, Math.round(H / 4));

      fx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fx.lineCap = 'round';
      sky.setTransform(dpr, 0, 0, dpr, 0, 0);
      bg.setTransform(dpr, 0, 0, dpr, 0, 0);

      // density scales with screen size; phones get fewer particles
      quality = Math.max(0.5, Math.min(1.15, unit / 900)) * (W < 600 ? 0.9 : 1);
      maxP = Math.round(9000 * Math.min(1, quality + 0.2));

      buildSky();
      buildSkyline();
      drawBg(performance.now());
      drawSkyline(0);
    }

    /* ---------- night sky + skyline ---------- */
    function buildSky() {
      var rnd = mulberry32(1337);
      var n = Math.round(Math.min(260, (W * H) / 7000));
      stars = [];
      for (var i = 0; i < n; i++) {
        stars.push({
          x: rnd() * W,
          y: rnd() * H * 0.82,
          r: 0.35 + rnd() * rnd() * 1.1,
          a: 0.25 + rnd() * 0.65,
          ph: rnd() * TAU,
          sp: 0.5 + rnd() * 1.8
        });
      }
      // one slightly brighter "moon-glint" star like the one top-right in the reference
      stars.push({ x: W * 0.9, y: H * 0.1, r: 1.7, a: 1, ph: 0, sp: 0.4, big: true });

      bgBase = document.createElement('canvas');
      bgBase.width = Math.round(W * dpr);
      bgBase.height = Math.round(H * dpr);
      var g = bgBase.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      var lg = g.createLinearGradient(0, 0, 0, H);
      lg.addColorStop(0, '#01020a');
      lg.addColorStop(0.55, '#040816');
      lg.addColorStop(1, '#0b1430');
      g.fillStyle = lg;
      g.fillRect(0, 0, W, H);
      // faint atmospheric glow behind the buildings
      var rg = g.createRadialGradient(W * 0.5, H * 1.02, 0, W * 0.5, H * 1.02, Math.max(W, H) * 0.65);
      rg.addColorStop(0, 'rgba(255,170,90,0.12)');
      rg.addColorStop(0.35, 'rgba(90,110,220,0.07)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg;
      g.fillRect(0, 0, W, H);
    }

    function drawBg(now) {
      if (!bgBase) return;
      bg.setTransform(1, 0, 0, 1, 0, 0);
      bg.globalCompositeOperation = 'source-over';
      bg.drawImage(bgBase, 0, 0);
      bg.setTransform(dpr, 0, 0, dpr, 0, 0);
      var t = now / 1000;
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var tw = 0.65 + 0.35 * Math.sin(t * s.sp + s.ph);
        bg.globalAlpha = s.a * tw;
        if (s.big) {
          var sp = colour('white').spr, gs = 9;
          bg.globalAlpha = 0.85 * tw;
          bg.drawImage(sp, s.x - gs, s.y - gs, gs * 2, gs * 2);
        } else {
          bg.fillStyle = s.r > 1 ? '#dfe8ff' : '#aebce0';
          bg.beginPath();
          bg.arc(s.x, s.y, s.r, 0, TAU);
          bg.fill();
        }
      }
      bg.globalAlpha = 1;
    }

    function buildSkyline() {
      var rnd = mulberry32(2024);
      skyCache = document.createElement('canvas');
      skyCache.width = Math.round(W * dpr);
      skyCache.height = Math.round(H * dpr);
      var g = skyCache.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);

      var bw = Math.max(20, Math.min(64, W / 24));
      var winStep = Math.max(6, Math.min(9, W / 150));
      var wins = ['#ffcf70', '#f6a93b', '#ffdf9a', '#ff9f43', '#ffe3a8'];
      buildingsNear = [];
      litWindows = [];

      function layer(fill, hMin, hMax, litProb, widthMul, near) {
        var x = -10;
        while (x < W + 10) {
          var w = bw * widthMul * (0.7 + rnd() * 1.1);
          var h = H * (hMin + rnd() * (hMax - hMin));
          if (near && rnd() < 0.12) h *= 1.5;               // occasional tower
          var top = H - h;
          g.fillStyle = fill;
          g.fillRect(x, top, w + 1, h + 2);
          // stepped top / roof detail
          if (rnd() < 0.45) {
            var sw = w * (0.4 + rnd() * 0.3), sh = h * (0.08 + rnd() * 0.12);
            g.fillRect(x + (w - sw) / 2, top - sh, sw, sh + 1);
            top -= sh;
          }
          if (near && rnd() < 0.3) {                         // antenna
            var ax = x + w * (0.3 + rnd() * 0.4), ah = H * (0.02 + rnd() * 0.04);
            g.fillRect(ax - 0.7, top - ah, 1.4, ah + 1);
            if (h > H * 0.14 && buildingsNear.length < 3) buildingsNear.push({ x: ax, y: top - ah });
          }
          // windows
          for (var wy = H - h + winStep; wy < H - 3; wy += winStep) {
            for (var wx = x + winStep * 0.6; wx < x + w - winStep * 0.8; wx += winStep) {
              if (rnd() < litProb) {
                var col = wins[(rnd() * wins.length) | 0];
                var al = 0.45 + rnd() * 0.5;
                g.globalAlpha = al * 0.22;
                g.fillStyle = col;
                g.fillRect(wx - 1.2, wy - 1.2, winStep * 0.32 + 2.4, winStep * 0.46 + 2.4);
                g.globalAlpha = al;
                g.fillRect(wx, wy, winStep * 0.32, winStep * 0.46);
                if (near) {
                  litWindows.push({
                    x: wx,
                    y: wy,
                    w: winStep * 0.32,
                    h: winStep * 0.46,
                    color: col
                  });
                }
                g.fillStyle = fill;
              }
            }
          }
          g.globalAlpha = 1;
          x += w + (rnd() < 0.3 ? rnd() * 4 : 0);
        }
      }
      layer('#0a1128', 0.05, 0.13, 0.03, 1.15, false);   // far, slightly bluer
      layer('#04060e', 0.035, 0.12, 0.2, 1, true);       // near, almost black

      // soft ground haze
      var hz = g.createLinearGradient(0, H - H * 0.05, 0, H);
      hz.addColorStop(0, 'rgba(255,170,80,0)');
      hz.addColorStop(1, 'rgba(255,170,80,0.07)');
      g.fillStyle = hz;
      g.fillRect(0, H - H * 0.05, W, H * 0.05);
    }

    function drawSkyline(blinkOn) {
      sky.setTransform(1, 0, 0, 1, 0, 0);
      sky.clearRect(0, 0, skyCv.width, skyCv.height);
      if (skyCache) sky.drawImage(skyCache, 0, 0);
      sky.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (blinkOn) {
        var sp = colour('red').spr;
        for (var i = 0; i < buildingsNear.length; i++) {
          var b = buildingsNear[i];
          sky.globalAlpha = 0.95;
          sky.drawImage(sp, b.x - 6, b.y - 6, 12, 12);
        }
        sky.globalAlpha = 1;
      }
    }

    /* ---------- particles ---------- */
    function spawn(x, y, vx, vy, c, life, size, drag, grav, st, fl, drip, br) {
      if (P.length >= maxP) return;
      var p = free.pop() || {};
      p.x = x; p.y = y; p.vx = vx; p.vy = vy;
      p.c = c; p.life = life; p.age = 0;
      p.size = size; p.drag = drag; p.grav = grav;
      p.st = st; p.fl = fl; p.drip = drip; p.br = br;
      P.push(p);
    }

    function flash(x, y, R, c) {
      var g = fx.createRadialGradient(x, y, 0, x, y, R * 1.25);
      var r = c.rgb;
      g.addColorStop(0, 'rgba(' + r[0] + ',' + r[1] + ',' + r[2] + ',0.22)');
      g.addColorStop(1, 'rgba(' + r[0] + ',' + r[1] + ',' + r[2] + ',0)');
      fx.globalCompositeOperation = 'lighter';
      fx.globalAlpha = 1;
      fx.fillStyle = g;
      fx.fillRect(x - R * 1.3, y - R * 1.3, R * 2.6, R * 2.6);
    }

    function burst(x, y, type, names, size, a, lifeOverride) {
      var R = size * unit;
      var cols = names.map(colour);
      var q = quality;
      var d = { drag: 1.7, life: 2.0, grav: unit * 0.055, size: 1.7, st: 0.03, fl: 0.0, drip: 0 };
      var layered = cols.length === 2;

      if (type === 'chrys')  { d.drag = 1.35; d.life = 2.5; d.st = 0.075; d.size = 1.5; d.fl = 0.05; }
      if (type === 'willow') { d.drag = 1.05; d.life = lifeOverride || 3.6; d.grav = unit * 0.085; d.size = 1.8; d.st = 0.06; d.drip = 0.5; }
      if (type === 'ring' || type === 'saturn') { d.drag = 1.6; d.life = 2.1; d.size = 1.9; }

      flash(x, y, R, cols[0]);

      function pick(frac) {
        if (cols.length === 1) return cols[0];
        if (layered) return frac > 0.55 ? cols[0] : cols[1];
        return cols[(Math.random() * cols.length) | 0];
      }
      // ux,uy: velocity as a fraction of the shell radius
      function emit(ux, uy, c, sizeMul) {
        var v = R * d.drag * 1.06 * (0.97 + Math.random() * 0.06);
        var life = d.life * (0.82 + Math.random() * 0.36);
        spawn(x, y, ux * v, uy * v, c, life,
          d.size * (sizeMul || 1) * (0.75 + Math.random() * 0.5),
          d.drag, d.grav, d.st, d.fl, d.drip,
          0.65 + Math.random() * 0.35);
      }
      function ring(cnt, rad, ct, rot, c) {
        var cr = Math.cos(rot), sr = Math.sin(rot);
        for (var i = 0; i < cnt; i++) {
          var an = (i / cnt) * TAU + (Math.random() - 0.5) * 0.04;
          var px = Math.cos(an), py = Math.sin(an) * ct;
          emit((px * cr - py * sr) * rad, (px * sr + py * cr) * rad, c, 1.1);
        }
      }

      var i, n, an, z, m;
      switch (type) {
        case 'peony':
        case 'chrys':
          n = Math.round((type === 'chrys' ? 260 : 190) * q);
          for (i = 0; i < n; i++) {
            an = Math.random() * TAU;
            z = Math.random() * 2 - 1;
            m = Math.sqrt(1 - z * z) * (0.93 + Math.random() * 0.07);
            emit(Math.cos(an) * m, Math.sin(an) * m, pick(m));
          }
          if (type === 'chrys') {                     // bright centre streaks
            for (i = 0; i < 40 * q; i++) {
              an = Math.random() * TAU; m = 0.25 + Math.random() * 0.4;
              emit(Math.cos(an) * m, Math.sin(an) * m, colour('white'), 0.9);
            }
          }
          break;

        case 'ring':
          ring(Math.round(110 * q), 1, 0.3 + Math.abs(Math.sin(a || 0.6)) * 0.4, (a || 0.6) * 0.8, cols[0]);
          if (cols[1]) ring(Math.round(70 * q), 0.65, 0.4, (a || 0.6) * 0.8, cols[1]);
          break;

        case 'saturn':
          n = Math.round(150 * q);
          for (i = 0; i < n; i++) {
            an = Math.random() * TAU; z = Math.random() * 2 - 1;
            m = Math.sqrt(1 - z * z) * 0.6;
            emit(Math.cos(an) * m, Math.sin(an) * m, cols[0]);
          }
          ring(Math.round(120 * q), 1.25, 0.22, -0.35 + Math.random() * 0.7, cols[1] || cols[0]);
          break;

        case 'spiral':
          n = Math.round(200 * q);
          var arms = 4;
          for (i = 0; i < n; i++) {
            var f = i / n, arm = i % arms;
            an = arm * TAU / arms + f * TAU * 2.1;
            m = 0.12 + 0.9 * f;
            emit(Math.cos(an) * m, Math.sin(an) * m, cols[arm % cols.length]);
          }
          break;

        case 'flower':
          n = Math.round(230 * q);
          for (i = 0; i < n; i++) {
            an = Math.random() * TAU;
            var pet = 0.28 + 0.78 * Math.pow(Math.abs(Math.cos(2.5 * an)), 0.8);
            m = pet * (0.55 + Math.random() * 0.45);
            emit(Math.cos(an) * m, Math.sin(an) * m, pick(pet));
          }
          break;

        case 'star':
          n = Math.round(200 * q);
          for (i = 0; i < n; i++) {
            var e = (Math.random() * 10) | 0, k = Math.random();
            var a0 = e * Math.PI / 5 - Math.PI / 2, a1 = (e + 1) * Math.PI / 5 - Math.PI / 2;
            var r0 = e % 2 ? 0.46 : 1, r1 = (e + 1) % 2 ? 0.46 : 1;
            var sx = Math.cos(a0) * r0 * (1 - k) + Math.cos(a1) * r1 * k;
            var sy = Math.sin(a0) * r0 * (1 - k) + Math.sin(a1) * r1 * k;
            var sc = Math.random() < 0.25 ? 0.5 + Math.random() * 0.4 : 1;
            emit(sx * sc, sy * sc, pick(sc));
          }
          break;

        case 'willow':
          n = Math.round(150 * q);
          for (i = 0; i < n; i++) {
            an = Math.random() * TAU;
            m = 0.45 + 0.55 * Math.sqrt(Math.random());
            emit(Math.cos(an) * m, Math.sin(an) * m * 0.9, cols[0]);
          }
          break;
      }
    }

    function launch(item) {
      var tx = item[1] * W, ty = item[2] * H;
      var dur = 0.85 + Math.random() * 0.25;
      rockets.push({
        sx: tx + (Math.random() - 0.5) * W * 0.06, sy: H * 0.93,
        tx: tx, ty: ty, t: 0, dur: dur, item: item,
        wob: Math.random() * TAU
      });
    }

    function updateRockets(dt) {
      var white = colour('white'), gold = colour('gold');
      for (var i = rockets.length - 1; i >= 0; i--) {
        var r = rockets[i];
        r.t += dt;
        var k = Math.min(1, r.t / r.dur);
        var e = 1 - Math.pow(1 - k, 2.2);
        var x = r.sx + (r.tx - r.sx) * e + Math.sin(r.wob + k * 9) * 2.2;
        var y = r.sy + (r.ty - r.sy) * e;
        // spark trail
        for (var j = 0; j < 2; j++) {
          spawn(x + (Math.random() - 0.5) * 2, y, (Math.random() - 0.5) * 14, 20 + Math.random() * 30,
            gold, 0.35 + Math.random() * 0.35, 1.1, 2.5, unit * 0.04, 0.02, 0, 0, 0.7);
        }
        fx.globalCompositeOperation = 'lighter';
        fx.globalAlpha = 0.95;
        fx.drawImage(white.spr, x - 5, y - 5, 10, 10);
        if (k >= 1) {
          var it = r.item;
          burst(r.tx, r.ty, it[3], it[4], it[5], it[6], it[7]);
          rockets[i] = rockets[rockets.length - 1];
          rockets.pop();
        }
      }
    }

    /* ---------- schedule ---------- */
    function buildSchedule() {
      schedule = [];
      var i;
      for (i = 0; i < SHOW.length; i++) {
        var it = SHOW[i];
        schedule.push({ launch: Math.max(0.1, it[0] - 1.0), item: it });
      }
      // extra random shells to make the finale feel dense and overlapping
      for (i = 0; i < 9; i++) {
        var tb = 18.5 + Math.random() * 5.5;
        var it2 = [tb,
          0.12 + Math.random() * 0.76, 0.2 + Math.random() * 0.3,
          FILLERS[(Math.random() * FILLERS.length) | 0],
          FILLER_COLS[(Math.random() * FILLER_COLS.length) | 0],
          0.17 + Math.random() * 0.13];
        schedule.push({ launch: tb - 1.0, item: it2 });
      }
      schedule.sort(function (a, b) { return a.launch - b.launch; });
      schedIdx = 0;
    }

    /* ---------- main loop ---------- */
    function tick(now) {
      raf = 0;
      if (!running) return;
      if (!lastT) lastT = now;
      var rawDt = (now - lastT) / 1000;
      lastT = now;
      var dt = Math.min(0.05, Math.max(0.001, rawDt));
      elapsed += dt;
      frameNo++;

      // adaptive quality
      frameAvg += (rawDt * 1000 - frameAvg) * 0.05;
      if (++frameCount % 45 === 0 && elapsed > 2) {
        if (frameAvg > 26 && quality > 0.45) { quality *= 0.8; maxP = Math.round(maxP * 0.85); }
        if (frameAvg > 30) bloomOn = false;
      }

      // fade previous frame -> long trails
      fx.globalCompositeOperation = 'destination-out';
      fx.globalAlpha = 1;
      fx.fillStyle = 'rgba(0,0,0,' + (1 - Math.exp(-dt * 2.7)).toFixed(3) + ')';
      fx.fillRect(0, 0, W, H);
      fx.globalCompositeOperation = 'lighter';

      // launch scheduled shells
      while (schedIdx < schedule.length && schedule[schedIdx].launch <= elapsed) {
        launch(schedule[schedIdx].item);
        schedIdx++;
      }
      updateRockets(dt);

      // particles
      fx.globalCompositeOperation = 'lighter';
      for (var i = P.length - 1; i >= 0; i--) {
        var p = P[i];
        p.age += dt;
        if (p.age >= p.life) { free.push(p); P[i] = P[P.length - 1]; P.pop(); continue; }
        var f = Math.exp(-p.drag * dt);
        p.vx *= f;
        p.vy = p.vy * f + p.grav * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        var t = p.age / p.life;
        var al = t < 0.62 ? 1 : Math.max(0, 1 - (t - 0.62) / 0.38);
        al *= al * 0.35 + 0.65 * al;
        al *= p.br;
        if (p.fl && Math.random() < p.fl) al *= 0.25;

        // golden drips for willow
        if (p.drip && Math.random() < p.drip * dt * 30 && t < 0.8) {
          spawn(p.x, p.y, (Math.random() - 0.5) * 6, 4 + Math.random() * 10, p.c,
            0.8 + Math.random() * 1.0, 1.1, 0.9, unit * 0.07, 0.05, 0, 0, 0.8);
        }

        // streak (tail) + glowing head
        fx.globalAlpha = al * 0.75;
        fx.strokeStyle = p.c.css;
        fx.lineWidth = Math.max(0.9, p.size * (1 - 0.45 * t));
        fx.beginPath();
        fx.moveTo(p.x - p.vx * p.st, p.y - p.vy * p.st);
        fx.lineTo(p.x, p.y);
        fx.stroke();

        var gs = p.size * 3.3 * (0.55 + 0.45 * al);
        fx.globalAlpha = al;
        fx.drawImage(p.c.spr, p.x - gs, p.y - gs, gs * 2, gs * 2);
      }
      fx.globalAlpha = 1;

      // background twinkle (~8 fps)
      if (now - lastBg > 120) { lastBg = now; drawBg(now); }

      // aviation light blink
      var blink = ((now / 650) | 0) % 2;
      if (blink !== lastBlink) { lastBlink = blink; drawSkyline(blink); }

      // bloom layer
      if (bloomOn && (frameNo & 1) === 0) {
        glow.globalCompositeOperation = 'copy';
        glow.drawImage(fxCv, 0, 0, glowCv.width, glowCv.height);
      } else if (!bloomOn && glowCv.style.display !== 'none') {
        glowCv.style.display = 'none';
      }

      if (firstFrame) {
        firstFrame = false;
        if (cfg.onStart) { try { cfg.onStart(); } catch (e) { console.error(e); } }
      }

      // end of show
      if (elapsed >= cfg.duration && schedIdx >= schedule.length && rockets.length === 0) {
        if (endedAt < 0) endedAt = elapsed;
        if (P.length === 0 || elapsed - endedAt > 6) { finish(); return; }
      }
      raf = requestAnimationFrame(tick);
    }

    function finish() {
      if (cfg.loop) {
        elapsed = 0; endedAt = -1; lastT = 0;
        P.length = 0; rockets.length = 0;
        buildSchedule();
        // brief pause of pure night sky before the next show
        elapsed = -1.5;
        raf = requestAnimationFrame(tick);
        return;
      }
      running = false;
      var cb = cfg.onEnd;
      try {
        el.dispatchEvent(new CustomEvent('fireworks:end', { bubbles: true }));
      } catch (e) { /* old browsers */ }
      if (cb) { try { cb(); } catch (e) { console.error(e); } }
    }

    /* ---------- control ---------- */
    function start() {
      if (destroyed || running) return api;
      if (!mounted) mount();
      running = true;
      elapsed = 0; endedAt = -1; lastT = 0; firstFrame = true;
      P.length = 0; rockets.length = 0;
      fx.clearRect(0, 0, W, H);
      buildSchedule();
      raf = requestAnimationFrame(tick);
      return api;
    }

    function stop(o) {
      if (destroyed) return;
      destroyed = true;
      running = false;
      if (raf) cancelAnimationFrame(raf);
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      raf = resizeRaf = 0;
      window.removeEventListener('resize', onResize, false);
      window.removeEventListener('orientationchange', onResize, false);
      document.removeEventListener('visibilitychange', onVisibility, false);
      timers.forEach(clearTimeout);
      timers = [];
      P.length = 0; free.length = 0; rockets.length = 0; schedule.length = 0;

      var node = el;
      var cleanup = function () {
        if (node && node.parentNode) node.parentNode.removeChild(node);
        if (cfg.lockScroll && !document.querySelector('.fw-scene')) {
          document.documentElement.classList.remove('fw-scene-lock');
        }
        el = bgCv = fxCv = skyCv = glowCv = bg = fx = glow = sky = null;
        bgBase = skyCache = null;
        mounted = false;
      };
      if (node && !(o && o.immediate)) {
        node.classList.remove('is-visible');
        setTimeout(cleanup, 950);
      } else {
        cleanup();
      }
    }

    function getFeaturedWindow() {
      if (!litWindows.length) {
        return {
          x: W * 0.5 - 3,
          y: H * 0.91,
          w: 6,
          h: 8,
          cx: W * 0.5,
          cy: H * 0.91 + 4,
          color: '#ffdf9a',
          viewportW: W,
          viewportH: H
        };
      }
      var candidates = litWindows.filter(function (win) {
        var cx = win.x + win.w * 0.5;
        return cx >= W * 0.25 && cx <= W * 0.75 && win.y + win.h < H - 10;
      });
      var pool = candidates.length ? candidates : litWindows;
      // Pick the highest (most prominent) window near center
      var best = pool[0];
      for (var i = 1; i < pool.length; i++) {
        var cur = pool[i];
        var curScore = (H - cur.y) - Math.abs((cur.x + cur.w * 0.5) - W * 0.52) * 0.18;
        var bestScore = (H - best.y) - Math.abs((best.x + best.w * 0.5) - W * 0.52) * 0.18;
        if (curScore > bestScore) best = cur;
      }
      return {
        x: best.x,
        y: best.y,
        w: best.w,
        h: best.h,
        cx: best.x + best.w * 0.5,
        cy: best.y + best.h * 0.5,
        color: best.color,
        viewportW: W,
        viewportH: H
      };
    }

    var api = {
      start: start,
      stop: stop,
      isRunning: function () { return running; },
      getFeaturedWindow: getFeaturedWindow,
      getSceneElement: function () { return el; }
    };
    return api;
  }

  /* ------------------------------------------------------ singleton interface */
  var current = null;

  return {
    start: function (options) {
      if (current) current.stop({ immediate: true });
      current = createScene(options);
      return current.start();
    },
    stop: function (options) {
      if (!current) return;
      var c = current; current = null;
      c.stop(options);
    },
    destroy: function () { this.stop({ immediate: true }); },
    isRunning: function () { return !!current && current.isRunning(); },
    getFeaturedWindow: function () { return current ? current.getFeaturedWindow() : null; },
    getSceneElement: function () { return current ? current.getSceneElement() : null; },
    create: createScene
  };
});
