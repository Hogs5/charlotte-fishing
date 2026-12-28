/* Charlotte Fishing — Real 3D PBR Cozy Lakeside Shack Interior (Three.js) */
(function (global) {
  "use strict";

  function buildLakeWindowTexture(THREE) {
    var w = 512, h = 384;
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    var ctx = c.getContext("2d");

    // Overcast Jordan Lake sky
    var sky = ctx.createLinearGradient(0, 0, 0, h * 0.54);
    sky.addColorStop(0, "#6E818B");
    sky.addColorStop(0.55, "#9EB0B7");
    sky.addColorStop(1, "#CFD9DB");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.56);

    // Soft overcast cloud puffs
    ctx.fillStyle = "rgba(232, 239, 241, 0.36)";
    for (var i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.ellipse(50 + i * 64, 52 + (i % 3) * 24, 72, 26, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant misty NC hills
    ctx.fillStyle = "#5B7078";
    ctx.beginPath();
    ctx.moveTo(0, h * 0.54);
    for (var hx = 0; hx <= w; hx += 12) {
      ctx.lineTo(hx, h * 0.44 - Math.sin(hx * 0.014) * 18 - Math.cos(hx * 0.032) * 9);
    }
    ctx.lineTo(w, h * 0.54);
    ctx.closePath();
    ctx.fill();

    // Calm overcast lake water
    var wat = ctx.createLinearGradient(0, h * 0.54, 0, h);
    wat.addColorStop(0, "#7E969E");
    wat.addColorStop(0.45, "#4E6872");
    wat.addColorStop(1, "#2A3F47");
    ctx.fillStyle = wat;
    ctx.fillRect(0, h * 0.54, w, h * 0.46);

    // Soft water sheen ripples
    ctx.fillStyle = "rgba(222, 234, 238, 0.28)";
    for (var r = 0; r < 14; r++) {
      var ry = h * 0.58 + r * 11;
      var rw = 120 - r * 4 + (r % 3) * 24;
      ctx.fillRect(w * 0.5 - rw * 0.5 + Math.sin(r * 1.9) * 28, ry, rw, 2.2);
    }

    // Framing Jordan Lake pine trees on left, right, and shoreline
    function drawPine(px, baseY, height, spread, col) {
      ctx.fillStyle = col;
      for (var t = 0; t < 5; t++) {
        var frac = t / 5;
        var ty = baseY - height * (0.2 + frac * 0.8);
        var tw = spread * (1.0 - frac * 0.72);
        ctx.beginPath();
        ctx.moveTo(px, ty - height * 0.28);
        ctx.lineTo(px - tw, ty + height * 0.06);
        ctx.lineTo(px + tw, ty + height * 0.06);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillRect(px - 4, baseY - height * 0.22, 8, height * 0.24);
    }

    drawPine(48, h * 0.92, 270, 56, "#1E2D31");
    drawPine(112, h * 0.84, 175, 40, "#2B3E44");
    drawPine(462, h * 0.92, 265, 58, "#1E2D31");
    drawPine(398, h * 0.82, 160, 38, "#2C4046");
    drawPine(205, h * 0.74, 86, 22, "#354B52");
    drawPine(326, h * 0.76, 94, 24, "#31474E");

    // Soft window mist glow
    var mist = ctx.createLinearGradient(0, h * 0.36, 0, h * 0.68);
    mist.addColorStop(0, "rgba(215, 226, 230, 0)");
    mist.addColorStop(0.5, "rgba(215, 226, 230, 0.26)");
    mist.addColorStop(1, "rgba(215, 226, 230, 0)");
    ctx.fillStyle = mist;
    ctx.fillRect(0, h * 0.36, w, h * 0.32);

    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  function Shack3DEngine(canvas) {
    var THREE = global.THREE;
    this.THREE = THREE;
    this.canvas = canvas;
    this.initialized = false;
    this.hearts = [];
    this.lastPetAnim = 0;

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: true,
        alpha: false,
        powerPreference: "high-performance"
      });
    } catch (e) {
      this.renderer = null;
      return;
    }

    this.renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
    this.renderer.setSize(480, 272, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x16110D);

    this.camera = new THREE.PerspectiveCamera(42, 480 / 272, 0.1, 30);
    this.camera.position.set(0.0, 1.38, 3.55);
    this.camera.lookAt(0.0, 0.92, -0.35);

    this.tex = global.PBRTextures.createAll(THREE);
    this._buildLights();
    this._buildCabin();
    this._buildRodsAndTackle();
    this._buildDecor();
    this._buildShelfAndBasket();
    this._buildCharlotte();
    this._buildHearts();

    this.initialized = true;
  }

  Shack3DEngine.prototype._buildLights = function () {
    var THREE = this.THREE;
    // Soft overcast cabin ambient + cool window fill
    var hemi = new THREE.HemisphereLight(0x9CB4BE, 0x3A2718, 0.82);
    this.scene.add(hemi);

    // Cool overcast daylight streaming in through the Jordan Lake window (balanced so Charlotte isn't silhouetted)
    var winLight = new THREE.DirectionalLight(0xC6DCE6, 0.95);
    winLight.position.set(0.3, 2.4, -2.2);
    winLight.castShadow = true;
    winLight.shadow.mapSize.set(512, 512);
    winLight.shadow.bias = -0.001;
    this.scene.add(winLight);

    // Flattering warm front-3/4 portrait key light illuminating Charlotte's eyes, muzzle & cream chest ruff
    var frontFill = new THREE.DirectionalLight(0xFFE6C6, 1.05);
    frontFill.position.set(-1.15, 1.85, 3.25);
    this.scene.add(frontFill);

    // Soft warm right-front bounce fill so her cheek ruffs and floppy ears never fall into muddy shadow
    var frontBounce = new THREE.DirectionalLight(0xFFDAB2, 0.42);
    frontBounce.position.set(1.45, 1.55, 2.85);
    this.scene.add(frontBounce);

    // Warm cabin baseline glow (boosted when lantern & stove are unlocked)
    this.cabinBaseLight = new THREE.PointLight(0xFFAE52, 0.95, 7.5, 1.6);
    this.cabinBaseLight.position.set(-0.9, 1.85, 0.6);
    this.scene.add(this.cabinBaseLight);

    var rightWarmFill = new THREE.PointLight(0xFFD699, 1.05, 5.5, 1.5);
    rightWarmFill.position.set(1.65, 1.95, 0.35);
    this.scene.add(rightWarmFill);
  };

  Shack3DEngine.prototype._buildCabin = function () {
    var THREE = this.THREE;
    var woodMat = new THREE.MeshStandardMaterial({
      map: this.tex.cabinWood.map,
      normalMap: this.tex.cabinWood.normalMap,
      roughnessMap: this.tex.cabinWood.roughnessMap,
      roughness: 0.86,
      metalness: 0.04
    });
    var trimWoodMat = new THREE.MeshStandardMaterial({
      color: 0x3B281B,
      roughness: 0.84,
      metalness: 0.05
    });
    var floorMat = new THREE.MeshStandardMaterial({
      map: this.tex.cabinWood.map,
      normalMap: this.tex.cabinWood.normalMap,
      roughnessMap: this.tex.cabinWood.roughnessMap,
      color: 0xB89878,
      roughness: 0.78,
      metalness: 0.04
    });

    // Cabin plank floor
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 5.6), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Back wall framed around the center Jordan Lake window (window: x in [-1.05, 1.05], y in [0.98, 2.38])
    var wallZ = -1.65;
    var leftWallPanel = new THREE.Mesh(new THREE.BoxGeometry(2.45, 3.2, 0.16), woodMat);
    leftWallPanel.position.set(-2.275, 1.6, wallZ);
    leftWallPanel.receiveShadow = true;
    this.scene.add(leftWallPanel);

    var rightWallPanel = new THREE.Mesh(new THREE.BoxGeometry(2.45, 3.2, 0.16), woodMat);
    rightWallPanel.position.set(2.275, 1.6, wallZ);
    rightWallPanel.receiveShadow = true;
    this.scene.add(rightWallPanel);

    var underWinPanel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.98, 0.16), woodMat);
    underWinPanel.position.set(0, 0.49, wallZ);
    underWinPanel.receiveShadow = true;
    this.scene.add(underWinPanel);

    var overWinPanel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 0.16), woodMat);
    overWinPanel.position.set(0, 2.805, wallZ);
    this.scene.add(overWinPanel);

    // Left & Right side walls
    var sideL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.2, 5.0), woodMat);
    sideL.position.set(-3.05, 1.6, 0.4);
    sideL.receiveShadow = true;
    this.scene.add(sideL);

    var sideR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.2, 5.0), woodMat);
    sideR.position.set(3.05, 1.6, 0.4);
    sideR.receiveShadow = true;
    this.scene.add(sideR);

    // Window timber frame, sill & vertical mullion
    var sill = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.09, 0.28), trimWoodMat);
    sill.position.set(0, 0.97, wallZ + 0.06);
    sill.castShadow = true;
    sill.receiveShadow = true;
    this.scene.add(sill);

    var header = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.10, 0.26), trimWoodMat);
    header.position.set(0, 2.38, wallZ + 0.05);
    this.scene.add(header);

    for (var s = -1; s <= 1; s += 2) {
      var jamb = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.46, 0.24), trimWoodMat);
      jamb.position.set(s * 1.08, 1.68, wallZ + 0.04);
      this.scene.add(jamb);
    }
    var mullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.40, 0.12), trimWoodMat);
    mullion.position.set(0.42, 1.68, wallZ + 0.02);
    this.scene.add(mullion);

    // Overcast Jordan Lake Window View Plane behind the frame
    var lakeTex = buildLakeWindowTexture(THREE);
    var lakeView = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 1.7),
      new THREE.MeshBasicMaterial({ map: lakeTex })
    );
    lakeView.position.set(0, 1.68, wallZ - 0.28);
    this.scene.add(lakeView);
  };

  Shack3DEngine.prototype._buildRodsAndTackle = function () {
    var THREE = this.THREE;
    var rackMat = new THREE.MeshStandardMaterial({ color: 0x4C3321, roughness: 0.82 });
    var brassMat = new THREE.MeshStandardMaterial({ color: 0xD2A445, roughness: 0.30, metalness: 0.78 });
    var rodMats = [
      new THREE.MeshStandardMaterial({ color: 0x6A4E34, roughness: 0.65 }),
      new THREE.MeshStandardMaterial({ color: 0x355C48, roughness: 0.45, metalness: 0.25 }),
      new THREE.MeshStandardMaterial({ color: 0x28323B, roughness: 0.35, metalness: 0.55 }),
      new THREE.MeshStandardMaterial({ color: 0xC99838, roughness: 0.28, metalness: 0.82 })
    ];

    // Left wall rod rack
    var rackGroup = new THREE.Group();
    rackGroup.position.set(-2.35, 1.55, -1.48);
    var railTop = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.14), rackMat);
    railTop.position.y = 0.55;
    rackGroup.add(railTop);
    var railBot = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.16), rackMat);
    railBot.position.y = -0.58;
    rackGroup.add(railBot);

    this.rodMeshes = [];
    for (var i = 0; i < 4; i++) {
      var rg = new THREE.Group();
      rg.position.set(-0.34 + i * 0.22, 0, 0.06);
      var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 1.48, 8), rodMats[i]);
      shaft.position.y = 0.08;
      rg.add(shaft);
      var reel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 12), brassMat);
      reel.rotation.z = Math.PI / 2;
      reel.position.set(0.04, -0.35, 0.04);
      rg.add(reel);
      rackGroup.add(rg);
      this.rodMeshes.push(rg);
    }
    this.scene.add(rackGroup);

    // Stacked Olive-Green & Slate-Blue Tackle Boxes on left floor
    var blueBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.26, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x3A5468, roughness: 0.58, metalness: 0.18 })
    );
    blueBox.position.set(-2.15, 0.13, -0.82);
    blueBox.rotation.y = 0.24;
    blueBox.castShadow = true;
    blueBox.receiveShadow = true;
    this.scene.add(blueBox);

    var greenBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.66, 0.22, 0.36),
      new THREE.MeshStandardMaterial({ color: 0x455E3F, roughness: 0.62, metalness: 0.14 })
    );
    greenBox.position.set(-2.12, 0.37, -0.84);
    greenBox.rotation.y = 0.18;
    greenBox.castShadow = true;
    this.scene.add(greenBox);
  };

  Shack3DEngine.prototype._buildDecor = function () {
    var THREE = this.THREE;
    var brassMat = new THREE.MeshStandardMaterial({ color: 0xC8983E, roughness: 0.32, metalness: 0.78 });
    var ironMat = new THREE.MeshStandardMaterial({ color: 0x202326, roughness: 0.72, metalness: 0.45 });

    this.decorMeshes = {};

    // 1. Hanging Brass Lantern (dec_lantern)
    var lanternG = new THREE.Group();
    lanternG.position.set(-1.12, 2.02, -1.08);
    var chain = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.55, 6), ironMat);
    chain.position.y = 0.36;
    lanternG.add(chain);
    var cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.12, 12), brassMat);
    cap.position.y = 0.10;
    lanternG.add(cap);
    var glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.088, 0.22, 12),
      new THREE.MeshStandardMaterial({ color: 0xFFC25C, emissive: 0xFFA430, emissiveIntensity: 3.2, roughness: 0.15 })
    );
    glass.position.y = -0.05;
    lanternG.add(glass);
    var base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.07, 12), brassMat);
    base.position.y = -0.18;
    lanternG.add(base);
    this.lanternLight = new THREE.PointLight(0xFFB14A, 2.8, 6.5, 1.6);
    this.lanternLight.position.set(0.05, -0.05, 0.15);
    lanternG.add(this.lanternLight);
    lanternG.visible = false;
    this.scene.add(lanternG);
    this.decorMeshes.dec_lantern = lanternG;

    // 2. Cast-Iron Wood Stove (dec_stove)
    var stoveG = new THREE.Group();
    stoveG.position.set(-1.56, 0, -1.22);
    var body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.66, 0.52), ironMat);
    body.position.y = 0.42;
    body.castShadow = true;
    body.receiveShadow = true;
    stoveG.add(body);
    var stoveTop = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.58), ironMat);
    stoveTop.position.y = 0.77;
    stoveG.add(stoveTop);
    var pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.11, 1.7, 12), ironMat);
    pipe.position.set(0, 1.62, -0.06);
    stoveG.add(pipe);
    // Glowing ember firebox window
    this.emberMat = new THREE.MeshStandardMaterial({
      color: 0xFF7B24,
      emissive: 0xFF5A14,
      emissiveIntensity: 3.0,
      roughness: 0.25
    });
    var firebox = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.24), this.emberMat);
    firebox.position.set(0, 0.44, 0.265);
    stoveG.add(firebox);
    this.stoveLight = new THREE.PointLight(0xFF7422, 2.4, 5.5, 1.6);
    this.stoveLight.position.set(0.1, 0.48, 0.48);
    stoveG.add(this.stoveLight);
    stoveG.visible = false;
    this.scene.add(stoveG);
    this.decorMeshes.dec_stove = stoveG;

    // 3. Braided Dog Rug (dec_rug)
    var rug = new THREE.Mesh(
      new THREE.CircleGeometry(1.18, 36),
      new THREE.MeshStandardMaterial({
        map: this.tex.braidedRug,
        transparent: true,
        roughness: 0.96,
        metalness: 0.0
      })
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(-0.08, 0.012, 0.12);
    rug.receiveShadow = true;
    rug.visible = false;
    this.scene.add(rug);
    this.decorMeshes.dec_rug = rug;

    // 4. Golden Bass Trophy Wall Plaque (dec_trophy)
    var trophyG = new THREE.Group();
    trophyG.position.set(1.78, 2.02, -1.54);
    var plaque = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.34, 0.05, 22),
      new THREE.MeshStandardMaterial({ color: 0x4A2E1B, roughness: 0.72 })
    );
    plaque.rotation.x = Math.PI / 2;
    plaque.scale.set(0.88, 1.0, 1.08);
    trophyG.add(plaque);
    var cup = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.06, 0.18, 14), brassMat);
    cup.position.set(0, 0.05, 0.08);
    trophyG.add(cup);
    var cupBase = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.10), new THREE.MeshStandardMaterial({ color: 0x261A12, roughness: 0.7 }));
    cupBase.position.set(0, -0.10, 0.07);
    trophyG.add(cupBase);
    trophyG.visible = false;
    this.scene.add(trophyG);
    this.decorMeshes.dec_trophy = trophyG;
  };

  Shack3DEngine.prototype._buildShelfAndBasket = function () {
    var THREE = this.THREE;
    var shelfWood = new THREE.MeshStandardMaterial({ color: 0x4E3421, roughness: 0.84 });
    var wickerMat = new THREE.MeshStandardMaterial({ color: 0x7A5734, roughness: 0.92 });

    // Right-side wooden outfits shelf
    var shelfG = new THREE.Group();
    shelfG.position.set(1.88, 0, -0.95);
    shelfG.rotation.y = -0.26;
    for (var s = 0; s < 2; s++) {
      var plank = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.07, 0.48), shelfWood);
      plank.position.y = 0.74 + s * 0.52;
      plank.castShadow = true;
      plank.receiveShadow = true;
      shelfG.add(plank);
    }
    for (var p = -1; p <= 1; p += 2) {
      var post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.32, 0.46), shelfWood);
      post.position.set(p * 0.55, 0.66, 0);
      shelfG.add(post);
    }
    // Folded yellow raincoat, plaid bandana & cream sweater props on shelf
    var foldRain = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.16, 0.34),
      new THREE.MeshStandardMaterial({ color: 0xE5BC28, roughness: 0.38 })
    );
    foldRain.position.set(-0.24, 1.38, 0.02);
    shelfG.add(foldRain);

    var foldPlaid = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.14, 0.32),
      new THREE.MeshStandardMaterial({ map: this.tex.plaid, roughness: 0.88 })
    );
    foldPlaid.position.set(0.24, 1.37, 0.02);
    shelfG.add(foldPlaid);

    var foldSweater = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.18, 0.34),
      new THREE.MeshStandardMaterial({ color: 0xEFE5CE, roughness: 0.94 })
    );
    foldSweater.position.set(0.18, 0.87, 0.02);
    shelfG.add(foldSweater);
    this.scene.add(shelfG);

    // Woven Lucky Toy Basket in lower-right foreground
    var basketG = new THREE.Group();
    basketG.position.set(1.42, 0, 0.32);
    var basketWall = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.36, 0.34, 18, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x7A5734, roughness: 0.92, side: THREE.DoubleSide })
    );
    basketWall.position.y = 0.17;
    basketWall.castShadow = true;
    basketG.add(basketWall);
    var basketRim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 8, 22), wickerMat);
    basketRim.rotation.x = Math.PI / 2;
    basketRim.position.y = 0.34;
    basketG.add(basketRim);
    var basketBottom = new THREE.Mesh(new THREE.CircleGeometry(0.36, 16), wickerMat);
    basketBottom.rotation.x = -Math.PI / 2;
    basketBottom.position.y = 0.02;
    basketG.add(basketBottom);

    this.basketToys = {};
    // Softball
    var ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xE6D838, roughness: 0.65 })
    );
    ball.position.set(-0.14, 0.30, 0.08);
    ball.visible = false;
    basketG.add(ball);
    this.basketToys.toy_softball = ball;

    // Squeaky Green Bass
    var bass = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0x4E8A44, roughness: 0.72 })
    );
    bass.scale.set(1.45, 0.75, 0.68);
    bass.position.set(0.06, 0.38, -0.08);
    bass.rotation.z = 0.25;
    bass.visible = false;
    basketG.add(bass);
    this.basketToys.toy_bass = bass;

    // Braided Rope Tug
    var rope = new THREE.Mesh(
      new THREE.TorusGeometry(0.13, 0.045, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0xA83630, roughness: 0.90 })
    );
    rope.position.set(0.18, 0.30, 0.14);
    rope.rotation.x = 0.9;
    rope.visible = false;
    basketG.add(rope);
    this.basketToys.toy_rope = rope;

    // Lucky Lake Duck
    var duckG = new THREE.Group();
    var duckBody = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xF0C038, roughness: 0.50 })
    );
    duckBody.scale.set(1.15, 0.85, 0.9);
    duckG.add(duckBody);
    var duckHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xF0C038, roughness: 0.50 })
    );
    duckHead.position.set(-0.08, 0.12, 0.04);
    duckG.add(duckHead);
    duckG.position.set(-0.02, 0.34, 0.16);
    duckG.visible = false;
    basketG.add(duckG);
    this.basketToys.toy_duck = duckG;

    // Floating Frisbee (bright sky-blue disc with white rim)
    var frisbeeG = new THREE.Group();
    var frisDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.17, 0.032, 18),
      new THREE.MeshStandardMaterial({ color: 0x32A8E8, roughness: 0.38, metalness: 0.05 })
    );
    frisbeeG.add(frisDisc);
    var frisRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.172, 0.018, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0xF4F7FA, roughness: 0.42 })
    );
    frisRim.rotation.x = Math.PI / 2;
    frisbeeG.add(frisRim);
    frisbeeG.position.set(-0.22, 0.36, -0.06);
    frisbeeG.rotation.set(0.38, 0.2, 0.65);
    frisbeeG.visible = false;
    basketG.add(frisbeeG);
    this.basketToys.toy_frisbee = frisbeeG;

    // Crinkle Trout (speckled teal & pink-stripe plush trout)
    var troutG = new THREE.Group();
    var troutBody = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 14, 10),
      new THREE.MeshStandardMaterial({ color: 0x3B9E8C, roughness: 0.72 })
    );
    troutBody.scale.set(1.55, 0.68, 0.56);
    troutG.add(troutBody);
    var troutStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.038, 0.17),
      new THREE.MeshStandardMaterial({ color: 0xE87A90, roughness: 0.75 })
    );
    troutG.add(troutStripe);
    troutG.position.set(0.20, 0.36, -0.10);
    troutG.rotation.set(0.2, -0.45, -0.32);
    troutG.visible = false;
    basketG.add(troutG);
    this.basketToys.toy_trout = troutG;

    // Plush Beaver (warm brown body + dark flat paddle tail)
    var beaverG = new THREE.Group();
    var beavBody = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0x7A4E2D, roughness: 0.88 })
    );
    beavBody.scale.set(1.15, 0.90, 0.95);
    beaverG.add(beavBody);
    var beavHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.088, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0x8D5C36, roughness: 0.86 })
    );
    beavHead.position.set(0.09, 0.08, 0.03);
    beaverG.add(beavHead);
    var beavTail = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.025, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x2F2520, roughness: 0.82 })
    );
    beavTail.position.set(-0.16, -0.02, -0.02);
    beaverG.add(beavTail);
    beaverG.position.set(-0.04, 0.36, -0.18);
    beaverG.rotation.y = 0.4;
    beaverG.visible = false;
    basketG.add(beaverG);
    this.basketToys.toy_beaver = beaverG;

    // Golden Tennis Ball (gleaming metallic gold with white seam ring)
    var goldG = new THREE.Group();
    var goldBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.145, 16, 14),
      new THREE.MeshStandardMaterial({ color: 0xF5C83B, emissive: 0x5A3F05, emissiveIntensity: 0.45, roughness: 0.28, metalness: 0.72 })
    );
    goldG.add(goldBall);
    var goldSeam = new THREE.Mesh(
      new THREE.TorusGeometry(0.143, 0.012, 8, 22),
      new THREE.MeshStandardMaterial({ color: 0xFFF7D6, roughness: 0.4 })
    );
    goldSeam.rotation.y = 0.6;
    goldG.add(goldSeam);
    goldG.position.set(0.02, 0.44, 0.04);
    goldG.visible = false;
    basketG.add(goldG);
    this.basketToys.toy_goldball = goldG;

    this.scene.add(basketG);
  };

  Shack3DEngine.prototype._buildCharlotte = function () {
    var THREE = this.THREE;
    this.charGroup = new THREE.Group();
    this.charGroup.position.set(-0.08, 0.02, 0.22);
    this.charGroup.scale.setScalar(1.32);
    this.charGroup.rotation.y = 2.83; // Flattering warm 3/4 portrait showing tapered snout, floppy ears & plume tail
    this.scene.add(this.charGroup);

    var charAO = new THREE.Mesh(
      new THREE.PlaneGeometry(1.05, 1.15),
      new THREE.MeshBasicMaterial({ map: this.tex.contactAO, transparent: true, opacity: 0.55, depthWrite: false })
    );
    charAO.rotation.x = -Math.PI / 2;
    charAO.position.y = 0.012;
    this.charGroup.add(charAO);

    var furMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      normalMap: this.tex.fur ? this.tex.fur.normalMap : null,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughnessMap: this.tex.fur ? this.tex.fur.roughnessMap : null,
      roughness: 0.86,
      metalness: 0.0
    });
    var noseMat = new THREE.MeshStandardMaterial({ color: 0x161519, roughness: 0.16, metalness: 0.12 });
    var tongueMat = new THREE.MeshStandardMaterial({ color: 0xEE7A98, roughness: 0.36, metalness: 0.02 });
    var eyeRimMat = new THREE.MeshStandardMaterial({ color: 0x1C1614, roughness: 0.45 });
    var irisMat = new THREE.MeshStandardMaterial({
      color: 0x5A3218,
      emissive: 0x221006,
      emissiveIntensity: 0.85,
      roughness: 0.10,
      metalness: 0.08
    });
    var pupilMat = new THREE.MeshStandardMaterial({ color: 0x0A090B, roughness: 0.06, metalness: 0.15 });
    var eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
    var collarMat = new THREE.MeshStandardMaterial({
      color: 0xF24E9A,
      emissive: 0xF24E9A,
      emissiveIntensity: 0.85,
      roughness: 0.32,
      metalness: 0.08
    });
    var brassTagMat = new THREE.MeshStandardMaterial({
      color: 0xE6C36A,
      roughness: 0.28,
      metalness: 0.78
    });

    this.charBody = new THREE.Group();
    this.charGroup.add(this.charBody);

    var bodyMesh = new THREE.Mesh(global.CharlotteMesh.createBodyGeometry(THREE), furMat);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    this.charBody.add(bodyMesh);

    // Sleek glowing pink collar (well-proportioned strap like charlotte-03, not a thick neon donut)
    var collar = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.018, 12, 28), collarMat);
    collar.position.set(0, 0.742, -0.175);
    collar.rotation.x = Math.PI / 2 + 0.24;
    this.charBody.add(collar);

    // Subtle warm pink collar glow accent on her cream chest ruff
    var collarGlow = new THREE.PointLight(0xFF6BB5, 0.10, 0.95, 2.0);
    collarGlow.position.set(0, 0.68, -0.40);
    this.charBody.add(collarGlow);

    // Cute sculpted pink & brass heart tag
    var tagGroup = new THREE.Group();
    tagGroup.position.set(0, 0.688, -0.298);
    var bail = new THREE.Mesh(new THREE.TorusGeometry(0.010, 0.0028, 8, 14), brassTagMat);
    bail.position.y = 0.020;
    tagGroup.add(bail);
    var hLobeL = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), collarMat);
    hLobeL.scale.set(1.0, 1.0, 0.45);
    hLobeL.position.set(-0.010, 0.005, 0);
    tagGroup.add(hLobeL);
    var hLobeR = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), collarMat);
    hLobeR.scale.set(1.0, 1.0, 0.45);
    hLobeR.position.set(0.010, 0.005, 0);
    tagGroup.add(hLobeR);
    var hTip = new THREE.Mesh(new THREE.ConeGeometry(0.021, 0.028, 10), collarMat);
    hTip.scale.set(1.0, 1.0, 0.45);
    hTip.rotation.z = Math.PI;
    hTip.position.set(0, -0.010, 0);
    tagGroup.add(hTip);
    this.charBody.add(tagGroup);

    this.charHead = new THREE.Group();
    this.charHead.position.set(0, 0.92, -0.195);
    this.charBody.add(this.charHead);

    var headMesh = new THREE.Mesh(global.CharlotteMesh.createHeadGeometry(THREE), furMat);
    headMesh.castShadow = true;
    this.charHead.add(headMesh);

    // Sculpted glossy black wet dog nose sitting cleanly on the tapered snout tip
    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.031, 14, 12), noseMat);
    nose.scale.set(1.16, 0.80, 0.84);
    nose.position.set(0, -0.016, -0.292);
    this.charHead.add(nose);

    // Happy curved pink puppy tongue peeking out of her smile
    var tongue = new THREE.Mesh(new THREE.SphereGeometry(0.030, 12, 10), tongueMat);
    tongue.scale.set(0.84, 0.34, 1.38);
    tongue.position.set(0, -0.072, -0.228);
    tongue.rotation.x = 0.42;
    this.charHead.add(tongue);

    // Expressive multi-layered warm shepherd eyes (soft rim + warm amber iris + glossy pupil + double catchlight)
    for (var e = -1; e <= 1; e += 2) {
      var eyeGroup = new THREE.Group();
      eyeGroup.position.set(e * 0.066, 0.056, -0.138);
      eyeGroup.rotation.y = e * -0.22;

      var rim = new THREE.Mesh(new THREE.SphereGeometry(0.031, 12, 10), eyeRimMat);
      rim.scale.set(1.06, 0.94, 0.72);
      rim.position.z = 0.004;
      eyeGroup.add(rim);

      var iris = new THREE.Mesh(new THREE.SphereGeometry(0.027, 14, 12), irisMat);
      iris.scale.set(1.0, 0.96, 0.88);
      eyeGroup.add(iris);

      var pupil = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), pupilMat);
      pupil.scale.set(1.0, 1.0, 0.75);
      pupil.position.set(0, 0, -0.013);
      eyeGroup.add(pupil);

      var glintMain = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 8, 8), eyeWhiteMat);
      glintMain.position.set(0.009, 0.009, -0.022);
      eyeGroup.add(glintMain);

      var glintSub = new THREE.Mesh(new THREE.SphereGeometry(0.0038, 8, 8), eyeWhiteMat);
      glintSub.position.set(-0.008, -0.006, -0.023);
      eyeGroup.add(glintSub);

      this.charHead.add(eyeGroup);
    }

    this.charTailPivot = new THREE.Group();
    this.charTailPivot.position.set(0, 0.20, 0.24);
    var tailMesh = new THREE.Mesh(global.CharlotteMesh.createTailGeometry(THREE), furMat);
    tailMesh.castShadow = true;
    this.charTailPivot.add(tailMesh);
    this.charBody.add(this.charTailPivot);

    // Conformed outfits matching the boat 1:1
    this.outfitMeshes = {};
    var rainMesh = new THREE.Mesh(
      global.CharlotteMesh.createRaincoatGeometry(THREE),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.06 })
    );
    rainMesh.castShadow = true;
    rainMesh.visible = false;
    this.charBody.add(rainMesh);
    this.outfitMeshes.fit_rain = rainMesh;

    var bandana = new THREE.Mesh(
      new THREE.ConeGeometry(0.142, 0.22, 6, 1, false),
      new THREE.MeshStandardMaterial({ map: this.tex.plaid, roughness: 0.86, side: THREE.DoubleSide })
    );
    bandana.scale.set(1.08, 1.0, 0.62);
    bandana.position.set(0, 0.625, -0.285);
    bandana.rotation.x = Math.PI - 0.22;
    bandana.visible = false;
    this.charBody.add(bandana);
    this.outfitMeshes.fit_plaid = bandana;

    var sweaterMesh = new THREE.Mesh(
      global.CharlotteMesh.createSweaterGeometry(THREE),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0.0 })
    );
    sweaterMesh.castShadow = true;
    sweaterMesh.visible = false;
    this.charBody.add(sweaterMesh);
    this.outfitMeshes.fit_sweater = sweaterMesh;

    var capGroup = new THREE.Group();
    var capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.125, 0.09, 14), new THREE.MeshStandardMaterial({ color: 0x213552, roughness: 0.65 }));
    capTop.position.y = 0.21;
    capGroup.add(capTop);
    var capBand = new THREE.Mesh(new THREE.CylinderGeometry(0.130, 0.130, 0.038, 14), new THREE.MeshStandardMaterial({ color: 0xD8B04A, roughness: 0.3, metalness: 0.75 }));
    capBand.position.y = 0.168;
    capGroup.add(capBand);
    var capBill = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.024, 0.135), new THREE.MeshStandardMaterial({ color: 0x161B22, roughness: 0.4 }));
    capBill.position.set(0, 0.152, -0.135);
    capGroup.add(capBill);
    capGroup.visible = false;
    this.charHead.add(capGroup);
    this.outfitMeshes.fit_cap = capGroup;

    // 1. Orange Life Vest (conformed raincoat torso shell in bright safety orange + reflective silver strap)
    var vestGroup = new THREE.Group();
    var vestGeo = global.CharlotteMesh.createRaincoatGeometry(THREE);
    vestGeo.deleteAttribute("color");
    var vestMesh = new THREE.Mesh(
      vestGeo,
      new THREE.MeshStandardMaterial({ color: 0xF26419, roughness: 0.42, metalness: 0.04 })
    );
    vestMesh.castShadow = true;
    vestGroup.add(vestMesh);
    var vestStrap = new THREE.Mesh(
      new THREE.TorusGeometry(0.188, 0.014, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0xE8F1F5, emissive: 0x4A5A64, emissiveIntensity: 0.35, roughness: 0.25, metalness: 0.45 })
    );
    vestStrap.position.set(0, 0.50, -0.05);
    vestStrap.rotation.x = Math.PI / 2 + 0.16;
    vestStrap.scale.set(0.95, 1.25, 1.0);
    vestGroup.add(vestStrap);
    vestGroup.visible = false;
    this.charBody.add(vestGroup);
    this.outfitMeshes.fit_lifevest = vestGroup;

    // 2. Cozy Knit Beanie (forest-green ribbed dome + cuff + fluffy cream pom-pom on charHead)
    var beanieGroup = new THREE.Group();
    var beanieMat = new THREE.MeshStandardMaterial({ color: 0x265C3A, roughness: 0.92, metalness: 0.0 });
    var beanieDome = new THREE.Mesh(new THREE.SphereGeometry(0.132, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), beanieMat);
    beanieDome.scale.set(1.06, 0.92, 1.12);
    beanieDome.position.set(0, 0.128, 0.005);
    beanieGroup.add(beanieDome);
    var beanieCuff = new THREE.Mesh(new THREE.TorusGeometry(0.126, 0.028, 10, 22), new THREE.MeshStandardMaterial({ color: 0x1E4B2F, roughness: 0.94 }));
    beanieCuff.rotation.x = Math.PI / 2 + 0.08;
    beanieCuff.scale.set(1.05, 1.12, 1.0);
    beanieCuff.position.set(0, 0.132, 0.005);
    beanieGroup.add(beanieCuff);
    var pom = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), new THREE.MeshStandardMaterial({ color: 0xF2EAD8, roughness: 0.95 }));
    pom.position.set(0, 0.258, 0.022);
    beanieGroup.add(pom);
    beanieGroup.visible = false;
    this.charHead.add(beanieGroup);
    this.outfitMeshes.fit_beanie = beanieGroup;

    // 3. Camo Fishing Vest (conformed torso shell with procedural olive/tan/brown camo texture)
    var camoCanvas = document.createElement("canvas");
    camoCanvas.width = 128;
    camoCanvas.height = 128;
    var cCtx = camoCanvas.getContext("2d");
    cCtx.fillStyle = "#5D6B44";
    cCtx.fillRect(0, 0, 128, 128);
    var camoSpots = [
      { c: "#3B462B", x: 18, y: 24, rx: 24, ry: 14 },
      { c: "#3B462B", x: 88, y: 74, rx: 26, ry: 16 },
      { c: "#8F825A", x: 64, y: 20, rx: 22, ry: 12 },
      { c: "#8F825A", x: 26, y: 92, rx: 25, ry: 15 },
      { c: "#4B3B28", x: 102, y: 28, rx: 18, ry: 14 },
      { c: "#4B3B28", x: 54, y: 62, rx: 20, ry: 13 },
      { c: "#788557", x: 14, y: 60, rx: 16, ry: 12 },
      { c: "#788557", x: 96, y: 108, rx: 22, ry: 14 }
    ];
    for (var ci = 0; ci < camoSpots.length; ci++) {
      var sp = camoSpots[ci];
      cCtx.fillStyle = sp.c;
      cCtx.beginPath();
      cCtx.ellipse(sp.x, sp.y, sp.rx, sp.ry, 0.35, 0, Math.PI * 2);
      cCtx.fill();
    }
    var camoTex = new THREE.CanvasTexture(camoCanvas);
    camoTex.wrapS = THREE.RepeatWrapping;
    camoTex.wrapT = THREE.RepeatWrapping;
    camoTex.colorSpace = THREE.SRGBColorSpace;
    var camoGeo = global.CharlotteMesh.createRaincoatGeometry(THREE);
    camoGeo.deleteAttribute("color");
    var camoMesh = new THREE.Mesh(
      camoGeo,
      new THREE.MeshStandardMaterial({ map: camoTex, roughness: 0.86, metalness: 0.02 })
    );
    camoMesh.castShadow = true;
    camoMesh.visible = false;
    this.charBody.add(camoMesh);
    this.outfitMeshes.fit_camo = camoMesh;

    // 4. Red Lake Hoodie (conformed thick pullover shell in cozy crimson + hood fold)
    var hoodieGroup = new THREE.Group();
    var hoodieGeo = global.CharlotteMesh.createSweaterGeometry(THREE);
    hoodieGeo.deleteAttribute("color");
    var hoodieMat = new THREE.MeshStandardMaterial({ color: 0xB82630, roughness: 0.88, metalness: 0.0 });
    var hoodieMesh = new THREE.Mesh(hoodieGeo, hoodieMat);
    hoodieMesh.castShadow = true;
    hoodieGroup.add(hoodieMesh);
    var hoodRim = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.028, 10, 20), new THREE.MeshStandardMaterial({ color: 0x991E26, roughness: 0.90 }));
    hoodRim.position.set(0, 0.675, -0.055);
    hoodRim.rotation.x = Math.PI / 2 + 0.32;
    hoodieGroup.add(hoodRim);
    hoodieGroup.visible = false;
    this.charBody.add(hoodieGroup);
    this.outfitMeshes.fit_hoodie = hoodieGroup;
  };

  Shack3DEngine.prototype._buildHearts = function () {
    var THREE = this.THREE;
    for (var i = 0; i < 6; i++) {
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.tex.heart,
        transparent: true,
        opacity: 0,
        depthWrite: false
      }));
      sp.scale.set(0.24, 0.24, 1);
      sp.visible = false;
      this.scene.add(sp);
      this.hearts.push({ sprite: sp, life: 0, vx: 0, vy: 0 });
    }
  };

  Shack3DEngine.prototype.spawnHearts = function () {
    for (var i = 0; i < this.hearts.length; i++) {
      var h = this.hearts[i];
      h.life = 1.0 + i * 0.12;
      h.vx = (Math.random() - 0.5) * 0.45;
      h.vy = 0.55 + Math.random() * 0.35;
      h.sprite.position.set(-0.08 + (Math.random() - 0.5) * 0.45, 1.15 + Math.random() * 0.2, 0.55);
      h.sprite.visible = true;
      h.sprite.material.opacity = 1.0;
    }
  };

  Shack3DEngine.prototype.render = function (save, time, petAnim, dt) {
    if (!this.initialized || !this.renderer) return;
    var step = dt || 0.016;

    // Trigger hearts on new pet tap
    if (petAnim > 0.1 && this.lastPetAnim <= 0.1) {
      this.spawnHearts();
    }
    this.lastPetAnim = petAnim || 0;

    // Sync rods on rack
    var rodCount = Math.max(1, (save.ownedTackle || []).length);
    for (var r = 0; r < this.rodMeshes.length; r++) {
      this.rodMeshes[r].visible = r < rodCount;
    }

    // Sync shack decor
    var ownedDecor = save.ownedDecor || [];
    for (var dk in this.decorMeshes) {
      if (Object.prototype.hasOwnProperty.call(this.decorMeshes, dk)) {
        this.decorMeshes[dk].visible = ownedDecor.indexOf(dk) >= 0;
      }
    }

    // Sync toy basket
    var ownedToys = save.ownedToys || [];
    for (var tk in this.basketToys) {
      if (Object.prototype.hasOwnProperty.call(this.basketToys, tk)) {
        this.basketToys[tk].visible = ownedToys.indexOf(tk) >= 0;
      }
    }

    // Sync Charlotte's equipped outfit
    var fit = save.equippedOutfit || "fit_collar";
    for (var fk in this.outfitMeshes) {
      if (Object.prototype.hasOwnProperty.call(this.outfitMeshes, fk)) {
        this.outfitMeshes[fk].visible = (fk === fit);
      }
    }

    // Flicker warm lantern & wood stove firelights
    var flicker = Math.sin(time * 9.5) * 0.18 + Math.sin(time * 16.3) * 0.10;
    if (this.decorMeshes.dec_lantern.visible) {
      this.lanternLight.intensity = 2.8 + flicker * 1.1;
    }
    if (this.decorMeshes.dec_stove.visible) {
      this.stoveLight.intensity = 2.3 + flicker * 1.4;
      this.emberMat.emissiveIntensity = 2.9 + flicker * 1.2;
    }

    // Animate Charlotte (gentle breathing, happy pet nod & plume tail wag)
    var happy = (petAnim || 0) > 0 ? 1.0 : 0.0;
    this.charBody.scale.y = 1.0 + Math.sin(time * 2.4) * 0.015;
    this.charHead.rotation.x = -0.06 + happy * 0.16 * Math.sin(time * 10.0) + Math.sin(time * 1.4) * 0.03;
    this.charHead.rotation.z = Math.sin(time * 0.9) * 0.05 + happy * 0.08 * Math.cos(time * 8.0);
    var wagSpeed = happy > 0.5 ? 14.0 : 4.2;
    var wagAmp = happy > 0.5 ? 0.42 : 0.14;
    this.charTailPivot.rotation.y = Math.sin(time * wagSpeed) * wagAmp;

    // Update floating pet hearts
    for (var hi = 0; hi < this.hearts.length; hi++) {
      var h = this.hearts[hi];
      if (h.life > 0) {
        h.life -= step;
        h.sprite.position.x += h.vx * step;
        h.sprite.position.y += h.vy * step;
        h.sprite.material.opacity = Math.max(0, Math.min(1, h.life));
        if (h.life <= 0) h.sprite.visible = false;
      }
    }

    this.renderer.render(this.scene, this.camera);
  };

  global.Shack3DEngine = Shack3DEngine;
})(window);
