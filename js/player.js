// The visitor: input from keyboard, mouse, touch or gamepad; movement; hoverboard; and the camera that follows.
import * as THREE from 'three';
import { V3, clamp, damp, lerp, angDiff, Kit, mobile } from './core.js';

export class Input {
  constructor(el, ui) {
    this.k = {}; this.look = [0, 0]; this.stick = [0, 0]; this.on = false; this.sens = 1; this.el = el; this.press = {}; this.zoom = 0;
    addEventListener('keydown', e => { if (e.target.closest?.('input,textarea,select')) return; if (this.on && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (!e.repeat) { this.k[e.code] = 1; this.onKey?.(e.code, e); } });
    addEventListener('keyup', e => { this.k[e.code] = 0; }); addEventListener('blur', () => { this.k = {}; this.stick = [0, 0]; });
    document.addEventListener('pointerlockerror', () => { this.lock = false; }); let drag = null; el.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' || !this.on) return; drag = [e.clientX, e.clientY, 0]; if (document.pointerLockElement !== el && this.lock !== false) { try { const p = el.requestPointerLock?.(); p?.catch?.(() => { this.lock = false; }); } catch { this.lock = false; } } });
    addEventListener('pointermove', e => { if (e.pointerType === 'touch' || !this.on) return; if (document.pointerLockElement === el) { this.look[0] += e.movementX; this.look[1] += e.movementY; } else if (drag && e.buttons) { this.look[0] += e.clientX - drag[0]; this.look[1] += e.clientY - drag[1]; drag = [e.clientX, e.clientY]; } }); addEventListener('pointerup', () => { drag = null; });
    el.addEventListener('wheel', e => { if (this.on) { e.preventDefault(); this.zoom += Math.sign(e.deltaY) * .5; } }, { passive: false });
    // touch: left thumb walks, right thumb looks
    const base = document.getElementById('stick'), nub = base.firstElementChild, T = {}; let sid = null;
    el.addEventListener('touchstart', e => { if (!this.on) return; e.preventDefault(); for (const t of e.changedTouches) { if (t.clientX < innerWidth * .45 && sid === null) { sid = t.identifier; this.o = [t.clientX, t.clientY]; base.style.cssText = `left:${t.clientX}px;top:${t.clientY}px;opacity:1`; } else T[t.identifier] = [t.clientX, t.clientY]; } }, { passive: false });
    el.addEventListener('touchmove', e => { if (!this.on) return; e.preventDefault(); for (const t of e.changedTouches) { if (t.identifier === sid) { let x = (t.clientX - this.o[0]) / 52, y = (t.clientY - this.o[1]) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.stick = [x, y]; nub.style.transform = `translate(${x * 34}px,${y * 34}px)`; } else if (T[t.identifier]) { this.look[0] += (t.clientX - T[t.identifier][0]) * 2.3; this.look[1] += (t.clientY - T[t.identifier][1]) * 2.1; T[t.identifier] = [t.clientX, t.clientY]; } } }, { passive: false });
    const end = e => { for (const t of e.changedTouches) { if (t.identifier === sid) { sid = null; this.stick = [0, 0]; nub.style.transform = ''; base.style.cssText = ''; } delete T[t.identifier]; } }; el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
  }
  axes() {
    const k = this.k; let x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + this.stick[0], y = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0) + this.stick[1]; let run = k.ShiftLeft || k.ShiftRight || Math.hypot(...this.stick) > .97 && this.autorun;
    const g = navigator.getGamepads?.()[0]; if (g) { const z = v => Math.abs(v) < .16 ? 0 : v; x += z(g.axes[0]); y += z(g.axes[1]); this.look[0] += z(g.axes[2]) * 17; this.look[1] += z(g.axes[3]) * 13; run ||= g.buttons[7]?.pressed; g.buttons.forEach((b, i) => { const c = { 0: 'Space', 2: 'KeyE', 3: 'KeyH', 8: 'KeyM', 9: 'Escape', 5: 'KeyV' }[i]; if (!c) return; if (b.pressed && !this.press[i]) { this.k[c] = 1; this.onKey?.(c); } if (!b.pressed && this.press[i]) this.k[c] = 0; this.press[i] = b.pressed; }); }
    const l = Math.hypot(x, y); return l > 1 ? [x / l, y / l, run, 1] : [x, y, run, l];
  }
}

