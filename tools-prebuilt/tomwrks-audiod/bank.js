'use strict';
/*
 * Aufnahme-Bank für TomWrks Sound: echte Motoraufnahmen als Schleifen je Drehzahl und Last
 *
 * Grundlage wie bei Fahrzeug-Simulatoren (granulares Loop-Crossfading): Für einige feste Drehzahlen gibt es je eine kurze,
 * nahtlose Schleife unter Last ("on") und im Schub ("off"). Gespielt werden die beiden Schleifen, zwischen denen die
 * Drehzahl liegt, jeweils um das Drehzahlverhältnis schneller oder langsamer (Tonhöhe folgt), überblendet mit gleicher
 * Leistung (cos/sin). Last blendet ebenso zwischen "on" und "off". Höchstens vier Schleifen laufen gleichzeitig.
 *
 * Es werden KEINE Aufnahmen mitgeliefert: Motoraufnahmen sind urheberrechtlich geschützt. Wer eigene Aufnahmen hat (oder
 * solche mit passender Lizenz, siehe docs/TECHNIK.md), baut daraus mit kit/tools/tomwrks_bank.py eine Bank:
 *
 *   <Bankordner>/<name>/bank.json
 *     { "name": "B58 eigene Aufnahme", "profile": "b58", "mix": 0.6,
 *       "license": "eigene Aufnahme", "source": "…",
 *       "layers": [ { "file": "on_1500.wav", "rpm": 1500, "load": "on" }, { "file": "off_1500.wav", "rpm": 1500, "load": "off" }, … ] }
 *   WAV: PCM 16 bit oder Float 32 bit, mono oder stereo (wird zu mono), beliebige Abtastrate (wird umgerechnet).
 *
 * Bankordner (der erste vorhandene zählt, alle werden durchsucht): $TOMWRKS_BANK_DIR, /var/opt/tomwrks-audiod/banks
 * (bleibt bei Updates erhalten), <Programmordner>/banks.
 *
 * "profile": für welches Klangprofil die Bank gilt; "mix": Anteil der Aufnahme (0..1), der Rest bleibt Synthese.
 * Laden geschieht einmal beim Profilwechsel außerhalb der Audio-Schleife; render() rechnet nur (keine Speicheranforderung).
 *
 * Nur Node-8-kompatible Syntax verwenden.
 */
const fs = require('fs');
const path = require('path');

const MAX_LAYERS = 24, MAX_SECONDS = 6, MIN_SECONDS = 0.05;

function bankDirs() {
  const d = [];
  if (process.env.TOMWRKS_BANK_DIR) d.push(process.env.TOMWRKS_BANK_DIR);
  d.push('/var/opt/tomwrks-audiod/banks', path.join(__dirname, 'banks'));
  return d;
}

/** WAV lesen -> { rate, data: Float32Array (mono) }; wirft bei unbekanntem Format */
function parseWav(buf) {
  if (buf.length < 44 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') throw new Error('kein WAV');
  let pos = 12, fmt = null, data = null;
  while (pos + 8 <= buf.length) {
    const id = buf.toString('ascii', pos, pos + 4), len = buf.readUInt32LE(pos + 4), body = pos + 8;
    if (id === 'fmt ') fmt = { tag: buf.readUInt16LE(body), ch: buf.readUInt16LE(body + 2), rate: buf.readUInt32LE(body + 4), bits: buf.readUInt16LE(body + 14) };
    else if (id === 'data') data = { off: body, len: Math.min(len, buf.length - body) };
    pos = body + len + (len & 1);
  }
  if (!fmt || !data) throw new Error('WAV ohne fmt/data');
  let tag = fmt.tag;
  if (tag === 0xfffe) tag = fmt.bits === 32 ? 3 : 1;   // WAVE_FORMAT_EXTENSIBLE: nach Bittiefe
  const ch = fmt.ch, bps = fmt.bits / 8;
  if (!(ch >= 1 && ch <= 8) || !((tag === 1 && fmt.bits === 16) || (tag === 3 && fmt.bits === 32))) throw new Error('nur PCM 16 bit oder Float 32 bit');
  if (!(fmt.rate >= 8000 && fmt.rate <= 192000)) throw new Error('Abtastrate ' + fmt.rate);
  const frames = Math.floor(data.len / (bps * ch)), out = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    let s = 0;
    for (let c = 0; c < ch; c++) {
      const o = data.off + (i * ch + c) * bps;
      s += tag === 1 ? buf.readInt16LE(o) / 32768 : buf.readFloatLE(o);
    }
    out[i] = s / ch;
  }
  return { rate: fmt.rate, data: out };
}

/** Biquad-Tiefpass (RBJ), zweimal angewandt = 4. Ordnung; gegen Aliasing beim Umrechnen und beim Höherspielen */
function lowpass(x, fc, sr) {
  const w = 2 * Math.PI * Math.min(fc, sr * 0.49) / sr, al = Math.sin(w) / (2 * Math.SQRT1_2), cw = Math.cos(w), a0 = 1 + al;
  const b0 = (1 - cw) / 2 / a0, b1 = (1 - cw) / a0, b2 = b0, a1 = -2 * cw / a0, a2 = (1 - al) / a0;
  for (let pass = 0; pass < 2; pass++) {
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    // einmal "vorlaufen" lassen (Schleife), damit der Anfang nicht einschwingt
    const pre = Math.min(x.length, 2048);
    for (let i = x.length - pre; i < x.length; i++) { const y = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = y; }
    for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y; }
  }
  return x;
}

