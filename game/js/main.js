// main.js — boots Gobble Run 3D and runs the game: state machine (title,
// playing, paused, caught, escaped), the run simulation (lanes, jump,
// duck-and-hide), collisions, the chase camera, and the screenshot poses
// the maker uses (?shot=title|farm|kitchen|end) to capture real renders.

import { buildTurkey, animateTurkey } from './turkey.js';
import { buildFarmer, animateFarmer, FarmerBrain } from './farmer.js';
import { World, STAGES, ESCAPE_DISTANCE } from './world.js';
import { Spawner, resolveCollision } from './obstacles.js';
import { Hud } from './hud.js';
import { GameAudio } from './audio.js';
import { Input } from './input.js';

const LANES = [-2.3, 0, 2.3];
const shotMode = new URLSearchParams(window.location.search).get('shot');

// ---------- renderer / scene / camera ----------
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 300);
camera.position.set(0, 3.35, 8.8);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------- actors and systems ----------
const world = new World(scene);
const turkey = buildTurkey();
scene.add(turkey.group);
const farmer = buildFarmer();
scene.add(farmer.group);
const brain = new FarmerBrain();
const spawner = new Spawner(scene);
const hud = new Hud();
const audio = new GameAudio();

// Feather burst pool for hits (and golden leaves for the escape).
const featherTex = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#f3e2bb';
  g.beginPath();
  g.ellipse(32, 32, 10, 20, 0.4, 0, Math.PI * 2);
  g.fill();
  return new THREE.CanvasTexture(c);
})();
const feathers = [];
for (let i = 0; i < 16; i++) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: featherTex, transparent: true, depthWrite: false }));
  s.scale.set(0.3, 0.3, 1);
  s.visible = false;
  scene.add(s);
  feathers.push({ sprite: s, vel: new THREE.Vector3(), life: 0 });
}
function burstFeathers(x, y, z, golden) {
  let used = 0;
  for (const f of feathers) {
    if (f.life > 0) continue;
    f.life = 0.9 + Math.random() * 0.4;
    f.sprite.visible = true;
    f.sprite.material.color.set(golden ? 0xf5a623 : 0xffffff);
    f.sprite.position.set(x, y, z);
    f.vel.set((Math.random() - 0.5) * 3.4, 2 + Math.random() * 2.4, (Math.random() - 0.5) * 2);
    if (++used >= 9) break;
  }
}
function updateFeathers(dt) {
  for (const f of feathers) {
    if (f.life <= 0) continue;
    f.life -= dt;
    f.vel.y -= 5.5 * dt;
    f.sprite.position.addScaledVector(f.vel, dt);
    f.sprite.material.opacity = Math.max(0, Math.min(1, f.life));
    if (f.life <= 0) f.sprite.visible = false;
  }
}

// ---------- run state ----------
const state = {
  mode: 'title', // title | playing | paused | caught | escaped | shot
  distance: 0,
  score: 0,
  corn: 0,
  lives: 3,
  nearMisses: 0,
  lane: 1,
  turkeyX: 0,
  turkeyY: 0,
  vy: 0,
  duckTimer: 0,
  slowTimer: 0,
  burstTimer: 0,
  invulnTimer: 0,
  endTimer: 0,
  phase: 0,
};
let best = 0;
try { best = Number(window.localStorage.getItem('gobbleRunBest') || 0); } catch { best = 0; }

function currentSpeed() {
  let speed = 11 + Math.min(6, state.distance / 240);
  if (state.slowTimer > 0) speed *= 0.55;
  if (state.burstTimer > 0) speed *= 1.22;
  return speed;
}

function startRun() {
  audio.unlock();
  loop.endShown = false;
  state.mode = 'playing';
  state.distance = 0;
  state.score = 0;
  state.corn = 0;
  state.lives = 3;
  state.nearMisses = 0;
  state.lane = 1;
  state.turkeyX = 0;
  state.turkeyY = 0;
  state.vy = 0;
  state.duckTimer = 0;
  state.slowTimer = 0;
  state.burstTimer = 0;
  state.invulnTimer = 0;
  brain.gap = brain.defaultGap;
  brain.state = 'chase';
  brain.laneX = 0;
  // Fresh obstacles: clear the old field and reseed.
  for (const item of spawner.active) scene.remove(item.group);
  spawner.active.length = 0;
  spawner.distanceNow = 0;
  spawner.nextRowAt = 45;
  while (spawner.nextRowAt <= 135) spawner.spawnRow(spawner.nextRowAt);
  world.setStage(0);
  hud.startRun();
  hud.showBanner('THE FARMYARD', 1.8);
  audio.gobble();
  audio.startMusic();
}

