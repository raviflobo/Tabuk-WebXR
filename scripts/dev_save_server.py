#!/usr/bin/env python3
"""
Local DEV save endpoint — writes live WebXR settings into project files.

  python3 scripts/dev_save_server.py

Listens on http://127.0.0.1:8787 (falls back to :8788 if 8787 is taken)
  GET  /health
  POST /dev/save   JSON body from the DEV panel Save button
"""
from __future__ import annotations

import json
import re
import traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HOST = "127.0.0.1"
PORT = 8787
FALLBACK_PORT = 8788
COURSE_DATA = ROOT / "js" / "courseData.js"
SAVED_SETTINGS = ROOT / "js" / "devSavedSettings.js"
NAV_THUMBS = ROOT / "assets" / "images" / "nav-thumbs"

HOTSPOT_NUM_KEYS = (
    "pitch",
    "yaw",
    "radius",
    "scale",
    "worldHeight",
    "worldWidth",
    "worldRot",
    "worldRotX",
    "worldRotZ",
    "modelScale",
    "offsetX",
    "offsetY",
    "labelOffsetY",
    "labelOffsetX",
    "playOffsetY",
    "promptWidth",
    "promptOffsetX",
    "promptOffsetY",
    "arrowScale",
    "arrowYaw",
    "arrowCount",
    "arrowCurve",
    "arrowSpacing",
    "rot",
    "rotX",
    "rotY",
    "rotZ",
    "hrSpacing",
    "hrLinkSpacing",
    "lookPitch",
    "lookYaw",
    "lookFov",
    "sphereYaw",
    "revealPitch",
    "revealYaw",
    "revealFov",
    "curveCut",
    "curveSoft",
    "curveRadius",
    "frameMetalness",
    "frameRoughness",
    "frameEmissive",
    "frameLightWrap",
    "posterBrightness",
)

HOTSPOT_STR_KEYS = (
    "hrPivot",
)


def cors(handler: BaseHTTPRequestHandler) -> None:
    handler.send_header("Access-Control-Allow-Origin", "*")
    handler.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
    handler.send_header("Access-Control-Allow-Headers", "Content-Type")


def json_response(handler: BaseHTTPRequestHandler, code: int, payload: dict) -> None:
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    handler.send_response(code)
    cors(handler)
    handler.send_header("Content-Type", "application/json; charset=utf-8")
    handler.send_header("Content-Length", str(len(body)))
    handler.end_headers()
    handler.wfile.write(body)


def fmt_num(n) -> str:
    try:
        x = float(n)
    except (TypeError, ValueError):
        return "0"
    if abs(x - round(x)) < 1e-9:
        return str(int(round(x)))
    return f"{x:.4f}".rstrip("0").rstrip(".")


def extract_balanced(src: str, open_idx: int) -> tuple[int, int] | None:
    """Given index of '{', return (start, end_exclusive) of the balanced object."""
    if open_idx < 0 or open_idx >= len(src) or src[open_idx] != "{":
        return None
    depth = 0
    in_str = False
    quote = ""
    escape = False
    i = open_idx
    while i < len(src):
        ch = src[i]
        if in_str:
            if escape:
                escape = False
            elif ch == "\\":
                escape = True
            elif ch == quote:
                in_str = False
        else:
            if ch in ('"', "'"):
                in_str = True
                quote = ch
            elif ch == "{":
                depth += 1
            elif ch == "}":
                depth -= 1
                if depth == 0:
                    return open_idx, i + 1
        i += 1
    return None


def find_scene_span(src: str, scene_id: str) -> tuple[int, int, int] | None:
    """
    Return (key_start, body_open, body_end_exclusive) for `"sceneId": { ... }`.
    body_open points at '{'; body_end is past the matching '}'.
    """
    key_re = re.compile(rf'(["\']{re.escape(scene_id)}["\']\s*:\s*)\{{')
    m = key_re.search(src)
    if not m:
        return None
    open_idx = m.end() - 1
    span = extract_balanced(src, open_idx)
    if not span:
        return None
    return m.start(), span[0], span[1]