/** Auf die Ausgaberate umrechnen (linear; vorher Tiefpass bei 0,36 x der kleineren Rate: Reserve fürs Höherspielen) */
function resample(x, from, to) {
  const y = lowpass(Float32Array.from(x), 0.36 * Math.min(from, to), from);
  if (from === to) return y;
  const n = Math.max(1, Math.floor(y.length * to / from)), out = new Float32Array(n), r = from / to;
  for (let i = 0; i < n; i++) {
    const p = i * r, j = Math.floor(p), f = p - j, a = y[j % y.length], b = y[(j + 1) % y.length];
    out[i] = a + (b - a) * f;
  }
  return out;
}

/** Bank aus einem Ordner laden (synchron, einmalig beim Profilwechsel). Gibt { meta, layers } oder wirft. */
function loadDir(dir, sr) {
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'bank.json'), 'utf8'));
  if (!meta || !Array.isArray(meta.layers) || !meta.layers.length) throw new Error('bank.json ohne layers');
  if (meta.layers.length > MAX_LAYERS) throw new Error('höchstens ' + MAX_LAYERS + ' Schleifen');
  const layers = meta.layers.map(function (l) {
    const file = String(l.file || '');
    if (!file || file.indexOf('..') >= 0 || path.isAbsolute(file)) throw new Error('ungültige Datei ' + file);
    const rpm = +l.rpm;
    if (!(rpm >= 300 && rpm <= 12000)) throw new Error(file + ': rpm fehlt');
    const w = parseWav(fs.readFileSync(path.join(dir, file)));
    const secs = w.data.length / w.rate;
    if (secs < MIN_SECONDS || secs > MAX_SECONDS) throw new Error(file + ': Schleife ' + secs.toFixed(2) + ' s (erlaubt ' + MIN_SECONDS + '–' + MAX_SECONDS + ' s)');
    const data = resample(w.data, w.rate, sr), g = isFinite(+l.gain) ? +l.gain : 1;
    if (g !== 1) for (let i = 0; i < data.length; i++) data[i] *= g;
    return { file: file, rpm: rpm, on: l.load !== 'off', data: data };
  });
  return { meta: meta, layers: layers };
}

/** Alle Bänke finden: [{ dir, name, profile }] (bank.json wird nur gelesen, nicht die WAVs) */
function list() {
  const out = [];
  bankDirs().forEach(function (root) {
    let names = [];
    try { names = fs.readdirSync(root); } catch (e) { return; }
    names.sort().forEach(function (n) {
      const d = path.join(root, n);
      try {
        const m = JSON.parse(fs.readFileSync(path.join(d, 'bank.json'), 'utf8'));
        if (m && m.profile) out.push({ dir: d, name: String(m.name || n), profile: String(m.profile) });
      } catch (e) { /* kein Bankordner */ }
    });
  });
  return out;
}

/**
 * Spieler. control() einmal je Steuerschritt (Drehzahl, Last 0..1, Schub), render() füllt einen Mono-Puffer.
 * Die Gewichte gleiten über den Block (kein Knacken), die Position je Schleife läuft weiter, auch wenn sie leise ist
 * (beim Zurückblenden setzt sie nicht hart neu ein).
 */
