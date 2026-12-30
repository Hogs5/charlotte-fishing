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
    var p0 = [38, 72];
    var p1 = [24, 74 - wag * 0.45];
    var p2 = [14, 62 - wag * 1.15];
    var p3 = [17 + wag * 0.55, 42 - wag * 1.35];
    var steps = 36, i, t, pt, r;

    // 1. Cream feathery plume body (underside & bulk)
    for (i = 0; i <= steps; i++) {
      t = i / steps;
      pt = bezier(p0, p1, p2, p3, t);
      r = 5.4 * (1.0 - 0.55 * t) + 1.2 * Math.sin(t * Math.PI);
      gEllipse(g, pt[0] - 1.2, pt[1] + 1.5, r, r * 0.92, t < 0.25 ? "crm_1" : "crm_2");
    }
    for (i = 0; i <= steps; i++) {
      t = i / steps;
      pt = bezier(p0, p1, p2, p3, t);
      r = 4.2 * (1.0 - 0.55 * t) + 0.9 * Math.sin(t * Math.PI);
      gEllipse(g, pt[0] - 2.0, pt[1] + 2.0, r, r * 0.85, "crm_3");
    }
    // Soft feathery hanging fur wisps along the outer/lower sweep
    var tufts = [0.28, 0.44, 0.60, 0.76, 0.88];
    for (i = 0; i < tufts.length; i++) {
      pt = bezier(p0, p1, p2, p3, tufts[i]);
      gThickLine(g, pt[0] - 2.5, pt[1] + 2.5, pt[0] - 5.5, pt[1] + 5.0, 1.5, 0.6, "crm_2");
      gPx(g, pt[0] - 5, pt[1] + 5, "crm_3");
    }
    // 2. Continuous sweeping sable & black top ridge
    for (i = 0; i <= steps - 5; i++) {
      t = i / steps;
      pt = bezier(p0, p1, p2, p3, t);
      r = 3.2 * (1.0 - 0.55 * t);
      var col = t < 0.55 ? "sad_1" : (t < 0.78 ? "sad_2" : "sad_3");
      gEllipse(g, pt[0] + 1.6, pt[1] - 1.2, r, r * 0.85, col);
    }
    for (i = 0; i < Math.floor(steps * 0.55); i++) {
      t = i / steps;
      pt = bezier(p0, p1, p2, p3, t);
      r = 2.0 * (1.0 - 0.4 * t);
      gEllipse(g, pt[0] + 2.0, pt[1] - 1.5, r, r * 0.75, "sad_0");
    }
    // Feathery cream tip wisp
    var tip = bezier(p0, p1, p2, p3, 1.0);
    gThickLine(g, tip[0], tip[1], tip[0] + 2.5, tip[1] - 3.5, 1.8, 0.6, "crm_3");
  }

  // Paint a body-fitted outfit directly onto Charlotte's torso silhouette
  // Uses a mask of her actual torso & back contour so garments follow every curve
  function paintFittedTorsoOutfit(g, outfitId, torsoMask) {
    // Expand torso mask by 1px upward/back/front for natural garment drape
    // and clip vertically to the coat/vest/sweater/hoodie hemline curve
    var x, y;
    var hemYAt = function (pxX) {
      // Smooth curved hemline rising gently over the tucked haunch & dipping at chest
      var t = Math.max(0, Math.min(1, (pxX - 30) / 42));
      if (outfitId === "fit_lifevest" || outfitId === "fit_camo") {
        // Vest sits slightly higher on flank
        return 69 + Math.sin(t * Math.PI) * 3.5 - (1 - t) * 4.0;
      }
      // Raincoat, sweater, hoodie drape comfortably over the back and flank
      return 73 + Math.sin(t * Math.PI) * 3.2 - (1 - t) * 3.0;
    };
    var topYAt = function (pxX) {
      // Neckline follows shoulder/collar slope
      if (pxX > 66) return 44 + (pxX - 66) * 0.45;
      if (pxX > 52) return 42 + (pxX - 52) * 0.14;
      return 41;
    };

    // Build garment mask from torsoMask (with +1px fabric thickness on top/back)
    var cloth = new Array(DOG_H);
    for (y = 0; y < DOG_H; y++) cloth[y] = new Array(DOG_W);

    for (y = 40; y <= 77; y++) {
      for (x = 28; x <= 74; x++) {
        var inBody = torsoMask[y][x] ||
          (y + 1 < DOG_H && torsoMask[y + 1][x]) ||
          (x + 1 < DOG_W && torsoMask[y][x + 1]) ||
          (x - 1 >= 0 && torsoMask[y][x - 1]);
        if (!inBody) continue;
        // Exclude lower hind leg/paw and lower front legs below the garment hem
        var hy = hemYAt(x);
        var ty = topYAt(x);
        if (y < ty || y > hy) continue;
        // Exclude far tail area
        if (x < 30 && y > 56) continue;
        cloth[y][x] = true;
      }
    }

    // Paint garment shading, folds, hems, and details
    for (y = 40; y <= 77; y++) {
      for (x = 28; x <= 74; x++) {
        if (!cloth[y][x]) continue;
        var hy = hemYAt(x);
        var ty = topYAt(x);
        var relY = (y - ty) / Math.max(1, hy - ty);
        var isHem = (hy - y) <= 2.1;
        var isTopEdge = !cloth[y - 1] || !cloth[y - 1][x];
        // Shading factor: sunlit along upper back/chest, shaded underneath/rear
        var light = 1.0 - relY * 0.72 + (x - 48) * 0.012;

        if (outfitId === "fit_rain") {
          var rc = light > 0.78 ? "rn_3" : (light > 0.44 ? "rn_2" : (light > 0.22 ? "rn_1" : "rn_0"));
          if (isHem) rc = "rn_0";
          else if (isTopEdge) rc = "rn_3";
          // Subtle diagonal raincoat fold crease
          if (Math.abs((y - 54) - (x - 46) * 0.45) < 1.0 && x > 36 && x < 58) rc = "rn_1";
          // Side slicker snap strip
          if (x >= 56 && x <= 57 && y >= 47 && y <= hy - 2) {
            rc = ((y % 5) === 0) ? "rn_0" : "rn_1";
          }
          g[y][x] = rc;
        } else if (outfitId === "fit_lifevest") {
          var vc = light > 0.76 ? "lv_3" : (light > 0.42 ? "lv_2" : (light > 0.20 ? "lv_1" : "lv_0"));
          if (isHem) vc = "lv_0";
          // Horizontal black webbing straps + buckle (NO white cross!)
          var onStrap1 = (y >= 54 && y <= 56 && x >= 35 && x <= 71);
          var onStrap2 = (y >= 63 && y <= 65 && x >= 34 && x <= 70);
          // Shoulder webbing trim along top-front edge
          var onShoulder = (x >= 53 && x <= 56 && y >= 44 && y <= 55);
          // Reflective silver safety patch on upper flank
          var onReflect = (y >= 49 && y <= 51 && x >= 41 && x <= 49);
          if (onStrap1 || onStrap2 || onShoulder) {
            vc = (y === 54 || y === 63) ? "str_1" : "str_0";
            // Metallic buckle on front-side of straps
            if (x >= 54 && x <= 57 && (onStrap1 || onStrap2)) {
              vc = (x === 55 || x === 56) ? "ref_0" : "str_0";
            }
          } else if (onReflect) {
            vc = (y === 49) ? "ref_1" : "ref_0";
          }
          g[y][x] = vc;
        } else if (outfitId === "fit_sweater") {
          // Cream fisherman cable-knit sweater
          var sc = light > 0.76 ? "sw_3" : (light > 0.42 ? "sw_2" : (light > 0.20 ? "sw_1" : "sw_0"));
          // Vertical cable-knit ribs
          var rib = ((x + Math.floor(y * 0.2)) % 5);
          if (rib === 0) sc = (light > 0.45) ? "sw_1" : "sw_0";
          else if (rib === 2 && ((y % 4) < 2)) sc = "sw_3";
          // Ribbed hem cuff
          if (isHem) sc = (x % 2 === 0) ? "sw_0" : "sw_1";
          g[y][x] = sc;
        } else if (outfitId === "fit_camo") {
          // Organic camo patches (no rectangular blocks)
          var h1 = Math.sin(x * 0.27 + y * 0.19) + Math.cos(x * 0.15 - y * 0.29);
          var cc = h1 > 0.65 ? "cm_3" : (h1 > 0.05 ? "cm_2" : (h1 > -0.65 ? "cm_1" : "cm_0"));
          if (light < 0.24 && cc === "cm_2") cc = "cm_1";
          if (isHem) cc = "cm_0";
          // Buttoned side tackle pocket
          if (x >= 44 && x <= 53 && y >= 57 && y <= 63) {
            if (y === 57 || y === 63 || x === 44 || x === 53) cc = "cm_0";
            else if (y === 59) cc = "cm_0";
            else if (x === 48 && y === 58) cc = "tag_1";
            else cc = "cm_1";
          }
          g[y][x] = cc;
        } else if (outfitId === "fit_hoodie") {
          var hc = light > 0.78 ? "hd_3" : (light > 0.44 ? "hd_2" : (light > 0.20 ? "hd_1" : "hd_0"));
          // Soft fabric fold
          if (Math.abs((y - 56) - (x - 45) * 0.4) < 1.0 && x > 36 && x < 56) hc = "hd_1";
          // Kangaroo pocket seam on front-lower flank
          if (x >= 48 && x <= 58 && y >= 62 && y <= 69) {
            if (x === 48 || y === 62) hc = "hd_0";
          }
          // Ribbed lower hem
          if (isHem) hc = (x % 2 === 0) ? "hd_0" : "hd_1";
          g[y][x] = hc;
        }
      }
    }

    // Extra 3D sculpted collar/hood details that sit along the neckline
    if (outfitId === "fit_rain") {
      // Folded yellow slicker collar behind neck
      gThickLine(g, 50, 44, 62, 42, 3.2, 2.4, "rn_2");
      gThickLine(g, 51, 43, 61, 41, 1.8, 1.4, "rn_3");
    } else if (outfitId === "fit_sweater") {
      // Chunky ribbed turtleneck collar
      for (var i = 0; i <= 14; i++) {
        var t = i / 14;
        var nx = 52 + t * 18;
        var ny = 41.5 + Math.sin(t * Math.PI) * 3.6;
        gEllipse(g, nx, ny, 2.6, 2.2, (i % 2 === 0) ? "sw_2" : "sw_1");
        gPx(g, nx, ny - 1.5, "sw_3");
      }
    } else if (outfitId === "fit_hoodie") {
      // Bunched crimson hood resting behind Charlotte's neck/shoulders
      gEllipse(g, 50, 43, 7.2, 5.2, "hd_1");
      gEllipse(g, 50, 41.5, 5.8, 3.6, "hd_2");
      gEllipse(g, 49, 40, 3.4, 1.8, "hd_3");
      gThickLine(g, 46, 45, 55, 46, 1.4, 1.2, "hd_0");
      // Twin cream hoodie drawstrings hanging down the front chest
      gThickLine(g, 66, 45, 67, 56, 0.9, 0.8, "crm_3");
      gThickLine(g, 70, 45, 71, 55, 0.9, 0.8, "crm_3");
      gPx(g, 67, 57, "crm_1");
      gPx(g, 71, 56, "crm_1");
    }
  }

  function buildCharlotteGrid(outfitId, happy, blink, wag) {
    var g = makeGrid();

    // 1. Feathery Plume Tail
    drawTail(g, wag);

    // 2. Seated Torso & Defined Hind Haunch
    gEllipse(g, 46, 68, 17.5, 15.8, "tan_1");
    gEllipse(g, 47, 66, 15.8, 14.2, "tan_2");
    gThickLine(g, 40, 56, 59, 44, 10.2, 9.4, "tan_2");
    gThickLine(g, 44, 54, 61, 43, 7.6, 7.8, "tan_3");

    // Capture torso silhouette mask before saddle/legs for fitted outfits
    var torsoMask = new Array(DOG_H);
    for (var ty = 0; ty < DOG_H; ty++) {
      torsoMask[ty] = new Array(DOG_W);
      for (var tx = 0; tx < DOG_W; tx++) {
        if (tx >= 28 && tx <= 74 && ty >= 40 && ty <= 78 && g[ty][tx]) {
          torsoMask[ty][tx] = true;
        }
      }
    }

    // Black-and-sable saddle sweeping smoothly along back & shoulder
    gThickLine(g, 38, 60, 55, 46, 10.4, 7.6, "sad_2");
    gThickLine(g, 37, 58, 54, 45, 9.0, 6.4, "sad_1");
    gThickLine(g, 39, 57, 52, 46, 6.4, 4.4, "sad_0");
    for (var i = 0; i < 9; i++) {
      var st = i / 8.0;
      var sx = 34 + st * 22;
      var sy = 68 - st * 13 + Math.sin(st * Math.PI) * 2.5;
      gEllipse(g, sx, sy, 2.5, 1.8, "sad_3");
      gPx(g, sx - 1, sy + 2, "tan_1");
    }

    // Defined tucked hind thigh + hock + hind paw resting on ground
    gEllipse(g, 42, 74, 11.2, 8.2, "tan_1");
    gEllipse(g, 43, 72, 9.2, 6.8, "tan_2");
    gEllipse(g, 45, 70, 6.0, 4.2, "tan_3");
    gThickLine(g, 36, 70, 45, 77, 1.2, 1.2, "tan_0");
    gThickLine(g, 40, 81, 50, 83, 3.4, 3.0, "tan_2");
    gEllipse(g, 52, 83, 4.5, 2.9, "crm_1");
    gEllipse(g, 53, 82.4, 3.5, 2.1, "crm_2");
    gPx(g, 54, 84, "out_taupe");

    // 3. Short, Thick Neck flowing seamlessly into Shoulders & Curved Cream Chest Ruff
    gThickLine(g, 58, 45, 62, 33, 10.6, 9.2, "tan_2");
    gThickLine(g, 56, 43, 60, 32, 7.6, 7.2, "tan_3");
    gEllipse(g, 64, 54, 10.5, 13.0, "crm_1");
    gEllipse(g, 66, 52, 8.8, 11.0, "crm_2");
    gEllipse(g, 68, 50, 5.6, 7.8, "crm_3");
    var ruffs = [[74, 48], [74, 53], [73, 58]];
    for (i = 0; i < ruffs.length; i++) {
      gPx(g, ruffs[i][0], ruffs[i][1], "crm_2");
      gPx(g, ruffs[i][0] - 1, ruffs[i][1] + 1, "crm_1");
    }
    // Add chest curve to torsoMask so vests/coats wrap around her chest naturally
    for (ty = 44; ty <= 68; ty++) {
      for (tx = 56; tx <= 74; tx++) {
        if (g[ty][tx]) torsoMask[ty][tx] = true;
      }
    }

    // 4. Tapered Athletic Front Legs (far leg offset & warmly shaded, near leg bright)
    gThickLine(g, 69, 60, 72, 83, 4.0, 2.7, "crm_0");
    gThickLine(g, 70, 61, 73, 82, 2.5, 1.7, "crm_1");
    gEllipse(g, 74, 84, 4.3, 2.7, "crm_0");
    gEllipse(g, 74.5, 83.2, 3.2, 1.9, "crm_1");
    gPx(g, 75, 85, "out_taupe");

    // Near front leg
    gThickLine(g, 59, 59, 61, 84, 4.8, 3.0, "crm_1");
    gThickLine(g, 60, 60, 62, 83, 3.5, 2.1, "crm_2");
    gThickLine(g, 61, 61, 62.5, 81, 1.8, 1.1, "crm_3");
    gThickLine(g, 56, 53, 59, 61, 4.6, 3.0, "tan_2");
    gThickLine(g, 57, 54, 59.5, 59, 3.0, 2.0, "tan_3");
    gEllipse(g, 60, 62, 3.2, 2.6, "crm_1");
    // Near rounded paw with cute toe divisions
    gEllipse(g, 63, 85, 4.8, 2.9, "crm_1");
    gEllipse(g, 63.5, 84.2, 3.8, 2.1, "crm_2");
    gEllipse(g, 64.5, 83.6, 2.1, 1.1, "crm_3");
    gPx(g, 63, 86, "out_taupe");
    gPx(g, 66, 86, "out_taupe");

    // 4b. Silhouette-Fitted Body Outfits (painted right onto torso & upper shoulder)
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

    // 5. Glowing Pink Collar & Gold Heart Tag (hugs neck snugly; covered only by sweater turtleneck)
    if (outfitId !== "fit_sweater") {
      for (i = 0; i <= 13; i++) {
        var ct = i / 13.0;
        var cx = 54 + ct * 15.8;
        var cy = 40.5 + Math.sin(ct * Math.PI) * 3.8;
        gEllipse(g, cx, cy, 1.85, 1.75, i < 4 ? "pnk_1" : "pnk_2");
        if (i >= 4 && i <= 10) gPx(g, cx, cy - 1, "pnk_3");
        gPx(g, cx, cy + 1.8, "pnk_0");
      }
      gPx(g, 67, 44, "tag_0");
      gEllipse(g, 67, 46.5, 2.0, 2.1, "tag_0");
      gEllipse(g, 67, 46.0, 1.4, 1.5, "tag_1");
      gPx(g, 66.5, 45.2, "tag_2");
    }

    // 5b. Plaid Bandana (draped triangular neckerchief over chest ruff)
    if (outfitId === "fit_plaid") {
      for (var by = 43; by <= 61; by++) {
        var prog = (by - 43) / 18.0;
        var bx0 = Math.round(57 + prog * 8.5);
        var bx1 = Math.round(73 - prog * 5.0);
        for (var bx = bx0; bx <= bx1; bx++) {
          var isNavy = ((bx % 5) === 0) || ((by % 5) === 0);
          var isGold = ((bx % 5) === 2 && (by % 5) === 2);
          var pc = isGold ? "pl_3" : (isNavy ? "pl_2" : (prog > 0.68 || bx === bx0 ? "pl_0" : "pl_1"));
          gPx(g, bx, by, pc);
        }
      }
      // Subtle knot tuck on left neck
      gEllipse(g, 56, 43.5, 2.2, 1.8, "pl_0");
      gPx(g, 56, 43, "pl_1");
    }

    // 6. Connected Wedge-Shaped Head + Forehead Stop + Tapered Dark Charcoal Muzzle
    var hx = 64, hy = 26;

    // Far-side soft floppy ear peeking cleanly from upper-right skull
    gEllipse(g, hx + 8.5, hy - 5.5, 3.6, 4.2, "tan_1");
    gEllipse(g, hx + 9.5, hy - 3.5, 2.8, 3.4, "tan_0");
    gEllipse(g, hx + 8.0, hy - 6.8, 2.4, 2.0, "tan_2");

    // Main golden-tan cranium
    gEllipse(g, hx, hy, 12.2, 10.6, "tan_1");
    gEllipse(g, hx - 0.5, hy - 1.0, 11.0, 9.4, "tan_2");
    gEllipse(g, hx - 1.5, hy - 4.0, 8.2, 5.2, "tan_3");
    gEllipse(g, hx - 2.0, hy - 6.6, 5.0, 2.5, "tan_4");

    // Fluffy cream cheek & jaw ruff
    gEllipse(g, hx - 0.5, hy + 5.6, 9.2, 4.6, "crm_1");
    gEllipse(g, hx + 1.0, hy + 4.8, 7.6, 3.6, "crm_2");
    gEllipse(g, hx + 2.5, hy + 4.2, 4.5, 2.0, "crm_3");

    // Forehead stop & tapered charcoal shepherd muzzle
    gEllipse(g, hx + 8.5, hy + 1.8, 5.4, 4.6, "tan_2");
    gEllipse(g, hx + 9.5, hy + 2.2, 4.8, 4.0, "tan_1");
    gThickLine(g, hx + 10.0, hy + 2.2, hx + 17.5, hy + 3.8, 4.8, 3.0, "muz_1");
    gThickLine(g, hx + 9.8,  hy + 0.8, hx + 16.5, hy + 2.2, 3.0, 1.7, "muz_2");
    gThickLine(g, hx + 8.5,  hy + 6.5, hx + 14.5, hy + 6.8, 1.6, 1.0, "crm_1");
    for (var mxb = hx + 10; mxb < hx + 16; mxb++) {
      gPx(g, mxb, hy + 0.6 + (mxb - (hx + 10)) * 0.22, "muz_3");
    }
    // Wet black nose tip with shine
    gEllipse(g, hx + 18.5, hy + 3.0, 2.6, 2.2, "muz_0");
    gPx(g, hx + 17.5, hy + 1.8, "muz_3");
    gPx(g, hx + 18.5, hy + 1.6, "eye_2");

    // Mouth / smile & shaped happy tongue
    if (happy) {
      gThickLine(g, hx + 10, hy + 5.8, hx + 16.5, hy + 5.8, 1.5, 1.0, "muz_0");
      gThickLine(g, hx + 12.5, hy + 6.8, hx + 15.0, hy + 10.6, 2.4, 1.9, "tng_0");
      gThickLine(g, hx + 12.5, hy + 6.8, hx + 14.8, hy + 10.0, 1.8, 1.4, "tng_1");
      gPx(g, hx + 12.5, hy + 7.5, "tng_2");
      gPx(g, hx + 13.5, hy + 8.5, "tng_2");
      gPx(g, hx + 13.8, hy + 7.8, "tng_0");
    } else {
      for (var mx = hx + 10; mx < hx + 17; mx++) {
        gPx(g, mx, hy + 6.0 - (mx === hx + 10 ? 0.5 : 0), "muz_0");
      }
      gPx(g, hx + 9, hy + 5.0, "muz_0");
    }

    // Expressive, friendly warm-amber eye with crisp catchlight
    var ex = hx + 5, ey = hy - 1;
    if (happy) {
      var arc = [[-3, 1], [-2, 0], [-1, -1], [0, -1], [1, 0], [2, 1]];
      for (i = 0; i < arc.length; i++) {
        gPx(g, ex + arc[i][0], ey + arc[i][1], "eye_0");
        gPx(g, ex + arc[i][0], ey + arc[i][1] + 1, "eye_0");
      }
    } else if (blink) {
      for (var dx = -3; dx <= 2; dx++) gPx(g, ex + dx, ey + 1, "eye_0");
    } else {
      gEllipse(g, ex, ey, 2.8, 3.0, "eye_0");
      gPx(g, ex + 1, ey + 1, "eye_1");
      gPx(g, ex,     ey + 2, "eye_1");
      gPx(g, ex + 1, ey + 2, "eye_1");
      gPx(g, ex - 1, ey - 1, "eye_2");
      gPx(g, ex - 1, ey,     "eye_2");
      gPx(g, ex,     ey - 1, "eye_2");
    }
    // Cute soft eyebrow tuft
    gEllipse(g, ex - 1, ey - 5, 2.3, 1.1, "tan_4");
    gPx(g, ex, ey - 5, "crm_3");

    // Near-side WIDE, SOFT, SIDE-FOLDED FLOPPY EAR with clean fold crease
    for (i = 0; i < 12; i++) {
      var es = i / 11.0;
      var cxs = hx - 6.8 - Math.sin(es * Math.PI * 0.7) * 3.0;
      var cys = hy - 4.0 + es * 12.2;
      gEllipse(g, cxs + 1.6, cys + 0.5, 1.6, 1.5, "tan_0");
    }
    gEllipse(g, hx - 7.0, hy - 6.2, 5.0, 3.8, "tan_2");
    gEllipse(g, hx - 7.0, hy - 7.5, 3.8, 2.2, "tan_3");
    for (i = 0; i < 15; i++) {
      var ef = i / 14.0;
      var fx = hx - 9.2 - Math.sin(ef * Math.PI * 0.85) * 4.8;
      var fy = hy - 5.2 + ef * 14.8;
      var rad = 4.2 * (1.0 - ef * 0.40);
      var ecol = ef < 0.58 ? "tan_2" : (ef < 0.84 ? "tan_1" : "sad_2");
      gEllipse(g, fx, fy, rad, rad * 0.86, ecol);
      if (ef < 0.52) gPx(g, fx - rad * 0.35, fy - 1, "tan_3");
      gPx(g, fx + rad * 0.82, fy + 0.5, "tan_0");
    }

    // 7. Fitted Headwear (drawn cleanly onto skull crown above ears)
    if (outfitId === "fit_beanie") {
      // Forest-green ribbed knit beanie hugging skull crown + cream pom-pom
      gEllipse(g, hx - 0.5, hy - 10.5, 10.8, 6.2, "bn_1");
      gEllipse(g, hx - 1.2, hy - 11.8, 8.8, 4.4, "bn_2");
      gEllipse(g, hx - 2.0, hy - 13.0, 5.2, 2.2, "bn_3");
      // Vertical knit ribs
      for (var rx = hx - 8; rx <= hx + 7; rx += 3) {
        gThickLine(g, rx, hy - 14.5, rx + 0.6, hy - 8.5, 0.5, 0.5, "bn_0");
      }
      // Folded ribbed cuff hugging brow & ear bases
      for (i = 0; i <= 16; i++) {
        var bt = i / 16.0;
        var bnx = (hx - 10.5) + bt * 20.5;
        var bny = (hy - 7.8) + Math.sin(bt * Math.PI) * 1.6;
        gEllipse(g, bnx, bny, 1.4, 2.0, (i % 2 === 0) ? "bn_1" : "bn_0");
        gPx(g, bnx, bny - 1.3, "bn_2");
      }
      // Fluffy cream pom-pom on top
      gEllipse(g, hx - 1.5, hy - 17.5, 3.6, 3.3, "crm_1");
      gEllipse(g, hx - 2.0, hy - 18.0, 2.8, 2.5, "crm_2");
      gEllipse(g, hx - 2.6, hy - 18.8, 1.5, 1.3, "crm_3");
    } else if (outfitId === "fit_cap") {
      // Crisp white-and-navy Captain's Cap with visor & gold anchor badge
      // White crown
      gEllipse(g, hx - 0.5, hy - 12.2, 11.2, 4.2, "cp_2");
      gEllipse(g, hx - 1.0, hy - 13.2, 9.6, 3.0, "cp_3");
      // Navy band
      gThickLine(g, hx - 9.5, hy - 9.0, hx + 9.2, hy - 8.6, 2.3, 2.2, "cp_0");
      gThickLine(g, hx - 8.5, hy - 9.8, hx + 8.5, hy - 9.4, 1.0, 1.0, "cp_1");
      // Gold braid & anchor emblem on center-front
      gThickLine(g, hx - 7.5, hy - 7.6, hx + 8.5, hy - 7.3, 0.7, 0.7, "tag_1");
      gEllipse(g, hx + 2.5, hy - 10.6, 2.1, 2.0, "tag_1");
      gPx(g, hx + 2.5, hy - 11.2, "tag_2");
      gPx(g, hx + 2.5, hy - 9.8, "tag_0");
      // Curved glossy dark visor jutting out over brow
      gThickLine(g, hx + 3.0, hy - 7.2, hx + 16.5, hy - 5.2, 2.0, 1.2, "cp_0");
      gThickLine(g, hx + 5.0, hy - 7.6, hx + 14.5, hy - 6.0, 0.9, 0.7, "cp_1");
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

  global.ShackPixelEngine = ShackPixelEngine;
  global.Shack3DEngine = ShackPixelEngine;
})(window);