function endRun(escaped) {
  state.mode = escaped ? 'escaped' : 'caught';
  state.endTimer = 0.75;
  audio.stopMusic();
  if (escaped) {
    audio.escapeJingle();
    burstFeathers(state.turkeyX, 1.6, -1, true);
  } else {
    audio.caughtSting();
    audio.squawk();
  }
  if (state.distance > best) {
    best = state.distance;
    try { window.localStorage.setItem('gobbleRunBest', String(Math.floor(best))); } catch { /* storage is optional */ }
  }
}

function applyHit() {
  state.lives -= 1;
  brain.stumble();
  state.invulnTimer = 1.25;
  hud.hurtFlash();
  audio.squawk();
  audio.thud();
  burstFeathers(state.turkeyX, 1.0, 0.2, false);
  shake = 0.35;
  if (state.lives <= 0) endRun(false);
}

let shake = 0;

// ---------- input ----------
const input = new Input(null);
document.getElementById('start-button').addEventListener('click', startRun);
document.getElementById('restart-button').addEventListener('click', startRun);
document.getElementById('pause-button').addEventListener('click', () => togglePause());
document.getElementById('mute-button').addEventListener('click', (e) => {
  audio.unlock();
  audio.setMuted(!audio.muted);
  e.target.textContent = audio.muted ? '✕' : '♪';
});
function togglePause() {
  if (state.mode === 'playing') { state.mode = 'paused'; hud.setPaused(true); audio.stopMusic(); }
  else if (state.mode === 'paused') { state.mode = 'playing'; hud.setPaused(false); audio.startMusic(); }
}

function handleIntents() {
  for (const intent of input.drain()) {
    if (intent === 'mute') {
      audio.unlock();
      audio.setMuted(!audio.muted);
      continue;
    }
    if (state.mode === 'title' || state.mode === 'caught' || state.mode === 'escaped') {
      if (intent === 'start' || intent === 'restart') startRun();
      continue;
    }
    if (intent === 'pause') { togglePause(); continue; }
    if (state.mode !== 'playing') continue;
    if (intent === 'restart') { startRun(); continue; }
    if (intent === 'left') state.lane = Math.max(0, state.lane - 1);
    else if (intent === 'right') state.lane = Math.min(2, state.lane + 1);
    else if (intent === 'jump') {
      if (state.turkeyY <= 0.01) { state.vy = 8.4; audio.jump(); }
    } else if (intent === 'duck') {
      state.duckTimer = 0.55;
      if (state.turkeyY > 0.01) state.vy = Math.min(state.vy, -13); // slam down
      audio.duck();
    }
  }
}

// ---------- collisions ----------
function checkCollisions() {
  const turkeyState = {
    jumpHeight: state.turkeyY,
    ducking: state.duckTimer > 0 && state.turkeyY <= 0.01,
  };
  for (const item of spawner.active) {
    const z = item.group.position.z;
    if (item.resolved || z < -1.2 || z > 1.0) continue;
    const inLane = Math.abs(item.laneX - state.turkeyX) < 1.05;
    if (item.type === 'corn') {
      if (inLane && Math.abs(z) < 0.95 && state.turkeyY < 1.35) {
        item.resolved = true;
        scene.remove(item.group);
        state.corn += 1;
        state.score += 25;
        state.burstTimer = 1.1;
        brain.cornBurst();
        audio.ding();
        if (state.corn % 6 === 0) hud.showToast('Corn burst! 🌽', 1.0);
      }
      continue;
    }
    if (z < -0.45 || z > 0.45) continue; // the crossing window
    item.resolved = true;
    if (!inLane) continue;
    const result = resolveCollision(item.type, turkeyState);
    if (result === 'hit') {
      if (state.invulnTimer <= 0) applyHit();
    } else if (result === 'hide') {
      brain.loseSight();
      farmer.bubble.userData.draw('?');
      hud.showToast('Hidden! He lost you…', 1.3);
      audio.duck();
    } else if (result === 'slow') {
      state.slowTimer = 0.9;
      audio.splash();
      hud.showToast('Puddle! Slowing down…', 1.0);
    } else if (result === 'pass') {
      state.nearMisses += 1;
      state.score += 10;
      if (state.nearMisses % 3 === 0) audio.nearMiss();
    }
  }
}

