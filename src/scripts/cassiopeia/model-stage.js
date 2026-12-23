import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const host=document.getElementById('model'),stage=document.getElementById('stage');
if(host&&stage){
let renderer,mixer,clipMap,playing,raf,observer,latest='idle',disposed=false;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const forward={idle:'idle',pet:'curious',wave:'wave',play:'jump',rest:'waiting',look:'look_around'};
const fail=()=>{disposed=true;cancelAnimationFrame(raf);observer?.disconnect();renderer?.dispose();document.dispatchEvent(new Event('cassi:model-failed'))};
const switchClip=(action)=>{latest=action;if(!mixer||!clipMap)return;const clip=clipMap.get(forward[action]||'idle');if(!clip)return;const next=mixer.clipAction(clip);if(next===playing)return;next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1);next.setLoop(THREE.LoopRepeat,Infinity);next.play();if(playing)next.crossFadeFrom(playing,.25,false);playing=next};
document.addEventListener('cassi:action',e=>switchClip(e.detail.action));
try{
renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
renderer.domElement.setAttribute('aria-hidden','true');renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();fail()});host.append(renderer.domElement);
const scene=new THREE.Scene();scene.add(new THREE.HemisphereLight(0xe6eeff,0xb8a2d2,2.1));
const key=new THREE.DirectionalLight(0xffecd4,3.4);key.position.set(-3,5,5);scene.add(key);
const rim=new THREE.DirectionalLight(0xb4c7ff,2.2);rim.position.set(3,2,-3);scene.add(rim);
const fill=new THREE.DirectionalLight(0xc5c0ef,.8);fill.position.set(4,1,5);scene.add(fill);
const camera=new THREE.PerspectiveCamera(31,1,.01,30);camera.position.set(0,.61,2.8);camera.lookAt(0,.48,0);
function size(){const r=stage.getBoundingClientRect();if(!r.width||!r.height)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix()}
observer=new ResizeObserver(size);observer.observe(stage);size();
const clock=new THREE.Clock();const loader=new GLTFLoader();
loader.load(stage.dataset.modelUrl,gltf=>{if(disposed)return;scene.add(gltf.scene);mixer=new THREE.AnimationMixer(gltf.scene);clipMap=new Map(gltf.animations.map(c=>[c.name,c]));switchClip(latest);if(reduce.matches)mixer.setTime(0);renderer.render(scene,camera);document.dispatchEvent(new Event('cassi:model-ready'));const loop=()=>{if(disposed)return;const dt=Math.min(clock.getDelta(),.05);if(!document.hidden&&!reduce.matches)mixer.update(dt);renderer.render(scene,camera);raf=requestAnimationFrame(loop)};loop()},undefined,fail);
host.addEventListener('click',()=>document.querySelector('[data-action="pet"]')?.click());
host.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();document.querySelector('[data-action="pet"]')?.click()}});
window.addEventListener('pagehide',e=>{if(!e.persisted)fail()});
}catch(error){fail()}
}