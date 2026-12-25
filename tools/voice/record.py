"""
Says every phrase once and writes it to web/public/voice, and how long each of them lasts to Recordings.kt.

    pip install kokoro-onnx            # its model: kokoro-v1.0.onnx and voices-v1.0.bin, Apache License 2.0
    python record.py <folder of the model>

Needs ffmpeg. Takes about five minutes.
"""
import argparse
import subprocess
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import onnxruntime
from kokoro_onnx import Kokoro

from phrases import ROOT, phrases
from sounds import sounds

KOTLIN = ROOT / "rehearsal/src/commonMain/kotlin/dejavu/rehearsal/Recordings.kt"
# Off with the rumble, up with what makes consonants clear, and loud and soft closer together: it has to be heard through gunfire.
FILTERS = "highpass=f=110,equalizer=f=3000:t=q:w=1:g=3,acompressor=threshold=-22dB:ratio=3:attack=4:release=60"


def ffmpeg(x, rate, *out):
    run = subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "-", *out], input=x.astype("<f4").tobytes(), capture_output=True, check=True)
    return np.frombuffer(run.stdout, "<f4").astype(np.float64)


def trimmed(x, rate):
    """Without the silence around it, so that a phrase begins when it is told to."""
    window = int(0.01 * rate)
    loud = np.sqrt(np.convolve(x ** 2, np.ones(window) / window, "same"))
    heard = np.flatnonzero(loud > 0.02 * loud.max())
    x = x[max(0, heard[0] - window // 2):heard[-1] + window].copy()
    fade = np.linspace(0, 1, window // 2)
    x[:len(fade)] *= fade
    x[-len(fade):] *= fade[::-1]
    return x


def leveled(x):
    """All phrases equally loud, measured where somebody is speaking."""
    speech = np.abs(x) > 0.05 * np.abs(x).max()
    x = x * 0.14 / np.sqrt(np.mean(x[speech] ** 2))
    return x * min(1, 0.95 / np.abs(x).max())


class Speaker:
    def __init__(self, args):
        options = onnxruntime.SessionOptions()
        options.intra_op_num_threads = 4
        session = onnxruntime.InferenceSession(str(args.model / "kokoro-v1.0.onnx"), options, providers=["CPUExecutionProvider"])
        self.kokoro = Kokoro.from_session(session, str(args.model / "voices-v1.0.bin"))
        self.args = args

    def record(self, name, words):
        x, rate = self.kokoro.create(sounds(words), voice=self.args.voice, speed=self.args.speed, is_phonemes=True)
        x = leveled(trimmed(ffmpeg(x, rate, "-af", FILTERS, "-f", "f32le", "-"), rate))
        file = self.args.out / f"{name}.mp3"
        file.parent.mkdir(parents=True, exist_ok=True)
        ffmpeg(x, rate, "-c:a", "libmp3lame", "-b:a", "48k", str(file))
        return name, len(x) / rate


def start(args):
    global speaker
    speaker = Speaker(args)


def record(phrase):
    return speaker.record(*phrase)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("model", type=Path)
    parser.add_argument("--voice", default="af_heart")
    parser.add_argument("--speed", type=float, default=1.15)
    parser.add_argument("--out", type=Path, default=ROOT / "web/public/voice")
    parser.add_argument("--jobs", type=int, default=4)
    parser.add_argument("--only", default="", help="names that begin with this, for a try; does not write the Kotlin file")
    args = parser.parse_args()

    wanted = [(name, words) for name, words in phrases().items() if name.startswith(tuple(args.only.split(",")))]
    with ProcessPoolExecutor(args.jobs, initializer=start, initargs=(args,)) as pool:
        lengths = dict(pool.map(record, wanted, chunksize=8))
    if args.only:
        for name, seconds in lengths.items():
            print(f"{name:32} {seconds:.2f}")
        return
    rows = "".join(f"    {name} {seconds:.2f}\n" for name, seconds in lengths.items())
    KOTLIN.write_text(f'''package dejavu.rehearsal

/** How many seconds each phrase takes to say. Written by tools/voice/record.py together with the recordings. */
internal val RECORDINGS: Map<String, Double> by lazy {{ LENGTHS.trim().lines().associate {{ line -> line.trim().split(' ').let {{ (name, seconds) -> name to seconds.toDouble() }} }} }}

private const val LENGTHS = """
{rows}"""
''', encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
