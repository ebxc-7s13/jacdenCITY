// Sky, sun, ground, river, skyline, traffic, monorail, airship and the drone show.
import * as THREE from 'three';
import { V3, clamp, lerp, damp, smooth, rng, col, Q, U, GLSL_NOISE, Kit, Atlas, mat, tex, get, bin, solidMat, glowMat, glassMat, beamMat } from './core.js';

/* ---------- time of day ---------- */
export const TIMES = {
  dusk: { zen: '#1b4378', mid: '#7f8fb0', hor: '#ffab78', low: '#c97a66', sun: '#ffb67a', sunI: 4.2, dir: [-.46, .36, .81], hemiS: '#93a9da', hemiG: '#575059', hemiI: 1.35, fog: '#8d7a86', fogD: .0042, night: .42, stars: .1, expo: 1.1, env: .9, name: 'Dusk' },
  night: { zen: '#040914', mid: '#0a1c33', hor: '#1f5164', low: '#123040', sun: '#9fc2ff', sunI: .85, dir: [.42, .62, .66], hemiS: '#3a5c8c', hemiG: '#1c2430', hemiI: .8, fog: '#122c3c', fogD: .0048, night: 1, stars: 1, expo: 1.12, env: .6, name: 'Night' },
  morning: { zen: '#3f7fc4', mid: '#9cc4e4', hor: '#ffe2bd', low: '#cfd3cf', sun: '#fff0d6', sunI: 3.6, dir: [.52, .55, .65], hemiS: '#bcd6f2', hemiG: '#8a8274', hemiI: 1.15, fog: '#c3d2dc', fogD: .0032, night: 0, stars: 0, expo: .86, env: .85, name: 'Morning' },
};