// ---------- per-frame update ----------
function updatePlaying(dt) {
  const speed = currentSpeed();
  const dz = speed * dt;
  state.distance += dz;
  state.score += dz * 1.5;
  state.phase += dt * speed * 1.55;
  if (Math.floor(state.phase / Math.PI) !== Math.floor((state.phase - dt * speed * 1.55) / Math.PI)) audio.footstep();

  // Lane and jump physics.
  const targetX = LANES[state.lane];
  state.turkeyX += (targetX - state.turkeyX) * Math.min(1, dt * 11);
  if (state.turkeyY > 0 || state.vy > 0) {
    state.vy -= 30 * dt;
    state.turkeyY = Math.max(0, state.turkeyY + state.vy * dt);
    if (state.turkeyY === 0) state.vy = 0;
  }
  state.duckTimer = Math.max(0, state.duckTimer - dt);
  state.slowTimer = Math.max(0, state.slowTimer - dt);
  state.burstTimer = Math.max(0, state.burstTimer - dt);
  state.invulnTimer = Math.max(0, state.invulnTimer - dt);

  const stageIndex = state.distance < STAGES[0].until ? 0 : state.distance < STAGES[1].until ? 1 : 2;
  const verdict = brain.update(dt, { turkeyLaneX: state.turkeyX, stageIndex, slowed: state.slowTimer > 0 });
  if (brain.state === 'search') farmer.bubble.userData.draw('?');
  else if (brain.gap < 3.1) farmer.bubble.userData.draw('!');
  else farmer.bubble.userData.hide();

  world.update(dz, state.distance);
  spawner.update(dz, state.distance);
  checkCollisions();

  // Stage banners.
  const newStage = state.distance < STAGES[0].until ? 0 : state.distance < STAGES[1].until ? 1 : 2;
  if (newStage !== updatePlaying.lastStage) {
    if (updatePlaying.lastStage !== undefined) {
      hud.showBanner(STAGES[newStage].name);
      audio.gobble();
    }
    updatePlaying.lastStage = newStage;
  }

  if (verdict === 'caught') { endRun(false); return; }
  if (state.distance >= ESCAPE_DISTANCE) { endRun(true); return; }

  hud.update({ ...state, gap: brain.gap, mode: state.mode });
}

function poseActors(dt) {
  const ducking = state.duckTimer > 0 && state.turkeyY <= 0.01;
  turkey.group.position.set(state.turkeyX, state.turkeyY, 0);
  turkey.group.rotation.y = Math.PI; // face the run direction (-z), back to the camera
  const lookBack = brain.gap < 3.4 && state.mode === 'playing' ? Math.min(1, (3.4 - brain.gap) / 2) : 0;
  animateTurkey(turkey, state.phase, { ducking, airborne: state.turkeyY > 0.02, lookBack });
  turkey.group.visible = !(state.invulnTimer > 0 && Math.floor(state.invulnTimer * 14) % 2 === 0);

  // The farmer runs exactly BEHIND the turkey, in her own lane line,
  // looming over her tail: his feet stay a step past hers so she
  // occludes his legs and he never reads as running ahead of her, and
  // he never eclipses her either. The chase gap is told by his scale
  // and the FARMER meter; at catch range he lunges onto her plane.
  const gapNorm = Math.max(0, Math.min(1, (brain.gap - 1.15) / (9.5 - 1.15)));
  farmer.group.position.set(brain.laneX, 0, 0.4 - gapNorm * 1.15);
  farmer.group.rotation.y = Math.PI; // he chases facing the run direction too
  const farmerScale = 1.32 - gapNorm * 0.38;
  farmer.group.scale.setScalar(state.mode === 'caught' && state.endTimer > 0.4 ? 1.45 : farmerScale);
  if (state.mode === 'caught') farmer.group.position.z = 1.0;
  animateFarmer(farmer, state.phase * 1.06, brain.state === 'search');

  // Chase camera: follows the lane, kicks FOV with speed, shakes on hits.
  const speedNorm = Math.min(1, (currentSpeed() - 11) / 8);
  const targetFov = 60 + speedNorm * 6;
  if (Math.abs(camera.fov - targetFov) > 0.1) {
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 3);
    camera.updateProjectionMatrix();
  }
  shake = Math.max(0, shake - dt);
  const shX = shake > 0 ? (Math.random() - 0.5) * shake * 0.35 : 0;
  const shY = shake > 0 ? (Math.random() - 0.5) * shake * 0.3 : 0;
  const portrait = camera.aspect < 1;
  camera.position.set(state.turkeyX * 0.55 + shX, (portrait ? 3.9 : 3.35) + shY, portrait ? 10.8 : 8.8);
  camera.lookAt(state.turkeyX * 0.7, 0.95, -8);
}

