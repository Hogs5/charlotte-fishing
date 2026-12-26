/* Mode 7 First-Person Jordan Lake Boat Ride & First-Person Piedmont Woods Trail Walk */
(function (global) {
  "use strict";

  var W = 240;
  var H = 400;

  // =========================================================================
  // 1. GBA MODE 7 / MODE 2 FIRST-PERSON BOAT RIDE (Jordan Lake, NC)
  // =========================================================================
  function createBoatMode(destSpot) {
    return {
      destSpot: destSpot || "dock",
      destName: destSpot === "creek" ? "MORGAN CREEK" : "FARRINGTON PT",
      subRoute: destSpot === "creek" ? "HAW RIVER ARM" : "SEAFORTH COVE",
      heading: 0,      // -1..1 steering offset
      steerVel: 0,
      scrollZ: 0,      // forward distance traveled
      distance: 180,   // yards remaining to cove beacon
      maxDist: 180,
      bobPhase: 0,
      barkTimer: 0,
      bannerMsg: "CRUISE TO " + (destSpot === "creek" ? "MORGAN CREEK!" : "FARRINGTON PT!"),
      bannerTimer: 3.2,
      buoys: [
        { x: -0.75, z: 45, kind: "buoy", hit: false },
        { x: 0.55,  z: 88, kind: "bass", hit: false },
        { x: -0.35, z: 125, kind: "buoy", hit: false },
        { x: 0.65,  z: 158, kind: "bass", hit: false }
      ]
    };
  }

  function updateBoatMode(bm, dt, input, onArrive, onBonus) {
    bm.bobPhase += dt * 4.5;
    if (bm.barkTimer > 0) bm.barkTimer -= dt;
    if (bm.bannerTimer > 0) bm.bannerTimer -= dt;

    var steerInput = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    bm.steerVel += (steerInput * 1.55 - bm.steerVel) * Math.min(1, dt * 8);
    bm.heading = Math.max(-1.4, Math.min(1.4, bm.heading + bm.steerVel * dt));

    var speed = 28; // yards/sec
    bm.scrollZ += speed * dt;
    bm.distance = Math.max(0, bm.distance - speed * dt * 0.55);

    // Check buoys & jumping Jordan Lake bass splashes
    for (var i = 0; i < bm.buoys.length; i++) {
      var obj = bm.buoys[i];
      obj.z -= speed * dt * 1.1;
      if (obj.z < 10 && !obj.hit) {
        obj.hit = true;
        if (obj.kind === "bass" && Math.abs(obj.x - bm.heading * 0.55) < 0.65) {
          bm.barkTimer = 1.4;
          bm.bannerMsg = "CHARLOTTE SPOTTED BASS!";
          bm.bannerTimer = 2.0;
          AudioSFX.playBark();
          if (onBonus) onBonus();
        }
      }
      if (obj.z < -8) {
        obj.z += 160;
        obj.x = (Math.random() * 1.6 - 0.8);
        obj.hit = false;
      }
    }

    if (bm.distance <= 0 && onArrive) {
      AudioSFX.playBoatSplash();
      onArrive(bm.destSpot);
    }
  }

  function renderBoatMode(ctx, bm, time) {
    var isSunset = bm.destSpot === "dock";
    var horizon = 136;

    // 1. Banded GBA Sky
    if (isSunset) {
      GBA.fillGbaBandedSky(ctx, [
        [0, 32, "twi_1"],
        [32, 62, "twi_3"],
        [62, 92, "twi_4"],
        [92, 116, "sun_0"],
        [116, horizon, "sun_1"]
      ], 0, W, 5);
    } else {
      GBA.fillGbaBandedSky(ctx, [
        [0, 42, "sky_day_0"],
        [42, 92, "sky_day_1"],
        [92, horizon, "sky_day_2"]
      ], 0, W, 5);
    }

    // Parallax Layer 1: Clouds (slow)
    var cloudOff = -bm.heading * 18;
    for (var ci = 0; ci < 3; ci++) {
      var cx = ((ci * 96 + 34 + cloudOff) % 288 + 288) % 288 - 24;
      var cy = 38 + (ci % 2) * 18;
      GBA.ellipse(ctx, cx, cy, 22, 6, isSunset ? "twi_2" : "crm_3");
      GBA.ellipse(ctx, cx, cy + 4, 19, 2, isSunset ? "sun_2" : "sky_day_2");
    }

    // Setting sun / bright sun
    var sunX = Math.round(120 - bm.heading * 26);
    GBA.ellipse(ctx, sunX, horizon - 6, 13, 13, isSunset ? "sun_2" : "yel_3");
    GBA.ellipse(ctx, sunX, horizon - 6, 8, 8, "crm_3");

    // Parallax Layer 2: Distant Jordan Lake Piedmont rolling hills (medium)
    var hillOff = bm.heading * 48;
    for (var x = 0; x < W; x += 2) {
      var hx = x + hillOff;
      var farY = horizon - 18 - Math.floor(8 * Math.sin(hx * 0.022) + 5 * Math.cos(hx * 0.052));
      GBA.rect(ctx, x, farY, 2, horizon - farY, isSunset ? "mtn_1" : "hill_far_0");
      if (!isSunset) GBA.rect(ctx, x, farY, 2, 2, "hill_far_1");
    }

    // Parallax Layer 3: Closer Jordan Lake Piedmont pine treeline (fast)
    var pineOff = bm.heading * 92;
    for (var px = 0; px < W; px += 2) {
      var tx = px + pineOff;
      var tooth = ((Math.floor(tx) % 8 + 8) % 8 < 3) ? 9 : 4;
      var py = horizon - 6 - tooth - Math.floor(3 * Math.sin(tx * 0.04));
      GBA.rect(ctx, px, py, 2, horizon - py, isSunset ? "mtn_0" : "grn_0");
    }

    // Glowing Cove Beacon on the horizon!
    var beaconX = Math.round(120 - bm.heading * 64);
    var pulse = Math.floor(time * 6) % 2 === 0;
    GBA.rect(ctx, beaconX - 3, horizon - 16, 6, 16, "out_char");
    GBA.rect(ctx, beaconX - 2, horizon - 15, 4, 14, "crm_3");
    GBA.rect(ctx, beaconX - 2, horizon - 11, 4, 4, "red_1");
    GBA.ellipse(ctx, beaconX, horizon - 17, pulse ? 6 : 4, pulse ? 4 : 3, "sun_3");
    GBA.px(ctx, beaconX, horizon - 17, "crm_3");

    // 2. TRUE GBA MODE 7 SCANLINE-PROJECTED WATER PLANE (y = horizon..365)
    var camZ = bm.scrollZ * 0.45;
    var camX = bm.heading * 14;
    for (var y = horizon; y < 368; y += 2) {
      var dy = Math.max(1, y - horizon + 2);
      var z = 420 / dy; // perspective depth
      // Base water depth band
      var baseCol;
      if (isSunset) {
        baseCol = dy < 24 ? "twi_3" : (dy < 62 ? "twi_2" : (dy < 120 ? "twi_1" : "wat_0"));
      } else {
        baseCol = dy < 26 ? "wat_3" : (dy < 75 ? "wat_2" : (dy < 140 ? "wat_1" : "wat_0"));
      }
      GBA.rect(ctx, 0, y, W, 2, baseCol);

      // Perspective-projected horizontal wave tiles & sun glint
      var vTile = Math.floor(z + camZ);
      var waveBand = (vTile & 3) === 0;
      for (var sx = 0; sx < W; sx += 4) {
        var worldX = ((sx - 120) / 120) * z + camX;
        var uTile = Math.floor(worldX * 0.9);
        var hash = ((uTile * 19 + vTile * 31) & 15);
        if (waveBand && hash < 3) {
          GBA.rect(ctx, sx, y, 4, 2, isSunset ? "twi_4" : "wat_4");
        } else if (Math.abs(sx - sunX) < 10 + dy * 0.14 && hash < 6) {
          GBA.rect(ctx, sx, y, 3, 2, isSunset ? "sun_2" : "crm_3");
        }
      }

      // Twin skiff wake V-foam streaks rushing back from the bow!
      if (y > 265) {
        var spread = (y - 260) * 0.85;
        var foamShift = Math.round(Math.sin(time * 14 + y * 0.3) * 2);
        GBA.rect(ctx, Math.round(120 - 38 - spread + foamShift), y, 5, 2, "crm_3");
        GBA.rect(ctx, Math.round(120 + 33 + spread - foamShift), y, 5, 2, "crm_3");
      }
    }

    // 3. Perspective-projected buoys & jumping bass splashes
    var sorted = bm.buoys.slice().sort(function (a, b) { return b.z - a.z; });
    for (var bi = 0; bi < sorted.length; bi++) {
      var o = sorted[bi];
      if (o.z <= 6 || o.z > 155) continue;
      var scale = 32 / o.z;
      var oy = Math.round(horizon + 110 * (12 / o.z));
      if (oy > 330) continue;
      var ox = Math.round(120 + (o.x - bm.heading * 0.55) * 95 * scale);
      if (ox < -20 || ox > W + 20) continue;

      if (o.kind === "buoy") {
        var bw = Math.max(3, Math.round(8 * scale));
        var bh = Math.max(5, Math.round(14 * scale));
        GBA.ellipse(ctx, ox, oy + 2, bw + 2, Math.max(2, Math.round(3 * scale)), "wat_4");
        GBA.rect(ctx, ox - Math.round(bw / 2), oy - bh, bw, bh, "red_1");
        GBA.rect(ctx, ox - Math.round(bw / 2), oy - Math.round(bh * 0.55), bw, Math.max(2, Math.round(bh * 0.28)), "crm_3");
      } else {
        // Jumping Jordan Lake bass splash!
        var r = Math.max(4, Math.round(12 * scale));
        GBA.ellipse(ctx, ox, oy, r, Math.max(2, Math.round(r * 0.4)), "wat_4");
        GBA.ellipse(ctx, ox, oy, Math.max(2, r - 3), Math.max(1, Math.round(r * 0.22)), "crm_3");
        var jumpY = Math.round(Math.abs(Math.sin(time * 7 + bi)) * 12 * scale);
        GBA.ellipse(ctx, ox, oy - jumpY - 2, Math.max(2, Math.round(4 * scale)), Math.max(2, Math.round(6 * scale)), "grn_3");
      }
    }

    // 4. First-Person Wooden Skiff Bow in Foreground (tilts with steering!)
    var bobY = Math.round(Math.sin(bm.bobPhase) * 2.5);
    var tilt = Math.round(bm.steerVel * 5);
    var bowTopY = 304 + bobY;

    // Outer hull & wooden gunwales
    for (var hy = bowTopY; hy < H; hy++) {
      var t = (hy - bowTopY) / (H - bowTopY);
      var halfW = Math.round(22 + t * 112);
      var cx = 120 - Math.round(tilt * (1 - t));
      GBA.rect(ctx, cx - halfW - 3, hy, (halfW + 3) * 2, 1, "out_wood");
      GBA.rect(ctx, cx - halfW, hy, halfW * 2, 1, (hy % 6 === 0) ? "wd_1" : "wd_2");
      // Gunwale rim highlights
      GBA.rect(ctx, cx - halfW, hy, 7, 1, "wd_3");
      GBA.rect(ctx, cx + halfW - 7, hy, 7, 1, "wd_3");
      // Bow bench planks
      if (hy > bowTopY + 14 && hy < bowTopY + 52) {
        GBA.rect(ctx, cx - halfW + 8, hy, (halfW - 8) * 2, 1, (hy % 5 === 0) ? "wd_1" : "wd_3");
      }
    }
    // Silver bow cleat
    GBA.rect(ctx, 114 - tilt, bowTopY + 5, 12, 3, "slv_1");
    GBA.rect(ctx, 117 - tilt, bowTopY + 3, 6, 2, "crm_3");

    // 5. CHARLOTTE PERCHED ON THE BOW — floppy ears fluttering in the Jordan Lake breeze!
    var dogFrame = bm.barkTimer > 0 ? 2 : (isSunset ? 5 : 0);
    var dogX = 120 - Math.round(tilt * 0.7);
    var dogY = bowTopY + 26;
    Scenes.drawCharlotte(ctx, dogFrame, dogX, dogY, bm.steerVel > 0.25, isSunset);
    // Animated wind lines & ear-flutter highlights
    var flutter = Math.floor(time * 12) % 2;
    GBA.rect(ctx, dogX - 24 - flutter * 3, dogY - 26, 6, 1, "crm_3");
    GBA.rect(ctx, dogX + 18 + flutter * 3, dogY - 22, 6, 1, "crm_3");
    if (bm.barkTimer > 0) {
      GBA.drawBeveledFrame(ctx, dogX + 16, dogY - 46, 36, 14);
      GBA.drawPxText(ctx, "WOOF!", dogX + 22, dogY - 41, "yel_3", 1);
    }

    // 6. Top & Bottom Beveled GBA Boat HUD
    GBA.drawBeveledFrame(ctx, 6, 6, 228, 22, isSunset ? "pnk_2" : null);
    GBA.drawPxText(ctx, "JORDAN LK - " + bm.subRoute, 13, 11, "yel_3", 1);
    GBA.drawPxText(ctx, "TO " + bm.destName + " " + Math.ceil(bm.distance) + "YD", 13, 19, "crm_3", 1);

    if (bm.bannerTimer > 0) {
      var bw2 = GBA.measurePxText(bm.bannerMsg, 1) + 12;
      GBA.drawBeveledFrame(ctx, Math.round((W - bw2) / 2), 34, bw2, 15);
      GBA.drawPxText(ctx, bm.bannerMsg, Math.round((W - bw2) / 2) + 6, 39, "grn_4", 1);
    }

    // Bottom progress gauge
    GBA.drawBeveledFrame(ctx, 8, 372, 224, 22, isSunset ? "pnk_2" : null);
    GBA.drawPxText(ctx, "COVE", 15, 380, "crm_3", 1);
    var pct = 1 - bm.distance / bm.maxDist;
    var barX = 44, barW = 178;
    GBA.rect(ctx, barX, 379, barW, 8, "ui_slot");
    GBA.rect(ctx, barX + 1, 380, Math.round((barW - 2) * pct), 6, isSunset ? "sun_2" : "grn_4");
  }

  // =========================================================================
  // 2. FIRST-PERSON PIEDMONT WOODS TRAIL WALK (To Morgan Creek Bend / Vista Pt)
  // =========================================================================
  function createTrailMode(nextCreekName) {
    return {
      destName: nextCreekName || "NEW HOPE CREEK",
      progress: 0,      // 0..100
      stepPhase: 0,
      stepSfxAcc: 0,
      charlotteState: "trot", // trot | sniff | glance
      stateTimer: 1.5,
      callTimer: 0,
      bannerMsg: "FOLLOW CHARLOTTE TO " + (nextCreekName || "NEW HOPE CREEK"),
      bannerTimer: 3.0
    };
  }

  function updateTrailMode(tm, dt, walking, onArrive) {
    if (tm.bannerTimer > 0) tm.bannerTimer -= dt;
    if (tm.callTimer > 0) tm.callTimer -= dt;

    tm.stateTimer -= dt;
    if (tm.stateTimer <= 0) {
      var r = Math.random();
      tm.charlotteState = r < 0.55 ? "trot" : (r < 0.8 ? "sniff" : "glance");
      tm.stateTimer = 1.4 + Math.random() * 1.4;
    }

    if (walking) {
      tm.progress = Math.min(100, tm.progress + dt * 22);
      tm.stepPhase += dt * 9;
      tm.stepSfxAcc += dt;
      if (tm.stepSfxAcc > 0.34) {
        tm.stepSfxAcc = 0;
        AudioSFX.playStep();
      }
      if (tm.progress >= 100 && onArrive) {
        AudioSFX.playBark();
        onArrive(tm.destName);
      }
    } else {
      tm.stepPhase += dt * 1.4;
    }
  }

  function renderTrailMode(ctx, tm, time) {
    var horizon = 166;
    var bob = Math.round(Math.sin(tm.stepPhase) * 2.5);

    // 1. Dappled Piedmont sky & canopy overhead
    GBA.fillGbaBandedSky(ctx, [
      [0, 56, "sky_day_0"],
      [56, 118, "sky_day_1"],
      [118, horizon, "sky_day_2"]
    ], 0, W, 5);

    // Sunbeams slanting through canopy
    for (var sb = 0; sb < 3; sb++) {
      var sx0 = 40 + sb * 66;
      for (var sy = 20; sy < horizon + 40; sy += 3) {
        if ((sy & 1) === 0) {
          GBA.rect(ctx, sx0 + Math.round(sy * 0.2), sy, 12, 2, "yel_3");
        }
      }
    }

    // Lush overhead oak/pine canopy archway
    for (var cx = 0; cx < W; cx += 12) {
      var arch = Math.round(Math.abs(cx - 120) * 0.35);
      GBA.ellipse(ctx, cx, 32 + arch + Math.round(bob * 0.4), 18, 16, "grn_0");
      GBA.ellipse(ctx, cx, 26 + arch + Math.round(bob * 0.4), 15, 13, "grn_2");
      GBA.ellipse(ctx, cx - 3, 22 + arch + Math.round(bob * 0.4), 9, 8, "grn_3");
    }

    // Distant creek glimpse opening up at the end of the trail!
    var openingW = Math.round(14 + (tm.progress / 100) * 52);
    GBA.rect(ctx, 120 - openingW, horizon - 14, openingW * 2, 16, "wat_3");
    GBA.rect(ctx, 120 - openingW + 4, horizon - 6, openingW * 2 - 8, 2, "wat_4");

    // 2. Ground plane: Piedmont forest floor + winding NC red-clay/dirt & pebble footpath!
    for (var y = horizon; y < H; y += 2) {
      var t = (y - horizon) / (H - horizon);
      var pathHalf = Math.round(12 + t * 62);
      var curve = Math.round(Math.sin(t * 3.5 - tm.progress * 0.14) * 14 * (1 - t));
      var midX = 120 + curve;

      // Forest floor grass
      GBA.rect(ctx, 0, y, W, 2, (y % 8 < 4) ? "grn_1" : "grn_2");

      // Red-clay & worn dirt footpath
      GBA.rect(ctx, midX - pathHalf - 4, y, (pathHalf + 4) * 2, 2, "clay_1");
      GBA.rect(ctx, midX - pathHalf, y, pathHalf * 2, 2, ((Math.floor(y + tm.progress * 2) & 4) === 0) ? "tan_2" : "wd_4");

      // Tiny footpath pebbles & leaf litter scrolling toward camera
      var scrollTick = Math.floor((y - horizon) * 0.5 - tm.progress * 1.4);
      if ((scrollTick & 3) === 0) {
        GBA.rect(ctx, midX - Math.round(pathHalf * 0.4), y, 3, 2, "stn_2");
        GBA.rect(ctx, midX + Math.round(pathHalf * 0.35), y, 2, 2, "clay_0");
      }
    }

    // 3. Approaching perspective Piedmont Oak & Pine Trunks + Ferns scrolling past on both sides!
    for (var i = 0; i < 6; i++) {
      var depth = ((i / 6) + (tm.progress * 0.032)) % 1; // 0=far -> 1=near
      var persp = depth * depth;
      var ty = Math.round(horizon + persp * 195);
      var spread = Math.round(28 + persp * 108);
      var trunkW = Math.max(5, Math.round(5 + persp * 24));
      var topY = Math.max(12, Math.round(42 - persp * 30));
      var trunkH = Math.max(40, ty - topY);

      // Left tree extending into overhead canopy + overhanging leafy bough
      var lx = 120 - spread - trunkW;
      GBA.rect(ctx, lx - 1, topY, trunkW + 2, trunkH, "out_wood");
      GBA.rect(ctx, lx, topY, trunkW, trunkH, "wd_1");
      GBA.rect(ctx, lx + Math.round(trunkW * 0.6), topY, Math.max(2, Math.round(trunkW * 0.35)), trunkH, "wd_3");
      GBA.ellipse(ctx, lx + trunkW + 4, topY + 12, Math.round(14 + persp * 16), Math.round(9 + persp * 10), "grn_1");
      GBA.ellipse(ctx, lx + trunkW + 2, topY + 9, Math.round(10 + persp * 12), Math.round(6 + persp * 7), "grn_3");
      // Left fern tuft
      GBA.ellipse(ctx, lx + trunkW + 5, ty - 2, Math.max(4, Math.round(6 + persp * 12)), Math.max(3, Math.round(4 + persp * 6)), "grn_3");

      // Right tree extending into overhead canopy + overhanging leafy bough
      var rx = 120 + spread;
      GBA.rect(ctx, rx - 1, topY, trunkW + 2, trunkH, "out_wood");
      GBA.rect(ctx, rx, topY, trunkW, trunkH, "wd_1");
      GBA.rect(ctx, rx + 1, topY, Math.max(2, Math.round(trunkW * 0.35)), trunkH, "wd_3");
      GBA.ellipse(ctx, rx - 4, topY + 12, Math.round(14 + persp * 16), Math.round(9 + persp * 10), "grn_1");
      GBA.ellipse(ctx, rx - 2, topY + 9, Math.round(10 + persp * 12), Math.round(6 + persp * 7), "grn_3");
      // Right fern + wildflower
      GBA.ellipse(ctx, rx - 5, ty - 2, Math.max(4, Math.round(6 + persp * 12)), Math.max(3, Math.round(4 + persp * 6)), "grn_3");
      if (i % 2 === 0) GBA.rect(ctx, rx - 8, ty - 6, 3, 3, "yel_3");
    }

    // 4. CHARLOTTE TROTTING AHEAD ON THE DIRT PATH!
    var dogHop = Math.round(Math.abs(Math.sin(tm.stepPhase * 1.15)) * 5);
    var dogFrame = tm.callTimer > 0 ? 2 : (tm.charlotteState === "sniff" ? 1 : (tm.charlotteState === "glance" ? 2 : 0));
    var dogX = 120 + Math.round(Math.sin(tm.progress * 0.12) * 14);
    var dogY = 278 - dogHop + bob;
    Scenes.drawCharlotte(ctx, dogFrame, dogX, dogY, tm.charlotteState === "glance", false);

    if (tm.callTimer > 0 || tm.charlotteState === "glance") {
      GBA.drawBeveledFrame(ctx, dogX + 12, dogY - 46, 30, 14);
      GBA.drawPxText(ctx, tm.callTimer > 0 ? "YIP!" : "[!]", dogX + 19, dogY - 41, "yel_3", 1);
    } else if (tm.charlotteState === "sniff") {
      GBA.drawBeveledFrame(ctx, dogX - 36, dogY - 44, 24, 14);
      GBA.drawPxText(ctx, "[?]", dogX - 29, dogY - 39, "blu_2", 1);
    }

    // 5. Top & Bottom Beveled GBA Trail HUD
    GBA.drawBeveledFrame(ctx, 6, 6, 228, 22);
    GBA.drawPxText(ctx, "JORDAN LK - PIEDMONT TRAIL", 13, 11, "yel_3", 1);
    GBA.drawPxText(ctx, "TO " + tm.destName + " (" + Math.round(tm.progress) + "%)", 13, 19, "crm_3", 1);

    if (tm.bannerTimer > 0) {
      var bw = GBA.measurePxText(tm.bannerMsg, 1) + 12;
      GBA.drawBeveledFrame(ctx, Math.round((W - bw) / 2), 34, bw, 15);
      GBA.drawPxText(ctx, tm.bannerMsg, Math.round((W - bw) / 2) + 6, 39, "grn_4", 1);
    }

    // Bottom trail progress bar
    GBA.drawBeveledFrame(ctx, 8, 372, 224, 22);
    GBA.drawPxText(ctx, "TRAIL", 14, 380, "crm_3", 1);
    var bx = 46, bw3 = 176;
    GBA.rect(ctx, bx, 379, bw3, 8, "ui_slot");
    GBA.rect(ctx, bx + 1, 380, Math.round((bw3 - 2) * (tm.progress / 100)), 6, "grn_4");
  }

  global.Modes = {
    createBoatMode: createBoatMode,
    updateBoatMode: updateBoatMode,
    renderBoatMode: renderBoatMode,
    createTrailMode: createTrailMode,
    updateTrailMode: updateTrailMode,
    renderTrailMode: renderTrailMode
  };
})(window);
