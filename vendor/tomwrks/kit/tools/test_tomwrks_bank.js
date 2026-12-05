'use strict';
/**
 * Tests der Aufnahme-Bank (tools/tomwrks-audiod/bank.js) und des Schleifen-Werkzeugs (kit/tools/tomwrks_bank.py).
 * Statt echter Aufnahmen (urheberrechtlich geschützt, nicht im Repo) dienen Synthese-Aufnahmen bei fester Drehzahl.
 *
 *   node kit/tools/test_tomwrks_bank.js
 */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const Synth = require(path.join(ROOT, 'tools/tomwrks-audiod/synth.js'));
const Bank = require(path.join(ROOT, 'tools/tomwrks-audiod/bank.js'));

const tests = [];
function test(name, fn) { tests.push({ name, fn }); }

function wav16(file, rate, x) {
  const b = Buffer.alloc(44 + x.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVE', 8);
  b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(x.length * 2, 40);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(x[i] * 32767))), 44 + i * 2);
  fs.writeFileSync(file, b);
}
/** "Aufnahme": Synthese (Profil b58) bei fester virtueller Drehzahl */
function record(rpm, load, secs, rate) {
  const s = new Synth(rate);
  s.configure({ profile: 'b58', volume: 0.6, startSound: false, carIdle: 780, carRedline: 6500, turboPct: 0, backfirePct: 0 });
  s._setProfile('b58'); s.pending = null; s._reset();
  const blk = 480, f = new Float32Array(blk * 2), n = Math.round(secs * rate), out = new Float32Array(n);
  const p = { rpm, load, speed: 60, overrun: load === 0 };
  for (let i = 0; i < rate / blk; i++) { s.setParams(p); s.render(f, blk); }
  for (let pos = 0; pos + blk <= n; pos += blk) { s.setParams(p); s.render(f, blk); for (let i = 0; i < blk; i++) out[pos + i] = f[i * 2]; }
  return out;
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tomwrks-bank-'));
const src = path.join(tmp, 'src'), dst = path.join(tmp, 'banks', 'b58test');
fs.mkdirSync(src); fs.mkdirSync(path.join(tmp, 'banks'));
const RPMS = [1500, 3000, 4500];
let built = false;
function build() {
  if (built) return;
  RPMS.forEach((r) => { wav16(path.join(src, 'on_' + r + '.wav'), 44100, record(r, 1, 2.5, 44100)); wav16(path.join(src, 'off_' + r + '.wav'), 44100, record(r, 0, 2.5, 44100)); });
  const py = process.platform === 'win32' ? 'python' : 'python3';
  const r = cp.spawnSync(py, [path.join(__dirname, 'tomwrks_bank.py'), src, dst, '--profile', 'b58', '--name', 'Test', '--rate', '24000', '--seconds', '0.5', '--license', 'Test (Synthese)'], { encoding: 'utf8' });
  assert.strictEqual(r.status, 0, 'tomwrks_bank.py: ' + r.stderr + r.stdout);
  built = true;
}

test('Werkzeug baut bank.json und Schleifen aus ganzen Arbeitsspielen', () => {
  build();
  const meta = JSON.parse(fs.readFileSync(path.join(dst, 'bank.json'), 'utf8'));
  assert.strictEqual(meta.profile, 'b58'); assert.strictEqual(meta.layers.length, 6); assert.strictEqual(meta.license, 'Test (Synthese)');
  const b = Bank.loadDir(dst, 24000);
  b.layers.forEach((l) => {
    const cyc = 120 / l.rpm * 24000, k = l.data.length / cyc;
    assert.ok(Math.abs(k - Math.round(k)) < 0.05, l.file + ': ' + k.toFixed(3) + ' Arbeitsspiele');
    // Naht: Sprung vom Ende zum Anfang nicht größer als typische Nachbar-Differenzen
    let d = 0; for (let i = 1; i < l.data.length; i++) d = Math.max(d, Math.abs(l.data[i] - l.data[i - 1]));
    const seam = Math.abs(l.data[0] - l.data[l.data.length - 1]);
    assert.ok(seam <= d * 1.05, l.file + ': Naht ' + seam.toFixed(4) + ' vs max. Schritt ' + d.toFixed(4));
    let ss = 0; for (const v of l.data) ss += v * v;
    const db = 10 * Math.log10(ss / l.data.length);
    assert.ok(Math.abs(db + 18) < 1.5, l.file + ': Pegel ' + db.toFixed(1) + ' dBFS');
  });
});

test('Spieler: Drehzahlrampe und Lastwechsel ohne Knackser, ohne NaN', () => {
  build();
  const p = new Bank.BankPlayer(Bank.loadDir(dst, 24000), 24000);
  const SR = 24000, n = SR * 6, out = new Float32Array(n), blk = 32, buf = new Float32Array(blk);
  for (let pos = 0; pos < n; pos += blk) {
    const t = pos / SR, rpm = 1200 + 3600 * Math.min(1, t / 4), load = t < 4 ? 1 : 0;
    p.control(rpm, load, t >= 4); p.render(buf, blk);
    for (let i = 0; i < blk; i++) out[pos + i] = buf[i];
  }
  assert.ok(out.every((v) => v === v && Math.abs(v) < 2), 'Werte endlich und begrenzt');
  const hp = new Synth.Biquad().set('hp', 2000, 0.7, SR);
  const y = out.map((v) => hp.run(v));
  let worst = 0;
  for (let a = SR * 0.2; a + 1200 <= n; a += 1200) {
    let pk = 0, ss = 0; for (let i = a; i < a + 1200; i++) { ss += y[i] * y[i]; pk = Math.max(pk, Math.abs(y[i])); }
    const r = Math.sqrt(ss / 1200); if (r > 1e-5) worst = Math.max(worst, pk / r);
  }
  assert.ok(worst < 8, 'Spitzenfaktor im Hochpass ' + worst.toFixed(1));
  // gleiche Leistung beim Überblenden: Pegel in der Mitte zwischen zwei Schleifen fällt nicht ein
  const rms = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += out[i] * out[i]; return Math.sqrt(s / (b - a)); };
  const atLayer = rms(Math.round(SR * 0.4), Math.round(SR * 0.7)), between = rms(Math.round(SR * 1.0), Math.round(SR * 1.3));
  assert.ok(between > atLayer * 0.6, 'Überblendung ohne Loch: ' + between.toFixed(3) + ' vs ' + atLayer.toFixed(3));
});

