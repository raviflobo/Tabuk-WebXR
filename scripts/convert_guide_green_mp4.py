#!/usr/bin/env python3
"""
Convert InShot person-on-black MOV → H.264 MP4 with chroma-green background.

1) Flood-fill border-connected pure black → green (shoes stay — they are darker grey).
2) Grow green into thin black fringe next to bright cloth only (not into shoe blacks).

  python3 scripts/convert_guide_green_mp4.py
"""
from __future__ import annotations

import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "assets/video/InShot_person_only_transparent.mov"
OUT = ROOT / "assets/video/guide_character.mp4"

BG_MAX = 4          # pure plate black
FRINGE_MAX = 28     # soft black rim around thobe
BRIGHT_MIN = 70     # white cloth / skin nearby → safe to eat fringe
GREEN_BGR = (0, 255, 0)


def flood_plate_mask(bgr: np.ndarray, bg_max: int = BG_MAX) -> np.ndarray:
    mx = bgr.max(axis=2)
    dark = (mx <= bg_max).astype(np.uint8) * 255
    h, w = dark.shape
    ff_mask = np.zeros((h + 2, w + 2), np.uint8)
    for x in range(w):
        if dark[0, x]:
            cv2.floodFill(dark, ff_mask, (x, 0), 128, loDiff=0, upDiff=0, flags=4)
        if dark[h - 1, x]:
            cv2.floodFill(dark, ff_mask, (x, h - 1), 128, loDiff=0, upDiff=0, flags=4)
    for y in range(h):
        if dark[y, 0]:
            cv2.floodFill(dark, ff_mask, (0, y), 128, loDiff=0, upDiff=0, flags=4)
        if dark[y, w - 1]:
            cv2.floodFill(dark, ff_mask, (w - 1, y), 128, loDiff=0, upDiff=0, flags=4)
    return (dark == 128).astype(np.uint8) * 255


def grow_fringe_into_cloth(
    bgr: np.ndarray, green_mask: np.ndarray, iterations: int = 4
) -> np.ndarray:
    """
    Expand green into dark fringe pixels that sit next to bright cloth.
    Does not expand into shoe blacks (neighbors are dark, not bright).
    """
    mask = green_mask.copy()
    mx = bgr.max(axis=2)
    lum = (
        0.2126 * bgr[:, :, 2]
        + 0.7152 * bgr[:, :, 1]
        + 0.0722 * bgr[:, :, 0]
    ).astype(np.float32)
    bright = lum >= BRIGHT_MIN
    # Dilate bright so fringe 1–2px from cloth counts
    bright_near = cv2.dilate(bright.astype(np.uint8), np.ones((5, 5), np.uint8), 1) > 0
    fringe_cand = (mx <= FRINGE_MAX) & (~(mask > 0))

    kernel = np.ones((3, 3), np.uint8)
    for _ in range(iterations):
        near_green = cv2.dilate(mask, kernel, 1) > 0
        grow = fringe_cand & near_green & bright_near
        if not np.any(grow):
            break
        mask[grow] = 255
        fringe_cand = fringe_cand & (~grow)
    return mask


def fill_tiny_green_holes(mask: np.ndarray, max_area: int = 80) -> np.ndarray:
    """Remove tiny green speckles inside shoes (restore to subject)."""
    # Invert: holes in green = subject islands inside green… we want green holes inside subject
    inv = (mask == 0).astype(np.uint8) * 255
    # Actually: green pixels that are small connected components entirely inside frame
    # Better: small green blobs that are NOT connected to border
    h, w = mask.shape
    num, labels, stats, _ = cv2.connectedComponentsWithStats((mask > 0).astype(np.uint8), 8)
    out = mask.copy()
    for i in range(1, num):
        x, y, bw, bh, area = stats[i]
        if area > max_area:
            continue
        # Touching border → real background, keep
        if x <= 1 or y <= 1 or x + bw >= w - 2 or y + bh >= h - 2:
            continue
        # Interior green speck (often shoe gap) → remove from green mask
        out[labels == i] = 0
    return out


def main() -> int:
    if not SRC.exists():
        print(f"Missing source: {SRC}", file=sys.stderr)
        return 1

    cap = cv2.VideoCapture(str(SRC))
    if not cap.isOpened():
        print("Failed to open MOV", file=sys.stderr)
        return 1

    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    n = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    print(f"Source {w}x{h} @ {fps:.3f} fps, ~{n} frames")

    raw = ROOT / "assets/video/_guide_green_raw.avi"
    writer = cv2.VideoWriter(str(raw), cv2.VideoWriter_fourcc(*"MJPG"), fps, (w, h))
    if not writer.isOpened():
        print("Failed to open writer", file=sys.stderr)
        return 1

    i = 0
    while True:
        ok, bgr = cap.read()
        if not ok:
            break
        mask = flood_plate_mask(bgr)
        mask = grow_fringe_into_cloth(bgr, mask, iterations=5)
        mask = fill_tiny_green_holes(mask, max_area=120)
        out = bgr.copy()
        # Where we removed interior green speckles, restore original (shoe blacks)
        out[mask > 0] = GREEN_BGR
        writer.write(out)
        i += 1
        if i % 50 == 0:
            print(f"  frame {i}/{n or '?'}")

    cap.release()
    writer.release()
    print(f"Wrote raw {raw} ({i} frames)")

    cmd = [
        "ffmpeg", "-y",
        "-i", str(raw),
        "-an",
        "-c:v", "libx264",
        "-pix_fmt", "yuv420p",
        "-profile:v", "main",
        "-crf", "17",
        "-preset", "medium",
        "-movflags", "+faststart",
        str(OUT),
    ]
    subprocess.check_call(cmd)
    raw.unlink(missing_ok=True)
    print(f"Done → {OUT}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
