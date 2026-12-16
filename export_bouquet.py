#!/usr/bin/env python3
"""
export_bouquet.py — Generates browser-ready static assets from flowers.py
for GitHub Pages without modifying flowers.py.

Outputs:
  assets/bouquet-frames.bin.gz  (compressed 22s ASCII animation data)
  assets/bouquet-still.png      (fallback high-res frame at t=18.0s)

Usage:
  python3 export_bouquet.py
"""
import argparse
import gzip
import math
import os
import struct
from pathlib import Path

import numpy as np

os.environ.setdefault("SDL_VIDEODRIVER", "dummy")
import pygame  # noqa: E402
import flowers  # noqa: E402


def export_assets(
    out_dir: Path,
    width: int = 720,
    height: int = 1000,
    fps: int = 12,
    duration: float = 22.0,
    name: str = "Happy Birthday Madam Jii",
    tags: list[str] | None = None,
) -> None:
    if tags is None:
        tags = ["happy", "20th", "birthday"]

    out_dir.mkdir(parents=True, exist_ok=True)
    pygame.display.init()
    pygame.font.init()

    scene = flowers.Scene(tags)
    rend = flowers.Renderer(width, height, scene, name)

    # 1. Export high-res fallback still frame via flowers.Renderer directly
    still_surface = pygame.Surface((width, height))
    rend.frame(still_surface, 18.0)
    still_path = out_dir / "bouquet-still.png"
    pygame.image.save(still_surface, str(still_path))

    # 2. Export full ASCII animation frames using flowers.py geometry & projection
    cols, rows, cw, ch, S = rend.cols, rend.rows, rend.cw, rend.ch, rend.S
    frame_count = int(round(duration * fps))
    stars = rend.stars.astype(np.float32)

    buf = bytearray()
    name_bytes = name.encode("utf-8")
    tag_bytes_list = [w.encode("utf-8") for w in tags]

    buf.extend(b"BQT1")
    buf.extend(
        struct.pack(
            "<HHHHBBBHHfHB",
            width,
            height,
            cols,
            rows,
            cw,
            ch,
            fps,
            frame_count,
            len(stars),
            float(S),
            len(name_bytes),
            len(tag_bytes_list),
        )
    )
    buf.extend(name_bytes)
    for tb in tag_bytes_list:
        buf.extend(struct.pack("<B", len(tb)))
        buf.extend(tb)

    # Write star field parameters (starCount * 7 float32)
    buf.extend(stars.tobytes(order="C"))

    ramp_codes = np.array([ord(c) for c in flowers.RAMP], dtype=np.int32)
    key = np.array([-0.55, 0.75, 0.6])
    key /= np.linalg.norm(key)

    for fi in range(frame_count):
        t = fi / fps
        P, N, C, G, stats = scene.build(t)

        yaw = 0.42 * math.sin(t * 0.32)
        pitch = -0.08 + 0.03 * math.sin(t * 0.21)
        R = flowers.rot_x(pitch) @ flowers.rot_y(yaw)
        Pc, Nc = P @ R.T, N @ R.T
        Nc = np.where(Nc[:, 2:3] < 0, -Nc, Nc)

        sheen = np.array([0.9 * math.sin(t * 0.5), 0.35, 0.6])
        sheen /= np.linalg.norm(sheen)
        b = (
            0.22
            + 0.70 * np.clip(Nc @ key, 0, 1)
            + 0.30 * np.clip(Nc @ sheen, 0, 1) ** 5
            + 0.22 * (1 - np.abs(Nc[:, 2])) ** 2
        )
        b = np.clip(b, 0, 1)

        f = 5.0 / (5.0 - Pc[..., 2])
        sx = width / 2 + Pc[..., 0] * S * f
        sy = height * 0.47 - (Pc[..., 1] + 0.7) * S * f
        ci = (sx // cw).astype(int)
        ri = (sy // ch).astype(int)
        ok = (ci >= 0) & (ci < cols) & (ri >= 0) & (ri < rows)
        idx = np.flatnonzero(ok)
        idx = idx[np.argsort(Pc[idx, 2])]

        cell = ri[idx] * cols + ci[idx]
        n_cells = cols * rows
        occ = np.zeros(n_cells, bool)
        bb = np.zeros(n_cells, np.float32)
        cc = np.zeros((n_cells, 3), np.float32)
        gg = np.zeros(n_cells, np.int32)
        occ[cell] = True
        bb[cell] = b[idx]
        cc[cell] = C[idx]
        gg[cell] = G[idx]

        o2 = occ.reshape(rows, cols).astype(np.float32)
        ex = np.roll(o2, -1, 1) - np.roll(o2, 1, 1)
        ey = np.roll(o2, -1, 0) - np.roll(o2, 1, 0)
        nb = (
            np.roll(o2, 1, 0)
            + np.roll(o2, -1, 0)
            + np.roll(o2, 1, 1)
            + np.roll(o2, -1, 1)
        )
        edge = ((o2 > 0) & (nb < 4) & (rend.hash < 0.55)).ravel()
        ex, ey = ex.ravel(), ey.ravel()
        eg = np.where(
            np.abs(ex) > 1.6 * np.abs(ey),
            124,
            np.where(
                np.abs(ey) > 1.6 * np.abs(ex),
                np.where(ey > 0, 45, 95),
                np.where(ex * ey > 0, 47, 92),
            ),
        )
        dens = np.clip(
            ((bb + (rend.hash.ravel() - 0.5) * 0.08) * (flowers.LEN - 1)).astype(int),
            1,
            flowers.LEN - 1,
        )
        codes = np.where(gg > 0, gg, np.where(edge, eg, ramp_codes[dens]))
        rgb = np.clip(cc * (0.70 + 0.55 * bb[:, None]), 0, 255).astype(int)

        cells = np.flatnonzero(occ)
        ts = float(flowers.smooth((t - 6.0) / 1.0))
        has_tag = 1 if (ts > 0.02 and scene.tag) else 0

        buf.extend(struct.pack("<HBBB", len(cells), stats["open"], stats["falling"], has_tag))
        if has_tag:
            tc = (scene.tag_center @ R.T)[None, :]
            tf = 5.0 / (5.0 - tc[..., 2])
            tx = width / 2 + tc[..., 0] * S * tf
            ty = height * 0.47 - (tc[..., 1] + 0.7) * S * tf
            buf.extend(struct.pack("<hh", int(tx[0] // cw), int(ty[0] // ch)))

        r4 = (rgb[cells, 0] >> 4) & 0xF
        g4 = (rgb[cells, 1] >> 4) & 0xF
        b4 = (rgb[cells, 2] >> 4) & 0xF
        rg = ((r4 << 4) | g4).astype(np.uint8)
        rec = np.empty((len(cells),), dtype=[("cell", "<u2"), ("code", "u1"), ("rg", "u1"), ("b", "u1")])
        rec["cell"] = cells.astype(np.uint16)
        rec["code"] = codes[cells].astype(np.uint8)
        rec["rg"] = rg
        rec["b"] = b4.astype(np.uint8)
        buf.extend(rec.tobytes())

    gz_path = out_dir / "bouquet-frames.bin.gz"
    gz_bytes = gzip.compress(bytes(buf), compresslevel=9)
    gz_path.write_bytes(gz_bytes)

    print(
        f"Exported {still_path} ({still_path.stat().st_size / 1024:.1f} KB) and "
        f"{gz_path} ({len(gz_bytes) / 1024:.1f} KB, {frame_count} frames @ {fps} fps)"
    )


def main() -> None:
    ap = argparse.ArgumentParser(description="Export flowers.py bouquet assets for web playback")
    ap.add_argument("--out", default="assets", help="output directory (default: assets)")
    ap.add_argument("--fps", type=int, default=12, help="animation frames per second")
    ap.add_argument("--duration", type=float, default=22.0, help="seconds to export")
    args = ap.parse_args()
    export_assets(Path(args.out), fps=args.fps, duration=args.duration)


if __name__ == "__main__":
    main()
