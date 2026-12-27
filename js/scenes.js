/* v5 Sweet Spot Peak GBA Scenes (240x400), v6 7-Frame Sprite Engine, SNES Black Bass View & Pixel Polaroid Card */
(function (global) {
  "use strict";

  var W = 240;
  var H = 400;

  // Deterministic PRNG for procedural pixel textures
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function creekShoreY(x) {
    return 178 + Math.floor(48 * (x / 240)) + Math.floor(8 * Math.sin(x * 0.045) + 4 * Math.cos(x * 0.11));
  }

  function creekPathDist(x, y) {
    if (x > 214) return 99;
    var py = 144 + 68 * (x / 215) + 7 * Math.sin(x * 0.042);
    return Math.abs(y - py);
  }

  function drawOrganicTree(ctx, cx, baseY, kind, rng) {
    // Trunk
    if (kind === "birch") {
      GBA.rect(ctx, cx - 3, baseY - 26, 7, 26, "out_char");
      GBA.rect(ctx, cx - 2, baseY - 25, 5, 24, "crm_3");
      GBA.rect(ctx, cx + 1, baseY - 25, 2, 24, "crm_0");
      for (var by = baseY - 22; by < baseY - 3; by += 5) {
        GBA.rect(ctx, cx - 2, by, 3, 1, "sad_1");
      }
    } else {
      GBA.rect(ctx, cx - 5, baseY - 24, 10, 24, "out_wood");
      GBA.rect(ctx, cx - 4, baseY - 23, 8, 22, "wd_2");
      GBA.rect(ctx, cx - 4, baseY - 23, 3, 22, "wd_3");
      GBA.rect(ctx, cx + 2, baseY - 23, 2, 22, "wd_1");
      // Flared roots
      GBA.line(ctx, cx - 4, baseY - 2, cx - 9, baseY + 2, "wd_1");
      GBA.line(ctx, cx + 3, baseY - 2, cx + 9, baseY + 2, "wd_0");
      GBA.line(ctx, cx - 3, baseY - 3, cx - 7, baseY + 1, "wd_3");
    }

    // Multi-tone organic leaf tufts (no plain circles!)
    var tuftCount = kind === "pine" ? 30 : 38;
    var tufts = [];
    for (var i = 0; i < tuftCount; i++) {
      var angle = rng() * Math.PI * 2;
      var rad = Math.sqrt(rng());
      var rx = kind === "pine" ? 18 * (1 - 0.35 * (i / tuftCount)) : 23;
      var ry = kind === "pine" ? 26 : 19;
      var tx = cx + Math.cos(angle) * rx * rad;
      var ty = (baseY - 36) + Math.sin(angle) * ry * rad - (kind === "pine" ? (i / tuftCount) * 14 : 0);
      tufts.push({ x: Math.round(tx), y: Math.round(ty), r: 4 + Math.floor(rng() * 4) });
    }
    // Pass 1: dark outline / pine-teal shadow
    for (var j = 0; j < tufts.length; j++) {
      GBA.ellipse(ctx, tufts[j].x, tufts[j].y + 1, tufts[j].r + 1, tufts[j].r, "out_leaf");
    }
    for (var j2 = 0; j2 < tufts.length; j2++) {
      GBA.ellipse(ctx, tufts[j2].x, tufts[j2].y, tufts[j2].r, tufts[j2].r - 1, "grn_1");
    }
    // Pass 2: mid emerald + sunlit top-left highlights
    for (var j3 = 0; j3 < tufts.length; j3++) {
      var tf = tufts[j3];
      if (tf.y < baseY - 32) {
        GBA.ellipse(ctx, tf.x - 1, tf.y - 1, Math.max(2, tf.r - 1), Math.max(2, tf.r - 2), "grn_2");
      }
      if (tf.y < baseY - 40 && tf.x < cx + 10) {
        GBA.ellipse(ctx, tf.x - 1, tf.y - 2, Math.max(2, tf.r - 2), Math.max(1, tf.r - 3), "grn_3");
      }
      if (tf.y < baseY - 45 && tf.x < cx + 4 && rng() > 0.45) {
        GBA.rect(ctx, tf.x - 2, tf.y - 3, 3, 2, "grn_4");
      }
    }
  }

  function drawBoulder(ctx, cx, cy, rx, ry) {
    GBA.ellipse(ctx, cx, cy + 2, rx + 1, ry, "out_char");
    GBA.ellipse(ctx, cx, cy, rx, ry, "stn_0");
    GBA.ellipse(ctx, cx - 1, cy - 1, Math.max(2, rx - 1), Math.max(2, ry - 1), "stn_1");
    GBA.ellipse(ctx, cx - 2, cy - 2, Math.max(1, rx - 3), Math.max(1, ry - 2), "stn_2");
    GBA.rect(ctx, cx - Math.floor(rx * 0.5), cy - Math.floor(ry * 0.6), 3, 1, "grn_3"); // moss cap
  }

  function drawGnarledBassLog(ctx) {
    // Half-submerged Jordan Lake flooded-timber bass log with root flare & broken branch!
    var x0 = 28, y0 = 258, x1 = 132, y1 = 296;
    for (var i = 0; i <= 48; i++) {
      var t = i / 48;
      var lx = Math.round(x0 + (x1 - x0) * t);
      var ly = Math.round(y0 + (y1 - y0) * t + Math.sin(t * 5) * 1.6);
      var rad = Math.round(7 - t * 2.5);
      // Submerged shadow + waterline ripple hugging the log
      GBA.ellipse(ctx, lx, ly + rad + 2, rad + 2, 3, "wat_0");
      if (i % 3 === 0) GBA.rect(ctx, lx - 2, ly + rad + 1, 4, 1, "wat_4");
      // Bark core
      GBA.ellipse(ctx, lx, ly, rad, Math.max(3, rad - 1), "out_wood");
      GBA.ellipse(ctx, lx, ly - 1, Math.max(2, rad - 1), Math.max(2, rad - 2), (i % 4 === 0) ? "wd_1" : "wd_2");
      if (i % 2 === 0) GBA.rect(ctx, lx - 1, ly - rad + 1, 2, 2, "wd_3");
      // Moss patches
      if (i === 5 || i === 16 || i === 28 || i === 36) {
        GBA.rect(ctx, lx - 2, ly - rad, 5, 2, "grn_3");
        GBA.rect(ctx, lx - 1, ly - rad - 1, 3, 1, "grn_4");
      }
    }
    // Root flare at left end
    GBA.line(ctx, 28, 255, 19, 245, "out_wood");
    GBA.line(ctx, 29, 255, 20, 245, "wd_2");
    GBA.line(ctx, 26, 260, 19, 268, "wd_1");
    // Broken upward branch
    GBA.line(ctx, 64, 266, 73, 247, "out_wood");
    GBA.line(ctx, 65, 266, 74, 247, "wd_3");
    GBA.line(ctx, 66, 266, 75, 248, "wd_1");
  }

  function createCreekBackdrop() {
    var cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    var ctx = cv.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    var rng = mulberry32(42);

    // 1. Crisp GBA banded sky + sculpted clouds
    GBA.fillGbaBandedSky(ctx, [
      [0, 22, "sky_day_0"],
      [22, 44, "sky_day_1"],
      [44, 68, "sky_day_2"]
    ], 0, W, 5);
    var clouds = [[44, 18, 18], [138, 14, 22], [206, 22, 16]];
    for (var ci = 0; ci < clouds.length; ci++) {
      var cl = clouds[ci];
      GBA.ellipse(ctx, cl[0], cl[1], cl[2], 6, "crm_3");
      GBA.ellipse(ctx, cl[0] - 5, cl[1] - 3, Math.round(cl[2] * 0.65), 5, "crm_3");
      GBA.ellipse(ctx, cl[0] + 4, cl[1] + 3, Math.round(cl[2] * 0.8), 3, "sky_day_2");
    }

    // 2. Misty distant Jordan Lake / Piedmont hills + wooded ridge
    for (var x = 0; x < W; x++) {
      var farY = 38 + Math.floor(8 * Math.sin(x * 0.026 + 1.1) + 4 * Math.cos(x * 0.065));
      GBA.rect(ctx, x, farY, 1, 64 - farY, "hill_far_0");
      GBA.rect(ctx, x, farY, 1, 3, "hill_far_1");
      var midY = 50 + Math.floor(6 * Math.sin(x * 0.035) + 3 * Math.cos(x * 0.09));
      GBA.rect(ctx, x, midY, 1, 118 - midY, "grn_0");
      GBA.rect(ctx, x, midY, 1, 3, "grn_1");
    }

    // 3. Textured grass turf, worn dirt & pebble footpath, NC red-clay shoreline cut, clear creek water!
    for (var y = 96; y < H; y++) {
      for (var gx = 0; gx < W; gx++) {
        var sy = creekShoreY(gx);
        if (y < sy) {
          var pd = creekPathDist(gx, y);
          var wob = 2.2 * Math.sin(gx * 0.17 + y * 0.13);
          var col;
          if (pd < 6.5 + wob && y > 134 && y < sy - 5) {
            if (pd > 4.6 + wob) col = ((gx + y) & 1) === 0 ? "tan_1" : "grn_2";
            else if ((gx * 11 + y * 7) % 23 === 0) col = "stn_2";
            else if ((gx * 5 + y * 13) % 17 === 0) col = "clay_1";
            else col = GBA.bayer4(gx, y) < 0.45 ? "wd_4" : "tan_2";
          } else {
            var n = Math.sin(gx * 0.08 + Math.cos(y * 0.11) * 1.4) * 0.65 + Math.cos(y * 0.13 + Math.sin(gx * 0.09) * 1.2) * 0.65 + Math.sin((gx - y) * 0.05) * 0.3;
            var b = GBA.bayer4(gx, y);
            if (y < 118 && n < 0.3) col = b < 0.5 ? "grn_1" : "grn_2";
            else if (n > 0.75) col = b < 0.55 ? "grn_4" : "grn_3";
            else if (n > -0.2) col = b < 0.5 ? "grn_3" : "grn_2";
            else col = b < 0.45 ? "grn_1" : "grn_2";
            // Occasional tiny wildflowers
            if ((gx * 37 + y * 53) % 311 === 0 && y > 110 && y < sy - 8) col = "yel_3";
            else if ((gx * 29 + y * 41) % 389 === 0 && y > 115 && y < sy - 8) col = "crm_3";
          }
          GBA.px(ctx, gx, y, col);
        } else if (y < sy + 9) {
          // NC Red-Clay shoreline cut!
          var cd = y - sy;
          var ccol = cd < 2 ? "clay_2" : (cd < 6 ? "clay_1" : "clay_0");
          if (((gx + y) % 7 === 0) && cd > 2 && cd < 7) ccol = "clay_0";
          GBA.px(ctx, gx, y, ccol);
        } else if (y < sy + 12) {
          // Foam/shallow edge
          GBA.px(ctx, gx, y, ((gx + y) & 1) === 0 ? "crm_3" : "wat_4");
        } else {
          // Layered turquoise -> deep bass pool creek water with 2x2 GBA dither bands
          var depth = y - (sy + 12);
          var wcol;
          if (depth < 24) {
            wcol = (depth > 18 && GBA.bayer4(gx, y) < (depth - 18) / 6) ? "wat_2" : "wat_3";
            // Subtle shoreline bank reflections
            if (depth < 14 && ((gx * 7 + y * 3) % 19 < 4)) wcol = "wat_refl";
          } else if (depth < 72) {
            wcol = (depth > 64 && GBA.bayer4(gx, y) < (depth - 64) / 8) ? "wat_1" : "wat_2";
          } else if (depth < 130) {
            wcol = (depth > 120 && GBA.bayer4(gx, y) < (depth - 120) / 10) ? "wat_0" : "wat_1";
          } else {
            wcol = "wat_0";
          }
          GBA.px(ctx, gx, y, wcol);
        }
      }
    }

    // 4. Submerged shallow pebble-bed clusters
    var pebbles = [[32, 212], [68, 224], [116, 232], [174, 248], [208, 258], [92, 215]];
    for (var pi = 0; pi < pebbles.length; pi++) {
      var pb = pebbles[pi];
      GBA.ellipse(ctx, pb[0], pb[1], 5, 3, "wat_sub_stn");
      GBA.ellipse(ctx, pb[0] - 1, pb[1] - 1, 3, 2, "wat_sub_snd");
    }

    // 5. Gnarled exposed roots gripping NC red-clay cut
    var rootXs = [36, 94, 152, 204];
    for (var ri = 0; ri < rootXs.length; ri++) {
      var rx = rootXs[ri];
      var rsy = creekShoreY(rx);
      GBA.line(ctx, rx - 3, rsy - 3, rx + 2, rsy + 7, "wd_0");
      GBA.line(ctx, rx - 2, rsy - 3, rx + 3, rsy + 6, "wd_2");
      GBA.line(ctx, rx + 2, rsy - 1, rx + 7, rsy + 6, "wd_1");
    }

    // 6. Piedmont Oak, Pine & Birch Treeline
    drawOrganicTree(ctx, 24, 102, "oak", rng);
    drawOrganicTree(ctx, 68, 92, "pine", rng);
    drawOrganicTree(ctx, 118, 98, "oak", rng);
    drawOrganicTree(ctx, 170, 90, "pine", rng);
    drawOrganicTree(ctx, 214, 102, "birch", rng);

    // 7. Varied mossy stones along bank & creek
    drawBoulder(ctx, 16, creekShoreY(16) - 3, 9, 5);
    drawBoulder(ctx, 68, creekShoreY(68) - 2, 6, 4);
    drawBoulder(ctx, 125, creekShoreY(125) - 2, 7, 4);
    drawBoulder(ctx, 196, creekShoreY(196) - 2, 9, 5);
    drawBoulder(ctx, 24, 344, 10, 6);
    drawBoulder(ctx, 48, 358, 6, 4);

    // 8. Gnarled half-submerged bass log
    drawGnarledBassLog(ctx);

    // 9. Lily pads with tiny pink blooms
    var pads = [[22, 286, true], [212, 256, true], [204, 294, true], [164, 356, false]];
    for (var lpi = 0; lpi < pads.length; lpi++) {
      var lp = pads[lpi];
      GBA.ellipse(ctx, lp[0], lp[1] + 1, 9, 5, "out_leaf");
      GBA.ellipse(ctx, lp[0], lp[1], 8, 4, "grn_2");
      GBA.ellipse(ctx, lp[0] - 1, lp[1] - 1, 6, 3, "grn_3");
      GBA.rect(ctx, lp[0] + 4, lp[1], 4, 1, "wat_1"); // lily notch
      if (lp[2]) {
        GBA.rect(ctx, lp[0] - 1, lp[1] - 2, 3, 2, "pnk_3");
        GBA.px(ctx, lp[0], lp[1] - 2, "yel_3");
      }
    }

    return cv;
  }

  function createDockBackdrop() {
    var cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    var ctx = cv.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    // 1. 6 bold solid sunset sky bands with crisp 5px 2x2 checkerboard pixel-dither seams!
    GBA.fillGbaBandedSky(ctx, [
      [0, 30, "twi_1"],
      [30, 56, "twi_2"],
      [56, 82, "twi_3"],
      [82, 108, "twi_4"],
      [108, 128, "sun_0"],
      [128, 144, "sun_1"]
    ], 0, W, 5);

    // 2. Sculpted Golden Sun cumulus clouds with sunlit amber rims
    var clouds = [[48, 46, 22], [112, 30, 19], [114, 74, 24], [36, 84, 22]];
    for (var ci = 0; ci < clouds.length; ci++) {
      var cl = clouds[ci];
      GBA.ellipse(ctx, cl[0], cl[1], cl[2], 7, "twi_1");
      GBA.ellipse(ctx, cl[0], cl[1] - 2, Math.round(cl[2] * 0.72), 6, "twi_2");
      GBA.ellipse(ctx, cl[0], cl[1] + 5, cl[2], 3, "sun_1");
      GBA.ellipse(ctx, cl[0], cl[1] + 6, Math.round(cl[2] * 0.85), 2, "sun_3");
    }

    // 3. Setting sun glowing between Piedmont hills
    GBA.ellipse(ctx, 88, 140, 14, 14, "sun_2");
    GBA.ellipse(ctx, 88, 140, 10, 10, "sun_3");
    GBA.ellipse(ctx, 88, 141, 6, 6, "crm_3");

    // 4. 2-layer Jordan Lake Piedmont pine & rolling hill silhouettes
    for (var x = 0; x < W; x++) {
      var farY = 104 + Math.floor(18 * Math.sin(x * 0.022 + 0.5) + 10 * Math.cos(x * 0.048));
      // Dip around setting sun at x=88
      var dip = Math.max(0, 32 - Math.abs(x - 88) * 0.65);
      var hy = Math.min(143, Math.round(farY + dip));
      GBA.rect(ctx, x, hy, 1, 144 - hy, "mtn_1");
      // Near Piedmont pine treeline teeth
      var pineTooth = (x % 7 === 0 || x % 7 === 3) ? -7 : ((x % 7 === 1 || x % 7 === 6) ? -4 : -1);
      var py = Math.min(143, hy + 16 + pineTooth);
      if (Math.abs(x - 88) > 16) {
        GBA.rect(ctx, x, py, 1, 144 - py, "mtn_0");
      }
    }

    // 5. 5 bold twilight lake bands with crisp 5px 2x2 checkerboard pixel-dither seams!
    GBA.fillGbaBandedSky(ctx, [
      [144, 180, "twi_3"],
      [180, 224, "twi_2"],
      [224, 276, "twi_1"],
      [276, 336, "twi_0"],
      [336, 400, "wat_0"]
    ], 0, W, 5);

    // Inverted pine shoreline reflection
    for (var rx = 0; rx < W; rx += 3) {
      if (Math.abs(rx - 88) < 18) continue;
      var rh = 8 + ((rx * 13) % 10);
      for (var ry = 146; ry < 146 + rh; ry += 2) {
        GBA.rect(ctx, rx, ry, 2, 1, "mtn_0");
      }
    }

    // Shimmering sun reflection path across Jordan Lake
    for (var sy = 146; sy < 328; sy += 2) {
      var spread = 8 + ((sy - 146) * 0.14);
      var col = sy < 190 ? "sun_3" : (sy < 250 ? "sun_2" : (sy < 295 ? "sun_1" : "twi_4"));
      var segW = Math.max(2, Math.round(spread * (0.4 + 0.6 * Math.abs(Math.sin(sy * 0.37)))));
      GBA.rect(ctx, Math.round(88 - segW), sy, segW * 2, 1, col);
      if (sy % 4 === 0) GBA.rect(ctx, Math.round(88 - segW * 0.5), sy, Math.round(segW), 1, "crm_3");
    }

    // 6. Isometric weathered wood-grain Farrington Point dock!
    // Pilings underneath
    var pilings = [[26, 268, 304], [80, 300, 334], [134, 326, 366]];
    for (var pi = 0; pi < pilings.length; pi++) {
      var pl = pilings[pi];
      GBA.rect(ctx, pl[0] - 4, pl[1], 9, pl[2] - pl[1], "out_wood");
      GBA.rect(ctx, pl[0] - 3, pl[1], 7, pl[2] - pl[1] - 1, "wd_1");
      GBA.rect(ctx, pl[0] - 2, pl[1], 3, pl[2] - pl[1] - 1, "wd_2");
      // Mossy waterline ring
      GBA.rect(ctx, pl[0] - 3, pl[2] - 4, 7, 3, "grn_1");
      GBA.rect(ctx, pl[0] - 5, pl[2], 11, 1, "wat_4");
    }

    // Dock deck polygon: top-left (18,244), top-mid (114,212), right-mid (240,278), bottom-right (240,388), bottom-left (18,266)
    // Isometric wood planks drawn row-by-row with Bayer-dithered amber lantern light pool!
    var lanX = 48, lanY = 250;
    for (var dy = 212; dy < 392; dy++) {
      for (var dx = 18; dx < W; dx++) {
        // Compute isometric deck bounds
        var topEdge = dx < 114 ? (244 - (dx - 18) * (32 / 96)) : (212 + (dx - 114) * (66 / 126));
        var botEdge = 266 + (dx - 18) * (122 / 222);
        if (dy < topEdge || dy > botEdge + 8) continue;

        if (dy > botEdge) {
          // Side trim fascia board
          var fcol = dy > botEdge + 5 ? "out_wood" : ((dx % 9 === 0) ? "wd_0" : "wd_1");
          GBA.px(ctx, dx, dy, fcol);
          continue;
        }

        // Isometric plank index along diagonal
        var plankCoord = Math.floor((dx * 0.56 + dy * 0.84) / 7);
        var plankMod = Math.floor((dx * 0.56 + dy * 0.84) % 7);
        var seam = plankMod === 0;
        var nail = (plankMod === 3) && ((Math.floor(dx * 0.84 - dy * 0.56) % 28 + 28) % 28 === 4);

        // Distance to lantern amber light pool on dock planks
        var ldx = (dx - lanX) / 34;
        var ldy = (dy - lanY) / 24;
        var ldist = Math.sqrt(ldx * ldx + ldy * ldy);
        var b = GBA.bayer4(dx, dy);

        var pcol;
        if (seam) {
          pcol = ldist < 0.75 ? "wd_1" : "out_wood";
        } else if (nail) {
          pcol = "out_char";
        } else {
          // Wood grain variation
          var grain = ((dx * 3 + plankCoord * 11) % 7 === 0);
          if (ldist < 0.55) {
            pcol = b < 0.65 ? "sun_3" : "sun_2";
          } else if (ldist < 0.92) {
            pcol = b < (0.92 - ldist) / 0.37 ? "sun_2" : "wd_4";
          } else if (ldist < 1.32) {
            pcol = b < (1.32 - ldist) / 0.4 ? "wd_3" : "wd_2";
          } else {
            pcol = grain ? "wd_1" : ((plankCoord & 1) ? "wd_2" : "wd_3");
            if (dy > botEdge - 4) pcol = "wd_1";
          }
        }
        GBA.px(ctx, dx, dy, pcol);
      }
    }

    // 7. Lantern post + hanging glowing amber lantern
    GBA.rect(ctx, 24, 160, 8, 98, "out_wood");
    GBA.rect(ctx, 25, 161, 6, 96, "wd_2");
    GBA.rect(ctx, 25, 161, 2, 96, "wd_3");
    // Cross-arm
    GBA.rect(ctx, 22, 158, 34, 6, "out_wood");
    GBA.rect(ctx, 23, 159, 32, 4, "wd_2");
    GBA.line(ctx, 31, 174, 42, 163, "out_char");
    // Hanging lantern housing
    GBA.rect(ctx, 42, 171, 12, 18, "out_char");
    GBA.rect(ctx, 43, 172, 10, 2, "stn_1");
    GBA.rect(ctx, 43, 174, 10, 12, "sun_2");
    GBA.rect(ctx, 45, 176, 6, 8, "sun_3");
    GBA.rect(ctx, 46, 178, 4, 4, "crm_3");
    GBA.rect(ctx, 43, 186, 10, 2, "stn_1");

    // 8. Coiled rope & red/cream tackle box on planks
    GBA.ellipse(ctx, 54, 272, 7, 4, "out_wood");
    GBA.ellipse(ctx, 54, 272, 6, 3, "wd_4");
    GBA.ellipse(ctx, 54, 272, 3, 2, "wd_2");

    // Tackle box
    GBA.rect(ctx, 104, 252, 20, 16, "out_char");
    GBA.rect(ctx, 105, 253, 18, 6, "red_1");
    GBA.rect(ctx, 105, 253, 18, 2, "red_2");
    GBA.rect(ctx, 105, 259, 18, 8, "crm_2");
    GBA.rect(ctx, 105, 265, 18, 2, "crm_1");
    GBA.rect(ctx, 111, 249, 6, 3, "stn_2"); // handle
    GBA.rect(ctx, 112, 258, 4, 3, "stn_3"); // latch

    return cv;
  }

  // Expressive 3/4 isometric angler (standing at Morgan Creek, seated at Farrington Pt)
  function drawAngler(ctx, x, y, mode, rodFlex, lineTipX, lineTipY) {
    var flex = rodFlex || 0;
    if (mode === "creek") {
      // Standing 3/4 casting stance
      // Shadow
      GBA.ellipse(ctx, x + 2, y + 18, 10, 4, "wd_0");
      // Boots & jeans
      GBA.rect(ctx, x - 5, y + 13, 5, 4, "wd_0");
      GBA.rect(ctx, x + 4, y + 13, 5, 4, "wd_0");
      GBA.rect(ctx, x - 4, y + 5, 4, 9, "dnm_1");
      GBA.rect(ctx, x + 3, y + 5, 4, 9, "dnm_0");
      // Shirt & olive tackle vest
      GBA.rect(ctx, x - 4, y - 6, 11, 12, "out_char");
      GBA.rect(ctx, x - 3, y - 5, 9, 10, "crm_3");
      GBA.rect(ctx, x + 1, y - 5, 5, 10, "grn_2");
      GBA.rect(ctx, x + 2, y - 4, 3, 4, "grn_3");
      // Head, hair & red-white cap with brim
      GBA.rect(ctx, x - 3, y - 14, 9, 8, "out_umber");
      GBA.rect(ctx, x - 2, y - 13, 7, 7, "skin_1");
      GBA.rect(ctx, x + 3, y - 13, 3, 7, "wd_1"); // hair
      GBA.px(ctx, x - 1, y - 11, "out_char"); // eye
      // Cap
      GBA.rect(ctx, x - 4, y - 17, 10, 4, "red_1");
      GBA.rect(ctx, x - 7, y - 14, 6, 2, "red_0"); // cap brim facing left
      GBA.rect(ctx, x - 2, y - 16, 4, 2, "crm_3");
      // Arms holding rod
      GBA.rect(ctx, x - 8, y - 2, 6, 3, "skin_1");

      var handX = x - 8, handY = y - 1;
      var rodTipX = x - 38;
      var rodTipY = y - 24 + Math.round(flex * 14);
      var midX = Math.round((handX + rodTipX) * 0.5);
      var midY = Math.round((handY + rodTipY) * 0.5 - 6 + flex * 5);
      GBA.drawParabolicCurve(ctx, handX, handY, midX, midY, rodTipX, rodTipY, "wd_0", 20);
      GBA.drawParabolicCurve(ctx, handX, handY - 1, midX, midY - 1, rodTipX, rodTipY - 1, "wd_3", 20);

      if (lineTipX != null && lineTipY != null) {
        var sagX = Math.round((rodTipX + lineTipX) * 0.5 - 6 + flex * 8);
        var sagY = Math.round((rodTipY + lineTipY) * 0.5 + (flex > 0.2 ? -4 : 10));
        GBA.drawParabolicCurve(ctx, rodTipX, rodTipY, sagX, sagY, lineTipX, lineTipY, "crm_3", 28);
      }
    } else {
      // Seated 3/4 twilight stance on Farrington Point Dock
      GBA.ellipse(ctx, x + 2, y + 12, 11, 4, "out_wood");
      // Boots & bent denim legs
      GBA.rect(ctx, x - 9, y + 8, 6, 4, "wd_0");
      GBA.rect(ctx, x - 6, y + 3, 10, 6, "dnm_1");
      GBA.rect(ctx, x - 4, y + 4, 8, 4, "dnm_2");
      // Flannel green jacket
      GBA.rect(ctx, x - 3, y - 8, 12, 12, "out_leaf");
      GBA.rect(ctx, x - 2, y - 7, 10, 10, "grn_2");
      GBA.rect(ctx, x - 2, y - 7, 4, 10, "grn_3");
      // Head + hair
      GBA.rect(ctx, x - 3, y - 16, 9, 8, "out_umber");
      GBA.rect(ctx, x - 2, y - 15, 7, 7, "skin_1");
      GBA.rect(ctx, x - 3, y - 17, 10, 4, "wd_1");
      GBA.px(ctx, x + 3, y - 13, "out_char");
      // Arms holding rod toward right/water
      GBA.rect(ctx, x + 4, y - 4, 6, 3, "skin_1");

      var dHandX = x + 9, dHandY = y - 3;
      var dTipX = x + 44;
      var dTipY = y - 34 + Math.round(flex * 16);
      var dMidX = Math.round((dHandX + dTipX) * 0.5);
      var dMidY = Math.round((dHandY + dTipY) * 0.5 - 6 + flex * 6);
      GBA.drawParabolicCurve(ctx, dHandX, dHandY, dMidX, dMidY, dTipX, dTipY, "wd_0", 20);
      GBA.drawParabolicCurve(ctx, dHandX, dHandY - 1, dMidX, dMidY - 1, dTipX, dTipY - 1, "wd_3", 20);

      if (lineTipX != null && lineTipY != null) {
        var dSagX = Math.round((dTipX + lineTipX) * 0.5 + 8 - flex * 7);
        var dSagY = Math.round((dTipY + lineTipY) * 0.5 + (flex > 0.2 ? -3 : 8));
        GBA.drawParabolicCurve(ctx, dTipX, dTipY, dSagX, dSagY, lineTipX, lineTipY, "crm_3", 28);
      }
    }
  }

  // Charlotte v6 Sprite Loader (392x44 = 7 frames of 56x44)
  // 0=Idle/Sit, 1=Sniff/Point, 2=Wag/Bark, 3=Splash/Fetch, 4=Clean Sprint/Chase (NO BALL), 5=Night Pink LED, 6=Carry Yellow Softball in Mouth
  var charlotteImg = new Image();
  var charlotteReady = false;
  charlotteImg.onload = function () { charlotteReady = true; };
  charlotteImg.src = "assets/charlotte-sprites.png";

  function drawCharlotte(ctx, frameIdx, cx, cy, flipH, isNight) {
    var f = Math.max(0, Math.min(6, frameIdx | 0));
    var x = Math.round(cx - 28);
    var y = Math.round(cy - 36);

    // Subtle feathered pink LED plank spill under Charlotte at Farrington Point Dock
    if (isNight) {
      for (var py = -12; py <= 12; py += 2) {
        for (var px = -18; px <= 18; px += 2) {
          var d = Math.sqrt((px / 18) * (px / 18) + (py / 12) * (py / 12));
          if (d < 1.0 && GBA.bayer4(cx + px, cy + py) < (1.0 - d) * 0.55) {
            GBA.px(ctx, cx + px, cy + py - 4, d < 0.55 ? "pnk_2" : "pnk_0");
          }
        }
      }
    } else {
      // Soft ground shadow
      GBA.ellipse(ctx, cx, cy + 4, 15, 4, "wd_0");
    }

    // Frame 5 in the v5 strip has a baked twilight dock card backdrop; for live transparent compositing
    // on dock planks & boat bow, use transparent Frame 0 (or active pose) + glowing pink LED collar overlay!
    var drawFrame = (f === 5) ? 0 : f;
    if (charlotteReady) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (flipH) {
        ctx.translate(cx * 2, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(charlotteImg, drawFrame * 56, 0, 56, 44, x, y, 56, 44);
      if (isNight) {
        GBA.rect(ctx, cx - 10, cy - 18, 13, 3, "pnk_2");
        GBA.rect(ctx, cx - 8, cy - 17, 9, 1, "pnk_4");
      }
      ctx.restore();
    } else {
      // Instant fallback silhouette while image loads
      GBA.ellipse(ctx, cx, cy - 8, 12, 8, "tan_2");
      GBA.ellipse(ctx, cx - 10, cy - 12, 6, 5, "tan_3");
      GBA.rect(ctx, cx - 16, cy - 11, 5, 3, "muz_1");
    }
  }

  // Draw crisp mini pixel Polaroid photo scene (shared by in-canvas Trophy Popup & Album!)
  function drawPolaroidPhotoContents(ctx, x, y, w, h, catchObj) {
    var isNight = catchObj.spot === "dock";
    // Sky/water backdrop inside Polaroid
    if (isNight) {
      GBA.fillGbaBandedSky(ctx, [
        [y, y + 14, "twi_2"],
        [y + 14, y + 26, "twi_4"],
        [y + 26, y + 38, "sun_1"],
        [y + 38, y + h, "twi_0"]
      ], x, x + w, 4);
    } else {
      GBA.fillGbaBandedSky(ctx, [
        [y, y + 18, "sky_day_0"],
        [y + 18, y + 34, "sky_day_1"],
        [y + 34, y + 48, "grn_2"],
        [y + 48, y + h, "wat_2"]
      ], x, x + w, 4);
    }

    // Smiling bearded angler holding the trophy!
    var ax = x + Math.round(w * 0.52);
    var ay = y + Math.round(h * 0.42);
    // Flannel shoulders & torso
    GBA.rect(ctx, ax - 18, ay + 6, 36, h - (ay + 6 - y), "grn_1");
    GBA.rect(ctx, ax - 16, ay + 8, 32, h - (ay + 8 - y), "grn_2");
    for (var px = ax - 12; px <= ax + 12; px += 8) {
      GBA.rect(ctx, px, ay + 8, 1, h - (ay + 8 - y), "grn_0");
    }
    // Olive cap & head with beard
    GBA.rect(ctx, ax - 9, ay - 16, 18, 6, "grn_1");
    GBA.rect(ctx, ax - 11, ay - 11, 22, 3, "grn_0");
    GBA.rect(ctx, ax - 8, ay - 9, 16, 14, "skin_1");
    GBA.rect(ctx, ax - 8, ay - 2, 16, 8, "wd_1"); // beard
    GBA.rect(ctx, ax - 4, ay + 1, 8, 2, "crm_3"); // big grin!
    GBA.px(ctx, ax - 4, ay - 5, "out_char");
    GBA.px(ctx, ax + 4, ay - 5, "out_char");

    // Held Pixel Fish Species!
    FishDB.drawPixelFish(ctx, catchObj.speciesId, ax - 10, ay + 16, 1);

    // Floppy-eared Charlotte photobombing in bottom-right corner!
    var cx = x + w - 16;
    var cy = y + h - 14;
    GBA.ellipse(ctx, cx, cy + 5, 11, 9, "crm_2");
    GBA.ellipse(ctx, cx, cy - 3, 9, 7, "tan_2");
    GBA.ellipse(ctx, cx - 9, cy - 2, 4, 6, "tan_1"); // soft floppy ear L
    GBA.ellipse(ctx, cx + 8, cy - 2, 4, 6, "tan_1"); // soft floppy ear R
    GBA.rect(ctx, cx - 7, cy - 2, 7, 5, "muz_1"); // dark charcoal muzzle
    GBA.px(ctx, cx - 4, cy - 5, "out_char");
    GBA.px(ctx, cx + 2, cy - 5, "out_char");
    GBA.rect(ctx, cx - 5, cy + 3, 3, 3, "pnk_2"); // happy tongue
    // Blue day collar or glowing pink LED night collar!
    if (isNight) {
      GBA.rect(ctx, cx - 8, cy + 4, 15, 3, "pnk_2");
      GBA.rect(ctx, cx - 6, cy + 5, 11, 1, "pnk_4");
    } else {
      GBA.rect(ctx, cx - 8, cy + 4, 15, 3, "blu_1");
      GBA.rect(ctx, cx - 2, cy + 6, 3, 2, "slv_1");
    }
  }

  // Full in-canvas GBA Pixel Polaroid Trophy Popup!
  function drawPolaroidOverlay(ctx, catchObj, timer) {
    // Dim behind Polaroid with classic checkerboard dither
    ctx.fillStyle = "rgba(8, 12, 24, 0.55)";
    ctx.fillRect(0, 0, W, H);

    var pw = 148, ph = 172;
    var px0 = Math.round((W - pw) / 2);
    var py0 = Math.round((H - ph) / 2) - 8;

    // Drop shadow + Polaroid paper frame
    GBA.rect(ctx, px0 + 4, py0 + 4, pw, ph, "out_char");
    GBA.rect(ctx, px0, py0, pw, ph, "out_umber");
    GBA.rect(ctx, px0 + 2, py0 + 2, pw - 4, ph - 4, "crm_3");
    GBA.rect(ctx, px0 + 2, py0 + ph - 5, pw - 4, 3, "crm_0");

    // Photo window
    var imgX = px0 + 10, imgY = py0 + 10, imgW = pw - 20, imgH = 92;
    GBA.rect(ctx, imgX - 1, imgY - 1, imgW + 2, imgH + 2, "out_char");
    drawPolaroidPhotoContents(ctx, imgX, imgY, imgW, imgH, catchObj);

    // PB! Ribbon badge
    if (catchObj.isPB) {
      GBA.rect(ctx, imgX + 3, imgY + 3, 44, 11, "red_0");
      GBA.rect(ctx, imgX + 4, imgY + 4, 42, 9, "red_1");
      GBA.drawPxText(ctx, "NEW PB!", imgX + 7, imgY + 6, "yel_3", 1);
    }

    // Crisp handwritten-style pixel caption on Polaroid bottom margin
    var title = catchObj.name;
    var tw = GBA.measurePxText(title, 1);
    GBA.drawPxText(ctx, title, px0 + Math.round((pw - tw) / 2), py0 + 110, "out_char", 1);

    var stats = catchObj.weightLabel + "  " + catchObj.inches + " IN";
    var sw = GBA.measurePxText(stats, 1);
    GBA.drawPxText(ctx, stats, px0 + Math.round((pw - sw) / 2), py0 + 122, "wd_1", 1);

    var loc = catchObj.spotLabel + " - JORDAN LK";
    var lw = GBA.measurePxText(loc, 1);
    GBA.drawPxText(ctx, loc, px0 + Math.round((pw - lw) / 2), py0 + 134, "blu_0", 1);

    if (Math.floor(timer * 3) % 2 === 0) {
      var prompt = "TAP TO KEEP PHOTO";
      var prw = GBA.measurePxText(prompt, 1);
      GBA.drawPxText(ctx, prompt, px0 + Math.round((pw - prw) / 2), py0 + 153, "red_1", 1);
    }
  }


  // =========================================================================
  // SNES "Bassin's Black Bass" First-Person / Over-the-Water Lure View
  // Layout (240x400): horizon 0..48, water 48..338, foreground rod, HUD bars.
  // =========================================================================
  var BB_HORIZON = 48;
  var BB_WATER_BOTTOM = 340;

  function bbWaterColor(isDock, y) {
    if (isDock) {
      if (y < 110) return "twi_2";
      if (y < 180) return "twi_1";
      if (y < 260) return "wat_0";
      return "out_water";
    }
    if (y < 120) return "wat_3";
    if (y < 210) return "wat_2";
    if (y < 290) return "wat_1";
    return "wat_0";
  }

  function drawBlackBassHorizon(ctx, isDock, time) {
    if (isDock) {
      GBA.fillGbaBandedSky(ctx, [
        [0, 8, "twi_0"],
        [8, 16, "twi_1"],
        [16, 24, "twi_3"],
        [24, 32, "twi_4"],
        [32, 40, "sun_0"],
        [40, BB_HORIZON, "sun_1"]
      ], 0, W, 3);
      GBA.ellipse(ctx, 168, 36, 9, 7, "sun_2");
      GBA.ellipse(ctx, 168, 36, 5, 4, "sun_3");
    } else {
      GBA.fillGbaBandedSky(ctx, [
        [0, 16, "sky_day_0"],
        [16, 32, "sky_day_1"],
        [32, BB_HORIZON, "sky_day_2"]
      ], 0, W, 3);
      GBA.ellipse(ctx, 196, 14, 6, 6, "yel_3");
    }
    // Far bank + Jordan Lake loblolly pines
    var bank = isDock ? "mtn_0" : "hill_far_0";
    var pine = isDock ? "mtn_1" : "grn_0";
    var pineHi = isDock ? "twi_1" : "grn_1";
    for (var x = 0; x < W; x++) {
      var hill = 34 - Math.floor(3 * Math.sin(x * 0.05) + 2 * Math.cos(x * 0.11));
      GBA.rect(ctx, x, hill, 1, BB_HORIZON - hill, bank);
    }
    for (var px = 4; px < W; px += 11) {
      var ph = 10 + ((px * 7) % 9);
      var base = BB_HORIZON - 1;
      for (var k = 0; k < ph; k++) {
        var half = Math.max(1, Math.round((k / ph) * 4));
        GBA.rect(ctx, px - half, base - ph + k, half * 2 + 1, 1, k < 3 ? pineHi : pine);
      }
      GBA.rect(ctx, px, base - 2, 1, 3, "out_wood");
    }
    // Shoreline lip
    GBA.rect(ctx, 0, BB_HORIZON - 2, W, 2, isDock ? "twi_0" : "grn_1");
    GBA.rect(ctx, 0, BB_HORIZON, W, 1, isDock ? "sun_1" : "wat_4");
  }

  function drawSubmergedLog(ctx, isDock, time) {
    var x0 = 26, y0 = 78, x1 = 128, y1 = 118;
    for (var i = 0; i <= 46; i++) {
      var t = i / 46;
      var lx = Math.round(x0 + (x1 - x0) * t);
      var ly = Math.round(y0 + (y1 - y0) * t + Math.sin(t * 6) * 1.4);
      var rad = Math.round(6 - t * 2);
      GBA.rect(ctx, lx, ly - rad, 3, rad * 2, isDock ? "out_wood" : "wd_0");
      GBA.rect(ctx, lx, ly - rad + 1, 3, Math.max(1, rad * 2 - 2), isDock ? "wd_1" : "wd_2");
      if (i % 7 === 0) GBA.rect(ctx, lx, ly - 1, 2, 1, "grn_1");
    }
    // Broken branch
    GBA.line(ctx, 78, 98, 92, 84, isDock ? "wd_1" : "wd_2");
    GBA.line(ctx, 79, 99, 93, 85, "grn_1");
    // Root flare
    GBA.line(ctx, 28, 80, 16, 72, "wd_1");
    GBA.line(ctx, 28, 82, 18, 90, "wd_0");
  }

  function drawLilyCluster(ctx, cx, cy, isDock) {
    var pads = [[0, 0, 7], [12, 4, 6], [-10, 6, 5], [6, 10, 5], [-4, -7, 4]];
    for (var i = 0; i < pads.length; i++) {
      var p = pads[i];
      GBA.ellipse(ctx, cx + p[0], cy + p[1] + 1, p[2] + 1, Math.max(2, Math.round(p[2] * 0.55)), isDock ? "out_water" : "wat_0");
      GBA.ellipse(ctx, cx + p[0], cy + p[1], p[2], Math.max(2, Math.round(p[2] * 0.5)), isDock ? "grn_1" : "grn_2");
      GBA.rect(ctx, cx + p[0] + 1, cy + p[1] - 1, 2, 1, isDock ? "twi_1" : "wat_2");
    }
    GBA.rect(ctx, cx + 11, cy + 1, 2, 2, "pnk_3");
    GBA.px(ctx, cx - 9, cy + 4, "pnk_2");
  }

  function drawMossBoulder(ctx, cx, cy, rx, ry, isDock) {
    GBA.ellipse(ctx, cx, cy + 2, rx + 1, ry + 1, isDock ? "out_water" : "wat_0");
    GBA.ellipse(ctx, cx, cy, rx, ry, "wat_sub_stn");
    GBA.ellipse(ctx, cx - 1, cy - 1, Math.max(2, rx - 2), Math.max(2, ry - 1), isDock ? "stn_0" : "stn_1");
    GBA.rect(ctx, cx - Math.floor(rx * 0.4), cy - Math.floor(ry * 0.5), Math.max(3, rx - 2), 2, "grn_1");
    GBA.px(ctx, cx - 2, cy - Math.floor(ry * 0.4), "grn_2");
  }

  function drawFishShadow(ctx, fish, time, isDock) {
    var s = fish.size;
    var dir = fish.vx >= 0 ? 1 : -1;
    var x = Math.round(fish.x);
    var y = Math.round(fish.y + Math.sin(time * 3 + fish.phase) * 1.2);
    var body = isDock ? "twi_0" : "out_water";
    var core = isDock ? "twi_0" : "out_water";
    var len = Math.round(11 * s);
    var hgt = Math.max(2, Math.round(3.4 * s));
    GBA.ellipse(ctx, x, y, len, hgt, body);
    GBA.ellipse(ctx, x + dir, y, Math.max(2, len - 4), Math.max(1, hgt - 1), core);
    // Tail
    GBA.rect(ctx, x - dir * (len + 1), y - hgt, 3, hgt, body);
    GBA.rect(ctx, x - dir * (len + 1), y + 1, 3, hgt, body);
    // Dorsal hint
    GBA.rect(ctx, x - 2, y - hgt - 2, Math.max(3, Math.round(4 * s)), 2, body);
    if (fish.kind === "cat") {
      GBA.px(ctx, x + dir * (len - 1), y + 1, "stn_2");
      GBA.px(ctx, x + dir * (len + 1), y + 2, "stn_1");
    }
    if (fish.alert) {
      GBA.px(ctx, x + dir * (len - 2), y - 1, "yel_3");
    }
  }

  function drawCrankbait(ctx, x, y, time, moving, isDock) {
    x = Math.round(x); y = Math.round(y);
    if (moving) {
      GBA.rect(ctx, x - 7, y + 3, 5, 1, isDock ? "sun_1" : "wat_4");
      GBA.rect(ctx, x - 12, y + 5, 4, 1, isDock ? "twi_3" : "blu_3");
      GBA.px(ctx, x + 6, y + 2, "crm_3");
    }
    GBA.ellipse(ctx, x, y, 6, 3, "out_char");
    GBA.ellipse(ctx, x, y, 5, 2, "red_1");
    GBA.rect(ctx, x - 3, y, 7, 2, "crm_3");
    GBA.px(ctx, x + 3, y - 1, "yel_3");
    // Lip
    GBA.rect(ctx, x + 5, y + 1, 3, 1, "slv_1");
    // Treble hook
    GBA.px(ctx, x - 1, y + 3, "slv_0");
    GBA.px(ctx, x + 1, y + 4, "slv_1");
  }

  function drawRodForeground(ctx, bb, isDock) {
    var tension = bb.tension || 0;
    var bend = Math.max(0, Math.min(1, bb.rodBend || 0));
    var baseX = 118;
    var baseY = 366;
    var tipX = Math.round(126 + (bb.fishSide || 0) * 16 * bend + bend * 10);
    var tipY = Math.round(292 + bend * 28);
    // Cork handle
    GBA.rect(ctx, baseX - 5, 338, 12, 28, "out_wood");
    GBA.rect(ctx, baseX - 4, 339, 10, 26, "wd_3");
    GBA.rect(ctx, baseX - 3, 340, 3, 24, "wd_4");
    GBA.rect(ctx, baseX - 6, 348, 14, 5, "slv_0");
    GBA.rect(ctx, baseX - 5, 349, 12, 3, "slv_1");
    // Reel
    GBA.ellipse(ctx, baseX + 10, 352, 7, 6, "out_char");
    GBA.ellipse(ctx, baseX + 10, 352, 5, 4, "slv_0");
    GBA.ellipse(ctx, baseX + 10, 352, 2, 2, "slv_1");
    GBA.rect(ctx, baseX + 14, 350, 4, 2, "yel_2");

    // Blank bends as a quadratic curve
    var cx = Math.round((baseX + tipX) / 2 + bend * 18 + (bb.fishSide || 0) * 8);
    var cy = Math.round((baseY - 28 + tipY) / 2 + bend * 6);
    GBA.drawParabolicCurve(ctx, baseX, 338, cx, cy, tipX, tipY, "out_char", 28);
    GBA.drawParabolicCurve(ctx, baseX + 1, 338, cx + 1, cy, tipX + 1, tipY, isDock ? "wd_2" : "tan_2", 28);
    GBA.rect(ctx, tipX - 1, tipY - 1, 3, 3, "red_1");
    bb.tipX = tipX;
    bb.tipY = tipY;
  }

  function drawCharlotteCameo(ctx, bb, isDock, time) {
    var react = bb.cameo || "idle";
    var bob = Math.round(Math.sin(time * (react === "strike" ? 16 : 3)) * (react === "idle" ? 1 : 2));
    var cx = 206;
    var cy = 352 + bob;
    if (react === "strike") cy -= 4;
    // Peeking head/ears from bottom-right, drawn from the sprite sheet head crop.
    if (charlotteReady) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(168, 312, 72, 30);
      ctx.clip();
      ctx.imageSmoothingEnabled = false;
      var frame = react === "strike" || react === "nibble" ? 2 : 0;
      // Place sprite so the head sits in the corner.
      ctx.drawImage(charlotteImg, frame * 56, 0, 56, 44, cx - 36, cy - 42, 72, 56);
      if (isDock) {
        GBA.rect(ctx, cx - 2, cy - 12, 12, 3, "pnk_2");
        GBA.rect(ctx, cx, cy - 11, 8, 1, "pnk_4");
      }
      ctx.restore();
    } else {
      GBA.ellipse(ctx, cx, cy - 8, 12, 9, "tan_2");
    }
    if (react === "strike") {
      GBA.rect(ctx, 176, 314, 16, 12, "out_char");
      GBA.rect(ctx, 177, 315, 14, 10, "crm_3");
      GBA.rect(ctx, 183, 317, 2, 5, "red_1");
      GBA.rect(ctx, 183, 323, 2, 1, "red_1");
    }
  }

  function drawBlackBassView(ctx, bb, time) {
    var isDock = !!bb.isDock;
    // Water field
    for (var y = BB_HORIZON; y < BB_WATER_BOTTOM; y++) {
      GBA.rect(ctx, 0, y, W, 1, bbWaterColor(isDock, y));
    }
    // Subtle depth dither bands
    for (var dy = BB_HORIZON + 8; dy < BB_WATER_BOTTOM; dy += 2) {
      for (var dx = (dy & 2); dx < W; dx += 4) {
        if (GBA.bayer4(dx, dy) > 0.78) GBA.px(ctx, dx, dy, isDock ? "twi_1" : "wat_3");
      }
    }
    drawBlackBassHorizon(ctx, isDock, time);

    // Drifting current lines & shimmers
    for (var c = 0; c < 9; c++) {
      var cy = 70 + c * 28;
      var drift = (time * (8 + c) + c * 30) % 260;
      var cx = Math.round(drift - 10);
      GBA.rect(ctx, cx, cy, 16, 1, isDock ? "twi_3" : "wat_4");
      GBA.rect(ctx, cx + 5, cy, 6, 1, isDock ? "sun_1" : "blu_3");
      var cx2 = Math.round((drift + 110) % 260 - 10);
      GBA.rect(ctx, cx2, cy + 12, 10, 1, isDock ? "twi_2" : "wat_3");
    }

    // Jordan Lake cover
    drawSubmergedLog(ctx, isDock, time);
    drawLilyCluster(ctx, 186, 96, isDock);
    drawLilyCluster(ctx, 168, 168, isDock);
    drawMossBoulder(ctx, 48, 168, 16, 9, isDock);
    drawMossBoulder(ctx, 196, 214, 18, 10, isDock);
    drawMossBoulder(ctx, 78, 246, 13, 7, isDock);
    drawMossBoulder(ctx, 150, 132, 9, 5, isDock);

    // Lantern reflection at sunset dock
    if (isDock) {
      for (var ly = 56; ly < 250; ly += 3) {
        var spread = 3 + (ly - 56) * 0.03;
        if ((ly + Math.floor(time * 8)) % 6 < 3) {
          GBA.rect(ctx, Math.round(40 - spread), ly, Math.round(spread * 2), 1, ly < 140 ? "sun_2" : "sun_0");
        }
      }
    }

    // Fish shadows
    if (bb.fish) {
      for (var i = 0; i < bb.fish.length; i++) {
        if (!bb.fish[i].hidden) drawFishShadow(ctx, bb.fish[i], time, isDock);
      }
    }
    if (bb.leap) {
      var lp = bb.leap;
      ctx.save();
      ctx.translate(Math.round(lp.x), Math.round(lp.y));
      // leaping fish drawn with species colors via simple body
      GBA.ellipse(ctx, 0, 0, 12, 5, "crm_3");
      GBA.ellipse(ctx, 0, -1, 10, 3, isDock ? "slv_1" : "grn_3");
      GBA.rect(ctx, -14, -4, 4, 3, "grn_1");
      GBA.rect(ctx, -14, 2, 4, 3, "grn_1");
      GBA.px(ctx, 7, -2, "yel_3");
      ctx.restore();
      GBA.ellipse(ctx, lp.x, lp.baseY, 10, 3, "crm_3");
    }

    // Ripples / splashes local to view
    if (bb.rings) {
      for (var r = 0; r < bb.rings.length; r++) {
        var rg = bb.rings[r];
        GBA.ellipse(ctx, rg.x, rg.y, Math.round(rg.r), Math.max(2, Math.round(rg.r * 0.45)), rg.col || "crm_3");
        GBA.ellipse(ctx, rg.x, rg.y, Math.max(1, Math.round(rg.r - 2)), Math.max(1, Math.round(rg.r * 0.45 - 1)), isDock ? "twi_1" : "wat_2");
      }
    }

    // Lure
    if (bb.lureVisible) {
      drawCrankbait(ctx, bb.lureX, bb.lureY, time, bb.lureMoving, isDock);
    }

    // Strike flash
    if (bb.strikeFlash > 0) {
      var fx = Math.round(bb.lureX);
      var fy = Math.round(bb.lureY);
      GBA.ellipse(ctx, fx, fy, 16, 7, "crm_3");
      GBA.ellipse(ctx, fx, fy, 11, 5, isDock ? "sun_2" : "wat_4");
      if (Math.floor(time * 10) % 2 === 0) {
        GBA.rect(ctx, fx - 8, fy - 28, 16, 14, "out_char");
        GBA.rect(ctx, fx - 7, fy - 27, 14, 12, "crm_3");
        GBA.rect(ctx, fx - 1, fy - 25, 2, 6, "red_1");
        GBA.rect(ctx, fx - 1, fy - 18, 2, 2, "red_1");
      }
    }

    // Foreground water lip sits behind the rod so the rod tip stays visible.
    GBA.rect(ctx, 0, BB_WATER_BOTTOM, W, 28, isDock ? "out_water" : "wat_0");
    for (var wx = 0; wx < W; wx += 8) {
      GBA.rect(ctx, wx, BB_WATER_BOTTOM, 5, 1, isDock ? "twi_2" : "wat_2");
    }

    drawRodForeground(ctx, bb, isDock);

    // Line from rod tip to lure
    if (bb.lureVisible && bb.tipX != null) {
      var sag = bb.phase === "reeling" ? 2 : 8;
      var mx = Math.round((bb.tipX + bb.lureX) / 2);
      var my = Math.round((bb.tipY + bb.lureY) / 2 + sag);
      GBA.drawParabolicCurve(ctx, bb.tipX, bb.tipY, mx, my, Math.round(bb.lureX), Math.round(bb.lureY), "crm_3", 24);
    }

    drawCharlotteCameo(ctx, bb, isDock, time);
  }

  function drawSceneWipe(ctx, t, isDock) {
    // Smooth vertical pixel wipe, t 0..1
    var h = Math.round(Math.max(0, Math.min(1, t)) * H);
    for (var y = 0; y < h; y += 2) {
      GBA.rect(ctx, 0, y, W, 2, isDock ? "twi_0" : "wat_0");
      if ((y & 3) === 0) GBA.rect(ctx, 0, y, W, 1, isDock ? "sun_0" : "wat_3");
    }
  }

  global.Scenes = {
    W: W,
    H: H,
    creekShoreY: creekShoreY,
    createCreekBackdrop: createCreekBackdrop,
    createDockBackdrop: createDockBackdrop,
    drawAngler: drawAngler,
    drawCharlotte: drawCharlotte,
    drawPolaroidPhotoContents: drawPolaroidPhotoContents,
    drawPolaroidOverlay: drawPolaroidOverlay,
    drawBlackBassView: drawBlackBassView,
    drawSceneWipe: drawSceneWipe,
    spriteReady: function () { return charlotteReady; },
    spriteImage: function () { return charlotteImg; }
  };
})(window);
