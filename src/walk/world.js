import * as THREE from 'three';

// ── PBR material library (metal / wood / glass separated) ────────────────────
const M = {
  floor:  new THREE.MeshStandardMaterial({ color: '#3c2c1e', roughness: 0.78, metalness: 0.0 }),
  wall:   new THREE.MeshStandardMaterial({ color: '#d8ccb2', roughness: 0.95, metalness: 0.0 }),
  red:    new THREE.MeshStandardMaterial({ color: '#7a2420', roughness: 0.45, metalness: 0.1 }),
  wood:   new THREE.MeshStandardMaterial({ color: '#6b4a2f', roughness: 0.7,  metalness: 0.05 }),
  woodDk: new THREE.MeshStandardMaterial({ color: '#42301f', roughness: 0.7,  metalness: 0.05 }),
  step:   new THREE.MeshStandardMaterial({ color: '#5a4630', roughness: 0.8,  metalness: 0.0 }),
  cloth:  new THREE.MeshStandardMaterial({ color: '#efe7d6', roughness: 0.92, metalness: 0.0 }),
  metal:  new THREE.MeshStandardMaterial({ color: '#b9bdc1', roughness: 0.3,  metalness: 0.9 }),
  brass:  new THREE.MeshStandardMaterial({ color: '#c9a24a', roughness: 0.34, metalness: 0.85 }),
  bamboo: new THREE.MeshStandardMaterial({ color: '#cBa86a', roughness: 0.8,  metalness: 0.0 }),
  ceiling:new THREE.MeshStandardMaterial({ color: '#1b1510', roughness: 1.0,  metalness: 0.0 }),
  glass:  new THREE.MeshPhysicalMaterial({ color: '#cfe6e6', roughness: 0.05, metalness: 0.0, transmission: 1.0, thickness: 0.2, ior: 1.5, transparent: true, opacity: 0.35 }),
  lamp:   new THREE.MeshStandardMaterial({ color: '#3a1410', emissive: new THREE.Color('#ff7a3a'), emissiveIntensity: 2.4, roughness: 0.6 }),
};

const HX = 8, HZ = 6, FH = 3.4;
const FLOOR_Y = [0, FH, FH * 2];
// stair shaft footprint (back-right)
const SX0 = 4.6, SX1 = 7.6, SZ0 = 0.8, SZ1 = 5.8;

