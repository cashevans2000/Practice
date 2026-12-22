// Everything you see on the roof. draw(dt, world) reads the world; on(event, data) throws the confetti.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { T } from './world.js';
export const TEAMS = ['#E5322D', '#1F66E5', '#4FAE22', '#9A3BE0'];
const DEEP = 14, UP = new THREE.Vector3(0, 1, 0), INK = '#2A1410', CREAM = '#FFF1D6';
const LOOKS = [
  { a: '#E3BC8A', b: '#D6AB78', e1: '#158A80', e2: '#FFF1D6' },
  { a: '#A9E0FF', b: '#7CC4FA', e1: '#F2558A', e2: '#FFFFFF' },
  { a: '#4A4254', b: '#554C60', e1: '#F2B21F', e2: '#2B2433' },
];
const FOOD = ['#E5322D', '#4FAE22', '#FFD02B', '#FFF1D6', '#B5651D', '#FF7A2F'];

/** Collects coloured shapes and melts them into one mesh. */
function bag() {
  const L = [];
  const b = {
    add(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
      if (g.index) g = g.toNonIndexed(); g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); g.deleteAttribute('uv');
      const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3)); L.push(g); return b;
    },
    box: (w, h, d, c, x, y, z, rx, ry, rz) => b.add(new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz),
    cyl: (r1, r2, h, n, c, x, y, z, rx, ry, rz) => b.add(new THREE.CylinderGeometry(r1, r2, h, n), c, x, y, z, rx, ry, rz),
    ball: (r, c, x, y, z, sx = 1, sy = 1, sz = 1, d = 1) => { const g = new THREE.IcosahedronGeometry(r, d); g.scale(sx, sy, sz); return b.add(g, c, x, y, z); },
    poly: (pts, c, y) => { const g = new THREE.BufferGeometry(), v = []; for (let i = 1; i < pts.length - 1; i++) [pts[0], pts[i], pts[i + 1]].forEach((p) => v.push(p[0], y, p[1])); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { const q = []; for (let i = 0; i < v.length; i += 9) q.push(v[i], v[i + 1], v[i + 2], v[i + 6], v[i + 7], v[i + 8], v[i + 3], v[i + 4], v[i + 5]); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.computeVertexNormals(); } g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(v.length / 3 * 2), 2)); return b.add(g, c); },
    done: () => mergeGeometries(L),
  };
  return b;
}
const cartShape = (c) => {
  const b = bag(), wire = '#FFF6E6', dark = '#3A2A2E';
  b.box(2.3, 0.16, 1.1, dark, 0, 0.42, 0).box(2.35, 0.14, 1.3, c, 0, 0.72, 0);
  for (const s of [-1, 1]) { b.box(2.5, 0.2, 0.16, c, 0, 1.62, s * 0.68).box(2.4, 0.1, 0.09, wire, 0, 1.18, s * 0.67); for (let i = -3; i <= 3; i++) b.box(0.1, 0.8, 0.09, wire, i * 0.36, 1.18, s * 0.67); }
  b.box(0.2, 0.9, 1.4, c, 1.24, 1.2, 0, 0, 0, -0.14).box(0.16, 0.2, 1.5, c, -1.2, 1.62, 0); for (let i = -2; i <= 2; i++) b.box(0.09, 0.8, 0.1, wire, -1.2, 1.18, i * 0.27);
  for (const s of [-1, 1]) { b.cyl(0.19, 0.19, 0.14, 8, '#FFE27A', 1.38, 1.3, s * 0.42, 0, 0, Math.PI / 2 - 0.14).box(0.5, 0.12, 0.12, dark, -1.4, 1.82, s * 0.6, 0, 0, -0.5); for (const e of [-0.95, 0.95]) b.cyl(0.2, 0.2, 0.16, 8, INK, e, 0.2, s * 0.42, Math.PI / 2); }
  b.cyl(0.13, 0.13, 1.6, 8, CREAM, -1.62, 1.95, 0, Math.PI / 2).box(0.7, 0.36, 0.06, CREAM, 0, 1.3, 0.75).box(0.7, 0.36, 0.06, CREAM, 0, 1.3, -0.75);
  return b.done();
};
const wheelShape = (hub) => { const b = bag(); b.cyl(0.74, 0.74, 0.3, 14, INK, 0, 0, 0, Math.PI / 2).cyl(0.5, 0.5, 0.34, 10, CREAM, 0, 0, 0, Math.PI / 2).box(0.98, 0.24, 0.4, hub, 0, 0, 0).box(0.24, 0.98, 0.4, hub, 0, 0, 0); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; b.box(0.16, 0.24, 0.34, '#5A4348', Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0, 0, 0, a); } return b.done(); };
const henShape = () => {
  const b = bag(), s = '#C8641B', d = '#9E430F', bone = '#FFF1D6';
  b.ball(1.5, s, 0, 0, 0, 1, 1, 1.35, 2).ball(1.15, '#DB7E2B', 0.35, 0.35, 0.5, 1, 1, 1.2, 2).cyl(0.12, 0.12, 7, 8, '#B9B4B8', 0, 0, 0, Math.PI / 2);
  for (const q of [-1, 1]) { b.ball(0.72, d, 0.85 * q, 0.75, -1.3, 1, 0.9, 1.3).ball(0.42, d, 1.15 * q, 1.0, -2.2).cyl(0.14, 0.14, 0.9, 7, bone, 1.2 * q, 1.05, -2.7, Math.PI / 2).ball(0.24, bone, 1.36 * q, 1.12, -3.1).ball(0.24, bone, 1.08 * q, 1.0, -3.12).ball(0.55, d, 1.35 * q, -0.25, 1.1, 0.5, 0.8, 1.5); for (const z of [-2.7, 2.7]) b.cyl(0.1, 0.1, 1.2, 6, '#B9B4B8', 0.3 * q, 0, z, 0, 0, Math.PI / 2); }
  return b.done();
};
const gooseShape = () => bag().ball(0.75, '#FFFFFF', 0, 0.6, 0, 1.35, 0.85, 0.9, 2).cyl(0.17, 0.26, 1.25, 8, '#FFFFFF', 0.85, 1.45, 0, 0, 0, -0.2).ball(0.32, '#FFFFFF', 1.0, 2.1, 0, 1.15, 1, 1).cyl(0.02, 0.2, 0.62, 6, '#FF8A1F', 1.55, 2.05, 0, 0, 0, -Math.PI / 2).ball(0.09, INK, 1.2, 2.22, 0.25).ball(0.09, INK, 1.2, 2.22, -0.25).box(0.3, 0.09, 0.2, INK, 1.2, 2.38, 0.24, 0, 0, -0.4).box(0.3, 0.09, 0.2, INK, 1.2, 2.38, -0.24, 0, 0, -0.4).cyl(0, 0.35, 0.8, 5, '#EDE3D2', -1.15, 0.75, 0, 0, 0, 1.2).done();
const foods = () => [
  bag().ball(0.75, '#2F8F2A', 0, 0, 0, 1.25, 1, 1, 2).box(0.12, 1.52, 0.2, '#A8E48F').box(1.9, 0.12, 0.2, '#A8E48F').done(), // watermelon
  bag().box(0.75, 1.1, 0.75, '#FFFFFF').box(0.77, 0.4, 0.77, '#2F8FE0', 0, -0.1, 0).cyl(0.02, 0.54, 0.5, 4, '#FFFFFF', 0, 0.78, 0, 0, Math.PI / 4).done(), // milk
  bag().cyl(0.5, 0.5, 1.2, 12, '#E5322D').cyl(0.52, 0.52, 0.14, 12, '#D8D3CE', 0, 0.6, 0).cyl(0.52, 0.52, 0.14, 12, '#D8D3CE', 0, -0.6, 0).cyl(0.51, 0.51, 0.35, 12, '#FFF1D6').done(), // soup
  bag().cyl(0.28, 0.28, 2.4, 8, '#D98B3A').ball(0.28, '#D98B3A', 0, 1.2, 0).ball(0.28, '#D98B3A', 0, -1.2, 0).box(0.1, 0.4, 0.6, '#FFE0A8', 0, 0.5, 0, 0.5).box(0.1, 0.4, 0.6, '#FFE0A8', 0, -0.2, 0, 0.5).done(), // baguette
  bag().ball(0.62, '#F2B21F', 0, 0, 0, 1, 1.3, 1).cyl(0, 0.4, 0.9, 5, '#2F8F2A', 0, 1.1, 0).cyl(0, 0.5, 0.6, 5, '#4FAE22', 0, 0.9, 0, 0, 0.6).done(), // pineapple
  bag().cyl(0.85, 0.85, 0.6, 3, '#FFC933').ball(0.16, '#D99A12', 0.3, 0.26, 0.2).ball(0.2, '#D99A12', -0.2, 0.24, -0.1).done(), // cheese
];
function town(hx, hz) {
  const b = bag(); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, y = -DEEP, pick = (a) => a[Math.floor(rnd() * a.length)], sx = 0.95, sz = -0.7, dark = '#735A6C';
  const shade = (x, z, w, d, h, c) => b.poly([[x - w, z + d], [x - w, z - d], [x - w + sx * h, z - d + sz * h], [x + w + sx * h, z - d + sz * h], [x + w + sx * h, z + d + sz * h], [x + w, z + d]], c, y + 0.09);
  const car = (x, z, r, c) => { const w = r ? 0.85 : 1.8, d = r ? 1.8 : 0.85; shade(x, z, w, d, 1.3, dark); b.box(w * 2, 0.8, d * 2, c, x, y + 0.7, z).box(w * 1.15, 0.7, d * 1.5, '#4B5C7A', x, y + 1.4, z).box(w * 1.0, 0.12, d * 1.4, c, x, y + 1.78, z); };
  b.box(400, 1, 400, '#CDB05A', 0, y - 0.55, 0).box(hx * 2 + 34, 0.1, hz * 2 + 24, '#A08394', 0, y, 0);
  shade(0, 0, hx, hz, DEEP * 0.8, dark);
  const cols = ['#E5322D', '#1F8FBF', '#F2B21F', '#FFF1D6', '#4FAE22', '#C95FA0', '#E8783A'];
  for (const q of [-1, 1]) for (let i = -5; i <= 5; i++) { const x = q * (hx + 8), z = i * 3; b.box(6, 0.04, 0.2, CREAM, x, y + 0.12, z - 1.5); if (rnd() < 0.66) car(x + rnd() * 0.5, z, 0, pick(cols)); }
  for (let i = -8; i <= 8; i++) { const x = i * 3; b.box(0.2, 0.04, 5, CREAM, x - 1.5, y + 0.12, hz + 7); if (rnd() < 0.7) car(x, hz + 7, 1, pick(cols)); }
  const lx = hx + 21, lz = hz + 13;
  for (const q of [-1, 1]) { b.box(8, 0.1, 300, '#5E4C5C', q * lx, y + 0.02, 0).box(300, 0.1, 8, '#5E4C5C', 0, y + 0.03, q * lz); for (let i = -20; i < 20; i++) b.box(0.35, 0.04, 2.4, '#F2D9A0', q * lx, y + 0.12, i * 6).box(2.4, 0.04, 0.35, '#F2D9A0', i * 6, y + 0.12, q * lz); }
  const roofs = ['#C0432B', '#8A3B52', '#D9772B', '#3F6E78', '#A8553A'], walls = ['#FFE3B8', '#F5C08A', '#F0A58A', '#FFF1D6', '#C9D6B0'];
  for (let i = -8; i <= 8; i++) for (let j = -12; j <= 5; j++) {
    const x = i * 9.5 + rnd() * 2, z = j * 6.5 + rnd() * 2; if ((Math.abs(x) < lx + 7 && z > -lz - 6.5 && z < lz + 7) || z > 45) continue;
    if (rnd() < 0.28) { for (let k = 0; k < 4; k++) { const tx = x + rnd() * 7 - 3, tz = z + rnd() * 7 - 3, h = 2.5 + rnd() * 2; shade(tx, tz, 0.7, 0.7, h, '#94873F'); b.cyl(0, 1.5, h, 6, pick(['#5F8B3A', '#7C9A3C', '#D98B2B']), tx, y + h * 0.7, tz); } continue; }
    const w = 2.4 + rnd() * 1.2, d = 2.2 + rnd(), h = 2.6 + rnd() * (rnd() < 0.2 ? 8 : 2); shade(x, z, w, d, h, '#94873F'); b.box(w * 2, h, d * 2, pick(walls), x, y + h / 2, z);
    if (h < 6) { const g = new THREE.CylinderGeometry(0, 1, 2.2, 4); g.rotateY(Math.PI / 4); g.scale(w * 1.6, 1, d * 1.6); b.add(g, pick(roofs), x, y + h + 1.1, z); } else b.box(w * 2.1, 0.4, d * 2.1, pick(roofs), x, y + h, z); }
  return b.done();
}

