import * as THREE from 'three';
import { createRenderer, createEnvironment } from './renderer.js';
import { buildWorld, loadModel, FLOOR_Y } from '../interior/world.js';   // shared core (FH is now an ARRAY — classify via FLOOR_Y, §8/§12-B)
import { makeLightingRig } from '../interior/lighting.js';
import { FirstPerson } from './controls.js';
import { createComposer } from './postfx.js';

const canvas = document.getElementById('gl');
const overlay = document.getElementById('overlay');
const enterBtn = document.getElementById('enter');
const loadmsg = document.getElementById('loadmsg');

const renderer = createRenderer(canvas);
const env = createEnvironment(renderer);

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0c0a08');
scene.environment = env;
scene.fog = new THREE.Fog('#140d08', 10, 34);   // warm fog — pools fall off, far end recedes to warm dark
// env intensity + hemisphere are owned SOLELY by the lighting rig (below) — no 0.45 omni wash here

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 200);

const rig = makeLightingRig(scene, renderer, { reduce });   // warm directional key + per-floor mood + lantern flicker
const fp = new FirstPerson(camera, document.body, { colliders: [], floors: [] });
const { composer, setSize } = createComposer(renderer, scene, camera);

enterBtn.disabled = true;
enterBtn.addEventListener('click', () => fp.lock());
fp.controls.addEventListener('lock', () => overlay.classList.add('hidden'));
fp.controls.addEventListener('unlock', () => overlay.classList.remove('hidden'));

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  setSize(window.innerWidth, window.innerHeight);
});

// asset pipeline: try a real .glb (Blender/Rhino export), else build the procedural world
let world = null;
(async () => {
  const loaded = await loadModel(scene, '/duyichu-interior.glb');
  world = loaded || buildWorld(scene);
  fp.world = world;
  fp.spawn(world.spawn);
  loadmsg.textContent = loaded
    ? `model loaded · ${world.colliders.length} colliders`
    : `house ready · ${world.colliders.length} colliders · ${world.floors.length} floor surfaces`;
  enterBtn.disabled = false;
  window.__walkReady = true;
})();

const clock = new THREE.Clock();
let curFloor = -1;
function animate() {
  const dt = clock.getDelta();
  if (world) {
    fp.update(dt);
    // per-floor mood by camera height — SAME FLOOR_Y-relative rule as interior-entry applyState (§12-B)
    const y = camera.position.y;
    const fi = y > FLOOR_Y[2] - 0.8 ? 2 : y > FLOOR_Y[1] + 0.6 ? 1 : 0;
    if (fi !== curFloor) { rig.setFloorMood(fi); curFloor = fi; }
    rig.tick(clock.elapsedTime, world.lanterns);
  }
  composer.render();
  requestAnimationFrame(animate);
}
animate();

// verification hook (strip before prod): force a framed view + fresh render
window.__walk = {
  renderer, scene, camera, composer, rig, get world() { return world; },
  view: (px, py, pz, lx, ly, lz) => { camera.position.set(px, py, pz); camera.lookAt(lx, ly, lz); composer.render(); },
};
