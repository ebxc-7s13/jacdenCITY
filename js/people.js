// Characters: Microsoft Rocketbox avatars (MIT) with their motion baked to a texture, so a whole crowd costs the CPU almost nothing.
import * as THREE from 'three';
import { V3, clamp, damp, angDiff, rng, get, bin, tex, Q } from './core.js';

const CAP = 20, NB = 23, W = NB * 3, CLIPS = ['idle', 'walk', 'stride', 'stroll', 'run', 'look', 'wait', 'talk', 'excited', 'listen', 'laugh', 'phone', 'text', 'sit', 'dance', 'cheer', 'clap'];
const SKIN = `attribute vec4 iP,iA,iB;attribute vec4 si,sw;uniform sampler2D bT;
mat4 bm(int r,int b){vec4 a=texelFetch(bT,ivec2(b*3,r),0),c=texelFetch(bT,ivec2(b*3+1,r),0),d=texelFetch(bT,ivec2(b*3+2,r),0);return transpose(mat4(a,c,d,vec4(0.,0.,0.,1.)));}
mat4 sk(float r){ivec4 k=ivec4(si+.5);int q=int(r+.5);mat4 m=bm(q,k.x)*sw.x+bm(q,k.y)*sw.y;if(sw.z>0.)m+=bm(q,k.z)*sw.z;if(sw.w>0.)m+=bm(q,k.w)*sw.w;return m;}
mat4 pose(){mat4 m=sk(iA.x);if(iA.z>.01)m=m*(1.-iA.z)+sk(iA.y)*iA.z;if(iB.y>.01)m=m*(1.-iB.y)+sk(iB.x)*iB.y;if(iB.z!=0.){float c=cos(iB.z),s=sin(iB.z);m=mat4(1.,0.,0.,0.,0.,c,s,0.,0.,-s,c,0.,0.,0.,0.,1.)*m;}return m;}
mat3 yawM(){float c=cos(iP.w),s=sin(iP.w);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}`;

