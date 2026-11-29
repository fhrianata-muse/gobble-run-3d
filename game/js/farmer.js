// farmer.js — Farmer Bramble: the pursuer. Builds him from rounded forms
// (capsule body in a cranberry plaid, straw hat, carving knife in hand) and
// holds his chase brain: he CHASES the turkey's lane, SEARCHES when the
// turkey hides (slows down, looks side to side, "?" bubble), and CORNERS
// in the kitchen, cutting across lanes faster. The gap between farmer and
// turkey is the game's tension: stumbles close it, corn and hiding open it.

function mat(color, roughness = 0.85) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.0 });
}

function ball(radius, color, sx = 1, sy = 1, sz = 1, roughness = 0.85) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 22, 16), mat(color, roughness));
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = true;
  return mesh;
}

// Cranberry-and-cream plaid for the farmer's shirt, drawn on a canvas.
function plaidTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#a33327';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(255, 226, 170, 0.55)';
  for (let i = 0; i < 128; i += 32) { g.fillRect(i, 0, 9, 128); g.fillRect(0, i, 128, 9); }
  g.fillStyle = 'rgba(74, 32, 16, 0.5)';
  for (let i = 16; i < 128; i += 32) { g.fillRect(i, 0, 5, 128); g.fillRect(0, i, 128, 5); }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// A speech-bubble sprite that can show "!" (spotted) or "?" (searching).
function bubbleSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const tex = new THREE.CanvasTexture(c);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sprite.scale.set(0.85, 0.85, 1);
  sprite.visible = false;
  sprite.userData.draw = (mark) => {
    const g = c.getContext('2d');
    g.clearRect(0, 0, 128, 128);
    g.fillStyle = '#fff8e7';
    g.beginPath();
    g.arc(64, 54, 42, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(44, 88); g.lineTo(58, 118); g.lineTo(72, 90); g.closePath();
    g.fill();
    g.fillStyle = mark === '!' ? '#b3312c' : '#4a2c14';
    g.font = '900 64px Trebuchet MS, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(mark, 64, 58);
    tex.needsUpdate = true;
    sprite.visible = true;
  };
  sprite.userData.hide = () => { sprite.visible = false; };
  return sprite;
}

// The carving knife: an extruded blade outline with a wooden handle, so
// its silhouette reads at a glance and the steel catches the light.
function buildCarvingKnife() {
  const knife = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(0.62, 0.02);
  shape.quadraticCurveTo(0.78, 0.05, 0.86, 0.16);
  shape.quadraticCurveTo(0.6, 0.13, 0.2, 0.15);
  shape.lineTo(0, 0.16);
  shape.closePath();
  const blade = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({ color: 0xe8eef4, roughness: 0.28, metalness: 0.25 })
  );
  blade.castShadow = true;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.3, 10), mat(0x6b4423, 0.7));
  handle.rotation.z = Math.PI / 2;
  handle.position.x = -0.16;
  knife.add(blade, handle);
  knife.userData.blade = blade;
  return knife;
}

export function buildFarmer() {
  const farmer = new THREE.Group();
  const body = new THREE.Group();
  farmer.add(body);

  const plaid = new THREE.MeshStandardMaterial({ map: plaidTexture(), roughness: 0.9 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.42, 6, 16), plaid);
  torso.position.y = 1.12;
  torso.castShadow = true;
  body.add(torso);

  // Head with straw hat, nose and comic angry brows.
  const headPivot = new THREE.Group();
  headPivot.position.y = 1.62;
  const head = ball(0.26, 0xe8b08a, 1, 1.05, 0.98);
  head.position.y = 0.16;
  const nose = ball(0.06, 0xdd9a6c);
  nose.position.set(0, 0.12, 0.25);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.46, 0.05, 20), mat(0xd9a441, 0.95));
  brim.position.y = 0.36;
  brim.castShadow = true;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.22, 16), mat(0xc98f2e, 0.95));
  crown.position.y = 0.48;
  crown.castShadow = true;
  const browGeo = new THREE.BoxGeometry(0.13, 0.03, 0.02);
  const browMat = mat(0x4a2c14, 0.9);
  const browL = new THREE.Mesh(browGeo, browMat);
  browL.position.set(0.10, 0.27, 0.24);
  browL.rotation.z = -0.5;
  const browR = new THREE.Mesh(browGeo, browMat);
  browR.position.set(-0.10, 0.27, 0.24);
  browR.rotation.z = 0.5;
  headPivot.add(head, nose, brim, crown, browL, browR);
  body.add(headPivot);

  // Arms on shoulder pivots; the right hand carries the carving knife.
  const buildArm = (side, withKnife) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.42, 1.38, 0);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.62, 10), plaid);
    arm.position.y = -0.30;
    arm.castShadow = true;
    const hand = ball(0.085, 0xe8b08a);
    hand.position.y = -0.62;
    pivot.add(arm, hand);
    if (withKnife) {
      const knife = buildCarvingKnife();
      knife.position.set(0, -0.66, 0.10);
      knife.rotation.z = -0.5;
      pivot.add(knife);
      pivot.userData.knife = knife;
    }
    body.add(pivot);
    return pivot;
  };
  const armL = buildArm(1, false);
  const armR = buildArm(-1, true);

  // Legs in denim with rounded boots.
  const buildLeg = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.17, 0.78, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.085, 0.66, 10), mat(0x3d5a80, 0.9));
    leg.position.y = -0.33;
    leg.castShadow = true;
    const boot = ball(0.11, 0x3a2413, 1.0, 0.55, 1.7, 0.7);
    boot.position.set(0, -0.68, 0.06);
    pivot.add(leg, boot);
    body.add(pivot);
    return pivot;
  };
  const legL = buildLeg(1);
  const legR = buildLeg(-1);

  const bubble = bubbleSprite();
  bubble.position.set(0.4, 2.35, 0);
  farmer.add(bubble);

  return { group: farmer, body, headPivot, armL, armR, legL, legR, bubble, knife: armR.userData.knife };
}

