"""Turns recorded samples into the small MP3 clips the app plays."""

import subprocess

import numpy as np


def mp3(samples: np.ndarray, rate: int, kbps: int = 32) -> bytes:
    """Even loudness, small, and with no header, so two clips can be joined end to end."""
    speech = samples[np.abs(samples) > 0.01]
    gain = min(0.12 / np.sqrt(np.mean(speech**2)), 0.95 / np.abs(samples).max())
    cmd = ["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "-",
           "-b:a", f"{kbps}k", "-write_xing", "0", "-id3v2_version", "0", "-f", "mp3", "-"]
    return subprocess.run(cmd, input=(samples * gain).astype(np.float32).tobytes(), stdout=subprocess.PIPE, check=True).stdout