export class People {
  constructor(scene) { this.scene = scene; this.types = {}; this.list = []; this.wait = {}; this.open = false; }
  async init() { const [j, c] = await Promise.all([get('assets/people/people.json'), bin('assets/people/clips.txt')]); this.j = j; this.c = c; this.par = j.bones.map(b => b[1]); }
  need(n) { return this.wait[n] ||= this.load(n); }
  async load(n) {
    const p = this.j.people[n], b = await bin(`assets/people/${n}.txt`), pos = new Float32Array(p.n * 3), u = new Uint16Array(b, p.p, p.n * 3); for (let i = 0; i < pos.length; i++) pos[i] = p.pl[i % 3] + u[i] / 65535 * p.ps[i % 3];
    const at = { position: new THREE.BufferAttribute(pos, 3), normal: new THREE.BufferAttribute(new Int8Array(b, p.no, p.n * 3).slice(), 3, true), uv: new THREE.BufferAttribute(new Uint16Array(b, p.uv, p.n * 2).slice(), 2, true), si: new THREE.BufferAttribute(new Uint8Array(b, p.si, p.n * 4).slice(), 4), sw: new THREE.BufferAttribute(new Uint8Array(b, p.sw, p.n * 4).slice(), 4, true) };
    const inv = [], loc = [], ra = new Float32Array(b, p.rest, NB * 16), la = new Float32Array(b, p.loc, NB * 3); for (let i = 0; i < NB; i++) { inv.push(new THREE.Matrix4().fromArray(ra, i * 16).invert()); loc.push(V3().fromArray(la, i * 3)); }
    const T = { n, g: p.g, h: p.h, clips: {}, lod: [] }; this.bake(T, p, inv, loc);
    const map = tex(`assets/people/${n}_c.webp`), nm = tex(`assets/people/${n}_n.webp`, { srgb: false }), un = { bT: { value: T.tex } };
    const mt = T.mat = new THREE.MeshStandardMaterial({ map, normalMap: nm, roughness: .74, metalness: 0, alphaTest: .45, side: THREE.DoubleSide }), dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .45 });
    mt.onBeforeCompile = s => { Object.assign(s.uniforms, un); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SKIN).replace('#include <beginnormal_vertex>', 'mat4 pm=pose();mat3 ym=yawM();vec3 objectNormal=normalize(ym*(mat3(pm)*normal));').replace('#include <begin_vertex>', 'vec3 transformed=ym*((pm*vec4(position,1.)).xyz*iA.w)+iP.xyz;'); };
    dm.onBeforeCompile = s => { Object.assign(s.uniforms, un); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SKIN).replace('#include <begin_vertex>', 'vec3 transformed=yawM()*((pose()*vec4(position,1.)).xyz*iA.w)+iP.xyz;'); }; mt.customProgramCacheKey = () => 'person'; dm.customProgramCacheKey = () => 'personD';
    p.lod.forEach(([c, o]) => { const g = new THREE.InstancedBufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, o, c).slice(), 1)); const I = {}; for (const k of ['iP', 'iA', 'iB']) { I[k] = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, I[k]); } const m = new THREE.Mesh(g, mt); m.customDepthMaterial = dm; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.visible = false; this.scene.add(m); T.lod.push({ g, m, I, n: 0 }); });
    this.types[n] = T; for (const q of this.list) if (q.type === n) q.T = T; return T;
  }
  bake(T, p, inv, loc) {
    const C = this.j.clips[p.g], c = this.c, names = CLIPS.filter(n => C[n]), rows = names.reduce((s, n) => s + C[n].N, 0), d = new Uint16Array(rows * W * 4), hf = THREE.DataUtils.toHalfFloat, k = p.hip / new Float32Array(c, C.idle.p, 3)[1], P = Array.from({ length: NB }, () => V3()), R = Array.from({ length: NB }, () => new THREE.Quaternion()), q = new THREE.Quaternion(), one = V3(1, 1, 1), m = new THREE.Matrix4(); let r = 0;
    for (const n of names) { const a = C[n], qs = new Int16Array(c, a.q, a.N * NB * 4), ps = new Float32Array(c, a.p, a.N * 3); T.clips[n] = { r, N: a.N, T: a.T, speed: a.speed * k };
      for (let f = 0; f < a.N; f++, r++) for (let i = 0; i < NB; i++) { q.fromArray(qs, (f * NB + i) * 4).normalize(); const u = this.par[i]; if (u < 0) { P[i].fromArray(ps, f * 3).multiplyScalar(k); R[i].copy(q); } else { R[i].copy(R[u]).multiply(q); P[i].copy(loc[i]).applyQuaternion(R[u]).add(P[u]); } m.compose(P[i], R[i], one).multiply(inv[i]); const e = m.elements, o = (r * W + i * 3) * 4; for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) d[o + y * 4 + x] = hf(e[x * 4 + y]); } }
    T.tex = new THREE.DataTexture(d, W, rows, THREE.RGBAFormat, THREE.HalfFloatType); T.tex.needsUpdate = true;
  }
  add(type, x, y, z, yaw, o = {}) { const p = { type, T: this.types[type], x, y, z, yaw, clip: 'idle', t: Math.random() * 5, rate: 1, s: 1, fade: 0, lean: 0, hide: false, ...o }; this.list.push(p); if (!p.T && this.open) this.need(type); return p; }
  // everybody except you and the guide arrives after the gate has opened, nearest first, two at a time
  async rest(x, z) { this.open = true; const D = {}; for (const p of this.list) if (!p.T) D[p.type] = Math.min(D[p.type] ?? 1e9, Math.hypot(p.x - x, p.z - z)); const q = Object.keys(D).sort((a, b) => D[a] - D[b]), go = async () => { while (q.length) await this.need(q.shift()).catch(() => { }); }; await Promise.all([go(), go()]); }
  play(p, c, rate = 1) { p.rate = rate; if (p.clip === c) return; p.old = p.clip; p.oldT = p.t; const T = p.T; if (T && T.clips[c].speed > 0 && T.clips[p.clip].speed > 0) p.t = p.t / T.clips[p.clip].T * T.clips[c].T; else p.t = 0; p.clip = c; p.fade = 1; }
  update(dt, cam, fwd) {
    const NEAR = { low: 6, medium: 16, high: 60, ultra: 110 }[Q.name];
    for (const n in this.types) for (const l of this.types[n].lod) l.n = 0;
    for (const p of this.list) {
      p.t += dt * p.rate; if (p.fade > 0) { p.fade = Math.max(0, p.fade - dt * 4.5); p.oldT += dt; } if (p.hide || !p.T) continue; const dx = p.x - cam.x, dy = p.y - cam.y, dz = p.z - cam.z, d = dx * dx + dy * dy + dz * dz; if (!p.keep && (d > 8100 || (dx * fwd.x + dz * fwd.z < -5 && d > 150))) continue;
      const L = p.keep || d < NEAR ? 0 : d < NEAR * 7 ? 1 : 2, l = p.T.lod[L]; if (l.n >= CAP) continue; const i = l.n++, k = p.T.clips[p.clip], f = ((p.t / k.T) % 1 + 1) % 1 * k.N, a = f | 0; l.I.iP.setXYZW(i, p.x, p.y, p.z, p.yaw); l.I.iA.setXYZW(i, k.r + a % k.N, k.r + (a + 1) % k.N, f - a, p.s); let o = 0; if (p.fade > 0 && p.old) { const e = p.T.clips[p.old]; o = e.r + (((p.oldT / e.T) % 1 + 1) % 1 * e.N | 0) % e.N; } l.I.iB.setXYZW(i, o, p.old ? p.fade * p.fade * (3 - 2 * p.fade) : 0, p.lean, 0);
    }
    for (const n in this.types) for (const l of this.types[n].lod) { l.g.instanceCount = l.n; l.m.visible = l.n > 0; if (l.n) for (const k in l.I) l.I[k].needsUpdate = true; }
  }
}

