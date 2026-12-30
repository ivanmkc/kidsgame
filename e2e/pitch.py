"""Estimate the order of two isolated tones from a 24 kHz mono monitor."""
import json
import sys

import numpy as np


def pitches(wave):
    # Analyse 80 ms windows. Group neighboring onsets of the same tone.
    # Do not infer an answer from timing alone or from the game data.
    tones = []
    for start in range(0, len(wave) - 1920, 960):
        window = wave[start:start + 1920] * np.hanning(1920)
        spectrum = abs(np.fft.rfft(window, n=6000))
        freq = int(np.argmax(spectrum)) * 4
        power = float(spectrum.max())
        if not 140 < freq < 980 or power < 160000:
            continue
        if power < 0.28 * np.linalg.norm(spectrum):
            continue
        if tones and abs(freq / tones[-1][1] - 1) < 0.09:
            if power > tones[-1][0]:
                tones[-1] = (power, freq, start)
        else:
            tones.append((power, freq, start))
    if len(tones) < 2:
        return []
    a, b = sorted(sorted(tones, reverse=True)[:2], key=lambda t: t[2])
    if b[2] - a[2] < 12000 or abs(b[1] / a[1] - 1) < 0.12:
        return []
    return [a[1], b[1]]


if __name__ == "__main__":
    print(json.dumps(pitches(np.fromfile(sys.argv[1], "<i2", offset=int(sys.argv[2])))))
