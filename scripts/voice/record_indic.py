"""Records the navigation phrases in eight more Indian languages with AI4Bharat Indic-TTS (MIT).

Kokoro (record.py) speaks only Hindi among Indian languages. Phrases that are
already recorded are kept; delete a pack to record it again.

  pip install "coqui-tts[codec]" torch torchaudio        (ffmpeg is needed too)
  Download LANG.zip from github.com/AI4Bharat/Indic-TTS/releases/tag/v1-checkpoints-release
  and unzip each into MODEL_FOLDER, giving MODEL_FOLDER/ta/fastpitch, ...
  node --import ./tests/setup.mjs scripts/voice/texts.mjs > texts.json
  python scripts/voice/record_indic.py texts.json MODEL_FOLDER [LANG ...]
"""

import base64
import json
import sys
import tempfile
from pathlib import Path

import numpy as np
from TTS.utils.synthesizer import Synthesizer

from sound import mp3

OUT = Path(__file__).resolve().parents[2] / "public" / "voice"
RATE = 22050
EDGE = RATE // 20  # keep 50 ms around the speech


def load(folder: Path) -> Synthesizer:
    """The voice model of one language; its config names the author's own paths, so point it here."""
    config = json.loads((folder / "fastpitch" / "config.json").read_text())
    config["speakers_file"] = config["model_args"]["speakers_file"] = str(folder / "fastpitch" / "speakers.pth")
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump(config, f)
    return Synthesizer(
        tts_checkpoint=str(folder / "fastpitch" / "best_model.pth"),
        tts_config_path=f.name,
        vocoder_checkpoint=str(folder / "hifigan" / "best_model.pth"),
        vocoder_config=str(folder / "hifigan" / "config.json"),
    )


def main() -> None:
    texts = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))["indic"]
    for lang in sys.argv[3:] or texts:
        model = load(Path(sys.argv[2]) / lang)
        known = set(model.tts_model.tokenizer.characters.vocab)
        # The Telugu "male" speaker has a woman's pitch (about 200 Hz), so it isn't offered.
        for speaker in ("female",) if lang == "te" else ("female", "male"):
            pack_file = OUT / f"nav-{lang}-{speaker[0]}.json"
            pack = json.loads(pack_file.read_text()) if pack_file.exists() else {}
            for phrase, text in texts[lang].items():
                if phrase in pack:
                    continue
                # Opening on a pause makes the first sound clearer ("s" in ਸੱਤ, seven).
                line = ", " + text.replace("।", ".").rstrip(".") + ("," if phrase == "now" or phrase[0].isdigit() else ".")
                # The model skips a letter it doesn't know, which could change the instruction.
                if unknown := set(line) - known:
                    raise SystemExit(f"{lang} {phrase}: the voice can't read {unknown} in {line}")
                wav = np.array(model.tts(line, speaker_name=speaker, split_sentences=False), dtype=np.float32)
                loud = np.flatnonzero(np.abs(wav) > 0.01)
                clip = wav[max(0, loud[0] - EDGE) : loud[-1] + EDGE * 2]
                pack[phrase] = base64.b64encode(mp3(clip, RATE, 24)).decode()
            pack_file.write_text(json.dumps({p: pack[p] for p in texts[lang]}))
            (OUT / f"hello-{lang}-{speaker[0]}.mp3").write_bytes(base64.b64decode(pack["hello"]))
        print(lang, "done", flush=True)


if __name__ == "__main__":
    main()