// Passers-by follow a web of footpaths, slow down for you, and sometimes stop to look around.
export class Crowd {
  constructor(people, phys, nodes, links, types, n) {
    this.P = people; this.phys = phys; this.nodes = nodes; this.adj = nodes.map(() => []); for (const [a, b] of links) { this.adj[a].push(b); this.adj[b].push(a); } this.R = rng(31); this.w = [];
    for (let i = 0; i < n; i++) { const a = this.R() * nodes.length | 0, b = this.pick(a), t = this.R(), A = nodes[a], B = nodes[b]; const p = people.add(types[i % types.length], A[0] + (B[0] - A[0]) * t, 0, A[1] + (B[1] - A[1]) * t, 0, { s: .96 + this.R() * .08 }); this.w.push({ p, a, b, side: (this.R() - .5) * 3, v: 1, stop: 0, clip: this.R() < .5 ? 'walk' : 'stroll' }); }
  }
  pick(a, not) { const l = this.adj[a].filter(x => x !== not); return (l.length ? l : this.adj[a])[this.R() * (l.length || 1) | 0]; }
  update(dt, pl) {
    for (const w of this.w) { const p = w.p; if (!p.T) continue; if (w.stop > 0) { w.stop -= dt; this.P.play(p, w.how); continue; }
      const B = this.nodes[w.b], A = this.nodes[w.a], ex = B[0] - A[0], ez = B[1] - A[1], el = Math.hypot(ex, ez) || 1, tx = B[0] - ez / el * w.side, tz = B[1] + ex / el * w.side, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
      if (d < 1.2) { const n = this.pick(w.b, w.a); w.a = w.b; w.b = n; if (this.R() < .22) { w.stop = 4 + this.R() * 7; w.how = ['look', 'phone', 'text', 'wait'][this.R() * 4 | 0]; } continue; }
      p.yaw += angDiff(p.yaw, Math.atan2(dx, dz)) * (1 - Math.exp(-dt * 4)); const px = pl.x - p.x, pz = pl.z - p.z, pd = Math.hypot(px, pz), ahead = pd < 1.7 && (px * Math.sin(p.yaw) + pz * Math.cos(p.yaw)) > 0; w.v = damp(w.v, ahead ? 0 : 1, 6, dt); const c = p.T.clips[w.clip], v = c.speed * 1.12 * w.v; p.x += Math.sin(p.yaw) * v * dt; p.z += Math.cos(p.yaw) * v * dt; this.phys.push(p, .3, 1.7); if (w.v < .3) this.P.play(p, 'idle'); else this.P.play(p, w.clip, 1.12); }
  }
}
