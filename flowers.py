#!/usr/bin/env python3
"""
flower_bouquet.py - an ASCII rose bouquet that wraps, grows, blooms and sheds petals.
 
    pip install numpy pygame
    python flower_bouquet.py
    python flower_bouquet.py --name "Happy Birthday Madam Jii" --tag "happy,20th,birthday"
    python flower_bouquet.py --shot 18 frame.png      # save one frame and quit
 
Keys: SPACE = replay, ESC = quit.
"""
import argparse, math, os, sys
import numpy as np
 
TAU = 2 * math.pi
RAMP = " .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$"
LEN = len(RAMP)
 
WINE = ((40, 0, 10), (196, 16, 48), (255, 110, 125))          # deep, mid, rim
CREAM = ((140, 124, 98), (232, 220, 192), (255, 250, 238))
LEAF = ((10, 70, 50), (50, 160, 115), (170, 235, 200))
PAPER = np.array((200, 192, 172), np.float32)
TEAL = np.array((70, 165, 135), np.float32)
RIBBON = ((90, 6, 22), (205, 20, 46), (255, 90, 100))
STAR_COL = np.array([(255, 150, 175), (150, 180, 255), (255, 214, 130), (232, 238, 255)], np.float32)
 
GROW_END = 6.5      # seconds until the "growing" phase is complete
PETALS_AT = 15.0    # seconds until petals begin to fall
 
 
def smooth(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)
 
 
def grid_normals(P):
    n = np.cross(np.gradient(P, axis=-3 if P.ndim > 3 else 0), np.gradient(P, axis=-2 if P.ndim > 3 else 1))
    return n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9)
 
 
def tone(shade, a):
    deep, mid, rim = [np.array(c, np.float32) for c in shade]
    a = np.asarray(a, np.float32).reshape(-1, 1)
    t = deep + (mid - deep) * np.clip(a * 1.6, 0, 1)
    return t + (rim - t) * .55 * np.clip((a - .86) * 7, 0, 1)
 
 
def rot_y(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], np.float32)
 
 
def rot_x(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]], np.float32)
 
 
def rot_z(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], np.float32)
 
 
# ----------------------------------------------------------------------------- rose
NA, NR, STEPS = 300, 8, 24
ANGLE, ALONG = np.meshgrid(np.linspace(.2, 20 * math.pi, NA), np.linspace(.04, 1, NR), indexing="ij")
_PETALS = {}
ROSE_TONE = {}
for _name, _sh in (("wine", WINE), ("cream", CREAM)):
    _c = tone(_sh, ALONG)
    _d = np.array(_sh[0], np.float32)
    ROSE_TONE[_name] = _c + (_d - _c) * (.55 * (ANGLE.reshape(-1, 1) / (20 * math.pi)) ** 1.5)
 
 
def petals(open_):
    """points + normals of one rose at opening 0 (bud) .. 1 (full bloom)"""
    key = round(float(open_) * STEPS) / STEPS
    if key not in _PETALS:
        spread = 1.4 + 4.2 * key
        lean = (math.pi / 2) * np.exp(-ANGLE / (spread * math.pi))
        width = 1 - .5 * (1.25 * (1 - np.mod(3.6 * ANGLE, TAU) / math.pi) ** 2 - .25) ** 2
        cup = 1.95653 * ALONG ** 2 * (1.27689 * ALONG - 1) ** 2 * np.sin(lean)
        r = width * (ALONG * np.sin(lean) + cup * np.cos(lean))
        y = width * (ALONG * np.cos(lean) - cup * np.sin(lean))
        p = np.stack([r * np.sin(ANGLE), y, r * np.cos(ANGLE)], -1) * .8
        wrap = float(smooth(key / .7))
        p[..., [0, 2]] *= .72 + .28 * wrap          # a bud: petals wrapped close...
        p[..., 1] *= .66 + .34 * wrap               # ...and short, like an egg
        _PETALS[key] = (p.reshape(-1, 3).astype(np.float32), grid_normals(p).reshape(-1, 3).astype(np.float32))
    return _PETALS[key]
 
 
# ----------------------------------------------------------------------------- scene
SU, SV = np.meshgrid(np.linspace(0, 1, 64), np.linspace(0, 1, 48), indexing="ij")
 
 
def cone_r(y):
    return .05 + .50 * np.clip((y + 2.15) / 1.65, 0, 1) ** 1.15
 
 
