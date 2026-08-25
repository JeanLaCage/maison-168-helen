import * as THREE from 'three';
import { house, levels } from './house-model.js';

const $ = (id) => document.getElementById(id);
const hud = $('hud'), where = $('where'), tip = $('tip'), diag = $('diag');

/* ═══════════════════════ rendu ═══════════════════════ */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = false;
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8fb4d6);
scene.add(house);

scene.add(new THREE.HemisphereLight(0xe2ecff, 0x6a6152, 2.5));
const sun = new THREE.DirectionalLight(0xfff3e2, 2.6);
sun.position.set(-22, 30, -14);
scene.add(sun);
const fill = new THREE.DirectionalLight(0xc9dcff, 0.9);
fill.position.set(16, 12, 22);
scene.add(fill);

/* ═══════════════════════ joueur ═══════════════════════ */
const player = new THREE.Group();
scene.add(player);
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.05, 500);
camera.position.set(0, 1.65, 0);
player.add(camera);

const lamp = new THREE.PointLight(0xfff0dd, 6, 12, 1.7);
camera.add(lamp);

for (let i = 0; i < 2; i++) {
  const c = renderer.xr.getController(i);
  const lg = new THREE.BufferGeometry().setFromPoints(
    [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)]);
  const ray = new THREE.Line(lg,
    new THREE.LineBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.5 }));
  ray.scale.z = 1.2;
  c.add(ray);
  player.add(c);
  const grip = renderer.xr.getControllerGrip(i);
  grip.add(new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.05, 0.11),
    new THREE.MeshStandardMaterial({ color: 0x2b3038, roughness: 0.7 })));
  player.add(grip);
}

/* ══════════════ collisions : boîtes englobantes du modèle ══════════════ */
house.updateMatrixWorld(true);
// les vantaux de porte et les vitres des deux portes extérieures se traversent ;
// les vitrages de fenêtre, eux, bloquent — on ne sort pas par une fenêtre.
const NO_SOLID = /_leaf$|^porte\d_glass$|^humain_|^toit_|^poutre/;
const NO_GROUND = /^humain_/;

const boxes = [];
for (const g of Object.values(levels)) {
  for (const m of g.children) {
    if (!m.isMesh) continue;
    const bb = new THREE.Box3().setFromObject(m);
    boxes.push({
      min: bb.min, max: bb.max,
      solid: !NO_SOLID.test(m.name),
      ground: !NO_GROUND.test(m.name),
      s: 0
    });
  }
}

const CELL = 2.0;
const cells = new Map();
for (const b of boxes) {
  const i0 = Math.floor(b.min.x / CELL), i1 = Math.floor(b.max.x / CELL);
  const j0 = Math.floor(b.min.z / CELL), j1 = Math.floor(b.max.z / CELL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const k = i + ',' + j;
    let a = cells.get(k);
    if (!a) cells.set(k, a = []);
    a.push(b);
  }
}
let stamp = 0;
const hits = [];
function query(x0, z0, x1, z1) {
  hits.length = 0; stamp++;
  const i0 = Math.floor(x0 / CELL), i1 = Math.floor(x1 / CELL);
  const j0 = Math.floor(z0 / CELL), j1 = Math.floor(z1 / CELL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const a = cells.get(i + ',' + j);
    if (!a) continue;
    for (const b of a) if (b.s !== stamp) { b.s = stamp; hits.push(b); }
  }
  return hits;
}

const R_BODY = 0.21;   // demi-largeur du corps
const H_BODY = 1.75;   // hauteur prise en compte pour les obstacles
const KNEE   = 0.32;   // sous cette hauteur, un obstacle s'enjambe
const STEP   = 0.42;   // marche maximale franchissable vers le haut

function groundAt(x, z, fromY) {
  let best = -Infinity;
  const list = query(x - 0.04, z - 0.04, x + 0.04, z + 0.04);
  for (let i = 0; i < list.length; i++) {
    const b = list[i];
    if (!b.ground) continue;
    if (x < b.min.x - 0.04 || x > b.max.x + 0.04) continue;
    if (z < b.min.z - 0.04 || z > b.max.z + 0.04) continue;
    if (b.max.y <= fromY + STEP && b.max.y > best) best = b.max.y;
  }
  return best;
}

