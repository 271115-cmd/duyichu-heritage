import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';

// RenderPass → GTAO (ambient occlusion) → UnrealBloom → OutputPass (ACESFilmic + sRGB)
export function createComposer(renderer, scene, camera) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  let gtao = null;
  try {
    gtao = new GTAOPass(scene, camera, window.innerWidth, window.innerHeight);
    if (GTAOPass.OUTPUT) gtao.output = GTAOPass.OUTPUT.Default;
    composer.addPass(gtao);
  } catch (e) {
    console.warn('[walk] GTAO disabled:', e && e.message);
  }

  const bloom = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.35, 0.6, 0.9, // strength · radius · threshold (only bright lanterns/emissives bloom)
  );
  composer.addPass(bloom);

  composer.addPass(new OutputPass()); // tone mapping happens here, once, last

  function setSize(w, h) {
    composer.setSize(w, h);
    bloom.setSize(w, h);
    if (gtao && gtao.setSize) gtao.setSize(w, h);
  }
  return { composer, setSize };
}