class Scene:
    def __init__(self, tag, seed=7):
        rng = np.random.default_rng(seed)
        self.tag = tag
        self.tag_center = np.zeros(3, np.float32)
        n = 19
        order = rng.permutation(n)
        self.roses = []
        for i in range(n):
            yy = 1 - (i + .5) / n * .85
            rr = math.sqrt(1 - yy * yy)
            a = i * 2.39996
            pos = np.array([.95 * rr * math.cos(a), .8 * yy - .22, .95 * rr * math.sin(a)])
            ax = pos + np.array([0, 1.0, 0]); ax /= np.linalg.norm(ax)
            u = np.cross(ax, [0, 1, 0])
            if np.linalg.norm(u) < .25:
                u = np.cross(ax, [1, 0, 0])
            u /= np.linalg.norm(u); v = np.cross(ax, u)
            sp = rng.random() * TAU
            u, v = u * math.cos(sp) + v * math.sin(sp), -u * math.sin(sp) + v * math.cos(sp)
            self.roses.append(dict(pos=pos.astype(np.float32), B=np.array([u, ax, v], np.float32),
                                   size=.38 + .06 * rng.random(), tone="cream" if rng.random() < .3 else "wine",
                                   start=7.0 + order[i] * .42 + rng.random() * .2, ph=rng.random() * TAU))
        # leaves
        nl, ns, nw = 36, 24, 5
        th = rng.random(nl) * TAU
        el = rng.random(nl)
        d = np.stack([np.cos(th), -.15 + .75 * el, np.sin(th)], -1)
        d /= np.linalg.norm(d, axis=-1, keepdims=True)
        base = d * .6 + np.array([0, -.25, 0])
        L = ((.5 + .35 * rng.random(nl)) * np.where(d[:, 2] > .25, .55, 1.0))[:, None, None, None]
        droop = (.15 + .25 * rng.random(nl))[:, None, None, None]
        up = np.array([0, 1, 0])
        e = np.cross(d, up); e /= np.linalg.norm(e, axis=-1, keepdims=True)
        s = np.linspace(0, 1, ns)[None, :, None, None]
        w = np.linspace(-1, 1, nw)[None, None, :, None]
        b4, d4, e4 = base[:, None, None, :], d[:, None, None, :], e[:, None, None, :]
        c = b4 + d4 * L * s - up * droop * s ** 2
        half = .14 * L * np.sin(math.pi * s) ** .7
        P = c + e4 * half * w + up * (.03 * L * w ** 2)
        N = np.cross(np.gradient(P, axis=1), np.gradient(P, axis=2))
        N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-9
        sb = np.broadcast_to(s[..., 0], P.shape[:3])
        col = tone(LEAF, sb.ravel()).reshape(P.shape) * (1 - .35 * np.exp(-(w / .14) ** 2))
        self.leaf_P = P.reshape(-1, 3).astype(np.float32)
        self.leaf_N = N.reshape(-1, 3).astype(np.float32)
        self.leaf_C = col.reshape(-1, 3).astype(np.float32)
        self.leaf_B = np.broadcast_to(b4, P.shape).reshape(-1, 3).astype(np.float32)
        self.leaf_T = np.broadcast_to(1.2 + np.arange(nl)[:, None, None] * .04, P.shape[:3]).ravel()
        # baby's breath
        a = rng.random(260) * TAU; y = rng.random(260) ** .8 * .95; rr = np.sqrt(1 - y * y)
        dd = 1.05 + rng.random(260) * .22
        self.bb = np.stack([dd * rr * np.cos(a), dd * y * .85 - .1, dd * rr * np.sin(a)], -1).astype(np.float32)
        self.bb_g = np.array([ord(c) for c in ".*o"])[rng.integers(0, 3, 260)]
        # falling petals
        self.fall = [dict(r=self.roses[i], t0=PETALS_AT + rng.random() * 6, per=5.5 + rng.random() * 3,
                          ph=rng.random() * TAU, spin=1 + rng.random() * 2) for i in rng.permutation(n)[:18]]
        uu, vv = np.meshgrid(np.linspace(-1, 1, 6), np.linspace(-1, 1, 6))
        m = uu ** 2 + vv ** 2 <= 1
        self.pet_local = np.stack([uu[m] * .075, .02 * uu[m] ** 2, vv[m] * .052], -1).astype(np.float32)
 
    # ------------------------------------------------------------------ geometry per frame
    def build(self, t):
        P, N, C, G = [], [], [], []
        stats = dict(open=0, falling=0)
 
        def add(p, n, c, g=0):
            p = np.asarray(p, np.float32); shp = p.shape; p = p.reshape(-1, 3)
            P.append(p); N.append(np.asarray(n, np.float32).reshape(-1, 3))
            C.append(np.broadcast_to(np.asarray(c, np.float32), shp).reshape(-1, 3))
            G.append(np.full(len(p), g, np.int32) if np.isscalar(g) else np.asarray(g, np.int32).reshape(-1))
 
        # wrapping paper: sheets swing in and wrap the stems
        for i in range(4):
            p = float(smooth((t - i * .45) / 1.8))
            if p < .02:
                continue
            a = i * TAU / 4 + (1 if i % 2 else -1) * (1 - p) * 2.4 + SU * 1.25 * math.pi
            rad = (.05 + .50 * SV ** 1.15) * (1 + .012 * i) * (.3 + .7 * p) * (1 + .22 * SV ** 5 + .06 * np.sin(11 * a + i) * SV ** 3)
            pts = np.stack([rad * np.cos(a), -2.15 + 1.65 * SV - (1 - p) * .9, rad * np.sin(a)], -1)
            add(pts, grid_normals(pts), PAPER * (.82 + .18 * np.sin(a * 14 + i))[..., None])
        # leaves
        g = np.clip((t - self.leaf_T) / 1.5, 0, 1); g = (g * g * (3 - 2 * g))[:, None]
        keep = g[:, 0] > .02
        add(self.leaf_B[keep] + (self.leaf_P[keep] - self.leaf_B[keep]) * g[keep], self.leaf_N[keep], self.leaf_C[keep])
        bs = float(smooth((t - 4.0) / 2.5))
        if bs > .02:
            add(self.bb * bs, self.bb, (240, 235, 245), self.bb_g)
        # roses
        grow = float(smooth((t - 2.2) / 3.5))
        if grow > .02:
            for r in self.roses:
                o = float(smooth((t - r["start"]) / 3.2))
                stats["open"] += o > .999
                p, n = petals(o)
                sz = r["size"] * (.45 + .55 * grow) * (1 + .03 * math.sin(t * 1.3 + r["ph"]) * o)
                add(r["pos"] + sz * (p @ r["B"]), n @ r["B"], ROSE_TONE[r["tone"]])
        # ribbon band, bow, tails
        zc = float(cone_r(-1.5)) + .06
        bw = float(smooth((t - 3.6) / 1.4))
        if bw > .02:
            a = np.linspace(0, TAU * bw, 96)[:, None]
            yb = np.linspace(-1.60, -1.44, 4)[None, :]
            r = cone_r(yb) * 1.04 + .012
            pts = np.stack([r * np.cos(a), yb + 0 * a, r * np.sin(a)], -1)
            add(pts, grid_normals(pts), TEAL)
            K = np.array([0, -1.48, zc], np.float32)
            th = np.linspace(0, TAU, 60)[:, None]; wd = np.linspace(-1, 1, 3)[None, :]
            for sd in (-1, 1):
                pts = np.stack([sd * .21 + .2 * np.cos(th) + 0 * wd, -1.48 + .11 * np.sin(th) + 0 * wd,
                                zc + .03 * wd + .03 * np.cos(th)], -1)
                pts = K + (pts - K) * bw
                add(pts, grid_normals(pts), TEAL * (.85 + .15 * np.cos(th))[..., None])
            sph = np.random.default_rng(3).normal(size=(120, 3)); sph /= np.linalg.norm(sph, axis=1, keepdims=True)
            add(K + sph * np.array([.05, .05, .04]) * bw, sph, TEAL)
            s = np.linspace(0, 1, 40)[:, None]
            for sd in (-1, 1):
                x = sd * (.05 + .3 * s ** 1.4) + .04 * np.sin(4 * s + t * 1.4) * s + wd * .045
                pts = np.stack([x, -1.5 - 1.1 * s + 0 * wd, zc - .03 + .1 * s + 0 * wd], -1)
                pts = K + (pts - K) * bw
                add(pts, np.broadcast_to([0, 0, 1.], pts.shape), tone(RIBBON, s + 0 * wd).reshape(pts.shape))
            # gift tag on a string
            ts = float(smooth((t - 4.6) / 1.2))
            if ts > .02:
                piv = np.array([0, -1.56, zc + .08], np.float32)
                hw, hh = .27, .30
                lx, ly = np.linspace(-hw, hw, 40), np.linspace(-hh, hh, 28)
                loc = np.concatenate([np.stack([lx, 0 * lx + hh], -1), np.stack([lx, 0 * lx - hh], -1),
                                      np.stack([0 * ly - hw, ly], -1), np.stack([0 * ly + hw, ly], -1)])
                gl = np.array([45] * 80 + [124] * 56)
                loc = np.concatenate([loc, np.array([[-hw, hh], [hw, hh], [-hw, -hh], [hw, -hh]])])
                gl = np.concatenate([gl, [43] * 4])
                loc3 = np.concatenate([loc[:, :1], loc[:, 1:] - hh - .10, np.zeros((len(loc), 1))], 1)
                st = np.stack([0 * np.linspace(0, 1, 14), -np.linspace(0, .1, 14), 0 * np.linspace(0, 1, 14)], -1)
                loc3 = np.concatenate([loc3, st]); gl = np.concatenate([gl, [124] * 14])
                R = rot_y(.3 * math.sin(t * .9)) @ rot_z(.12 * math.sin(t * 1.6))
                world = piv + (loc3 @ R.T) * ts
                add(world, np.broadcast_to([0, 0, 1.], world.shape), (244, 238, 226), gl)
                self.tag_center = (piv + (np.array([0, -hh - .10, 0], np.float32) @ R.T) * ts).astype(np.float32)
        # falling petals
        for f in self.fall:
            if t < f["t0"] or f["r"]["start"] + 3.2 > t:
                continue
            tt = (t - f["t0"]) % f["per"]; q = tt / f["per"]
            sc = float(smooth(q / .06) * (1 - smooth((q - .9) / .1)))
            if sc < .02:
                continue
            pos = f["r"]["pos"]; hl = math.hypot(pos[0], pos[2]) or 1
            cen = np.array([pos[0] + pos[0] / hl * .5 * q + .12 * math.sin(tt * 1.7 + f["ph"]),
                            pos[1] - (pos[1] + 2.4) * q ** 1.15,
                            pos[2] + pos[2] / hl * .5 * q + .12 * math.cos(tt * 1.7 + f["ph"])], np.float32)
            R = rot_y(tt * f["spin"] + f["ph"]) @ rot_x(tt * f["spin"] * 1.3)
            pts = cen + (self.pet_local @ R.T) * sc * 1.6
            add(pts, np.broadcast_to(R[:, 1], pts.shape), WINE[1] if f["r"]["tone"] == "wine" else CREAM[1])
            stats["falling"] += 1
        return np.concatenate(P), np.concatenate(N), np.concatenate(C), np.concatenate(G), stats
 
 
