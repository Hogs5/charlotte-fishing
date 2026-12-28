/* Procedural PBR Texture Generator (Diffuse, Normal, Roughness, AO & Particle Sprites) */
(function (global) {
  "use strict";

  function makeCanvas(w, h) {
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  // Deterministic pseudo-random hash for tileable procedural noise
  function hash2(x, y, seed) {
    var n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  function tileableNoise(u, v, period, seed) {
    var x = u * period;
    var y = v * period;
    var x0 = Math.floor(x);
    var y0 = Math.floor(y);
    var fx = x - x0;
    var fy = y - y0;
    var sx = fx * fx * (3 - 2 * fx);
    var sy = fy * fy * (3 - 2 * fy);
    var ix0 = ((x0 % period) + period) % period;
    var iy0 = ((y0 % period) + period) % period;
    var ix1 = (ix0 + 1) % period;
    var iy1 = (iy0 + 1) % period;
    var n00 = hash2(ix0, iy0, seed);
    var n10 = hash2(ix1, iy0, seed);
    var n01 = hash2(ix0, iy1, seed);
    var n11 = hash2(ix1, iy1, seed);
    var nx0 = n00 + (n10 - n00) * sx;
    var nx1 = n01 + (n11 - n01) * sx;
    return nx0 + (nx1 - nx0) * sy;
  }

  function fbmTileable(u, v, basePeriod, octaves, seed) {
    var val = 0;
    var amp = 0.5;
    var freq = basePeriod;
    var norm = 0;
    for (var i = 0; i < octaves; i++) {
      val += tileableNoise(u, v, freq, seed + i * 19) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2;
    }
    return val / norm;
  }

  // Convert a grayscale heightfield Float32Array into a tangent-space normal map CanvasTexture
  function heightToNormalTexture(THREE, heights, size, strength, repeatX, repeatY) {
    var c = makeCanvas(size, size);
    var ctx = c.getContext("2d");
    var img = ctx.createImageData(size, size);
    var d = img.data;
    for (var y = 0; y < size; y++) {
      var ym = (y - 1 + size) % size;
      var yp = (y + 1) % size;
      for (var x = 0; x < size; x++) {
        var xm = (x - 1 + size) % size;
        var xp = (x + 1) % size;
        var hL = heights[y * size + xm];
        var hR = heights[y * size + xp];
        var hD = heights[ym * size + x];
        var hU = heights[yp * size + x];
        var dx = (hL - hR) * strength;
        var dy = (hD - hU) * strength;
        var dz = 1.0;
        var invLen = 1.0 / Math.sqrt(dx * dx + dy * dy + dz * dz);
        var idx = (y * size + x) * 4;
        d[idx]     = Math.round((dx * invLen * 0.5 + 0.5) * 255);
        d[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
        d[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX || 1, repeatY || 1);
    tex.needsUpdate = true;
    return tex;
  }

  function buildWaterNormals(THREE) {
    var size = 128;
    var hA = new Float32Array(size * size);
    var hB = new Float32Array(size * size);
    for (var y = 0; y < size; y++) {
      var v = y / size;
      for (var x = 0; x < size; x++) {
        var u = x / size;
        // Layered gentle lake chop + fine capillary ripples
        var w1 = Math.sin((u * 3 + v * 2) * Math.PI * 2) * 0.25;
        var w2 = Math.cos((u * 5 - v * 4) * Math.PI * 2) * 0.16;
        var n1 = fbmTileable(u, v, 6, 3, 11);
        hA[y * size + x] = n1 * 0.65 + w1 + w2;

        var w3 = Math.sin((u * 4 - v * 3) * Math.PI * 2) * 0.22;
        var n2 = fbmTileable(u, v, 8, 3, 47);
        hB[y * size + x] = n2 * 0.72 + w3;
      }
    }
    return {
      normalA: heightToNormalTexture(THREE, hA, size, 2.2, 24, 24),
      normalB: heightToNormalTexture(THREE, hB, size, 1.8, 34, 34)
    };
  }

  function buildCarpetPBR(THREE) {
    var size = 128;
    var cMap = makeCanvas(size, size);
    var cRough = makeCanvas(size, size);
    var ctxM = cMap.getContext("2d");
    var ctxR = cRough.getContext("2d");
    var imgM = ctxM.createImageData(size, size);
    var imgR = ctxR.createImageData(size, size);
    var heights = new Float32Array(size * size);

    for (var y = 0; y < size; y++) {
      var v = y / size;
      for (var x = 0; x < size; x++) {
        var u = x / size;
        var rib = Math.sin(u * Math.PI * 2 * 32) * 0.5 + 0.5;
        var weave = Math.sin(v * Math.PI * 2 * 32 + (x % 2) * 1.5) * 0.5 + 0.5;
        var grain = hash2(x, y, 91);
        var h = rib * 0.45 + weave * 0.35 + grain * 0.2;
        heights[y * size + x] = h;

        // Matte charcoal #4E514F with subtle weave variation
        var shade = 0.84 + h * 0.26;
        var idx = (y * size + x) * 4;
        imgM.data[idx]     = Math.min(255, Math.round(78 * shade));
        imgM.data[idx + 1] = Math.min(255, Math.round(81 * shade));
        imgM.data[idx + 2] = Math.min(255, Math.round(79 * shade));
        imgM.data[idx + 3] = 255;

        // Roughness 0.85 - 0.94 (217 - 240)
        var rVal = Math.round(217 + (1 - h) * 23);
        imgR.data[idx] = imgR.data[idx + 1] = imgR.data[idx + 2] = rVal;
        imgR.data[idx + 3] = 255;
      }
    }
    ctxM.putImageData(imgM, 0, 0);
    ctxR.putImageData(imgR, 0, 0);

    var map = new THREE.CanvasTexture(cMap);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(3, 6);

    var roughnessMap = new THREE.CanvasTexture(cRough);
    roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(3, 6);

    var normalMap = heightToNormalTexture(THREE, heights, size, 2.6, 3, 6);
    return { map: map, normalMap: normalMap, roughnessMap: roughnessMap };
  }

  function buildHullPBR(THREE) {
    var size = 128;
    var cMap = makeCanvas(size, size);
    var cRough = makeCanvas(size, size);
    var cAO = makeCanvas(size, size);
    var ctxM = cMap.getContext("2d");
    var ctxR = cRough.getContext("2d");
    var ctxA = cAO.getContext("2d");
    var imgM = ctxM.createImageData(size, size);
    var imgR = ctxR.createImageData(size, size);
    var imgA = ctxA.createImageData(size, size);
    var heights = new Float32Array(size * size);

    for (var y = 0; y < size; y++) {
      var v = y / size;
      for (var x = 0; x < size; x++) {
        var u = x / size;
        var wear = fbmTileable(u, v, 4, 3, 33);
        var scratch = Math.abs(Math.sin((u * 14 + wear * 2) * Math.PI)) < 0.04 ? 0.14 : 0;
        var waterline = v < 0.22 ? (0.22 - v) / 0.22 : 0;
        heights[y * size + x] = wear * 0.4 + scratch;

        // Weathered faded crimson #7E2E2B with cream pinstripe near top & waterline grime
        var r = 126, g = 46, b = 43;
        if (v > 0.78 && v < 0.85) {
          r = 200; g = 190; b = 168; // Cream #C8BEA8 trim stripe
        } else {
          var fade = 0.85 + wear * 0.25;
          r = Math.round(r * fade + scratch * 60);
          g = Math.round(g * fade + scratch * 50);
          b = Math.round(b * fade + scratch * 45);
          if (waterline > 0) {
            r = Math.round(r * (1 - waterline * 0.35) + 46 * waterline * 0.35);
            g = Math.round(g * (1 - waterline * 0.35) + 52 * waterline * 0.35);
            b = Math.round(b * (1 - waterline * 0.35) + 48 * waterline * 0.35);
          }
        }
        var idx = (y * size + x) * 4;
        imgM.data[idx] = Math.min(255, r);
        imgM.data[idx + 1] = Math.min(255, g);
        imgM.data[idx + 2] = Math.min(255, b);
        imgM.data[idx + 3] = 255;

        // Roughness: weathered fiberglass (0.48 - 0.76)
        var rVal = Math.round((0.48 + wear * 0.24 + waterline * 0.12) * 255);
        imgR.data[idx] = imgR.data[idx + 1] = imgR.data[idx + 2] = Math.min(255, rVal);
        imgR.data[idx + 3] = 255;

        // AO darker near keel/waterline and gunwale seam
        var ao = 1.0 - waterline * 0.38 - (v > 0.92 ? 0.22 : 0);
        var aoVal = Math.round(Math.max(0.4, ao) * 255);
        imgA.data[idx] = imgA.data[idx + 1] = imgA.data[idx + 2] = aoVal;
        imgA.data[idx + 3] = 255;
      }
    }
    ctxM.putImageData(imgM, 0, 0);
    ctxR.putImageData(imgR, 0, 0);
    ctxA.putImageData(imgA, 0, 0);

    var map = new THREE.CanvasTexture(cMap);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;

    var roughnessMap = new THREE.CanvasTexture(cRough);
    roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;

    var aoMap = new THREE.CanvasTexture(cAO);
    aoMap.wrapS = aoMap.wrapT = THREE.RepeatWrapping;

    var normalMap = heightToNormalTexture(THREE, heights, size, 1.4, 1, 1);
    return { map: map, normalMap: normalMap, roughnessMap: roughnessMap, aoMap: aoMap };
  }

  function buildBarkPBR(THREE) {
    var size = 128;
    var cMap = makeCanvas(size, size);
    var cRough = makeCanvas(size, size);
    var ctxM = cMap.getContext("2d");
    var ctxR = cRough.getContext("2d");
    var imgM = ctxM.createImageData(size, size);
    var imgR = ctxR.createImageData(size, size);
    var heights = new Float32Array(size * size);

    for (var y = 0; y < size; y++) {
      var v = y / size;
      for (var x = 0; x < size; x++) {
        var u = x / size;
        // Vertical fluted cypress bark ridges
        var ridge = Math.sin(u * Math.PI * 2 * 10 + fbmTileable(u, v, 4, 2, 7) * 2.5) * 0.5 + 0.5;
        var grain = fbmTileable(u, v, 12, 3, 21);
        var h = ridge * 0.65 + grain * 0.35;
        heights[y * size + x] = h;

        // Matte weathered bark #3B3128 with damp moss near base
        var damp = v < 0.28 ? (0.28 - v) / 0.28 : 0;
        var shade = 0.68 + h * 0.52;
        var r = Math.round(59 * shade * (1 - damp * 0.35));
        var g = Math.round((49 * shade) * (1 - damp * 0.15) + damp * 14);
        var b = Math.round(40 * shade * (1 - damp * 0.35));

        var idx = (y * size + x) * 4;
        imgM.data[idx] = Math.min(255, r);
        imgM.data[idx + 1] = Math.min(255, g);
        imgM.data[idx + 2] = Math.min(255, b);
        imgM.data[idx + 3] = 255;

        // Roughness 0.85 - 0.95 (slightly glossier wet base)
        var rVal = Math.round((0.86 + (1 - h) * 0.08 - damp * 0.18) * 255);
        imgR.data[idx] = imgR.data[idx + 1] = imgR.data[idx + 2] = Math.max(150, Math.min(255, rVal));
        imgR.data[idx + 3] = 255;
      }
    }
    ctxM.putImageData(imgM, 0, 0);
    ctxR.putImageData(imgR, 0, 0);

    var map = new THREE.CanvasTexture(cMap);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(2, 1);

    var roughnessMap = new THREE.CanvasTexture(cRough);
    roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(2, 1);

    var normalMap = heightToNormalTexture(THREE, heights, size, 3.2, 2, 1);
    return { map: map, normalMap: normalMap, roughnessMap: roughnessMap };
  }

  function buildContactAO(THREE) {
    var size = 128;
    var c = makeCanvas(size, size);
    var ctx = c.getContext("2d");
    var g = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.5);
    g.addColorStop(0, "rgba(8, 14, 18, 0.72)");
    g.addColorStop(0.55, "rgba(8, 14, 18, 0.34)");
    g.addColorStop(1, "rgba(8, 14, 18, 0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    var tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function buildHeartSprite(THREE) {
    var size = 64;
    var c = makeCanvas(size, size);
    var ctx = c.getContext("2d");
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.translate(size / 2, size / 2 + 4);
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.bezierCurveTo(-28, 2, -28, -22, -12, -22);
    ctx.bezierCurveTo(-3, -22, 0, -14, 0, -10);
    ctx.bezierCurveTo(0, -14, 3, -22, 12, -22);
    ctx.bezierCurveTo(28, -22, 28, 2, 0, 18);
    ctx.closePath();
    var g = ctx.createRadialGradient(-4, -8, 2, 0, 0, 26);
    g.addColorStop(0, "#FFD0EA");
    g.addColorStop(0.45, "#FF4DA6");
    g.addColorStop(1, "#C2186B");
    ctx.fillStyle = g;
    ctx.shadowColor = "#FF4DA6";
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.restore();
    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function buildMoteSprite(THREE) {
    var size = 64;
    var c = makeCanvas(size, size);
    var ctx = c.getContext("2d");
    var g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, "rgba(235, 244, 246, 0.95)");
    g.addColorStop(0.4, "rgba(203, 213, 214, 0.45)");
    g.addColorStop(1, "rgba(203, 213, 214, 0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function buildSparkleSprite(THREE) {
    var size = 64;
    var c = makeCanvas(size, size);
    var ctx = c.getContext("2d");
    ctx.translate(32, 32);
    var g = ctx.createRadialGradient(0, 0, 1, 0, 0, 28);
    g.addColorStop(0, "rgba(255, 244, 200, 1)");
    g.addColorStop(0.3, "rgba(255, 195, 90, 0.85)");
    g.addColorStop(1, "rgba(255, 179, 71, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    for (var i = 0; i < 8; i++) {
      var r = i % 2 === 0 ? 26 : 6;
      var a = (i * Math.PI) / 4;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }


  function buildPlaidTexture(THREE) {
    var size = 128;
    var c = makeCanvas(size, size);
    var ctx = c.getContext("2d");
    // Rich cozy red-navy-cream flannel plaid
    ctx.fillStyle = "#A82824";
    ctx.fillRect(0, 0, size, size);

    // Wide dark navy bands (horizontal & vertical)
    ctx.fillStyle = "rgba(22, 34, 52, 0.72)";
    for (var i = 0; i < size; i += 32) {
      ctx.fillRect(i, 0, 12, size);
      ctx.fillRect(0, i, size, 12);
    }
    // Warm crimson cross-checks
    ctx.fillStyle = "rgba(186, 44, 38, 0.45)";
    for (var j = 16; j < size; j += 32) {
      ctx.fillRect(j, 0, 8, size);
      ctx.fillRect(0, j, size, 8);
    }
    // Crisp cream & gold thread accent stripes
    ctx.fillStyle = "rgba(242, 232, 206, 0.85)";
    for (var k = 5; k < size; k += 32) {
      ctx.fillRect(k, 0, 2, size);
      ctx.fillRect(0, k, size, 2);
    }
    ctx.fillStyle = "rgba(224, 178, 76, 0.65)";
    for (var m = 20; m < size; m += 32) {
      ctx.fillRect(m, 0, 1, size);
      ctx.fillRect(0, m, size, 1);
    }
    // Subtle woven twill grain
    ctx.fillStyle = "rgba(0, 0, 0, 0.12)";
    for (var y = 0; y < size; y += 2) {
      for (var x = (y % 4 === 0 ? 0 : 1); x < size; x += 2) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2.2, 2.2);
    tex.needsUpdate = true;
    return tex;
  }

  function buildCabinWoodPBR(THREE) {
    var size = 256;
    var c = makeCanvas(size, size);
    var ctx = c.getContext("2d");
    var rc = makeCanvas(size, size);
    var rctx = rc.getContext("2d");
    var heights = new Float32Array(size * size);

    var plankCount = 6;
    var plankH = size / plankCount;
    var img = ctx.createImageData(size, size);
    var rimg = rctx.createImageData(size, size);

    for (var y = 0; y < size; y++) {
      var plankIdx = Math.floor(y / plankH);
      var localY = (y % plankH) / plankH;
      var seam = (localY < 0.04 || localY > 0.96) ? 1.0 : 0.0;
      var plankTone = 0.84 + hash2(plankIdx, 7, 41) * 0.30;
      for (var x = 0; x < size; x++) {
        var u = x / size;
        var v = y / size;
        var grain = fbmTileable(u * 1.0, v * 5.0 + plankIdx * 0.37, 8, 3, 73);
        var fine = tileableNoise(u, v, 32, 91);
        var wave = Math.sin((v * plankCount * 6.0 + grain * 3.8) * Math.PI) * 0.5 + 0.5;
        var shade = plankTone * (0.76 + 0.24 * grain + 0.08 * wave + 0.04 * fine);
        if (seam > 0.5) shade *= 0.32;

        var r = Math.min(255, Math.round(92 * shade));
        var g = Math.min(255, Math.round(62 * shade));
        var b = Math.min(255, Math.round(40 * shade));
        var idx = (y * size + x) * 4;
        img.data[idx] = r;
        img.data[idx + 1] = g;
        img.data[idx + 2] = b;
        img.data[idx + 3] = 255;

        var rough = seam > 0.5 ? 245 : Math.round(168 + (1 - grain) * 58);
        rimg.data[idx] = rough;
        rimg.data[idx + 1] = rough;
        rimg.data[idx + 2] = rough;
        rimg.data[idx + 3] = 255;

        heights[y * size + x] = seam > 0.5 ? 0.05 : (0.45 + 0.45 * grain + 0.1 * wave);
      }
    }
    ctx.putImageData(img, 0, 0);
    rctx.putImageData(rimg, 0, 0);

    var map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(2, 2);

    var roughnessMap = new THREE.CanvasTexture(rc);
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(2, 2);

    var normalMap = heightToNormalTexture(THREE, heights, size, 2.2, 2, 2);
    return { map: map, normalMap: normalMap, roughnessMap: roughnessMap };
  }

  function buildBraidedRugTexture(THREE) {
    var size = 256;
    var c = makeCanvas(size, size);
    var ctx = c.getContext("2d");
    var cx = size * 0.5;
    var cy = size * 0.5;
    var img = ctx.createImageData(size, size);
    var palette = [
      [112, 74, 48],
      [78, 56, 40],
      [148, 114, 78],
      [126, 62, 46],
      [64, 76, 72],
      [168, 144, 108]
    ];
    for (var y = 0; y < size; y++) {
      for (var x = 0; x < size; x++) {
        var dx = (x - cx) / (size * 0.48);
        var dy = (y - cy) / (size * 0.48);
        var r = Math.sqrt(dx * dx + dy * dy);
        var idx = (y * size + x) * 4;
        if (r > 1.0) {
          img.data[idx + 3] = 0;
          continue;
        }
        var ang = Math.atan2(dy, dx);
        var ring = Math.floor(r * 14);
        var col = palette[ring % palette.length];
        var braid = 0.80 + 0.20 * Math.sin(ang * (18 + ring * 5) + ring * 1.7) * Math.cos(r * 88);
        var edge = r > 0.94 ? (1.0 - (r - 0.94) / 0.06) : 1.0;
        img.data[idx] = Math.round(col[0] * braid);
        img.data[idx + 1] = Math.round(col[1] * braid);
        img.data[idx + 2] = Math.round(col[2] * braid);
        img.data[idx + 3] = Math.round(255 * Math.max(0, Math.min(1, edge)));
      }
    }
    ctx.putImageData(img, 0, 0);
    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }


  function buildFurPBR(THREE) {
    var size = 256;
    var heights = new Float32Array(size * size);
    var rCanvas = makeCanvas(size, size);
    var rCtx = rCanvas.getContext("2d");
    var rImg = rCtx.createImageData(size, size);

    // Directional fine short-coat fur strokes (tileable)
    for (var y = 0; y < size; y++) {
      var v = y / size;
      for (var x = 0; x < size; x++) {
        var u = x / size;
        // High-frequency horizontal x low-frequency vertical creates sleek downward hair strands
        var strandA = tileableNoise(u, v * 0.25, 48, 301);
        var strandB = tileableNoise(u + 0.015 * Math.sin(v * Math.PI * 4), v * 0.35, 32, 317);
        var tuft = fbmTileable(u, v * 0.5, 10, 3, 331);
        var h = 0.45 * strandA + 0.35 * strandB + 0.20 * tuft;
        heights[y * size + x] = h;

        // Velvety roughness variation (0.78 - 0.92) so coat catches warm light softly instead of flat clay
        var rough = Math.round((0.78 + (1.0 - h) * 0.14) * 255);
        var idx = (y * size + x) * 4;
        rImg.data[idx] = rough;
        rImg.data[idx + 1] = rough;
        rImg.data[idx + 2] = rough;
        rImg.data[idx + 3] = 255;
      }
    }
    rCtx.putImageData(rImg, 0, 0);
    var roughnessMap = new THREE.CanvasTexture(rCanvas);
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(2, 2);
    roughnessMap.needsUpdate = true;

    var normalMap = heightToNormalTexture(THREE, heights, size, 1.35, 2, 2);
    return { normalMap: normalMap, roughnessMap: roughnessMap };
  }

  global.PBRTextures = {
    createAll: function (THREE) {
      return {
        water: buildWaterNormals(THREE),
        carpet: buildCarpetPBR(THREE),
        hull: buildHullPBR(THREE),
        bark: buildBarkPBR(THREE),
        contactAO: buildContactAO(THREE),
        heart: buildHeartSprite(THREE),
        mote: buildMoteSprite(THREE),
        sparkle: buildSparkleSprite(THREE),
        plaid: buildPlaidTexture(THREE),
        cabinWood: buildCabinWoodPBR(THREE),
        braidedRug: buildBraidedRugTexture(THREE),
        fur: buildFurPBR(THREE)
      };
    }
  };
})(window);
