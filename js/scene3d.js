/* Charlotte Fishing v8 — Three.js WebGL2 3D PBR Overcast Jordan Lake Engine */
(function (global) {
  "use strict";

  var WORLD_SCALE = 0.65;

  // Deterministic Jordan Lake cypress stumps (matching modes.js)
  var STUMPS = [
    { x: -22,  y: -24,  r: 10 },
    { x: 24,   y: -30,  r: 11 },
    { x: -55,  y: -58,  r: 10 },
    { x: 64,   y: -78,  r: 11 },
    { x: -138, y: -92,  r: 12 },
    { x: -82,  y: -145, r: 9  },
    { x: 92,   y: -135, r: 10 },
    { x: 155,  y: -182, r: 12 },
    { x: -16,  y: -195, r: 11 },
    { x: -110, y: -232, r: 11 },
    { x: -175, y: -255, r: 13 },
    { x: 65,   y: -250, r: 10 },
    { x: 170,  y: -285, r: 12 },
    { x: -62,  y: -335, r: 11 },
    { x: 52,   y: -355, r: 10 },
    { x: -38,  y: -435, r: 12 },
    { x: 48,   y: -440, r: 11 }
  ];

  function addUV2(geo) {
    if (geo && geo.attributes && geo.attributes.uv && !geo.attributes.uv2) {
      geo.setAttribute("uv2", geo.attributes.uv);
    }
    return geo;
  }

  function Scene3DEngine(canvas) {
    var THREE = global.THREE;
    if (!THREE) throw new Error("THREE bundle not loaded");

    this.THREE = THREE;
    this.canvas = canvas;
    this.time = 0;

    // WebGL2 Renderer with ACES Filmic Tone Mapping & PCFSoftShadowMap
    this.renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      powerPreference: "high-performance",
      alpha: false
    });
    this.renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Scene & Overcast Jordan Lake Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x969FA1);
    this.scene.fog = new THREE.FogExp2(0x9AA4A6, 0.0031);

    // Camera + smooth damped rig + screen shake
    this.camera = new THREE.PerspectiveCamera(48, 1, 0.2, 650);
    this.camPos = new THREE.Vector3(0, 5.2, 9.5);
    this.camTarget = new THREE.Vector3(0, 1.0, -2.0);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);

    this.shakeMag = 0;
    this.shakeDecay = 4.0;
    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();

    // Procedural PBR textures
    this.tex = global.PBRTextures.createAll(THREE);

    // Post-processing: Selective Emissive UnrealBloomPass + OutputPass
    this.composer = null;
    this.bloomPass = null;
    try {
      this.composer = new THREE.EffectComposer(this.renderer);
      this.renderPass = new THREE.RenderPass(this.scene, this.camera);
      this.composer.addPass(this.renderPass);
      this.bloomPass = new THREE.UnrealBloomPass(
        new THREE.Vector2(canvas.clientWidth || 800, canvas.clientHeight || 600),
        0.52, // strength
        0.42, // radius
        0.80  // threshold: only HDR emissives pop!
      );
      this.composer.addPass(this.bloomPass);
      this.outputPass = new THREE.OutputPass();
      this.composer.addPass(this.outputPass);
    } catch (e) {
      this.composer = null;
    }

    // Build all 3D world elements
    this._buildSkyAndLighting();
    this._buildVolumetricShafts();
    this._buildWater();
    this._buildShorelineAndPines();
    this._buildStumps();
    this._buildHotspotsAndBuoys();
    this._buildBoatAndCharlotte();
    this._buildFishingRig();
    this._buildParticlesAndRipples();

    this.lastEquippedOutfit = null;
    this.lastEquippedToy = null;
    this.wakeAcc = 0;
    this.resize();
  }

  Scene3DEngine.prototype.resize = function () {
    var parent = this.canvas.parentElement;
    var w = Math.max(1, parent ? parent.clientWidth : global.innerWidth);
    var h = Math.max(1, parent ? parent.clientHeight : global.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.setSize(w, h);
    }
  };

  Scene3DEngine.prototype.triggerShake = function (magnitude, decay) {
    this.shakeMag = Math.max(this.shakeMag, magnitude || 0.25);
    if (decay) this.shakeDecay = decay;
  };

  Scene3DEngine.prototype._buildSkyAndLighting = function () {
    var THREE = this.THREE;

    // Overcast Sky Gradient Dome (#8F9699 zenith -> #B8BDBB misty horizon + drifting clouds)
    var skyGeo = new THREE.SphereGeometry(480, 32, 20);
    this.skyUniforms = {
      uTime: { value: 0 },
      uZenith: { value: new THREE.Color(0x6C777B) },
      uMid: { value: new THREE.Color(0x8F9699) },
      uHorizon: { value: new THREE.Color(0xB8BDBB) },
      uBreakDir: { value: new THREE.Vector3(0.45, 0.55, -0.7).normalize() }
    };
    var skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: this.skyUniforms,
      vertexShader: [
        "varying vec3 vWorldDir;",
        "void main() {",
        "  vec4 wp = modelMatrix * vec4(position, 1.0);",
        "  vWorldDir = normalize(position);",
        "  gl_Position = projectionMatrix * viewMatrix * wp;",
        "}"
      ].join("\n"),
      fragmentShader: [
        "uniform float uTime;",
        "uniform vec3 uZenith;",
        "uniform vec3 uMid;",
        "uniform vec3 uHorizon;",
        "uniform vec3 uBreakDir;",
        "varying vec3 vWorldDir;",
        "float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }",
        "float noise(vec2 p) {",
        "  vec2 i = floor(p); vec2 f = fract(p);",
        "  vec2 u = f * f * (3.0 - 2.0 * f);",
        "  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),",
        "             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);",
        "}",
        "float fbm(vec2 p) {",
        "  float v = 0.0; float a = 0.5;",
        "  for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.04; a *= 0.5; }",
        "  return v;",
        "}",
        "void main() {",
        "  vec3 d = normalize(vWorldDir);",
        "  float h = clamp(d.y, 0.0, 1.0);",
        "  vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.32, h));",
        "  col = mix(col, uZenith, smoothstep(0.28, 0.85, h));",
        "  vec2 cuv = d.xz / (d.y + 0.25) * 1.4 + vec2(uTime * 0.012, uTime * 0.006);",
        "  float cl = fbm(cuv);",
        "  col = mix(col, uHorizon * 0.94, smoothstep(0.42, 0.78, cl) * smoothstep(0.02, 0.35, h) * 0.55);",
        "  float sunBreak = pow(max(0.0, dot(d, uBreakDir)), 10.0);",
        "  col += vec3(0.16, 0.14, 0.10) * sunBreak;",
        "  gl_FragColor = vec4(col * 0.68, 1.0);", // Keep sky below bloom threshold!
        "}"
      ].join("\n")
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyDome);

    // Cool Overcast HemisphereLight (#9AA6AD sky / #26302B ground)
    this.hemiLight = new THREE.HemisphereLight(0xB4C0C6, 0x2D3B36, 1.32);
    this.scene.add(this.hemiLight);

    // Soft Warm Cloud-Break DirectionalLight (#E8D5B5) with PCFSoftShadowMap
    this.sunLight = new THREE.DirectionalLight(0xE8D5B5, 1.75);
    this.sunLight.position.set(28, 36, -42);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 140;
    var d = 28;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Subtle cool sky fill light from opposite side for rich contrast
    var fillLight = new THREE.DirectionalLight(0x8FA8B8, 0.68);
    fillLight.position.set(-25, 18, 30);
    this.scene.add(fillLight);
  };

  Scene3DEngine.prototype._buildVolumetricShafts = function () {
    var THREE = this.THREE;
    this.shaftsGroup = new THREE.Group();
    this.shaftMats = [];

    var shaftGeo = new THREE.ConeGeometry(16, 95, 24, 1, true);
    var positions = [
      { x: -35, z: -65, s: 1.0, phase: 0.0 },
      { x: 42,  z: -115, s: 1.25, phase: 1.4 },
      { x: -55, z: -180, s: 1.15, phase: 2.7 },
      { x: 20,  z: -245, s: 1.35, phase: 3.9 },
      { x: -12, z: -32,  s: 0.9,  phase: 5.1 }
    ];

    for (var i = 0; i < positions.length; i++) {
      var p = positions[i];
      var mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uColor: { value: new THREE.Color(0xE8D5B5) },
          uOpacity: { value: 0.075 }
        },
        vertexShader: [
          "varying vec2 vUv;",
          "varying vec3 vNormal;",
          "varying vec3 vViewDir;",
          "void main() {",
          "  vUv = uv;",
          "  vec4 mv = modelViewMatrix * vec4(position, 1.0);",
          "  vNormal = normalize(normalMatrix * normal);",
          "  vViewDir = normalize(-mv.xyz);",
          "  gl_Position = projectionMatrix * mv;",
          "}"
        ].join("\n"),
        fragmentShader: [
          "uniform vec3 uColor;",
          "uniform float uOpacity;",
          "varying vec2 vUv;",
          "varying vec3 vNormal;",
          "varying vec3 vViewDir;",
          "void main() {",
          "  float edge = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 1.7);",
          "  float vert = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.35, vUv.y);",
          "  float alpha = edge * vert * uOpacity;",
          "  gl_FragColor = vec4(uColor, alpha);",
          "}"
        ].join("\n")
      });
      this.shaftMats.push({ mat: mat, baseX: p.x, phase: p.phase });
      var mesh = new THREE.Mesh(shaftGeo, mat);
      mesh.position.set(p.x, 42, p.z);
      mesh.scale.set(p.s, 1, p.s);
      mesh.rotation.z = -0.24;
      mesh.rotation.x = 0.16;
      mesh.userData.baseX = p.x;
      mesh.userData.phase = p.phase;
      this.shaftsGroup.add(mesh);
    }
    this.scene.add(this.shaftsGroup);
  };

  Scene3DEngine.prototype._buildWater = function () {
    var THREE = this.THREE;

    // Deep lakebed plane underneath for rich depth
    var bedGeo = new THREE.PlaneGeometry(900, 900);
    var bedMat = new THREE.MeshBasicMaterial({ color: 0x132026 });
    var bed = new THREE.Mesh(bedGeo, bedMat);
    bed.rotation.x = -Math.PI / 2;
    bed.position.set(0, -1.8, -140);
    this.scene.add(bed);

    // Primary Jordan Lake Water Surface (#2C444D / #1B2C33, low roughness 0.14, scrolling normal map)
    var waterGeo = new THREE.PlaneGeometry(860, 860, 48, 48);
    this.waterGeo = waterGeo;
    this.waterBaseZ = new Float32Array(waterGeo.attributes.position.count);
    for (var i = 0; i < this.waterBaseZ.length; i++) {
      this.waterBaseZ[i] = waterGeo.attributes.position.getZ(i);
    }

    var waterMat = new THREE.MeshStandardMaterial({
      color: 0x2C444D,
      emissive: 0x16272E,
      emissiveIntensity: 0.58,
      roughness: 0.15,
      metalness: 0.18,
      normalMap: this.tex.water.normalA,
      normalScale: new THREE.Vector2(0.55, 0.55),
      transparent: true,
      opacity: 0.96
    });
    this.waterMesh = new THREE.Mesh(waterGeo, waterMat);
    this.waterMesh.rotation.x = -Math.PI / 2;
    this.waterMesh.position.set(0, 0, -140);
    this.waterMesh.receiveShadow = true;
    this.scene.add(this.waterMesh);

    // Secondary opposing scrolling normal-map glint sheen layer
    var sheenGeo = new THREE.PlaneGeometry(860, 860);
    var sheenMat = new THREE.MeshStandardMaterial({
      color: 0x2C444D,
      roughness: 0.11,
      metalness: 0.30,
      normalMap: this.tex.water.normalB,
      normalScale: new THREE.Vector2(0.32, 0.32),
      transparent: true,
      opacity: 0.28,
      depthWrite: false
    });
    this.waterSheen = new THREE.Mesh(sheenGeo, sheenMat);
    this.waterSheen.rotation.x = -Math.PI / 2;
    this.waterSheen.position.set(0, 0.03, -140);
    this.scene.add(this.waterSheen);
  };

  Scene3DEngine.prototype._buildShorelineAndPines = function () {
    var THREE = this.THREE;
    var centerZ = -140;
    var rx = 185;
    var rz = 215;

    // Distant misty Piedmont ridges encircling the lake
    var ridgeGeo = new THREE.CylinderGeometry(285, 310, 44, 48, 1, true);
    var rPos = ridgeGeo.attributes.position;
    for (var i = 0; i < rPos.count; i++) {
      var y = rPos.getY(i);
      if (y > 0) {
        var ang = Math.atan2(rPos.getZ(i), rPos.getX(i));
        var hMod = Math.sin(ang * 5) * 8 + Math.cos(ang * 9 + 1.2) * 5 + Math.sin(ang * 14) * 3;
        rPos.setY(i, y + hMod);
      }
    }
    ridgeGeo.computeVertexNormals();
    var ridgeMat = new THREE.MeshStandardMaterial({
      color: 0x4E5C5A,
      roughness: 0.96,
      metalness: 0.0,
      side: THREE.BackSide
    });
    var ridgeMesh = new THREE.Mesh(ridgeGeo, ridgeMat);
    ridgeMesh.position.set(0, 14, centerZ);
    this.scene.add(ridgeMesh);

    // Near forested shoreline bank berm
    var bankGeo = new THREE.CylinderGeometry(195, 225, 10, 64, 1, true);
    var bankMat = new THREE.MeshStandardMaterial({
      color: 0x26312A,
      roughness: 0.95,
      side: THREE.DoubleSide
    });
    var bankMesh = new THREE.Mesh(bankGeo, bankMat);
    bankMesh.position.set(0, 2.5, centerZ);
    this.scene.add(bankMesh);

    // Instanced Layered Piedmont Pines (#2B362E) ringing the entire lake shoreline!
    var pineCount = 260;
    var trunkGeo = new THREE.CylinderGeometry(0.35, 0.55, 6, 5);
    var trunkMat = new THREE.MeshStandardMaterial({ color: 0x2B231D, roughness: 0.92 });
    var tier1Geo = new THREE.ConeGeometry(4.2, 13, 6);
    var tier2Geo = new THREE.ConeGeometry(3.2, 10, 6);
    var pineMat1 = new THREE.MeshStandardMaterial({ color: 0x2B362E, roughness: 0.92 });
    var pineMat2 = new THREE.MeshStandardMaterial({ color: 0x222C25, roughness: 0.94 });

    var instTrunk = new THREE.InstancedMesh(trunkGeo, trunkMat, pineCount);
    var instTier1 = new THREE.InstancedMesh(tier1Geo, pineMat1, pineCount);
    var instTier2 = new THREE.InstancedMesh(tier2Geo, pineMat2, pineCount);
    var dummy = new THREE.Object3D();

    for (var p = 0; p < pineCount; p++) {
      var frac = p / pineCount;
      var angle = frac * Math.PI * 2 + Math.sin(p * 12.9898) * 0.04;
      var depthOff = 1.0 + ((p * 37) % 19) * 0.016;
      var px = Math.cos(angle) * rx * depthOff;
      var pz = centerZ + Math.sin(angle) * rz * depthOff;
      var sc = 0.78 + ((p * 17) % 11) * 0.075;

      dummy.position.set(px, 2.8 * sc, pz);
      dummy.rotation.set(0, (p * 1.7) % 6.28, 0);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      instTrunk.setMatrixAt(p, dummy.matrix);

      dummy.position.set(px, 10.5 * sc, pz);
      dummy.updateMatrix();
      instTier1.setMatrixAt(p, dummy.matrix);

      dummy.position.set(px, 16.5 * sc, pz);
      dummy.updateMatrix();
      instTier2.setMatrixAt(p, dummy.matrix);
    }
    this.scene.add(instTrunk, instTier1, instTier2);
  };

  Scene3DEngine.prototype._buildStumps = function () {
    var THREE = this.THREE;
    var barkMat = new THREE.MeshStandardMaterial({
      map: this.tex.bark.map,
      normalMap: this.tex.bark.normalMap,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughnessMap: this.tex.bark.roughnessMap,
      roughness: 0.90,
      metalness: 0.02
    });
    var aoMat = new THREE.MeshBasicMaterial({
      map: this.tex.contactAO,
      transparent: true,
      opacity: 0.65,
      depthWrite: false
    });

    this.stumpGroup = new THREE.Group();
    for (var i = 0; i < STUMPS.length; i++) {
      var s = STUMPS[i];
      var g = new THREE.Group();
      var wx = s.x * WORLD_SCALE;
      var wz = s.y * WORLD_SCALE;
      g.position.set(wx, 0, wz);

      var h = 1.6 + (s.r - 9) * 0.45;
      var rBot = 0.72 + (s.r - 9) * 0.10;
      var rTop = rBot * 0.42;

      var trunkGeo = new THREE.CylinderGeometry(rTop, rBot, h, 8, 2);
      // Slightly gnarl the top vertices for authentic broken cypress silhouette
      var tp = trunkGeo.attributes.position;
      for (var k = 0; k < tp.count; k++) {
        if (tp.getY(k) > h * 0.35) {
          tp.setY(k, tp.getY(k) + Math.sin(k * 2.3 + i) * 0.32);
        }
      }
      trunkGeo.computeVertexNormals();
      var trunk = new THREE.Mesh(trunkGeo, barkMat);
      trunk.position.y = h * 0.42;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      g.add(trunk);

      // 2-3 flared cypress knees beside the stump
      for (var kn = 0; kn < 3; kn++) {
        var ka = kn * 2.1 + i * 0.9;
        var kh = 0.75 + ((i + kn) % 3) * 0.32;
        var knee = new THREE.Mesh(new THREE.ConeGeometry(0.24, kh, 6), barkMat);
        knee.position.set(Math.cos(ka) * (rBot + 0.35), kh * 0.42, Math.sin(ka) * (rBot + 0.35));
        knee.rotation.z = Math.cos(ka) * 0.15;
        knee.castShadow = true;
        g.add(knee);
      }

      // Grounded waterline AO contact ring
      var ao = new THREE.Mesh(new THREE.PlaneGeometry(rBot * 4.2, rBot * 4.2), aoMat);
      ao.rotation.x = -Math.PI / 2;
      ao.position.y = 0.04;
      g.add(ao);

      this.stumpGroup.add(g);
    }
    this.scene.add(this.stumpGroup);
  };

  Scene3DEngine.prototype._buildHotspotsAndBuoys = function () {
    var THREE = this.THREE;
    var spots = (global.FishDB && global.FishDB.LAKE_SPOTS) || [];
    this.hotspots = [];

    var buoyBodyMat = new THREE.MeshStandardMaterial({ color: 0xC8BEA8, roughness: 0.55, metalness: 0.1 });
    var buoyBandMat = new THREE.MeshStandardMaterial({ color: 0x7E2E2B, roughness: 0.6 });
    var beaconMat = new THREE.MeshStandardMaterial({
      color: 0xFFB347,
      emissive: 0xFFB347,
      emissiveIntensity: 2.3,
      roughness: 0.2
    });

    for (var i = 0; i < spots.length; i++) {
      var sp = spots[i];
      var wx = sp.x * WORLD_SCALE;
      var wz = sp.y * WORLD_SCALE;
      var wr = sp.radius * WORLD_SCALE * 0.42;

      var group = new THREE.Group();
      group.position.set(wx, 0, wz);

      // Glowing animated hotspot rings on the water (triggers subtle selective bloom)
      var ringMat1 = new THREE.MeshBasicMaterial({
        color: 0x7CEAD8,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      var ring1 = new THREE.Mesh(new THREE.RingGeometry(wr * 0.72, wr * 0.79, 40), ringMat1);
      ring1.rotation.x = -Math.PI / 2;
      ring1.position.y = 0.07;
      group.add(ring1);

      var ringMat2 = new THREE.MeshBasicMaterial({
        color: 0xFFB347,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      var ring2 = new THREE.Mesh(new THREE.RingGeometry(wr * 0.36, wr * 0.42, 32), ringMat2);
      ring2.rotation.x = -Math.PI / 2;
      ring2.position.y = 0.08;
      group.add(ring2);

      // Floating marker buoy with emissive amber beacon
      var buoy = new THREE.Group();
      buoy.position.set(wr * 0.65, 0, -wr * 0.25);
      var base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.9, 10), buoyBodyMat);
      base.position.y = 0.35;
      base.castShadow = true;
      buoy.add(base);
      var band = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.26, 10), buoyBandMat);
      band.position.y = 0.55;
      buoy.add(band);
      var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.85, 6), buoyBodyMat);
      mast.position.y = 1.15;
      buoy.add(mast);
      var beacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), beaconMat);
      beacon.position.y = 1.62;
      buoy.add(beacon);
      group.add(buoy);

      this.scene.add(group);
      this.hotspots.push({
        id: sp.id,
        group: group,
        ring1: ring1,
        ring2: ring2,
        buoy: buoy,
        phase: i * 1.3
      });
    }
  };

  Scene3DEngine.prototype._buildBoatAndCharlotte = function () {
    var THREE = this.THREE;
    this.boatGroup = new THREE.Group();
    this.scene.add(this.boatGroup);

    // 1. Grounded contact-shadow AO decal under the hull
    var boatAO = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 8.8),
      new THREE.MeshBasicMaterial({
        map: this.tex.contactAO,
        transparent: true,
        opacity: 0.72,
        depthWrite: false
      })
    );
    boatAO.rotation.x = -Math.PI / 2;
    boatAO.position.set(0, 0.05, 0.1);
    this.boatGroup.add(boatAO);

    // 2. Weathered Bass Boat Hull (Faded crimson #7E2E2B + cream #C8BEA8 trim)
    var hullMat = new THREE.MeshStandardMaterial({
      map: this.tex.hull.map,
      normalMap: this.tex.hull.normalMap,
      roughnessMap: this.tex.hull.roughnessMap,
      aoMap: this.tex.hull.aoMap,
      aoMapIntensity: 0.85,
      roughness: 0.65,
      metalness: 0.12
    });
    var trimMat = new THREE.MeshStandardMaterial({
      color: 0xC8BEA8,
      roughness: 0.58,
      metalness: 0.18
    });
    var carpetMat = new THREE.MeshStandardMaterial({
      map: this.tex.carpet.map,
      normalMap: this.tex.carpet.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: this.tex.carpet.roughnessMap,
      roughness: 0.90,
      metalness: 0.02
    });
    var darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x262B2E,
      roughness: 0.42,
      metalness: 0.65
    });
    var brassMat = new THREE.MeshStandardMaterial({
      color: 0xB89348,
      roughness: 0.35,
      metalness: 0.82
    });

    // Extruded bass-boat planform hull (pointing toward -Z!)
    var hullShape = new THREE.Shape();
    hullShape.moveTo(0, 3.15);           // Bow tip (-Z after rotation)
    hullShape.quadraticCurveTo(1.25, 2.2, 1.32, 0.2);
    hullShape.lineTo(1.22, -2.55);       // Starboard transom
    hullShape.lineTo(-1.22, -2.55);      // Port transom
    hullShape.lineTo(-1.32, 0.2);
    hullShape.quadraticCurveTo(-1.25, 2.2, 0, 3.15);

    var hullGeo = addUV2(new THREE.ExtrudeGeometry(hullShape, {
      depth: 0.72,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.08,
      bevelSegments: 2
    }));
    hullGeo.rotateX(-Math.PI / 2);
    var hullMesh = new THREE.Mesh(hullGeo, hullMat);
    hullMesh.position.y = -0.10;
    hullMesh.castShadow = true;
    hullMesh.receiveShadow = true;
    this.boatGroup.add(hullMesh);

    // Cream rub-rail gunwale trim
    var trimGeo = new THREE.ExtrudeGeometry(hullShape, {
      depth: 0.10,
      bevelEnabled: false
    });
    trimGeo.rotateX(-Math.PI / 2);
    var trimMesh = new THREE.Mesh(trimGeo, trimMat);
    trimMesh.position.y = 0.66;
    trimMesh.scale.set(1.03, 1, 1.015);
    trimMesh.castShadow = true;
    this.boatGroup.add(trimMesh);

    // Matte Charcoal Carpeted Casting Deck (#4E514F, roughness ~0.90)
    var deckShape = new THREE.Shape();
    deckShape.moveTo(0, 2.85);
    deckShape.quadraticCurveTo(1.06, 1.95, 1.12, 0.2);
    deckShape.lineTo(1.04, -2.35);
    deckShape.lineTo(-1.04, -2.35);
    deckShape.lineTo(-1.12, 0.2);
    deckShape.quadraticCurveTo(-1.06, 1.95, 0, 2.85);

    var deckGeo = addUV2(new THREE.ExtrudeGeometry(deckShape, {
      depth: 0.08,
      bevelEnabled: false
    }));
    deckGeo.rotateX(-Math.PI / 2);
    var deckMesh = new THREE.Mesh(deckGeo, carpetMat);
    deckMesh.position.y = 0.69;
    deckMesh.receiveShadow = true;
    this.boatGroup.add(deckMesh);

    // Raised forward casting platform for Charlotte
    var bowDeck = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.14, 2.05), carpetMat);
    bowDeck.position.set(0, 0.78, -1.05);
    bowDeck.receiveShadow = true;
    this.boatGroup.add(bowDeck);

    // Steering Console, Windshield & Driver Seat (port-mid)
    var consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.56, 0.54), darkMetalMat);
    consoleBox.position.set(-0.56, 1.06, 0.35);
    consoleBox.castShadow = true;
    this.boatGroup.add(consoleBox);

    var windshield = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, 0.32, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x354B54, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.65 })
    );
    windshield.position.set(-0.56, 1.44, 0.18);
    windshield.rotation.x = -0.35;
    this.boatGroup.add(windshield);

    var seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.26, 0.52), trimMat);
    seatBase.position.set(-0.56, 0.92, 1.08);
    seatBase.castShadow = true;
    this.boatGroup.add(seatBase);

    var seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 0.12), trimMat);
    seatBack.position.set(-0.56, 1.24, 1.32);
    seatBack.castShadow = true;
    this.boatGroup.add(seatBack);

    // Steering Wheel on Console
    var wheelRing = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 10, 22), darkMetalMat);
    wheelRing.position.set(-0.56, 1.24, 0.64);
    wheelRing.rotation.x = 0.42;
    this.boatGroup.add(wheelRing);
    var wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.12, 10), brassMat);
    wheelHub.position.set(-0.56, 1.22, 0.59);
    wheelHub.rotation.x = Math.PI / 2 + 0.42;
    this.boatGroup.add(wheelHub);

    // Smooth Sculpted 3D Angler in Weatherproof Olive Hoodie & Curved Cap
    var anglerGroup = new THREE.Group();
    anglerGroup.position.set(-0.56, 1.04, 1.02);
    var hoodieMat = new THREE.MeshStandardMaterial({ color: 0x454E46, roughness: 0.88, metalness: 0.02 });
    var hoodieTrimMat = new THREE.MeshStandardMaterial({ color: 0x343C36, roughness: 0.90 });
    var jeansMat = new THREE.MeshStandardMaterial({ color: 0x303D4C, roughness: 0.92 });
    var skinMat = new THREE.MeshStandardMaterial({ color: 0xD4A685, roughness: 0.72 });
    var capMat = new THREE.MeshStandardMaterial({ color: 0x5B5142, roughness: 0.82 });
    var capBrimMat = new THREE.MeshStandardMaterial({ color: 0x473F33, roughness: 0.86 });

    // Seated hips & thighs resting naturally on the helm seat
    var hips = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), jeansMat);
    hips.scale.set(1.08, 0.65, 1.05);
    hips.position.set(0, 0.05, 0.02);
    hips.castShadow = true;
    anglerGroup.add(hips);

    for (var legSide = -1; legSide <= 1; legSide += 2) {
      var thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.28, 8, 12), jeansMat);
      thigh.position.set(legSide * 0.115, 0.04, -0.18);
      thigh.rotation.x = Math.PI / 2 - 0.12;
      thigh.castShadow = true;
      anglerGroup.add(thigh);

      var shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.24, 8, 12), jeansMat);
      shin.position.set(legSide * 0.115, -0.14, -0.34);
      shin.rotation.x = 0.14;
      anglerGroup.add(shin);
    }

    // Tapered organic hoodie torso (wider shoulders, tapered waist, slight forward helm lean)
    var torsoPts = [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.21, 0.03),
      new THREE.Vector2(0.22, 0.16),
      new THREE.Vector2(0.255, 0.38),
      new THREE.Vector2(0.245, 0.50),
      new THREE.Vector2(0.14, 0.58),
      new THREE.Vector2(0.001, 0.60)
    ];
    var torsoGeo = new THREE.LatheGeometry(torsoPts, 18);
    var torso = new THREE.Mesh(torsoGeo, hoodieMat);
    torso.scale.set(1.08, 1.0, 0.84);
    torso.position.set(0, 0.06, 0.02);
    torso.rotation.x = -0.12;
    torso.castShadow = true;
    torso.receiveShadow = true;
    anglerGroup.add(torso);

    // Relaxed folded hood resting behind the neck/shoulders
    var hoodFold = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.052, 10, 18), hoodieTrimMat);
    hoodFold.position.set(0, 0.61, 0.03);
    hoodFold.rotation.x = Math.PI / 2 + 0.32;
    hoodFold.scale.set(1.12, 1.18, 0.85);
    hoodFold.castShadow = true;
    anglerGroup.add(hoodFold);

    // Smooth Rounded Shoulders & Arms (Left gripping wheel, Right holding fishing rod)
    // Left arm -> Steering wheel
    var lShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), hoodieMat);
    lShoulder.position.set(-0.24, 0.52, -0.02);
    lShoulder.castShadow = true;
    anglerGroup.add(lShoulder);
    var lUpperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.22, 8, 12), hoodieMat);
    lUpperArm.position.set(-0.25, 0.38, -0.11);
    lUpperArm.rotation.set(0.68, 0.0, 0.16);
    lUpperArm.castShadow = true;
    anglerGroup.add(lUpperArm);
    var lForearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.060, 0.22, 8, 12), hoodieMat);
    lForearm.position.set(-0.18, 0.27, -0.26);
    lForearm.rotation.set(1.28, 0.0, -0.45);
    lForearm.castShadow = true;
    anglerGroup.add(lForearm);
    var lHand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), skinMat);
    lHand.position.set(-0.11, 0.23, -0.36);
    anglerGroup.add(lHand);

    // Right arm -> Rod handle
    var rShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), hoodieMat);
    rShoulder.position.set(0.24, 0.52, -0.02);
    rShoulder.castShadow = true;
    anglerGroup.add(rShoulder);
    var rUpperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.22, 8, 12), hoodieMat);
    rUpperArm.position.set(0.27, 0.39, -0.07);
    rUpperArm.rotation.set(0.42, 0.0, -0.18);
    rUpperArm.castShadow = true;
    anglerGroup.add(rUpperArm);
    var rForearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.060, 0.20, 8, 12), hoodieMat);
    rForearm.position.set(0.28, 0.36, -0.16);
    rForearm.rotation.set(1.18, 0.0, -0.05);
    rForearm.castShadow = true;
    anglerGroup.add(rForearm);
    var rHand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), skinMat);
    rHand.position.set(0.28, 0.40, -0.22);
    anglerGroup.add(rHand);

    // Neck + Smooth Sculpted Head + Curved Baseball Cap
    var neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.12, 12), skinMat);
    neck.position.set(0, 0.67, -0.03);
    anglerGroup.add(neck);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 18, 14), skinMat);
    head.scale.set(0.94, 1.06, 1.0);
    head.position.set(0, 0.79, -0.04);
    head.castShadow = true;
    anglerGroup.add(head);

    var cap = new THREE.Mesh(new THREE.SphereGeometry(0.162, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), capMat);
    cap.scale.set(0.96, 1.02, 1.04);
    cap.position.set(0, 0.815, -0.04);
    cap.rotation.x = -0.12;
    cap.castShadow = true;
    anglerGroup.add(cap);

    // Curved sculpted cap brim (no blocky box!)
    var brimGeo = new THREE.CylinderGeometry(0.155, 0.162, 0.022, 16, 1, false, -Math.PI * 0.38, Math.PI * 0.76);
    var brim = new THREE.Mesh(brimGeo, capBrimMat);
    brim.position.set(0, 0.82, -0.11);
    brim.rotation.y = Math.PI;
    brim.rotation.x = 0.06;
    brim.scale.set(1.0, 1.0, 1.42);
    brim.castShadow = true;
    anglerGroup.add(brim);

    // Spare fishing rod resting on port gunwale
    var spareRod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.028, 2.3, 6), darkMetalMat);
    spareRod.position.set(-1.02, 0.84, 0.25);
    spareRod.rotation.x = Math.PI / 2 - 0.06;
    this.boatGroup.add(spareRod);

    // Active fishing rod pivot attached near angler's right hand
    this.rodPivot = new THREE.Group();
    this.rodPivot.position.set(0.28, 0.42, -0.18);
    var rodShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.032, 2.6, 6), brassMat);
    rodShaft.position.set(0, 0.95, -0.82);
    rodShaft.rotation.x = -0.68;
    rodShaft.castShadow = true;
    this.rodPivot.add(rodShaft);
    this.rodTipLocal = new THREE.Vector3(0, 1.98, -1.62);
    anglerGroup.add(this.rodPivot);
    this.boatGroup.add(anglerGroup);

    // Outboard Motor at Stern (+Z)
    var motorHousing = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.68, 0.64), darkMetalMat);
    motorHousing.position.set(0, 0.72, 2.75);
    motorHousing.castShadow = true;
    this.boatGroup.add(motorHousing);
    var motorLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.26), darkMetalMat);
    motorLeg.position.set(0, 0.16, 2.76);
    this.boatGroup.add(motorLeg);

    // Warm Amber Bow Lantern (#FFB347 emissive + PointLight illuminating Charlotte & deck!)
    var lanternGroup = new THREE.Group();
    lanternGroup.position.set(-0.66, 0.96, -2.02);
    var lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.08, 10), brassMat);
    lanternGroup.add(lanternBase);
    var lanternGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.095, 0.24, 10),
      new THREE.MeshStandardMaterial({
        color: 0xFFB347,
        emissive: 0xFFB347,
        emissiveIntensity: 2.5,
        roughness: 0.15
      })
    );
    lanternGlass.position.y = 0.16;
    lanternGroup.add(lanternGlass);
    var lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.10, 10), brassMat);
    lanternCap.position.y = 0.32;
    lanternGroup.add(lanternCap);

    this.lanternLight = new THREE.PointLight(0xFFB347, 2.8, 13, 1.5);
    this.lanternLight.position.set(0, 0.35, 0);
    lanternGroup.add(this.lanternLight);
    this.boatGroup.add(lanternGroup);

    // =========================================================================
    // CHARLOTTE ON THE BOW (Cute, Stylized, Unmistakable 3D Shepherd-Mix!)
    // =========================================================================
    this._buildCharlotte();

    // =========================================================================
    // DECK TOYS (Visible right beside Charlotte when equipped!)
    // =========================================================================
    this._buildDeckToys();
  };

  Scene3DEngine.prototype._buildCharlotte = function () {
    var THREE = this.THREE;
    this.charlotteGroup = new THREE.Group();
    this.charlotteGroup.position.set(0.36, 0.86, -1.16);
    this.charlotteGroup.rotation.y = 2.48; // Turned 3/4 toward camera & angler so her athletic silhouette & pink collar shine!
    this.boatGroup.add(this.charlotteGroup);

    // Grounded contact shadow AO under Charlotte
    var charAO = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.35),
      new THREE.MeshBasicMaterial({
        map: this.tex.contactAO,
        transparent: true,
        opacity: 0.58,
        depthWrite: false
      })
    );
    charAO.rotation.x = -Math.PI / 2;
    charAO.position.y = 0.015;
    this.charlotteGroup.add(charAO);

    // Smooth vertex-colored fur PBR material (matte organic fur, catches lantern & overcast sky light)
    var furMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.0
    });
    var noseMat = new THREE.MeshStandardMaterial({ color: 0x111114, roughness: 0.18, metalness: 0.15 });
    var tongueMat = new THREE.MeshStandardMaterial({ color: 0xE86A8C, roughness: 0.42 });
    var eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
    var collarMat = new THREE.MeshStandardMaterial({
      color: 0xFF4DA6,
      emissive: 0xFF4DA6,
      emissiveIntensity: 2.15,
      roughness: 0.28
    });

    this.charBody = new THREE.Group();
    this.charlotteGroup.add(this.charBody);

    // 1. Sculpted Smooth Organic Sitting German Shepherd Body Mesh
    var bodyGeo = window.CharlotteMesh.createBodyGeometry(THREE);
    var bodyMesh = new THREE.Mesh(bodyGeo, furMat);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    this.charBody.add(bodyMesh);

    // Snug Glowing Pink LED Collar (#FF4DA6) + Small Heart Tag
    var collar = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.024, 12, 24), collarMat);
    collar.position.set(0, 0.74, -0.175);
    collar.rotation.x = Math.PI / 2 + 0.24;
    this.charBody.add(collar);

    var tag = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), collarMat);
    tag.scale.set(1.0, 1.12, 0.55);
    tag.position.set(0, 0.685, -0.30);
    this.charBody.add(tag);

    // 2. Sculpted Shepherd Head (origin at neck pivot so she nods & tilts smoothly!)
    this.charHead = new THREE.Group();
    this.charHead.position.set(0, 0.92, -0.195);
    this.charBody.add(this.charHead);

    var headGeo = window.CharlotteMesh.createHeadGeometry(THREE);
    var headMesh = new THREE.Mesh(headGeo, furMat);
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    this.charHead.add(headMesh);

    // Wet glossy black sculpted nose
    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), noseMat);
    nose.scale.set(1.12, 0.82, 0.88);
    nose.position.set(0, -0.022, -0.312);
    this.charHead.add(nose);

    // Subtle happy pink tongue peeking out
    var tongue = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), tongueMat);
    tongue.scale.set(0.82, 0.36, 1.35);
    tongue.position.set(0, -0.078, -0.232);
    tongue.rotation.x = 0.38;
    this.charHead.add(tongue);

    // Expressive glossy dark shepherd eyes with crisp white catchlights
    for (var e = -1; e <= 1; e += 2) {
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), noseMat);
      eye.position.set(e * 0.072, 0.050, -0.145);
      this.charHead.add(eye);
      var glint = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 8), eyeWhiteMat);
      glint.position.set(e * 0.072 + 0.009, 0.059, -0.169);
      this.charHead.add(glint);
    }

    // Soft floppy shepherd ears are organically sculpted into headMesh (no detached cones!)
    this.charEarL = null;
    this.charEarR = null;

    // 3. Sculpted Sweeping Feathery Cream-and-Sable Shepherd Plume Tail
    this.charTailPivot = new THREE.Group();
    this.charTailPivot.position.set(0, 0.20, 0.24);
    var tailGeo = window.CharlotteMesh.createTailGeometry(THREE);
    var tailMesh = new THREE.Mesh(tailGeo, furMat);
    tailMesh.castShadow = true;
    tailMesh.receiveShadow = true;
    this.charTailPivot.add(tailMesh);
    this.charBody.add(this.charTailPivot);

    // 4. Cleanly Hug-Fitted Outfits on Sculpted Charlotte (conformed SDF shells, zero clipping!)
    this.outfitMeshes = {};
    // 1. Yellow Raincoat (fit_rain) — SDF-conformed slicker hugging Charlotte's torso
    var rainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.06 });
    var rainCoat = new THREE.Mesh(window.CharlotteMesh.createRaincoatGeometry(THREE), rainMat);
    rainCoat.castShadow = true;
    rainCoat.receiveShadow = true;
    rainCoat.visible = false;
    this.charBody.add(rainCoat);
    this.outfitMeshes.fit_rain = rainCoat;

    // 2. Plaid Bandana (fit_plaid) — True procedural red-navy-cream flannel plaid
    var bandanaMat = new THREE.MeshStandardMaterial({ map: this.tex.plaid, roughness: 0.86, side: THREE.DoubleSide });
    var bandana = new THREE.Mesh(new THREE.ConeGeometry(0.142, 0.22, 6, 1, false), bandanaMat);
    bandana.scale.set(1.08, 1.0, 0.62);
    bandana.position.set(0, 0.625, -0.285);
    bandana.rotation.x = Math.PI - 0.22;
    bandana.castShadow = true;
    bandana.visible = false;
    this.charBody.add(bandana);
    this.outfitMeshes.fit_plaid = bandana;

    // 3. Cream Cable-Knit Sweater (fit_sweater) — SDF-conformed thick cable-knit shell
    var sweaterMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0.0 });
    var sweater = new THREE.Mesh(window.CharlotteMesh.createSweaterGeometry(THREE), sweaterMat);
    sweater.castShadow = true;
    sweater.receiveShadow = true;
    sweater.visible = false;
    this.charBody.add(sweater);
    this.outfitMeshes.fit_sweater = sweater;

    // 4. Captain's Cap (fit_cap)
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

    // Generous Invisible Raycast Hit-Sphere so tapping Charlotte ALWAYS works!
    this.charlotteHitSphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.35, 12, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.charlotteHitSphere.position.set(0, 0.58, -0.05);
    this.charlotteGroup.add(this.charlotteHitSphere);
  };

  Scene3DEngine.prototype._buildDeckToys = function () {
    var THREE = this.THREE;
    this.toyGroup = new THREE.Group();
    this.toyGroup.position.set(-0.45, 0.94, -1.42);
    this.boatGroup.add(this.toyGroup);
    this.toyMeshes = {};

    // Yellow Softball
    var ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xF0E028, roughness: 0.55 })
    );
    ball.castShadow = true;
    ball.visible = false;
    this.toyGroup.add(ball);
    this.toyMeshes.toy_softball = ball;

    // Squeaky Green Bass Plush
    var bass = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.11, 0.28, 6, 10),
      new THREE.MeshStandardMaterial({ color: 0x4EA044, roughness: 0.85 })
    );
    bass.rotation.z = Math.PI / 2;
    bass.rotation.y = 0.4;
    bass.castShadow = true;
    bass.visible = false;
    this.toyGroup.add(bass);
    this.toyMeshes.toy_bass = bass;

    // Braided Rope Tug
    var rope = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.048, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0xC84238, roughness: 0.92 })
    );
    rope.rotation.x = Math.PI / 2;
    rope.castShadow = true;
    rope.visible = false;
    this.toyGroup.add(rope);
    this.toyMeshes.toy_rope = rope;

    // Lucky Lake Duck
    var duck = new THREE.Group();
    var duckBody = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xF5B82E, roughness: 0.45 })
    );
    duckBody.scale.set(1, 0.85, 1.25);
    duck.add(duckBody);
    var duckHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xF5B82E, roughness: 0.45 })
    );
    duckHead.position.set(0, 0.13, -0.09);
    duck.add(duckHead);
    duck.visible = false;
    this.toyGroup.add(duck);
    this.toyMeshes.toy_duck = duck;
  };

  Scene3DEngine.prototype._buildFishingRig = function () {
    var THREE = this.THREE;

    // Glowing Bobber / Crankbait Lure
    this.lureGroup = new THREE.Group();
    this.lureGroup.visible = false;
    var bobberTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 12, 10),
      new THREE.MeshStandardMaterial({
        color: 0xFF6B4A,
        emissive: 0xFF6B4A,
        emissiveIntensity: 2.1,
        roughness: 0.25
      })
    );
    bobberTop.position.y = 0.08;
    this.lureGroup.add(bobberTop);
    var bobberBot = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xF5F0E0, roughness: 0.35 })
    );
    bobberBot.position.y = -0.05;
    this.lureGroup.add(bobberBot);
    this.scene.add(this.lureGroup);

    // Curved 3D Fishing Line from Rod Tip to Lure
    var linePoints = [];
    for (var i = 0; i < 16; i++) linePoints.push(new THREE.Vector3());
    this.lineGeo = new THREE.BufferGeometry().setFromPoints(linePoints);
    this.lineMesh = new THREE.Line(
      this.lineGeo,
      new THREE.LineBasicMaterial({ color: 0xDCE8EA, transparent: true, opacity: 0.85 })
    );
    this.lineMesh.visible = false;
    this.scene.add(this.lineMesh);

    // 3D Underwater Fish Silhouettes (circling beneath the surface during casting/reeling)
    this.fishMeshes = [];
    var fishMat = new THREE.MeshStandardMaterial({
      color: 0x101E24,
      emissive: 0x1B3B3A,
      emissiveIntensity: 0.35,
      roughness: 0.4,
      transparent: true,
      opacity: 0.82
    });
    for (var f = 0; f < 3; f++) {
      var fg = new THREE.Group();
      var body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.55, 6, 10), fishMat);
      body.rotation.x = Math.PI / 2;
      fg.add(body);
      var tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.32, 4), fishMat);
      tail.rotation.x = -Math.PI / 2;
      tail.position.z = 0.48;
      fg.add(tail);
      fg.visible = false;
      this.scene.add(fg);
      this.fishMeshes.push(fg);
    }
  };

  Scene3DEngine.prototype._buildParticlesAndRipples = function () {
    var THREE = this.THREE;

    // 1. Expanding Water Ripple & Wake Ring Pool (#CBD5D6)
    this.ripples = [];
    var ringGeo = new THREE.RingGeometry(0.75, 1.0, 28);
    ringGeo.rotateX(-Math.PI / 2);
    for (var r = 0; r < 36; r++) {
      var rMat = new THREE.MeshBasicMaterial({
        color: 0xCBD5D6,
        transparent: true,
        opacity: 0,
        depthWrite: false
      });
      var rMesh = new THREE.Mesh(ringGeo, rMat);
      rMesh.visible = false;
      this.scene.add(rMesh);
      this.ripples.push({ mesh: rMesh, mat: rMat, active: false, life: 0, maxLife: 1, maxScale: 3 });
    }

    // 2. Ambient Floating Lake Mist Motes
    var moteCount = 110;
    var motePos = new Float32Array(moteCount * 3);
    for (var m = 0; m < moteCount; m++) {
      motePos[m * 3]     = (Math.random() - 0.5) * 90;
      motePos[m * 3 + 1] = 0.6 + Math.random() * 14;
      motePos[m * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    var moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
    this.motePoints = new THREE.Points(
      moteGeo,
      new THREE.PointsMaterial({
        map: this.tex.mote,
        size: 0.75,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    this.scene.add(this.motePoints);

    // 3. Dynamic 3D Particles (Splash Droplets, Pink Hearts, Golden Sparkles)
    this.particles = [];
    this.splashMat = new THREE.SpriteMaterial({
      map: this.tex.mote,
      color: 0xD8E6E8,
      transparent: true,
      opacity: 0.9,
      depthWrite: false
    });
    this.heartMat = new THREE.SpriteMaterial({
      map: this.tex.heart,
      color: 0xFF7AC0,
      transparent: true,
      opacity: 1.0,
      depthWrite: false
    });
    this.sparkleMat = new THREE.SpriteMaterial({
      map: this.tex.sparkle,
      color: 0xFFD980,
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
  };

  Scene3DEngine.prototype.spawnRipple = function (x, z, maxScale, colorHex, maxLife) {
    for (var i = 0; i < this.ripples.length; i++) {
      var rp = this.ripples[i];
      if (!rp.active) {
        rp.active = true;
        rp.life = 0;
        rp.maxLife = maxLife || 1.35;
        rp.maxScale = maxScale || 3.2;
        rp.mat.color.setHex(colorHex || 0xCBD5D6);
        rp.mat.opacity = 0.65;
        rp.mesh.position.set(x, 0.06, z);
        rp.mesh.scale.set(0.3, 1, 0.3);
        rp.mesh.visible = true;
        return;
      }
    }
  };

  Scene3DEngine.prototype.spawnSplash = function (x, y, z, count) {
    var THREE = this.THREE;
    var n = count || 12;
    for (var i = 0; i < n; i++) {
      var sp = new THREE.Sprite(this.splashMat.clone());
      var ang = Math.random() * Math.PI * 2;
      var spd = 1.2 + Math.random() * 2.8;
      sp.position.set(x, y + 0.15, z);
      var sz = 0.22 + Math.random() * 0.25;
      sp.scale.set(sz, sz, 1);
      this.scene.add(sp);
      this.particles.push({
        sprite: sp,
        vx: Math.cos(ang) * spd,
        vy: 2.6 + Math.random() * 3.2,
        vz: Math.sin(ang) * spd,
        gravity: 9.2,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.35
      });
    }
  };

  Scene3DEngine.prototype.spawnPetHearts = function (count) {
    var THREE = this.THREE;
    var origin = new THREE.Vector3(0, 1.35, -0.05);
    this.charlotteGroup.localToWorld(origin);
    var n = count || 7;
    for (var i = 0; i < n; i++) {
      var isSparkle = i % 3 === 0;
      var sp = new THREE.Sprite((isSparkle ? this.sparkleMat : this.heartMat).clone());
      sp.position.set(
        origin.x + (Math.random() - 0.5) * 1.1,
        origin.y + Math.random() * 0.5,
        origin.z + (Math.random() - 0.5) * 1.1
      );
      var sz = isSparkle ? 0.55 : 0.62;
      sp.scale.set(sz, sz, 1);
      this.scene.add(sp);
      this.particles.push({
        sprite: sp,
        vx: (Math.random() - 0.5) * 0.9,
        vy: 1.5 + Math.random() * 1.2,
        vz: (Math.random() - 0.5) * 0.9,
        gravity: -0.25,
        life: 0,
        maxLife: 1.1 + Math.random() * 0.45
      });
    }
  };

  Scene3DEngine.prototype.spawnCatchSparkles = function () {
    var THREE = this.THREE;
    var origin = new THREE.Vector3(0, 1.5, -0.8);
    this.boatGroup.localToWorld(origin);
    for (var i = 0; i < 16; i++) {
      var sp = new THREE.Sprite((i % 2 === 0 ? this.sparkleMat : this.heartMat).clone());
      var ang = Math.random() * Math.PI * 2;
      sp.position.set(origin.x, origin.y, origin.z);
      var sz = 0.5 + Math.random() * 0.4;
      sp.scale.set(sz, sz, 1);
      this.scene.add(sp);
      this.particles.push({
        sprite: sp,
        vx: Math.cos(ang) * (1.2 + Math.random() * 2.2),
        vy: 2.2 + Math.random() * 2.2,
        vz: Math.sin(ang) * (1.2 + Math.random() * 2.2),
        gravity: 2.4,
        life: 0,
        maxLife: 1.2 + Math.random() * 0.5
      });
    }
  };

  Scene3DEngine.prototype.hitTestCharlotte = function (clientX, clientY) {
    var rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    var hits = this.raycaster.intersectObject(this.charlotteHitSphere, false);
    return hits.length > 0;
  };

  Scene3DEngine.prototype._syncEquipment = function (save) {
    var outfit = (save && save.equippedOutfit) || "fit_collar";
    if (outfit !== this.lastEquippedOutfit) {
      this.lastEquippedOutfit = outfit;
      for (var k in this.outfitMeshes) {
        if (this.outfitMeshes.hasOwnProperty(k)) {
          this.outfitMeshes[k].visible = (k === outfit);
        }
      }
    }
    var toy = (save && save.equippedToy) || "toy_none";
    if (toy !== this.lastEquippedToy) {
      this.lastEquippedToy = toy;
      for (var tk in this.toyMeshes) {
        if (this.toyMeshes.hasOwnProperty(tk)) {
          this.toyMeshes[tk].visible = (tk === toy);
        }
      }
    }
  };

  Scene3DEngine.prototype.updateAndRender = function (dt, state, save) {
    var THREE = this.THREE;
    this.time += dt;
    var bm = state.boat;

    this._syncEquipment(save);

    // 1. Update Sky & Scrolling Water Normals + Gentle Wave Undulation
    this.skyUniforms.uTime.value = this.time;
    this.tex.water.normalA.offset.x += dt * 0.022;
    this.tex.water.normalA.offset.y += dt * 0.015;
    this.tex.water.normalB.offset.x -= dt * 0.016;
    this.tex.water.normalB.offset.y += dt * 0.020;

    // Subtle volumetric light shaft drift & breathing
    for (var si = 0; si < this.shaftsGroup.children.length; si++) {
      var sh = this.shaftsGroup.children[si];
      sh.position.x = sh.userData.baseX + Math.sin(this.time * 0.14 + sh.userData.phase) * 6.5;
      this.shaftMats[si].mat.uniforms.uOpacity.value = 0.055 + Math.sin(this.time * 0.35 + sh.userData.phase) * 0.022;
    }

    // 2. Boat Position, Heading, Bobbing & Banking
    var bx = bm.x * WORLD_SCALE;
    var bz = bm.y * WORLD_SCALE;
    var bobY = Math.sin(bm.bobPhase) * 0.065;
    var pitch = Math.cos(bm.bobPhase * 0.85) * 0.022 + (bm.speed > 4 ? 0.032 : 0);
    var roll = -bm.turnVel * 0.12 + Math.sin(bm.bobPhase * 0.7) * 0.018;

    this.boatGroup.position.set(bx, bobY, bz);
    this.boatGroup.rotation.set(pitch, -bm.angle, roll);

    // Keep shadow frustum & mist motes centered smoothly on the boat
    this.sunLight.position.set(bx + 32, 34, bz - 14);
    this.sunLight.target.position.set(bx, 0, bz);
    this.sunLight.target.updateMatrixWorld();

    this.motePoints.position.set(bx, 0, bz);
    this.motePoints.rotation.y = this.time * 0.015;

    // Warm lantern subtle organic flicker
    this.lanternLight.intensity = 2.65 + Math.sin(this.time * 7.5) * 0.22 + Math.sin(this.time * 13.1) * 0.10;

    // 3. Spawn Boat Wake Ripples while cruising
    if (!bm.anchored && bm.speed > 5) {
      this.wakeAcc += dt * bm.speed;
      if (this.wakeAcc > 5.5) {
        this.wakeAcc = 0;
        var stern = new THREE.Vector3(0, 0, 2.8);
        this.boatGroup.localToWorld(stern);
        this.spawnRipple(stern.x, stern.z, 3.6, 0xCBD5D6, 1.45);
      }
    }

    // 4. Animate Charlotte (breathing idle, happy bounce on pet/bark, wagging plume tail & floppy ears!)
    var happy = bm.petTimer > 0 || bm.barkTimer > 0 || state.fishPhase === "polaroid";
    var wagSpd = happy ? 16.0 : 5.2;
    var wagAmp = happy ? 0.52 : 0.22;
    this.charTailPivot.rotation.y = Math.sin(this.time * wagSpd) * wagAmp;

    var bounce = happy ? Math.abs(Math.sin(this.time * 11.0)) * 0.16 : Math.sin(this.time * 2.4) * 0.018;
    this.charBody.position.y = bounce;
    this.charHead.rotation.z = Math.sin(this.time * (happy ? 7.5 : 1.6)) * (happy ? 0.14 : 0.06);
    this.charHead.rotation.x = happy ? -0.14 + Math.sin(this.time * 11.0) * 0.08 : Math.sin(this.time * 2.0) * 0.04;
    if (this.charEarL) this.charEarL.rotation.z = 0.48 + Math.sin(this.time * (happy ? 12 : 3.2)) * (happy ? 0.14 : 0.04);
    if (this.charEarR) this.charEarR.rotation.z = -0.48 - Math.sin(this.time * (happy ? 12 : 3.2)) * (happy ? 0.14 : 0.04);

    // 5. Animate Hotspots & Buoys
    for (var hi = 0; hi < this.hotspots.length; hi++) {
      var hs = this.hotspots[hi];
      var pulse = 1.0 + Math.sin(this.time * 2.2 + hs.phase) * 0.07;
      hs.ring1.scale.set(pulse, pulse, 1);
      hs.ring2.scale.set(1.0 + Math.cos(this.time * 2.8 + hs.phase) * 0.10, 1.0 + Math.cos(this.time * 2.8 + hs.phase) * 0.10, 1);
      hs.buoy.position.y = Math.sin(this.time * 2.5 + hs.phase) * 0.08;
      hs.buoy.rotation.z = Math.sin(this.time * 1.9 + hs.phase) * 0.09;
    }

    // 6. Animate 3D Fishing Rig (Rod bend, Lure, Fishing Line & Underwater Fish Silhouettes)
    var inFishingView = state.view === "bb" && state.bb;
    if (inFishingView) {
      var bb = state.bb;
      // Map bb (lureX: 0..240, lureY: 92..302) into 3D space straight ahead of the boat's bow!
      var fwdDist = 4.2 + Math.max(0, (302 - bb.lureY) / 210) * 14.5;
      var sideOff = ((bb.lureX - 120) / 120) * 4.2;

      var lureWorld = new THREE.Vector3(sideOff, 0.06, -2.5 - fwdDist);
      if (state.fishPhase === "bb_fly") {
        // Arc through the air on cast!
        var arcH = Math.sin(Math.min(1, bb.flyT) * Math.PI) * 3.8;
        lureWorld.y = 0.06 + arcH;
      } else if (state.fishPhase === "strike") {
        lureWorld.y = -0.05 + Math.sin(this.time * 38) * 0.14;
      } else if (state.fishPhase === "reeling") {
        lureWorld.y = 0.02 + Math.sin(this.time * 22) * 0.12;
      } else {
        lureWorld.y = 0.05 + Math.sin(this.time * 4.5) * 0.04;
      }
      this.boatGroup.localToWorld(lureWorld);

      this.lureGroup.visible = true;
      this.lureGroup.position.copy(lureWorld);

      // Rod tip bend under tension
      var bend = state.fishPhase === "reeling" ? (0.35 + state.tension * 0.48) : (state.fishPhase === "strike" ? 0.45 : 0.12);
      this.rodPivot.rotation.x = -bend;

      // Update curved 3D fishing line from rod tip to lure
      var rodTipWorld = this.rodTipLocal.clone();
      this.rodPivot.localToWorld(rodTipWorld);
      var lineAttr = this.lineGeo.attributes.position;
      var sag = state.fishPhase === "reeling" ? 0.15 : 0.65;
      for (var li = 0; li < 16; li++) {
        var t = li / 15;
        var lx = rodTipWorld.x + (lureWorld.x - rodTipWorld.x) * t;
        var lz = rodTipWorld.z + (lureWorld.z - rodTipWorld.z) * t;
        var ly = rodTipWorld.y + (lureWorld.y - rodTipWorld.y) * t - Math.sin(t * Math.PI) * sag;
        lineAttr.setXYZ(li, lx, Math.max(0.08, ly), lz);
      }
      lineAttr.needsUpdate = true;
      this.lineMesh.visible = true;

      // Position 3D underwater fish silhouettes
      for (var fi = 0; fi < this.fishMeshes.length; fi++) {
        var fm = this.fishMeshes[fi];
        var fData = bb.fish[fi];
        if (!fData) { fm.visible = false; continue; }
        fm.visible = true;
        var fFwd = 4.2 + Math.max(0, (302 - fData.y) / 210) * 14.5;
        var fSide = ((fData.x - 120) / 120) * 4.2;
        var fWorld = new THREE.Vector3(fSide, -0.35, -2.5 - fFwd);
        this.boatGroup.localToWorld(fWorld);
        fm.position.copy(fWorld);
        var sc = (fData.size || 1.0) * 0.95;
        fm.scale.set(sc, sc, sc);
        fm.rotation.y = -bm.angle + Math.sin(this.time * 5 + fi) * 0.35;
      }
    } else {
      this.lureGroup.visible = false;
      this.lineMesh.visible = false;
      for (var fi2 = 0; fi2 < this.fishMeshes.length; fi2++) {
        this.fishMeshes[fi2].visible = false;
      }
      // Subtle casting windup on rod
      this.rodPivot.rotation.x = state.fishPhase === "casting" ? (0.35 + state.castPower * 0.45) : 0.0;
    }

    // 7. Update Ripples & 3D Particles
    for (var ri = 0; ri < this.ripples.length; ri++) {
      var rp = this.ripples[ri];
      if (!rp.active) continue;
      rp.life += dt;
      if (rp.life >= rp.maxLife) {
        rp.active = false;
        rp.mesh.visible = false;
        continue;
      }
      var frac = rp.life / rp.maxLife;
      var scR = 0.3 + frac * rp.maxScale;
      rp.mesh.scale.set(scR, 1, scR);
      rp.mat.opacity = (1 - frac) * 0.55;
    }

    for (var pi = this.particles.length - 1; pi >= 0; pi--) {
      var pt = this.particles[pi];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        this.scene.remove(pt.sprite);
        pt.sprite.material.dispose();
        this.particles.splice(pi, 1);
        continue;
      }
      pt.vy -= pt.gravity * dt;
      pt.sprite.position.x += pt.vx * dt;
      pt.sprite.position.y += pt.vy * dt;
      pt.sprite.position.z += pt.vz * dt;
      pt.sprite.material.opacity = Math.max(0, 1 - pt.life / pt.maxLife);
    }

    // 8. Smooth Damped Camera Transitions + Screen Shake
    var desiredPosLocal = new THREE.Vector3();
    var desiredLookLocal = new THREE.Vector3();

    if (state.fishPhase === "polaroid") {
      // Catch celebration: close framing on Charlotte & bow lantern
      desiredPosLocal.set(2.4, 2.45, -3.6);
      desiredLookLocal.set(0.15, 1.35, -1.25);
    } else if (inFishingView) {
      if (state.fishPhase === "strike" || state.fishPhase === "reeling") {
        // Intense close-up reel tension view looking from bow toward thrashing fish
        desiredPosLocal.set(0.85, 3.8, -0.5);
        desiredLookLocal.set(0, 0.25, -11.5);
      } else {
        // Casting & working lure view overlooking bow & bobber
        desiredPosLocal.set(1.2, 4.6, 2.2);
        desiredLookLocal.set(0, 0.2, -13.0);
      }
    } else if (bm.anchored) {
      // Anchored fishing ready view: slightly closer 3/4 view showcasing Charlotte, lantern & open cove
      desiredPosLocal.set(2.2, 3.6, 5.8);
      desiredLookLocal.set(0.1, 1.15, -3.6);
    } else {
      // 3rd-person cruising chase camera matching concept art framing!
      desiredPosLocal.set(1.95 + bm.turnVel * 0.55, 3.85, 7.2);
      desiredLookLocal.set(0, 1.1, -6.5);
    }

    var desiredPosWorld = desiredPosLocal.clone();
    var desiredLookWorld = desiredLookLocal.clone();
    this.boatGroup.localToWorld(desiredPosWorld);
    this.boatGroup.localToWorld(desiredLookWorld);

    var damp = 1 - Math.exp(-dt * 4.8);
    this.camPos.lerp(desiredPosWorld, damp);
    this.camTarget.lerp(desiredLookWorld, damp);

    // Apply subtle camera screen shake on strikes, hook sets & big catches
    var shakeX = 0, shakeY = 0;
    if (this.shakeMag > 0.002) {
      shakeX = (Math.random() - 0.5) * 2 * this.shakeMag;
      shakeY = (Math.random() - 0.5) * 2 * this.shakeMag;
      this.shakeMag = Math.max(0, this.shakeMag - dt * this.shakeDecay * this.shakeMag - dt * 0.15);
    }

    this.camera.position.set(this.camPos.x + shakeX, Math.max(0.8, this.camPos.y + shakeY), this.camPos.z);
    this.camera.lookAt(this.camTarget);

    // Render via Selective Bloom EffectComposer (or direct fallback)
    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  };

  global.Scene3DEngine = Scene3DEngine;
})(window);
