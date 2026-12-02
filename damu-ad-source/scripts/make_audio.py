#!/usr/bin/env python3
"""
DAMU AI — original soundtrack + sound design generator.

Everything here is synthesized from scratch with numpy (no samples, no
third-party audio), so the result is 100% original and safe for commercial
use in paid ads.

Timing is read from src/cues.json — the same file the Remotion scenes use —
so every whoosh / click / impact lands exactly on its visual event.

Output: public/audio/soundtrack.wav (48 kHz, 16-bit, stereo, 30 s)

Usage:  python3 scripts/make_audio.py
"""
import json
import os
import wave

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CUES = json.load(open(os.path.join(ROOT, "src", "cues.json"), encoding="utf-8"))
SR = 48000
FPS = CUES["fps"]
DUR = CUES["durationInFrames"] / FPS  # 30 s
N = int(round(DUR * SR))
BEAT = 60.0 / CUES["bpm"]  # 0.5 s
rng = np.random.default_rng(7)


def F(frame):
    """frame -> seconds"""
    return frame / FPS


def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12.0)


def tt(dur):
    return np.arange(int(dur * SR)) / SR


# ----------------------------------------------------------------- DSP utils
def fft_filter(x, lo=None, hi=None, order=2):
    """Static zero-phase filter in the frequency domain (smooth Butterworth-like)."""
    n = len(x)
    if n == 0:
        return x
    size = 1 << int(np.ceil(np.log2(n + 1)))
    X = np.fft.rfft(x, size)
    f = np.fft.rfftfreq(size, 1 / SR)
    H = np.ones_like(f)
    if hi is not None:
        H *= 1 / np.sqrt(1 + (f / hi) ** (2 * order))
    if lo is not None:
        with np.errstate(divide="ignore"):
            H *= 1 / np.sqrt(1 + (lo / np.maximum(f, 1e-6)) ** (2 * order))
    return np.fft.irfft(X * H, size)[:n]


def stft_sweep(x, center_fn, q=1.2):
    """Time-varying band-pass: center frequency follows center_fn(t_seconds)."""
    win = 2048
    hop = 256
    w = np.hanning(win)
    pad = np.concatenate([np.zeros(win), x, np.zeros(win)])
    out = np.zeros_like(pad)
    norm = np.zeros_like(pad)
    f = np.fft.rfftfreq(win, 1 / SR)
    for start in range(0, len(pad) - win, hop):
        seg = pad[start : start + win] * w
        tc = (start + win / 2 - win) / SR
        fc = max(40.0, center_fn(max(0.0, tc)))
        bw = fc / q
        H = np.exp(-0.5 * ((f - fc) / bw) ** 2)
        y = np.fft.irfft(np.fft.rfft(seg) * H, win)
        out[start : start + win] += y * w
        norm[start : start + win] += w * w
    out /= np.maximum(norm, 1e-3)
    return out[win : win + len(x)]


def env_exp(n, tau, attack=0.002):
    t = np.arange(n) / SR
    a = np.clip(t / max(attack, 1e-6), 0, 1)
    return a * np.exp(-t / tau)


def noise(dur):
    return rng.standard_normal(int(dur * SR))


def saw(freq, dur, phase=0.0):
    t = tt(dur)
    return 2 * ((freq * t + phase) % 1.0) - 1


def reverb_ir(seconds=2.2, tone=5000, seed=3):
    r = np.random.default_rng(seed)
    n = int(seconds * SR)
    t = np.arange(n) / SR
    irs = []
    for _ in range(2):
        ir = r.standard_normal(n) * np.exp(-t / (seconds / 6.5))
        ir = fft_filter(ir, lo=180, hi=tone)
        ir[: int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))
        irs.append(ir / np.sqrt(np.sum(ir**2)))
    return irs


def convolve(x, ir):
    n = len(x) + len(ir) - 1
    size = 1 << int(np.ceil(np.log2(n)))
    return np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(ir, size), size)[: len(x)]


def pan_gains(p):
    """p in [-1, 1] -> equal-power (L, R)"""
    a = (p + 1) * np.pi / 4
    return np.cos(a), np.sin(a)


