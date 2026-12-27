/* 2D Side-Scrolling Coastal Skiff World & Cove Proximity */
(function (global) {
  "use strict";

  var BOUNDS = { minX: -880, maxX: 880 };

  // 5 Scenic Coastal Fishing Coves mapped to FishDB.LAKE_SPOTS species tables
  var COAST_SPOTS = [
    {
      id: "cypress",
      name: "CYPRESS COVE",
      shortName: "CYPRESS COVE",
      coastX: -660,
      radius: 130,
      species: ["largemouth", "black_crappie", "bluegill", "warmouth"]
    },
    {
      id: "farrington",
      name: "LIGHTHOUSE POINT",
      shortName: "LIGHTHOUSE PT",
      coastX: -140,
      radius: 135,
      species: ["striped_bass", "trophy_bass", "white_crappie", "spotted_gar"]
    },
    {
      id: "morgan",
      name: "MORGAN INLET",
      shortName: "MORGAN INLET",
      coastX: 240,
      radius: 130,
      species: ["channel_cat", "white_bass", "largemouth", "bluegill"]
    },
    {
      id: "seaforth",
      name: "SEAFORTH REEF",
      shortName: "SEAFORTH REEF",
      coastX: 540,
      radius: 130,
      species: ["trophy_bass", "black_crappie", "warmouth", "golden_lunker"]
    },
    {
      id: "haw",
      name: "DEEP CHANNEL",
      shortName: "DEEP CHANNEL",
      coastX: 780,
      radius: 125,
      species: ["night_striper", "golden_lunker", "channel_cat", "trophy_bass"]
    }
  ];

  function createBoatMode() {
    var bm = {
      x: -45,            // Starts framed right beside Lighthouse Point!
      y: 0,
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
      spotDist: 999,
      bannerMsg: "CRUISE THE COAST • TAP ANCHOR TO FISH",
      bannerTimer: 3.4
    };
    findNearestSpot(bm);
    return bm;
  }

  function findNearestSpot(bm) {
    var best = COAST_SPOTS[0];
    var bestD = 99999;
    for (var i = 0; i < COAST_SPOTS.length; i++) {
      var d = Math.abs(bm.x - COAST_SPOTS[i].coastX);
      if (d < bestD) {
        bestD = d;
        best = COAST_SPOTS[i];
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
      bm.bannerMsg = "ANCHOR UP • CRUISING THE COAST";
      bm.bannerTimer = 2.0;
    }
    return bm.anchored;
  }

  function updateBoatMode(bm, dt, input) {
    bm.bobPhase += dt * (bm.anchored ? 2.1 : (2.4 + Math.abs(bm.speed) * 0.03));
    if (bm.anchorSplash > 0) bm.anchorSplash = Math.max(0, bm.anchorSplash - dt * 1.4);
    if (bm.petTimer > 0) bm.petTimer = Math.max(0, bm.petTimer - dt);
    if (bm.petBuffTimer > 0) bm.petBuffTimer = Math.max(0, bm.petBuffTimer - dt);
    if (bm.barkTimer > 0) bm.barkTimer = Math.max(0, bm.barkTimer - dt);
    if (bm.bannerTimer > 0) bm.bannerTimer = Math.max(0, bm.bannerTimer - dt);

    if (!bm.anchored) {
      var steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (steer !== 0) {
        bm.facing = steer;
      }
      var targetSpd = steer * bm.maxSpeed;
      var accel = steer !== 0 ? 4.8 : 3.2;
      bm.speed += (targetSpd - bm.speed) * Math.min(1, dt * accel);
      if (Math.abs(bm.speed) < 0.25 && steer === 0) bm.speed = 0;

      bm.x += bm.speed * dt;
      bm.wakePhase += dt * Math.abs(bm.speed) * 0.25;

      if (bm.x < BOUNDS.minX) {
        bm.x = BOUNDS.minX;
        bm.speed = 0;
      } else if (bm.x > BOUNDS.maxX) {
        bm.x = BOUNDS.maxX;
        bm.speed = 0;
      }
    } else {
      bm.speed += (0 - bm.speed) * Math.min(1, dt * 6.5);
    }

    findNearestSpot(bm);
  }

  global.Modes = {
    BOUNDS: BOUNDS,
    COAST_SPOTS: COAST_SPOTS,
    createBoatMode: createBoatMode,
    findNearestSpot: findNearestSpot,
    toggleAnchor: toggleAnchor,
    updateBoatMode: updateBoatMode
  };
})(window);
