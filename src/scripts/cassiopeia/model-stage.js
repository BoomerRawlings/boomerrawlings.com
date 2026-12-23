import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CassiMotion } from './CassiMotion.mjs';
import { CassiResponse } from './CassiResponse.mjs';
import { CassiAudio } from './CassiAudio.mjs';
import envelopes from './VoiceEnvelopes.json';

const host = document.getElementById('model');
const stage = document.getElementById('stage');
const button = document.getElementById('sound');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const pref = 'cassiopeia.sound.v1';
const floating = {action:'idle', clip:'idle', once:false, user:false};
const isGait = name => name === 'walk' || name === 'run';
let latest = floating, requestedAt = 0, soundOn = false;
let renderer, scene, camera, motion, face, observer, raf, lastFrame;
let failed = false;

// Loading this page, restoring preferences and hovering never unlock audio.
try { soundOn = localStorage.getItem(pref) === 'on'; } catch {}
function refreshSound() {
  button.setAttribute('aria-pressed', String(soundOn));
  button.title = soundOn ? 'Mute sound' : 'Enable sound';
  button.disabled = false;
}
function setSound(on) {
  soundOn = on;
  if (!on) audio.disable();
  try { localStorage.setItem(pref, on ? 'on' : 'off'); } catch {}
  refreshSound();
}
function soundError() {
  setSound(false);
  document.getElementById('status').textContent = 'Sound unavailable. Tap Sound to retry.';
}
const audio = new CassiAudio(async name => {
  const response = await fetch('/Cassiopeia/voice/' + encodeURIComponent(name) + '.mp3');
  if (!response.ok) throw new Error('Missing Cassi sound');
  return response.arrayBuffer();
}, {onError:soundError});

function unlock(preview, first) {
  if (audio.enabled) return;
  // enable() constructs the AudioContext synchronously in the click handler.
  const wake = audio.enable({preview});
  // Start the requested buffer before filling the rest of the bank. A cold
  // first call shouldn't wait behind 16 competing HTTP requests on mobile.
  const priority = first || (preview ? 'pet' : null);
  const loaded = priority ? audio.preload([priority]).catch(() => {}) : Promise.resolve();
  Promise.all([wake, loaded]).then(() => {
    if (motion) audio.preload([...motion.names, 'pet']).catch(() => {});
  }).catch(soundError);
}
function playCue({action, clip}) {
  if (clip === 'idle' || (reduce.matches && isGait(clip))) {
    audio.stop();
    return;
  }
  unlock(false, action === 'pet' ? 'pet' : clip);
  if (action === 'pet') audio.play({name:'pet', time:0});
  else if (motion && !reduce.matches) audio.play(motion);
  else audio.play({name:clip, time:0, duration:clip === 'walk' ? 1 : 2/3});
}
button.addEventListener('click', () => {
  setSound(!soundOn);
  if (!soundOn) return;
  if (isGait(latest.clip)) playCue(latest);
  else unlock(latest.clip === 'idle');
});
refreshSound();

