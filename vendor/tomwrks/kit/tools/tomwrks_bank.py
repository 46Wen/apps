#!/usr/bin/env python3
"""
TomWrks Sound – Aufnahme-Bank bauen (am PC, reines Python 3, ohne numpy)

    python3 kit/tools/tomwrks_bank.py <Aufnahmeordner> <Zielordner> --profile b58 [--name "B58 eigene Aufnahme"]
            [--mix 0.6] [--license "eigene Aufnahme"] [--source "..."] [--rate 48000] [--seconds 1.0]

Aufnahmeordner: WAV-Dateien mit fester Drehzahl, Name  on_<U/min>.wav  (unter Last) bzw.  off_<U/min>.wav  (Schub /
ohne Last), z. B. on_1500.wav, on_3000.wav, off_1500.wav. Am besten im Innenraum aufgenommen, jeweils einige Sekunden
bei möglichst gleichbleibender Drehzahl (Prüfstand, Bremse/Berg, oder Gang + Tempomat).

Für jede Datei:
  1. mono, Gleichanteil weg
  2. ruhigstes Stück (gleichmäßigster Pegel) von --seconds Länge suchen
  3. Schleifenlänge = ganze Zahl Arbeitsspiele (2 Umdrehungen = 120/U/min s), mit Autokorrelation auf den
     Sample genau so gewählt, dass das Ende in den Anfang passt
  4. Naht: die letzten 30 ms werden mit dem Material vor dem Anfang überblendet (gleiche Leistung) -> kein Knacken
  5. Pegel auf -18 dBFS Effektivwert (alle Schleifen gleich laut; Lautheit regelt die App)
Ausgabe: Zielordner/bank.json + Zielordner/<Datei>.wav (16 bit mono). Den Zielordner auf das Head Unit nach
/var/opt/tomwrks-audiod/banks/<name>/ kopieren (siehe docs/TECHNIK.md).

WICHTIG: Nur Aufnahmen verwenden, an denen du die Rechte hast (eigene Aufnahmen oder passende Lizenz). Lizenz und Quelle
werden in bank.json festgehalten.
"""
import argparse
import json
import math
import os
import re
import struct
import sys
import wave

TARGET_RMS = 10 ** (-18 / 20)
SEAM_S = 0.03


def read_wav(path):
    with open(path, 'rb') as f:
        buf = f.read()
    if buf[:4] != b'RIFF' or buf[8:12] != b'WAVE':
        raise ValueError(path + ': kein WAV')
    pos, fmt, data = 12, None, None
    while pos + 8 <= len(buf):
        cid, ln = buf[pos:pos + 4], struct.unpack('<I', buf[pos + 4:pos + 8])[0]
        body = pos + 8
        if cid == b'fmt ':
            tag, ch, rate = struct.unpack('<HHI', buf[body:body + 8])
            bits = struct.unpack('<H', buf[body + 14:body + 16])[0]
            fmt = (tag, ch, rate, bits)
        elif cid == b'data':
            data = buf[body:body + ln]
        pos = body + ln + (ln & 1)
    if not fmt or data is None:
        raise ValueError(path + ': fmt/data fehlt')
    tag, ch, rate, bits = fmt
    if tag == 0xfffe:
        tag = 3 if bits == 32 else 1
    if tag == 1 and bits == 16:
        n = len(data) // 2
        v = struct.unpack('<%dh' % n, data[:n * 2])
        sc = 1 / 32768
    elif tag == 1 and bits == 24:
        n = len(data) // 3
        v = [int.from_bytes(data[i * 3:i * 3 + 3], 'little', signed=True) for i in range(n)]
        sc = 1 / 8388608
    elif tag == 3 and bits == 32:
        n = len(data) // 4
        v = struct.unpack('<%df' % n, data[:n * 4])
        sc = 1
    else:
        raise ValueError(path + ': nur PCM 16/24 bit oder Float 32 bit')
    frames = len(v) // ch
    mono = [sum(v[i * ch:(i + 1) * ch]) * sc / ch for i in range(frames)]
    return rate, mono


def write_wav(path, rate, x):
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(struct.pack('<%dh' % len(x), *[max(-32767, min(32767, int(round(s * 32767)))) for s in x]))


def resample(x, src, dst):
    if src == dst:
        return list(x)
    # Tiefpass (zwei Biquads) bei 0,45 x der kleineren Rate, dann linear
    fc = 0.45 * min(src, dst)
    w0 = 2 * math.pi * fc / src
    al = math.sin(w0) / (2 * math.sqrt(0.5))
    cw = math.cos(w0)
    a0 = 1 + al
    b0, b1, b2 = (1 - cw) / 2 / a0, (1 - cw) / a0, (1 - cw) / 2 / a0
    a1, a2 = -2 * cw / a0, (1 - al) / a0
    y = list(x)
    for _ in range(2):
        x1 = x2 = y1 = y2 = 0.0
        for i, v in enumerate(y):
            o = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
            x2, x1, y2, y1 = x1, v, y1, o
            y[i] = o
    r = src / dst
    n = int(len(y) / r)
    out = []
    for i in range(n):
        p = i * r
        j = int(p)
        f = p - j
        a = y[j]
        b = y[j + 1] if j + 1 < len(y) else a
        out.append(a + (b - a) * f)
    return out


