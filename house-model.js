import * as THREE from 'three';

// ── 168 Rue Helen — 1955 bungalow (plain-pied) + sous-sol fini + solarium arrière
// X = 0..13.71 ouest→est,  Z = 0..7.95 façade nord (Rue Helen)→arrière sud,  Y = haut. Mètres.
//
// Rez-de-chaussée : plan ouvert (salon · entrée · cuisine · boudoir) et SEULEMENT
// 3 pièces fermées — chambre principale (coin N-E), chambre 2 (coin S-E) et
// la salle de bains, en face de la cuisine, une seule fenêtre.
// PORTE 1 et PORTE 2 donnent sur un palier abaissé de 0,52 m ; on remonte 3 marches.
// Derrière la PORTE 2 : à gauche (est) l'escalier du sous-sol, à droite (ouest)
// les 3 marches vers le plancher de la cuisine — deux escaliers côte à côte.

export const DIM = {
  W: 13.71, D: 7.95,
  vW: 4.27, vD: 4.88,
  extT: 0.25, intT: 0.12,
  bsmH: 2.15, mainH: 2.60,
  slab: 0.25,
};
const { W, D, vW, vD, extT, intT, bsmH, mainH, slab } = DIM;

const Y_BSM = 0;
const Y_MAIN = bsmH + slab;      // 2.40
const Y_TOP = Y_MAIN + mainH;    // 5.00
const DROP = 0.52;               // paliers d'entrée sous le plancher principal
const Y_LAND = Y_MAIN - DROP;    // 1.88

// paliers / cages
const L1 = { x0: 3.75, x1: 4.69, z1: 1.35, zs: 2.19 };            // PORTE 1 : palier + 3 marches
const L2 = { x0: 8.30, x1: 9.90, z1: 1.60 };                       // PORTE 2 : palier
const KS = { x0: 8.36, x1: 9.00, z0: 1.60, z1: 2.44 };             // 3 marches vers la cuisine
const ST = { x0: 8.88, x1: 9.96, z0: 1.55, z1: 3.96 };             // cage d'escalier du sous-sol
const Z_W3 = 4.05;                                                 // mur central W3 (faîte du plafond cathédrale)
const H_RIDGE = 3.90;                                              // hauteur du faîte au-dessus du plancher
const SW = { x0: 8.94, x1: 9.90 };                                 // trémie dans la dalle

// ── géométrie de toiture, source unique : plafonds, pignons, murs et plans de toit
// dérivent tous de ces valeurs, donc la sous-face du toit EST la ligne de plafond.
const T_ROOF = 0.16;                                  // épaisseur des plans de toit
const Z_RIDGE = D / 2;                                // faîte au milieu de la profondeur
const P_ROOF = (H_RIDGE - mainH) / Z_RIDGE;           // pente maison
const HALF_ROOF = (T_ROOF / 2) * Math.hypot(1, P_ROOF);
const S_MID = vW / 2;                                 // faîte du solarium (nord-sud)
const P_SOL = (H_RIDGE - mainH) / S_MID;              // pente solarium

export const MAT = {
  plaster:  new THREE.MeshStandardMaterial({ name: 'plaster',  color: 0xe9e4da, roughness: 0.92, metalness: 0 }),
  siding:   new THREE.MeshStandardMaterial({ name: 'siding',   color: 0x7b4526, roughness: 0.78, metalness: 0 }),
  masonry:  new THREE.MeshStandardMaterial({ name: 'masonry',  color: 0x9a4d38, roughness: 0.88, metalness: 0 }),
  concrete: new THREE.MeshStandardMaterial({ name: 'concrete', color: 0xa8a49c, roughness: 0.95, metalness: 0 }),
  woodTrim: new THREE.MeshStandardMaterial({ name: 'woodTrim', color: 0xa8703a, roughness: 0.6,  metalness: 0 }),
  floor:    new THREE.MeshStandardMaterial({ name: 'floor',    color: 0xc79a63, roughness: 0.65, metalness: 0 }),
  grass:    new THREE.MeshStandardMaterial({ name: 'grass',    color: 0x6d8a4f, roughness: 0.98, metalness: 0 }),
  asphalt:  new THREE.MeshStandardMaterial({ name: 'asphalt',  color: 0x4b4a47, roughness: 0.95, metalness: 0 }),
  water:    new THREE.MeshStandardMaterial({ name: 'water',    color: 0x3e88a6, roughness: 0.12, metalness: 0.1 }),
  roof:     new THREE.MeshStandardMaterial({ name: 'roof',     color: 0x4a3a2f, roughness: 0.9,  metalness: 0 }),
  soffit:   new THREE.MeshStandardMaterial({ name: 'soffit',   color: 0xc9b98f, roughness: 0.85, metalness: 0 }),
  beam:     new THREE.MeshStandardMaterial({ name: 'beam',     color: 0x8a5324, roughness: 0.62, metalness: 0 }),
  glass:    new THREE.MeshStandardMaterial({ name: 'glass',    color: 0x9fc4cc, roughness: 0.1,  metalness: 0.15, transparent: true, opacity: 0.28 }),
};

const group = new THREE.Group();
group.name = 'maison_168_rue_helen';

const LEVELS = {};
for (const n of ['sous_sol', 'rez_de_chaussee', 'solarium', 'escalier', 'exterieur', 'poutres', 'toit', 'terrain']) {
  const g = new THREE.Group(); g.name = n; group.add(g); LEVELS[n] = g;
}
export const levels = LEVELS;
let bucket = LEVELS.rez_de_chaussee;
const into = (n) => { bucket = LEVELS[n]; };

function box(name, mat, x0, x1, y0, y1, z0, z1) {
  const w = x1 - x0, h = y1 - y0, d = z1 - z0;
  if (w <= 0.0005 || h <= 0.0005 || d <= 0.0005) return null;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.name = name;
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  m.castShadow = true; m.receiveShadow = true;
  bucket.add(m);
  return m;
}

