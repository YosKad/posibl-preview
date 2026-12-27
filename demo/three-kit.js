// Shared by the 3D demos: renderer, soft shadows, sizing and a loop that sleeps while the page is hidden.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
export function world(host, {bg = '#dfe7ea', fov = 32} = {}) {
  const r = new THREE.WebGLRenderer({antialias: true, powerPreference: 'high-performance'}), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(fov, 1, .1, 400);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; scene.background = new THREE.Color(bg);
  const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; host.append(r.domElement); r.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none';
  const w = {r, scene, cam, tick: [], shift: 0, lift: 0};
  const size = () => { const W = host.clientWidth, H = host.clientHeight; if (!W || !H) return; let k = 1; try { if (frameElement) k = frameElement.getBoundingClientRect().width / innerWidth || 1; } catch {} r.setPixelRatio(Math.min(2, Math.max(1, devicePixelRatio * k))); r.setSize(W, H, false); cam.aspect = W / H; w.W = W; w.H = H; cam.setViewOffset(W, H, w.shift * W, w.lift * H, W, H); cam.updateProjectionMatrix(); w.onsize?.(W, H); };
  w.size = size; new ResizeObserver(size).observe(host); size();
  let last = performance.now(); w.start = () => { const f = t => { requestAnimationFrame(f); if (document.hidden) { last = t; return; } const d = Math.min(.05, (t - last) / 1000); last = t; w.tick.forEach(g => g(d, t / 1000)); r.render(scene, cam); }; requestAnimationFrame(f); };
  return w;
}
// drag to turn, pinch or wheel is left to the page
export function orbit(el, o) { let p = null; el.addEventListener('pointerdown', e => { p = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); }); el.addEventListener('pointermove', e => { if (!p) return; o.yaw -= (e.clientX - p[0]) * .005; o.pitch = Math.min(o.max ?? 1.35, Math.max(o.min ?? .35, o.pitch + (e.clientY - p[1]) * .004)); p = [e.clientX, e.clientY]; o.held = performance.now(); }); const up = () => p = null; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); }
export const rnd = s => () => (s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0, ((s ^ s >>> 14) >>> 0) / 4294967296);
export const wait = ms => new Promise(r => setTimeout(r, ms));