// ---------- screenshot poses (maker's captures of the real game) ----------
function poseShot(name) {
  state.mode = 'shot';
  if (name === 'title') {
    hud.showTitle(0);
    turkey.group.position.set(-2.6, 0, 0.5);
    animateTurkey(turkey, 0.7, {});
    farmer.group.position.set(2.9, 0, 3.0);
    animateFarmer(farmer, 2.1, false);
    world.update(0, 24);
  } else if (name === 'farm') {
    hud.startRun();
    state.distance = 212; state.score = 1840; state.corn = 7; state.lives = 3;
    brain.gap = 4.3; brain.laneX = -1.4;
    spawner.distanceNow = 212;
    spawner.place('fence', 0, 215.2);
    spawner.place('corn', -2.3, 217);
    spawner.place('hayBale', 2.3, 226);
    state.turkeyY = 0.85;
    turkey.group.position.set(0, 0.85, 0);
    animateTurkey(turkey, 1.25, { airborne: true });
    farmer.group.position.set(-0.85, 0, 2.15);
    animateFarmer(farmer, 4.4, false);
    world.update(0, 212);
    hud.update({ ...state, gap: brain.gap, mode: 'playing' });
  } else if (name === 'kitchen') {
    hud.startRun();
    state.distance = 1460; state.score = 12480; state.corn = 19; state.lives = 2;
    brain.gap = 3.4; brain.laneX = 0.4;
    spawner.distanceNow = 1460;
    spawner.place('oven', 2.3, 1464.6);
    spawner.place('hangingKnife', 0, 1463.6);
    spawner.place('hayBale', -2.3, 1469);
    state.duckTimer = 1;
    turkey.group.position.set(0, 0, 0);
    animateTurkey(turkey, 2.2, { ducking: true });
    farmer.group.position.set(0.95, 0, 1.7);
    animateFarmer(farmer, 5.1, false);
    farmer.bubble.userData.draw('!');
    world.update(0, 1460);
    hud.showBanner('THE KITCHEN', 9999);
    hud.update({ ...state, gap: brain.gap, mode: 'playing' });
  } else if (name === 'end') {
    state.distance = 2000; state.score = 15230; state.corn = 23; state.lives = 2; state.nearMisses = 9;
    brain.gap = 8.5; brain.laneX = 1.2;
    turkey.group.position.set(0, 0.55, 0);
    animateTurkey(turkey, 1.9, { airborne: true });
    farmer.group.position.set(-3.6, 0, 1.4);
    farmer.group.scale.setScalar(0.9);
    animateFarmer(farmer, 0.4, true);
    world.update(0, 1995);
    world.setStage(0); // freedom reads golden: fields beyond the gate
    hud.showEnd(true, state);
  }
  renderer.render(scene, camera);
}

// ---------- main loop ----------
const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, clock.getDelta());
  if (shotMode) return; // poseShot already rendered the frozen frame
  handleIntents();
  if (state.mode === 'playing') {
    updatePlaying(dt);
    poseActors(dt);
  } else if (state.mode === 'title') {
    state.phase += dt * 4.2;
    world.update(3.2 * dt, 24);
    turkey.group.position.set(0, 0, 0);
    turkey.group.rotation.y = 0; // title screen: the hero faces the viewer
    animateTurkey(turkey, state.phase, {});
    farmer.group.position.set(2.1, 0, 4.3);
    farmer.group.rotation.y = 0;
    animateFarmer(farmer, state.phase * 1.02, false);
    camera.position.set(0, camera.aspect < 1 ? 3.9 : 3.35, camera.aspect < 1 ? 10.8 : 8.8);
    camera.lookAt(0, 0.95, -8);
  } else if (state.mode === 'caught' || state.mode === 'escaped') {
    state.endTimer -= dt;
    state.phase += dt * 3;
    if (state.mode === 'escaped') {
      turkey.group.position.y = Math.abs(Math.sin(state.phase * 1.4)) * 0.4;
      animateTurkey(turkey, state.phase, { airborne: true });
    }
    poseActors(dt);
    if (state.endTimer <= 0 && !loop.endShown) {
      loop.endShown = true;
      hud.showEnd(state.mode === 'escaped', state);
    }
  } else if (state.mode === 'paused') {
    // render the frozen frame only
  }
  updateFeathers(dt);
  hud.tick(dt);
  renderer.render(scene, camera);
}

hud.showTitle(best);
if (shotMode) poseShot(shotMode);
loop();