/** Mur orthogonal percé d'ouvertures.
 *  axis 'x' → suit X, centré sur Z=pos ; axis 'z' → suit Z, centré sur X=pos.
 *  openings: {at, w, sill, top, type:'win'|'door'|'open'} (sill/top relatifs à y0) */
function wall(o) {
  const { axis, pos, from, to, y0, h, t, mat, name } = o;
  const ops = (o.openings || []).slice().sort((a, b) => a.at - b.at);
  const p0 = pos - t / 2, p1 = pos + t / 2;
  const put = (n, a, b, ya, yb) =>
    axis === 'x' ? box(n, mat, a, b, ya, yb, p0, p1) : box(n, mat, p0, p1, ya, yb, a, b);

  let cur = from, i = 0;
  for (const op of ops) {
    const a = op.at - op.w / 2, b = op.at + op.w / 2;
    put(`${name}_pier${i}`, cur, a, y0, y0 + h);
    const sill = op.sill || 0, top = op.top == null ? h : op.top;
    if (sill > 0.001) put(`${name}_sill${i}`, a, b, y0, y0 + sill);
    if (top < h - 0.001) put(`${name}_lintel${i}`, a, b, y0 + top, y0 + h);
    fillOpening(axis, pos, t, a, b, y0 + sill, y0 + top, op.type || 'win', `${name}_${i}`);
    cur = b; i++;
  }
  put(`${name}_pier${i}`, cur, to, y0, y0 + h);
}

function fillOpening(axis, pos, t, a, b, ya, yb, type, name) {
  if (type === 'open') return;
  const f = 0.07;
  const paneT = type === 'door' ? 0.05 : 0.02;
  const fT = Math.min(t * 0.75, 0.1);
  const put = (n, mat, ca, cb, y0, y1, th) =>
    axis === 'x' ? box(n, mat, ca, cb, y0, y1, pos - th / 2, pos + th / 2)
                 : box(n, mat, pos - th / 2, pos + th / 2, y0, y1, ca, cb);

  put(`${name}_jambA`, MAT.woodTrim, a, a + f, ya, yb, fT);
  put(`${name}_jambB`, MAT.woodTrim, b - f, b, ya, yb, fT);
  put(`${name}_head`, MAT.woodTrim, a, b, yb - f, yb, fT);
  if (ya > 0.02) put(`${name}_stool`, MAT.woodTrim, a, b, ya, ya + f, fT);

  if (type === 'door') {
    put(`${name}_leaf`, MAT.woodTrim, a + f, b - f, ya, yb - f, paneT);
  } else {
    const span = (b - f) - (a + f);
    const lights = Math.max(1, Math.round(span / 0.78));
    const lw = span / lights;
    for (let k = 0; k < lights; k++) {
      const ca = a + f + k * lw, cb = ca + lw;
      put(`${name}_glass${k}`, MAT.glass, ca + 0.03, cb - 0.03, ya + f, yb - f, paneT);
      if (k) put(`${name}_mullion${k}`, MAT.woodTrim, ca - 0.04, ca + 0.04, ya + f, yb - f, fT);
    }
  }
}

/** hauteur du plafond cathédrale à une profondeur Z donnée */
function ceilAt(z) {
  return H_RIDGE - P_ROOF * Math.abs(z - Z_RIDGE);
}
/** plafond du solarium (faîte nord-sud) */
function solCeilAt(x) {
  return H_RIDGE - P_SOL * Math.abs(x - S_MID);
}

/** couronnement lisse : le dessus du mur suit exactement la pente du plafond */
function slopedTop(name, xc, zFrom, zTo, t, mat) {
  const pts = [[zFrom, ceilAt(zFrom) - mainH]];
  if (zFrom < Z_RIDGE && Z_RIDGE < zTo) pts.push([Z_RIDGE, H_RIDGE - mainH]);
  pts.push([zTo, ceilAt(zTo) - mainH]);
  if (!pts.some(p => p[1] > 0.01)) return;
  const shape = new THREE.Shape();
  shape.moveTo(-zFrom, 0);
  for (const [z, h] of pts) shape.lineTo(-z, h);
  shape.lineTo(-zTo, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false });
  const m = new THREE.Mesh(geo, mat);
  m.name = name + '_pignon';
  m.rotation.y = Math.PI / 2;
  m.position.set(xc - t / 2, Y_MAIN + mainH, 0);
  m.castShadow = true; m.receiveShadow = true;
  bucket.add(m);
}

/** porte extérieure dans le mur de façade, seuil au niveau du palier abaissé */
function exteriorDoor(name, cx, w, h) {
  const a = cx - w / 2, b = cx + w / 2, f = 0.075;
  const z0 = 0.125 - 0.03, z1 = 0.125 + 0.03;
  box(`${name}_jambA`, MAT.woodTrim, a, a + f, Y_LAND, Y_LAND + h, 0, extT);
  box(`${name}_jambB`, MAT.woodTrim, b - f, b, Y_LAND, Y_LAND + h, 0, extT);
  box(`${name}_head`, MAT.woodTrim, a, b, Y_LAND + h - f, Y_LAND + h, 0, extT);
  box(`${name}_leaf`, MAT.woodTrim, a + f, b - f, Y_LAND, Y_LAND + h - f, z0, z1);
  box(`${name}_glass`, MAT.glass, a + f + 0.12, b - f - 0.12, Y_LAND + 0.95, Y_LAND + h - 0.22, z0 - 0.01, z1 + 0.01);
}

/* ───────────────────────── dalles ───────────────────────── */
into('sous_sol');
box('slab_basement', MAT.concrete, 0, W, Y_BSM - slab, Y_BSM, 0, D);

into('rez_de_chaussee');
const band = (tag, z0, z1, spans) =>
  spans.forEach(([a, b], i) => box(`slab_${tag}_${i}`, MAT.floor, a, b, bsmH, Y_MAIN, z0, z1));
