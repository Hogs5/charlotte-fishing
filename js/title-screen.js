/* Animated title screen using Artsy's lakeside and title-screen assets. */
(function (global) {
  "use strict";

  var VERSION = "beaeb63338";
  var script = document.currentScript;
  var base = script && script.src
    ? new URL("../assets/title-screen/", script.src).href
    : "assets/title-screen/";
  var LOAD_TIMEOUT_MS = 5000;
  var LAYOUTS = {
    "phonePortrait": {
      "size": [
        195,
        422
      ],
      "phone": true,
      "crop": [
        16,
        0,
        195,
        162
      ],
      "dest": [
        0,
        144
      ],
      "logo": [
        24,
        34
      ],
      "prompt": [
        32,
        376
      ],
      "variant": "tap",
      "angler": [
        34,
        312
      ],
      "landing": [
        158,
        282
      ],
      "dog": {
        "y": 355,
        "xMin": 42,
        "xMax": 153,
        "startX": 48
      }
    },
    "desktop": {
      "size": [
        256,
        160
      ],
      "phone": false,
      "crop": [
        12,
        0,
        256,
        160
      ],
      "dest": [
        0,
        0
      ],
      "logo": [
        64,
        4
      ],
      "prompt": [
        82,
        47
      ],
      "variant": "click",
      "angler": [
        54,
        150
      ],
      "landing": [
        158,
        118
      ],
      "dog": {
        "y": 156,
        "xMin": 136,
        "xMax": 214,
        "startX": 142
      }
    }
  };
  var ANGLER = [[180,75,32],[140,51,4],[220,-3,17],[85,67,8],[105,82,30],[140,81,51],[150,78,34],[260,75,32]];
  var TAILS = ["low", "raise", "curled", "lower"];
  var TAIL_CYCLES = [0, 0, 0, 1, 2, 2, 3];

  var files = {
    bg: "lakeside-bg-sheet.png",
    angler: "angler-cast-sheet.png",
    dog: "charlotte-walk-sheet.png",
    splash: "splash-sheet.png",
    logo: "title-logo.png",
    tap: "prompt-tap.png",
    tapPulse: "prompt-tap-pulse.png",
    click: "prompt-click.png",
    clickPulse: "prompt-click-pulse.png",
    phoneBg: "bg-ext-phone-195x422.png",
    blend: "phone-fg-blend.png"
  };

  var active = true;
  var ready = false;
  var overlay = document.createElement("div");
  var canvas = document.createElement("canvas");
  var native = document.createElement("canvas");
  var ctx = native.getContext("2d");
  var out = canvas.getContext("2d", { alpha: false });
  var images = {};
  var loaded = 0;
  var raf = 0;
  var loadTimer = 0;
  var elapsed = 0;
  var lastTime = 0;
  var framesDrawn = 0;
  var layout = null;
  var dog = { x: 48, dir: 1, pause: 0, walkMs: 0 };
  var heldKeys = {};
  var START_GRACE_MS = 400;
  var guardEnabled = false;
  var graceUntil = 0;
  var blockedPointers = {};
  var blockedTouches = {};
  var lastTouchPointer = null;
  var blockedGesture = false;
  var touchCompatBlocked = false;
  var coarsePointer = global.matchMedia ? global.matchMedia("(pointer: coarse)") : null;
  var onStart = null;
  var app = document.getElementById("app");

  overlay.id = "titleScreen";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Charlotte Fishing. Tap, click, or press Enter or Space to start.");
  overlay.tabIndex = -1;
  canvas.id = "titleCanvas";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.visibility = "hidden";
  overlay.appendChild(canvas);
  document.body.appendChild(overlay);
  if (app) app.inert = true;

  function sheet(img, w, h, cols, frame, row, x, y) {
    ctx.drawImage(img, frame * w, (row || 0) * h, w, h, x, y, w, h);
  }

  function resize() {
    if (!active) return;
    var w = global.innerWidth;
    var h = global.innerHeight;
    var next = h > w ? LAYOUTS.phonePortrait : LAYOUTS.desktop;
    if (layout !== next) {
      if (!layout) {
        dog.x = next.dog.startX;
        dog.dir = 1;
      } else {
        var fraction = (dog.x - layout.dog.xMin) / (layout.dog.xMax - layout.dog.xMin);
        dog.x = next.dog.xMin + fraction * (next.dog.xMax - next.dog.xMin);
      }
      layout = next;
    }
    var vw = layout.size[0], vh = layout.size[1];
    var fit = Math.min(w / vw, h / vh);
    var integer = Math.floor(fit);
    // Prefer whole-number scaling, but fill screens where that would make the
    // scene substantially smaller. The entire scene always remains visible.
    var scale = integer >= 1 && integer / fit >= 0.85 ? integer : fit;
    var dpr = global.devicePixelRatio || 1;
    var backingScale = Math.max(1, Math.min(8, Math.ceil(scale * dpr)));

    if (native.width !== vw || native.height !== vh) {
      native.width = vw;
      native.height = vh;
    }
    canvas.width = vw * backingScale;
    canvas.height = vh * backingScale;
    canvas.style.width = (vw * scale) + "px";
    canvas.style.height = (vh * scale) + "px";
    canvas.style.left = Math.floor((w - vw * scale) / 2) + "px";
    canvas.style.top = Math.floor((h - vh * scale) / 2) + "px";
    ctx.imageSmoothingEnabled = false;
    out.imageSmoothingEnabled = false;
    if (ready) draw();
  }

  function advanceDog(dt) {
    var d = layout.dog;
    var remaining = dt;
    var guard = 0;
    while (remaining > 0.0001 && guard++ < 1000) {
      if (dog.pause > 0) {
        var paused = Math.min(remaining, dog.pause);
        dog.pause -= paused;
        remaining -= paused;
        if (dog.pause <= 0) {
          dog.pause = 0;
          dog.dir = -dog.dir;
        }
        continue;
      }
      var target = dog.dir > 0 ? d.xMax : d.xMin;
      var toEnd = Math.abs(target - dog.x) / 26 * 1000;
      if (remaining < toEnd) {
        dog.x += dog.dir * 26 * remaining / 1000;
        dog.walkMs += remaining;
        remaining = 0;
      } else {
        dog.x = target;
        dog.walkMs += toEnd;
        remaining -= toEnd;
        dog.pause = 950;
      }
    }
  }

  function tipAt(frame) {
    return [
      layout.angler[0] - 26 + ANGLER[frame][1],
      layout.angler[1] - 67 + ANGLER[frame][2]
    ];
  }

  function bresenham(points, x0, y0, x1, y1) {
    x0 = Math.round(x0); y0 = Math.round(y0);
    x1 = Math.round(x1); y1 = Math.round(y1);
    var dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    var sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    var err = dx + dy;
    while (true) {
      points[x0 + "," + y0] = [x0, y0];
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  function fishingLine(start, end, flying) {
    var cx, cy;
    if (flying) {
      cx = (start[0] + end[0]) / 2;
      cy = (start[1] + end[1]) / 2 - 16;
    } else {
      cx = start[0] + 0.55 * (end[0] - start[0]);
      cy = start[1] + 0.78 * (end[1] - start[1]);
    }
    var points = {};
    var px0 = start[0], py0 = start[1];
    var steps = Math.max(16, Math.ceil((Math.abs(end[0] - start[0]) + Math.abs(end[1] - start[1])) * 1.5));
    for (var i = 1; i <= steps; i++) {
      var t = i / steps, u = 1 - t;
      var x = u * u * start[0] + 2 * u * t * cx + t * t * end[0];
      var y = u * u * start[1] + 2 * u * t * cy + t * t * end[1];
      bresenham(points, px0, py0, x, y);
      px0 = x; py0 = y;
    }
    ctx.fillStyle = "rgba(216, 212, 204, " + (175 / 255) + ")";
    Object.keys(points).forEach(function (key) {
      var p = points[key];
      ctx.fillRect(p[0], p[1], 1, 1);
    });
  }

  function draw() {
    if (!ready || !layout) return;
    var t = elapsed;
    var L = layout;
    var cycle = t % 5600;
    ctx.imageSmoothingEnabled = false;

    var bg = Math.floor(t / 180) % 8;
    if (L.phone) ctx.drawImage(images.phoneBg, 0, 0);
    ctx.drawImage(images.bg,
      (bg % 4) * 288 + L.crop[0], Math.floor(bg / 4) * 162 + L.crop[1],
      L.crop[2], L.crop[3],
      L.dest[0], L.dest[1], L.crop[2], L.crop[3]);
    if (L.phone) ctx.drawImage(images.blend, 0, 294);

    var af = 0;
    if (cycle >= 400) {
      var cast = cycle - 400;
      for (var i = 0; i < ANGLER.length; i++) {
        if (cast < ANGLER[i][0]) { af = i; break; }
        cast -= ANGLER[i][0];
      }
    }
    sheet(images.angler, 88, 72, 8, af, 0, L.angler[0] - 26, L.angler[1] - 67);

    var tip = tipAt(af);
    var land = L.landing;
    if (cycle >= 940 && cycle < 1260) {
      var u = (cycle - 940) / 320;
      var lure = [
        Math.round(tip[0] + (land[0] - tip[0]) * u),
        Math.round(tip[1] + (land[1] - tip[1]) * u - 20 * Math.sin(Math.PI * u))
      ];
      fishingLine(tip, lure, true);
      ctx.fillStyle = "#EDE6D6";
      ctx.fillRect(lure[0], lure[1], 1, 1);
    } else if (cycle >= 1260 && cycle < 1800) {
      fishingLine(tip, land, false);
      var splash = Math.floor((cycle - 1260) / 90);
      sheet(images.splash, 24, 20, 6, splash, 0, land[0] - 12, land[1] - 14);
    } else if (cycle >= 1800 && cycle < 4900) {
      var bob = Math.floor(t / 720) % 2 === 0 ? -1 : 0;
      fishingLine(tip, [land[0], land[1] + bob], false);
      // Reuse the bobber pixels from the final splash frame.
      ctx.drawImage(images.splash, 5 * 24 + 11, 12, 4, 4,
        land[0] - 1, land[1] - 2 + bob, 4, 4);
    }

    var walkTime = dog.walkMs;
    var tailRow = TAIL_CYCLES[Math.floor(walkTime / 840) % TAIL_CYCLES.length];
    var dogFrame = dog.pause > 0 ? 0 : Math.floor(walkTime / 105) % 8;
    var dx = Math.round(dog.x);
    if (dog.dir > 0) {
      sheet(images.dog, 80, 62, 8, dogFrame, tailRow, dx - 40, L.dog.y - 58);
    } else {
      ctx.save();
      ctx.translate(dx - 40, L.dog.y - 58);
      ctx.translate(80, 0);
      ctx.scale(-1, 1);
      sheet(images.dog, 80, 62, 8, dogFrame, tailRow, 0, 0);
      ctx.restore();
    }

    ctx.drawImage(images.logo, L.logo[0], L.logo[1]);
    var phase = (t % 1600) / 1600;
    var promptBob = phase >= 0.25 && phase < 0.75 ? -1 : 0;
    var pulse = phase >= 0.35 && phase < 0.65;
    var landscapeTouch = !L.phone && !!(coarsePointer && coarsePointer.matches);
    var useTap = L.variant === "tap" || landscapeTouch;
    var prompt = useTap
      ? (pulse ? images.tapPulse : images.tap)
      : (pulse ? images.clickPulse : images.click);
    // Center the touch plaque under the landscape logo, keeping native pixels.
    var promptX = landscapeTouch ? 72 : L.prompt[0];
    var promptY = landscapeTouch ? 46 : L.prompt[1];
    ctx.drawImage(prompt, promptX, promptY + promptBob);

    out.imageSmoothingEnabled = false;
    out.drawImage(native, 0, 0, canvas.width, canvas.height);
    framesDrawn++;
  }

  function loop(now) {
    raf = 0;
    if (!active) return;
    if (!lastTime) lastTime = now;
    var dt = Math.max(0, now - lastTime);
    lastTime = now;
    // Don't run through a long hidden-tab interval in one frame.
    dt = Math.min(dt, 250);
    elapsed += dt;
    advanceDog(dt);
    draw();
    raf = global.requestAnimationFrame(loop);
  }

  function consume(e) {
    if (e.cancelable) e.preventDefault();
    e.stopImmediatePropagation();
  }

  function finish(userInitiated) {
    if (!active) return;
    active = false;
    if (userInitiated) {
      guardEnabled = true;
      graceUntil = performance.now() + START_GRACE_MS;
      blockedGesture = true;
    }
    if (raf) global.cancelAnimationFrame(raf);
    raf = 0;
    clearTimeout(loadTimer);
    global.removeEventListener("resize", resize);
    global.removeEventListener("orientationchange", resize);
    if (global.visualViewport) global.visualViewport.removeEventListener("resize", resize);
    overlay.remove();
    if (app) app.inert = false;
    if (onStart) onStart(!!userInitiated);
  }

  function onKey(e) {
    var key = e.code || e.key;
    if (active) {
      var browserShortcut = e.ctrlKey || e.metaKey || e.altKey || key === "F5" || key === "F11" || key === "F12";
      e.stopImmediatePropagation();
      if (!browserShortcut && e.cancelable) e.preventDefault();
      if (e.type === "keydown") {
        var start = key === "Enter" || key === "NumpadEnter" || key === "Space" || e.key === "Enter" || e.key === " ";
        if (start && !e.repeat && !browserShortcut) {
          heldKeys[key] = true;
          finish(true);
        } else {
          heldKeys[key] = true;
        }
      } else if (e.type === "keyup") {
        delete heldKeys[key];
      }
      return;
    }
    if (heldKeys[key]) {
      if (e.type === "keydown" && !e.repeat) {
        // A fresh press means the previous release may have been missed.
        delete heldKeys[key];
        return;
      }
      if (e.type === "keyup") delete heldKeys[key];
      // Allow a blocked arrow key's release to clear game state; just stop
      // repeated presses and Space/Enter activation from this initial gesture.
      if (e.type !== "keyup" || key === "Space" || key === "Enter" || key === "NumpadEnter") {
        consume(e);
      } else {
        e.stopImmediatePropagation();
      }
    }
  }

  function unlockAudio() {
    if (global.AudioSFX) global.AudioSFX.unlock();
  }

  function onPointer(e) {
    var type = e.type;
    var i;
    if (active) {
      e.stopImmediatePropagation();
      if (type === "pointerdown") {
        consume(e);
        if (e.button !== undefined && e.button !== 0) return;
        blockedPointers[e.pointerId] = true;
        if (e.pointerType === "touch") {
          lastTouchPointer = { blocked: true, time: e.timeStamp };
          touchCompatBlocked = true;
        }
        finish(true);
      } else if (type === "touchstart") {
        for (i = 0; i < e.changedTouches.length; i++) {
          blockedTouches[e.changedTouches[i].identifier] = true;
        }
        consume(e);
      } else if (type === "contextmenu" || type === "click" || type === "dblclick" || type === "auxclick") {
        consume(e);
      }
      return;
    }
    if (!guardEnabled) return;

    // Use when the input occurred: the first game frames can delay processing
    // of a quick second tap until after the grace period has elapsed.
    var eventTime = typeof e.timeStamp === "number" && e.timeStamp > 0 ? e.timeStamp : performance.now();
    var grace = Math.min(eventTime, performance.now()) < graceUntil;
    var block = false;

    if (type === "pointerdown") {
      block = grace;
      if (block) blockedPointers[e.pointerId] = true;
      else delete blockedPointers[e.pointerId];
      blockedGesture = block;
      if (e.pointerType === "touch") {
        lastTouchPointer = { blocked: block, time: e.timeStamp };
        if (e.isPrimary) touchCompatBlocked = block;
      } else {
        touchCompatBlocked = false;
      }
    } else if (type === "pointermove") {
      if (blockedPointers[e.pointerId] && e.buttons !== 0) consume(e);
      return;
    } else if (type === "pointerup" || type === "pointercancel") {
      block = !!blockedPointers[e.pointerId];
      delete blockedPointers[e.pointerId];
      blockedGesture = block || grace;
      block = blockedGesture;
      if (block) unlockAudio();
    } else if (type === "touchstart") {
      for (i = 0; i < e.changedTouches.length; i++) {
        var tid = e.changedTouches[i].identifier;
        var corresponding = lastTouchPointer && e.timeStamp === lastTouchPointer.time;
        var touchBlocked = grace || !!(corresponding && lastTouchPointer.blocked);
        if (touchBlocked) {
          blockedTouches[tid] = true;
          block = true;
        } else {
          delete blockedTouches[tid];
        }
      }
      if (e.touches && e.touches.length === e.changedTouches.length) touchCompatBlocked = block;
      blockedGesture = block;
    } else if (type === "touchmove") {
      for (i = 0; e.changedTouches && i < e.changedTouches.length; i++) {
        if (blockedTouches[e.changedTouches[i].identifier]) block = true;
      }
      if (grace) block = true;
    } else if (type === "touchend" || type === "touchcancel") {
      for (i = 0; e.changedTouches && i < e.changedTouches.length; i++) {
        var endId = e.changedTouches[i].identifier;
        if (blockedTouches[endId]) {
          block = true;
          touchCompatBlocked = true;
          delete blockedTouches[endId];
        }
      }
      block = block || grace;
      blockedGesture = block;
      if (block) unlockAudio();
    } else if (type === "mousedown") {
      if (touchCompatBlocked) block = true;
      else if (grace) block = true;
      else block = Object.keys(blockedPointers).some(function (id) { return id === "1" && blockedPointers[id]; });
      blockedGesture = block;
    } else if (type === "mouseup") {
      block = grace || blockedGesture || touchCompatBlocked;
    } else if (type === "click" || type === "auxclick" || type === "dblclick") {
      // Keyboard-generated clicks have detail 0 and are handled by the key guard.
      var keyboardClick = e.detail === 0 && e.pointerType !== "mouse" && e.pointerType !== "touch" && e.pointerType !== "pen";
      block = grace || (!keyboardClick && (blockedGesture || touchCompatBlocked));
      if (type !== "dblclick") touchCompatBlocked = false;
    } else if (type === "contextmenu") {
      block = grace || blockedGesture || touchCompatBlocked || Object.keys(blockedPointers).length > 0;
    }

    if (block) consume(e);
  }

  global.addEventListener("keydown", onKey, true);
  global.addEventListener("keyup", onKey, true);
  ["pointerdown", "pointermove", "pointerup", "pointercancel", "mousedown", "mouseup",
   "click", "dblclick", "auxclick", "touchstart", "touchmove", "touchend", "touchcancel", "contextmenu"].forEach(function (type) {
    global.addEventListener(type, onPointer, { capture: true, passive: false });
  });

  global.addEventListener("resize", resize);
  global.addEventListener("orientationchange", resize);
  if (global.visualViewport) global.visualViewport.addEventListener("resize", resize);
  resize();

  function fail(reason) {
    if (!active) return;
    console.warn("Title screen skipped: " + reason);
    finish(false);
  }

  loadTimer = setTimeout(function () { fail("assets took too long to load"); }, LOAD_TIMEOUT_MS);
  Object.keys(files).forEach(function (key) {
    var img = new Image();
    images[key] = img;
    img.onload = function () {
      if (!active) return;
      loaded++;
      if (loaded === Object.keys(files).length) {
        clearTimeout(loadTimer);
        ready = true;
        lastTime = 0;
        try {
          draw();
        } catch (err) {
          fail(String(err));
          return;
        }
        canvas.style.visibility = "visible";
        raf = global.requestAnimationFrame(loop);
      }
    };
    img.onerror = function () { fail("could not load " + files[key]); };
    img.src = base + files[key] + "?v=" + VERSION;
  });

  global.TitleScreen = {
    isActive: function () { return active; },
    setStartHandler: function (handler) { onStart = handler; }
  };

  // Read-only-style diagnostics and deterministic rendering for visual checks.
  global.__CHARLOTTE_TITLE__ = {
    status: function () {
      return {
        active: active, ready: ready, running: !!raf, framesDrawn: framesDrawn,
        elapsed: elapsed, layout: layout === LAYOUTS.phonePortrait ? "phonePortrait" : "desktop",
        dog: { x: dog.x, dir: dog.dir, pause: dog.pause, walkMs: dog.walkMs }
      };
    },
    renderAt: function (ms) {
      if (!active || !ready) return null;
      var oldLayout = layout;
      var saved = { x: dog.x, dir: dog.dir, pause: dog.pause, walkMs: dog.walkMs };
      var oldElapsed = elapsed;
      dog = { x: oldLayout.dog.startX, dir: 1, pause: 0, walkMs: 0 };
      elapsed = ms;
      advanceDog(ms);
      draw();
      var result = native.toDataURL("image/png");
      dog = saved;
      elapsed = oldElapsed;
      return result;
    }
  };
})(window);
