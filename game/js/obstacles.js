// obstacles.js — everything Tom must dodge, jump, duck under or hide
// behind, plus the corn he grabs on the run. One verb per obstacle:
//   fence / chopping block  -> JUMP        hay bale   -> HIDE (duck behind)
//   hanging carving knife   -> DUCK        puddle     -> JUMP or sidestep
//   barrel stack / oven     -> CHANGE LANE (a full blocker)
// The Spawner lays rows ahead of the turkey and always leaves a way through.

function mat(color, roughness = 0.85) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.0 });
}
function box(w, h, d, color, x = 0, y = 0, z = 0, roughness = 0.85) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, roughness));
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}
function ball(r, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), mat(color));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  return m;
}

// A carving knife silhouette, blade down — used hanging over the track.
function hangingKnifeMesh(scale = 1) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(-0.55, 0.03);
  shape.quadraticCurveTo(-0.72, 0.06, -0.8, 0.18);
  shape.quadraticCurveTo(-0.55, 0.14, -0.15, 0.16);
  shape.lineTo(0, 0.15);
  shape.closePath();
  const blade = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 0.035, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({ color: 0xe8eef4, roughness: 0.28, metalness: 0.25 })
  );
  blade.castShadow = true;
  const handle = box(0.3, 0.09, 0.07, 0x6b4423, 0.16, 0.07, 0.02, 0.7);
  const knife = new THREE.Group();
  knife.add(blade, handle);
  knife.scale.setScalar(scale);
  return knife;
}

export const OBSTACLE_BUILDERS = {
  fence() {
    const g = new THREE.Group();
    g.add(box(0.12, 0.75, 0.12, 0x8a5a2b, -0.85, 0.37, 0), box(0.12, 0.75, 0.12, 0x8a5a2b, 0.85, 0.37, 0));
    g.add(box(1.95, 0.14, 0.07, 0x9c6a35, 0, 0.58, 0), box(1.95, 0.14, 0.07, 0x9c6a35, 0, 0.30, 0));
    return g;
  },
  hayBale() {
    const g = new THREE.Group();
    const bale = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 1.5, 18),
      mat(0xd9a441, 0.95)
    );
    bale.rotation.z = Math.PI / 2;
    bale.position.y = 0.62;
    bale.castShadow = true;
    const bandGeo = new THREE.TorusGeometry(0.63, 0.03, 8, 24);
    const bandMat = mat(0xa8742a, 0.95);
    for (const x of [-0.45, 0.45]) {
      const band = new THREE.Mesh(bandGeo, bandMat);
      band.rotation.y = Math.PI / 2;
      band.position.set(x, 0.62, 0);
      g.add(band);
    }
    g.add(bale);
    return g;
  },
  puddle() {
    const g = new THREE.Group();
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(0.95, 22),
      new THREE.MeshStandardMaterial({ color: 0x7fb2c9, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.9 })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.02;
    disc.scale.set(1, 1.5, 1);
    g.add(disc);
    return g;
  },
  barrelStack() {
    const g = new THREE.Group();
    const barrel = (x, y) => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.9, 14), mat(0x7c4a21));
      b.position.set(x, y, 0);
      b.castShadow = true;
      return b;
    };
    g.add(barrel(-0.38, 0.45), barrel(0.38, 0.45), barrel(0, 1.32));
    return g;
  },
  choppingBlock() {
    const g = new THREE.Group();
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.58, 0.55, 14), mat(0x9c6a35, 0.95));
    stump.position.y = 0.27;
    stump.castShadow = true;
    const knife = hangingKnifeMesh(0.9);
    knife.rotation.z = 2.6;
    knife.position.set(0.1, 0.72, 0);
    g.add(stump, knife);
    return g;
  },
  hangingKnife() {
    const g = new THREE.Group();
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 6), mat(0x4a2c14));
    cord.position.y = 2.1;
    const knife = hangingKnifeMesh(2.1);
    knife.rotation.z = Math.PI; // blade pointing down
    knife.position.set(0.85, 1.5, 0);
    g.add(cord, knife);
    return g;
  },
  oven() {
    const g = new THREE.Group();
    const body = box(1.9, 1.7, 1.1, 0x5d6167, 0, 0.85, 0, 0.5);
    const door = box(1.3, 1.0, 0.08, 0x2e2a26, 0, 0.72, 0.58, 0.4);
    const fire = new THREE.Mesh(
      new THREE.PlaneGeometry(1.18, 0.74),
      new THREE.MeshStandardMaterial({ color: 0xff7b24, emissive: 0xff5a00, emissiveIntensity: 2.4, roughness: 0.6 })
    );
    fire.position.set(0, 0.72, 0.63);
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.7, 10), mat(0x3a3d42, 0.5));
    chimney.position.set(0.55, 2.0, 0);
    chimney.castShadow = true;
    const knobRow = box(1.3, 0.12, 0.06, 0xb9c2cc, 0, 1.5, 0.58, 0.35);
    g.add(body, door, fire, chimney, knobRow);
    g.userData.fire = fire;
    return g;
  },
  corn() {
    const g = new THREE.Group();
    const cob = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.3, 4, 10), mat(0xf7c948, 0.55));
    cob.rotation.z = 0.5;
    cob.castShadow = true;
    const husk = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 8), mat(0x77803f, 0.9));
    husk.position.set(-0.14, -0.22, 0);
    husk.rotation.z = 2.6;
    g.add(cob, husk);
    g.position.y = 0.75;
    return g;
  },
};