band('a', 0, KS.z0,   [[0, L1.x0], [L1.x1, L2.x0], [L2.x1, W]]);
band('b', KS.z0, L1.zs, [[0, L1.x0], [L1.x1, KS.x0], [SW.x1, W]]);
band('c', L1.zs, KS.z1, [[0, KS.x0], [SW.x1, W]]);
band('d', KS.z1, ST.z1, [[0, SW.x0], [SW.x1, W]]);
band('e', ST.z1, D,    [[0, W]]);
// paliers abaissés
box('palier_porte1', MAT.floor, L1.x0, L1.x1, Y_LAND - slab, Y_LAND, 0, L1.z1);
box('palier_porte2', MAT.floor, L2.x0, L2.x1, Y_LAND - slab, Y_LAND, 0, L2.z1);

into('solarium');
box('slab_solarium', MAT.floor, 0, vW, bsmH, Y_MAIN, D, D + vD);
box('stem_solarium_w', MAT.concrete, 0, extT, 1.55, bsmH, D, D + vD);
box('stem_solarium_e', MAT.concrete, vW - extT, vW, 1.55, bsmH, D, D + vD);
box('stem_solarium_s', MAT.concrete, 0, vW, 1.55, bsmH, D + vD - extT, D + vD);

/* ─────────────────── sous-sol — murs extérieurs ─────────────────── */
into('sous_sol');
const bw = { y0: Y_BSM, h: bsmH, t: extT, mat: MAT.concrete };
wall({ ...bw, axis: 'x', pos: extT / 2, from: 0, to: W, name: 'bsm_wall_north', openings: [
  { at: 3.00, w: 1.00, sill: 1.55, top: 2.00 },
  { at: 4.22, w: 0.86, sill: 1.63, top: bsmH, type: 'open' },   // sous la PORTE 1
  { at: 7.20, w: 1.00, sill: 1.55, top: 2.00 },
  { at: 9.25, w: 0.98, sill: 1.63, top: bsmH, type: 'open' },   // sous la PORTE 2
  { at: 11.90, w: 1.00, sill: 1.55, top: 2.00 },
]});
wall({ ...bw, axis: 'x', pos: D - extT / 2, from: 0, to: W, name: 'bsm_wall_south', openings: [
  { at: 2.20, w: 1.00, sill: 1.55, top: 2.00 },
  { at: 5.30, w: 1.00, sill: 1.55, top: 2.00 },
  { at: 9.30, w: 1.00, sill: 1.55, top: 2.00 },
]});
wall({ ...bw, axis: 'z', pos: extT / 2, from: 0, to: D, name: 'bsm_wall_west', openings: [
  { at: 2.20, w: 1.00, sill: 1.55, top: 2.00 },
  { at: 5.90, w: 1.00, sill: 1.55, top: 2.00 },
]});
wall({ ...bw, axis: 'z', pos: W - extT / 2, from: 0, to: D, name: 'bsm_wall_east', openings: [
  { at: 1.60, w: 1.00, sill: 1.55, top: 2.00 },
  { at: 6.00, w: 1.00, sill: 1.55, top: 2.00 },
]});

/* ─────────────────── sous-sol — divisions ─────────────────── */
const bi = { y0: Y_BSM, h: bsmH, t: intT, mat: MAT.plaster };
wall({ ...bi, axis: 'x', pos: 4.07, from: extT, to: ST.x0, name: 'bsm_p_div_west', openings: [
  { at: 3.30, w: 1.70, sill: 0, top: 2.05, type: 'open' },
]});
wall({ ...bi, axis: 'x', pos: 4.07, from: ST.x1, to: W - extT, name: 'bsm_p_div_east', openings: [
  { at: 11.60, w: 0.85, sill: 0, top: 2.03, type: 'door' },
]});
wall({ ...bi, axis: 'z', pos: 6.43, from: extT, to: 4.07, name: 'bsm_p_atelier_east', openings: [
  { at: 2.20, w: 0.85, sill: 0, top: 2.03, type: 'door' },
]});
wall({ ...bi, axis: 'z', pos: ST.x0, from: extT, to: 4.07, name: 'bsm_p_stair_west', openings: [
  { at: 3.30, w: 0.85, sill: 0, top: 2.03, type: 'door' },
]});
wall({ ...bi, axis: 'z', pos: ST.x1, from: extT, to: 4.07, name: 'bsm_p_stair_east', openings: [
  { at: 2.10, w: 0.85, sill: 0, top: 2.03, type: 'door' },
]});
wall({ ...bi, axis: 'x', pos: 2.11, from: 6.43, to: ST.x0, name: 'bsm_p_bain_south', openings: [
  { at: 7.45, w: 0.80, sill: 0, top: 2.03, type: 'door' },
]});
wall({ ...bi, axis: 'z', pos: 7.47, from: 4.07, to: D - extT, name: 'bsm_p_chambre_west', openings: [
  { at: 5.60, w: 0.85, sill: 0, top: 2.03, type: 'door' },
]});
wall({ ...bi, axis: 'z', pos: 11.22, from: 4.07, to: D - extT, name: 'bsm_p_meca_west', openings: [
  { at: 6.30, w: 0.80, sill: 0, top: 2.03, type: 'door' },
]});