def find_hotspot_span_in_scene(scene_body: str, hotspot_id: str) -> tuple[int, int] | None:
    """Find `{ ... id: "hotspot_id" ... }` object inside a scene body string."""
    id_re = re.compile(rf'id\s*:\s*["\']{re.escape(hotspot_id)}["\']')
    for m in id_re.finditer(scene_body):
        # Walk back to the object's opening brace
        i = m.start()
        while i > 0 and scene_body[i] != "{":
            i -= 1
        if scene_body[i] != "{":
            continue
        span = extract_balanced(scene_body, i)
        if span:
            return span
    return None


def replace_scene_scalar(src: str, scene_id: str, key: str, value) -> tuple[str, bool]:
    """Replace first top-level scene scalar (before hotspots array)."""
    found = find_scene_span(src, scene_id)
    if not found:
        return src, False
    _key_start, open_idx, end_idx = found
    body = src[open_idx + 1 : end_idx - 1]
    cut = re.search(r"\nhotspots\s*:", body)
    pre = body[: cut.start()] if cut else body
    post = body[cut.start() :] if cut else ""
    key_re = re.compile(rf"(\b{re.escape(key)}\s*:\s*)(-?\d+(?:\.\d+)?)")
    if not key_re.search(pre):
        # Insert before hotspots if missing
        insert = f"\n            {key}: {fmt_num(value)},"
        if cut:
            pre = pre + insert
            new_body = pre + post
            return src[: open_idx + 1] + new_body + src[end_idx - 1 :], True
        return src, False
    pre2, n = key_re.subn(rf"\g<1>{fmt_num(value)}", pre, count=1)
    if n == 0:
        return src, False
    new_body = pre2 + post
    return src[: open_idx + 1] + new_body + src[end_idx - 1 :], True


def replace_hotspot_fields(src: str, scene_id: str, hotspot: dict) -> tuple[str, int]:
    hid = hotspot.get("id")
    if not hid:
        return src, 0
    found = find_scene_span(src, scene_id)
    if not found:
        return src, 0
    _key_start, open_idx, end_idx = found
    scene_body = src[open_idx + 1 : end_idx - 1]
    hs_span = find_hotspot_span_in_scene(scene_body, hid)
    if not hs_span:
        return src, 0
    hs_start, hs_end = hs_span
    block = scene_body[hs_start:hs_end]
    updated = block
    count = 0
    def _insert_field(block_text: str, key: str, value_js: str) -> tuple[str, int]:
        key_re = re.compile(
            rf"(\b{re.escape(key)}\s*:\s*)(-?\d+(?:\.\d+)?|\"[^\"]*\"|'[^']*')"
        )
        if key_re.search(block_text):
            return key_re.subn(rf"\g<1>{value_js}", block_text, count=1)
        m_close = re.search(r"\}\s*$", block_text)
        if not m_close:
            return block_text, 0
        head = block_text[: m_close.start()].rstrip()
        if head and not head.endswith(","):
            head += ","
        return (
            f"{head}\n                    {key}: {value_js},\n"
            "                }",
            1,
        )

    for key in HOTSPOT_NUM_KEYS:
        if key not in hotspot or not isinstance(hotspot[key], (int, float)):
            continue
        updated, n = _insert_field(updated, key, fmt_num(hotspot[key]))
        count += n
    for key in HOTSPOT_STR_KEYS:
        if key not in hotspot or not isinstance(hotspot[key], str):
            continue
        # Only allow known safe enum strings
        if key == "hrPivot" and hotspot[key] not in ("center", "top"):
            continue
        val_js = json.dumps(hotspot[key])
        updated, n = _insert_field(updated, key, val_js)
        count += n
    if updated == block:
        return src, 0
    new_scene = scene_body[:hs_start] + updated + scene_body[hs_end:]
    return src[: open_idx + 1] + new_scene + src[end_idx - 1 :], count


def load_existing_saved() -> dict:
    if not SAVED_SETTINGS.exists():
        return {}
    raw = SAVED_SETTINGS.read_text(encoding="utf-8")
    m = re.search(r"window\.TABUK_DEV_SAVED\s*=\s*\{", raw)
    if not m:
        return {}
    open_idx = m.end() - 1
    span = extract_balanced(raw, open_idx)
    if not span:
        return {}
    try:
        data = json.loads(raw[span[0] : span[1]])
        return data if isinstance(data, dict) else {}
    except json.JSONDecodeError:
        return {}


