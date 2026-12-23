// Splits the real microgravity platform into its moving parts, slims every model down and packs them as base64 text.
// usage (from a folder with the packages installed): node prepare_models.mjs <portfolio/public> <out folder>
import fs from 'fs'; import { createRequire } from 'module';
const require = createRequire(process.cwd() + '/');
const { NodeIO, Document } = require('@gltf-transform/core'), { ALL_EXTENSIONS } = require('@gltf-transform/extensions'), F = require('@gltf-transform/functions');
const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier: S } = require('meshoptimizer'); await MeshoptDecoder.ready; await MeshoptEncoder.ready; await S.ready;
const [, , PUB, OUT] = process.argv, io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
async function soup(f) {
  const d = await io.read(PUB + f), out = { P: [], I: [] };
  for (const n of d.getRoot().listNodes()) { const m = n.getMesh(); if (!m) continue; const M = n.getSkin() ? n.getSkin() && skinless(n) : n.getWorldMatrix(); for (const p of m.listPrimitives()) { const a = p.getAttribute('POSITION'), ix = p.getIndices(), o = out.P.length / 3, v = []; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, v); for (let k = 0; k < 3; k++) out.P.push(M[k] * v[0] + M[4 + k] * v[1] + M[8 + k] * v[2] + M[12 + k]); } for (let i = 0; i < ix.getCount(); i++) out.I.push(o + ix.getScalar(i)); } }
  return out;
}
function skinless(n) { return n.getWorldMatrix(); }
function weld(P, I) { const key = new Map(), Q = [], J = new Uint32Array(I.length); I.forEach((v, i) => { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], k = Math.round(x * 2e4) + ',' + Math.round(y * 2e4) + ',' + Math.round(z * 2e4); let q = key.get(k); if (q === undefined) { q = Q.length / 3; key.set(k, q); Q.push(x, y, z); } J[i] = q; }); return [Float32Array.from(Q), J]; }
function part(P, I, tris, err = .02) { let [Q, J] = weld(P, I); if (J.length / 3 > tris) J = S.simplify(J, Q, 3, tris * 3, err)[0]; return [Q, J]; }
async function pack(name, parts) {
  const d = new Document(), b = d.createBuffer(), sc = d.createScene();
  for (const [n, [P, I], crease] of parts) {
    // smooth normals inside a crease angle, hard edges outside it
    const fn = [], at = new Map(); for (let t = 0; t < I.length; t += 3) { const [a, c, e] = [I[t], I[t + 1], I[t + 2]].map(i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]), u = c.map((x, k) => x - a[k]), v = e.map((x, k) => x - a[k]); const N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; fn.push(N); for (let k = 0; k < 3; k++) { const i = I[t + k]; (at.get(i) || at.set(i, []).get(i)).push(t / 3); } }
    const pos = [], nor = [], idx = [], seen = new Map(), L = v => Math.hypot(...v) || 1, cos = Math.cos((crease || 40) * Math.PI / 180);
    for (let t = 0; t < I.length; t++) { const i = I[t], f = fn[t / 3 | 0], lf = L(f), s = [0, 0, 0]; for (const g of at.get(i)) { const G = fn[g]; if ((G[0] * f[0] + G[1] * f[1] + G[2] * f[2]) / (L(G) * lf) > cos) for (let k = 0; k < 3; k++) s[k] += G[k]; } const l = L(s), nn = s.map(x => x / l), key = i + '|' + nn.map(x => x.toFixed(1)).join(); let q = seen.get(key); if (q === undefined) { q = pos.length / 3; seen.set(key, q); pos.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); nor.push(...nn); } idx.push(q); }
    const pr = d.createPrimitive().setAttribute('POSITION', d.createAccessor().setType('VEC3').setArray(Float32Array.from(pos)).setBuffer(b)).setAttribute('NORMAL', d.createAccessor().setType('VEC3').setArray(Float32Array.from(nor)).setBuffer(b)).setIndices(d.createAccessor().setType('SCALAR').setArray(pos.length / 3 < 65536 ? Uint16Array.from(idx) : Uint32Array.from(idx)).setBuffer(b)).setMaterial(d.createMaterial(n));
    sc.addChild(d.createNode(n).setMesh(d.createMesh(n).addPrimitive(pr))); console.log(name, n, idx.length / 3, 'tris');
  }
  await d.transform(F.meshopt({ encoder: MeshoptEncoder, level: 'medium' })); const o = await io.writeBinary(d); fs.writeFileSync(`${OUT}/${name}.txt`, Buffer.from(o).toString('base64')); console.log(name, (o.length / 1024).toFixed(0) + ' KB');
}
{ // microgravity platform: outer frame, feet, controller stay put; the inner frame turns about X, the sample box about its own shaft
  const { P, I } = await soup('3d/microgravity/mmsa-medium.glb'), g = { outer: [], feet: [], control: [], inner: [], cube: [] };
  for (let t = 0; t < I.length; t += 3) { const c = [0, 1, 2].map(k => (P[I[t] * 3 + k] + P[I[t + 1] * 3 + k] + P[I[t + 2] * 3 + k]) / 3), [x, y, z] = c, cx = x - .031, r = Math.hypot(cx, z); let k = 'outer';
    if (y < .152) k = 'feet'; else if (x < -.372 && y < .5 && (x < -.395 || Math.abs(z) > .07)) k = 'control';
    else if (x > -.366 && x < .424 && y > .178 && y < .732 && !(x > .31 && y > .6)) { k = 'inner'; if ((y > .262 && y < .622 && Math.max(Math.abs(cx), Math.abs(z)) < .125) || (y > .668 && r < .15)) k = 'cube'; }
    g[k].push(I[t], I[t + 1], I[t + 2]); }
  await pack('mmsa', [['outer', part(P, g.outer, 6500)], ['feet', part(P, g.feet, 2400)], ['control', part(P, g.control, 3000)], ['inner', part(P, g.inner, 8000)], ['cube', part(P, g.cube, 5000)]]);
}
{ const { P, I } = await soup('3d/microscopes/microscope.glb'); await pack('microscope', [['body', part(P, I, 9e9), 35]]); }
{ const l = []; for (const [n, t] of [['base', 9000], ['skeleton', 24000], ['nervous', 24000]]) { const { P, I } = await soup(`models/anatomy/${n}-low.glb`); l.push([n, part(P, I, t, .05), 80]); } await pack('anatomy', l); }
