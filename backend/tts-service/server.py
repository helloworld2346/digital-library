#!/usr/bin/env python3
"""
Offline Vietnamese Neural TTS Microservice (VieNeu-TTS) for Digital Library.
Provides broadcast-grade Northern & Southern Male/Female Vietnamese voices 100% offline on CPU.
"""

from __future__ import annotations

import json
import os
import tempfile
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any

from vieneu import Vieneu


HOST = os.environ.get("TTS_HOST", "127.0.0.1")
PORT = int(os.environ.get("TTS_PORT", "8090"))

SLOT_META = [
    {
        "id": "vi-north-female",
        "name": "Nữ Miền Bắc",
        "gender": "female",
        "region": "north",
        "description": "Giọng AI phát thanh nữ Miền Bắc tự nhiên",
    },
    {
        "id": "vi-north-male",
        "name": "Nam Miền Bắc",
        "gender": "male",
        "region": "north",
        "description": "Giọng AI phát thanh nam Miền Bắc trầm ấm",
    },
    {
        "id": "vi-south-female",
        "name": "Nữ Miền Nam",
        "gender": "female",
        "region": "south",
        "description": "Giọng AI phát thanh nữ Miền Nam nhẹ nhàng",
    },
    {
        "id": "vi-south-male",
        "name": "Nam Miền Nam",
        "gender": "male",
        "region": "south",
        "description": "Giọng AI phát thanh nam Miền Nam truyền cảm",
    },
]


def _pick_preset(
    presets: list[tuple[str, str]],
    *,
    region: str,
    gender: str,
    used: set[str],
) -> tuple[str, str] | None:
    region_keys = (
        ("north", "bắc", "bac", "hà nội", "hanoi", "hn")
        if region == "north"
        else ("south", "nam", "sài gòn", "saigon", "hcm")
    )
    gender_keys = (
        ("female", "nữ", "nu", "woman", "ngọc", "lan", "huyền", "mai", "linh", "thảo", "anh", "vy", "nhi", "trâm", "hương", "phương")
        if gender == "female"
        else ("male", "nam", "man", "bình", "minh", "hùng", "tuyên", "vĩnh", "sơn", "dũng", "tuấn", "đức", "khánh", "quân", "hoàng")
    )
    opposite_gender = ("female", "nữ", "nu") if gender == "male" else ("male", "nam")

    scored: list[tuple[int, tuple[str, str]]] = []
    for desc, vid in presets:
        hay = f"{desc} {vid}".lower()
        score = 0
        if any(k in hay for k in region_keys):
            score += 40
        if any(k in hay for k in gender_keys):
            score += 30
        if any(k in hay for k in opposite_gender) and not (gender == "male" and "miền nam" in hay):
            # Avoid picking clearly opposite gender
            if gender == "female" and ("male" in hay or "nam -" in hay or "(nam" in hay):
                score -= 35
            elif gender == "male" and ("female" in hay or "nữ" in hay):
                score -= 35
        if vid not in used:
            score += 10
        scored.append((score, (desc, vid)))

    scored.sort(key=lambda item: item[0], reverse=True)
    return scored[0][1] if scored else None


class NeuralTtsEngine:
    def __init__(self) -> None:
        print("[tts-service] Initializing VieNeu-TTS offline neural engine on CPU...", flush=True)
        self.tts = Vieneu()
        self.lock = threading.Lock()
        self.slot_to_preset_id: dict[str, str] = {}
        self.voices_payload: list[dict[str, Any]] = []
        self._map_presets()

    def _map_presets(self) -> None:
        raw_presets = self.tts.list_preset_voices() or []
        presets: list[tuple[str, str]] = []
        for item in raw_presets:
            if isinstance(item, (list, tuple)) and len(item) >= 2:
                presets.append((str(item[0]), str(item[1])))
            elif isinstance(item, str):
                presets.append((item, item))

        print(f"[tts-service] Discovered {len(presets)} VieNeu preset voices:", flush=True)
        for desc, vid in presets:
            print(f"  - {vid}: {desc}", flush=True)

        used: set[str] = set()
        for slot in SLOT_META:
            chosen = _pick_preset(
                presets,
                region=slot["region"],
                gender=slot["gender"],
                used=used,
            )
            preset_id = chosen[1] if chosen else ""
            preset_desc = chosen[0] if chosen else slot["description"]
            if preset_id:
                used.add(preset_id)
            self.slot_to_preset_id[slot["id"]] = preset_id
            self.voices_payload.append(
                {
                    "id": slot["id"],
                    "name": slot["name"],
                    "gender": slot["gender"],
                    "region": slot["region"],
                    "description": f"{slot['description']} ({preset_id})" if preset_id else preset_desc,
                    "lang": "vi-VN",
                    "engine": "vieneu",
                }
            )

    def synthesize_wav(self, text: str, slot_id: str) -> bytes:
        preset_id = self.slot_to_preset_id.get(slot_id) or next(
            iter(self.slot_to_preset_id.values()), ""
        )
        with self.lock:
            voice_data = self.tts.get_preset_voice(preset_id) if preset_id else None
            audio = (
                self.tts.infer(text=text, voice=voice_data)
                if voice_data is not None
                else self.tts.infer(text=text)
            )
            with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
                tmp_path = tmp.name
            try:
                self.tts.save(audio, tmp_path)
                with open(tmp_path, "rb") as f:
                    return f.read()
            finally:
                if os.path.exists(tmp_path):
                    os.remove(tmp_path)


ENGINE: NeuralTtsEngine | None = None


class TtsHttpHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt: str, *args: Any) -> None:
        print(f"[tts-service] {self.address_string()} - {fmt % args}", flush=True)

    def _send_json(self, code: int, payload: dict[str, Any]) -> None:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self) -> None:
        if self.path == "/health":
            self._send_json(200, {"available": True, "engine": "vieneu"})
            return
        if self.path == "/voices":
            assert ENGINE is not None
            self._send_json(
                200,
                {
                    "available": True,
                    "engine": "vieneu",
                    "voices": ENGINE.voices_payload,
                },
            )
            return
        self._send_json(404, {"error": "Not found"})

    def do_POST(self) -> None:
        if self.path != "/speak":
            self._send_json(404, {"error": "Not found"})
            return

        length = int(self.headers.get("Content-Length", "0"))
        body = self.rfile.read(length) if length > 0 else b"{}"
        try:
            data = json.loads(body.decode("utf-8"))
        except Exception:
            self._send_json(400, {"error": "Invalid JSON"})
            return

        text = str(data.get("text", "")).strip()
        voice_id = str(data.get("voice_id", "vi-north-female")).strip()
        if not text:
            self._send_json(400, {"error": "Empty text"})
            return

        assert ENGINE is not None
        try:
            wav_bytes = ENGINE.synthesize_wav(text, voice_id)
        except Exception as exc:
            self._send_json(500, {"error": f"Synthesis failed: {exc}"})
            return

        self.send_response(200)
        self.send_header("Content-Type", "audio/wav")
        self.send_header("Content-Length", str(len(wav_bytes)))
        self.end_headers()
        self.wfile.write(wav_bytes)


def main() -> None:
    global ENGINE
    ENGINE = NeuralTtsEngine()
    server = ThreadingHTTPServer((HOST, PORT), TtsHttpHandler)
    print(f"[tts-service] Offline VieNeu-TTS listening on http://{HOST}:{PORT}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
