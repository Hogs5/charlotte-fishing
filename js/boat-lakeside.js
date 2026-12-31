/* Artsy's Lakeside Boat Scene Renderer with 3 Depth Tiers, Parallax, FX & Automatic Fallback */
(function (global) {
  "use strict";

  var LegacyEngine = global.Boat2DPixelEngine;
  var VERSION = "boat-art-v18-2";
  var script = document.currentScript;
  var BASE = script && script.src
    ? new URL("../assets/boat-scene/", script.src).href
    : "assets/boat-scene/";
  var LOAD_TIMEOUT_MS = 5000;

  var BOATS = {"near":{"size":[136,76],"anchor":[68,66],"tap":[19,21,46,34],"states":{"cruising":{"sheet":"boat/near/cruising-sheet.png","fc":4,"fps":6,"tips":[[120,34],[120,34],[120,33],[120,34]],"yOff":[0,0,-1,0]},"anchored":{"sheet":"boat/near/anchored-sheet.png","fc":4,"fps":3,"tips":[[132,19],[132,19],[132,18],[132,19]],"yOff":[0,0,-1,0]},"casting":{"sheet":"boat/near/casting-sheet.png","fc":8,"fps":10,"tips":[[127,28],[103,0],[46,14],[119,4],[134,26],[133,47],[130,30],[127,28]],"yOff":[0,0,0,0,0,0,0,0]},"reeling":{"sheet":"boat/near/reeling-sheet.png","fc":4,"fps":8,"tips":[[132,22],[133,26],[134,27],[133,24]],"yOff":[0,1,0,0]},"petted":{"sheet":"boat/near/petted-sheet.png","fc":4,"fps":6,"tips":[[132,19],[132,19],[132,19],[132,19]],"yOff":[0,0,0,0]}}},"mid":{"size":[98,58],"anchor":[49,50],"tap":[11,16,38,26],"states":{"cruising":{"sheet":"boat/mid/cruising-sheet.png","fc":4,"fps":6,"tips":[[86,26],[86,26],[86,25],[86,26]],"yOff":[0,0,-1,0]},"anchored":{"sheet":"boat/mid/anchored-sheet.png","fc":4,"fps":3,"tips":[[95,14],[95,14],[95,14],[95,14]],"yOff":[0,0,-1,0]},"casting":{"sheet":"boat/mid/casting-sheet.png","fc":8,"fps":10,"tips":[[92,21],[74,0],[33,11],[86,3],[97,20],[96,36],[94,23],[92,21]],"yOff":[0,0,0,0,0,0,0,0]},"reeling":{"sheet":"boat/mid/reeling-sheet.png","fc":4,"fps":8,"tips":[[95,17],[96,20],[97,21],[96,18]],"yOff":[0,1,0,0]},"petted":{"sheet":"boat/mid/petted-sheet.png","fc":4,"fps":6,"tips":[[95,14],[95,14],[95,14],[95,14]],"yOff":[0,0,0,0]}}},"far":{"size":[68,42],"anchor":[34,36],"tap":[9,12,25,18],"states":{"cruising":{"sheet":"boat/far/cruising-sheet.png","fc":4,"fps":6,"tips":[[60,19],[60,19],[60,18],[60,19]],"yOff":[0,0,0,0]},"anchored":{"sheet":"boat/far/anchored-sheet.png","fc":4,"fps":3,"tips":[[66,11],[66,11],[66,10],[66,11]],"yOff":[0,0,0,0]},"casting":{"sheet":"boat/far/casting-sheet.png","fc":8,"fps":10,"tips":[[64,15],[52,0],[23,8],[60,2],[67,14],[66,26],[65,17],[64,15]],"yOff":[0,0,0,0,0,0,0,0]},"reeling":{"sheet":"boat/far/reeling-sheet.png","fc":4,"fps":8,"tips":[[66,12],[66,14],[67,15],[66,13]],"yOff":[0,0,0,0]},"petted":{"sheet":"boat/far/petted-sheet.png","fc":4,"fps":6,"tips":[[66,11],[66,11],[66,11],[66,11]],"yOff":[0,0,0,0]}}}};
  var LANDMARKS = {"cypress":{"key":"cypress-cove","file":"landmarks/cypress-cove.png","size":[123,77],"anchor":[61,69],"sink":8,"parallax":0.5,"desktopYOffset":0},"farrington":{"key":"lighthouse-point","file":"landmarks/lighthouse-point.png","size":[81,81],"anchor":[40,73],"sink":8,"parallax":0.5,"desktopYOffset":0},"morgan":{"key":"morgan-inlet","file":"landmarks/morgan-inlet.png","size":[152,94],"anchor":[76,84],"sink":10,"parallax":0.5,"desktopYOffset":4},"seaforth":{"key":"seaforth-reef","file":"landmarks/seaforth-reef.png","size":[146,59],"anchor":[73,51],"sink":8,"parallax":0.5,"desktopYOffset":0},"haw":{"key":"deep-channel","file":"landmarks/deep-channel.png","size":[132,54],"anchor":[66,44],"sink":10,"parallax":0.5,"desktopYOffset":0}};
  var OUTFIT_IDS = ["fit_collar","fit_rain","fit_lifevest","fit_plaid","fit_beanie","fit_sweater","fit_camo","fit_cap","fit_hoodie"];
  var TOY_IDS = ["toy_softball","toy_frisbee","toy_bass","toy_trout","toy_rope","toy_beaver","toy_duck","toy_goldball"];
  var PETTED_OUTFIT_IDS = ["fit_beanie","fit_cap","fit_plaid"];
  var LURE_IDS = ["lure_worm","lure_minnow","lure_popper","lure_crank","lure_stink","lure_spinner"];

  // Wake offset behind stern (from boat top-left, facing right), proportional across tiers
  var WAKE_OFFSET = {
    near: [-22, 58, 40, 12],
    mid:  [-16, 44, 29, 9],
    far:  [-11, 31, 20, 6]
  };

  function bresenhamLine(ctx, x0, y0, x1, y1, cx, cy, color) {
    var points = {};
    var px0 = x0, py0 = y0;
    var steps = Math.max(14, Math.ceil((Math.abs(x1 - x0) + Math.abs(y1 - y0)) * 1.4));
    for (var i = 1; i <= steps; i++) {
      var t = i / steps, u = 1 - t;
      var x = u * u * x0 + 2 * u * t * cx + t * t * x1;
      var y = u * u * y0 + 2 * u * t * cy + t * t * y1;
      var ax = Math.round(px0), ay = Math.round(py0);
      var bx = Math.round(x), by = Math.round(y);
      var dx = Math.abs(bx - ax), dy = -Math.abs(by - ay);
      var sx = ax < bx ? 1 : -1, sy = ay < by ? 1 : -1;
      var err = dx + dy;
      while (true) {
        points[ax + "," + ay] = [ax, ay];
        if (ax === bx && ay === by) break;
        var e2 = 2 * err;
        if (e2 >= dy) { err += dy; ax += sx; }
        if (e2 <= dx) { err += dx; ay += sy; }
      }
      px0 = x; py0 = y;
    }
    ctx.fillStyle = color;
    var keys = Object.keys(points);
    for (var k = 0; k < keys.length; k++) {
      var p = points[keys[k]];
      ctx.fillRect(p[0], p[1], 1, 1);
    }
  }

  var anchorOffsets = null;

  var PET_HEARTS = {
    near: { lanes: [0, -17, 17], origin: [60, 31], speed: 10, sway: 1, height: 10, cellW: 15, cellH: 13, size: "Large" },
    mid:  { lanes: [0, -12, 12], origin: [46, 22], speed: 8, sway: .75, height: 7, cellW: 11, cellH: 11, size: "Small" },
    far:  { lanes: [-9, 9], origin: [34, 15], speed: 6, sway: .5, height: 7, cellW: 11, cellH: 11, size: "Small" }
  };

  function LakesideBoatEngine(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.ctx.imageSmoothingEnabled = false;
    this.fallback = LegacyEngine ? new LegacyEngine(canvas) : null;

    this.VW = 320;
    this.VH = 200;
    this.isPortrait = false;
    this.horizonY = 84;
    this.waterlines = { far: 104, mid: 136, near: 174 };
    this.pixelScale = 4;

    this.charlotteRect = { x: 100, y: 100, w: 38, h: 26 };
    this.lastSkiffX = 160;
    this.lastSkiffY = 136;
    this.shakeTime = 0;
    this.shakeMag = 0;

    this.ripples = [];
    this.splashes = [];
    this.hearts = [];
    this.sparkles = [];
    this.motes = [];
    for (var i = 0; i < 18; i++) {
      this.motes.push({
        fx: Math.random(),
        fy: 0.08 + Math.random() * 0.42,
        phase: Math.random() * Math.PI * 2,
        speed: 0.4 + Math.random() * 0.6
      });
    }

    this.assetsReady = false;
    this.assetsFailed = false;
    this.essential = {};
    this.optional = {};
    this._loadAssets();
    this.resize();
  }

  LakesideBoatEngine.prototype._url = function (rel) {
    return BASE + rel + "?v=" + VERSION;
  };

  LakesideBoatEngine.prototype._loadAssets = function () {
    var self = this;
    var req = {
      sky: "layers/sky-tile.png",
      farHills: "layers/far-hills-tile.png",
      shoreline: "layers/shoreline-tile.png",
      water: "layers/water-tile-sheet.png",
      wake: "fx/wake-sheet.png",
      splash: "fx/splash-sheet.png",
      ripple: "fx/ripple-sheet.png",
      fishShadow: "fx/fish-shadow-sheet.png",
      petHeart: "fx/pet-heart.png",
      bobber: "fx/bobber.png"
    };

    var spotIds = Object.keys(LANDMARKS);
    for (var i = 0; i < spotIds.length; i++) {
      req["lm_" + spotIds[i]] = LANDMARKS[spotIds[i]].file;
    }

    var tiers = ["near", "mid", "far"];
    var states = ["cruising", "anchored", "casting", "reeling", "petted"];
    for (var ti = 0; ti < tiers.length; ti++) {
      for (var si = 0; si < states.length; si++) {
        var t = tiers[ti], st = states[si];
        req["boat_" + t + "_" + st] = BOATS[t].states[st].sheet;
      }
    }

    var reqKeys = Object.keys(req);
    var remaining = reqKeys.length;
    var settled = false;

    function fail(reason) {
      if (settled) return;
      settled = true;
      self.assetsFailed = true;
      self.assetsReady = false;
      document.body.classList.remove("boat-art-ready");
      console.warn("Lakeside boat art fallback active: " + reason);
      if (self.fallback) self.fallback.resize();
    }

    var timer = setTimeout(function () {
      fail("essential assets timed out");
    }, LOAD_TIMEOUT_MS);

    for (var k = 0; k < reqKeys.length; k++) {
      (function (key, rel) {
        var img = new Image();
        self.essential[key] = img;
        img.onload = function () {
          if (settled) return;
          remaining--;
          if (remaining === 0) {
            settled = true;
            clearTimeout(timer);
            self.assetsReady = true;
            document.body.classList.add("boat-art-ready");
            self.resize();
          }
        };
        img.onerror = function () {
          clearTimeout(timer);
          fail("failed to load " + rel);
        };
        img.src = self._url(rel);
      })(reqKeys[k], req[reqKeys[k]]);
    }

    // Optional overlays & lure bobbers: load lazily/concurrently; missing one never breaks the scene
    function loadOpt(key, rel) {
      var img = new Image();
      img.onload = function () { self.optional[key] = img; };
      img.src = self._url(rel);
    }

    loadOpt("phoneLowerWater", "layers/phone-lower-water-detail.png");
    loadOpt("phoneLowerWaterStrip", "layers/phone-lower-water-detail-strip.png");
    loadOpt("tabletLowerWater", "layers/tablet-lower-water-detail.png");
    loadOpt("shorelineB", "layers/shoreline-tile-b.png");
    loadOpt("petHeartSmall", "fx/pet-heart-small.png");
    loadOpt("petHeartLarge", "fx/pet-heart-large.png");
    loadOpt("petHeartSmallSheet", "fx/pet-heart-small-sheet.png");
    loadOpt("petHeartLargeSheet", "fx/pet-heart-large-sheet.png");

    for (var li = 0; li < LURE_IDS.length; li++) {
      loadOpt("bobber_" + LURE_IDS[li], "fx/bobber-" + LURE_IDS[li] + ".png");
    }
    for (var ti2 = 0; ti2 < tiers.length; ti2++) {
      var tier = tiers[ti2];
      for (var oi = 0; oi < OUTFIT_IDS.length; oi++) {
        var oid = OUTFIT_IDS[oi];
        loadOpt("outfit_" + tier + "_" + oid, "overlays/" + tier + "/outfit-" + oid + ".png");
      }
      for (var pi = 0; pi < PETTED_OUTFIT_IDS.length; pi++) {
        var poid = PETTED_OUTFIT_IDS[pi];
        loadOpt("petted_" + tier + "_" + poid, "overlays/" + tier + "/petted/outfit-" + poid + ".png");
      }
      for (var yi = 0; yi < TOY_IDS.length; yi++) {
        var yid = TOY_IDS[yi];
        loadOpt("toy_" + tier + "_" + yid, "overlays/" + tier + "/toy-" + yid + ".png");
      }
    }
  };

  LakesideBoatEngine.prototype.resize = function () {
    if (!this.assetsReady) {
      if (this.fallback) {
        this.canvas.style.width = "";
        this.canvas.style.height = "";
        this.fallback.resize();
        this.VW = this.fallback.VW;
        this.VH = this.fallback.VH;
        this.isPortrait = this.fallback.isPortrait;
        this.horizonY = this.fallback.horizonY;
      }
      return;
    }

    var frame = this.canvas.parentElement;
    var fr = frame ? frame.getBoundingClientRect() : this.canvas.getBoundingClientRect();
    var cssW = Math.max(1, (frame ? fr.width - 2 * (parseFloat(global.getComputedStyle(frame).borderLeftWidth) || 0) : fr.width) || global.innerWidth || 390);
    var cssH = Math.max(1, (frame ? fr.height - 2 * (parseFloat(global.getComputedStyle(frame).borderTopWidth) || 0) : fr.height) || global.innerHeight || 640);
    this.isPortrait = cssH > cssW;

    var shortLandscape = !this.isPortrait && global.innerHeight <= 500;
    var scale;
    if (this.isPortrait) {
      // Phone spec: 195x422. Keep enough width for the largest boat.
      scale = Math.max(1, Math.round(cssW / 195));
      if (cssW / scale < 176) scale = cssW / 176;
      // Give compact portrait phones a little more room for their HUD.
      if (global.innerWidth <= 360) scale = Math.min(scale, cssW / 204);
      // Wider portrait tablets get a taller composition and more visible shoreline.
      if (cssW / cssH > 0.62 && global.innerWidth > 360) {
        scale = Math.min(scale, cssH / 340);
      }
      if (cssH / scale > 422) scale = cssH / 422;
      if (cssW / scale > 360) scale = cssW / 360;
    } else if (shortLandscape) {
      // Short landscape screens need enough native height to show tall landmarks below the HUD.
      scale = Math.min(2, cssH / 208);
    } else {
      // Desktop spec: 320x200. Fill the height at 200 native pixels and reveal
      // any additional width uniformly, rather than stretching or adding side bars.
      scale = cssH / 200;
      if (cssW / scale < 320) {
        // Prefer the spec width when height is relatively generous.
        scale = cssW / 320;
      }
      if (cssH / scale > 422) scale = cssH / 422;
    }

    // Use one scale for both axes. Round inward so the canvas never overflows.
    this.VW = Math.max(1, Math.floor(cssW / scale + 0.0001));
    this.VH = Math.max(1, Math.floor(cssH / scale + 0.0001));
    this.pixelScale = scale;
    this.canvas.style.width = (this.VW * scale) + "px";
    this.canvas.style.height = (this.VH * scale) + "px";

    if (this.isPortrait) {
      var vhP = this.VH;
      var hyP = Math.round(vhP * (172 / 422));
      hyP = Math.min(172, hyP);
      if (vhP - hyP > 250) hyP = vhP - 250;
      this.horizonY = hyP;
      var waterH = vhP - hyP;
      this.waterlines = {
        far: hyP + Math.round(waterH * (32 / 250)),
        mid: 0,
        near: Math.min(vhP - Math.ceil(156 / scale), hyP + Math.round(waterH * (158 / 250)))
      };
      if (global.innerWidth <= 360 && frame) {
        // Keep the compact HUD and banner above every landmark.
        hyP = Math.max(hyP, Math.ceil(94 / scale) + 84);
        this.horizonY = Math.min(172, hyP);
        // Start close to shore and use the available water down to the controls.
        this.waterlines.far = this.horizonY + 7;

        // Reserve room for the full three-button portrait stack, including shake.
        var nearBelow = BOATS.near.size[1] - BOATS.near.anchor[1];
        var controlsEl = document.getElementById("pixelControls");
        var bottomPad = controlsEl ? (parseFloat(global.getComputedStyle(controlsEl).paddingBottom) || 10) : 10;
        var stackH = 3 * 44 + 2 * 6;
        this.waterlines.near = Math.floor(vhP - (bottomPad + stackH + 8) / scale) - nearBelow;
      }
      if (this.waterlines.near < this.waterlines.far + 32) {
        this.waterlines.near = Math.min(vhP - 12, this.waterlines.far + 32);
      }
    } else {
      var vhD = this.VH;
      var hyD = Math.round(vhD * (84 / 200));
      if (vhD >= 180) hyD = Math.max(80, hyD);
      if (shortLandscape) {
        // Tallest landmark: Morgan Inlet extends 84 native pixels above the horizon
        // without the desktop offset. Keep every landmark below the top HUD.
        var hudBottom = 34;
        if (frame) {
          [".hud-top-row", ".hud-left-stack"].forEach(function (sel) {
            var el = frame.querySelector(sel);
            if (el) hudBottom = Math.max(hudBottom, el.getBoundingClientRect().bottom - fr.top);
          });
        }
        hyD = Math.max(hyD, Math.ceil((hudBottom + 4) / scale) + 84);
      }
      hyD = Math.min(172, hyD);
      if (vhD - hyD > 250) hyD = vhD - 250;
      this.horizonY = hyD;
      var waterHD = vhD - hyD;
      this.waterlines = {
        far: hyD + Math.round(waterHD * (20 / 116)),
        mid: 0,
        near: hyD + Math.round(waterHD * (90 / 116))
      };
    }
    if (!this.isPortrait && !shortLandscape && this.VH === 200) {
      this.horizonY = 84;
      this.waterlines = {far: 104, mid: 136, near: 174};
    } else {
      this.waterlines.mid = Math.round((this.waterlines.far + this.waterlines.near) * 0.5);
    }


    if (!this.isPortrait && !shortLandscape && frame && global.innerWidth >= 768) {
      // Keep the full height of every desktop landmark below the status banner,
      // regardless of where the landmark appears as the boat moves.
      var desktopBanner = document.getElementById("hudBanner");
      var bannerBottom = 31;
      if (desktopBanner) {
        var bannerRect = desktopBanner.getBoundingClientRect();
        if (bannerRect.height > 0) {
          bannerBottom = bannerRect.bottom - fr.top - (parseFloat(global.getComputedStyle(frame).borderTopWidth) || 0);
        }
      }
      // Use at least 28 CSS px so the horizon remains stable while banners change.
      bannerBottom = Math.max(28, bannerBottom);
      var morganAbove = LANDMARKS.morgan.size[1] - LANDMARKS.morgan.sink - LANDMARKS.morgan.desktopYOffset;
      var requiredHorizon = Math.ceil((bannerBottom + 6) / scale) + morganAbove + 1;
      if (requiredHorizon > this.horizonY) {
        this.horizonY = requiredHorizon;
        this.waterlines.far = Math.max(this.waterlines.far, requiredHorizon + 16);
        this.waterlines.mid = Math.round((this.waterlines.far + this.waterlines.near) * 0.5);
      }
    }

    if (this.canvas.width !== this.VW || this.canvas.height !== this.VH) {
      this.canvas.width = this.VW;
      this.canvas.height = this.VH;
    }
    this.ctx.imageSmoothingEnabled = false;
  };

  LakesideBoatEngine.prototype.triggerShake = function (duration, mag) {
    if (!this.assetsReady && this.fallback) { this.fallback.triggerShake(duration, mag); return; }
    this.shakeTime = Math.max(this.shakeTime, duration || 0.22);
    this.shakeMag = Math.max(this.shakeMag, (mag || 3) * 0.55);
  };

  LakesideBoatEngine.prototype.spawnRipple = function (wx, _wz, maxR, colorHex, speed) {
    if (!this.assetsReady && this.fallback) { this.fallback.spawnRipple(wx, _wz, maxR, colorHex, speed); return; }
    this.ripples.push({
      wx: wx,
      y: this.lastSkiffY + 4,
      age: 0,
      dur: 0.72
    });
  };

  LakesideBoatEngine.prototype.spawnSplash = function (wx, _wy, _wz, count) {
    if (!this.assetsReady && this.fallback) { this.fallback.spawnSplash(wx, _wy, _wz, count); return; }
    this.splashes.push({
      wx: wx,
      y: this.lastSkiffY + 2,
      age: 0,
      dur: 0.6
    });
  };

  LakesideBoatEngine.prototype.spawnPetHearts = function (count) {
    if (!this.assetsReady && this.fallback) { this.fallback.spawnPetHearts(count); return; }
    var boat = this._heartBoat;
    var tier = boat && PET_HEARTS[boat.depthTier] ? boat.depthTier : "mid";
    var spec = PET_HEARTS[tier];
    // A new pet replaces the entire previous burst, including hearts not yet visible.
    this.hearts.length = 0;
    for (var i = 0; i < spec.lanes.length; i++) {
      this.hearts.push({
        spec: spec,
        lane: spec.lanes[i],
        jitterX: Math.floor(Math.random() * 3) - 1,
        jitterY: Math.floor(Math.random() * 3) - 1,
        age: -i * 0.18,
        life: 1.2 + i * 0.18,
        maxLife: 1.2
      });
    }
  };

  LakesideBoatEngine.prototype.clearPetHearts = function () {
    this.hearts.length = 0;
    if (this.fallback && this.fallback.hearts) this.fallback.hearts.length = 0;
  };

  LakesideBoatEngine.prototype.spawnCatchSparkles = function () {
    if (!this.assetsReady && this.fallback) { this.fallback.spawnCatchSparkles(); return; }
    for (var i = 0; i < 16; i++) {
      var a = (i / 16) * Math.PI * 2;
      var spd = 16 + Math.random() * 26;
      this.sparkles.push({
        ox: Math.cos(a) * 10,
        oy: -16 + Math.sin(a) * 8,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 14,
        life: 0.9 + Math.random() * 0.4,
        maxLife: 1.3,
        gold: i % 2 === 0
      });
    }
  };

  // Keep bobbers and fish shadows clear of the on-screen controls.
  LakesideBoatEngine.prototype._controlAvoider = function (boatX, dir) {
    var cr = this.canvas.getBoundingClientRect();
    var sx = cr.width / this.VW || 1;
    var sy = cr.height / this.VH || 1;
    var els = document.querySelectorAll("#pixelDpad, #pixelActions .px-btn");
    var boxes = [];
    for (var i = 0; i < els.length; i++) {
      var r = els[i].getBoundingClientRect();
      if (!r.width || !r.height) continue;
      boxes.push({
        left: (r.left - cr.left) / sx - 10,
        right: (r.right - cr.left) / sx + 10,
        top: (r.top - cr.top) / sy - 8,
        bottom: (r.bottom - cr.top) / sy + 18
      });
    }
    var W = this.VW;
    return function (x, y) {
      for (var pass = 0; pass < boxes.length; pass++) {
        var changed = false;
        for (var j = 0; j < boxes.length; j++) {
          var b = boxes[j];
          if (x <= b.left || x >= b.right || y <= b.top || y >= b.bottom) continue;
          var edge = dir > 0 ? b.left : b.right;
          // Find the nearest control edge across the whole control group on this side.
          var controlTop = b.top;
          var groupEdge = edge;
          for (var k = 0; k < boxes.length; k++) {
            var o = boxes[k];
            if (y > o.top && y < o.bottom && (dir > 0 ? o.left > boatX : o.right < boatX)) {
              groupEdge = dir > 0 ? Math.min(groupEdge, o.left) : Math.max(groupEdge, o.right);
            }
            if (x > o.left && x < o.right) controlTop = Math.min(controlTop, o.top);
          }
          var room = dir > 0 ? groupEdge - boatX : boatX - groupEdge;
          var dy = y - controlTop;
          var dx = Math.abs(x - groupEdge);
          if (room >= 42 && dx <= Math.max(dy, 36)) {
            x = dir > 0 ? Math.floor(groupEdge) : Math.ceil(groupEdge);
          } else {
            y = Math.floor(controlTop);
          }
          x = Math.max(10, Math.min(W - 10, x));
          changed = true;
        }
        if (!changed) break;
      }
      return [x, y];
    };
  };

  LakesideBoatEngine.prototype.hitTestCharlotte = function (clientX, clientY) {
    if (!this.assetsReady && this.fallback) {
      return this.fallback.hitTestCharlotte(clientX, clientY);
    }
    var rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    var vx = ((clientX - rect.left) / rect.width) * this.VW;
    var vy = ((clientY - rect.top) / rect.height) * this.VH;
    var cr = this.charlotteRect;
    var pad = 8;
    return vx >= cr.x - pad && vx <= cr.x + cr.w + pad && vy >= cr.y - pad && vy <= cr.y + cr.h + pad;
  };

  LakesideBoatEngine.prototype._tileX = function (img, sx, sy, sw, sh, y, scrollX) {
    var ctx = this.ctx;
    var W = this.VW;
    var offset = -(((Math.round(scrollX) % sw) + sw) % sw);
    for (var x = offset; x < W; x += sw) {
      ctx.drawImage(img, sx, sy, sw, sh, x, y, sw, sh);
    }
  };

  LakesideBoatEngine.prototype._sceneControlRects = function () {
    var cr = this.canvas.getBoundingClientRect();
    var sx = cr.width / this.VW || this.pixelScale;
    var sy = cr.height / this.VH || this.pixelScale;
    var els = document.querySelectorAll("#pixelActions .px-btn, #pixelDpad");
    var result = [];
    for (var i = 0; i < els.length; i++) {
      var r = els[i].getBoundingClientRect();
      if (!r.width || !r.height) continue;
      result.push({
        left: (r.left - cr.left) / sx,
        right: (r.right - cr.left) / sx,
        top: (r.top - cr.top) / sy,
        bottom: (r.bottom - cr.top) / sy
      });
    }
    return result;
  };

  // Move a rendered sprite above any control beneath it, allowing for screen shake.
  LakesideBoatEngine.prototype._aboveControls = function (left, top, width, height, shakeX, shakeY, gap) {
    var controls = this._frameControls || this._sceneControlRects();
    var clearance = (gap === undefined ? 6 : gap) / this.pixelScale;
    var y = top;
    for (var pass = 0; pass < controls.length; pass++) {
      var changed = false;
      for (var i = 0; i < controls.length; i++) {
        var c = controls[i];
        if (left + width + shakeX <= c.left || left + shakeX >= c.right) continue;
        if (y + height + shakeY > c.top - clearance && y + shakeY < c.bottom) {
          y = Math.min(y, Math.floor(c.top - clearance - Math.abs(shakeY) - height));
          changed = true;
        }
      }
      if (!changed) break;
    }
    return y;
  };

  // Reuse the rope and anchor pixels already painted into the delivered sprite.
  LakesideBoatEngine.prototype._anchorArtwork = function (tier, boatState, frameIdx) {
    if (["anchored", "casting", "reeling", "petted"].indexOf(boatState) < 0) return null;
    var key = tier + "_" + boatState + "_" + frameIdx;
    this._anchorCache = this._anchorCache || {};
    if (this._anchorCache[key]) return this._anchorCache[key];
    var spec = BOATS[tier] || BOATS.mid;
    var fw = spec.size[0], fh = spec.size[1];
    var image = this.essential["boat_" + tier + "_" + boatState];
    if (!image) return null;
    try {
      var c = document.createElement("canvas");
      c.width = fw;
      c.height = fh;
      var g = c.getContext("2d");
      g.drawImage(image, frameIdx * fw, 0, fw, fh, 0, 0, fw, fh);
      var data = g.getImageData(0, 0, fw, fh);
      var pixels = [], hull = new Uint8Array(fw * fh);
      for (var y = 0; y < fh; y++) {
        for (var x = 0; x < fw; x++) {
          var i = (y * fw + x) * 4;
          var r = data.data[i], gr = data.data[i + 1], b = data.data[i + 2], a = data.data[i + 3];
          hull[y * fw + x] = a ? 1 : 0;
          var rope = (r === 214 && gr === 186 && b === 138) || (r === 122 && gr === 86 && b === 52);
          var anchor = (r === 48 && gr === 46 && b === 52) ||
            (tier === "far" && y >= fh - 3 && x >= fw - 7 && r === 92 && gr === 90 && b === 98);
          if (a === 255 && x >= Math.floor(fw * .80) && y >= Math.floor(fh * .43) && (rope || anchor)) {
            pixels.push([x, y]);
          } else {
            data.data[i + 3] = 0;
          }
        }
      }
      g.putImageData(data, 0, 0);
      this._anchorCache[key] = {canvas: c, pixels: pixels, hull: hull};
      return this._anchorCache[key];
    } catch (err) {
      return null;
    }
  };

  LakesideBoatEngine.prototype._waterlineForDepth = function (depth) {
    var d = Math.max(0, Math.min(1, typeof depth === "number" ? depth : 0.5));
    return Math.round(this.waterlines.far + d * (this.waterlines.near - this.waterlines.far));
  };

  LakesideBoatEngine.prototype.updateAndRender = function (dt, state, save) {
    if (!this.assetsReady) {
      if (this.fallback) {
        this.fallback.updateAndRender(dt, state, save);
        this.charlotteRect = this.fallback.charlotteRect;
        this.lastSkiffX = this.fallback.lastSkiffX;
        this.lastSkiffY = this.fallback.lastSkiffY;
      }
      return;
    }

    var ctx = this.ctx;
    var W = this.VW;
    var H = this.VH;
    var hy = this.horizonY;
    var bm = state.boat;
    var time = state.time || 0;
    var camX = bm.x;
    var dir = bm.facing < 0 ? -1 : 1;

    // Update shake & FX timers
    var shakeX = 0, shakeY = 0;
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      var sm = this.shakeMag * Math.min(1, this.shakeTime * 5);
      shakeX = Math.round((Math.random() - 0.5) * sm * 2);
      shakeY = Math.round((Math.random() - 0.5) * sm * 2);
    }

    for (var ri = this.ripples.length - 1; ri >= 0; ri--) {
      this.ripples[ri].age += dt;
      if (this.ripples[ri].age >= this.ripples[ri].dur) this.ripples.splice(ri, 1);
    }
    for (var si = this.splashes.length - 1; si >= 0; si--) {
      this.splashes[si].age += dt;
      if (this.splashes[si].age >= this.splashes[si].dur) this.splashes.splice(si, 1);
    }
    this._heartBoat = bm;
    if (state.shackOpen) this.hearts.length = 0;
    for (var hi = this.hearts.length - 1; hi >= 0; hi--) {
      var hrt = this.hearts[hi];
      hrt.age += dt;
      hrt.life = 1.2 - hrt.age;
      if (hrt.age >= 1.2 - 1e-9) this.hearts.splice(hi, 1);
    }
    for (var ki = this.sparkles.length - 1; ki >= 0; ki--) {
      var spk = this.sparkles[ki];
      spk.ox += spk.vx * dt;
      spk.oy += spk.vy * dt;
      spk.vy += 42 * dt;
      spk.life -= dt;
      if (spk.life <= 0) this.sparkles.splice(ki, 1);
    }

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(shakeX, shakeY);

    // 1. Sky (320x172, bottom aligned to horizonY, parallax 0.08)
    this._tileX(this.essential.sky, 0, 0, 320, 172, hy - 172, camX * 0.08);

    // 2. Far Hills (320x48, bottom aligned to horizonY, parallax 0.20)
    this._tileX(this.essential.farHills, 0, 0, 320, 48, hy - 48, camX * 0.20);

    // 3. Animated Water (320x250, 8f @ 5fps, parallax 0.85, starts at horizonY)
    var wf = Math.floor(time * 5) % 8;
    this._tileX(this.essential.water, (wf % 4) * 320, Math.floor(wf / 4) * 250, 320, 250, hy, camX * 0.85);

    // Optional portrait lower-water detail, drawn behind the boat.
    // Use the authored origin when it fits. Actual phone canvases can be shorter
    // or narrower than 195x422 because the navigation bar occupies screen space.
    var isTablet = global.innerWidth >= 600;
    var lowerWater = isTablet
      ? (this.optional.tabletLowerWater || this.optional.phoneLowerWater)
      : (this.optional.phoneLowerWaterStrip || this.optional.phoneLowerWater);
    if (lowerWater && this.isPortrait) {
      var waterRect = this.canvas.getBoundingClientRect();
      var waterScaleX = waterRect.width / W || this.pixelScale;
      var waterScaleY = waterRect.height / H || this.pixelScale;
      var waterControls = document.querySelectorAll("#pixelDpad, #pixelActions .px-btn");
      var controlTopY = H;
      for (var wc = 0; wc < waterControls.length; wc++) {
        var waterControl = waterControls[wc].getBoundingClientRect();
        if (!waterControl.width || !waterControl.height) continue;
        controlTopY = Math.min(controlTopY, (waterControl.top - waterRect.top) / waterScaleY);
      }
      // Reserve the full three-button stack so starting to fish does not move
      // the water detail or cover it.
      var lowerControls = document.getElementById("pixelControls");
      if (lowerControls) {
        var lowerPad = parseFloat(global.getComputedStyle(lowerControls).paddingBottom) || 10;
        var controlsRect = lowerControls.getBoundingClientRect();
        var reservedTop = (controlsRect.bottom - lowerPad - (3 * 44 + 2 * 6) - waterRect.top) / waterScaleY;
        controlTopY = Math.min(controlTopY, reservedTop);
      }
      var detailY = 0;
      var detailMarginY = Math.ceil(4 / waterScaleY);
      var maxDetailBottom = Math.floor(controlTopY) - detailMarginY - Math.abs(shakeY);
      if (365 + shakeY > maxDetailBottom) detailY = maxDetailBottom - 365 - shakeY;
      if (334 + detailY + shakeY > hy + 8) {
        if (lowerWater === this.optional.phoneLowerWaterStrip) {
          // Repeat the seamless phone strip across the full portrait width.
          for (var stripX = 0; stripX < W; stripX += lowerWater.naturalWidth) {
            ctx.drawImage(lowerWater, stripX, detailY);
          }
        } else if (lowerWater === this.optional.tabletLowerWater) {
          if (W >= 360) {
            ctx.drawImage(lowerWater, 0, detailY);
          } else {
            // The tablet canvas is narrower than the 360 px artwork. Join its
            // left and right halves at their original pixel size so the reeds
            // remain at both edges without distorting the art.
            var leftHalf = Math.floor(W / 2);
            var rightHalf = W - leftHalf;
            ctx.drawImage(lowerWater, 0, 0, leftHalf, 422, 0, detailY, leftHalf, 422);
            ctx.drawImage(lowerWater, 360 - rightHalf, 0, rightHalf, 422, leftHalf, detailY, rightHalf, 422);
          }
        } else {
          var fallbackWaterX = Math.min(0, W - 188 - shakeX);
          if (3 + fallbackWaterX + shakeX < 0) fallbackWaterX = -3 - shakeX;
          ctx.drawImage(lowerWater, fallbackWaterX, detailY);
        }
      }
    }

    // 4. Shoreline: alternate A and B by absolute world tile index.
    var shoreScroll = Math.round(camX * 0.50);
    var shoreIndex = Math.floor(shoreScroll / 320);
    var shoreX = -(((shoreScroll % 320) + 320) % 320);
    for (; shoreX < W; shoreX += 320, shoreIndex++) {
      var shoreB = ((shoreIndex % 2) + 2) % 2 === 1;
      var shoreImg = shoreB && this.optional.shorelineB ? this.optional.shorelineB : this.essential.shoreline;
      ctx.drawImage(shoreImg, 0, 0, 320, 56, shoreX, hy + 6 - 56, 320, 56);
    }

    // 5. Five Landmarks (parallax 0.50, aligned so reflections sit on water)
    var spots = global.Modes ? global.Modes.COAST_SPOTS : [];
    for (var ci = 0; ci < spots.length; ci++) {
      var sp = spots[ci];
      var lm = LANDMARKS[sp.id];
      var lmImg = lm ? this.essential["lm_" + sp.id] : null;
      if (!lm || !lmImg) continue;
      var lx = Math.round(W * 0.5 + (sp.coastX - camX) * lm.parallax) - lm.anchor[0];
      if (lx + lm.size[0] < -8 || lx > W + 8) continue;
      var ly = hy + lm.sink - lm.size[1] + (!this.isPortrait ? lm.desktopYOffset : 0);
      ctx.drawImage(lmImg, lx, ly);
    }

    this._frameControls = null;
    // 6. Subtle hotspot shimmer ring on water at the spot's depth band
    for (var cj = 0; cj < spots.length; cj++) {
      var cs = spots[cj];
      var hsX = Math.round(W * 0.5 + (cs.coastX - camX) * 0.50);
      if (hsX < -30 || hsX > W + 30) continue;
      var hsY = this._waterlineForDepth(cs.targetDepth);
      var isCur = bm.nearestSpot && bm.nearestSpot.id === cs.id && bm.inHotspot;
      var rf = Math.floor(time * 4 + cj) % 4;
      ctx.save();
      ctx.globalAlpha = isCur ? 0.55 : 0.24;
      this._frameControls = this._frameControls || this._sceneControlRects();
      var hotRippleY = this._aboveControls(hsX - 14, hsY - 6, 28, 12, shakeX, shakeY, 8);
      ctx.drawImage(this.essential.ripple, rf * 28, 0, 28, 12, hsX - 14, hotRippleY, 28, 12);
      ctx.restore();
    }

    // 7. Determine boat depth, discrete tier, state & animation frame
    var tier = bm.depthTier || "mid";
    var bSpec = BOATS[tier] || BOATS.mid;
    var waterlineY = this._waterlineForDepth(bm.depth);
    var boatX = Math.round(W * 0.5);
    this._frameControls = this._sceneControlRects();
    var frameEffectsControls = this._frameControls;
    // Reserve the fishing controls while cruising too, so dropping anchor
    // does not shift the boat when the third control appears.
    var anchorControl = document.getElementById("pxAnchor");
    if (anchorControl && !anchorControl.classList.contains("hidden")) {
      var reserveIds = ["pxAnchor", "pxDrive", "pxCast"];
      var reserved = reserveIds.map(function (id) {
        var el = document.getElementById(id);
        return {el: el, hidden: el ? el.classList.contains("hidden") : false};
      });
      try {
        reserved.forEach(function (item) {
          if (item.el) item.el.classList.toggle("hidden", item.el.id === "pxAnchor");
        });
        this._frameControls = frameEffectsControls.concat(this._sceneControlRects());
      } finally {
        reserved.forEach(function (item) {
          if (item.el) item.el.classList.toggle("hidden", item.hidden);
        });
      }
    }
    // Fit the depth path above the controls at every viewport, preserving
    // continuous travel instead of flattening the deepest part of the path.
    var nearSpec = BOATS.near;
    var nearTop = this.waterlines.near - nearSpec.anchor[1];
    var safeNearTop = this._aboveControls(boatX - nearSpec.anchor[0] - Math.abs(shakeX),
      nearTop, nearSpec.size[0] + 2 * Math.abs(shakeX), nearSpec.size[1], 0, shakeY, 6);
    if (safeNearTop < nearTop) {
      var safeNear = safeNearTop + nearSpec.anchor[1];
      var depthFrac = Math.max(0, Math.min(1, typeof bm.depth === "number" ? bm.depth : 0.5));
      if (safeNear > this.waterlines.far) {
        waterlineY = Math.round(this.waterlines.far + depthFrac * (safeNear - this.waterlines.far));
      }
    }
    var safeBoatTop = this._aboveControls(boatX - bSpec.anchor[0] - Math.abs(shakeX),
      waterlineY - bSpec.anchor[1], bSpec.size[0] + 2 * Math.abs(shakeX), bSpec.size[1], 0, shakeY, 6);
    waterlineY = Math.min(safeBoatTop + bSpec.anchor[1], H - (bSpec.size[1] - bSpec.anchor[1]));
    this.lastSkiffX = boatX;
    this.lastSkiffY = waterlineY;
    this._frameControls = frameEffectsControls;

    var moving = !bm.anchored && (Math.abs(bm.speed) > 1.5 || Math.abs(bm.depthSpeed) > 0.015);
    var boatState = "cruising";
    var frameIdx = 0;
    var stSpec;

    if (state.fishPhase === "casting") {
      boatState = "casting";
      // Map castPower [0.1..1.0] to windup frames 0..2
      frameIdx = Math.min(2, Math.floor(Math.max(0, state.castPower - 0.1) / 0.31));
    } else if (state.fishPhase === "bb_fly" && state.bb) {
      boatState = "casting";
      // Map flyT [0..1] across release -> extension -> dip -> rebound -> settle (frames 3..7)
      frameIdx = Math.min(7, 3 + Math.floor(Math.min(0.999, state.bb.flyT) * 5));
    } else if (state.fishPhase === "reeling" || (state.view === "bb" && state.fishPhase === "bb_work" && state.input.primary)) {
      boatState = "reeling";
      stSpec = bSpec.states.reeling;
      frameIdx = Math.floor(time * stSpec.fps) % stSpec.fc;
    } else if (bm.petTimer > 0) {
      boatState = "petted";
      stSpec = bSpec.states.petted;
      frameIdx = Math.floor(time * stSpec.fps) % stSpec.fc;
    } else if (bm.anchored || state.view === "bb") {
      boatState = "anchored";
      stSpec = bSpec.states.anchored;
      frameIdx = Math.floor(time * stSpec.fps) % stSpec.fc;
    } else {
      boatState = "cruising";
      stSpec = bSpec.states.cruising;
      frameIdx = moving ? (Math.floor(time * stSpec.fps) % stSpec.fc) : (Math.floor(time * 2.2) % stSpec.fc);
    }

    stSpec = bSpec.states[boatState];
    var fw = bSpec.size[0], fh = bSpec.size[1];
    var ax = bSpec.anchor[0], ay = bSpec.anchor[1];
    var topLeftX = boatX - ax;
    var topLeftY = waterlineY - ay;

    // 8. Underwater fish shadows (drawn behind boat & bobber)
    var bobX = boatX, bobY = waterlineY + 8;
    var rodTip = stSpec.tips[frameIdx] || stSpec.tips[0];
    var rodTipX = dir > 0 ? (topLeftX + rodTip[0]) : (boatX + ax - rodTip[0]);
    var rodTipY = topLeftY + rodTip[1];

    if (state.view === "bb" && state.bb) {
      var bb = state.bb;
      var castFrac = Math.max(0.10, Math.min(1, (298 - bb.lureY) / 206));
      var maxDist = this.isPortrait ? Math.min(72, W * 0.38) : Math.min(115, W * 0.38);
      var rawBobX = boatX + dir * Math.round((fw * 0.32) + castFrac * maxDist);
      var avoidControls = this._controlAvoider(boatX, dir);
      var targetBob = avoidControls(
        Math.max(10, Math.min(W - 10, rawBobX)),
        Math.max(hy + 10, Math.min(H - 16, waterlineY + Math.round(4 + castFrac * 12)))
      );
      bobX = targetBob[0];
      bobY = targetBob[1];
      // Keep the bobber and the splash and ripples around it above the controls.
      var bobSafeTop = this._aboveControls(bobX - 16, bobY - 16,
        32, 32, shakeX, shakeY, 8);
      bobY = bobSafeTop + 16;

      var anchorArt = this._anchorArtwork(tier, boatState, frameIdx);
      var anchorClear = null;
      if (anchorArt) {
        // Close casts and late reeling can put the bobber directly over the
        // anchor rope. Move only those bobbers to nearby clear water.
        var art = anchorArt;
        var overRope = function (x, y) {
          for (var n = 0; n < art.pixels.length; n++) {
            var pt = art.pixels[n];
            var px = dir > 0 ? topLeftX + pt[0] : boatX + ax - 1 - pt[0];
            var py = topLeftY + pt[1];
            if (px >= x - 5 && px < x + 5 && py >= y - 6 && py < y + 5) return true;
          }
          return false;
        };
        var findClearWater = function (engine) {
          if (!overRope(bobX, bobY)) return;
          var best = null, bestScore = Infinity;
          var controls = engine._sceneControlRects();
          if (!anchorOffsets) {
            anchorOffsets = [];
            for (var oy = -20; oy <= 20; oy++) {
              for (var ox = -28; ox <= 28; ox++) {
                anchorOffsets.push({ox: ox, oy: oy, score: Math.abs(ox) + Math.abs(oy) * 1.15 + (ox < 0 ? 8 : 0)});
              }
            }
            anchorOffsets.sort(function (a, b) { return a.score - b.score; });
          }
          for (var oi = 0; oi < anchorOffsets.length; oi++) {
            var dx = anchorOffsets[oi].ox * dir, dy = anchorOffsets[oi].oy;
              var nx = bobX + dx, ny = bobY + dy;
              if (nx < 10 || nx > W - 10 || ny - 5 < 0 || ny + 4 >= H) continue;
              if (engine._aboveControls(nx - 16, ny - 16, 32, 32, shakeX, shakeY, 8) !== ny - 16) continue;
              // Avoid pushing the bobber into a control beside it.
              var blocked = false;
              for (var ci = 0; ci < controls.length; ci++) {
                var ctl = controls[ci];
                if (nx + 4 + shakeX > ctl.left && nx - 4 + shakeX < ctl.right &&
                    ny + 4 + shakeY > ctl.top && ny - 5 + shakeY < ctl.bottom) {
                  blocked = true;
                  break;
                }
              }
              if (blocked || overRope(nx, ny)) continue;
              for (var yy = ny - 5; yy < ny + 4 && !blocked; yy++) {
                var ly = yy - topLeftY;
                if (ly < 0 || ly >= fh) continue;
                for (var xx = nx - 4; xx < nx + 4; xx++) {
                  var lx = dir > 0 ? xx - topLeftX : boatX + ax - 1 - xx;
                  if (lx >= 0 && lx < fw && art.hull[ly * fw + lx]) {
                    blocked = true;
                    break;
                  }
                }
              }
              if (!blocked) {
                best = [nx, ny];
                break;
              }
          }
          if (best) {
            bobX = best[0];
            bobY = best[1];
          }
        };
        findClearWater(this);
        anchorClear = findClearWater;
      }

      if (state.fishPhase === "bb_fly") {
        var ft = Math.min(1, bb.flyT);
        bobX = Math.round(rodTipX + (bobX - rodTipX) * ft);
        bobY = Math.round(rodTipY + (bobY - rodTipY) * ft - Math.sin(ft * Math.PI) * 26);
      }

      if (anchorClear && state.fishPhase === "bb_fly") anchorClear(this);

      var fishImg = this.essential.fishShadow;
      var fishFrame = Math.floor(time * 5) % 4;
      var desktopButtons = [];
      if (!this.isPortrait && global.innerHeight > 500) {
        var canvasRect = this.canvas.getBoundingClientRect();
        var buttonEls = document.querySelectorAll("#pixelActions .px-btn");
        for (var bi = 0; bi < buttonEls.length; bi++) {
          var br = buttonEls[bi].getBoundingClientRect();
          if (!br.width || !br.height) continue;
          desktopButtons.push({
            left: (br.left - canvasRect.left) / this.pixelScale,
            right: (br.right - canvasRect.left) / this.pixelScale,
            top: (br.top - canvasRect.top) / this.pixelScale
          });
        }
      }
      for (var fi = 0; fi < bb.fish.length; fi++) {
        var f = bb.fish[fi];
        var fDist = Math.max(0.06, Math.min(1.05, (298 - f.y) / 206));
        var fishPos = avoidControls(Math.round(boatX + dir * ((fw * 0.30) + fDist * maxDist) + (f.x - 120) * 0.25), Math.max(hy + 8, Math.min(H - 12, Math.round(waterlineY + 6 + fDist * 12 + Math.sin(f.phase) * 2))));
        var fx = fishPos[0], fy = fishPos[1];
        for (var db = 0; db < desktopButtons.length; db++) {
          var control = desktopButtons[db];
          if (fx + 10 + shakeX > control.left - 4 && fx - 10 + shakeX < control.right + 4) {
            fy = Math.min(fy, Math.floor(control.top - 5 - 8 / this.pixelScale - Math.abs(shakeY)));
          }
        }
        ctx.save();
        ctx.globalAlpha = f.alert ? 0.85 : 0.55;
        ctx.drawImage(fishImg, fishFrame * 20, 0, 20, 10, fx - 10, fy - 5, 20, 10);
        ctx.restore();
      }
    }

    // 9. Expanding anchor / lure ripples (fx/ripple-sheet.png, 28x12, 4f)
    for (var rj = 0; rj < this.ripples.length; rj++) {
      var rip = this.ripples[rj];
      var rScreenX = Math.round(W * 0.5 + (rip.wx - camX) * 0.85);
      var rFrame = Math.min(3, Math.floor((rip.age / rip.dur) * 4));
      var rippleY = this._aboveControls(rScreenX - 14, Math.round(rip.y) - 6, 28, 12, shakeX, shakeY, 8);
      ctx.drawImage(this.essential.ripple, rFrame * 28, 0, 28, 12, rScreenX - 14, rippleY, 28, 12);
    }

    // 10. Draw Wake, Boat, Toy & Outfit inside facing flip transform
    ctx.save();
    if (dir < 0) {
      ctx.translate(boatX, 0);
      ctx.scale(-1, 1);
      ctx.translate(-boatX, 0);
    }

    // Cruising wake behind stern
    if (moving) {
      var wk = WAKE_OFFSET[tier] || WAKE_OFFSET.mid;
      var wFrame = Math.floor(time * 8) % 4;
      ctx.drawImage(this.essential.wake, wFrame * 40, 0, 40, 12,
        topLeftX + wk[0], topLeftY + wk[1], wk[2], wk[3]);
    }

    // Active boat frame
    var boatImg = this.essential["boat_" + tier + "_" + boatState];
    ctx.drawImage(boatImg, frameIdx * fw, 0, fw, fh, topLeftX, topLeftY, fw, fh);

    // Equipped Toy overlay on wooden bench
    var toyId = save && save.equippedToy;
    if (toyId && toyId !== "toy_none") {
      var toyImg = this.optional["toy_" + tier + "_" + toyId];
      if (toyImg) ctx.drawImage(toyImg, topLeftX, topLeftY);
    }

    // Equipped Outfit overlay on Charlotte (respects charlotteYOffset and petted variants)
    var fitId = (save && save.equippedOutfit) || "fit_collar";
    var yOff = (stSpec.yOff && stSpec.yOff[frameIdx]) || 0;
    var fitImg = null;
    if (boatState === "petted" && this.optional["petted_" + tier + "_" + fitId]) {
      fitImg = this.optional["petted_" + tier + "_" + fitId];
      yOff = 0;
    } else {
      fitImg = this.optional["outfit_" + tier + "_" + fitId];
    }
    if (fitImg) {
      ctx.drawImage(fitImg, topLeftX, topLeftY + yOff);
    }

    ctx.restore();

    // Update Charlotte hit-test rectangle in screen coordinates (mirrored when facing left)
    var tr = bSpec.tap;
    if (dir > 0) {
      this.charlotteRect = { x: topLeftX + tr[0], y: topLeftY + tr[1], w: tr[2], h: tr[3] };
    } else {
      this.charlotteRect = { x: boatX + ax - (tr[0] + tr[2]), y: topLeftY + tr[1], w: tr[2], h: tr[3] };
    }

    this.lastBobber = state.view === "bb" ? {x: bobX, y: bobY} : null;

    // 11. Fishing line, lure-tinted bobber & strike exclamation
    if (state.view === "bb" && state.bb) {
      var bobDip = state.fishPhase === "strike"
        ? Math.round(Math.sin(time * 30) * 2)
        : (Math.floor(time * 1.4) % 2 === 0 ? 0 : 1);
      var lineEndY = bobY + bobDip;

      var lineCol = state.fishPhase === "reeling" && state.tension > 0.75
        ? "#FF6B57"
        : "rgba(216, 212, 204, 0.73)";

      var ctrlX, ctrlY;
      if (state.fishPhase === "bb_fly") {
        ctrlX = (rodTipX + bobX) * 0.5;
        ctrlY = (rodTipY + lineEndY) * 0.5 - 12;
      } else if (state.fishPhase === "reeling") {
        ctrlX = rodTipX + 0.5 * (bobX - rodTipX);
        ctrlY = rodTipY + 0.55 * (lineEndY - rodTipY);
      } else {
        ctrlX = rodTipX + 0.42 * (bobX - rodTipX);
        ctrlY = rodTipY + 0.86 * (lineEndY - rodTipY);
      }
      bresenhamLine(ctx, rodTipX, rodTipY, bobX, lineEndY, ctrlX, ctrlY, lineCol);

      // Lure-tinted bobber sprite (8x8, anchor [4, 5])
      var activeLure = (global.FishDB && global.FishDB.getEquippedLure) ? global.FishDB.getEquippedLure(save) : null;
      var lureId = activeLure ? activeLure.id : "lure_worm";
      var bobImg = this.optional["bobber_" + lureId] || this.essential.bobber;
      ctx.drawImage(bobImg, bobX - 4, lineEndY - 5);

      // Strike golden exclamation burst above bobber
      if (state.fishPhase === "strike") {
        ctx.fillStyle = "#2A1B12";
        ctx.fillRect(bobX - 1, lineEndY - 17, 4, 7);
        ctx.fillRect(bobX - 1, lineEndY - 9, 4, 4);
        ctx.fillStyle = "#FFD15C";
        ctx.fillRect(bobX, lineEndY - 16, 2, 5);
        ctx.fillRect(bobX, lineEndY - 8, 2, 2);
      }
    }

    // Keep the painted anchor rope and anchor visible when fishing effects cross them.
    if (state.view === "bb" && state.bb && anchorArt) {
      ctx.save();
      if (dir < 0) {
        ctx.translate(boatX, 0);
        ctx.scale(-1, 1);
        ctx.translate(-boatX, 0);
      }
      ctx.drawImage(anchorArt.canvas, topLeftX, topLeftY);
      ctx.restore();
    }

    // 12. Water splashes (fx/splash-sheet.png, 24x20, 6f @ 10fps, anchor [12, 14])
    for (var sj = 0; sj < this.splashes.length; sj++) {
      var spl = this.splashes[sj];
      var sScreenX = Math.round(W * 0.5 + (spl.wx - camX) * 0.85);
      var sFrame = Math.min(5, Math.floor((spl.age / spl.dur) * 6));
      var splashY = this._aboveControls(sScreenX - 12, Math.round(spl.y) - 14, 24, 20, shakeX, shakeY, 8);
      ctx.drawImage(this.essential.splash, sFrame * 24, 0, 24, 20, sScreenX - 12, splashY, 24, 20);
    }

    // 13. Staggered pet hearts in separate lanes, attached to the current boat.
    for (var hj = 0; hj < this.hearts.length; hj++) {
      var ht = this.hearts[hj];
      if (ht.age < 0 || ht.age >= 1.2) continue;
      var hs = ht.spec, htAge = ht.age;
      var heartOriginX = dir > 0 ? hs.origin[0] : fw - hs.origin[0];
      var heartX = Math.round(topLeftX + heartOriginX + dir * ht.lane + ht.jitterX +
        hs.sway * Math.sin(2 * Math.PI * htAge / 1.2));
      var heartY = Math.round(topLeftY + hs.origin[1] - 2 - hs.height / 2 + ht.jitterY -
        hs.speed * htAge);
      var heartSheet = this.optional["petHeart" + hs.size + "Sheet"];
      var heartImg = this.optional["petHeart" + hs.size] || this.essential.petHeart;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = htAge < .8 ? 1 : Math.max(0, (1.2 - htAge) / .4);
      if (heartSheet) {
        var heartFrame = htAge < .08 ? 0 : htAge < .16 ? 1 : htAge < .24 ? 2 :
          htAge < .9 ? 3 : htAge < 1.05 ? 4 : 5;
        ctx.drawImage(heartSheet, heartFrame * hs.cellW, 0, hs.cellW, hs.cellH,
          Math.round(heartX - hs.cellW / 2), Math.round(heartY - hs.cellH / 2), hs.cellW, hs.cellH);
      } else {
        ctx.drawImage(heartImg, Math.round(heartX - heartImg.width / 2), Math.round(heartY - heartImg.height / 2));
      }
      ctx.restore();
    }

    // 14. Catch celebration sparkles
    for (var kj = 0; kj < this.sparkles.length; kj++) {
      var sk = this.sparkles[kj];
      var kx = Math.round(boatX + sk.ox);
      var ky = Math.round(waterlineY + sk.oy);
      var ka = Math.min(1, (sk.life / sk.maxLife) * 1.4);
      ctx.fillStyle = sk.gold
        ? ("rgba(255, 218, 108, " + ka.toFixed(2) + ")")
        : ("rgba(255, 110, 186, " + ka.toFixed(2) + ")");
      ctx.fillRect(kx - 1, ky, 3, 1);
      ctx.fillRect(kx, ky - 1, 1, 3);
    }

    ctx.restore();

    // Fit desktop messages into the sky between the status labels and minimap.
    if (this.canvas.parentElement) {
      var msgFrame = this.canvas.parentElement;
      var desktopLayout = !this.isPortrait && global.innerWidth >= 768 && global.innerHeight > 500;
      var statusStack = msgFrame.querySelector(".hud-left-stack");
      var mapEl = msgFrame.querySelector(".hud-minimap-wrap");
      var messages = ["hudBanner", "hudCastWrap", "hudReelPanel", "hudStrikeBanner"]
        .map(function (id) { return document.getElementById(id); }).filter(Boolean);
      if (mapEl) mapEl.style.visibility = "";
      messages.forEach(function (el) {
        ["left", "width", "maxWidth"].forEach(function (prop) {
          if (el.dataset.hudPositioned) el.style[prop] = "";
        });
        delete el.dataset.hudPositioned;
      });
      if (desktopLayout && statusStack && mapEl && document.body.classList.contains("boat-art-ready")) {
        var frameBounds = msgFrame.getBoundingClientRect();
        var frameBorderLeft = parseFloat(global.getComputedStyle(msgFrame).borderLeftWidth) || 0;
        var leftEdge = statusStack.getBoundingClientRect().right - frameBounds.left - frameBorderLeft;
        var mapBounds = mapEl.getBoundingClientRect();
        var rightEdge = mapBounds.left - frameBounds.left - frameBorderLeft;
        var farRight = mapBounds.right - frameBounds.left - frameBorderLeft;
        var center = msgFrame.clientWidth / 2;
        messages.forEach(function (el) {
          var cs = global.getComputedStyle(el);
          if (el.classList.contains("hidden") || cs.display === "none") return;
          var naturalWidth = el.offsetWidth;
          if (el.scrollWidth > el.clientWidth) naturalWidth = el.scrollWidth + 3;
          var pulse = el.id === "hudStrikeBanner" ? naturalWidth * .025 : 0;
          var gap = 8 + pulse;
          var low = leftEdge + gap, high = rightEdge - gap;
          if (center - naturalWidth / 2 >= low && center + naturalWidth / 2 <= high) return;
          var available = high - low;
          // If the banner or meters would become too narrow, temporarily give
          // the message the minimap's space, as on short landscape screens.
          var needed = el.id === "hudBanner" || el.id === "hudStrikeBanner" ? naturalWidth : 240;
          if (available < needed) {
            high = farRight - pulse;
            available = high - low;
            mapEl.style.visibility = "hidden";
          }
          var width = Math.min(naturalWidth, Math.max(1, available));
          var messageCenter = (low + high) / 2;
          el.style.left = Math.round(messageCenter * 100) / 100 + "px";
          el.style.maxWidth = Math.floor(Math.max(1, available)) + "px";
          if (el.id === "hudCastWrap" || el.id === "hudReelPanel") {
            el.style.width = Math.floor(width) + "px";
          }
          el.dataset.hudPositioned = "1";
        });
      }
    }

    if ((this.isPortrait || !(global.innerHeight <= 500)) && this.canvas.parentElement) {
      var smallFrame = this.canvas.parentElement;
      var smallHud = smallFrame.querySelector(".hud-top-row");
      if (smallHud) {
        var smallTop = Math.ceil(smallHud.getBoundingClientRect().bottom - smallFrame.getBoundingClientRect().top -
          (parseFloat(global.getComputedStyle(smallFrame).borderTopWidth) || 0) + 4);
        if (smallFrame.style.getPropertyValue("--small-banner-top") !== smallTop + "px") {
          smallFrame.style.setProperty("--small-banner-top", smallTop + "px");
        }
        if (smallFrame.style.getPropertyValue("--hud-message-top") !== smallTop + "px") {
          smallFrame.style.setProperty("--hud-message-top", smallTop + "px");
        }
      }
    }
  };

  global.Boat2DPixelEngine = LakesideBoatEngine;
})(window);