def merge_hotspots(base_list, patch_list):
    by_id = {}
    for hs in base_list or []:
        if isinstance(hs, dict) and hs.get("id"):
            by_id[hs["id"]] = dict(hs)
    for hs in patch_list or []:
        if not isinstance(hs, dict) or not hs.get("id"):
            continue
        cur = by_id.get(hs["id"], {"id": hs["id"]})
        cur.update(hs)
        by_id[hs["id"]] = cur
    return list(by_id.values())


def merge_saved(existing: dict, payload: dict) -> dict:
    """Merge a full or section payload into the on-disk snapshot."""
    section = payload.get("section") or "all"
    if section == "all" or not existing:
        out = dict(payload)
        out.pop("replace", None)
        return out

    out = dict(existing)
    out["savedAt"] = payload.get("savedAt") or out.get("savedAt")
    out["lastSection"] = section
    if payload.get("sceneId"):
        out["sceneId"] = payload["sceneId"]

    # Top-level simple keys
    for key in (
        "tipPlacement",
        "level2GuidePlacement",
        "whoBackdrop",
        "productAnatomyOpacity",
        "therapeuticCard",
        "therapeuticMediaMap",
        "footprintPins",
        "anatomyHits",
    ):
        if key in payload and payload[key] is not None:
            if isinstance(payload[key], dict) and isinstance(out.get(key), dict):
                merged = dict(out[key])
                merged.update(payload[key])
                out[key] = merged
            else:
                out[key] = payload[key]

    if "scene" in payload and isinstance(payload["scene"], dict):
        base_scene = dict(out.get("scene") or {})
        patch_scene = payload["scene"]
        for key in ("initialPitch", "initialYaw", "initialFov", "sphereYaw"):
            if key in patch_scene and isinstance(patch_scene[key], (int, float)):
                base_scene[key] = patch_scene[key]
        if "hotspots" in patch_scene:
            base_scene["hotspots"] = merge_hotspots(
                base_scene.get("hotspots"), patch_scene.get("hotspots")
            )
        if "screenOverlays" in patch_scene:
            base_scene["screenOverlays"] = patch_scene["screenOverlays"]
        out["scene"] = base_scene

    return out


def write_saved_settings(payload: dict) -> dict:
    existing = load_existing_saved()
    merged = merge_saved(existing, payload)
    text = (
        "/**\n"
        " * Auto-generated by DEV Save (scripts/dev_save_server.py).\n"
        " * Loaded after courseData.js — do not edit by hand unless needed.\n"
        " */\n"
        f"window.TABUK_DEV_SAVED = {json.dumps(merged, indent=2, ensure_ascii=False)};\n"
    )
    SAVED_SETTINGS.write_text(text, encoding="utf-8")
    return merged


def _js_syntax_ok(src: str) -> tuple[bool, str]:
    """Quick sanity check — reject patches that would break courseData.js parse."""
    try:
        import subprocess

        proc = subprocess.run(
            ["node", "--check"],
            input=src.encode("utf-8"),
            capture_output=True,
            timeout=8,
        )
        if proc.returncode == 0:
            return True, ""
        err = (proc.stderr or proc.stdout or b"").decode("utf-8", errors="replace").strip()
        return False, err or f"node --check exit {proc.returncode}"
    except Exception as exc:  # noqa: BLE001
        # If node is unavailable, fall back to a brace-balance check
        if src.count("{") != src.count("}"):
            return False, f"brace mismatch / node check failed: {exc}"
        return True, ""


