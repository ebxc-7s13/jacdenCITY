// Shared tools: maths, loading, materials, the geometry kit, the text atlas and the collision world.
import * as THREE from 'three';
import { GLTFLoader } from '../lib/GLTFLoader.js';
import { MeshoptDecoder } from '../lib/meshopt_decoder.module.js';

export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const col = c => new THREE.Color(c);

/* ---------- quality ---------- */
export const TIERS = {
  low: { seg: .5, ao: 0, shafts: 0, fxaa: 1, surf: 256, cell: 62, leaves: 160, dpr: 1, shadow: 1024, shadowEvery: 3, post: false, refl: 0, lights: 0, msaa: 0, crowd: 8, people: 512, far: 420, cube: 256, drones: 260, traffic: 26 },
  medium: { seg: .7, ao: 6, shafts: 0, fxaa: 1, surf: 512, cell: 78, leaves: 320, dpr: 1.35, shadow: 1024, shadowEvery: 2, post: true, refl: 256, lights: 2, msaa: 0, crowd: 14, people: 768, far: 520, cube: 512, drones: 420, traffic: 44 },
  high: { seg: .85, ao: 10, shafts: 1, fxaa: 0, surf: 512, cell: 120, leaves: 700, dpr: 1.6, shadow: 2048, shadowEvery: 1, post: true, refl: 512, lights: 4, msaa: 4, crowd: 22, people: 1536, far: 640, cube: 512, drones: 620, traffic: 64 },
  ultra: { seg: 1, ao: 16, shafts: 1, fxaa: 0, surf: 512, cell: 170, leaves: 1100, dpr: 2, shadow: 3072, shadowEvery: 1, post: true, refl: 900, lights: 5, msaa: 4, crowd: 28, people: 1536, far: 700, cube: 1024, drones: 800, traffic: 80 },
};
export const Q = { name: 'high', ...TIERS.high };
export const mobile = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
export function guessTier(gl) {
  const e = gl.getExtension('WEBGL_debug_renderer_info'), g = (e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '') + '', mem = navigator.deviceMemory || 8;
  if (/swiftshader|llvmpipe|software|basic render/i.test(g)) return 'low';
  if (mobile) return mem <= 4 || /Mali-(4|T|G3|G5[0-2])|Adreno \(TM\) [3-5]|PowerVR/i.test(g) ? 'low' : 'medium';
  if (/Intel.*(HD|UHD)|Mali|Adreno/i.test(g) && !/Arc|Iris Xe/i.test(g)) return 'medium';
  return /RTX|RX [6-9]|Apple M[2-9]|Arc/i.test(g) ? 'ultra' : 'high';
}
export const setTier = n => Object.assign(Q, TIERS[n], { name: n });

/* ---------- loading ---------- */
const jobs = { n: 0, done: 0 }; export let onLoad = { cb: null };
export function track(p) { jobs.n++; return p.finally(() => { jobs.done++; onLoad.cb?.(jobs.done / jobs.n); }); }
const once = async (u, k) => { const r = await fetch(u); if (!r.ok) throw Error(u + ' ' + r.status); return r[k](); };
export const get = (u, k = 'json') => once(u, k).catch(() => new Promise(r => setTimeout(r, 900)).then(() => once(u, k)));
// Model data travels as base64 text: every host serves and compresses it without special set-up.
export const bin = u => get(u, 'text').then(t => { const s = atob(t), a = new Uint8Array(s.length); for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i); return a.buffer; });
export const glb = async u => { const b = await bin(u); return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b, ''); };
const tl = new THREE.TextureLoader();
export function tex(u, { srgb = true, wrap = false, aniso = 4, flip = true, onload } = {}) {
  const t = tl.load(u, x => onload?.(x), undefined, () => setTimeout(() => tl.load(u, x => { t.image = x.image; t.needsUpdate = true; onload?.(t); }), 1200));
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.flipY = flip; return t;
}

/* ---------- shared uniforms and materials ---------- */
export const U = { t: { value: 0 }, night: { value: 0 }, glow: { value: 1 }, refl: { value: null }, reflOn: { value: 0 }, reflM: { value: new THREE.Matrix4() }, res: { value: new THREE.Vector2(1, 1) }, sC: { value: null }, sN: { value: null }, wet: { value: .3 }, day: { value: 1 } };
const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
export const GLSL_NOISE = NOISE;

