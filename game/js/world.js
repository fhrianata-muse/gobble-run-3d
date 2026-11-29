// world.js — the scrolling world: golden-hour light, the track and its
// three stage skins (farmyard dirt, porch planks, kitchen tiles), pooled
// side scenery per stage, and the Freedom Gate that ends the escape.
// The turkey stays near z = 0 and the world streams past him, so scenery
// and ground textures scroll and recycle instead of drifting numerically.

export const STAGES = [
  { name: 'THE FARMYARD', until: 650 },
  { name: 'THE PORCH', until: 1300 },
  { name: 'THE KITCHEN', until: 2000 },
];
export const ESCAPE_DISTANCE = 2000;

function mat(color, roughness = 0.9) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.0 });
}

// Canvas ground skins, one per stage: a wide strip with the running track
// in the middle and the stage's ground on both sides.
function groundTexture(stageIndex) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  if (stageIndex === 0) {
    g.fillStyle = '#77813f'; g.fillRect(0, 0, 512, 512); // sage grass
    g.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 900; i++) g.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
    g.fillStyle = '#bd8a48'; g.fillRect(156, 0, 200, 512); // dirt track
    g.fillStyle = 'rgba(110,72,32,0.5)';
    g.fillRect(196, 0, 14, 512); g.fillRect(302, 0, 14, 512); // wheel ruts
    g.fillStyle = 'rgba(255,240,200,0.16)';
    for (let i = 0; i < 260; i++) g.fillRect(160 + Math.random() * 192, Math.random() * 512, 4, 2);
  } else if (stageIndex === 1) {
    g.fillStyle = '#9a6a3c'; g.fillRect(0, 0, 512, 512); // porch boards
    g.fillStyle = 'rgba(60,32,12,0.55)';
    for (let x = 0; x <= 512; x += 64) g.fillRect(x, 0, 4, 512);
    g.fillStyle = 'rgba(255,220,160,0.10)';
    for (let i = 0; i < 300; i++) g.fillRect(Math.random() * 512, Math.random() * 512, 10, 2);
    g.fillStyle = '#7c4a21'; g.fillRect(156, 0, 200, 512);
    g.fillStyle = 'rgba(255,240,200,0.13)';
    for (let i = 0; i < 200; i++) g.fillRect(160 + Math.random() * 192, Math.random() * 512, 4, 2);
  } else {
    g.fillStyle = '#e8d9b8'; g.fillRect(0, 0, 512, 512); // cream tiles
    g.fillStyle = '#d8c298';
    for (let y = 0; y < 512; y += 64) for (let x = 0; x < 512; x += 64)
      if ((x + y) / 64 % 2 === 0) g.fillRect(x, y, 64, 64);
    g.strokeStyle = 'rgba(120,84,40,0.5)'; g.lineWidth = 3;
    for (let i = 0; i <= 512; i += 64) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke();
    }
    g.fillStyle = '#a8443a'; g.fillRect(176, 0, 160, 512); // cranberry runner rug
    g.fillStyle = 'rgba(255,220,150,0.25)'; g.fillRect(186, 0, 6, 512); g.fillRect(320, 0, 6, 512);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 10);
  tex.anisotropy = 4;
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

// --- shared geometry/material caches so recycling scenery stays cheap ---
const GEO = {
  post: new THREE.CylinderGeometry(0.07, 0.09, 1.1, 8),
  rail: new THREE.BoxGeometry(0.08, 0.12, 2.6),
  trunk: new THREE.CylinderGeometry(0.14, 0.22, 1.6, 8),
  crown: new THREE.SphereGeometry(1.05, 18, 14),
  pumpkin: new THREE.SphereGeometry(0.42, 16, 12),
  wheat: new THREE.ConeGeometry(0.30, 1.15, 10),
  barrel: new THREE.CylinderGeometry(0.34, 0.34, 0.85, 14),
  crate: new THREE.BoxGeometry(0.72, 0.72, 0.72),
  counter: new THREE.BoxGeometry(2.6, 1.05, 0.9),
  jar: new THREE.CylinderGeometry(0.11, 0.11, 0.3, 10),
  pan: new THREE.CylinderGeometry(0.26, 0.22, 0.07, 16),
};
const MAT = {
  wood: mat(0x8a5a2b), woodDark: mat(0x6b4423), leaf: mat(0x77803f), leafDry: mat(0xb3812e),
  pumpkin: mat(0xe07b24, 0.7), wheat: mat(0xd9a441, 0.95), barrel: mat(0x7c4a21),
  cream: mat(0xf3e2bb), cranberry: mat(0xb3312c), steel: mat(0xb9c2cc, 0.4),
};