class Bus:
    def __init__(self):
        self.L = np.zeros(N)
        self.R = np.zeros(N)

    def add(self, sig, t0, gain=1.0, pan=0.0, sig_r=None):
        i0 = int(round(t0 * SR))
        if i0 >= N:
            return
        if sig_r is None:
            gl, gr = pan_gains(pan)
            l, r = sig * gl, sig * gr
        else:
            l, r = sig, sig_r
        s = max(0, -i0)
        i0 = max(0, i0)
        n = min(len(l) - s, N - i0)
        if n <= 0:
            return
        self.L[i0 : i0 + n] += gain * l[s : s + n]
        self.R[i0 : i0 + n] += gain * r[s : s + n]


# -------------------------------------------------------------- instruments
def kick(power=1.0):
    t = tt(0.55)
    f = 44 + 120 * np.exp(-t / 0.032)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * env_exp(len(t), 0.30, 0.0015)
    click = fft_filter(noise(0.55), lo=2500) * env_exp(len(t), 0.0035, 0.0003) * 0.35
    return np.tanh(1.8 * power * (body + click)) * 0.9


def hat(open_=False):
    d = 0.25 if open_ else 0.07
    x = fft_filter(noise(d), lo=7000, hi=16000)
    return x * env_exp(len(x), 0.09 if open_ else 0.018, 0.0008) * 0.5


def shaker():
    x = fft_filter(noise(0.08), lo=5000, hi=12000)
    t = tt(0.08)
    return x * np.sin(np.pi * np.clip(t / 0.08, 0, 1)) ** 2 * 0.25


def clap():
    d = 0.45
    out = np.zeros(int(d * SR))
    for k, off in enumerate([0.0, 0.009, 0.018, 0.026]):
        i = int(off * SR)
        n = len(out) - i
        b = rng.standard_normal(n) * env_exp(n, 0.006 if k < 3 else 0.11, 0.0005)
        out[i:] += b
    return fft_filter(out, lo=900, hi=5200) * 0.8


def sub_bass(m, dur):
    t = tt(dur)
    f = midi(m)
    x = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t + 0.3)
    a = np.clip(t / 0.006, 0, 1) * np.clip((dur - t) / 0.05, 0, 1)
    return np.tanh(1.4 * x) * a * 0.8


def pad_chord(notes, dur, bright=1800, attack=0.35, release=0.5):
    total = dur + release
    t = tt(total)
    L = np.zeros(len(t))
    R = np.zeros(len(t))
    detunes = [-14, -6, 0, 7, 15]
    for m in notes:
        for k, c in enumerate(detunes):
            f = midi(m) * 2 ** (c / 1200)
            v = saw(f, total, phase=rng.random())
            p = (k - 2) / 2.2
            gl, gr = pan_gains(p)
            L += v * gl
            R += v * gr
    envl = np.clip(t / attack, 0, 1) ** 1.5
    envl *= np.where(t > dur, np.exp(-(t - dur) / (release / 3)), 1.0)
    L = fft_filter(L, lo=120, hi=bright) * envl
    R = fft_filter(R, lo=120, hi=bright) * envl
    s = 1.0 / (len(notes) * len(detunes)) * 1.6
    return L * s, R * s


def pluck(m, dur=0.6, bright=1.0):
    t = tt(dur)
    f = midi(m)
    x = np.zeros(len(t))
    for k in range(1, 16):
        if f * k > 15000:
            break
        tau = 0.42 / (1 + 0.55 * k / bright)
        x += (1 / k) * np.sin(2 * np.pi * f * k * t + rng.random()) * np.exp(-t / tau)
    x *= np.clip(t / 0.002, 0, 1)
    return x * 0.5


def impact_big():
    t = tt(3.0)
    f = 30 + 55 * np.exp(-t / 0.22)
    boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(len(t), 1.0, 0.001)
    body = fft_filter(noise(3.0), hi=1400) * env_exp(len(t), 0.22, 0.001) * 0.7
    crack = fft_filter(noise(3.0), lo=3500) * env_exp(len(t), 0.04, 0.0005) * 0.4
    return np.tanh(1.3 * (boom + body + crack))


def hit_mid():
    t = tt(1.4)
    f = 42 + 80 * np.exp(-t / 0.05)
    boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(len(t), 0.42, 0.001)
    snap = fft_filter(noise(1.4), lo=800, hi=6000) * env_exp(len(t), 0.06, 0.0005) * 0.6
    return np.tanh(1.5 * (boom + snap)) * 0.9


