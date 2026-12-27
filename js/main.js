/* Charlotte Fishing — Overcast 3rd-Person Jordan Lake Boat + Underwater Lure + Cozy Shack */
(function (global) {
  "use strict";

  var canvas = document.getElementById("gameCanvas");
  var ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  var shackCanvas = document.getElementById("shackCanvas");
  var shackCtx = shackCanvas.getContext("2d");
  shackCtx.imageSmoothingEnabled = false;

  var save = FishDB.loadSave();

  // DOM Elements
  var tabBoat = document.getElementById("tabBoat");
  var btnShack = document.getElementById("btnShack");
  var btnAlbum = document.getElementById("btnAlbum");
  var cashPill = document.getElementById("cashPill");
  var btnSfx = document.getElementById("btnSfx");

  var ctrlBoat = document.getElementById("ctrlBoat");
  var ctrlFishing = document.getElementById("ctrlFishing");
  var btnBoatLeft = document.getElementById("btnBoatLeft");
  var btnBoatAnchor = document.getElementById("btnBoatAnchor");
  var btnBoatRight = document.getElementById("btnBoatRight");

  var btnUnanchor = document.getElementById("btnUnanchor");
  var btnPrimary = document.getElementById("btnPrimary");
  var btnPet = document.getElementById("btnPet");

  var shackModal = document.getElementById("shackModal");
  var shackStats = document.getElementById("shackStats");
  var shackMsg = document.getElementById("shackMsg");
  var shackList = document.getElementById("shackList");
  var shackTabs = document.querySelectorAll(".shack-tab");
  var btnCloseShack = document.getElementById("btnCloseShack");

  var albumModal = document.getElementById("albumModal");
  var albumGrid = document.getElementById("albumGrid");
  var albumStats = document.getElementById("albumStats");
  var btnCloseAlbum = document.getElementById("btnCloseAlbum");

  var state = {
    time: 0,
    boat: Modes.createBoatMode(),
    view: "boat", // boat | bb
    fishPhase: "idle", // idle | casting | bb_fly | bb_work | strike | reeling | polaroid
    castPower: 0,
    castDir: 1,
    activeFish: null,
    reelProgress: 0,
    tension: 0.25,
    fishRunning: false,
    fishRunTimer: 0,
    reelSfxAcc: 0,
    polaroidCatch: null,
    polaroidTimer: 0,
    hearts: [],
    bb: null,
    shackOpen: false,
    shackCat: "tackle",
    shackPetAnim: 0,
    input: { primary: false, left: false, right: false }
  };

  function vibrate(ms) {
    if (navigator.vibrate) {
      try { navigator.vibrate(ms); } catch (e) {}
    }
  }

  function addHearts(x, y, count) {
    for (var i = 0; i < (count || 4); i++) {
      state.hearts.push({
        x: x + (Math.random() * 24 - 12),
        y: y - 10 + (Math.random() * 8 - 4),
        vy: -22 - Math.random() * 14,
        life: 0,
        maxLife: 1.05 + Math.random() * 0.4
      });
    }
  }

  function petCharlotte(fromShack) {
    AudioSFX.unlock();
    AudioSFX.playBark();
    vibrate(25);
    save.pets = (save.pets || 0) + 1;
    FishDB.writeSave(save);
    state.boat.petTimer = 1.8;
    state.boat.petBuffTimer = 30.0;
    if (fromShack) {
      state.shackPetAnim = 1.8;
      shackMsg.textContent = "GOOD GIRL CHARLOTTE! +15% BIG FISH BUFF!";
      updateShackStats();
    } else {
      addHearts(136, 272, 5);
      state.boat.bannerMsg = "CHARLOTTE LOVES THAT! +15% BIG FISH";
      state.boat.bannerTimer = 2.4;
    }
    syncUI();
  }

  function syncUI() {
    cashPill.textContent = "$" + (save.cash || 0);
    var anchored = state.boat.anchored;
    var inBB = state.view === "bb";

    ctrlBoat.classList.toggle("hidden", anchored || inBB);
    ctrlFishing.classList.toggle("hidden", !anchored && !inBB);

    if (inBB) {
      btnUnanchor.textContent = "PULL IN";
      btnPet.textContent = "TWITCH";
    } else {
      btnUnanchor.textContent = "DRIVE";
      btnPet.innerHTML = '<span class="btn-icon">♥</span> PET';
    }

    btnPrimary.classList.remove("strike-pulse", "reel-mode");
    if (state.fishPhase === "polaroid") {
      btnPrimary.textContent = "KEEP +$" + (state.polaroidCatch ? state.polaroidCatch.cash : 0);
    } else if (state.fishPhase === "idle") {
      btnPrimary.textContent = "HOLD: CAST";
    } else if (state.fishPhase === "casting") {
      btnPrimary.textContent = "RELEASE!";
    } else if (state.fishPhase === "bb_fly") {
      btnPrimary.textContent = "CASTING...";
    } else if (state.fishPhase === "bb_work") {
      btnPrimary.textContent = "HOLD: REEL";
      btnPrimary.classList.add("reel-mode");
    } else if (state.fishPhase === "strike") {
      btnPrimary.textContent = "SET HOOK!";
      btnPrimary.classList.add("strike-pulse");
    } else if (state.fishPhase === "reeling") {
      btnPrimary.textContent = "HOLD: REEL";
      btnPrimary.classList.add("reel-mode");
    }
  }

  // =========================================================================
  // ANCHOR TOGGLE (Instant pointerdown + Spacebar!)
  // =========================================================================
  function handleAnchorToggle() {
    AudioSFX.unlock();
    if (state.view === "bb") {
      returnToBoat("REELED IN - ON BOAT");
      return;
    }
    if (state.fishPhase === "polaroid") {
      dismissPolaroid();
      return;
    }
    state.fishPhase = "idle";
    state.input.left = false;
    state.input.right = false;
    state.input.primary = false;
    Modes.toggleAnchor(state.boat);
    AudioSFX.playBoatSplash();
    vibrate(30);
    syncUI();
  }

  // =========================================================================
  // BOAT FISHING & OVERCAST UNDERWATER LURE VIEW
  // =========================================================================
  function startCast() {
    if (!state.boat.anchored) return;
    if (state.fishPhase === "polaroid") {
      dismissPolaroid();
      return;
    }
    if (state.view === "bb") {
      if (state.fishPhase === "strike") hookFish();
      return;
    }
    if (state.fishPhase === "idle") {
      state.fishPhase = "casting";
      state.castPower = 0.1;
      state.castDir = 1;
      syncUI();
    }
  }

  function releaseCast() {
    if (state.fishPhase !== "casting") return;
    AudioSFX.playCast();
    beginUnderwaterLure();
  }

  function speciesShadowSize(id) {
    if (id === "bluegill" || id === "warmouth") return 0.72;
    if (id === "black_crappie" || id === "white_crappie") return 0.95;
    if (id === "channel_cat") return 1.35;
    if (id === "striped_bass" || id === "night_striper" || id === "spotted_gar") return 1.55;
    if (id === "golden_lunker" || id === "trophy_bass") return 1.45;
    return 1.2;
  }

  function beginUnderwaterLure() {
    var spot = state.boat.nearestSpot;
    var spotId = spot ? spot.id : "cypress";
    var spotName = state.boat.inHotspot && spot ? spot.name : (spot ? "NEAR " + spot.shortName : "JORDAN LAKE");
    var petBuff = state.boat.petBuffTimer > 0;
    state.activeFish = FishDB.rollCatch(spotId, state.boat.inHotspot, spotName, save, petBuff);

    var poolIds = spot ? spot.species : ["bluegill", "largemouth", "black_crappie"];
    var homes = [[56, 110], [182, 122], [126, 178]];
    var fish = [];
    for (var i = 0; i < 3; i++) {
      var id = i === 2 ? state.activeFish.speciesId : poolIds[i % poolIds.length];
      fish.push({
        x: homes[i][0],
        y: homes[i][1],
        hx: homes[i][0],
        hy: homes[i][1],
        vx: i === 1 ? -9 : 9,
        size: speciesShadowSize(id),
        speciesId: id,
        phase: i * 1.8,
        alert: false
      });
    }

    state.view = "bb";
    state.fishPhase = "bb_fly";
    state.reelProgress = 0;
    state.tension = 0.22;
    state.bb = {
      spotName: spotName,
      lureX: 120,
      lureY: 298,
      targetY: Math.round(92 + (1 - state.castPower) * 76),
      flyT: 0,
      workTime: 0,
      twitch: 0,
      interest: 0,
      fish: fish,
      rings: [],
      strikeTimer: 0,
      fightT: 0
    };
    syncUI();
  }

  function bbRing(x, y, maxR, col) {
    if (!state.bb) return;
    state.bb.rings.push({ x: x, y: y, r: 2, maxR: maxR || 14, col: col || "ov_wake" });
  }

  function twitchLure() {
    if (state.view !== "bb" || !state.bb) return;
    if (state.fishPhase !== "bb_work") return;
    state.bb.twitch = 0.3;
    state.bb.lureY = Math.min(276, state.bb.lureY + 6);
    state.bb.interest += 0.42;
    bbRing(state.bb.lureX, state.bb.lureY, 13, "ov_wake");
    AudioSFX.playNibble();
  }

  function hookFish() {
    state.fishPhase = "reeling";
    state.reelProgress = 24;
    state.tension = 0.32;
    state.fishRunning = false;
    state.fishRunTimer = 1.0;
    AudioSFX.playBark();
    vibrate(35);
    if (state.bb) bbRing(state.bb.lureX, state.bb.lureY, 24, "shack_lamp");
    syncUI();
  }

  function returnToBoat(msg) {
    state.view = "boat";
    state.bb = null;
    state.fishPhase = "idle";
    state.input.primary = false;
    if (msg) {
      state.boat.bannerMsg = msg;
      state.boat.bannerTimer = 2.0;
    }
    syncUI();
  }

  function landCatch() {
    var caught = state.activeFish;
    if (!caught) { returnToBoat(); return; }
    var isPB = FishDB.recordCatch(save, caught);
    state.polaroidCatch = caught;
    state.polaroidTimer = 0;
    state.view = "boat";
    state.bb = null;
    state.fishPhase = "polaroid";
    state.boat.barkTimer = 2.0;
    AudioSFX.playCatch(isPB);
    setTimeout(function () { AudioSFX.playShutter(); }, 320);
    vibrate([30, 40, 80]);
    addHearts(136, 272, 5);
    syncUI();
  }

  function dismissPolaroid() {
    if (state.fishPhase !== "polaroid") return;
    var earned = state.polaroidCatch ? state.polaroidCatch.cash : 0;
    state.polaroidCatch = null;
    state.fishPhase = "idle";
    state.boat.bannerMsg = "EARNED +$" + earned + "! VISIT SHACK TO UPGRADE";
    state.boat.bannerTimer = 2.6;
    syncUI();
  }

  // =========================================================================
  // MAIN UPDATE LOOP
  // =========================================================================
  function update(dt) {
    state.time += dt;
    if (state.shackPetAnim > 0) state.shackPetAnim = Math.max(0, state.shackPetAnim - dt);

    // Floating hearts
    for (var hi = state.hearts.length - 1; hi >= 0; hi--) {
      var h = state.hearts[hi];
      h.life += dt;
      h.y += h.vy * dt;
      if (h.life >= h.maxLife) state.hearts.splice(hi, 1);
    }

    if (state.shackOpen) {
      Modes.renderShackScene(shackCtx, save, state.time, state.shackPetAnim);
    }

    // Update 3rd-person Jordan Lake boat
    if (state.view === "boat") {
      Modes.updateBoatMode(state.boat, dt, state.input);
      if (state.fishPhase === "casting") {
        state.castPower += state.castDir * dt * 1.45;
        if (state.castPower >= 1) { state.castPower = 1; state.castDir = -1; }
        if (state.castPower <= 0.1) { state.castPower = 0.1; state.castDir = 1; }
      } else if (state.fishPhase === "polaroid") {
        state.polaroidTimer += dt;
      }
      return;
    }

    // Update Overcast Underwater Lure View
    var bb = state.bb;
    if (!bb) return;
    for (var ri = bb.rings.length - 1; ri >= 0; ri--) {
      bb.rings[ri].r += dt * 26;
      if (bb.rings[ri].r >= bb.rings[ri].maxR) bb.rings.splice(ri, 1);
    }

    if (state.fishPhase === "bb_fly") {
      bb.flyT += dt * 1.9;
      bb.lureY = 298 + (bb.targetY - 298) * Math.min(1, bb.flyT);
      if (bb.flyT >= 1) {
        state.fishPhase = "bb_work";
        AudioSFX.playPlop();
        bbRing(bb.lureX, bb.lureY, 18, "ov_wake");
        syncUI();
      }
      return;
    }

    if (state.fishPhase === "bb_work") {
      bb.workTime += dt;
      if (bb.twitch > 0) bb.twitch = Math.max(0, bb.twitch - dt);

      if (state.input.primary) {
        bb.lureY += dt * 36;
        bb.lureX = 120 + Math.sin(state.time * 9) * 5;
        bb.interest += dt * 0.55;
        if (Math.random() < dt * 4) bbRing(bb.lureX, bb.lureY, 10, "ov_wat_sheen");
      } else {
        bb.lureX = 120 + Math.sin(state.time * 2.5) * 3;
      }

      // Move underwater fish shadows; target fish (#2) stalks the lure!
      var target = bb.fish[2];
      for (var fi = 0; fi < bb.fish.length; fi++) {
        var f = bb.fish[fi];
        f.phase += dt * 4;
        if (fi === 2 && (bb.interest > 0.35 || bb.workTime > 1.3)) {
          var dx = bb.lureX - f.x;
          var dy = bb.lureY - f.y;
          var d = Math.hypot(dx, dy) || 1;
          var spd = 28 + bb.interest * 16;
          f.x += (dx / d) * spd * dt;
          f.y += (dy / d) * spd * dt;
          f.alert = true;
          if (d < 16) {
            state.fishPhase = "strike";
            bb.strikeTimer = 2.6;
            AudioSFX.playStrike();
            vibrate([45, 30, 60]);
            bbRing(bb.lureX, bb.lureY, 26, "shack_lamp");
            syncUI();
            return;
          }
        } else {
          f.x += f.vx * dt;
          if (f.x < 32 || f.x > 208) f.vx *= -1;
        }
      }

      if (bb.lureY >= 302) {
        returnToBoat("REELED IN - CAST AGAIN");
      }
      return;
    }

    if (state.fishPhase === "strike") {
      bb.strikeTimer -= dt;
      bb.lureX = 120 + Math.sin(state.time * 36) * 4;
      if (bb.strikeTimer <= 0) {
        returnToBoat("FISH SPIT THE LURE!");
      }
      return;
    }

    if (state.fishPhase === "reeling") {
      bb.fightT += dt;
      var fight = state.activeFish ? state.activeFish.fight : 1.0;
      var assist = FishDB.getTensionAssist(save);

      state.fishRunTimer -= dt;
      if (state.fishRunTimer <= 0) {
        state.fishRunning = !state.fishRunning;
        state.fishRunTimer = state.fishRunning ? (0.65 + Math.random() * 0.55) : (0.9 + Math.random() * 0.9);
      }

      if (state.input.primary) {
        var tensionGain = (state.fishRunning ? 0.54 : 0.24) * fight * (1 - assist * 0.55);
        state.tension = Math.min(1, state.tension + tensionGain * dt);
        var pull = (state.fishRunning ? 10 : 28) * (1 + assist * 0.35);
        state.reelProgress = Math.min(100, state.reelProgress + pull * dt);
        state.reelSfxAcc += dt;
        if (state.reelSfxAcc > 0.14) {
          state.reelSfxAcc = 0;
          AudioSFX.playReelTick(state.tension);
        }
      } else {
        state.tension = Math.max(0.08, state.tension - 0.55 * dt);
        if (state.fishRunning) {
          state.reelProgress = Math.max(0, state.reelProgress - 9 * dt);
        }
      }

      // Move hooked fish closer to boat stern
      var hooked = bb.fish[2];
      bb.lureY = Math.round(280 - (1 - state.reelProgress / 100) * 185);
      bb.lureX = 120 + Math.sin(state.time * (state.fishRunning ? 18 : 7)) * (state.fishRunning ? 28 : 12);
      hooked.x = bb.lureX;
      hooked.y = bb.lureY;
      if (Math.random() < dt * 5) bbRing(bb.lureX, bb.lureY, 16, "ov_wake");

      if (state.tension >= 0.99) {
        AudioSFX.playLineSnap();
        vibrate(120);
        returnToBoat("LINE SNAPPED! EASE OFF ON RED");
        return;
      }
      if (state.reelProgress >= 100) {
        landCatch();
      }
    }
  }

  // =========================================================================
  // RENDERING
  // =========================================================================
  function renderUnderwaterView() {
    var bb = state.bb;
    // Overcast dark Jordan Lake top-down water
    GBA.fillGbaBandedSky(ctx, [
      [0, 80, "ov_wat_deep"],
      [80, 220, "ov_wat_mid"],
      [220, 400, "ov_wat_deep"]
    ], 0, 240, 8);

    // Subtle sunken cypress log & weeds
    GBA.rect(ctx, 22, 82, 54, 10, "ov_stump_0");
    GBA.rect(ctx, 24, 84, 48, 5, "ov_stump_1");
    GBA.ellipse(ctx, 196, 152, 22, 10, "ov_pine_0");

    // Water rings
    for (var ri = 0; ri < bb.rings.length; ri++) {
      var rg = bb.rings[ri];
      ctx.strokeStyle = GBA.c(rg.col);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Swimming fish silhouettes
    for (var fi = 0; fi < bb.fish.length; fi++) {
      var f = bb.fish[fi];
      var fw = Math.round(14 * f.size);
      var fh = Math.round(6 * f.size);
      GBA.ellipse(ctx, f.x, f.y, fw, fh, f.alert ? "out_char" : "ov_wat_deep");
      GBA.ellipse(ctx, f.x, f.y - 1, Math.max(4, fw - 3), Math.max(2, fh - 2), f.alert ? "ov_pine_2" : "ov_wat_mid");
    }

    // Fishing line from boat rod tip at bottom to lure
    ctx.strokeStyle = GBA.c("ov_wake");
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(120, 384);
    ctx.lineTo(bb.lureX, bb.lureY);
    ctx.stroke();

    // Crankbait Lure
    GBA.rect(ctx, Math.round(bb.lureX - 3), Math.round(bb.lureY - 4), 6, 8, "out_char");
    GBA.rect(ctx, Math.round(bb.lureX - 2), Math.round(bb.lureY - 3), 4, 6, state.fishPhase === "strike" ? "shack_lamp" : "yel_2");

    // Boat stern bow rail at very bottom
    GBA.rect(ctx, 0, 376, 240, 24, "boat_red_0");
    GBA.rect(ctx, 0, 376, 240, 3, "boat_crm");
    GBA.rect(ctx, 117, 362, 6, 22, "out_char");

    // Top HUD
    GBA.rect(ctx, 6, 6, 228, 22, "ov_wat_deep");
    ctx.strokeStyle = GBA.c("ov_wat_sheen");
    ctx.strokeRect(6.5, 6.5, 227, 21);
    GBA.drawText(ctx, bb.spotName, 12, 13, "ov_wake", 1, "left");

    if (state.fishPhase === "strike") {
      GBA.rect(ctx, 36, 36, 168, 24, "boat_red_1");
      ctx.strokeStyle = GBA.c("shack_lamp");
      ctx.strokeRect(36.5, 36.5, 167, 23);
      GBA.drawText(ctx, "STRIKE! TAP SET HOOK!", 120, 44, "shack_lamp", 1, "center");
    } else if (state.fishPhase === "reeling") {
      // Reel progress & tension bars
      GBA.rect(ctx, 12, 34, 216, 28, "ov_wat_deep");
      GBA.drawText(ctx, "REEL", 18, 39, "ov_wake", 1, "left");
      GBA.rect(ctx, 50, 39, 170, 7, "out_char");
      GBA.rect(ctx, 51, 40, Math.round(168 * (state.reelProgress / 100)), 5, "grn_3");

      GBA.drawText(ctx, state.fishRunning ? "RUN!" : "LINE", 18, 50, state.fishRunning ? "shack_ember" : "ov_mist", 1, "left");
      GBA.rect(ctx, 50, 50, 170, 7, "out_char");
      var tCol = state.tension > 0.78 ? "shack_ember" : (state.tension > 0.55 ? "shack_lamp" : "wat_3");
      GBA.rect(ctx, 51, 51, Math.round(168 * state.tension), 5, tCol);
    } else {
      GBA.drawText(ctx, "HOLD REEL OR TAP TWITCH!", 120, 356, "ov_mist", 1, "center");
    }
  }

  function renderCastMeter() {
    var mx = 34, my = 328, mw = 172, mh = 18;
    GBA.rect(ctx, mx - 2, my - 2, mw + 4, mh + 4, "out_char");
    GBA.rect(ctx, mx, my, mw, mh, "ov_wat_deep");
    GBA.rect(ctx, mx + 2, my + 2, Math.round((mw - 4) * state.castPower), mh - 4, "shack_lamp");
    GBA.drawText(ctx, "CAST POWER", 120, my - 11, "ov_wake", 1, "center");
  }

  function renderPolaroid() {
    var c = state.polaroidCatch;
    if (!c) return;
    ctx.fillStyle = "rgba(10, 16, 20, 0.72)";
    ctx.fillRect(0, 0, 240, 400);

    var px = 26, py = 64, pw = 188, ph = 248;
    GBA.rect(ctx, px - 2, py - 2, pw + 4, ph + 4, "out_char");
    GBA.rect(ctx, px, py, pw, ph, "crm_3");
    GBA.rect(ctx, px + 10, py + 12, pw - 20, 134, "ov_wat_mid");
    GBA.rect(ctx, px + 10, py + 12, pw - 20, 36, "ov_sky_1");

    FishDB.drawPixelFish(ctx, c.speciesId, 120, py + 84, 3.6);

    if (c.isPB) {
      GBA.rect(ctx, px + 16, py + 18, 56, 14, "boat_red_1");
      GBA.drawText(ctx, "NEW PB!", px + 44, py + 22, "shack_lamp", 1, "center");
    }
    if (c.toyBoosted) {
      GBA.rect(ctx, px + pw - 74, py + 18, 58, 14, "shack_wd_0");
      GBA.drawText(ctx, "TOY BIG+", px + pw - 45, py + 22, "shack_lamp", 1, "center");
    }

    GBA.drawText(ctx, c.name, 120, py + 158, "out_char", 1, "center");
    GBA.drawText(ctx, c.weightLabel + "  (" + c.inches + " IN)", 120, py + 174, "ov_wat_deep", 1, "center");
    GBA.drawText(ctx, c.spotLabel, 120, py + 190, "stn_0", 1, "center");

    GBA.rect(ctx, px + 34, py + 208, pw - 68, 24, "shack_wd_0");
    GBA.drawText(ctx, "EARNED +$" + c.cash, 120, py + 216, "shack_lamp", 1, "center");
  }

  function render() {
    if (state.view === "bb") {
      renderUnderwaterView();
      return;
    }
    Modes.renderBoatMode(ctx, state.boat, state.time, save, state.hearts);
    if (state.fishPhase === "casting") renderCastMeter();
    if (state.fishPhase === "polaroid") renderPolaroid();
  }

  // =========================================================================
  // COZY SHACK MODAL & UPGRADE SHOP
  // =========================================================================
  function updateShackStats() {
    var bigPct = Math.round(FishDB.getBigFishBoost(save, state.boat.petBuffTimer > 0) * 100);
    shackStats.textContent = "$" + (save.cash || 0) + " • BIG+" + bigPct + "%";
  }

  function renderShackShop() {
    updateShackStats();
    var cat = state.shackCat;
    var items = FishDB.SHOP[cat] || [];
    var ownedKey = cat === "tackle" ? "ownedTackle"
      : cat === "toys" ? "ownedToys"
      : cat === "outfits" ? "ownedOutfits"
      : "ownedDecor";
    var equipKey = cat === "tackle" ? "equippedRod"
      : cat === "toys" ? "equippedToy"
      : cat === "outfits" ? "equippedOutfit"
      : null;

    var owned = save[ownedKey] || [];
    shackList.innerHTML = "";
    for (var i = 0; i < items.length; i++) {
      (function (it) {
        var hasIt = owned.indexOf(it.id) >= 0;
        var isEquipped = equipKey ? save[equipKey] === it.id : hasIt;
        var row = document.createElement("div");
        row.className = "shack-item" + (isEquipped ? " equipped" : "");

        var info = document.createElement("div");
        info.className = "shack-item-info";
        info.innerHTML = '<div class="shack-item-name">' + it.name + '</div><div class="shack-item-desc">' + it.desc + '</div>';

        var btn = document.createElement("button");
        if (isEquipped) {
          btn.className = "shack-buy-btn equipped";
          btn.textContent = equipKey ? "EQUIPPED" : "OWNED";
        } else if (hasIt) {
          btn.className = "shack-buy-btn equip";
          btn.textContent = "EQUIP";
        } else if ((save.cash || 0) >= it.price) {
          btn.className = "shack-buy-btn";
          btn.textContent = "BUY $" + it.price;
        } else {
          btn.className = "shack-buy-btn locked";
          btn.textContent = "$" + it.price;
        }
        btn.addEventListener("click", function () {
          AudioSFX.unlock();
          var res = FishDB.buyOrEquip(save, cat, it.id);
          shackMsg.textContent = res.msg;
          if (res.ok) AudioSFX.playCatch(res.bought);
          renderShackShop();
          syncUI();
        });

        row.appendChild(info);
        row.appendChild(btn);
        shackList.appendChild(row);
      })(items[i]);
    }
  }

  function openShack() {
    AudioSFX.unlock();
    state.shackOpen = true;
    shackModal.classList.remove("hidden");
    shackMsg.textContent = "TAP CHARLOTTE TO PET • TOYS BOOST BIG FISH!";
    renderShackShop();
    Modes.renderShackScene(shackCtx, save, state.time, state.shackPetAnim);
  }

  function closeShack() {
    state.shackOpen = false;
    shackModal.classList.add("hidden");
    syncUI();
  }

  // =========================================================================
  // POLAROID ALBUM MODAL
  // =========================================================================
  function openAlbum() {
    AudioSFX.unlock();
    albumStats.textContent = (save.totalCatches || 0) + " CATCHES • $" + (save.cash || 0);
    albumGrid.innerHTML = "";
    if (!save.album || !save.album.length) {
      albumGrid.innerHTML = '<div class="album-empty">Steer out to a Jordan Lake cove, tap ANCHOR, and land your first fish!</div>';
    } else {
      for (var i = 0; i < save.album.length; i++) {
        var entry = save.album[i];
        var card = document.createElement("div");
        card.className = "polaroid-card";
        var mini = document.createElement("canvas");
        mini.width = 96;
        mini.height = 64;
        var mctx = mini.getContext("2d");
        mctx.imageSmoothingEnabled = false;
        GBA.rect(mctx, 0, 0, 96, 64, "ov_wat_mid");
        GBA.rect(mctx, 0, 0, 96, 20, "ov_sky_1");
        FishDB.drawPixelFish(mctx, entry.speciesId, 48, 36, 1.9);
        card.appendChild(mini);
        var cap = document.createElement("div");
        cap.className = "polaroid-cap";
        cap.innerHTML = "<strong>" + entry.name + "</strong><br>" + entry.weightLabel + (entry.cash ? " • +$" + entry.cash : "");
        card.appendChild(cap);
        albumGrid.appendChild(card);
      }
    }
    albumModal.classList.remove("hidden");
  }

  function closeAlbum() {
    albumModal.classList.add("hidden");
  }

  // =========================================================================
  // INPUT BINDINGS (Instant Touch + Mouse + Keyboard)
  // =========================================================================
  function bindHoldButton(el, onDown, onUp) {
    function down(e) {
      e.preventDefault();
      AudioSFX.unlock();
      el.classList.add("pressed");
      onDown();
    }
    function up(e) {
      e.preventDefault();
      el.classList.remove("pressed");
      onUp();
    }
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointerleave", up);
  }

  bindHoldButton(btnBoatLeft, function () { state.input.left = true; }, function () { state.input.left = false; });
  bindHoldButton(btnBoatRight, function () { state.input.right = true; }, function () { state.input.right = false; });

  // Fixed ANCHOR button: instant pointerdown so mobile taps ALWAYS work!
  btnBoatAnchor.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    handleAnchorToggle();
  });

  btnUnanchor.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    handleAnchorToggle();
  });

  bindHoldButton(btnPrimary, function () {
    state.input.primary = true;
    startCast();
  }, function () {
    state.input.primary = false;
    releaseCast();
  });

  btnPet.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    if (state.view === "bb") {
      twitchLure();
    } else {
      petCharlotte(false);
    }
  });

  // Canvas interactions: tap Charlotte on the boat to pet her, or steer / cast!
  canvas.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    AudioSFX.unlock();
    var rect = canvas.getBoundingClientRect();
    var cx = ((e.clientX - rect.left) / rect.width) * 240;
    var cy = ((e.clientY - rect.top) / rect.height) * 400;

    if (state.fishPhase === "polaroid") {
      dismissPolaroid();
      return;
    }

    if (state.view === "bb") {
      state.input.primary = true;
      if (state.fishPhase === "strike") hookFish();
      return;
    }

    // Tap Charlotte right on the boat deck to pet her!
    if (Modes.isTapOnCharlotte(cx, cy)) {
      petCharlotte(false);
      return;
    }

    if (!state.boat.anchored) {
      if (cx < 110) state.input.left = true;
      else if (cx > 130) state.input.right = true;
    } else {
      state.input.primary = true;
      startCast();
    }
  });

  function releaseCanvas() {
    state.input.left = false;
    state.input.right = false;
    if (state.input.primary) {
      state.input.primary = false;
      releaseCast();
    }
  }
  canvas.addEventListener("pointerup", releaseCanvas);
  canvas.addEventListener("pointercancel", releaseCanvas);

  // Top bar & Modals
  tabBoat.addEventListener("click", function () {
    closeShack();
    closeAlbum();
  });
  btnShack.addEventListener("click", openShack);
  btnCloseShack.addEventListener("click", closeShack);
  shackModal.addEventListener("click", function (e) {
    if (e.target === shackModal) closeShack();
  });
  shackCanvas.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    petCharlotte(true);
  });

  for (var si = 0; si < shackTabs.length; si++) {
    shackTabs[si].addEventListener("click", function () {
      state.shackCat = this.getAttribute("data-cat");
      for (var j = 0; j < shackTabs.length; j++) {
        shackTabs[j].classList.toggle("active", shackTabs[j] === this);
      }
      renderShackShop();
    });
  }

  btnAlbum.addEventListener("click", openAlbum);
  btnCloseAlbum.addEventListener("click", closeAlbum);
  albumModal.addEventListener("click", function (e) {
    if (e.target === albumModal) closeAlbum();
  });

  btnSfx.addEventListener("click", function () {
    var m = AudioSFX.toggleMute();
    btnSfx.textContent = m ? "SFX:OFF" : "SFX:ON";
    btnSfx.classList.toggle("muted", m);
  });

  // Keyboard support (Desktop)
  global.addEventListener("keydown", function (e) {
    if (e.repeat) return;
    AudioSFX.unlock();
    if (e.code === "ArrowLeft" || e.code === "KeyA") state.input.left = true;
    else if (e.code === "ArrowRight" || e.code === "KeyD") state.input.right = true;
    else if (e.code === "Space") {
      e.preventDefault();
      if (!state.boat.anchored && state.view === "boat") {
        handleAnchorToggle();
      } else {
        state.input.primary = true;
        startCast();
      }
    } else if (e.code === "KeyB") {
      if (state.boat.anchored || state.view === "bb") handleAnchorToggle();
    } else if (e.code === "KeyT") {
      if (state.view === "bb") twitchLure();
      else petCharlotte(false);
    } else if (e.code === "KeyS") {
      if (state.shackOpen) closeShack(); else openShack();
    } else if (e.code === "KeyP") {
      openAlbum();
    }
  });
  global.addEventListener("keyup", function (e) {
    if (e.code === "ArrowLeft" || e.code === "KeyA") state.input.left = false;
    else if (e.code === "ArrowRight" || e.code === "KeyD") state.input.right = false;
    else if (e.code === "Space") {
      if (state.input.primary) {
        state.input.primary = false;
        releaseCast();
      }
    }
  });

  // Main RAF loop
  var lastTs = 0;
  function frame(ts) {
    var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    update(dt);
    render();
    global.requestAnimationFrame(frame);
  }

  syncUI();
  global.requestAnimationFrame(frame);
})(window);
