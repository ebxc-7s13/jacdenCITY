// Frame pipeline: street reflections, bloom, colour grade, and the autofluorescence "AFI vision".
import * as THREE from 'three';
import { Q, U, GLSL_NOISE, V3 } from './core.js';

const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class FX {
  constructor(r) {
    this.r = r; this.vision = 0; this.noise = 1; this.fade = 0; this.warp = 0; this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)).setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))); this.q.frustumCulled = false; this.scene.add(this.q);
    const mk = (f, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
    this.down = mk(`varying vec2 u;uniform sampler2D a;uniform vec2 p;uniform float th;void main(){vec3 c=texture2D(a,u).rgb*4.;c+=texture2D(a,u+p).rgb+texture2D(a,u-p).rgb+texture2D(a,u+vec2(p.x,-p.y)).rgb+texture2D(a,u-vec2(p.x,-p.y)).rgb;c*=.125;if(th>0.){c=min(c,vec3(12.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th+.9,l);}gl_FragColor=vec4(c,1.);}`, { a: { value: null }, p: { value: new THREE.Vector2() }, th: { value: 0 } });
    this.up = mk(`varying vec2 u;uniform sampler2D a,b;uniform vec2 p;uniform float k;void main(){vec3 c=texture2D(a,u+vec2(-p.x*2.,0.)).rgb+texture2D(a,u+vec2(p.x*2.,0.)).rgb+texture2D(a,u+vec2(0.,p.y*2.)).rgb+texture2D(a,u-vec2(0.,p.y*2.)).rgb;c+=2.*(texture2D(a,u+p).rgb+texture2D(a,u-p).rgb+texture2D(a,u+vec2(p.x,-p.y)).rgb+texture2D(a,u-vec2(p.x,-p.y)).rgb);gl_FragColor=vec4(c/12.*k+texture2D(b,u).rgb,1.);}`, { a: { value: null }, b: { value: null }, p: { value: new THREE.Vector2() }, k: { value: .85 } });
    this.out = mk(`varying vec2 u;uniform sampler2D a,b;uniform float bl,ex,vis,nz,t,fd,warp;uniform vec2 res;${GLSL_NOISE}
      vec3 aces(vec3 x){x*=.62;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      float g(vec2 p){return (h21(p)+h21(p+17.3)+h21(p+41.7)+h21(p+73.1)-2.)*1.1;}
      void main(){vec2 c=u-.5;float r2=dot(c,c);vec2 q=u-c*r2*warp;vec3 x=texture2D(a,q).rgb;if(warp>.01){x.r=texture2D(a,q+c*warp*.02).r;x.b=texture2D(a,q-c*warp*.02).b;}x+=texture2D(b,q).rgb*bl;x*=ex;
      if(vis>.001){vec3 s=x;vec2 px=1./res;float l0=dot(texture2D(a,q+vec2(px.x*2.,0.)).rgb,vec3(.33)),l1=dot(texture2D(a,q-vec2(px.x*2.,0.)).rgb,vec3(.33)),l2=dot(texture2D(a,q+vec2(0.,px.y*2.)).rgb,vec3(.33)),l3=dot(texture2D(a,q-vec2(0.,px.y*2.)).rgb,vec3(.33));float ed=clamp((abs(l0-l1)+abs(l2-l3))*1.6,0.,1.);float L=dot(s,vec3(.3,.5,.2));
        vec3 e=vec3(smoothstep(.12,1.6,s.r-s.b*.25),smoothstep(.10,1.3,s.g),smoothstep(.12,1.7,s.b));vec3 f=e.b*vec3(.10,.22,1.)*.75+e.g*vec3(.06,1.,.42)*.62+e.r*vec3(1.,.14,.16)*.5+ed*vec3(.12,.75,.4)*.55;f*=.85;
        vec2 gp=floor(u*res/2.)+floor(t*18.)*vec2(13.,7.);float sig=nz*(.035+.33*sqrt(max(dot(f,vec3(.33)),0.)));f+=vec3(g(gp),g(gp+5.),g(gp+9.))*sig;f*=smoothstep(.62,.30,sqrt(r2));x=mix(x,max(f,0.)*1.5,vis);}
      x*=1.-r2*.55;x=aces(x);x=mix(vec3(dot(x,vec3(.2126,.7152,.0722))),x,1.08);x*=1.-fd;x=pow(x,vec3(1./2.2))+(h21(u*res+t)-.5)/255.;gl_FragColor=vec4(x,1.);}`, { a: { value: null }, b: { value: null }, bl: { value: .5 }, ex: { value: 1 }, vis: { value: 0 }, nz: { value: 1 }, t: U.t, fd: { value: 0 }, warp: { value: 0 }, res: { value: new THREE.Vector2() } });
    this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.black.needsUpdate = true; this.vc = new THREE.PerspectiveCamera(); this.vc.layers.set(1); this.n = 0;
  }
  size(w, h) {
    this.rt?.dispose(); this.mips?.forEach(m => m.forEach(x => x.dispose())); this.rfl?.dispose(); this.rfl = null; this.w = w; this.h = h; this.rt = null; this.mips = null;
    if (Q.refl) { const k = Math.min(1, Q.refl / Math.max(w, h)); this.rfl = new THREE.WebGLRenderTarget(Math.max(2, w * k | 0), Math.max(2, h * k | 0), { type: THREE.HalfFloatType }); U.refl.value = this.rfl.texture; } U.reflOn.value = Q.refl ? 1 : 0;
  }
  targets() { if (this.rt) return; const { w, h } = this; this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: Q.msaa }); this.mips = []; let a = w >> 1, b = h >> 1; const n = Q.post ? 5 : 0; for (let i = 0; i < n; i++) { const o = { type: THREE.HalfFloatType, depthBuffer: false }; this.mips.push([new THREE.WebGLRenderTarget(Math.max(2, a), Math.max(2, b), o), new THREE.WebGLRenderTarget(Math.max(2, a), Math.max(2, b), o)]); a >>= 1; b >>= 1; } }
  pass(m, t) { this.q.material = m; this.r.setRenderTarget(t); this.r.render(this.scene, this.cam); }
  // the world seen from below the street, for the wet ground to sample
  mirror(scene, cam) {
    if (!this.rfl || cam.position.y < .05) return; const v = this.vc, e = cam.matrixWorld.elements, f = V3(-e[8], -e[9], -e[10]), up = V3(e[4], e[5], e[6]); v.fov = cam.fov; v.aspect = cam.aspect; v.near = cam.near; v.far = 420; v.position.set(cam.position.x, -cam.position.y, cam.position.z); v.up.set(-up.x, up.y, -up.z); v.up.set(up.x, -up.y, up.z).negate(); v.lookAt(cam.position.x + f.x, -(cam.position.y + f.y), cam.position.z + f.z); v.updateMatrixWorld(); v.projectionMatrix.copy(cam.projectionMatrix); v.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    U.reflM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    // clip everything under the street with an oblique near plane
    const pl = new THREE.Plane(V3(0, 1, 0), 0).applyMatrix4(v.matrixWorldInverse), c = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = v.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(c.x) + P[8]) / P[0], (Math.sign(c.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); c.multiplyScalar(2 / c.dot(q)); P[2] = c.x; P[6] = c.y; P[10] = c.z + 1; P[14] = c.w;
    const on = U.reflOn.value; U.reflOn.value = 0; this.r.setRenderTarget(this.rfl); this.r.clear(); this.r.render(scene, v); U.reflOn.value = on;
  }
  render(scene, cam, expo) {
    const r = this.r; this.n++; r.info.reset(); r.shadowMap.needsUpdate = false; if (this.rfl && (Q.name !== 'medium' || this.n % 2)) this.mirror(scene, cam);
    r.shadowMap.needsUpdate = this.n % Q.shadowEvery === 0; const plain = !Q.post && this.vision < .01 && this.fade < .01 && this.warp < .01;
    if (plain) { r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = expo * 1.02; r.setRenderTarget(null); r.render(scene, cam); return; }
    this.targets(); r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(this.rt); r.render(scene, cam); let src = this.rt.texture, w = this.w, h = this.h; const M = this.mips;
    M.forEach(([t], i) => { const u = this.down.uniforms; u.a.value = src; u.p.value.set(.75 / w * 1.0, .75 / h * 1.0); u.th.value = i ? 0 : .82; this.pass(this.down, t); src = t.texture; w = t.width; h = t.height; });
    for (let i = M.length - 2; i >= 0; i--) { const u = this.up.uniforms; u.a.value = i === M.length - 2 ? M[i + 1][0].texture : M[i + 1][1].texture; u.b.value = M[i][0].texture; u.p.value.set(1 / M[i + 1][0].width, 1 / M[i + 1][0].height); this.pass(this.up, M[i][1]); }
    const o = this.out.uniforms; o.a.value = this.rt.texture; o.b.value = M.length ? M[0][1].texture : this.black; o.bl.value = M.length ? .34 : 0; o.ex.value = expo; o.vis.value = this.vision; o.nz.value = this.noise; o.fd.value = this.fade; o.warp.value = this.warp; o.res.value.set(this.w, this.h); this.pass(this.out, null);
  }
}
