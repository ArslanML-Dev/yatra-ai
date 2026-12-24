"""Records Yatra's built-in voices with Kokoro-82M (Apache 2.0), an open speech model.

The app plays these files directly, so its voices work at any hour with no
speech service, key or quota. Run it again after changing a story or a
navigation phrase; recordings that already exist are kept.

  pip install kokoro-onnx soundfile        (ffmpeg is needed too)
  Download kokoro-v1.0.onnx and voices-v1.0.bin from
  github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
  node --import ./tests/setup.mjs scripts/voice/texts.mjs > texts.json
  python scripts/voice/record.py texts.json MODEL_FOLDER [VOICE ...]
"""

import base64
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "voice"
KEYS = ROOT / "features" / "audio-guide" / "lib" / "recorded-keys.json"
# Yatra's voice -> Kokoro's voice, its language, and a comfortable speed.
VOICES = {
    "en-f": ("af_heart", "en-us", 0.95),
    "en-m": ("am_michael", "en-us", 0.95),
    "hi-f": ("hf_alpha", "hi", 0.95),
    "hi-m": ("hm_omega", "hi", 0.95),
}


def mp3(samples: np.ndarray, rate: int) -> bytes:
    """Even loudness, small, and with no header, so two clips can be joined end to end."""
    speech = samples[np.abs(samples) > 0.01]
    gain = min(0.12 / np.sqrt(np.mean(speech**2)), 0.95 / np.abs(samples).max())
    cmd = ["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "-",
           "-b:a", "32k", "-write_xing", "0", "-id3v2_version", "0", "-f", "mp3", "-"]
    return subprocess.run(cmd, input=(samples * gain).astype(np.float32).tobytes(), stdout=subprocess.PIPE, check=True).stdout


def main() -> None:
    texts = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    models = Path(sys.argv[2])
    kokoro = Kokoro(str(models / "kokoro-v1.0.onnx"), str(models / "voices-v1.0.bin"))
    for voice in sys.argv[3:] or VOICES:
        name, lang, speed = VOICES[voice]
        pack_file = OUT / f"nav-{voice}.json"
        pack = json.loads(pack_file.read_text()) if pack_file.exists() else {}
        for phrase, text in texts["nav"].items():
            if phrase not in pack:
                pack[phrase] = base64.b64encode(mp3(*kokoro.create(text[voice[:2]], voice=name, speed=speed, lang=lang))).decode()
        pack_file.write_text(json.dumps({p: pack[p] for p in texts["nav"]}))

        folder = OUT / voice
        folder.mkdir(parents=True, exist_ok=True)
        wanted = {s["key"]: s["text"] for s in texts["stories"] if s["lang"] == voice[:2]}
        for key, text in wanted.items():
            if not (folder / f"{key}.mp3").exists():
                (folder / f"{key}.mp3").write_bytes(mp3(*kokoro.create(text, voice=name, speed=speed, lang=lang)))
        for old in folder.glob("*.mp3"):
            if old.stem not in wanted:
                old.unlink()
        print(voice, "done", flush=True)
    KEYS.write_text(json.dumps(sorted(s["key"] for s in texts["stories"])) + "\n")


if __name__ == "__main__":
    main()
