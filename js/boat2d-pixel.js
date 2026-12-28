/* Charlotte Fishing — 32-Bit Side-Scrolling Pixel-Art Boat Engine
 * Cozy indie aesthetic (Kingdom Two Crowns / Dave the Diver):
 * Golden-hour twilight dithered sky, towering rim-lit volumetric pixel clouds,
 * parallax misty mountains, rocky pine islands, red-and-white lighthouse with
 * sweeping beacon, real-time scanline mirror water reflections, white pixel wake,
 * center-console skiff in side profile, pixelated angler, and Charlotte on the bow.
 */
(function (global) {
  "use strict";

  // 4x4 Bayer ordered dithering matrix (normalized 0..1)
  var BAYER4 = [
    [ 0/16,  8/16,  2/16, 10/16],
    [12/16,  4/16, 14/16,  6/16],
    [ 3/16, 11/16,  1/16,  9/16],
    [15/16,  7/16, 13/16,  5/16]
  ];

  // Deterministic PRNG for repeatable scenic islands, pines, stars & clouds
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hexToRgb(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  // Golden-hour / dramatic twilight sky ramp (cool deep slate -> warm rose/peach/amber)
  var SKY_STOPS = [
    { t: 0.00, rgb: hexToRgb("#121B30") }, // deep twilight indigo zenith
    { t: 0.18, rgb: hexToRgb("#1B2A47") }, // deep slate blue
    { t: 0.36, rgb: hexToRgb("#293E5F") }, // twilight blue-slate
    { t: 0.54, rgb: hexToRgb("#435472") }, // muted dusty slate
    { t: 0.68, rgb: hexToRgb("#735C72") }, // twilight mauve
    { t: 0.80, rgb: hexToRgb("#B36F68") }, // warm rose-terracotta
    { t: 0.90, rgb: hexToRgb("#E29A68") }, // soft peach-amber
    { t: 0.96, rgb: hexToRgb("#F6C97E") }, // golden-hour amber
    { t: 1.00, rgb: hexToRgb("#FCE6A8") }  // luminous horizon glow
  ];

  // 7-tone volumetric cloud palette (deep cool slate shadow -> luminous warm peach/cream rim)
  var CLOUD_PAL = [
    hexToRgb("#222F4A"), // 0: deepest cool shadow
    hexToRgb("#314261"), // 1: cool slate shadow
    hexToRgb("#4A5876"), // 2: mid slate-violet
    hexToRgb("#7C687B"), // 3: warm twilight mauve
    hexToRgb("#C27E6D"), // 4: warm peach mid-lit
    hexToRgb("#ECA972"), // 5: golden amber rim
    hexToRgb("#FCE4A8")  // 6: sunlit cream rim highlight
  ];

  function createOffscreen(w, h) {
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    var ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingEnabled = false;
    return { canvas: c, ctx: ctx };
  }

  // Sculpt a towering volumetric pixel-art cumulus cloud sprite using 3D puff lighting + Bayer dithering
  function bakeCloudSprite(w, h, puffs, sunDirX, sunDirY, alphaScale) {
    var buf = createOffscreen(w, h);
    var img = buf.ctx.createImageData(w, h);
    var data = img.data;

    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        // Compute max density & dominant puff normal
        var bestD = 0;
        var sumD = 0;
        var nx = 0;
        var ny = 0;
        for (var i = 0; i < puffs.length; i++) {
          var p = puffs[i];
          var dx = (x - p.x) / p.rx;
          var dy = (y - p.y) / p.ry;
          var dist2 = dx * dx + dy * dy;
          if (dist2 < 1.15) {
            var d = Math.max(0, 1 - dist2);
            sumD += d * d;
            if (d > bestD) {
              bestD = d;
              nx = dx;
              ny = dy;
            }
          }
        }

        if (sumD < 0.08) continue;

        // Flat cloud base taper near bottom
        var baseFade = y > h - 6 ? Math.max(0, (h - y) / 6) : 1;
        var density = sumD * baseFade;
        if (density < 0.11) continue;

        // Anti-aliased pixel edge (semi-transparent soft rim on outermost 1px)
        var alpha = density < 0.19 ? Math.round(145 * alphaScale) : Math.round(255 * alphaScale);

        // Volumetric lighting: golden-hour sun sits low near horizon, so lower & sun-facing edges glow warm!
        var bottomWarmth = Math.pow(y / h, 1.35) * 0.72;
        var rimDot = Math.max(0, nx * sunDirX + ny * sunDirY);
        var edgeRim = density < 0.36 ? (0.36 - density) * 1.65 : 0;
        var topRim = ny < -0.35 ? (-ny - 0.35) * 0.45 : 0;
        var light = bottomWarmth + rimDot * 0.52 + edgeRim * (0.45 + bottomWarmth * 0.75) + topRim * 0.28;

        // Shadowed interior core stays cool twilight slate-blue
        if (density > 0.75 && y < h * 0.78) {
          light -= 0.18;
        }
        light = Math.max(0, Math.min(0.999, light));

        // Bayer 4x4 ordered dithering across CLOUD_PAL
        var scaled = light * (CLOUD_PAL.length - 1);
        var idx = Math.floor(scaled);
        var frac = scaled - idx;
        var bayer = BAYER4[y & 3][x & 3];
        if (frac > bayer && idx < CLOUD_PAL.length - 1) idx++;

        var col = CLOUD_PAL[idx];
        var off = (y * w + x) * 4;
        data[off] = col[0];
        data[off + 1] = col[1];
        data[off + 2] = col[2];
        data[off + 3] = alpha;
      }
    }

    buf.ctx.putImageData(img, 0, 0);
    return buf.canvas;
  }

  function Boat2DPixelEngine(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.ctx.imageSmoothingEnabled = false;

    this.VW = 480;
    this.VH = 270;
    this.horizonY = 152;
    this.isPortrait = false;

    // Offscreen buffers
    this.upper = null;       // Upper sky + islands + lighthouse + skiff (reflected into water!)
    this.skyStatic = null;   // Cached Bayer-dithered sky + sun + stars
    this.waterImg = null;    // Reusable ImageData for scanline mirror reflection

    // Procedural pre-baked scenic assets
    this.cloudsFar = [];
    this.cloudsMid = [];
    this.mountains = [];
    this.islands = [];
    this.nearIslets = [];
    this.stars = [];
    this.birds = [];

    // Dynamic VFX
    this.ripples = [];
    this.splashes = [];
    this.wakePts = [];
    this.hearts = [];
    this.sparkles = [];
    this.motes = [];

    // Screen shake & hit-test tracking
    this.shakeTime = 0;
    this.shakeMag = 0;
    this.charlotteRect = { x: 0, y: 0, w: 30, h: 30 }; // in virtual pixel coords
    this.lastSkiffX = 240;
    this.lastSkiffY = 152;

    this._initWorldData();
    this.resize();
  }

  Boat2DPixelEngine.prototype._initWorldData = function () {
    var rng = mulberry32(42077);

    // 1. Towering volumetric cumulus cloud towers (far layer)
    var farSpecs = [
      { x: 20,  y: 12,  w: 150, h: 86, seed: 101 },
      { x: 200, y: 4,   w: 175, h: 96, seed: 202 },
      { x: 405, y: 16,  w: 145, h: 82, seed: 303 },
      { x: 580, y: 8,   w: 168, h: 92, seed: 404 },
      { x: 775, y: 14,  w: 155, h: 84, seed: 505 }
    ];
    for (var i = 0; i < farSpecs.length; i++) {
      var fs = farSpecs[i];
      var crng = mulberry32(fs.seed);
      var puffs = [];
      // Broad flat base puffs
      for (var b = 0; b < 7; b++) {
        puffs.push({
          x: fs.w * (0.14 + (b / 6) * 0.72) + (crng() - 0.5) * 10,
          y: fs.h * (0.76 + (crng() - 0.5) * 0.08),
          rx: 18 + crng() * 14,
          ry: 11 + crng() * 6
        });
      }
      // Mid billowing body
      for (var m = 0; m < 8; m++) {
        puffs.push({
          x: fs.w * (0.20 + (m / 7) * 0.60) + (crng() - 0.5) * 12,
          y: fs.h * (0.50 + (crng() - 0.5) * 0.16),
          rx: 16 + crng() * 13,
          ry: 14 + crng() * 10
        });
      }
      // Towering cumulus crown peaks
      for (var t = 0; t < 5; t++) {
        puffs.push({
          x: fs.w * (0.30 + (t / 4) * 0.40) + (crng() - 0.5) * 10,
          y: fs.h * (0.26 + crng() * 0.14),
          rx: 13 + crng() * 11,
          ry: 13 + crng() * 9
        });
      }
      this.cloudsFar.push({
        x: fs.x,
        yOff: fs.y,
        w: fs.w,
        h: fs.h,
        sprite: bakeCloudSprite(fs.w, fs.h, puffs, 0.35, 0.85, 1.0)
      });
    }

    // 2. Mid-altitude sunlit twilight cloud wisps
    var midSpecs = [
      { x: 60,  y: 62, w: 96,  h: 34, seed: 601 },
      { x: 260, y: 54, w: 112, h: 38, seed: 702 },
      { x: 470, y: 66, w: 90,  h: 32, seed: 803 },
      { x: 670, y: 56, w: 108, h: 36, seed: 904 }
    ];
    for (var j = 0; j < midSpecs.length; j++) {
      var ms = midSpecs[j];
      var mrng = mulberry32(ms.seed);
      var mpuffs = [];
      for (var k = 0; k < 6; k++) {
        mpuffs.push({
          x: ms.w * (0.15 + (k / 5) * 0.70),
          y: ms.h * (0.58 + (mrng() - 0.5) * 0.22),
          rx: 14 + mrng() * 10,
          ry: 7 + mrng() * 5
        });
      }
      this.cloudsMid.push({
        x: ms.x,
        yOff: ms.y,
        w: ms.w,
        h: ms.h,
        sprite: bakeCloudSprite(ms.w, ms.h, mpuffs, 0.45, 0.90, 0.92)
      });
    }

    // 3. Distant misty mountain ridges (organic multi-vertex alpine silhouettes, wrapping span = 1100)
    var mx = 0;
    while (mx < 1100) {
      var mw = 130 + Math.floor(rng() * 115);
      var mh = 24 + Math.floor(rng() * 30);
      var pts = [];
      var segsM = 8;
      var mainPeakIdx = 3 + Math.floor(rng() * 3);
      for (var sm = 0; sm <= segsM; sm++) {
        var fracM = sm / segsM;
        var baseCurve = Math.sin(fracM * Math.PI);
        var crag = (sm === mainPeakIdx) ? 1.0 : (0.62 + rng() * 0.38);
        var ph = (sm === 0 || sm === segsM) ? 0 : Math.round(baseCurve * mh * crag);
        pts.push({ x: Math.round(fracM * mw), h: ph });
      }
      this.mountains.push({ x: mx, w: mw, h: mh, pts: pts, peakIdx: mainPeakIdx });
      mx += Math.floor(mw * 0.62);
    }

    // 4. Mid-distance rocky coastal islands with dense pine tree silhouettes (span = 1400)
    var islandDefs = [
      { x: -580, w: 165, h: 28, pines: 42, cabin: false },
      { x: -340, w: 126, h: 22, pines: 32, cabin: true  },
      { x: -120, w: 152, h: 30, pines: 34, lighthouse: true }, // Iconic Lighthouse Rocky Hill!
      { x: 110,  w: 180, h: 32, pines: 46, cabin: false },
      { x: 350,  w: 140, h: 24, pines: 36, cabin: true  },
      { x: 560,  w: 168, h: 30, pines: 44, cabin: false },
      { x: 780,  w: 145, h: 26, pines: 38, cabin: false }
    ];
    for (var ii = 0; ii < islandDefs.length; ii++) {
      var id = islandDefs[ii];
      var irng = mulberry32(1500 + ii * 73);
      var trees = [];
      for (var ti = 0; ti < id.pines; ti++) {
        var frac = (ti + 0.3 + irng() * 0.4) / id.pines;
        // Leave rocky hill crown clear for lighthouse tower + cottage
        if (id.lighthouse && frac > 0.34 && frac < 0.68) continue;
        var tx = Math.round(frac * (id.w - 16) + 8);
        var th = 11 + Math.floor(irng() * 14);
        var tw = 5 + Math.floor(irng() * 4);
        trees.push({ x: tx, h: th, w: tw, shade: irng() > 0.45 ? 1 : 0 });
      }
      // Faceted rock contour points
      var rocks = [];
      var segs = 9;
      for (var s = 0; s <= segs; s++) {
        var sf = s / segs;
        var arch = Math.sin(sf * Math.PI);
        var rh = Math.round(arch * id.h * (0.78 + irng() * 0.32));
        if (id.lighthouse && sf > 0.35 && sf < 0.65) rh = Math.round(id.h * 0.95);
        rocks.push({ x: Math.round(sf * id.w), h: rh });
      }
      this.islands.push({
        x: id.x,
        w: id.w,
        h: id.h,
        lighthouse: !!id.lighthouse,
        cabin: !!id.cabin,
        trees: trees,
        rocks: rocks
      });
    }

    // 5. Near foreground rocky coastal outcrops with organic boulders & dense pines
    var isletXs = [-740, -460, -245, 70, 315, 620, 860];
    for (var ni = 0; ni < isletXs.length; ni++) {
      var nrng = mulberry32(3100 + ni * 41);
      var nw = 44 + Math.floor(nrng() * 34);
      var nh = 9 + Math.floor(nrng() * 8);
      var nTrees = [];
      var cnt = 6 + Math.floor(nrng() * 5);
      for (var nt = 0; nt < cnt; nt++) {
        var tf = (nt + 0.25 + nrng() * 0.5) / cnt;
        nTrees.push({
          x: Math.round(6 + tf * (nw - 12)),
          h: 10 + Math.floor(nrng() * 11),
          w: 5 + Math.floor(nrng() * 4)
        });
      }
      var nRocks = [];
      for (var ns = 0; ns <= 6; ns++) {
        var nsf = ns / 6;
        var nrh = (ns === 0 || ns === 6) ? 0 : Math.round(Math.sin(nsf * Math.PI) * nh * (0.72 + nrng() * 0.35));
        nRocks.push({ x: Math.round(nsf * nw), h: nrh });
      }
      this.nearIslets.push({ x: isletXs[ni], w: nw, h: nh, trees: nTrees, rocks: nRocks });
    }

    // 6. Subtle twilight stars in the upper zenith
    for (var st = 0; st < 36; st++) {
      this.stars.push({
        fx: rng(),
        fy: rng() * 0.42,
        phase: rng() * Math.PI * 2,
        bright: rng() > 0.65
      });
    }

    // 7. Distant gliding coastal seabirds
    for (var bd = 0; bd < 5; bd++) {
      this.birds.push({
        x: rng() * 600,
        y: 26 + rng() * 58,
        vx: 7 + rng() * 7,
        phase: rng() * Math.PI * 2,
        scale: rng() > 0.5 ? 1 : 0.8
      });
    }

    // 8. Ambient golden/peach twilight motes
    for (var mt = 0; mt < 20; mt++) {
      this.motes.push({
        fx: rng(),
        fy: 0.15 + rng() * 0.80,
        phase: rng() * Math.PI * 2,
        speed: 0.35 + rng() * 0.55
      });
    }
  };

  Boat2DPixelEngine.prototype.resize = function () {
    var parent = this.canvas.parentElement;
    var cw = parent ? parent.clientWidth : global.innerWidth;
    var ch = parent ? parent.clientHeight : global.innerHeight;
    if (cw < 10 || ch < 10) return;

    var aspect = cw / ch;
    this.isPortrait = aspect < 1.1;

    if (this.isPortrait) {
      // Portrait mobile: crisp square virtual pixels, wide scenic sky + mirror water
      this.VW = 240;
      this.VH = Math.max(320, Math.min(440, Math.round(this.VW / aspect)));
      this.horizonY = Math.round(this.VH * 0.57);
    } else {
      // Landscape desktop: 32-bit 270p indie pixel art (Kingdom Two Crowns / Dave the Diver)
      this.VH = 270;
      this.VW = Math.max(360, Math.min(540, Math.round(this.VH * aspect)));
      this.horizonY = Math.round(this.VH * 0.58);
    }

    this.canvas.width = this.VW;
    this.canvas.height = this.VH;
    this.ctx.imageSmoothingEnabled = false;

    this.upper = createOffscreen(this.VW, this.horizonY);
    this.skyStatic = createOffscreen(this.VW, this.horizonY);
    this.waterImg = this.ctx.createImageData(this.VW, this.VH - this.horizonY);

    this._bakeSky();
  };

  // Pre-render the Bayer-dithered golden-hour twilight sky + soft horizon sun glow
  Boat2DPixelEngine.prototype._bakeSky = function () {
    var W = this.VW;
    var H = this.horizonY;
    var img = this.skyStatic.ctx.createImageData(W, H);
    var data = img.data;

    var sunX = Math.round(W * 0.68);
    var sunY = H - 10;
    var sunRad = Math.round(Math.min(W, H) * 0.52);

    for (var y = 0; y < H; y++) {
      var t = y / Math.max(1, H - 1);
      // Find sky gradient stop pair
      var s0 = SKY_STOPS[0];
      var s1 = SKY_STOPS[SKY_STOPS.length - 1];
      for (var i = 0; i < SKY_STOPS.length - 1; i++) {
        if (t >= SKY_STOPS[i].t && t <= SKY_STOPS[i + 1].t) {
          s0 = SKY_STOPS[i];
          s1 = SKY_STOPS[i + 1];
          break;
        }
      }
      var localT = (t - s0.t) / Math.max(0.0001, s1.t - s0.t);

      for (var x = 0; x < W; x++) {
        var bayer = BAYER4[y & 3][x & 3];
        var pick = localT > bayer ? s1.rgb : s0.rgb;
        var r = pick[0];
        var g = pick[1];
        var b = pick[2];

        // Warm golden-hour sun/twilight glow radiating along the horizon
        var dx = (x - sunX) * 0.85;
        var dy = (y - sunY) * 1.15;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < sunRad) {
          var glow = Math.pow(1 - dist / sunRad, 2.1);
          if (glow > bayer * 0.85) {
            var boost = glow * 0.58;
            r = Math.min(255, Math.round(r + (255 - r) * boost));
            g = Math.min(255, Math.round(g + (216 - g) * boost));
            b = Math.min(255, Math.round(b + (142 - b) * boost * 0.85));
          }
          // Glowing golden sun disc peeking right above the horizon mist
          if (dist < 13) {
            var disc = 1 - dist / 13;
            if (disc > bayer * 0.55) {
              r = 255; g = 244; b = 204;
            }
          }
        }

        var off = (y * W + x) * 4;
        data[off] = r;
        data[off + 1] = g;
        data[off + 2] = b;
        data[off + 3] = 255;
      }
    }
    this.skyStatic.ctx.putImageData(img, 0, 0);
  };

  // =========================================================================
  // PUBLIC VFX API (Matches Scene3DEngine contract used by main.js!)
  // =========================================================================
  Boat2DPixelEngine.prototype.triggerShake = function (duration, mag) {
    this.shakeTime = Math.max(this.shakeTime, duration || 0.22);
    this.shakeMag = Math.max(this.shakeMag, (mag || 3) * 0.55);
  };

  Boat2DPixelEngine.prototype.spawnRipple = function (wx, _wz, maxR, colorHex, speed) {
    this.ripples.push({
      wx: wx,
      r: 2,
      maxR: (maxR || 4) * 5.5,
      alpha: 0.9,
      speed: (speed || 1.2) * 18,
      warm: colorHex === 0xFFB347
    });
  };

  Boat2DPixelEngine.prototype.spawnSplash = function (wx, _wy, _wz, count) {
    var n = Math.min(18, count || 10);
    for (var i = 0; i < n; i++) {
      this.splashes.push({
        wx: wx + (Math.random() - 0.5) * 6,
        y: 0,
        vx: (Math.random() - 0.5) * 34,
        vy: -(18 + Math.random() * 28),
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8
      });
    }
  };

  Boat2DPixelEngine.prototype.spawnPetHearts = function (count) {
    var n = count || 8;
    for (var i = 0; i < n; i++) {
      this.hearts.push({
        ox: (Math.random() - 0.5) * 18,
        oy: -6 - Math.random() * 6,
        vx: (Math.random() - 0.5) * 9,
        vy: -(14 + Math.random() * 11),
        life: 1.0 + Math.random() * 0.55,
        maxLife: 1.55,
        phase: Math.random() * 6.28
      });
    }
  };

  Boat2DPixelEngine.prototype.spawnCatchSparkles = function () {
    for (var i = 0; i < 16; i++) {
      var a = (i / 16) * Math.PI * 2;
      this.sparkles.push({
        ox: Math.cos(a) * 6,
        oy: -16 + Math.sin(a) * 4,
        vx: Math.cos(a) * (16 + Math.random() * 14),
        vy: Math.sin(a) * 10 - 16,
        life: 0.85 + Math.random() * 0.45,
        maxLife: 1.3,
        gold: i % 2 === 0
      });
    }
  };

  // Hit-test tap on Charlotte perched on the bow!
  Boat2DPixelEngine.prototype.hitTestCharlotte = function (clientX, clientY) {
    var rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    var vx = ((clientX - rect.left) / rect.width) * this.VW;
    var vy = ((clientY - rect.top) / rect.height) * this.VH;
    var cr = this.charlotteRect;
    // Generous touch padding around Charlotte on the bow
    var pad = 10;
    return vx >= cr.x - pad && vx <= cr.x + cr.w + pad && vy >= cr.y - pad && vy <= cr.y + cr.h + pad;
  };

  // =========================================================================
  // SCENIC PIXEL DRAWING HELPERS
  // =========================================================================
  function drawPine(ctx, cx, baseY, w, h, darkCol, midCol, rimCol) {
    var tiers = 4;
    for (var t = 0; t < tiers; t++) {
      var f0 = t / tiers;
      var f1 = (t + 1) / tiers;
      var tyTop = Math.round(baseY - h + f0 * h * 0.72);
      var tyBot = Math.round(baseY - h + f1 * h * 0.88 + 2);
      var halfW = Math.max(1, Math.round((w * 0.5) * (0.35 + f1 * 0.75)));
      for (var py = tyTop; py <= tyBot; py++) {
        var pf = (py - tyTop) / Math.max(1, tyBot - tyTop);
        var span = Math.max(1, Math.round(halfW * pf));
        ctx.fillStyle = darkCol;
        ctx.fillRect(cx - span, py, span * 2 + 1, 1);
        // Mid-tone cool foliage on inner side
        if (span >= 2) {
          ctx.fillStyle = midCol;
          ctx.fillRect(cx, py, span, 1);
        }
        // Subtle warm golden-hour rim pixel on sun-facing right edge
        if (rimCol && pf > 0.25 && ((py + cx) & 1) === 0) {
          ctx.fillStyle = rimCol;
          ctx.fillRect(cx + span, py, 1, 1);
        }
      }
    }
    // Trunk stub
    ctx.fillStyle = "#101720";
    ctx.fillRect(cx, baseY - 2, 1, 3);
  }

  function drawLighthouse(ctx, lx, baseY, time) {
    // Sweeping volumetric twilight beacon beam (subtle translucent warm cone)
    var sweep = Math.sin(time * 0.85);
    var beamDir = sweep >= 0 ? 1 : -1;
    var beamReach = Math.round(58 + Math.abs(sweep) * 52);
    var lanternY = baseY - 34;

    ctx.save();
    ctx.fillStyle = "rgba(255, 224, 148, 0.14)";
    ctx.beginPath();
    ctx.moveTo(lx + 1, lanternY);
    ctx.lineTo(lx + beamDir * beamReach, lanternY - 14 - Math.round(Math.abs(sweep) * 6));
    ctx.lineTo(lx + beamDir * beamReach, lanternY + 7);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(255, 240, 190, 0.16)";
    ctx.beginPath();
    ctx.moveTo(lx + 1, lanternY);
    ctx.lineTo(lx + beamDir * Math.round(beamReach * 0.55), lanternY - 6);
    ctx.lineTo(lx + beamDir * Math.round(beamReach * 0.55), lanternY + 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Stone foundation plinth
    ctx.fillStyle = "#2A3442";
    ctx.fillRect(lx - 7, baseY - 4, 15, 5);
    ctx.fillStyle = "#485466";
    ctx.fillRect(lx - 5, baseY - 4, 11, 2);

    // Keeper's little cozy cottage beside the lighthouse
    ctx.fillStyle = "#2A3444";
    ctx.fillRect(lx + 8, baseY - 10, 14, 9);
    ctx.fillStyle = "#D4C6AE";
    ctx.fillRect(lx + 9, baseY - 9, 12, 7);
    ctx.fillStyle = "#8C95A2"; // cool shaded side
    ctx.fillRect(lx + 9, baseY - 9, 5, 7);
    // Red gabled roof
    ctx.fillStyle = "#8F2B2E";
    ctx.fillRect(lx + 7, baseY - 12, 16, 3);
    ctx.fillStyle = "#B83B3E";
    ctx.fillRect(lx + 9, baseY - 13, 12, 2);
    // Warm glowing cottage windows
    ctx.fillStyle = "#FFD16E";
    ctx.fillRect(lx + 11, baseY - 7, 2, 2);
    ctx.fillRect(lx + 16, baseY - 7, 2, 2);

    // Tapered classic red-and-white striped lighthouse tower (height 28px)
    var towerH = 28;
    for (var ty = 0; ty < towerH; ty++) {
      var frac = ty / towerH; // 0 = base, 1 = top
      var halfW = Math.round(5.5 - frac * 2.1);
      var py = baseY - 4 - ty;
      var stripe = Math.floor(ty / 5) % 2; // 0 = white, 1 = red

      var colShadow = stripe === 0 ? "#7B8696" : "#6E232B";
      var colMid    = stripe === 0 ? "#DFD5C3" : "#B83539";
      var colRim    = stripe === 0 ? "#FFF1D4" : "#E0524C";

      // Full span shadow
      ctx.fillStyle = colShadow;
      ctx.fillRect(lx - halfW, py, halfW * 2 + 1, 1);
      // Mid-lit center + right
      ctx.fillStyle = colMid;
      ctx.fillRect(lx - Math.max(0, halfW - 2), py, halfW * 2 - 1, 1);
      // Warm golden-hour rim highlight on sun-facing right edge
      ctx.fillStyle = colRim;
      ctx.fillRect(lx + halfW - 1, py, 2, 1);
    }

    // Tiny dark stairwell windows on tower
    ctx.fillStyle = "#1D2634";
    ctx.fillRect(lx, baseY - 13, 1, 2);
    ctx.fillRect(lx, baseY - 23, 1, 2);

    // Iron gallery balcony & railing
    ctx.fillStyle = "#1A222E";
    ctx.fillRect(lx - 5, baseY - 33, 11, 2);
    ctx.fillStyle = "#3E4C5E";
    ctx.fillRect(lx - 5, baseY - 34, 11, 1);

    // Lantern glass room + glowing warm amber beacon core
    ctx.fillStyle = "#2A3442";
    ctx.fillRect(lx - 3, baseY - 38, 7, 5);
    var pulse = 0.8 + Math.sin(time * 2.4) * 0.2;
    ctx.fillStyle = pulse > 0.88 ? "#FFF8D0" : "#FFD97D";
    ctx.fillRect(lx - 2, baseY - 37, 5, 3);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(lx, baseY - 36, 1, 1);

    // Conical red cupola roof + lightning finial
    ctx.fillStyle = "#8C262B";
    ctx.fillRect(lx - 4, baseY - 39, 9, 1);
    ctx.fillStyle = "#B83539";
    ctx.fillRect(lx - 3, baseY - 40, 7, 1);
    ctx.fillRect(lx - 2, baseY - 41, 5, 1);
    ctx.fillStyle = "#E0524C";
    ctx.fillRect(lx - 1, baseY - 42, 3, 1);
    ctx.fillStyle = "#FCE4A8";
    ctx.fillRect(lx, baseY - 44, 1, 2);
  }

  // Draw crisp 32-bit side-profile Center-Console Skiff + Fisherman + Charlotte on the Bow!
  Boat2DPixelEngine.prototype._drawSkiffAndCrew = function (ctx, sx, waterlineY, state, save, time) {
    var bm = state.boat;
    var facing = bm.facing || 1;
    var bob = Math.round(Math.sin(bm.bobPhase) * 1.15);
    var by = waterlineY + bob;

    ctx.save();
    ctx.translate(Math.round(sx), by);
    if (facing < 0) ctx.scale(-1, 1);

    // ---- 1. OUTBOARD MOTOR (Stern = left side, x = -30..-23) ----
    ctx.fillStyle = "#18212B"; // outline / shaft
    ctx.fillRect(-30, -14, 7, 10);
    ctx.fillRect(-27, -4, 3, 6);
    ctx.fillStyle = "#2E3B4A"; // motor cowling
    ctx.fillRect(-29, -13, 5, 8);
    ctx.fillStyle = "#56687A"; // metallic top highlight
    ctx.fillRect(-29, -13, 4, 2);
    ctx.fillStyle = "#C84B45"; // trim stripe on outboard
    ctx.fillRect(-29, -9, 5, 1);

    // ---- 2. CENTER CONSOLE & WINDSHIELD (x = -6..7) ----
    // Console body
    ctx.fillStyle = "#23303E";
    ctx.fillRect(-5, -18, 11, 12);
    ctx.fillStyle = "#DCD2BC";
    ctx.fillRect(-4, -17, 9, 10);
    ctx.fillStyle = "#B3A690"; // cool side shading
    ctx.fillRect(-4, -17, 3, 10);
    ctx.fillStyle = "#F7E5BC"; // warm golden rim on front edge
    ctx.fillRect(4, -17, 1, 10);
    // Grab rail & angled glass windshield
    ctx.fillStyle = "#3A4E60";
    ctx.fillRect(-3, -22, 8, 5);
    ctx.fillStyle = "#88B9C9";
    ctx.fillRect(-2, -21, 6, 3);
    ctx.fillStyle = "#FCE4A8"; // golden reflection glint on windshield
    ctx.fillRect(2, -21, 2, 1);
    // Steering wheel facing helm
    ctx.fillStyle = "#1A222C";
    ctx.fillRect(-7, -15, 2, 5);

    // ---- 3. PIXELATED FISHERMAN AT THE HELM (x = -16..-7) ----
    // Legs (denim)
    ctx.fillStyle = "#22344A";
    ctx.fillRect(-14, -12, 5, 6);
    ctx.fillStyle = "#344E6B";
    ctx.fillRect(-12, -12, 2, 6);
    // Cozy olive/slate hooded jacket
    ctx.fillStyle = "#1F2B28";
    ctx.fillRect(-16, -21, 8, 10);
    ctx.fillStyle = "#3E5449";
    ctx.fillRect(-15, -20, 6, 8);
    ctx.fillStyle = "#5B7466"; // shoulder light
    ctx.fillRect(-14, -20, 4, 3);
    ctx.fillStyle = "#E6A872"; // subtle golden-hour rim on front
    ctx.fillRect(-9, -19, 1, 5);
    // Arm reaching to wheel or rod
    ctx.fillStyle = "#3E5449";
    ctx.fillRect(-10, -17, 4, 3);
    ctx.fillStyle = "#E3B48F"; // hand
    ctx.fillRect(-7, -16, 2, 2);
    // Head & face
    ctx.fillStyle = "#C99672";
    ctx.fillRect(-14, -26, 5, 5);
    ctx.fillStyle = "#E8BA94";
    ctx.fillRect(-12, -25, 3, 4);
    ctx.fillStyle = "#1D232A"; // eye
    ctx.fillRect(-10, -24, 1, 1);
    // Weathered crimson fishing cap
    ctx.fillStyle = "#7D282B";
    ctx.fillRect(-15, -28, 7, 3);
    ctx.fillStyle = "#B33B3D";
    ctx.fillRect(-14, -28, 5, 2);
    ctx.fillStyle = "#D4574F"; // visor facing forward
    ctx.fillRect(-10, -26, 4, 1);

    // Fishing rod (stowed upright when cruising, angled forward when anchored/fishing!)
    if (bm.anchored || state.view === "bb") {
      var rodBend = state.fishPhase === "reeling" ? Math.sin(time * 22) * 2.2 + 4
        : state.fishPhase === "strike" ? 5 : 0;
      ctx.strokeStyle = "#3B2F2A";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-7, -16);
      ctx.quadraticCurveTo(10, -28, 28, -26 + rodBend);
      ctx.stroke();
      ctx.fillStyle = "#E6C78A"; // rod tip glint
      ctx.fillRect(27, Math.round(-26 + rodBend), 2, 1);
    } else {
      // Stowed rod angled back from console rod-holder
      ctx.strokeStyle = "#3B2F2A";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-3, -15);
      ctx.lineTo(-10, -33);
      ctx.stroke();
    }

    // ---- 4. CHARLOTTE PERCHED PROUDLY ON THE BOW! (x = 12..27, y = -23..-7) ----
    var isPet = bm.petTimer > 0 || bm.barkTimer > 0;
    var wag = Math.round(Math.sin(time * (isPet ? 18 : 6.5)) * 1.6);
    var headLift = isPet ? -1 : 0;
    var outfitId = save.equippedOutfit || "fit_collar";
    var toyId = save.equippedToy || "toy_none";

    // Feathery plume tail (wagging behind her toward console!)
    ctx.fillStyle = "#9C6A34";
    ctx.fillRect(9, -12 + wag, 4, 3);
    ctx.fillStyle = "#E3B878";
    ctx.fillRect(8, -13 + wag, 4, 2);
    ctx.fillStyle = "#F4E2C4";
    ctx.fillRect(7, -13 + wag, 2, 2);

    // Seated body (black-and-sable saddle over warm golden-tan haunch & cream chest)
    ctx.fillStyle = "#2A2424"; // dark outline base
    ctx.fillRect(11, -15, 11, 8);
    ctx.fillStyle = "#C98D46"; // golden-tan body
    ctx.fillRect(12, -14, 9, 6);
    ctx.fillStyle = "#2C2B32"; // authentic black-and-sable saddle on back!
    ctx.fillRect(12, -15, 6, 4);
    ctx.fillStyle = "#5B4632"; // sable edge blend
    ctx.fillRect(13, -12, 5, 2);
    // Cream chest & sturdy front legs perched on bow deck
    ctx.fillStyle = "#F0DEC0";
    ctx.fillRect(19, -14, 3, 7);
    ctx.fillRect(17, -9, 2, 2);
    ctx.fillStyle = "#FFFFFF"; // warm paw highlight
    ctx.fillRect(21, -8, 2, 1);

    // Equipped Outfit on Charlotte's torso
    if (outfitId === "fit_rain") {
      ctx.fillStyle = "#C99628";
      ctx.fillRect(12, -15, 9, 6);
      ctx.fillStyle = "#F4CC4C";
      ctx.fillRect(13, -15, 7, 4);
      ctx.fillStyle = "#FFF0A0";
      ctx.fillRect(18, -15, 2, 3);
    } else if (outfitId === "fit_sweater") {
      ctx.fillStyle = "#C8B89E";
      ctx.fillRect(12, -15, 9, 6);
      ctx.fillStyle = "#F2E9D8";
      ctx.fillRect(13, -15, 7, 4);
      ctx.fillStyle = "#B89A74"; // cable knit pattern
      ctx.fillRect(14, -13, 5, 1);
    } else if (outfitId === "fit_plaid") {
      ctx.fillStyle = "#9E2A2E";
      ctx.fillRect(17, -14, 5, 4);
      ctx.fillStyle = "#D44044";
      ctx.fillRect(18, -14, 3, 3);
      ctx.fillStyle = "#223044"; // navy check
      ctx.fillRect(19, -13, 1, 2);
    } else if (outfitId === "fit_lifevest") {
      ctx.fillStyle = "#D94E12";
      ctx.fillRect(12, -15, 9, 6);
      ctx.fillStyle = "#FF6E24";
      ctx.fillRect(13, -15, 7, 5);
      ctx.fillStyle = "#EEF6FA"; // reflective safety strap
      ctx.fillRect(13, -13, 7, 1);
    } else if (outfitId === "fit_camo") {
      ctx.fillStyle = "#485434";
      ctx.fillRect(12, -15, 9, 6);
      ctx.fillStyle = "#6C7A4D";
      ctx.fillRect(13, -15, 7, 4);
      ctx.fillStyle = "#94845B"; // tan camo patch
      ctx.fillRect(14, -14, 2, 2);
      ctx.fillRect(18, -13, 2, 2);
    } else if (outfitId === "fit_hoodie") {
      ctx.fillStyle = "#8C1A22";
      ctx.fillRect(12, -15, 9, 6);
      ctx.fillStyle = "#C42A36";
      ctx.fillRect(13, -15, 7, 4);
      ctx.fillStyle = "#A3202A"; // folded hood at neck
      ctx.fillRect(14, -16, 4, 2);
    }

    // Glowing Pink LED Collar (#FF4DA6) + Gold Heart Tag!
    ctx.fillStyle = "#B8246E";
    ctx.fillRect(17, -15, 5, 2);
    ctx.fillStyle = "#FF4DA6";
    ctx.fillRect(18, -15, 4, 2);
    ctx.fillStyle = "#FFD878"; // collar tag
    ctx.fillRect(21, -13, 1, 1);

    // Head in crisp side profile looking forward over the water
    var hy = -21 + headLift;
    ctx.fillStyle = "#9A652E"; // outline / back of head
    ctx.fillRect(16, hy, 8, 6);
    ctx.fillStyle = "#DF9F4E"; // warm golden-tan fur
    ctx.fillRect(17, hy, 6, 5);
    ctx.fillStyle = "#F5C97B"; // sunlit crown highlight
    ctx.fillRect(18, hy, 4, 2);
    // Side-folded floppy shepherd ear
    ctx.fillStyle = "#6B4320";
    ctx.fillRect(16, hy + 1, 3, 4);
    ctx.fillStyle = "#9E6A34";
    ctx.fillRect(17, hy + 1, 2, 3);
    // Dark charcoal muzzle & nose pointing forward!
    ctx.fillStyle = "#322F36";
    ctx.fillRect(22, hy + 2, 4, 3);
    ctx.fillStyle = "#18171C"; // nose tip
    ctx.fillRect(25, hy + 2, 1, 2);
    // Expressive dark eye + highlight
    ctx.fillStyle = "#18171C";
    ctx.fillRect(21, hy + 1, 1, 2);
    ctx.fillStyle = "#FFF4D6";
    ctx.fillRect(21, hy + 1, 1, 1);
    // Happy pink tongue when petted / excited
    if (isPet) {
      ctx.fillStyle = "#FF6BA8";
      ctx.fillRect(23, hy + 5, 2, 2);
    }

    // Captain's Cap outfit on Charlotte's head
    if (outfitId === "fit_cap") {
      ctx.fillStyle = "#1E2D42";
      ctx.fillRect(17, hy - 2, 6, 2);
      ctx.fillStyle = "#F5F0E4";
      ctx.fillRect(17, hy - 3, 6, 2);
      ctx.fillStyle = "#16202E"; // cap visor
      ctx.fillRect(21, hy - 1, 4, 1);
      ctx.fillStyle = "#F6C958"; // gold badge
      ctx.fillRect(20, hy - 2, 1, 1);
    } else if (outfitId === "fit_beanie") {
      ctx.fillStyle = "#1B442A";
      ctx.fillRect(17, hy - 1, 6, 2);
      ctx.fillStyle = "#2E6D45";
      ctx.fillRect(18, hy - 3, 4, 2);
      ctx.fillStyle = "#F2EAD8"; // cozy cream pom-pom
      ctx.fillRect(19, hy - 4, 2, 2);
    }

    // Equipped Lucky Toy resting beside Charlotte on the bow!
    if (toyId && toyId !== "toy_none") {
      if (toyId === "toy_softball") {
        ctx.fillStyle = "#E8C038";
        ctx.fillRect(7, -10, 3, 3);
        ctx.fillStyle = "#FFF098";
        ctx.fillRect(8, -10, 1, 1);
      } else if (toyId === "toy_bass") {
        ctx.fillStyle = "#3E8C4E";
        ctx.fillRect(6, -10, 5, 3);
        ctx.fillStyle = "#88D47C";
        ctx.fillRect(7, -9, 3, 1);
      } else if (toyId === "toy_rope") {
        ctx.fillStyle = "#C84242";
        ctx.fillRect(6, -9, 5, 2);
        ctx.fillStyle = "#F0E4CE";
        ctx.fillRect(7, -9, 1, 2);
        ctx.fillRect(9, -9, 1, 2);
      } else if (toyId === "toy_duck") {
        ctx.fillStyle = "#F5C642";
        ctx.fillRect(7, -11, 4, 4);
        ctx.fillStyle = "#E6722E";
        ctx.fillRect(11, -10, 1, 1);
      } else if (toyId === "toy_frisbee") {
        ctx.fillStyle = "#32A8E8";
        ctx.fillRect(6, -10, 6, 2);
        ctx.fillStyle = "#F4F7FA";
        ctx.fillRect(7, -10, 4, 1);
      } else if (toyId === "toy_trout") {
        ctx.fillStyle = "#3B9E8C";
        ctx.fillRect(6, -10, 6, 3);
        ctx.fillStyle = "#E87A90";
        ctx.fillRect(7, -9, 4, 1);
      } else if (toyId === "toy_beaver") {
        ctx.fillStyle = "#7A4E2D";
        ctx.fillRect(7, -11, 4, 3);
        ctx.fillStyle = "#2F2520";
        ctx.fillRect(5, -9, 2, 1);
      } else if (toyId === "toy_goldball") {
        ctx.fillStyle = "#FFD147";
        ctx.fillRect(7, -11, 4, 4);
        ctx.fillStyle = "#FFF8D6";
        ctx.fillRect(8, -10, 2, 1);
      }
    }

    // ---- 5. SKIFF HULL (Side Profile, x = -25..31, y = -8..1) ----
    // Upper wooden gunwale rub-rail
    ctx.fillStyle = "#5C3D25";
    ctx.fillRect(-25, -8, 56, 2);
    ctx.fillStyle = "#8C603C";
    ctx.fillRect(-24, -8, 54, 1);

    // Cream / weathered white hull side (tapered bow on right!)
    ctx.fillStyle = "#DFD6C0";
    ctx.fillRect(-24, -6, 53, 3);
    ctx.fillStyle = "#F5E8C8"; // warm sunlit upper rim
    ctx.fillRect(-22, -6, 50, 1);
    // Pointed skiff bow prow
    ctx.fillStyle = "#DFD6C0";
    ctx.fillRect(29, -7, 3, 2);
    ctx.fillRect(28, -5, 3, 2);

    // Classic slate-crimson waterline trim stripe
    ctx.fillStyle = "#9C3438";
    ctx.fillRect(-23, -3, 51, 2);
    ctx.fillStyle = "#C84B4A";
    ctx.fillRect(12, -3, 16, 1);

    // Dark shaded lower hull sitting in the waterline
    ctx.fillStyle = "#22303E";
    ctx.fillRect(-22, -1, 48, 2);
    ctx.fillStyle = "#364A5E";
    ctx.fillRect(-20, -1, 44, 1);

    // Warm glowing amber bow lantern right on the stem!
    ctx.fillStyle = "#2A2420";
    ctx.fillRect(27, -11, 3, 4);
    ctx.fillStyle = "#FFD670";
    ctx.fillRect(28, -10, 2, 2);
    ctx.fillStyle = "#FFF8D4";
    ctx.fillRect(28, -10, 1, 1);
    // Soft warm lantern glow halo
    ctx.fillStyle = "rgba(255, 200, 100, 0.22)";
    ctx.fillRect(25, -13, 8, 8);

    ctx.restore();

    // Update Charlotte screen-space hitbox for tap-to-pet!
    if (facing >= 0) {
      this.charlotteRect = { x: sx + 8, y: by - 24, w: 20, h: 18 };
    } else {
      this.charlotteRect = { x: sx - 28, y: by - 24, w: 20, h: 18 };
    }
  };

  // =========================================================================
  // REAL-TIME KINGDOM-STYLE SCANLINE MIRROR WATER REFLECTION ENGINE
  // =========================================================================
  Boat2DPixelEngine.prototype._renderMirrorWater = function (time, worldX) {
    var W = this.VW;
    var H = this.VH;
    var hy = this.horizonY;
    var waterH = H - hy;

    var upperData = this.upper.ctx.getImageData(0, 0, W, hy).data;
    var out = this.waterImg.data;
    var sunX = Math.round(W * 0.68);

    // Deep cool twilight water tint target (#112436)
    var tintR = 17, tintG = 36, tintB = 54;

    for (var dy = 0; dy < waterH; dy++) {
      var depthF = dy / Math.max(1, waterH - 1);
      // Mirror source row from upper buffer (compressed slightly near horizon for natural perspective)
      var srcY = hy - 1 - Math.floor(dy * (0.94 + depthF * 0.06));
      if (srcY < 0) srcY = 0;
      if (srcY >= hy) srcY = hy - 1;

      // Calm horizontal sine-wave pixel ripple displacement (increases gently away from horizon)
      var amp = 0.55 + depthF * 3.1;
      var wave = Math.sin(dy * 0.42 - time * 2.5 + worldX * 0.025) * amp
               + Math.sin(dy * 0.95 + time * 3.8) * (0.35 + depthF * 0.65);
      var shift = Math.round(wave);

      // Twilight water tint blend (glassier near horizon, deeper slate-blue toward foreground)
      var blend = 0.16 + depthF * 0.34;
      var invBlend = 1 - blend;

      // Subtle dark ripple trough bands
      var bandShade = (Math.sin(dy * 0.65 - time * 2.2) > 0.72) ? 0.91 : 1.0;

      // Sun-path golden shimmer band width increases slightly with depth
      var sunHalfW = 10 + depthF * 34;

      var srcRowOff = srcY * W * 4;
      var dstRowOff = dy * W * 4;

      for (var x = 0; x < W; x++) {
        var sx = x + shift;
        if (sx < 0) sx = 0;
        else if (sx >= W) sx = W - 1;

        var sOff = srcRowOff + sx * 4;
        var r = (upperData[sOff] * invBlend + tintR * blend) * bandShade;
        var g = (upperData[sOff + 1] * invBlend + tintG * blend) * bandShade;
        var b = (upperData[sOff + 2] * invBlend + tintB * blend) * bandShade;

        // Shimmering golden-amber sun-path specular pixels on calm ripples
        var dxSun = Math.abs(x - sunX);
        if (dxSun < sunHalfW) {
          var spark = Math.sin(x * 0.37 + dy * 1.15 - time * 3.4) * Math.cos(x * 0.19 - dy * 0.7 + time * 2.1);
          var thresh = 0.62 + (dxSun / sunHalfW) * 0.32;
          if (spark > thresh) {
            r = Math.min(255, r + 95);
            g = Math.min(255, g + 74);
            b = Math.min(255, b + 36);
          }
        }

        // Crisp 1px luminous twilight horizon waterline seam
        if (dy === 0) {
          r = Math.min(255, r * 0.85 + 36);
          g = Math.min(255, g * 0.85 + 42);
          b = Math.min(255, b * 0.85 + 46);
        }

        var dOff = dstRowOff + x * 4;
        out[dOff] = r;
        out[dOff + 1] = g;
        out[dOff + 2] = b;
        out[dOff + 3] = 255;
      }
    }

    this.ctx.putImageData(this.waterImg, 0, hy);
  };

  // =========================================================================
  // MAIN UPDATE & RENDER FRAME
  // =========================================================================
  Boat2DPixelEngine.prototype.updateAndRender = function (dt, state, save) {
    var time = state.time;
    var bm = state.boat;
    var W = this.VW;
    var H = this.VH;
    var hy = this.horizonY;
    var uctx = this.upper.ctx;

    // Camera worldX smoothly follows boat horizontal position
    var camX = bm.x;
    var skiffScreenX = Math.round(W * 0.5);
    var skiffWaterY = hy;
    this.lastSkiffX = skiffScreenX;
    this.lastSkiffY = skiffWaterY;

    // Update subtle screen shake
    var shakeX = 0, shakeY = 0;
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      shakeX = Math.round((Math.random() - 0.5) * 2 * this.shakeMag);
      shakeY = Math.round((Math.random() - 0.5) * 2 * this.shakeMag);
    }

    // Spawn subtle white pixel wake behind stern when moving
    if (!bm.anchored && Math.abs(bm.speed) > 4) {
      var sternWX = bm.x - (bm.facing || 1) * 28;
      if (Math.random() < dt * 28) {
        this.wakePts.push({
          wx: sternWX + (Math.random() - 0.5) * 4,
          dy: 1 + Math.floor(Math.random() * 3),
          life: 1.5 + Math.random() * 0.7,
          maxLife: 2.2,
          w: 3 + Math.floor(Math.random() * 5)
        });
      }
    }

    // Update dynamic VFX
    for (var ri = this.ripples.length - 1; ri >= 0; ri--) {
      var rp = this.ripples[ri];
      rp.r += rp.speed * dt;
      rp.alpha = Math.max(0, 1 - rp.r / rp.maxR);
      if (rp.r >= rp.maxR) this.ripples.splice(ri, 1);
    }
    for (var si = this.splashes.length - 1; si >= 0; si--) {
      var sp = this.splashes[si];
      sp.wx += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 88 * dt;
      sp.life -= dt;
      if (sp.life <= 0) this.splashes.splice(si, 1);
    }
    for (var wi = this.wakePts.length - 1; wi >= 0; wi--) {
      var wp = this.wakePts[wi];
      wp.life -= dt;
      wp.dy += dt * 3.8;
      if (wp.life <= 0) this.wakePts.splice(wi, 1);
    }
    for (var hi = this.hearts.length - 1; hi >= 0; hi--) {
      var ht = this.hearts[hi];
      ht.ox += (ht.vx + Math.sin(time * 5 + ht.phase) * 5) * dt;
      ht.oy += ht.vy * dt;
      ht.life -= dt;
      if (ht.life <= 0) this.hearts.splice(hi, 1);
    }
    for (var ki = this.sparkles.length - 1; ki >= 0; ki--) {
      var sk = this.sparkles[ki];
      sk.ox += sk.vx * dt;
      sk.oy += sk.vy * dt;
      sk.vy += 24 * dt;
      sk.life -= dt;
      if (sk.life <= 0) this.sparkles.splice(ki, 1);
    }

    // =======================================================================
    // PASS 1: RENDER ENTIRE UPPER WORLD TO OFFSCREEN BUFFER (y = 0..horizonY)
    // =======================================================================
    // 1a. Cached Bayer-dithered golden-hour twilight sky
    uctx.drawImage(this.skyStatic.canvas, 0, 0);

    // 1b. Faint twinkling twilight stars in upper zenith
    for (var st = 0; st < this.stars.length; st++) {
      var star = this.stars[st];
      var tw = 0.45 + 0.55 * Math.sin(time * 1.9 + star.phase);
      if (tw > 0.35) {
        uctx.fillStyle = star.bright
          ? ("rgba(255, 240, 210, " + (tw * 0.72).toFixed(2) + ")")
          : ("rgba(195, 214, 240, " + (tw * 0.48).toFixed(2) + ")");
        uctx.fillRect(Math.round(star.fx * W), Math.round(star.fy * hy), 1, 1);
      }
    }

    // 1c. Towering volumetric pixel clouds (far layer — slow parallax + drift)
    var farSpan = 960;
    var farShift = camX * 0.06 + time * 1.1;
    for (var cf = 0; cf < this.cloudsFar.length; cf++) {
      var c = this.cloudsFar[cf];
      var cx = (((c.x - farShift) % farSpan) + farSpan) % farSpan - 180;
      var cy = Math.max(2, Math.round(hy - c.h - 22 - (c.yOff * 0.45)));
      if (cx + c.w > 0 && cx < W) {
        uctx.drawImage(c.sprite, Math.round(cx), cy);
      }
    }

    // 1d. Mid-altitude warm sunlit cloud wisps (+ high twilight cloud deck on portrait for balanced sky!)
    var midSpan = 880;
    var midShift = camX * 0.12 + time * 2.1;
    for (var cm = 0; cm < this.cloudsMid.length; cm++) {
      var mc = this.cloudsMid[cm];
      var mcx = (((mc.x - midShift) % midSpan) + midSpan) % midSpan - 120;
      var mcy = Math.round(hy - mc.h - 26 + (mc.yOff - 55) * 0.4);
      if (mcx + mc.w > 0 && mcx < W) {
        uctx.drawImage(mc.sprite, Math.round(mcx), mcy);
      }
      if (this.isPortrait && (cm % 2 === 0)) {
        var hcx = (((mc.x + 190 - farShift * 0.65) % midSpan) + midSpan) % midSpan - 120;
        var hcy = Math.round(hy * 0.24 + (cm * 9));
        if (hcx + mc.w > 0 && hcx < W) {
          uctx.save();
          uctx.globalAlpha = 0.55;
          uctx.drawImage(mc.sprite, Math.round(hcx), hcy);
          uctx.restore();
        }
      }
    }

    // 1e. Distant gliding coastal seabirds
    for (var bi = 0; bi < this.birds.length; bi++) {
      var bd = this.birds[bi];
      var bx = (((bd.x + time * bd.vx - camX * 0.18) % (W + 80)) + (W + 80)) % (W + 80) - 40;
      var byB = Math.round(bd.y * (hy / 160));
      var wing = Math.sin(time * 6.5 + bd.phase) > 0 ? -1 : 1;
      uctx.fillStyle = "#263348";
      uctx.fillRect(Math.round(bx), byB, 1, 1);
      uctx.fillRect(Math.round(bx) - 2, byB + wing, 2, 1);
      uctx.fillRect(Math.round(bx) + 1, byB + wing, 2, 1);
    }

    // 1f. Far misty mountain layers (organic multi-ridge alpine silhouettes, 0.14x parallax)
    var mtnSpan = 1100;
    var mtnShift = camX * 0.14;
    for (var mi = 0; mi < this.mountains.length; mi++) {
      var mt = this.mountains[mi];
      var mx0 = (((mt.x - mtnShift) % mtnSpan) + mtnSpan) % mtnSpan - 180;
      if (mx0 + mt.w < 0 || mx0 > W) continue;

      // Full shaded mountain ridge (cool misty slate-blue)
      uctx.fillStyle = "#273A54";
      uctx.beginPath();
      uctx.moveTo(Math.round(mx0), hy);
      for (var mp = 0; mp < mt.pts.length; mp++) {
        uctx.lineTo(Math.round(mx0 + mt.pts[mp].x), hy - mt.pts[mp].h);
      }
      uctx.lineTo(Math.round(mx0 + mt.w), hy);
      uctx.closePath();
      uctx.fill();

      // Sun-facing warm-lit right ridge flank
      var pk = mt.pts[mt.peakIdx];
      uctx.fillStyle = "#3A4E6A";
      uctx.beginPath();
      uctx.moveTo(Math.round(mx0 + pk.x), hy - pk.h);
      for (var mp2 = mt.peakIdx + 1; mp2 < mt.pts.length; mp2++) {
        uctx.lineTo(Math.round(mx0 + mt.pts[mp2].x), hy - mt.pts[mp2].h);
      }
      uctx.lineTo(Math.round(mx0 + pk.x + 12), hy);
      uctx.closePath();
      uctx.fill();

      // Soft twilight atmospheric mist fading the mountain base
      uctx.fillStyle = "rgba(198, 138, 120, 0.18)";
      uctx.fillRect(Math.round(mx0), hy - 8, mt.w, 8);
      uctx.fillStyle = "rgba(232, 168, 122, 0.14)";
      uctx.fillRect(Math.round(mx0), hy - 3, mt.w, 3);
    }

    // 1g. Mid-distance rocky coastal islands with dense pine silhouettes & LIGHTHOUSE! (0.36x parallax)
    for (var ii = 0; ii < this.islands.length; ii++) {
      var isl = this.islands[ii];
      var ix = Math.round(W * 0.5 + (isl.x - camX * 0.36));
      if (ix + isl.w < -40 || ix > W + 40) continue;

      // Dense pine silhouettes along island ridge
      for (var ti = 0; ti < isl.trees.length; ti++) {
        var tr = isl.trees[ti];
        // Interpolate rock height under tree
        var rockH = Math.round(Math.sin((tr.x / isl.w) * Math.PI) * isl.h * 0.78);
        var darkC = tr.shade ? "#111D28" : "#152430";
        var midC  = tr.shade ? "#1B2E3C" : "#223846";
        var rimC  = tr.shade ? "#B5825E" : null;
        drawPine(uctx, ix + tr.x, hy - rockH + 2, tr.w, tr.h, darkC, midC, rimC);
      }

      // Rocky granite island mass
      uctx.fillStyle = "#1B2836";
      uctx.beginPath();
      uctx.moveTo(ix, hy);
      for (var ri2 = 0; ri2 < isl.rocks.length; ri2++) {
        uctx.lineTo(ix + isl.rocks[ri2].x, hy - isl.rocks[ri2].h);
      }
      uctx.lineTo(ix + isl.w, hy);
      uctx.closePath();
      uctx.fill();

      // Faceted rocky cliff highlights & warm golden rim on right-facing granite ledges
      for (var ri3 = 1; ri3 < isl.rocks.length - 1; ri3++) {
        var rpt = isl.rocks[ri3];
        if (rpt.h > 8) {
          uctx.fillStyle = "#2A3B4E";
          uctx.fillRect(ix + rpt.x - 4, hy - rpt.h + 2, 9, Math.min(8, rpt.h - 3));
          uctx.fillStyle = "#7D6B68"; // warm twilight rock highlight
          uctx.fillRect(ix + rpt.x + 2, hy - rpt.h + 2, 3, 2);
        }
      }

      // Cozy tiny glowing distant cabin light
      if (isl.cabin) {
        var cabX = ix + Math.round(isl.w * 0.55);
        var cabY = hy - Math.round(isl.h * 0.72);
        uctx.fillStyle = "#1A222C";
        uctx.fillRect(cabX, cabY - 4, 6, 4);
        uctx.fillStyle = "#FFD16E";
        uctx.fillRect(cabX + 2, cabY - 2, 2, 1);
      }

      // Iconic Red-and-White Striped Lighthouse on Rocky Hill!
      if (isl.lighthouse) {
        var lhX = ix + Math.round(isl.w * 0.46);
        var lhBaseY = hy - Math.round(isl.h * 0.90);
        drawLighthouse(uctx, lhX, lhBaseY, time);
      }
    }

    // 1h. Near foreground rocky coastal outcrops (0.64x parallax)
    for (var ni = 0; ni < this.nearIslets.length; ni++) {
      var nis = this.nearIslets[ni];
      var nix = Math.round(W * 0.5 + (nis.x - camX * 0.64));
      if (nix + nis.w < -20 || nix > W + 20) continue;

      for (var nti = 0; nti < nis.trees.length; nti++) {
        var ntr = nis.trees[nti];
        drawPine(uctx, nix + ntr.x, hy - nis.h + 3, ntr.w, ntr.h, "#0E1822", "#172733", "#C78D60");
      }
      uctx.fillStyle = "#15212E";
      uctx.beginPath();
      uctx.moveTo(nix, hy);
      for (var nri = 0; nri < nis.rocks.length; nri++) {
        uctx.lineTo(nix + nis.rocks[nri].x, hy - nis.rocks[nri].h);
      }
      uctx.lineTo(nix + nis.w, hy);
      uctx.closePath();
      uctx.fill();
      uctx.fillStyle = "#2A3C4E";
      for (var nri2 = 1; nri2 < nis.rocks.length - 1; nri2++) {
        var nrp = nis.rocks[nri2];
        if (nrp.h > 4) uctx.fillRect(nix + nrp.x - 3, hy - nrp.h + 1, 6, 3);
      }
    }

    // 1i. 5 Coastal Fishing Cove Buoys (world 1.0x space, bobbing on waterline!)
    var coastSpots = global.Modes && global.Modes.COAST_SPOTS ? global.Modes.COAST_SPOTS : [];
    for (var ci = 0; ci < coastSpots.length; ci++) {
      var csp = coastSpots[ci];
      var buX = Math.round(W * 0.5 + (csp.coastX - camX));
      if (buX < -16 || buX > W + 16) continue;
      var buBob = Math.round(Math.sin(time * 2.6 + ci * 1.3) * 1);
      var activeSpot = bm.nearestSpot && bm.nearestSpot.id === csp.id && bm.inHotspot;
      // Red & white striped coastal channel buoy
      uctx.fillStyle = "#222C36";
      uctx.fillRect(buX - 2, hy - 8 + buBob, 5, 8);
      uctx.fillStyle = "#C83B3B";
      uctx.fillRect(buX - 1, hy - 7 + buBob, 3, 3);
      uctx.fillStyle = "#F2E9D8";
      uctx.fillRect(buX - 1, hy - 4 + buBob, 3, 3);
      // Glowing top beacon dot
      uctx.fillStyle = activeSpot ? "#5EEAD4" : "#FFB84D";
      uctx.fillRect(buX, hy - 9 + buBob, 1, 1);
    }

    // 1j. Draw Center-Console Skiff, Fisherman, and Charlotte on the Bow!
    // (Drawn onto upper buffer so the entire skiff + lantern + Charlotte reflect in the mirror water!)
    this._drawSkiffAndCrew(uctx, skiffScreenX, skiffWaterY, state, save, time);

    // =======================================================================
    // PASS 2: COMPOSITE UPPER WORLD + REAL-TIME MIRROR WATER REFLECTIONS!
    // =======================================================================
    var ctx = this.ctx;
    ctx.drawImage(this.upper.canvas, shakeX, shakeY);
    this._renderMirrorWater(time, camX);

    // =======================================================================
    // PASS 3: WATERLINE WAKE, RIPPLES, FISHING LINE/BOBBER, FISH & PET HEARTS
    // =======================================================================
    // 3a. Subtle White Pixel Wake behind skiff stern
    for (var wj = 0; wj < this.wakePts.length; wj++) {
      var wpt = this.wakePts[wj];
      var wx = Math.round(W * 0.5 + (wpt.wx - camX));
      var wy = Math.round(hy + wpt.dy);
      if (wx < -10 || wx > W + 10 || wy >= H) continue;
      var a = wpt.life / wpt.maxLife;
      ctx.fillStyle = a > 0.55
        ? ("rgba(235, 244, 248, " + (a * 0.72).toFixed(2) + ")")
        : ("rgba(155, 190, 210, " + (a * 0.45).toFixed(2) + ")");
      ctx.fillRect(wx, wy, wpt.w, 1);
    }

    // Subtle waterline foam right along the hull edge
    var hullFoamX = skiffScreenX + (bm.facing < 0 ? -24 : -22);
    ctx.fillStyle = "rgba(225, 238, 244, 0.45)";
    ctx.fillRect(hullFoamX, hy, 44, 1);

    // 3b. Cove hotspot golden shimmer rings in the water
    for (var cj = 0; cj < coastSpots.length; cj++) {
      var cs2 = coastSpots[cj];
      var bx2 = Math.round(W * 0.5 + (cs2.coastX - camX));
      if (bx2 < -40 || bx2 > W + 40) continue;
      var pulseR = 6 + ((time * 8 + cj * 7) % 18);
      var pa = Math.max(0, 1 - pulseR / 24) * 0.42;
      ctx.strokeStyle = "rgba(255, 210, 128, " + pa.toFixed(2) + ")";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(bx2, hy + 14 + (cj % 2) * 8, pulseR, Math.max(2, pulseR * 0.25), 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3c. Expanding anchor / bobber water ripples
    for (var rj = 0; rj < this.ripples.length; rj++) {
      var rip = this.ripples[rj];
      var rx = Math.round(W * 0.5 + (rip.wx - camX));
      ctx.strokeStyle = rip.warm
        ? ("rgba(255, 190, 96, " + (rip.alpha * 0.85).toFixed(2) + ")")
        : ("rgba(220, 236, 242, " + (rip.alpha * 0.65).toFixed(2) + ")");
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(rx, hy + 6, rip.r, Math.max(2, rip.r * 0.26), 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3d. Anchor rope dropping straight down into the mirror water when anchored
    if (bm.anchored) {
      var ancX = skiffScreenX + (bm.facing || 1) * 24;
      ctx.fillStyle = "rgba(42, 54, 66, 0.72)";
      ctx.fillRect(ancX, hy - 5, 1, 34);
    }

    // 3e. Side-Scrolling Fishing Line, Bobber & Underwater Fish Shadows!
    if (state.view === "bb" && state.bb) {
      var bb = state.bb;
      var dir = bm.facing || 1;
      var rodTipX = skiffScreenX + dir * 28;
      var rodTipY = hy - 26 + (state.fishPhase === "reeling" ? 4 : 0);

      // Map bb.lureY (298 near boat -> 92 far cast) to horizontal distance ahead of skiff!
      var castFrac = Math.max(0.08, Math.min(1, (298 - bb.lureY) / 206));
      var maxDist = this.isPortrait ? 86 : 148;
      var bobX = Math.round(skiffScreenX + dir * (34 + castFrac * maxDist));
      var bobY = Math.round(hy + 14 + castFrac * 26);

      // During fly-out, arc bobber high through the sky!
      if (state.fishPhase === "bb_fly") {
        var ft = Math.min(1, bb.flyT);
        bobX = Math.round(rodTipX + (bobX - rodTipX) * ft);
        bobY = Math.round(rodTipY + (bobY - rodTipY) * ft - Math.sin(ft * Math.PI) * 38);
      }

      // Draw translucent underwater fish silhouettes swimming near the bobber
      for (var fi = 0; fi < bb.fish.length; fi++) {
        var f = bb.fish[fi];
        var fDist = Math.max(0.05, Math.min(1.1, (298 - f.y) / 206));
        var fx = Math.round(skiffScreenX + dir * (32 + fDist * maxDist) + (f.x - 120) * 0.35);
        var fy = Math.round(hy + 18 + fDist * 26 + Math.sin(f.phase) * 2);
        var fw = Math.round(8 * f.size);
        var fh = Math.max(2, Math.round(3 * f.size));
        ctx.fillStyle = f.alert ? "rgba(18, 34, 48, 0.72)" : "rgba(16, 32, 46, 0.44)";
        ctx.fillRect(fx - Math.round(fw * 0.5), fy, fw, fh);
        // Wagging pixel tail
        var tailS = Math.round(Math.sin(f.phase * 2) * 1);
        ctx.fillRect(fx - Math.round(fw * 0.5) - 2, fy + tailS, 2, fh);
      }

      // Parabolic fishing line from rod tip to bobber
      ctx.strokeStyle = state.fishPhase === "reeling" && state.tension > 0.75
        ? "#FF6B57" : "rgba(235, 244, 248, 0.78)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(rodTipX, rodTipY);
      var sag = state.fishPhase === "reeling" ? 4 : 18;
      ctx.quadraticCurveTo((rodTipX + bobX) * 0.5, Math.max(rodTipY, bobY) - (state.fishPhase === "bb_fly" ? 16 : -sag * 0.3), bobX, bobY);
      ctx.stroke();

      // Crisp lure-tinted pixel bobber matching the equipped Lure/Bait!
      var activeLure = (global.FishDB && global.FishDB.getEquippedLure) ? global.FishDB.getEquippedLure(save) : null;
      var bobTopCol = (activeLure && activeLure.bobberCol) ? activeLure.bobberCol : "#D93B3B";
      var bobDip = state.fishPhase === "strike" ? Math.round(Math.sin(time * 32) * 3) : Math.round(Math.sin(time * 4) * 1);
      ctx.fillStyle = bobTopCol;
      ctx.fillRect(bobX - 1, bobY - 2 + bobDip, 3, 2);
      ctx.fillStyle = "#FFF5E4";
      ctx.fillRect(bobX - 1, bobY + bobDip, 3, 2);

      // Strike golden burst exclamation above bobber
      if (state.fishPhase === "strike") {
        ctx.fillStyle = "#FFD15C";
        ctx.fillRect(bobX, bobY - 12, 2, 5);
        ctx.fillRect(bobX, bobY - 6, 2, 2);
      }
    }

    // 3f. Pixel splash droplets
    for (var sj = 0; sj < this.splashes.length; sj++) {
      var spl = this.splashes[sj];
      var sxP = Math.round(W * 0.5 + (spl.wx - camX));
      var syP = Math.round(hy + spl.y);
      ctx.fillStyle = "rgba(240, 248, 252, " + Math.min(1, spl.life * 1.6).toFixed(2) + ")";
      ctx.fillRect(sxP, syP, 1, 1);
    }

    // 3g. Floating pixel hearts above Charlotte when petted!
    var charCX = this.charlotteRect.x + this.charlotteRect.w * 0.5;
    var charCY = this.charlotteRect.y;
    for (var hj = 0; hj < this.hearts.length; hj++) {
      var hrt = this.hearts[hj];
      var hx = Math.round(charCX + hrt.ox);
      var hy2 = Math.round(charCY + hrt.oy);
      var ha = Math.min(1, hrt.life / hrt.maxLife * 1.5);
      ctx.fillStyle = "rgba(255, 77, 166, " + ha.toFixed(2) + ")";
      // Crisp 5x4 pixel heart
      ctx.fillRect(hx - 2, hy2, 2, 2);
      ctx.fillRect(hx + 1, hy2, 2, 2);
      ctx.fillRect(hx - 1, hy2 + 1, 3, 2);
      ctx.fillRect(hx, hy2 + 3, 1, 1);
      ctx.fillStyle = "rgba(255, 220, 238, " + ha.toFixed(2) + ")";
      ctx.fillRect(hx - 2, hy2, 1, 1);
    }

    // 3h. Catch celebration gold/pink pixel sparkles
    for (var kj = 0; kj < this.sparkles.length; kj++) {
      var spk = this.sparkles[kj];
      var kx = Math.round(skiffScreenX + spk.ox);
      var ky = Math.round(hy + spk.oy);
      var ka = Math.min(1, spk.life / spk.maxLife * 1.4);
      ctx.fillStyle = spk.gold
        ? ("rgba(255, 218, 108, " + ka.toFixed(2) + ")")
        : ("rgba(255, 110, 186, " + ka.toFixed(2) + ")");
      ctx.fillRect(kx - 1, ky, 3, 1);
      ctx.fillRect(kx, ky - 1, 1, 3);
    }

    // 3i. Subtle ambient golden/peach twilight motes
    for (var mti = 0; mti < this.motes.length; mti++) {
      var mote = this.motes[mti];
      var mxM = Math.round(((mote.fx * W + Math.sin(time * mote.speed + mote.phase) * 14 - camX * 0.25) % W + W) % W);
      var myM = Math.round(mote.fy * H + Math.cos(time * mote.speed * 0.7 + mote.phase) * 6);
      var ma = 0.16 + 0.20 * Math.sin(time * 2.0 + mote.phase);
      ctx.fillStyle = "rgba(255, 214, 148, " + ma.toFixed(2) + ")";
      ctx.fillRect(mxM, myM, 1, 1);
    }
  };

  global.Boat2DPixelEngine = Boat2DPixelEngine;
})(window);