def whoosh(dur=0.6, f0=300, f1=5000, f2=900, peak=0.6):
    x = noise(dur)

    def cf(tc):
        u = tc / dur
        if u < peak:
            return f0 * (f1 / f0) ** (u / peak)
        return f1 * (f2 / f1) ** ((u - peak) / (1 - peak))

    y = stft_sweep(x, cf, q=1.6)
    t = tt(dur)
    u = t / dur
    e = np.where(u < peak, (u / peak) ** 2.2, np.exp(-((u - peak) / (1 - peak)) * 4.0))
    y *= e
    return y / (np.max(np.abs(y)) + 1e-9)


def riser(dur=1.0):
    t = tt(dur)
    u = t / dur
    nz = stft_sweep(noise(dur), lambda tc: 350 * (9000 / 350) ** (tc / dur), q=2.2)
    f = 180 * 2 ** (u * 2.0)
    tone = np.zeros(len(t))
    for c in (-12, 0, 9):
        tone += np.sin(2 * np.pi * np.cumsum(f * 2 ** (c / 1200)) / SR)
    tone = fft_filter(np.sign(tone) * np.abs(tone) ** 0.7, hi=3000) * 0.25
    y = (nz / (np.max(np.abs(nz)) + 1e-9) + tone) * u**2.4
    y[-int(0.004 * SR) :] *= np.linspace(1, 0, int(0.004 * SR))
    return y / (np.max(np.abs(y)) + 1e-9)


def reverse_swell(dur=0.8, tone=6000):
    t = tt(dur)
    x = fft_filter(noise(dur), lo=500, hi=tone)
    e = np.exp((t - dur) / (dur / 4.0))
    x *= e
    x[-int(0.003 * SR) :] *= np.linspace(1, 0, int(0.003 * SR))
    return x / (np.max(np.abs(x)) + 1e-9)


def ui_click(pitch=1.0):
    t = tt(0.06)
    tone = np.sin(2 * np.pi * 3100 * pitch * t) * np.exp(-t / 0.0045)
    tick = fft_filter(noise(0.06), lo=1800) * np.exp(-t / 0.0018)
    low = np.sin(2 * np.pi * 820 * pitch * t) * np.exp(-t / 0.010) * 0.5
    return (0.55 * tone + 0.6 * tick + low) * 0.8


def pop(pitch=1.0):
    t = tt(0.18)
    f = (420 + 900 * (1 - np.exp(-t / 0.012))) * pitch
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(len(t), 0.045, 0.001)
    return x * 0.9


def blip(m):
    t = tt(0.25)
    f = midi(m)
    x = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * env_exp(len(t), 0.07, 0.002)
    return x * 0.6


def delete_zap():
    out = np.zeros(int(0.7 * SR))
    # digital bit-burst
    for i, fr in enumerate([1900, 1250, 2400, 820]):
        s = int(i * 0.018 * SR)
        t = tt(0.022)
        sq = np.sign(np.sin(2 * np.pi * fr * t)) * 0.35
        sq = np.round(sq * 6) / 6
        out[s : s + len(sq)] += sq * np.exp(-t / 0.02)
    # descending power-off zap
    t = tt(0.32)
    f = 60 + 1500 * np.exp(-t / 0.06)
    z = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(len(t), 0.12, 0.001)
    s = int(0.05 * SR)
    out[s : s + len(z)] += z * 0.9
    # crunch
    c = fft_filter(noise(0.12), lo=300, hi=3500) * env_exp(int(0.12 * SR), 0.03, 0.0005)
    out[s : s + len(c)] += c * 0.7
    return np.tanh(1.4 * out)


def shatter():
    d = 0.8
    L = np.zeros(int(d * SR))
    R = np.zeros(int(d * SR))
    for _ in range(90):
        t0 = rng.exponential(0.12)
        if t0 > d - 0.06:
            continue
        fr = rng.uniform(2200, 9500)
        tau = rng.uniform(0.006, 0.03)
        g = rng.uniform(0.15, 0.6) * np.exp(-t0 / 0.25)
        t = tt(0.08)
        gr_ = np.sin(2 * np.pi * fr * t) * np.exp(-t / tau) * g
        i = int(t0 * SR)
        gl, grr = pan_gains(rng.uniform(-0.9, 0.9))
        n = min(len(gr_), len(L) - i)
        L[i : i + n] += gr_[:n] * gl
        R[i : i + n] += gr_[:n] * grr
    bed = fft_filter(noise(d), lo=2500) * env_exp(int(d * SR), 0.12, 0.001) * 0.35
    return L + bed, R + bed