/* ─────────────────── rez-de-chaussée — murs extérieurs ─────────────────── */
into('rez_de_chaussee');
const H_NS = ceilAt(extT);          // hauteur des murs nord/sud : jusqu'au plafond
const mw = { y0: Y_MAIN, h: mainH, t: extT, mat: MAT.siding };
const mwNS = { ...mw, h: H_NS };
wall({ ...mwNS, axis: 'x', pos: extT / 2, from: 0, to: W, name: 'main_wall_north', openings: [
  { at: 1.85, w: 2.60, sill: 0.85, top: 2.35 },                 // salon — grande fenêtre panoramique
  { at: 4.22, w: 0.86, sill: 0, top: 1.63, type: 'open' },      // PORTE 1 (seuil au palier)
  { at: 6.60, w: 1.50, sill: 1.35, top: 2.15 },                 // cuisine — bandeau haut
  { at: 8.25, w: 0.85, sill: 0.30, top: 1.60 },                 // palier PORTE 2
  { at: 9.25, w: 0.98, sill: 0, top: 1.63, type: 'open' },      // PORTE 2 (seuil au palier)
  { at: 11.60, w: 2.20, sill: 0.90, top: 2.20 },                // chambre principale
]});
exteriorDoor('porte1', 4.22, 0.86, 2.15);
exteriorDoor('porte2', 9.25, 0.98, 2.15);
wall({ ...mwNS, axis: 'x', pos: D - extT / 2, from: 0, to: W, name: 'main_wall_south', openings: [
  { at: 2.20, w: 2.20, sill: 0, top: 2.25, type: 'open' },      // salon → solarium
  { at: 5.70, w: 2.00, sill: 0.90, top: 2.20 },                 // boudoir / salle à manger
  { at: 8.70, w: 0.90, sill: 1.40, top: 2.20 },                 // salle de bains (unique fenêtre)
  { at: 11.70, w: 2.00, sill: 0.90, top: 2.20 },                // chambre 2
]});
wall({ ...mw, axis: 'z', pos: extT / 2, from: 0, to: D, name: 'main_wall_west', openings: [
  { at: 3.85, w: 1.20, sill: 0.95, top: 2.25 },
  { at: 5.15, w: 1.20, sill: 0.95, top: 2.25 },
  { at: 6.45, w: 1.20, sill: 0.95, top: 2.25 },
]});
wall({ ...mw, axis: 'z', pos: W - extT / 2, from: 0, to: D, name: 'main_wall_east', openings: [
  { at: 1.85, w: 1.40, sill: 0.90, top: 2.20 },
  { at: 6.10, w: 1.40, sill: 0.90, top: 2.20 },
]});

// pignons : les murs extérieurs est et ouest montent en triangle jusqu'au faîte,
// exactement comme les cloisons intérieures suivent la pente du plafond
function extGable(name, xc, t, mat) {
  const yE = mainH, yR = H_RIDGE;                       // relatifs à Y_MAIN
  const sh = new THREE.Shape();
  sh.moveTo(0, yE);
  sh.lineTo(-Z_RIDGE, yR);
  sh.lineTo(-D, yE);
  sh.lineTo(-D, yE - 0.02);
  sh.lineTo(0, yE - 0.02);
  const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false });
  g.rotateY(Math.PI / 2);
  const m = new THREE.Mesh(g, mat);
  m.name = name;
  m.position.set(xc - t / 2, Y_MAIN, 0);
  m.castShadow = true; m.receiveShadow = true;
  bucket.add(m);
}
extGable('pignon_ouest', extT / 2, extT, MAT.siding);
extGable('pignon_est', W - extT / 2, extT, MAT.siding);

/* ─────────────────── rez-de-chaussée — divisions ───────────────────
   3 pièces fermées seulement : chambre principale, chambre 2, salle de bains.
   salon X .25–3.63 / Z .25–7.70            boudoir X 3.75–7.04 / Z 4.11–7.70 (10,8 pi × 11,9 pi)
   cuisine + entrée X 3.75–9.78 / Z .25–4.08 (ouvert)
   hall X 6.49–9.78 / Z 4.20–5.08 (ouvert)
   salle de bains X 7.16–9.78 / Z 5.20–7.70   chambre 2 X 8.77–13.46 / Z 5.20–7.70
   chambre principale X 9.90–13.46 / Z .25–4.08                                   */
const mi = { y0: Y_MAIN, h: mainH, t: intT, mat: MAT.plaster };

// W1 — mur nord-sud entre le salon et l'entrée ; s'arrête avant le mur arrière
wall({ ...mi, axis: 'z', pos: 3.69, from: extT, to: 5.24, name: 'W1_salon_est', openings: [] });
slopedTop('W1_salon_est', 3.69, extT, 5.24, intT, MAT.plaster);

// W2 — mur nord-sud à l'est de la PORTE 1 : forme le vestibule d'entrée
// mur sud du vestibule, avec sa porte : y3 = 6'7" depuis la face intérieure de la façade
const Z_VEST = extT + 2.007 + intT / 2;                       // 2,317
const X_W3_END = 5.573;                                       // bout ouest du mur central W3
const X_PL = X_W3_END - intT / 2;                             // cloison alignée sur ce bout
// W2 s'arrête à la cloison de la 2e porte
wall({ ...mi, axis: 'z', pos: 4.75, from: extT, to: Z_VEST + intT / 2, name: 'W2_vestibule_est', openings: [] });
slopedTop('W2_vestibule_est', 4.75, extT, Z_VEST + intT / 2, intT, MAT.plaster);
wall({ ...mi, h: ceilAt(Z_VEST + intT / 2), axis: 'x', pos: Z_VEST, from: 3.69, to: X_W3_END,
  name: 'W2b_vestibule_sud', openings: [
  { at: 4.22, w: 0.80, sill: 0, top: 2.03, type: 'door' },
]});
// cloison nord-sud alignée sur le bout du mur central : ferme le placard d'entrée
wall({ ...mi, axis: 'z', pos: X_PL, from: extT, to: Z_VEST + intT / 2, name: 'W2c_placard_est', openings: [] });
slopedTop('W2c_placard_est', X_PL, extT, Z_VEST + intT / 2, intT, MAT.plaster);

