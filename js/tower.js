// SRV Tower: lobby, six project floors, observatory, glass lift and stairs.
import * as THREE from 'three';
import { V3, clamp, lerp, smooth, damp, col, U, Kit, Atlas, mat, glassMat, disposeGroup } from './core.js';
import { PERSON, PROJECTS } from './content.js';
import { EX, Screen, drawChart, drawCoal, coalData, anatomy } from './exhibits.js';

export const FH = 6, X0 = -16, X1 = 16, Z0 = -66, Z1 = -38, DECK = 96, LIFT = V3(18.3, 0, -52), DOOR = V3(14.6, 0, -52);
const WALL = '#aab4bf', FLOOR = '#39424d';

export class Tower {
  constructor(G) { this.G = G; this.floors = []; this.cur = 0; this.acts = {}; this.shell(); this.lobby(); this.deck(); this.cabin(); }

  shell() {
    const { G } = this, k = new Kit(G.phys), top = 7 * FH, P = { r: .38, m: .55, t: 1 }, dark = '#4a5665';
    for (const [x, z, w, d] of [[X0 - .2, -52, .4, 28.8], [0, Z0 - .2, 32.8, .4]]) k.box(x, top / 2, z, w, top, d, dark, { ...P, s: true });
    // east wall leaves a door on every floor
    k.box(X1 + .2, top / 2, -60.2, .4, top, 12.4, dark, { ...P, s: true }); k.box(X1 + .2, top / 2, -44, .4, top, 12, dark, { ...P, s: true }); for (let i = 0; i < 7; i++) k.box(X1 + .2, i * FH + 4.6, -52, .4, 2.8, 4, dark, { ...P }); k.solid(X1 + .1, top / 2, -52, .6, top, 4);
    // south front: open doorway below, glass above
    k.box(-9.7, 2.1, Z1, 12.8, 4.2, .3, dark, { ...P, s: true }); k.box(9.7, 2.1, Z1, 12.8, 4.2, .3, dark, { ...P, s: true }); k.solid(0, (top + 4.2) / 2, Z1, 32, top - 4.2, .3); k.box(0, 4.6, Z1 + .1, 32.8, .8, .7, '#2f3944', P); k.box(0, top + .3, -52, 33.6, .9, 29.6, '#2f3944', { ...P, s: true }); for (const x of [X0 - .1, X1 + .1]) k.box(x, top / 2, Z1 + .15, .9, top, .9, '#2f3944', P); for (let i = 1; i <= 6; i++) { k.box(0, i * FH + .02, Z1 + .2, 32, .34, .5, '#2f3944', P); k.glow(0, i * FH - .22, Z1 + .42, 31.4, .07, .06, PROJECTS[i - 1].color, 3.2); }
    for (const x of [-10.7, -5.3, 0, 5.3, 10.7]) k.box(x, (top + 5) / 2, Z1 + .12, .16, top - 5, .3, '#2f3944', P);
    // the canopy and portal
    k.box(0, 4.5, Z1 + 2.6, 12, .35, 5.4, '#2f3944', P); k.glow(0, 4.3, Z1 + 5.2, 11.6, .1, .12, '#ffd9a8', 4); k.glow(0, 4.31, Z1 + 2.6, .2, .05, 5, '#ffd9a8', 3); for (const s of [-1, 1]) { k.box(s * 5.4, 2.2, Z1 + 4.9, .4, 4.4, .4, '#2f3944', { ...P, s: true }); k.glow(s * 3.25, 2.1, Z1 + .2, .12, 4.2, .12, '#7fe3ff', 4); }
    k.text([{ t: 'SRV TOWER', s: 1.25, w: 700, align: 'center' }], 0, 5.55, Z1 + 2.7 + 2.72, 0, { width: 12, k: 1.5, ppm: 60 });
    // upper body: a tapering crown with three light fins, one per emission colour
    const F = { r: .3, m: .4, t: 2.05 }; k.box(0, 57, -52, 29, 29, 25, '#5d6d82', F); k.box(0, 80, -52, 25, 17.5, 21.5, '#5d6d82', F); k.box(0, 71.6, -52, 27, .8, 23.5, '#2f3944', P); k.box(0, 91.6, -52, 28, 7.6, 25, '#3a4653', P); k.solid(0, 69, -52, 29, 53, 25); const C = ['#4f8cff', '#38e1a4', '#ff5a5f']; C.forEach((c, i) => { const x = (i - 1) * 7.2; k.box(x, 66, Z1 - 1.0, .5, 50, 1.6, '#2f3944', P); k.glow(x, 66, Z1 - .1, .34, 50, .16, c, 3.4); k.box(-x, 66, Z0 + 1, .5, 50, 1.6, '#2f3944', P); k.glow(-x, 66, Z0 + .1, .34, 50, .16, c, 3.4); });
    // mast and halo above the deck
    k.cyl(0, DECK + 15, -52, .9, 30, '#8996a4', { r2: .12, m: .8, seg: 12, s: true }); [[6, 9, '#4f8cff'], [4.4, 14, '#38e1a4'], [3, 19, '#ff5a5f']].forEach(([r, y, c]) => k.ring(0, DECK + y, -52, r, .13, c, 4)); k.glow(0, DECK + 30, -52, .5, .5, .5, '#fff', 6, { pulse: 2 });
    // lift shaft
    for (const [x, z] of [[16.5, -50], [16.5, -54], [20.3, -50], [20.3, -54]]) k.box(x, (DECK + 5) / 2, z, .24, DECK + 5, .24, '#2f3944', P); for (let y = 0; y <= DECK + 4; y += 6) for (const [x, z, w, d] of [[18.4, -50, 3.8, .14], [18.4, -54, 3.8, .14], [20.3, -52, .14, 4]]) k.box(x, y + .1, z, w, .18, d, '#2f3944', P); k.glow(20.42, DECK / 2, -50, .06, DECK, .06, '#7fe3ff', 3); k.glow(20.42, DECK / 2, -54, .06, DECK, .06, '#7fe3ff', 3); k.solid(18.6, 6, -52, 4.2, 12, 4.4); k.box(18.4, DECK + 5.2, -52, 4.4, .5, 4.6, '#2f3944', P);
    k.box(17.6, DECK - .15, -52, 4, .3, 4, '#3a4653', P);
    // stairs and floor slabs
    for (let i = 0; i < 6; i++) { const y = i * FH, st = 14; G.phys.ramp(-15.7, -11.8, -57, -63.5, y, y + 3); G.phys.ramp(-11.8, -8.1, -63.5, -57, y + 3, y + 6); k.box(-11.9, y + 2.92, -64.6, 7.8, .16, 2.2, '#56616d', { t: 1, s: true, cam: true }); k.box(-11.8, y + 3.2, -60.2, .16, 6.4, 6.4, '#7f8b97', { t: 1, s: true, r: .5 });
      for (let q = 0; q < st; q++) { const f = (q + .5) / st, zz = lerp(-57, -63.5, f), za = lerp(-63.5, -57, f); k.box(-13.75, y + 3 * (q + 1) / st - .11, zz, 3.7, .22, .47, '#66717d', { r: .7 }); k.glow(-13.75, y + 3 * (q + 1) / st - .02, zz + .22, 3.4, .025, .03, '#7fe3ff', 1.6); k.box(-9.95, y + 3 + 3 * (q + 1) / st - .11, za, 3.6, .22, .47, '#66717d', { r: .7 }); k.glow(-9.95, y + 3 + 3 * (q + 1) / st - .02, za - .22, 3.3, .025, .03, '#7fe3ff', 1.6); }
      const sy = y + FH - .15; k.box(3.95, sy, -52, 24.1, .3, 28, FLOOR, { r: .32, m: .25, t: 4, s: true, cam: true }); k.box(-12.05, sy, -47.5, 7.9, .3, 19, FLOOR, { r: .32, m: .25, t: 4, s: true, cam: true }); k.box(-12.05, sy, -65.8, 7.9, .3, .4, FLOOR, { s: true }); k.glass(-8.05, y + FH + .55, -61, .08, 1.1, 8); if (i === 5) k.glass(-13.75, y + FH + .55, -57, 4, 1.1, .08); }
    k.box(0, .03, -52, 32, .06, 28, FLOOR, { r: .3, m: .25, t: 4 });
    const g = new THREE.Group(); k.build(g); G.scene.add(g); g.traverse(o => o.layers.enable(1)); this.g = g;
    // the front glass: lit rooms from outside, a clear view from inside
    const c = document.createElement('canvas'); c.width = 512; c.height = 640; const q = c.getContext('2d'); q.fillStyle = '#05080c'; q.fillRect(0, 0, 512, 640); for (let i = 0; i < 6; i++) { const y = 640 - (i + 1) * 106.6, L = q.createLinearGradient(0, y, 0, y + 106); L.addColorStop(0, '#ffe0b8'); L.addColorStop(.12, '#6f5a49'); L.addColorStop(1, '#1b1d22'); q.fillStyle = L; q.fillRect(0, y + 6, 512, 98); q.globalAlpha = .75; q.fillStyle = PROJECTS[i].color; const R = [60, 190, 330, 430]; R.forEach((x, j) => { q.fillRect(x, y + 34, 46 + j * 8, 30); }); q.globalAlpha = 1; q.fillStyle = '#0a0d11'; for (const x of [120, 280, 390, 476]) { q.beginPath(); q.arc(x, y + 64, 5, 0, 7); q.fill(); q.fillRect(x - 6, y + 70, 12, 34); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const fm = this.front = new THREE.MeshStandardMaterial({ color: 0x0c1218, roughness: .08, metalness: .6, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 1 }); const f = new THREE.Mesh(new THREE.PlaneGeometry(31.4, 36), fm); f.position.set(0, 24, Z1 + .16); f.layers.enable(1); G.scene.add(f); const ig = new THREE.Mesh(new THREE.PlaneGeometry(31.4, 36).rotateY(Math.PI), glassMat.clone()); ig.material.side = THREE.FrontSide; ig.material.opacity = .08; ig.position.set(0, 24, Z1 - .16); this.inGlass = ig; G.scene.add(ig);
  }

  room(k, y, color, { ceil = true } = {}) {
    // shared lining for the lobby and every floor
    const w = { r: .75, m: .05, t: 0 }; k.box(4, y + 2.9, Z0 + .12, 24, 5.6, .12, WALL, w); k.box(X0 + .1, y + 2.9, -47.6, .12, 5.6, 19, WALL, w); k.box(X1 - .1, y + 2.9, -60.2, .12, 5.6, 11.6, WALL, w); k.box(X1 - .1, y + 2.9, -44, .12, 5.6, 11.8, WALL, w); k.box(X1 - .1, y + 4.6, -52, .12, 2.2, 4.4, WALL, w);
    k.glow(4, y + .1, Z0 + .22, 24, .05, .05, color, 3); k.glow(X0 + .2, y + .1, -47.6, .05, .05, 19, color, 3); k.glow(X1 - .2, y + .1, -60.2, .05, .05, 11.6, color, 3); k.glow(X1 - .2, y + .1, -44, .05, .05, 11.8, color, 3);
    if (ceil) { for (const x of [-4, 4, 12]) { k.box(x, y + 5.6, -52, .5, .14, 25, '#2b333c', { m: .5 }); k.glow(x, y + 5.52, -52, .2, .03, 24.6, '#fff0dc', 3.4); } k.box(-12, y + 5.6, -47.5, .5, .14, 17, '#2b333c', { m: .5 }); k.glow(-12, y + 5.52, -47.5, .2, .03, 16.6, '#fff0dc', 3.4); }
    // lift door
    k.box(X1 - .16, y + 1.75, -52, .16, 3.5, 4.3, '#2b333c', { r: .3, m: .7 }); for (const s of [-1, 1]) k.box(X1 - .26, y + 1.5, -52 + s * .72, .08, 2.9, 1.38, '#7d8a97', { r: .25, m: .85, t: 1 }); k.glow(X1 - .3, y + 3.3, -52, .05, .1, 3, color, 4);
  }

  lobby() {
    const { G } = this, g = new THREE.Group(), k = new Kit(G.phys), at = k.atlas; this.room(k, 0, '#7fe3ff');
    k.text([{ t: 'SRV', s: 1.9, w: 700, align: 'center', c: '#0d1a24' }, { t: PERSON.name, s: .5, w: 700, align: 'center', c: '#0d1a24' }, { t: PERSON.role + ', ' + PERSON.place, s: .25, f: 'b', align: 'center', c: '#26394a', gap: .06 }], 4, 3.5, Z0 + .2, 0, { width: 11, ppm: 100 });
    // reception desk
    k.box(4, .55, -60.6, 6, 1.1, 1, '#39434f', { t: 1, r: .3, m: .5, s: true }); k.box(4, 1.14, -60.6, 6.3, .08, 1.25, '#e6ebef', { r: .2 }); k.glow(4, .2, -60.08, 5.8, .06, .05, '#7fe3ff', 4); k.text([{ t: 'Reception', s: .34, w: 700, align: 'center' }], 4, .72, -60.09, 0, { width: 3, k: 1.6 });
    // directory
    k.box(10.9, 1.9, -57, .16, 3.8, 3.6, '#1a222b', { r: .25, m: .6, ry: 0, s: true }); k.text([{ t: 'Directory', s: .3, w: 700 }, ...PROJECTS.slice().reverse().map(p => ({ t: `${p.floor}   ${p.name}`, s: .2, gap: .1, c: p.color, w: 700 })), { t: 'Top   Observatory', s: .2, gap: .1, c: '#ffd9a8', w: 700 }], 10.8, 2.1, -57, -Math.PI / 2, { width: 3.2, k: 1.4 });
    // west wall: themes and education
    k.text([{ t: 'About', s: .42, w: 700, c: '#0d1a24' }, { t: PERSON.bio, s: .215, f: 'b', c: '#1d2f3f', gap: .06 }], X0 + .2, 3.1, -52, Math.PI / 2, { width: 7, ppm: 110 }); k.text([{ t: 'Education', s: .42, w: 700, c: '#0d1a24' }, ...PERSON.education.flatMap(([a, b, c]) => [{ t: a, s: .25, w: 700, c: '#0d1a24', gap: .1 }, { t: b, s: .21, f: 'b', c: '#1d2f3f' }, { t: c, s: .21, f: 'b', c: '#1d2f3f' }])], X0 + .2, 3.1, -43.4, Math.PI / 2, { width: 7, ppm: 110 });
    PERSON.themes.forEach(([t, d], i) => { const z = -41.3 - (i % 3) * 3.1 + (i > 2 ? 0 : 0), y = i > 2 ? 1.55 : 3.7; k.text([{ t, s: .21, w: 700, c: '#0d1a24' }, { t: d, s: .15, f: 'b', c: '#26394a', gap: .03 }], X1 - .2, y, z, -Math.PI / 2, { width: 2.8, ppm: 120 }); });
    // lounge
    for (const [x, z, r] of [[-7, -46, 0], [-7, -50.4, Math.PI]]) { k.box(x, .28, z, 3.6, .36, 1.1, '#b4483f', { r: .85, ry: r, s: true }); k.box(x, .75, z + (r ? -.5 : .5), 3.6, .8, .22, '#b4483f', { r: .85 }); } k.box(-7, .3, -48.2, 1.8, .08, .9, '#e6ebef', { r: .2, s: true }); k.box(-7, .15, -48.2, .5, .3, .4, '#39434f');
    // philosophy, floating by the entrance
    k.glass(-8, 2.2, -40.4, 7, 2.6, .08); k.text([{ t: '“' + PERSON.philosophy + '”', s: .2, f: 'b', align: 'center' }], -8, 2.2, -40.34, 0, { width: 6.5, both: true, k: 1.15 });
    k.build(g); G.scene.add(g); this.lob = g; G.world.lamp(4, 4.6, -57, '#ffe6c8', 60, 22).in = 1; G.world.lamp(-7, 4.6, -46, '#ffe6c8', 45, 18).in = 1;
    G.npc('lobby', 'Business_Female_01', 4, 0, -61.8, 0, 'talk'); G.act({ p: V3(DOOR.x, 0, DOOR.z), r: 2.4, label: 'Call the lift', fn: () => G.ui.lift(0) }); G.act({ p: V3(10.2, 0, -57), r: 1.8, label: 'Read the directory', fn: () => G.ui.index() });
  }

  // each floor is built the first time somebody goes there and thrown away again when it is two floors out of sight
  async floor(i) {
    if (this.floors[i]) return this.floors[i]; const { G } = this, P = PROJECTS[i - 1], y = i * FH, g = new THREE.Group(), F = this.floors[i] = { g, ticks: [], acts: [], screens: [], cols: null, P }, k = new Kit(G.phys, new Atlas(2048)), c = P.color; this.room(k, y, c); g.visible = false; G.scene.add(g); const act = o => { o.floor = i; F.acts.push(G.act(o)); };
    const pic = (key, x, yy, z, ry, w, cap, maxH = 3) => { const a = G.aspect[key] || 1.6; let W = w, H = w / a; if (H > maxH) { H = maxH; W = H * a; } const m = mat(x, yy, z, ry), n = V3(Math.sin(ry), 0, Math.cos(ry)); k.box(x - n.x * .02, yy, z - n.z * .02, W + .2, H + .2, .06, '#151c23', { ry, r: .3, m: .6 }); const f = G.pics.frame(g, key, mat(x + n.x * .03, yy, z + n.z * .03, ry), W, a, { h: H, tint: .86 }); f.p.far = 26; if (cap) k.text([{ t: cap, s: .15, f: 'b', c: '#14222e', align: 'center' }], x + n.x * .01, yy - H / 2 - .16, z + n.z * .01, ry, { width: Math.max(2.6, W), anchor: 'top', ppm: 120 }); return H; };
    // north wall: hero picture, title, second picture or film
    const M = P.media, vid = P.video; pic(M[0][0], -3.6, y + 2.75, Z0 + .22, 0, 6.6, M[0][1], 3.7);
    k.text([{ t: `Floor ${i}`, s: .3, w: 700, c: '#3b4b59' }, { t: P.name, s: .74, w: 700, c: '#0d1a24', lh: 1.05 }, { t: P.hook, s: .27, f: 'b', c: '#1d2f3f', gap: .14 }, { t: P.status, s: .2, w: 700, c: '#0d1a24', gap: .16 }], 4.1, y + 3.0, Z0 + .22, 0, { width: 6.4, ppm: 110 }); k.glow(4.1 - 3.35, y + 3, Z0 + .22, .07, 3.4, .04, c, 3);
    if (vid) pic(vid[0], 11.6, y + 2.85, Z0 + .24, 0, 6, vid[1], 3.7); else if (M[1]) pic(M[1][0], 11.6, y + 2.8, Z0 + .22, 0, 6, M[1][1], 3.6);
    act({ p: V3(4.1, y, -63.8), r: 2.4, label: 'Read the full project', fn: () => G.ui.project(P) });
    // west and east walls
    const rest = M.slice(vid ? 1 : 2); rest.slice(0, 4).forEach((m, j) => pic(m[0], X0 + .2, y + 2.75, -41 - j * 4.5, Math.PI / 2, 4, m[1], 3.1)); rest.slice(4, 6).forEach((m, j) => pic(m[0], X1 - .2, y + 2.75, j ? -61.2 : -45.2, -Math.PI / 2, 5, m[1], 3.2)); if (P.videos) P.videos.slice(1).forEach((v, j) => pic(v, X0 + .22, y + 2.8, -42 - j * 6.6, Math.PI / 2, 5.6, ['Platform running inside a laminar flow cabinet.', 'CAD motion study.'][j], 3.4));
    if (rest.length < 5) k.text([{ t: 'Key contribution', s: .34, w: 700, c: '#0d1a24' }, { t: P.key, s: .24, f: 'b', c: '#1d2f3f', gap: .08 }], X1 - .2, y + 3, -45, -Math.PI / 2, { width: 5.4 }); else k.text([{ t: P.key, s: .2, f: 'b', c: '#1d2f3f' }], X1 - .2, y + .85, -45.2, -Math.PI / 2, { width: 5.2 });
    // two reading panels and the live chart
    const panel = (x, z, ry, blocks, w, h) => { k.box(x, y + h / 2 + .35, z, w + .2, h, .1, '#141b22', { ry, r: .25, m: .6, s: true }); k.box(x, y + .18, z, w * .5, .36, .6, '#39434f', { ry, m: .6 }); const n = V3(Math.sin(ry), 0, Math.cos(ry)); if (blocks) k.text(blocks, x + n.x * .06, y + h / 2 + .35, z + n.z * .06, ry, { width: w, k: 1.15 }); return mat(x + n.x * .06, y + h / 2 + .35, z + n.z * .06, ry); };
    panel(-6.2, -45.6, .5, [{ t: 'The problem', s: .3, w: 700, c }, { t: P.problem, s: .19, f: 'b', gap: .05 }, { t: 'The approach', s: .3, w: 700, c, gap: .18 }, { t: P.approach, s: .19, f: 'b', gap: .05 }], 4.6, 3.6);
    const cm = panel(9.6, -44.6, -.5, null, 4.8, 3); let cd = null; if (P.chart.live) { coalData().then(d => cd = d); F.screens.push(new Screen(g, cm, 4.7, 2.85, (q, W, H, t) => { q.translate(W * .05, H * .06); if (cd) drawCoal(q, W * .9, H * .88, cd, t, c); }, 150, 8)); } else { k.atlas.draw(4.7, 2.85, (q, W, H) => { q.translate(W * .05, H * .06); drawChart(q, W * .9, H * .88, P.chart, c); }, cm, { ppm: 130, k: 1.15 }); }
    act({ p: V3(-5.7, y, -44.7), r: 1.7, label: 'Read more', fn: () => G.ui.project(P) });
    // four results on light plinths along the glass
    P.stats.forEach(([v, l], j) => { const x = -10.5 + j * 6.1, z = -39.7; k.cyl(x, y + .35, z, .42, .7, '#2b333c', { seg: 24, m: .6, s: true }); k.cyl(x, y + .72, z, .36, .03, c, { seg: 24, bucket: 'glow', k: 4 }); k.text([{ t: v, s: v.length > 9 ? .34 : .5, w: 700, align: 'center', c }, { t: l, s: .19, f: 'b', align: 'center', w: 600 }], x, y + 1.55, z, Math.PI, { width: 3.2, k: 1.9, both: true }); });
    // the exhibit
    const ex = V3(2, y, -51.5); k.cyl(ex.x, y + .16, ex.z, 3.3, .32, '#2b333c', { seg: 48, m: .5, r: .35, t: 1 }); k.ring(ex.x, y + .33, ex.z, 3.2, .04, c, 4); const col3 = G.phys.box(ex.x, y + 1.4, ex.z, 4.4, 2.8, 3.2, 0, { cam: false }); F.cols = col3;
    G.world.lamp(2, y + 4.4, -50, c, 26, 15).in = 1; F.lamps = [G.world.lamps.at(-1), Object.assign(G.world.lamp(4, y + 4.7, -61, '#fff0dc', 60, 20), { in: 1 }), Object.assign(G.world.lamp(-9, y + 4.7, -48, '#fff0dc', 50, 18), { in: 1 })];
    k.build(g, { shadow: false }); F.kit = k; const id = P.id, n = 'f_' + id; F.npc = G.npc(n, { oral: 'Business_Female_03', fascanet: 'Male_Adult_14', onco: 'Female_Adult_11', gravity: 'Female_Adult_03', coal: 'Construction_Male_01', ecg: 'Male_Adult_20' }[id], 11.6, y, -55.6, -.6, 'talk', i); act({ p: V3(DOOR.x, y, DOOR.z), r: 2.3, label: 'Call the lift', fn: () => G.ui.lift(i) });
    act({ p: V3(12, y, -58.6), r: 1.4, label: 'Play the audio guide', fn: () => G.audio.speak(`${P.name}. ${P.hook} ${P.approach} ${P.results}`) });
    const E = await EX[id]({ oral: 1.25, fascanet: 1.3, onco: 1.4, gravity: 1.4, coal: 1.12, ecg: 1.25 }[id]); if (F.dead) return F; E.group.position.set(ex.x, y + .32, ex.z); g.add(E.group); F.ticks.push(E.tick); F.E = E; const PL = [['Earth', 1], ['Mars', .376], ['Moon', .166], ['Space', .012]]; let pi = 0;
    if (id === 'gravity') { act({ p: V3(2, y, -47.6), r: 2.6, label: 'Change gravity on this floor', fn: () => { pi = (pi + 1) % 4; G.gravity(PL[pi][1], i); G.ui.toast(`${PL[pi][0]} gravity: ${pi === 3 ? '~0' : PL[pi][1]} g. Try jumping.`); } }); act({ p: V3(-2, y, -51.5), r: 1.6, label: E.label, fn: () => G.ui.toast(E.act()) }); }
    else { act({ p: V3(2, y, -48.4), r: 2.6, label: E.label, fn: () => { if (E.open) G.ui.lab(E.open); else G.ui.toast(E.act()); } }); if (id === 'onco') { E.group.userData.light = F.lamps[0]; const s = panel(-2.6, -54.6, .7, null, 3.4, 2.1); const sc = G.pics.frame(g, 'pi-blue', s, 3.3, 1.707); const swap = L => { sc.p.key = L[3]; sc.p.on = false; }; E.group.userData.onLED = swap; } }
    if (F.wantBox) this.show(i); return F;
  }
  drop(i) { const F = this.floors[i], G = this.G; if (!F) return; F.dead = true; disposeGroup(F.g); G.pics.forget(F.g); F.acts.forEach(a => G.unact(a)); for (const b of F.kit.cols) G.phys.drop(b); G.phys.drop(F.cols); G.world.lamps = G.world.lamps.filter(l => !F.lamps.includes(l)); if (F.npc) G.unnpc(F.npc); this.floors[i] = null; }

  deck() {
    const { G } = this, k = new Kit(G.phys), y = DECK; k.box(0, y - .25, -52, 32, .5, 29, FLOOR, { r: .35, m: .25, t: 4, s: true, cam: true }); k.glow(0, y - .3, -52, 32.3, .12, 29.3, '#ffd9a8', 3); for (const [x, z, w, d] of [[0, -37.7, 32, .1], [0, -66.3, 32, .1], [-15.8, -52, .1, 28.6], [15.8, -61.4, .1, 9.8], [15.8, -43.4, .1, 11.4]]) { k.glass(x, y + .65, z, w, 1.3, d); k.box(x, y + 1.32, z, Math.max(w, .14), .06, Math.max(d, .14), '#c7d0d8', { m: .8, r: .3 }); } k.solid(17.5, y + 3, -52, 3.4, 6, 4.4);
    k.box(15.9, y + 1.6, -52, .16, 3.2, 3.4, '#2b333c', { m: .7, r: .3 }); k.glow(15.78, y + 3.3, -52, .05, .1, 3, '#7fe3ff', 4); for (const [x, z] of [[-10, -42], [0, -40.4], [10, -42], [-12, -58]]) { k.cyl(x, y + .55, z, .09, 1.1, '#59646f', { m: .8 }); k.box(x, y + 1.25, z, .34, .3, .6, '#e6ebef', { rx: -.12, r: .3 }); k.solid(x, y + .7, z, .5, 1.4, .6); }
    for (const [x, z] of [[-9, -52], [9, -58]]) { k.box(x, y + .3, z, 4, .45, 1, '#8d5b3c', { r: .8, s: true }); k.glow(x, y + .06, z, 3.6, .05, .7, '#ffd9a8', 2.4); } k.cyl(0, y + .5, -52, 2.2, 1, '#3a4653', { seg: 32, t: 1, s: true }); k.ring(0, y + 1.02, -52, 2.15, .04, '#ffd9a8', 4);
    const s = [['Timeline Boulevard and the river', 0, 0], ['Science Hall', -8.5, .9], ['Skill Bazaar', 8.5, -.9]]; for (const [t, x, r] of s) k.text([{ t, s: .3, w: 700, align: 'center' }], x, y + 1.75, -38.4, Math.PI + r * .3, { width: 6, k: 1.8 }); k.text([{ t: PERSON.tagline, s: .5, w: 700, align: 'center' }, { t: PERSON.open, s: .24, f: 'b', align: 'center', gap: .08 }], 0, y + 2.4, -49.6, 0, { width: 7, k: 1.8 });
    const g = new THREE.Group(); k.build(g); G.scene.add(g); this.deckG = g; G.act({ p: V3(14.2, y, -52), r: 2.4, label: 'Take the lift down', fn: () => G.ui.lift(7) }); for (const [x, z] of [[-10, -42], [0, -40.4], [10, -42]]) G.act({ p: V3(x, y, z), r: 1.7, label: 'Look through the telescope', fn: () => G.scope(x) });
    G.world.lamp(0, y + 5, -46, '#ffd9a8', 40, 20);
  }
  cabin() { const k = new Kit(null); k.box(0, -.08, 0, 3.4, .16, 3.6, '#59646f', { m: .6, r: .4 }); k.box(0, 3.05, 0, 3.4, .14, 3.6, '#2b333c', { m: .6 }); k.glow(0, 2.96, 0, 2.4, .04, 2.6, '#fff0dc', 3); for (const [x, z] of [[-1.6, -1.7], [-1.6, 1.7], [1.6, -1.7], [1.6, 1.7]]) k.box(x, 1.5, z, .1, 3, .1, '#c7d0d8', { m: .9, r: .2 }); this.cab = new THREE.Group(); k.build(this.cab); this.cab.children.forEach(c => { c.matrixAutoUpdate = true; }); this.cab.position.set(LIFT.x, 0, LIFT.z); this.G.scene.add(this.cab); this.cy = 0; }

  y(i) { return i === 7 ? DECK : i * FH; }
  // ride the glass lift; the camera looks out over the city on the way
  async ride(i) {
    const { G } = this, p = G.player, y0 = this.cy, y1 = this.y(i); if (this.riding) return; this.riding = true; p.locked = true; G.gravity(1); const from = p.pos.y; if (i > 0 && i < 7) this.floor(i); await G.fade(1, .3); this.cy = Math.abs(y0 - from) > 1 ? from : y0; const s = this.cy, D = Math.abs(y1 - s), T = clamp(1.6 + D * .085, 2.2, 8.5); if (p.board) G.toggleBoard(false); p.put(LIFT.x + .75, s, LIFT.z + .35, .75); p.floor = () => this.cy; p.body.lean = 0; G.letterbox(true); G.audio.lift(T); let t = 0;
    G.camOver = (cam, dt) => { t += dt; const e = smooth(0, 1, t / T); this.cy = lerp(s, y1, e); this.cab.position.y = this.cy; p.pos.y = this.cy; const a = t / T, sw = Math.sin(t * .5) * .05; cam.position.set(LIFT.x - 1.25, this.cy + 1.95, LIFT.z - 1.25); cam.lookAt(LIFT.x + 6 + a * 3, this.cy + 1.35 - a * (i > 3 ? 1.6 : .4) + sw, LIFT.z + 8 - a * 2); if (cam.fov !== 64) { cam.fov = 64; cam.updateProjectionMatrix(); } }; G.fade(0, .5); await G.sleep(T - .35); await G.fade(1, .3); if (i > 0 && i < 7) await this.floor(i); G.camOver = null; p.floor = null; this.cy = y1; this.cab.position.y = y1; p.put(i === 7 ? 12.4 : DOOR.x - 2, y1, DOOR.z, -Math.PI / 2); p.locked = false; this.riding = false; this.show(i); G.letterbox(false); G.audio.ding(); G.fade(0, .5); G.arrive(i);
  }
  show(i) { this.cur = i; for (let n = 1; n <= 6; n++) { const F = this.floors[n]; if (F) F.g.visible = n === i || n === this.also; } }
  update(t, dt, pos, eye) {
    const inX = pos.x > X0 - 1 && pos.x < X1 + 1 && pos.z > Z0 - 1 && pos.z < Z1 + .4, y = pos.y; this.inside = inX && y < 43 && !this.riding; let f = 0; if (inX && y > 90) f = 7; else if (inX) f = clamp(Math.floor((y + .6) / FH), 0, 6); this.also = -1;
    if (inX && y < 42 && !this.riding) { const r = y - f * FH; if (pos.x < -8 && pos.z < -56) { if (r > .5) this.also = f + 1; else if (f > 0) this.also = f - 1; if (this.also > 0 && this.also < 7 && !this.floors[this.also]) this.floor(this.also); } if (f > 0 && !this.floors[f]) this.floor(f); if (f !== this.cur && r < 1) { this.cur = f; this.G.arrive(f); } for (let n = 1; n <= 6; n++) if (this.floors[n]) { this.floors[n].g.visible = n === f || n === this.also; if (Math.abs(n - f) > 2 && this.floors[n].kit) this.drop(n); } } else if (!this.riding) for (let n = 1; n <= 6; n++) if (this.floors[n]) this.floors[n].g.visible = false;
    this.lob.visible = Math.hypot(eye.x, eye.z + 48) < 75 && eye.y < 14; this.deckG.visible = eye.y > 50 || eye.distanceTo(V3(0, 96, -52)) < 190; this.front.emissiveIntensity = lerp(.55, 1.25, U.night.value); for (let n = 1; n <= 6; n++) { const F = this.floors[n]; if (F?.g.visible) { F.ticks.forEach(q => q(t, dt)); F.screens.forEach(s => s.update(t, eye)); } }
  }
}