export class Player {
  constructor(scene, phys, people, input) {
    this.phys = phys; this.people = people; this.in = input; this.pos = V3(0, 0, 116); this.vel = V3(); this.vy = 0; this.yaw = Math.PI; this.cy = 0; this.cp = .1; this.dist = 5.4; this.zoom = 1; this.g = 1; this.ground = true; this.board = false; this.locked = false; this.head = V3(); this.air = 0; this.scene = scene; this.lean = 0; this.shake = 0;
    const k = new Kit(null); k.box(0, 0, 0, .46, .07, 1.35, '#1d262f', { r: .25, m: .9 }); k.box(0, .045, 0, .4, .03, 1.2, '#39434f', { r: .8 }); k.glow(0, -.05, 0, .34, .03, 1.1, '#7fe3ff', 5); k.glow(0, 0, .69, .3, .05, .03, '#ffffff', 5); k.glow(0, 0, -.69, .3, .05, .03, '#ff5a5f', 5); this.bm = new THREE.Group(); k.build(this.bm); this.bm.children.forEach(c => c.matrixAutoUpdate = true); this.bm.visible = false; scene.add(this.bm);
  }
  spawn(type) { if (this.body) this.body.hide = true; const old = this.body; this.body = this.people.list.find(p => p.me && p.type === type) || this.people.add(type, this.pos.x, this.pos.y, this.pos.z, this.yaw, { keep: true, me: true }); this.body.hide = false; if (old && old !== this.body) old.hide = true; }
  put(x, y, z, yaw) { this.pos.set(x, y, z); this.vel.set(0, 0, 0); this.vy = 0; if (yaw !== undefined) { this.yaw = yaw; this.cy = yaw - Math.PI; } this.snap = true; }
  jump() { if (this.ground && !this.locked) { this.vy = this.board ? 5.6 : 4.7; this.ground = false; this.jumped = true; this.onJump?.(); } }
  update(dt, indoor) {
    const I = this.in, p = this.pos, b = this.body; let [ax, ay, run, mag] = this.locked || !I.on ? [0, 0, 0, 0] : I.axes(); if (mag < .08) mag = 0;
    if (I.on && !this.locked) { this.cy -= I.look[0] * .0024 * I.sens; this.cp = clamp(this.cp + I.look[1] * .002 * I.sens, -.75, 1.15); this.zoom = clamp(this.zoom + I.zoom * .12, .45, 1.7); } I.look = [0, 0]; I.zoom = 0;
    const top = this.board ? (run ? 15 : 10.5) : indoor ? (run ? 4.6 : 2.5) : run ? 7 : 4, s = Math.sin(this.cy), c = Math.cos(this.cy), tx = (ax * c + ay * s) * top, tz = (-ax * s + ay * c) * top, acc = this.board ? 2.4 : this.ground ? 10 : 2.2;
    this.vel.x = damp(this.vel.x, tx, acc, dt); this.vel.z = damp(this.vel.z, tz, acc, dt); const sp = Math.hypot(this.vel.x, this.vel.z); this.speed = sp;
    if (mag && sp > .2) { const t = Math.atan2(this.vel.x, this.vel.z), d = angDiff(this.yaw, t); this.yaw += d * (1 - Math.exp(-(this.board ? 5 : 11) * dt)); this.lean = damp(this.lean, this.board ? clamp(sp / 40, 0, .3) : 0, 6, dt); this.bank = damp(this.bank || 0, this.board ? clamp(-d * .8, -.5, .5) : 0, 6, dt); } else { this.lean = damp(this.lean, 0, 6, dt); this.bank = damp(this.bank || 0, 0, 6, dt); }
    const n = Math.max(1, Math.ceil(sp * dt / .25)); for (let i = 0; i < n; i++) { p.x += this.vel.x * dt / n; p.z += this.vel.z * dt / n; const bx = p.x, bz = p.z; this.phys.push(p, .34, 1.75); if (Math.abs(bx - p.x) + Math.abs(bz - p.z) > .001) { const nx = p.x - bx, nz = p.z - bz, l = Math.hypot(nx, nz), v = (this.vel.x * nx + this.vel.z * nz) / l; if (v < 0) { this.vel.x -= v * nx / l; this.vel.z -= v * nz / l; } } }
    if (this.bounds) this.bounds(p);
    const fl = this.floor?.(p) ?? this.phys.ground(p.x, p.y, p.z); this.vy -= 9.81 * this.g * (this.vy < 0 ? 1.25 : 1) * dt; if (this.g < .1) this.vy *= Math.exp(-dt * .25); let ny = p.y + this.vy * dt; const cl = this.phys.ceil(p.x, p.y, p.z, 1.8); if (ny + 1.8 > cl) { ny = cl - 1.8; this.vy = Math.min(0, this.vy); } if (this.top && ny > this.top) { ny = this.top; this.vy = Math.min(this.vy, 0); }
    if (ny <= fl || (this.ground && this.vy <= 0 && ny - fl < .55)) { if (!this.ground && this.vy < -2.5) this.onLand?.(-this.vy); p.y = this.ground ? damp(p.y, fl, 22, dt) : fl; if (Math.abs(p.y - fl) < .004) p.y = fl; this.vy = 0; this.ground = true; this.air = 0; } else { p.y = ny; this.ground = false; this.air += dt; }
    if (b) {
      const h = this.board ? .34 + Math.sin(performance.now() * .003) * .03 : 0; b.x = p.x; b.y = p.y + h; b.z = p.z; b.yaw = this.yaw + (this.board ? .55 : 0); b.lean = this.board ? this.lean * .5 : 0; const P = this.people, T = b.T;
      if (T) { if (this.pose) P.play(b, this.pose); else if (this.board) P.play(b, 'idle', .5); else if (!this.ground && this.air > .12) P.play(b, 'run', .22 * Math.max(.3, this.g)); else if (sp < .25) P.play(b, 'idle'); else if (sp < 2.0) P.play(b, 'walk', sp / T.clips.walk.speed); else if (sp < 2.9) P.play(b, 'stride', sp / T.clips.stride.speed); else P.play(b, 'run', clamp(sp / T.clips.run.speed, .8, 1.9)); }
      this.bm.visible = this.board && !b.hide; if (this.board) { this.bm.position.set(p.x, p.y + h - .09, p.z); this.bm.rotation.set(this.lean * .25, this.yaw, this.bank || 0, 'YXZ'); }
    }
  }
  camera(cam, dt, indoor) {
    const p = this.pos, D = (indoor ? 3.3 : this.board ? 6.4 : 5) * this.zoom, H = this.head; const ty = p.y + (indoor ? 1.55 : 1.62) + (this.board ? .35 : 0); if (this.snap) { H.set(p.x, ty, p.z); } else { H.x = damp(H.x, p.x, 18, dt); H.y = damp(H.y, ty, 12, dt); H.z = damp(H.z, p.z, 18, dt); }
    const c = Math.cos(this.cp), d = V3(Math.sin(this.cy) * c, Math.sin(this.cp), Math.cos(this.cy) * c), sh = (indoor ? .42 : .5), o = V3(H.x + Math.cos(this.cy) * sh, H.y, H.z - Math.sin(this.cy) * sh); const side = this.phys.ray(H, V3(Math.cos(this.cy), 0, -Math.sin(this.cy)), sh, .15); if (side < sh) o.set(H.x + Math.cos(this.cy) * side * .8, H.y, H.z - Math.sin(this.cy) * side * .8);
    let t = this.phys.ray(o, d, D); if (d.y < 0) t = Math.min(t, (o.y - Math.max(.25, this.floorY || 0) - .0) / -d.y); t = Math.max(.35, t); this.dist = this.snap || t < this.dist ? (this.snap ? t : damp(this.dist, t, 26, dt)) : damp(this.dist, t, 4, dt); this.snap = false;
    cam.position.copy(o).addScaledVector(d, this.dist); if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 2); cam.position.y += Math.sin(performance.now() * .05) * .03 * this.shake; } cam.lookAt(o.x, o.y, o.z); const f = 58 + (this.board ? clamp(this.speed || 0, 0, 15) * .9 : 0); if (Math.abs(cam.fov - f) > .05) { cam.fov = damp(cam.fov, f, 4, dt); cam.updateProjectionMatrix(); }
    if (this.body) this.body.near = this.dist < .8;
  }
}