# ----------------------------------------------------------------------------- renderer
class Renderer:
    def __init__(self, W, H, scene, name):
        import pygame
        self.pg = pygame
        self.scene, self.name = scene, name
        self.resize(W, H)
        self.cache = {}
        self.rng = np.random.default_rng(11)
        self.stars = self.rng.random((260, 7))
 
    def resize(self, W, H):
        pg = self.pg
        self.W, self.H = W, H
        size = max(8, min(16, W // 72))
        self.font = pg.font.SysFont("dejavusansmono,menlo,consolas,couriernew,liberationmono,monospace", size)
        self.hud = pg.font.SysFont("dejavusansmono,menlo,consolas,couriernew,monospace", max(11, size + 2))
        self.font.set_bold(True)
        self.cw, self.ch = self.font.size("M")[0], self.font.get_linesize()
        self.cols, self.rows = W // self.cw, H // self.ch
        self.S = min(W / 3.3, H * .215)
        self.hash = np.random.default_rng(5).random((self.rows, self.cols))
        self.cache = {}
 
    def glyph(self, ch, col):
        k = (ch, col[0] >> 4, col[1] >> 4, col[2] >> 4)
        s = self.cache.get(k)
        if s is None:
            s = self.cache[k] = self.font.render(ch, True, (k[1] * 16 + 8, k[2] * 16 + 8, k[3] * 16 + 8))
        return s
 
    def frame(self, screen, t):
        pg, sc = self.pg, self.scene
        W, H, cols, rows, cw, ch, S = self.W, self.H, self.cols, self.rows, self.cw, self.ch, self.S
        P, N, C, G, stats = sc.build(t)
        yaw, pitch = .42 * math.sin(t * .32), -.08 + .03 * math.sin(t * .21)
        R = rot_x(pitch) @ rot_y(yaw)
        Pc, Nc = P @ R.T, N @ R.T
        Nc = np.where(Nc[:, 2:3] < 0, -Nc, Nc)
        key = np.array([-.55, .75, .6]); key /= np.linalg.norm(key)
        sheen = np.array([.9 * math.sin(t * .5), .35, .6]); sheen /= np.linalg.norm(sheen)
        b = .22 + .70 * np.clip(Nc @ key, 0, 1) + .30 * np.clip(Nc @ sheen, 0, 1) ** 5 + .22 * (1 - np.abs(Nc[:, 2])) ** 2
        b = np.clip(b, 0, 1)
 
        def project(X):
            f = 5.0 / (5.0 - X[..., 2])
            return W / 2 + X[..., 0] * S * f, H * .47 - (X[..., 1] + .7) * S * f
 
        sx, sy = project(Pc)
        ci, ri = (sx // cw).astype(int), (sy // ch).astype(int)
        ok = (ci >= 0) & (ci < cols) & (ri >= 0) & (ri < rows)
        idx = np.flatnonzero(ok)
        idx = idx[np.argsort(Pc[idx, 2])]                 # far -> near, last write wins
        cell = ri[idx] * cols + ci[idx]
        n = cols * rows
        occ = np.zeros(n, bool); bb = np.zeros(n, np.float32); cc = np.zeros((n, 3), np.float32); gg = np.zeros(n, np.int32)
        occ[cell] = True; bb[cell] = b[idx]; cc[cell] = C[idx]; gg[cell] = G[idx]
        # silhouette edges get line glyphs
        o2 = occ.reshape(rows, cols).astype(np.float32)
        ex = np.roll(o2, -1, 1) - np.roll(o2, 1, 1)
        ey = np.roll(o2, -1, 0) - np.roll(o2, 1, 0)
        nb = np.roll(o2, 1, 0) + np.roll(o2, -1, 0) + np.roll(o2, 1, 1) + np.roll(o2, -1, 1)
        edge = ((o2 > 0) & (nb < 4) & (self.hash < .55)).ravel()
        ex, ey = ex.ravel(), ey.ravel()
        eg = np.where(np.abs(ex) > 1.6 * np.abs(ey), 124, np.where(np.abs(ey) > 1.6 * np.abs(ex),
                      np.where(ey > 0, 45, 95), np.where(ex * ey > 0, 47, 92)))
        dens = np.clip(((bb + (self.hash.ravel() - .5) * .08) * (LEN - 1)).astype(int), 1, LEN - 1)
        codes = np.where(gg > 0, gg, np.where(edge, eg, np.array([ord(c) for c in RAMP])[dens]))
        rgb = np.clip(cc * (.70 + .55 * bb[:, None]), 0, 255).astype(int)
 
        screen.fill((0, 0, 0))
        # stars (behind everything)
        st = self.stars
        x = (st[:, 0] - .5) * 3.8 + .04 * np.sin(t * .5 + st[:, 5] * TAU)
        y = -2.5 + 4.6 * ((st[:, 1] + t * .006 * (.5 + st[:, 3])) % 1.0)
        z = -1.3 + 2.2 * st[:, 2]
        stp = np.stack([x, y, z], -1) @ R.T
        stx, sty = project(stp)
        beat = 2.5 + 4.5 * st[:, 3]
        peak = np.clip(1 - np.abs((t / beat + st[:, 4]) % 1.0 - .5) * beat / .24, 0, 1)
        glow = np.clip(.30 + .35 * st[:, 5] + peak ** 1.5, 0, 1)
        kind = np.where(st[:, 6] < .06, 3, np.where(st[:, 6] < .5, 3, np.minimum(((st[:, 6] - .5) * 6.4).astype(int), 2)))
        for i in range(len(st)):
            px, py = int(stx[i]), int(sty[i])
            if not (0 <= px < W and 0 <= py < H):
                continue
            col = STAR_COL[kind[i]] * glow[i]
            if st[i, 6] < .06:                          # glint star with rays
                L = 5 + 24 * peak[i] * (.5 + st[i, 5])
                c = tuple(int(v) for v in STAR_COL[3] * (.35 + .65 * peak[i]))
                pg.draw.line(screen, c, (px - L, py), (px + L, py))
                pg.draw.line(screen, c, (px, py - L * 1.6), (px, py + L * 1.6))
                d = L * .45
                c2 = tuple(int(v * .5) for v in c)
                pg.draw.line(screen, c2, (px - d, py - d), (px + d, py + d))
                pg.draw.line(screen, c2, (px - d, py + d), (px + d, py - d))
            else:
                cx, cy = px // cw, py // ch
                if cy < rows and cx < cols and occ[cy * cols + cx]:
                    continue
                screen.blit(self.glyph("+" if glow[i] > .55 else ".", tuple(int(v) for v in col)), (cx * cw, cy * ch))
        # bouquet glyphs
        cells = np.flatnonzero(occ)
        screen.blits([(self.glyph(chr(codes[i]), tuple(rgb[i])), ((i % cols) * cw, (i // cols) * ch)) for i in cells], False)
        letters = len(cells)
        # tag words
        ts = float(smooth((t - 6.0) / 1.0))
        if ts > .02 and sc.tag:
            tc = (sc.tag_center @ R.T)[None, :]
            tx, ty = project(tc)
            r0 = int(ty[0] // ch) - len(sc.tag) // 2
            wmax = max(len(w) for w in sc.tag)
            bx = (int(tx[0] // cw) - wmax // 2 - 1) * cw
            screen.fill((0, 0, 0), (bx, (r0 - 1) * ch, (wmax + 2) * cw, (len(sc.tag) + 2) * ch))
            for j, word in enumerate(sc.tag):
                c0 = int(tx[0] // cw) - len(word) // 2
                for k, chx in enumerate(word):
                    if chx != " " and (j * 5 + k) * .04 + 6.0 < t:
                        screen.blit(self.glyph(chx, (255, 246, 232)), ((c0 + k) * cw, (r0 + j) * ch))
                        letters += 1
        # greeting
        if self.name:
            fade = float(smooth((t - 16.5) / 1.8))
            if fade > .01:
                s = self.hud.render(self.name, True, (255, 170, 190))
                s.set_alpha(int(255 * fade))
                screen.blit(s, ((W - s.get_width()) // 2, int(H * .045)))
        # hud
        grey = (128, 128, 140)
        if t < GROW_END:
            line = f"growing  {100 * float(smooth(t / GROW_END)):4.1f}%"
        else:
            line = f"roses open {stats['open']}/19      petals falling {stats['falling']}"
        hy = H - 3 * self.hud.get_linesize()
        screen.blit(self.hud.render(line, True, grey), (14, hy))
        screen.blit(self.hud.render(f"letters {letters:,}", True, grey), (14, hy + self.hud.get_linesize()))
        s = self.hud.render(f"t {t:5.2f}s", True, (255, 150, 160))
        screen.blit(s, (W - s.get_width() - 14, 14))
 
 
def main():
    ap = argparse.ArgumentParser(description="ASCII rose bouquet")
    ap.add_argument("--size", default="720x1000", help="window size, WxH")
    ap.add_argument("--name", default="Happy Birthday Madam Jii", help="greeting shown at the top (empty to hide)")
    ap.add_argument("--tag", default="happy,20th,birthday", help="words on the gift tag, comma separated")
    ap.add_argument("--shot", nargs=2, metavar=("SECONDS", "FILE"), help="save one frame and quit")
    a = ap.parse_args()
    W, H = (int(v) for v in a.size.lower().split("x"))
    if a.shot:
        os.environ.setdefault("SDL_VIDEODRIVER", "dummy")
    import pygame
    pygame.display.init()
    pygame.font.init()
    scene = Scene([w.strip() for w in a.tag.split(",") if w.strip()])
    if a.shot:
        screen = pygame.Surface((W, H))
        Renderer(W, H, scene, a.name).frame(screen, float(a.shot[0]))
        pygame.image.save(screen, a.shot[1])
        return
    screen = pygame.display.set_mode((W, H), pygame.RESIZABLE)
    pygame.display.set_caption("flower_bouquet.py")
    rend = Renderer(W, H, scene, a.name)
    clock, t0 = pygame.time.Clock(), pygame.time.get_ticks()
    while True:
        for e in pygame.event.get():
            if e.type == pygame.QUIT or (e.type == pygame.KEYDOWN and e.key == pygame.K_ESCAPE):
                return
            if e.type == pygame.KEYDOWN and e.key == pygame.K_SPACE:
                t0 = pygame.time.get_ticks()
            if e.type == pygame.VIDEORESIZE:
                rend.resize(e.w, e.h)
        rend.frame(screen, (pygame.time.get_ticks() - t0) / 1000)
        pygame.display.flip()
        clock.tick(30)
 
 
if __name__ == "__main__":
    main()
 