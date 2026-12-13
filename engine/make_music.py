#!/usr/bin/env python3
"""Generate Yuzu's original, royalty-free instrumental music beds (no samples, no third-party audio).
usage: python3 make_music.py OUTDIR   -> writes <name>.m4a for each track in TRACKS."""
import os, sys, subprocess, numpy as np
from scipy.signal import fftconvolve
SR = 44100
def midi(n): return 440.0 * 2 ** ((n - 69) / 12)
def env(n, a, r):
    e = np.ones(n); a = max(1, int(a * SR)); r = max(1, int(r * SR))
    e[:a] = np.linspace(0, 1, a); e[-r:] *= np.linspace(1, 0, r); return e
def bell(f, dur, amp=.25):
    t = np.arange(int(dur * SR)) / SR
    mod = np.sin(2 * np.pi * f * 3.5 * t) * 2.2 * np.exp(-t * 4)
    return amp * np.sin(2 * np.pi * f * t + mod) * np.exp(-t * 3.2)
def pluck(f, dur, amp=.2):
    t = np.arange(int(dur * SR)) / SR
    s = sum(np.sin(2 * np.pi * f * k * t) / k ** 1.6 for k in range(1, 6))
    return amp * s * np.exp(-t * 5)
def pad(notes, dur, amp=.07):
    t = np.arange(int(dur * SR)) / SR; s = np.zeros_like(t)
    for n in notes:
        f = midi(n)
        for det in (-0.12, 0, 0.12):
            s += np.sin(2 * np.pi * f * 2 ** (det / 12) * t) + .3 * np.sin(2 * np.pi * 2 * f * t)
    return amp * s / len(notes) * env(len(t), .4, .6)
def bass(n, dur, amp=.22):
    t = np.arange(int(dur * SR)) / SR; f = midi(n)
    return amp * (np.sin(2 * np.pi * f * t) + .25 * np.sin(4 * np.pi * f * t)) * env(len(t), .01, .15)
def kick(amp=.5):
    t = np.arange(int(.35 * SR)) / SR; f = 110 * np.exp(-t * 18) + 45
    return amp * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)
def shaker(amp=.06, jingle=False):
    n = int(.12 * SR); t = np.arange(n) / SR; rng = np.random.default_rng(len(t))
    s = rng.standard_normal(n) * np.exp(-t * 40)
    if jingle:
        s = s * .5 + sum(np.sin(2 * np.pi * f * t) for f in (5200, 6300, 7400)) * np.exp(-t * 30) * .4
    s = np.diff(s, prepend=0); return amp * s / (np.abs(s).max() + 1e-9)
def add(buf, x, at):
    i = int(at * SR); j = min(len(buf), i + len(x)); buf[i:j] += x[:j - i]
def reverb(x, size=1.8, mix=.28):
    n = int(size * SR); rng = np.random.default_rng(7)
    ir = rng.standard_normal(n) * np.exp(-np.arange(n) / SR * 3.2); ir /= np.abs(ir).sum() ** .5 * 6
    return x * (1 - mix) + fftconvolve(x, ir)[:len(x)] * mix
# Original chord progressions / motifs (composed here, not taken from any song).
TRACKS = {
    'holiday-glow': dict(bpm=92, key=62, prog=[(0, 4, 7), (7, 11, 14), (9, 12, 16), (5, 9, 12)],
                         motif=[12, 16, 19, 16, 14, 19, 21, 19], jingle=True, kick=False),
    'warm-night':   dict(bpm=84, key=60, prog=[(0, 4, 7, 11), (9, 12, 16, 19), (5, 9, 12, 16), (7, 11, 14, 17)],
                         motif=[16, 14, 12, 11, 12, 14, 7, 9], jingle=False, kick=True),
    'game-day':     dict(bpm=118, key=64, prog=[(0, 4, 7), (5, 9, 12), (9, 12, 16), (7, 11, 14)],
                         motif=[12, 12, 19, 16, 12, 14, 16, 19], jingle=False, kick=True),
}
def render(cfg, bars=8):
    beat = 60 / cfg['bpm']; bar = 4 * beat; L = bars * bar + 2
    L_ = np.zeros(int(L * SR)); R_ = np.zeros(int(L * SR)); key = cfg['key']
    for b in range(bars):
        ch = cfg['prog'][b % len(cfg['prog'])]; t0 = b * bar
        p = pad([key + n for n in ch], bar + .4); add(L_, p, t0); add(R_, p, t0)
        bs = bass(key - 12 + ch[0], beat * 1.8); add(L_, bs, t0); add(R_, bs, t0); add(L_, bs, t0 + 2 * beat); add(R_, bs, t0 + 2 * beat)
        for k, step in enumerate(cfg['motif']):
            if b % 4 == 3 and k > 5: continue
            n = key + 12 + step + (ch[0] if b % 2 else 0) * 0
            tone = bell(midi(n), beat * 2) if cfg['jingle'] or k % 2 == 0 else pluck(midi(n), beat * 1.5)
            pan = .35 + .3 * (k % 2); add(L_, tone * (1 - pan), t0 + k * beat / 2); add(R_, tone * pan, t0 + k * beat / 2)
        for s in range(8):
            if b == 0 and s < 4: continue
            sh = shaker(jingle=cfg['jingle']); add(L_, sh * .8, t0 + s * beat / 2 + .01); add(R_, sh, t0 + s * beat / 2)
        if cfg['kick'] and b > 0:
            for s in range(4):
                if s in (0, 2) or cfg['bpm'] > 110:
                    k_ = kick(); add(L_, k_, t0 + s * beat); add(R_, k_, t0 + s * beat)
    L_, R_ = reverb(L_), reverb(R_); st = np.stack([L_, R_], 1)
    st /= np.abs(st).max() / .85; n = len(st); fade = int(1.5 * SR); st[-fade:] *= np.linspace(1, 0, fade)[:, None]
    return st
def main():
    od = sys.argv[1]; os.makedirs(od, exist_ok=True)
    for name, cfg in TRACKS.items():
        st = render(cfg, bars=8 if cfg['bpm'] < 100 else 12)
        raw = (st * 32767).astype('<i2').tobytes(); out = f'{od}/{name}.m4a'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-',
                        '-af', 'loudnorm=I=-16:TP=-1.5', '-c:a', 'aac', '-b:a', '160k', out], input=raw, check=True)
        print(out)
if __name__ == '__main__': main()
