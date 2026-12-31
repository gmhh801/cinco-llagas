// ==========================================================================
// Escena 3D Contemplativa — Cinco Llagas v0.2.0 (Three.js)
// - Escaneo histórico CC BY 4.0 de The Hunt Museum (palisandro y boj) con Draco offline
// - Pegado automático por raycast a la superficie exacta de la talla 3D
// - Marcadores de llagas ultra-sutiles y claroscuro cálido sin quemar detalles
// - Giroscopio contemplativo opcional (desactivado por defecto)
// - Efecto litúrgico sobrio de sangre en las heridas (y sangre + agua en el Costado)
// ==========================================================================

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export const PROCEDURAL_WOUND_ANCHORS = [
  { id: 'llaga-1', pos: [0.095, -0.76, 0.145], camOffset: [0.46, 0.02, 2.05] },
  { id: 'llaga-2', pos: [-0.095, -0.76, 0.145], camOffset: [-0.46, 0.02, 2.05] },
  { id: 'llaga-3', pos: [1.02, 0.88, 0.135], camOffset: [0.36, 0.02, 2.05] },
  { id: 'llaga-4', pos: [-1.02, 0.88, 0.135], camOffset: [-0.36, 0.02, 2.05] },
  { id: 'llaga-5', pos: [-0.12, 0.44, 0.155], camOffset: [-0.28, -0.02, 1.95] },
];

// Coordenadas (x, y, z) calibradas al milímetro sobre The Hunt Museum Crucifix
export const BUNDLED_CORPUS_WOUND_ANCHORS = [
  { id: 'llaga-1', pos: [-0.006, 0.681, -0.034], camOffset: [0.22, 0.02, 1.06] }, // 1.ª Pie izquierdo (empeine)
  { id: 'llaga-2', pos: [-0.039, 0.693, 0.064], camOffset: [-0.22, 0.02, 1.06] }, // 2.ª Pie derecho (clavo/empeine)
  { id: 'llaga-3', pos: [0.393, 1.703, -0.083], camOffset: [0.12, -0.02, 1.04] }, // 3.ª Mano izquierda (palma/clavo)
  { id: 'llaga-4', pos: [-0.359, 1.671, -0.092], camOffset: [-0.12, -0.02, 1.04] }, // 4.ª Mano derecha (palma/clavo)
  { id: 'llaga-5', pos: [-0.047, 1.339, 0.009], camOffset: [-0.08, -0.02, 1.16] }, // 5.ª Sagrado costado (costilla der.)
];

const CAMERA_PRESETS = {
  intro: { pos: [0.0, 0.78, 6.05], target: [0.0, 0.52, 0.0] },
  cierre: { pos: [0.0, 0.42, 6.35], target: [0.0, 0.56, 0.0] },
  libre: { pos: [0.65, 0.85, 5.25], target: [0.0, 0.66, 0.0] },
};

