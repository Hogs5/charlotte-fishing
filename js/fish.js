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
    toys: [
      { id: "toy_none",     name: "NO TOY EQUIPPED",   price: 0,   desc: "Standard fish sizes",         bigBoost: 0.00, col: "stn_1" },
      { id: "toy_softball", name: "YELLOW SOFTBALL",   price: 25,  desc: "+15% Big Fish Chance",        bigBoost: 0.15, col: "yel_2" },
      { id: "toy_bass",     name: "SQUEAKY GREEN BASS",price: 65,  desc: "+30% Big Fish Chance",        bigBoost: 0.30, col: "grn_3" },
      { id: "toy_rope",     name: "BRAIDED ROPE TUG",  price: 120, desc: "+45% Big Fish Chance",        bigBoost: 0.45, col: "red_1" },
      { id: "toy_duck",     name: "LUCKY LAKE DUCK",   price: 195, desc: "+65% Big & Trophy Fish!",     bigBoost: 0.65, col: "sun_2" }
    ],
    outfits: [
      { id: "fit_collar",  name: "PINK COLLAR",     price: 0,   desc: "Charlotte's signature look", col: "char_pink" },
      { id: "fit_rain",    name: "YELLOW RAINCOAT", price: 35,  desc: "Overcast lake slicker",      col: "yel_2" },
      { id: "fit_plaid",   name: "PLAID BANDANA",   price: 60,  desc: "Cozy red-navy flannel",      col: "boat_red_2" },
      { id: "fit_sweater", name: "CREAM SWEATER",   price: 95,  desc: "Thick cable-knit warmth",    col: "boat_crm" },
      { id: "fit_cap",     name: "CAPTAIN'S CAP",   price: 150, desc: "First mate of Jordan Lake",  col: "dnm_1" }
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

  function getBigFishBoost(save, petBuffActive) {
    var toy = findShopItem("toys", (save && save.equippedToy) || "toy_none");
    var boost = toy ? toy.bigBoost : 0;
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
    var pool = [];
    var total = 0;
    for (var i = 0; i < SPECIES.length; i++) {
      var sp = SPECIES[i];
      if (allowedIds && allowedIds.indexOf(sp.id) === -1) continue;
      if (!allowedIds && (spotIdOrPool === "creek" || spotIdOrPool === "dock") && sp.spot !== spotIdOrPool) continue;
      var w = sp.rarity;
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

  function drawPixelFish(ctx, speciesId, cx, cy, scale) {
    var sp = getById(speciesId);
    var cols = sp.cols;
    var s = scale || 1;
    function p(dx, dy, w, h, col) {
      ctx.fillStyle = GBA.c(col);
      ctx.fillRect(Math.round(cx + dx * s), Math.round(cy + dy * s), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)));
    }
    p(10, -5, 4, 3, cols.fin);
    p(12, -6, 3, 2, cols.back);
    p(10, 2, 4, 3, cols.fin);
    p(12, 4, 3, 2, cols.back);
    p(9, -2, 3, 4, cols.mid);

    p(-3, -7, 9, 2, cols.fin);
    p(-2, -8, 2, 1, cols.back);
    p(1, -8, 2, 1, cols.back);
    p(4, -8, 2, 1, cols.back);

    p(-12, -4, 22, 8, "out_char");
    p(-11, -5, 20, 10, cols.back);
    p(-10, -3, 19, 6, cols.mid);
    p(-9, 2, 17, 3, cols.belly);
    p(-7, 4, 13, 1, "crm_3");

    if (speciesId === "striped_bass" || speciesId === "night_striper" || speciesId === "white_bass") {
      p(-8, -2, 16, 1, cols.stripe);
      p(-8, 0, 16, 1, cols.stripe);
      p(-7, 2, 14, 1, cols.stripe);
    } else {
      for (var x = -8; x <= 7; x += 2) {
        p(x, -1 + (x % 4 === 0 ? 1 : 0), 2, 2, cols.stripe);
      }
    }

    p(-14, -2, 4, 5, cols.mid);
    p(-15, 0, 3, 2, "out_char");
    p(-14, 2, 4, 2, cols.belly);

    if (speciesId === "channel_cat") {
      p(-16, 1, 3, 1, "stn_3");
      p(-15, 3, 3, 1, "stn_3");
    } else if (speciesId === "spotted_gar") {
      p(-18, -1, 5, 2, cols.mid);
      p(-18, 1, 4, 1, "crm_3");
    }

    p(-10, -3, 2, 2, "yel_3");
    p(-10, -3, 1, 1, "out_char");
    p(-6, -2, 1, 5, cols.back);

    p(-5, 3, 3, 3, cols.fin);
    p(4, 4, 4, 2, cols.fin);
  }

  function defaultSave() {
    return {
      totalCatches: 0,
      cash: 25,
      bond: 3,
      pets: 0,
      ownedTackle: ["rod_0"],
      equippedRod: "rod_0",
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
      : cat === "toys" ? "ownedToys"
      : cat === "outfits" ? "ownedOutfits"
      : "ownedDecor";
    var equipKey = cat === "tackle" ? "equippedRod"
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
    getBigFishBoost: getBigFishBoost,
    getCashMult: getCashMult,
    getTensionAssist: getTensionAssist,
    formatWeight: formatWeight,
    rollCatch: rollCatch,
    drawPixelFish: drawPixelFish,
    loadSave: loadSave,
    writeSave: writeSave,
    buyOrEquip: buyOrEquip,
    recordCatch: recordCatch
  };
})(window);