// Pose the farmer mid-run: arms pumping (knife arm raised), legs striding,
// body leaning into the chase; while searching he stands taller and his
// head sweeps side to side.
export function animateFarmer(farmer, phase, searching) {
  const stride = Math.sin(phase);
  farmer.legL.rotation.x = searching ? 0 : stride * 0.85;
  farmer.legR.rotation.x = searching ? 0 : -stride * 0.85;
  farmer.armL.rotation.x = searching ? -0.3 : -stride * 0.8;
  farmer.armR.rotation.x = searching ? -1.9 : stride * 0.8 - 0.5; // knife arm up
  farmer.body.rotation.x = searching ? 0.02 : 0.14;
  farmer.body.position.y = searching ? 0 : Math.abs(Math.sin(phase)) * 0.06;
  farmer.headPivot.rotation.y = searching ? Math.sin(phase * 0.45) * 0.75 : 0;
  if (farmer.knife) {
    // The blade glints as it catches the sun.
    farmer.knife.userData.blade.material.emissive =
      new THREE.Color(Math.max(0, Math.sin(phase * 0.7)) * 0.35, Math.max(0, Math.sin(phase * 0.7)) * 0.35, Math.max(0, Math.sin(phase * 0.7)) * 0.38);
  }
}

// The chase brain. gap is metres of breathing room the turkey has left.
export class FarmerBrain {
  constructor() {
    this.defaultGap = 8.4;   // his home standoff: behind the turkey, in sight
    this.gap = this.defaultGap;
    this.maxGap = 9.5;
    this.state = 'chase';    // chase | search
    this.searchTime = 0;
    this.laneX = 0;          // the lane the farmer is running in
    this.laneDelay = 0;      // he reacts to lane changes a beat late
    this.queuedLaneX = 0;
  }

  // The turkey ducked behind cover and broke the line of sight.
  loseSight() {
    if (this.state !== 'search') {
      this.state = 'search';
      this.searchTime = 2.4;
    }
  }

  stumble() { this.gap = Math.max(0.8, this.gap - 2.3); }
  cornBurst() { this.gap = Math.min(this.maxGap, this.gap + 0.55); }

  // ctx: { turkeyLaneX, stageIndex, dt }
  // Returns 'caught' when the gap closes, else null.
  update(dt, ctx) {
    const cornering = ctx.stageIndex >= 2; // kitchen: he cuts lanes faster
    const reactTime = cornering ? 0.22 : 0.45;

    this.laneDelay -= dt;
    if (this.laneDelay <= 0) {
      this.queuedLaneX = ctx.turkeyLaneX;
      this.laneDelay = reactTime;
    }
    const laneSpeed = cornering ? 7.5 : 5.2;
    const dx = this.queuedLaneX - this.laneX;
    this.laneX += Math.max(-laneSpeed * dt, Math.min(laneSpeed * dt, dx));

    if (this.state === 'search') {
      this.searchTime -= dt;
      this.gap = Math.min(this.maxGap, this.gap + 1.35 * dt); // turkey gains ground
      if (this.searchTime <= 0) this.state = 'chase';
    } else {
      // Subway-Surfers rules: on a clean run the turkey is the faster one
      // and the gap settles back to the default standoff behind her. Only
      // a slow hazard (puddle) or a stumble lets the farmer close in, and
      // the standoff tightens a little per stage so late game stays tense.
      const homeGap = this.defaultGap - ctx.stageIndex * 0.4;
      if (ctx.slowed) {
        this.gap -= 3.0 * dt;
      } else if (this.gap < homeGap) {
        this.gap = Math.min(homeGap, this.gap + 1.5 * dt);
      } else if (this.gap > homeGap) {
        this.gap = Math.max(homeGap, this.gap - 0.6 * dt);
      }
    }
    this.gap = Math.min(this.maxGap, this.gap);
    return this.gap <= 1.15 ? 'caught' : null;
  }
}
