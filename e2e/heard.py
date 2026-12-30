"""Identify an English cue from a Pulse monitor and classify visible tile pixels."""
import json
import re
import subprocess
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.signal import correlate

# Match known game artwork in a fixed visual vocabulary, independent of the prompt.
refs = {}
for name in sum(json.loads(Path("src/curriculum/wordLevels.json").read_text()).values(), []):
    for folder in ("spotit", "rhyme", "listenchoose"):
        path = Path("assets/game") / folder / (name + ".png")
        if path.exists():
            im = Image.open(path).convert("RGBA")
            bg = Image.new("RGB", im.size, "white")
            bg.paste(im, mask=im.getchannel("A"))
            refs[name] = np.asarray(bg.resize((24, 24)), dtype=float).reshape(-1)
            break
voice = dict(re.findall(r'"([a-zA-Z! ]+)": \'(\w+.mp3)\'', Path("src/assets/voice.ts").read_text()))
# Some artwork filenames differ from the spoken English noun.
names = {"blossom": "flower", "gift": "present", "soccer": "ball", "icecream": "ice cream"}


def spectrum(signal):
    # Ignore phase differences introduced by browser resampling. Pool FFT
    # magnitudes into 100 Hz bands every 5 ms and discard near-silence.
    frames = np.lib.stride_tricks.sliding_window_view(signal, 480)[::120]
    power = np.abs(np.fft.rfft(frames * np.hanning(480), axis=1)[:, 1:121])
    return power.reshape(len(frames), 60, 2).sum(axis=2)

def similarity(recorded, reference):
    if len(recorded) < 480:
        return 0
    a, b = spectrum(recorded), spectrum(reference)
    # Subtract the average spectral shape of each utterance to avoid
    # identifying an isolated vowel as a whole word.
    b = b - b.mean(axis=0)
    if len(a) < len(b):
        return 0
    dots = correlate(a, b, mode="valid", method="fft").ravel()
    squares = np.cumsum(np.r_[0, np.sum(a*a, axis=1)])
    totals = np.cumsum(np.vstack([np.zeros(60), a]), axis=0)
    energy = squares[len(b):] - squares[:-len(b)]
    energy -= np.sum((totals[len(b):]-totals[:-len(b)])**2, axis=1)/len(b)
    norm = np.sqrt(np.maximum(energy, 0) * np.sum(b*b))
    return float(np.max(dots / np.maximum(norm, 1)))

for line in sys.stdin:
    offset, pixels = json.loads(line)
    labels = [names.get(k, k) for k in (
        min(refs, key=lambda k: np.mean((refs[k] - p)**2)) for p in pixels
    )]
    pcm = np.fromfile(sys.argv[1], dtype="<i2", offset=offset).astype(float)
    scores = {}
    for name in labels:
        score = 0
        for key in (name, name+"!", name.title()+"!", name.title()):
            if key not in voice:
                continue
            clip = subprocess.check_output(["ffmpeg","-threads","1","-loglevel","error","-i","public/voice/"+voice[key],"-ar","24000","-ac","1","-f","s16le","-"])
            y = np.frombuffer(clip, dtype="<i2").astype(float)
            score = max(score, similarity(pcm, y))
        scores[name] = round(score, 3)
    print(json.dumps(dict(labels=labels, scores=scores)))
