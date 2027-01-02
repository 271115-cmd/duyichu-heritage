import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import './exterior.css';

// Poses are in the same normalized model coordinates as the guided camera.
const poses = [
  [-6.95,1.92,.22, -1.05,1.49,1.18],
  [-3.85,2.26,1.38, -1.08,2.15,2.06],
  [-3.8,1.77,1.12, -1.1,1.67,.59],
  [-3.58,.88,.88, -1.12,.68,1.18],
];

export function exteriorControls({camera, canvas, guide, enter, reduce}) {
  const get = id => document.getElementById(id);
  const bar = get('viewer-bar'), panel = get('viewer-panel'), play = get('viewer-play');
  const orbit = new OrbitControls(camera, canvas);
  orbit.enablePan = false;
  orbit.minDistance = .72;
  orbit.maxDistance = 21;
  orbit.minPolarAngle = .75;
  orbit.maxPolarAngle = Math.PI * .53;
  orbit.minAzimuthAngle = -2.65;
  orbit.maxAzimuthAngle = -.48;
  orbit.enabled = false;
  const abort = new AbortController();
  const listen = (el, type, fn) => el.addEventListener(type, fn, {signal: abort.signal});
  const buttons = [...panel.querySelectorAll('[data-pose]')];
  let current = 0, timer, tween, playing = false, active = false;
  const wake = () => {
    if (!active) return;
    bar.classList.remove('idle');
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!panel.open && !bar.querySelector(':focus-visible')) bar.classList.add('idle');
    }, 3500);
  };
  function mark(i) {
    current = i;
    buttons.forEach((b,j) => b.setAttribute('aria-current', String(j === i)));
    panel.querySelectorAll('figure').forEach((f,j) => { f.hidden = i !== j; });
  }
  function setPlaying(value, rewind = false) {
    playing = value;
    orbit.enabled = !value;
    play.querySelector('[data-play]').hidden = value;
    play.querySelector('[data-pause]').hidden = !value;
    guide(value, rewind);
  }
  function pose(i, animate = true) {
    cancelAnimationFrame(tween);
    setPlaying(false, true);
    mark(i);
    const values = poses[i];
    const from = camera.position.clone(), origin = orbit.target.clone();
    const target = origin.clone().fromArray(values,3);
    const factor = Math.max(1,Math.min(i ? 1.68 : 1.23, (i ? .8 : 1.16) / camera.aspect));
    const end = from.clone().fromArray(values).sub(target).multiplyScalar(factor).add(target);
    const start = performance.now(), fov = camera.fov;
    function step(now) {
      const u = animate && !reduce ? Math.min(1, (now-start)/850) : 1;
      const t = u*u*(3-2*u);
      camera.position.lerpVectors(from,end,t);
      orbit.target.lerpVectors(origin,target,t);
      camera.fov = fov + (38-fov)*t;
      camera.updateProjectionMatrix();
      orbit.update();
      if (u < 1) tween = requestAnimationFrame(step);
    }
    step(start);
  }
  function toggle() {
    cancelAnimationFrame(tween);
    if (playing) {
      // Hold the film frame and orbit around a point along the current sightline.
      const ray = camera.getWorldDirection(orbit.target);
      const distance = Math.max(.8,Math.min(7,(-1.1-camera.position.x)/Math.max(.2,ray.x)));
      orbit.target.multiplyScalar(distance).add(camera.position);
    }
    setPlaying(!playing);
    wake();
  }
  orbit.addEventListener('start', () => cancelAnimationFrame(tween));
  listen(play,'click',toggle);
  listen(get('viewer-reset'),'click',()=>pose(0));
  listen(get('sc-skip'),'click',enter);
  listen(get('viewer-views'),'click',()=>{
    if (playing) toggle();
    panel.showModal();
  });
  listen(get('viewer-close'),'click',()=>panel.close());
  listen(panel,'click',e=>{if(e.target===panel && e.clientX<panel.getBoundingClientRect().left) panel.close();});
  listen(panel,'close',wake);
  buttons.forEach((b,i)=>listen(b,'click',()=>{panel.close();pose(i);}));
  for (const event of ['pointerdown','pointermove','wheel','keydown','focusin']) listen(window,event,wake);
  listen(window,'resize',()=>{ if (active && !playing) pose(current,false); });
  listen(window,'keydown',e=>{
    if (!active || e.defaultPrevented || e.repeat || document.querySelector('dialog[open]') ||
        e.target.closest('input,button,a,textarea,select,[contenteditable]')) return;
    if (e.key === 'Enter') enter();
    else if (e.code === 'Space') { e.preventDefault(); toggle(); }
    else if (!playing && ['ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault();pose((current+(e.key==='ArrowLeft'?3:1))%4);
    }
  });
  function hide() {
    active = false;
    clearTimeout(timer);
    cancelAnimationFrame(tween);
    if (panel.open) panel.close();
    bar.hidden = true;
    orbit.enabled = false;
    document.body.classList.remove('outside');
  }
  return {
    show() { active=true; document.body.classList.add('outside');bar.hidden=false;pose(0,false);wake(); },
    mark, hide,
    dispose() { hide();abort.abort();orbit.dispose(); },
  };
}