export async function makeScene(ctx, el) {
  const calm = ctx.calm(), renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; el.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 16 / 9, 4, 260), HAZE = new THREE.Color('#F6A96B'); scene.background = HAZE; scene.fog = new THREE.Fog(HAZE, 52, 150);
  scene.add(new THREE.HemisphereLight('#FFE9CF', '#A0688A', 1.75)); const sun = new THREE.DirectionalLight('#FFC98A', 2.5); sun.position.set(-19, 20, 14); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.002; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), trash = [mat]; const keep = (x) => { trash.push(x); return x; };
  const basic = (o) => keep(new THREE.MeshBasicMaterial(Object.assign({ transparent: true, depthWrite: false }, o)));
  const mesh = (g, m = mat, cast = true) => { const o = new THREE.Mesh(keep(g), m); o.castShadow = cast; o.receiveShadow = cast; return o; };
  const inst = (g, m, n, par = scene) => { const o = new THREE.InstancedMesh(keep(g), m, n); o.frustumCulled = false; o.setColorAt(0, new THREE.Color('#fff')); par.add(o); return o; };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color(), V = new THREE.Vector3();
  const set = (o, i, x, y, z, sx, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => { o.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz))); };
  // faces: every player in five moods
  const faces = {}, MOODS = ['normal', 'happy', 'shock', 'mad', 'dead'];
  await Promise.all(ctx.players.map((p) => Promise.all(MOODS.map((m) => ctx.gremlinCanvas(p.look, m, 256).then((c) => { const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; (faces[p.id] = faces[p.id] || {})[m] = t; })))));
  // shop sign, on its own legs behind the building
  const sc = document.createElement('canvas'); sc.width = 1024; sc.height = 256; try { await document.fonts.load('120px "Bagel Fat One"'); } catch (e) { /* any font */ }
  { const g = sc.getContext('2d'); g.fillStyle = '#C9281C'; g.fillRect(0, 0, 1024, 256); g.fillStyle = '#FFD02B'; g.fillRect(0, 0, 1024, 14); g.fillRect(0, 242, 1024, 14); g.textAlign = 'center'; g.fillStyle = CREAM; g.font = '142px "Bagel Fat One", sans-serif'; g.fillText('Bulk & Regret', 512, 142); g.fillStyle = '#FFD02B'; g.font = '50px "Bagel Fat One", sans-serif'; g.fillText('Everything must go. Over the edge.', 512, 212); }
  const signT = keep(new THREE.CanvasTexture(sc)); signT.colorSpace = THREE.SRGBColorSpace; signT.anisotropy = 4;
  const sign = new THREE.Group(); { const f = new THREE.Mesh(keep(new THREE.PlaneGeometry(12, 3)), keep(new THREE.MeshBasicMaterial({ map: signT, fog: false }))); f.position.z = 0.26; sign.add(f, mesh(bag().box(12.3, 3.3, 0.5, '#7A1812').cyl(0.3, 0.3, 18, 8, '#6B4A55', -4, -9, -0.3).cyl(0.3, 0.3, 18, 8, '#6B4A55', 4, -9, -0.3).done(), mat, false)); scene.add(sign); }

  // ---- things that live through all rounds
  const bits = inst(new THREE.BoxGeometry(1, 1, 1), keep(new THREE.MeshLambertMaterial({ flatShading: true })), 240), B = []; for (let i = 0; i < 240; i++) { B.push({ life: 0 }); set(bits, i, 0, -99, 0, 0); } let bi = 0;
  const spray = (n, x, y, z, o) => { for (let i = 0; i < n; i++) { const b = B[bi = (bi + 1) % 240], a = Math.random() * 6.28, sp = (o.v || 5) * (0.35 + Math.random() * 0.8); b.x = x; b.y = y; b.z = z; b.vx = Math.cos(a) * sp + (o.dx || 0); b.vz = Math.sin(a) * sp + (o.dz || 0); b.vy = (o.up || 6) * (0.4 + Math.random() * 0.8); b.g = o.g == null ? 18 : o.g; b.s = (o.s || 0.3) * (0.6 + Math.random() * 0.8); b.life = b.max = (o.life || 0.9) * (0.7 + Math.random() * 0.6); b.r = Math.random() * 6; bits.setColorAt(bi, C.set(Array.isArray(o.c) ? o.c[Math.floor(Math.random() * o.c.length)] : o.c)); } bits.instanceColor.needsUpdate = true; };
  const goo = inst(new THREE.CircleGeometry(1, 9).rotateX(-Math.PI / 2), keep(new THREE.MeshLambertMaterial()), 36), G = []; for (let i = 0; i < 36; i++) { G.push({ life: 0 }); set(goo, i, 0, -99, 0, 0); } let gi = 0;
  const puddle = (x, y, z, s, c, life = 5) => { gi = (gi + 1) % 36; Object.assign(G[gi], { x, y: y + 0.03 + gi * 0.0006, z, s, life, r: Math.random() * 6, age: 0 }); goo.setColorAt(gi, C.set(c)); goo.instanceColor.needsUpdate = true; };
  const goose = new THREE.Group(), wingG = bag().box(0.8, 0.12, 1.3, '#F1E8DA', 0, 0, 0.65).box(0.5, 0.1, 0.5, '#D9CDBB', -0.1, 0, 1.45).done(), wl = mesh(wingG), wr = mesh(wingG); goose.add(mesh(gooseShape()), wl, wr); wl.position.set(-0.1, 0.9, 0.5); wr.position.set(-0.1, 0.9, -0.5); goose.visible = false; goose.scale.setScalar(1.15); scene.add(goose); const gs = { mode: 0, t: 0, x: 0, y: 0, z: 0 };
  const hens = [0, 1].map(() => { const o = mesh(henShape()); o.visible = false; scene.add(o); return o; }), lanes = [0, 1].map(() => { const o = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), basic({ color: '#E5322D' })); o.visible = false; scene.add(o); return o; });
  const shelf = foods(), rain = Array.from({ length: 6 * 4 }, (_, i) => { const o = mesh(shelf[i % 6]); o.visible = false; scene.add(o); return o; }), spots = inst(new THREE.RingGeometry(0.62, 1, 20).rotateX(-Math.PI / 2), basic({ color: '#FFFFFF', opacity: 0.85 }), 16);
  let set3 = null, carts = [], look = LOOKS[0], shake = 0, punch = 0, focus = null, time = 0; const fit = { D: 24, z: 0 }, now = { D: 24, z: 0, x: 0 };

  /** Finds the closest camera that still shows the whole roof. */
  function frame(hx, hz) {
    let D = 24, z = 0; cam.fov = 30; cam.updateProjectionMatrix();
    for (let i = 0; i < 30; i++) {
      place(0, z, D); let mx = 0, a = 9, b = -9;
      for (const [x, y, q] of [[-hx, 0, hz], [hx, 0, hz], [-hx, 2.6, -hz], [hx, 2.6, -hz], [hx, -0.8, hz]]) { V.set(x, y, q).project(cam); mx = Math.max(mx, Math.abs(V.x)); a = Math.min(a, V.y); b = Math.max(b, V.y); }
      z += ((a + b) / 2 + 0.11) * -D * 0.25; D *= Math.pow(Math.max(mx / 0.93, (b - a) / 1.36), 0.7);
    }
    fit.D = D; fit.z = z;
  }
  function place(x, z, D) { cam.position.set(x, D * 0.7, z + D * 0.714); cam.lookAt(x, 0, z); cam.updateMatrixWorld(); }

  function level(w, teams) {
    if (set3) { scene.remove(set3); set3.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !o.userData.shared) o.geometry.dispose(); }); } set3 = new THREE.Group(); scene.add(set3); look = LOOKS[w.round]; carts = []; focus = null; shake = punch = 0; now.x = 0; gs.mode = 0; goose.visible = false; B.forEach((b, i) => { b.life = 0; set(bits, i, 0, -99, 0, 0); }); G.forEach((g, i) => { g.life = 0; set(goo, i, 0, -99, 0, 0); });
    const h = w.half(); frame(h.x, h.z); now.D = fit.D * 1.12; now.z = fit.z; sign.position.set(0, teams.length > 2 ? 0.5 : 2.5, -h.z - 3.4); sign.scale.setScalar(h.x / 13.5);
    sun.color.set(w.round === 1 ? '#FFE9D6' : '#FFC98A'); const q = h.x + 3; Object.assign(sun.shadow.camera, { left: -q, right: q, top: q * 0.8, bottom: -q * 0.8, near: 2, far: 60 }); sun.shadow.camera.updateProjectionMatrix();
    const ground = new THREE.Mesh(town(h.x, h.z), mat); set3.add(ground);
    const g = new THREE.BoxGeometry(T * 0.985, DEEP, T * 0.985); g.translate(0, -DEEP / 2, 0); const c = [], n = g.attributes.normal; for (let i = 0; i < n.count; i++) { const k = n.getY(i) > 0.5 ? [1, 1, 1] : n.getZ(i) > 0.5 ? [0.78, 0.66, 0.66] : [0.62, 0.5, 0.56]; c.push(...k); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    set3.tiles = inst(g, mat, w.tiles.length, set3); set3.tiles.receiveShadow = true; w.tiles.forEach((t, i) => { set3.tiles.setColorAt(i, C.set(tint(w, t))); });
    if (w.walls.length) { set3.walls = inst(bag().box(T, 0.75, 0.34, '#D9694A', 0, 0.37, 0).box(T * 1.02, 0.16, 0.5, CREAM, 0, 0.8, 0).box(0.05, 0.6, 0.38, '#A8452E', -0.4, 0.35, 0).box(0.05, 0.6, 0.38, '#A8452E', 0.4, 0.35, 0).done(), mat, w.walls.length, set3); set3.walls.castShadow = true; }
    set3.vents = w.vents.map((v) => { const o = new THREE.Group(), top = mesh(bag().cyl(0.74, 0.74, 1.1, 12, '#3E4A63').cyl(0.25, 1.05, 0.45, 12, '#E5322D', 0, 0.74, 0).ball(0.2, '#FFD02B', 0, 1.02, 0).done()), b2 = bag(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; b2.box(0.44, 1.05, 0.1, i % 2 ? '#FFFFFF' : '#FFD02B', Math.cos(a) * 0.82, 0, Math.sin(a) * 0.82, 0, -a + 0.75); } top.add(mesh(b2.done())); top.position.y = 1.15; o.add(mesh(bag().cyl(0.72, 0.95, 0.6, 10, '#7C6A74', 0, 0.3, 0).done()), top); o.top = top; o.position.set(v.x, 0, v.z); o.scale.setScalar(v.r); set3.add(o); return o; });
    if (w.round === 2) { const s = new THREE.Shape(); s.moveTo(-0.5, 0.5); s.lineTo(-0.05, 0.5); s.lineTo(0.45, 0); s.lineTo(-0.05, -0.5); s.lineTo(-0.5, -0.5); s.lineTo(0, 0); set3.arrows = inst(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), keep(new THREE.MeshBasicMaterial({ color: '#FFC933' })), w.nz * Math.ceil(w.nx / 2), set3); set3.belt = 0; }
    teams.forEach((tm, i) => {
      const o = new THREE.Group(), body = mesh(cartShape(TEAMS[i])), W = [0, 1].map((s) => { const x = mesh(wheelShape(ctx.player(tm.pids[s]).color)); x.position.set(-0.15, 0.74, s ? 1.02 : -1.02); return x; }); o.add(body, W[0], W[1]); set3.add(o);
      const r = bag().add(new THREE.RingGeometry(1.75, 2.0, 28).rotateX(-Math.PI / 2), '#fff').poly([[2.05, -0.6], [2.05, 0.6], [2.95, 0]], '#fff', 0).done(), ring = new THREE.Mesh(r, basic({ color: TEAMS[i], opacity: 0.9, side: THREE.DoubleSide })); set3.add(ring);
      const solo = tm.pids[0] === tm.pids[1], kids = (solo ? [tm.pids[0]] : tm.pids).map((id, s) => { const sp = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: faces[id].normal, alphaTest: 0.35, fog: false }))); sp.center.set(0.5, 0.42); sp.userData.shared = true; set3.add(sp); return { id, sp, side: solo ? 0 : s ? 1 : -1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, free: false, mood: '', want: 0, until: 0 }; });
      carts.push({ o, body, W, ring, kids, sq: 1, lean: 0 });
    });
  }
  const tint = (w, t) => { const edge = t.ring === w.ring; if (edge) return (t.i + t.j) % 2 ? look.e1 : look.e2; if (w.round === 2) return w.band[t.j] ? (w.band[t.j] > 0 ? look.a : look.b) : '#C9A06F'; return (t.i + t.j) % 2 ? look.a : look.b; };
  const mood = (k, m, s = 0.9) => { k.want = m; k.until = time + s; };
  const all = (i, m, s) => carts[i] && carts[i].kids.forEach((k) => mood(k, m, s));

  const on = {
    hit(d) { const p = Math.min(1, d.p / 16); shake = Math.max(shake, p * 0.9); punch = Math.max(punch, p); spray(3 + p * 9, d.x, 1.1, d.z, { c: ['#FFD02B', '#FFF1D6', '#FF7A2F'], v: 4 + p * 8, s: 0.16 + p * 0.16, life: 0.5 }); if (d.p > 3) { all(d.who.i, 'mad', 0.8); all(d.whom.i, 'shock', 0.9); carts[d.whom.i].sq = 0.65; } if (d.p > 9) spray(5, d.x, 1.6, d.z, { c: FOOD, v: 5, up: 11, s: 0.36, life: 1.3 }); },
    clang(d) { shake = Math.max(shake, 0.2); spray(5, d.x, 0.8, d.z, { c: '#D9694A', v: 3, s: 0.2 }); }, crumble(d) { spray(10, d.o.x, 0.6, d.o.z, { c: ['#D9694A', '#A8452E', CREAM], v: 3 + d.p * 0.4, up: 7, s: 0.4, life: 1.3 }); shake = Math.max(shake, 0.4); },
    vent(d) { shake = Math.max(shake, 0.35); spray(4, d.x, 1.8, d.z, { c: ['#fff', '#FFD02B'], v: 3, up: 9, s: 0.2, life: 0.6 }); all(d.c.i, 'shock', 0.6); },
    rocket(d) { const c = d.c; shake = Math.max(shake, 0.25); all(c.i, 'happy', 1); spray(14, c.x - Math.cos(c.h) * 1.6, 0.6, c.z - Math.sin(c.h) * 1.6, { c: ['#FF7A2F', '#FFD02B', '#fff'], v: 3, up: 3, dx: -Math.cos(c.h) * 7, dz: -Math.sin(c.h) * 7, g: 3, s: 0.4, life: 0.5 }); },
    hop(d) { carts[d.c.i].sq = 0.8; all(d.c.i, 'normal', 1); },
    fall(d) { const c = d.c; shake = Math.max(shake, 0.6); focus = { c, t: 0.9 }; carts[c.i].kids.forEach((k, i) => { k.free = true; k.vx = c.vx * 0.55 + (Math.random() - 0.5) * 3; k.vz = c.vz * 0.55 + (i ? 2 : -2); k.vy = 11 + i * 2.5; k.spin = (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 5); mood(k, 'shock', 9); }); spray(14, c.x, 1.6, c.z, { c: FOOD, v: 3, up: 11, s: 0.4, dx: c.vx * 0.5, dz: c.vz * 0.5, life: 1.5 }); if (d.by != null) all(d.by, 'happy', 2.4); },
    splat(d) { const c = d.c; for (let i = 0; i < 4; i++) puddle(c.x + (Math.random() - 0.5) * 4, -DEEP + 0.2, c.z + (Math.random() - 0.5) * 4, 1.2 + Math.random() * 1.6, FOOD[(c.i + i) % 6], 25); spray(26, c.x, -DEEP + 0.5, c.z, { c: FOOD, v: 7, up: 13, s: 0.6, life: 1.3 }); shake = Math.max(shake, 0.25); },
    back(d) { carts[d.c.i].kids.forEach((k) => { k.free = false; k.sp.material.rotation = 0; mood(k, 'shock', 0.8); }); }, land(d) { carts[d.c.i].sq = 0.5; shake = Math.max(shake, 0.3); spray(8, d.c.x, 0.2, d.c.z, { c: ['#fff', '#E9D2B0'], v: 5, up: 3, s: 0.24, life: 0.5 }); all(d.c.i, 'mad', 1.4); },
    flat(d) { all(d.c.i, 'dead', 1.4); shake = Math.max(shake, 0.6); spray(10, d.c.x, 0.4, d.c.z, { c: ['#C8641B', '#FFD02B'], v: 6, s: 0.3 }); }, unflat(d) { carts[d.c.i].sq = 1.4; all(d.c.i, 'mad', 1); },
    hen() { shake = Math.max(shake, 0.35); }, bonk(d) { all(d.c.i, 'dead', 0.9); shake = Math.max(shake, 0.35); }, grocery(d) { const c = ['#E5322D', '#FFFFFF', '#E8783A', '#E9B66B', '#F2D21F', '#FFC933'][d.o.kind]; puddle(d.o.x, 0, d.o.z, 0.85, c, 2.2); spray(6, d.o.x, 0.4, d.o.z, { c: [c, '#4FAE22', '#fff'], v: 5, up: 7, s: 0.26 }); },
    goosewarn(d) { gs.mode = 1; gs.t = 0; gs.c = d.c; gs.x = -16; gs.y = 13; gs.z = -8; goose.visible = true; }, goose(d) { gs.mode = 2; gs.c = d.c; all(d.c.i, 'shock', 4); spray(12, d.c.x, 3, d.c.z, { c: '#fff', v: 3, up: 5, g: 5, s: 0.25, life: 1.2 }); shake = Math.max(shake, 0.3); }, gooseoff() { gs.mode = 3; gs.t = 0; },
    shrink() { shake = Math.max(shake, 0.35); }, tiles() { shake = Math.max(shake, 0.6); },
  };
  let ringWas = -1;
  function draw(dt, w, ts) {
    if (!set3) return; const d2 = dt * ts; time += dt;
    // roof
    const warn = w.tiles.some((t) => t.s); if (warn || ringWas !== w.ring || set3.fresh !== w) {
      w.tiles.forEach((t, i) => { if (t.s === 2) { const y = -14 * t.t * t.t; set(set3.tiles, i, t.x, Math.max(-DEEP * 1.6, y), t.z, y < -DEEP * 1.6 ? 0 : 1, 1, 1, 0.12 * t.t * (t.j % 2 ? 1 : -1), 0, 0.12 * t.t * (t.i % 2 ? 1 : -1)); } else { const j = t.s ? Math.random() * 0.1 : 0; set(set3.tiles, i, t.x + (t.s ? (Math.random() - 0.5) * 0.06 : 0), -j, t.z, 1); } set3.tiles.setColorAt(i, C.set(t.s === 1 ? (Math.sin(t.t * 16) > 0 ? '#FF3B2E' : '#FFF1D6') : t.s ? look.e1 : tint(w, t))); });
      set3.tiles.instanceMatrix.needsUpdate = true; set3.tiles.instanceColor.needsUpdate = true;
      if (ringWas !== w.ring || set3.fresh !== w) { const h = w.half(); frame(h.x + 0.6, h.z + 0.4); } ringWas = w.ring; set3.fresh = w;
    }
    if (set3.walls) { w.walls.forEach((o, i) => set(set3.walls, i, o.x, 0, o.z, o.dead ? 0 : 1, o.dead ? 0 : 1, o.dead ? 0 : 1, 0, o.side === 'e' || o.side === 'w' ? Math.PI / 2 : 0)); set3.walls.instanceMatrix.needsUpdate = true; }
    w.vents.forEach((v, i) => { const o = set3.vents[i]; o.top.rotation.y += d2 * (2.5 + v.hit * 22); const s = 1 + Math.sin(v.hit * 12) * v.hit * 0.35; o.scale.set(v.r * (2 - s), v.r * s, v.r * (2 - s)); });
    if (set3.arrows) { set3.belt += d2 * 1.3 * w.beltK; let i = 0; for (let j = 0; j < w.nz; j++) for (let q = 0; q < Math.ceil(w.nx / 2); q++) { const L = w.nx * T, d = w.band[j] * Math.sign(w.beltK); let x = ((q * 2 * T + set3.belt * w.band[j]) % L + L) % L - L / 2; const ok = d && w.solid(x - 0.5, w.tiles[j * w.nx].z) && w.solid(x + 0.5, w.tiles[j * w.nx].z); set(set3.arrows, i++, x, 0.02, w.tiles[j * w.nx].z, ok ? 1 : 0, 1, ok ? 0.9 : 0, 0, d < 0 ? Math.PI : 0); } set3.arrows.instanceMatrix.needsUpdate = true; }
    // carts
    w.carts.forEach((c, i) => {
      const v = carts[i], blink = c.prot > 0 && c.state === 'on' && !w.over && w.t > 1.6 && Math.sin(c.prot * 30) > 0.2, y = c.y + (c.hop > 0 ? Math.sin(c.hop / 0.45 * Math.PI) * 0.7 : 0);
      v.sq += ((c.flat > 0 ? 0.14 : 1) - v.sq) * Math.min(1, dt * (c.flat > 0 ? 30 : 11)); const wide = 1 + (1 - v.sq) * 0.35; v.o.position.set(c.x, y, c.z); v.o.rotation.set(0, -c.h, 0); v.o.scale.set(wide, v.sq, wide); if (c.state === 'fall') { v.o.rotateX(c.st * 3.5); v.o.rotateZ(-c.st * 2.6); }
      const vf = c.vx * Math.cos(c.h) + c.vz * Math.sin(c.h); v.body.rotation.z = c.rocket > 0 ? 0.24 : THREE.MathUtils.lerp(v.body.rotation.z, 0, 0.2); v.body.position.y = c.state === 'on' && Math.abs(vf) > 1 ? Math.abs(Math.sin(w.t * 26 + i)) * 0.05 : 0; v.W[0].rotation.z -= d2 * (vf * 0.5 + c.l * 5); v.W[1].rotation.z -= d2 * (vf * 0.5 + c.r * 5);
      v.o.visible = !blink && !(c.state === 'fall' && c.y < -DEEP); v.ring.visible = c.state === 'on'; v.ring.position.set(c.x, 0.05, c.z); v.ring.rotation.y = -c.h;
      if (c.rocket > 0) spray(1, c.x - Math.cos(c.h) * 1.5, 0.6, c.z - Math.sin(c.h) * 1.5, { c: ['#FF7A2F', '#FFD02B', '#fff'], v: 1.5, up: 2, g: 2, s: 0.45, life: 0.4 });
      else if (w.round === 1 && c.state === 'on' && Math.hypot(c.vx, c.vz) > 3 && Math.random() < 0.3) spray(1, c.x, 0.1, c.z, { c: '#fff', v: 1.5, up: 2, g: 5, s: 0.2, life: 0.5 });
      v.kids.forEach((k, s) => {
        if (k.free) { k.vy -= 21 * d2; k.x += k.vx * d2; k.y += k.vy * d2; k.z += k.vz * d2; k.sp.material.rotation += k.spin * d2; } else { const b = Math.sin(w.t * 9 + s * 2 + i) * 0.05 * (1 + Math.min(1, Math.hypot(c.vx, c.vz) / 4)), sx = -Math.sin(c.h) * k.side * 0.52, sz = Math.cos(c.h) * k.side * 0.52; k.x = c.x + sx; k.z = c.z + sz; k.y = y + 0.4 + 1.6 * v.sq + b; }
        const goosed = w.goose && w.goose.on && w.goose.c === c, m = k.until > time ? k.want : goosed ? 'shock' : c.press ? 'mad' : c.rocket > 0 ? 'happy' : 'normal'; if (m !== k.mood) { k.mood = m; k.sp.material.map = faces[k.id][m]; }
        k.sp.position.set(k.x, k.y, k.z); const z = 1.95; k.sp.scale.set(z * (1 + (1 - v.sq) * 0.3), z * 1.083 * (k.free ? 1 : Math.max(0.35, v.sq)), 1); k.sp.visible = k.y > -DEEP;
      });
    });
    // goose
    if (gs.mode) { gs.t += d2; const c = gs.c; let tx = c.x - Math.cos(c.h) * 0.9, ty = c.y + 2.0, tz = c.z - Math.sin(c.h) * 0.9; if (gs.mode === 3) { tx = 26; ty = 18; tz = -14; if (gs.t > 1.6) { gs.mode = 0; goose.visible = false; } } const k = gs.mode === 2 ? 1 - Math.exp(-dt * 18) : 1 - Math.exp(-dt * (gs.mode === 1 ? 2.8 : 1.6)); gs.x += (tx - gs.x) * k; gs.y += (ty - gs.y) * k; gs.z += (tz - gs.z) * k; goose.position.set(gs.x, gs.y + (gs.mode === 2 ? Math.abs(Math.sin(gs.t * 9)) * 0.25 : 0), gs.z); goose.rotation.y = gs.mode === 2 ? -c.h : 0.4; const f = Math.sin(time * (gs.mode === 2 ? 22 : 15)) * 0.8; wl.rotation.x = -f; wr.rotation.set(0, Math.PI, 0); wr.rotation.x = f; }
    // chicken
    hens.forEach((m, i) => { const o = w.hens[i], l = lanes[i]; m.visible = !!o; l.visible = !!o && o.wait > 0; if (!o) return; const land = o.wait > 0 ? Math.max(0, o.wait - 0.15) * 14 : 0; m.position.set(o.x, 1.5 + land + o.y, o.z); m.rotation.set(0, 0, -o.roll); const h = w.half(); l.position.set(0, 0.06, o.z); l.scale.set(h.x * 2, 1, 5); l.material.opacity = 0.28 + 0.24 * Math.sin(o.wait * 18); if (o.wait <= 0 && Math.random() < 0.5) spray(1, o.x, 1.8, o.z + (Math.random() - 0.5) * 3, { c: ['#fff', '#FFE9CF'], v: 1, up: 5, g: 1, s: 0.3, life: 0.7 }); });
    // groceries
    const used = {}; for (let i = 0; i < 16; i++) { const o = w.rain[i]; if (!o) { set(spots, i, 0, -99, 0, 0); continue; } const r = 0.5 + (1 - o.t / 1.25) * 1.0; set(spots, i, o.x, 0.07, o.z, r, 1, r); spots.setColorAt(i, C.set(o.t < 0.4 ? '#FF3B2E' : '#FFFFFF')); const n = (used[o.kind] = (used[o.kind] || 0) + 1) - 1; if (n < 4) { const m = rain[n * 6 + o.kind]; m.userData.on = time; m.visible = true; m.position.set(o.x, 0.6 + o.t * 15, o.z); m.rotation.set(o.t * o.spin, o.t * 3, o.t * o.spin * 0.7); } }
    rain.forEach((m) => { if (m.userData.on !== time) m.visible = false; }); spots.instanceMatrix.needsUpdate = true; spots.instanceColor.needsUpdate = true;
    B.forEach((b, i) => { if (b.life <= 0) return; b.life -= d2; b.vy -= b.g * d2; b.x += b.vx * d2; b.y += b.vy * d2; b.z += b.vz * d2; if (b.y < 0.1 && b.y > -0.6 && b.vy < 0 && b.g > 9 && w.solid(b.x, b.z)) { b.y = 0.1; b.vy *= -0.4; b.life -= 0.15; b.vx *= 0.6; b.vz *= 0.6; } const s = b.life > 0 ? b.s * Math.min(1, b.life / b.max * 2) : 0; set(bits, i, b.x, b.y, b.z, s, s, s, b.r + b.life * 6, b.r, b.life * 5); }); bits.instanceMatrix.needsUpdate = true;
    G.forEach((g, i) => { if (g.life <= 0) return; g.life -= d2; g.age += d2; if (g.y > -1) { g.x += w.belt(g.z) * d2; if (!w.solid(g.x, g.z)) g.life = 0; } const s = g.life > 0 ? g.s * Math.min(1, g.age * 12) * Math.min(1, g.life) : 0; set(goo, i, g.x, g.y, g.z, s, 1, s * 0.85, 0, g.r); }); goo.instanceMatrix.needsUpdate = true;
    // camera
    const k = 1 - Math.exp(-dt * 2.2); now.D += (fit.D - now.D) * k; now.z += (fit.z - now.z) * k; let fx = 0, fz = 0, zoom = 1 - punch * 0.05; if (focus) { focus.t -= dt; const e = calm ? 0 : Math.max(0, Math.sin(Math.max(0, focus.t) / 0.9 * Math.PI)); fx = focus.c.x * 0.16 * e; fz = (focus.c.z - 0) * 0.14 * e; zoom -= 0.07 * e; if (focus.t <= 0) focus = null; }
    punch = Math.max(0, punch - dt * 4); shake = Math.max(0, shake - dt * 1.9); const s = calm ? 0 : shake * shake * 0.55; place(fx + Math.sin(time * 61) * s, now.z + fz + Math.cos(time * 53) * s, now.D * zoom);
    renderer.render(scene, cam);
  }
  const size = () => { const W = el.clientWidth || 1280, H = el.clientHeight || 720; renderer.setSize(W, H, false); }; size();
  return {
    level, draw, size, on(n, d) { if (on[n]) on[n](d); }, info: () => renderer.info.render,
    /** Where a point on the roof is on the stage, 0..1. */
    at(x, y, z) { V.set(x, y, z).project(cam); return { x: (V.x + 1) / 2, y: (1 - V.y) / 2 }; },
    destroy() { if (set3) set3.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); trash.forEach((x) => x.dispose()); renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss(); if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement); },
  };
}