/* Surfaces: one sheet of 16 real materials, unpacked into texture arrays that every wall, street and floor shares. */
export const S = { plain: 0, panel: 1, facade: 2, conc: 3, tile: 4, brick: 5, wood: 6, stone: 7, rib: 8, cloth: 9, slab: 10, grass: 11, soil: 12, gravel: 13, setts: 14, plaster: 15 };
export async function loadSurfaces() {
  const N = Q.surf, img = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => setTimeout(() => { const k = new Image(); k.onload = () => ok(k); k.onerror = no; k.src = u; }, 900); i.src = u; }), [a, b] = await Promise.all(['c', 'n'].map(k => img(`assets/tex/surf_${k}${N < 512 ? '.s' : ''}.webp`))), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true });
  const arr = (im, srgb) => { const d = new Uint8Array(N * N * 4 * 16), t = im.width / 4; for (let i = 0; i < 16; i++) { g.drawImage(im, i % 4 * t, (i >> 2) * t, t, t, 0, 0, N, N); d.set(g.getImageData(0, 0, N, N).data, i * N * N * 4); } const x = new THREE.DataArrayTexture(d, N, N, 16); x.format = THREE.RGBAFormat; x.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.minFilter = THREE.LinearMipmapLinearFilter; x.magFilter = THREE.LinearFilter; x.generateMipmaps = true; x.anisotropy = Q.name === 'low' ? 2 : 8; x.needsUpdate = true; x.onUpdate = () => { x.image.data = null; x.source.data.data = null; }; return x; };
  U.sC.value = arr(a, true); U.sN.value = arr(b, false);
}
// mean linear colour of each layer, so a tint keeps its own colour once textured
export const SURF = `precision highp sampler2DArray;uniform sampler2DArray sC,sN;
const vec3 MEAN[16]=vec3[16](vec3(.43,.39,.31),vec3(.75,.71,.64),vec3(.30,.13,.10),vec3(.57,.51,.39),vec3(.60,.64,.66),vec3(.34,.37,.38),vec3(.28,.12,.05),vec3(.36,.33,.31),vec3(.17,.16,.14),vec3(.30,.13,.075),vec3(.14,.14,.133),vec3(.126,.24,.03),vec3(.15,.10,.033),vec3(.56,.51,.47),vec3(.56,.54,.52),vec3(.23,.21,.17));
vec3 surf(vec2 q,float l,float sc,out vec3 n,out float ro){vec2 u=vec2(q.x,-q.y)/sc;vec3 c=texture(sC,vec3(u,l)).rgb/MEAN[int(l+.5)];vec3 m=texture(sN,vec3(u,l)).rgb;n=vec3(m.xy*2.-1.,0.);n.z=sqrt(max(.05,1.-dot(n.xy,n.xy)));ro=m.b;return c;}
vec3 surfG(vec2 q,float l,float sc,vec2 dx,vec2 dy,out vec3 n,out float ro){vec2 u=vec2(q.x,-q.y)/sc;vec2 k=vec2(1.,-1.)/sc;vec3 c=textureGrad(sC,vec3(u,l),dx*k,dy*k).rgb/MEAN[int(l+.5)];vec3 m=textureGrad(sN,vec3(u,l),dx*k,dy*k).rgb;n=vec3(m.xy*2.-1.,0.);n.z=sqrt(max(.05,1.-dot(n.xy,n.xy)));ro=m.b;return c;}`;
// One material for every solid, static thing. aM = (roughness, metalness, surface type).
export const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
solidMat.onBeforeCompile = s => {
  Object.assign(s.uniforms, { uT: U.t, uNight: U.night, sC: U.sC, sN: U.sN, uDay: U.day });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aM;varying vec3 vM,vWp,vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=aM;vWp=(modelMatrix*vec4(position,1.)).xyz;vWn=mat3(modelMatrix)*normal;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vM,vWp,vWn;uniform float uT,uNight,uDay;${SURF}${NOISE}
    float line(float x,float w){float d=abs(fract(x-.5)-.5),f=fwidth(x);return (1.-smoothstep(w,w+f*1.2,d))*clamp(1.-f*2.5,0.,1.);}vec3 gN;float gR,gMet;`)
    .replace('#include <map_fragment>', `vec3 n0=normalize(vWn),an=abs(n0);int ax=an.y>.6?1:an.x>an.z?0:2;vec2 q=ax==1?vWp.xz:ax==0?vWp.zy:vWp.xy;float ty=floor(vM.z+.5),ro=.8,nk=.7,dk=1.;gR=vM.x;gMet=vM.y;vec3 em=vec3(0.),nt=vec3(0.,0.,1.),tx=vec3(1.);
    if(ty==0.){tx=mix(vec3(1.),surf(q,1.,1.7,nt,ro),.55);nk=.28;gR+=(ro-.86)*.6;}
    else if(ty==1.){vec2 g=q/vec2(3.2,2.2),c=floor(g);float id=h21(c+3.);tx=surf(q+id*7.,4.,2.2,nt,ro);float l=max(line(g.x,.005),line(g.y,.007));if(id<.3)l=max(l,line(g.x*2.,.009)*.7);else if(id>.72)l=max(l,line(g.y*3.,.016)*.55);vec2 rv=abs(fract(g)-.5)*vec2(3.2,2.2);float bolt=smoothstep(.028,.018,length(rv-vec2(1.5,1.0)));tx*=(.92+.14*id)*(1.-.55*l)*(1.-.35*bolt);gR+=(id-.5)*.14+(ro-.34)*.9;nk=.5;}
    else if(ty==2.){float cd=floor(fract(vM.z)*100.+.5),cl=mod(cd,5.),stl=mod(floor(cd/5.),4.),bid=stl<.5?.2:stl<1.5?.5:stl<2.5?.7:.9;float ly=cl<.5?0.:cl<1.5?1.:cl<2.5?2.:cl<3.5?3.:4.;tx=surf(q,ly,ly==2.?1.4:ly==3.?3.:3.2,nt,ro);gR=ro;nk=.8;if(an.y>.5){tx=surf(q,15.,2.4,nt,ro);gR=.95;}
     else{vec2 cs=vec2(1.9,3.3),e=vec2(.13,.2);float occ=mix(.10,.62,uNight),run=1.,gl=0.,D=.26;if(bid<.36){cs=vec2(2.6,3.5);e=vec2(.025,.035);occ*=.7;gl=1.;D=.05;}else if(bid<.6){cs=vec2(3.2,3.4);e=vec2(.012,.26);run=3.;D=.18;}else if(bid<.8){cs=vec2(1.5,3.3);e=vec2(.24,.13);D=.34;}
      vec2 g=q/cs,fr=fract(g);float fw=max(fwidth(g.x),fwidth(g.y)),far=smoothstep(.2,.75,fw);vec2 e1=vec2(1.-e.x,1.-e.y*.55),ee=vec2(e.x,e.y);
      #define INR(f) (smoothstep(ee.x-fw,ee.x+fw*.3,f.x)*smoothstep(ee.x-fw,ee.x+fw*.3,1.-f.x)*smoothstep(ee.y-fw,ee.y+fw*.3,f.y)*smoothstep(1.-e1.y-fw,1.-e1.y+fw*.3,1.-f.y))
      float win=INR(fr);vec3 rd=normalize(vWp-cameraPosition);float dn=max(abs(dot(rd,n0)),.1);vec2 rt=vec2(ax==0?rd.z:rd.x,rd.y);vec2 g2=g+rt/dn*D/cs*(1.-far);vec2 c=floor(g),f=g2-c;float in2=step(ee.x,f.x)*step(f.x,1.-ee.x)*step(ee.y,f.y)*step(f.y,e1.y);in2=mix(in2,1.,far);
      // stone bands and sills, with the shadow they throw
      float bd=smoothstep(.0,.03,fr.y)*smoothstep(.075,.045,fr.y);float sh=smoothstep(.0,.09,1.-fr.y);tx*=mix(1.,(1.+.16*bd)*(.80+.20*sh),1.-far*.8);float grime=vn(vec2(q.x*1.7,q.y*.12))*vn(vec2(q.x*.3,q.y*.05));tx*=1.-.30*grime;
      vec2 rc=vec2(floor(c.x/run),c.y);float r=h21(rc+cd*3.7),fl=h21(vec2(c.y,cd*1.7)),h3=h21(rc+5.3);float on=step(1.-occ,r*.8+fl*.2);
      if(win>.001){float rv=1.-in2;vec3 rvc=diffuseColor.rgb*tx*(f.y>e1.y?.30:f.y<ee.y?1.05:.6);
       vec2 fe=min(f-ee,vec2(1.-ee.x,e1.y)-f)*cs;float frm=1.-smoothstep(.05,.05+fw*cs.x,min(fe.x,fe.y));frm=max(frm,1.-smoothstep(.022,.022+fw*cs.x,abs(f.x-.5)*cs.x));if(gl<.5&&bid<.36+.24)frm=max(frm,1.-smoothstep(.022,.022+fw*cs.x,abs(fract(f.x*2.)-.5)*cs.x*.5));frm*=1.-far;
       vec2 du=rt/cs;vec2 tt=(step(vec2(0.),du)-f)/(du+sign(du)*1e-4);float tz=3.6/dn,tm=min(tz,min(tt.x,tt.y));vec2 hit=f+du*tm;float dep=tm*dn/3.6;float room=tm==tz?.6+.35*h21(floor(hit*vec2(4.,3.))+rc):tm==tt.y?(du.y>0.?1.2:.28):.46;room*=1.-.35*dep;room+=smoothstep(.1,.0,abs(hit.x-.5))*step(tt.y,min(tz,tt.x))*step(0.,du.y)*1.4;room=mix(room,.75,far);
       float bl=h3<.42?ee.y+(e1.y-ee.y)*(.35+.65*h21(rc+8.8)):2.;float blind=step(bl,f.y);float slat=.82+.18*sin(f.y*cs.y*95.);slat=mix(slat,.86,smoothstep(.002,.012,fw));vec3 bc=mix(vec3(.62,.58,.50),vec3(.42,.46,.50),step(.7,h21(rc+3.3)));
       vec3 wc=mix(vec3(1.,.72,.44),vec3(.66,.86,1.),step(.72,h21(rc+6.1)));em=win*in2*(1.-frm)*mix(room*(on*wc*(.4+.7*h21(rc+2.2))*(.22+1.15*uNight)+vec3(.045,.052,.06)*uDay),on*wc*bc*(.10+.55*uNight),blind);
       vec3 gc=mix(vec3(.012,.018,.022),bc*slat*.75,blind);gc=mix(gc,vec3(.09,.095,.10),frm);vec3 wcx=mix(rvc,gc,in2);diffuseColor.rgb=mix(diffuseColor.rgb*tx,wcx,win);tx=vec3(1.);dk=1.-win;float gz=win*in2*(1.-frm);gR=mix(gR,.07+.06*h21(c+1.7),gz);gMet=mix(gMet,.55*(1.-blind*.7)+.15*gl,gz);nk*=1.-win;if(gz>.5)nt=vec3((h21(c+4.4)-.5)*.018,(h21(c+7.7)-.5)*.018,1.);nk=mix(nk,1.,gz);}}
     }
    else if(ty==3.){tx=surf(q,0.,3.4,nt,ro);gR=ro;}
    else if(ty==4.){vec2 g=q/1.2;float l=max(line(g.x,.004),line(g.y,.004)),id=h21(floor(g));tx=surf(q+id*3.,13.,.62,nt,ro);tx=mix(vec3(1.),mix(vec3(dot(tx,vec3(.33))),tx,.6),.7);tx*=(.95+.09*id)*(1.-.4*l);gR=vM.x*.55+ro*.45+.3*l;nk=.35;}
    else if(ty==5.){tx=surf(q,2.,1.05,nt,ro);gR=ro;}else if(ty==6.){tx=surf(ax!=1&&fract(vM.z)>.2?q.yx:q,6.,1.3,nt,ro);gR=vM.x*.4+ro*.6;}else if(ty==7.){tx=surf(q,3.,2.6,nt,ro);gR=ro;}
    else if(ty==8.){tx=surf(q,5.,1.5,nt,ro);gR=ro*.5+vM.x*.5;}else if(ty==9.){tx=surf(q,14.,.35,nt,ro);gR=.95;}else if(ty==10.){tx=surf(q,7.,2.4,nt,ro);gR=ro;}else if(ty==11.){tx=surf(q,11.,2.2,nt,ro);gR=.95;}
    else if(ty==12.){tx=surf(q,12.,1.4,nt,ro);gR=.97;}else if(ty==13.){tx=surf(q,15.,1.8,nt,ro);gR=.95;}else if(ty==14.){tx=surf(q,8.,1.3,nt,ro);gR=ro;}else if(ty==15.){tx=surf(q,1.,3.,nt,ro);gR=ro;}
    diffuseColor.rgb*=tx;if(ax!=1)diffuseColor.rgb*=mix(.70+.30*smoothstep(-.02,.55,vWp.y+vn(q*2.)*.15),1.,step(1.2,vWp.y));
    vec3 T=ax==0?vec3(0.,0.,1.):vec3(1.,0.,0.),Bt=ax==1?vec3(0.,0.,1.):vec3(0.,1.,0.);gN=normalize(n0*nt.z+(T*nt.x+Bt*nt.y)*nk);`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gR,.05,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=clamp(gMet,0.,1.);')
    .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz)*faceDirection;')
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=em;');
};
// Everything that shines. aF = (pulse speed, phase)
export const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
glowMat.onBeforeCompile = s => { s.uniforms.uT = U.t; s.uniforms.uG = U.glow; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aF;varying vec2 vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=aF;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vF;uniform float uT,uG;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=uG*(vF.x>0.?.62+.38*sin(uT*vF.x+vF.y):1.);'); };
export const glassMat = new THREE.MeshStandardMaterial({ color: 0x9fc4d6, roughness: .06, metalness: .1, transparent: true, opacity: .16, depthWrite: false, envMapIntensity: 1.6, side: THREE.DoubleSide });

export function holoMat(color, { lines = 60, base = .10, rim = 1.1, side = THREE.DoubleSide, spin = 0 } = {}) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side, fog: false, uniforms: { c: { value: col(color) }, uT: U.t, k: { value: new THREE.Vector4(lines, base, rim, 1) } },
    vertexShader: `varying vec3 n,v;varying float y;uniform float uT;void main(){vec4 p=modelMatrix*vec4(position,1.);y=p.y;n=normalize(mat3(modelMatrix)*normal);v=normalize(cameraPosition-p.xyz);gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec3 n,v;varying float y;uniform vec3 c;uniform vec4 k;uniform float uT;void main(){float r=pow(1.-abs(dot(normalize(n),normalize(v))),2.);float s=.75+.25*sin(y*k.x-uT*4.);gl_FragColor=vec4(c*(k.y+r*k.z)*s*k.w,1.);}` });
}
export const beamMat = color => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: col(color) }, a: { value: 1 } },
  vertexShader: 'varying vec2 u;varying vec3 n,v;void main(){u=uv;vec4 p=modelMatrix*vec4(position,1.);n=normalize(mat3(modelMatrix)*normal);v=normalize(cameraPosition-p.xyz);gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: 'varying vec2 u;varying vec3 n,v;uniform vec3 c;uniform float a;void main(){float r=pow(abs(dot(normalize(n),normalize(v))),1.6);gl_FragColor=vec4(c*a*r*u.y*u.y*.5,1.);}' });

/* ---------- collision world ---------- */
export class Phys {
  constructor(cell = 8) { this.cell = cell; this.grid = new Map(); this.ramps = []; this.n = 0; this.mark = 0; }
  // axis-aligned or yawed box given by centre, size
  box(x, y, z, w, h, d, a = 0, o = {}) {
    const b = { x, y0: y - h / 2, y1: y + h / 2, z, hx: w / 2, hz: d / 2, c: Math.cos(a), s: Math.sin(a), a, cam: o.cam ?? h > 1.2, walk: o.walk ?? true, tag: o.tag, on: true, m: 0 };
    const ex = Math.abs(b.c) * b.hx + Math.abs(b.s) * b.hz, ez = Math.abs(b.s) * b.hx + Math.abs(b.c) * b.hz; b.keys = [];
    for (let i = Math.floor((x - ex - 1) / this.cell); i <= Math.floor((x + ex + 1) / this.cell); i++) for (let j = Math.floor((z - ez - 1) / this.cell); j <= Math.floor((z + ez + 1) / this.cell); j++) { const k = i * 4096 + j; b.keys.push(k); (this.grid.get(k) || this.grid.set(k, []).get(k)).push(b); }
    return b;
  }
  ramp(x0, x1, z0, z1, ya, yb) { this.ramps.push({ x0, x1, z0, z1, ya, yb }); } // height ya at z0, yb at z1
  drop(b) { for (const k of b.keys) { const l = this.grid.get(k), i = l.indexOf(b); if (i >= 0) l.splice(i, 1); } }
  near(x, z) { return this.grid.get(Math.floor(x / this.cell) * 4096 + Math.floor(z / this.cell)) || []; }
  // highest surface under a point that a foot at height y could stand on
  ground(x, y, z, step = .5) {
    let g = 0; for (const b of this.near(x, z)) { if (!b.on || !b.walk || b.y1 > y + step || b.y1 <= g) continue; const dx = x - b.x, dz = z - b.z, lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c; if (Math.abs(lx) <= b.hx + .05 && Math.abs(lz) <= b.hz + .05) g = b.y1; }
    for (const r of this.ramps) if (x >= r.x0 && x <= r.x1 && z >= Math.min(r.z0, r.z1) && z <= Math.max(r.z0, r.z1)) { const h = lerp(r.ya, r.yb, (z - r.z0) / (r.z1 - r.z0)); if (h <= y + step + .1 && h > g) g = h; }
    return g;
  }
  push(p, r, h) {
    for (let it = 0; it < 2; it++) for (const b of this.near(p.x, p.z)) {
      if (!b.on || b.y1 <= p.y + .45 || b.y0 >= p.y + h) continue; const dx = p.x - b.x, dz = p.z - b.z; let lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c; const qx = clamp(lx, -b.hx, b.hx), qz = clamp(lz, -b.hz, b.hz); let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez);
      if (d >= r) continue; if (d > 1e-5) { lx = qx + ex / d * r; lz = qz + ez / d * r; } else { const px = b.hx - Math.abs(lx), pz = b.hz - Math.abs(lz); if (px < pz) lx = Math.sign(lx || 1) * (b.hx + r); else lz = Math.sign(lz || 1) * (b.hz + r); }
      p.x = b.x + lx * b.c + lz * b.s; p.z = b.z - lx * b.s + lz * b.c;
    }
  }
  ceil(x, y, z, h) { let c = 1e9; for (const b of this.near(x, z)) { if (!b.on || b.y0 < y + h * .6 || b.y0 > c) continue; const dx = x - b.x, dz = z - b.z; if (Math.abs(dx * b.c - dz * b.s) <= b.hx && Math.abs(dx * b.s + dz * b.c) <= b.hz) c = b.y0; } return c; }
  // distance a camera ray can travel before it meets a wall
  ray(o, d, max, pad = .25) {
    this.mark++; let best = max; const seen = this.mark, steps = Math.ceil(max / (this.cell * .5)) + 1;
    for (let i = 0; i <= steps; i++) { const t = max * i / steps; for (const b of this.near(o.x + d.x * t, o.z + d.z * t)) { if (b.m === seen || !b.on || !b.cam) continue; b.m = seen;
      const ox = o.x - b.x, oz = o.z - b.z, lx = ox * b.c - oz * b.s, lz = ox * b.s + oz * b.c, vx = d.x * b.c - d.z * b.s, vz = d.x * b.s + d.z * b.c; let a = 0, e = best;
      const slab = (p, v, lo, hi) => { if (Math.abs(v) < 1e-6) return p > lo && p < hi; let t0 = (lo - p) / v, t1 = (hi - p) / v; if (t0 > t1) [t0, t1] = [t1, t0]; a = Math.max(a, t0); e = Math.min(e, t1); return a <= e; };
      if (slab(lx, vx, -b.hx - pad, b.hx + pad) && slab(lz, vz, -b.hz - pad, b.hz + pad) && slab(o.y, d.y, b.y0 - pad, b.y1 + pad) && a > .02) best = Math.min(best, a); } }
    return best;
  }
}

/* ---------- text atlas ---------- */
export const FONT = '"Chakra Petch","Hind Siliguri",sans-serif', BODY = '"Hind Siliguri","Segoe UI",sans-serif';
export class Atlas {
  constructor(size = 2048) { this.S = size; this.pages = []; }
  page() { const c = document.createElement('canvas'); c.width = c.height = this.S; const p = { c, g: c.getContext('2d'), x: 0, y: 0, row: 0, pos: [], uv: [], col: [], idx: [] }; this.pages.push(p); return p; }
  place(w, h) { w = Math.ceil(w) + 4; h = Math.ceil(h) + 4; for (const p of this.pages) { if (p.x + w > this.S) { if (p.y + p.row + h > this.S) continue; p.y += p.row; p.x = 0; p.row = 0; } if (p.y + h > this.S) continue; const r = [p, p.x + 2, p.y + 2]; p.x += w; p.row = Math.max(p.row, h); return r; } const p = this.page(); p.x = w; p.row = h; return [p, 2, 2]; }
  quad(p, x, y, w, h, W, H, m, tint, k) {
    const b = p.pos.length / 3, S = this.S, c = col(tint).multiplyScalar(k), v = V3(); for (const [a, q, s, t] of [[-.5, -.5, 0, 1], [.5, -.5, 1, 1], [.5, .5, 1, 0], [-.5, .5, 0, 0]]) { v.set(a * W, q * H, 0).applyMatrix4(m); p.pos.push(v.x, v.y, v.z); p.uv.push((x + s * w) / S, 1 - (y + t * h) / S); p.col.push(c.r, c.g, c.b); } p.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  /* blocks: [{t, s (metres), c, w (weight), f ('d' display | 'b' body), gap, align}] laid out inside `width` metres. Returns the height in metres. */
  text(blocks, m, { width = 4, ppm = 110, pad = 0, bg, border, tint = '#fff', k = 1, align = 'left', anchor = 'mid', height, both } = {}) {
    if (!Array.isArray(blocks)) blocks = [blocks]; const G = (this._m ||= document.createElement('canvas').getContext('2d')), lines = [], W = width * ppm, P = pad * ppm; let y = P;
    for (const b of blocks) { const px = b.s * ppm; G.font = `${b.w || 500} ${px}px ${b.f === 'b' ? BODY : FONT}`; y += (b.gap || 0) * ppm; for (const para of String(b.t).split('\n')) { let line = ''; const out = () => { lines.push({ t: line, y: y + px * .82, font: G.font, c: b.c || '#fff', a: b.align || align }); y += px * (b.lh || 1.24); }; for (const w of para.split(' ')) { const n = line ? line + ' ' + w : w; if (line && G.measureText(n).width > W - P * 2) { out(); line = w; } else line = n; } out(); } }
    y += P; const H = height ? height * ppm : y, [p, px, py] = this.place(W, H), g = p.g;
    if (bg) { g.fillStyle = bg; g.beginPath(); g.roundRect(px, py, W, H, Math.min(12, H * .1)); g.fill(); } if (border) { g.strokeStyle = border; g.lineWidth = Math.max(2, ppm * .018); g.beginPath(); g.roundRect(px + 2, py + 2, W - 4, H - 4, Math.min(12, H * .1)); g.stroke(); }
    const off = height ? (H - y) / 2 : 0; for (const l of lines) { g.font = l.font; g.fillStyle = l.c; g.textAlign = l.a; g.fillText(l.t, px + (l.a === 'center' ? W / 2 : l.a === 'right' ? W - P : P), py + l.y + off, W - P * 2 + 2); }
    const hm = H / ppm, mm = anchor === 'mid' ? m : m.clone().multiply(new THREE.Matrix4().makeTranslation(0, anchor === 'top' ? -hm / 2 : hm / 2, 0)); this.quad(p, px, py, W, H, width, hm, mm, tint, k);
    if (both) this.quad(p, px, py, W, H, width, hm, mm.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI)), tint, k); return hm;
  }
  draw(w, h, fn, m, { ppm = 110, tint = '#fff', k = 1 } = {}) { const W = w * ppm, H = h * ppm, [p, x, y] = this.place(W, H); p.g.save(); p.g.translate(x, y); fn(p.g, W, H); p.g.restore(); this.quad(p, x, y, W, H, w, h, m, tint, k); }
  build(group) { this.tex = []; for (const p of this.pages) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(p.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(p.col, 3)); g.setIndex(p.idx); const t = new THREE.CanvasTexture(p.c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.onUpdate = () => { p.c.width = p.c.height = 1; }; this.tex.push(t); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.renderOrder = 3; group.add(m); } }
}

/* ---------- geometry kit: thousands of small parts become a handful of meshes ---------- */
const UNIT = { box: new THREE.BoxGeometry(1, 1, 1), plane: new THREE.PlaneGeometry(1, 1) };
const cylCache = {}; const cylGeo = (top, seg, open) => cylCache[`${top}|${seg}|${open}`] ||= new THREE.CylinderGeometry(top, 1, 1, seg, 1, open);
const M = new THREE.Matrix4(), QU = new THREE.Quaternion(), EU = new THREE.Euler();
export const mat = (x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V3(sx, sy, sz));
const i8 = a => { const n = a.length, o = new Int8Array(n); for (let i = 0; i < n; i++) o[i] = Math.round(a[i] * 127); return o; };
export class Kit {
  constructor(phys, atlas) { this.phys = phys; this.atlas = atlas || new Atlas(); this.b = {}; this.cols = []; this.base = null; }
  bucket(k) { return this.b[k] ||= { p: [], n: [], c: [], m: [], f: [], i: [] }; }
  add(geo, m, bucket, color, a = .6, b = .2, ty = 0) {
    const B = this.bucket(bucket), P = geo.attributes.position, N = geo.attributes.normal, o = B.p.length / 3, c = col(color), v = V3(), mm = this.base ? M.multiplyMatrices(this.base, m) : m, nm = new THREE.Matrix3().getNormalMatrix(mm), glow = bucket === 'glow'; if (glow) c.multiplyScalar(a);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(mm); B.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); B.n.push(v.x, v.y, v.z); B.c.push(c.r, c.g, c.b); if (glow) B.f.push(b === .2 ? 0 : b, ty); else B.m.push(a, b, ty); }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) B.i.push(o + geo.index.getX(i)); else for (let i = 0; i < P.count; i++) B.i.push(o + i); return this;
  }
  // solid box; s:true makes it a wall you bump into
  box(x, y, z, w, h, d, color, { r = .6, m = .2, t = 0, ry = 0, rx = 0, rz = 0, s = false, cam, walk } = {}) {
    this.add(UNIT.box, mat(x, y, z, ry, rx, rz, w, h, d), 'solid', color, r, m, t); if (s) this.solid(x, y, z, w, h, d, ry, { cam, walk }); return this;
  }
  solid(x, y, z, w, h, d, ry = 0, o) { let p = V3(x, y, z), a = ry; if (this.base) { p.applyMatrix4(this.base); a += EU.setFromRotationMatrix(this.base, 'YXZ').y; } const b = this.phys.box(p.x, p.y, p.z, w, h, d, a, o); this.cols.push(b); return b; }
  cyl(x, y, z, r, h, color, { r2 = r, seg = 20, ro = .5, m = .3, t = 0, ry = 0, rx = 0, rz = 0, open = false, s = false, bucket = 'solid', k = 1.6, pulse = .2 } = {}) {
    if (r < .8 && seg > 6) seg = Math.max(6, Math.round(seg * Q.seg * (r < .06 ? .8 : 1)));
    this.add(cylGeo(+(r2 / r).toFixed(3), seg, open), mat(x, y, z, ry, rx, rz, r, h, r), bucket, color, bucket === 'glow' ? k : ro, bucket === 'glow' ? pulse : m, t); if (s) this.solid(x, y, z, r * 1.8, h, r * 1.8, 0); return this;
  }
  glow(x, y, z, w, h, d, color, k = 2.2, { ry = 0, rx = 0, rz = 0, pulse = .2, ph = 0 } = {}) { this.add(UNIT.box, mat(x, y, z, ry, rx, rz, w, h, d), 'glow', color, k, pulse, ph); return this; }
  ring(x, y, z, R, r, color, k = 2.2, { rx = Math.PI / 2, ry = 0, seg = 64, arc = Math.PI * 2, bucket = 'glow', pulse = .2 } = {}) { this.add(new THREE.TorusGeometry(R, r, r < .02 ? 4 : 6, Math.max(8, Math.round(seg * (Q.seg + 1) / 2)), arc), mat(x, y, z, ry, rx), bucket, color, k, pulse, 0); return this; }
  geo(g, m, color, { r = .5, me = .3, t = 0, bucket = 'solid', k = 2 } = {}) { return this.add(g, m, bucket, color, bucket === 'glow' ? k : r, bucket === 'glow' ? .2 : me, t); }
  glass(x, y, z, w, h, d, { ry = 0, s = true, color = '#9fc4d6' } = {}) { this.add(UNIT.box, mat(x, y, z, ry, 0, 0, w, h, d), 'glass', color, .1, .1); if (s) this.solid(x, y, z, w, h, d, ry, { cam: false }); return this; }
  text(blocks, x, y, z, ry = 0, o = {}) { let m = mat(x, y, z, ry, o.rx || 0); if (this.base) m = this.base.clone().multiply(m); return this.atlas.text(blocks, m, o); }
  build(group, { shadow = true, receive = true, atlas = true } = {}) {
    const mats = { solid: solidMat, glow: glowMat, glass: glassMat }; this.mesh = {};
    for (const k in this.b) { const B = this.b[k], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(i8(B.n), 3, true)); g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); if (B.m.length) g.setAttribute('aM', new THREE.Float32BufferAttribute(B.m, 3)); if (B.f.length) g.setAttribute('aF', new THREE.Float32BufferAttribute(B.f, 2)); g.setIndex(B.p.length / 3 < 65536 ? new THREE.BufferAttribute(new Uint16Array(B.i), 1) : new THREE.BufferAttribute(new Uint32Array(B.i), 1));
      const m = new THREE.Mesh(g, mats[k]); m.castShadow = shadow && k === 'solid'; m.receiveShadow = receive && k === 'solid'; if (k === 'glass') m.renderOrder = 2; m.matrixAutoUpdate = false; group.add(m); this.mesh[k] = m; }
    if (atlas) this.atlas.build(group); this.b = {}; return group;
  }
}
export function disposeGroup(g) { g.traverse(o => { if (o.isMesh || o.isPoints) { o.geometry?.dispose(); const m = o.material; if (m && m !== solidMat && m !== glowMat && m !== glassMat) { m.map?.dispose?.(); m.dispose(); } } }); g.parent?.remove(g); }

/* ---------- picture frames that load only when somebody is close ---------- */
export class Pictures {
  constructor() { this.list = []; this.tick = 0; }
  frame(group, key, m, w, aspect, { h, onlyWhen, tint = .92 } = {}) {
    const H = h || w / aspect, mesh = new THREE.Mesh(UNIT.plane, new THREE.MeshBasicMaterial({ color: 0x0b1118 })); mesh.applyMatrix4(m.clone().multiply(new THREE.Matrix4().makeScale(w, H, 1))); group.add(mesh); mesh.updateMatrixWorld(true);
    const p = { key, mesh, pos: new THREE.Vector3().setFromMatrixPosition(mesh.matrixWorld), on: false, tint, group }; this.list.push(p); return { H, p };
  }
  update(cam, vids) {
    if (this.tick++ % 12) return; for (const p of this.list) { if (!p.group.visible) continue; const d = p.pos.distanceTo(cam); if (!p.on && d < (p.far || 34)) { p.on = true; if (vids?.[p.key]) { p.mesh.material.map = vids[p.key].tex(); p.mesh.material.color.setScalar(p.tint); p.mesh.material.needsUpdate = true; } else tex(`assets/img/${p.key}.s.webp`, { aniso: 8, onload: t => { p.mesh.material.map = t; p.mesh.material.color.setScalar(p.tint); p.mesh.material.needsUpdate = true; } }); } }
  }
  forget(group) { this.list = this.list.filter(p => p.group !== group); }
}
