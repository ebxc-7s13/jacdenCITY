"""Builds the 16-layer surface set used by every wall, street and floor: colour + roughness, and normal maps.
usage: python3 tools/make_textures.py <blackpine repo>   (photo layers: Poly Haven, CC0; the rest is generated here)"""
import sys, numpy as np
from PIL import Image
S = 512; A = sys.argv[1] + '/assets/'; rs = np.random.RandomState
def noise(seed, beta=1.6, lo=1, hi=256, ax=(1, 1)):
    r = rs(seed); f = np.fft.fft2(r.randn(S, S)); k = np.fft.fftfreq(S) * S; kx, ky = np.meshgrid(k * ax[0], k * ax[1]); d = np.hypot(kx, ky); d[0, 0] = 1
    n = np.real(np.fft.ifft2(f * np.where((d >= lo) & (d <= hi), d ** -beta, 0))); return (n - n.mean()) / n.std()
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
Y, X = np.mgrid[0:S, 0:S].astype(float); fine = noise(1, .3, 40, 256); mid = noise(2, 1.2, 4, 80); big = noise(3, 1.8, 1, 10); C = lambda *c: np.array(c, float).reshape(1, 1, 3) / 255
def normal(h, k):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; n = np.dstack([-gx, gy, np.ones_like(h)]); return n / np.linalg.norm(n, axis=2, keepdims=True)
def cells(ids, seed): u = rs(seed).rand(int(ids.max()) + 1); return u[ids.astype(int)]
def rows(nw, nh, off=.5, gap=5, r=5, wob=1.2):
    """running-bond blocks: distance to joint and block id"""
    w, h = S / nw, S / nh; x = X + noise(21, 1.4, 2, 40) * wob; y = Y + noise(22, 1.4, 2, 40) * wob; j = np.floor(y / h) % nh; xx = (x + (j % 2) * off * w) % S; i = np.floor(xx / w) % nw; dx = np.minimum(xx % w, w - xx % w); dy = np.minimum(y % h, h - y % h); d = np.where((dx < r + gap) & (dy < r + gap), r + gap - np.hypot(r + gap - np.minimum(dx, r + gap), r + gap - np.minimum(dy, r + gap)), np.minimum(dx, dy)); return d, j * nw + i
L = {}
def put(i, rgb, rough, h, k): L[i] = (np.clip(rgb, 0, 1), np.clip(rough, .04, 1), normal(h, k))
def photo(n, i, tint=1, rough=.85, size=None, gray=0):
    a = np.asarray(Image.open(A + n + '.webp').convert('RGB').resize((S, S), Image.LANCZOS)) / 255.; g = a.mean(2, keepdims=True); a = a * (1 - gray) + g * gray; m = Image.open(A + n + '_n.webp').convert('RGB').resize((S, S), Image.LANCZOS); m = np.asarray(m) / 127.5 - 1; m[:, :, 2] = np.maximum(m[:, :, 2], .2); L[i] = (np.clip(a * tint, 0, 1), np.clip(rough + (g[:, :, 0] - g.mean()) * -.35, .05, 1), m / np.linalg.norm(m, axis=2, keepdims=True))