function resolve(p) {
  for (let it = 0; it < 4; it++) {
    let moved = false;
    const lo = p.y + KNEE, hi = p.y + H_BODY;
    const list = query(p.x - R_BODY, p.z - R_BODY, p.x + R_BODY, p.z + R_BODY);
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (!b.solid || b.max.y <= lo || b.min.y >= hi) continue;
      const dx0 = (p.x + R_BODY) - b.min.x;
      const dx1 = b.max.x - (p.x - R_BODY);
      const dz0 = (p.z + R_BODY) - b.min.z;
      const dz1 = b.max.z - (p.z - R_BODY);
      if (dx0 <= 0 || dx1 <= 0 || dz0 <= 0 || dz1 <= 0) continue;
      const m = Math.min(dx0, dx1, dz0, dz1);
      if (m === dx0) p.x -= dx0;
      else if (m === dx1) p.x += dx1;
      else if (m === dz0) p.z -= dz0;
      else p.z += dz1;
      moved = true;
    }
    if (!moved) break;
  }
}

/* ═══════ fusion des géométries par matériau (tenue en images/s) ═══════ */
function mergeLevel(g) {
  const byMat = new Map();
  const kids = g.children.slice();
  for (const m of kids) {
    if (!m.isMesh) continue;
    const src = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    src.applyMatrix4(m.matrix);
    let a = byMat.get(m.material);
    if (!a) byMat.set(m.material, a = []);
    a.push(src);
  }
  for (const m of kids) g.remove(m);
  for (const [mat, geos] of byMat) {
    let n = 0;
    for (const gg of geos) n += gg.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    let o = 0;
    for (const gg of geos) {
      pos.set(gg.attributes.position.array, o * 3);
      if (gg.attributes.normal) nor.set(gg.attributes.normal.array, o * 3);
      o += gg.attributes.position.count;
      gg.dispose();
    }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    bg.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    bg.computeBoundingSphere();
    const mesh = new THREE.Mesh(bg, mat);
    mesh.name = g.name + '_fusion';
    g.add(mesh);
  }
}
let meshCount = 0, drawCount = 0;
for (const g of Object.values(levels)) { meshCount += g.children.length; mergeLevel(g); }
for (const g of Object.values(levels)) drawCount += g.children.length;

/* ═══════════════════════ visibilité ═══════════════════════ */
const VIEWS = [
  { n: 'Tout', keys: ['sous_sol', 'rez_de_chaussee', 'solarium', 'escalier', 'exterieur', 'poutres'] },
  { n: 'Rez-de-chaussée', keys: ['rez_de_chaussee', 'solarium', 'escalier', 'exterieur', 'poutres'] },
  { n: 'Sous-sol', keys: ['sous_sol', 'escalier'] },
];
let viewIdx = 0, beamsOn = true, roofOn = true, landOn = true;

function applyView() {
  const keys = VIEWS[viewIdx].keys;
  for (const [k, g] of Object.entries(levels)) {
    if (k === 'toit' || k === 'terrain') continue;
    g.visible = keys.indexOf(k) >= 0 && (k !== 'poutres' || beamsOn);
  }
  if (levels.toit) levels.toit.visible = roofOn;
  if (levels.terrain) levels.terrain.visible = landOn;
  $('view').textContent = 'Vue : ' + VIEWS[viewIdx].n;
  $('roof').setAttribute('aria-pressed', String(roofOn));
  $('beams').setAttribute('aria-pressed', String(beamsOn));
  $('land').setAttribute('aria-pressed', String(landOn));
}

/* ═══════════════════════ points de départ ═══════════════════════
   Coordonnées du modèle (mètres) : X ouest→est, Z façade→arrière,
   Y = plancher. Sous-sol 0 · rez-de-chaussée 2,40 · terrain 1,55
   · palier d'entrée 1,88. La hauteur exacte est de toute façon
   recalée sur le sol trouvé sous les pieds.                       */
const OFF = house.position;
const SPOTS = [
  { n: 'Salon',              p: [1.90, 2.40, 3.20],   y: -90 },
  { n: 'Entrée / vestibule', p: [4.22, 1.88, 1.00],   y: 180 },
  { n: 'Cuisine',            p: [6.80, 2.40, 3.30],   y: 0 },
  { n: 'Boudoir',            p: [5.20, 2.40, 6.10],   y: 0 },
  { n: 'Chambre principale', p: [11.70, 2.40, 2.00],  y: 180 },
  { n: 'Chambre 2',          p: [11.50, 2.40, 6.40],  y: 0 },
  { n: 'Salle de bains',     p: [8.40, 2.40, 6.40],   y: 0 },
  { n: 'Solarium',           p: [2.10, 2.40, 10.30],  y: 0 },
  { n: 'Sous-sol',           p: [2.00, 0.00, 2.00],   y: 180 },
  { n: 'Devant la maison',   p: [6.80, 1.55, -4.00],  y: 180 },
  { n: 'Cour et piscine',    p: [11.20, 1.55, 17.00], y: 0 },
];
let spotIdx = 0, vy = 0;
const tmpCam = new THREE.Vector3();

