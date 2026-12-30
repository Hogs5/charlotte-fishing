/* 2D Coastal Skiff World: 8-Way Movement, Depth Tiers & Cove Proximity */
(function (global) {
  "use strict";

  var BOUNDS = { minX: -880, maxX: 880, minDepth: 0, maxDepth: 1 };
  var DEPTH_LABELS = { far: "SHORE", mid: "MID", near: "DEEP" };

  // 5 Scenic Coastal Fishing Coves mapped to FishDB.LAKE_SPOTS species tables.
  // Depth is 0.0 (far waterline, close to shore) -> 1.0 (near waterline, deep water farthest from shore).
  // These depth bands intentionally differ from the landmark sheet; Artsy explicitly allowed this swap.
  var COAST_SPOTS = [
    {
      id: "cypress",
      name: "CYPRESS COVE",
      shortName: "CYPRESS COVE",
      coastX: -660,
      radius: 130,
      depthBand: "far",
      targetDepth: 0.14,
      depthMin: 0.0,
      depthMax: 0.42,
      species: ["largemouth", "black_crappie", "bluegill", "warmouth"]
    },
    {
      id: "farrington",
      name: "LIGHTHOUSE POINT",
      shortName: "LIGHTHOUSE PT",
      coastX: -140,
      radius: 135,
      depthBand: "mid",
      targetDepth: 0.50,
      depthMin: 0.22,
      depthMax: 0.78,
      species: ["striped_bass", "trophy_bass", "white_crappie", "spotted_gar"]
    },
    {
      id: "morgan",
      name: "MORGAN INLET",
      shortName: "MORGAN INLET",
      coastX: 240,
      radius: 130,
      depthBand: "far",
      targetDepth: 0.14,
      depthMin: 0.0,
      depthMax: 0.42,
      species: ["channel_cat", "white_bass", "largemouth", "bluegill"]
    },
    {
      id: "seaforth",
      name: "SEAFORTH REEF",
      shortName: "SEAFORTH REEF",
      coastX: 540,
      radius: 130,
      depthBand: "mid",
      targetDepth: 0.50,
      depthMin: 0.22,
      depthMax: 0.78,
      species: ["trophy_bass", "black_crappie", "warmouth", "golden_lunker"]
    },
    {
      id: "haw",
      name: "DEEP CHANNEL",
      shortName: "DEEP CHANNEL",
      coastX: 780,
      radius: 125,
      depthBand: "near",
      targetDepth: 0.86,
      depthMin: 0.58,
      depthMax: 1.0,
      species: ["night_striper", "golden_lunker", "channel_cat", "trophy_bass"]
    }
  ];

  // Discrete 3-tier selector with hysteresis so crossing a boundary never flickers.
  // Nominal cutoffs are 0.25 (far/mid) and 0.75 (mid/near) with +/-0.05 deadband.
  function resolveDepthTier(depth, currentTier) {
    if (currentTier === "far") {
      if (depth > 0.80) return "near";
      if (depth > 0.30) return "mid";
      return "far";
    }
    if (currentTier === "near") {
      if (depth < 0.20) return "far";
      if (depth < 0.70) return "mid";
      return "near";
    }
    if (depth < 0.20) return "far";
    if (depth > 0.80) return "near";
    return "mid";
  }

  function createBoatMode() {
    var bm = {
      x: -45,            // Starts framed right beside Lighthouse Point!
      y: 0,
      depth: 0.5,        // 0.0 = far (near shore), 0.5 = mid, 1.0 = near (deep water)
      depthTier: "mid",  // Discrete sprite tier: "far" | "mid" | "near"
      depthSpeed: 0,     // Signed depth velocity (depth units/s)
      maxDepthSpeed: 0.42,
      facing: 1,         // 1 = Right, -1 = Left
      angle: 0,
      turnVel: 0,
      speed: 0,          // Signed horizontal velocity (px/s)
      maxSpeed: 56,      // Relaxed, chill coastal cruising speed
      anchored: false,
      anchorSplash: 0,
      bobPhase: 0,
      wakePhase: 0,
      petTimer: 0,       // Charlotte happy wag animation when petted
      petBuffTimer: 0,   // 30s lucky bite buff after petting Charlotte
      barkTimer: 0,
      nearestSpot: null,
      inHotspot: false,
      inHotspotX: false,
      inHotspotDepth: false,
      spotDist: 999,
      bannerMsg: "CRUISE THE LAKE • TAP ANCHOR TO FISH",
      bannerTimer: 3.4
    };
    findNearestSpot(bm);
    return bm;
  }

  function findNearestSpot(bm) {
    var best = COAST_SPOTS[0];
    var bestScore = 99999;
    var bestDx = 99999;
    for (var i = 0; i < COAST_SPOTS.length; i++) {
      var sp = COAST_SPOTS[i];
      var dx = Math.abs(bm.x - sp.coastX);
      var dd = Math.abs(bm.depth - sp.targetDepth);
      // Horizontal position dominates so landmarks match the nearest cove; depth breaks close ties.
      var score = dx + dd * 40;
      if (score < bestScore) {
        bestScore = score;
        bestDx = dx;
        best = sp;
      }
    }
    bm.nearestSpot = best;
    bm.spotDist = bestDx;
    bm.inHotspotX = bestDx <= best.radius;
    bm.inHotspotDepth = bm.depth >= best.depthMin && bm.depth <= best.depthMax;
    bm.inHotspot = bm.inHotspotX && bm.inHotspotDepth;
    return best;
  }

  function toggleAnchor(bm) {
    bm.anchored = !bm.anchored;
    bm.anchorSplash = 1.0;
    findNearestSpot(bm);
    if (bm.anchored) {
      bm.speed = 0;
      bm.depthSpeed = 0;
      bm.turnVel = 0;
      if (bm.inHotspot) {
        bm.bannerMsg = "ANCHORED AT " + bm.nearestSpot.name + "!";
      } else {
        bm.bannerMsg = "ANCHORED NEAR " + bm.nearestSpot.shortName;
      }
      bm.bannerTimer = 2.4;
    } else {
      bm.bannerMsg = "ANCHOR UP • CRUISING THE LAKE";
      bm.bannerTimer = 2.0;
    }
    return bm.anchored;
  }

  function updateBoatMode(bm, dt, input) {
    var moveNorm = Math.min(1, Math.hypot(
      bm.speed / (bm.maxSpeed || 56),
      bm.depthSpeed / (bm.maxDepthSpeed || 0.42)
    ));
    bm.bobPhase += dt * (bm.anchored ? 2.1 : (2.4 + moveNorm * 1.7));
    if (bm.anchorSplash > 0) bm.anchorSplash = Math.max(0, bm.anchorSplash - dt * 1.4);
    if (bm.petTimer > 0) bm.petTimer = Math.max(0, bm.petTimer - dt);
    if (bm.petBuffTimer > 0) bm.petBuffTimer = Math.max(0, bm.petBuffTimer - dt);
    if (bm.barkTimer > 0) bm.barkTimer = Math.max(0, bm.barkTimer - dt);
    if (bm.bannerTimer > 0) bm.bannerTimer = Math.max(0, bm.bannerTimer - dt);

    if (!bm.anchored) {
      var steerX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      var steerY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
      if (steerX !== 0) {
        bm.facing = steerX;
      }
      var mag = Math.hypot(steerX, steerY);
      if (mag > 1) {
        steerX /= mag;
        steerY /= mag;
      }

      var targetSpd = steerX * bm.maxSpeed;
      var accelX = steerX !== 0 ? 4.8 : 3.2;
      bm.speed += (targetSpd - bm.speed) * Math.min(1, dt * accelX);
      if (Math.abs(bm.speed) < 0.25 && steerX === 0) bm.speed = 0;

      var targetDepthSpd = steerY * bm.maxDepthSpeed;
      var accelY = steerY !== 0 ? 4.8 : 3.4;
      bm.depthSpeed += (targetDepthSpd - bm.depthSpeed) * Math.min(1, dt * accelY);
      if (Math.abs(bm.depthSpeed) < 0.004 && steerY === 0) bm.depthSpeed = 0;

      bm.x += bm.speed * dt;
      bm.depth += bm.depthSpeed * dt;

      var combined = Math.hypot(bm.speed, bm.depthSpeed * 90);
      bm.wakePhase += dt * combined * 0.25;

      // Soft coast & depth bounds
      if (bm.x < BOUNDS.minX) { bm.x = BOUNDS.minX; bm.speed = Math.max(0, bm.speed); }
      if (bm.x > BOUNDS.maxX) { bm.x = BOUNDS.maxX; bm.speed = Math.min(0, bm.speed); }
      if (bm.depth < BOUNDS.minDepth) { bm.depth = BOUNDS.minDepth; bm.depthSpeed = Math.max(0, bm.depthSpeed); }
      if (bm.depth > BOUNDS.maxDepth) { bm.depth = BOUNDS.maxDepth; bm.depthSpeed = Math.min(0, bm.depthSpeed); }

      bm.depthTier = resolveDepthTier(bm.depth, bm.depthTier);
    } else {
      bm.speed = 0;
      bm.depthSpeed = 0;
    }

    var prevHotspot = bm.inHotspot;
    var prevSpotId = bm.nearestSpot ? bm.nearestSpot.id : null;
    findNearestSpot(bm);

    if (!bm.anchored && bm.inHotspot && (!prevHotspot || prevSpotId !== bm.nearestSpot.id)) {
      bm.bannerMsg = "★ " + bm.nearestSpot.name + " • TAP ANCHOR TO FISH!";
      bm.bannerTimer = 2.6;
    }
  }

  global.Modes = {
    BOUNDS: BOUNDS,
    COAST_SPOTS: COAST_SPOTS,
    DEPTH_LABELS: DEPTH_LABELS,
    resolveDepthTier: resolveDepthTier,
    createBoatMode: createBoatMode,
    findNearestSpot: findNearestSpot,
    toggleAnchor: toggleAnchor,
    updateBoatMode: updateBoatMode
  };
})(window);