function render(dt) {
  audio.setFacing(face.facing(camera));
  const voice = audio.voice;
  if (!reduce.matches) face.apply(voice?.name, voice?.time, dt);
  try { renderer.render(scene, camera); }
  finally { face.restore(); }
}
function advance(seconds) {
  // Integrate slow frames in small steps without slowing down the clip clock.
  while (seconds > 0) {
    const step = Math.min(seconds, 1/15);
    motion.update(step);
    seconds -= step;
  }
}
function frame() {
  if (!motion || document.hidden || reduce.matches) return;
  try {
    const now = performance.now();
    const dt = Math.min(5, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    const before = motion.name;
    advance(dt);
    if (before !== 'idle' && motion.name === 'idle') {
      latest = floating;
      audio.stop();
      document.dispatchEvent(new Event('cassi:motion-idle'));
    }
    render(dt);
    raf = requestAnimationFrame(frame);
  } catch { fallback(); }
}
function switchPose(request, initial = false) {
  if (!motion) return;
  cancelAnimationFrame(raf);
  lastFrame = performance.now();
  motion.play(request.clip, {once:request.once, restart:request.once});
  if (reduce.matches) {
    motion.seek(request.clip === 'idle' ? 0 : motion.duration * .35);
    render(0);
  } else if (!document.hidden) {
    // A gesture during GLB download already began on the fallback sprite.
    if (initial && request.clip !== 'idle') {
      advance(Math.min(motion.duration, (lastFrame - requestedAt) / 1000));
      if (motion.name === 'idle') {
        latest = floating;
        document.dispatchEvent(new Event('cassi:motion-idle'));
      }
    }
    if (initial) render(0);
    raf = requestAnimationFrame(frame);
  }
}
document.addEventListener('cassi:action', ({detail:request}) => {
  if (!request?.clip || (motion && !motion.names.includes(request.clip))) return;
  const sameLoop = latest.clip === request.clip && isGait(request.clip);
  if (sameLoop && (!soundOn || audio.enabled)) return;
  latest = request;
  requestedAt = performance.now();
  try { switchPose(request); } catch { fallback(); }
  if (!request.user || document.hidden || !soundOn) {
    if (request.clip === 'idle' || document.hidden) audio.stop();
    return;
  }
  if (!sameLoop || !audio.enabled) playCue(request);
});
function stop() {
  cancelAnimationFrame(raf);
  audio.stop();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
window.addEventListener('pagehide', event => {
  stop();
  if (!event.persisted) {
    failed = true;
    observer?.disconnect();
    renderer?.dispose();
    audio.dispose().catch(() => {});
  }
});

function fallback() {
  if (failed) return;
  failed = true;
  cancelAnimationFrame(raf);
  observer?.disconnect();
  renderer?.dispose();
  motion = face = null;
  audio.setFacing(1);
  document.dispatchEvent(new Event('cassi:model-failed'));
}
function size() {
  const {width, height} = stage.getBoundingClientRect();
  if (!width || !height || failed) return;
  renderer.setSize(width, height, false);
  const aspect = width / height, h = Math.max(1.57, 1.735 / aspect);
  camera.left = -h * aspect / 2;
  camera.right = h * aspect / 2;
  camera.top = h / 2;
  camera.bottom = -h / 2;
  camera.updateProjectionMatrix();
  if (motion && reduce.matches) render(0);
}
function loadModel() {
  renderer = new THREE.WebGLRenderer({alpha:true, antialias:true, powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); fallback(); });
  host.append(renderer.domElement);

  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xe6eeff, 0xb8a2d2, 2.1));
  const key = new THREE.DirectionalLight(0xffecd4, 3.4);
  key.position.set(-3, 5, 5);
  const rim = new THREE.DirectionalLight(0xb4c7ff, 2.2);
  rim.position.set(3, 2, -3);
  const fill = new THREE.DirectionalLight(0xc5c0ef, .8);
  fill.position.set(4, 1, 5);
  scene.add(key, rim, fill);

  camera = new THREE.OrthographicCamera(-.9, .9, .85, -.85, .01, 30);
  camera.position.set(0, .64, 3);
  camera.lookAt(0, .64, 0);
  observer = new ResizeObserver(size);
  observer.observe(stage);
  size();
  new GLTFLoader().load(stage.dataset.modelUrl, gltf => {
    if (failed) return;
    try {
      gltf.scene.traverse(object => { if (object.isSkinnedMesh) object.frustumCulled = false; });
      motion = new CassiMotion(gltf);
      if (motion.names.length !== 17) throw new Error('Incomplete Cassi motion rig');
      face = new CassiResponse(gltf.scene, envelopes);
      scene.add(gltf.scene);
      document.dispatchEvent(new Event('cassi:model-ready'));
      switchPose(latest, true);
    } catch { fallback(); }
  }, undefined, fallback);
}
try { loadModel(); } catch { fallback(); }