def snip():
    out = np.zeros(int(0.15 * SR))
    for k, off in enumerate([0.0, 0.035]):
        t = tt(0.05)
        x = fft_filter(noise(0.05), lo=3500, hi=9000) * np.exp(-t / 0.006)
        x += np.sin(2 * np.pi * (2300 - 400 * k) * t) * np.exp(-t / 0.012) * 0.5
        i = int(off * SR)
        out[i : i + len(x)] += x * (1.0 if k == 0 else 0.7)
    return out


def key_tap(seed):
    r = np.random.default_rng(seed)
    t = tt(0.05)
    x = fft_filter(r.standard_normal(len(t)), lo=1400, hi=5500) * np.exp(-t / 0.0045)
    x += np.sin(2 * np.pi * r.uniform(150, 230) * t) * np.exp(-t / 0.012) * 0.5
    return x * r.uniform(0.6, 1.0)


def swish(dur=0.22):
    return whoosh(dur, 900, 7000, 3000, peak=0.45)


def suck(dur=0.65):
    w = whoosh(dur, 6000, 6500, 250, peak=0.15)[::-1]
    t = tt(dur)
    f = 300 * (60 / 300) ** (t / dur)
    g = np.sin(2 * np.pi * np.cumsum(f) / SR) * (t / dur) ** 2 * 0.5
    y = w * 0.8 + g
    return y / (np.max(np.abs(y)) + 1e-9)


def thump():
    t = tt(0.5)
    f = 48 + 70 * np.exp(-t / 0.04)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(len(t), 0.16, 0.002)


def shimmer(dur=0.9):
    t = tt(dur)
    x = np.zeros(len(t))
    for m in (80, 84, 87, 91, 96):
        x += np.sin(2 * np.pi * midi(m) * t + rng.random()) * np.exp(-t / 0.35)
    x *= np.clip(t / 0.08, 0, 1)
    return x / 5


# ------------------------------------------------------------------ chords
CH = {
    "Fm9": [53, 56, 60, 63, 67],
    "Dbmaj9": [49, 56, 60, 63, 65],
    "Abmaj7": [56, 60, 63, 67],
    "Ebadd9": [51, 55, 58, 65],
    "Bbm9": [58, 61, 65, 68, 72],
    "Eb6": [51, 55, 58, 60],
    "Abmaj9": [56, 60, 63, 67, 70],
}
ROOT_NOTE = {"Fm9": 41, "Dbmaj9": 37, "Abmaj7": 44, "Ebadd9": 39, "Bbm9": 46, "Eb6": 39, "Abmaj9": 44}

# (start s, end s, chord)
PROG = [
    (3, 5, "Fm9"), (5, 7, "Dbmaj9"), (7, 9, "Abmaj7"), (9, 11, "Ebadd9"),
    (11, 13, "Fm9"), (13, 15, "Dbmaj9"), (15, 17, "Abmaj7"),
    (17, 19, "Bbm9"), (19, 21, "Dbmaj9"), (21, 23, "Ebadd9"),
    (23, 25, "Fm9"), (25, 27, "Dbmaj9"), (27, 28.5, "Eb6"),
]


def chord_at(t):
    for a, b, c in PROG:
        if a <= t < b:
            return c
    return "Fm9"


