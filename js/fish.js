/* Jordan Lake, NC Fish Species, Boat Spots, Economy, Upgrades & LocalStorage Album */
(function (global) {
  "use strict";

  var STORAGE_KEY = "charlotte_fishing_v2";
  var LEGACY_KEY = "charlotte_fishing_v1";

  var SPECIES = [
    {
      id: "bluegill", name: "BLUEGILL", spot: "creek", baseCash: 10,
      minOz: 5, maxOz: 18, minIn: 6, maxIn: 11, rarity: 34,
      fight: 0.7, runFreq: 0.85,
      cols: { back: "grn_1", mid: "wat_2", belly: "sun_1", stripe: "grn_0", fin: "wat_3" }
    },
    {
      id: "warmouth", name: "WARMOUTH", spot: "creek", baseCash: 12,
      minOz: 6, maxOz: 22, minIn: 6, maxIn: 11, rarity: 24,
      fight: 0.8, runFreq: 0.95,
      cols: { back: "wd_1", mid: "tan_1", belly: "sun_2", stripe: "out_umber", fin: "wd_2" }
    },
    {
      id: "black_crappie", name: "BLACK CRAPPIE", spot: "creek", baseCash: 16,
      minOz: 10, maxOz: 36, minIn: 9, maxIn: 15, rarity: 24,
      fight: 0.85, runFreq: 0.95,
      cols: { back: "stn_0", mid: "stn_2", belly: "crm_3", stripe: "out_char", fin: "stn_1" }
    },
    {
      id: "white_bass", name: "WHITE BASS", spot: "creek", baseCash: 20,
      minOz: 18, maxOz: 54, minIn: 11, maxIn: 18, rarity: 20,
      fight: 1.05, runFreq: 1.2,
      cols: { back: "stn_1", mid: "slv_1", belly: "crm_3", stripe: "stn_0", fin: "blu_2" }
    },
    {
      id: "largemouth", name: "LARGEMOUTH BASS", spot: "creek", baseCash: 26,
      minOz: 32, maxOz: 136, minIn: 14, maxIn: 25, rarity: 22,
      fight: 1.25, runFreq: 1.25,
      cols: { back: "grn_0", mid: "grn_3", belly: "crm_3", stripe: "out_leaf", fin: "grn_1" }
    },
    {
      id: "striped_bass", name: "STRIPED BASS", spot: "creek", baseCash: 38,
      minOz: 56, maxOz: 176, minIn: 18, maxIn: 29, rarity: 14,
      fight: 1.45, runFreq: 1.4,
      cols: { back: "wat_1", mid: "slv_1", belly: "crm_3", stripe: "out_water", fin: "stn_2" }
    },
    {
      id: "golden_lunker", name: "JORDAN LUNKER", spot: "creek", baseCash: 65,
      minOz: 112, maxOz: 192, minIn: 22, maxIn: 28, rarity: 6,
      fight: 1.55, runFreq: 1.5,
      cols: { back: "tan_1", mid: "yel_2", belly: "yel_3", stripe: "sun_0", fin: "sun_2" }
    },
    {
      id: "channel_cat", name: "CHANNEL CATFISH", spot: "dock", baseCash: 28,
      minOz: 38, maxOz: 164, minIn: 16, maxIn: 29, rarity: 26,
      fight: 1.3, runFreq: 1.1,
      cols: { back: "stn_0", mid: "stn_1", belly: "crm_2", stripe: "out_char", fin: "stn_0" }
    },
    {
      id: "trophy_bass", name: "TROPHY LARGEMOUTH", spot: "dock", baseCash: 45,
      minOz: 58, maxOz: 184, minIn: 17, maxIn: 27, rarity: 20,
      fight: 1.4, runFreq: 1.35,
      cols: { back: "grn_0", mid: "grn_3", belly: "crm_3", stripe: "out_char", fin: "grn_2" }
    },
    {
      id: "white_crappie", name: "WHITE CRAPPIE", spot: "dock", baseCash: 18,
      minOz: 14, maxOz: 44, minIn: 10, maxIn: 16, rarity: 22,
      fight: 0.9, runFreq: 1.0,
      cols: { back: "twi_1", mid: "blu_2", belly: "crm_3", stripe: "twi_0", fin: "blu_1" }
    },
    {
      id: "night_striper", name: "DEEP STRIPER", spot: "dock", baseCash: 55,
      minOz: 64, maxOz: 210, minIn: 19, maxIn: 31, rarity: 12,
      fight: 1.5, runFreq: 1.45,
      cols: { back: "twi_1", mid: "slv_1", belly: "crm_3", stripe: "out_water", fin: "blu_2" }
    },
    {
      id: "spotted_gar", name: "SPOTTED GAR", spot: "dock", baseCash: 40,
      minOz: 48, maxOz: 148, minIn: 22, maxIn: 34, rarity: 12,
      fight: 1.4, runFreq: 1.4,
      cols: { back: "grn_1", mid: "tan_2", belly: "crm_2", stripe: "out_umber", fin: "tan_1" }
    }
  ];

  // 5 Real Jordan Lake, NC Boat Fishing Spots (2D world coordinates; boat starts at 0, 0 facing -Y north)
  var LAKE_SPOTS = [
    {
      id: "cypress",
      name: "CYPRESS STUMPS",
      shortName: "CYPRESS",
      x: -115,
      y: -110,
      radius: 58,
      species: ["largemouth", "black_crappie", "bluegill", "warmouth"]
    },
    {
      id: "morgan",
      name: "MORGAN CREEK",
      shortName: "MORGAN",
      x: 120,
      y: -155,
      radius: 62,
      species: ["channel_cat", "white_bass", "largemouth", "bluegill"]
    },
    {
      id: "farrington",
      name: "FARRINGTON PT",
      shortName: "FARRINGTON",
      x: -145,
      y: -270,
      radius: 64,
      species: ["striped_bass", "trophy_bass", "white_crappie", "spotted_gar"]
    },
    {
      id: "seaforth",
      name: "SEAFORTH COVE",
      shortName: "SEAFORTH",
      x: 140,
      y: -305,
      radius: 64,
      species: ["trophy_bass", "black_crappie", "warmouth", "golden_lunker"]
    },
    {
      id: "haw",
      name: "HAW RIVER DEEP",
      shortName: "HAW DEEP",
      x: 0,
      y: -410,
      radius: 70,
      species: ["night_striper", "golden_lunker", "channel_cat", "trophy_bass"]
    }
  ];

  // Cozy Shack Shop Catalog
  var SHOP = {
    tackle: [
      { id: "rod_0", name: "STARTER SPIN ROD", price: 0,   desc: "Reliable Jordan Lake rod", cashMult: 1.0,  tensionAssist: 0.0 },
      { id: "rod_1", name: "FIBERGLASS BASS ROD", price: 40,  desc: "+15% Cash, smoother reel", cashMult: 1.15, tensionAssist: 0.14 },
      { id: "rod_2", name: "CARBON PRO COMBO",    price: 100, desc: "+30% Cash, steady line",   cashMult: 1.30, tensionAssist: 0.28 },
      { id: "rod_3", name: "TOURNAMENT GRAPHITE", price: 210, desc: "+50% Cash, trophy control",cashMult: 1.50, tensionAssist: 0.42 }
    ],
    lures: [
      { id: "lure_worm",    name: "LIVE EARTHWORMS",  shortName: "WORMS",     price: 0,   desc: "Reliable all-around lake bites",             biteSpeed: 1.00, bigBonus: 0.00, speciesBoost: [],                                                bobberCol: "#D93B3B" },
      { id: "lure_minnow",  name: "CRAPPIE MINNOWS",  shortName: "MINNOWS",   price: 30,  desc: "+35% faster bites • Crappie & Bluegill",     biteSpeed: 1.35, bigBonus: 0.00, speciesBoost: ["black_crappie","white_crappie","bluegill","white_bass"], bobberCol: "#4CC9E0" },
      { id: "lure_popper",  name: "TOPWATER POPPER",  shortName: "POPPER",    price: 55,  desc: "Attracts Bass • +10% Big Fish",              biteSpeed: 1.10, bigBonus: 0.10, speciesBoost: ["largemouth","trophy_bass"],                      bobberCol: "#5FD45B" },
      { id: "lure_crank",   name: "DEEP CRANKBAIT",   shortName: "CRANKBAIT", price: 85,  desc: "Attracts Stripers & Gar • +15% Big Fish",    biteSpeed: 1.15, bigBonus: 0.15, speciesBoost: ["striped_bass","night_striper","spotted_gar"],    bobberCol: "#F28B30" },
      { id: "lure_stink",   name: "CATFISH STINKBAIT",shortName: "STINKBAIT", price: 110, desc: "Heavy bottom bites • Huge Catfish +20%",     biteSpeed: 1.20, bigBonus: 0.20, speciesBoost: ["channel_cat","warmouth"],                        bobberCol: "#B36AE2" },
      { id: "lure_spinner", name: "GOLD SPINNERBAIT", shortName: "SPINNER",   price: 165, desc: "Trophy magnet • Lunkers & Bass +30% Big!",   biteSpeed: 1.25, bigBonus: 0.30, speciesBoost: ["golden_lunker","trophy_bass","night_striper"],   bobberCol: "#FFD147" }
    ],
    toys: [
      { id: "toy_none",     name: "NO TOY EQUIPPED",    price: 0,   desc: "Standard fish sizes",         bigBoost: 0.00, col: "stn_1" },
      { id: "toy_softball", name: "YELLOW SOFTBALL",    price: 25,  desc: "+15% Big Fish Chance",        bigBoost: 0.15, col: "yel_2" },
      { id: "toy_frisbee",  name: "FLOATING FRISBEE",   price: 45,  desc: "+22% Big Fish Chance",        bigBoost: 0.22, col: "sky_2" },
      { id: "toy_bass",     name: "SQUEAKY GREEN BASS", price: 65,  desc: "+30% Big Fish Chance",        bigBoost: 0.30, col: "grn_3" },
      { id: "toy_trout",    name: "CRINKLE TROUT",      price: 90,  desc: "+38% Big Fish Chance",        bigBoost: 0.38, col: "teal_2" },
      { id: "toy_rope",     name: "BRAIDED ROPE TUG",   price: 120, desc: "+45% Big Fish Chance",        bigBoost: 0.45, col: "red_1" },
      { id: "toy_beaver",   name: "PLUSH BEAVER",       price: 155, desc: "+55% Big Fish Chance",        bigBoost: 0.55, col: "brn_2" },
      { id: "toy_duck",     name: "LUCKY LAKE DUCK",    price: 195, desc: "+65% Big & Trophy Fish!",     bigBoost: 0.65, col: "sun_2" },
      { id: "toy_goldball", name: "GOLDEN TENNIS BALL", price: 260, desc: "+80% Big & Trophy Fish!",     bigBoost: 0.80, col: "sun_2" }
    ],
    outfits: [
      { id: "fit_collar",   name: "PINK COLLAR",      price: 0,   desc: "Charlotte's signature look",        col: "char_pink" },
      { id: "fit_rain",     name: "YELLOW RAINCOAT",  price: 35,  desc: "Overcast lake slicker",             col: "yel_2" },
      { id: "fit_lifevest", name: "ORANGE LIFE VEST", price: 50,  desc: "Safety orange + reflective strap",  col: "sun_2" },
      { id: "fit_plaid",    name: "PLAID BANDANA",    price: 60,  desc: "Cozy red-navy flannel",             col: "boat_red_2" },
      { id: "fit_beanie",   name: "COZY KNIT BEANIE", price: 80,  desc: "Forest-green knit with pom-pom",    col: "grn_3" },
      { id: "fit_sweater",  name: "CREAM SWEATER",    price: 95,  desc: "Thick cable-knit warmth",           col: "boat_crm" },
      { id: "fit_camo",     name: "CAMO FISHING VEST",price: 125, desc: "Olive & tan outdoor field vest",    col: "grn_2" },
      { id: "fit_cap",      name: "CAPTAIN'S CAP",    price: 150, desc: "First mate of Jordan Lake",         col: "dnm_1" },
      { id: "fit_hoodie",   name: "RED LAKE HOODIE",  price: 180, desc: "Cozy crimson lakeside pullover",    col: "boat_red_2" }
    ],
    decor: [
      { id: "dec_lantern", name: "BRASS LANTERN",   price: 30,  desc: "Warm glow by the window" },
      { id: "dec_stove",   name: "CAST-IRON STOVE", price: 75,  desc: "Crackling lake cabin fire" },
      { id: "dec_rug",     name: "BRAIDED DOG RUG", price: 115, desc: "Cozy spot for Charlotte" },
      { id: "dec_trophy",  name: "GOLD BASS PLAQUE",price: 190, desc: "Wall mount for trophies" }
    ]
  };

  function getById(id) {
    for (var i = 0; i < SPECIES.length; i++) {
      if (SPECIES[i].id === id) return SPECIES[i];
    }
    return SPECIES[4];
  }

  function findShopItem(cat, id) {
    var list = SHOP[cat] || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return list[0] || null;
  }

  function getEquippedLure(save) {
    return findShopItem("lures", (save && save.equippedLure) || "lure_worm");
  }

  function getLureBiteSpeed(save) {
    var lure = getEquippedLure(save);
    return lure && lure.biteSpeed ? lure.biteSpeed : 1.0;
  }

  function getBigFishBoost(save, petBuffActive) {
    var toy = findShopItem("toys", (save && save.equippedToy) || "toy_none");
    var lure = getEquippedLure(save);
    var boost = (toy ? toy.bigBoost : 0) + (lure && lure.bigBonus ? lure.bigBonus : 0);
    if (petBuffActive) boost += 0.15;
    return boost;
  }

  function getCashMult(save) {
    var rod = findShopItem("tackle", (save && save.equippedRod) || "rod_0");
    return rod ? rod.cashMult : 1.0;
  }

  function getTensionAssist(save) {
    var rod = findShopItem("tackle", (save && save.equippedRod) || "rod_0");
    return rod ? rod.tensionAssist : 0.0;
  }

  function formatWeight(oz) {
    var wholeOz = Math.round(oz);
    if (wholeOz < 16) return wholeOz + " OZ";
    var lbs = Math.floor(wholeOz / 16);
    var rem = wholeOz % 16;
    return lbs + "LB " + rem + "OZ";
  }

  function rollCatch(spotIdOrPool, hotspotBonus, spotLabel, save, petBuffActive) {
    var allowedIds = null;
    for (var si = 0; si < LAKE_SPOTS.length; si++) {
      if (LAKE_SPOTS[si].id === spotIdOrPool) {
        allowedIds = LAKE_SPOTS[si].species;
        break;
      }
    }

    var bigBoost = getBigFishBoost(save, petBuffActive);
    var lure = getEquippedLure(save);
    var boostedSpecies = (lure && lure.speciesBoost) ? lure.speciesBoost : [];
    var pool = [];
    var total = 0;
    for (var i = 0; i < SPECIES.length; i++) {
      var sp = SPECIES[i];
      if (allowedIds && allowedIds.indexOf(sp.id) === -1) continue;
      if (!allowedIds && (spotIdOrPool === "creek" || spotIdOrPool === "dock") && sp.spot !== spotIdOrPool) continue;
      var w = sp.rarity;
      if (boostedSpecies.indexOf(sp.id) >= 0) {
        w = Math.round(w * 2.4);
      }
      if ((hotspotBonus || bigBoost > 0) && sp.rarity <= 20) {
        w = Math.round(w * (1 + (hotspotBonus ? 0.65 : 0) + bigBoost * 1.4));
      }
      pool.push({ sp: sp, w: w });
      total += w;
    }
    if (!pool.length) {
      for (var k = 0; k < SPECIES.length; k++) {
        pool.push({ sp: SPECIES[k], w: SPECIES[k].rarity });
        total += SPECIES[k].rarity;
      }
    }

    var r = Math.random() * total;
    var chosen = pool[0].sp;
    for (var j = 0; j < pool.length; j++) {
      r -= pool[j].w;
      if (r <= 0) { chosen = pool[j].sp; break; }
    }

    // Toy big-fish boost + hotspot shift size distribution strongly upward!
    var exp = Math.max(0.32, 1.12 - (hotspotBonus ? 0.25 : 0) - bigBoost * 0.68);
    var sizeRoll = Math.pow(Math.random(), exp);
    var oz = Math.round(chosen.minOz + (chosen.maxOz - chosen.minOz) * sizeRoll);
    var inches = +(chosen.minIn + (chosen.maxIn - chosen.minIn) * sizeRoll).toFixed(1);
    var isTrophy = sizeRoll > 0.68 || chosen.rarity <= 12;

    var basePay = chosen.baseCash || 15;
    var weightFactor = 0.75 + sizeRoll * 1.15 + (isTrophy ? 0.35 : 0);
    var cash = Math.max(8, Math.round(basePay * weightFactor * getCashMult(save)));

    return {
      speciesId: chosen.id,
      name: chosen.name,
      spot: spotIdOrPool || "boat",
      spotLabel: spotLabel || "JORDAN LAKE",
      oz: oz,
      inches: inches,
      weightLabel: formatWeight(oz),
      fight: chosen.fight,
      runFreq: chosen.runFreq,
      isTrophy: isTrophy,
      cash: cash,
      toyBoosted: bigBoost > 0,
      cols: chosen.cols,
      ts: Date.now()
    };
  }

  // Species-specific rich PBR-inspired color palettes & anatomical archetypes
  var FISH_ART = {
    bluegill:      { shape: "panfish",  back: "#234638", mid: "#3B7A68", belly: "#E8A23A", fin: "#355D54", mark: "bars",    earSpot: "#151D22", eye: "#D8A648" },
    warmouth:      { shape: "panfish",  back: "#3F311F", mid: "#7A603A", belly: "#D69C45", fin: "#58442B", mark: "mottle",  earSpot: "#1A1614", eye: "#C84A32" },
    black_crappie: { shape: "panfish",  back: "#2C383B", mid: "#7C8E92", belly: "#E4E9E6", fin: "#4E5F63", mark: "speckle", earSpot: null,      eye: "#B8C4BC" },
    white_crappie: { shape: "panfish",  back: "#364A54", mid: "#92A9B2", belly: "#EEF2F0", fin: "#647B86", mark: "bars_soft", earSpot: null,    eye: "#C6D2CC" },
    white_bass:    { shape: "bass",     back: "#394D58", mid: "#A4B6BE", belly: "#F2F5F4", fin: "#6E838D", mark: "stripes", eye: "#C8D0C4" },
    largemouth:    { shape: "bass",     back: "#263F26", mid: "#567B42", belly: "#EAE6D4", fin: "#3E5835", mark: "lateral", eye: "#C9A246" },
    trophy_bass:   { shape: "bass",     back: "#1E3520", mid: "#496D36", belly: "#E8E2CC", fin: "#334C2C", mark: "lateral", eye: "#D69F38" },
    striped_bass:  { shape: "striper",  back: "#2A434E", mid: "#9AB0B8", belly: "#F1F4F4", fin: "#566D77", mark: "stripes", eye: "#D4C688" },
    night_striper: { shape: "striper",  back: "#1E3140", mid: "#7D96A6", belly: "#E4ECEF", fin: "#455B6B", mark: "stripes", eye: "#D8C47A" },
    golden_lunker: { shape: "bass",     back: "#8A5E14", mid: "#E2B23C", belly: "#FFF0B0", fin: "#BA8624", mark: "lunker",  eye: "#FF7838" },
    channel_cat:   { shape: "catfish",  back: "#364044", mid: "#6B7678", belly: "#D8D4C6", fin: "#4B5458", mark: "spots",   eye: "#B8A464" },
    spotted_gar:   { shape: "gar",      back: "#3E4B2E", mid: "#888C5E", belly: "#DDD8C0", fin: "#6A6844", mark: "gar_spots", eye: "#D4B652" }
  };

  function drawOvercastBackdrop(ctx, w, h) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;

    // 1. Overcast Jordan Lake Sky
    var horizonY = Math.round(h * 0.36);
    var skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, "#5B6D75");
    skyGrad.addColorStop(0.55, "#8799A0");
    skyGrad.addColorStop(1, "#BAC6C9");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, horizonY + 2);

    // Subtle volumetric cloud-break shaft
    var shaftGrad = ctx.createLinearGradient(w * 0.58, 0, w * 0.42, horizonY);
    shaftGrad.addColorStop(0, "rgba(232, 240, 242, 0.24)");
    shaftGrad.addColorStop(1, "rgba(220, 232, 235, 0.0)");
    ctx.fillStyle = shaftGrad;
    ctx.beginPath();
    ctx.moveTo(w * 0.44, 0);
    ctx.lineTo(w * 0.72, 0);
    ctx.lineTo(w * 0.56, horizonY);
    ctx.lineTo(w * 0.26, horizonY);
    ctx.closePath();
    ctx.fill();

    // 2. Distant Misty Pine Ridge Silhouette
    ctx.fillStyle = "#46585E";
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    for (var x = 0; x <= w; x += Math.max(4, w / 36)) {
      var ridge = Math.sin(x * 0.032) * h * 0.045 + Math.cos(x * 0.095) * h * 0.025;
      ctx.lineTo(x, horizonY - h * 0.065 - Math.abs(ridge));
    }
    ctx.lineTo(w, horizonY);
    ctx.closePath();
    ctx.fill();

    // Near pine silhouettes along shoreline
    ctx.fillStyle = "#2A3B41";
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 1);
    for (var px = 0; px <= w; px += Math.max(3, w / 52)) {
      var treeH = h * (0.028 + 0.055 * (0.5 + 0.5 * Math.sin(px * 0.21 + 1.3)) * (0.55 + 0.45 * Math.cos(px * 0.045)));
      ctx.lineTo(px, horizonY - treeH);
    }
    ctx.lineTo(w, horizonY + 1);
    ctx.closePath();
    ctx.fill();

    // 3. Moody Reflective Overcast Lake Water
    var watGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    watGrad.addColorStop(0, "#4B646D");
    watGrad.addColorStop(0.22, "#324952");
    watGrad.addColorStop(0.68, "#20333B");
    watGrad.addColorStop(1, "#142228");
    ctx.fillStyle = watGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Soft misty horizon blend
    var mistGrad = ctx.createLinearGradient(0, horizonY - h * 0.06, 0, horizonY + h * 0.12);
    mistGrad.addColorStop(0, "rgba(195, 208, 212, 0.0)");
    mistGrad.addColorStop(0.45, "rgba(195, 208, 212, 0.32)");
    mistGrad.addColorStop(1, "rgba(195, 208, 212, 0.0)");
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, horizonY - h * 0.06, w, h * 0.18);

    // Subtle horizontal overcast water ripples
    ctx.strokeStyle = "rgba(198, 216, 222, 0.16)";
    ctx.lineWidth = Math.max(1, h * 0.006);
    for (var ry = 0; ry < 7; ry++) {
      var yLine = horizonY + (h - horizonY) * (0.10 + ry * 0.13);
      var rx = w * (0.08 + ((ry * 37) % 52) / 100);
      var rw = w * (0.22 + ((ry * 19) % 24) / 100);
      ctx.beginPath();
      ctx.moveTo(rx, yLine);
      ctx.lineTo(rx + rw, yLine);
      ctx.stroke();
    }

    // Subtle photographic vignette
    var vig = ctx.createRadialGradient(w * 0.5, h * 0.52, w * 0.25, w * 0.5, h * 0.52, w * 0.72);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(10, 16, 20, 0.38)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    ctx.restore();
  }

  function drawFinRays(ctx, x0, y0, pts, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.9;
    ctx.globalAlpha = 0.42;
    for (var i = 0; i < pts.length; i++) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFishArt(ctx, speciesId, cx, cy, scale) {
    var art = FISH_ART[speciesId] || FISH_ART.largemouth;
    var s = scale || 1.0;

    // Base design unit: fish spans roughly -72..+72 in X (144px wide at scale=1)
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    var shape = art.shape;
    var bodyLen = shape === "gar" ? 78 : (shape === "panfish" ? 56 : (shape === "striper" ? 68 : 64));
    var bodyH   = shape === "gar" ? 13 : (shape === "panfish" ? 31 : (shape === "catfish" ? 21 : 24));

    // Soft ambient shadow beneath fish for 3D depth
    ctx.save();
    ctx.shadowColor = "rgba(6, 12, 16, 0.55)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 6;

    // ---- 1. TAIL (CAUDAL) FIN ----
    ctx.fillStyle = art.fin;
    ctx.beginPath();
    if (shape === "gar") {
      // Rounded spotted gar tail
      ctx.moveTo(bodyLen * 0.72, -5);
      ctx.quadraticCurveTo(bodyLen * 1.06, -15, bodyLen * 1.08, 0);
      ctx.quadraticCurveTo(bodyLen * 1.06, 15, bodyLen * 0.72, 5);
    } else if (shape === "catfish" || shape === "striper") {
      // Deeply forked athletic tail
      ctx.moveTo(bodyLen * 0.68, -6);
      ctx.quadraticCurveTo(bodyLen * 0.92, -24, bodyLen * 1.08, -22);
      ctx.quadraticCurveTo(bodyLen * 0.92, -4, bodyLen * 0.86, 0);
      ctx.quadraticCurveTo(bodyLen * 0.92, 4, bodyLen * 1.08, 22);
      ctx.quadraticCurveTo(bodyLen * 0.92, 24, bodyLen * 0.68, 6);
    } else {
      // Classic broad bass / panfish tail
      ctx.moveTo(bodyLen * 0.66, -7);
      ctx.quadraticCurveTo(bodyLen * 0.90, -23, bodyLen * 1.05, -19);
      ctx.quadraticCurveTo(bodyLen * 0.95, 0, bodyLen * 1.05, 19);
      ctx.quadraticCurveTo(bodyLen * 0.90, 23, bodyLen * 0.66, 7);
    }
    ctx.closePath();
    ctx.fill();
    drawFinRays(ctx, bodyLen * 0.70, 0, [
      [bodyLen * 1.01, -14], [bodyLen * 0.98, -7], [bodyLen * 0.95, 0], [bodyLen * 0.98, 7], [bodyLen * 1.01, 14]
    ], "#10181C");

    // ---- 2. DORSAL & ANAL FINS ----
    ctx.fillStyle = art.fin;
    ctx.beginPath();
    if (shape === "gar") {
      // Rear-set dorsal fin
      ctx.moveTo(bodyLen * 0.34, -bodyH * 0.78);
      ctx.quadraticCurveTo(bodyLen * 0.56, -bodyH * 1.95, bodyLen * 0.66, -bodyH * 0.65);
    } else if (shape === "catfish") {
      // Tall triangular dorsal + small adipose fin
      ctx.moveTo(-bodyLen * 0.14, -bodyH * 0.88);
      ctx.quadraticCurveTo(-bodyLen * 0.02, -bodyH * 1.75, bodyLen * 0.12, -bodyH * 0.82);
    } else if (shape === "panfish") {
      // Long continuous spiny + soft dorsal
      ctx.moveTo(-bodyLen * 0.24, -bodyH * 0.86);
      ctx.quadraticCurveTo(bodyLen * 0.08, -bodyH * 1.48, bodyLen * 0.44, -bodyH * 1.10);
      ctx.quadraticCurveTo(bodyLen * 0.52, -bodyH * 0.72, bodyLen * 0.42, -bodyH * 0.60);
    } else {
      // Notched double bass dorsal
      ctx.moveTo(-bodyLen * 0.22, -bodyH * 0.86);
      ctx.quadraticCurveTo(-bodyLen * 0.02, -bodyH * 1.56, bodyLen * 0.14, -bodyH * 0.86);
      ctx.quadraticCurveTo(bodyLen * 0.32, -bodyH * 1.52, bodyLen * 0.48, -bodyH * 0.70);
    }
    ctx.closePath();
    ctx.fill();

    // Anal fin (bottom rear)
    ctx.beginPath();
    ctx.moveTo(bodyLen * 0.16, bodyH * 0.74);
    ctx.quadraticCurveTo(bodyLen * 0.36, bodyH * 1.45, bodyLen * 0.52, bodyH * 0.62);
    ctx.closePath();
    ctx.fill();

    // Pelvic fin (bottom mid)
    ctx.beginPath();
    ctx.moveTo(-bodyLen * 0.18, bodyH * 0.84);
    ctx.quadraticCurveTo(-bodyLen * 0.06, bodyH * 1.38, bodyLen * 0.06, bodyH * 0.86);
    ctx.closePath();
    ctx.fill();

    // ---- 3. MAIN BODY SILHOUETTE & 3D CYLINDRICAL SHADING ----
    function traceBodyPath() {
      ctx.beginPath();
      if (shape === "gar") {
        // Long narrow beak snout + streamlined torpedo body
        ctx.moveTo(-bodyLen * 1.05, -2.5);
        ctx.lineTo(-bodyLen * 0.42, -7.5);
        ctx.bezierCurveTo(-bodyLen * 0.10, -bodyH * 1.08, bodyLen * 0.42, -bodyH * 1.05, bodyLen * 0.74, -5.5);
        ctx.lineTo(bodyLen * 0.74, 5.5);
        ctx.bezierCurveTo(bodyLen * 0.42, bodyH * 1.05, -bodyLen * 0.10, bodyH * 1.02, -bodyLen * 0.42, 6.8);
        ctx.lineTo(-bodyLen * 1.05, 2.2);
      } else if (shape === "panfish") {
        // Tall rounded sunfish/crappie profile
        ctx.moveTo(-bodyLen * 0.94, 1);
        ctx.bezierCurveTo(-bodyLen * 0.76, -bodyH * 0.72, -bodyLen * 0.20, -bodyH * 1.15, bodyLen * 0.28, -bodyH * 0.96);
        ctx.bezierCurveTo(bodyLen * 0.52, -bodyH * 0.80, bodyLen * 0.62, -9, bodyLen * 0.72, -6);
        ctx.lineTo(bodyLen * 0.72, 6);
        ctx.bezierCurveTo(bodyLen * 0.62, 9, bodyLen * 0.52, bodyH * 0.82, bodyLen * 0.24, bodyH * 0.98);
        ctx.bezierCurveTo(-bodyLen * 0.22, bodyH * 1.14, -bodyLen * 0.76, bodyH * 0.76, -bodyLen * 0.94, 1);
      } else if (shape === "catfish") {
        // Smooth sloped head & tapered muscular catfish body
        ctx.moveTo(-bodyLen * 0.95, 3);
        ctx.bezierCurveTo(-bodyLen * 0.72, -bodyH * 0.88, -bodyLen * 0.10, -bodyH * 1.06, bodyLen * 0.32, -bodyH * 0.82);
        ctx.bezierCurveTo(bodyLen * 0.54, -bodyH * 0.64, bodyLen * 0.64, -7, bodyLen * 0.74, -5);
        ctx.lineTo(bodyLen * 0.74, 5);
        ctx.bezierCurveTo(bodyLen * 0.62, 8, bodyLen * 0.48, bodyH * 0.76, bodyLen * 0.16, bodyH * 0.94);
        ctx.bezierCurveTo(-bodyLen * 0.34, bodyH * 1.04, -bodyLen * 0.76, bodyH * 0.72, -bodyLen * 0.95, 3);
      } else {
        // Athletic Largemouth / Striped / Jordan Lunker Bass
        ctx.moveTo(-bodyLen * 0.96, 1);
        ctx.bezierCurveTo(-bodyLen * 0.72, -bodyH * 0.82, -bodyLen * 0.18, -bodyH * 1.12, bodyLen * 0.28, -bodyH * 0.94);
        ctx.bezierCurveTo(bodyLen * 0.54, -bodyH * 0.76, bodyLen * 0.62, -9, bodyLen * 0.72, -6);
        ctx.lineTo(bodyLen * 0.72, 6);
        ctx.bezierCurveTo(bodyLen * 0.62, 9, bodyLen * 0.52, bodyH * 0.76, bodyLen * 0.22, bodyH * 0.94);
        ctx.bezierCurveTo(-bodyLen * 0.22, bodyH * 1.10, -bodyLen * 0.74, bodyH * 0.84, -bodyLen * 0.96, 1);
      }
      ctx.closePath();
    }

    var bodyGrad = ctx.createLinearGradient(0, -bodyH, 0, bodyH);
    bodyGrad.addColorStop(0.0, art.back);
    bodyGrad.addColorStop(0.36, art.mid);
    bodyGrad.addColorStop(0.68, art.mid);
    bodyGrad.addColorStop(0.95, art.belly);
    ctx.fillStyle = bodyGrad;
    traceBodyPath();
    ctx.fill();
    ctx.restore(); // end drop shadow

    // ---- 4. CLIPPED SPECIES MARKINGS & METALLIC SPECULAR SHEEN ----
    ctx.save();
    traceBodyPath();
    ctx.clip();

    // Soft specular wet-scale sheen along upper flank
    var sheen = ctx.createLinearGradient(0, -bodyH * 0.75, 0, bodyH * 0.25);
    sheen.addColorStop(0.0, "rgba(255, 255, 255, 0.0)");
    sheen.addColorStop(0.35, art.mark === "lunker" ? "rgba(255, 248, 195, 0.42)" : "rgba(235, 248, 252, 0.26)");
    sheen.addColorStop(1.0, "rgba(255, 255, 255, 0.0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(-bodyLen * 1.1, -bodyH, bodyLen * 2.2, bodyH * 1.4);

    // Markings by species
    if (art.mark === "lateral" || art.mark === "lunker") {
      // Bold mottled lateral bass band
      ctx.fillStyle = art.mark === "lunker" ? "rgba(148, 92, 12, 0.42)" : "rgba(22, 36, 20, 0.56)";
      for (var bi = -4; bi <= 5; bi++) {
        ctx.beginPath();
        ctx.ellipse(bi * 8.5, -1.5 + Math.sin(bi * 0.9) * 1.8, 6.2, 4.4, 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (art.mark === "stripes") {
      // Crisp dark horizontal striper lines
      ctx.strokeStyle = "rgba(18, 30, 38, 0.65)";
      ctx.lineWidth = 2.0;
      for (var si = -2; si <= 2; si++) {
        ctx.beginPath();
        ctx.moveTo(-bodyLen * 0.48, si * 5.2 - 1);
        ctx.quadraticCurveTo(0, si * 5.6 - 2, bodyLen * 0.68, si * 3.0);
        ctx.stroke();
      }
    } else if (art.mark === "bars" || art.mark === "bars_soft") {
      ctx.fillStyle = art.mark === "bars" ? "rgba(16, 36, 30, 0.34)" : "rgba(26, 44, 52, 0.24)";
      for (var vi = -3; vi <= 3; vi++) {
        ctx.beginPath();
        ctx.ellipse(vi * 10.5, -3, 3.6, bodyH * 0.72, 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (art.mark === "speckle" || art.mark === "mottle") {
      ctx.fillStyle = "rgba(18, 24, 26, 0.42)";
      for (var sp = 0; sp < 26; sp++) {
        var sx = -bodyLen * 0.45 + ((sp * 19) % 72);
        var sy = -bodyH * 0.78 + ((sp * 13) % Math.round(bodyH * 1.25));
        ctx.beginPath();
        ctx.ellipse(sx, sy, 2.6 + (sp % 2), 1.9, (sp % 3) * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (art.mark === "spots" || art.mark === "gar_spots") {
      ctx.fillStyle = "rgba(18, 22, 18, 0.56)";
      var count = art.mark === "gar_spots" ? 22 : 12;
      for (var ci = 0; ci < count; ci++) {
        var gx = -bodyLen * 0.35 + ((ci * 17) % Math.round(bodyLen * 1.05));
        var gy = -bodyH * 0.62 + ((ci * 11) % Math.round(bodyH * 1.05));
        ctx.beginPath();
        ctx.arc(gx, gy, art.mark === "gar_spots" ? 2.4 : 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Subtle dark dorsal rim shading
    ctx.strokeStyle = "rgba(12, 20, 24, 0.48)";
    ctx.lineWidth = 1.6;
    traceBodyPath();
    ctx.stroke();
    ctx.restore();

    // ---- 5. GILL PLATE, PECTORAL FIN, MOUTH, WHISKERS & EYE ----
    var gillX = shape === "gar" ? -bodyLen * 0.32 : -bodyLen * 0.42;
    ctx.strokeStyle = "rgba(18, 26, 28, 0.62)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(gillX - 7, 1, bodyH * 0.56, -0.78, 0.86);
    ctx.stroke();

    // Bluegill / Warmouth ear flap spot
    if (art.earSpot) {
      ctx.fillStyle = art.earSpot;
      ctx.beginPath();
      ctx.ellipse(gillX + 3, -1, 4.6, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Translucent pectoral fin right behind gill
    ctx.save();
    ctx.fillStyle = art.fin;
    ctx.globalAlpha = 0.82;
    ctx.beginPath();
    ctx.moveTo(gillX + 4, bodyH * 0.16);
    ctx.quadraticCurveTo(gillX + 22, bodyH * 0.08, gillX + 20, bodyH * 0.54);
    ctx.quadraticCurveTo(gillX + 10, bodyH * 0.58, gillX + 4, bodyH * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Mouth / jaw line
    ctx.strokeStyle = "rgba(16, 22, 24, 0.72)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (shape === "gar") {
      ctx.moveTo(-bodyLen * 1.04, 0.5);
      ctx.lineTo(-bodyLen * 0.46, 2.5);
    } else {
      ctx.moveTo(-bodyLen * 0.94, 2.2);
      ctx.quadraticCurveTo(-bodyLen * 0.76, 5.8, -bodyLen * 0.62, 4.0);
    }
    ctx.stroke();

    // Channel Catfish barbels (whiskers!)
    if (shape === "catfish") {
      ctx.strokeStyle = "#2A3034";
      ctx.lineWidth = 1.6;
      ctx.lineCap = "round";
      var whiskers = [
        [[-bodyLen * 0.90, 2], [-bodyLen * 1.08, -6], [-bodyLen * 1.18, -12]],
        [[-bodyLen * 0.92, 5], [-bodyLen * 1.10, 12], [-bodyLen * 1.14, 20]],
        [[-bodyLen * 0.84, 7], [-bodyLen * 0.96, 16], [-bodyLen * 0.94, 23]]
      ];
      for (var wi = 0; wi < whiskers.length; wi++) {
        ctx.beginPath();
        ctx.moveTo(whiskers[wi][0][0], whiskers[wi][0][1]);
        ctx.quadraticCurveTo(whiskers[wi][1][0], whiskers[wi][1][1], whiskers[wi][2][0], whiskers[wi][2][1]);
        ctx.stroke();
      }
    }

    // Glossy 3D Eye with Iris + Pupil + Crisp Catchlight
    var eyeX = shape === "gar" ? -bodyLen * 0.44 : -bodyLen * 0.64;
    var eyeY = shape === "gar" ? -2.8 : -bodyH * 0.24;
    var eyeR = shape === "gar" ? 3.5 : 5.2;
    ctx.fillStyle = art.eye;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(12, 18, 20, 0.75)";
    ctx.lineWidth = 1.0;
    ctx.stroke();

    ctx.fillStyle = "#0F1417";
    ctx.beginPath();
    ctx.arc(eyeX - 0.5, eyeY, eyeR * 0.56, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(eyeX - eyeR * 0.28, eyeY - eyeR * 0.28, eyeR * 0.24, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Backward-compatible alias so legacy callers automatically get smooth high-res fish art
  function drawPixelFish(ctx, speciesId, cx, cy, scale) {
    // Legacy scale was ~1.9 (album 96px) or ~3.6 (polaroid 192px); map cleanly if called directly
    var mappedScale = scale > 2.2 ? (scale / 3.6) * 1.0 : (scale / 1.9) * 0.58;
    drawFishArt(ctx, speciesId, cx, cy, mappedScale);
  }

  function defaultSave() {
    return {
      totalCatches: 0,
      cash: 25,
      bond: 3,
      pets: 0,
      ownedTackle: ["rod_0"],
      equippedRod: "rod_0",
      ownedLures: ["lure_worm"],
      equippedLure: "lure_worm",
      ownedToys: ["toy_none"],
      equippedToy: "toy_none",
      ownedOutfits: ["fit_collar"],
      equippedOutfit: "fit_collar",
      ownedDecor: [],
      pbs: {},
      album: []
    };
  }

  function loadSave() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return Object.assign(defaultSave(), JSON.parse(raw));
      }
      var oldRaw = global.localStorage.getItem(LEGACY_KEY);
      if (oldRaw) {
        var old = JSON.parse(oldRaw);
        var migrated = defaultSave();
        migrated.totalCatches = old.totalCatches || 0;
        migrated.pbs = old.pbs || {};
        migrated.album = old.album || [];
        migrated.cash = 25 + (old.totalCatches || 0) * 15;
        return migrated;
      }
      return defaultSave();
    } catch (e) {
      return defaultSave();
    }
  }

  function writeSave(save) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (e) {}
  }

  function buyOrEquip(save, cat, itemId) {
    var item = findShopItem(cat, itemId);
    if (!item) return { ok: false, msg: "ITEM NOT FOUND" };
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
    var hasItem = owned.indexOf(itemId) >= 0;

    if (!hasItem) {
      if ((save.cash || 0) < item.price) {
        return { ok: false, msg: "NEED $" + (item.price - (save.cash || 0)) + " MORE!" };
      }
      save.cash = (save.cash || 0) - item.price;
      owned.push(itemId);
      save[ownedKey] = owned;
      if (equipKey) save[equipKey] = itemId;
      writeSave(save);
      return { ok: true, bought: true, msg: "BOUGHT " + item.name + "!" };
    }

    if (equipKey) {
      save[equipKey] = itemId;
      writeSave(save);
      return { ok: true, bought: false, msg: "EQUIPPED " + item.name };
    }
    return { ok: true, bought: false, msg: item.name + " IN SHACK!" };
  }

  function recordCatch(save, catchObj) {
    save.totalCatches = (save.totalCatches || 0) + 1;
    save.cash = (save.cash || 0) + (catchObj.cash || 15);
    var prev = save.pbs[catchObj.speciesId];
    var isPB = !prev || catchObj.oz > prev.oz;
    catchObj.isPB = isPB;
    if (isPB) {
      save.pbs[catchObj.speciesId] = {
        oz: catchObj.oz,
        inches: catchObj.inches,
        weightLabel: catchObj.weightLabel,
        name: catchObj.name,
        spot: catchObj.spot,
        spotLabel: catchObj.spotLabel
      };
    }
    if (isPB || catchObj.isTrophy || save.album.length < 6) {
      save.album.unshift({
        speciesId: catchObj.speciesId,
        name: catchObj.name,
        spot: catchObj.spot,
        spotLabel: catchObj.spotLabel,
        oz: catchObj.oz,
        inches: catchObj.inches,
        weightLabel: catchObj.weightLabel,
        cash: catchObj.cash,
        isPB: isPB,
        ts: catchObj.ts
      });
      if (save.album.length > 24) save.album.length = 24;
    }
    writeSave(save);
    return isPB;
  }

  global.FishDB = {
    SPECIES: SPECIES,
    LAKE_SPOTS: LAKE_SPOTS,
    SHOP: SHOP,
    getById: getById,
    findShopItem: findShopItem,
    getEquippedLure: getEquippedLure,
    getLureBiteSpeed: getLureBiteSpeed,
    getBigFishBoost: getBigFishBoost,
    getCashMult: getCashMult,
    getTensionAssist: getTensionAssist,
    formatWeight: formatWeight,
    rollCatch: rollCatch,
    drawOvercastBackdrop: drawOvercastBackdrop,
    drawFishArt: drawFishArt,
    drawPixelFish: drawPixelFish,
    loadSave: loadSave,
    writeSave: writeSave,
    buyOrEquip: buyOrEquip,
    recordCatch: recordCatch
  };
})(window);