// W3 — mur central est-ouest : part de W2 (le salon et le vestibule restent ouverts
// de la façade au mur arrière) et monte jusqu'au faîte
wall({ y0: Y_MAIN, h: ceilAt(Z_W3 + intT / 2), t: intT, mat: MAT.plaster,
  axis: 'x', pos: Z_W3, from: X_W3_END, to: W - extT, name: 'W3_mur_central', openings: [
  { at: 10.60, w: 0.85, sill: 0, top: 2.03, type: 'door' },  // chambre principale
]});

// boudoir / salle de bains / chambres
wall({ ...mi, axis: 'z', pos: 7.10, from: Z_W3 + intT / 2, to: D - extT, name: 'main_p_boudoir_east', openings: [
  { at: 4.63, w: 0.92, sill: 0, top: 2.15, type: 'open' },   // P — passage vers le hall, à fleur de W3
  { at: 5.90, w: 0.80, sill: 0, top: 2.03, type: 'door' },   // T — porte de la salle de bains
]});
slopedTop('main_p_boudoir_east', 7.10, Z_W3 + intT / 2, D - extT, intT, MAT.plaster);
wall({ ...mi, h: ceilAt(5.14 + intT / 2), axis: 'x', pos: 5.14, from: 7.10, to: W - extT, name: 'main_p_hall_south', openings: [
  { at: 10.60, w: 0.85, sill: 0, top: 2.03, type: 'door' },  // chambre 2 — vis-à-vis la chambre principale
]});
wall({ ...mi, axis: 'z', pos: 9.84, from: 5.14, to: D - extT, name: 'main_p_bain_east', openings: [] });
slopedTop('main_p_bain_east', 9.84, 5.14, D - extT, intT, MAT.plaster);
wall({ ...mi, axis: 'z', pos: 9.84, from: extT, to: Z_W3 - intT / 2, name: 'main_p_chambre1_west', openings: [] });
slopedTop('main_p_chambre1_west', 9.84, extT, Z_W3 - intT / 2, intT, MAT.plaster);

/* ─────────────────── foyer + cheminée (coin nord-ouest du salon) ─────────────────── */
// parement de pierre peu saillant (~0,22 m), arrêté sous le manteau de bois à 1,45 m
box('fireplace_mass', MAT.masonry, extT, extT + 0.22, Y_MAIN, Y_MAIN + 1.45, 0.30, 2.25);
box('fireplace_mantel', MAT.woodTrim, extT, extT + 0.30, Y_MAIN + 1.45, Y_MAIN + 1.57, 0.22, 2.33);
box('fireplace_hearth', MAT.masonry, extT, extT + 0.62, Y_MAIN, Y_MAIN + 0.04, 0.45, 2.10);
box('fireplace_firebox', MAT.concrete, extT, extT + 0.14, Y_MAIN + 0.12, Y_MAIN + 0.98, 0.75, 1.80);
box('chimney_shaft', MAT.masonry, -0.82, extT - 0.06, Y_BSM - slab, Y_MAIN + H_RIDGE + 0.95, 0.30, 2.20);
box('chimney_corbel', MAT.masonry, -0.92, extT + 0.06, Y_MAIN + H_RIDGE + 0.20, Y_MAIN + H_RIDGE + 0.34, 0.20, 2.30);
box('chimney_cap', MAT.masonry, -0.96, extT + 0.10, Y_MAIN + H_RIDGE + 0.95, Y_MAIN + H_RIDGE + 1.11, 0.16, 2.34);
box('chimney_flue', MAT.concrete, -0.52, -0.06, Y_MAIN + H_RIDGE + 1.11, Y_MAIN + H_RIDGE + 1.42, 0.95, 1.55);
box('chimney_flue_hood', MAT.concrete, -0.68, 0.10, Y_MAIN + H_RIDGE + 1.42, Y_MAIN + H_RIDGE + 1.50, 0.80, 1.70);

/* ─────────────────── solarium (véranda 4 saisons) ─────────────────── */
into('solarium');
const H_SOL = mainH;                               // murs du solarium, même hauteur que la maison
const H_SOL_EW = solCeilAt(0.15);                  // murs est/ouest : jusqu'au plafond
const sw = { y0: Y_MAIN, h: H_SOL, t: 0.15, mat: MAT.siding };
const swEW = { ...sw, h: H_SOL_EW };
// six grands vitrages par face, sur un soubassement plein de 0,75 m (comme la photo)
const S_SILL = 0.75, S_HEAD = 2.32;
const bay = (n, x0, span) => {
  const light = (span - 0.24 - (n - 1) * 0.07) / n, out = [];
  for (let k = 0; k < n; k++)
    out.push({ at: x0 + 0.12 + light / 2 + k * (light + 0.07), w: light, sill: S_SILL, top: S_HEAD });
  return out;
};
wall({ ...swEW, axis: 'z', pos: 0.075, from: D, to: D + vD, name: 'sol_wall_west', openings: bay(6, D, vD) });
wall({ ...swEW, axis: 'z', pos: vW - 0.075, from: D, to: D + vD, name: 'sol_wall_east', openings: bay(6, D, vD) });
wall({ ...sw, axis: 'x', pos: D + vD - 0.075, from: 0, to: vW, name: 'sol_wall_south', openings: bay(6, 0, vW) });
box('sol_return_e', MAT.siding, vW - 0.15, vW, Y_MAIN, Y_MAIN + H_SOL_EW, D - extT, D);