// How a collision with each type resolves, given the turkey's state.
// Returns 'hit', 'hide', 'slow' or 'collect'.
export function resolveCollision(type, turkeyState) {
  switch (type) {
    case 'fence':
    case 'choppingBlock':
      return turkeyState.jumpHeight > 0.55 ? 'pass' : 'hit';
    case 'hangingKnife':
      return turkeyState.ducking ? 'pass' : 'hit';
    case 'hayBale':
      return turkeyState.ducking ? 'hide' : 'hit';
    case 'puddle':
      return turkeyState.jumpHeight > 0.2 ? 'pass' : 'slow';
    case 'barrelStack':
    case 'oven':
      return 'hit';
    case 'corn':
      return 'collect';
    default:
      return 'pass';
  }
}

const STAGE_MIX = [
  ['fence', 'hayBale', 'puddle', 'barrelStack', 'fence', 'hayBale'],
  ['fence', 'choppingBlock', 'hangingKnife', 'barrelStack', 'hayBale', 'puddle'],
  ['oven', 'hangingKnife', 'choppingBlock', 'oven', 'hayBale', 'hangingKnife'],
];

export class Spawner {
  constructor(scene) {
    this.scene = scene;
    this.active = [];
    this.distanceNow = 0;
    this.nextRowAt = 45; // first row 45 m in
    // Pre-fill the first stretch of track so the run starts busy.
    while (this.nextRowAt <= 135) this.spawnRow(this.nextRowAt);
  }

  // Lay one row of obstacles at an absolute distance and schedule the next.
  spawnRow(rowDistance) {
    const stageIndex = this.stageOf(rowDistance);
    const mix = STAGE_MIX[stageIndex];
    const lanes = [-2.3, 0, 2.3];
    const shuffled = [...lanes].sort(() => Math.random() - 0.5);
    const blocked = Math.random() < 0.45 ? 1 : 2; // lanes carrying an obstacle
    for (let i = 0; i < blocked; i++) {
      const type = mix[Math.floor(Math.random() * mix.length)];
      this.place(type, shuffled[i], rowDistance);
    }
    // Corn often trails the free lane, rewarding the right read.
    if (Math.random() < 0.65) {
      this.place('corn', shuffled[blocked], rowDistance - 3);
    }
    const spacing = 26 - stageIndex * 3 - Math.random() * 5;
    this.nextRowAt = rowDistance + Math.max(15, spacing);
  }

  place(type, laneX, atDistance) {
    const group = OBSTACLE_BUILDERS[type]();
    group.position.x = laneX;
    group.position.z = -(atDistance - this.distanceNow);
    const item = { type, laneX, group, resolved: false };
    this.scene.add(group);
    this.active.push(item);
    return item;
  }

  // Move every live obstacle toward the turkey; drop what has passed.
  update(dz, distance) {
    this.distanceNow = distance;
    while (distance + 110 >= this.nextRowAt) this.spawnRow(this.nextRowAt);
    for (let i = this.active.length - 1; i >= 0; i--) {
      const item = this.active[i];
      item.group.position.z += dz;
      if (item.type === 'corn') {
        item.group.rotation.y += dz * 0.25;
        item.group.position.y = 0.75 + Math.sin(distance * 0.4 + item.laneX) * 0.08;
      }
      if (item.group.position.z > 12) {
        this.scene.remove(item.group);
        this.active.splice(i, 1);
      }
    }
  }

  stageOf(distance) {
    return distance < 650 ? 0 : distance < 1300 ? 1 : 2;
  }
}