export function buildWorld(scene) {
  const group = new THREE.Group();
  scene.add(group);
  const colliders = [];
  const floors = [];

  const box = (w, h, d, x, y, z, mat, o = {}) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = o.shadow !== false;
    m.receiveShadow = true;
    group.add(m);
    if (o.collider) colliders.push(m);
    if (o.floor) floors.push(m);
    return m;
  };

  // slab — solid, or with a rectangular hole over the stair shaft
  function slab(y, hole) {
    const t = 0.2, yy = y - 0.1;
    if (!hole) { box(HX * 2, t, HZ * 2, 0, yy, 0, M.floor, { floor: true, shadow: false }); return; }
    box((SX0 + HX), t, HZ * 2, (-HX + SX0) / 2, yy, 0, M.floor, { floor: true, shadow: false });        // left of hole
    box((HX - SX1), t, HZ * 2, (SX1 + HX) / 2, yy, 0, M.floor, { floor: true, shadow: false });          // right of hole
    box((SX1 - SX0), t, (SZ0 + HZ), (SX0 + SX1) / 2, yy, (-HZ + SZ0) / 2, M.floor, { floor: true, shadow: false }); // front of hole
    box((SX1 - SX0), t, (HZ - SZ1), (SX0 + SX1) / 2, yy, (SZ1 + HZ) / 2, M.floor, { floor: true, shadow: false });  // back of hole
  }

  // exterior shell for one floor level
  function shell(y, top) {
    box(0.2, FH, HZ * 2, -HX, y + FH / 2, 0, M.wall, { collider: true, shadow: false });   // left
    box(0.2, FH, HZ * 2, HX, y + FH / 2, 0, M.wall, { collider: true, shadow: false });    // right
    box(HX * 2, FH, 0.2, 0, y + FH / 2, -HZ, M.wall, { collider: true, shadow: false });   // back
    // front wall with a wide entrance gap on the ground floor (else full)
    if (y === 0) {
      box(5.5, FH, 0.2, -HX + 2.75, y + FH / 2, HZ, M.wall, { collider: true, shadow: false });
      box(HX * 2 - 8.5, FH, 0.2, HX - (HX * 2 - 8.5) / 2, y + FH / 2, HZ, M.wall, { collider: true, shadow: false });
    } else {
      box(HX * 2, FH, 0.2, 0, y + FH / 2, HZ, M.wall, { collider: true, shadow: false });
    }
    // red wainscot
    box(0.22, 0.95, HZ * 2, -HX + 0.02, y + 0.47, 0, M.red, { shadow: false });
    box(0.22, 0.95, HZ * 2, HX - 0.02, y + 0.47, 0, M.red, { shadow: false });
    if (top) box(HX * 2, 0.16, HZ * 2, 0, y + FH - 0.08, 0, M.ceiling, { shadow: false });
  }

  // a switchback stair filling the shaft, baseY → baseY+FH, with a shaft wall + door gap
  function stairSet(baseY) {
    const steps = 7, riseA = (FH / 2) / steps;
    // flight A — left side, descending -z as it rises
    for (let i = 0; i < steps; i++) box(1.25, 0.2, 0.55, 5.35, baseY + riseA * (i + 0.5), 5.2 - i * 0.5, M.step, { floor: true });
    // landing
    box(2.7, 0.2, 1.2, 6.1, baseY + FH / 2 - 0.1, 1.6, M.step, { floor: true });
    // flight B — right side, ascending +z
    for (let i = 0; i < steps; i++) box(1.25, 0.2, 0.55, 6.85, baseY + FH / 2 + riseA * (i + 0.5), 2.1 + i * 0.5, M.step, { floor: true });
    // shaft walls (colliders) — enclose the well, leave a door gap on the -x side (front of shaft)
    box(0.16, FH, SZ1 - SZ0, SX1, baseY + FH / 2, (SZ0 + SZ1) / 2, M.wall, { collider: true, shadow: false }); // far +x
    box(SX1 - SX0, FH, 0.16, (SX0 + SX1) / 2, baseY + FH / 2, SZ1, M.wall, { collider: true, shadow: false });  // back +z
    box(SX1 - SX0, FH, 0.16, (SX0 + SX1) / 2, baseY + FH / 2, SZ0, M.wall, { collider: true, shadow: false });  // front -z
    // -x wall split to leave a door where flight B arrives (z 4.4..5.6)
    box(0.16, FH, 3.4, SX0, baseY + FH / 2, SZ0 + 1.7, M.wall, { collider: true, shadow: false });
    // banister rails along the open inner edge
    box(0.1, 1.0, SZ1 - SZ0, 5.98, baseY + FH / 2, (SZ0 + SZ1) / 2, M.woodDk, { collider: true, shadow: false });
  }

  // ── furniture builders ─────────────────────────────────────────────────────
  function steamer(x, y, z) {
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 16), M.bamboo);
      c.position.set(x, y + i * 0.085, z); c.castShadow = true; group.add(c);
    }
  }
  function diningTable(x, y, z, collide) {
    box(1.1, 0.06, 1.1, x, y + 0.74, z, M.wood, { collider: !!collide, shadow: true });
    box(1.18, 0.5, 1.18, x, y + 0.5, z, M.cloth, { shadow: true });
    steamer(x - 0.22, y + 0.79, z + 0.1);
    for (const [cx, cz] of [[0, 0.75], [0, -0.75], [0.75, 0], [-0.75, 0]]) {
      box(0.42, 0.05, 0.42, x + cx, y + 0.46, z + cz, M.woodDk);
      box(0.42, 0.5, 0.05, x + cx + (cz ? 0 : (cx > 0 ? 0.18 : -0.18)), y + 0.71, z + cz + (cz ? (cz > 0 ? 0.18 : -0.18) : 0), M.woodDk);
    }
  }
  function roundTable(x, y, z) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.9, 0.78, 28), M.cloth);
    t.position.set(x, y + 0.39, z); t.castShadow = true; t.receiveShadow = true; group.add(t);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.04, 28), M.red);
    top.position.set(x, y + 0.81, z); group.add(top);
    steamer(x, y + 0.83, z);
  }
  function lantern(x, y, z) {
    const g = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.3, 12), M.lamp);
    g.position.set(x, y, z); group.add(g);
    const pl = new THREE.PointLight('#ff9248', 5, 7, 2); pl.position.set(x, y - 0.1, z); group.add(pl);
  }
  function glassPartition(x, y, z, w, d) { // upright glass panel (collider)
    box(w, 2.4, d, x, y + 1.2, z, M.glass, { collider: true, shadow: false });
  }

  // ── GROUND FLOOR — dining + reception + entrance ────────────────────────────
  slab(FLOOR_Y[0], false);
  shell(FLOOR_Y[0], false);
  for (const tx of [-4.5, -1.5, 1.5]) for (const tz of [3.5, 0.5, -2.5, -4.8]) diningTable(tx, 0, tz, true);
  box(3, 1.05, 0.7, -4.5, 0.52, -5.2, M.wood, { collider: true });             // reception counter
  box(2.0, 0.5, 0.12, -4.5, 2.4, -5.55, M.brass, { shadow: false });           // name board
  for (const [lx, lz] of [[-3, 3], [0, 0], [-3, -3], [3, -2]]) lantern(lx, 2.7, lz);

  // ── STAIR SHAFT (all levels) ───────────────────────────────────────────────
  stairSet(FLOOR_Y[0]);
  stairSet(FLOOR_Y[1]);

  // ── SECOND FLOOR — per the plan: 包房 private rooms (round tables) + dining ──
  slab(FLOOR_Y[1], true);
  shell(FLOOR_Y[1], false);
  // private rooms with glass partitions
  for (const [px, pz] of [[-5, 3.5], [-1, 4.2]]) {
    roundTable(px, FLOOR_Y[1], pz);
    glassPartition(px, FLOOR_Y[1], pz + 1.9, 3.4, 0.12);
    glassPartition(px - 1.7, FLOOR_Y[1], pz, 0.12, 3.8);
    lantern(px, FLOOR_Y[1] + 2.7, pz);
  }
  // central restroom core (colliders)
  box(3.4, FH - 0.2, 0.16, -2.5, FLOOR_Y[1] + (FH - 0.2) / 2, -2.4, M.wall, { collider: true, shadow: false });
  box(0.16, FH - 0.2, 3.0, -4.2, FLOOR_Y[1] + (FH - 0.2) / 2, -3.9, M.wall, { collider: true, shadow: false });
  box(0.16, FH - 0.2, 3.0, -0.8, FLOOR_Y[1] + (FH - 0.2) / 2, -3.9, M.wall, { collider: true, shadow: false });
  for (const tx of [1.5, 3.5]) for (const tz of [-1, -4]) diningTable(tx, FLOOR_Y[1], tz, true);

  // ── THIRD FLOOR — kitchen (dim sum front, woks mid, wash back) ─────────────
  slab(FLOOR_Y[2], true);
  shell(FLOOR_Y[2], true);
  for (const kx of [-4, 0]) { // dim sum lines (front)
    box(4, 0.95, 0.9, kx, FLOOR_Y[2] + 0.48, 4, M.metal, { collider: true });
    box(4, 1.0, 0.08, kx, FLOOR_Y[2] + 1.6, 3.55, M.metal, { shadow: false });
    for (let i = 0; i < 5; i++) steamer(kx - 1.6 + i * 0.8, FLOOR_Y[2] + 0.98, 4);
  }
  box(6, 0.95, 0.9, -1, FLOOR_Y[2] + 0.48, -0.5, M.metal, { collider: true }); // wok line (mid)
  box(6, 0.5, 1.0, -1, FLOOR_Y[2] + 3.0, -0.7, M.metal, { shadow: false });     // range hood
  box(4, 0.9, 0.8, -2, FLOOR_Y[2] + 0.45, -4.8, M.metal, { collider: true });   // wash (back)
  for (const [lx, lz] of [[-3.5, 4], [0, 0], [-2, -4]]) lantern(lx, FLOOR_Y[2] + 2.8, lz);

  // ── lighting rig — warm shadow key + cool fill (env does ambient) ───────────
  const key = new THREE.DirectionalLight('#ffe6c0', 1.2);
  key.position.set(10, 22, 12); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  const c = key.shadow.camera; c.near = 1; c.far = 70; c.left = -14; c.right = 14; c.top = 26; c.bottom = -6;
  key.shadow.bias = -0.0004;
  group.add(key);
  group.add(new THREE.HemisphereLight('#bcd0ff', '#241a12', 0.22));

  return { colliders, floors, spawn: new THREE.Vector3(2, FLOOR_Y[0], 4.8) };
}

// ── optional asset pipeline: load a Blender/Rhino .glb (PBR, optional Draco) ──
// Correctly wired placeholder — falls back to the procedural world if absent.
export async function loadModel(scene, url) {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const { DRACOLoader } = await import('three/addons/loaders/DRACOLoader.js');
  const loader = new GLTFLoader();
  const draco = new DRACOLoader(); draco.setDecoderPath('/draco/'); loader.setDRACOLoader(draco);
  return new Promise((resolve) => {
    loader.load(url, (gltf) => {
      const colliders = [], floors = [];
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true; o.receiveShadow = true;
        const n = (o.name || '').toLowerCase();
        if (n.includes('floor') || n.includes('slab') || n.includes('stair') || n.includes('step')) floors.push(o);
        else if (n.includes('wall') || n.includes('partition') || n.includes('counter')) colliders.push(o);
      });
      scene.add(gltf.scene);
      resolve({ colliders, floors, spawn: new THREE.Vector3(2, 0, 4.8) });
    }, undefined, () => resolve(null)); // not found → caller uses procedural world
  });
}