// pignons du solarium : les murs nord et sud montent en triangle jusqu'au faîte
// (faîte nord-sud au milieu du solarium, à la même hauteur que celui de la maison)
const S_RIDGE = H_RIDGE;                   // le solarium monte au même faîte que la maison
function solGableWall(name, zPos, t, mat) {
  const sh = new THREE.Shape();
  sh.moveTo(0, H_SOL);
  sh.lineTo(S_MID, S_RIDGE);
  sh.lineTo(vW, H_SOL);
  sh.lineTo(vW, H_SOL - 0.02);
  sh.lineTo(0, H_SOL - 0.02);
  const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false });
  const m = new THREE.Mesh(g, mat);
  m.name = name;
  m.position.set(0, Y_MAIN, zPos);
  m.castShadow = true; m.receiveShadow = true;
  bucket.add(m);
}
solGableWall('sol_pignon_nord', D - extT + 0.035, extT - 0.07, MAT.plaster);
// pignon sud : deux vitrages triangulaires (A et B) de part et d'autre du poteau de faîte
solGableWall('sol_pignon_sud_vitrage', D + vD - 0.10, 0.06, MAT.glass);
box('sol_pignon_sud_poteau', MAT.woodTrim, S_MID - 0.055, S_MID + 0.055,
    Y_MAIN + H_SOL - 0.10, Y_MAIN + solCeilAt(S_MID - 0.055), D + vD - 0.13, D + vD - 0.01);
box('sol_pignon_sud_linteau', MAT.woodTrim, 0.15, vW - 0.15,
    Y_MAIN + H_SOL - 0.16, Y_MAIN + H_SOL, D + vD - 0.10, D + vD + 0.04);
for (const sgn of [-1, 1]) {
  const dx = S_MID, dy = S_RIDGE - H_SOL, len = Math.hypot(dx, dy);
  const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.13, 0.12), MAT.woodTrim);
  m.name = `sol_pignon_sud_rampant_${sgn < 0 ? 'ouest' : 'est'}`;
  m.rotation.z = -sgn * Math.atan2(dy, dx);
  // le rampant reste sous la sous-face du toit
  m.position.set(S_MID + sgn * dx / 2, Y_MAIN + H_SOL + dy / 2 - 0.065 / Math.cos(Math.atan2(dy, dx)),
                 D + vD - 0.07);
  m.castShadow = true; m.receiveShadow = true;
  bucket.add(m);
}

/* ─────────────────── poutres apparentes (couche escamotable) ─────────────────── */
into('poutres');
const BW = 0.17, BH = 0.28;                      // section des poutres
/** poutre inclinée suivant la pente du plafond, le long de Z */
function rafter(name, xc, zA, zB, yA, yB) {
  const dz = zB - zA, dy = yB - yA, len = Math.hypot(dz, dy);
  const m = new THREE.Mesh(new THREE.BoxGeometry(BW, BH, len), MAT.beam);
  m.name = name;
  m.rotation.x = -Math.atan2(dy, dz);
  m.position.set(xc, (yA + yB) / 2, (zA + zB) / 2);
  m.castShadow = true; m.receiveShadow = true;
  bucket.add(m);
}
const DROPB = (BH / 2) * Math.hypot(1, P_ROOF);   // dos du chevron affleurant le plafond
// poutre faîtière horizontale (la « bleue » de la photo) + sablière au sommet du mur W3
const RIDGE_W = 0.24, RIDGE_H = 0.42;              // maîtresse poutre : plus forte que les chevrons
const Y_RIDGE_BEAM = Y_MAIN + ceilAt(Z_W3 + RIDGE_W / 2);
box('poutre_faitiere', MAT.beam, extT, 9.84,
    Y_RIDGE_BEAM - RIDGE_H, Y_RIDGE_BEAM, Z_W3 - RIDGE_W / 2, Z_W3 + RIDGE_W / 2);
// chevrons apparents : versant nord sur toute la zone ouverte, versant sud jusqu'à la salle de bains
for (const x of [1.40, 2.54])
  rafter(`poutre_nord_${x}`, x, extT, Z_RIDGE,
    Y_MAIN + ceilAt(extT) - DROPB, Y_MAIN + H_RIDGE - DROPB);
// un chevron aligné sur la cloison W1 (x = 3,69 m) ; trois travées égales de chaque côté,
// entre le pignon ouest (x = 0,25) et la cloison du boudoir (x = 7,60) — rien au-delà
for (const x of [1.40, 2.54, 3.69, 4.827, 5.963])
  rafter(`poutre_sud_${x}`, x, Z_W3, D - extT,
    Y_MAIN + ceilAt(Z_W3) - DROPB, Y_MAIN + ceilAt(D - extT) - DROPB);
// solarium : faîte nord-sud + chevrons de part et d'autre
const Y_RIDGE_BEAM_S = Y_MAIN + solCeilAt(S_MID + RIDGE_W / 2);
box('poutre_solarium_faitiere', MAT.beam, S_MID - RIDGE_W / 2, S_MID + RIDGE_W / 2,
    Y_RIDGE_BEAM_S - RIDGE_H, Y_RIDGE_BEAM_S, D - extT, D + vD - 0.15);
// (pas de chevrons transversaux dans le solarium : seul le faîte est apparent)

/* ─────────────────── galerie + perrons ─────────────────── */
into('exterieur');
box('galerie_deck', MAT.woodTrim, vW, vW + 1.45, Y_MAIN - 0.08, Y_MAIN, D, D + 1.90);
for (let i = 0; i < 3; i++)
  box(`galerie_step${i}`, MAT.concrete, vW + 0.20, vW + 1.25,
      Y_MAIN - 0.08 - (i + 1) * 0.19, Y_MAIN - 0.08 - i * 0.19, D + 1.90 + i * 0.28, D + 1.90 + (i + 1) * 0.28);
for (let i = 0; i < 2; i++) {   // perron PORTE 1 (au niveau du palier)
  box(`perron1_step${i}`, MAT.concrete, L1.x0, L1.x1,
      Y_LAND - (i + 1) * 0.19, Y_LAND - i * 0.19, -0.30 - i * 0.32, 0);
}
for (let i = 0; i < 2; i++) {   // perron PORTE 2
  box(`perron2_step${i}`, MAT.concrete, 8.55, 9.95,
      Y_LAND - (i + 1) * 0.19, Y_LAND - i * 0.19, -0.28 - i * 0.30, 0);
}

