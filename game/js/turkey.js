// turkey.js — builds Tom the turkey from smooth geometry and animates his
// run: legs pumping, wings half-flapping, tail fan swaying, head bobbing.
// No boxes on the hero: body, breast, head and tail are spheres and lathe
// forms so he reads as a plump cartoon turkey even in a small screenshot.

function mat(color, roughness = 0.85) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.0 });
}

function ball(radius, color, sx = 1, sy = 1, sz = 1, roughness = 0.85) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 18), mat(color, roughness));
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = true;
  return mesh;
}

// One tail feather: a flattened teardrop (scaled sphere) with a rounded tip
// ball, banded in the autumn colours of the fan.
function buildTailFeather(color) {
  const feather = new THREE.Group();
  const shaft = ball(0.30, color, 0.42, 1.25, 0.10);
  shaft.position.y = 0.34;
  const tip = ball(0.13, 0xf5a623, 1.0, 1.0, 0.45);
  tip.position.y = 0.72;
  feather.add(shaft, tip);
  return feather;
}

export function buildTurkey() {
  const turkey = new THREE.Group();
  const body = new THREE.Group();
  turkey.add(body);

  // Plump body with a cream breast pushed forward and low.
  const torso = ball(0.52, 0x7c4a21, 1.0, 0.94, 1.22);
  torso.position.y = 0.62;
  const breast = ball(0.40, 0xf3e2bb, 0.92, 0.95, 0.9);
  breast.position.set(0, 0.55, 0.30);
  body.add(torso, breast);

  // Fanned tail: seven feathers spread behind, the turkey's silhouette.
  const tail = new THREE.Group();
  const featherColors = [0xb3541e, 0xe07b24, 0x8a3b12, 0xf5a623, 0x8a3b12, 0xe07b24, 0xb3541e];
  featherColors.forEach((color, i) => {
    const feather = buildTailFeather(color);
    const spread = (i - 3) / 3; // -1 .. 1
    feather.position.set(spread * 0.30, 0.78, -0.52);
    feather.rotation.z = -spread * 0.55;
    feather.rotation.x = -0.5 - Math.abs(spread) * 0.12;
    tail.add(feather);
  });
  body.add(tail);

  // Neck and head on a pivot so he can look back at the farmer.
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.92, 0.42);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.42, 14), mat(0x9c6a35));
  neck.position.y = 0.14;
  neck.castShadow = true;
  const head = ball(0.21, 0xa9743a, 1.0, 0.95, 1.05);
  head.position.y = 0.42;
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 12), mat(0xf28c1e, 0.6));
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.40, 0.30);
  beak.castShadow = true;
  const wattle = ball(0.07, 0xc23b2e, 0.8, 1.5, 0.8);
  wattle.position.set(0, 0.26, 0.24);
  const eyeL = ball(0.032, 0x1d1208, 1, 1, 1, 0.35);
  eyeL.position.set(0.11, 0.50, 0.15);
  const eyeR = eyeL.clone();
  eyeR.position.x = -0.11;
  headPivot.add(neck, head, beak, wattle, eyeL, eyeR);
  body.add(headPivot);

  // Wings: flattened spheres on pivots at the shoulders, they half-flap.
  const wingGeoPivot = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.48, 0.78, 0.02);
    const wing = ball(0.30, 0x8a5a2b, 0.28, 0.75, 1.05);
    wing.position.set(side * 0.06, -0.16, -0.05);
    pivot.add(wing);
    body.add(pivot);
    return pivot;
  };
  const wingL = wingGeoPivot(1);
  const wingR = wingGeoPivot(-1);

  // Legs: thin orange cylinders on hip pivots, with flat feet.
  const buildLeg = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.18, 0.34, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.34, 8), mat(0xf28c1e, 0.6));
    leg.position.y = -0.17;
    leg.castShadow = true;
    const foot = ball(0.07, 0xf28c1e, 1.3, 0.35, 1.7, 0.6);
    foot.position.set(0, -0.34, 0.05);
    pivot.add(leg, foot);
    turkey.add(pivot);
    return pivot;
  };
  const legL = buildLeg(1);
  const legR = buildLeg(-1);

  return {
    group: turkey,
    body,
    headPivot,
    tail,
    wingL,
    wingR,
    legL,
    legR,
  };
}

// Pose the turkey for one frame of the run. phase advances with speed;
// ducking squashes the body low, jumping tucks the legs, and when the
// farmer is close the turkey keeps glancing back at him.
export function animateTurkey(turkey, phase, opts) {
  const { ducking = false, airborne = false, lookBack = 0 } = opts;
  const stride = Math.sin(phase);
  const stride2 = Math.sin(phase + Math.PI);

  turkey.body.position.y = ducking ? -0.22 : Math.abs(Math.sin(phase)) * 0.07;
  turkey.body.scale.y = ducking ? 0.72 : 1.0;
  turkey.body.rotation.x = ducking ? 0.35 : 0.06 + Math.sin(phase * 2) * 0.02;

  turkey.legL.rotation.x = airborne ? 0.7 : stride * 0.95;
  turkey.legR.rotation.x = airborne ? -0.4 : stride2 * 0.95;

  const flap = airborne ? Math.sin(phase * 2.4) * 0.7 : Math.sin(phase * 2) * 0.22;
  turkey.wingL.rotation.z = 0.25 + flap;
  turkey.wingR.rotation.z = -0.25 - flap;

  turkey.tail.rotation.y = Math.sin(phase * 0.5) * 0.08;
  turkey.tail.rotation.x = ducking ? 0.3 : 0;

  turkey.headPivot.rotation.y = lookBack * 2.6;
  turkey.headPivot.rotation.x = ducking ? 0.4 : Math.sin(phase * 2) * 0.06 - lookBack * 0.15;
}