function goTo(i) {
  spotIdx = (i % SPOTS.length + SPOTS.length) % SPOTS.length;
  const s = SPOTS[spotIdx];
  const x = s.p[0] + OFF.x, z = s.p[2] + OFF.z;
  let y = s.p[1] + OFF.y;
  const g = groundAt(x, z, y + 1.0);
  if (g > -Infinity) y = g;
  player.position.set(0, 0, 0);
  player.rotation.set(0, THREE.MathUtils.degToRad(s.y), 0);
  yaw = player.rotation.y;
  player.updateMatrixWorld(true);
  camera.getWorldPosition(tmpCam);          // décalage tête ↔ origine du repère
  player.position.set(x - tmpCam.x, y, z - tmpCam.z);
  player.updateMatrixWorld(true);
  vy = 0;
  where.textContent = s.n;
}

/* ═══════════════════════ entrées ═══════════════════════ */
const keys = {};
let yaw = 0, pitch = 0, locked = false;
addEventListener('keydown', (e) => { keys[e.code] = true; });
addEventListener('keyup', (e) => { keys[e.code] = false; });
renderer.domElement.addEventListener('click', () => {
  if (!renderer.xr.isPresenting && renderer.domElement.requestPointerLock)
    renderer.domElement.requestPointerLock();
});
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === renderer.domElement;
});
addEventListener('mousemove', (e) => {
  if (!locked) return;
  yaw -= e.movementX * 0.0022;
  pitch = Math.max(-1.45, Math.min(1.45, pitch - e.movementY * 0.0022));
});
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

const prevBtn = { left: {}, right: {}, none: {} };
const dz = (v) => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84);
let mvx = 0, mvz = 0, turnAx = 0, sprint = 0;

function onButton(hand, i) {
  if (i === 3) { goTo(spotIdx); return; }
  if (hand === 'right' && i === 4) { roofOn = !roofOn; applyView(); }
  else if (hand === 'right' && i === 5) { goTo(spotIdx + 1); }
  else if (hand === 'left' && i === 4) { beamsOn = !beamsOn; applyView(); }
  else if (hand === 'left' && i === 5) { viewIdx = (viewIdx + 1) % VIEWS.length; applyView(); }
}

function readXR() {
  mvx = 0; mvz = 0; turnAx = 0; sprint = 0;
  const s = renderer.xr.getSession();
  if (!s) return;
  for (const src of s.inputSources) {
    const gp = src.gamepad;
    if (!gp) continue;
    const h = prevBtn[src.handedness] ? src.handedness : 'none';
    const ax = gp.axes;
    const sx = ax.length > 2 ? ax[2] : (ax[0] || 0);
    const sy = ax.length > 3 ? ax[3] : (ax[1] || 0);
    if (h === 'left') { mvx = dz(sx); mvz = dz(sy); }
    else if (h === 'right') { turnAx = dz(sx); }
    const b = gp.buttons;
    if (b[0] && b[0].value > sprint) sprint = b[0].value;
    const prev = prevBtn[h];
    for (let i = 0; i < b.length; i++) {
      if (b[i].pressed && !prev[i]) onButton(h, i);
      prev[i] = b[i].pressed;
    }
  }
}

function readKeys() {
  let f = 0, r = 0;
  if (keys.KeyW || keys.KeyZ || keys.ArrowUp) f += 1;
  if (keys.KeyS || keys.ArrowDown) f -= 1;
  if (keys.KeyD || keys.ArrowRight) r += 1;
  if (keys.KeyA || keys.KeyQ || keys.ArrowLeft) r -= 1;
  mvx = r; mvz = -f;
  sprint = (keys.ShiftLeft || keys.ShiftRight) ? 1 : 0;
  turnAx = 0;
}

/* ═══════════════════════ boucle ═══════════════════════ */
const UP = new THREE.Vector3(0, 1, 0);
const clock = new THREE.Clock();
const camW = new THREE.Vector3();
const fwd = new THREE.Vector3(), right = new THREE.Vector3();
const p = new THREE.Vector3();
let bx = 0, bz = 0;