def steadiest(x, rate, length):
    """Start des Abschnitts mit dem gleichmäßigsten Pegel (Effektivwert in 50-ms-Stücken streut am wenigsten)"""
    hop = max(1, int(rate * 0.05))
    blocks = [math.sqrt(sum(v * v for v in x[i:i + hop]) / hop) for i in range(0, len(x) - hop, hop)]
    nb = max(1, length // hop)
    best, start = None, 0
    for b in range(0, max(1, len(blocks) - nb)):
        seg = blocks[b:b + nb]
        m = sum(seg) / len(seg)
        if m <= 1e-6:
            continue
        var = sum((s - m) ** 2 for s in seg) / len(seg) / (m * m)
        if best is None or var < best:
            best, start = var, b * hop
    return start


def corr(x, a, b, n):
    s = ab = aa = bb = 0.0
    for i in range(n):
        u, v = x[a + i], x[b + i]
        ab += u * v
        aa += u * u
        bb += v * v
    return ab / math.sqrt(aa * bb + 1e-12)


def make_loop(x, rate, rpm, seconds):
    cyc = 120.0 / rpm * rate                     # Arbeitsspiel in Samples
    k = max(1, int(round(seconds * rate / cyc)))
    want = int(round(k * cyc))
    seam = int(SEAM_S * rate)
    need = want + int(want * 0.03) + seam * 2 + 8
    if len(x) < need + seam:
        raise ValueError('Aufnahme zu kurz (%.2f s, gebraucht %.2f s)' % (len(x) / rate, (need + seam) / rate))
    start = max(seam, steadiest(x, rate, need))
    start = min(start, len(x) - need)
    win = min(int(0.08 * rate), want // 2)
    # Länge um +-2 % suchen: grob in 4er-Schritten, dann fein
    lo, hi = int(want * 0.98), int(want * 1.02)
    best_l, best_c = want, -2
    for L in range(lo, hi + 1, 4):
        c = corr(x, start, start + L, win)
        if c > best_c:
            best_c, best_l = c, L
    for L in range(best_l - 4, best_l + 5):
        c = corr(x, start, start + L, win)
        if c > best_c:
            best_c, best_l = c, L
    L = best_l
    loop = x[start:start + L]
    # Naht: Ende gleitend in das Material vor dem Anfang überführen -> Ende schließt nahtlos an loop[0] an
    for i in range(seam):
        t = (i + 0.5) / seam
        wa, wb = math.cos(t * math.pi / 2), math.sin(t * math.pi / 2)
        loop[L - seam + i] = loop[L - seam + i] * wa + x[start - seam + i] * wb
    m = sum(loop) / L
    loop = [v - m for v in loop]
    rms = math.sqrt(sum(v * v for v in loop) / L) or 1e-9
    g = TARGET_RMS / rms
    peak = max(abs(v) for v in loop) * g
    if peak > 0.98:
        g *= 0.98 / peak
    return [v * g for v in loop], best_c, L / rate


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('src')
    ap.add_argument('dst')
    ap.add_argument('--profile', required=True)
    ap.add_argument('--name')
    ap.add_argument('--mix', type=float, default=0.6)
    ap.add_argument('--license', default='eigene Aufnahme')
    ap.add_argument('--source', default='')
    ap.add_argument('--rate', type=int, default=48000)
    ap.add_argument('--seconds', type=float, default=1.0)
    a = ap.parse_args(argv)
    files = sorted(f for f in os.listdir(a.src) if re.match(r'^(on|off)_(\d+)\.wav$', f, re.I))
    if not files:
        sys.exit('keine Dateien on_<U/min>.wav / off_<U/min>.wav in ' + a.src)
    os.makedirs(a.dst, exist_ok=True)
    layers = []
    for f in files:
        m = re.match(r'^(on|off)_(\d+)\.wav$', f, re.I)
        load, rpm = m.group(1).lower(), int(m.group(2))
        rate, x = read_wav(os.path.join(a.src, f))
        x = resample(x, rate, a.rate)
        loop, c, secs = make_loop(x, a.rate, rpm, a.seconds)
        out = '%s_%d.wav' % (load, rpm)
        write_wav(os.path.join(a.dst, out), a.rate, loop)
        layers.append({'file': out, 'rpm': rpm, 'load': load})
        print('%-14s %5d U/min %-3s  Schleife %.3f s  Naht-Korrelation %.2f%s' % (f, rpm, load, secs, c, '' if c > 0.6 else '  (unruhig: Drehzahl schwankte?)'))
    meta = {'name': a.name or os.path.basename(os.path.normpath(a.dst)), 'profile': a.profile, 'mix': max(0.0, min(1.0, a.mix)),
            'license': a.license, 'source': a.source, 'rate': a.rate, 'layers': layers}
    with open(os.path.join(a.dst, 'bank.json'), 'w', encoding='utf-8') as fh:
        json.dump(meta, fh, ensure_ascii=False, indent=2)
    print('bank.json mit %d Schleifen geschrieben: %s' % (len(layers), a.dst))


if __name__ == '__main__':
    main()
