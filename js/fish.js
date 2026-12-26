/* Jordan Lake, NC Fish Species, Pixel Fish Renderer & LocalStorage Album */
(function (global) {
  "use strict";

  var STORAGE_KEY = "charlotte_fishing_v1";

  var SPECIES = [
    // Daytime Creek (Morgan Creek / New Hope Creek — Jordan Lake Piedmont)
    {
      id: "bluegill", name: "BLUEGILL", spot: "creek",
      minOz: 5, maxOz: 18, minIn: 6, maxIn: 11, rarity: 34,
      fight: 0.7, runFreq: 0.85,
      cols: { back: "grn_1", mid: "wat_2", belly: "sun_1", stripe: "grn_0", fin: "wat_3" }
    },
    {
      id: "warmouth", name: "WARMOUTH", spot: "creek",
      minOz: 6, maxOz: 22, minIn: 6, maxIn: 11, rarity: 24,
      fight: 0.8, runFreq: 0.95,
      cols: { back: "wd_1", mid: "tan_1", belly: "sun_2", stripe: "out_umber", fin: "wd_2" }
    },
    {
      id: "black_crappie", name: "BLACK CRAPPIE", spot: "creek",
      minOz: 10, maxOz: 36, minIn: 9, maxIn: 15, rarity: 22,
      fight: 0.85, runFreq: 0.95,
      cols: { back: "stn_0", mid: "stn_2", belly: "crm_3", stripe: "out_char", fin: "stn_1" }
    },
    {
      id: "white_bass", name: "WHITE BASS", spot: "creek",
      minOz: 18, maxOz: 54, minIn: 11, maxIn: 18, rarity: 18,
      fight: 1.1, runFreq: 1.3,
      cols: { back: "stn_1", mid: "slv_1", belly: "crm_3", stripe: "stn_0", fin: "blu_2" }
    },
    {
      id: "largemouth", name: "LARGEMOUTH BASS", spot: "creek",
      minOz: 32, maxOz: 136, minIn: 14, maxIn: 25, rarity: 20,
      fight: 1.3, runFreq: 1.3,
      cols: { back: "grn_0", mid: "grn_3", belly: "crm_3", stripe: "out_leaf", fin: "grn_1" }
    },
    {
      id: "striped_bass", name: "STRIPED BASS", spot: "creek",
      minOz: 56, maxOz: 176, minIn: 18, maxIn: 29, rarity: 10,
      fight: 1.5, runFreq: 1.45,
      cols: { back: "wat_1", mid: "slv_1", belly: "crm_3", stripe: "out_water", fin: "stn_2" }
    },
    {
      id: "golden_lunker", name: "JORDAN LUNKER", spot: "creek",
      minOz: 112, maxOz: 192, minIn: 22, maxIn: 28, rarity: 4,
      fight: 1.6, runFreq: 1.55,
      cols: { back: "tan_1", mid: "yel_2", belly: "yel_3", stripe: "sun_0", fin: "sun_2" }
    },

    // Sunset Dock (Farrington Point / Ebenezer Point — Jordan Lake)
    {
      id: "channel_cat", name: "CHANNEL CATFISH", spot: "dock",
      minOz: 38, maxOz: 164, minIn: 16, maxIn: 29, rarity: 30,
      fight: 1.35, runFreq: 1.1,
      cols: { back: "stn_0", mid: "stn_1", belly: "crm_2", stripe: "out_char", fin: "stn_0" }
    },
    {
      id: "trophy_bass", name: "TROPHY LARGEMOUTH", spot: "dock",
      minOz: 58, maxOz: 184, minIn: 17, maxIn: 27, rarity: 26,
      fight: 1.45, runFreq: 1.4,
      cols: { back: "grn_0", mid: "grn_3", belly: "crm_3", stripe: "out_char", fin: "grn_2" }
    },
    {
      id: "white_crappie", name: "WHITE CRAPPIE", spot: "dock",
      minOz: 14, maxOz: 44, minIn: 10, maxIn: 16, rarity: 22,
      fight: 0.95, runFreq: 1.0,
      cols: { back: "twi_1", mid: "blu_2", belly: "crm_3", stripe: "twi_0", fin: "blu_1" }
    },
    {
      id: "night_striper", name: "NIGHT STRIPER", spot: "dock",
      minOz: 64, maxOz: 210, minIn: 19, maxIn: 31, rarity: 14,
      fight: 1.55, runFreq: 1.5,
      cols: { back: "twi_1", mid: "slv_1", belly: "crm_3", stripe: "out_water", fin: "blu_2" }
    },
    {
      id: "spotted_gar", name: "SPOTTED GAR", spot: "dock",
      minOz: 48, maxOz: 148, minIn: 22, maxIn: 34, rarity: 12,
      fight: 1.45, runFreq: 1.45,
      cols: { back: "grn_1", mid: "tan_2", belly: "crm_2", stripe: "out_umber", fin: "tan_1" }
    }
  ];

  function getById(id) {
    for (var i = 0; i < SPECIES.length; i++) {
      if (SPECIES[i].id === id) return SPECIES[i];
    }
    return SPECIES[4];
  }

  function formatWeight(oz) {
    var wholeOz = Math.round(oz);
    if (wholeOz < 16) return wholeOz + " OZ";
    var lbs = Math.floor(wholeOz / 16);
    var rem = wholeOz % 16;
    return lbs + "LB " + rem + "OZ";
  }

  function rollCatch(spot, hotspotBonus, spotLabel) {
    var pool = [];
    var total = 0;
    for (var i = 0; i < SPECIES.length; i++) {
      var sp = SPECIES[i];
      if (sp.spot !== spot) continue;
      var w = sp.rarity;
      if (hotspotBonus && sp.rarity <= 20) {
        w = Math.round(w * 2.1);
      }
      pool.push({ sp: sp, w: w });
      total += w;
    }
    var r = Math.random() * total;
    var chosen = pool[0].sp;
    for (var j = 0; j < pool.length; j++) {
      r -= pool[j].w;
      if (r <= 0) { chosen = pool[j].sp; break; }
    }
    var sizeRoll = Math.pow(Math.random(), hotspotBonus ? 0.62 : 1.12);
    var oz = Math.round(chosen.minOz + (chosen.maxOz - chosen.minOz) * sizeRoll);
    var inches = +(chosen.minIn + (chosen.maxIn - chosen.minIn) * sizeRoll).toFixed(1);
    return {
      speciesId: chosen.id,
      name: chosen.name,
      spot: spot,
      spotLabel: spotLabel || (spot === "dock" ? "FARRINGTON PT" : "MORGAN CREEK"),
      oz: oz,
      inches: inches,
      weightLabel: formatWeight(oz),
      fight: chosen.fight,
      runFreq: chosen.runFreq,
      isTrophy: sizeRoll > 0.68 || chosen.rarity <= 14,
      cols: chosen.cols,
      ts: Date.now()
    };
  }

  // Crisp pixel-art fish renderer (Polaroid Trophy Card & Album!)
  function drawPixelFish(ctx, speciesId, cx, cy, scale) {
    var sp = getById(speciesId);
    var cols = sp.cols;
    var s = scale || 1;
    function p(dx, dy, w, h, col) {
      ctx.fillStyle = GBA.c(col);
      ctx.fillRect(Math.round(cx + dx * s), Math.round(cy + dy * s), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)));
    }
    // Forked tail fin
    p(10, -5, 4, 3, cols.fin);
    p(12, -6, 3, 2, cols.back);
    p(10, 2, 4, 3, cols.fin);
    p(12, 4, 3, 2, cols.back);
    p(9, -2, 3, 4, cols.mid);

    // Spiny dorsal fin
    p(-3, -7, 9, 2, cols.fin);
    p(-2, -8, 2, 1, cols.back);
    p(1, -8, 2, 1, cols.back);
    p(4, -8, 2, 1, cols.back);

    // Body silhouette & shading
    p(-12, -4, 22, 8, "out_char");
    p(-11, -5, 20, 10, cols.back);
    p(-10, -3, 19, 6, cols.mid);
    p(-9, 2, 17, 3, cols.belly);
    p(-7, 4, 13, 1, "crm_3");

    // Lateral stripe / bars
    if (speciesId === "striped_bass" || speciesId === "night_striper" || speciesId === "white_bass") {
      p(-8, -2, 16, 1, cols.stripe);
      p(-8, 0, 16, 1, cols.stripe);
      p(-7, 2, 14, 1, cols.stripe);
    } else {
      for (var x = -8; x <= 7; x += 2) {
        p(x, -1 + (x % 4 === 0 ? 1 : 0), 2, 2, cols.stripe);
      }
    }

    // Open jaw / snout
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

    // Eye & gill plate
    p(-10, -3, 2, 2, "yel_3");
    p(-10, -3, 1, 1, "out_char");
    p(-6, -2, 1, 5, cols.back);

    // Pectoral & anal fins
    p(-5, 3, 3, 3, cols.fin);
    p(4, 4, 4, 2, cols.fin);
  }

  function defaultSave() {
    return {
      totalCatches: 0,
      bond: 3,
      pbs: {},
      album: []
    };
  }

  function loadSave() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultSave();
      var parsed = JSON.parse(raw);
      return Object.assign(defaultSave(), parsed);
    } catch (e) {
      return defaultSave();
    }
  }

  function writeSave(save) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (e) {}
  }

  function recordCatch(save, catchObj) {
    save.totalCatches = (save.totalCatches || 0) + 1;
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
    if (isPB || catchObj.isTrophy || save.album.length < 4) {
      save.album.unshift({
        speciesId: catchObj.speciesId,
        name: catchObj.name,
        spot: catchObj.spot,
        spotLabel: catchObj.spotLabel,
        oz: catchObj.oz,
        inches: catchObj.inches,
        weightLabel: catchObj.weightLabel,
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
    getById: getById,
    formatWeight: formatWeight,
    rollCatch: rollCatch,
    drawPixelFish: drawPixelFish,
    loadSave: loadSave,
    writeSave: writeSave,
    recordCatch: recordCatch
  };
})(window);