def patch_course_data(payload: dict) -> dict:
    scene_id = payload.get("sceneId")
    scene = payload.get("scene") or {}
    result = {
        "patched": False,
        "sceneScalars": [],
        "hotspotFields": 0,
        "missing": False,
        "syntaxError": None,
    }
    if not scene_id or not COURSE_DATA.exists():
        result["missing"] = True
        return result
    src = COURSE_DATA.read_text(encoding="utf-8")
    changed = False
    for key in ("initialPitch", "initialYaw", "initialFov", "sphereYaw"):
        if key in scene and isinstance(scene[key], (int, float)):
            src, ok = replace_scene_scalar(src, scene_id, key, scene[key])
            if ok:
                changed = True
                result["sceneScalars"].append(key)
    for hs in scene.get("hotspots") or []:
        src, n = replace_hotspot_fields(src, scene_id, hs)
        if n:
            changed = True
            result["hotspotFields"] += n
    if changed:
        ok, err = _js_syntax_ok(src)
        if not ok:
            # Never write a broken courseData.js — keeps reload from sticking on Preparing
            result["syntaxError"] = err
            result["patched"] = False
            print(f"[dev-save] REFUSED courseData patch — syntax error:\n{err}")
            return result
        COURSE_DATA.write_text(src, encoding="utf-8")
        result["patched"] = True
    return result


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt: str, *args) -> None:
        print(f"[dev-save] {self.address_string()} - {fmt % args}")

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        cors(self)
        self.end_headers()

    def do_GET(self) -> None:
        if self.path.rstrip("/") == "/health":
            json_response(
                self,
                200,
                {
                    "ok": True,
                    "service": "tabuk-dev-save",
                    "root": str(ROOT),
                    "courseData": str(COURSE_DATA),
                    "savedSettings": str(SAVED_SETTINGS),
                },
            )
            return
        json_response(self, 404, {"ok": False, "error": "not found"})

    def do_POST(self) -> None:
        path = self.path.rstrip("/")
        try:
            length = int(self.headers.get("Content-Length") or "0")
            raw = self.rfile.read(length) if length else b"{}"
            payload = json.loads(raw.decode("utf-8"))
        except Exception as exc:  # noqa: BLE001
            traceback.print_exc()
            json_response(self, 400, {"ok": False, "error": str(exc)})
            return

        if path == "/dev/save-thumb":
            try:
                name = str(payload.get("filename") or "").strip()
                data_url = str(payload.get("dataUrl") or "")
                if not re.fullmatch(r"[A-Za-z0-9_\-]+\.jpe?g", name, re.I):
                    json_response(self, 400, {"ok": False, "error": "invalid filename"})
                    return
                if "," not in data_url:
                    json_response(self, 400, {"ok": False, "error": "missing dataUrl"})
                    return
                b64 = data_url.split(",", 1)[1]
                NAV_THUMBS.mkdir(parents=True, exist_ok=True)
                out = NAV_THUMBS / name
                out.write_bytes(__import__("base64").b64decode(b64))
                json_response(
                    self,
                    200,
                    {
                        "ok": True,
                        "wrote": str(out.relative_to(ROOT)),
                        "bytes": out.stat().st_size,
                    },
                )
            except Exception as exc:  # noqa: BLE001
                traceback.print_exc()
                json_response(self, 500, {"ok": False, "error": str(exc)})
            return

        if path != "/dev/save":
            json_response(self, 404, {"ok": False, "error": "not found"})
            return
        try:
            merged = write_saved_settings(payload)
            course = patch_course_data(payload)
            json_response(
                self,
                200,
                {
                    "ok": True,
                    "wrote": [str(SAVED_SETTINGS.relative_to(ROOT))],
                    "courseData": course,
                    "sceneId": payload.get("sceneId"),
                    "section": payload.get("section") or "all",
                    "merged": merged,
                },
            )
        except Exception as exc:  # noqa: BLE001 — surface to DEV UI
            traceback.print_exc()
            json_response(self, 500, {"ok": False, "error": str(exc)})


def bind_server() -> tuple[ThreadingHTTPServer, int]:
    last_err: OSError | None = None
    for port in (PORT, FALLBACK_PORT):
        try:
            return ThreadingHTTPServer((HOST, port), Handler), port
        except OSError as exc:
            last_err = exc
            print(f"[dev-save] {HOST}:{port} unavailable ({exc})")
    raise SystemExit(f"[dev-save] could not bind {PORT} or {FALLBACK_PORT}: {last_err}")


def main() -> None:
    server, port = bind_server()
    print(f"[dev-save] listening on http://{HOST}:{port}")
    print(f"[dev-save] project root: {ROOT}")
    print("[dev-save] POST /dev/save · POST /dev/save-thumb · GET /health")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[dev-save] stopped")


if __name__ == "__main__":
    main()
