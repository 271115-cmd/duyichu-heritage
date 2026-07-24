/* ============================================================
   cinema/camera-life.js — applyLife: the shared camera-life layer both hosts pipe
   through, so the feel is identical across the seam. Operates on the BASE pose that
   the host adapter already set (placeCamera / applyCamera did the lookAt):
     · GAZE   — partial look toward a named world anchor (saccade→lock→release amt)
     · LAG    — ~150ms rotational lag (quaternion slerp τ0.15) = camera weight
     · BREATH — subtle vertical bob (a held camera is never dead-still)
     · PUSH-IN— dwell fov push-in (fovBias, negative = tighter)
   ============================================================ */
import * as THREE from 'three';

export function createCameraLife() {
  const smooth = new THREE.Quaternion();
  const _t = new THREE.Quaternion(), _g = new THREE.Quaternion();
  const _a = new THREE.Vector3(), _m = new THREE.Matrix4(), _up = new THREE.Vector3(0, 1, 0);
  let inited = false;

  const applyLife = function (camera, time, dwellAmt, reduce, gazeAnchor, gazeAmt, fovBias) {
    // 1) GAZE — blend the base look partially toward the anchor (an offset, not a hard snap)
    if (gazeAnchor && gazeAmt > 0.001 && !reduce) {
      _a.set(gazeAnchor.x ?? gazeAnchor[0], gazeAnchor.y ?? gazeAnchor[1], gazeAnchor.z ?? gazeAnchor[2]);
      _m.lookAt(camera.position, _a, _up); _g.setFromRotationMatrix(_m);
      camera.quaternion.slerp(_g, gazeAmt * 0.85);
    }
    // 2) ROTATIONAL LAG — the camera has weight; heavy moves settle slowly
    _t.copy(camera.quaternion);
    if (!inited || reduce) { smooth.copy(_t); inited = true; }
    else smooth.slerp(_t, 1 - Math.exp(-0.0166 / 0.15));   // τ0.15 at ~60fps
    camera.quaternion.copy(smooth);
    // 3) BREATH bob + 4) dwell PUSH-IN
    if (!reduce) camera.position.y += Math.sin(time * 1.1) * 0.008 + Math.sin(time * 0.73) * 0.004;
    if (fovBias) { camera.fov = Math.max(28, camera.fov + fovBias); camera.updateProjectionMatrix(); }
  };
  // re-seed the lag from the NEXT frame's pose — call at a hard handoff (film→cutscene, cutscene→cutscene)
  // so the first frame doesn't inherit ~90% of the previous segment's end orientation and whip.
  applyLife.reset = () => { inited = false; };
  return applyLife;
}
