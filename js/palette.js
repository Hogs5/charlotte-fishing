/* Exact 15-bit GBA RGB555 Palette & Crisp Integer Pixel Primitives (v5 Sweet Spot) */
(function (global) {
  "use strict";

  function hex555(h) {
    var clean = h.replace("#", "");
    var r = parseInt(clean.slice(0, 2), 16) & 0xF8;
    var g = parseInt(clean.slice(2, 4), 16) & 0xF8;
    var b = parseInt(clean.slice(4, 6), 16) & 0xF8;
    return "#" +
      r.toString(16).padStart(2, "0") +
      g.toString(16).padStart(2, "0") +
      b.toString(16).padStart(2, "0");
  }

  var PAL = {
    // Selective outlines
    out_umber: hex555("#382010"),
    out_taupe: hex555("#584838"),
    out_char:  hex555("#181820"),
    out_blue:  hex555("#103868"),
    out_pink:  hex555("#781048"),
    out_leaf:  hex555("#103028"),
    out_wood:  hex555("#281810"),
    out_water: hex555("#082038"),
    out_red:   hex555("#581018"),
    out_gold:  hex555("#604808"),

    // Charlotte golden-tan, muzzle, saddle, cream
    tan_0: hex555("#784818"),
    tan_1: hex555("#A86828"),
    tan_2: hex555("#D89848"),
    tan_3: hex555("#F0B860"),
    tan_4: hex555("#F8D888"),
    muz_0: hex555("#202028"),
    muz_1: hex555("#303038"),
    muz_2: hex555("#484858"),
    muz_3: hex555("#686878"),
    sad_0: hex555("#181820"),
    sad_1: hex555("#282830"),
    sad_2: hex555("#403830"),
    sad_3: hex555("#685038"),
    crm_0: hex555("#B8B0C0"),
    crm_1: hex555("#D0B890"),
    crm_2: hex555("#E8D8B0"),
    crm_3: hex555("#F8F0D8"),

    // Collars, softball, accents
    blu_0: hex555("#185898"),
    blu_1: hex555("#3090D8"),
    blu_2: hex555("#68C8F8"),
    blu_3: hex555("#C0E8F8"),
    slv_0: hex555("#788090"),
    slv_1: hex555("#C8D0D8"),
    pnk_0: hex555("#881858"),
    pnk_1: hex555("#C82078"),
    pnk_2: hex555("#F838A0"),
    pnk_3: hex555("#F898D0"),
    pnk_4: hex555("#F8D8F0"),
    yel_0: hex555("#988810"),
    yel_1: hex555("#C8B818"),
    yel_2: hex555("#F0E028"),
    yel_3: hex555("#F8F898"),
    red_0: hex555("#982020"),
    red_1: hex555("#D83830"),
    red_2: hex555("#F07050"),

    // Foliage & grass
    grn_0: hex555("#183830"),
    grn_1: hex555("#205838"),
    grn_2: hex555("#388040"),
    grn_3: hex555("#68B040"),
    grn_4: hex555("#A8D848"),
    grn_5: hex555("#D0E878"),

    // Wood, bark, NC red-clay
    wd_0:   hex555("#382018"),
    wd_1:   hex555("#583820"),
    wd_2:   hex555("#805030"),
    wd_3:   hex555("#A87040"),
    wd_4:   hex555("#C89860"),
    clay_0: hex555("#582818"),
    clay_1: hex555("#884020"),
    clay_2: hex555("#B06038"),

    // Stones & water
    stn_0:       hex555("#404858"),
    stn_1:       hex555("#687080"),
    stn_2:       hex555("#98A0A8"),
    stn_3:       hex555("#C8C8C8"),
    wat_0:       hex555("#103048"),
    wat_1:       hex555("#185068"),
    wat_2:       hex555("#287888"),
    wat_3:       hex555("#48A8B0"),
    wat_4:       hex555("#88D8D8"),
    wat_sub_stn: hex555("#306870"),
    wat_sub_snd: hex555("#60A898"),
    wat_refl:    hex555("#205858"),

    // Distant NC foothills
    hill_far_0: hex555("#589098"),
    hill_far_1: hex555("#78B0B8"),

    // Day sky & Sunset sky / mountains / lantern
    sky_day_0: hex555("#4098E0"),
    sky_day_1: hex555("#70C0F0"),
    sky_day_2: hex555("#B0E0F8"),
    twi_0:     hex555("#181838"),
    twi_1:     hex555("#282858"),
    twi_2:     hex555("#483068"),
    twi_3:     hex555("#783870"),
    twi_4:     hex555("#B84860"),
    sun_0:     hex555("#D86038"),
    sun_1:     hex555("#F09038"),
    sun_2:     hex555("#F8C048"),
    sun_3:     hex555("#F8E888"),
    mtn_0:     hex555("#202048"),
    mtn_1:     hex555("#383060"),

    // Angler skin & denim
    skin_0: hex555("#C08058"),
    skin_1: hex555("#E8B080"),
    skin_2: hex555("#F8D0A8"),
    dnm_0:  hex555("#203860"),
    dnm_1:  hex555("#386090"),
    dnm_2:  hex555("#5888B8"),

    // GBA UI Frame
    ui_bg:     hex555("#181838"),
    ui_bg_in:  hex555("#202848"),
    ui_brass0: hex555("#785018"),
    ui_brass1: hex555("#C89838"),
    ui_brass2: hex555("#F8D878"),
    ui_slot:   hex555("#283058"),

    // Artsy Overcast 3rd-Person Jordan Lake & Cozy Shack Palette
    ov_sky_0:       "#788085",
    ov_sky_1:       "#8F9699",
    ov_sky_2:       "#A5ACAB",
    ov_mist:        "#B8BDBB",
    ov_pine_0:      "#1D2620",
    ov_pine_1:      "#2B362E",
    ov_pine_2:      "#3B4A3F",
    ov_wat_deep:    "#1B2C33",
    ov_wat_mid:     "#2C444D",
    ov_wat_sheen:   "#5A6F73",
    ov_wake:        "#CBD5D6",
    ov_stump_0:     "#241D17",
    ov_stump_1:     "#3B3128",
    ov_stump_2:     "#54473A",
    boat_red_0:     "#541E1C",
    boat_red_1:     "#7E2E2B",
    boat_red_2:     "#9C433F",
    boat_crm:       "#C8BEA8",
    boat_carpet:    "#4E514F",
    boat_carpet_hi: "#636764",
    char_pink:      "#D9528A",
    hoodie_0:       "#343A3B",
    hoodie_1:       "#4B5254",
    hoodie_2:       "#626A6C",
    shack_wd_0:     "#1E1510",
    shack_wd_1:     "#322319",
    shack_wd_2:     "#4A3425",
    shack_wd_3:     "#664834",
    shack_lamp:     "#F2B653",
    shack_glow:     "#C9822B",
    shack_ember:    "#E85D2A"
  };

  var BAYER4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
  ];

  function bayer4(x, y) {
    return (BAYER4[(y & 3)][(x & 3)] + 0.5) / 16;
  }

  function c(key) {
    return PAL[key] || key;
  }

  function px(ctx, x, y, col) {
    ctx.fillStyle = c(col);
    ctx.fillRect(x | 0, y | 0, 1, 1);
  }

  function rect(ctx, x, y, w, h, col) {
    ctx.fillStyle = c(col);
    ctx.fillRect(x | 0, y | 0, w | 0, h | 0);
  }

  function ellipse(ctx, cx, cy, rx, ry, col) {
    ctx.fillStyle = c(col);
    var x0 = Math.floor(cx - rx);
    var x1 = Math.ceil(cx + rx);
    var y0 = Math.floor(cy - ry);
    var y1 = Math.ceil(cy + ry);
    var rx2 = rx * rx || 1;
    var ry2 = ry * ry || 1;
    for (var y = y0; y <= y1; y++) {
      var dy = y - cy;
      var dyTerm = (dy * dy) / ry2;
      if (dyTerm > 1) continue;
      for (var x = x0; x <= x1; x++) {
        var dx = x - cx;
        if ((dx * dx) / rx2 + dyTerm <= 1) {
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }

  function line(ctx, x0, y0, x1, y1, col) {
    ctx.fillStyle = c(col);
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
    var dx = Math.abs(x1 - x0);
    var dy = Math.abs(y1 - y0);
    var sx = x0 < x1 ? 1 : -1;
    var sy = y0 < y1 ? 1 : -1;
    var err = dx - dy;
    while (true) {
      ctx.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  }

  function drawParabolicCurve(ctx, x0, y0, cx, cy, x1, y1, col, steps) {
    ctx.fillStyle = c(col);
    var n = steps || 32;
    var prevX = x0 | 0;
    var prevY = y0 | 0;
    for (var i = 1; i <= n; i++) {
      var t = i / n;
      var inv = 1 - t;
      var pxv = Math.round(inv * inv * x0 + 2 * inv * t * cx + t * t * x1);
      var pyv = Math.round(inv * inv * y0 + 2 * inv * t * cy + t * t * y1);
      line(ctx, prevX, prevY, pxv, pyv, col);
      prevX = pxv;
      prevY = pyv;
    }
  }

  // Crisp v5 GBA banded sky/water with classic 5px 2x2 checkerboard dither seams
  function fillGbaBandedSky(ctx, bands, x0, x1, seamH) {
    var sx0 = x0 || 0;
    var sx1 = x1 || 240;
    var sh = seamH || 5;
    for (var idx = 0; idx < bands.length; idx++) {
      var b = bands[idx];
      rect(ctx, sx0, b[0], sx1 - sx0, b[1] - b[0], b[2]);
      if (idx + 1 < bands.length) {
        var nextCol = c(bands[idx + 1][2]);
        ctx.fillStyle = nextCol;
        var sy0 = Math.max(b[0], b[1] - sh);
        for (var y = sy0; y < b[1]; y++) {
          var rowI = y - sy0;
          for (var x = sx0; x < sx1; x++) {
            var draw = false;
            if (rowI === 0) draw = (x % 4 === 0);
            else if (rowI === 1) draw = ((x % 2 === 0) && (y % 2 === 0 || (x + 1) % 4 === 0));
            else if (rowI === 2) draw = (((x + y) & 1) === 0);
            else if (rowI === 3) draw = (((x + y) & 1) === 0 || (x % 4 === 2));
            else draw = (x % 4 !== 0);
            if (draw) ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    }
  }

  // 3D beveled late-GBA HUD frame (Minish Cap / Golden Sun brass & slate)
  function drawBeveledFrame(ctx, x, y, w, h, accentKey) {
    var rim = accentKey ? c(accentKey) : PAL.ui_brass1;
    var hi = accentKey ? PAL.pnk_3 : PAL.ui_brass2;
    rect(ctx, x, y, w, h, PAL.out_char);
    rect(ctx, x + 1, y + 1, w - 2, h - 2, rim);
    rect(ctx, x + 1, y + 1, w - 2, 1, hi);
    rect(ctx, x + 1, y + 1, 1, h - 2, hi);
    rect(ctx, x + 2, y + 2, w - 4, h - 4, PAL.ui_bg);
    // Corner rivets
    px(ctx, x + 2, y + 2, hi);
    px(ctx, x + w - 3, y + 2, hi);
    px(ctx, x + 2, y + h - 3, rim);
    px(ctx, x + w - 3, y + h - 3, rim);
  }

  // Crisp 4x5 bitmap pixel font (100% 1px GBA crisp, zero browser font blur!)
  var FONT = {
    "A": ["0110","1001","1111","1001","1001"],
    "B": ["1110","1001","1110","1001","1110"],
    "C": ["0111","1000","1000","1000","0111"],
    "D": ["1110","1001","1001","1001","1110"],
    "E": ["1111","1000","1110","1000","1111"],
    "F": ["1111","1000","1110","1000","1000"],
    "G": ["0111","1000","1011","1001","0111"],
    "H": ["1001","1001","1111","1001","1001"],
    "I": ["111","010","010","010","111"],
    "J": ["0011","0001","0001","1001","0110"],
    "K": ["1001","1010","1100","1010","1001"],
    "L": ["1000","1000","1000","1000","1111"],
    "M": ["10001","11011","10101","10001","10001"],
    "N": ["1001","1101","1011","1001","1001"],
    "O": ["0110","1001","1001","1001","0110"],
    "P": ["1110","1001","1110","1000","1000"],
    "Q": ["0110","1001","1001","1011","0111"],
    "R": ["1110","1001","1110","1010","1001"],
    "S": ["0111","1000","0110","0001","1110"],
    "T": ["111","010","010","010","010"],
    "U": ["1001","1001","1001","1001","0110"],
    "V": ["1001","1001","1001","0110","0110"],
    "W": ["10001","10001","10101","11011","10001"],
    "X": ["1001","0110","0110","0110","1001"],
    "Y": ["1001","1001","0110","0010","0010"],
    "Z": ["1111","0010","0100","1000","1111"],
    "0": ["0110","1011","1101","1001","0110"],
    "1": ["010","110","010","010","111"],
    "2": ["1110","0001","0110","1000","1111"],
    "3": ["1110","0001","0110","0001","1110"],
    "4": ["1001","1001","1111","0001","0001"],
    "5": ["1111","1000","1110","0001","1110"],
    "6": ["0111","1000","1110","1001","0110"],
    "7": ["1111","0001","0010","0100","0100"],
    "8": ["0110","1001","0110","1001","0110"],
    "9": ["0110","1001","0111","0001","1110"],
    "!": ["1","1","1","0","1"],
    "?": ["111","001","010","000","010"],
    ":": ["0","1","0","1","0"],
    ".": ["0","0","0","0","1"],
    ",": ["0","0","0","1","1"],
    "-": ["000","000","111","000","000"],
    "$": ["011","110","010","011","110"],
    "+": ["000","010","111","010","000"],
    "/": ["001","001","010","100","100"],
    "'": ["1","1","0","0","0"],
    '"': ["101","101","000","000","000"],
    "%": ["101","001","010","100","101"],
    "(": ["01","10","10","10","01"],
    ")": ["10","01","01","01","10"],
    "[": ["11","10","10","10","11"],
    "]": ["11","01","01","01","11"],
    " ": ["00","00","00","00","00"]
  };

  function measurePxText(text, scale) {
    var s = scale || 1;
    var str = String(text).toUpperCase();
    var w = 0;
    for (var i = 0; i < str.length; i++) {
      var g = FONT[str[i]] || FONT[" "];
      w += (g[0].length + 1) * s;
    }
    return Math.max(0, w - s);
  }

  function drawPxText(ctx, text, x, y, col, scale, shadowCol) {
    var s = scale || 1;
    var str = String(text).toUpperCase();
    var cx = x | 0;
    var cy = y | 0;
    if (shadowCol) {
      drawPxText(ctx, str, cx + s, cy + s, shadowCol, s, null);
    }
    ctx.fillStyle = c(col);
    for (var i = 0; i < str.length; i++) {
      var g = FONT[str[i]] || FONT[" "];
      for (var r = 0; r < g.length; r++) {
        var row = g[r];
        for (var k = 0; k < row.length; k++) {
          if (row[k] === "1") {
            ctx.fillRect(cx + k * s, cy + r * s, s, s);
          }
        }
      }
      cx += (g[0].length + 1) * s;
    }
  }


  function drawText(ctx, text, x, y, col, scale, align) {
    var s = scale || 1;
    var w = measurePxText(text, s);
    var dx = x;
    if (align === "center") dx = Math.round(x - w / 2);
    else if (align === "right") dx = Math.round(x - w);
    drawPxText(ctx, text, dx, y, col, s, "out_char");
  }

  function drawHeart(ctx, x, y, col) {
    var cx = Math.round(x), cy = Math.round(y);
    rect(ctx, cx - 3, cy - 2, 2, 2, col || "char_pink");
    rect(ctx, cx + 1, cy - 2, 2, 2, col || "char_pink");
    rect(ctx, cx - 3, cy, 6, 2, col || "char_pink");
    rect(ctx, cx - 2, cy + 2, 4, 1, col || "char_pink");
    rect(ctx, cx - 1, cy + 3, 2, 1, col || "char_pink");
  }

  global.GBA = {
    PAL: PAL,
    hex555: hex555,
    bayer4: bayer4,
    c: c,
    px: px,
    rect: rect,
    ellipse: ellipse,
    line: line,
    drawParabolicCurve: drawParabolicCurve,
    fillGbaBandedSky: fillGbaBandedSky,
    drawBeveledFrame: drawBeveledFrame,
    measurePxText: measurePxText,
    drawPxText: drawPxText,
    drawText: drawText,
    drawHeart: drawHeart
  };
})(window);
