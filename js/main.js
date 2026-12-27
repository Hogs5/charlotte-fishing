/* Charlotte & the Creek / Sunset Dock — Main GBA Engine & Tactile 1-Hand Loop */
(function (global) {
  "use strict";

  var canvas = document.getElementById("gameCanvas");
  var ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  // Pre-rendered cached v5 Sweet Spot backdrops (60fps!)
  var creekBackdrop = Scenes.createCreekBackdrop();
  var dockBackdrop = Scenes.createDockBackdrop();

  // Persistent save data
  var save = FishDB.loadSave();

  // DOM Elements
  var tabs = document.querySelectorAll(".gba-tab[data-mode]");
  var btnAlbum = document.getElementById("btnAlbum");
  var btnSfx = document.getElementById("btnSfx");
  var ctrlFishing = document.getElementById("ctrlFishing");
  var ctrlBoat = document.getElementById("ctrlBoat");
  var ctrlTrail = document.getElementById("ctrlTrail");
  var btnPrimary = document.getElementById("btnPrimary");
  var btnBall = document.getElementById("btnBall");
  var btnTreat = document.getElementById("btnTreat");
  var btnBoatLeft = document.getElementById("btnBoatLeft");
  var btnBoatAnchor = document.getElementById("btnBoatAnchor");
  var btnBoatRight = document.getElementById("btnBoatRight");
  var btnTrailCall = document.getElementById("btnTrailCall");
  var btnTrailWalk = document.getElementById("btnTrailWalk");
  var btnTrailFish = document.getElementById("btnTrailFish");
  var albumModal = document.getElementById("albumModal");
  var albumGrid = document.getElementById("albumGrid");
  var albumStats = document.getElementById("albumStats");
  var btnCloseAlbum = document.getElementById("btnCloseAlbum");

  // Main Game State
  var state = {
    mode: "creek", // creek | dock | boat | trail
    creekSpotName: "MORGAN CREEK",
    dockSpotName: "FARRINGTON PT",
    time: 0,

    // Fishing sub-state: idle | casting | flying | waiting | strike | reeling | polaroid
    fishPhase: "idle",
    castPower: 0,
    castDir: 1,
    bobber: { x: 64, y: 245, startX: 64, startY: 140, targetX: 118, targetY: 262, t: 0, bob: 0 },
    waitTimer: 0,
    nibbleTimer: 0,
    strikeTimer: 0,
    activeFish: null,
    reelProgress: 0,  // 0..100
    tension: 0.25,    // 0..1 (0.35..0.72 = gold sweet spot, >0.85 = red danger)
    fishRunning: false,
    fishRunTimer: 0,
    reelSfxAcc: 0,
    snagChanceTriggered: false,
    polaroidCatch: null,
    polaroidTimer: 0,

    // Animated ambient objects
    swimFish: [
      { x: 68, y: 318, vx: 7, size: 1.0 },
      { x: 184, y: 334, vx: -6, size: 1.15 },
      { x: 128, y: 274, vx: 5, size: 0.85 }
    ],
    ripples: [],
    splashes: [],
    hearts: [],
    fireflies: [],

    // Active Charlotte partner state
    charlotte: {
      x: 184, y: 194,
      homeX: 184, homeY: 194,
      frame: 1,
      flip: false,
      action: "point", // idle | point | bark | fetch | softball
      actionTimer: 4.0,
      hotspotTimer: 12.0,
      fetch: "none" // none | chase | carry
    },
    hotspot: { active: true, x: 132, y: 246, timer: 16 },
    softball: { active: false, x: 160, y: 180, z: 0, phase: "idle", inWater: false, bounces: 0, t: 0 },

    // Toast banner
    toast: "MORGAN CREEK - JORDAN LAKE, NC",
    toastTimer: 3.2,

    // Exploration modes
    boat: null,
    trail: null,

    // Input flags
    input: { primary: false, left: false, right: false, walk: false },

    // Isometric shoreline vs SNES Black Bass lure view
    view: "iso", // iso | tobb | bb | toiso
    viewT: 0,
    throwAim: false,
    bb: null
  };

  // Seed fireflies for Farrington Point Dock
  for (var fi = 0; fi < 14; fi++) {
    state.fireflies.push({
      x: 20 + Math.random() * 200,
      y: 150 + Math.random() * 195,
      phase: Math.random() * Math.PI * 2,
      speed: 0.6 + Math.random() * 0.9
    });
  }

  function vibrate(ms) {
    if (navigator.vibrate) {
      try { navigator.vibrate(ms); } catch (e) {}
    }
  }

  function showToast(msg, dur) {
    state.toast = msg;
    state.toastTimer = dur || 2.4;
  }

  function addRipple(x, y, maxR, col) {
    state.ripples.push({ x: x, y: y, r: 2, maxR: maxR || 14, col: col || "wat_4" });
  }

  function addSplash(x, y, count) {
    var n = count || 8;
    for (var i = 0; i < n; i++) {
      var ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
      var spd = 18 + Math.random() * 34;
      state.splashes.push({
        x: x, y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.45 + Math.random() * 0.25
      });
    }
  }

  function addHearts(x, y, count) {
    var n = count || 3;
    for (var i = 0; i < n; i++) {
      state.hearts.push({
        x: x + (Math.random() * 18 - 9),
        y: y - 24 - Math.random() * 10,
        vy: -18 - Math.random() * 10,
        life: 1.1 + Math.random() * 0.4
      });
    }
  }

  function setMode(newMode, opts) {
    AudioSFX.unlock();
    state.mode = newMode;
    state.input.primary = false;
    state.input.left = false;
    state.input.right = false;
    state.input.walk = false;
    state.view = "iso";
    state.viewT = 0;
    state.throwAim = false;
    state.bb = null;
    state.softball.active = false;
    state.charlotte.fetch = "none";

    if (newMode === "creek") {
      if (opts && opts.spotName) state.creekSpotName = opts.spotName;
      state.fishPhase = "idle";
      state.charlotte.homeX = 184;
      state.charlotte.homeY = 194;
      state.charlotte.x = 184;
      state.charlotte.y = 194;
      state.charlotte.frame = 1;
      state.charlotte.action = "point";
      state.charlotte.actionTimer = 4.5;
      state.hotspot = { active: true, x: 132, y: 246, timer: 18 };
      showToast(state.creekSpotName + " - JORDAN LAKE!", 2.6);
    } else if (newMode === "dock") {
      if (opts && opts.spotName) state.dockSpotName = opts.spotName;
      state.fishPhase = "idle";
      state.charlotte.homeX = 166;
      state.charlotte.homeY = 266;
      state.charlotte.x = 166;
      state.charlotte.y = 266;
      state.charlotte.frame = 5;
      state.charlotte.action = "idle";
      state.hotspot = { active: true, x: 176, y: 214, timer: 18 };
      showToast(state.dockSpotName + " - SUNSET BITE!", 2.6);
    } else if (newMode === "boat") {
      var dest = (opts && opts.dest) || (state.boat && state.boat.destSpot === "dock" ? "creek" : "dock");
      state.boat = Modes.createBoatMode(dest);
      AudioSFX.playBoatSplash();
    } else if (newMode === "trail") {
      var nextCreek = state.creekSpotName === "MORGAN CREEK" ? "NEW HOPE CREEK" : "MORGAN CREEK";
      state.trail = Modes.createTrailMode(nextCreek);
    }

    syncUI();
  }

  function inBlackBass() {
    return state.view === "bb" || state.view === "tobb" || state.view === "toiso";
  }

  function syncUI() {
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].classList.toggle("active", tabs[i].getAttribute("data-mode") === state.mode);
    }
    ctrlFishing.classList.toggle("hidden", state.mode !== "creek" && state.mode !== "dock");
    ctrlBoat.classList.toggle("hidden", state.mode !== "boat");
    ctrlTrail.classList.toggle("hidden", state.mode !== "trail");

    var bb = state.view === "bb" || state.view === "tobb";
    btnBall.classList.toggle("aiming", !!state.throwAim && !bb);
    if (bb) {
      btnBall.textContent = "PULL IN";
      btnTreat.textContent = "TWITCH";
    } else {
      btnBall.innerHTML = '<span class="btn-icon">●</span> BALL';
      btnTreat.innerHTML = '<span class="btn-icon">♥</span> TREAT';
    }

    btnPrimary.classList.remove("strike-pulse", "reel-mode");
    if (state.fishPhase === "polaroid") {
      btnPrimary.textContent = "KEEP PHOTO";
    } else if (state.fishPhase === "idle") {
      btnPrimary.textContent = "HOLD: CAST";
    } else if (state.fishPhase === "casting") {
      btnPrimary.textContent = "RELEASE!";
    } else if (state.fishPhase === "bb_enter" || state.fishPhase === "bb_fly") {
      btnPrimary.textContent = "CASTING...";
    } else if (state.fishPhase === "bb_work") {
      btnPrimary.textContent = "HOLD: REEL";
      btnPrimary.classList.add("reel-mode");
    } else if (state.fishPhase === "flying" || state.fishPhase === "waiting") {
      btnPrimary.textContent = "WAITING...";
    } else if (state.fishPhase === "strike") {
      btnPrimary.textContent = "SET HOOK!";
      btnPrimary.classList.add("strike-pulse");
    } else if (state.fishPhase === "reeling") {
      btnPrimary.textContent = "HOLD: REEL";
      btnPrimary.classList.add("reel-mode");
    }
  }

  // =========================================================================
  // FISHING GAMEPLAY ACTIONS
  // =========================================================================
  function startCast() {
    if (state.mode !== "creek" && state.mode !== "dock") return;
    if (state.throwAim) {
      state.throwAim = false;
      syncUI();
    }
    if (state.fishPhase === "polaroid") {
      dismissPolaroid();
      return;
    }
    if (state.view !== "iso") {
      if (state.fishPhase === "strike") hookFish();
      return;
    }
    if (state.fishPhase === "idle") {
      state.fishPhase = "casting";
      state.castPower = 0.08;
      state.castDir = 1;
      syncUI();
    } else if (state.fishPhase === "strike") {
      hookFish();
    } else if (state.fishPhase === "waiting") {
      state.fishPhase = "idle";
      showToast("REELED IN - CAST AGAIN", 1.2);
      syncUI();
    }
  }

  function releaseCast() {
    if (state.fishPhase !== "casting") return;
    AudioSFX.playCast();
    state.fishPhase = "bb_enter";
    state.view = "tobb";
    state.viewT = 0;
    state.throwAim = false;
    syncUI();
  }

  function landBobber() {
    state.fishPhase = "waiting";
    AudioSFX.playPlop();
    addRipple(state.bobber.x, state.bobber.y, 16, "wat_4");
    addSplash(state.bobber.x, state.bobber.y, 6);

    var nearHotspot = state.hotspot.active &&
      Math.hypot(state.bobber.x - state.hotspot.x, state.bobber.y - state.hotspot.y) < 34;
    var nearLog = state.mode === "creek" &&
      Math.hypot(state.bobber.x - 86, state.bobber.y - 275) < 36;

    var bonus = nearHotspot || nearLog;
    if (nearHotspot) {
      showToast("BULLSEYE! CHARLOTTE'S HOTSPOT!", 1.8);
      state.charlotte.action = "bark";
      state.charlotte.frame = state.mode === "dock" ? 5 : 2;
      state.charlotte.actionTimer = 1.4;
      AudioSFX.playBark();
    } else if (nearLog) {
      showToast("RIGHT BY THE BASS LOG!", 1.5);
    }

    var spotLabel = state.mode === "dock" ? state.dockSpotName : state.creekSpotName;
    state.activeFish = FishDB.rollCatch(state.mode, bonus, spotLabel);
    state.waitTimer = bonus ? (1.2 + Math.random() * 1.1) : (1.8 + Math.random() * 1.8);
    state.nibbleTimer = state.waitTimer * 0.55;
    state.snagChanceTriggered = false;
    syncUI();
  }

  function triggerStrike() {
    state.fishPhase = "strike";
    state.strikeTimer = 2.6;
    AudioSFX.playStrike();
    vibrate([45, 30, 60]);
    addRipple(state.bobber.x, state.bobber.y, 22, "crm_3");
    addSplash(state.bobber.x, state.bobber.y, 12);
    state.charlotte.action = "bark";
    state.charlotte.frame = state.mode === "dock" ? 5 : 2;
    state.charlotte.actionTimer = 2.2;
    showToast("STRIKE! TAP TO SET HOOK!", 2.2);
    syncUI();
  }

  function hookFish() {
    state.fishPhase = "reeling";
    state.reelProgress = 22;
    state.tension = 0.34;
    state.fishRunning = false;
    state.fishRunTimer = 1.1;
    AudioSFX.playBark();
    vibrate(35);
    addSplash(state.bobber.x, state.bobber.y, 10);
    showToast("HOOKED! HOLD REEL - WATCH RED!", 2.0);
    syncUI();
  }

  function landCatch() {
    var caught = state.activeFish;
    if (!caught) return;
    var isPB = FishDB.recordCatch(save, caught);
    state.polaroidCatch = caught;
    state.polaroidTimer = 0;
    state.fishPhase = "polaroid";
    AudioSFX.playCatch(isPB);
    setTimeout(function () { AudioSFX.playShutter(); }, 340);
    vibrate([30, 40, 80]);
    addHearts(state.charlotte.x, state.charlotte.y, 4);
    state.charlotte.action = "bark";
    state.charlotte.frame = state.mode === "dock" ? 5 : 2;
    state.charlotte.actionTimer = 2.5;
    spawnHotspot();
    syncUI();
  }

  function dismissPolaroid() {
    state.polaroidCatch = null;
    state.fishPhase = "idle";
    if (state.view === "bb") {
      state.view = "toiso";
      state.viewT = 0;
    } else {
      state.view = "iso";
      state.bb = null;
    }
    syncUI();
  }

  function returnToShore(msg) {
    state.polaroidCatch = null;
    state.fishPhase = "idle";
    state.input.primary = false;
    if (state.view === "bb" || state.view === "tobb") {
      state.view = "toiso";
      state.viewT = 0;
    } else {
      state.view = "iso";
      state.bb = null;
    }
    if (msg) showToast(msg, 1.6);
    syncUI();
  }

  function spawnHotspot() {
    if (state.mode === "creek") {
      var spots = [[132, 246], [88, 294], [176, 276], [108, 238]];
      var pick = spots[Math.floor(Math.random() * spots.length)];
      state.hotspot = { active: true, x: pick[0], y: pick[1], timer: 20 };
      state.charlotte.action = "point";
      state.charlotte.frame = 1;
      state.charlotte.actionTimer = 4.5;
    } else if (state.mode === "dock") {
      var dspots = [[176, 214], [198, 198], [156, 204]];
      var dpick = dspots[Math.floor(Math.random() * dspots.length)];
      state.hotspot = { active: true, x: dpick[0], y: dpick[1], timer: 20 };
    }
  }

  function isWaterAt(x, y) {
    if (state.mode === "creek") {
      return y > Scenes.creekShoreY(x) + 12;
    }
    if (state.mode === "dock") {
      if (y < 146) return false;
      var pts = [[18, 244], [114, 212], [240, 278], [240, 392], [18, 266]];
      var inside = false;
      for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        var xi = pts[i][0], yi = pts[i][1];
        var xj = pts[j][0], yj = pts[j][1];
        var hit = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 0.0001) + xi);
        if (hit) inside = !inside;
      }
      return !inside;
    }
    return false;
  }

  function tossSoftball() {
    AudioSFX.unlock();
    if (state.mode !== "creek" && state.mode !== "dock") return;
    if (state.view !== "iso") return;
    if (state.fishPhase === "polaroid") return;
    if (state.throwAim) {
      state.throwAim = false;
      showToast("THROW CANCELLED", 1.1);
      syncUI();
      return;
    }
    state.throwAim = true;
    showToast("TAP ANYWHERE TO THROW BALL!", 4.0);
    syncUI();
  }

  function throwSoftballTo(tx, ty) {
    tx = Math.max(8, Math.min(232, tx));
    ty = Math.max(36, Math.min(360, ty));
    var startX = state.mode === "creek" ? 96 : 94;
    var startY = state.mode === "creek" ? 150 : 222;
    var dist = Math.hypot(tx - startX, ty - startY);
    state.throwAim = false;
    state.softball = {
      active: true,
      phase: "fly",
      x: startX,
      y: startY,
      sx: startX,
      sy: startY,
      tx: tx,
      ty: ty,
      z: 8,
      t: 0,
      dur: Math.max(0.42, Math.min(0.95, dist / 220)),
      arc: 28 + dist * 0.12,
      inWater: isWaterAt(tx, ty),
      bounces: 0,
      vz: 0,
      settled: false
    };
    state.charlotte.fetch = "chase";
    state.charlotte.action = "softball";
    state.charlotte.frame = 4;
    state.charlotte.actionTimer = 99;
    AudioSFX.playSoftball();
    showToast(state.softball.inWater ? "SPLASH! CHARLOTTE'S ON IT!" : "FETCH, CHARLOTTE!", 1.4);
    syncUI();
  }

  function updateSoftball(dt) {
    var sb = state.softball;
    var ch = state.charlotte;
    if (!sb.active && ch.fetch === "none") return false;

    if (sb.active && sb.phase === "fly") {
      sb.t += dt / sb.dur;
      var t = Math.min(1, sb.t);
      sb.x = sb.sx + (sb.tx - sb.sx) * t;
      sb.y = sb.sy + (sb.ty - sb.sy) * t;
      sb.z = 8 + Math.sin(t * Math.PI) * sb.arc;
      if (t >= 1) {
        sb.x = sb.tx;
        sb.y = sb.ty;
        sb.z = 0;
        if (sb.inWater) {
          sb.phase = "float";
          AudioSFX.playPlop();
          addSplash(sb.x, sb.y, 10);
          addRipple(sb.x, sb.y, 16, "crm_3");
        } else {
          sb.phase = "bounce";
          sb.bounces = 0;
          sb.vz = 62;
        }
      }
    } else if (sb.active && sb.phase === "bounce") {
      sb.vz -= 220 * dt;
      sb.z += sb.vz * dt;
      if (sb.z <= 0) {
        sb.z = 0;
        sb.bounces += 1;
        if (sb.bounces >= 3 || sb.vz > -18) {
          sb.phase = "rest";
          sb.vz = 0;
        } else {
          sb.vz = Math.abs(sb.vz) * 0.48;
        }
      }
    } else if (sb.active && sb.phase === "float") {
      sb.z = 1 + Math.sin(state.time * 5.2) * 1.4;
    }

    if (ch.fetch === "chase") {
      var dx = sb.x - ch.x;
      var dy = sb.y - ch.y;
      var dist = Math.hypot(dx, dy);
      var wading = isWaterAt(ch.x, ch.y + 2);
      ch.frame = wading ? 3 : 4;
      ch.flip = dx < 0;
      if (dist > 8) {
        var spd = wading ? 48 : 78;
        ch.x += (dx / dist) * spd * dt;
        ch.y += (dy / dist) * spd * dt;
      } else if (sb.phase !== "fly") {
        sb.active = false;
        ch.fetch = "carry";
        ch.frame = 6;
        AudioSFX.playChirp();
        addHearts(ch.x, ch.y, 2);
        showToast("GOT IT!", 1.0);
      }
    } else if (ch.fetch === "carry") {
      var hx = ch.homeX - ch.x;
      var hy = ch.homeY - ch.y;
      var hd = Math.hypot(hx, hy);
      ch.frame = 6;
      ch.flip = hx < 0;
      if (hd > 6) {
        ch.x += (hx / hd) * 58 * dt;
        ch.y += (hy / hd) * 58 * dt;
      } else {
        ch.x = ch.homeX;
        ch.y = ch.homeY;
        ch.fetch = "none";
        ch.action = "bark";
        ch.frame = state.mode === "dock" ? 5 : 2;
        ch.actionTimer = 1.6;
        ch.flip = false;
        save.bond = Math.min(99, (save.bond || 3) + 1);
        FishDB.writeSave(save);
        addHearts(ch.x, ch.y, 3);
        showToast("GOOD GIRL! BOND +1", 1.6);
      }
    }
    return ch.fetch !== "none" || sb.active;
  }

  function giveTreat() {
    AudioSFX.unlock();
    if (state.mode !== "creek" && state.mode !== "dock") return;
    AudioSFX.playTreat();
    save.bond = Math.min(99, (save.bond || 3) + 1);
    FishDB.writeSave(save);
    state.charlotte.action = "bark";
    state.charlotte.frame = state.mode === "dock" ? 5 : 2;
    state.charlotte.actionTimer = 1.8;
    addHearts(state.charlotte.x, state.charlotte.y, 4);
    showToast("EASY GIRL! BOND +1", 1.6);
  }

  // =========================================================================
  // POLAROID ALBUM MODAL
  // =========================================================================
  function openAlbum() {
    AudioSFX.unlock();
    albumGrid.innerHTML = "";
    var uniqueCount = Object.keys(save.pbs || {}).length;
    albumStats.textContent = save.totalCatches + " CATCHES • " + uniqueCount + "/12 SPECIES";

    if (!save.album || save.album.length === 0) {
      var empty = document.createElement("div");
      empty.className = "album-empty";
      empty.textContent = "NO POLAROIDS YET! CAST INTO MORGAN CREEK OR FARRINGTON POINT TO LAND YOUR FIRST JORDAN LAKE TROPHY WITH CHARLOTTE!";
      albumGrid.appendChild(empty);
    } else {
      for (var i = 0; i < save.album.length; i++) {
        var entry = save.album[i];
        var card = document.createElement("div");
        card.className = "polaroid-card";

        var thumb = document.createElement("canvas");
        thumb.width = 84;
        thumb.height = 64;
        var tctx = thumb.getContext("2d");
        tctx.imageSmoothingEnabled = false;
        Scenes.drawPolaroidPhotoContents(tctx, 0, 0, 84, 64, entry);

        var nameRow = document.createElement("div");
        nameRow.className = "polaroid-name";
        nameRow.innerHTML = "<span>" + entry.name + "</span>" + (entry.isPB ? '<span class="polaroid-pb">PB</span>' : "");

        var meta = document.createElement("div");
        meta.className = "polaroid-meta";
        meta.textContent = entry.weightLabel + " • " + entry.inches + " IN • " + (entry.spotLabel || "JORDAN LK");

        card.appendChild(thumb);
        card.appendChild(nameRow);
        card.appendChild(meta);
        albumGrid.appendChild(card);
      }
    }
    albumModal.classList.remove("hidden");
  }

  function closeAlbum() {
    albumModal.classList.add("hidden");
  }

  // =========================================================================
  // MAIN UPDATE LOOP
  // =========================================================================
  function speciesShadowSize(id) {
    if (id === "bluegill" || id === "warmouth") return 0.72;
    if (id === "black_crappie" || id === "white_crappie") return 0.95;
    if (id === "channel_cat") return 1.35;
    if (id === "striped_bass" || id === "night_striper" || id === "spotted_gar") return 1.55;
    if (id === "golden_lunker" || id === "trophy_bass") return 1.4;
    return 1.2;
  }

  function beginBlackBass() {
    var isDock = state.mode === "dock";
    var spotLabel = isDock ? state.dockSpotName : state.creekSpotName;
    var nearHotspot = state.hotspot && state.hotspot.active;
    state.activeFish = FishDB.rollCatch(state.mode, !!nearHotspot, spotLabel);
    var ids = isDock
      ? ["white_crappie", "trophy_bass", "channel_cat", "night_striper"]
      : ["bluegill", "black_crappie", "largemouth", "striped_bass"];
    var homes = [[62, 104], [176, 112], [150, 176], [86, 188]];
    var fish = [];
    for (var i = 0; i < 3; i++) {
      var id = i === 2 ? state.activeFish.speciesId : ids[i];
      fish.push({
        x: homes[i][0],
        y: homes[i][1],
        hx: homes[i][0],
        hy: homes[i][1],
        vx: i === 1 ? -8 : 8,
        size: speciesShadowSize(id),
        kind: id.indexOf("cat") >= 0 ? "cat" : "fish",
        speciesId: id,
        phase: i * 1.7,
        mode: "emerge",
        alert: false,
        hidden: false
      });
    }
    state.bb = {
      isDock: isDock,
      lureX: 120,
      lureY: 300,
      lureVisible: true,
      lureMoving: false,
      flyT: 0,
      tension: 0.22,
      rodBend: 0.05,
      fishSide: 0,
      cameo: "idle",
      strikeFlash: 0,
      fish: fish,
      rings: [],
      leap: null,
      workTime: 0,
      twitch: 0,
      interest: 0,
      fightT: 0,
      leapTimer: 2.4,
      tipX: 126,
      tipY: 292
    };
    state.fishPhase = "bb_fly";
    state.reelProgress = 0;
    state.tension = 0.22;
    state.snagChanceTriggered = false;
    showToast(isDock ? "WORK THE LURE BY THE DOCK LIGHTS" : "WATCH THE BASS LOG...", 2.0);
    syncUI();
  }

  function bbRing(x, y, maxR, col) {
    if (!state.bb) return;
    state.bb.rings.push({ x: x, y: y, r: 2, maxR: maxR || 14, col: col || "crm_3" });
  }

  function twitchLure() {
    if (state.view !== "bb" || !state.bb) return;
    if (state.fishPhase !== "bb_work") return;
    state.bb.twitch = 0.28;
    state.bb.lureY = Math.max(70, state.bb.lureY - 7);
    state.bb.interest += 0.35;
    bbRing(state.bb.lureX, state.bb.lureY, 12, "crm_3");
    AudioSFX.playNibble();
  }

  function bbStrike() {
    if (!state.bb) return;
    state.fishPhase = "strike";
    state.strikeTimer = 2.8;
    state.bb.strikeFlash = 1.2;
    state.bb.cameo = "strike";
    state.bb.rodBend = 0.72;
    AudioSFX.playStrike();
    AudioSFX.playBark();
    vibrate([45, 30, 60]);
    bbRing(state.bb.lureX, state.bb.lureY, 24, "crm_3");
    showToast("STRIKE! TAP TO SET HOOK!", 2.2);
    syncUI();
  }

  function updateBlackBass(dt) {
    var bb = state.bb;
    if (!bb) return;

    for (var ri = bb.rings.length - 1; ri >= 0; ri--) {
      bb.rings[ri].r += dt * 18;
      if (bb.rings[ri].r >= bb.rings[ri].maxR) bb.rings.splice(ri, 1);
    }
    if (bb.strikeFlash > 0) bb.strikeFlash -= dt;
    if (bb.twitch > 0) bb.twitch -= dt;

    if (state.fishPhase === "bb_fly") {
      bb.flyT += dt * 1.8;
      var t = Math.min(1, bb.flyT);
      bb.lureX = 120 + Math.sin(t * Math.PI) * 8;
      bb.lureY = 300 + (86 - 300) * t - Math.sin(t * Math.PI) * 18;
      bb.rodBend = 0.08;
      if (t >= 1) {
        bb.lureX = 118;
        bb.lureY = 86;
        state.fishPhase = "bb_work";
        AudioSFX.playPlop();
        bbRing(bb.lureX, bb.lureY, 16, "crm_3");
        showToast("HOLD REEL OR TWITCH THE LURE", 1.8);
        syncUI();
      }
    }

    var lureMoving = false;
    if (state.fishPhase === "bb_work") {
      bb.workTime += dt;
      bb.cameo = bb.interest > 0.6 ? "nibble" : "idle";
      if (state.input.primary) {
        bb.lureY += 26 * dt;
        bb.lureX += Math.sin(state.time * 3.2) * 8 * dt;
        lureMoving = true;
        bb.interest += dt * 0.25;
        state.reelSfxAcc += dt;
        if (state.reelSfxAcc > 0.12) {
          state.reelSfxAcc = 0;
          AudioSFX.playReelTick(0.3);
        }
      } else {
        bb.lureY += 3 * dt;
      }
      if (bb.twitch > 0) {
        bb.lureX += Math.sin(state.time * 30) * 18 * dt;
        lureMoving = true;
      }
      bb.lureX = Math.max(24, Math.min(216, bb.lureX));
      bb.rodBend = lureMoving ? 0.18 : 0.06;

      var stalker = null;
      var best = 1e9;
      for (var i = 0; i < bb.fish.length; i++) {
        var f = bb.fish[i];
        if (bb.workTime < 0.6 + i * 0.45) {
          f.mode = "emerge";
          f.x += (f.hx + (i - 1) * 10 - f.x) * dt * 0.4;
          continue;
        }
        f.mode = "follow";
        f.alert = true;
        var tx = bb.lureX + (i - 1) * 16;
        var ty = bb.lureY + 16 + i * 8;
        var dx = tx - f.x;
        var dy = ty - f.y;
        var dist = Math.hypot(dx, dy) || 1;
        var spd = 22 + i * 4 + bb.interest * 6;
        f.x += (dx / dist) * spd * dt;
        f.y += (dy / dist) * spd * dt;
        f.vx = dx;
        var dLure = Math.hypot(f.x - bb.lureX, f.y - bb.lureY);
        if (dLure < best) { best = dLure; stalker = f; }
      }
      bb.stalkDist = best;
      if (stalker && bb.workTime > 3.2 && (best < 26 || bb.workTime > 6.4)) {
        stalker.hidden = true;
        bbStrike();
      }
      if (bb.lureY >= 312) {
        returnToShore("NO BITE - CAST AGAIN");
        return;
      }
    }

    bb.lureMoving = lureMoving;

    if (state.fishPhase === "strike") {
      state.strikeTimer -= dt;
      bb.rodBend = 0.78;
      bb.lureY += Math.sin(state.time * 26) * 8 * dt;
      bb.cameo = "strike";
      if (state.input.primary) {
        hookFish();
      } else if (state.strikeTimer <= 0) {
        returnToShore("FISH GOT AWAY! CAST AGAIN");
        return;
      }
    } else if (state.fishPhase === "reeling") {
      var fishInfo = state.activeFish || { fight: 1.0 };
      bb.fightT += dt;
      state.fishRunTimer -= dt;
      if (state.fishRunTimer <= 0) {
        state.fishRunning = !state.fishRunning;
        state.fishRunTimer = state.fishRunning ? (0.65 + Math.random() * 0.6) : (0.85 + Math.random() * 0.8);
        if (state.fishRunning) bbRing(bb.lureX, bb.lureY, 16, "crm_3");
      }
      var side = Math.sin(bb.fightT * (state.fishRunning ? 3.4 : 1.6));
      bb.fishSide = side;
      bb.lureX += side * (state.fishRunning ? 46 : 18) * dt;
      bb.lureX = Math.max(28, Math.min(212, bb.lureX));

      // Dive toward the submerged log, then come back
      var dive = Math.sin(bb.fightT * 0.9);
      if (state.input.primary) {
        bb.lureY += (318 - bb.lureY) * dt * 0.55;
      } else if (dive > 0.35) {
        bb.lureY += (96 - bb.lureY) * dt * 0.7;
      }

      bb.leapTimer -= dt;
      if (bb.leapTimer <= 0 && !bb.leap) {
        bb.leap = { x: bb.lureX, y: bb.lureY - 8, baseY: bb.lureY, t: 0 };
        bb.leapTimer = 3.2 + Math.random() * 1.4;
        AudioSFX.playPlop();
        vibrate(25);
        state.tension = Math.min(1.02, state.tension + 0.16);
      }
      if (bb.leap) {
        bb.leap.t += dt;
        bb.leap.y = bb.leap.baseY - Math.sin(Math.min(1, bb.leap.t / 0.7) * Math.PI) * 22;
        bb.leap.x = bb.lureX;
        if (bb.leap.t >= 0.7) {
          bbRing(bb.leap.x, bb.leap.baseY, 18, "crm_3");
          bb.leap = null;
        }
      }

      if (state.input.primary) {
        var tensionGain = (state.fishRunning ? 0.58 : 0.26) * fishInfo.fight;
        state.tension = Math.min(1.05, state.tension + tensionGain * dt);
        var sweetBoost = (state.tension >= 0.35 && state.tension <= 0.78) ? 1.45 : 0.9;
        state.reelProgress += (state.fishRunning ? 12 : 32) * sweetBoost * dt;
        state.reelSfxAcc += dt;
        if (state.reelSfxAcc > 0.095) {
          state.reelSfxAcc = 0;
          AudioSFX.playReelTick(state.tension);
        }
      } else {
        state.tension = Math.max(0.08, state.tension - 0.55 * dt);
        if (state.fishRunning) state.reelProgress = Math.max(5, state.reelProgress - 10 * dt);
      }
      bb.tension = state.tension;
      bb.rodBend = 0.28 + state.tension * 0.7;
      bb.cameo = "strike";

      // Show the hooked fish shadow under the lure
      if (bb.fish[2]) {
        bb.fish[2].hidden = false;
        bb.fish[2].x = bb.lureX + bb.fishSide * 6;
        bb.fish[2].y = bb.lureY + 10;
        bb.fish[2].vx = bb.fishSide;
        bb.fish[2].alert = true;
      }

      if (state.tension >= 0.92 && !state.snagChanceTriggered && state.mode === "creek") {
        state.snagChanceTriggered = true;
        state.tension = 0.52;
        AudioSFX.playBark();
        showToast("CHARLOTTE FREED THE SNAG!", 1.8);
      } else if (state.tension >= 1.0) {
        AudioSFX.playLineSnap();
        returnToShore("LINE SNAPPED! EASE OFF IN RED!");
        return;
      } else if (state.reelProgress >= 100) {
        landCatch();
      }
    }

    if (state.fishPhase === "polaroid") state.polaroidTimer += dt;
  }


  function update(dt) {
    state.time += dt;
    if (state.toastTimer > 0) state.toastTimer -= dt;

    if (state.mode === "boat" && state.boat) {
      Modes.updateBoatMode(state.boat, dt, state.input, function (destSpot) {
        setMode(destSpot);
      }, function () {
        save.bond = Math.min(99, (save.bond || 3) + 1);
        FishDB.writeSave(save);
      });
      return;
    }

    if (state.mode === "trail" && state.trail) {
      var walking = state.input.walk || state.input.primary;
      Modes.updateTrailMode(state.trail, dt, walking, function (nextCreek) {
        setMode("creek", { spotName: nextCreek });
      });
      return;
    }

    if (state.view === "tobb") {
      state.viewT += dt / 0.42;
      if (state.viewT >= 1) {
        state.view = "bb";
        state.viewT = 0;
        beginBlackBass();
      }
    } else if (state.view === "toiso") {
      state.viewT += dt / 0.38;
      if (state.viewT >= 1) {
        state.view = "iso";
        state.viewT = 0;
        state.bb = null;
        state.fishPhase = "idle";
        syncUI();
      }
    }

    if (state.view === "bb") {
      updateBlackBass(dt);
    }

    for (var i = 0; i < state.swimFish.length; i++) {
      var sf = state.swimFish[i];
      sf.x += sf.vx * dt;
      if (sf.x < 30 || sf.x > 210) sf.vx *= -1;
    }

    for (var ri = state.ripples.length - 1; ri >= 0; ri--) {
      state.ripples[ri].r += dt * 16;
      if (state.ripples[ri].r >= state.ripples[ri].maxR) state.ripples.splice(ri, 1);
    }
    for (var si = state.splashes.length - 1; si >= 0; si--) {
      var sp = state.splashes[si];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 90 * dt;
      sp.life -= dt;
      if (sp.life <= 0) state.splashes.splice(si, 1);
    }
    for (var hi = state.hearts.length - 1; hi >= 0; hi--) {
      var h = state.hearts[hi];
      h.y += h.vy * dt;
      h.life -= dt;
      if (h.life <= 0) state.hearts.splice(hi, 1);
    }

    if (state.charlotte.fetch && state.charlotte.fetch !== "none") {
      updateSoftball(dt);
    } else if (state.charlotte.action !== "idle") {
      state.charlotte.actionTimer -= dt;
      if (state.charlotte.actionTimer <= 0) {
        state.charlotte.action = "idle";
        state.charlotte.frame = state.mode === "dock" ? 5 : 0;
      }
    } else {
      var hdx = state.charlotte.homeX - state.charlotte.x;
      var hdy = state.charlotte.homeY - state.charlotte.y;
      if (Math.hypot(hdx, hdy) > 2) {
        state.charlotte.x += hdx * Math.min(1, dt * 3);
        state.charlotte.y += hdy * Math.min(1, dt * 3);
        state.charlotte.flip = hdx < 0;
      } else {
        state.charlotte.flip = false;
      }
      state.charlotte.hotspotTimer -= dt;
      if (state.charlotte.hotspotTimer <= 0) {
        state.charlotte.hotspotTimer = 14 + Math.random() * 8;
        spawnHotspot();
      }
    }

    if (state.fishPhase === "casting") {
      state.castPower += state.castDir * dt * 1.15;
      if (state.castPower >= 1) { state.castPower = 1; state.castDir = -1; }
      if (state.castPower <= 0.05) { state.castPower = 0.05; state.castDir = 1; }
    } else if (state.fishPhase === "flying") {
      state.bobber.t += dt * 2.2;
      var t = Math.min(1, state.bobber.t);
      var arc = Math.sin(t * Math.PI) * 34;
      state.bobber.x = state.bobber.startX + (state.bobber.targetX - state.bobber.startX) * t;
      state.bobber.y = state.bobber.startY + (state.bobber.targetY - state.bobber.startY) * t - arc;
      if (t >= 1) landBobber();
    } else if (state.fishPhase === "waiting") {
      state.bobber.bob = Math.sin(state.time * 4.5) * 1.6;
      state.waitTimer -= dt;
      state.nibbleTimer -= dt;
      if (state.nibbleTimer <= 0 && state.nibbleTimer > -90) {
        state.nibbleTimer = -99;
        AudioSFX.playNibble();
        addRipple(state.bobber.x, state.bobber.y, 10, "wat_4");
      }
      if (state.waitTimer <= 0) triggerStrike();
    } else if (state.fishPhase === "strike") {
      state.strikeTimer -= dt;
      state.bobber.bob = 3 + Math.sin(state.time * 28) * 2;
      if (state.strikeTimer <= 0) {
        state.fishPhase = "idle";
        showToast("FISH GOT AWAY! CAST AGAIN", 1.8);
        syncUI();
      }
    } else if (state.fishPhase === "reeling") {
      var f = state.activeFish || { fight: 1.0, runFreq: 1.0 };
      state.fishRunTimer -= dt;
      if (state.fishRunTimer <= 0) {
        state.fishRunning = !state.fishRunning;
        state.fishRunTimer = state.fishRunning ? (0.7 + Math.random() * 0.7) : (0.9 + Math.random() * 0.9);
        if (state.fishRunning) {
          addSplash(state.bobber.x, state.bobber.y, 6);
          addRipple(state.bobber.x, state.bobber.y, 16, "crm_3");
        }
      }

      if (state.input.primary) {
        var tensionGain = (state.fishRunning ? 0.62 : 0.28) * f.fight;
        state.tension = Math.min(1.05, state.tension + tensionGain * dt);
        var sweetBoost = (state.tension >= 0.35 && state.tension <= 0.78) ? 1.45 : 0.9;
        state.reelProgress += (state.fishRunning ? 14 : 34) * sweetBoost * dt;
        state.reelSfxAcc += dt;
        if (state.reelSfxAcc > 0.095) {
          state.reelSfxAcc = 0;
          AudioSFX.playReelTick(state.tension);
        }
      } else {
        state.tension = Math.max(0.08, state.tension - 0.58 * dt);
        if (state.fishRunning) state.reelProgress = Math.max(5, state.reelProgress - 11 * dt);
      }

      var homeX = state.mode === "creek" ? 86 : 126;
      var homeY = state.mode === "creek" ? 215 : 230;
      state.bobber.x += (homeX - state.bobber.x) * dt * (state.input.primary ? 0.65 : 0.1) + (state.fishRunning ? Math.sin(state.time * 24) * 1.6 : 0);
      state.bobber.y += (homeY - state.bobber.y) * dt * (state.input.primary ? 0.65 : 0.1);

      if (state.tension >= 0.92 && !state.snagChanceTriggered && state.mode === "creek") {
        state.snagChanceTriggered = true;
        state.tension = 0.52;
        state.charlotte.action = "fetch";
        state.charlotte.frame = 3;
        state.charlotte.actionTimer = 1.8;
        AudioSFX.playBark();
        addSplash(state.bobber.x, state.bobber.y, 10);
        showToast("CHARLOTTE FREED THE SNAG!", 1.8);
      } else if (state.tension >= 1.0) {
        AudioSFX.playLineSnap();
        state.fishPhase = "idle";
        showToast("LINE SNAPPED! EASE OFF IN RED!", 2.2);
        syncUI();
      } else if (state.reelProgress >= 100) {
        landCatch();
      }
    } else if (state.fishPhase === "polaroid") {
      state.polaroidTimer += dt;
    }
  }

  // =========================================================================
  // MAIN RENDER LOOP (240x400 TRUE INTEGER GBA CANVAS)
  // =========================================================================
  function render() {
    ctx.imageSmoothingEnabled = false;

    if (state.mode === "boat" && state.boat) {
      Modes.renderBoatMode(ctx, state.boat, state.time);
      return;
    }
    if (state.mode === "trail" && state.trail) {
      Modes.renderTrailMode(ctx, state.trail, state.time);
      return;
    }

    if (state.view === "bb" || state.view === "toiso") {
      renderBlackBass();
      if (state.view === "toiso") Scenes.drawSceneWipe(ctx, 1 - state.viewT, state.mode === "dock");
      return;
    }

    var isDock = state.mode === "dock";
    ctx.drawImage(isDock ? dockBackdrop : creekBackdrop, 0, 0);

    if (!isDock) {
      for (var ws = 0; ws < 6; ws++) {
        var sx = Math.round(((ws * 47 + state.time * (5 + ws % 3)) % 220) + 10);
        var sy = 236 + ws * 23;
        GBA.rect(ctx, sx, sy, 12 + (ws % 3) * 4, 1, "wat_4");
        GBA.rect(ctx, sx + 3, sy, 5, 1, "crm_3");
      }

      var sway = Math.round(Math.sin(state.time * 2.4) * 1.3);
      var reedSpots = [[12, 168], [52, 186], [116, 198], [216, 218]];
      for (var rdi = 0; rdi < reedSpots.length; rdi++) {
        var rx = reedSpots[rdi][0], ry = reedSpots[rdi][1];
        GBA.line(ctx, rx, ry + 8, rx + sway, ry - 6, "grn_1");
        GBA.line(ctx, rx + 4, ry + 9, rx + 4 + sway, ry - 4, "grn_2");
        GBA.rect(ctx, rx + sway - 1, ry - 8, 3, 5, "wd_1");
      }

      for (var fi = 0; fi < state.swimFish.length; fi++) {
        var sf = state.swimFish[fi];
        var dir = sf.vx >= 0 ? 1 : -1;
        GBA.ellipse(ctx, sf.x, sf.y, Math.round(9 * sf.size), Math.round(4 * sf.size), "wat_0");
        GBA.ellipse(ctx, sf.x + dir * 2, sf.y, Math.round(5 * sf.size), Math.round(2 * sf.size), "out_water");
        GBA.rect(ctx, sf.x - dir * 10, sf.y - 2, 3, 5, "wat_0");
      }
    } else {
      for (var ffi = 0; ffi < state.fireflies.length; ffi++) {
        var ff = state.fireflies[ffi];
        var glow = Math.sin(state.time * 3.2 * ff.speed + ff.phase);
        if (glow > 0.05) {
          var fx = Math.round(ff.x + Math.sin(state.time * ff.speed + ff.phase) * 5);
          var fy = Math.round(ff.y + Math.cos(state.time * 0.8 * ff.speed + ff.phase) * 4);
          GBA.px(ctx, fx, fy, glow > 0.6 ? "sun_3" : "sun_2");
          if (glow > 0.72) {
            GBA.px(ctx, fx - 1, fy, "sun_1");
            GBA.px(ctx, fx + 1, fy, "sun_1");
          }
        }
      }
    }

    if (state.hotspot.active) {
      var hx = state.hotspot.x, hy = state.hotspot.y;
      var hr = 8 + Math.round(Math.sin(state.time * 4) * 2);
      GBA.ellipse(ctx, hx, hy, hr, Math.round(hr * 0.45), "wat_4");
      GBA.ellipse(ctx, hx, hy, Math.max(3, hr - 3), Math.max(2, Math.round(hr * 0.3) - 1), "wat_2");
      GBA.ellipse(ctx, hx, hy, 4, 2, "yel_2");
      var spk = Math.floor(state.time * 6) % 2;
      GBA.px(ctx, hx - 10, hy - 3 + spk, "yel_3");
      GBA.px(ctx, hx + 10, hy - 2 - spk, "yel_3");
      GBA.px(ctx, hx, hy + 5, "yel_3");
    }

    if (state.fishPhase === "casting") {
      var aimX = isDock ? Math.round(138 + state.castPower * 76) : Math.round(54 + state.castPower * 124);
      var aimY = isDock ? Math.round(226 - state.castPower * 38) : Math.round(234 + state.castPower * 96);
      GBA.ellipse(ctx, aimX, aimY, 8, 4, "yel_3");
      GBA.ellipse(ctx, aimX, aimY, 6, 3, isDock ? "twi_1" : "wat_2");
      GBA.px(ctx, aimX, aimY, "red_1");
    }

    for (var ri = 0; ri < state.ripples.length; ri++) {
      var rp = state.ripples[ri];
      GBA.ellipse(ctx, rp.x, rp.y, Math.round(rp.r), Math.max(2, Math.round(rp.r * 0.45)), rp.col);
      GBA.ellipse(ctx, rp.x, rp.y, Math.max(1, Math.round(rp.r - 1)), Math.max(1, Math.round(rp.r * 0.45 - 1)), isDock ? "twi_1" : "wat_2");
    }

    var lineX = null, lineY = null;
    if (state.fishPhase !== "idle" && state.fishPhase !== "casting" && state.fishPhase !== "polaroid") {
      var bx = Math.round(state.bobber.x);
      var by = Math.round(state.bobber.y + state.bobber.bob);
      lineX = bx; lineY = by - 3;
      GBA.rect(ctx, bx - 3, by - 4, 7, 7, "out_char");
      GBA.rect(ctx, bx - 2, by - 3, 5, 3, "red_1");
      GBA.rect(ctx, bx - 2, by, 5, 2, "crm_3");
      GBA.px(ctx, bx - 1, by - 2, "red_2");
    }

    var rodFlex = state.fishPhase === "reeling" ? (0.35 + state.tension * 0.65) : (state.fishPhase === "strike" ? 0.5 : (state.fishPhase === "casting" ? -0.35 * state.castPower : 0.08));
    if (!isDock) {
      Scenes.drawAngler(ctx, 98, 146, "creek", rodFlex, lineX, lineY);
    } else {
      Scenes.drawAngler(ctx, 88, 226, "dock", rodFlex, lineX, lineY);
    }

    Scenes.drawCharlotte(ctx, state.charlotte.frame, state.charlotte.x, state.charlotte.y, state.charlotte.flip, isDock);

    if ((state.charlotte.action === "point" || state.fishPhase === "strike") && !isDock) {
      var bbx = Math.round(state.charlotte.x - 10);
      var bby = Math.round(state.charlotte.y - 54);
      GBA.rect(ctx, bbx, bby, 20, 18, "out_char");
      GBA.rect(ctx, bbx + 1, bby + 1, 18, 15, "crm_3");
      GBA.rect(ctx, bbx + 1, bby + 14, 18, 2, "crm_0");
      GBA.rect(ctx, bbx + 9, bby + 3, 2, 7, "red_1");
      GBA.rect(ctx, bbx + 9, bby + 11, 2, 2, "red_1");
    }

    if (state.softball.active) {
      var sb = state.softball;
      var bz = sb.z || 0;
      if (!sb.inWater) GBA.ellipse(ctx, sb.x, sb.y + 3, 5, 2, "wd_0");
      else GBA.ellipse(ctx, sb.x, sb.y + 2, 6, 2, "wat_4");
      GBA.ellipse(ctx, sb.x, sb.y - bz, 5, 5, "out_gold");
      GBA.ellipse(ctx, sb.x, sb.y - bz, 4, 4, "yel_2");
      GBA.px(ctx, sb.x - 2, sb.y - bz - 2, "yel_3");
      GBA.px(ctx, sb.x - 1, sb.y - bz - 2, "yel_3");
      GBA.px(ctx, sb.x - 3, sb.y - bz, "red_1");
      GBA.px(ctx, sb.x - 2, sb.y - bz + 1, "red_1");
      GBA.px(ctx, sb.x + 2, sb.y - bz - 1, "red_1");
      GBA.px(ctx, sb.x + 3, sb.y - bz, "red_1");
      GBA.px(ctx, sb.x + 2, sb.y - bz + 1, "red_0");
    }

    for (var si = 0; si < state.splashes.length; si++) {
      var sp = state.splashes[si];
      GBA.rect(ctx, sp.x, sp.y, 2, 2, "crm_3");
    }
    for (var hi = 0; hi < state.hearts.length; hi++) {
      var h = state.hearts[hi];
      GBA.rect(ctx, h.x - 2, h.y - 1, 2, 2, "pnk_2");
      GBA.rect(ctx, h.x + 1, h.y - 1, 2, 2, "pnk_2");
      GBA.rect(ctx, h.x - 1, h.y, 3, 2, "pnk_3");
      GBA.px(ctx, h.x, h.y + 2, "pnk_2");
    }

    // Top Beveled Late-GBA Status HUD
    GBA.drawBeveledFrame(ctx, 6, 6, 228, 22, isDock ? "pnk_2" : null);
    if (isDock) {
      GBA.rect(ctx, 13, 12, 4, 8, "yel_2");
      GBA.rect(ctx, 15, 13, 3, 6, "ui_bg");
      GBA.drawPxText(ctx, "7:42 PM  " + state.dockSpotName, 22, 11, "crm_3", 1);
    } else {
      GBA.rect(ctx, 13, 12, 6, 6, "yel_2");
      GBA.drawPxText(ctx, "10:15 AM  " + state.creekSpotName, 23, 11, "crm_3", 1);
    }
    GBA.drawPxText(ctx, "JORDAN LK", 22, 19, isDock ? "sun_2" : "grn_4", 1);
    GBA.drawPxText(ctx, "CATCH:" + String(save.totalCatches).padStart(2, "0") + "  BOND:" + save.bond, 112, 19, "yel_3", 1);

    if (state.toastTimer > 0 && state.fishPhase !== "polaroid") {
      var tw = GBA.measurePxText(state.toast, 1) + 12;
      var tx = Math.round((240 - tw) / 2);
      GBA.drawBeveledFrame(ctx, tx, 33, tw, 15, isDock ? "pnk_2" : null);
      GBA.drawPxText(ctx, state.toast, tx + 6, 38, "yel_3", 1);
    }

    // Bottom Beveled GBA CAST / REEL Segmented Bar
    GBA.drawBeveledFrame(ctx, 10, 368, 220, 26, isDock ? "pnk_2" : null);
    var label = state.fishPhase === "reeling" ? "REEL" : "CAST";
    GBA.drawPxText(ctx, label, 18, 378, isDock ? "pnk_3" : "crm_3", 1);

    var segCount = 18;
    var segX0 = 46;
    var segW = 8;
    var segGap = 2;
    var fillVal = state.fishPhase === "reeling" ? state.tension : (state.fishPhase === "casting" ? state.castPower : 0);
    var activeSegs = Math.round(fillVal * segCount);

    for (var s = 0; s < segCount; s++) {
      var sx2 = segX0 + s * (segW + segGap);
      var segCol = "ui_slot";
      if (s < activeSegs) {
        if (s < 7) segCol = "grn_4";
        else if (s < 12) segCol = "yel_2";
        else if (s < 15) segCol = "sun_1";
        else segCol = "red_1";
      }
      GBA.rect(ctx, sx2, 376, segW, 11, segCol);
      if (s === activeSegs - 1 && activeSegs > 0) {
        GBA.rect(ctx, sx2 + 2, 373, 4, 2, "crm_3");
      }
    }

    if (state.fishPhase === "reeling") {
      GBA.rect(ctx, 46, 389, 178, 3, "ui_slot");
      GBA.rect(ctx, 46, 389, Math.round(178 * (state.reelProgress / 100)), 3, "blu_2");
    }

    if (state.throwAim) {
      var prompt = "TAP ANYWHERE TO THROW BALL!";
      var pw = GBA.measurePxText(prompt, 1) + 12;
      var px0 = Math.round((240 - pw) / 2);
      GBA.drawBeveledFrame(ctx, px0, 50, pw, 15, "yel_2");
      GBA.drawPxText(ctx, prompt, px0 + 6, 55, "yel_3", 1);
    }

    if (state.fishPhase === "polaroid" && state.polaroidCatch) {
      Scenes.drawPolaroidOverlay(ctx, state.polaroidCatch, state.polaroidTimer);
    }

    if (state.view === "tobb") {
      Scenes.drawSceneWipe(ctx, state.viewT, state.mode === "dock");
    }
  }

  function renderBlackBass() {
    var isDock = state.mode === "dock";
    var bb = state.bb;
    if (!bb) {
      ctx.fillStyle = isDock ? "#181838" : "#185068";
      ctx.fillRect(0, 0, 240, 400);
    } else {
      bb.tension = state.tension;
      if (state.fishPhase === "bb_fly" || state.fishPhase === "bb_enter") bb.rodBend = 0.1;
      Scenes.drawBlackBassView(ctx, bb, state.time);
    }

    GBA.drawBeveledFrame(ctx, 6, 6, 228, 22, isDock ? "pnk_2" : null);
    if (isDock) {
      GBA.drawPxText(ctx, "7:42 PM  " + state.dockSpotName, 14, 11, "crm_3", 1);
    } else {
      GBA.drawPxText(ctx, "10:15 AM  " + state.creekSpotName, 14, 11, "crm_3", 1);
    }
    GBA.drawPxText(ctx, "BLACK BASS VIEW", 14, 19, isDock ? "sun_2" : "grn_4", 1);
    GBA.drawPxText(ctx, "CATCH:" + String(save.totalCatches).padStart(2, "0") + "  BOND:" + save.bond, 112, 19, "yel_3", 1);

    if (state.toastTimer > 0 && state.fishPhase !== "polaroid") {
      var tw = GBA.measurePxText(state.toast, 1) + 12;
      var tx = Math.round((240 - tw) / 2);
      GBA.drawBeveledFrame(ctx, tx, 32, tw, 15, isDock ? "pnk_2" : null);
      GBA.drawPxText(ctx, state.toast, tx + 6, 37, "yel_3", 1);
    }

    GBA.drawBeveledFrame(ctx, 10, 368, 220, 26, isDock ? "pnk_2" : null);
    var fighting = state.fishPhase === "reeling" || state.fishPhase === "strike";
    var label = fighting ? "TENSION" : "REEL";
    GBA.drawPxText(ctx, label, 16, 378, isDock ? "pnk_3" : "crm_3", 1);
    var segCount = 16;
    var segX0 = 62;
    var segW = 8;
    var segGap = 2;
    var fillVal = fighting ? state.tension : (state.fishPhase === "bb_work" && state.input.primary ? 0.45 : 0.08);
    var activeSegs = Math.round(fillVal * segCount);
    for (var s = 0; s < segCount; s++) {
      var sx2 = segX0 + s * (segW + segGap);
      var segCol = "ui_slot";
      if (s < activeSegs) {
        if (s < 6) segCol = "grn_4";
        else if (s < 11) segCol = "yel_2";
        else if (s < 14) segCol = "sun_1";
        else segCol = "red_1";
      }
      GBA.rect(ctx, sx2, 376, segW, 11, segCol);
    }
    if (state.fishPhase === "reeling") {
      GBA.rect(ctx, 62, 389, 150, 3, "ui_slot");
      GBA.rect(ctx, 62, 389, Math.round(150 * (state.reelProgress / 100)), 3, "blu_2");
    }

    if (state.fishPhase === "polaroid" && state.polaroidCatch) {
      Scenes.drawPolaroidOverlay(ctx, state.polaroidCatch, state.polaroidTimer);
    }
  }

  // =========================================================================
  // INPUT BINDINGS (TOUCH + MOUSE + KEYBOARD)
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

  bindHoldButton(btnPrimary, function () {
    state.input.primary = true;
    startCast();
  }, function () {
    state.input.primary = false;
    releaseCast();
  });

  btnBall.addEventListener("click", function () {
    if (state.view === "bb" || state.view === "tobb") {
      returnToShore("PULLED IN - BACK TO SHORE");
      return;
    }
    tossSoftball();
  });
  btnTreat.addEventListener("click", function () {
    if (state.view === "bb") {
      twitchLure();
      return;
    }
    giveTreat();
  });

  bindHoldButton(btnBoatLeft, function () { state.input.left = true; }, function () { state.input.left = false; });
  bindHoldButton(btnBoatRight, function () { state.input.right = true; }, function () { state.input.right = false; });
  btnBoatAnchor.addEventListener("click", function () {
    if (state.boat) setMode(state.boat.destSpot);
  });

  bindHoldButton(btnTrailWalk, function () { state.input.walk = true; }, function () { state.input.walk = false; });
  btnTrailCall.addEventListener("click", function () {
    AudioSFX.unlock();
    AudioSFX.playBark();
    if (state.trail) state.trail.callTimer = 1.2;
  });
  btnTrailFish.addEventListener("click", function () {
    setMode("creek", { spotName: state.trail ? state.trail.destName : "MORGAN CREEK" });
  });

  canvas.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    AudioSFX.unlock();
    var rect = canvas.getBoundingClientRect();
    var rx = (e.clientX - rect.left) / rect.width;
    if (state.mode === "boat") {
      if (rx < 0.45) state.input.left = true;
      else if (rx > 0.55) state.input.right = true;
    } else if (state.mode === "trail") {
      state.input.walk = true;
    } else if (state.throwAim && state.view === "iso") {
      var tx = (e.clientX - rect.left) / rect.width * 240;
      var ty = (e.clientY - rect.top) / rect.height * 400;
      throwSoftballTo(tx, ty);
    } else if (state.fishPhase === "polaroid") {
      dismissPolaroid();
    } else if (state.view === "bb") {
      state.input.primary = true;
      if (state.fishPhase === "strike") hookFish();
    } else if (state.view === "iso") {
      state.input.primary = true;
      startCast();
    }
  });
  function releaseCanvas() {
    state.input.left = false;
    state.input.right = false;
    state.input.walk = false;
    if (state.input.primary) {
      state.input.primary = false;
      releaseCast();
    }
  }
  canvas.addEventListener("pointerup", releaseCanvas);
  canvas.addEventListener("pointercancel", releaseCanvas);

  for (var ti = 0; ti < tabs.length; ti++) {
    tabs[ti].addEventListener("click", function () {
      setMode(this.getAttribute("data-mode"));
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

  global.addEventListener("keydown", function (e) {
    if (e.repeat) return;
    AudioSFX.unlock();
    if (e.code === "Space") {
      e.preventDefault();
      if (!albumModal.classList.contains("hidden")) { closeAlbum(); return; }
      if (state.mode === "boat" && state.boat) { setMode(state.boat.destSpot); return; }
      state.input.primary = true;
      state.input.walk = true;
      startCast();
    } else if (e.code === "ArrowLeft" || e.code === "KeyA") {
      state.input.left = true;
    } else if (e.code === "ArrowRight" || e.code === "KeyD") {
      state.input.right = true;
    } else if (e.code === "ArrowUp" || e.code === "KeyW") {
      state.input.walk = true;
    } else if (e.code === "KeyB") {
      tossSoftball();
    } else if (e.code === "KeyT") {
      giveTreat();
    } else if (e.code === "KeyP") {
      if (albumModal.classList.contains("hidden")) openAlbum(); else closeAlbum();
    } else if (e.code === "KeyM") {
      btnSfx.click();
    } else if (e.code === "Digit1") {
      setMode("creek");
    } else if (e.code === "Digit2") {
      setMode("dock");
    } else if (e.code === "Digit3") {
      setMode("boat");
    } else if (e.code === "Digit4") {
      setMode("trail");
    }
  });

  global.addEventListener("keyup", function (e) {
    if (e.code === "Space") {
      state.input.primary = false;
      state.input.walk = false;
      releaseCast();
    } else if (e.code === "ArrowLeft" || e.code === "KeyA") {
      state.input.left = false;
    } else if (e.code === "ArrowRight" || e.code === "KeyD") {
      state.input.right = false;
    } else if (e.code === "ArrowUp" || e.code === "KeyW") {
      state.input.walk = false;
    }
  });

  global.__CHARLOTTE_GAME__ = {
    getState: function () { return state; },
    getSave: function () { return save; },
    setMode: setMode,
    triggerStrike: triggerStrike,
    landCatch: landCatch
  };

  var lastTime = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  syncUI();
  requestAnimationFrame(frame);
})(window);