function BankPlayer(bank, sr) {
  this.sr = sr;
  this.profile = String(bank.meta.profile || '');
  this.name = String(bank.meta.name || '');
  this.mix = Math.max(0, Math.min(1, isFinite(+bank.meta.mix) ? +bank.meta.mix : 0.6));
  const all = bank.layers.slice().sort(function (a, b) { return a.rpm - b.rpm; });
  this.on = all.filter(function (l) { return l.on; });
  this.off = all.filter(function (l) { return !l.on; });
  if (!this.on.length) this.on = this.off;
  if (!this.off.length) this.off = this.on;
  this.layers = all;
  this.n = all.length;
  this.pos = new Float64Array(this.n);     // Leseposition je Schleife
  this.inc = new Float64Array(this.n);     // Schritt je Ausgabesample (Drehzahlverhältnis)
  this.w = new Float64Array(this.n);       // aktuelles Gewicht
  this.wT = new Float64Array(this.n);      // Zielgewicht
  this.idx = new Map(); all.forEach(function (l, i) { this.idx.set(l, i); }, this);
  for (let i = 0; i < this.n; i++) this.inc[i] = 1;
}
/** Zwei Nachbarschleifen um rpm mit Gewichten gleicher Leistung */
BankPlayer.prototype._bracket = function (set, rpm, g) {
  let i = 0;
  while (i < set.length - 1 && set[i + 1].rpm <= rpm) i++;
  const a = set[i], b = set[Math.min(i + 1, set.length - 1)];
  let f = 0;
  if (b !== a && rpm > a.rpm) f = Math.min(1, (rpm - a.rpm) / (b.rpm - a.rpm));
  const ia = this.idx.get(a), ib = this.idx.get(b);
  this.wT[ia] += g * Math.cos(f * Math.PI / 2);
  if (ib !== ia) this.wT[ib] += g * Math.sin(f * Math.PI / 2);
};
BankPlayer.prototype.control = function (rpm, load, over) {
  const L = over ? 0 : Math.max(0, Math.min(1, load));
  let i;
  for (i = 0; i < this.n; i++) { this.wT[i] = 0; this.inc[i] = Math.max(0.25, Math.min(4, rpm / this.layers[i].rpm)); }
  if (!(rpm > 0)) return;
  this._bracket(this.on, rpm, Math.sin(L * Math.PI / 2));
  this._bracket(this.off, rpm, Math.cos(L * Math.PI / 2));
};
BankPlayer.prototype.render = function (out, n) {
  let i, k;
  for (k = 0; k < n; k++) out[k] = 0;
  for (i = 0; i < this.n; i++) {
    const w0 = this.w[i], w1 = this.wT[i];
    if (w0 < 1e-5 && w1 < 1e-5) { this.w[i] = 0; continue; }
    const d = this.layers[i].data, len = d.length, inc = this.inc[i], dw = (w1 - w0) / n;
    let p = this.pos[i], w = w0;
    for (k = 0; k < n; k++) {
      const j = p | 0, f = p - j, a = d[j], b = d[j + 1 < len ? j + 1 : 0];
      w += dw;
      out[k] += (a + (b - a) * f) * w;
      p += inc; if (p >= len) p -= len;
    }
    this.pos[i] = p; this.w[i] = w1;
  }
};

/** Bank für ein Profil laden: BankPlayer oder null (mit Grund in err) */
function forProfile(profile, sr, log) {
  const found = list().filter(function (b) { return b.profile === profile; })[0];
  if (!found) return null;
  try {
    const p = new BankPlayer(loadDir(found.dir, sr), sr);
    if (log) log('Aufnahme-Bank "' + p.name + '" für ' + profile + ': ' + p.n + ' Schleifen, Anteil ' + Math.round(p.mix * 100) + ' %');
    return p;
  } catch (e) {
    if (log) log('Aufnahme-Bank ' + found.dir + ' nicht nutzbar: ' + e.message);
    return null;
  }
}

/**
 * Für den Dienst: Bank umrechnen und als fertige Float-Daten ablegen (läuft in einem eigenen Prozess, damit das Umrechnen
 * den Ton nicht anhält): <out>/meta.json + <out>/<i>.f32 (Float32 little-endian, Ausgaberate)
 */
function prepare(dir, sr, out) {
  const b = loadDir(dir, sr);
  try { fs.mkdirSync(out); } catch (e) { /* gibt es schon */ }
  const layers = b.layers.map(function (l, i) {
    const f = i + '.f32';
    fs.writeFileSync(path.join(out, f), Buffer.from(l.data.buffer, l.data.byteOffset, l.data.length * 4));
    return { file: f, rpm: l.rpm, load: l.on ? 'on' : 'off', frames: l.data.length };
  });
  const meta = Object.assign({}, b.meta, { layers: layers, rate: sr });
  fs.writeFileSync(path.join(out, 'meta.json'), JSON.stringify(meta));
  return meta;
}
/** Abgelegte Bank asynchron einlesen (nur Datei lesen und kopieren, kein Rechnen): cb(err, { meta, layers }) */
function loadCache(out, cb) {
  fs.readFile(path.join(out, 'meta.json'), 'utf8', function (e, txt) {
    if (e) return cb(e);
    let meta;
    try { meta = JSON.parse(txt); } catch (x) { return cb(x); }
    const layers = [];
    let i = 0;
    (function next() {
      if (i >= meta.layers.length) return cb(null, { meta: meta, layers: layers });
      const l = meta.layers[i++];
      fs.readFile(path.join(out, l.file), function (err, buf) {
        if (err) return cb(err);
        const n = Math.floor(buf.length / 4), data = new Float32Array(n);
        for (let k = 0; k < n; k++) data[k] = buf.readFloatLE(k * 4);
        if (n < 2) return cb(new Error(l.file + ' leer'));
        layers.push({ file: l.file, rpm: +l.rpm, on: l.load !== 'off', data: data });
        setImmediate(next);   // zwischen den Schleifen dem Ton Vortritt lassen
      });
    })();
  });
}

module.exports = { parseWav: parseWav, resample: resample, loadDir: loadDir, list: list, forProfile: forProfile, BankPlayer: BankPlayer, bankDirs: bankDirs, prepare: prepare, loadCache: loadCache };

if (require.main === module && process.argv[2] === '--prepare') {
  try { const m = prepare(process.argv[3], Number(process.argv[4]) || 48000, process.argv[5]); process.stdout.write(m.layers.length + ' Schleifen\n'); }
  catch (e) { process.stderr.write(String(e && e.message || e) + '\n'); process.exit(1); }
}