function turnBy(a) {
  camera.getWorldPosition(camW);
  const dx = player.position.x - camW.x, dzz = player.position.z - camW.z;
  const c = Math.cos(a), s = Math.sin(a);
  player.position.x = camW.x + dx * c + dzz * s;
  player.position.z = camW.z - dx * s + dzz * c;
  player.rotation.y += a;
  player.updateMatrixWorld(true);
}

function tick() {
  const dt = Math.min(0.06, clock.getDelta());
  const xr = renderer.xr.isPresenting;
  if (xr) readXR(); else readKeys();

  if (!xr) {
    player.rotation.y = yaw;
    camera.rotation.set(pitch, 0, 0);
    camera.position.set(0, 1.65, 0);
    player.updateMatrixWorld(true);
  } else if (turnAx) {
    turnBy(-turnAx * 2.0 * dt);
  }

  camera.getWorldDirection(fwd);
  fwd.y = 0;
  if (fwd.lengthSq() < 1e-8) fwd.set(0, 0, -1);
  fwd.normalize();
  right.crossVectors(fwd, UP).normalize();

  camera.getWorldPosition(camW);
  p.set(camW.x, player.position.y, camW.z);
  bx = p.x; bz = p.z;

  if (mvx || mvz) {
    const speed = 1.7 + sprint * 2.2;
    p.addScaledVector(fwd, -mvz * speed * dt);
    p.addScaledVector(right, mvx * speed * dt);
  }
  resolve(p);

  const g = groundAt(p.x, p.z, p.y);
  if (g === -Infinity) {
    p.x = bx; p.z = bz;                       // pas de sol : on ne va pas plus loin
  } else if (g > p.y) {
    p.y = g; vy = 0;                          // on monte une marche
  } else if (g < p.y - 0.004) {
    vy -= 16 * dt;                            // on tombe
    p.y = Math.max(g, p.y + vy * dt);
    if (p.y <= g + 1e-6) { p.y = g; vy = 0; }
  } else { p.y = g; vy = 0; }

  player.position.x += p.x - camW.x;
  player.position.z += p.z - camW.z;
  player.position.y = p.y;
  player.updateMatrixWorld(true);

  renderer.render(scene, camera);
}
renderer.setAnimationLoop(tick);

/* ═══════════════════════ interface ═══════════════════════ */
$('view').onclick  = () => { viewIdx = (viewIdx + 1) % VIEWS.length; applyView(); };
$('roof').onclick  = () => { roofOn = !roofOn; applyView(); };
$('beams').onclick = () => { beamsOn = !beamsOn; applyView(); };
$('land').onclick  = () => { landOn = !landOn; applyView(); };
$('spot').onclick  = () => goTo(spotIdx + 1);

const vrBtn = $('vr');
vrBtn.onclick = async () => {
  if (renderer.xr.isPresenting) { renderer.xr.getSession().end(); return; }
  try {
    vrBtn.textContent = 'ouverture…';
    const session = await navigator.xr.requestSession('immersive-vr', {
      optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking', 'layers']
    });
    await renderer.xr.setSession(session);
  } catch (e) {
    vrBtn.textContent = 'Entrer en VR';
    diag.textContent = 'échec : ' + e.message;
  }
};
renderer.xr.addEventListener('sessionstart', () => {
  vrBtn.textContent = 'Quitter la VR';
  try { renderer.xr.setFoveation(0.85); } catch (e) {}
  goTo(spotIdx);
});
renderer.xr.addEventListener('sessionend', () => { vrBtn.textContent = 'Entrer en VR'; });

applyView();
goTo(0);

const bootEl = $('boot');
if (bootEl) bootEl.remove();
hud.style.display = 'flex';
tip.style.display = 'block';
diag.style.display = 'block';
where.style.display = 'block';

const base = meshCount + ' pièces → ' + drawCount + ' lots · ' + location.protocol;
const hint = location.protocol === 'file:'
  ? ' — ouvre la page en https:// pour la VR'
  : '';
diag.textContent = base;
if (!('xr' in navigator)) {
  diag.textContent = base + ' · WebXR indisponible (navigator.xr absent)' + hint;
} else {
  navigator.xr.isSessionSupported('immersive-vr')
    .then((ok) => {
      vrBtn.disabled = !ok;
      diag.textContent = base + ' · immersive-vr : ' + (ok ? 'OK' : 'refusé' + hint);
    })
    .catch((e) => { diag.textContent = base + ' · ' + e.message; });
}