function groupOf(...meshes) {
  const grp = new THREE.Group();
  for (const m of meshes) { m.castShadow = true; grp.add(m); }
  return grp;
}
function mesh(geo, material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  return m;
}

const FARM_PROPS = [
  () => groupOf( // fence run
    mesh(GEO.post, MAT.wood, 0, 0.55, -1.2), mesh(GEO.post, MAT.wood, 0, 0.55, 1.2),
    mesh(GEO.rail, MAT.wood, 0, 0.82, 0), mesh(GEO.rail, MAT.wood, 0, 0.42, 0)),
  () => groupOf( // pumpkin patch
    mesh(GEO.pumpkin, MAT.pumpkin, 0, 0.30, 0, 1, 0.72, 1),
    mesh(GEO.pumpkin, MAT.pumpkin, 0.55, 0.22, 0.3, 0.7, 0.5, 0.7),
    mesh(GEO.pumpkin, MAT.pumpkin, -0.5, 0.2, -0.25, 0.6, 0.45, 0.6)),
  () => groupOf( // wheat sheaves
    mesh(GEO.wheat, MAT.wheat, 0, 0.57, 0), mesh(GEO.wheat, MAT.wheat, 0.4, 0.5, 0.2, 0.8, 0.9, 0.8)),
  () => { // round autumn tree, big enough to read at speed
    const tree = groupOf(
      mesh(GEO.trunk, MAT.woodDark, 0, 0.8, 0),
      mesh(GEO.crown, MAT.leafDry, 0, 2.2, 0), mesh(GEO.crown, MAT.pumpkin, 0.7, 1.8, 0.3, 0.7, 0.7, 0.7),
      mesh(GEO.crown, MAT.leaf, -0.65, 1.9, -0.2, 0.65, 0.65, 0.65));
    tree.scale.setScalar(1.35);
    return tree;
  },
];
const PORCH_PROPS = [
  () => groupOf( // barrel pair
    mesh(GEO.barrel, MAT.barrel, 0, 0.43, 0), mesh(GEO.barrel, MAT.barrel, 0.1, 1.28, 0, 0.92, 1, 0.92)),
  () => groupOf( // crates
    mesh(GEO.crate, MAT.wood, 0, 0.36, 0), mesh(GEO.crate, MAT.woodDark, 0.2, 1.08, 0.1, 0.85, 0.85, 0.85)),
  () => groupOf( // porch post with hanging pumpkin lantern
    mesh(GEO.post, MAT.woodDark, 0, 1.5, 0, 1.6, 2.7, 1.6),
    mesh(GEO.pumpkin, MAT.pumpkin, 0, 2.6, 0, 0.55, 0.45, 0.55)),
  () => groupOf( // wheat + pumpkin still life
    mesh(GEO.wheat, MAT.wheat, -0.3, 0.57, 0), mesh(GEO.pumpkin, MAT.pumpkin, 0.35, 0.3, 0.1, 1, 0.72, 1)),
];
const KITCHEN_PROPS = [
  () => groupOf( // counter run with jars
    mesh(GEO.counter, MAT.cream, 0, 0.53, 0),
    mesh(GEO.jar, MAT.cranberry, -0.8, 1.2, 0), mesh(GEO.jar, MAT.wheat, -0.4, 1.2, 0.1),
    mesh(GEO.jar, MAT.leaf, 0.1, 1.2, -0.05), mesh(GEO.jar, MAT.pumpkin, 0.7, 1.2, 0.05)),
  () => groupOf( // hanging pans
    mesh(GEO.rail, MAT.steel, 0, 2.9, 0, 1, 1, 0.5),
    mesh(GEO.pan, MAT.steel, -0.5, 2.45, 0), mesh(GEO.pan, MAT.cranberry, 0.3, 2.4, 0.1),
    mesh(GEO.pan, MAT.steel, 0.8, 2.5, -0.05, 0.8, 1, 0.8)),
  () => groupOf( // cranberry cabinet
    mesh(GEO.counter, MAT.cranberry, 0, 0.53, 0, 1, 1.25, 1),
    mesh(GEO.crate, MAT.cream, 0, 1.55, 0, 1.8, 0.5, 0.9)),
];
const PROP_SETS = [FARM_PROPS, PORCH_PROPS, KITCHEN_PROPS];