test('Synthese mit Bank: Aufnahme gemischt, Ausgang bleibt unter der Decke', () => {
  build();
  const run = (withBank) => {
    const s = new Synth(24000); s.configure({ profile: 'b58', volume: 1, startSound: false, turboPct: 0, backfirePct: 0 }); s._setProfile('b58'); s.pending = null; s._reset();
    if (withBank) s.setBank(new Bank.BankPlayer(Bank.loadDir(dst, 24000), 24000));
    const f = new Float32Array(480), out = []; let pk = 0;
    for (let k = 0; k < 300; k++) { s.setParams({ rpm: 1500 + k * 10, load: 1, speed: 60 }); pk = Math.max(pk, s.render(f, 240)); if (k > 100) for (let i = 0; i < 480; i += 2) out.push(f[i]); }
    return { out, pk, s };
  };
  const a = run(false), b = run(true);
  assert.ok(b.out.every((v) => v === v), 'kein NaN');
  assert.ok(b.pk <= 0.985, 'Spitze ' + b.pk);
  let diff = 0, tot = 0; for (let i = 0; i < a.out.length; i++) { diff += (a.out[i] - b.out[i]) ** 2; tot += a.out[i] ** 2; }
  assert.ok(diff / tot > 0.05, 'Bank hörbar beteiligt (' + (diff / tot).toFixed(3) + ')');
  // Bank für ein anderes Profil wird nicht gespielt
  const s = new Synth(24000); s.configure({ profile: 'v8', volume: 1 }); s._setProfile('v8');
  s.setBank(new Bank.BankPlayer(Bank.loadDir(dst, 24000), 24000));
  const f = new Float32Array(480); for (let k = 0; k < 50; k++) { s.setParams({ rpm: 2000, load: 1, speed: 60 }); s.render(f, 240); }
  assert.strictEqual(s.bLev, 0);
});

test('Bank-Suche und Schutz gegen kaputte Bänke', () => {
  build();
  process.env.TOMWRKS_BANK_DIR = path.join(tmp, 'banks');
  const l = Bank.list().filter((b) => b.profile === 'b58');
  assert.ok(l.length >= 1 && l[0].name === 'Test');
  const logs = [];
  assert.ok(Bank.forProfile('b58', 24000, (m) => logs.push(m)), 'lädt');
  assert.strictEqual(Bank.forProfile('v12', 24000), null);
  // Datei außerhalb des Ordners, fehlende Drehzahl, kein WAV
  const bad = path.join(tmp, 'banks', 'bad'); fs.mkdirSync(bad);
  fs.writeFileSync(path.join(bad, 'bank.json'), JSON.stringify({ profile: 'v8', layers: [{ file: '../src/on_1500.wav', rpm: 1500 }] }));
  assert.throws(() => Bank.loadDir(bad, 24000), /ungültige Datei/);
  assert.strictEqual(Bank.forProfile('v8', 24000, (m) => logs.push(m)), null);
  assert.ok(logs.some((m) => /nicht nutzbar/.test(m)));
  assert.throws(() => Bank.parseWav(Buffer.from('nichts')), /kein WAV/);
  delete process.env.TOMWRKS_BANK_DIR;
});

let failed = 0;
for (const t of tests) {
  try { t.fn(); console.log('ok   ' + t.name); } catch (e) { failed++; console.log('FAIL ' + t.name + '\n     ' + (e && e.stack || e)); }
}
try { fs.rmSync ? fs.rmSync(tmp, { recursive: true, force: true }) : cp.spawnSync('rm', ['-rf', tmp]); } catch (e) { /* egal */ }
if (failed) { console.log(failed + ' Test(s) fehlgeschlagen'); process.exit(1); }
console.log('Alle Bank-Tests bestanden');
