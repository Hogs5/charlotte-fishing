/* 3rd-Person Overcast Jordan Lake Free-Steer Boat World & Cozy Lakeside Shack */
(function (global) {
  "use strict";

  var W = 240;
  var H = 400;

  // Deterministic Jordan Lake cypress stumps scattered around the coves
  var STUMPS = [
    { x: -55,  y: -58,  r: 10 },
    { x: 64,   y: -78,  r: 11 },
    { x: -138, y: -92,  r: 12 },
    { x: -82,  y: -145, r: 9  },
    { x: 92,   y: -135, r: 10 },
    { x: 155,  y: -182, r: 12 },
    { x: -16,  y: -195, r: 11 },
    { x: -110, y: -232, r: 11 },
    { x: -175, y: -255, r: 13 },
    { x: 65,   y: -250, r: 10 },
    { x: 170,  y: -285, r: 12 },
    { x: -62,  y: -335, r: 11 },
    { x: 52,   y: -355, r: 10 },
    { x: -38,  y: -435, r: 12 },
    { x: 48,   y: -440, r: 11 }
  ];

  // Lake bounds (generous open Jordan Lake basin)
  var BOUNDS = { minX: -225, maxX: 225, minY: -480, maxY: 45 };

  function createBoatMode() {
    return {
      x: 0,
      y: 0,
      angle: 0,          // 0 = North (-Y), + = East (+X), - = West (-X)
      turnVel: 0,
      speed: 0,
      maxSpeed: 26,      // Relaxed, chill cruising speed!
      anchored: false,
      anchorSplash: 0,
      bobPhase: 0,
      wakePhase: 0,
      petTimer: 0,       // Charlotte happy wag animation when petted
      petBuffTimer: 0,   // 30s lucky bite buff after petting Charlotte
      barkTimer: 0,
      nearestSpot: null,
      inHotspot: false,
      spotDist: 999,
      bannerMsg: "STEER TO A COVE - TAP ANCHOR TO FISH",
      bannerTimer: 3.4
    };
  }

  function findNearestSpot(bm) {
    var spots = FishDB.LAKE_SPOTS;
    var best = spots[0];
    var bestD = 99999;
    for (var i = 0; i < spots.length; i++) {
      var d = Math.hypot(bm.x - spots[i].x, bm.y - spots[i].y);
      if (d < bestD) {
        bestD = d;
        best = spots[i];
      }
    }
    bm.nearestSpot = best;
    bm.spotDist = bestD;
    bm.inHotspot = bestD <= best.radius;
    return best;
  }

  function toggleAnchor(bm) {
    bm.anchored = !bm.anchored;
    bm.anchorSplash = 1.0;
    findNearestSpot(bm);
    if (bm.anchored) {
      bm.speed = 0;
      bm.turnVel = 0;
      if (bm.inHotspot) {
        bm.bannerMsg = "ANCHORED AT " + bm.nearestSpot.name + "!";
      } else {
        bm.bannerMsg = "ANCHORED NEAR " + bm.nearestSpot.shortName;
      }
      bm.bannerTimer = 2.4;
    } else {
      bm.bannerMsg = "ANCHOR UP - FREE STEERING";
      bm.bannerTimer = 2.0;
    }
    return bm.anchored;
  }

  function updateBoatMode(bm, dt, input) {
    bm.bobPhase += dt * (bm.anchored ? 2.1 : 3.2);
    if (bm.anchorSplash > 0) bm.anchorSplash = Math.max(0, bm.anchorSplash - dt * 1.4);
    if (bm.petTimer > 0) bm.petTimer = Math.max(0, bm.petTimer - dt);
    if (bm.petBuffTimer > 0) bm.petBuffTimer = Math.max(0, bm.petBuffTimer - dt);
    if (bm.barkTimer > 0) bm.barkTimer = Math.max(0, bm.barkTimer - dt);
    if (bm.bannerTimer > 0) bm.bannerTimer = Math.max(0, bm.bannerTimer - dt);

    if (!bm.anchored) {
      var steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      var targetTurn = steer * 1.25;
      bm.turnVel += (targetTurn - bm.turnVel) * Math.min(1, dt * 6.5);
      bm.angle += bm.turnVel * dt;
      // Keep angle normalized -PI..PI
      while (bm.angle > Math.PI) bm.angle -= Math.PI * 2;
      while (bm.angle < -Math.PI) bm.angle += Math.PI * 2;

      // Chill trolling cruise speed (slows slightly when turning or inside a hotspot!)
      var targetSpd = bm.inHotspot ? 18 : bm.maxSpeed;
      if (Math.abs(steer) > 0) targetSpd *= 0.86;
      bm.speed += (targetSpd - bm.speed) * Math.min(1, dt * 2.8);

      var vx = Math.sin(bm.angle) * bm.speed;
      var vy = -Math.cos(bm.angle) * bm.speed;
      bm.x += vx * dt;
      bm.y += vy * dt;
      bm.wakePhase += dt * bm.speed * 0.28;

      // Soft lake shoreline clamp
      if (bm.x < BOUNDS.minX) bm.x = BOUNDS.minX;
      if (bm.x > BOUNDS.maxX) bm.x = BOUNDS.maxX;
      if (bm.y < BOUNDS.minY) bm.y = BOUNDS.minY;
      if (bm.y > BOUNDS.maxY) bm.y = BOUNDS.maxY;

      // Gentle cypress stump bump-off so boat never snags
      for (var i = 0; i < STUMPS.length; i++) {
        var st = STUMPS[i];
        var dx = bm.x - st.x;
        var dy = bm.y - st.y;
        var dist = Math.hypot(dx, dy);
        var minDist = st.r + 12;
        if (dist < minDist && dist > 0.01) {
          bm.x = st.x + (dx / dist) * minDist;
          bm.y = st.y + (dy / dist) * minDist;
          bm.speed *= 0.65;
        }
      }
    } else {
      bm.speed += (0 - bm.speed) * Math.min(1, dt * 6);
      bm.turnVel *= 0.8;
    }

    findNearestSpot(bm);
  }

  // Project a 2D world point (wx, wy) into 3rd-person boat camera space
  function projectWorldPoint(bm, wx, wy, horizon) {
    var dx = wx - bm.x;
    var dy = wy - bm.y;
    var sinA = Math.sin(bm.angle);
    var cosA = Math.cos(bm.angle);
    // Forward is (sinA, -cosA); Right is (cosA, sinA)
    var fwd = dx * sinA - dy * cosA;
    var right = dx * cosA + dy * sinA;
    if (fwd < 10 || fwd > 260) return null;
    var fov = 148;
    var sx = 120 + (right / fwd) * fov;
    var sy = horizon + (2150 / (fwd + 14));
    if (sy > 372) return null;
    var scale = Math.max(0.22, Math.min(2.2, 62 / (fwd + 14)));
    return { x: sx, y: sy, fwd: fwd, scale: scale };
  }

  function drawCypressStump(ctx, sx, sy, s) {
    var w = Math.max(3, Math.round(14 * s));
    var h = Math.max(4, Math.round(22 * s));
    var x = Math.round(sx);
    var y = Math.round(sy);
    // Subtle dark water reflection underneath
    GBA.ellipse(ctx, x, y + 2, Math.max(3, Math.round(w * 0.7)), Math.max(1, Math.round(3 * s)), "ov_wat_deep");
    GBA.ellipse(ctx, x, y + 1, Math.max(2, Math.round(w * 0.55)), Math.max(1, Math.round(2 * s)), "ov_wat_sheen");
    // Flared cypress trunk
    GBA.rect(ctx, x - Math.floor(w * 0.55), y - Math.floor(h * 0.35), Math.round(w * 1.1), Math.floor(h * 0.4), "ov_stump_0");
    GBA.rect(ctx, x - Math.floor(w * 0.38), y - Math.floor(h * 0.85), Math.round(w * 0.76), Math.floor(h * 0.85), "ov_stump_1");
    GBA.rect(ctx, x - Math.floor(w * 0.2), y - h, Math.max(2, Math.round(w * 0.35)), Math.floor(h * 0.85), "ov_stump_2");
    // Jagged broken top
    if (s > 0.45) {
      GBA.rect(ctx, x - Math.floor(w * 0.3), y - h - 2, Math.max(1, Math.round(2 * s)), 3, "ov_stump_1");
      GBA.rect(ctx, x + Math.floor(w * 0.08), y - h - 1, Math.max(1, Math.round(2 * s)), 2, "ov_stump_0");
    }
  }

  function drawSpotBuoy(ctx, sx, sy, s, spot, time, isNearest) {
    var x = Math.round(sx);
    var y = Math.round(sy + Math.sin(time * 3 + x) * 1.5);
    var r = Math.max(4, Math.round(14 * s));
    // Jumping fish ripple ring
    var ringPhase = (time * 0.9 + (spot.x * 0.01)) % 1;
    var ringR = Math.max(3, Math.round((6 + ringPhase * 16) * s));
    ctx.strokeStyle = GBA.c(isNearest ? "ov_wake" : "ov_wat_sheen");
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, ringR, Math.max(1, Math.round(ringR * 0.35)), 0, 0, Math.PI * 2);
    ctx.stroke();

    // Floating red-and-cream fishing spot buoy
    var bw = Math.max(2, Math.round(5 * s));
    var bh = Math.max(4, Math.round(11 * s));
    GBA.rect(ctx, x - Math.floor(bw / 2) - 1, y - bh - 1, bw + 2, bh + 2, "out_char");
    GBA.rect(ctx, x - Math.floor(bw / 2), y - bh, bw, Math.ceil(bh * 0.55), "boat_red_2");
    GBA.rect(ctx, x - Math.floor(bw / 2), y - Math.floor(bh * 0.45), bw, Math.floor(bh * 0.45), "boat_crm");

    // Name tag when within medium range
    if (s > 0.38) {
      var tagW = spot.shortName.length * 6 + 6;
      GBA.rect(ctx, x - Math.floor(tagW / 2), y - bh - 13, tagW, 10, "ov_wat_deep");
      GBA.drawText(ctx, spot.shortName, x, y - bh - 11, isNearest ? "shack_lamp" : "ov_wake", 1, "center");
    }
  }

  // Draw Charlotte with her outfit & lucky toy (used on the 3rd-person boat deck & Cozy Shack!)
  function drawCharlotteDetailed(ctx, cx, cy, scale, outfitId, toyId, wagPhase, isHappy) {
    var s = scale || 1;
    function r(dx, dy, w, h, col) {
      ctx.fillStyle = GBA.c(col);
      ctx.fillRect(Math.round(cx + dx * s), Math.round(cy + dy * s), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)));
    }

    // Plume tail wagging behind on right side
    var tailWag = Math.round(Math.sin(wagPhase) * (isHappy ? 4 : 2));
    r(10, 4 + tailWag * 0.3, 8, 4, "sad_1");
    r(13, 3 + tailWag * 0.5, 6, 4, "crm_2");
    r(15, 2 + tailWag * 0.7, 4, 3, "crm_3");

    // Hindquarters & black-and-sable saddle
    r(-6, -2, 18, 12, "out_char");
    r(-5, -1, 16, 10, "tan_2");
    r(0, -2, 11, 8, "sad_0");
    r(2, -1, 8, 6, "sad_1");
    r(1, 3, 7, 3, "sad_3");

    // Cream chest & front legs
    r(-7, 2, 7, 9, "crm_2");
    r(-6, 3, 5, 7, "crm_3");
    r(-6, 9, 3, 4, "tan_2");
    r(-1, 9, 3, 4, "tan_2");
    r(7, 9, 4, 3, "crm_2");

    // Equipped Outfit on torso!
    if (outfitId === "fit_rain") {
      r(-5, -2, 15, 9, "yel_1");
      r(-4, -1, 13, 7, "yel_2");
      r(-3, 0, 10, 2, "yel_3");
    } else if (outfitId === "fit_sweater") {
      r(-5, -2, 15, 9, "boat_crm");
      r(-4, -1, 13, 7, "crm_3");
      r(-3, 1, 11, 1, "tan_2");
      r(-3, 4, 11, 1, "tan_2");
    } else if (outfitId === "fit_plaid") {
      r(-7, 1, 10, 5, "boat_red_1");
      r(-6, 2, 8, 3, "boat_red_2");
      r(-4, 2, 2, 3, "dnm_0");
      r(-6, 3, 8, 1, "boat_crm");
    }

    // Bright pink collar (#D9528A) — unmistakable focal pop!
    r(-7, -1, 9, 3, "out_pink");
    r(-6, 0, 8, 2, "char_pink");
    r(-3, 2, 2, 2, "shack_lamp"); // small collar tag

    // Head (golden-tan with dark charcoal muzzle & soft side-folded ears)
    r(-9, -12, 13, 11, "out_umber");
    r(-8, -11, 11, 9, "tan_2");
    r(-7, -10, 9, 7, "tan_3");
    // Side-folded floppy shepherd ears
    r(-11, -10, 3, 6, "tan_1");
    r(-10, -9, 2, 4, "sad_2");
    r(2, -10, 3, 6, "tan_1");
    r(2, -9, 2, 4, "sad_2");
    // Dark charcoal muzzle & nose
    r(-7, -6, 6, 4, "muz_1");
    r(-6, -5, 4, 2, "muz_0");
    // Happy pink tongue when smiling / petted
    r(-5, -2, 3, isHappy ? 3 : 2, "char_pink");
    // Warm expressive eyes
    r(-6, -9, 2, 2, "out_char");
    r(-1, -9, 2, 2, "out_char");
    r(-6, -9, 1, 1, "crm_3");
    r(-1, -9, 1, 1, "crm_3");

    // Captain's Cap outfit on head
    if (outfitId === "fit_cap") {
      r(-8, -15, 11, 4, "dnm_0");
      r(-7, -14, 9, 2, "boat_crm");
      r(-9, -12, 7, 2, "out_char");
      r(-4, -14, 2, 1, "shack_lamp");
    }

    // Equipped Lucky Toy resting right beside Charlotte!
    if (toyId && toyId !== "toy_none") {
      if (toyId === "toy_softball") {
        r(-16, 7, 6, 6, "out_gold");
        r(-15, 8, 4, 4, "yel_2");
        r(-14, 9, 2, 1, "red_1");
      } else if (toyId === "toy_bass") {
        r(-18, 8, 9, 5, "out_leaf");
        r(-17, 9, 7, 3, "grn_3");
        r(-11, 9, 2, 3, "grn_1");
        r(-16, 9, 1, 1, "crm_3");
      } else if (toyId === "toy_rope") {
        r(-18, 9, 9, 4, "boat_red_1");
        r(-17, 10, 3, 2, "boat_crm");
        r(-12, 10, 3, 2, "boat_red_2");
      } else if (toyId === "toy_duck") {
        r(-17, 7, 7, 6, "sun_1");
        r(-16, 8, 5, 4, "sun_2");
        r(-19, 9, 2, 2, "red_1");
        r(-15, 8, 1, 1, "out_char");
      }
    }
  }

  // Draw the 3rd-Person Weathered Bass Boat (from behind-the-stern, matching Artsy's board)
  function drawThirdPersonBoat(ctx, bm, save, time) {
    var bob = Math.round(Math.sin(bm.bobPhase) * (bm.anchored ? 1.2 : 1.8));
    var yaw = Math.round(bm.turnVel * 8);
    var bx = 120 + yaw;
    var by = 274 + bob;

    // 1. Slow Wake Foam behind outboard motor (ONLY when moving!)
    if (!bm.anchored && bm.speed > 3) {
      for (var wi = 0; wi < 12; wi++) {
        var wy = by + 48 + wi * 5;
        if (wy > 382) break;
        var spread = 8 + wi * 3.4;
        var jitter = Math.sin(bm.wakePhase + wi * 0.9) * 2;
        GBA.rect(ctx, Math.round(bx - spread - 4 + jitter), wy, 5, 2, "ov_wake");
        GBA.rect(ctx, Math.round(bx + spread - 1 - jitter), wy, 5, 2, "ov_wake");
        if (wi < 7) {
          GBA.rect(ctx, Math.round(bx - 5 + jitter), wy, 10, 2, wi % 2 === 0 ? "ov_wake" : "ov_wat_sheen");
        }
      }
    } else if (bm.anchored) {
      // Gentle anchored ripple around hull + anchor rope off port bow
      var ar = 22 + Math.round(((time * 8) % 14));
      ctx.strokeStyle = GBA.c("ov_wat_sheen");
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(bx - 40, by - 12, ar * 0.55, ar * 0.2, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Anchor line
      ctx.strokeStyle = GBA.c("boat_crm");
      ctx.beginPath();
      ctx.moveTo(bx - 36, by - 18);
      ctx.lineTo(bx - 42, by - 6);
      ctx.stroke();
    }

    // 2. Dark hull shadow on water
    GBA.ellipse(ctx, bx, by + 44, 54, 14, "ov_wat_deep");

    // 3. Weathered Crimson & Cream Bass Boat Hull (trapezoid perspective: narrower bow, wide stern)
    for (var row = 0; row < 66; row++) {
      var t = row / 65; // 0 = bow (top), 1 = stern (bottom)
      var halfW = Math.round(22 + t * 34);
      var ry = by - 22 + row;
      // Outer hull outline
      GBA.rect(ctx, bx - halfW - 2, ry, (halfW + 2) * 2, 1, "out_char");
      // Faded crimson hull sides
      GBA.rect(ctx, bx - halfW, ry, halfW * 2, 1, row > 54 ? "boat_red_0" : "boat_red_1");
      // Cream weathered gunwale trim
      if (row > 2 && row < 56) {
        GBA.rect(ctx, bx - halfW + 2, ry, (halfW - 2) * 2, 1, "boat_crm");
        // Charcoal marine carpet interior
        GBA.rect(ctx, bx - halfW + 5, ry, (halfW - 5) * 2, 1, row % 4 === 0 ? "boat_carpet_hi" : "boat_carpet");
      }
      // Red stern stripe highlight
      if (row === 57 || row === 58) {
        GBA.rect(ctx, bx - halfW + 4, ry, (halfW - 4) * 2, 1, "boat_crm");
      }
    }

    // Rear casting deck divider line
    GBA.rect(ctx, bx - 44, by + 8, 88, 2, "out_char");
    GBA.rect(ctx, bx - 42, by + 10, 84, 1, "boat_carpet_hi");

    // Spare fishing rod resting along port gunwale
    ctx.strokeStyle = GBA.c("out_char");
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx - 30, by - 14);
    ctx.lineTo(bx - 42, by + 26);
    ctx.stroke();

    // 4. Angler in Gray Hoodie & Cap at the Port Helm (left-front)
    var ax = bx - 16;
    var ay = by - 18;
    // Active fishing rod angled up-left over the water
    ctx.strokeStyle = GBA.c("out_char");
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ax - 6, ay + 4);
    ctx.lineTo(ax - 24, ay - 30);
    ctx.stroke();
    // Helm seat back
    GBA.rect(ctx, ax - 9, ay + 10, 18, 12, "ov_stump_0");
    GBA.rect(ctx, ax - 8, ay + 11, 16, 10, "boat_carpet_hi");
    // Gray hoodie torso
    GBA.rect(ctx, ax - 9, ay - 2, 18, 15, "out_char");
    GBA.rect(ctx, ax - 8, ay - 1, 16, 13, "hoodie_1");
    GBA.rect(ctx, ax - 6, ay, 12, 4, "hoodie_2");
    // Head & fishing cap
    GBA.rect(ctx, ax - 5, ay - 10, 10, 9, "out_char");
    GBA.rect(ctx, ax - 4, ay - 9, 8, 7, "skin_1");
    GBA.rect(ctx, ax - 6, ay - 12, 12, 5, "hoodie_0");
    GBA.rect(ctx, ax - 4, ay - 11, 8, 2, "hoodie_2");

    // 5. CHARLOTTE sitting proudly on the rear casting deck (right-center!)
    var charX = bx + 16;
    var charY = by + 10;
    var isHappy = bm.petTimer > 0 || bm.barkTimer > 0;
    var wagPhase = time * (isHappy ? 18 : 6);
    drawCharlotteDetailed(
      ctx,
      charX,
      charY,
      1.75,
      save ? save.equippedOutfit : "fit_collar",
      save ? save.equippedToy : "toy_none",
      wagPhase,
      isHappy
    );

    // 6. Black Outboard Motor mounted on the stern
    GBA.rect(ctx, bx - 9, by + 35, 18, 22, "out_char");
    GBA.rect(ctx, bx - 7, by + 37, 14, 10, "hoodie_1");
    GBA.rect(ctx, bx - 5, by + 39, 10, 2, "boat_red_2");
    GBA.rect(ctx, bx - 4, by + 47, 8, 9, "hoodie_0");
  }

  function isTapOnCharlotte(x, y) {
    return x >= 94 && x <= 186 && y >= 235 && y <= 322;
  }

  function renderMinimap(ctx, bm) {
    var mx = 178, my = 28, mw = 54, mh = 62;
    GBA.rect(ctx, mx - 1, my - 1, mw + 2, mh + 2, "boat_crm");
    GBA.rect(ctx, mx, my, mw, mh, "ov_wat_deep");

    // Map world bounds into minimap
    function toMap(wx, wy) {
      var u = (wx - BOUNDS.minX) / (BOUNDS.maxX - BOUNDS.minX);
      var v = (wy - BOUNDS.minY) / (BOUNDS.maxY - BOUNDS.minY);
      return {
        x: Math.round(mx + 4 + u * (mw - 8)),
        y: Math.round(my + 4 + v * (mh - 8))
      };
    }

    // Draw the 5 Jordan Lake fishing spots
    var spots = FishDB.LAKE_SPOTS;
    for (var i = 0; i < spots.length; i++) {
      var pt = toMap(spots[i].x, spots[i].y);
      var active = bm.nearestSpot && bm.nearestSpot.id === spots[i].id && bm.inHotspot;
      GBA.rect(ctx, pt.x - 2, pt.y - 2, 4, 4, active ? "shack_lamp" : "boat_red_2");
      GBA.px(ctx, pt.x, pt.y, "ov_wake");
    }

    // Draw player boat dot + heading tick
    var bp = toMap(bm.x, bm.y);
    GBA.rect(ctx, bp.x - 2, bp.y - 2, 4, 4, "char_pink");
    var hx = Math.round(bp.x + Math.sin(bm.angle) * 4);
    var hy = Math.round(bp.y - Math.cos(bm.angle) * 4);
    GBA.rect(ctx, hx - 1, hy - 1, 2, 2, "crm_3");
  }

  function renderBoatMode(ctx, bm, time, save, hearts) {
    var horizon = 132;

    // 1. Moody Overcast Slate Sky (NO bright sunset!)
    GBA.fillGbaBandedSky(ctx, [
      [0, 34, "ov_sky_0"],
      [34, 72, "ov_sky_1"],
      [72, 108, "ov_sky_2"],
      [108, horizon, "ov_mist"]
    ], 0, W, 6);

    // Slow drifting overcast cloud banks
    var cloudOff = -bm.angle * 42 + time * 1.4;
    for (var ci = 0; ci < 5; ci++) {
      var cx = ((ci * 64 + 18 + cloudOff) % 320 + 320) % 320 - 40;
      var cy = 22 + (ci % 3) * 20;
      GBA.ellipse(ctx, cx, cy, 28, 7, "ov_sky_0");
      GBA.ellipse(ctx, cx + 6, cy + 4, 24, 5, "ov_mist");
    }

    // 2. Misty Distant Piedmont Hills (360-degree heading parallax)
    var hillOff = bm.angle * 95;
    for (var x = 0; x < W; x += 2) {
      var hx = x + hillOff;
      var farY = horizon - 14 - Math.floor(6 * Math.sin(hx * 0.025) + 4 * Math.cos(hx * 0.055));
      GBA.rect(ctx, x, farY, 2, horizon - farY, "ov_wat_sheen");
    }

    // 3. Dark Piedmont Pine Treeline on both shorelines
    var pineOff = bm.angle * 165;
    for (var px = 0; px < W; px += 2) {
      var tx = px + pineOff;
      var tooth = ((Math.floor(tx) % 8 + 8) % 8 < 3) ? 10 : 4;
      var spire = ((Math.floor(tx) % 14 + 14) % 14 < 2) ? 6 : 0;
      var py = horizon - 6 - tooth - spire - Math.floor(3 * Math.sin(tx * 0.038));
      GBA.rect(ctx, px, py, 2, horizon - py, "ov_pine_1");
      if (px % 4 === 0) GBA.rect(ctx, px, py + 3, 2, horizon - py - 3, "ov_pine_0");
    }
    // Low mist band right along the waterline
    GBA.rect(ctx, 0, horizon - 3, W, 4, "ov_mist");

    // 4. Calm Overcast Jordan Lake Water Plane
    for (var y = horizon; y < H; y += 2) {
      var dy = y - horizon;
      var col = dy < 20 ? "ov_wat_sheen" : (dy < 72 ? "ov_wat_mid" : "ov_wat_deep");
      GBA.rect(ctx, 0, y, W, 2, col);

      // Gentle overcast water sheen ripples scrolling with actual boat movement
      var depth = 220 / (dy + 6);
      var wave = Math.sin(depth * 0.7 - bm.wakePhase * 0.9 + dy * 0.08);
      if (wave > 0.72) {
        var rx = ((Math.floor(bm.angle * 90 + y * 13) % 44) + 44) % 44;
        for (var sx = -rx; sx < W; sx += 44) {
          GBA.rect(ctx, sx, y, 14, 1, dy < 55 ? "ov_mist" : "ov_wat_sheen");
        }
      }
    }

    // 5. Project & depth-sort 3D Cypress Stumps + Jordan Lake Fishing Spot Buoys
    var drawList = [];
    for (var si = 0; si < STUMPS.length; si++) {
      var sp = projectWorldPoint(bm, STUMPS[si].x, STUMPS[si].y, horizon);
      if (sp) drawList.push({ kind: "stump", p: sp });
    }
    var spots = FishDB.LAKE_SPOTS;
    for (var fi = 0; fi < spots.length; fi++) {
      var fp = projectWorldPoint(bm, spots[fi].x, spots[fi].y, horizon);
      if (fp) drawList.push({ kind: "spot", p: fp, spot: spots[fi] });
    }
    drawList.sort(function (a, b) { return b.p.fwd - a.p.fwd; });

    for (var di = 0; di < drawList.length; di++) {
      var item = drawList[di];
      if (item.kind === "stump") {
        drawCypressStump(ctx, item.p.x, item.p.y, item.p.scale);
      } else {
        var isNear = bm.nearestSpot && bm.nearestSpot.id === item.spot.id;
        drawSpotBuoy(ctx, item.p.x, item.p.y, item.p.scale, item.spot, time, isNear);
      }
    }

    // 6. 3rd-Person Weathered Bass Boat + Angler + Charlotte!
    drawThirdPersonBoat(ctx, bm, save, time);

    // 7. Floating Pet Hearts over Charlotte
    if (hearts && hearts.length) {
      for (var hi = 0; hi < hearts.length; hi++) {
        var h = hearts[hi];
        GBA.drawHeart(ctx, h.x, h.y, "char_pink");
      }
    }

    // 8. Top HUD Bar (Location + Cash + Big-Fish Boost)
    GBA.rect(ctx, 4, 4, 170, 20, "ov_wat_deep");
    ctx.strokeStyle = GBA.c("ov_wat_sheen");
    ctx.lineWidth = 1;
    ctx.strokeRect(4.5, 4.5, 169, 19);

    var spotTitle = bm.inHotspot && bm.nearestSpot
      ? bm.nearestSpot.name + " ★"
      : (bm.nearestSpot ? "NEAR " + bm.nearestSpot.shortName : "JORDAN LAKE");
    GBA.drawText(ctx, spotTitle, 9, 8, bm.inHotspot ? "shack_lamp" : "ov_wake", 1, "left");

    var bigPct = Math.round(FishDB.getBigFishBoost(save, bm.petBuffTimer > 0) * 100);
    var statusSub = bm.anchored
      ? ("ANCHORED" + (bigPct > 0 ? "  BIG+" + bigPct + "%" : ""))
      : ("CRUISING" + (bigPct > 0 ? "  BIG+" + bigPct + "%" : ""));
    GBA.drawText(ctx, statusSub, 9, 16, bm.anchored ? "grn_4" : "ov_mist", 1, "left");

    // Cash pill top-right above minimap
    GBA.rect(ctx, 178, 4, 54, 20, "shack_wd_0");
    ctx.strokeStyle = GBA.c("shack_lamp");
    ctx.strokeRect(178.5, 4.5, 53, 19);
    GBA.drawText(ctx, "$" + ((save && save.cash) || 0), 205, 11, "shack_lamp", 1, "center");

    // 9. Jordan Lake Minimap (top-right)
    renderMinimap(ctx, bm);

    // 10. Pet-Charlotte hint or active banner
    if (bm.bannerTimer > 0 && bm.bannerMsg) {
      GBA.rect(ctx, 12, 368, 216, 22, "ov_wat_deep");
      ctx.strokeStyle = GBA.c("shack_lamp");
      ctx.strokeRect(12.5, 368.5, 215, 21);
      GBA.drawText(ctx, bm.bannerMsg, 120, 376, "ov_wake", 1, "center");
    } else if (bm.petBuffTimer > 0) {
      GBA.rect(ctx, 26, 372, 188, 18, "ov_wat_deep");
      GBA.drawText(ctx, "CHARLOTTE HAPPY! +15% BIG FISH", 120, 378, "char_pink", 1, "center");
    } else {
      GBA.drawText(ctx, "TAP CHARLOTTE TO PET HER", 120, 382, "ov_mist", 1, "center");
    }
  }

  // =========================================================================
  // COZY LAKESIDE SHACK CANVAS RENDERER (matches Artsy's shack concept!)
  // =========================================================================
  function renderShackScene(ctx, save, time, petAnim) {
    var sw = ctx.canvas.width;
    var sh = ctx.canvas.height;
    var decor = (save && save.ownedDecor) || [];
    var hasLantern = decor.indexOf("dec_lantern") >= 0;
    var hasStove = decor.indexOf("dec_stove") >= 0;
    var hasRug = decor.indexOf("dec_rug") >= 0;
    var hasTrophy = decor.indexOf("dec_trophy") >= 0;

    // 1. Dark timber cabin walls & plank floor
    GBA.rect(ctx, 0, 0, sw, sh, "shack_wd_1");
    for (var x = 0; x < sw; x += 18) {
      GBA.rect(ctx, x, 0, 1, sh - 46, "shack_wd_0");
      GBA.rect(ctx, x + 1, 0, 1, sh - 46, "shack_wd_2");
    }
    // Floor planks
    GBA.rect(ctx, 0, sh - 46, sw, 46, "shack_wd_0");
    for (var fy = sh - 44; fy < sh; fy += 9) {
      GBA.rect(ctx, 0, fy, sw, 1, "shack_wd_2");
    }

    // 2. Center Overcast Jordan Lake Window
    var wx = 78, wy = 14, ww = 84, wh = 68;
    GBA.rect(ctx, wx - 4, wy - 4, ww + 8, wh + 8, "shack_wd_0");
    GBA.rect(ctx, wx - 2, wy - 2, ww + 4, wh + 4, "shack_wd_3");
    // Overcast sky & misty pines outside window
    GBA.rect(ctx, wx, wy, ww, 32, "ov_sky_1");
    GBA.rect(ctx, wx, wy + 22, ww, 12, "ov_mist");
    for (var px = wx; px < wx + ww; px += 4) {
      var ph = 10 + ((px * 7) % 10);
      GBA.rect(ctx, px, wy + 34 - ph, 4, ph, "ov_pine_1");
    }
    GBA.rect(ctx, wx, wy + 34, ww, 34, "ov_wat_mid");
    GBA.rect(ctx, wx + 12, wy + 44, 24, 2, "ov_mist");
    GBA.rect(ctx, wx + 42, wy + 54, 28, 2, "ov_wat_sheen");
    // Window muntin bar
    GBA.rect(ctx, wx + 56, wy, 3, wh, "shack_wd_0");

    // 3. Left Wall: Rod & Tackle Rack (upgrades visually with rod level!)
    GBA.rect(ctx, 8, 16, 40, 62, "shack_wd_0");
    GBA.rect(ctx, 10, 18, 36, 58, "shack_wd_2");
    var rodCount = (save && save.ownedTackle) ? save.ownedTackle.length : 1;
    for (var ri = 0; ri < rodCount; ri++) {
      var rx = 16 + ri * 8;
      GBA.rect(ctx, rx, 20, 2, 52, ri >= 2 ? "shack_lamp" : "boat_crm");
      GBA.rect(ctx, rx - 1, 58, 4, 6, "out_char");
    }
    // Tackle boxes on floor left
    GBA.rect(ctx, 10, 88, 36, 14, "ov_pine_2");
    GBA.rect(ctx, 10, 102, 38, 14, "dnm_0");

    // 4. Optional Brass Lantern & Cast-Iron Wood Stove
    if (hasLantern) {
      var flicker = Math.sin(time * 7) > 0 ? 1 : 0;
      GBA.ellipse(ctx, 60, 42, 16 + flicker, 16 + flicker, "shack_glow");
      GBA.rect(ctx, 56, 34, 8, 14, "out_char");
      GBA.rect(ctx, 58, 37, 4, 8, "shack_lamp");
    }
    if (hasStove) {
      GBA.rect(ctx, 50, 64, 22, 46, "out_char");
      GBA.rect(ctx, 58, 46, 6, 20, "hoodie_0");
      var fCol = Math.floor(time * 6) % 2 === 0 ? "shack_ember" : "shack_lamp";
      GBA.rect(ctx, 55, 84, 12, 10, fCol);
    }

    // 5. Right Wall: Trophy Plaque, Outfits Shelf & Lucky Toy Basket
    if (hasTrophy) {
      GBA.ellipse(ctx, 212, 24, 14, 14, "shack_wd_0");
      GBA.ellipse(ctx, 212, 24, 11, 11, "shack_wd_3");
      GBA.rect(ctx, 207, 19, 10, 7, "shack_lamp");
      GBA.rect(ctx, 210, 26, 4, 4, "shack_lamp");
    }
    // Outfits shelf
    GBA.rect(ctx, 174, 46, 58, 36, "shack_wd_0");
    GBA.rect(ctx, 176, 62, 54, 3, "shack_wd_3");
    GBA.rect(ctx, 180, 50, 20, 11, "yel_2");      // raincoat
    GBA.rect(ctx, 206, 52, 20, 9, "boat_red_2");  // flannel
    GBA.rect(ctx, 202, 67, 22, 11, "boat_crm");   // cream sweater

    // Woven Lucky Toy Basket
    GBA.ellipse(ctx, 202, 104, 26, 16, "shack_wd_3");
    GBA.ellipse(ctx, 202, 98, 24, 8, "shack_wd_0");
    var toys = (save && save.ownedToys) || [];
    if (toys.indexOf("toy_softball") >= 0) GBA.ellipse(ctx, 192, 96, 6, 6, "yel_2");
    if (toys.indexOf("toy_bass") >= 0) GBA.ellipse(ctx, 206, 92, 9, 5, "grn_3");
    if (toys.indexOf("toy_rope") >= 0) GBA.rect(ctx, 206, 96, 14, 5, "boat_red_2");
    if (toys.indexOf("toy_duck") >= 0) GBA.ellipse(ctx, 198, 88, 6, 5, "sun_2");

    // 6. Braided Rug + Charlotte front-and-center!
    if (hasRug) {
      GBA.ellipse(ctx, 118, 116, 44, 16, "boat_red_0");
      GBA.ellipse(ctx, 118, 116, 36, 12, "shack_wd_3");
      GBA.ellipse(ctx, 118, 116, 26, 8, "ov_wat_mid");
    }
    drawCharlotteDetailed(
      ctx,
      118,
      100,
      2.1,
      save ? save.equippedOutfit : "fit_collar",
      save ? save.equippedToy : "toy_none",
      time * (petAnim > 0 ? 18 : 6),
      petAnim > 0
    );
  }

  global.Modes = {
    createBoatMode: createBoatMode,
    toggleAnchor: toggleAnchor,
    updateBoatMode: updateBoatMode,
    renderBoatMode: renderBoatMode,
    isTapOnCharlotte: isTapOnCharlotte,
    renderShackScene: renderShackScene
  };
})(window);