export class World {
  constructor(scene) {
    this.scene = scene;
    scene.background = new THREE.Color(0xf7b267);
    scene.fog = new THREE.Fog(0xf2a65e, 42, 150);

    const hemi = new THREE.HemisphereLight(0xffd9a0, 0x7d5a34, 0.7);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffb36b, 1.5);
    sun.position.set(-7, 13, -5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -16; sun.shadow.camera.right = 16;
    sun.shadow.camera.top = 16; sun.shadow.camera.bottom = -16;
    sun.shadow.camera.far = 45;
    sun.shadow.bias = -0.0004;
    scene.add(sun);
    this.sun = sun;

    // Low sun disc and a few lazy clouds, far ahead.
    const sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.glowTexture('#fff2c0'), transparent: true, depthWrite: false,
    }));
    sunDisc.scale.set(26, 26, 1);
    sunDisc.position.set(-16, 13, -105);
    scene.add(sunDisc);
    this.sunDisc = sunDisc;
    this.clouds = [];
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xfff6da });
    for (let i = 0; i < 6; i++) {
      const cloud = groupOf(
        mesh(GEO.crown, cloudMat, 0, 0, 0, 1.6, 0.5, 1),
        mesh(GEO.crown, cloudMat, 1.4, -0.15, 0.2, 1.1, 0.4, 0.8));
      cloud.position.set(-24 + i * 9, 10.5 + (i % 3) * 2.2, -60 - i * 12);
      cloud.scale.setScalar(1.7);
      cloud.traverse((m) => { m.castShadow = false; });
      scene.add(cloud);
      this.clouds.push(cloud);
    }

    // Distant backdrop so the horizon has a story: a red barn, silo and
    // rolling hills, hazed by the fog. Hidden indoors (kitchen stage).
    this.backdrop = new THREE.Group();
    const barn = groupOf(
      mesh(new THREE.BoxGeometry(9, 5, 6), mat(0xa33327), 0, 2.5, 0),
      mesh(new THREE.CylinderGeometry(0.1, 3.6, 3.4, 3, 1), mat(0x6b4423), 0, 6.4, 0));
    barn.position.set(-15, 0, -96);
    barn.rotation.y = 0.5;
    const silo = mesh(new THREE.CylinderGeometry(1.4, 1.4, 8, 14), mat(0xb9c2cc, 0.5), -8.5, 4, -94);
    const hillMat = mat(0x8a7a3a, 1);
    const hill1 = mesh(GEO.crown, hillMat, 14, -1.5, -102, 16, 4.5, 6);
    const hill2 = mesh(GEO.crown, mat(0x77803f, 1), -2, -2, -108, 20, 5.5, 7);
    this.backdrop.add(barn, silo, hill1, hill2);
    this.backdrop.traverse((m) => { m.castShadow = false; });
    scene.add(this.backdrop);

    // Ground: one wide plane whose stage texture scrolls with distance.
    this.groundMats = STAGES.map((_, i) => new THREE.MeshStandardMaterial({
      map: groundTexture(i), roughness: 0.95, metalness: 0,
    }));
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(34, 240), this.groundMats[0]);
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.position.z = -100;
    this.ground.receiveShadow = true;
    scene.add(this.ground);
    this.stageIndex = 0;

    // Scenery slots streaming down both sides of the track.
    this.slots = [];
    for (let i = 0; i < 30; i++) {
      const slot = new THREE.Group();
      const side = i % 2 === 0 ? -1 : 1;
      slot.position.set(side * (5.2 + (i * 1.37) % 4.5), 0, -Math.floor(i / 2) * 11 - 4);
      slot.userData.side = side;
      this.fillSlot(slot, 0);
      scene.add(slot);
      this.slots.push(slot);
    }

    // Kitchen walls: cream segments with a cranberry wainscot stripe,
    // scrolling like the rest of the world so the room feels enclosed.
    this.walls = new THREE.Group();
    this.wallSegments = [];
    for (let i = 0; i < 8; i++) {
      for (const side of [-1, 1]) {
        const seg = groupOf(
          mesh(new THREE.BoxGeometry(0.4, 4.4, 30), mat(0xe9dcbc, 0.95), 0, 2.2, 0),
          mesh(new THREE.BoxGeometry(0.44, 1.05, 30), mat(0xb3312c, 0.9), 0, 0.52, 0));
        seg.position.set(side * 7.9, 0, -i * 30 + 15);
        seg.traverse((m) => { m.castShadow = false; m.receiveShadow = true; });
        this.walls.add(seg);
        this.wallSegments.push(seg);
      }
    }
    this.walls.visible = false;
    scene.add(this.walls);

    this.gate = this.buildFreedomGate();
    this.gate.visible = false;
    scene.add(this.gate);
  }

  glowTexture(color) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    grad.addColorStop(0, color);
    grad.addColorStop(0.35, 'rgba(255, 205, 120, 0.85)');
    grad.addColorStop(1, 'rgba(255, 180, 90, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  fillSlot(slot, stageIndex) {
    while (slot.children.length) slot.remove(slot.children[0]);
    const set = PROP_SETS[stageIndex];
    const prop = set[Math.floor(Math.random() * set.length)]();
    if (slot.userData.side > 0) prop.rotation.y = Math.PI;
    slot.add(prop);
  }

  // Swap the ground skin and mood when the run crosses into a new stage.
  setStage(stageIndex) {
    if (stageIndex === this.stageIndex) return;
    this.stageIndex = stageIndex;
    this.ground.material = this.groundMats[stageIndex];
    const moods = [
      { bg: 0xf7b267, fog: 0xf2a65e, sun: 1.5, fogNear: 42, fogFar: 150 },
      { bg: 0xf0a35e, fog: 0xe89a52, sun: 1.4, fogNear: 38, fogFar: 140 },
      { bg: 0xe6d2a8, fog: 0xdcc7a0, sun: 1.15, fogNear: 20, fogFar: 85 },
    ];
    const mood = moods[stageIndex];
    this.scene.background = new THREE.Color(mood.bg);
    this.scene.fog.color = new THREE.Color(mood.fog);
    this.scene.fog.near = mood.fogNear;
    this.scene.fog.far = mood.fogFar;
    this.sun.intensity = mood.sun;
    const outdoors = stageIndex < 2;
    this.sunDisc.visible = outdoors;
    this.backdrop.visible = outdoors;
    for (const cloud of this.clouds) cloud.visible = outdoors;
    this.walls.visible = !outdoors;
    for (const slot of this.slots) this.fillSlot(slot, stageIndex);
  }

  buildFreedomGate() {
    const gate = new THREE.Group();
    const post = (x) => mesh(new THREE.CylinderGeometry(0.16, 0.2, 3.4, 10), MAT.woodDark, x, 1.7, 0);
    const beam = mesh(new THREE.BoxGeometry(6.4, 0.34, 0.3), MAT.woodDark, 0, 3.45, 0);
    const doorL = mesh(new THREE.BoxGeometry(1.5, 2.9, 0.1), MAT.cranberry, -1.6, 1.45, 0.4);
    doorL.rotation.y = 0.9;
    const doorR = mesh(new THREE.BoxGeometry(1.5, 2.9, 0.1), MAT.cranberry, 1.6, 1.45, 0.4);
    doorR.rotation.y = -0.9;
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.glowTexture('#ffe9a8'), transparent: true, depthWrite: false,
    }));
    glow.scale.set(7, 5, 1);
    glow.position.set(0, 1.8, -1.2);
    gate.add(post(-2.9), post(2.9), beam, doorL, doorR, glow);
    gate.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    return gate;
  }

  // Scroll everything toward the turkey by `dz` metres this frame.
  update(dz, distance) {
    const stage = distance < STAGES[0].until ? 0 : distance < STAGES[1].until ? 1 : 2;
    this.setStage(stage);
    this.ground.material.map.offset.y = (distance % 24) / 24;
    for (const slot of this.slots) {
      slot.position.z += dz;
      if (slot.position.z > 14) {
        slot.position.z -= 168;
        this.fillSlot(slot, this.stageIndex);
      }
    }
    for (const cloud of this.clouds) {
      cloud.position.z += dz * 0.12;
      if (cloud.position.z > 20) cloud.position.z = -120;
    }
    if (this.walls.visible) {
      for (const seg of this.wallSegments) {
        seg.position.z += dz;
        if (seg.position.z > 45) seg.position.z -= 240;
      }
    }
    const remaining = ESCAPE_DISTANCE - distance;
    if (remaining < 130) {
      this.gate.visible = true;
      this.gate.position.z = -remaining;
    } else {
      this.gate.visible = false;
    }
  }
}