def build():
    music = Bus()   # sidechained
    drums = Bus()
    fx = Bus()
    send = Bus()    # reverb send

    # ---------------------------------------------------------------- drums
    kicks = []
    for i in range(int(DUR / BEAT)):
        t = i * BEAT
        on = (3.0 <= t < 17.0) or (20.0 <= t < 27.0)
        if on:
            kicks.append(t)
    for t in kicks:
        drums.add(kick(), t, 0.95)

    # claps on beats 2 & 4 (bars start on odd seconds)
    for i in range(int(DUR / BEAT)):
        t = i * BEAT
        beat_in_bar = int(round((t - 1.0) / BEAT)) % 4
        if beat_in_bar in (1, 3):
            if (3.0 <= t < 11.0) or (14.0 <= t < 17.0) or (23.0 <= t < 27.0):
                c = clap()
                drums.add(c, t, 0.42)
                send.add(c, t, 0.18)
    # build-up claps 21 -> 23 (8ths then 16ths)
    t = 21.0
    while t < 23.0 - 1e-6:
        step = BEAT / 2 if t < 22.0 else BEAT / 4
        g = 0.12 + 0.25 * (t - 21.0) / 2.0
        c = clap()
        drums.add(c, t, g)
        send.add(c, t, g * 0.4)
        t += step

    # hats: offbeat 8ths
    for i in range(int(DUR / (BEAT / 2))):
        t = i * BEAT / 2
        off = (i % 2) == 1
        if 0.5 <= t < 3.0:  # hook ticking, rising
            drums.add(hat(), t, 0.10 + 0.12 * (t / 3.0), pan=0.25)
        elif (3.0 <= t < 27.0) and off:
            g = 0.22 if not (17.0 <= t < 20.0) else 0.12
            drums.add(hat(open_=(i % 8 == 7)), t, g, pan=0.2)
    # 16th shaker in energetic parts
    for i in range(int(DUR / (BEAT / 4))):
        t = i * BEAT / 4
        if (14.0 <= t < 17.0) or (23.0 <= t < 27.0) or (17.0 <= t < 20.0):
            g = 0.16 if (i % 2) else 0.08
            if 17.0 <= t < 20.0:
                g *= 0.6
            drums.add(shaker(), t, g, pan=-0.35)

    # ----------------------------------------------------------------- pads
    # hook drone (dark)
    l, r = pad_chord([41, 48, 53, 56], 3.0, bright=650, attack=0.05, release=0.3)
    music.add(l, 0.0, 0.32, sig_r=r * 0.32)
    for a, b, c in PROG:
        bright = 2200
        if 11 <= a < 14:
            bright = 1300
        if 17 <= a < 21:
            bright = 1100 + (a - 17) * 250
        if a >= 23:
            bright = 2600
        l, r = pad_chord(CH[c], b - a, bright=bright, attack=0.12 if a in (3, 23) else 0.3)
        music.add(l, a, 0.85, sig_r=r * 0.85)
        send.add(l, a, 0.25)

    # final chord (blooms with the CTA click)
    tc = F(CUES["cta"]["click"])
    l, r = pad_chord(CH["Abmaj9"], DUR - tc - 0.2, bright=3200, attack=0.03, release=1.0)
    fx.add(l, tc, 1.0, sig_r=r)
    send.add(l, tc, 0.4)

    # ----------------------------------------------------------------- bass
    for i in range(int(DUR / (BEAT / 2))):
        t = i * BEAT / 2
        off = (i % 2) == 1
        active = (3.0 <= t < 17.0) or (20.0 <= t < 27.0)
        if 11.0 <= t < 14.0:
            active = active and off
        if active and off:
            m = ROOT_NOTE[chord_at(t)]
            music.add(sub_bass(m, BEAT / 2 * 0.92), t, 0.55)
    # sustained sub in breakdown + hook
    music.add(sub_bass(29 + 12, 2.9) * np.linspace(0.2, 1, int(2.9 * SR)), 0.05, 0.22)
    music.add(sub_bass(ROOT_NOTE["Bbm9"], 2.0), 17.0, 0.2)
    music.add(sub_bass(ROOT_NOTE["Dbmaj9"], 1.0), 19.0, 0.2)

    # --------------------------------------------------------------- plucks
    arp_sections = [(5.0, 11.0), (14.0, 17.0), (17.0, 21.0), (23.0, 27.0)]
    for a, b in arp_sections:
        i = 0
        t = a
        while t < b - 1e-6:
            notes = CH[chord_at(t)]
            pattern = [0, 2, 1, 3, 2, 4, 1, 3]
            m = notes[pattern[i % 8] % len(notes)] + 12
            g = 0.22 if not (17.0 <= t < 21.0) else 0.15
            p = pluck(m, 0.5, bright=1.2 if t >= 23 else 1.0)
            pan = -0.4 if i % 2 else 0.4
            music.add(p, t, g, pan=pan)
            music.add(p, t + 0.375, g * 0.3, pan=-pan)  # dotted-8th echo
            send.add(p, t, g * 0.5)
            i += 1
            t += BEAT / 2

    # ===================================================== SOUND DESIGN (cues)
    h = CUES["hook"]
    imp = impact_big()
    fx.add(imp, 0.0, 0.9)
    send.add(imp, 0.0, 0.5)
    fx.add(pop(0.9), F(h["buttonIn"]), 0.45)
    fx.add(ui_click(), F(h["click"]), 0.8)
    fx.add(delete_zap(), F(h["shatter"]), 0.75)
    sl, sr = shatter()
    fx.add(sl, F(h["shatter"]) + 0.03, 0.8, sig_r=sr * 0.8)
    send.add(sl, F(h["shatter"]), 0.3)
    fx.add(swish(), F(h["line1"]) - 0.05, 0.35, pan=-0.3)
    hm = hit_mid()
    fx.add(hm, F(h["line2"]), 0.7)
    send.add(hm, F(h["line2"]), 0.35)
    fx.add(swish(), F(h["line3"]) - 0.05, 0.3, pan=0.3)
    rs = riser(F(90 - h["riser"]))
    fx.add(rs, F(h["riser"]), 0.32)
    fx.add(reverse_swell(0.9), 3.0 - 0.9, 0.35)
    fx.add(whoosh(0.5, 300, 6000, 2000, peak=0.8), F(h["portal"]), 0.45)

    c = CUES["claude"]
    imp2 = hit_mid()
    fx.add(imp2, F(c["logoIn"]), 0.75)
    send.add(imp2, F(c["logoIn"]), 0.4)
    fx.add(whoosh(0.7, 200, 3000, 600, peak=0.3), F(c["logoIn"]) + 0.03, 0.35)
    fx.add(swish(0.3), F(c["ring"]), 0.25)
    for k, cf in enumerate(c["cards"]):
        fx.add(blip([72, 75, 79, 84][k]), F(cf), 0.32, pan=[-0.5, 0.5, -0.4, 0.4][k])
    fx.add(swish(), F(c["text1"]) - 0.04, 0.25)
    fx.add(swish(), F(c["text2"]) - 0.04, 0.2)
    # emphasis stab
    l, r = pad_chord(CH["Abmaj7"], 0.15, bright=5000, attack=0.005, release=0.6)
    fx.add(l, F(c["emphasis"]), 0.9, sig_r=r * 0.9)
    fx.add(pluck(75, 0.6, 1.6), F(c["emphasis"]), 0.35)
    send.add(l, F(c["emphasis"]), 0.4)
    fx.add(whoosh(0.55, 400, 7000, 1500, peak=0.85), F(c["zoomOut"]), 0.5)

    tl = CUES["timeline"]
    fx.add(swish(0.25), F(tl["title"]), 0.3, pan=-0.4)
    fx.add(snip(), F(tl["titleLock"]), 0.55)
    for k, cf in enumerate(tl["cuts"]):
        fx.add(snip(), F(cf), 0.7, pan=[-0.3, 0.2, -0.1, 0.3][k])
        fx.add(swish(0.2), F(cf) + 0.12, 0.18, pan=0.5)
        fx.add(ui_click(0.7), F(cf) + 0.33, 0.25)
    fx.add(whoosh(0.5, 500, 5000, 2000, peak=0.75), F(tl["barsWipe"]), 0.45)

    s = CUES["subtitles"]
    fx.add(whoosh(0.5, 200, 2500, 800, peak=0.35), F(s["mockIn"]), 0.3)
    fx.add(pop(1.0), F(s["word1"]), 0.6)
    fx.add(pop(1.25), F(s["word2"]), 0.6)
    fx.add(whoosh(0.45, 150, 3500, 3000, peak=0.9), F(s["waveWipe"]), 0.5)

    mu = CUES["music"]
    h1 = hit_mid()
    fx.add(h1, F(mu["word1"]), 0.6)
    send.add(h1, F(mu["word1"]), 0.3)
    fx.add(reverse_swell(0.5, 9000), F(mu["word2"]) - 0.5, 0.35)
    fx.add(hit_mid(), F(mu["word2"]), 0.45)
    for k, m in enumerate([72, 75, 79, 84, 87]):
        fx.add(pluck(m + 12, 0.35, 2.0), F(mu["word3"]) + k * 0.045, 0.22, pan=-0.6 + k * 0.3)
    fx.add(whoosh(0.5, 300, 5000, 1200, peak=0.6), F(mu["flipOut"]), 0.5)

    w = CUES["workflow"]
    fx.add(ui_click(), F(w["clickInput"]), 0.6)
    for i, ch in enumerate(w["prompt"]):
        tf = w["typeStart"] + i * w["framesPerChar"]
        fx.add(key_tap(100 + i), F(tf), 0.22 if ch != " " else 0.32, pan=rng.uniform(-0.15, 0.15))
    fx.add(ui_click(1.1), F(w["send"]), 0.7)
    fx.add(swish(0.3), F(w["send"]) + 0.03, 0.3)
    for k, cf in enumerate(w["clips"]):
        fx.add(blip([68, 72, 75, 80][k]), F(cf), 0.28, pan=[-0.3, 0.3, -0.2, 0.2][k])
    fx.add(pop(1.1), F(w["subs"]), 0.35)
    fx.add(blip(84), F(w["musicSync"]), 0.25)
    fx.add(riser(F(w["finalVideo"] - w["build"])), F(w["build"]), 0.18)
    fx.add(whoosh(0.7, 200, 4500, 900, peak=0.5), F(w["reveal"]), 0.5)
    fx.add(shimmer(1.0), F(w["finalVideo"]), 0.18)

    q = CUES["question"]
    fx.add(whoosh(0.32, 600, 8000, 4000, peak=0.9), F(q["slam"]), 0.55)
    imp3 = impact_big()
    fx.add(imp3 * 0.8, F(690), 0.6)
    send.add(imp3, F(690), 0.3)
    word_notes = [77, 80, 84, 82, 80, 84, 87]
    for k, wf in enumerate(q["words"]):
        fx.add(pluck(word_notes[k], 0.4, 1.4), F(wf), 0.2, pan=-0.3 + 0.1 * k)
        fx.add(ui_click(0.6), F(wf), 0.12)
    fx.add(swish(0.28), F(q["highlight"]) - 0.03, 0.35, pan=-0.2)
    fx.add(pluck(84, 0.5, 1.6), F(q["highlight"]) + 0.25, 0.18)
    fx.add(swish(0.3), F(q["exit"]), 0.3)

    ct = CUES["cta"]
    fx.add(suck(F(ct["plusLand"] - ct["morph"]) + 0.05), F(ct["morph"]), 0.5)
    fx.add(thump(), F(ct["plusLand"]), 0.6)
    fx.add(swish(0.25), F(ct["text"]), 0.25)
    fx.add(ui_click(), F(ct["click"]), 0.8)
    fx.add(pop(0.8), F(ct["click"]) + 0.02, 0.7)
    fx.add(thump(), F(ct["click"]), 0.45)
    fx.add(shimmer(1.2), F(ct["click"]) + 0.05, 0.3)
    fx.add(blip(80), F(ct["logo"]), 0.22)
    send.add(pop(0.8), F(ct["click"]), 0.4)

    # ------------------------------------------------------------ sidechain
    sc = np.ones(N)
    tk = np.arange(N) / SR
    for t in kicks:
        i0 = int(t * SR)
        n = int(0.35 * SR)
        seg = 1 - 0.55 * np.exp(-np.arange(n) / SR / 0.09)
        sc[i0 : i0 + n] = np.minimum(sc[i0 : i0 + n], seg[: len(sc[i0 : i0 + n])])
    music.L *= sc
    music.R *= sc

    # ---------------------------------------------------------------- reverb
    irl, irr = reverb_ir(2.4)
    mono_send = (send.L + send.R) * 0.5
    revL = convolve(mono_send, irl) * 0.9
    revR = convolve(mono_send, irr) * 0.9

    L = music.L * 0.8 + drums.L * 0.9 + fx.L * 1.0 + revL
    R = music.R * 0.8 + drums.R * 0.9 + fx.R * 1.0 + revR

    # gentle master: high-pass rumble, soft clip, fade-out tail
    L = fft_filter(L, lo=28)
    R = fft_filter(R, lo=28)
    pk = max(np.max(np.abs(L)), np.max(np.abs(R)))
    L, R = L / pk * 1.25, R / pk * 1.25
    L, R = np.tanh(L), np.tanh(R)
    fade = np.ones(N)
    nf = int(0.6 * SR)
    fade[-nf:] = np.linspace(1, 0, nf) ** 1.5
    fi = int(0.004 * SR)
    fade[:fi] = np.linspace(0, 1, fi)
    L *= fade
    R *= fade
    pk = max(np.max(np.abs(L)), np.max(np.abs(R)))
    L, R = L / pk * 0.89, R / pk * 0.89
    return L, R


def write_wav(path, L, R):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    data = np.stack([L, R], axis=1)
    data = np.clip(data * 32767, -32768, 32767).astype("<i2")
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(data.tobytes())


if __name__ == "__main__":
    L, R = build()
    out = os.path.join(ROOT, "public", "audio", "soundtrack_raw.wav")
    write_wav(out, L, R)
    print("wrote", out, f"{len(L) / SR:.2f}s")
