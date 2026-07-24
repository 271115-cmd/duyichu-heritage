import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function createRenderer(canvas, existing) {
  // `existing` lets the seamless /scene→interior swap REUSE the exterior's renderer
  // + canvas (never a 2nd WebGLRenderer on the same canvas). Standalone walk passes none.
  const renderer = existing || new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; // OutputPass reads this
  renderer.toneMappingExposure = 0.7;
  return renderer;
}

// HDR-equivalent image-based lighting: RoomEnvironment prefiltered through PMREM.
export function createEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  return env;
}
