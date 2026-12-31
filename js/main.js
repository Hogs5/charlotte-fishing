/* Charlotte Fishing v8 — Three.js WebGL2 3D PBR Overcast Jordan Lake Controller */
(function (global) {
  "use strict";

  var canvas = document.getElementById("gameCanvas");
  var minimapCanvas = document.getElementById("minimapCanvas");
  var miniCtx = minimapCanvas.getContext("2d");

  var shackCanvas = document.getElementById("shackCanvas");
  var shack3d = null;
  function ensureShack3D() {
    if (!shack3d && global.Shack3DEngine) {
      shack3d = new global.Shack3DEngine(shackCanvas);
    }
    return shack3d;
  }

  var catchFishCanvas = document.getElementById("catchFishCanvas");
  var catchFishCtx = catchFishCanvas.getContext("2d");
  catchFishCtx.imageSmoothingEnabled = true;

  var save = FishDB.loadSave();
  var scene3d = new global.Boat2DPixelEngine(canvas);

  // DOM Elements
  var tabBoat = document.getElementById("tabBoat");
  var btnShack = document.getElementById("btnShack");
  var btnAlbum = document.getElementById("btnAlbum");
  var cashPill = document.getElementById("cashPill");
  var btnSfx = document.getElementById("btnSfx");

  var hudCove = document.getElementById("hudCove");
  var hudBuff = document.getElementById("hudBuff");
  var hudLure = document.getElementById("hudLure");
  var hudBanner = document.getElementById("hudBanner");
  var hudCastWrap = document.getElementById("hudCastWrap");
  var hudCastFill = document.getElementById("hudCastFill");
  var hudStrikeBanner = document.getElementById("hudStrikeBanner");
  var hudReelPanel = document.getElementById("hudReelPanel");
  var hudReelFill = document.getElementById("hudReelFill");
  var hudTensionLbl = document.getElementById("hudTensionLbl");
  var hudTensionFill = document.getElementById("hudTensionFill");

  var hudPolaroid = document.getElementById("hudPolaroid");
  var catchPbBadge = document.getElementById("catchPbBadge");
  var catchToyBadge = document.getElementById("catchToyBadge");
  var catchName = document.getElementById("catchName");
  var catchMeasure = document.getElementById("catchMeasure");
  var catchSpot = document.getElementById("catchSpot");
  var catchCash = document.getElementById("catchCash");

  var ctrlBoat = document.getElementById("ctrlBoat");
  var ctrlFishing = document.getElementById("ctrlFishing");
  var btnBoatLeft = document.getElementById("btnBoatLeft");
  var btnBoatAnchor = document.getElementById("btnBoatAnchor");
  var btnBoatRight = document.getElementById("btnBoatRight");

  var btnUnanchor = document.getElementById("btnUnanchor");
  var btnPrimary = document.getElementById("btnPrimary");
  var btnPet = document.getElementById("btnPet");

  var pixelDpad = document.getElementById("pixelDpad");
  var dpadDirDot = document.getElementById("dpadDirDot");
  var pxDrive = document.getElementById("pxDrive");
  var pxAnchor = document.getElementById("pxAnchor");
  var pxCast = document.getElementById("pxCast");
  var pxPet = document.getElementById("pxPet");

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
    view: "boat",      // boat | bb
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
    input: { primary: false, left: false, right: false, up: false, down: false }
  };

  function vibrate(ms) {
    if (navigator.vibrate) {
      try { navigator.vibrate(ms); } catch (e) {}
    }
  }

  function lureWorldPos() {
    var dir = state.boat.facing || 1;
    var castFrac = state.bb ? Math.max(0.1, Math.min(1, (298 - state.bb.lureY) / 206)) : 0.45;
    return { x: state.boat.x + dir * (36 + castFrac * 110), y: 0, z: 0 };
  }

  function petCharlotte(fromShack) {
    AudioSFX.unlock();
    AudioSFX.playBark();
    vibrate(25);
    save.pets = (save.pets || 0) + 1;
    FishDB.writeSave(save);
    state.boat.petTimer = 2.0;
    state.boat.petBuffTimer = 30.0;
    scene3d.spawnPetHearts(8);
    if (fromShack) {
      state.shackPetAnim = 1.8;
      shackMsg.textContent = "GOOD GIRL CHARLOTTE! +15% BIG FISH BUFF!";
      updateShackStats();
    } else {
      state.boat.bannerMsg = "CHARLOTTE LOVES THAT! BIG+15% BUFF ACTIVE";
      state.boat.bannerTimer = 2.6;
    }
    syncUI();
  }

  // =========================================================================
  // PIXEL BUTTON ART — edit this single mapping when Artsy delivers new art.
  // Files live in assets/boat-scene/ui/. Complete set from Artsy's boat-scene-buttons/buttons.json.
  // Button dimensions are read automatically from each loaded image.
  // =========================================================================
  function buttonEntry(name, label) {
    return {
      phone: "btn-" + name + ".png",
      desktop: "btn-" + name + "-desktop.png",
      label: label
    };
  }
  var PIXEL_BUTTON_ART = {
    dir: "assets/boat-scene/ui/",
    version: "65614adae3",
    images: {
      anchor:  buttonEntry("anchor", "Anchor"),
      drive:   buttonEntry("drive", "Drive"),
      cast:    buttonEntry("cast", "Hold to cast"),
      pet:     buttonEntry("pet", "Pet Charlotte"),
      release: buttonEntry("release", "Release to cast"),
      casting: buttonEntry("casting", "Casting"),
      reel:    buttonEntry("reel", "Hold to reel"),
      hook:    buttonEntry("hook", "Set hook"),
      keep:    buttonEntry("keep", "Keep catch"),
      pullin:  buttonEntry("pullin", "Pull in line"),
      twitch:  buttonEntry("twitch", "Twitch lure")
    },
    slots: {
      anchor: {base: "anchor", key: "Space"},
      drive:  {base: "drive", key: "B"},
      cast:   {base: "cast", key: "Space"},
      pet:    {base: "pet", key: "T"}
    },
    castPhases: {
      idle: "cast",
      casting: "release",
      bb_fly: "casting",
      bb_work: "reel",
      strike: "hook",
      reeling: "reel",
      polaroid: "keep"
    }
  };
  var pixelButtons = {anchor: pxAnchor, drive: pxDrive, cast: pxCast, pet: pxPet};
  var pixelButtonImages = {};
  var pixelButtonStates = {};

  function pixelButtonUrl(file) {
    return PIXEL_BUTTON_ART.dir + file + "?v=" + PIXEL_BUTTON_ART.version;
  }

  function setButtonAttr(el, name, value) {
    if (el.getAttribute(name) !== value) el.setAttribute(name, value);
  }

  function renderPixelButton(slot) {
    var el = pixelButtons[slot];
    var action = pixelButtonStates[slot];
    if (!el || !action) return;
    var base = PIXEL_BUTTON_ART.slots[slot].base;
    ["phone", "desktop"].forEach(function (device) {
      var img = el.querySelector(".px-img-" + device);
      if (!img) return;
      var desired = pixelButtonImages[action + ":" + device];
      var fallback = pixelButtonImages[base + ":" + device];
      var chosen = desired && desired.loaded ? desired : fallback;
      if (!chosen || !chosen.loaded) return;
      // Reuse the existing image and button nodes so an active pointer stays captured.
      if (img.getAttribute("src") !== chosen.url) img.setAttribute("src", chosen.url);
      img.style.setProperty("--px-w", String(chosen.image.naturalWidth));
      img.style.setProperty("--px-h", String(chosen.image.naturalHeight));
    });
  }

  function setPixelButton(slot, action, label) {
    var el = pixelButtons[slot];
    if (!el) return;
    pixelButtonStates[slot] = action;
    var text = label || PIXEL_BUTTON_ART.images[action].label;
    setButtonAttr(el, "aria-label", text);
    setButtonAttr(el, "title", text + " (" + PIXEL_BUTTON_ART.slots[slot].key + ")");
    if (el.dataset.action !== action) el.dataset.action = action;
    if (action === "casting") setButtonAttr(el, "aria-disabled", "true");
    else if (el.hasAttribute("aria-disabled")) el.removeAttribute("aria-disabled");
    renderPixelButton(slot);
  }

  Object.keys(PIXEL_BUTTON_ART.images).forEach(function (action) {
    ["phone", "desktop"].forEach(function (device) {
      var file = PIXEL_BUTTON_ART.images[action][device];
      if (!file) return;
      var entry = {url: pixelButtonUrl(file), image: new Image(), loaded: false};
      pixelButtonImages[action + ":" + device] = entry;
      entry.image.onload = function () {
        entry.loaded = entry.image.naturalWidth > 0 && entry.image.naturalHeight > 0;
        Object.keys(pixelButtons).forEach(renderPixelButton);
      };
      entry.image.onerror = function () {
        entry.loaded = false;
        Object.keys(pixelButtons).forEach(renderPixelButton);
      };
      entry.image.src = entry.url;
    });
  });
  Object.keys(pixelButtons).forEach(function (slot) {
    if (pixelButtons[slot]) setPixelButton(slot, PIXEL_BUTTON_ART.slots[slot].base);
  });

  // Artsy's labeled tabs are used at their natural width. Dynamic labels use
  // the unlabeled nine-slice tabs so changing cash and mute states stay readable.
  var topbar = document.querySelector(".gba-topbar");
  function syncTopbar() {
    var active = state.shackOpen ? btnShack : (!albumModal.classList.contains("hidden") ? btnAlbum : tabBoat);
    [tabBoat, btnShack, btnAlbum].forEach(function (tab) {
      tab.classList.toggle("active", tab === active);
      setButtonAttr(tab, "aria-pressed", tab === active ? "true" : "false");
    });
    cashPill.classList.toggle("topbar-dynamic", cashPill.textContent !== "$25");
    btnSfx.classList.toggle("topbar-dynamic", btnSfx.textContent !== "SFX:ON");
    setButtonAttr(btnSfx, "aria-label", btnSfx.textContent);
    setButtonAttr(btnSfx, "aria-pressed", btnSfx.classList.contains("muted") ? "false" : "true");
  }
  (function loadTopbar() {
    var names = ["frame-9slice", "tab-active", "tab-album", "tab-boat-active", "tab-boat", "tab-cash", "tab-idle", "tab-sfx", "tab-shack"];
    var files = [];
    names.forEach(function (n) { files.push(n + ".png", n + "-desktop.png", n + "-compact-desktop.png", n + "-compact-landscape.png"); });
    var remaining = files.length, failed = false;
    files.forEach(function (file) {
      var img = new Image();
      img.onload = function () {
        remaining--;
        if (!remaining && !failed) {
          topbar.classList.add("pixel-topbar");
          syncTopbar();
          if (typeof scene3d !== "undefined" && scene3d && scene3d.resize) scene3d.resize();
        }
      };
      img.onerror = function () { failed = true; };
      img.src = "assets/boat-scene/ui/topbar/" + file + "?v=boat-art-v18-1";
    });
  })();

  loadMinimapArt();

  (function loadToastFrames() {
    var files = ["toast-frame.png", "toast-frame-accent.png"];
    var remaining = files.length, failed = false;
    files.forEach(function (file) {
      var img = new Image();
      img.onload = function () {
        remaining--;
        if (!remaining && !failed) {
          document.body.classList.add("pixel-toast-ready");
          scene3d.resize();
        }
      };
      img.onerror = function () { failed = true; };
      img.src = "assets/boat-scene/ui/hud/" + file + "?v=boat-art-v18-2";
    });
  })();

  (function loadHudFrames() {
    var files = [];
    ["small", "medium", "large"].forEach(function (size) {
      files.push("hud-frame-" + size + ".png", "hud-frame-" + size + "-highlight.png");
    });
    var remaining = files.length, failed = false;
    files.forEach(function (file) {
      var img = new Image();
      img.onload = function () {
        remaining--;
        if (!remaining && !failed) {
          document.body.classList.add("pixel-hud-ready");
          scene3d.resize();
        }
      };
      img.onerror = function () { failed = true; };
      img.src = "assets/boat-scene/ui/hud/" + file + "?v=boat-art-v18-2";
    });
  })();

  function syncUI() {
    cashPill.textContent = "$" + (save.cash || 0);
    syncTopbar();
    var anchored = state.boat.anchored;
    var inBB = state.view === "bb";

    ctrlBoat.classList.toggle("hidden", anchored || inBB);
    ctrlFishing.classList.toggle("hidden", !anchored && !inBB);

    if (pixelDpad) pixelDpad.classList.toggle("disabled", anchored || inBB);
    if (pxAnchor) pxAnchor.classList.toggle("hidden", anchored || inBB);
    if (pxDrive) pxDrive.classList.toggle("hidden", !anchored && !inBB);
    if (pxCast) pxCast.classList.toggle("hidden", !anchored && !inBB);

    if (inBB) {
      btnUnanchor.textContent = "PULL IN";
      btnPet.textContent = "TWITCH";
    } else {
      btnUnanchor.textContent = "DRIVE";
      btnPet.innerHTML = '<span class="btn-icon">♥</span> PET';
    }

    // Buff pill (shows total big-fish boost when petted or toy equipped)
    var bigPct = Math.round(FishDB.getBigFishBoost(save, state.boat.petBuffTimer > 0) * 100);
    if (bigPct > 0) {
      hudBuff.classList.remove("hidden");
      hudBuff.textContent = "♥ BIG+" + bigPct + "%";
    } else {
      hudBuff.classList.add("hidden");
    }
    if (hudLure) {
      var curLure = FishDB.getEquippedLure(save);
      if (state.boat.anchored || (curLure && curLure.id !== "lure_worm")) {
        hudLure.classList.remove("hidden");
        hudLure.textContent = "LURE: " + (curLure ? (curLure.shortName || curLure.name) : "WORMS");
      } else {
        hudLure.classList.add("hidden");
      }
    }

    // HUD phase panels
    hudCastWrap.classList.toggle("hidden", state.fishPhase !== "casting");
    hudStrikeBanner.classList.toggle("hidden", state.fishPhase !== "strike");
    hudReelPanel.classList.toggle("hidden", state.fishPhase !== "reeling");
    hudPolaroid.classList.toggle("hidden", state.fishPhase !== "polaroid");

    btnPrimary.classList.remove("strike-pulse", "reel-mode");
    if (pxCast) pxCast.classList.toggle("strike-pulse", state.fishPhase === "strike");
    var labels = {
      idle: "HOLD: CAST",
      casting: "RELEASE!",
      bb_fly: "CASTING...",
      bb_work: "HOLD: REEL",
      strike: "SET HOOK!",
      reeling: "HOLD: REEL"
    };
    if (state.fishPhase === "polaroid") {
      btnPrimary.textContent = "KEEP +$" + (state.polaroidCatch ? state.polaroidCatch.cash : 0);
    } else if (labels[state.fishPhase]) {
      btnPrimary.textContent = labels[state.fishPhase];
    }
    if (state.fishPhase === "strike") btnPrimary.classList.add("strike-pulse");
    if (state.fishPhase === "bb_work" || state.fishPhase === "reeling") btnPrimary.classList.add("reel-mode");

    var castAction = PIXEL_BUTTON_ART.castPhases[state.fishPhase] || PIXEL_BUTTON_ART.slots.cast.base;
    var castLabel = state.fishPhase === "polaroid"
      ? "Keep catch +$" + (state.polaroidCatch ? state.polaroidCatch.cash : 0)
      : PIXEL_BUTTON_ART.images[castAction].label;
    setPixelButton("anchor", "anchor");
    setPixelButton("drive", inBB ? "pullin" : PIXEL_BUTTON_ART.slots.drive.base);
    setPixelButton("cast", castAction, castLabel);
    setPixelButton("pet", inBB ? "twitch" : PIXEL_BUTTON_ART.slots.pet.base);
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
    state.input.up = false;
    state.input.down = false;
    state.input.primary = false;
    Modes.toggleAnchor(state.boat);
    AudioSFX.playBoatSplash();
    scene3d.spawnRipple(state.boat.x, 0, 5.2, 0xCBD5D6, 1.6);
    scene3d.spawnSplash(state.boat.x + (state.boat.facing || 1) * 20, 0, 0, 10);
    vibrate(30);
    syncUI();
  }

  // =========================================================================
  // BOAT FISHING & 3D LURE LOOP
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
      state.boat.bannerTimer = 0;
      state.boat.bannerMsg = "";
      hudBanner.textContent = "";
      hudBanner.classList.add("hidden");
      state.castPower = 0.12;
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

  function twitchLure() {
    if (state.view !== "bb" || !state.bb) return;
    if (state.fishPhase !== "bb_work") return;
    state.bb.twitch = 0.3;
    state.bb.lureY = Math.min(276, state.bb.lureY + 6);
    state.bb.interest += 0.42;
    var lp = lureWorldPos();
    scene3d.spawnRipple(lp.x, lp.z, 2.4, 0xCBD5D6, 1.0);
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
    var lp = lureWorldPos();
    scene3d.triggerShake(0.28, 4.5);
    scene3d.spawnRipple(lp.x, lp.z, 4.6, 0xFFB347, 1.3);
    scene3d.spawnSplash(lp.x, 0.1, lp.z, 16);
    syncUI();
  }

  function returnToBoat(msg) {
    state.view = "boat";
    state.bb = null;
    state.fishPhase = "idle";
    state.input.primary = false;
    if (msg) {
      state.boat.bannerMsg = msg;
      state.boat.bannerTimer = 2.2;
    }
    syncUI();
  }

  function renderCatchPolaroidCard(c) {
    var w = catchFishCanvas.width;
    var h = catchFishCanvas.height;
    catchFishCtx.imageSmoothingEnabled = true;
    FishDB.drawOvercastBackdrop(catchFishCtx, w, h);
    FishDB.drawFishArt(catchFishCtx, c.speciesId, w * 0.5, h * 0.56, w / 215);
    catchPbBadge.classList.toggle("hidden", !c.isPB);
    catchToyBadge.classList.toggle("hidden", !c.toyBoosted);
    catchName.textContent = c.name;
    catchMeasure.textContent = c.weightLabel + " • " + c.inches + " IN";
    catchSpot.textContent = c.spotLabel;
    catchCash.textContent = "EARNED +$" + c.cash;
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
    state.boat.barkTimer = 2.4;
    renderCatchPolaroidCard(caught);
    AudioSFX.playCatch(isPB);
    setTimeout(function () { AudioSFX.playShutter(); }, 320);
    vibrate([30, 40, 80]);
    scene3d.triggerShake(caught.isTrophy || isPB ? 0.34 : 0.16, 4.0);
    scene3d.spawnCatchSparkles();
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
  // MINIMAP RENDERER (Crisp Brass-Framed Jordan Lake Radar)
  // =========================================================================
  var minimapArt = {};
  function loadMinimapArt() {
    var names = ["minimap-frame", "minimap-marker-spot", "minimap-marker-active", "minimap-marker-boat"];
    var loaded = {}, count = 0, failed = false;
    names.forEach(function (name) {
      var img = new Image();
      img.onload = function () {
        loaded[name] = img;
        count++;
        if (count === names.length && !failed) {
          minimapArt = loaded;
          document.body.classList.add("pixel-minimap-ready");
          renderMinimap();
          scene3d.resize();
        }
      };
      img.onerror = function () { failed = true; };
      img.src = "assets/boat-scene/ui/hud/" + name + ".png?v=boat-art-v18-2";
    });
  }

  function drawMinimapFrame(w, h) {
    var im = minimapArt["minimap-frame"];
    // Remove the map pixels outside the chamfered corners.
    miniCtx.clearRect(0, 0, 2, 1);
    miniCtx.clearRect(0, 1, 1, 1);
    miniCtx.clearRect(w - 2, 0, 2, 1);
    miniCtx.clearRect(w - 1, 1, 1, 1);
    miniCtx.clearRect(0, h - 1, 2, 1);
    miniCtx.clearRect(0, h - 2, 1, 1);
    miniCtx.clearRect(w - 2, h - 1, 2, 1);
    miniCtx.clearRect(w - 1, h - 2, 1, 1);
    var sx = [0, 3, 13, 16], sy = [0, 2, 10, 12];
    var dx = [0, 3, w - 3, w], dy = [0, 2, h - 2, h];
    for (var row = 0; row < 3; row++) {
      for (var col = 0; col < 3; col++) {
        if (row === 1 && col === 1) continue;
        miniCtx.drawImage(im, sx[col], sy[row], sx[col + 1] - sx[col], sy[row + 1] - sy[row],
          dx[col], dy[row], dx[col + 1] - dx[col], dy[row + 1] - dy[row]);
      }
    }
  }

  function renderMinimap() {
    var w = minimapCanvas.width;
    var h = minimapCanvas.height;
    miniCtx.clearRect(0, 0, w, h);
    var usePixelMap = !!minimapArt["minimap-frame"];
    var previousSmoothing = miniCtx.imageSmoothingEnabled;
    if (usePixelMap) miniCtx.imageSmoothingEnabled = false;

    // Shoreline band at top, 3 subtle lake depth bands below (shore -> mid -> deep)
    var shoreH = 7;
    var waterH = h - shoreH;
    miniCtx.fillStyle = "#2E241C";
    miniCtx.fillRect(0, 0, w, shoreH);
    miniCtx.fillStyle = "#2B4354";
    miniCtx.fillRect(0, shoreH, w, waterH * 0.33);
    miniCtx.fillStyle = "#1E3446";
    miniCtx.fillRect(0, shoreH + waterH * 0.33, w, waterH * 0.34);
    miniCtx.fillStyle = "#132333";
    miniCtx.fillRect(0, shoreH + waterH * 0.67, w, waterH * 0.33);

    // Shoreline edge
    miniCtx.strokeStyle = "rgba(244, 198, 126, 0.5)";
    miniCtx.lineWidth = 1;
    miniCtx.beginPath();
    miniCtx.moveTo(0, shoreH + 0.5);
    miniCtx.lineTo(w, shoreH + 0.5);
    miniCtx.stroke();

    var minX = Modes.BOUNDS.minX;
    var maxX = Modes.BOUNDS.maxX;
    function mapX(wx) { return ((wx - minX) / (maxX - minX)) * (w - 18) + 9; }
    function mapY(d) {
      // Keep the larger pixel markers entirely inside the bottom frame.
      var range = waterH - (usePixelMap ? 8 : 6);
      return shoreH + 3 + Math.max(0, Math.min(1, d)) * range;
    }

    // 5 Coastal Cove spots plotted at (coastX, targetDepth) with forgiving depth-band ticks
    var spots = Modes.COAST_SPOTS;
    for (var i = 0; i < spots.length; i++) {
      var sp = spots[i];
      var sx = mapX(sp.coastX);
      var sy = mapY(sp.targetDepth);
      var active = state.boat.nearestSpot && state.boat.nearestSpot.id === sp.id && state.boat.inHotspot;
      // Subtle depth band indicator bar
      miniCtx.strokeStyle = active ? "rgba(94, 234, 212, 0.45)" : "rgba(255, 179, 71, 0.22)";
      miniCtx.lineWidth = 2;
      miniCtx.beginPath();
      miniCtx.moveTo(sx, mapY(sp.depthMin));
      miniCtx.lineTo(sx, mapY(sp.depthMax));
      miniCtx.stroke();

      if (usePixelMap) {
        var spotMarker = minimapArt[active ? "minimap-marker-active" : "minimap-marker-spot"];
        var spotAnchor = active ? 3 : 2;
        miniCtx.drawImage(spotMarker, Math.round(sx) - spotAnchor, Math.round(sy) - spotAnchor);
      } else {
        miniCtx.beginPath();
        miniCtx.arc(sx, sy, active ? 3.8 : 2.5, 0, Math.PI * 2);
        miniCtx.fillStyle = active ? "rgba(94, 234, 212, 0.45)" : "rgba(255, 179, 71, 0.35)";
        miniCtx.fill();
        miniCtx.strokeStyle = active ? "#5EEAD4" : "#FFB347";
        miniCtx.lineWidth = 1.2;
        miniCtx.stroke();
      }
    }

    // Skiff position marker plotted at (boat.x, boat.depth) facing left or right
    var bx = mapX(state.boat.x);
    var by = mapY(state.boat.depth);
    var dir = state.boat.facing || 1;
    if (usePixelMap) {
      var boatMarker = minimapArt["minimap-marker-boat"];
      if (dir < 0) {
        miniCtx.save();
        miniCtx.translate(Math.round(bx) + 4, Math.round(by) - 3);
        miniCtx.scale(-1, 1);
        miniCtx.drawImage(boatMarker, 0, 0);
        miniCtx.restore();
      } else {
        miniCtx.drawImage(boatMarker, Math.round(bx) - 3, Math.round(by) - 3);
      }
      drawMinimapFrame(w, h);
      miniCtx.imageSmoothingEnabled = previousSmoothing;
      return;
    }
    miniCtx.save();
    miniCtx.translate(bx, by);
    miniCtx.beginPath();
    miniCtx.moveTo(dir * 5.5, 0);
    miniCtx.lineTo(-dir * 4, -3.8);
    miniCtx.lineTo(-dir * 4, 3.8);
    miniCtx.closePath();
    miniCtx.fillStyle = "#FF4DA6";
    miniCtx.fill();
    miniCtx.strokeStyle = "#FFFFFF";
    miniCtx.lineWidth = 0.9;
    miniCtx.stroke();
    miniCtx.restore();
  }

  // =========================================================================
  // MAIN UPDATE LOOP
  // =========================================================================
  function update(dt) {
    if (global.TitleScreen && global.TitleScreen.isActive()) return;
    state.time += dt;
    if (state.shackPetAnim > 0) state.shackPetAnim = Math.max(0, state.shackPetAnim - dt);

    if (state.shackOpen) {
      var s3 = ensureShack3D();
      if (s3) s3.render(save, state.time, state.shackPetAnim, dt);
      return;
    }

    // Update Boat Physics & Cove Proximity
    if (state.view === "boat") {
      Modes.updateBoatMode(state.boat, dt, state.input);
      if (state.fishPhase === "casting") {
        state.castPower += state.castDir * dt * 1.45;
        if (state.castPower >= 1) { state.castPower = 1; state.castDir = -1; }
        if (state.castPower <= 0.1) { state.castPower = 0.1; state.castDir = 1; }
        hudCastFill.style.width = Math.round(state.castPower * 100) + "%";
      } else if (state.fishPhase === "polaroid") {
        state.polaroidTimer += dt;
      }
    } else if (state.bb) {
      var bb = state.bb;
      if (state.fishPhase === "bb_fly") {
        bb.flyT += dt * 1.9;
        bb.lureY = 298 + (bb.targetY - 298) * Math.min(1, bb.flyT);
        if (bb.flyT >= 1) {
          state.fishPhase = "bb_work";
          AudioSFX.playPlop();
          var lp = lureWorldPos();
          scene3d.spawnRipple(lp.x, lp.z, 3.4, 0xCBD5D6, 1.3);
          scene3d.spawnSplash(lp.x, 0.05, lp.z, 10);
          syncUI();
        }
      } else if (state.fishPhase === "bb_work") {
        bb.workTime += dt;
        if (bb.twitch > 0) bb.twitch = Math.max(0, bb.twitch - dt);

        var biteSpd = FishDB.getLureBiteSpeed(save);
        if (state.input.primary) {
          bb.lureY += dt * 36;
          bb.lureX = 120 + Math.sin(state.time * 9) * 5;
          bb.interest += dt * 0.55 * biteSpd;
          if (Math.random() < dt * 3.5) {
            var lpW = lureWorldPos();
            scene3d.spawnRipple(lpW.x, lpW.z, 2.0, 0xCBD5D6, 0.9);
          }
        } else {
          bb.lureX = 120 + Math.sin(state.time * 2.5) * 3;
        }

        // Underwater fish shadows; target fish (#2) stalks the lure (faster with high-biteSpeed lures)!
        for (var fi = 0; fi < bb.fish.length; fi++) {
          var f = bb.fish[fi];
          f.phase += dt * 4;
          if (fi === 2 && (bb.interest > 0.35 || bb.workTime > (1.3 / biteSpd))) {
            var dx = bb.lureX - f.x;
            var dy = bb.lureY - f.y;
            var d = Math.hypot(dx, dy) || 1;
            var spd = (28 + bb.interest * 16) * biteSpd;
            f.x += (dx / d) * spd * dt;
            f.y += (dy / d) * spd * dt;
            f.alert = true;
            if (d < 16) {
              state.fishPhase = "strike";
              bb.strikeTimer = 2.8;
              AudioSFX.playStrike();
              vibrate([45, 30, 60]);
              var lpS = lureWorldPos();
              scene3d.triggerShake(0.24, 4.0);
              scene3d.spawnRipple(lpS.x, lpS.z, 4.2, 0xFFB347, 1.3);
              scene3d.spawnSplash(lpS.x, 0.08, lpS.z, 14);
              syncUI();
              break;
            }
          } else {
            f.x += f.vx * dt;
            if (f.x < 32 || f.x > 208) f.vx *= -1;
          }
        }

        if (state.fishPhase === "bb_work" && bb.lureY >= 302) {
          returnToBoat("REELED IN - CAST AGAIN");
        }
      } else if (state.fishPhase === "strike") {
        bb.strikeTimer -= dt;
        bb.lureX = 120 + Math.sin(state.time * 36) * 4;
        if (bb.strikeTimer <= 0) {
          returnToBoat("FISH SPIT THE LURE!");
        }
      } else if (state.fishPhase === "reeling") {
        bb.fightT += dt;
        var fight = state.activeFish ? state.activeFish.fight : 1.0;
        var assist = FishDB.getTensionAssist(save);

        state.fishRunTimer -= dt;
        if (state.fishRunTimer <= 0) {
          state.fishRunning = !state.fishRunning;
          state.fishRunTimer = state.fishRunning ? (0.65 + Math.random() * 0.55) : (0.9 + Math.random() * 0.9);
          if (state.fishRunning) {
            scene3d.triggerShake(0.14, 5.0);
          }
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

        var hooked = bb.fish[2];
        bb.lureY = Math.round(280 - (1 - state.reelProgress / 100) * 185);
        bb.lureX = 120 + Math.sin(state.time * (state.fishRunning ? 18 : 7)) * (state.fishRunning ? 28 : 12);
        hooked.x = bb.lureX;
        hooked.y = bb.lureY;

        if (Math.random() < dt * 4.5) {
          var lpR = lureWorldPos();
          scene3d.spawnRipple(lpR.x, lpR.z, 2.8, 0xCBD5D6, 1.0);
          if (state.fishRunning) scene3d.spawnSplash(lpR.x, 0.05, lpR.z, 4);
        }

        hudReelFill.style.width = Math.round(state.reelProgress) + "%";
        hudTensionFill.style.width = Math.round(state.tension * 100) + "%";
        hudTensionLbl.textContent = state.fishRunning ? "RUN!" : "LINE";
        hudTensionLbl.classList.toggle("danger", state.fishRunning || state.tension > 0.78);

        if (state.tension >= 0.99) {
          AudioSFX.playLineSnap();
          vibrate(120);
          scene3d.triggerShake(0.32, 4.0);
          returnToBoat("LINE SNAPPED! EASE OFF ON RED");
        } else if (state.reelProgress >= 100) {
          landCatch();
        }
      }
    }

    // Update Cove HUD & Banner Toast
    var spot = state.boat.nearestSpot;
    if (spot) {
      hudCove.textContent = state.boat.inHotspot ? ("★ " + spot.name) : ("NEAR " + spot.shortName);
      hudCove.classList.toggle("hotspot", state.boat.inHotspot);
    }
    if (state.boat.bannerTimer > 0 && state.fishPhase !== "casting" && state.fishPhase !== "polaroid") {
      hudBanner.textContent = state.boat.bannerMsg;
      hudBanner.classList.remove("hidden");
    } else {
      hudBanner.classList.add("hidden");
    }

    // Update buff visibility dynamically when pet buff expires
    var bigPct = Math.round(FishDB.getBigFishBoost(save, state.boat.petBuffTimer > 0) * 100);
    if (bigPct > 0) {
      hudBuff.classList.remove("hidden");
      hudBuff.textContent = "♥ BIG+" + bigPct + "%";
    } else {
      hudBuff.classList.add("hidden");
    }

    renderMinimap();
    scene3d.updateAndRender(dt, state, save);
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
      : cat === "lures" ? "ownedLures"
      : cat === "toys" ? "ownedToys"
      : cat === "outfits" ? "ownedOutfits"
      : "ownedDecor";
    var equipKey = cat === "tackle" ? "equippedRod"
      : cat === "lures" ? "equippedLure"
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
    if (scene3d.clearPetHearts) scene3d.clearPetHearts();
    else if (scene3d.hearts) scene3d.hearts.length = 0;
    state.shackOpen = true;
    shackModal.classList.remove("hidden");
    syncTopbar();
    shackMsg.textContent = "TAP CHARLOTTE TO PET • TOYS BOOST BIG FISH!";
    renderShackShop();
    var s3 = ensureShack3D();
    if (s3 && s3.retryFailedAssets) s3.retryFailedAssets();
    if (s3) s3.render(save, state.time, state.shackPetAnim, 0.016);
  }

  function closeShack() {
    state.shackOpen = false;
    if (scene3d.clearPetHearts) scene3d.clearPetHearts();
    else if (scene3d.hearts) scene3d.hearts.length = 0;
    shackModal.classList.add("hidden");
    syncTopbar();
    renderMinimap();
    scene3d.updateAndRender(0.016, state, save);
    syncUI();
  }

  // =========================================================================
  // POLAROID ALBUM MODAL
  // =========================================================================
  function openAlbum() {
    AudioSFX.unlock();
    var tc = save.totalCatches || 0;
    albumStats.textContent = tc + (tc === 1 ? " CATCH • $" : " CATCHES • $") + (save.cash || 0);
    albumGrid.innerHTML = "";
    if (!save.album || !save.album.length) {
      albumGrid.innerHTML = '<div class="album-empty">Steer out to a Jordan Lake cove, tap ANCHOR, and land your first fish!</div>';
    } else {
      for (var i = 0; i < save.album.length; i++) {
        var entry = save.album[i];
        var card = document.createElement("div");
        card.className = "polaroid-card";
        var wrap = document.createElement("div");
        wrap.className = "polaroid-photo-wrap";
        var mini = document.createElement("canvas");
        mini.width = 240;
        mini.height = 160;
        var mctx = mini.getContext("2d");
        mctx.imageSmoothingEnabled = true;
        FishDB.drawOvercastBackdrop(mctx, 240, 160);
        FishDB.drawFishArt(mctx, entry.speciesId, 120, 90, 1.12);
        wrap.appendChild(mini);
        if (entry.isPB) {
          var pb = document.createElement("span");
          pb.className = "polaroid-pb-pill";
          pb.textContent = "NEW PB!";
          wrap.appendChild(pb);
        }
        card.appendChild(wrap);
        var cap = document.createElement("div");
        cap.className = "polaroid-cap";
        cap.innerHTML = "<strong>" + entry.name + "</strong><br>" + entry.weightLabel + (entry.cash ? " • +$" + entry.cash : "");
        card.appendChild(cap);
        albumGrid.appendChild(card);
      }
    }
    albumModal.classList.remove("hidden");
    syncTopbar();
  }

  function closeAlbum() {
    albumModal.classList.add("hidden");
    syncTopbar();
  }

  // =========================================================================
  // INPUT BINDINGS (Instant Touch + Mouse + 3D Raycast Charlotte Pet + Keyboard)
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

  // A captured press survives image and size changes without releasing the line.
  function bindPixelHoldButton(el, onDown, onUp) {
    var active = null;
    function finish(e) {
      if (active === null) return;
      if (e && typeof e.pointerId === "number" && e.pointerId !== active) return;
      var id = active;
      active = null;
      el.classList.remove("pressed");
      try { if (el.hasPointerCapture(id)) el.releasePointerCapture(id); } catch (err) {}
      onUp();
    }
    el.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      if (active !== null) return;
      active = e.pointerId;
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      AudioSFX.unlock();
      el.classList.add("pressed");
      onDown();
    });
    global.addEventListener("pointerup", finish);
    global.addEventListener("pointercancel", finish);
    el.addEventListener("lostpointercapture", function (e) {
      // Ignore events originating from child nodes; the button owns the capture.
      if (e.target === el) finish(e);
    });
    global.addEventListener("blur", function () { finish(null); });
  }

  bindHoldButton(btnBoatLeft, function () { state.input.left = true; }, function () { state.input.left = false; });
  bindHoldButton(btnBoatRight, function () { state.input.right = true; }, function () { state.input.right = false; });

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

  if (pxAnchor) {
    pxAnchor.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      handleAnchorToggle();
    });
  }
  if (pxDrive) {
    pxDrive.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      handleAnchorToggle();
    });
  }
  if (pxCast) {
    bindPixelHoldButton(pxCast, function () {
      state.input.primary = true;
      startCast();
    }, function () {
      state.input.primary = false;
      releaseCast();
    });
  }
  if (pxPet) {
    pxPet.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      if (state.view === "bb") {
        twitchLure();
      } else {
        petCharlotte(false);
      }
    });
  }

  // 8-way Touch D-pad with pointer capture for smooth thumb sliding
  if (pixelDpad) {
    var dpadPointerId = null;
    function clearDpad() {
      dpadPointerId = null;
      state.input.left = false;
      state.input.right = false;
      state.input.up = false;
      state.input.down = false;
      if (dpadDirDot) {
        dpadDirDot.classList.remove("active");
        dpadDirDot.style.transform = "";
      }
    }
    function updateDpadFromPoint(clientX, clientY) {
      var rect = pixelDpad.getBoundingClientRect();
      var cx = rect.left + rect.width * 0.5;
      var cy = rect.top + rect.height * 0.5;
      var dx = clientX - cx;
      var dy = clientY - cy;
      var dist = Math.hypot(dx, dy);
      var dead = rect.width * 0.08;
      if (dist < dead) {
        state.input.left = false;
        state.input.right = false;
        state.input.up = false;
        state.input.down = false;
        if (dpadDirDot) dpadDirDot.classList.remove("active");
        return;
      }
      var deg = Math.atan2(dy, dx) * (180 / Math.PI);
      // 8 sectors of 45 degrees each
      state.input.right = deg >= -67.5 && deg <= 67.5;
      state.input.left = deg >= 112.5 || deg <= -112.5;
      state.input.down = deg >= 22.5 && deg <= 157.5;
      state.input.up = deg <= -22.5 && deg >= -157.5;

      if (dpadDirDot) {
        var maxR = rect.width * 0.32;
        var scale = Math.min(1, maxR / Math.max(1, dist));
        dpadDirDot.style.transform = "translate(" + Math.round(dx * scale) + "px," + Math.round(dy * scale) + "px)";
        dpadDirDot.classList.add("active");
      }
    }
    pixelDpad.addEventListener("pointerdown", function (e) {
      if (state.boat.anchored || state.view === "bb") return;
      e.preventDefault();
      e.stopPropagation();
      AudioSFX.unlock();
      dpadPointerId = e.pointerId;
      try { pixelDpad.setPointerCapture(e.pointerId); } catch (err) {}
      updateDpadFromPoint(e.clientX, e.clientY);
    });
    pixelDpad.addEventListener("pointermove", function (e) {
      if (dpadPointerId === null || e.pointerId !== dpadPointerId) return;
      if (state.boat.anchored || state.view === "bb") { clearDpad(); return; }
      e.preventDefault();
      updateDpadFromPoint(e.clientX, e.clientY);
    });
    pixelDpad.addEventListener("pointerup", function (e) {
      if (e.pointerId === dpadPointerId) clearDpad();
    });
    pixelDpad.addEventListener("pointercancel", function (e) {
      if (e.pointerId === dpadPointerId) clearDpad();
    });
    pixelDpad.addEventListener("lostpointercapture", clearDpad);
  }

  // 3D Canvas Interactions: Raycast tap on Charlotte to pet her, or steer / cast!
  canvas.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    AudioSFX.unlock();

    if (state.fishPhase === "polaroid") {
      dismissPolaroid();
      return;
    }

    if (state.view === "bb") {
      state.input.primary = true;
      if (state.fishPhase === "strike") hookFish();
      return;
    }

    // 3D Raycast Charlotte hit-sphere!
    if (scene3d.hitTestCharlotte(e.clientX, e.clientY)) {
      petCharlotte(false);
      return;
    }

    var rect = canvas.getBoundingClientRect();
    var nx = (e.clientX - rect.left) / rect.width;
    var ny = (e.clientY - rect.top) / rect.height;
    if (!state.boat.anchored) {
      var boatNy = scene3d.VH ? (scene3d.lastSkiffY / scene3d.VH) : 0.65;
      if (nx < 0.42) state.input.left = true;
      else if (nx > 0.58) state.input.right = true;
      if (ny < boatNy - 0.08) state.input.up = true;
      else if (ny > boatNy + 0.08) state.input.down = true;
    } else {
      state.input.primary = true;
      startCast();
    }
  });

  hudPolaroid.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    dismissPolaroid();
  });

  function releaseCanvas() {
    state.input.left = false;
    state.input.right = false;
    state.input.up = false;
    state.input.down = false;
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
    var s3 = ensureShack3D();
    if (!s3 || !s3.hitTestCharlotte || s3.hitTestCharlotte(e.clientX, e.clientY)) {
      petCharlotte(true);
    }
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
    syncTopbar();
  });

  global.addEventListener("resize", function () {
    scene3d.resize();
  });

  // Keyboard support (Desktop: 8-way Arrows + WASD)
  global.addEventListener("keydown", function (e) {
    if (e.repeat) return;
    AudioSFX.unlock();
    if (e.code === "ArrowLeft" || e.code === "KeyA") { e.preventDefault(); state.input.left = true; }
    else if (e.code === "ArrowRight" || e.code === "KeyD") { e.preventDefault(); state.input.right = true; }
    else if (e.code === "ArrowUp" || e.code === "KeyW") { e.preventDefault(); state.input.up = true; }
    else if (e.code === "ArrowDown" || e.code === "KeyS") { e.preventDefault(); state.input.down = true; }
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
    } else if (e.code === "KeyC") {
      if (state.shackOpen) closeShack(); else openShack();
    } else if (e.code === "KeyP") {
      if (!albumModal.classList.contains("hidden")) closeAlbum(); else openAlbum();
    } else if (e.code === "KeyM") {
      btnSfx.click();
    } else if (e.code === "Escape") {
      closeShack();
      closeAlbum();
    }
  });
  global.addEventListener("keyup", function (e) {
    if (e.code === "ArrowLeft" || e.code === "KeyA") state.input.left = false;
    else if (e.code === "ArrowRight" || e.code === "KeyD") state.input.right = false;
    else if (e.code === "ArrowUp" || e.code === "KeyW") state.input.up = false;
    else if (e.code === "ArrowDown" || e.code === "KeyS") state.input.down = false;
    else if (e.code === "Space") {
      if (state.input.primary) {
        state.input.primary = false;
        releaseCast();
      }
    }
  });

  // Expose debug handle for automated QA verification
  global.__CHARLOTTE_V8__ = {
    state: state,
    save: save,
    scene3d: scene3d
  };

  // Main RAF loop
  var lastTs = 0;
  if (global.TitleScreen) {
    global.TitleScreen.setStartHandler(function (userInitiated) {
      state.input.left = false;
      state.input.right = false;
      state.input.up = false;
      state.input.down = false;
      state.input.primary = false;
      lastTs = 0;
      scene3d.resize();
      if (userInitiated && global.AudioSFX) global.AudioSFX.unlock();
    });
  }
  function frame(ts) {
    var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    update(dt);
    global.requestAnimationFrame(frame);
  }

  syncUI();
  global.requestAnimationFrame(frame);
})(window);