one = np.ones((S, S, 1))
photo('conc', 0, C(255, 250, 240) * 1.32, .82, gray=.55)
st = np.clip(noise(5, 1.3, 1, 60, (.35, 3)), -2, 2); put(1, C(226, 221, 211) * (1 + .018 * fine + .025 * mid + .025 * big - .02 * np.maximum(st, 0))[..., None], .86 + .03 * mid, fine * .5 + mid * .7, .55)
d, idn = rows(4, 12, gap=4, r=4); br = smooth(3, 7, d); u = cells(idn, 4)[..., None]; v = cells(idn, 9)[..., None]; col = C(158, 82, 60) * (1 - u) + C(118, 58, 47) * u; col = np.where(v > .86, C(92, 62, 56), col) * (1 + .07 * fine + .09 * mid)[..., None]; mor = C(186, 178, 165) * (1 + .05 * fine)[..., None]; put(2, col * br[..., None] + mor * (1 - br[..., None]), .88 - .05 * br, br * 5 + (fine * .5 + mid * .6) * br, .9)
d, idn = rows(2, 4, gap=2, r=3, wob=.6); br = smooth(1, 4, d); u = cells(idn, 5)[..., None]; col = C(206, 194, 173) * (.92 + .13 * u) * (1 + .022 * fine + .04 * mid + .035 * big)[..., None]; put(3, col * (.55 + .45 * br[..., None]), .8 + .04 * mid, br * 4 + fine * .35 + mid * .5, .8)
scr = noise(6, .5, 2, 256, (.03, 1.6)); put(4, C(205, 208, 212) * (1 + .018 * scr + .02 * big)[..., None], .34 + .05 * scr + .05 * big, scr * .12 + big * .4, .35)
rb = np.sin(X / S * 2 * np.pi * 16); put(5, C(176, 180, 184) * (.9 + .10 * rb + .03 * mid + .03 * st)[..., None], .5 + .06 * mid, np.tanh(rb * 2) * 4.5, .8)
pw = S / 8; pi = np.floor(Y / pw); gr = noise(7, 1.1, 1, 220, (2.6, .10)); gr2 = noise(8, 1.5, 1, 60, (1.6, .12)); sh = cells(pi, 6); d = np.minimum(Y % pw, pw - Y % pw); ends = np.minimum((X + sh * S) % S, S - (X + sh * S) % S); br = smooth(.5, 3, np.minimum(d, ends)); put(6, C(150, 103, 64) * (.78 + .4 * cells(pi, 7) + .085 * gr + .07 * gr2)[..., None] * (.35 + .65 * br[..., None]), .56 + .05 * gr, br * 4 + gr * .5, .7)
spk = noise(9, .0, 60, 256); d, idn = rows(4, 4, off=.5, gap=1.5, r=2, wob=.5); br = smooth(.8, 3, d); u = cells(idn, 8)[..., None]; w = cells(idn, 14)[..., None]; col = (C(164, 163, 160) * (1 - w) + C(178, 170, 158) * w) * (.86 + .2 * u) * (1 + .06 * spk + .045 * mid + .05 * big)[..., None]; put(7, col * (.42 + .58 * br[..., None]), .74 + .05 * mid - .03 * spk, br * 3.2 + fine * .4 + mid * .4 + (cells(idn, 11) - .5) * 1.2, .8)
d, idn = rows(8, 8, gap=3.5, r=9, wob=2.2); br = smooth(2, 10, d); u = cells(idn, 12)[..., None]; col = C(134, 131, 128) * (.72 + .5 * u) * (1 + .07 * spk + .06 * mid)[..., None]; put(8, col * br[..., None] + C(84, 78, 70) * (1 + .1 * fine)[..., None] * (1 - br[..., None]), .84 - .08 * br, br * 7 + mid * .8, .85)
n = 16; q = S / n; cx, cy = np.floor(X / q), np.floor(Y / q); k = (cx - cy) % 4; hz = k < 2; fx, fy = X % q, Y % q  # herringbone from 1x2 bricks
dl = np.where(hz, np.where(k == 0, fx, 99), fx); dr = np.where(hz, np.where(k == 1, q - fx, 99), q - fx); dt = np.where(hz, fy, np.where(k == 3, fy, 99)); db = np.where(hz, q - fy, np.where(k == 2, q - fy, 99)); dt2 = np.where(~hz & (k == 2), fy, dt); d = np.minimum(np.minimum(dl, dr), np.minimum(dt2, db)); d = np.where(~hz & (k == 2), np.minimum(np.minimum(fx, q - fx), fy), d); d = np.where(~hz & (k == 3), np.minimum(np.minimum(fx, q - fx), q - fy), d)
ix = np.where(hz, cx - k, cx) % n; iy = np.where(~hz, cy - (k == 3), cy) % n; idn = iy * n + ix; br = smooth(.6, 3.4, d); u = cells(idn, 13)[..., None]; v = cells(idn, 15)[..., None]; col = (C(166, 104, 78) * (1 - v) + C(186, 142, 108) * v) * (.78 + .36 * u) * (1 + .05 * fine + .06 * mid)[..., None]; put(9, col * (.4 + .6 * br[..., None]), .84 + .03 * mid, br * 3.5 + fine * .5 + (cells(idn, 16) - .5) * 1.4, .85)
photo('asphalt', 10, 1.18, .86, gray=.7); photo('grass', 11, C(150, 225, 105) * 1.18, .95, gray=.35); photo('litter', 12, C(205, 205, 190), .95, gray=.25)
r = rs(31); P = r.rand(1500, 2) * S; from scipy.spatial import cKDTree
T = cKDTree(np.vstack([P + [a, b] for a in (-S, 0, S) for b in (-S, 0, S)])); D, I = T.query(np.dstack([X, Y]).reshape(-1, 2), k=2); I0 = (I[:, 0] % 1500).reshape(S, S); e = (D[:, 1] - D[:, 0]).reshape(S, S); u = r.rand(1500)[I0]; chip = smooth(1.2, 3, e + 2.6 * (r.rand(1500)[I0] - .55)) * (u > .38); pal = np.array([[196, 190, 180], [150, 143, 135], [112, 106, 102], [214, 205, 190], [160, 120, 96]]) / 255.; cc = pal[(r.rand(1500) * 5).astype(int)][I0]; put(13, (C(214, 211, 205) * (1 + .012 * fine + .015 * big)[..., None]) * (1 - chip[..., None]) + cc * chip[..., None], .22 + .03 * mid + .03 * big, mid * .1 + big * .2, .25)
wv = np.sin(X * 2 * np.pi / 8) * np.sin(Y * 2 * np.pi / 8); put(14, C(222, 220, 216) * (.88 + .10 * wv + .04 * fine + .03 * big)[..., None], .95 * np.ones((S, S)), wv * 1.6 + fine * .5, .7)
g = np.asarray(Image.open(A + 'gravel.webp').convert('RGB').resize((S, S))) / 255.; gl = g.mean(2); put(15, g * .4 + gl[..., None] * .62, .93 * np.ones((S, S)), gl * 16, .7)
lay = [L[i] for i in range(16)]
Image.fromarray((np.vstack([a for a, _, _ in lay[:]]).reshape(16, S, S, 3)[:].transpose(0, 1, 2, 3).reshape(16 * S, S, 3) * 255).astype('uint8')).crop((0, 0, S, 16 * S))
def sheet(fn, name, q):
    W = np.zeros((4 * S, 4 * S, 3), 'uint8')
    for i, l in enumerate(lay): W[i // 4 * S:(i // 4 + 1) * S, i % 4 * S:(i % 4 + 1) * S] = fn(l)
    Image.fromarray(W).save(f'assets/tex/{name}.webp', quality=q, method=6)
sheet(lambda l: (l[0] * 255).astype('uint8'), 'surf_c', 84); sheet(lambda l: np.dstack([(l[2][..., 0] * .5 + .5) * 255, (l[2][..., 1] * .5 + .5) * 255, l[1] * 255]).astype('uint8'), 'surf_n', 88)
print('mean albedo', [tuple(np.round(l[0].mean((0, 1)), 2)) for l in lay])
