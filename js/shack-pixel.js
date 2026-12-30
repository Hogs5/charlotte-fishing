/* ============================================================================
   COZY SHACK 2D PIXEL ART ENGINE — 32-BIT HAND-CRAFTED PIXEL ART
   Matches js/boat2d-pixel.js (Kingdom Two Crowns / Dave the Diver inspired)
   - Virtual pixel buffer: 288x162 (16:9), integer-scaled 2x to 576x324
   - Crisp nearest-neighbor pixels (zero blur, zero AI-generated assets)
   - Hand-sculpted 112x98 Charlotte sprite (~56% cabin height) with selective
     colored outlines ("sel-out"), 4-5 tone hue-shifted ramps, and silhouette-
     fitted outfits
   - Deep cozy lakeside cabin with perspective side walls, ceiling beams,
     perspective floor planks, horizontal window water reflections, rounded
     wicker toy basket, recognizable toys, folded shelf clothes, mounted
     trophy plaque, and warm-cool light pools
   ============================================================================ */
(function (global) {
  "use strict";

  var VW = 288;
  var VH = 162;

  // 4x4 Bayer ordered dithering matrix (0..15)
  var BAYER4 = [
    [ 0,  8,  2, 10],
    [12,  4, 14,  6],
    [ 3, 11,  1,  9],
    [15,  7, 13,  5]
  ];

  // =========================================================================
  // CHARLOTTE PIXEL-ART PALETTE (4-5 tone hue-shifted ramps + sel-out)
  // =========================================================================
  var DOG_W = 112;
  var DOG_H = 98;

  var DOG_PAL = {
    // Selective colored outlines ("sel-out")
    out_umber: [56, 30, 16],
    out_taupe: [88, 68, 52],
    out_char:  [24, 22, 30],
    out_pink:  [124, 18, 72],
    out_gold:  [102, 72, 14],
    out_red:   [96, 22, 36],
    out_yell:  [118, 82, 16],
    out_orng:  [116, 38, 10],
    out_grn:   [20, 48, 28],
    out_navy:  [18, 26, 52],
    out_camo:  [38, 44, 26],

    // Golden-tan fur (5-tone warm ramp)
    tan_0: [120, 70, 28],
    tan_1: [166, 104, 44],
    tan_2: [212, 148, 72],
    tan_3: [238, 184, 98],
    tan_4: [250, 218, 140],

    // Dark charcoal muzzle (4-tone cool ramp)
    muz_0: [24, 22, 30],
    muz_1: [44, 42, 52],
    muz_2: [70, 68, 82],
    muz_3: [108, 106, 122],

    // Black-and-sable saddle (4-tone ramp)
    sad_0: [24, 22, 30],
    sad_1: [40, 38, 46],
    sad_2: [74, 58, 46],
    sad_3: [122, 86, 54],

    // Fluffy cream chest, legs & tail underside (4-tone warm-taupe ramp)
    crm_0: [172, 152, 128],
    crm_1: [208, 186, 152],
    crm_2: [236, 220, 188],
    crm_3: [250, 242, 224],

    // Warm amber-brown eye + catchlight
    eye_0: [22, 16, 20],
    eye_1: [148, 86, 34],
    eye_2: [255, 250, 236],

    // Glowing pink collar, gold tag & tongue
    pnk_0: [158, 26, 94],
    pnk_1: [218, 48, 134],
    pnk_2: [255, 92, 174],
    pnk_3: [255, 178, 220],
    tag_0: [176, 126, 30],
    tag_1: [244, 202, 86],
    tag_2: [255, 244, 182],
    tng_0: [188, 58, 102],
    tng_1: [244, 114, 154],
    tng_2: [255, 172, 198],

    // Outfit palettes (3-4 tone shaded ramps)
    // Raincoat (sunny yellow slicker)
    rn_0: [168, 120, 26],
    rn_1: [216, 168, 44],
    rn_2: [246, 206, 74],
    rn_3: [255, 236, 142],

    // Life vest (high-vis orange + charcoal webbing + reflective silver)
    lv_0: [164, 52, 14],
    lv_1: [224, 84, 24],
    lv_2: [255, 124, 42],
    lv_3: [255, 176, 92],
    str_0: [30, 32, 42],
    str_1: [62, 66, 80],
    ref_0: [184, 198, 214],
    ref_1: [238, 246, 255],

    // Cream cable-knit sweater
    sw_0: [160, 138, 108],
    sw_1: [204, 184, 152],
    sw_2: [234, 220, 194],
    sw_3: [252, 245, 230],

    // Camo fishing vest
    cm_0: [52, 62, 36],
    cm_1: [82, 96, 56],
    cm_2: [118, 128, 76],
    cm_3: [154, 138, 96],

    // Red lake hoodie
    hd_0: [122, 24, 34],
    hd_1: [176, 36, 48],
    hd_2: [214, 58, 66],
    hd_3: [242, 108, 108],

    // Plaid bandana (crimson + navy + warm gold thread)
    pl_0: [126, 24, 34],
    pl_1: [192, 42, 52],
    pl_2: [32, 44, 78],
    pl_3: [238, 198, 118],

    // Forest knit beanie
    bn_0: [28, 66, 42],
    bn_1: [44, 102, 64],
    bn_2: [68, 140, 88],
    bn_3: [110, 176, 122],

    // Captain's cap
    cp_0: [24, 34, 62],
    cp_1: [46, 62, 102],
    cp_2: [210, 216, 226],
    cp_3: [246, 248, 252]
  };

  function pickSelOut(k) {
    if (k.indexOf("tan_") === 0) return "out_umber";
    if (k.indexOf("crm_") === 0 || k.indexOf("sw_") === 0) return "out_taupe";
    if (k.indexOf("pnk_") === 0) return "out_pink";
    if (k.indexOf("tag_") === 0) return "out_gold";
    if (k.indexOf("tng_") === 0 || k.indexOf("hd_") === 0 || k.indexOf("pl_") === 0) return "out_red";
    if (k.indexOf("rn_") === 0) return "out_yell";
    if (k.indexOf("lv_") === 0) return "out_orng";
    if (k.indexOf("bn_") === 0) return "out_grn";
    if (k.indexOf("cm_") === 0) return "out_camo";
    if (k.indexOf("cp_") === 0) return "out_navy";
    return "out_char";
  }

  // =========================================================================
  // LOW-LEVEL PIXEL HELPERS
  // =========================================================================
  function hexToRgb(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mix(a, b, t) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t)
    ];
  }
  function rgbStr(c) { return "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")"; }
  function px(ctx, x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(x | 0, y | 0, w, h);
  }

  // Grid primitives for Charlotte sprite generator
  function makeGrid() {
    var g = new Array(DOG_H);
    for (var y = 0; y < DOG_H; y++) g[y] = new Array(DOG_W);
    return g;
  }
  function gPx(g, x, y, c) {
    var xi = Math.round(x), yi = Math.round(y);
    if (xi >= 0 && xi < DOG_W && yi >= 0 && yi < DOG_H) g[yi][xi] = c;
  }
  function gEllipse(g, cx, cy, rx, ry, c) {
    var x0 = Math.max(0, Math.floor(cx - rx - 1));
    var x1 = Math.min(DOG_W - 1, Math.ceil(cx + rx + 1));
    var y0 = Math.max(0, Math.floor(cy - ry - 1));
    var y1 = Math.min(DOG_H - 1, Math.ceil(cy + ry + 1));
    var rx2 = Math.max(0.5, rx), ry2 = Math.max(0.5, ry);
    for (var y = y0; y <= y1; y++) {
      var dy = (y - cy) / ry2;
      var dy2 = dy * dy;
      if (dy2 > 1.0) continue;
      for (var x = x0; x <= x1; x++) {
        var dx = (x - cx) / rx2;
        if (dx * dx + dy2 <= 1.0) g[y][x] = c;
      }
    }
  }
  function gThickLine(g, x0, y0, x1, y1, r0, r1, c) {
    var dist = Math.hypot(x1 - x0, y1 - y0);
    var steps = Math.max(1, Math.floor(dist * 2.5));
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var x = x0 + (x1 - x0) * t;
      var y = y0 + (y1 - y0) * t;
      var r = r0 + (r1 - r0) * t;
      gEllipse(g, x, y, r, r, c);
    }
  }
  function bezier(p0, p1, p2, p3, t) {
    var u = 1.0 - t;
    var u2 = u * u, u3 = u2 * u;
    var t2 = t * t, t3 = t2 * t;
    return [
      u3 * p0[0] + 3 * u2 * t * p1[0] + 3 * u * t2 * p2[0] + t3 * p3[0],
      u3 * p0[1] + 3 * u2 * t * p1[1] + 3 * u * t2 * p2[1] + t3 * p3[1]
    ];
  }
  function applySelOut(g) {
    var pts = [];
    var dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (var y = 0; y < DOG_H; y++) {
      for (var x = 0; x < DOG_W; x++) {
        if (g[y][x]) continue;
        for (var d = 0; d < 4; d++) {
          var nx = x + dirs[d][0], ny = y + dirs[d][1];
          if (nx >= 0 && nx < DOG_W && ny >= 0 && ny < DOG_H && g[ny][nx]) {
            pts.push([x, y, pickSelOut(g[ny][nx])]);
            break;
          }
        }
      }
    }
    for (var i = 0; i < pts.length; i++) g[pts[i][1]][pts[i][0]] = pts[i][2];
  }

  // =========================================================================
  // CHARLOTTE SPRITE GENERATOR (112x98, silhouette-fitted outfits)
  // =========================================================================
  function drawTail(g, wag) {
    var p0 = [35, 73];
    var p1 = [19 + wag * 0.4, 75];
    var p2 = [11 + wag * 1.1, 57];
    var p3 = [19 + wag * 1.6, 38 + wag * 0.3];
    var steps = 32;
    var i, t, pt, r;

    // 1. Thick, lush, bushy cream plume underside & outer bulk
    for (i = 0; i <= steps; i++) {
      t = i / steps;
      pt = bezier(p0, p1, p2, p3, t);
      r = 7.4 * (1.0 - 0.38 * t) + 2.4 * Math.sin(t * Math.PI);
      gEllipse(g, pt[0] - 1.5, pt[1] + 1.8, r, r * 0.92, t < 0.22 ? "crm_1" : "crm_2");
    }
    for (i = 0; i <= steps; i++) {
      t = i / steps;
      pt = bezier(p0, p1, p2, p3, t);
      r = 5.6 * (1.0 - 0.40 * t) + 1.8 * Math.sin(t * Math.PI);
      gEllipse(g, pt[0] - 2.6, pt[1] + 2.5, r, r * 0.85, "crm_3");
    }
    // Feathery hanging fur wisps along the outer/lower sweep of the plume
    var tufts = [0.20, 0.34, 0.48, 0.62, 0.76, 0.88];
    for (i = 0; i < tufts.length; i++) {
      pt = bezier(p0, p1, p2, p3, tufts[i]);
      gThickLine(g, pt[0] - 3.5, pt[1] + 3.0, pt[0] - 7.0, pt[1] + 6.0, 2.0, 0.7, "crm_2");
      gPx(g, pt[0] - 6.5, pt[1] + 5.8, "crm_3");
    }

    // 2. Broad, rich mottled dark-sable top ridge along the upper curve
    for (i = 0; i <= steps - 4; i++) {
      t = i / steps;
      pt = bezier(p0, p1, p2, p3, t);
      r = 4.8 * (1.0 - 0.45 * t) + 1.2 * Math.sin(t * Math.PI);
      var col = t < 0.38 ? "sad_1" : (t < 0.68 ? "sad_2" : "sad_3");
      gEllipse(g, pt[0] + 1.9, pt[1] - 1.4, r, r * 0.86, col);
    }
    for (i = 0; i < Math.floor(steps * 0.56); i++) {
      t = i / steps;
      pt = bezier(p0, p1, p2, p3, t);
      r = 2.8 * (1.0 - 0.40 * t) + 0.5 * Math.sin(t * Math.PI);
      gEllipse(g, pt[0] + 2.5, pt[1] - 1.8, r, r * 0.78, "sad_0");
    }
    // Soft organic fur tufts blending dark top into bushy cream plume
    for (i = 1; i < steps - 3; i += 2) {
      t = i / steps;
      pt = bezier(p0, p1, p2, p3, t);
      gEllipse(g, pt[0] - 0.2 + (i % 3) * 0.5, pt[1] + 0.6, 2.3, 1.5, (i % 4 === 0) ? "crm_1" : ((i % 4 === 2) ? "sad_3" : "tan_2"));
    }
    // Bushy feathered cream & sable tip
    var tip = bezier(p0, p1, p2, p3, 1.0);
    gEllipse(g, tip[0], tip[1], 3.4, 2.8, "crm_2");
    gThickLine(g, tip[0], tip[1], tip[0] + 3.2, tip[1] - 3.6, 2.2, 0.8, "crm_3");
    gPx(g, tip[0] + 1.5, tip[1] - 1.8, "sad_2");
  }

  // Paint a tailored, body-hugging dog garment directly onto Charlotte's torso.
  // Follows her actual ribcage & back silhouette WITHOUT inflating outward,
  // leaves a clean armhole for her near front leg, leaves her fluffy chest ruff
  // peeking out at the neck, and tapers over her tucked haunch.
  function paintFittedTorsoOutfit(g, outfitId, torsoMask) {
    var x, y;
    var hemYAt = function (pxX) {
      var t = Math.max(0, Math.min(1, (pxX - 31) / 36));
      if (outfitId === "fit_lifevest") {
        return 64.5 + Math.sin(t * Math.PI) * 3.0 - (1 - t) * 4.5;
      }
      if (outfitId === "fit_camo") {
        return 66.0 + Math.sin(t * Math.PI) * 3.2 - (1 - t) * 4.0;
      }
      return 68.5 + Math.sin(t * Math.PI) * 3.0 - (1 - t) * 3.5;
    };
    var topYAt = function (pxX) {
      if (pxX > 62) return 46.5 + (pxX - 62) * 0.65;
      if (pxX > 50) return 43.0 + (pxX - 50) * 0.28;
      return 41.5;
    };
    var maxXAt = function (pxY) {
      if (outfitId === "fit_camo") {
        return 64 + Math.max(0, (pxY - 50) * 0.22);
      }
      if (outfitId === "fit_lifevest") {
        return 66 + Math.max(0, (pxY - 48) * 0.12);
      }
      return 67.5 - Math.max(0, (48 - pxY) * 0.35);
    };
    var inArmhole = function (pxX, pxY) {
      var dx = (pxX - 59.5) / 5.2;
      var dy = (pxY - 63.5) / 6.8;
      return (dx * dx + dy * dy) < 1.0 && pxY >= 57;
    };

    var cloth = new Array(DOG_H);
    for (y = 0; y < DOG_H; y++) cloth[y] = new Array(DOG_W);

    for (y = 41; y <= 73; y++) {
      for (x = 28; x <= 69; x++) {
        if (!torsoMask[y][x]) continue;
        var hy = hemYAt(x);
        var ty = topYAt(x);
        var mx = maxXAt(y);
        if (y < ty || y > hy || x > mx) continue;
        if (inArmhole(x, y)) continue;
        cloth[y][x] = true;
      }
    }

    for (y = 41; y <= 73; y++) {
      for (x = 28; x <= 69; x++) {
        if (!cloth[y][x]) continue;
        var hy = hemYAt(x);
        var ty = topYAt(x);
        var relY = (y - ty) / Math.max(1, hy - ty);
        var isHem = (hy - y) <= 1.8 || !cloth[y + 1] || !cloth[y + 1][x];
        var isTopEdge = !cloth[y - 1] || !cloth[y - 1][x];
        var isFrontEdge = !cloth[y][x + 1];
        var light = 1.0 - relY * 0.72 + (x - 46) * 0.011;

        if (outfitId === "fit_rain") {
          var rc = light > 0.76 ? "rn_3" : (light > 0.44 ? "rn_2" : (light > 0.22 ? "rn_1" : "rn_0"));
          if (isHem || isFrontEdge) rc = "rn_0";
          else if (isTopEdge) rc = "rn_3";
          if (Math.abs((y - 53) - (x - 44) * 0.45) < 0.9 && x > 36 && x < 55) rc = "rn_1";
          if (x >= 53 && x <= 54 && y >= 47 && y <= hy - 2) {
            rc = ((y % 4) === 0) ? "rn_0" : "rn_1";
          }
          g[y][x] = rc;
        } else if (outfitId === "fit_lifevest") {
          var vc = light > 0.76 ? "lv_3" : (light > 0.42 ? "lv_2" : (light > 0.20 ? "lv_1" : "lv_0"));
          if (isHem || isFrontEdge) vc = "lv_0";
          var onStrap1 = (y >= 52 && y <= 54 && x >= 35 && x <= 66);
          var onStrap2 = (y >= 59 && y <= 61 && x >= 35 && x <= 65);
          var onShoulder = (x >= 51 && x <= 53 && y >= 44 && y <= 53);
          var onReflect = (y >= 48 && y <= 50 && x >= 40 && x <= 48);
          if (onStrap1 || onStrap2 || onShoulder) {
            vc = (y === 52 || y === 59) ? "str_1" : "str_0";
            if (x >= 51 && x <= 54 && (onStrap1 || onStrap2)) {
              vc = (x === 52 || x === 53) ? "ref_0" : "str_0";
            }
          } else if (onReflect) {
            vc = (y === 48) ? "ref_1" : "ref_0";
          }
          g[y][x] = vc;
        } else if (outfitId === "fit_sweater") {
          var sc = light > 0.76 ? "sw_3" : (light > 0.42 ? "sw_2" : (light > 0.20 ? "sw_1" : "sw_0"));
          var rib = ((x + Math.floor(y * 0.2)) % 4);
          if (rib === 0) sc = (light > 0.45) ? "sw_1" : "sw_0";
          else if (rib === 2 && ((y % 4) < 2)) sc = "sw_3";
          if (isHem || isFrontEdge) sc = (x % 2 === 0) ? "sw_0" : "sw_1";
          g[y][x] = sc;
        } else if (outfitId === "fit_camo") {
          var h1 = Math.sin(x * 0.29 + y * 0.21) + Math.cos(x * 0.17 - y * 0.31);
          var cc = h1 > 0.65 ? "cm_3" : (h1 > 0.05 ? "cm_2" : (h1 > -0.65 ? "cm_1" : "cm_0"));
          if (light < 0.26 && cc === "cm_2") cc = "cm_1";
          if (isHem || isFrontEdge) cc = "cm_0";
          if (x >= 42 && x <= 50 && y >= 55 && y <= 61) {
            if (y === 55 || y === 61 || x === 42 || x === 50) cc = "cm_0";
            else if (y === 57) cc = "cm_0";
            else if (x === 46 && y === 56) cc = "tag_1";
            else cc = "cm_1";
          }
          g[y][x] = cc;
        } else if (outfitId === "fit_hoodie") {
          var hc = light > 0.76 ? "hd_3" : (light > 0.44 ? "hd_2" : (light > 0.20 ? "hd_1" : "hd_0"));
          if (Math.abs((y - 54) - (x - 43) * 0.4) < 0.9 && x > 36 && x < 54) hc = "hd_1";
          if (x >= 44 && x <= 53 && y >= 59 && y <= 65) {
            if (x === 44 || y === 59) hc = "hd_0";
          }
          if (isHem || isFrontEdge) hc = (x % 2 === 0) ? "hd_0" : "hd_1";
          g[y][x] = hc;
        }
      }
    }

    if (outfitId === "fit_rain") {
      gThickLine(g, 48, 44, 59, 43, 2.6, 2.0, "rn_2");
      gThickLine(g, 49, 43, 58, 42, 1.4, 1.1, "rn_3");
    } else if (outfitId === "fit_lifevest") {
      gThickLine(g, 43, 45, 51, 43, 1.2, 1.2, "str_0");
      gPx(g, 47, 43, "str_1");
    } else if (outfitId === "fit_sweater") {
      for (var i = 0; i <= 14; i++) {
        var t = i / 14;
        var nx = 51 + t * 18;
        var ny = 40.5 + Math.sin(t * Math.PI) * 3.6;
        gEllipse(g, nx, ny, 2.4, 2.1, (i % 2 === 0) ? "sw_2" : "sw_1");
        gPx(g, nx, ny - 1.4, "sw_3");
      }
    } else if (outfitId === "fit_hoodie") {
      gEllipse(g, 48, 43, 6.2, 4.4, "hd_1");
      gEllipse(g, 48, 41.8, 4.8, 3.0, "hd_2");
      gEllipse(g, 47, 40.6, 2.8, 1.5, "hd_3");
      gThickLine(g, 45, 45, 53, 46, 1.2, 1.1, "hd_0");
      gThickLine(g, 64, 45, 65, 55, 0.85, 0.75, "crm_3");
      gThickLine(g, 68, 45, 69, 54, 0.85, 0.75, "crm_3");
      gPx(g, 65, 56, "crm_1");
      gPx(g, 69, 55, "crm_1");
    }
  }

  function buildCharlotteGrid(outfitId, happy, blink, wag) {
    var g = makeGrid();
    var i, ty, tx;

    // 1. Thick, Bushy Two-Tone Plume Tail
    drawTail(g, wag);

    // 2. Seated Torso & Golden-Tan Base
    gEllipse(g, 46, 67, 17.0, 15.2, "tan_1");
    gEllipse(g, 47, 65, 15.4, 13.8, "tan_2");
    gThickLine(g, 40, 56, 58, 45, 10.4, 9.6, "tan_2");
    gThickLine(g, 44, 54, 60, 44, 7.8, 7.8, "tan_3");

    // Capture torso silhouette mask strictly on the body core for tailored outfits
    var torsoMask = new Array(DOG_H);
    for (ty = 0; ty < DOG_H; ty++) {
      torsoMask[ty] = new Array(DOG_W);
      for (tx = 0; tx < DOG_W; tx++) {
        if (tx >= 29 && tx <= 70 && ty >= 40 && ty <= 76 && g[ty][tx]) {
          torsoMask[ty][tx] = true;
        }
      }
    }

    // 2b. Mottled Black-and-Sable Back (textured fur tufts — NOT a solid black patch!)
    gThickLine(g, 37, 60, 55, 46, 10.2, 7.6, "sad_3");
    gThickLine(g, 37, 58, 54, 46, 8.2, 6.0, "sad_2");
    for (ty = 42; ty <= 69; ty++) {
      for (tx = 31; tx <= 60; tx++) {
        if (!torsoMask[ty][tx]) continue;
        var spineY = 58 - (tx - 35) * 0.68;
        var dy = ty - spineY;
        if (dy < -5 || dy > 15) continue;
        var fx = tx * 0.7 + ty * 0.35;
        var fy = ty * 0.85 - tx * 0.25;
        var n = Math.sin(fx * 1.35 + fy * 0.9) * Math.cos(fx * 0.7 - fy * 1.25)
              + 0.45 * Math.sin(tx * 2.1 - ty * 1.7);
        var core = 1.0 - Math.max(0, dy) / 14.0;
        var score = core + n * 0.42;
        if (score > 0.96) gPx(g, tx, ty, "sad_0");
        else if (score > 0.66) gPx(g, tx, ty, "sad_1");
        else if (score > 0.38) gPx(g, tx, ty, "sad_2");
        else if (score > 0.16 && dy > 2) gPx(g, tx, ty, (n > 0 ? "sad_3" : "tan_1"));
        else if (score > 0.02 && dy > 4) gPx(g, tx, ty, "tan_2");
      }
    }

    // Defined tucked golden-tan hind thigh + hock + hind paw
    gEllipse(g, 41, 74, 11.4, 8.2, "tan_1");
    gEllipse(g, 42, 72, 9.4, 6.8, "tan_2");
    gEllipse(g, 44, 70, 6.0, 4.2, "tan_3");
    gThickLine(g, 35, 70, 44, 77, 1.2, 1.2, "tan_0");
    gThickLine(g, 39, 81, 49, 83, 3.6, 3.1, "tan_2");
    gEllipse(g, 51, 83.5, 4.6, 2.9, "tan_3");
    gEllipse(g, 52, 82.8, 3.4, 2.0, "crm_2");
    gPx(g, 53, 84.5, "out_umber");

    // 3. Thicker Plush Neck & Fluffy Cream-and-Golden Chest Ruff
    gThickLine(g, 56, 46, 61, 32, 12.4, 10.6, "tan_2");
    gThickLine(g, 55, 44, 60, 31, 8.8, 8.2, "tan_3");
    // Soft feathered sable wisps blending back of neck into saddle
    gThickLine(g, 49, 46, 53, 40, 2.2, 1.4, "tan_1");
    gPx(g, 50, 44, "sad_3");
    gPx(g, 49, 45, "sad_2");
    gPx(g, 51, 43, "sad_3");

    // Broad, fluffy cream chest ruff
    gEllipse(g, 65, 54, 11.8, 13.8, "crm_1");
    gEllipse(g, 67, 52, 9.8, 11.6, "crm_2");
    gEllipse(g, 69, 50, 6.2, 8.4, "crm_3");
    gEllipse(g, 61, 61, 5.5, 5.0, "tan_3");
    var ruffs = [[76, 47], [77, 51], [76, 56], [74, 60]];
    for (i = 0; i < ruffs.length; i++) {
      gEllipse(g, ruffs[i][0], ruffs[i][1], 1.6, 1.3, "crm_2");
      gPx(g, ruffs[i][0] + 1, ruffs[i][1], "crm_3");
      gPx(g, ruffs[i][0] - 1, ruffs[i][1] + 1, "crm_1");
    }

    for (ty = 45; ty <= 66; ty++) {
      for (tx = 56; tx <= 69; tx++) {
        if (g[ty][tx]) torsoMask[ty][tx] = true;
      }
    }

    // 4a. Far (right) Sturdy Golden-Tan Front Leg
    gThickLine(g, 70, 58, 73, 83, 4.9, 3.5, "tan_1");
    gThickLine(g, 71, 59, 74, 82, 3.4, 2.4, "tan_2");
    gThickLine(g, 72, 60, 74.5, 80, 1.6, 1.1, "tan_3");
    gEllipse(g, 75, 84.5, 4.8, 2.9, "tan_1");
    gEllipse(g, 75.5, 83.6, 3.8, 2.1, "tan_3");
    gEllipse(g, 76.2, 83.2, 2.2, 1.2, "crm_2");
    gPx(g, 75, 85.8, "out_umber");
    gPx(g, 77.5, 85.5, "out_umber");

    // 4b. Body-Hugging Outfits
    var isBodyOutfit = (
      outfitId === "fit_rain" ||
      outfitId === "fit_lifevest" ||
      outfitId === "fit_sweater" ||
      outfitId === "fit_camo" ||
      outfitId === "fit_hoodie"
    );
    if (isBodyOutfit) {
      paintFittedTorsoOutfit(g, outfitId, torsoMask);
    }

    // 4c. Near (left) Sturdy Golden-Tan Front Leg (emerges cleanly from armhole!)
    gThickLine(g, 58, 57, 60.5, 84, 5.6, 3.8, "tan_1");
    gThickLine(g, 59.2, 58, 61.5, 83, 4.3, 2.9, "tan_2");
    gThickLine(g, 60.5, 59, 62.5, 81, 2.5, 1.6, "tan_3");
    gThickLine(g, 61.5, 61, 63.0, 78, 1.1, 0.8, "tan_4");
    if (!isBodyOutfit) {
      gThickLine(g, 55, 52, 58.5, 60, 5.2, 3.8, "tan_2");
      gThickLine(g, 56.5, 53, 59.5, 59, 3.4, 2.4, "tan_3");
    }
    gEllipse(g, 62.5, 85.2, 5.3, 3.1, "tan_2");
    gEllipse(g, 63.2, 84.4, 4.2, 2.3, "tan_3");
    gEllipse(g, 64.2, 83.8, 2.6, 1.4, "crm_2");
    gPx(g, 64.8, 83.4, "crm_3");
    gPx(g, 62.0, 86.6, "out_umber");
    gPx(g, 65.2, 86.5, "out_umber");

    // 5. Glowing Pink Collar & Gold Heart Tag
    if (outfitId !== "fit_sweater") {
      for (i = 0; i <= 14; i++) {
        var ct = i / 14.0;
        var cx = 53 + ct * 18.0;
        var cy = 39.5 + Math.sin(ct * Math.PI) * 4.2;
        gEllipse(g, cx, cy, 1.9, 1.8, i < 4 ? "pnk_1" : "pnk_2");
        if (i >= 4 && i <= 11) gPx(g, cx, cy - 1, "pnk_3");
        gPx(g, cx, cy + 1.8, "pnk_0");
      }
      gPx(g, 66, 43.8, "tag_0");
      gEllipse(g, 66, 46.4, 2.1, 2.2, "tag_0");
      gEllipse(g, 66, 45.9, 1.5, 1.6, "tag_1");
      gPx(g, 65.5, 45.1, "tag_2");
    }

    // 5b. Plaid Bandana
    if (outfitId === "fit_plaid") {
      for (var by = 43; by <= 61; by++) {
        var prog = (by - 43) / 18.0;
        var bx0 = Math.round(57 + prog * 8.5);
        var bx1 = Math.round(74 - prog * 5.0);
        for (var bx = bx0; bx <= bx1; bx++) {
          var isNavy = ((bx % 5) === 0) || ((by % 5) === 0);
          var isGold = ((bx % 5) === 2 && (by % 5) === 2);
          var pc = isGold ? "pl_3" : (isNavy ? "pl_2" : (prog > 0.68 || bx === bx0 ? "pl_0" : "pl_1"));
          gPx(g, bx, by, pc);
        }
      }
      gEllipse(g, 56, 43.5, 2.2, 1.8, "pl_0");
      gPx(g, 56, 43, "pl_1");
    }

    // 6. Three-Quarter Head: Both Folded Dark-Tipped Ears, Broad Golden Forehead,
    //    Warm Mostly-Tan Muzzle with Charcoal Nose, and Happy Slightly-Open Smile
    var hx = 63, hy = 25;

    // 6a. Far (right) Folded Ear — perched high & outward with clear separation above muzzle!
    for (i = 0; i < 13; i++) {
      var rf = i / 12.0;
      var rx = hx + 7.5 + rf * 9.6 + Math.sin(rf * Math.PI) * 1.4;
      var ry = hy - 9.2 + rf * 4.6 + Math.pow(rf, 2) * 1.8;
      var rrad = 3.7 * (1.0 - rf * 0.44);
      var rcol = rf < 0.38 ? "tan_2" : (rf < 0.62 ? "tan_1" : (rf < 0.82 ? "sad_2" : "sad_1"));
      gEllipse(g, rx, ry, rrad, rrad * 0.86, rcol);
      if (rf > 0.76) gEllipse(g, rx + 0.6, ry + 0.4, rrad * 0.55, rrad * 0.48, "sad_0");
      if (rf < 0.40) gPx(g, rx, ry - 1.2, "tan_3");
    }

    // 6b. Broad Golden-Tan Cranium
    gEllipse(g, hx, hy, 12.6, 10.8, "tan_1");
    gEllipse(g, hx - 0.3, hy - 1.0, 11.4, 9.6, "tan_2");
    gEllipse(g, hx - 0.5, hy - 4.0, 8.6, 5.4, "tan_3");
    gEllipse(g, hx - 0.8, hy - 6.8, 5.4, 2.5, "tan_4");
    gEllipse(g, hx - 5.2, hy - 4.2, 2.4, 1.6, "sad_3");
    gEllipse(g, hx + 7.6, hy - 4.4, 1.8, 1.3, "sad_3");

    // 6c. Fluffy Cream Cheeks & Jawline
    gEllipse(g, hx + 0.5, hy + 5.6, 10.2, 4.8, "crm_1");
    gEllipse(g, hx + 1.5, hy + 4.8, 8.6, 3.8, "crm_2");
    gEllipse(g, hx + 2.5, hy + 4.2, 5.2, 2.2, "crm_3");

    // 6d. Natural Shepherd-Mix Muzzle: deep at face, mostly golden-tan, dark charcoal at nose & tip
    gEllipse(g, hx + 7.8, hy + 2.6, 6.2, 5.0, "tan_2");
    gEllipse(g, hx + 7.0, hy + 1.6, 4.8, 3.8, "tan_3");
    gThickLine(g, hx + 8.5, hy + 2.4, hx + 13.8, hy + 3.2, 4.5, 3.2, "tan_2");
    gThickLine(g, hx + 8.2, hy + 1.2, hx + 13.0, hy + 2.0, 2.8, 1.8, "tan_3");
    gEllipse(g, hx + 6.8, hy + 5.0, 4.2, 2.5, "crm_2");
    // Soft charcoal-sable transition just behind the nose
    gEllipse(g, hx + 13.2, hy + 3.0, 2.8, 2.4, "sad_3");
    gEllipse(g, hx + 14.2, hy + 3.1, 2.6, 2.2, "muz_2");
    // Crisp dark charcoal nose tip & front muzzle pad
    gEllipse(g, hx + 15.0, hy + 3.1, 2.5, 2.1, "muz_1");
    gEllipse(g, hx + 15.7, hy + 2.6, 2.3, 1.8, "muz_0");
    gPx(g, hx + 14.8, hy + 1.7, "muz_3");
    gPx(g, hx + 15.6, hy + 1.6, "eye_2");

    // 6e. Slightly Open Happy Mouth & Cute Pink Tongue
    gThickLine(g, hx + 6.8, hy + 5.6, hx + 14.6, hy + 5.7, 1.1, 0.9, "muz_0");
    gPx(g, hx + 6.0, hy + 4.9, "muz_0");
    if (happy) {
      gEllipse(g, hx + 10.6, hy + 6.9, 3.4, 2.0, "muz_0");
      gThickLine(g, hx + 10.0, hy + 7.0, hx + 12.2, hy + 10.8, 2.3, 1.8, "tng_0");
      gThickLine(g, hx + 10.0, hy + 7.0, hx + 12.0, hy + 10.2, 1.7, 1.3, "tng_1");
      gPx(g, hx + 10.0, hy + 7.8, "tng_2");
      gPx(g, hx + 10.8, hy + 8.8, "tng_2");
    } else {
      gEllipse(g, hx + 10.8, hy + 6.5, 2.8, 1.4, "muz_0");
      gEllipse(g, hx + 11.2, hy + 7.8, 1.9, 1.7, "tng_0");
      gEllipse(g, hx + 11.1, hy + 7.6, 1.3, 1.2, "tng_1");
      gPx(g, hx + 10.8, hy + 7.3, "tng_2");
    }
    gEllipse(g, hx + 8.8, hy + 8.5, 2.8, 1.3, "crm_1");
    gPx(g, hx + 8.2, hy + 8.3, "crm_2");

    // 6f. Both Expressive Warm-Brown Eyes (Three-Quarter View)
    var exL = hx + 1.2, eyL = hy - 1.0;
    var exR = hx + 8.8, eyR = hy - 1.2;
    if (happy) {
      var arcL = [[-2, 1], [-1, 0], [0, -1], [1, -1], [2, 0], [3, 1]];
      for (i = 0; i < arcL.length; i++) {
        gPx(g, exL + arcL[i][0], eyL + arcL[i][1], "eye_0");
        gPx(g, exL + arcL[i][0], eyL + arcL[i][1] + 1, "eye_0");
      }
      var arcR = [[-2, 1], [-1, 0], [0, -1], [1, 0], [2, 1]];
      for (i = 0; i < arcR.length; i++) {
        gPx(g, exR + arcR[i][0], eyR + arcR[i][1], "eye_0");
        gPx(g, exR + arcR[i][0], eyR + arcR[i][1] + 1, "eye_0");
      }
    } else if (blink) {
      for (var dxL = -2; dxL <= 2; dxL++) gPx(g, exL + dxL, eyL + 1, "eye_0");
      for (var dxR = -2; dxR <= 1; dxR++) gPx(g, exR + dxR, eyR + 1, "eye_0");
    } else {
      gEllipse(g, exL, eyL, 2.8, 2.9, "eye_0");
      gPx(g, exL + 1, eyL + 1, "eye_1");
      gPx(g, exL,     eyL + 2, "eye_1");
      gPx(g, exL - 1, eyL - 1, "eye_2");
      gPx(g, exL - 1, eyL,     "eye_2");
      gPx(g, exL,     eyL - 1, "eye_2");

      gEllipse(g, exR, eyR, 2.2, 2.6, "eye_0");
      gPx(g, exR,     eyR + 1, "eye_1");
      gPx(g, exR - 1, eyR - 1, "eye_2");
      gPx(g, exR,     eyR - 1, "eye_2");
    }
    gEllipse(g, exL - 0.5, eyL - 4.5, 2.1, 1.0, "tan_4");
    gPx(g, exL, eyL - 4.5, "crm_3");
    gEllipse(g, exR - 0.5, eyR - 4.2, 1.6, 0.9, "tan_4");

    // 6g. Near (left) Wide Side-Folded Ear with Dark Charcoal-Sable Tip!
    for (i = 0; i < 12; i++) {
      var es = i / 11.0;
      var cxs = hx - 7.8 - Math.sin(es * Math.PI * 0.7) * 2.8;
      var cys = hy - 4.5 + es * 12.0;
      gEllipse(g, cxs + 1.6, cys + 0.5, 1.6, 1.5, "tan_0");
    }
    gEllipse(g, hx - 7.6, hy - 6.8, 4.8, 3.6, "tan_2");
    gEllipse(g, hx - 7.6, hy - 8.0, 3.6, 2.1, "tan_3");
    for (i = 0; i < 15; i++) {
      var ef = i / 14.0;
      var fx = hx - 9.8 - Math.sin(ef * Math.PI * 0.85) * 4.8;
      var fy = hy - 5.6 + ef * 14.6;
      var rad = 4.2 * (1.0 - ef * 0.38);
      var ecol = ef < 0.38 ? "tan_2" : (ef < 0.62 ? "tan_1" : (ef < 0.82 ? "sad_2" : "sad_1"));
      gEllipse(g, fx, fy, rad, rad * 0.86, ecol);
      if (ef < 0.40) gPx(g, fx - rad * 0.35, fy - 1, "tan_3");
      if (ef > 0.76) gEllipse(g, fx - 0.4, fy + 0.6, rad * 0.55, rad * 0.5, "sad_0");
      gPx(g, fx + rad * 0.82, fy + 0.5, ef > 0.65 ? "sad_0" : "tan_0");
    }

    // 7. Fitted Headwear (sits neatly on skull crown between both folded ears)
    if (outfitId === "fit_beanie") {
      gEllipse(g, hx - 0.2, hy - 10.6, 10.6, 6.0, "bn_1");
      gEllipse(g, hx - 0.8, hy - 11.9, 8.6, 4.2, "bn_2");
      gEllipse(g, hx - 1.5, hy - 13.0, 5.0, 2.2, "bn_3");
      for (var rxB = hx - 8; rxB <= hx + 7; rxB += 3) {
        gThickLine(g, rxB, hy - 14.4, rxB + 0.5, hy - 8.6, 0.5, 0.5, "bn_0");
      }
      for (i = 0; i <= 16; i++) {
        var bt = i / 16.0;
        var bnx = (hx - 10.2) + bt * 20.2;
        var bny = (hy - 8.0) + Math.sin(bt * Math.PI) * 1.5;
        gEllipse(g, bnx, bny, 1.4, 1.9, (i % 2 === 0) ? "bn_1" : "bn_0");
        gPx(g, bnx, bny - 1.3, "bn_2");
      }
      gEllipse(g, hx - 1.0, hy - 17.4, 3.5, 3.2, "crm_1");
      gEllipse(g, hx - 1.5, hy - 17.9, 2.7, 2.4, "crm_2");
      gEllipse(g, hx - 2.1, hy - 18.7, 1.4, 1.2, "crm_3");
    } else if (outfitId === "fit_cap") {
      gEllipse(g, hx - 0.2, hy - 12.2, 11.0, 4.1, "cp_2");
      gEllipse(g, hx - 0.8, hy - 13.2, 9.4, 2.9, "cp_3");
      gThickLine(g, hx - 9.2, hy - 9.1, hx + 9.2, hy - 8.7, 2.2, 2.1, "cp_0");
      gThickLine(g, hx - 8.2, hy - 9.9, hx + 8.4, hy - 9.5, 1.0, 1.0, "cp_1");
      gThickLine(g, hx - 7.2, hy - 7.7, hx + 8.5, hy - 7.4, 0.7, 0.7, "tag_1");
      gEllipse(g, hx + 2.8, hy - 10.6, 2.0, 1.9, "tag_1");
      gPx(g, hx + 2.8, hy - 11.2, "tag_2");
      gPx(g, hx + 2.8, hy - 9.8, "tag_0");
      gThickLine(g, hx + 2.5, hy - 7.3, hx + 15.8, hy - 5.4, 1.9, 1.2, "cp_0");
      gThickLine(g, hx + 4.5, hy - 7.7, hx + 14.0, hy - 6.1, 0.9, 0.7, "cp_1");
    }

    applySelOut(g);
    return g;
  }

  function bakeGridToCanvas(g) {
    var c = document.createElement("canvas");
    c.width = DOG_W;
    c.height = DOG_H;
    var ctx = c.getContext("2d");
    var img = ctx.createImageData(DOG_W, DOG_H);
    var d = img.data;
    for (var y = 0; y < DOG_H; y++) {
      var row = g[y];
      for (var x = 0; x < DOG_W; x++) {
        var k = row[x];
        if (!k) continue;
        var col = DOG_PAL[k];
        if (!col) continue;
        var idx = (y * DOG_W + x) * 4;
        d[idx] = col[0];
        d[idx + 1] = col[1];
        d[idx + 2] = col[2];
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  // =========================================================================
  // SHACK PIXEL ENGINE
  // =========================================================================
  function ShackPixelEngine(canvas) {
    this.canvas = canvas;
    this.canvas.width = VW * 2;
    this.canvas.height = VH * 2;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.ctx.imageSmoothingEnabled = false;

    this.vcan = document.createElement("canvas");
    this.vcan.width = VW;
    this.vcan.height = VH;
    this.vctx = this.vcan.getContext("2d", { alpha: false });
    this.vctx.imageSmoothingEnabled = false;

    this.hearts = [];
    this.lastPetAnim = 0;
    this.blinkTimer = 2.8;
    this.isBlinking = false;
    this.spriteCache = {};

    this._bakeWindowSky();
    this._bakeCabinBackdrop();
  }

  ShackPixelEngine.prototype._getCharlotteSprite = function (outfitId, happy, blink, wagStep) {
    var id = outfitId || "fit_collar";
    var key = id + "|" + (happy ? 1 : 0) + "|" + (blink ? 1 : 0) + "|" + wagStep;
    if (!this.spriteCache[key]) {
      var g = buildCharlotteGrid(id, happy, blink, wagStep);
      this.spriteCache[key] = bakeGridToCanvas(g);
    }
    return this.spriteCache[key];
  };

  // Pre-bake twilight window sky (matches boat2d-pixel.js dusk palette)
  ShackPixelEngine.prototype._bakeWindowSky = function () {
    var ww = 88, wh = 48;
    this.winSky = document.createElement("canvas");
    this.winSky.width = ww;
    this.winSky.height = wh;
    var ctx = this.winSky.getContext("2d", { alpha: false });
    var img = ctx.createImageData(ww, wh);
    var d = img.data;

    var stops = [
      [0.00, hexToRgb("#121B30")],
      [0.24, hexToRgb("#26334E")],
      [0.50, hexToRgb("#544A64")],
      [0.74, hexToRgb("#B87058")],
      [0.90, hexToRgb("#E69F68")],
      [1.00, hexToRgb("#F7CE82")]
    ];

    for (var y = 0; y < wh; y++) {
      var t = y / (wh - 1);
      var s0 = stops[0], s1 = stops[stops.length - 1];
      for (var i = 0; i < stops.length - 1; i++) {
        if (t >= stops[i][0] && t <= stops[i + 1][0]) { s0 = stops[i]; s1 = stops[i + 1]; break; }
      }
      var lt = (t - s0[0]) / Math.max(0.001, s1[0] - s0[0]);
      var q = lt * 4, qi = Math.floor(q), qf = q - qi;
      for (var x = 0; x < ww; x++) {
        var b = (BAYER4[y & 3][x & 3] + 0.5) / 16;
        var band = Math.min(4, qi + (qf > b ? 1 : 0)) / 4;
        var col = mix(s0[1], s1[1], band);
        var idx = (y * ww + x) * 4;
        d[idx] = col[0]; d[idx + 1] = col[1]; d[idx + 2] = col[2]; d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    // Subtle twinkling stars in upper sky
    var stars = [[7,4],[16,7],[29,3],[44,6],[61,4],[75,8],[82,5],[22,12],[54,10]];
    for (var s = 0; s < stars.length; s++) {
      px(ctx, stars[s][0], stars[s][1], 1, 1, s % 2 === 0 ? "#FFF4D6" : "#B8C8E8");
    }

    // Volumetric rim-lit twilight clouds (matches boat clouds)
    var drawCloud = function (cx, cy, r) {
      for (var dy = -r; dy <= r; dy++) {
        for (var dx = -r * 2; dx <= r * 2; dx++) {
          var dist = (dx * dx) / (r * r * 3.6) + (dy * dy) / (r * r);
          if (dist <= 1.0) {
            var c = dy < -r * 0.25 ? "#F6C88C" : (dy < r * 0.25 ? "#B4837A" : "#564962");
            px(ctx, cx + dx, cy + dy, 1, 1, c);
          }
        }
      }
    };
    drawCloud(22, 16, 6);
    drawCloud(31, 18, 5);
    drawCloud(64, 14, 7);
    drawCloud(74, 17, 5);

    // Far dusk mountain ridge
    for (var mx = 0; mx < ww; mx++) {
      var mh = 29 - Math.round(Math.sin(mx * 0.065) * 4 + Math.cos(mx * 0.12 + 1.2) * 3);
      px(ctx, mx, mh, 1, 35 - mh, "#3A3752");
      px(ctx, mx, mh, 1, 1, "#5A5270");
    }

    // Closer pine shoreline ridge
    for (var px2 = 0; px2 < ww; px2++) {
      var ph = 33 - Math.round(Math.sin(px2 * 0.11 + 2.0) * 2.5 + ((px2 * 7) % 3) * 0.9);
      px(ctx, px2, ph, 1, 37 - ph, "#1E2B38");
      if (px2 % 4 === 0) px(ctx, px2, ph - 1, 1, 2, "#283A48");
    }

    // Classic Jordan Lake red-and-white lighthouse on rocky point
    px(ctx, 64, 32, 13, 5, "#232B38");
    px(ctx, 66, 31, 9, 2, "#354254");
    px(ctx, 69, 20, 4, 12, "#F2EAE0");
    px(ctx, 69, 22, 4, 2, "#C83C36");
    px(ctx, 69, 26, 4, 2, "#C83C36");
    px(ctx, 69, 30, 4, 2, "#C83C36");
    px(ctx, 68, 19, 6, 1, "#2A3244");
    px(ctx, 69, 17, 4, 2, "#FFE9A2");
    px(ctx, 69, 16, 4, 1, "#C83C36");
    px(ctx, 70, 15, 2, 1, "#8A2420");
  };

  // Pre-bake deeper, cozier timber cabin interior (perspective side walls, ceiling beams, floor)
  ShackPixelEngine.prototype._bakeCabinBackdrop = function () {
    this.cabinBg = document.createElement("canvas");
    this.cabinBg.width = VW;
    this.cabinBg.height = VH;
    var ctx = this.cabinBg.getContext("2d", { alpha: false });

    var wallX0 = 32, wallX1 = VW - 32; // Back wall: x 32..256 (224px wide)
    var ceilY = 18;
    var floorY = 104;

    // 1. Ceiling planks & exposed dark timber rafters
    px(ctx, 0, 0, VW, ceilY, "#22181B");
    for (var cy = 0; cy < ceilY; cy += 4) {
      px(ctx, 0, cy, VW, 1, "#161014");
      px(ctx, 0, cy + 1, VW, 1, "#2E2022");
    }
    // Exposed rafters converging toward back wall
    var beamXs = [18, 72, 144, 216, 270];
    for (var b = 0; b < beamXs.length; b++) {
      var bxTop = beamXs[b];
      var bxBot = Math.round(wallX0 + (bxTop / VW) * (wallX1 - wallX0));
      for (var ry = 0; ry < ceilY; ry++) {
        var t = ry / ceilY;
        var rx = Math.round(bxTop + (bxBot - bxTop) * t);
        px(ctx, rx - 3, ry, 6, 1, "#3A2720");
        px(ctx, rx - 3, ry, 1, 1, "#1A1214");
        px(ctx, rx + 2, ry, 1, 1, "#543A2C");
      }
    }
    // Top crown header beam across back wall
    px(ctx, wallX0 - 4, ceilY - 2, (wallX1 - wallX0) + 8, 5, "#32211B");
    px(ctx, wallX0 - 4, ceilY - 2, (wallX1 - wallX0) + 8, 1, "#563B2C");
    px(ctx, wallX0 - 4, ceilY + 2, (wallX1 - wallX0) + 8, 1, "#191114");

    // 2. Back wall horizontal warm-cedar timber planks (richer tone variation)
    var plankH = 11;
    var backTones = ["#5C3E2D", "#543728", "#624331", "#4E3325", "#5A3C2C"];
    for (var py = ceilY + 3, pi = 0; py < floorY; py += plankH, pi++) {
      var ph = Math.min(plankH, floorY - py);
      px(ctx, wallX0, py, wallX1 - wallX0, ph, backTones[pi % backTones.length]);
      px(ctx, wallX0, py, wallX1 - wallX0, 1, "#72503A"); // warm upper lip
      px(ctx, wallX0, py + ph - 1, wallX1 - wallX0, 1, "#2B1B16"); // seam groove
      // Subtle woodgrain streaks & knots
      for (var gx = wallX0 + ((pi * 23) % 29); gx < wallX1 - 8; gx += 37) {
        px(ctx, gx, py + 3 + (pi % 3), 14, 1, "#492F22");
        px(ctx, gx + 16, py + 6, 8, 1, "#6A4935");
      }
      // Vertical plank joint & nailheads
      var jx = wallX0 + 36 + ((pi * 53) % 160);
      px(ctx, jx, py, 1, ph, "#2A1B16");
      px(ctx, jx - 2, py + 3, 1, 1, "#1D1314");
      px(ctx, jx + 2, py + 3, 1, 1, "#1D1314");
      px(ctx, jx - 2, py + ph - 3, 1, 1, "#1D1314");
      px(ctx, jx + 2, py + ph - 3, 1, 1, "#1D1314");
    }

    // Cool twilight shadow vignette at left & right back-wall corners
    for (var vy = ceilY + 3; vy < floorY; vy++) {
      for (var vx = 0; vx < 24; vx++) {
        if (((vx + vy) & 1) === 0 && vx < 14) {
          ctx.fillStyle = "rgba(18, 22, 40, 0.24)";
          ctx.fillRect(wallX0 + vx, vy, 1, 1);
          ctx.fillRect(wallX1 - 1 - vx, vy, 1, 1);
        }
      }
    }

    // 3. Angled Left & Right Perspective Side Walls (creates real 3D room depth!)
    for (var sx = 0; sx < wallX0; sx++) {
      var st = sx / wallX0; // 0 = foreground edge, 1 = back wall corner
      var yTop = Math.round(st * (ceilY + 2));
      var yBot = Math.round(VH - (VH - floorY) * st);
      var h = yBot - yTop;
      // Cooler, darker shaded timber on angled side walls
      var col = st > 0.65 ? "#3A2824" : (st > 0.3 ? "#302120" : "#261B1D");
      px(ctx, sx, yTop, 1, h, col);
      px(ctx, VW - 1 - sx, yTop, 1, h, col);
      // Perspective horizontal plank lines converging toward back-wall plank seams
      for (var p = 0; p < 8; p++) {
        var frac = p / 8;
        var sy = Math.round(yTop + frac * h);
        px(ctx, sx, sy, 1, 1, "#1B1216");
        px(ctx, VW - 1 - sx, sy, 1, 1, "#1B1216");
        if (sy + 1 < yBot) {
          px(ctx, sx, sy + 1, 1, 1, "#4A332A");
          px(ctx, VW - 1 - sx, sy + 1, 1, 1, "#4A332A");
        }
      }
    }
    // Corner vertical timber posts framing the back wall
    px(ctx, wallX0 - 3, ceilY, 5, floorY - ceilY + 2, "#34221C");
    px(ctx, wallX0 + 1, ceilY, 1, floorY - ceilY, "#54392B");
    px(ctx, wallX0 - 3, ceilY, 1, floorY - ceilY, "#1A1214");
    px(ctx, wallX1 - 2, ceilY, 5, floorY - ceilY + 2, "#34221C");
    px(ctx, wallX1 - 2, ceilY, 1, floorY - ceilY, "#54392B");
    px(ctx, wallX1 + 2, ceilY, 1, floorY - ceilY, "#1A1214");

    // 4. Wainscot / Baseboard trim along back wall
    px(ctx, wallX0, floorY - 5, wallX1 - wallX0, 5, "#3E2920");
    px(ctx, wallX0, floorY - 5, wallX1 - wallX0, 1, "#624432");
    px(ctx, wallX0, floorY - 1, wallX1 - wallX0, 1, "#1D1314");

    // 5. Perspective Wooden Plank Floor (converging seam lines!)
    var floorRows = [
      { y: 104, h: 6, c: "#4F3626", hi: "#624430" },
      { y: 110, h: 7, c: "#583C2A", hi: "#6C4C35" },
      { y: 117, h: 8, c: "#4C3324", hi: "#5F422E" },
      { y: 125, h: 9, c: "#563B29", hi: "#6A4B34" },
      { y: 134, h: 10, c: "#483022", hi: "#5B3E2B" },
      { y: 144, h: 11, c: "#513726", hi: "#644630" },
      { y: 155, h: 7, c: "#3F2A1F", hi: "#503626" }
    ];
    for (var fr = 0; fr < floorRows.length; fr++) {
      var row = floorRows[fr];
      px(ctx, 0, row.y, VW, row.h, row.c);
      px(ctx, 0, row.y, VW, 1, row.hi);
      px(ctx, 0, row.y + row.h - 1, VW, 1, "#241714");
    }
    // Diagonal floorboard perspective seams fanning from center vanishing point
    var vpX = VW / 2;
    var seamTopXs = [44, 76, 108, 144, 180, 212, 244];
    for (var si = 0; si < seamTopXs.length; si++) {
      var xTop = seamTopXs[si];
      var xBot = Math.round(vpX + (xTop - vpX) * 1.48);
      for (var fy = floorY; fy < VH; fy++) {
        var ft = (fy - floorY) / (VH - floorY);
        var fx = Math.round(xTop + (xBot - xTop) * ft);
        px(ctx, fx, fy, 1, 1, "#251814");
        if (fx + 1 < VW) px(ctx, fx + 1, fy, 1, 1, "rgba(255,210,160,0.06)");
      }
    }
    // Re-draw side-wall baseboard diagonal triangles cleanly over floor corners
    for (sx = 0; sx < wallX0; sx++) {
      var st2 = sx / wallX0;
      var yb = Math.round(VH - (VH - floorY) * st2);
      px(ctx, sx, yb - 3, 1, 4, "#2B1C18");
      px(ctx, sx, yb - 3, 1, 1, "#4A3328");
      px(ctx, VW - 1 - sx, yb - 3, 1, 4, "#2B1C18");
      px(ctx, VW - 1 - sx, yb - 3, 1, 1, "#4A3328");
    }

    // 6. Subtle cool twilight spill from center window onto back wall & floorboards
    ctx.fillStyle = "rgba(110, 140, 190, 0.08)";
    ctx.fillRect(100, floorY, 88, 22);
    ctx.fillStyle = "rgba(240, 185, 115, 0.05)";
    ctx.fillRect(106, floorY + 2, 76, 14);

    // 7. Cozy Fixed Props (visible even on a fresh save!)
    // Vintage wooden boat oar leaning in left back corner
    for (var oy = 32; oy < 103; oy++) {
      var ox = Math.round(37 + (oy - 32) * 0.08);
      px(ctx, ox, oy, 2, 1, "#9B7048");
      px(ctx, ox, oy, 1, 1, "#BA8D5E");
    }
    // Oar blade at top
    px(ctx, 35, 25, 5, 11, "#8A5E3B");
    px(ctx, 36, 26, 3, 9, "#B68654");
    px(ctx, 36, 28, 3, 2, "#C43E38"); // classic red stripe
    px(ctx, 35, 25, 5, 1, "#5A3A22");

    // Coiled nautical rope hanging on brass wall peg (left-mid wall)
    px(ctx, 84, 52, 3, 2, "#D4A64A");
    px(ctx, 81, 54, 9, 10, "#B89868");
    px(ctx, 82, 55, 7, 8, "#D8BC8B");
    px(ctx, 83, 56, 5, 6, "#543728"); // hollow center
    px(ctx, 81, 57, 2, 4, "#9A7A4C");
    px(ctx, 88, 57, 2, 4, "#9A7A4C");
    px(ctx, 82, 63, 7, 1, "#7A5E38");

    // Small framed Jordan Lake postcard/map on upper-right wall (left of shelves)
    px(ctx, 198, 32, 15, 12, "#2B1B16");
    px(ctx, 199, 33, 13, 10, "#D8C6A0");
    px(ctx, 200, 34, 11, 8, "#8AB4C8");
    px(ctx, 200, 34, 4, 4, "#749862");
    px(ctx, 207, 37, 4, 5, "#688A56");
    px(ctx, 204, 38, 2, 1, "#D84C3C");

    // 8. Center Window Frame (x=96..192, y=26..80)
    px(ctx, 94, 24, 100, 58, "#1D1314"); // outer drop shadow
    px(ctx, 95, 25, 98, 56, "#4A3123");  // outer casing
    px(ctx, 96, 26, 96, 54, "#684833");  // warm lit inner casing
    px(ctx, 98, 28, 92, 50, "#241816");  // deep recessed jamb
    // Wide cozy timber windowsill
    px(ctx, 91, 79, 106, 5, "#5A3D2B");
    px(ctx, 91, 79, 106, 1, "#8A6244");
    px(ctx, 91, 83, 106, 1, "#1D1314");
    // Corbels under sill
    px(ctx, 95, 84, 5, 4, "#3A251B");
    px(ctx, 188, 84, 5, 4, "#3A251B");

    // (Windowsill mug & brass lure tin drawn after _drawWindow so they sit in front of panes)

    // 9. Right Wall Wooden Shelves with Folded Clothes & Cozy Gear
    var drawShelf = function (sx2, sy2, sw) {
      px(ctx, sx2, sy2 + 3, 3, 4, "#2A1B16");
      px(ctx, sx2 + sw - 3, sy2 + 3, 3, 4, "#2A1B16");
      px(ctx, sx2, sy2, sw, 3, "#5E3F2C");
      px(ctx, sx2, sy2, sw, 1, "#865E42");
      px(ctx, sx2, sy2 + 2, sw, 1, "#2A1B16");
    };
    drawShelf(202, 54, 48);
    drawShelf(202, 74, 48);

    // Top shelf: neatly folded flannel & sweater stacks (recognizable folded fabric!)
    // Stack 1: Red plaid flannel folded shirt
    px(ctx, 205, 48, 15, 6, "#8C222C");
    px(ctx, 206, 48, 13, 2, "#C23842");
    px(ctx, 206, 51, 13, 2, "#A82C36");
    px(ctx, 209, 48, 1, 6, "#263254");
    px(ctx, 214, 48, 1, 6, "#263254");
    px(ctx, 205, 50, 15, 1, "#5E161E"); // fold crease
    // Stack 2: Cream cable-knit folded sweater + forest beanie
    px(ctx, 223, 49, 14, 5, "#B8A688");
    px(ctx, 224, 49, 12, 2, "#E8DCC4");
    px(ctx, 224, 52, 12, 1, "#D6C6A6");
    px(ctx, 223, 51, 14, 1, "#8E7A5E"); // fold crease
    // Rolled green camp towel / beanie
    px(ctx, 240, 48, 8, 6, "#2C5E3E");
    px(ctx, 241, 48, 6, 2, "#46865A");
    px(ctx, 241, 51, 6, 1, "#1D402A");

    // Bottom shelf: folded yellow slicker + tackle jar + boots/tin
    px(ctx, 205, 69, 15, 5, "#BA8C24");
    px(ctx, 206, 69, 13, 2, "#ECC248");
    px(ctx, 205, 71, 15, 1, "#8E6618"); // fold crease
    // Glass jar of fishing floats
    px(ctx, 224, 66, 7, 8, "#3C4C5C");
    px(ctx, 225, 67, 5, 6, "#7A9AB0");
    px(ctx, 226, 69, 2, 2, "#E0483E"); // red bobber inside
    px(ctx, 228, 70, 2, 2, "#F4F0E6"); // white half
    px(ctx, 225, 65, 5, 1, "#B8883C"); // lid
    // Small brass tackle tin + rolled bandana
    px(ctx, 235, 69, 12, 5, "#3E5440");
    px(ctx, 236, 69, 10, 2, "#5E7A5C");
    px(ctx, 239, 71, 4, 1, "#D4B05A"); // latch

    // 10. Left Tackle Corner: Stacked Fishing Tackle Boxes
    // Bottom larger olive tackle box
    px(ctx, 42, 92, 28, 12, "#24382A");
    px(ctx, 43, 93, 26, 10, "#3A5A42");
    px(ctx, 43, 93, 26, 2, "#52785A");
    px(ctx, 43, 97, 26, 1, "#1C2B20");
    px(ctx, 51, 96, 3, 3, "#D6AE52"); // brass clasps
    px(ctx, 58, 96, 3, 3, "#D6AE52");
    // Top classic red-and-cream lure box
    px(ctx, 46, 83, 20, 9, "#6E2022");
    px(ctx, 47, 84, 18, 7, "#B23634");
    px(ctx, 47, 84, 18, 2, "#D6564E");
    px(ctx, 47, 88, 18, 3, "#DCD0B8");
    px(ctx, 54, 87, 4, 2, "#E0BC60");
    px(ctx, 52, 81, 8, 2, "#241816"); // handle
    px(ctx, 53, 81, 6, 1, "#5A4434");

    // 11. Wooden Rod Rack Base (left wall x=52..78)
    px(ctx, 51, 34, 28, 4, "#3A251B");
    px(ctx, 51, 34, 28, 1, "#624330");
    px(ctx, 51, 78, 28, 4, "#3A251B");
    px(ctx, 51, 78, 28, 1, "#624330");
  };

  ShackPixelEngine.prototype.spawnHearts = function () {
    for (var i = 0; i < 7; i++) {
      this.hearts.push({
        x: 144 + (Math.random() - 0.5) * 44,
        y: 76 + (Math.random() - 0.5) * 12,
        vx: (Math.random() - 0.5) * 10,
        vy: -(10 + Math.random() * 8),
        life: 0,
        maxLife: 1.65 + Math.random() * 0.65
      });
    }
  };

  // =========================================================================
  // WINDOW SCENE WITH HORIZONTAL WATER REFLECTIONS (ZERO DIAGONAL DOTS!)
  // =========================================================================
  ShackPixelEngine.prototype._drawWindow = function (ctx, time) {
    var wx = 100, wy = 30, ww = 88, wh = 48;
    ctx.drawImage(this.winSky, wx, wy);

    // Sweeping lighthouse warm beam
    var sweep = Math.sin(time * 0.85);
    if (sweep > -0.25) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(wx, wy, ww, 35);
      ctx.clip();
      var lx = wx + 71, ly = wy + 18;
      var bx = lx - 48 + sweep * 26;
      ctx.fillStyle = "rgba(255, 236, 168, " + (0.11 + Math.max(0, sweep) * 0.14).toFixed(3) + ")";
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(bx, wy + 2);
      ctx.lineTo(bx - 16, wy + 12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Calm twilight lake water (y = wy + 35 .. wy + 48) with HORIZONTAL reflections!
    var waterY = wy + 35;
    var waterH = wh - 35;
    var waterBands = [
      "#364864", "#2E3F5A", "#2A3B54", "#24344C",
      "#203048", "#1E2C42", "#1B283C", "#182436",
      "#162132", "#141E2E", "#121B2A", "#101826", "#0E1622"
    ];
    for (var r = 0; r < waterH; r++) {
      var ry = waterY + r;
      px(ctx, wx, ry, ww, 1, waterBands[r % waterBands.length]);

      // Warm golden sunset shimmer reflected horizontally near center-left
      var waveShift = Math.round(Math.sin(time * 2.2 + r * 0.85) * 2.0);
      if (r < 9) {
        var sunW = Math.max(4, 24 - r * 2);
        var sunX = wx + 22 + waveShift + ((r & 1) ? 2 : -1);
        px(ctx, sunX, ry, sunW, 1, r < 3 ? "#E8A66C" : (r < 6 ? "#B6785E" : "#7A5658"));
        if (r < 5 && (r % 2 === 0)) {
          px(ctx, sunX + 4, ry, Math.max(2, sunW - 9), 1, "#F6CF88");
        }
      }

      // Horizontal lighthouse tower & beacon reflection on right side
      var lhShift = Math.round(Math.sin(time * 2.6 + r * 1.1) * 1.4);
      if (r >= 1 && r <= 10) {
        var lhCol = (r === 2 || r === 5 || r === 8) ? "#A84240" : "#C8BEB8";
        px(ctx, wx + 69 + lhShift, ry, 4, 1, lhCol);
        if (r === 1 || r === 4) {
          px(ctx, wx + 68 + lhShift, ry, 6, 1, "rgba(255, 232, 160, 0.55)");
        }
      }

      // Subtle dark pine reflection streaks along shoreline
      if (r < 4) {
        px(ctx, wx + 2, ry, 14, 1, "#182430");
        px(ctx, wx + 48, ry, 16, 1, "#182430");
      }

      // Crisp 1px horizontal water ripple glints
      if ((r % 3) === 1) {
        var rx1 = wx + 6 + ((r * 19 + Math.floor(time * 4)) % 36);
        px(ctx, rx1, ry, 5, 1, "#4B6280");
      }
    }

    // Wooden window mullions (drawn cleanly over window panes)
    px(ctx, wx + 43, wy, 3, wh, "#3E281D");
    px(ctx, wx + 43, wy, 1, wh, "#6A4934");
    px(ctx, wx, wy + 23, ww, 3, "#3E281D");
    px(ctx, wx, wy + 23, ww, 1, "#6A4934");

    // Enamel lakeside coffee mug + brass lure tin sitting on windowsill (in front of panes!)
    px(ctx, 104, 74, 6, 6, "#1C384A");
    px(ctx, 105, 74, 5, 5, "#2E5E7A");
    px(ctx, 105, 74, 4, 1, "#E2EEF6"); // rim
    px(ctx, 105, 75, 2, 4, "#4C8CAE"); // shine
    px(ctx, 110, 75, 2, 3, "#2E5E7A"); // handle
    px(ctx, 110, 76, 1, 1, "#3E281D");
    // Tiny brass lure tin
    px(ctx, 175, 76, 8, 4, "#6A4816");
    px(ctx, 176, 76, 6, 3, "#C8983C");
    px(ctx, 176, 76, 6, 1, "#F4D476");
  };

  // =========================================================================
  // DYNAMIC ROD RACK (shows owned fishing rods)
  // =========================================================================
  ShackPixelEngine.prototype._drawRods = function (ctx, ownedTackle) {
    var count = Math.min(4, Math.max(1, (ownedTackle && ownedTackle.length) || 1));
    var rodColors = ["#C89B54", "#6AA0C8", "#D46A4E", "#E8C65A"];
    for (var i = 0; i < count; i++) {
      var rx = 56 + i * 6;
      px(ctx, rx, 27, 1, 56, rodColors[i]);
      px(ctx, rx + 1, 27, 1, 56, "#2A1B16");
      // Cork grip + reel
      px(ctx, rx - 1, 70, 3, 9, "#B6844E");
      px(ctx, rx - 1, 70, 1, 9, "#D8A86C");
      px(ctx, rx + 1, 66, 3, 3, "#C8D0DC");
      px(ctx, rx + 2, 67, 1, 1, "#3A4454");
    }
  };

  // =========================================================================
  // DECOR ITEMS (recognizable pixel art + warm light pools)
  // =========================================================================
  ShackPixelEngine.prototype._drawDecor = function (ctx, ownedDecor, time) {
    var has = function (id) { return ownedDecor && ownedDecor.indexOf(id) !== -1; };

    // 1. Mounted Golden Bass Trophy (dec_trophy) — sculpted leaping golden bass on mahogany plaque!
    if (has("dec_trophy")) {
      var tx = 44, ty = 22;
      // Rich mahogany shield/plaque with beveled edge
      px(ctx, tx, ty, 38, 17, "#1E1210");
      px(ctx, tx + 1, ty + 1, 36, 15, "#5A281C");
      px(ctx, tx + 2, ty + 2, 34, 13, "#743624");
      px(ctx, tx + 2, ty + 2, 34, 1, "#9A4E36");
      // Corner brass studs
      px(ctx, tx + 3, ty + 3, 1, 1, "#F0CC64");
      px(ctx, tx + 34, ty + 3, 1, 1, "#F0CC64");
      px(ctx, tx + 3, ty + 13, 1, 1, "#F0CC64");
      px(ctx, tx + 34, ty + 13, 1, 1, "#F0CC64");
      // Sculpted leaping golden trophy bass
      px(ctx, tx + 7, ty + 6, 4, 5, "#B88420"); // flared tail
      px(ctx, tx + 6, ty + 5, 2, 2, "#E8BA46");
      px(ctx, tx + 6, ty + 10, 2, 2, "#E8BA46");
      px(ctx, tx + 11, ty + 6, 15, 6, "#D8A230"); // arched torso
      px(ctx, tx + 12, ty + 5, 13, 2, "#FFE484"); // sunlit top ridge
      px(ctx, tx + 13, ty + 10, 11, 2, "#9A6A16"); // shaded belly
      px(ctx, tx + 15, ty + 3, 7, 2, "#E8BA46");  // spiny dorsal fin
      px(ctx, tx + 25, ty + 6, 5, 5, "#E8BA46");  // head & jaw
      px(ctx, tx + 29, ty + 7, 2, 2, "#5A281C");  // open mouth
      px(ctx, tx + 27, ty + 7, 1, 1, "#1C1414");  // eye
      // Engraved brass nameplate under bass
      px(ctx, tx + 12, ty + 13, 14, 2, "#E6BE54");
      px(ctx, tx + 14, ty + 14, 10, 1, "#7A5618");
    }

    // 2. Framed Jordan Lake Depth Chart (dec_chart)
    if (has("dec_chart")) {
      var cx = 200, cy = 23;
      px(ctx, cx, cy, 46, 24, "#241614");
      px(ctx, cx + 1, cy + 1, 44, 22, "#6E4A30");
      px(ctx, cx + 2, cy + 2, 42, 20, "#E8D9B8");
      // Lake silhouette & depth contour lines
      px(ctx, cx + 8, cy + 5, 24, 13, "#6C9CB8");
      px(ctx, cx + 12, cy + 7, 16, 9, "#4E7EA0");
      px(ctx, cx + 16, cy + 9, 8, 5, "#365E82");
      px(ctx, cx + 5, cy + 10, 7, 6, "#88A46C");
      px(ctx, cx + 31, cy + 6, 8, 10, "#7C9862");
      // Compass rose & red X fishing hotspot
      px(ctx, cx + 37, cy + 18, 3, 1, "#6E4A30");
      px(ctx, cx + 38, cy + 17, 1, 3, "#6E4A30");
      px(ctx, cx + 19, cy + 11, 2, 1, "#D83C34");
      px(ctx, cx + 20, cy + 10, 1, 3, "#D83C34");
    }

    // 3. Framed Photo of Charlotte & Jack (dec_photo) — sits on left-mid wall
    if (has("dec_photo")) {
      var fx = 76, fy = 26;
      px(ctx, fx, fy, 15, 19, "#241614");
      px(ctx, fx + 1, fy + 1, 13, 17, "#C8983E");
      px(ctx, fx + 2, fy + 2, 11, 15, "#F2E6CE");
      px(ctx, fx + 3, fy + 3, 9, 13, "#7CA8C8"); // sky
      px(ctx, fx + 3, fy + 10, 9, 6, "#5C8448"); // grass/dock
      // Tiny Jack silhouette + golden Charlotte beside him
      px(ctx, fx + 4, fy + 7, 3, 7, "#3A5488");
      px(ctx, fx + 5, fy + 5, 2, 2, "#F2C69E");
      px(ctx, fx + 8, fy + 10, 3, 4, "#E0A44C");
      px(ctx, fx + 9, fy + 9, 2, 2, "#F0C272");
    }

    // 4. Braided Oval Dog Rug (dec_rug) — cozy multi-ring braided rug under Charlotte
    if (has("dec_rug")) {
      var rx = 144, ry = 136;
      var drawOval = function (radX, radY, col) {
        for (var dy = -radY; dy <= radY; dy++) {
          var w = Math.floor(radX * Math.sqrt(Math.max(0, 1 - (dy * dy) / (radY * radY))));
          px(ctx, rx - w, ry + dy, w * 2, 1, col);
        }
      };
      drawOval(64, 18, "#261816");
      drawOval(62, 17, "#7D2D2E");
      drawOval(55, 15, "#C89D5A");
      drawOval(48, 13, "#2E4E4A");
      drawOval(40, 11, "#A8423B");
      drawOval(32, 9,  "#D8B87C");
      drawOval(22, 6,  "#3E625A");
      // Braided stitch texture dots around rings
      for (var a = 0; a < 36; a++) {
        var ang = (a / 36) * Math.PI * 2;
        px(ctx, Math.round(rx + Math.cos(ang) * 58), Math.round(ry + Math.sin(ang) * 16), 2, 1, "#521C1E");
        px(ctx, Math.round(rx + Math.cos(ang) * 44), Math.round(ry + Math.sin(ang) * 12), 2, 1, "#1D3430");
      }
    }

    // 5. Cast-Iron Wood Stove (dec_stove) — left foreground/midground with glowing firebox
    if (has("dec_stove")) {
      var sx = 12, sy = 80;
      // Stovepipe rising up to ceiling
      px(ctx, sx + 10, 0, 8, sy + 2, "#1E2028");
      px(ctx, sx + 11, 0, 2, sy + 2, "#383C4A");
      px(ctx, sx + 16, 0, 2, sy + 2, "#12141A");
      // Stone hearth pad on floor
      px(ctx, sx - 4, sy + 42, 36, 9, "#36343A");
      px(ctx, sx - 3, sy + 43, 34, 7, "#504E58");
      px(ctx, sx - 3, sy + 43, 34, 1, "#706E78");
      // Stove body
      px(ctx, sx, sy, 28, 38, "#1A1C24");
      px(ctx, sx + 1, sy + 1, 26, 36, "#2A2D38");
      px(ctx, sx - 2, sy, 32, 3, "#3C404E"); // overhanging stove top
      px(ctx, sx - 2, sy, 32, 1, "#5C6274");
      // Brass kettle on stove top
      px(ctx, sx + 2, sy - 6, 8, 6, "#B4802C");
      px(ctx, sx + 3, sy - 5, 5, 4, "#DFAC4A");
      px(ctx, sx + 4, sy - 7, 4, 1, "#6A4818");
      // Cast-iron legs
      px(ctx, sx + 2, sy + 38, 4, 6, "#181A22");
      px(ctx, sx + 22, sy + 38, 4, 6, "#181A22");
      // Flickering firebox window
      var flick = 0.8 + Math.sin(time * 8.5) * 0.14 + Math.cos(time * 13.0) * 0.06;
      px(ctx, sx + 6, sy + 14, 16, 14, "#141014");
      px(ctx, sx + 7, sy + 15, 14, 12, "#C83C14");
      px(ctx, sx + 8, sy + 18, 12, 9, "#F07822");
      px(ctx, sx + 10, sy + 21, 8, 6, "#FFD458");
      if (flick > 0.82) px(ctx, sx + 12, sy + 17, 4, 4, "#FFF4A8");
      // Stove grate bars
      px(ctx, sx + 11, sy + 15, 1, 12, "#241A18");
      px(ctx, sx + 16, sy + 15, 1, 12, "#241A18");

      // Warm hearth light pool spilling onto floorboards & left wall
      ctx.save();
      var gStove = ctx.createRadialGradient(sx + 16, sy + 28, 4, sx + 22, sy + 36, 78);
      gStove.addColorStop(0, "rgba(255, 148, 52, " + (0.28 * flick).toFixed(3) + ")");
      gStove.addColorStop(0.55, "rgba(255, 120, 40, " + (0.12 * flick).toFixed(3) + ")");
      gStove.addColorStop(1, "rgba(255, 110, 30, 0)");
      ctx.fillStyle = gStove;
      ctx.fillRect(0, 0, VW, VH);
      ctx.restore();
    }

    // 6. Hanging Brass Oil Lantern (dec_lantern) — warm golden glow from ceiling rafter
    if (has("dec_lantern")) {
      var lx = 144, ly = 16;
      px(ctx, lx, 0, 1, ly, "#261C18"); // chain
      px(ctx, lx - 4, ly, 9, 2, "#B6842C"); // cap
      px(ctx, lx - 3, ly + 2, 7, 8, "#4A341C"); // frame
      px(ctx, lx - 2, ly + 3, 5, 6, "#FFE28A"); // glowing glass
      px(ctx, lx - 1, ly + 4, 3, 4, "#FFFCE0"); // bright flame core
      px(ctx, lx - 4, ly + 10, 9, 2, "#9A6C22"); // brass base

      var lFlick = 0.88 + Math.sin(time * 5.2) * 0.08 + Math.cos(time * 9.7) * 0.04;
      ctx.save();
      var gLan = ctx.createRadialGradient(lx, ly + 6, 3, lx, ly + 20, 96);
      gLan.addColorStop(0, "rgba(255, 224, 120, " + (0.26 * lFlick).toFixed(3) + ")");
      gLan.addColorStop(0.5, "rgba(255, 186, 86, " + (0.11 * lFlick).toFixed(3) + ")");
      gLan.addColorStop(1, "rgba(255, 170, 70, 0)");
      ctx.fillStyle = gLan;
      ctx.fillRect(0, 0, VW, VH);
      ctx.restore();
    }
  };

  // =========================================================================
  // ROUNDED WOVEN WICKER TOY BASKET & 8 RECOGNIZABLE PIXEL TOYS
  // =========================================================================
  ShackPixelEngine.prototype._drawToyBasket = function (ctx, ownedToys) {
    var bx = 206, by = 115; // rounded wicker basket on right floor

    // Soft contact shadow under basket
    ctx.fillStyle = "rgba(20, 12, 8, 0.34)";
    ctx.fillRect(bx + 2, by + 20, 48, 5);
    ctx.fillRect(bx + 6, by + 24, 40, 2);

    // Back rim & dark interior oval cavity
    for (var dy = -5; dy <= 5; dy++) {
      var hw = Math.floor(25 * Math.sqrt(Math.max(0, 1 - (dy * dy) / 25)));
      px(ctx, bx + 26 - hw, by + 3 + dy, hw * 2, 1, dy < 0 ? "#7E5632" : "#261812");
    }

    // Draw unlocked toys tucked inside & peeking over the basket rim!
    var has = function (id) { return ownedToys && ownedToys.indexOf(id) !== -1; };

    // 1. Blue Frisbee (tilted disc peeking up back-left)
    if (has("toy_frisbee")) {
      px(ctx, bx + 5, by - 6, 13, 8, "#2266A8");
      px(ctx, bx + 6, by - 5, 11, 6, "#4AA4E8");
      px(ctx, bx + 8, by - 4, 7, 3, "#D8F0FF");
      px(ctx, bx + 9, by - 3, 5, 2, "#4AA4E8");
    }
    // 2. Green Bass Plush (tail & plump body peeking center-left)
    if (has("toy_bass")) {
      px(ctx, bx + 13, by - 7, 11, 7, "#2E6A38");
      px(ctx, bx + 14, by - 6, 9, 4, "#4C9C52");
      px(ctx, bx + 15, by - 2, 7, 2, "#C8E0A8");
      px(ctx, bx + 22, by - 5, 1, 1, "#181418"); // eye
      px(ctx, bx + 10, by - 6, 3, 5, "#3E8446"); // tail fin
    }
    // 3. Lake Duck Plush (classic yellow duck with orange bill, back-right)
    if (has("toy_duck")) {
      px(ctx, bx + 31, by - 8, 9, 8, "#D4A222");
      px(ctx, bx + 32, by - 7, 7, 6, "#F8D848");
      px(ctx, bx + 34, by - 10, 5, 4, "#F8D848"); // head
      px(ctx, bx + 39, by - 8, 3, 2, "#E86C24");  // orange bill
      px(ctx, bx + 37, by - 9, 1, 1, "#181418");  // eye
    }
    // 4. Rainbow Trout Plush (teal & pink stripe peeking right)
    if (has("toy_trout")) {
      px(ctx, bx + 23, by - 4, 11, 6, "#36787C");
      px(ctx, bx + 24, by - 3, 9, 2, "#5CB0B4");
      px(ctx, bx + 24, by - 1, 9, 1, "#E88AA0"); // pink lateral stripe
      px(ctx, bx + 25, by - 3, 1, 1, "#18282C");
      px(ctx, bx + 28, by - 3, 1, 1, "#18282C");
    }
    // 5. Beaver Plush (cute brown plush peeking center)
    if (has("toy_beaver")) {
      px(ctx, bx + 18, by - 3, 9, 7, "#6C4226");
      px(ctx, bx + 19, by - 2, 7, 5, "#8E5A36");
      px(ctx, bx + 19, by - 4, 2, 2, "#6C4226"); // ears
      px(ctx, bx + 24, by - 4, 2, 2, "#6C4226");
      px(ctx, bx + 21, by - 1, 1, 1, "#181418");
      px(ctx, bx + 24, by - 1, 1, 1, "#181418");
      px(ctx, bx + 22, by + 1, 2, 2, "#F6EFE0"); // cute buck teeth
    }

    // Rounded woven wicker basket front body (tapered rounded bowl!)
    for (var wy = 0; wy < 19; wy++) {
      var prog = wy / 18;
      var halfW = Math.round(26 - prog * prog * 6.5);
      var x0 = bx + 26 - halfW;
      var w = halfW * 2;
      // Base wicker tone (warm honey-straw left, shaded umber right)
      px(ctx, x0, by + 4 + wy, w, 1, "#8A5E34");
      px(ctx, x0 + 1, by + 4 + wy, Math.max(1, Math.floor(w * 0.65)), 1, "#B27E46");
      // Woven wicker cross-hatch texture
      for (var wx2 = x0 + 1; wx2 < x0 + w - 1; wx2++) {
        var weave = ((wx2 + (wy >> 1) * 3) % 6);
        if ((wy % 3) === 0) {
          px(ctx, wx2, by + 4 + wy, 1, 1, "#5C3A1E");
        } else if (weave < 2) {
          px(ctx, wx2, by + 4 + wy, 1, 1, wx2 < bx + 34 ? "#D4A262" : "#9E6E3C");
        } else if (weave === 4) {
          px(ctx, wx2, by + 4 + wy, 1, 1, "#6C4624");
        }
      }
      // Crisp sel-out basket edge
      px(ctx, x0, by + 4 + wy, 1, 1, "#3A2212");
      px(ctx, x0 + w - 1, by + 4 + wy, 1, 1, "#3A2212");
    }
    // Braided rolled top rim across front of basket
    px(ctx, bx, by + 3, 52, 3, "#B8844A");
    px(ctx, bx + 1, by + 3, 46, 1, "#E0B472");
    px(ctx, bx, by + 6, 52, 1, "#4E3018");
    for (var rx = bx + 2; rx < bx + 50; rx += 4) {
      px(ctx, rx, by + 4, 2, 2, "#8A5C30");
    }

    // Toys resting on the floor right beside the basket (unmistakable shapes!)
    // 6. Neon Softball (crisp round ball front-left of basket)
    if (has("toy_softball")) {
      var sbx = bx - 10, sby = by + 16;
      px(ctx, sbx + 2, sby,     4, 8, "#7E8C14");
      px(ctx, sbx + 1, sby + 1, 6, 6, "#B4C820");
      px(ctx, sbx,     sby + 2, 8, 4, "#96AA1A");
      px(ctx, sbx + 2, sby + 1, 4, 5, "#E0F442");
      px(ctx, sbx + 2, sby + 1, 2, 2, "#F8FF92");
      px(ctx, sbx + 2, sby + 3, 1, 3, "#C8322C"); // red softball stitch
      px(ctx, sbx + 5, sby + 2, 1, 3, "#C8322C");
    }
    // 7. Braided Tug Rope (draping over front rim / floor)
    if (has("toy_rope")) {
      px(ctx, bx + 38, by + 17, 16, 4, "#B83434");
      px(ctx, bx + 40, by + 17, 3, 3, "#F0E2C4");
      px(ctx, bx + 46, by + 17, 3, 3, "#F0E2C4");
      px(ctx, bx + 36, by + 16, 4, 5, "#E8D8B8"); // knot left
      px(ctx, bx + 53, by + 16, 4, 5, "#E8D8B8"); // knot right
    }
    // 8. Golden Tennis Ball (crisp round gleaming ball in front of basket)
    if (has("toy_goldball")) {
      var gbx = bx + 10, gby = by + 19;
      px(ctx, gbx + 2, gby,     4, 8, "#8A6010");
      px(ctx, gbx + 1, gby + 1, 6, 6, "#D6A224");
      px(ctx, gbx,     gby + 2, 8, 4, "#B88418");
      px(ctx, gbx + 2, gby + 1, 4, 5, "#F6CA44");
      px(ctx, gbx + 2, gby + 1, 2, 2, "#FFF4A4");
      px(ctx, gbx + 2, gby + 4, 4, 1, "#FFFDF2"); // white curved seam
      px(ctx, gbx + 6, gby,     1, 1, "#FFFFFF"); // glint sparkle
    }
  };

  // =========================================================================
  // FLOATING PIXEL HEARTS (tap-to-pet feedback)
  // =========================================================================
  ShackPixelEngine.prototype._drawHearts = function (ctx, dt) {
    var heartShape = [
      ".11.11.",
      "1221221",
      "1232221",
      ".12221.",
      "..121..",
      "...1..."
    ];
    for (var i = this.hearts.length - 1; i >= 0; i--) {
      var h = this.hearts[i];
      h.life += dt;
      if (h.life >= h.maxLife) { this.hearts.splice(i, 1); continue; }
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.vy *= 0.985;
      var alpha = 1 - Math.pow(h.life / h.maxLife, 2);
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      var hx = Math.round(h.x), hy = Math.round(h.y);
      for (var r = 0; r < heartShape.length; r++) {
        for (var c = 0; c < heartShape[r].length; c++) {
          var ch = heartShape[r][c];
          if (ch === ".") continue;
          px(ctx, hx + c, hy + r, 1, 1, ch === "1" ? "#8E1A4E" : (ch === "2" ? "#FF4DA6" : "#FFC2E2"));
        }
      }
      ctx.restore();
    }
  };

  // =========================================================================
  // MAIN RENDER LOOP (only called while Shack modal is open)
  // =========================================================================
  ShackPixelEngine.prototype.render = function (save, time, petAnim, dt) {
    var ctx = this.vctx;
    var stepDt = Math.min(0.05, dt || 0.016);
    var safeSave = save || {};
    var outfitId = safeSave.equippedOutfit || "fit_collar";
    if (petAnim > 0.1 && this.lastPetAnim <= 0.1) this.spawnHearts();
    this.lastPetAnim = petAnim || 0;
    var happy = petAnim > 0.05;

    // Natural blink timer
    this.blinkTimer -= stepDt;
    if (this.blinkTimer <= 0) {
      if (this.isBlinking) {
        this.isBlinking = false;
        this.blinkTimer = 2.6 + Math.random() * 3.0;
      } else {
        this.isBlinking = true;
        this.blinkTimer = 0.13;
      }
    }

    // 1. Pre-baked cozy timber cabin backdrop
    ctx.drawImage(this.cabinBg, 0, 0);

    // 2. Dynamic twilight window with horizontal water reflections
    this._drawWindow(ctx, time);

    // 3. Owned fishing rods in rod rack
    this._drawRods(ctx, safeSave.ownedTackle);

    // 4. Owned cabin decor (rug, trophy, stove, lantern, chart, photo)
    this._drawDecor(ctx, safeSave.ownedDecor, time);

    // 5. Rounded woven wicker toy basket & owned toys
    this._drawToyBasket(ctx, safeSave.ownedToys);

    // 6. Soft warm-dark contact shadow under Charlotte (NO harsh checkerboard!)
    var dogX = 86;
    var dogY = 58;
    var breath = Math.round(Math.sin(time * 2.4) * 0.55); // subtle 1px breathing bob
    var petBounce = happy ? Math.round(Math.abs(Math.sin(time * 13.0)) * 2.5) : 0;

    ctx.save();
    ctx.fillStyle = "rgba(20, 12, 8, 0.22)";
    ctx.beginPath();
    ctx.ellipse(dogX + 54, dogY + 86, 33, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(18, 10, 8, 0.30)";
    ctx.beginPath();
    ctx.ellipse(dogX + 55, dogY + 86, 23, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 7. Charlotte Sprite (~88px tall = ~55% of 162px cabin height!)
    var wagPhase = Math.sin(time * (happy ? 13.5 : 3.2));
    var wagStep = happy
      ? (wagPhase > 0.35 ? 3 : (wagPhase < -0.35 ? -3 : 0))
      : (wagPhase > 0.45 ? 2 : (wagPhase < -0.45 ? -2 : 0));

    var sprite = this._getCharlotteSprite(outfitId, happy, !happy && this.isBlinking, wagStep);
    ctx.drawImage(sprite, dogX, dogY + breath - petBounce);

    // Subtle warm ambient lantern/stove kiss on Charlotte if lights are owned
    if (safeSave.ownedDecor && (safeSave.ownedDecor.indexOf("dec_lantern") !== -1 || safeSave.ownedDecor.indexOf("dec_stove") !== -1)) {
      ctx.save();
      var gWarm = ctx.createRadialGradient(dogX + 58, dogY + 42, 6, dogX + 58, dogY + 50, 56);
      gWarm.addColorStop(0, "rgba(255, 206, 120, 0.08)");
      gWarm.addColorStop(1, "rgba(255, 190, 90, 0)");
      ctx.fillStyle = gWarm;
      ctx.fillRect(dogX, dogY, DOG_W, DOG_H);
      ctx.restore();
    }

    // 8. Floating pixel hearts on pet
    this._drawHearts(ctx, stepDt);

    // 9. Crisp 2x integer scale to output canvas (576x324)
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.drawImage(this.vcan, 0, 0, VW, VH, 0, 0, this.canvas.width, this.canvas.height);
  };

  // Hit-test pointer coordinates against Charlotte's sprite silhouette + modest padding
  ShackPixelEngine.prototype.hitTestCharlotte = function (clientX, clientY) {
    if (!this.canvas) return false;
    var rect = this.canvas.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return false;
    var vx = ((clientX - rect.left) / rect.width) * VW;
    var vy = ((clientY - rect.top) / rect.height) * VH;

    var lx = Math.round(vx - 86);
    var ly = Math.round(vy - 58);
    var pad = 6;
    if (lx < -pad || lx >= DOG_W + pad || ly < -pad || ly >= DOG_H + pad) {
      return false;
    }

    if (!this._hitMask) {
      var baseSprite = this._getCharlotteSprite("fit_collar", false, false, 0);
      var sctx = baseSprite.getContext("2d");
      var img = sctx.getImageData(0, 0, DOG_W, DOG_H).data;
      var mask = new Uint8Array(DOG_W * DOG_H);
      for (var p = 0; p < DOG_W * DOG_H; p++) {
        if (img[p * 4 + 3] > 20) mask[p] = 1;
      }
      this._hitMask = mask;
    }

    var x0 = Math.max(0, lx - pad);
    var x1 = Math.min(DOG_W - 1, lx + pad);
    var y0 = Math.max(0, ly - pad);
    var y1 = Math.min(DOG_H - 1, ly + pad);
    var r2 = pad * pad;
    for (var yy = y0; yy <= y1; yy++) {
      var dy = yy - ly;
      var row = yy * DOG_W;
      for (var xx = x0; xx <= x1; xx++) {
        var dx = xx - lx;
        if (dx * dx + dy * dy <= r2 && this._hitMask[row + xx]) {
          return true;
        }
      }
    }
    return false;
  };

  global.ShackPixelEngine = ShackPixelEngine;
  global.Shack3DEngine = ShackPixelEngine;
})(window);
