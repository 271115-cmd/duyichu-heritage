/* ============================================================
   interior/hotspots.js — the FLOOR-DISC hotspot family. A lantern-warm ring +
   soft gradient disc laid on the floor that breathes (idle 0.22→0.45 on a 2.8s
   sine — a lantern's breath, not a beacon), brightens with a faint 6% light-shaft
   when in-range + looked-at, and settles to a static ember once seen.
   HARD RULE: all glow rides the EXISTING bloom via additive/toneMapped-off
   materials — zero new passes, shared geometry/textures, no per-frame allocations.
   ============================================================ */
import * as THREE from 'three';
import { FLOOR_Y } from './world.js';

function radialTex() {          // soft ember-disc gradient (transparent center → warm rim → fade)
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 6, 64, 64, 64);
  g.addColorStop(0.0, 'rgba(255,207,154,0.05)');
  g.addColorStop(0.62, 'rgba(255,207,154,0.28)');
  g.addColorStop(0.82, 'rgba(255,207,154,0.85)');
  g.addColorStop(1.0, 'rgba(255,207,154,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function shaftTex() {           // vertical fade for the focus light-shaft (bright at floor → nothing)
  const c = document.createElement('canvas'); c.width = 8; c.height = 64;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 64, 0, 0);
  g.addColorStop(0, 'rgba(255,207,154,0.9)'); g.addColorStop(1, 'rgba(255,207,154,0)');
  x.fillStyle = g; x.fillRect(0, 0, 8, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createHotspots(group, defs) {
  // shared resources (one of each across all discs)
  const ringGeo = new THREE.RingGeometry(0.42, 0.55, 44);
  const discGeo = new THREE.CircleGeometry(0.55, 44);
  const shaftGeo = new THREE.CylinderGeometry(0.07, 0.42, 2.1, 20, 1, true);
  const discMap = radialTex(), shaftMap = shaftTex();

  const mkMat = (o) => { const m = new THREE.MeshBasicMaterial({ color: '#ffcf9a', transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, ...o }); m.userData.bloom = true; return m; };

  const discs = defs.map((def) => {
    const y0 = (def.floor ? FLOOR_Y[1] : 0) + 0.008;
    const ring = new THREE.Mesh(ringGeo, mkMat({ opacity: 0.3 }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(def.anchor.x, y0, def.anchor.z); ring.renderOrder = 3;
    const disc = new THREE.Mesh(discGeo, mkMat({ opacity: 0.15, map: discMap }));
    disc.rotation.x = -Math.PI / 2; disc.position.set(def.anchor.x, y0 + 0.002, def.anchor.z); disc.renderOrder = 3;
    const shaft = new THREE.Mesh(shaftGeo, mkMat({ opacity: 0, map: shaftMap, side: THREE.DoubleSide }));
    shaft.position.set(def.anchor.x, y0 + 1.05, def.anchor.z); shaft.renderOrder = 3; shaft.visible = false;
    group.add(ring); group.add(disc); group.add(shaft);
    return { def, mesh: ring, disc, shaft, mat: ring.material, seen: false, focus: 0 };
  });

  return {
    discs,
    byId(id) { return discs.find((d) => d.def.id === id); },
    // breathe idle discs, ease focus glow + 6% light-shaft, hold ember when seen (reduce → static, no pulse)
    update(time, reduce) {
      for (const d of discs) {
        let target;
        if (d.seen) target = 0.12;
        else if (reduce) target = 0.35;
        else target = 0.22 + 0.115 * (1 + Math.sin(time * (2 * Math.PI / 2.8)));   // 0.22→0.45
        const foc = d.focus;                                 // 0..1 set by tour's gating loop
        d.mat.opacity = target + foc * (0.7 - target);       // focus lifts the ring toward 0.7
        d.disc.material.opacity = 0.45 * d.mat.opacity;     // the gradient pool follows, dimmer
        d.mesh.scale.setScalar(1 + foc * 0.12);
        d.disc.scale.setScalar(1 + foc * 0.12);
        d.shaft.material.opacity = foc * 0.06;               // the 6% light-shaft
        d.shaft.visible = foc > 0.02;
      }
    },
    setFocus(d, amt) { if (d) d.focus += (Math.max(0, Math.min(1, amt)) - d.focus) * 0.25; },   // eased
    markSeen(d) { if (d) d.seen = true; },
    dispose() {
      ringGeo.dispose(); discGeo.dispose(); shaftGeo.dispose(); discMap.dispose(); shaftMap.dispose();
      discs.forEach((d) => { d.mat.dispose(); d.disc.material.dispose(); d.shaft.material.dispose();
        group.remove(d.mesh); group.remove(d.disc); group.remove(d.shaft); });
    },
  };
}