/* ─────────────────── marches et escalier ─────────────────── */
into('escalier');
// PORTE 1 — 3 marches du palier vers le plancher principal
for (let i = 0; i < 3; i++) {
  const top = Y_LAND + (i + 1) * (DROP / 3);
  const z0 = L1.z1 + i * 0.28;
  box(`marches_porte1_${i}`, MAT.woodTrim, L1.x0, L1.x1, top - 0.20, top, z0, z0 + 0.28);
}
// PORTE 2 — 3 marches vers la cuisine (côté ouest du palier)
for (let i = 0; i < 3; i++) {
  const top = Y_LAND + (i + 1) * (DROP / 3);
  const z0 = KS.z0 + i * 0.28;
  box(`marches_cuisine_${i}`, MAT.woodTrim, KS.x0, KS.x1, top - 0.20, top, z0, z0 + 0.28);
}
// PORTE 2 — escalier du sous-sol (côté est du palier), 11 marches
const RISERS = 11, RISE = Y_LAND / RISERS, TREAD = 0.235;
const sx0 = SW.x0 + 0.04, sx1 = SW.x1 - 0.04;
for (let i = 1; i <= RISERS; i++) {
  const top = Y_LAND - i * RISE;
  const z0 = ST.z0 + 0.05 + (i - 1) * TREAD;
  box(`escalier_sous_sol_${i}`, MAT.woodTrim, sx0, sx1, top - 0.20, top, z0, z0 + TREAD);
}
// garde-corps : entre les deux volées, puis autour de la trémie
box('garde_entre_volees', MAT.woodTrim, KS.x1, KS.x1 + 0.09, Y_LAND, Y_LAND + 0.95, KS.z0, KS.z1);
box('garde_tremie_ouest', MAT.woodTrim, SW.x0 - 0.09, SW.x0, Y_MAIN, Y_MAIN + 0.95, KS.z1, ST.z1);
box('garde_tremie_sud', MAT.woodTrim, SW.x0 - 0.09, SW.x1, Y_MAIN, Y_MAIN + 0.95, ST.z1 - 0.09, ST.z1);
for (let i = 0; i < 3; i++)
  box(`garde_poteau_${i}`, MAT.woodTrim, SW.x0 - 0.11, SW.x0 + 0.02, Y_MAIN, Y_MAIN + 1.02,
      KS.z1 + i * 0.75, KS.z1 + 0.13 + i * 0.75);
{
  const run = RISERS * TREAD, len = Math.hypot(run, Y_LAND);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, len), MAT.woodTrim);
  rail.name = 'main_courante';
  rail.position.set(sx1 - 0.12, Y_LAND - Y_LAND / 2 + 0.55, ST.z0 + 0.05 + run / 2);
  rail.rotation.x = Math.atan2(Y_LAND, run);
  rail.castShadow = true;
  bucket.add(rail);
}

/* ─────────────────── toiture — pente unique partout ───────────────────
   Un seul rampant (même pente, même hauteur de faîte, même hauteur de larmier)
   pour la maison et pour le solarium ; les deux toits se croisent sur deux noues. */
into('toit');
{
  const OH = 0.60, T = T_ROOF;
  const Z_R = Z_RIDGE;
  const P = P_ROOF;
  const TH = Math.atan(P), C = Math.cos(TH);
  // plan médian : la SOUS-FACE passe exactement par la ligne de plafond (aucune fente,
  // aucune interpénétration avec les cloisons ni les pignons)
  const Y_RIDGE = Y_MAIN + H_RIDGE + HALF_ROOF;
  const Y_EAVE = Y_RIDGE - P * Z_R;
  const sOH = 0.45, sMid = S_MID;
  const PS = P_SOL;
  const TH2 = Math.atan(PS), C2 = Math.cos(TH2);
  // les plans du solarium sont extrudés vers le bas : on positionne leur face SUPÉRIEURE
  const sRidgeY = Y_MAIN + H_RIDGE + T / C2;
  const K = PS / P;                                   // avance de la noue en z par mètre en x
  const zS1 = D + vD + sOH;

  const plane = (name, x0, x1, zA, yA, zB, yB, sign) => {
    const len = Math.hypot(zB - zA, yB - yA);
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, T, len), MAT.roof);
    m.name = name;
    m.position.set((x0 + x1) / 2, (yA + yB) / 2, (zA + zB) / 2);
    m.rotation.x = sign * Math.atan2(Math.abs(yB - yA), Math.abs(zB - zA));
    m.castShadow = true; m.receiveShadow = true;
    bucket.add(m);
  };
  plane('toit_versant_nord', -OH, W + OH, -OH, Y_EAVE - OH * P, Z_R, Y_RIDGE, -1);

  // versant sud : rectangle plein sur toute la maison — c'est le toit du solarium
  // qui vient s'y raccorder, pas l'inverse
  // au-dessus du solarium le débord s'arrête à l'aplomb du mur : sinon la larmière
  // traverserait le volume de la véranda (dont le plafond monte à 3,90 m)
  const yAt = (z) => Y_RIDGE - P * (z - Z_R);
  plane('toit_versant_sud_ouest', -OH, 0, Z_R, Y_RIDGE, D + OH, yAt(D + OH), 1);
  plane('toit_versant_sud', 0, vW, Z_R, Y_RIDGE, D, yAt(D), 1);
  plane('toit_versant_sud_est', vW, W + OH, Z_R, Y_RIDGE, D + OH, yAt(D + OH), 1);


  // versants du solarium : même pente, coupés au nord par les noues
  {
    const A_MAX = (sMid + sOH) / C2;
    const bValley = (a) => Z_R + K * C2 * a;          // trace de la noue, en z
    const pts = [[0, bValley(0)], [A_MAX, bValley(A_MAX)], [A_MAX, zS1], [0, zS1]];
    const solPlane = (name, sx) => {
      const sh = new THREE.Shape();
      pts.forEach(([a, b], i) => (i ? sh.lineTo(a, sx * b) : sh.moveTo(a, sx * b)));
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false }), MAT.roof);
      m.name = name;
      const X = new THREE.Vector3(sx * C2, -Math.sin(TH2), 0);
      const Y = new THREE.Vector3(0, 0, sx);
      const Z = new THREE.Vector3().crossVectors(X, Y);
      m.matrixAutoUpdate = false;
      m.matrix.makeBasis(X, Y, Z).setPosition(sMid, sRidgeY, 0);
      m.castShadow = true; m.receiveShadow = true;
      bucket.add(m);
    };
    solPlane('toit_solarium_est', 1);
    solPlane('toit_solarium_ouest', -1);
  }
}