function createWoodTextures() {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  cCtx.fillStyle = '#1b110d';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#777777';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 360; i++) {
    const x = Math.random() * size;
    const w = 1 + Math.random() * 4.5;
    const shade = Math.floor(14 + Math.random() * 26);
    cCtx.fillStyle = `rgba(${shade + 16}, ${shade + 5}, ${shade}, ${0.22 + Math.random() * 0.35})`;
    cCtx.fillRect(x, 0, w, size);

    const bVal = Math.floor(95 + Math.random() * 70);
    bCtx.fillStyle = `rgba(${bVal}, ${bVal}, ${bVal}, 0.28)`;
    bCtx.fillRect(x, 0, w, size);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

function createGlowTexture(
  innerRgba = 'rgba(255,235,200,1)',
  midRgba = 'rgba(212,120,55,0.42)',
  outerRgba = 'rgba(139,29,29,0)'
) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  grad.addColorStop(0, innerRgba);
  grad.addColorStop(0.26, midRgba);
  grad.addColorStop(1, outerRgba);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPassionistPlaqueTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);

  ctx.save();
  ctx.translate(256, 272);
  ctx.beginPath();
  ctx.moveTo(0, 148);
  ctx.bezierCurveTo(-185, 42, -195, -108, -88, -125);
  ctx.bezierCurveTo(-36, -134, -10, -96, 0, -68);
  ctx.bezierCurveTo(10, -96, 36, -134, 88, -125);
  ctx.bezierCurveTo(195, -108, 185, 42, 0, 148);
  ctx.closePath();
  ctx.fillStyle = '#15100f';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#d49e35';
  ctx.stroke();

  ctx.fillStyle = '#f4e3bd';
  ctx.fillRect(-10, -215, 20, 155);
  ctx.fillRect(-52, -172, 104, 18);

  ctx.fillStyle = '#e8c474';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('JESU XPI', 0, -6);
  ctx.fillText('PASSIO', 0, 36);

  ctx.strokeStyle = '#d49e35';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  [-32, 0, 32].forEach((dx) => {
    ctx.beginPath();
    ctx.moveTo(dx, 66);
    ctx.lineTo(0, 114);
    ctx.stroke();
  });
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class CrucifixScene {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.cb = callbacks;

    this.woundAnchors = PROCEDURAL_WOUND_ANCHORS.map((w) => ({
      id: w.id,
      pos: new THREE.Vector3(...w.pos),
      camOffset: new THREE.Vector3(...w.camOffset),
    }));

    this.activeWoundIndex = -1;
    this.currentPreset = 'intro';
    this.compactFraming = true;
    this.freeExploreMode = false;
    this.appActive = true;
    this.isBreathing = true;
    this.userDragging = false;
    this.calibrationWoundIndex = -1;
    this.hasCustomModel = false;
    this.isBundledCorpus = false;
    this.customModelGroup = null;
    this.proceduralCrossGroup = null;

    // Transición suave de cámara
    this.camFromPos = new THREE.Vector3(...CAMERA_PRESETS.intro.pos);
    this.camToPos = new THREE.Vector3(...CAMERA_PRESETS.intro.pos);
    this.targetFrom = new THREE.Vector3(...CAMERA_PRESETS.intro.target);
    this.targetTo = new THREE.Vector3(...CAMERA_PRESETS.intro.target);
    this.camTransition = 1;
    this.camDuration = 1.6;
    this.camElapsed = 0;

    // Giroscopio contemplativo sin gimbal lock (basado en vector 3D continuo de gravedad)
    this.gyroEnabled = false;
    this.gyroBaseGrav = null;
    this.gyroTargetAz = 0;
    this.gyroTargetEl = 0;
    this.gyroCurrentAz = 0;
    this.gyroCurrentEl = 0;
    this.gyroAnchorSpherical = null;

    // Efecto litúrgico de sangre (y agua en la 5.ª Llaga)
    this.bloodEnabled = false;
    this.bloodPreviewOverride = false;
    this.bloodDroplets = [];

    // Pulsos visuales (al contemplar / completar cuenta)
    this.pulseTimer = [0, 0, 0, 0, 0];

    this._clock = new THREE.Clock();
    this._raycaster = new THREE.Raycaster();
    this._pointer = new THREE.Vector2();
    this._pointerDownPos = { x: 0, y: 0 };
    this._rafId = null;
    this._spherical = new THREE.Spherical();
    this._tempOffset = new THREE.Vector3();

    // Cargador glTF con decodificador Draco 100 % offline
    this.gltfLoader = new GLTFLoader();
    this.dracoLoader = new DRACOLoader();
    this.dracoLoader.setDecoderPath('./draco/');
    this.gltfLoader.setDRACOLoader(this.dracoLoader);

    this._initScene();
    this._buildSanctuary();
    this._buildProceduralCross();
    this._buildWoundMarkers();
    this._buildBloodSystem();
    this._buildIncenseParticles();
    this._bindEvents();
    this._animate();
  }

  _initScene() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0707);
    this.scene.fog = new THREE.FogExp2(0x0a0707, 0.072);

    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.05, 40);
    this.camera.position.set(...CAMERA_PRESETS.intro.pos);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.container.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.25;
    pmrem.dispose();

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 0.72;
    this.controls.maxDistance = 7.6;
    this.controls.minPolarAngle = Math.PI * 0.18;
    this.controls.maxPolarAngle = Math.PI * 0.74;
    this.controls.minAzimuthAngle = -Math.PI * 0.52;
    this.controls.maxAzimuthAngle = Math.PI * 0.52;
    this.controls.target.set(...CAMERA_PRESETS.intro.target);
    this.controls.addEventListener('start', () => {
      this.userDragging = true;
      this.camTransition = 1;
      // Al arrastrar manualmente, liberar ancla del giroscopio para no pelear con el dedo
      this.gyroAnchorSpherical = null;
      this.gyroBaseGrav = null;
      this.gyroCurrentAz = 0;
      this.gyroCurrentEl = 0;
    });
    this.controls.addEventListener('end', () => {
      this.userDragging = false;
      if (this.gyroEnabled) {
        this._captureGyroAnchor();
      }
    });

    // Iluminación de capilla en claroscuro (cálida, modelando el relieve sin quemar reflejos)
    this.hemiLight = new THREE.HemisphereLight(0x6b5140, 0x130b0a, 0.74);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.SpotLight(0xffe4c2, 22, 18, Math.PI * 0.30, 0.74, 1.3);
    this.keyLight.position.set(1.9, 3.8, 3.8);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.bias = -0.0004;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.fillLight = new THREE.DirectionalLight(0xb89378, 0.58);
    this.fillLight.position.set(-2.6, 1.2, 2.2);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.PointLight(0x9e2f24, 7.2, 11, 1.5);
    this.rimLight.position.set(0.0, 1.1, -1.8);
    this.scene.add(this.rimLight);

    // Foco contemplativo moderado sobre la llaga activa (claroscuro sin sobreexposición)
    this.woundSpot = new THREE.SpotLight(0xffd7a6, 0, 6.5, Math.PI * 0.24, 0.92, 1.5);
    this.woundSpot.position.set(0, 1.4, 2.4);
    this.scene.add(this.woundSpot);
    this.scene.add(this.woundSpot.target);
  }

  _buildSanctuary() {
    this.sanctuaryGroup = new THREE.Group();
    this.scene.add(this.sanctuaryGroup);

    const backdropGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture('rgba(155, 40, 30, 0.26)', 'rgba(105, 30, 20, 0.09)', 'rgba(10, 7, 7, 0)'),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    backdropGlow.position.set(0, 0.65, -1.5);
    backdropGlow.scale.set(7.0, 7.8, 1);
    this.sanctuaryGroup.add(backdropGlow);

    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x1a1514,
      roughness: 0.86,
      metalness: 0.12,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xc99635,
      roughness: 0.35,
      metalness: 0.85,
    });

    const baseBottom = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.24, 1.35), stoneMat);
    baseBottom.position.set(0, -1.88, 0);
    baseBottom.receiveShadow = true;
    this.sanctuaryGroup.add(baseBottom);

    this.upperPlinthGroup = new THREE.Group();
    const baseTop = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.22, 0.92), stoneMat);
    baseTop.position.set(0, -1.65, 0);
    baseTop.receiveShadow = true;
    baseTop.castShadow = true;
    this.upperPlinthGroup.add(baseTop);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.024, 0.95), goldMat);
    trim.position.set(0, -1.54, 0);
    this.upperPlinthGroup.add(trim);

    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.46),
      new THREE.MeshStandardMaterial({
        map: createPassionistPlaqueTexture(),
        transparent: true,
        roughness: 0.42,
        metalness: 0.45,
      })
    );
    plaque.position.set(0, -1.66, 0.465);
    this.upperPlinthGroup.add(plaque);
    this.sanctuaryGroup.add(this.upperPlinthGroup);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(9, 48),
      new THREE.MeshStandardMaterial({
        color: 0x0e0a09,
        roughness: 0.84,
        metalness: 0.12,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.0;
    floor.receiveShadow = true;
    this.sanctuaryGroup.add(floor);

    // Vela votiva viva sobre el altar
    this.candleGroup = new THREE.Group();
    this.candleGroup.position.set(0.92, -1.76, 0.44);

    const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.06, 20), goldMat);
    holder.position.y = 0.03;
    this.candleGroup.add(holder);

    const candle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.058, 0.34, 20),
      new THREE.MeshStandardMaterial({
        color: 0xe6d6b5,
        roughness: 0.65,
        emissive: 0x442209,
        emissiveIntensity: 0.32,
      })
    );
    candle.position.y = 0.22;
    candle.castShadow = true;
    this.candleGroup.add(candle);

    this.candleFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.022, 0.095, 12),
      new THREE.MeshBasicMaterial({ color: 0xffe4a0 })
    );
    this.candleFlame.position.y = 0.44;
    this.candleGroup.add(this.candleFlame);

    this.candleGlowSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture('rgba(255,244,214,0.92)', 'rgba(255,158,58,0.4)', 'rgba(255,120,20,0)'),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.candleGlowSprite.position.y = 0.45;
    this.candleGlowSprite.scale.set(0.4, 0.4, 1);
    this.candleGroup.add(this.candleGlowSprite);

    this.candleLight = new THREE.PointLight(0xffa74d, 3.0, 7.2, 1.7);
    this.candleLight.position.set(0.92, -1.26, 0.48);
    this.scene.add(this.candleLight);

    this.sanctuaryGroup.add(this.candleGroup);
  }

  _buildProceduralCross() {
    this.proceduralCrossGroup = new THREE.Group();
    this.scene.add(this.proceduralCrossGroup);

    const { map: woodMap, bumpMap: woodBump } = createWoodTextures();
    const woodMat = new THREE.MeshStandardMaterial({
      map: woodMap,
      bumpMap: woodBump,
      bumpScale: 0.028,
      color: 0x3b2419,
      roughness: 0.72,
      metalness: 0.06,
    });
    const bronzeMat = new THREE.MeshStandardMaterial({
      color: 0xb9862f,
      roughness: 0.36,
      metalness: 0.85,
    });

    const stipes = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.65, 0.20), woodMat);
    stipes.position.set(0, 0.3, 0);
    stipes.castShadow = true;
    stipes.receiveShadow = true;
    this.proceduralCrossGroup.add(stipes);

    const patibulum = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.25, 0.19), woodMat);
    patibulum.position.set(0, 0.88, 0.005);
    patibulum.castShadow = true;
    patibulum.receiveShadow = true;
    this.proceduralCrossGroup.add(patibulum);

    const suppedaneum = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.09, 0.24), woodMat);
    suppedaneum.position.set(0, -0.92, 0.09);
    suppedaneum.rotation.x = 0.14;
    this.proceduralCrossGroup.add(suppedaneum);

    const cap = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 12, 32), bronzeMat);
    cap.position.set(-0.12, 0.44, 0.115);
    this.proceduralCrossGroup.add(cap);
  }

  _buildWoundMarkers() {
    this.woundMeshes = [];
    this.woundHitSpheres = [];

    const crimsonGlowTex = createGlowTexture(
      'rgba(255, 224, 198, 0.78)',
      'rgba(182, 32, 26, 0.36)',
      'rgba(110, 14, 14, 0)'
    );
    const sideGlowTex = createGlowTexture(
      'rgba(255, 240, 218, 0.72)',
      'rgba(204, 132, 68, 0.30)',
      'rgba(140, 28, 22, 0)'
    );

    this.woundAnchors.forEach((anchor, idx) => {
      const group = new THREE.Group();
      group.position.copy(anchor.pos);
      this.scene.add(group);

      // Chispa rubí diminuta y delicada (jamás cubre la talla de la mano, pie o costilla)
      const coreMat = new THREE.MeshBasicMaterial({
        color: idx === 4 ? 0xebbc6a : 0xd4352a,
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
      });
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 12, 12), coreMat);
      group.add(core);

      // Filigrana circular ultra-fina
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xe8c474,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.015, 0.0185, 32), ringMat);
      group.add(ring);

      // Onda expansiva sutil al contemplar / completar cuenta
      const pulseMat = new THREE.MeshBasicMaterial({
        color: 0xf0c975,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const pulseRing = new THREE.Mesh(new THREE.RingGeometry(0.018, 0.024, 36), pulseMat);
      group.add(pulseRing);

      // Un único halo translúcido suave (sin sobreexposición)
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: idx === 4 ? sideGlowTex : crimsonGlowTex,
          transparent: true,
          opacity: 0.22,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      halo.scale.set(0.11, 0.11, 1);
      group.add(halo);

      // Luz local muy medida para acariciar el relieve sin quemarlo
      const pointLight = new THREE.PointLight(idx === 4 ? 0xf7b97c : 0xc93b30, 0.1, 1.1, 2);
      pointLight.position.set(0, 0, 0.09);
      group.add(pointLight);

      // Esfera invisible cómoda para toque táctil en pantalla
      const hitMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 10, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.userData = { woundIndex: idx };
      group.add(hitMesh);
      this.woundHitSpheres.push(hitMesh);

      this.woundMeshes.push({
        group,
        core,
        coreMat,
        ring,
        ringMat,
        pulseRing,
        pulseMat,
        halo,
        pointLight,
      });
    });
  }

  _buildBloodSystem() {
    this.bloodGroup = new THREE.Group();
    this.bloodGroup.visible = false;
    this.scene.add(this.bloodGroup);

    // Geometría de gota fina y alargada sobria (lágrima sutil)
    const dropGeo = new THREE.SphereGeometry(0.0038, 10, 10);
    dropGeo.scale(0.76, 1.58, 0.68);

    const bloodMat = new THREE.MeshPhysicalMaterial({
      color: 0x4e0407,
      emissive: 0x220203,
      emissiveIntensity: 0.55,
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.88,
    });

    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0xdbe9f0,
      emissive: 0x4a5d66,
      emissiveIntensity: 0.35,
      roughness: 0.06,
      metalness: 0.0,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.52,
    });

    // 3 gotas escalonadas por cada una de las 5 llagas (+ 2 gotas de agua en el Costado, Jn 19,34)
    this.bloodDroplets = [];
    for (let wIdx = 0; wIdx < 5; wIdx++) {
      const count = wIdx === 4 ? 5 : 3;
      for (let i = 0; i < count; i++) {
        const isWater = wIdx === 4 && i >= 3;
        const mat = (isWater ? waterMat : bloodMat).clone();
        const mesh = new THREE.Mesh(dropGeo, mat);
        mesh.visible = false;
        this.bloodGroup.add(mesh);

        this.bloodDroplets.push({
          woundIndex: wIdx,
          isWater,
          mesh,
          mat,
          baseOpacity: isWater ? 0.52 : 0.88,
          phase: (i / count) + Math.random() * 0.2,
          cycleDuration: (isWater ? 4.4 : 5.2) + Math.random() * 2.2,
          xJitter: (Math.random() - 0.5) * 0.008 + (isWater ? 0.007 : 0),
          maxFall: (wIdx === 4 ? 0.20 : 0.15) + Math.random() * 0.06,
        });
      }
    }
  }

  _buildIncenseParticles() {
    const count = 80;
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 4.4;
      positions[i * 3 + 1] = -1.8 + Math.random() * 4.8;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 2.8;
      speeds[i] = 0.035 + Math.random() * 0.07;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      map: createGlowTexture('rgba(255,230,180,0.78)', 'rgba(212,158,53,0.22)', 'rgba(0,0,0,0)'),
      size: 0.074,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.incensePoints = new THREE.Points(geo, mat);
    this.incenseSpeeds = speeds;
    this.scene.add(this.incensePoints);
  }

  _bindEvents() {
    this._onResize = () => {
      if (!this.container) return;
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', this._onResize);

    this._onDeviceMotion = (e) => {
      if (!this.gyroEnabled || this.userDragging) return;
      const acc = e.accelerationIncludingGravity;
      if (!acc || typeof acc.x !== 'number' || typeof acc.y !== 'number' || typeof acc.z !== 'number') return;

      const mag = Math.hypot(acc.x, acc.y, acc.z);
      if (mag < 2.0) return; // ignorar lecturas inválidas o caída libre

      const nx = acc.x / mag;
      const ny = acc.y / mag;
      const nz = acc.z / mag;

      if (!this.gyroBaseGrav) {
        this.gyroBaseGrav = { x: nx, y: ny, z: nz };
        return;
      }

      // Vector continuo de inclinación (0 saltos de ±180°, 0 gimbal lock al cruzar los 90° verticales)
      // Relaja muy lentamente la referencia base si el usuario cambia de postura cómoda
      const dx = THREE.MathUtils.clamp(nx - this.gyroBaseGrav.x, -0.55, 0.55);
      const dyRaw = (ny - this.gyroBaseGrav.y) * 0.65 + (nz - this.gyroBaseGrav.z) * 0.55;
      const dy = THREE.MathUtils.clamp(dyRaw, -0.45, 0.45);

      // Amplitud discreta y contemplativa (±9.5° azimut, ±5.5° elevación)
      this.gyroTargetAz = THREE.MathUtils.degToRad(dx * 17.5);
      this.gyroTargetEl = THREE.MathUtils.degToRad(-dy * 12.0);
    };

    this._onVisibilityChange = () => {
      this._syncRenderLoop();
    };
    document.addEventListener('visibilitychange', this._onVisibilityChange);

    const dom = this.renderer.domElement;
    this._onPointerDown = (e) => {
      this._pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    this._onPointerUp = (e) => {
      const dx = e.clientX - this._pointerDownPos.x;
      const dy = e.clientY - this._pointerDownPos.y;
      if (Math.hypot(dx, dy) > 8) return;

      const rect = dom.getBoundingClientRect();
      this._pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this._pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this._raycaster.setFromCamera(this._pointer, this.camera);

      if (this.calibrationWoundIndex >= 0) {
        const targetGroup = this.hasCustomModel ? this.customModelGroup : this.proceduralCrossGroup;
        if (targetGroup) {
          const hits = this._raycaster.intersectObject(targetGroup, true);
          if (hits.length > 0) {
            const hit = hits[0];
            const normal = hit.face?.normal
              ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize()
              : new THREE.Vector3(0, 0, 1);
            const placed = hit.point.clone().addScaledVector(normal, 0.008);
            const wIdx = this.calibrationWoundIndex;
            this.setWoundPosition(wIdx, placed);
            this.triggerWoundPulse(wIdx);
            this.cb.onCalibrationPlaced?.(wIdx, placed.toArray());
            return;
          }
        }
      }

      const woundHits = this._raycaster.intersectObjects(this.woundHitSpheres, false);
      if (woundHits.length > 0) {
        const idx = woundHits[0].object.userData.woundIndex;
        this.triggerWoundPulse(idx);
        this.cb.onWoundTap?.(idx);
      }
    };

    dom.addEventListener('pointerdown', this._onPointerDown);
    dom.addEventListener('pointerup', this._onPointerUp);
  }

  _captureGyroAnchor() {
    this._tempOffset.copy(this.camera.position).sub(this.controls.target);
    this.gyroAnchorSpherical = new THREE.Spherical().setFromVector3(this._tempOffset);
    this.gyroBaseGrav = null;
    this.gyroTargetAz = 0;
    this.gyroTargetEl = 0;
    this.gyroCurrentAz = 0;
    this.gyroCurrentEl = 0;
  }

  async setGyroEnabled(enabled) {
    if (!enabled) {
      this.gyroEnabled = false;
      window.removeEventListener('devicemotion', this._onDeviceMotion);
      this.gyroBaseGrav = null;
      this.gyroAnchorSpherical = null;
      this.gyroTargetAz = 0;
      this.gyroTargetEl = 0;
      this.gyroCurrentAz = 0;
      this.gyroCurrentEl = 0;
      return true;
    }

    if (typeof window.DeviceMotionEvent === 'undefined') {
      return false;
    }

    try {
      if (typeof window.DeviceMotionEvent.requestPermission === 'function') {
        const res = await window.DeviceMotionEvent.requestPermission();
        if (res !== 'granted') return false;
      }
    } catch {
      return false;
    }

    this._captureGyroAnchor();
    this.gyroEnabled = true;
    window.addEventListener('devicemotion', this._onDeviceMotion, { passive: true });
    return true;
  }

  recenterGyro() {
    this._captureGyroAnchor();
  }

  setBloodEffectEnabled(enabled) {
    this.bloodEnabled = Boolean(enabled);
    this._syncBloodVisibility();
  }

  setBloodPreviewOverride(enabled) {
    this.bloodPreviewOverride = Boolean(enabled);
    this._syncBloodVisibility();
  }

  _syncBloodVisibility() {
    if (this.bloodGroup) {
      this.bloodGroup.visible = this.bloodEnabled || this.bloodPreviewOverride;
    }
  }

  _snapAnchorsToSurface(targetRoot) {
    if (!targetRoot) return;
    targetRoot.updateMatrixWorld(true);
    const ray = new THREE.Raycaster();
    const dir = new THREE.Vector3(0, 0, -1);
    const probes = [
      [0, 0],
      [0.012, 0],
      [-0.012, 0],
      [0, 0.012],
      [0, -0.012],
      [0.022, 0.012],
      [-0.022, 0.012],
    ];

    this.woundAnchors.forEach((anchor, idx) => {
      for (const [dx, dy] of probes) {
        const origin = new THREE.Vector3(anchor.pos.x + dx, anchor.pos.y + dy, 2.2);
        ray.set(origin, dir);
        const hits = ray.intersectObject(targetRoot, true);
        if (hits.length > 0) {
          const hit = hits[0];
          const normal = hit.face?.normal
            ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize()
            : new THREE.Vector3(0, 0, 1);
          // Pegar al milímetro sobre la superficie esculpida (+5 mm hacia la normal frontal)
          const snapped = hit.point.clone().addScaledVector(normal, 0.0055);
          this.setWoundPosition(idx, snapped);
          break;
        }
      }
    });
  }

  _applyAnchorSet(anchorDefs) {
    anchorDefs.forEach((def, idx) => {
      if (!this.woundAnchors[idx]) return;
      this.woundAnchors[idx].pos.set(...def.pos);
      this.woundAnchors[idx].camOffset.set(...def.camOffset);
      this.woundMeshes[idx]?.group.position.set(...def.pos);
    });
  }

  setWoundPosition(index, vec3) {
    if (index < 0 || index >= this.woundAnchors.length) return;
    this.woundAnchors[index].pos.copy(vec3);
    this.woundMeshes[index]?.group.position.copy(vec3);
  }

  applyWoundCalibration(pointsMap) {
    if (!pointsMap || !Array.isArray(pointsMap)) return;
    pointsMap.forEach((coords, idx) => {
      if (Array.isArray(coords) && coords.length === 3 && this.woundAnchors[idx]) {
        this.setWoundPosition(idx, new THREE.Vector3(coords[0], coords[1], coords[2]));
      }
    });
  }

  getWoundCalibration() {
    return this.woundAnchors.map((w) => [
      Number(w.pos.x.toFixed(4)),
      Number(w.pos.y.toFixed(4)),
      Number(w.pos.z.toFixed(4)),
    ]);
  }

  setCalibrationMode(woundIndex, { refocus = true } = {}) {
    this.calibrationWoundIndex = woundIndex;
    if (woundIndex >= 0 && woundIndex < this.woundAnchors.length) {
      this.activeWoundIndex = woundIndex;
      if (refocus) {
        this.focusTarget(`llaga-${woundIndex + 1}`, { duration: 0.85 });
      }
    } else if (woundIndex < 0) {
      this.setBloodPreviewOverride(false);
    }
  }

  nudgeWoundXY(woundIndex, dx, dy) {
    const anchor = this.woundAnchors[woundIndex];
    if (!anchor) return null;
    const targetX = anchor.pos.x + dx;
    const targetY = anchor.pos.y + dy;
    const nextPos = new THREE.Vector3(targetX, targetY, anchor.pos.z);

    // Mantener la llaga pegada a la superficie esculpida al desplazar X o Y
    const targetRoot = this.hasCustomModel ? this.customModelGroup : this.proceduralCrossGroup;
    if (targetRoot) {
      targetRoot.updateMatrixWorld(true);
      const ray = new THREE.Raycaster(
        new THREE.Vector3(targetX, targetY, 2.2),
        new THREE.Vector3(0, 0, -1)
      );
      const hits = ray.intersectObject(targetRoot, true);
      if (hits.length > 0) {
        const hit = hits[0];
        const normal = hit.face?.normal
          ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize()
          : new THREE.Vector3(0, 0, 1);
        const zOffset = Math.max(0.0045, normal.z * 0.0055);
        nextPos.set(targetX, targetY, hit.point.z + zOffset);
      }
    }

    this.setWoundPosition(woundIndex, nextPos);
    return nextPos.toArray();
  }

  resetWoundToDefault(woundIndex) {
    const defs = this.isBundledCorpus ? BUNDLED_CORPUS_WOUND_ANCHORS : PROCEDURAL_WOUND_ANCHORS;
    const def = defs[woundIndex];
    if (!def || !this.woundAnchors[woundIndex]) return null;
    this.setWoundPosition(woundIndex, new THREE.Vector3(...def.pos));
    if (!this.isBundledCorpus) {
      const targetRoot = this.hasCustomModel ? this.customModelGroup : this.proceduralCrossGroup;
      if (targetRoot) {
        this.nudgeWoundXY(woundIndex, 0, 0);
      }
    }
    return this.woundAnchors[woundIndex].pos.toArray();
  }

  setCompactFraming(isCompact) {
    const next = Boolean(isCompact);
    if (this.compactFraming === next) return;
    this.compactFraming = next;
    this.focusTarget(this.currentPreset || 'intro', { duration: 0.9 });
  }

  setFreeExploreMode(enabled) {
    const next = Boolean(enabled);
    this.freeExploreMode = next;
    if (this.controls) {
      if (next) {
        this.controls.enablePan = true;
        this.controls.minAzimuthAngle = -Infinity;
        this.controls.maxAzimuthAngle = Infinity;
        this.controls.minPolarAngle = Math.PI * 0.12;
        this.controls.maxPolarAngle = Math.PI * 0.85;
      } else {
        this.controls.enablePan = false;
        this.controls.minAzimuthAngle = -Math.PI * 0.52;
        this.controls.maxAzimuthAngle = Math.PI * 0.52;
        this.controls.minPolarAngle = Math.PI * 0.18;
        this.controls.maxPolarAngle = Math.PI * 0.74;
      }
      this.controls.update();
    }
  }

  focusTarget(targetKey, { duration = 1.65 } = {}) {
    this.currentPreset = targetKey;
    this.camFromPos.copy(this.camera.position);
    this.targetFrom.copy(this.controls.target);
    this.gyroAnchorSpherical = null;
    this.gyroBaseGrav = null;
    this.gyroCurrentAz = 0;
    this.gyroCurrentEl = 0;

    const isPortrait = this.camera.aspect < 0.78;
    // En Nivel Esencial (sin tarjeta inferior de texto), centrar el Crucificado y cada llaga al medio
    const verticalLift = this.compactFraming ? 0.0 : (isPortrait ? -0.15 : -0.04);

    if (targetKey.startsWith('llaga-')) {
      const idx = parseInt(targetKey.split('-')[1], 10) - 1;
      const anchor = this.woundAnchors[idx];
      if (anchor) {
        this.activeWoundIndex = idx;
        this.targetTo.set(anchor.pos.x, anchor.pos.y + verticalLift, anchor.pos.z);
        const aspectFactor = isPortrait ? 1.12 : 0.95;
        const offset = anchor.camOffset.clone().multiplyScalar(aspectFactor);
        this.camToPos.copy(anchor.pos).add(offset);
        this.camToPos.y += verticalLift * 0.52;
      }
    } else {
      this.activeWoundIndex = -1;
      const preset = CAMERA_PRESETS[targetKey] || CAMERA_PRESETS.intro;
      const aspectFactor = isPortrait ? (this.compactFraming ? 1.06 : 1.18) : 1.0;
      const liftOverview = this.compactFraming ? 0.02 : (isPortrait ? -0.26 : 0.0);
      this.camToPos.set(preset.pos[0], preset.pos[1] + liftOverview * 0.4, preset.pos[2] * aspectFactor);
      this.targetTo.set(preset.target[0], preset.target[1] + liftOverview, preset.target[2]);
    }

    this.camDuration = Math.max(0.3, duration);
    this.camElapsed = 0;
    this.camTransition = 0;
  }

  triggerWoundPulse(woundIndex) {
    if (woundIndex < 0 || woundIndex >= this.pulseTimer.length) return;
    this.pulseTimer[woundIndex] = 1.0;
  }

  setAppActive(isActive) {
    this.appActive = Boolean(isActive);
    this._syncRenderLoop();
  }

  _syncRenderLoop() {
    const shouldRender = this.appActive && !document.hidden;
    if (!shouldRender) {
      if (this._rafId) {
        cancelAnimationFrame(this._rafId);
        this._rafId = null;
      }
    } else if (!this._rafId) {
      this._clock.getDelta();
      this._animate();
    }
  }

  setBreathing(enabled) {
    this.isBreathing = Boolean(enabled);
  }

  async loadCustomGlbArrayBuffer(arrayBuffer, savedCalibration = null) {
    return new Promise((resolve, reject) => {
      this.gltfLoader.parse(
        arrayBuffer,
        '',
        (gltf) => {
          this._mountModel(gltf.scene, { isBundled: false, savedCalibration });
          resolve(true);
        },
        (err) => reject(err)
      );
    });
  }

  async tryLoadBundledGlb(url = './modelos/crucifijo.glb', savedCalibration = null) {
    try {
      const gltf = await this.gltfLoader.loadAsync(url);
      this._mountModel(gltf.scene, { isBundled: true, savedCalibration });
      return true;
    } catch (err) {
      console.warn('No se pudo cargar modelo empaquetado:', err);
      return false;
    }
  }

  _normalizeSculptureMaterials(root) {
    root.traverse((child) => {
      if (!child.isMesh) return;
      child.castShadow = true;
      child.receiveShadow = true;
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((mat) => {
        if (!mat) return;
        if (typeof mat.ior === 'number' && mat.ior > 2.2) {
          mat.ior = 1.45;
        }
        if (typeof mat.specularIntensity === 'number') {
          mat.specularIntensity = Math.min(mat.specularIntensity, 0.25);
        }
        if (typeof mat.roughness === 'number') {
          mat.roughness = Math.max(mat.roughness, 0.66);
        }
        if (typeof mat.metalness === 'number') {
          mat.metalness = Math.min(mat.metalness, 0.12);
        }
        mat.needsUpdate = true;
      });
    });
  }

  _mountModel(modelRoot, { isBundled = false, savedCalibration = null } = {}) {
    if (this.customModelGroup) {
      this.scene.remove(this.customModelGroup);
      this.customModelGroup = null;
    }

    modelRoot.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(modelRoot);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const targetHeight = isBundled ? 4.25 : 3.85;
    const baseRestY = isBundled ? -1.76 : -1.53;
    const scale = targetHeight / Math.max(size.y, 0.001);

    const wrapper = new THREE.Group();
    modelRoot.scale.setScalar(scale);
    modelRoot.position.set(
      -center.x * scale,
      -box.min.y * scale + baseRestY,
      -center.z * scale
    );

    this._normalizeSculptureMaterials(modelRoot);
    wrapper.add(modelRoot);
    this.customModelGroup = wrapper;
    this.scene.add(wrapper);

    if (this.proceduralCrossGroup) {
      this.proceduralCrossGroup.visible = false;
    }
    if (this.upperPlinthGroup) {
      this.upperPlinthGroup.visible = !isBundled;
    }
    this.hasCustomModel = true;
    this.isBundledCorpus = isBundled;

    if (isBundled) {
      this._applyAnchorSet(BUNDLED_CORPUS_WOUND_ANCHORS);
    } else {
      this._applyAnchorSet(PROCEDURAL_WOUND_ANCHORS);
    }

    if (savedCalibration) {
      this.applyWoundCalibration(savedCalibration);
    } else if (!isBundled) {
      // Pegar automáticamente las 5 llagas sobre la superficie real de un modelo personalizado
      this._snapAnchorsToSurface(wrapper);
    }

    this.renderer.shadowMap.needsUpdate = true;
    this.focusTarget(this.currentPreset || 'intro', { duration: 1.0 });
    this.cb.onModelReady?.();
  }

  async restoreDefaultCross() {
    this.isBundledCorpus = false;
    const loaded = await this.tryLoadBundledGlb('./modelos/crucifijo.glb', null);
    if (!loaded) {
      if (this.customModelGroup) {
        this.scene.remove(this.customModelGroup);
        this.customModelGroup = null;
      }
      this.hasCustomModel = false;
      if (this.proceduralCrossGroup) {
        this.proceduralCrossGroup.visible = true;
      }
      if (this.upperPlinthGroup) {
        this.upperPlinthGroup.visible = true;
      }
      this._applyAnchorSet(PROCEDURAL_WOUND_ANCHORS);
      this.focusTarget('intro', { duration: 1.0 });
    }
  }

  _updateBloodDroplets(dt) {
    if (!this.bloodEnabled && !this.bloodPreviewOverride) return;
    for (const d of this.bloodDroplets) {
      if (this.calibrationWoundIndex >= 0 && d.woundIndex !== this.calibrationWoundIndex) {
        d.mesh.visible = false;
        continue;
      }
      d.phase += dt / d.cycleDuration;
      if (d.phase >= 1) d.phase -= 1;

      const anchor = this.woundAnchors[d.woundIndex];
      if (!anchor) continue;

      const p = d.phase;
      d.mesh.visible = true;

      if (p < 0.30) {
        // Brota lentamente desde la herida sobre la superficie
        const u = p / 0.30;
        const s = 0.2 + u * 0.85;
        d.mesh.position.set(anchor.pos.x + d.xJitter, anchor.pos.y, anchor.pos.z + 0.002);
        d.mesh.scale.set(s, s * (0.85 + u * 0.25), s);
        d.mat.opacity = u * d.baseOpacity;
      } else if (p < 0.86) {
        // Desciende suavemente con gravedad contemplativa
        const u = (p - 0.30) / 0.56;
        const fall = u * u * d.maxFall;
        d.mesh.position.set(
          anchor.pos.x + d.xJitter,
          anchor.pos.y - fall,
          anchor.pos.z + 0.002 + Math.sin(u * Math.PI) * 0.002
        );
        const stretch = 1 + u * 0.45;
        d.mesh.scale.set(0.95 - u * 0.18, stretch, 0.9);
        d.mat.opacity = d.baseOpacity * (1 - u * 0.22);
      } else {
        // Se desvanece con sobriedad
        const u = (p - 0.86) / 0.14;
        const fall = d.maxFall + u * 0.03;
        d.mesh.position.set(anchor.pos.x + d.xJitter, anchor.pos.y - fall, anchor.pos.z + 0.002);
        d.mat.opacity = d.baseOpacity * 0.78 * (1 - u);
      }
    }
  }

  _animate() {
    this._rafId = requestAnimationFrame(() => this._animate());

    const dt = Math.min(this._clock.getDelta(), 0.05);
    const t = this._clock.elapsedTime;

    // 1. Transición suave de cámara cinematográfica
    if (this.camTransition < 1 && !this.userDragging) {
      this.camElapsed += dt;
      const u = Math.min(1, this.camElapsed / this.camDuration);
      const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      this.camera.position.lerpVectors(this.camFromPos, this.camToPos, ease);
      this.controls.target.lerpVectors(this.targetFrom, this.targetTo, ease);
      this.camTransition = u;
      if (u >= 1 && this.gyroEnabled) {
        this._captureGyroAnchor();
      }
    } else if (!this.userDragging && this.calibrationWoundIndex < 0) {
      if (this.gyroEnabled) {
        if (!this.gyroAnchorSpherical) {
          this._captureGyroAnchor();
        }
        // Suavizado con tope estricto de velocidad angular (nunca gira bruscamente)
        const maxStep = 0.28 * dt;
        const desiredAz = THREE.MathUtils.lerp(this.gyroCurrentAz, this.gyroTargetAz, Math.min(1, dt * 3.2));
        const desiredEl = THREE.MathUtils.lerp(this.gyroCurrentEl, this.gyroTargetEl, Math.min(1, dt * 3.2));
        this.gyroCurrentAz += THREE.MathUtils.clamp(desiredAz - this.gyroCurrentAz, -maxStep, maxStep);
        this.gyroCurrentEl += THREE.MathUtils.clamp(desiredEl - this.gyroCurrentEl, -maxStep, maxStep);

        this._spherical.copy(this.gyroAnchorSpherical);
        this._spherical.radius = this.camera.position.distanceTo(this.controls.target);
        if (this.freeExploreMode) {
          this._spherical.theta = this.gyroAnchorSpherical.theta + this.gyroCurrentAz;
          this._spherical.phi = THREE.MathUtils.clamp(
            this.gyroAnchorSpherical.phi + this.gyroCurrentEl,
            Math.PI * 0.14,
            Math.PI * 0.82
          );
        } else {
          this._spherical.theta = THREE.MathUtils.clamp(
            this.gyroAnchorSpherical.theta + this.gyroCurrentAz,
            -Math.PI * 0.48,
            Math.PI * 0.48
          );
          this._spherical.phi = THREE.MathUtils.clamp(
            this.gyroAnchorSpherical.phi + this.gyroCurrentEl,
            Math.PI * 0.20,
            Math.PI * 0.72
          );
        }
        this._tempOffset.setFromSpherical(this._spherical);
        this.camera.position.copy(this.controls.target).add(this._tempOffset);
      } else if (this.isBreathing) {
        this.camera.position.x += Math.sin(t * 0.24) * 0.00038;
        this.camera.position.y += Math.cos(t * 0.19) * 0.00024;
      }
    }

    // 2. Parpadeo orgánico de vela votiva
    const flicker =
      Math.sin(t * 6.8) * 0.12 +
      Math.sin(t * 13.4 + 1.2) * 0.06 +
      Math.cos(t * 3.1) * 0.07;
    if (this.candleLight) {
      this.candleLight.intensity = 3.0 + flicker * 0.9;
    }
    if (this.candleFlame) {
      this.candleFlame.scale.set(1 + flicker * 0.08, 1 + flicker * 0.15, 1 + flicker * 0.08);
    }

    // 3. Foco contemplativo moderado (sin quemar la madera clara)
    const hasActiveWound = this.activeWoundIndex >= 0 && this.woundAnchors[this.activeWoundIndex];
    if (hasActiveWound) {
      const targetPos = this.woundAnchors[this.activeWoundIndex].pos;
      this.woundSpot.target.position.lerp(targetPos, Math.min(1, dt * 4));
      this.woundSpot.position.lerp(
        new THREE.Vector3(targetPos.x * 0.55 + 0.35, targetPos.y + 0.45, targetPos.z + 2.0),
        Math.min(1, dt * 3)
      );
      this.woundSpot.intensity = THREE.MathUtils.lerp(this.woundSpot.intensity, 7.2, dt * 2.4);
      this.keyLight.intensity = THREE.MathUtils.lerp(this.keyLight.intensity, 15.5, dt * 2.0);
    } else {
      this.woundSpot.intensity = THREE.MathUtils.lerp(this.woundSpot.intensity, 0, dt * 2.2);
      this.keyLight.intensity = THREE.MathUtils.lerp(this.keyLight.intensity, 22, dt * 2.0);
    }

    // 4. Animación ultra-sutil de las 5 Llagas (oculta las inactivas en plano detalle)
    this.woundMeshes.forEach((wm, idx) => {
      const isActive = idx === this.activeWoundIndex;
      const isCalibrating = idx === this.calibrationWoundIndex;
      const isOverview = this.activeWoundIndex < 0;
      const breathe = 0.5 + 0.5 * Math.sin(t * (isActive ? 1.9 : 1.0) + idx * 1.1);

      wm.ring.lookAt(this.camera.position);
      wm.pulseRing.lookAt(this.camera.position);

      const coreOpacity = isCalibrating
        ? 0.9
        : isActive
          ? 0.55 + breathe * 0.15
          : isOverview
            ? 0.32
            : 0.02;
      wm.coreMat.opacity = THREE.MathUtils.lerp(wm.coreMat.opacity, coreOpacity, dt * 4.5);

      const ringOpacity = isCalibrating
        ? 0.85
        : isActive
          ? 0.34 + breathe * 0.12
          : isOverview
            ? 0.22
            : 0.0;
      wm.ringMat.opacity = THREE.MathUtils.lerp(wm.ringMat.opacity, ringOpacity, dt * 4.5);

      const haloSize = isActive ? 0.13 + breathe * 0.03 : isOverview ? 0.10 : 0.04;
      wm.halo.scale.lerp(new THREE.Vector3(haloSize, haloSize, 1), dt * 4);
      const haloOpacity = isActive ? 0.32 + breathe * 0.08 : isOverview ? 0.22 : 0.0;
      wm.halo.material.opacity = THREE.MathUtils.lerp(wm.halo.material.opacity, haloOpacity, dt * 4.5);

      wm.pointLight.intensity = THREE.MathUtils.lerp(
        wm.pointLight.intensity,
        isActive ? 0.42 + breathe * 0.16 : isOverview ? 0.08 : 0.0,
        dt * 3.5
      );

      if (this.pulseTimer[idx] > 0) {
        this.pulseTimer[idx] = Math.max(0, this.pulseTimer[idx] - dt * 0.85);
        const progress = 1 - this.pulseTimer[idx];
        const s = 1 + progress * 3.8;
        wm.pulseRing.scale.set(s, s, 1);
        wm.pulseMat.opacity = (1 - progress) * 0.65;
      } else {
        wm.pulseMat.opacity = 0;
      }
    });

    // 5. Gotas de sangre (y agua en el Costado) cuando el efecto litúrgico está activo
    this._updateBloodDroplets(dt);

    // 6. Partículas lentísimas de incienso
    if (this.incensePoints) {
      const posAttr = this.incensePoints.geometry.getAttribute('position');
      for (let i = 0; i < this.incenseSpeeds.length; i++) {
        let y = posAttr.getY(i) + this.incenseSpeeds[i] * dt;
        const x = posAttr.getX(i) + Math.sin(t * 0.35 + i) * 0.0006;
        if (y > 3.0) y = -1.8;
        posAttr.setXY(i, x, y);
      }
      posAttr.needsUpdate = true;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    cancelAnimationFrame(this._rafId);
    window.removeEventListener('resize', this._onResize);
    document.removeEventListener('visibilitychange', this._onVisibilityChange);
    window.removeEventListener('devicemotion', this._onDeviceMotion);
    this.renderer.domElement.removeEventListener('pointerdown', this._onPointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this._onPointerUp);
    this.controls.dispose();
    this.dracoLoader.dispose();
    this.envRT?.dispose();
    this.renderer.dispose();
  }
}
