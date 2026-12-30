/* Charlotte Fishing — 32-bit pixel-art Cozy Shack (matches the side-scrolling pixel boat) */
(function (global) {
  "use strict";

  var VW = 240;
  var VH = 136;

  var BAYER4 = [
    [0 / 16, 8 / 16, 2 / 16, 10 / 16],
    [12 / 16, 4 / 16, 14 / 16, 6 / 16],
    [3 / 16, 11 / 16, 1 / 16, 9 / 16],
    [15 / 16, 7 / 16, 13 / 16, 5 / 16]
  ];

  var SPRITE = ["........................................................................", "........................................................................", "........................................................................", "........................................................................", "........................................................................", "........................................................................", "..............................................oooooo....................", "..........................................oohhhhhhhoo...................", "........................................ohhhhhhhhhhho...................", "......................................ohhhhgggggggghho..................", "....................................oedhhhgggggggggghho.................", "..................................oedddhhggggggggggghho.................", ".................................oedddddhggggggggggghho.................", ".................................oeddddddhgggggggggghho.................", "................................oedddddddhgggggggggghho.................", "................................oedddddddhggggggwkkghho.................", "...........oo...................oedddddddhggggggkwkghho.................", "........ooocco..................oeddddddoohgggggknkggho.................", "......ooccccco..................oedddddo..ohggggkgggggo.................", "......occccckco.................oeddddoo..ohgggggkggggo.................", "......occccckkkk................oedddoo...ohgggggkggggmmggmmmo..........", ".....occcccckkkk................oeddoo....ohgggggkggmmmmmmmmmmmo........", ".....occcccckkkkk...............oedoo.....ohgggggkmmmmmmmmmmmmmno.......", ".....occcccckkkkk...............odoo......ohgggggkmmmmmmmmmmmmmnn.......", ".....occcccckkkkko..............oo........ohgggggkmmmmmmmmmmmmno........", "....occcccccckkkko........................ohgggggkmmmmmmmmmmmmo.........", "....occcccccckkkkk........................ohgggccmmmmmccmmmmomo.........", "....occccccccckkkk........................ohggccccmmmmcccmmmmo..........", ".....occccccccckkkk..............ooooottkoohggccccccmmmo................", ".....occccccccckkkk..........oooottttkkkkooqqppppppqcco.................", "......occccccccckkkk......ooottttttkkkkkkohqpppppppycco.................", "......occcccccccckkk......otttttkkkkkkkkkkogqppppppoo...................", ".......occcccccccckkk.....ottkkkkkkkkkkkkkogggyyggooo...................", ".......occccccccccckk....otkkkkkkkkkkkkkkooggoooooo.....................", "........occcccccccccooookkkkkkkkkkkkkkkkkooooccccco.....................", ".........ooccccccooottttkkkkkkkkkkkkkkkkkocccccccco.....................", "...........oocccottttttkkkkkkkkkkkkkkkkkkocccccccco.....................", ".............oootttttttkkkkkkkkkkkkkkkkkkoccccccccco....................", ".............ottttttttkkkkkkkkkkkkkkkkkkkoccccccccco....................", "............otttttttttkkkkkkkkkkkkkkkkkkkoccccccccco....................", "............ottttttttkkkkkkkkkkkkkkkkkkkkoccccccccco....................", "...........otttttttttkkkkkkkkkkkkkkkkkkkkoccccccccco....................", "...........ottttttttkkkkkkkkkkkkkkkkkkkkocccccccccco....................", "..........ottttttttttkkkkkkkkkkkkkkkkkkkocccccccccco....................", "..........otttttttttttkkkkkkkkkkkkkkkkkkocccccccccco....................", "..........otttttttttttokkkkkkkkkksssssssocccccccccco....................", "..........otttttttttttotkkssssssssssssssocoooooooooooo..................", "..........otttttttttttotsdssssssssssssssococcccoocccco..................", "..........otttttttttttssssdssssssssssssssooccccoocccco..................", "..........ottttttttttttosssdsssssssssssttooccccoocccco..................", "...........ottttttttttttosssdssssssstttttooccccoocccco..................", "...........ottttttttttttottssdssttttttttttoccccoocccco..................", "............ottttttttttttottstdtttttttttttoccccoocccco..................", "............ottttttttttttotttttdttttttttttoccccoocccco..................", ".............otttttttttooootttttttttttttttoccccoocccco..................", "..............oottttttogggottttttttttttt.occccccooccccco................", "................otttttoggggottttttttttttobbbbbbbobbbbbbo................", ".................ooottoggggottttttooooooobobbbobobobbbobo...............", "....................ooogggggooooooggggo.ooooooooooooooooo...............", "......................ogggggggggggggggo.................................", ".......................ooooooooooooooo..................................", "........................................................................", "........................................................................", "........................................................................"];

  var DOG = {
    ".": null,
    o: "#1C1614",
    h: "#F2C878",
    g: "#E0A454",
    t: "#CE8C40",
    d: "#965C2C",
    e: "#805028",
    k: "#262226",
    s: "#4E382A",
    c: "#F3E2C4",
    b: "#D6BE96",
    m: "#343038",
    n: "#121014",
    p: "#FF4DA6",
    q: "#C42A78",
    y: "#F0C85A",
    w: "#FFF4D6"
  };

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
  function rgb(c) { return "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")"; }

  function px(ctx, x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(x | 0, y | 0, w, h);
  }

  function ShackPixelEngine(canvas) {
    this.canvas = canvas;
    this.canvas.width = VW * 2;
    this.canvas.height = VH * 2;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.ctx.imageSmoothingEnabled = false;
    this.buf = document.createElement("canvas");
    this.buf.width = VW;
    this.buf.height = VH;
    this.bctx = this.buf.getContext("2d", { alpha: false });
    this.bctx.imageSmoothingEnabled = false;
    this.hearts = [];
    this.lastPetAnim = 0;
    this.room = null;
    this._bakeRoom();
  }

  ShackPixelEngine.prototype._bakeRoom = function () {
    var c = document.createElement("canvas");
    c.width = VW;
    c.height = VH;
    var ctx = c.getContext("2d");
    var x, y;

    // Back wall: warm timber planks, slightly darker toward the ceiling
    var wallTop = hexToRgb("#3A2418");
    var wallMid = hexToRgb("#6A4228");
    var wallLow = hexToRgb("#7A4E2E");
    for (y = 0; y < 100; y++) {
      var t = y / 99;
      var base = t < 0.45 ? mix(wallTop, wallMid, t / 0.45) : mix(wallMid, wallLow, (t - 0.45) / 0.55);
      for (x = 0; x < VW; x++) {
        var plank = Math.floor(y / 8);
        var seam = (y % 8) === 0;
        var col = base;
        if (seam) col = mix(base, hexToRgb("#2A1810"), 0.55);
        else if ((y % 8) === 1) col = mix(base, hexToRgb("#C4844A"), 0.18);
        // vertical plank joints, staggered
        var joint = ((x + plank * 17) % 36) === 0;
        if (joint && !seam) col = mix(col, hexToRgb("#2E1C12"), 0.45);
        // subtle grain dither
        if (!seam && BAYER4[y & 3][x & 3] > 0.82) col = mix(col, hexToRgb("#8A5834"), 0.35);
        ctx.fillStyle = rgb(col);
        ctx.fillRect(x, y, 1, 1);
      }
    }

    // Side wall shading (cool edges, warm center) for depth
    for (y = 0; y < 100; y++) {
      for (x = 0; x < VW; x++) {
        var edge = Math.min(x, VW - 1 - x);
        if (edge < 14) {
          var a = (14 - edge) / 14;
          if (BAYER4[y & 3][x & 3] < a * 0.85) {
            ctx.fillStyle = "#241810";
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    }

    // Ceiling beam
    px(ctx, 0, 0, VW, 4, "#24160E");
    px(ctx, 0, 4, VW, 1, "#8A5A32");
    px(ctx, 0, 5, VW, 1, "#3A2416");

    // Floor boards, perspective-ish horizontal planks getting taller toward viewer
    var floorY = 100;
    var bands = [100, 106, 113, 121, 130, 136];
    for (var bi = 0; bi < bands.length - 1; bi++) {
      var y0 = bands[bi], y1 = bands[bi + 1];
      var shade = mix(hexToRgb("#5A3822"), hexToRgb("#8A5A34"), bi / 5);
      for (y = y0; y < y1; y++) {
        for (x = 0; x < VW; x++) {
          var fc = shade;
          if (y === y0) fc = hexToRgb("#2E1C12");
          else if (y === y0 + 1) fc = mix(shade, hexToRgb("#C48A52"), 0.25);
          var fj = ((x + bi * 13) % (28 + bi * 6)) === 0;
          if (fj && y !== y0) fc = mix(shade, hexToRgb("#3A2416"), 0.5);
          if (BAYER4[y & 3][x & 3] > 0.88 && y !== y0) fc = mix(fc, hexToRgb("#A06A3C"), 0.3);
          ctx.fillStyle = rgb(fc);
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    // baseboard
    px(ctx, 0, 97, VW, 3, "#3A2416");
    px(ctx, 0, 97, VW, 1, "#A06A3C");

    this.room = c;
  };

  function drawWindow(ctx, time) {
    var x0 = 90, y0 = 12, w = 62, h = 48;
    // frame
    px(ctx, x0 - 3, y0 - 3, w + 6, h + 6, "#2A1A10");
    px(ctx, x0 - 2, y0 - 2, w + 4, h + 4, "#8A5A32");
    px(ctx, x0 - 1, y0 - 1, w + 2, h + 2, "#3A2416");

    // twilight sky bands with Bayer dither
    var stops = [
      [0.00, "#121B30"],
      [0.22, "#1B2A47"],
      [0.42, "#293E5F"],
      [0.58, "#435472"],
      [0.70, "#735C72"],
      [0.82, "#B36F68"],
      [0.92, "#E29A68"],
      [1.00, "#F6C97E"]
    ].map(function (s) { return { t: s[0], rgb: hexToRgb(s[1]) }; });

    var horizon = y0 + 30;
    for (var y = y0; y < horizon; y++) {
      var t = (y - y0) / (horizon - y0);
      var i = 0;
      while (i < stops.length - 2 && t > stops[i + 1].t) i++;
      var a = stops[i], b = stops[i + 1];
      var lt = (t - a.t) / Math.max(0.0001, b.t - a.t);
      for (var x = x0; x < x0 + w; x++) {
        var idx = lt;
        var col = lt > BAYER4[y & 3][x & 3] ? b.rgb : a.rgb;
        if (lt < 0.15) col = a.rgb;
        ctx.fillStyle = rgb(col);
        ctx.fillRect(x, y, 1, 1);
      }
    }

    // stars
    var stars = [[96, 16], [104, 20], [118, 15], [132, 18], [144, 16], [110, 24], [140, 23]];
    for (var s = 0; s < stars.length; s++) {
      var tw = Math.sin(time * 2.2 + s) > 0.2;
      px(ctx, stars[s][0], stars[s][1], 1, 1, tw ? "#F6E7C0" : "#8A90A8");
    }

    // rim-lit clouds
    function cloud(cx, cy, cw, ch) {
      for (var yy = 0; yy < ch; yy++) {
        for (var xx = 0; xx < cw; xx++) {
          var nx = (xx / cw) * 2 - 1;
          var ny = (yy / ch) * 2 - 1;
          var d = nx * nx * 0.7 + ny * ny * 1.3;
          if (d > 1) continue;
          var light = (1 - d) * 0.55 + (yy / ch) * 0.45 + (xx / cw) * 0.15;
          var pal = ["#2A3450", "#3E4A68", "#6A5A72", "#B87868", "#E8A878", "#F6D49A"];
          var li = Math.min(pal.length - 1, Math.floor(light * (pal.length - 1) + (BAYER4[(cy + yy) & 3][(cx + xx) & 3] > 0.5 ? 0.35 : 0)));
          px(ctx, cx + xx, cy + yy, 1, 1, pal[li]);
        }
      }
    }
    cloud(98, 20, 22, 8);
    cloud(124, 17, 20, 7);
    cloud(112, 26, 26, 7);

    // distant mountains
    ctx.fillStyle = "#3A4664";
    for (var mx = x0; mx < x0 + w; mx++) {
      var mh = 4 + Math.round(Math.sin(mx * 0.18) * 2 + Math.sin(mx * 0.07) * 2);
      ctx.fillRect(mx, horizon - mh, 1, mh);
    }
    ctx.fillStyle = "#2C3854";
    for (mx = x0; mx < x0 + w; mx++) {
      var mh2 = 2 + Math.round(Math.sin(mx * 0.31 + 1) * 1.5);
      ctx.fillRect(mx, horizon - mh2, 1, mh2);
    }

    // water
    for (y = horizon; y < y0 + h; y++) {
      var wt = (y - horizon) / (y0 + h - horizon);
      var wc = mix(hexToRgb("#C48468"), hexToRgb("#1C2A44"), wt);
      for (x = x0; x < x0 + w; x++) {
        var ripple = ((x + Math.floor(time * 6) + y * 3) % 11) === 0 && BAYER4[y & 3][x & 3] > 0.4;
        ctx.fillStyle = ripple ? "#E8B888" : rgb(wc);
        ctx.fillRect(x, y, 1, 1);
      }
    }

    // pines on left shore
    function pine(px0, base, ht, col) {
      for (var i = 0; i < ht; i++) {
        var half = Math.floor((i / ht) * (ht * 0.38)) + (i % 3 === 0 ? 1 : 0);
        px(ctx, px0 - half, base - ht + i, half * 2 + 1, 1, col);
      }
      px(ctx, px0, base - 1, 1, 2, "#1A1410");
    }
    pine(96, horizon + 6, 16, "#14202A");
    pine(102, horizon + 8, 12, "#1A2832");
    pine(146, horizon + 7, 14, "#14202A");

    // lighthouse on rocky hill, right of center
    px(ctx, 128, horizon + 2, 14, 4, "#2A3038");
    px(ctx, 130, horizon, 10, 3, "#3A4048");
    px(ctx, 133, horizon - 14, 4, 15, "#E8E0D0");
    px(ctx, 133, horizon - 11, 4, 2, "#C43A3A");
    px(ctx, 133, horizon - 6, 4, 2, "#C43A3A");
    px(ctx, 132, horizon - 16, 6, 2, "#2A2428");
    px(ctx, 134, horizon - 18, 2, 2, "#FFE08A");
    var beam = (Math.sin(time * 1.4) + 1) * 0.5;
    if (beam > 0.35) {
      px(ctx, 136, horizon - 18, 8, 1, "rgba(255, 220, 140, 0.85)");
      px(ctx, 144, horizon - 17, 5, 1, "rgba(255, 210, 120, 0.45)");
    } else {
      px(ctx, 125, horizon - 18, 8, 1, "rgba(255, 220, 140, 0.7)");
    }

    // mullion + sill
    px(ctx, x0 + 30, y0, 2, h, "#3A2416");
    px(ctx, x0 + 30, y0, 1, h, "#6A4528");
    px(ctx, x0 - 4, y0 + h + 2, w + 8, 3, "#2A1A10");
    px(ctx, x0 - 4, y0 + h + 2, w + 8, 1, "#A06A3C");
  }

  function drawRods(ctx, save) {
    var owned = save.ownedTackle || ["rod_0"];
    var colors = ["#8A6238", "#3E6A50", "#2C3844", "#C8A24A"];
    var tips = ["#C8A060", "#6A9A78", "#6A7A88", "#F0D878"];
    // rack
    px(ctx, 8, 22, 42, 3, "#3A2416");
    px(ctx, 8, 22, 42, 1, "#8A5A32");
    px(ctx, 8, 62, 42, 3, "#3A2416");
    px(ctx, 8, 62, 42, 1, "#8A5A32");
    for (var i = 0; i < 4; i++) {
      if (owned.indexOf("rod_" + i) < 0) continue;
      var rx = 14 + i * 9;
      px(ctx, rx, 16, 2, 52, colors[i]);
      px(ctx, rx, 16, 1, 52, tips[i]);
      px(ctx, rx - 1, 40, 4, 3, "#2A2018"); // reel
      px(ctx, rx, 41, 2, 1, "#D8C080");
      px(ctx, rx, 14, 2, 2, tips[i]);
    }
    // tackle boxes always present
    px(ctx, 8, 88, 22, 10, "#2A4A38");
    px(ctx, 9, 89, 20, 3, "#3E6A50");
    px(ctx, 16, 86, 6, 2, "#C8A24A");
    px(ctx, 10, 98, 28, 8, "#3A4654");
    px(ctx, 11, 99, 26, 2, "#5A6A7A");
    px(ctx, 21, 96, 6, 2, "#C8A24A");
  }

  function drawShelves(ctx, save) {
    // shelves right
    px(ctx, 168, 30, 62, 3, "#3A2416");
    px(ctx, 168, 30, 62, 1, "#A06A3C");
    px(ctx, 168, 48, 62, 3, "#3A2416");
    px(ctx, 168, 48, 62, 1, "#A06A3C");
    px(ctx, 170, 33, 2, 15, "#2A1A10");
    px(ctx, 226, 33, 2, 15, "#2A1A10");
    // boxes on shelves
    px(ctx, 176, 24, 14, 6, "#C8A030");
    px(ctx, 177, 25, 12, 2, "#F0D060");
    px(ctx, 194, 23, 12, 7, "#A03838");
    px(ctx, 195, 24, 10, 2, "#D06058");
    px(ctx, 210, 25, 14, 5, "#D8D0C0");
    px(ctx, 178, 41, 18, 7, "#E8E0D0");
    px(ctx, 179, 42, 16, 2, "#F8F4EA");
    px(ctx, 202, 42, 16, 6, "#3E5A48");
    px(ctx, 203, 43, 14, 2, "#5A7A62");

    var decor = save.ownedDecor || [];
    if (decor.indexOf("dec_trophy") >= 0) {
      // gold bass plaque
      px(ctx, 184, 10, 28, 16, "#3A2416");
      px(ctx, 186, 12, 24, 12, "#C8A030");
      px(ctx, 188, 14, 20, 8, "#F0D060");
      // little bass silhouette
      px(ctx, 192, 16, 12, 4, "#8A6418");
      px(ctx, 190, 17, 3, 2, "#8A6418");
      px(ctx, 203, 16, 3, 4, "#8A6418");
      px(ctx, 196, 17, 1, 1, "#3A2416");
    }
  }

  function drawDecor(ctx, save, time) {
    var decor = save.ownedDecor || [];
    var flick = Math.sin(time * 9.5) * 0.5 + Math.sin(time * 16.3) * 0.3;

    if (decor.indexOf("dec_lantern") >= 0) {
      // hanging brass lantern left of window
      px(ctx, 78, 8, 1, 8, "#2A2018");
      px(ctx, 74, 16, 9, 2, "#8A6820");
      px(ctx, 75, 18, 7, 9, "#C8A030");
      px(ctx, 76, 19, 5, 7, flick > 0 ? "#FFE08A" : "#F0C050");
      px(ctx, 77, 20, 3, 4, "#FFF6D0");
      px(ctx, 74, 27, 9, 2, "#8A6820");
      // glow dither
      for (var gy = 14; gy < 36; gy++) {
        for (var gx = 68; gx < 90; gx++) {
          var dx = gx - 78, dy = gy - 22;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 12 && dist > 5 && BAYER4[gy & 3][gx & 3] < (12 - dist) / 16) {
            px(ctx, gx, gy, 1, 1, flick > 0 ? "#E8B060" : "#C89048");
          }
        }
      }
    }

    if (decor.indexOf("dec_stove") >= 0) {
      px(ctx, 52, 74, 24, 24, "#1C1C20");
      px(ctx, 53, 75, 22, 22, "#2C2C32");
      px(ctx, 54, 76, 20, 2, "#4A4A52");
      px(ctx, 56, 82, 16, 12, "#141418");
      var flame = flick > -0.1;
      px(ctx, 59, 86, 10, 6, flame ? "#E86820" : "#C84818");
      px(ctx, 61, 84, 6, 6, "#F0A030");
      px(ctx, 63, 85, 2, 4, "#FFE08A");
      px(ctx, 62, 70, 4, 5, "#1C1C20"); // pipe
      px(ctx, 60, 68, 8, 2, "#2C2C32");
      px(ctx, 50, 97, 28, 3, "#1A1A1E");
      // warm floor glow
      for (var sy = 100; sy < 112; sy++) {
        for (var sx = 48; sx < 82; sx++) {
          var sd = Math.abs(sx - 64) + Math.abs(sy - 102);
          if (sd < 16 && BAYER4[sy & 3][sx & 3] < (16 - sd) / 22) px(ctx, sx, sy, 1, 1, "#A06030");
        }
      }
    }

    if (decor.indexOf("dec_rug") >= 0) {
      // braided oval rug
      for (var ry = 108; ry < 132; ry++) {
        for (var rx = 62; rx < 176; rx++) {
          var nx = (rx - 119) / 56;
          var ny = (ry - 120) / 12;
          var d = nx * nx + ny * ny;
          if (d > 1) continue;
          var ring = Math.floor(d * 6);
          var cols = ["#8A3030", "#C8A060", "#3A4A68", "#A04840", "#D8B878", "#6A3040", "#C07050"];
          var col = cols[ring % cols.length];
          if (BAYER4[ry & 3][rx & 3] > 0.75) col = cols[(ring + 1) % cols.length];
          px(ctx, rx, ry, 1, 1, col);
        }
      }
    }
  }

  function drawBasket(ctx, save) {
    var owned = save.ownedToys || [];
    var bx = 178, by = 100;
    // basket body
    px(ctx, bx, by + 6, 48, 18, "#6A4424");
    px(ctx, bx + 1, by + 7, 46, 16, "#8A5A30");
    for (var i = 0; i < 6; i++) px(ctx, bx + 2, by + 9 + i * 2, 44, 1, "#5A381C");
    px(ctx, bx - 1, by + 5, 50, 3, "#A06A38");
    px(ctx, bx - 1, by + 5, 50, 1, "#C89050");

    var toys = [];
    var ids = ["toy_softball", "toy_frisbee", "toy_bass", "toy_trout", "toy_rope", "toy_beaver", "toy_duck", "toy_goldball"];
    for (var t = 0; t < ids.length; t++) if (owned.indexOf(ids[t]) >= 0) toys.push(ids[t]);

    function toy(id, x, y) {
      if (id === "toy_softball") {
        px(ctx, x, y, 6, 6, "#E8C038");
        px(ctx, x + 1, y + 1, 2, 2, "#FFF098");
        px(ctx, x + 2, y + 1, 1, 4, "#C84838");
      } else if (id === "toy_frisbee") {
        px(ctx, x, y + 2, 10, 3, "#32A8E8");
        px(ctx, x + 2, y + 2, 6, 1, "#F4F7FA");
      } else if (id === "toy_bass") {
        px(ctx, x, y + 1, 9, 4, "#3E8C4E");
        px(ctx, x + 2, y + 2, 5, 1, "#88D47C");
        px(ctx, x + 8, y + 1, 2, 4, "#2E6A3A");
      } else if (id === "toy_trout") {
        px(ctx, x, y + 1, 9, 4, "#3B9E8C");
        px(ctx, x + 2, y + 2, 5, 1, "#E87A90");
      } else if (id === "toy_rope") {
        px(ctx, x, y + 2, 10, 3, "#C84242");
        px(ctx, x + 2, y + 2, 1, 3, "#F0E4CE");
        px(ctx, x + 6, y + 2, 1, 3, "#F0E4CE");
      } else if (id === "toy_beaver") {
        px(ctx, x + 2, y, 6, 5, "#7A4E2D");
        px(ctx, x, y + 3, 3, 2, "#2F2520");
        px(ctx, x + 6, y + 1, 1, 1, "#1C1614");
      } else if (id === "toy_duck") {
        px(ctx, x, y + 2, 7, 4, "#F5C642");
        px(ctx, x + 5, y, 3, 3, "#F5C642");
        px(ctx, x + 8, y + 1, 2, 1, "#E6722E");
      } else if (id === "toy_goldball") {
        px(ctx, x, y, 6, 6, "#FFD147");
        px(ctx, x + 1, y + 1, 2, 2, "#FFF8D6");
        px(ctx, x + 3, y, 1, 6, "#FFF4C0");
      }
    }
    for (var k = 0; k < toys.length; k++) {
      var col = k % 4;
      var row = Math.floor(k / 4);
      toy(toys[k], bx + 3 + col * 11, by - 2 + row * 6);
    }
  }

  function isTail(x, y) {
    return x <= 21 && y >= 16 && y <= 36;
  }

  function drawCharlotte(ctx, save, time, petAnim) {
    var happy = petAnim > 0.05;
    var breath = Math.sin(time * 2.2) > 0.35 ? 0 : 0; // reserved
    var bob = Math.round(Math.sin(time * 2.3) * 0.6);
    var wagAmp = happy ? 3 : 1;
    var wag = Math.round(Math.sin(time * (happy ? 14 : 4.5)) * wagAmp);
    var blink = !happy && ((time % 3.6) > 3.42);
    var outfit = save.equippedOutfit || "fit_collar";

    // place sprite: feet near y=128, centered
    var ox = 84;
    var oy = 66 + bob;

    function plot(x, y, col) {
      if (!col) return;
      px(ctx, ox + x, oy + y, 1, 1, col);
    }

    // tail first, wagging
    for (var y = 0; y < SPRITE.length; y++) {
      var row = SPRITE[y];
      for (var x = 0; x < row.length; x++) {
        if (!isTail(x, y)) continue;
        var ch = row[x];
        if (ch === ".") continue;
        plot(x, y + wag, DOG[ch]);
      }
    }

    // body
    for (y = 0; y < SPRITE.length; y++) {
      row = SPRITE[y];
      for (x = 0; x < row.length; x++) {
        if (isTail(x, y)) continue;
        ch = row[x];
        if (ch === ".") continue;
        var col = DOG[ch];
        if (blink && ((x === 49 && (y === 16 || y === 17)) || (x === 50 && (y === 16 || y === 17)))) col = DOG.g;
        if (happy && x >= 49 && x <= 50 && y >= 15 && y <= 17) col = y === 16 ? DOG.n : DOG.g;
        plot(x, y, col);
      }
    }

    // warm shading on the cream front legs so they read as fur, not posts
    px(ctx, ox + 43, oy + 48, 1, 7, "#D6BE96");
    px(ctx, ox + 50, oy + 48, 1, 7, "#D6BE96");
    px(ctx, ox + 46, oy + 49, 1, 5, "#FFF4D6");
    px(ctx, ox + 53, oy + 49, 1, 5, "#FFF4D6");

    // happy tongue
    if (happy) {
      px(ctx, ox + 58, oy + 27, 3, 3, "#FF6BA8");
      px(ctx, ox + 59, oy + 29, 1, 2, "#E04888");
    }

    drawOutfit(ctx, ox, oy, outfit, bob);
  }

  function drawOutfit(ctx, ox, oy, outfit) {
    function p(x, y, w, h, col) { px(ctx, ox + x, oy + y, w, h, col); }
    if (outfit === "fit_rain") {
      // yellow raincoat over torso, rounded hem
      p(24, 36, 26, 16, "#C99628");
      p(26, 35, 22, 16, "#F4CC4C");
      p(28, 36, 8, 2, "#FFF0A0");
      p(25, 50, 24, 2, "#C99628");
      p(27, 51, 20, 1, "#A87A18");
      p(36, 38, 1, 12, "#A87A18"); // zipper
      p(42, 34, 8, 3, "#E8C038"); // collar
    } else if (outfit === "fit_sweater") {
      p(24, 36, 26, 16, "#C8B89E");
      p(26, 35, 22, 16, "#F2E9D8");
      p(28, 39, 16, 1, "#B89A74");
      p(28, 43, 16, 1, "#B89A74");
      p(28, 47, 16, 1, "#B89A74");
      p(30, 37, 1, 12, "#D8C8A8");
      p(36, 37, 1, 12, "#D8C8A8");
      p(25, 50, 24, 2, "#C8B89E");
    } else if (outfit === "fit_lifevest") {
      p(25, 35, 24, 16, "#D94E12");
      p(27, 36, 20, 14, "#FF6E24");
      p(27, 41, 20, 2, "#EEF6FA");
      p(36, 36, 2, 14, "#EEF6FA");
      p(26, 49, 22, 2, "#B83E0C");
    } else if (outfit === "fit_camo") {
      p(25, 35, 24, 16, "#485434");
      p(27, 36, 20, 14, "#6C7A4D");
      p(29, 38, 4, 3, "#94845B");
      p(38, 42, 5, 3, "#94845B");
      p(32, 45, 4, 3, "#3A4428");
      p(26, 49, 22, 2, "#3A4428");
    } else if (outfit === "fit_hoodie") {
      p(24, 36, 26, 16, "#8C1A22");
      p(26, 35, 22, 16, "#C42A36");
      p(40, 32, 10, 5, "#A3202A"); // hood bunched at neck
      p(42, 33, 6, 3, "#8C1A22");
      p(34, 40, 1, 6, "#F0D0D0"); // drawstring
      p(37, 40, 1, 6, "#F0D0D0");
      p(25, 50, 24, 2, "#6A1218");
    } else if (outfit === "fit_plaid") {
      // bandana at neck
      p(42, 32, 12, 6, "#9E2A2E");
      p(44, 33, 8, 4, "#D44044");
      p(46, 33, 1, 4, "#223044");
      p(49, 33, 1, 4, "#223044");
      p(44, 35, 8, 1, "#223044");
      p(45, 38, 5, 4, "#9E2A2E"); // point
      p(46, 41, 3, 2, "#7A2024");
    } else if (outfit === "fit_cap") {
      p(42, 6, 14, 4, "#F5F0E4");
      p(43, 5, 12, 2, "#F5F0E4");
      p(42, 9, 16, 2, "#1E2D42");
      p(54, 9, 8, 2, "#16202E"); // visor
      p(48, 7, 2, 2, "#F6C958");
    } else if (outfit === "fit_beanie") {
      p(42, 6, 14, 5, "#2E6D45");
      p(43, 4, 12, 3, "#3E8A58");
      p(42, 10, 14, 2, "#1B442A");
      p(47, 1, 4, 3, "#F2EAD8"); // pom
      p(44, 7, 1, 3, "#1B442A");
      p(48, 7, 1, 3, "#1B442A");
      p(52, 7, 1, 3, "#1B442A");
    }
  }

  ShackPixelEngine.prototype.spawnHearts = function () {
    this.hearts = [];
    for (var i = 0; i < 7; i++) {
      this.hearts.push({
        x: 118 + (i - 3) * 6,
        y: 78 + (i % 3) * 3,
        vx: (i - 3) * 4,
        vy: -16 - (i % 3) * 4,
        life: 1.1 + i * 0.08
      });
    }
  };

  function drawHeart(ctx, x, y, col) {
    px(ctx, x, y, 2, 1, col);
    px(ctx, x + 3, y, 2, 1, col);
    px(ctx, x - 1, y + 1, 7, 2, col);
    px(ctx, x, y + 3, 5, 1, col);
    px(ctx, x + 1, y + 4, 3, 1, col);
    px(ctx, x + 2, y + 5, 1, 1, col);
  }

  ShackPixelEngine.prototype.render = function (save, time, petAnim, dt) {
    var ctx = this.bctx;
    var step = dt || 0.016;
    save = save || {};

    if (petAnim > 0.1 && this.lastPetAnim <= 0.1) this.spawnHearts();
    this.lastPetAnim = petAnim || 0;

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.room, 0, 0);
    drawWindow(ctx, time);
    drawRods(ctx, save);
    drawShelves(ctx, save);
    drawDecor(ctx, save, time);
    drawBasket(ctx, save);

    // soft contact shadow under Charlotte
    for (var sy = 124; sy < 130; sy++) {
      for (var sx = 92; sx < 150; sx++) {
        var nx = (sx - 121) / 28;
        var ny = (sy - 127) / 3;
        if (nx * nx + ny * ny < 1 && BAYER4[sy & 3][sx & 3] < 0.7) px(ctx, sx, sy, 1, 1, "#2A1C12");
      }
    }

    drawCharlotte(ctx, save, time, petAnim || 0);

    for (var i = 0; i < this.hearts.length; i++) {
      var h = this.hearts[i];
      if (h.life <= 0) continue;
      h.life -= step;
      h.x += h.vx * step;
      h.y += h.vy * step;
      h.vy += 6 * step;
      if (h.life > 0) drawHeart(ctx, Math.round(h.x), Math.round(h.y), h.life > 0.4 ? "#FF6BA8" : "#FF9AC8");
    }

    var out = this.ctx;
    out.imageSmoothingEnabled = false;
    out.drawImage(this.buf, 0, 0, VW, VH, 0, 0, VW * 2, VH * 2);
  };

  global.ShackPixelEngine = ShackPixelEngine;
  global.Shack3DEngine = ShackPixelEngine; // compatibility alias
})(window);