/* ─────────────────── terrain (lot 32,25 × 37,06 m) ─────────────────── */
into('terrain');
{
  const G = 1.55;                                   // niveau du sol fini
  const x0 = -10.5, x1 = 20.5, z0 = -10.0, z1 = 25.0;
  box('terrain_pelouse', MAT.grass, x0, x1, G - 1.25, G, z0, z1);
  box('rue_asphalte', MAT.asphalt, x0, x1, G, G + 0.02, z0, z0 + 2.2);
  box('entree_asphalte', MAT.asphalt, -8.6, -0.6, G, G + 0.02, -7.6, 2.4);
  box('allee_dalles', MAT.concrete, -0.6, L1.x1 + 0.3, G, G + 0.03, -1.6, -0.25);
  box('trottoir_beton', MAT.concrete, 1.6, 8.6, G, G + 0.03, -2.6, -1.6);
  box('patio_beton', MAT.concrete, vW + 0.2, 10.6, G, G + 0.03, D, 13.4);
  // piscine creusée
  const pw = [4.9, 9.6, 13.1, 22.6];
  box('piscine_margelle_o', MAT.concrete, 4.6, pw[0], G, G + 0.05, 12.8, 22.9);
  box('piscine_margelle_e', MAT.concrete, pw[1], 9.9, G, G + 0.05, 12.8, 22.9);
  box('piscine_margelle_n', MAT.concrete, pw[0], pw[1], G, G + 0.05, 12.8, pw[2]);
  box('piscine_margelle_s', MAT.concrete, pw[0], pw[1], G, G + 0.05, pw[3], 22.9);
  box('piscine_eau', MAT.water, pw[0], pw[1], G - 1.10, G + 0.02, pw[2], pw[3]);
  // remise (12 × 10 pi)
  box('remise_murs', MAT.siding, 15.2, 18.9, G, G + 2.35, 20.6, 23.7);
  box('remise_toit', MAT.roof, 15.0, 19.1, G + 2.35, G + 2.50, 20.4, 23.9);
  // réservoir de propane
  box('reservoir_propane', MAT.soffit, -6.2, -4.2, G, G + 1.05, 4.6, 5.6);
}

/* ─────────────────── silhouette humaine (échelle, 6 pi 2 po = 1,88 m) ─────────────────── */
into('exterieur');
{
  const H = 1.880;                                   // 6'2"
  const px = 5.30, pz = 3.05;                        // debout dans la cuisine, à l'est de W2
  const y0 = Y_MAIN;
  const skin = new THREE.MeshStandardMaterial({ name: 'humain', color: 0x3b4a5a, roughness: 0.85, metalness: 0 });
  const part = (n, geo, x, y, z, rx, rz) => {
    const m = new THREE.Mesh(geo, skin);
    m.name = 'humain_' + n;
    m.position.set(px + x, y0 + y, pz + z);
    if (rx) m.rotation.x = rx;
    if (rz) m.rotation.z = rz;
    m.castShadow = true; m.receiveShadow = true;
    bucket.add(m);
    return m;
  };
  const cyl = (rt, rb, h, seg) => new THREE.CylinderGeometry(rt, rb, h, seg || 20);
  // proportions ≈ 7,5 têtes : tête 0,25 · torse 0,58 · jambes 0,90
  part('tete', new THREE.SphereGeometry(0.098, 24, 18), 0, H - 0.098, 0);
  part('cou', cyl(0.045, 0.052, 0.075), 0, H - 0.228, 0);
  part('torse', cyl(0.135, 0.165, 0.44, 24), 0, H - 0.49, 0);
  part('bassin', cyl(0.145, 0.135, 0.20, 24), 0, H - 0.81, 0);
  for (const sx of [-1, 1]) {
    part('epaule' + (sx < 0 ? 'G' : 'D'), new THREE.SphereGeometry(0.058, 16, 12), sx * 0.165, H - 0.30, 0);
    part('bras' + (sx < 0 ? 'G' : 'D'), cyl(0.048, 0.040, 0.32, 16), sx * 0.198, H - 0.47, 0, 0, sx * -0.10);
    part('avantbras' + (sx < 0 ? 'G' : 'D'), cyl(0.040, 0.033, 0.30, 16), sx * 0.222, H - 0.78, 0, 0, sx * -0.03);
    part('main' + (sx < 0 ? 'G' : 'D'), new THREE.SphereGeometry(0.045, 14, 10), sx * 0.228, H - 0.95, 0);
    part('cuisse' + (sx < 0 ? 'G' : 'D'), cyl(0.088, 0.070, 0.48, 18), sx * 0.085, 0.70, 0);
    part('mollet' + (sx < 0 ? 'G' : 'D'), cyl(0.068, 0.048, 0.44, 18), sx * 0.085, 0.25, 0);
    part('pied' + (sx < 0 ? 'G' : 'D'), new THREE.BoxGeometry(0.10, 0.055, 0.26), sx * 0.085, 0.028, 0.055);
  }
}

/* ─────────────────── centrer sur l'origine ─────────────────── */
const bounds = new THREE.Box3().setFromObject(group);
const c = bounds.getCenter(new THREE.Vector3());
group.position.set(-c.x, -bounds.min.y, -c.z);

export const house = group;