const IN_G = col('#8d8f96'), IN_S = col('#cdd8e6');
export class World {
  constructor(renderer, scene, phys) {
    this.r = renderer; this.scene = scene; this.phys = phys; this.time = 'dusk'; this.anim = [];
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; const s = this.sun.shadow; s.mapSize.set(Q.shadow, Q.shadow); s.camera.near = 1; s.camera.far = 260; s.bias = -.0004; s.normalBias = .05; scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1); scene.add(this.hemi); this.sun.layers.enable(1); this.hemi.layers.enable(1); scene.fog = new THREE.FogExp2(0x888888, .004);
    // a small pool of point lights that moves to whichever lamps are nearest
    this.lamps = []; this.pool = Array.from({ length: Q.lights }, () => { const l = new THREE.PointLight(0xffffff, 0, 16, 1.7); scene.add(l); return l; });
    this.sky(); this.outer = new THREE.Group(); scene.add(this.outer);
  }
  lamp(x, y, z, color, power = 30, range = 16) { const l = { p: V3(x, y, z), c: col(color), power, range }; this.lamps.push(l); return l; }

  /* ----- sky: painted once into a cube map, then free ----- */
  sky() {
    this.skyU = { zen: { value: col('#000') }, mid: { value: col('#000') }, hor: { value: col('#000') }, low: { value: col('#000') }, sun: { value: col('#fff') }, dir: { value: V3(0, 1, 0) }, stars: { value: 0 }, night: { value: 0 } };
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 zen,mid,hor,low,sun,dir;uniform float stars,night;${GLSL_NOISE}
      float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(7.1,3.7);a*=.5;}return s;}
      void main(){vec3 v=normalize(d);float h=v.y,sd=max(dot(v,normalize(dir)),0.);vec3 c=mix(hor,mid,smoothstep(0.,.26,h));c=mix(c,zen,smoothstep(.12,.78,h));c=mix(c,low,smoothstep(.02,-.2,h));
      float az=.5+.5*dot(normalize(v.xz+1e-4),normalize(dir.xz));c=mix(c*.62,c*1.12,mix(1.,az,(1.-smoothstep(.0,.6,h))));c+=sun*(pow(sd,900.)*9.+pow(sd,60.)*.55+pow(sd,7.)*.22)*(1.-night*.75);
      if(h>.02){vec2 p=v.xz/(h+.16)*1.5;float f=fb(p+fb(p*.7)*1.2),w=smoothstep(.46,.82,f)*smoothstep(.02,.22,h);vec3 cc=mix(mix(mid,zen,.35),hor*1.25+sun*.25*pow(sd,3.),smoothstep(.85,.3,f)*mix(.9,.25,smoothstep(.0,.6,h)));c=mix(c,cc,w*mix(.75,.4,night));}
      vec2 sp=vec2(atan(v.z,v.x)*140.,asin(clamp(v.y,-1.,1.))*160.);vec2 si=floor(sp);float sr=h21(si);float st=smoothstep(.988,1.,sr)*smoothstep(.45,.0,length(fract(sp)-.5))*smoothstep(.05,.35,h);c+=st*stars*vec3(.8,.9,1.)*2.4;
      // the ringed neighbour planet
      vec3 pd=normalize(vec3(.62,.40,-.68)),pu=normalize(cross(pd,vec3(0.,1.,0.))),pv=cross(pu,pd);vec2 q=vec2(dot(v,pu),dot(v,pv))/.105;if(dot(v,pd)>0.){float R=length(q);float disc=smoothstep(1.,.97,R);vec3 pn=vec3(q,sqrt(max(0.,1.-R*R)));float lit=clamp(dot(pn,normalize(vec3(-.55,.35,.62))),0.,1.);float band=vn(vec2(q.y*7.+vn(q*3.)*.8,3.));vec3 pc=mix(vec3(.95,.72,.55),vec3(.55,.68,.85),band)*(lit*1.05+.03);c=mix(c,c*.45+pc*.8,disc*smoothstep(.02,.2,h));
      vec2 rq=mat2(.94,-.34,.34,.94)*q;rq.y*=4.4;float rr=length(rq);float ring=smoothstep(1.35,1.42,rr)*smoothstep(2.35,2.2,rr)*(.55+.45*vn(vec2(rr*26.,1.)));float front=step(0.,-rq.y);c+=ring*vec3(.95,.82,.7)*.42*max(front,1.-disc);}
      gl_FragColor=vec4(c,1.);}` });
    this.skyScene = new THREE.Scene(); this.skyScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), m));
    this.cube = new THREE.WebGLCubeRenderTarget(Q.cube, { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearFilter }); this.cubeCam = new THREE.CubeCamera(.1, 100, this.cube); this.pm = new THREE.PMREMGenerator(this.r);
    // coloured light cards that only the reflections see, so wet stone and glass pick up the city
    const e = this.envScene = new THREE.Scene(); this.envSky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), m); e.add(this.envSky); this.cards = [];
    const R = rng(5); for (let i = 0; i < 34; i++) { const a = R() * 6.28, d = 14 + R() * 12, h = 2 + R() * 9, w = .5 + R() * 2, c = ['#4f8cff', '#38e1a4', '#ff5a5f', '#ffb23e', '#7fe3ff'][i % 5], b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), new THREE.MeshBasicMaterial({ color: col(c).lerp(col('#ffffff'), .45).multiplyScalar(2.6) })); b.position.set(Math.cos(a) * d, h * .4, Math.sin(a) * d); const k = new THREE.Mesh(new THREE.BoxGeometry(5, 12 + R() * 16, 5), new THREE.MeshBasicMaterial({ color: 0x0a0f16 })); k.position.set(Math.cos(a + .1) * 32, 4, Math.sin(a + .1) * 32); e.add(b, k); this.cards.push(b); }
  }
  setTime(n) {
    const T = TIMES[n]; this.time = n; const u = this.skyU; for (const k of ['zen', 'mid', 'hor', 'low', 'sun']) u[k].value.set(T[k]); u.dir.value.set(...T.dir).normalize(); u.stars.value = T.stars; u.night.value = T.night > .9 ? 1 : 0;
    this.sun.color.set(T.sun); this.sun.intensity = T.sunI; this.hemi.color.set(T.hemiS); this.hemi.groundColor.set(T.hemiG); this.hemi.intensity = T.hemiI; this.scene.fog.color.set(T.fog); this.scene.fog.density = T.fogD; U.night.value = T.night; U.glow.value = lerp(.62, 1.15, T.night); this.expo = T.expo; this.sunDir = u.dir.value;
    const tm = this.r.toneMapping; this.r.toneMapping = THREE.NoToneMapping; this.cubeCam.update(this.r, this.skyScene); this.scene.background = this.cube.texture; for (const c of this.cards) c.visible = T.night > .2; this.envRT?.dispose(); this.envRT = this.pm.fromScene(this.envScene, .02, .1, 100); this.scene.environment = this.envRT.texture; this.scene.environmentIntensity = T.env; this.r.toneMapping = tm; this.lampK = lerp(.15, 1, T.night); this.shadowDirty = true;
  }

  /* ----- the ground: one plane, painted by a zone map, wet enough to mirror the city ----- */
  ground() {
    const S = 1024, W = 280, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), X = x => (x + W / 2) / W * S, Z = z => (z + W / 2 - 12) / W * S, K = S / W;
    g.fillStyle = '#000'; g.fillRect(0, 0, S, S); const path = '#f00', rect = (x0, z0, x1, z1, f = path) => { g.fillStyle = f; g.fillRect(X(x0), Z(z0), (x1 - x0) * K, (z1 - z0) * K); }, disc = (x, z, r, f = path) => { g.fillStyle = f; g.beginPath(); g.arc(X(x), Z(z), r * K, 0, 7); g.fill(); };
    rect(-104, -106, 104, 128, '#700'); rect(-9, 20, 9, 126); disc(0, 0, 30); rect(-20, -40, 20, -20); rect(-44, -9, -20, 1); disc(-68, -4, 33); rect(20, -7, 98, 3); disc(96, -2, 9); rect(-34, 56, 0, 68); rect(0, 56, 34, 68); disc(54, 62, 27); disc(-62, -72, 26, '#3a0'); disc(62, -68, 21); rect(-5, 108, 5, 128);
    g.strokeStyle = path; g.lineWidth = 7 * K; g.beginPath(); g.moveTo(X(-66), Z(-26)); g.lineTo(X(-62), Z(-58)); g.moveTo(X(-20), Z(-30)); g.lineTo(X(-46), Z(-62)); g.moveTo(X(20), Z(-30)); g.lineTo(X(50), Z(-58)); g.moveTo(X(74), Z(-4)); g.lineTo(X(68), Z(-56)); g.stroke();
    const line = (r, x, z, w = .5) => { g.strokeStyle = '#ff0'; g.lineWidth = w * K; g.beginPath(); g.arc(X(x), Z(z), r * K, 0, 7); g.stroke(); }; for (const r of [11, 19, 29]) line(r, 0, 0); line(31, -68, -4); line(19, 62, -68);
    const road = (r, w, f) => { g.strokeStyle = f; g.lineWidth = w * K; g.beginPath(); g.roundRect(X(-116), Z(-118), 232 * K, 258 * K, r * K); g.stroke(); }; road(20, 14, '#00f');
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; const tx = (n, o) => tex(`assets/tex/${n}.webp`, { wrap: true, aniso: 8, ...o });
    const u = this.gU = { uZ: { value: t }, tA: { value: tx('asphalt') }, tAn: { value: tx('asphalt_n', { srgb: false }) }, tP: { value: tx('pave') }, tPn: { value: tx('pave_n', { srgb: false }) }, uRf: U.refl, uRm: U.reflM, uRo: U.reflOn, uT: U.t, uNight: U.night };
    const m = this.gMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8, metalness: 0 }); m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;varying vec4 vRp;uniform mat4 uRm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;vRp=uRm*vec4(vWp,1.);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp;varying vec4 vRp;uniform sampler2D uZ,tA,tAn,tP,tPn,uRf;uniform float uRo,uT,uNight;vec3 gN;float gWet,gWater;${GLSL_NOISE}`)
        .replace('#include <map_fragment>', `vec2 p=vWp.xz;vec3 z=texture2D(uZ,vec2((p.x+140.)/280.,1.-(p.y+128.)/280.)).rgb;if(abs(p.x)>139.||p.y<-127.||p.y>151.)z=vec3(0.,0.,.0);
        gWater=smoothstep(150.,151.,p.y)*(1.-smoothstep(338.,340.,p.y));float pv=smoothstep(.55,.8,z.r),mk=smoothstep(.35,.65,z.g)*step(.8,z.r),green=smoothstep(.1,.2,z.g)*(1.-step(.5,z.r));float big=vn(p*.11)*.6+vn(p*.37)*.3+vn(p*1.7)*.1;
        vec3 a=texture2D(tA,p*.22).rgb,b=texture2D(tP,p*.30).rgb;b=mix(b,vec3(dot(b,vec3(.33))),.7);vec3 base=mix(a*vec3(.62,.66,.74),b*vec3(.78,.88,1.),max(pv,.0));base=mix(base,a*vec3(.44,.47,.53),z.b);
        base=mix(base,vec3(.085,.17,.06)*(.45+.6*vn(p*5.)+.5*vn(p*23.)),green);gWet=smoothstep(.40,.72,big)*(1.-green);float seam=0.;if(pv>.5){vec2 q=abs(fract(p/2.)-.5);seam=smoothstep(.485,.495,max(q.x,q.y));}
        base*=(.82+.3*vn(p*.05))*mix(1.,.5,gWet)*(1.-.4*seam);base=mix(base,vec3(.004,.02,.032),gWater);diffuseColor.rgb=base;
        vec3 na=mix(texture2D(tAn,p*.22).xyz,texture2D(tPn,p*.30).xyz,pv)*2.-1.;na.xy*=mix(1.,.12,gWet);if(gWater>0.){float w=uT*.6;na=vec3(vn(p*.5+w)-.5+(vn(p*1.7-w*1.3)-.5)*.6,vn(p*.5-w+9.)-.5+(vn(p*1.6+w)-.5)*.6,3.);}gN=normalize(vec3(na.x,na.z*1.2,-na.y));`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.78,.13,gWet),.08,gWater);')
        .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);')
        .replace('#include <emissivemap_fragment>', `vec3 V=normalize(cameraPosition-vWp);float fr=pow(1.-max(V.y,0.),4.);vec3 em=vec3(0.);if(uRo>.5){vec2 q=vRp.xy/vRp.w+gN.xz*.045;vec3 rf=texture2D(uRf,q).rgb*.5+texture2D(uRf,q+vec2(0.,.012)).rgb*.25+texture2D(uRf,q-vec2(0.,.012)).rgb*.25;em=min(rf,vec3(3.))*(.05+.72*fr)*max(mix(.18,1.,gWet)*(1.-green),gWater);}
        em+=mk*vec3(.25,.75,1.)*(.25+.9*uNight);totalEmissiveRadiance=em;`);
    };
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1700, 1700, 60, 60).rotateX(-Math.PI / 2), m); mesh.receiveShadow = true; this.scene.add(mesh); this.groundMesh = mesh;
  }

  /* ----- skyline ----- */
  skyline(kit, inner) {
    const R = rng(77), tints = ['#5b6b80', '#6f7685', '#47586b', '#8a8078', '#5a7480', '#77808c'], acc = ['#4f8cff', '#38e1a4', '#ff5a5f', '#ffb23e', '#7fe3ff'];
    const tower = (k, x, z, w, d, h, o = {}) => {
      const c = tints[R() * tints.length | 0], a = acc[R() * acc.length | 0], st = o.st ?? R() * 6 | 0, F = { r: .42, m: .3, t: 2 + R() * .39 }, P = { r: .45, m: .5, t: 1 };
      if (st < 2) { const n = 2 + (R() * 3 | 0); let y = 0, ww = w, dd = d; for (let i = 0; i < n; i++) { const hh = h * (i === n - 1 ? 1 - y / h : (.35 + R() * .25)); const q = Math.min(hh, h - y); if (q < 2) break; k.box(x, y + q / 2, z, ww, q, dd, c, F); k.box(x, y + q + .3, z, ww + .5, .6, dd + .5, '#39434f', P); y += q; ww *= .78; dd *= .78; } k.glow(x, y + .1, z, ww / .78 + .66, .16, dd / .78 + .66, a, 2.6); }
      else if (st === 2) { k.cyl(x, h / 2, z, Math.min(w, d) / 2, h, c, { seg: 24, ro: .4, m: .3, t: F.t }); k.ring(x, h * .97, z, Math.min(w, d) / 2 + .3, .22, a, 2.6, { seg: 36 }); k.cyl(x, h + 2, z, w * .28, 4, '#39434f', { t: 1 }); }
      else if (st === 3) { const n = Math.max(6, h / 6 | 0); for (let i = 0; i < n; i++) k.box(x, (i + .5) * h / n, z, w * .86, h / n - .25, d * .86, c, { ...F, ry: i * .045 }); k.glow(x, h + .2, z, w * .5, .3, d * .5, a, 2.4, { ry: n * .045 }); }
      else if (st === 4) { k.box(x, h / 2, z, w, h, d, c, F); for (const s of [-1, 1]) k.glow(x + s * (w / 2 + .1), h / 2, z, .22, h * .96, .5, a, 2.2); k.box(x, h + 1.2, z, w * .5, 2.4, d * .5, '#39434f', P); }
      else { k.box(x - w * .27, h / 2, z, w * .42, h, d, c, F); k.box(x + w * .27, h * .42, z, w * .42, h * .84, d, c, F); k.box(x, h * .6, z, w * .3, 3, d * .5, '#39434f', P); k.glow(x, h * .6 - 1.7, z, w * .3, .2, d * .5, a, 2.2); }
      if (R() < .4 && h > 45) { k.cyl(x, h + 9, z, .22, 18, '#2a323c', { seg: 6 }); k.glow(x, h + 18, z, .7, .7, .7, '#ff5a5f', 4, { pulse: 2.2, ph: R() * 6 }); }
      if (o.s) k.solid(x, h / 2, z, w + .4, h, d + .4);
    };
    this.tower = tower; for (const [x, z, w, d, h, st] of inner) tower(kit, x, z, w, d, h, { st, s: true });
    // far rings, split in quarters so what is behind you costs nothing
    const qs = [0, 1, 2, 3].map(() => new Kit(this.phys)); const spots = [];
    for (let i = 0; i < 2600 && spots.length < 210; i++) { const x = (R() - .5) * 640, z = -340 + R() * 760; if (Math.abs(x) < 132 && z > -136 && z < 158) continue; if (z > 128 && z < 352) continue; const w = 13 + R() * 17, d = 13 + R() * 17; if (spots.some(s => Math.abs(s[0] - x) < (s[2] + w) / 2 + 5 && Math.abs(s[1] - z) < (s[3] + d) / 2 + 5)) continue; spots.push([x, z, w, d]); }
    for (const [x, z, w, d] of spots) { const e = Math.hypot(x, z), near = clamp(1 - (e - 130) / 260); let h = 26 + R() * 60 + near * 38 * R(); if (R() < .1) h += 70; if (z > 340) h *= .8; tower(qs[(x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)], x, z, w, d, h); }
    // the space elevator on the horizon
    qs[0].cyl(-150, 300, -330, 1.1, 640, '#9fb2c4', { seg: 8 }); for (let i = 0; i < 9; i++) qs[0].glow(-150, 60 + i * 62, -330, 4.2, .8, 4.2, '#ffd9a8', 3); qs[0].cyl(-150, 24, -330, 26, 48, '#4d5a69', { r2: 9, seg: 20, t: 1 });
    // cantilever bridge over the river, a nod to Howrah
    const B = qs[2], bx = -84, steel = '#8d99a6', z0 = 146, z1 = 344, H = 52; B.box(bx, 9, (z0 + z1) / 2, 17, 1.2, z1 - z0, '#4a535e', { t: 1, r: .7 }); for (const s of [-1, 1]) B.glow(bx + s * 8.7, 9.9, (z0 + z1) / 2, .15, .2, z1 - z0, '#ffd9a8', 2);
    const beam = (x, ya, za, yb, zb, r = .75) => { const L = Math.hypot(yb - ya, zb - za); B.box(x, (ya + yb) / 2, (za + zb) / 2, r, r, L, steel, { rx: -Math.atan2(yb - ya, zb - za), r: .5, m: .6 }); };
    const top = z => { const a = Math.abs(z - 245), t = 50; return a < t ? lerp(20, H, smooth(0, 1, a / t)) : lerp(H, 12, smooth(0, 1, (a - t) / 49)); }; for (const s of [-1, 1]) { const x = bx + s * 8.6; for (let z = z0; z < z1; z += 11) { beam(x, top(z), z, top(z + 11), z + 11, 1.1); beam(x, 9.5, z, top(z + 11), z + 11, .5); beam(x, 9.5, z + 11, top(z), z, .5); B.box(x, (9 + top(z)) / 2, z, .6, top(z) - 9, .6, steel, { r: .5, m: .6 }); } for (const z of [195, 295]) { B.box(x, H / 2, z, 2, H, 2.6, steel, { r: .5, m: .6 }); B.glow(x, H + 1, z, 1.4, 1, 1.4, '#ff5a5f', 4, { pulse: 1.6 }); } } for (const z of [195, 295]) for (const y of [24, 36, 50]) B.box(bx, y, z, 17, 1.4, 1.4, steel, { r: .5, m: .6 });
    // embankment
    B.box(0, .3, 149.4, 420, .9, 1.4, '#59616b', { t: 3, r: .9 }); for (let x = -200; x < 200; x += 9) B.glow(x, 1, 149.4, .16, .5, .16, '#ffd9a8', 3);
    for (const k of qs) { const g = new THREE.Group(); k.build(g, { shadow: false, receive: false }); this.outer.add(g); }
    this.outer.traverse(o => o.layers.enable(1));
  }

  /* ----- trees ----- */
  async trees(spots) {
    const [j, b] = await Promise.all([get('assets/models/trees.json'), bin('assets/models/trees.txt')]), geo = m => { const g = new THREE.BufferGeometry(), q = new Uint16Array(b, m.p, m.n * 3), p = new Float32Array(m.n * 3); for (let i = 0; i < p.length; i++) p[i] = m.pl[i % 3] + q[i] / 65535 * m.ps[i % 3]; g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, m.no, m.n * 3).slice(), 3, true)); const u = new Uint16Array(b, m.uv, m.n * 2), v = new Float32Array(m.n * 2); for (let i = 0; i < v.length; i++) v[i] = m.ul[i % 2] + u[i] / 65535 * m.us[i % 2]; g.setAttribute('uv', new THREE.BufferAttribute(v, 2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, m.ix, m.i).slice(), 1)); return g; };
    const share = { low: .2, medium: .32, high: .6, ultra: 1 }[Q.name], big = Math.sqrt(1 / share) * .94;
    const thin = g => { if (share >= 1) return g; const P = g.attributes.position.array, ix = [], n = g.attributes.position.count >> 2; for (let q = 0; q < n; q++) { if (q * .61803 % 1 >= share) continue; for (let c = 0; c < 3; c++) { let m = 0; for (let v = 0; v < 4; v++) m += P[(q * 4 + v) * 3 + c] / 4; for (let v = 0; v < 4; v++) { const p = (q * 4 + v) * 3 + c; P[p] = m + (P[p] - m) * big; } } for (let k = 0; k < 6; k++) ix.push(g.index.array[q * 6 + k]); } g.setIndex(ix); return g; };
    const bark = new THREE.MeshStandardMaterial({ map: tex('assets/tex/bark.webp', { wrap: true }), roughness: .95, metalness: 0 }), d = new THREE.Object3D(); this.treeM = [];
    for (const n of ['aspen', 'oak']) {
      const S = spots.filter(s => s[3] === n); if (!S.length) continue; const leaf = new THREE.MeshStandardMaterial({ map: tex(`assets/tex/leaf_${n}.webp`), alphaTest: .42, side: THREE.DoubleSide, roughness: .75, metalness: 0, color: n === 'oak' ? 0xb9d3a4 : 0xd6dc9a });
      leaf.onBeforeCompile = s => { s.uniforms.uT = U.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec3 ip=instanceMatrix[3].xyz;transformed.x+=sin(uT*1.3+ip.x+position.y*7.)*.006*position.y;transformed.z+=cos(uT*1.7+ip.z+position.x*9.)*.005*position.y;\n#endif'); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.07;'); };
      for (const [k, mt] of [['b', bark], ['l', leaf]]) { const g = geo(j[`${n}.${k}`]), m = new THREE.InstancedMesh(k === 'l' ? thin(g) : g, mt, S.length); S.forEach(([x, z, h, , y = 0], i) => { d.position.set(x, y, z); d.rotation.set(0, x * 7.7 + z, 0); d.scale.setScalar(h); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); m.castShadow = true; m.receiveShadow = k === 'b'; if (k === 'l') m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leaf.map, alphaTest: .42 }); m.computeBoundingSphere(); this.scene.add(m); this.treeM.push(m); }
    }
  }

  /* ----- things that move through the sky ----- */
  traffic() {
    const body = new Kit(null), sm = (k, f) => { const g = new THREE.Group(); f(k); k.build(g); return g; }, paths = [];
    // hover-auto: the auto-rickshaw, two hundred years on
    const auto = sm(new Kit(null), k => { k.box(0, .75, 0, 1.5, .7, 2.9, '#1f8a5b', { r: .35, m: .4 }); k.box(0, 1.9, -.25, 1.5, .18, 2.3, '#f2c230', { r: .5, m: .1 }); for (const [x, z] of [[-.68, .8], [.68, .8], [-.68, -1.3], [.68, -1.3]]) k.box(x, 1.45, z, .08, .9, .08, '#222', {}); k.box(0, 1.35, 1.0, 1.35, .75, .05, '#17242c', { r: .1, m: .8, rx: -.25 }); k.box(0, .7, 1.55, 1.0, .5, .5, '#1f8a5b', { r: .35, m: .4 }); k.box(0, .3, 0, 1.2, .16, 2.4, '#20262d', { m: .8 }); k.box(0, 1.2, -.9, 1.3, .5, .5, '#2b2b33', { r: .8 }); k.glow(0, .85, 1.82, .5, .22, .06, '#fff3d6', 5); for (const s of [-1, 1]) { k.glow(s * .55, .9, -1.47, .28, .14, .05, '#ff3a30', 5); k.glow(s * .5, .2, 0, .28, .06, 2.1, '#7fe3ff', 3); } k.glow(0, 2.06, .4, .7, .2, .1, '#ffd35a', 3); });
    const pod = sm(new Kit(null), k => { k.box(0, .8, 0, 1.9, .55, 4.4, '#7d8794', { r: .22, m: .8 }); k.box(0, 1.28, -.2, 1.6, .5, 2.3, '#0f1a22', { r: .08, m: .9 }); k.box(0, .72, 2.35, 1.6, .3, .5, '#7d8794', { r: .22, m: .8 }); k.box(0, .72, -2.35, 1.7, .4, .4, '#59616b', { m: .8 }); for (const s of [-1, 1]) { k.box(s * 1.02, .55, 1.3, .3, .4, 1, '#2a323c', { m: .8 }); k.box(s * 1.02, .55, -1.3, .3, .4, 1, '#2a323c', { m: .8 }); k.glow(s * .6, .82, 2.62, .5, .1, .05, '#e6f4ff', 6); k.glow(s * .62, .86, -2.57, .55, .09, .05, '#ff3a30', 5); k.glow(s * 1.02, .32, 1.3, .22, .05, .8, '#7fe3ff', 3); k.glow(s * 1.02, .32, -1.3, .22, .05, .8, '#7fe3ff', 3); } });
    const loop = (hx, hz, cz, y, n, sp, dir, kind) => { const R = 22, P = new THREE.CurvePath(), a = []; for (const [sx, sz, st] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 8; i++) { const t = (st + i / 8) * Math.PI / 2; a.push(V3(sx * (hx - R) + Math.cos(t) * R, y, cz + sz * (hz - R) + Math.sin(t) * R)); } const c = new THREE.CatmullRomCurve3(a, true, 'centripetal'); c.arcLengthDivisions = 260; const L = c.getLength(), N = 240, pts = c.getSpacedPoints(N); for (let i = 0; i < n; i++) paths.push({ pts, N, L, o: i / n + Math.sin(i * 7) * .01, sp: sp * dir / L, dir, kind, y, ph: i * 1.7 }); };
    const n = Q.traffic; loop(113.5, 126.5, 11, .25, n * .2 | 0, 9, 1, 0); loop(118.5, 131.5, 11, .25, n * .2 | 0, 11, -1, 1); loop(124, 120, 0, 34, n * .2 | 0, 20, 1, 1); loop(150, 160, -10, 52, n * .2 | 0, 26, -1, 1); loop(96, 140, 20, 66, n * .12 | 0, 17, -1, 0); loop(210, 190, 0, 78, n * .1 | 0, 30, 1, 1);
    const ms = [auto, pod].map((g, k) => { const c = paths.filter(p => p.kind === k); return g.children.filter(m => m.isMesh).map(m => { const im = new THREE.InstancedMesh(m.geometry, m.material, c.length); im.frustumCulled = false; im.layers.enable(1); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.scene.add(im); return [im, c]; }); }).flat();
    const d = new THREE.Object3D(), a = V3(), b = V3(); this.cars = paths;
    this.anim.push(t => { for (const [im, c] of ms) { c.forEach((p, i) => { let s = ((p.o + t * p.sp) % 1 + 1) % 1 * p.N, k = s | 0; a.copy(p.pts[k]).lerp(p.pts[(k + 1) % p.N], s - k); b.copy(p.pts[(k + 2) % p.N]).sub(p.pts[k]); p.x = a.x; p.z = a.z; d.position.set(a.x, a.y + Math.sin(t * 1.6 + p.ph) * (p.y > 5 ? .6 : .07), a.z); d.rotation.set(0, Math.atan2(b.x * p.dir, b.z * p.dir), 0); d.scale.setScalar(p.y > 5 ? 1.35 : 1); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.instanceMatrix.needsUpdate = true; } });
  }
  monorail() {
    const k = new Kit(this.phys), a = []; const hx = 106, hz = 116, cz = 10, R = 26; for (const [sx, sz, st] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 8; i++) { const t = (st + i / 8) * Math.PI / 2; a.push(V3(sx * (hx - R) + Math.cos(t) * R, 15, cz + sz * (hz - R) + Math.sin(t) * R)); }
    const c = new THREE.CatmullRomCurve3(a, true, 'centripetal'), N = 160, p = c.getSpacedPoints(N), L = c.getLength(); for (let i = 0; i < N; i++) { const u = p[i], v = p[(i + 1) % N], l = u.distanceTo(v), ry = Math.atan2(v.x - u.x, v.z - u.z), mx = (u.x + v.x) / 2, mz = (u.z + v.z) / 2; k.box(mx, 14.6, mz, 1.1, .8, l + .3, '#aeb8c2', { ry, r: .4, m: .5 }); for (const s of [-1, 1]) k.glow(mx + Math.cos(ry) * s * .58, 14.6, mz - Math.sin(ry) * s * .58, .05, .12, l + .2, '#7fe3ff', 2, { ry }); if (i % 6 === 0) { k.box(u.x, 7, u.z, 1.1, 14, 1.1, '#6b7580', { ry, t: 3, r: .8 }); k.solid(u.x, 7, u.z, 1.1, 14, 1.1, ry); } }
    const g = new THREE.Group(); k.build(g); this.scene.add(g); g.traverse(o => o.layers.enable(1));
    const tk = new Kit(null); tk.box(0, 1.35, 0, 2.5, 2.3, 9.4, '#d7dde2', { r: .25, m: .5 }); tk.box(0, 1.65, 0, 2.56, .95, 8.8, '#0e1820', { r: .08, m: .9 }); tk.glow(0, .5, 0, 2.6, .12, 9, '#ff5a5f', 2.4); tk.glow(0, 1.65, 0, 2.3, .5, 8.4, '#ffd9a8', .6); const tg = new THREE.Group(); tk.build(tg);
    const cars = [0, 1, 2, 3].map(() => { const x = tg.clone(); this.scene.add(x); x.traverse(o => { o.matrixAutoUpdate = true; o.layers.enable(1); }); return x; }), pt = c.getSpacedPoints(600);
    this.anim.push(t => cars.forEach((x, i) => { const s = (((t * 21 - i * 9.8) / L) % 1 + 1) % 1 * 600, n = s | 0, u = pt[n], v = pt[(n + 1) % 600]; x.position.lerpVectors(u, v, s - n); const w = pt[(n + 3) % 600]; x.rotation.y = Math.atan2(w.x - u.x, w.z - u.z); }));
  }
  airship(pics) {
    const k = new Kit(null), g = new THREE.Group(); k.geo(new THREE.SphereGeometry(1, 28, 16), mat(0, 0, 0, 0, 0, 0, 5, 5, 17), '#c9d2da', { r: .35, me: .4, t: 1 }); k.box(0, -5.2, 1, 3, 1.6, 8, '#3a444f', { m: .6 }); for (const a of [0, 1, 2, 3]) k.box(Math.cos(a * 1.57) * 4, Math.sin(a * 1.57) * 4, -14, a % 2 ? .3 : 5, a % 2 ? 5 : .3, 5, '#ff5a5f', { r: .5 }); k.glow(0, -5.9, 1, 2.4, .15, 7, '#7fe3ff', 3); for (const s of [-1, 1]) { k.box(s * 5.35, 0, 0, .3, 8.2, 14, '#141b22', { m: .6 }); k.text([{ t: 'jacdenCITY', s: 1.1, w: 700, align: 'center' }], s * 5.55, -4.7, 0, s * Math.PI / 2, { width: 12, k: 1.6, ppm: 40 }); }
    k.build(g); for (const s of [-1, 1]) pics.frame(g, 'mg-hybrid', mat(s * 5.56, .3, 0, s * Math.PI / 2), 12.6, 1.778).p.far = 260; g.traverse(o => { o.layers.enable(1); }); this.scene.add(g); this.ship = g;
    this.anim.push(t => { const a = t * .022 + 2.2; g.position.set(Math.cos(a) * 88, 58 + Math.sin(t * .3) * 2, Math.sin(a) * 88); g.rotation.y = -a; for (const p of pics.list) if (p.group === g) p.pos.copy(g.position); });
  }
  drones() {
    const n = Q.drones, shape = (f, w) => { const c = document.createElement('canvas'), W = 240, H = 90; c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = g.strokeStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.lineJoin = 'round'; f(g, W, H); const d = g.getImageData(0, 0, W, H).data, l = []; for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) if (d[(y * W + x) * 4 + 3] > 120) l.push([x, y]); const o = new Float32Array(n * 3), R = rng(9); for (let i = 0; i < n; i++) { const p = l[(i + .5) / n * l.length | 0]; o[i * 3] = (p[0] / W - .5) * w + R() * .3; o[i * 3 + 1] = (.5 - p[1] / H) * w * H / W + R() * .3; o[i * 3 + 2] = (R() - .5) * 1.2; } return o; };
    const txt = (s, z) => (g, W, H) => { g.font = `700 ${z}px "Chakra Petch",sans-serif`; g.fillText(s, W / 2, H / 2 + 4); };
    const S = [shape(txt('jacdenCITY', 44), 60), shape((g, W, H) => { g.beginPath(); const y = H / 2; for (let i = 0; i < 3; i++) { const x = i * 80; g.lineTo(x + 4, y); g.lineTo(x + 24, y); g.lineTo(x + 30, y - 10); g.lineTo(x + 36, y); g.lineTo(x + 42, y + 10); g.lineTo(x + 48, y - 38); g.lineTo(x + 55, y + 26); g.lineTo(x + 60, y); g.lineTo(x + 78, y); } g.stroke(); }, 66), shape(txt('SRV', 92), 52), shape((g, W, H) => { for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(W / 2, H / 2, 58, 18, i * Math.PI / 3, 0, 7); g.stroke(); } g.beginPath(); g.arc(W / 2, H / 2, 8, 0, 7); g.fill(); }, 74), shape((g, W, H) => { g.beginPath(); g.arc(W / 2, H / 2, 40, 0, 7); g.stroke(); g.beginPath(); g.arc(W / 2 + 6, H / 2 - 2, 14, 0, 7); g.fill(); for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(W / 2 + Math.cos(i * 2.4) * 27, H / 2 + Math.sin(i * 2.4) * 27, 3, 0, 7); g.fill(); } }, 80)];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(S[0].slice(), 3)); g.setAttribute('to', new THREE.BufferAttribute(S[1].slice(), 3)); const id = new Float32Array(n).map((_, i) => i / n); g.setAttribute('id', new THREE.BufferAttribute(id, 1)); const u = { m: { value: 0 }, uT: U.t, px: { value: 1 }, k: { value: 1 }, gold: { value: 0 } };
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec3 to;attribute float id;uniform float m,uT,px;varying float q;void main(){float e=clamp(m*1.6-id*.6,0.,1.);e=e*e*(3.-2.*e);vec3 p=mix(position,to,e);p+=vec3(sin(id*91.+uT),cos(id*57.+uT*1.2),sin(id*33.-uT))*(.12+3.*e*(1.-e));q=id;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(px*520./-v.z,2.,16.);}', fragmentShader: 'varying float q;uniform float k,gold,uT;void main(){float d=length(gl_PointCoord-.5);vec3 c=mix(vec3(.31,.55,1.),vec3(.22,.88,.64),smoothstep(.2,.5,q));c=mix(c,vec3(1.,.36,.38),smoothstep(.6,.9,q));c=mix(c,vec3(1.,.8,.35),gold);gl_FragColor=vec4(c*(smoothstep(.5,.0,d)*2.6+smoothstep(.16,.0,d)*3.)*k,1.);}' }));
    m.position.set(0, 47, -6); m.frustumCulled = false; this.scene.add(m); let cur = 0, nxt = 1, T = 0; this.droneU = u;
    this.anim.push((t, dt) => { T += dt; if (T > 13) { T = 0; cur = nxt; nxt = (nxt + 1) % S.length; g.attributes.position.array.set(S[cur]); g.attributes.to.array.set(S[nxt]); g.attributes.position.needsUpdate = g.attributes.to.needsUpdate = true; } u.m.value = clamp((T - 9.5) / 3.4); m.rotation.y = Math.sin(t * .12) * .5; u.k.value = lerp(.35, 1, U.night.value); });
  }

  // softer, neutral bounce light under a roof
  indoors(v, dt) { const T = TIMES[this.time], k = this.inK = damp(this.inK || 0, v ? 1 : 0, 4, dt); this.hemi.groundColor.set(T.hemiG).lerp(IN_G, k); this.hemi.color.set(T.hemiS).lerp(IN_S, k * .8); this.hemi.intensity = lerp(T.hemiI, 1.15, k); this.scene.environmentIntensity = lerp(T.env, T.env * .45, k); }
  update(t, dt, focus, cam) {
    U.t.value = t; for (const f of this.anim) f(t, dt); this.scene.fog.density = TIMES[this.time].fogD * lerp(1, .5, smooth(18, 95, cam.position.y));
    // the shadow box follows the player and snaps to whole texels so edges never crawl
    const R = 46, s = this.sun, c = s.shadow.camera; if (c.right !== R) { c.left = c.bottom = -R; c.right = c.top = R; c.updateProjectionMatrix(); } const k = R * 2 / Q.shadow, f = this._f ||= V3(), rt = this._r ||= V3(), up = this._u ||= V3(); rt.crossVectors(V3(0, 1, 0), this.sunDir).normalize(); up.crossVectors(this.sunDir, rt); const a = Math.round(focus.dot(rt) / k) * k, b = Math.round(focus.dot(up) / k) * k, e = focus.dot(this.sunDir); f.copy(rt).multiplyScalar(a).addScaledVector(up, b).addScaledVector(this.sunDir, e); s.target.position.copy(f); s.position.copy(f).addScaledVector(this.sunDir, 130); s.target.updateMatrixWorld(); s.updateMatrixWorld();
    if (this.pool.length) { for (const l of this.lamps) l.d = l.off ? 1e9 : l.p.distanceToSquared(focus) - l.power; if (!(this._lt > t)) { this._lt = t + .25; this.near = this.lamps.slice().sort((x, y) => x.d - y.d).slice(0, this.pool.length); } this.pool.forEach((p, i) => { const l = this.near[i]; if (!l) return p.intensity = 0; if (p.l !== l) { p.intensity = Math.max(0, p.intensity - dt * 140); if (p.intensity <= 0 && !this.near.some((q, j) => j !== i && this.pool[j].l === l && this.pool[j].intensity > 0 && 0)) { p.l = l; p.position.copy(l.p); p.color.copy(l.c); p.distance = l.range; } } else p.intensity = Math.min(l.power * (l.in ? 1 : this.lampK), p.intensity + dt * 140); }); }
  }
}
