'use strict';
/**
 * Tests für TomWrks Sound 0.6: Audiomanager-Tonweg (car_route.js) gegen einen nachgebauten Audiomanager
 * und die SmartX-Ausgabe des Dienstes (engine.js: Kanal auflösen, Format, Umrechnung).
 *
 *   node kit/tools/test_tomwrks_route.js
 */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const CarRoute = require(path.join(ROOT, 'apps/tomwrks_sound/car_route.js'));
const E = require(path.join(ROOT, 'tools/tomwrks-audiod/engine.js'));
const Clock = require(path.join(ROOT, 'apps/tomwrks_sound/clock.js'));
/** Uhr von App und Dienst stellen (null = nichts ändern); gibt die vorherige zurück. */
function setClock(fn) { const old = Clock.now; if (fn) { Clock.now = fn; E.clock.now = fn; } return old; }

// ---- nachgebauter Audiomanager ------------------------------------------------
function fakeAm(opts) {
  opts = opts || {};
  const am = { conns: opts.conns || [], nextId: 50, calls: [], avail: {}, vol: 20, state: opts.state };
  const signals = {
    proxy: async (iface, inst) => {
      assert.strictEqual(inst, '1');
      if (opts.noProxy) throw new Error('no SOME/IP config');
      return { iface };
    },
    call: async (p, method, params) => {
      am.calls.push(method + ' ' + JSON.stringify(params));
      if (method === 'getListMainConnections') return { listConnections: am.conns.map((c) => Object.assign({}, c)) };
      if (method === 'getListMainSources') return { listMainSources: opts.sources || [{ sourceID: 287, name: 'CarLifeMedia' }, { sourceID: 1048, name: 'OAPGenericOverlay' }] };
      if (method === 'getListMainSinks') return { listMainSinks: [{ sinkID: 1024, name: 'MediaSink_Front' }, { sinkID: 1, name: 'MainSink', volume: am.vol }] };
      if (method === 'hookSourceAvailablityStatusChange') { am.avail[params.sourceID] = params.availability.availability; return {}; }
      if (method === 'connect') {
        if (opts.refuse) return { amError: 'E_NOT_POSSIBLE', mainConnectionID: null };
        const id = am.nextId++;
        am.conns.push({ mainConnectionID: id, sourceID: params.sourceID, sinkID: params.sinkID, connectionState: am.state != null ? am.state : 2 });
        if (opts.volJump) am.vol += opts.volJump;     // das Auto hebt die Lautstärke für die "Durchsage" an
        return { amError: 'E_OK', mainConnectionID: id };
      }
      if (method === 'disconnect') { am.conns = am.conns.filter((c) => c.mainConnectionID !== params.mainConnectionID); if (opts.volJump) am.vol -= opts.volJump; return { amError: 'E_OK' }; }
      throw new Error('unbekannt ' + method);
    }
  };
  return { am, signals };
}
const quiet = { info() {}, warn() {} };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tomwrks-route-'));

const tests = [];
const test = (name, fn) => tests.push([name, fn]);

test('Overlay-Mix verbindet 1048 -> 1024 ohne Verfügbarkeitsmeldung und trennt wieder', async () => {
  const { am, signals } = fakeAm();
  const r = new CarRoute(signals, quiet, tmp);
  r.want('overlay', true);
  await r._step();
  assert.strictEqual(r.state, 'verbunden');
  assert.deepStrictEqual(am.conns.map((c) => [c.sourceID, c.sinkID]), [[1048, 1024]]);
  assert.strictEqual(am.avail[1048], undefined);
  assert.ok(fs.existsSync(path.join(tmp, 'tomwrks_route.json')));
  r.want('overlay', false);
  await r._step();
  assert.strictEqual(am.conns.length, 0);
  assert.strictEqual(r.state, 'aus');
  assert.ok(!fs.existsSync(path.join(tmp, 'tomwrks_route.json')));
});

test('bestehende passende Verbindung wird übernommen, verschwundene neu aufgebaut', async () => {
  const { am, signals } = fakeAm({ conns: [{ mainConnectionID: 9, sourceID: 1048, sinkID: 1024, connectionState: 2 }] });
  const r = new CarRoute(signals, quiet, null);
  r.want('overlay', true); await r._step();
  assert.strictEqual(r.conn.id, 9);
  assert.ok(!am.calls.some((c) => c.indexOf('connect {') === 0));
  am.conns = [];          // z. B. vom System getrennt
  r.lastVerify = 0; await r._step();
  assert.strictEqual(r.conn, null);
  await r._step();
  assert.strictEqual(r.state, 'verbunden');
  assert.strictEqual(am.conns.length, 1);
});

test('Ablehnung und fehlendes SOME/IP werden als Fehler angezeigt, ohne zu werfen', async () => {
  const a = fakeAm({ refuse: true });
  const r = new CarRoute(a.signals, quiet, null);
  r.want('overlay', true); await r._step();
  assert.strictEqual(r.state, 'Fehler');
  assert.ok(/E_NOT_POSSIBLE/.test(r.short()), r.short());
  const b = fakeAm({ noProxy: true });
  const r2 = new CarRoute(b.signals, quiet, null);
  r2.want('overlay', true); await r2._step();
  assert.ok(/nicht erreichbar/.test(r2.short()), r2.short());
  const r3 = new CarRoute(null, quiet, null);
  r3.want('overlay', true); await r3._step();
  assert.strictEqual(r3.state, 'Fehler');
});

test('Experimenteller Active-Sound-Kanal: Quelle nach Namen, fehlt sie, nur Fehler (keine anderen Versuche)', async () => {
  const a = fakeAm();      // Liste ohne ActiveSoundMedia
  const r = new CarRoute(a.signals, quiet, null);
  r.want('activeSound', true); await r._step();
  assert.strictEqual(r.state, 'Fehler');
  assert.strictEqual(r.status(), 'nicht-verfuegbar');
  assert.ok(!r.ok(), 'nie grün ohne Quelle');
  assert.ok(/ActiveSoundMedia gibt es in diesem Auto nicht/.test(r.short()), r.short());
  assert.ok(!a.am.calls.some((c) => /^connect /.test(c)), 'kein connect ohne Quelle');
  const b = fakeAm({ sources: [{ sourceID: 1048, name: 'OAPGenericOverlay' }, { sourceID: 1051, name: 'ActiveSoundMedia' }] });
  const r2 = new CarRoute(b.signals, quiet, null);
  r2.want('activeSound', true); await r2._step();
  assert.strictEqual(r2.state, 'verbunden');
  assert.deepStrictEqual(b.am.conns.map((c) => [c.sourceID, c.sinkID]), [[1051, 1024]]);
  assert.strictEqual(CarRoute.route('activeSound').device, 'smartx:ActiveSoundMedia_CF_48_STEREO');
  assert.ok(r2.needsAm());
  r2.want('activeSound', false); await r2._step();
  assert.strictEqual(b.am.conns.length, 0);
});

test('Dienst: Resonanz-Suche (Sinus 40 -> 400 Hz, -18 dBFS), Anheben in der Synthese statt im Player', () => {
  const e = new E.Engine({ log() {}, onStatus() {} });
  const levels = [], out = [];
  e.out = { child: {}, blocked: false, fmt: { rate: 24000, ch: 1 }, step: E.Output.prototype.step, opts: { device: 'x' }, played: null,
    write(b) { out.push(Buffer.from(b)); return true; }, level(d) { levels.push(d); }, start() { return true; }, stop() {} };
  e.configure({ outDb: 6, enabled: true });
  e.sweep(true); e.t0 = E.clock.now(); e.written = 0;
  const t0 = Date.now(); while (Date.now() - t0 < 250) e._tick();
  assert.ok(levels.every((d) => d <= 0), 'Player hebt nie an: ' + levels.join());
  assert.strictEqual(e.synth.cfg.preDb, 6, 'Anheben vor dem Begrenzer der Synthese');
  const st = e.status();
  assert.ok(st.sweepHz >= 40 && st.sweepHz < 60, 'Frequenz am Anfang ' + st.sweepHz);
  assert.strictEqual(st.outCh, 1);
  const all = Buffer.concat(out), x = new Int16Array(all.buffer, all.byteOffset, all.length / 2);
  let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v));
  assert.ok(Math.abs(20 * Math.log10(pk / 32767) + 18) < 0.5, 'Pegel ' + (20 * Math.log10(pk / 32767)).toFixed(1) + ' dBFS');
  e.sweep(false); assert.strictEqual(e.status().sweepHz, 0);
  e.configure({ outDb: -10 }); e._tick();
  assert.strictEqual(levels[levels.length - 1], -10, 'Absenken macht der Player');
  e.stop();
});

test('Dienst: Mono-Kanal -> Mittenschutz, Stereo-Kanal -> Effekte seitlich', () => {
  const e = new E.Engine({ log() {}, onStatus() {} });
  e.setDevice('smartx:Media_Overlay_Converter_Source_CF_24_MONO');
  assert.strictEqual(e.synth.cfg.center, true); assert.strictEqual(e.synth.cfg.stereo, false);
  e.setDevice('mix:CarPlayMain_CF_48_STEREO');
  assert.strictEqual(e.synth.cfg.center, false); assert.strictEqual(e.synth.cfg.stereo, true);
  e.setDevice('smartx:ActiveSoundMedia_CF_48_STEREO');
  assert.strictEqual(e.synth.cfg.center, false); assert.strictEqual(e.synth.cfg.stereo, true);
  e.stop();
});

test('Begrenzer: nie über der Decke, kein Abschneiden, auch bei Extrem-Einstellungen und Knallern', () => {
  for (const id of ['b58x', 'xtreme', 'v8x', 'turbo4', 'custom']) {
    for (const loudDb of [0, 9, 18]) {
      const s = new Synth(24000);
      s.configure({ profile: id, volume: 1, loudDb, bassDb: 14, subDb: 8, protect: 0, preDb: 15, backfirePct: 1, turboPct: 1 });
      s._setProfile(id); s.pending = null; s._reset();
      const f = new Float32Array(480); let pk = 0;
      for (let k = 0; k < 400; k++) {
        const t = k / 100, p = t < 2.5 ? { rpm: 1500 + 1200 * t, load: 1, speed: 80 } : { rpm: 4500 - 800 * (t - 2.5), load: 0, overrun: true, speed: 80 };
        s.setParams(p); pk = Math.max(pk, s.render(f, 240));
      }
      const st = s.stats();
      assert.ok(pk <= 0.985, id + '/' + loudDb + ': Spitze ' + pk);
      assert.strictEqual(st.clips, 0, id + '/' + loudDb + ': Notbremse griff ' + st.clips + 'x');
      if (loudDb < 18) assert.ok(pk <= 0.9, id + '/' + loudDb + ': Decke -1 dBFS, Spitze ' + pk.toFixed(3));
    }
  }
});

test('Kerbfilter (Klapperfrequenz): senkt genau dort ab, Rest bleibt', () => {
  const tone = (notchHz, f) => { const s = new Synth(24000); s.configure({ profile: 'b58', volume: 0.6, notchHz, protect: 0 }); s._setProfile('b58');
    // Sinus direkt durch den Ausgangsteil: Filter vergleichen
    const b = s.fNotch; b.reset(); let e = 0; for (let i = 0; i < 24000; i++) { const y = notchHz ? b.run(Math.sin(2 * Math.PI * f * i / 24000)) : Math.sin(2 * Math.PI * f * i / 24000); if (i > 4800) e += y * y; } return 10 * Math.log10(e / 19200 * 2); };
  assert.ok(tone(125, 125) < -8, 'bei 125 Hz: ' + tone(125, 125).toFixed(1) + ' dB');
  assert.ok(tone(125, 400) > -1, 'bei 400 Hz: ' + tone(125, 400).toFixed(1) + ' dB');
  const s = new Synth(24000); s.configure({ notchHz: 20 }); assert.strictEqual(s.cfg.notchHz, 0, 'unter 40 Hz: aus');
});

test('B58: Ordnungen eines Reihensechsers (3. führt, 1,5/4,5/6 unter Last hörbar), Last macht lauter', () => {
  const ord = (rpm, load) => {
    const s = new Synth(24000); s.configure({ profile: 'b58', volume: 0.8, startSound: false, carIdle: 700, carRedline: 6500 });
    const f = new Float32Array(480), x = [];
    for (let k = 0; k < 350; k++) { s.setParams({ rpm, load, speed: 60 }); s.render(f, 240); if (k >= 150) for (let i = 0; i < 480; i += 2) x.push(f[i]); }
    const f1 = s._virtualRpm(rpm) / 60, g = (fr) => { const w = 2 * Math.PI * fr / 24000, c = 2 * Math.cos(w); let s1 = 0, s2 = 0; for (let i = 0; i < x.length; i++) { const wn = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (x.length - 1)); const v = x[i] * wn + c * s1 - s2; s2 = s1; s1 = v; } return Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2)); };
    const a = {}; [1.5, 3, 4.5, 6].forEach((o) => { a[o] = g(o * f1); });
    let e = 0; for (const v of x) e += v * v;
    return { a, rms: Math.sqrt(e / x.length) };
  };
  const full = ord(3000, 1), part = ord(3000, 0.05);
  const db = (o) => 20 * Math.log10(full.a[o] / full.a[3]);
  assert.ok(full.a[3] >= Math.max(full.a[1.5], full.a[4.5], full.a[6]), '3. Ordnung führt');
  [1.5, 4.5, 6].forEach((o) => assert.ok(db(o) > -18, 'Ordnung ' + o + ': ' + db(o).toFixed(1) + ' dB'));
  assert.ok(full.rms > part.rms * 2, 'Vollgas deutlich lauter als ohne Last: ' + full.rms.toFixed(3) + ' vs ' + part.rms.toFixed(3));
});

test('Wege ohne Audiomanager machen keine Aufrufe', async () => {
  const { am, signals } = fakeAm();
  const r = new CarRoute(signals, quiet, null);
  r.want('mixAndroid', true); await r._step();
  r.want('mixCarplay', true); await r._step();
  assert.strictEqual(am.calls.length, 0);
  assert.ok(/Media \(CarPlay-Musik\)|Media wartet/.test(r.short()), r.short());
});

test('liegengebliebene eigene Verbindung desselben Boots wird beim Start getrennt', async () => {
  const boot = (() => { try { return fs.readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim(); } catch (e) { return null; } })();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tomwrks-route2-'));
  fs.writeFileSync(path.join(dir, 'tomwrks_route.json'), JSON.stringify({ mainConnectionID: 33, bootId: boot }));
  const { am, signals } = fakeAm({ conns: [{ mainConnectionID: 33, sourceID: 287, sinkID: 1024, connectionState: 2 }] });
  const r = new CarRoute(signals, quiet, dir);
  r.want('overlay', true); await r._step();
  if (boot) assert.ok(!am.conns.some((c) => c.mainConnectionID === 33));
  else assert.ok(am.conns.some((c) => c.mainConnectionID === 33)); // ohne Boot-ID (Windows) nichts anfassen
});

test('Diagnose listet Verbindungen, Quellen und Senken', async () => {
  const { signals } = fakeAm();
  const r = new CarRoute(signals, quiet, null);
  r.want('overlay', true); await r._step();
  const lines = (await r.diagLines()).join('\n');
  assert.ok(/1048->1024 CONNECTED/.test(lines), lines);
  assert.ok(/287 CarLifeMedia/.test(lines) && /1024 MediaSink_Front/.test(lines), lines);
});

test('SmartX: Kanal auflösen, Format aus dem Namen, kein Rückfall auf andere Geräte', () => {
  assert.strictEqual(E.resolveSmartx('smartx:Media_Overlay_Converter_Source_CF_24_MONO', ['Media_Overlay_Converter_Source_CF_24_MONO']),
    'plug:smartx:Media_Overlay_Converter_Source_CF_24_MONO');
  assert.strictEqual(E.resolveSmartx('smartx:Media_Overlay_Converter_Source_CF_24_MONO', ['Media_Overlay_Converter_Source_CF_48_STEREO']),
    'plug:smartx:Media_Overlay_Converter_Source_CF_48_STEREO');
  assert.strictEqual(E.resolveSmartx('smartx:CarLifeNavigation', []), 'plug:smartx:CarLifeNavigation_CF_48_STEREO');
  assert.strictEqual(E.resolveSmartx('plughw:0,0', []), 'plughw:0,0');
  assert.deepStrictEqual(E.formatOf('plug:smartx:Media_Overlay_Converter_Source_CF_24_MONO'), { rate: 24000, ch: 1 });
  assert.deepStrictEqual(E.formatOf('plug:smartx:CarLifeMedia_CF_48_STEREO'), { rate: 48000, ch: 2 });
  process.env.TOMWRKS_PYTHON = process.execPath; // irgendein vorhandenes Programm als "Python"
  const c = E.playerFor('plug:smartx:CarLifeMedia_CF_48_STEREO');
  assert.deepStrictEqual(c.argv.slice(1), ['play', 'plug:smartx:CarLifeMedia_CF_48_STEREO', '48000', '40000', '2']);
  assert.deepStrictEqual(E.playerFor('plug:smartx:Media_Overlay_Converter_Source_CF_24_MONO').argv.slice(3), ['24000', '40000', '1']);
  assert.deepStrictEqual(E.playerFor('mix:CarPlayMain_CF_48_STEREO').argv.slice(1), ['mix', 'CarPlayMain_CF_48_STEREO', '24000']);
  assert.ok(E.playerFor('default') === null && E.playerFor(undefined) === null, 'nur die Tonkanäle des Autos');
});

test('Ausgabeformat: Stereo, Mono gemittelt, Grundpegel, nichts läuft über', () => {
  const x = new Float32Array([0.5, -0.25, 2, 2, -2, -2, NaN, 0]);
  const st = E.toPcm(x, 4, 2), mo = E.toPcm(x, 4, 1);
  assert.deepStrictEqual([st.length, mo.length], [16, 8]);
  assert.deepStrictEqual([0, 1, 2, 4].map((i) => st.readInt16LE(i * 2)), [16383, -8191, 32767, -32767]);
  assert.deepStrictEqual([0, 2, 4, 6].map((i) => mo.readInt16LE(i)), [4095, 32767, -32767, 0]);
  assert.strictEqual(E.toPcm(x, 1, 2, 0.5).readInt16LE(0), 8191);
});

// ---- Synthese (synth.js v2) ----------------------------------------------------
const Synth = require(path.join(ROOT, 'tools/tomwrks-audiod/synth.js'));
const Profiles = require(path.join(ROOT, 'tools/tomwrks-audiod/profiles.js'));
function drive(id, sr, secs, fn, cfgExtra) {
  const s = new Synth(sr);
  // Fehlzündungen und Lader-Pfeifen (nur Profile b58, b58x, v8x) haben eigene Tests unten; hier der Grundklang
  s.configure(Object.assign({ profile: id, volume: 1, intensity: 0.7, backfirePct: 0, turboPct: 0 }, cfgExtra || {}));
  s._setProfile(id); s.pending = null; s._reset();
  const blk = Math.round(sr / 100), f = new Float32Array(blk * 2), out = new Float32Array(Math.round(secs * sr));
  let peak = 0;
  for (let pos = 0; pos + blk <= out.length; pos += blk) {
    s.setParams(fn(pos / sr));
    peak = Math.max(peak, s.render(f, blk));
    for (let i = 0; i < blk; i++) out[pos + i] = f[i * 2];
  }
  return { out, peak };
}
function bandShare(x, sr, hz) { // Energieanteil oberhalb hz (einfache DFT über Stichproben-Frequenzen)
  let hi = 0, tot = 0;
  for (let f = 20; f < sr / 2; f *= 1.06) {
    let re = 0, im = 0;
    for (let i = 0; i < x.length; i += 1) { const w = 2 * Math.PI * f * i / sr; re += x[i] * Math.cos(w); im += x[i] * Math.sin(w); }
    const p = (re * re + im * im) * f; tot += p; if (f > hz) hi += p;
  }
  return hi / tot;
}

test('alle Profile: kein NaN, kein Übersteuern, kaum Energie über 2 kHz (nichts Schrilles)', () => {
  for (const id of Profiles.ids) {
    const r = drive(id, 24000, 5, (t) => t < 1 ? { rpm: 800, load: 0.05, speed: 0 } : { rpm: 1200 + 3500 * (t - 1) / 4, load: 1, speed: 30 + 60 * t / 5 });
    assert.ok(r.out.every((v) => v === v), id + ': NaN');
    assert.ok(r.peak <= 1 && r.peak > 0.05, id + ': Spitze ' + r.peak);
    const share = bandShare(r.out.subarray(r.out.length - 4800), 24000, 2000);
    assert.ok(share < 0.08, id + ': ' + (share * 100).toFixed(1) + ' % über 2 kHz');
  }
});

test('Verbrenner: Grundton = Zündfrequenz der virtuellen Drehzahl (Profil-Abbildung)', () => {
  const s = new Synth(24000);
  s.configure({ profile: 'supra', carIdle: 800, carRedline: 4800 });
  s._setProfile('supra');
  const p = Profiles.get('supra');
  assert.strictEqual(s._virtualRpm(800), p.idleRpm);
  assert.strictEqual(s._virtualRpm(4800), p.maxRpm);
  assert.ok(p.maxRpm <= 6500, 'Drehzahlband nur leicht gestreckt');
  // Zündfrequenz eines Reihensechsers bei 3000 U/min = 150 Hz: dort deutlich mehr Energie als bei 1000 Hz
  const r = drive('supra', 24000, 1.2, () => ({ rpm: 800 + (3000 - 800) / (6500 - 800) * 4000, load: 0.8, speed: 80 }));
  const x = r.out.subarray(4800);
  const at = (f) => { let re = 0, im = 0; for (let i = 0; i < x.length; i++) { const w = 2 * Math.PI * f * i / 24000; re += x[i] * Math.cos(w); im += x[i] * Math.sin(w); } return Math.hypot(re, im); };
  assert.ok(at(150) > 5 * at(1000), 'Zündfrequenz dominiert: ' + at(150).toFixed(1) + ' vs ' + at(1000).toFixed(1));
});

test('Schub leiser als Last, ohne Übersteuern', () => {
  const r = drive('v8', 24000, 9, (t) => t < 6 ? { rpm: 1100 + 3700 * t / 6, load: 1, speed: 80 } : { rpm: 4800 - 3200 * (t - 6) / 3, load: 0, overrun: true, speed: 90 });
  const rms = (a) => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length);
  const wot = rms(r.out.subarray(24000 * 3, 24000 * 6)), ovr = rms(r.out.subarray(24000 * 6.3));
  assert.ok(ovr < wot * 0.75 && ovr > wot * 0.1, 'Schub ' + ovr.toFixed(3) + ' vs Last ' + wot.toFixed(3));
  assert.ok(r.peak <= 1);
});

test('keine Knackser: niedrige Drehzahl unter Last, Schaltknicke, Gas weg (Spitzenfaktor im Hochpass)', () => {
  for (const id of Profiles.ids.filter((i) => Profiles.get(i).kind !== 'electric')) {
    const r = drive(id, 24000, 6, (t) => {
      if (t < 4) { const g = t % 1; return { rpm: 1300 + 800 * g, load: g < 0.22 ? 0.25 : 1, speed: 50 }; }
      return { rpm: 2600, load: t < 4.05 ? 1 : 0, overrun: t > 4.05, speed: 80 };
    });
    // Hochpass über die ganze Fahrt (Filter eingeschwungen), Spitze/RMS je 50 ms ab 0,5 s
    const hp = new Synth.Biquad().set('hp', 1000, 0.7, 24000), y = r.out.map((v) => hp.run(v));
    let worst = 0;
    for (let w = 12000; w + 1200 <= y.length; w += 1200) {
      let pk = 0, ss = 0;
      for (let i = w; i < w + 1200; i++) { ss += y[i] * y[i]; if (Math.abs(y[i]) > pk) pk = Math.abs(y[i]); }
      const rms = Math.sqrt(ss / 1200);
      if (rms > 1e-5) worst = Math.max(worst, pk / rms);
    }
    assert.ok(worst < 8, id + ': Spitzenfaktor ' + worst.toFixed(1) + ' (Knackser?)');
  }
});

test('keine Patscher, kein Mechanik-Klicken, kein Turbo- oder Ansaugrauschen, kein Zischen', () => {
  const src = fs.readFileSync(path.join(ROOT, 'tools/tomwrks-audiod/synth.js'), 'utf8');
  assert.ok(!/popRate|popHeat|fBov|mechEnv|turboGain|fTurbo|inGain|fHelm|fHiss|hissT|HISS_AMT/.test(src));
  assert.ok(Profiles.list.every((p) => p.popRate === undefined && p.intake === undefined && p.bov === undefined));
  // Lader, Fehlzündungen und Scheppern gibt es nur in den dafür gedachten Profilen (alle anderen bleiben sauber)
  const fx = Profiles.list.filter((p) => p.turbo || p.backfire || p.rattle).map((p) => p.id);
  assert.deepStrictEqual(fx, ['xtreme', 'turbo4', 'b58', 'b58x', 'v8x', 'custom']);
  // Power Four (seit 1.6.0): nur Lader, keine Fehlzündungen (Serienmotor)
  assert.ok(Profiles.get('turbo4').turbo > 0 && !Profiles.get('turbo4').backfire && !Profiles.get('turbo4').rattle);
});

test('Rauschen nur als Hauch: mindestens 36 dB unter dem Motorton', () => {
  const rms = (a) => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length);
  for (const id of Profiles.ids.filter((i) => Profiles.get(i).kind !== 'electric')) {
    const p = Profiles.get(id), rasp = p.rasp, fn = (t) => ({ rpm: 1100 + 3500 * t / 4, load: 1, speed: 60 });
    const full = drive(id, 24000, 4, fn).out;
    p.rasp = 0; const clean = drive(id, 24000, 4, fn).out; p.rasp = rasp;
    const db = 20 * Math.log10(rms(full.map((v, i) => v - clean[i])) / rms(clean));
    assert.ok(db < (p.rattle > 0.5 ? -28 : -36), id + ': Rauschen ' + db.toFixed(1) + ' dB');
  }
});

test('Rechenzeit bei 24 kHz im Rahmen (Head Unit)', () => {
  // bester von drei Läufen: Der Dienst läuft dauerhaft (warm); ein einzelner Lauf misst sonst JIT-Aufwärmen und die
  // Last paralleler Tests mit (test_quick --full) statt der Synthese
  let ms = Infinity;
  for (let r = 0; r < 3; r++) {
    const s = new Synth(24000); s.configure({ profile: 'v10', volume: 1 }); s._setProfile('v10');
    const f = new Float32Array(960), t0 = process.hrtime.bigint();
    for (let k = 0; k < 250; k++) { s.setParams({ rpm: 1000 + (k % 50) * 76, load: 0.8, speed: 80 }); s.render(f, 480); }
    ms = Math.min(ms, Number(process.hrtime.bigint() - t0) / 1e6 / 5);
  }
  assert.ok(ms < 40, ms.toFixed(1) + ' ms pro Sekunde Audio');
});

test('Dienst rendert für einen 24-kHz-Mono-Kanal halb so viele Frames mit 2 Byte', () => {
  const eng = new E.Engine({ log() {} });
  const writes = [];
  eng.out = { child: {}, blocked: false, fmt: { rate: 24000, ch: 1 }, step: E.Output.prototype.step, level() {}, opts: { device: 'x' },
    write(b) { writes.push(b.length); return true; }, level() {}, start() { return true; }, stop() {} };
  eng.synth.configure({ enabled: true, volume: 0.5 });
  eng.params({ rpm: 2000, load: 0.5, speed: 50, overrun: false });
  eng.t0 = Clock.now() - 100; eng.written = 0;
  eng._tick();
  const bytes = writes.reduce((a, b) => a + b, 0);
  assert.ok(eng.written % 2 === 0 && eng.written > 0);
  assert.strictEqual(bytes, eng.written / 2 * 2);
  assert.strictEqual(eng.status().wants, true);
});

test('Regelkreis mit Rückmeldung des Players: Vorlauf begrenzt (Start 100 ms), auch wenn der Kanal hängt', () => {
  const eng = new E.Engine({ log() {} });
  let bytes = 0;
  eng.out = { child: {}, blocked: false, fmt: { rate: 24000, ch: 1 }, step: E.Output.prototype.step, level() {}, opts: { device: 'x' },
    played: 0, write(b) { bytes += b.length; return true; }, start() { return true; }, stop() {} };
  eng.synth.configure({ enabled: true, volume: 0.5 });
  eng.params({ rpm: 2000, load: 0.5, speed: 50, overrun: false });
  eng.t0 = Clock.now() - 5000; eng.written = 0;
  for (let i = 0; i < 20; i++) eng._tick();               // Kanal spielt nichts ab (z. B. noch nicht verbunden)
  const queuedMs = (bytes / 2) / 24000 * 1000;
  assert.ok(queuedMs <= E.FB_LEAD_START + 1 && queuedMs > 50, 'Warteschlange ' + queuedMs.toFixed(0) + ' ms');
  eng.out.played = bytes / 2;                                // alles gespielt -> genau ein Vorlauf wird nachgelegt
  const before = bytes; eng._tick();
  assert.ok(Math.abs((bytes - before) / 2 / 24 - E.FB_LEAD_START) < 2, 'nachgelegt ' + ((bytes - before) / 48).toFixed(0) + ' ms');
});

test('Lautstärke: sanftere Kurve und Kompressor heben Konstantfahrt an, Vollgas übersteuert nicht', () => {
  const lvl = (vol, load) => { const s = new Synth(24000); s.configure({ profile: 'turbo4', volume: vol, enabled: true }); s._setProfile('turbo4');
    const f = new Float32Array(4800); let pk = 0, sum = 0, n = 0;
    for (let k = 0; k < 60; k++) { s.setParams({ rpm: 2200, load, speed: 80 }); s.render(f, 2400); if (k > 30) for (let i = 0; i < 4800; i += 2) { const v = Math.abs(f[i]); pk = Math.max(pk, v); sum += v * v; n++; } }
    return { pk, rms: Math.sqrt(sum / n) }; };
  const cruise = lvl(0.6, 0.15), full = lvl(1, 1);
  assert.ok(cruise.rms > 0.03, 'Konstantfahrt bei 60 %: RMS ' + cruise.rms.toFixed(3));
  assert.ok(full.pk <= 1, 'Vollgas: Spitze ' + full.pk.toFixed(2));
});

test('Runterschalten: Zwischengas (Drehzahl springt hoch, Moment negativ) klingt nach Gasstoß, nicht nach Schub', () => {
  const VehicleFeed = require(path.join(ROOT, 'apps/tomwrks_sound/vehicle_feed.js'));
  const feed = new VehicleFeed(null, { info() {}, warn() {} }, () => ({ loadSource: 'auto', maxTorque: 400, carIdle: 800 }));
  const out = [];
  feed.on('sample', (x) => out.push(x));
  const realNow = setClock(null);
  let t = 1e12;
  setClock(() => t);
  try {
    feed.v.torque = -20; feed.v.torqueAt = t; feed.v.speed = 60; feed.v.speedAt = t;
    for (let i = 0; i < 10; i++) { t += 50; feed.v.rpm = 1800; feed.v.torqueAt = t; feed._sample(); }   // Schub
    assert.ok(out[out.length - 1].overrun, 'vorher Schub');
    for (let i = 0; i < 6; i++) { t += 50; feed.v.rpm = 1800 + 200 * (i + 1); feed.v.torqueAt = t; feed._sample(); } // Zwischengas
    const blip = out[out.length - 1];
    assert.ok(!blip.overrun && blip.load > 0.2, 'beim Zwischengas: overrun ' + blip.overrun + ', Last ' + blip.load.toFixed(2));
    for (let i = 0; i < 12; i++) { t += 50; feed.v.rpm = 3000; feed.v.torqueAt = t; feed._sample(); }   // wieder Schub
    assert.ok(out[out.length - 1].overrun, 'danach wieder Schub');
  } finally { setClock(realNow); }
});

test('Vorlauf (1.6.0): Aussetzer direkt nach dem Öffnen heben die Untergrenze nicht dauerhaft (Logfahrt: 200 ms für 10 min)', () => {
  const eng = new E.Engine({ log() {} });
  const realNow = setClock(null); let t = realNow();
  setClock(() => t);
  try {
    eng.out = { child: {}, blocked: false, fmt: { rate: 24000, ch: 1 }, step: E.Output.prototype.step, level() {}, opts: { device: 'x' },
      played: 0, underruns: 0, openedAt: t, write() { return true; }, start() { return true; }, stop() {} };
    eng.synth.configure({ enabled: true, volume: 0.5 });
    eng.params({ rpm: 2000, load: 0.5, speed: 50, overrun: false });
    eng._tick();
    // wie im Auto: 12 Aussetzer in der ersten Sekunde, dazu eine lange Pause (Umbau der Synthese)
    for (let i = 1; i <= 12; i++) { t += 80; eng.out.underruns = i; eng.lastParams = t; eng._tick(); }
    assert.strictEqual(eng.fbLead, 200, 'kurzfristig mehr Reserve');
    assert.ok(eng.fbFloor <= E.FB_LEAD_MS + 0, 'Untergrenze bleibt unten: ' + eng.fbFloor);
    for (let i = 0; i < 20; i++) { t += 10000; eng.lastParams = t; eng._tick(); }
    assert.ok(eng.fbLead <= E.FB_LEAD_START, 'nach gut 3 Minuten wieder knapp: ' + eng.fbLead + ' ms');
    // ein Aussetzer mitten in der Fahrt hebt sie weiter (wie bisher)
    eng.out.underruns = 13; t += 10; eng._tick();
    assert.ok(eng.fbFloor > E.FB_LEAD_MS, 'nach dem Anlauf zählt er: ' + eng.fbFloor);
  } finally { setClock(realNow); }
});

test('Synthese wird beim Wählen des Kanals in dessen Rate angelegt, nicht erst beim ersten Ton (Startaussetzer)', () => {
  const eng = new E.Engine({ log() {} });
  eng.configure({ device: 'smartx:Media_Overlay_Converter_Source_CF_24_MONO' });
  assert.strictEqual(eng.synth.sr, 24000);
  eng.configure({ device: 'mix:CarPlayMain_CF_48_STEREO' });
  assert.strictEqual(eng.synth.sr, 24000, 'Musik-Mix rechnet mit 24 kHz (alsa_play.py macht 48 kHz daraus)');
  eng.stop();
});

test('Autostart: App hat einen Hintergrund-Einstieg (background) und app.json autostart', () => {
  const src = fs.readFileSync(path.join(ROOT, 'apps/tomwrks_sound/main.js'), 'utf8');
  assert.ok(/background\(bg\)\s*\{\s*return startCore\(bg\)/.test(src));
  assert.strictEqual(JSON.parse(fs.readFileSync(path.join(ROOT, 'apps/tomwrks_sound/app.json'), 'utf8')).autostart, true);
});

test('Vorlauf: Start 160 ms, Aussetzer +30 ms, ruhig wieder knapper – aber nicht wieder bis zum nächsten Aussetzer', () => {
  const eng = new E.Engine({ log() {} });
  eng.out = { child: {}, blocked: false, fmt: { rate: 24000, ch: 1 }, step: E.Output.prototype.step, level() {}, opts: { device: 'x' },
    played: 0, underruns: 0, write() { return true; }, start() { return true; }, stop() {} };
  eng.synth.configure({ enabled: true, volume: 0.5 });
  eng.params({ rpm: 2000, load: 0.5, speed: 50, overrun: false });
  const realNow = setClock(null); let t = realNow();
  setClock(() => t);
  try {
    eng._tick();
    assert.strictEqual(eng.fbLead, E.FB_LEAD_START);
    eng.out.underruns = 1; eng.lastParams = t; eng._tick();
    assert.strictEqual(eng.fbLead, E.FB_LEAD_START + 30);
    for (let i = 0; i < 40; i++) { t += 11000; eng.lastParams = t; eng._tick(); }
    assert.strictEqual(eng.fbLead, E.FB_LEAD_START + 20, 'bleibt über dem Wert, der zu knapp war');
    // ohne Aussetzer sinkt die Untergrenze langsam (alle 10 min) bis zum Minimum
    for (let i = 0; i < 60 * 12; i++) { t += 11000; eng.lastParams = t; eng._tick(); }
    assert.strictEqual(eng.fbLead, E.FB_LEAD_MS);
    // 33 Minuten Fahrt, Head Unit hängt alle 20 s kurz 85 ms: früher rund alle 30 s ein Aussetzer, jetzt eine Handvoll
    const e2 = new E.Engine({ log() {} }); e2.out = Object.assign({}, eng.out, { underruns: 0 }); e2.synth.configure({ enabled: true });
    for (let s = 0; s < 33 * 60; s++) { t += 1000; e2.lastParams = t; if (s % 20 === 19 && (e2.fbLead || 100) < 85) e2.out.underruns++; e2._tick(); }
    assert.ok(e2.out.underruns <= 3, 'Aussetzer in 33 min: ' + e2.out.underruns);
    // eine lange Pause zwischen zwei Takten hebt die Untergrenze, bevor sie zum Aussetzer wird
    const e3 = new E.Engine({ log() {} }); e3.out = Object.assign({}, eng.out, { underruns: 0 }); e3.synth.configure({ enabled: true });
    e3.lastParams = t; e3._tick(); t += 110; e3.lastParams = t; e3._tick();
    for (let i = 0; i < 60; i++) { for (let k = 0; k < 8; k++) { t += 1300; e3.lastParams = t; e3._tick(); } }
    assert.ok(e3.fbLead >= 140 && e3.fbLead <= 160, 'nach 110 ms Pause bleibt Reserve: ' + e3.fbLead);
  } finally { setClock(realNow); }
});

test('Player: Stille-Schutz gegen Leerlaufen und Stille zu Beginn (alsa_play.py)', () => {
  const py = fs.readFileSync(path.join(ROOT, 'tools/tomwrks-audiod/alsa_play.py'), 'utf8');
  assert.ok(/select\.select\(\[fd\]/.test(py) && /snd_pcm_writei\(h, zeros, fill_n\)/.test(py));
  assert.ok(/os\.write\(1, \('P %d/.test(py), 'Rückmeldung der gespielten Frames');
});

test('Absenken: Telefon senkt ab, Navigation und Musik nicht, wieder laut wenn weg', async () => {
  const sources = [{ sourceID: 1048, name: 'OAPGenericOverlay' }, { sourceID: 10, name: 'Tuner_FM' }, { sourceID: 40, name: 'TEL_HandsFree' },
    { sourceID: 41, name: 'Navigation_Prompt' }, { sourceID: 12, name: 'USB_Media' }];
  const { am, signals } = fakeAm({ sources, conns: [{ mainConnectionID: 3, sourceID: 10, sinkID: 1024, connectionState: 2 }] });
  const r = new CarRoute(signals, quiet, null);
  r.want('overlay', true);
  await r._step(); await r._pollDuck();
  assert.strictEqual(r.ducked, false, 'Radio allein: nicht absenken');
  am.conns.push({ mainConnectionID: 4, sourceID: 40, sinkID: 1, connectionState: 2 });
  await r._pollDuck();
  assert.strictEqual(r.ducked, true);
  assert.ok(/TEL_HandsFree/.test(r.duckBy));
  am.conns = am.conns.filter((c) => c.sourceID !== 40);
  am.conns.push({ mainConnectionID: 5, sourceID: 41, sinkID: 1, connectionState: 2 }); // Navi-Ansage: Ton bleibt
  await r._pollDuck();
  assert.strictEqual(r.ducked, false, 'Navigation darf nicht absenken');
  r.setDuck(false); am.conns.push({ mainConnectionID: 6, sourceID: 40, sinkID: 1, connectionState: 2 });
  r.lastDuck = 0; await r._step();
  assert.strictEqual(r.ducked, false, 'Einstellung aus: nie absenken');
  assert.ok(CarRoute.duckName('Phone') && CarRoute.duckName('PDC_Warning') && !CarRoute.duckName('CarLifeMedia') && !CarRoute.duckName('Radio_DAB'));
  assert.ok(!CarRoute.duckName('Navigation_Prompt') && !CarRoute.duckName('NaviGuidance') && !CarRoute.duckName('TTS') && !CarRoute.duckName('TrafficAnnouncement'));
});

test('Absenken im Klang: rund -12 dB', () => {
  const run = (duck) => { const s = new Synth(24000); s.configure({ profile: 'supra', volume: 0.8, enabled: true, duck }); s._setProfile('supra');
    const f = new Float32Array(4800); let sum = 0, n = 0;
    for (let k = 0; k < 50; k++) { s.setParams({ rpm: 2500, load: 0.4, speed: 80 }); s.render(f, 2400); if (k > 25) for (let i = 0; i < 4800; i += 2) { sum += f[i] * f[i]; n++; } }
    return Math.sqrt(sum / n); };
  const db = 20 * Math.log10(run(true) / run(false));
  assert.ok(db < -9 && db > -15, 'abgesenkt um ' + db.toFixed(1) + ' dB');
});

test('Einstellungen: Telefon/Ansagen-Option, Experten- und Motor-Gruppe, Tonwege', () => {
  const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps/tomwrks_sound/app.json'), 'utf8'));
  const by = Object.fromEntries(j.settings.map((x) => [x.key, x]));
  assert.strictEqual(by.duck.default, true);
  // Audio-Modus (1.6.0): auf der ersten Seite; Media Standard, Overlay und Automatisch wählbar, dazu der experimentelle Weg
  assert.strictEqual(by.route.group, undefined);
  assert.ok(!by.alsaDevice && by.route.options.length === 4, 'Media, Overlay, Automatisch (+ ein experimenteller)');
  assert.deepStrictEqual(by.route.options.map((o) => o[0]), ['media', 'overlayOnly', 'auto', 'activeSound']);
  assert.ok(/experimentell/.test(by.route.options[3][1]) && by.route.default === 'media', 'Media Standard, experimentell klar gekennzeichnet');
  assert.strictEqual(by.route.reset, 160, 'einmalig auf Media für Autos mit gespeicherter alter Wahl');
  assert.strictEqual(by.carRedline.group, 'Motor anpassen');
  assert.ok(!by.dialVolume);
});

test('Profile: Auswahl (Standard Power Four), kein Sechser/Dezent/Elektro mehr', () => {
  assert.strictEqual(Profiles.DEFAULT, 'turbo4');
  assert.deepStrictEqual(Profiles.ids, ['xtreme', 'turbo4', 'supra', 'b58', 'b58x', 'boxer', 'boxer6', 'turbo5', 'v8', 'v8x', 'v10', 'v12', 'custom', 'cinema', 'ship', 'jet', 'arcade', 'orgel', 'furz', 'kater', 'wankel', 'traktor']);
  assert.strictEqual(Profiles.get('subtle').id, 'turbo4', 'alte gespeicherte Auswahl fällt auf den Standard zurück');
  assert.ok(Profiles.list.every((p) => p.layout.length && p.desc));
  const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps/tomwrks_sound/app.json'), 'utf8'));
  const opt = j.settings.find((x) => x.key === 'profile');
  assert.deepStrictEqual(opt.options.map((o) => o[0]), Profiles.ids);
  assert.strictEqual(opt.default, 'turbo4');
  assert.strictEqual(j.title, 'TomWrks Sound');
});

test('Gaswegnehmen nach Vollgas: in keinem Profil ein Zischen (keine Höhen-Spitze nach dem Lastwechsel)', () => {
  // Anteil über 1,5 kHz direkt nach dem Gaswegnehmen darf nicht höher sein als unter Last davor
  const hiRms = (x, a, b) => { let y = 0, p = 0, e = 0; const k = Math.exp(-2 * Math.PI * 1500 / 24000);
    for (let i = a - 2400; i < b; i++) { y = k * (y + x[i] - p); p = x[i]; if (i >= a) e += y * y; } return Math.sqrt(e / (b - a)); };
  for (const id of Profiles.ids) {
    const out = drive(id, 24000, 5, (t) => t < 3 ? { rpm: 2000 + 1500 * t / 3, load: 1, speed: 80 } : { rpm: 3500 - 400 * (t - 3), load: 0, overrun: true, speed: 80 }).out;
    const before = hiRms(out, 24000 * 2.5, 24000 * 3), after = hiRms(out, 24000 * 3.02, 24000 * 3.5);
    assert.ok(after <= before * 1.05 + 1e-4, id + ': Höhen nach Gas weg ' + after.toFixed(4) + ' vs unter Last ' + before.toFixed(4));
  }
});

test('Bei hoher Drehzahl lauter als bei niedriger (gleiche Last)', () => {
  const rms = (a) => Math.sqrt(a.reduce((x, v) => x + v * v, 0) / a.length);
  const lo = rms(drive('turbo4', 24000, 2, () => ({ rpm: 1600, load: 0.3, speed: 60 })).out.subarray(24000));
  const hi = rms(drive('turbo4', 24000, 2, () => ({ rpm: 4200, load: 0.3, speed: 60 })).out.subarray(24000));
  assert.ok(hi > lo * 1.25, 'hoch ' + hi.toFixed(3) + ' vs niedrig ' + lo.toFixed(3));
});

test('iDrive-Controller: Kit bedient die Seite nur, solange sie sichtbar ist; abschaltbar; App greift nie selbst', () => {
  const src = fs.readFileSync(path.join(ROOT, 'apps/tomwrks_sound/main.js'), 'utf8');
  assert.ok(!/MGU_NO_GRAB\s*=/.test(src), 'Kit-Fokus nicht mehr pauschal aus');
  assert.ok(!/controller\.grab\(true\)|controller\.onInput\(/.test(src));
  assert.ok(/controller\.kitFocus\(on\)/.test(src) && /get\('ctrlPage'\)/.test(src), 'Einstellung ctrlPage schaltet kitFocus');
  const app = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps/tomwrks_sound/app.json'), 'utf8'));
  const cp = app.settings.find((x) => x.key === 'ctrlPage');
  assert.ok(cp && cp.type === 'bool' && cp.default === true);
  // Kit: Griff nur bei sichtbarer, nicht verdeckter Seite (Test im Einzelnen: kit/tools/test_runtime.js)
  const disp = fs.readFileSync(path.join(ROOT, 'kit/runtime/display.js'), 'utf8');
  assert.ok(/const on = \(this\.grabbing \|\| kit\) && this\._shown\(\);/.test(disp));
  // Ein/Aus ist das erste Ziel, die Lautstärke per Drehen einstellbar
  const UI = require(path.join(ROOT, 'apps/tomwrks_sound/ui.js'));
  const h = UI.hits(Profiles.list, false);
  assert.strictEqual(h[0].key, 'power'); assert.strictEqual(h[0].act, 'mute');
  assert.ok(h[0].w >= 400 && h[0].h >= 80, 'Ein/Aus groß: ' + h[0].w + 'x' + h[0].h);
  assert.ok(h.some((x) => x.key === 'vol' && x.turn));
  assert.ok(UI.hitsDiag(false, false)[0].key === 'power' && UI.hitsEdit(false)[0].key === 'power', 'Ein/Aus in jeder Ansicht');
  // Tippen auf den Regler geht weiter an volAt (Ziehen), nicht an das Controller-Ziel
  assert.strictEqual(UI.hitAt(Profiles.list, h.find((x) => x.key === 'vol').x + 40, 300, null, false, false), null);
});

test('Ein/Aus-Knopf: an blau mit grüner Lampe, aus rot umrandet mit roter Lampe, Text sagt den Zustand', () => {
  const UI = require(path.join(ROOT, 'apps/tomwrks_sound/ui.js'));
  const run = (st) => { const calls = []; const g = { rect() {}, line() {}, arc() {}, rrect(x, y, w, h, r, col) { calls.push({ k: 'r', x, y, w, h, col }); }, text(t, x, y, size, col) { calls.push({ k: 't', t: String(t), col }); } };
    UI.draw(g, Object.assign({ profiles: Profiles.list, profile: 'b58', rpm: 0, speed: 0, gear: '', volume: 0.8, enabled: true, wide: false, audio: { ok: true, text: 'x' } }, st)); return calls; };
  const P = UI.PWR, at = (c) => c.k === 'r' && c.x === P.x && c.y === P.y && c.w === P.w;
  const on = run({ power: true, enabled: true }), off = run({ power: false, enabled: false }), parked = run({ power: true, enabled: false });
  assert.ok(on.some((c) => c.t === 'SOUND AN') && off.some((c) => c.t === 'SOUND AUS'));
  assert.strictEqual(on.find(at).col, UI.colors.accent); assert.strictEqual(off.find(at).col, UI.colors.crit);
  assert.ok(on.some((c) => c.k === 'r' && c.col === UI.colors.ok) && off.some((c) => c.k === 'r' && c.w === 16 && c.col === UI.colors.crit), 'Lampe');
  assert.ok(parked.some((c) => c.t === 'stumm im Stand'), 'an, aber im Stand stumm: gesagt');
});

test('Oberfläche: alles Bedienbare links von x = 1140 (geteilte Ansicht verdeckt rechts)', () => {
  const UI = require(path.join(ROOT, 'apps/tomwrks_sound/ui.js'));
  const all = UI.hits(Profiles.list).concat(UI.hitsDiag());
  all.forEach((h) => assert.ok(h.x + h.w <= 1140, h.key + ' reicht bis ' + (h.x + h.w)));
});

test('Oberfläche: Profil-Knöpfe zwei je Reihe, groß, bis unten; Lautstärke senkrecht rechts', () => {
  const UI = require(path.join(ROOT, 'apps/tomwrks_sound/ui.js'));
  const all = UI.hits(Profiles.list, true), chips = all.filter((h) => h.act === 'profile');
  assert.strictEqual(new Set(chips.slice(0, 2).map((c) => c.y)).size, 1, 'erste Reihe: zwei Knöpfe');
  const per = chips.filter((c) => c.y === chips[0].y).length;
  assert.ok(per === 3 && chips[per].y > chips[0].y, 'Knöpfe je Reihe: ' + per);
  chips.forEach((c) => assert.ok(c.w >= 300 && c.h >= 70, c.key + ' ' + c.w + 'x' + c.h));
  const last = all.find((h) => h.key === 'toggle:dsgOn');
  assert.ok(last.y + last.h >= 500 && last.y + last.h <= 516, 'unterste Reihe reicht bis unten: ' + (last.y + last.h));
  const vp = all.find((h) => h.key === 'vol+'), vm = all.find((h) => h.key === 'vol-');
  assert.ok(vp.x > chips[1].x + chips[1].w && vm.x === vp.x && vp.y < vm.y, 'Lautstärke als Leiste rechts: + oben, − unten');
  [vp, vm].forEach((h) => assert.ok(h.w >= 80 && h.w === h.h, 'quadratisch: ' + h.w + 'x' + h.h));
  // schmale Ansicht: alles noch bedienbar groß
  UI.hits(Profiles.list, false).forEach((h) => assert.ok(h.w >= 80 && h.h >= 60 && h.x + h.w <= 1140, h.key));
  const seen = new Set(); UI.showPage(0, Profiles.list.length);
  do { UI.hits(Profiles.list, true).filter((h) => h.act === 'profile').forEach((h) => seen.add(h.arg)); UI.nextPage(Profiles.list.length); } while (UI.page());
  assert.strictEqual(seen.size, Profiles.list.length, 'jeder Sound über die Seiten erreichbar');
});

test('Lautstärke-Regler: antippen und ziehen', () => {
  const UI = require(path.join(ROOT, 'apps/tomwrks_sound/ui.js'));
  for (const wide of [true, false]) {
    const all = UI.hits(Profiles.list, wide), vp = all.find((h) => h.key === 'vol+'), vm = all.find((h) => h.key === 'vol-');
    const cx = vp.x + vp.w / 2, top = vp.y + vp.h + 10, bot = vm.y - 10;
    const hi = UI.volAt(cx, top, wide), lo = UI.volAt(cx, bot, wide), mid = UI.volAt(cx, (top + bot) / 2, wide);
    assert.ok(hi > 0.9 && lo < 0.1 && mid > 0.3 && mid < 0.7, 'oben laut, unten leise: ' + [hi, mid, lo].map((v) => v.toFixed(2)));
    assert.strictEqual(UI.volAt(cx, vp.y + 5, wide), -1, '[+] gehört nicht zum Regler');
    assert.strictEqual(UI.volAt(vp.x - 60, top + 40, wide), -1, 'neben dem Regler: nichts');
    assert.strictEqual(UI.volAt(cx, 0, wide, true), 1, 'beim Ziehen über den Rand: begrenzt');
    assert.strictEqual(UI.volAt(cx, 999, wide, true), 0);
    // keine Überschneidung mit den Knöpfen
    assert.ok(!UI.hitAt(Profiles.list, cx, (top + bot) / 2, false, wide), 'Regler-Mitte ist kein Knopf');
  }
  const src = fs.readFileSync(path.join(ROOT, 'apps/tomwrks_sound/main.js'), 'utf8');
  assert.ok(/ctx\.onTouch\(/.test(src) && /UI\.volAt\(/.test(src), 'Ziehen über ctx.onTouch');
  assert.ok(/Math\.round\(f \* 20\) \* 5/.test(src), 'rastet in 5-%-Schritten (Auswahl in den Einstellungen)');
});

test('Lautstärke: 100 % klingt wie früher 150 %', () => {
  const run = (vol) => { const s = new Synth(24000); s.configure({ profile: 'turbo4', volume: vol, enabled: true }); s._setProfile('turbo4');
    const f = new Float32Array(4800); let sum = 0, n = 0;
    for (let k = 0; k < 50; k++) { s.setParams({ rpm: 2200, load: 0.15, speed: 80 }); s.render(f, 2400); if (k > 25) for (let i = 0; i < 4800; i += 2) { sum += f[i] * f[i]; n++; } }
    return Math.sqrt(sum / n); };
  const v100 = run(1), v66 = run(2 / 3);
  assert.ok(Math.abs(20 * Math.log10(v100 / v66)) > 1.5, 'über 66 % (= früher 100 %) noch lauter');
  assert.ok(v66 > 0.05, 'früher 100 % jetzt bei 66 %: ' + v66.toFixed(3));
});

test('Fahrmodus: Schalter-Werte werden erkannt, Eco leiser und dumpfer, Sport lauter und offener', () => {
  const VehicleFeed = require(path.join(ROOT, 'apps/tomwrks_sound/vehicle_feed.js'));
  const M = VehicleFeed.driveModeOf;
  assert.strictEqual(M(2), 'sport'); assert.strictEqual(M(28), 'sport'); assert.strictEqual(M(8), 'eco'); assert.strictEqual(M(5), 'comfort');
  assert.strictEqual(M(10), 'comfort'); assert.strictEqual(M(19), 'comfort'); assert.strictEqual(M('SPORT_PLUS'), 'sportplus');
  assert.strictEqual(M('ECO_PRO'), 'eco'); assert.strictEqual(M(''), null); assert.strictEqual(M(undefined), null);
  const run = (mode) => { const s = new Synth(24000); s.configure({ profile: 'turbo4', volume: 0.45, enabled: true, mode }); s._setProfile('turbo4');   // normale Lautstärke (bei 80 % ist kein Platz mehr nach oben)
    const f = new Float32Array(480); let sum = 0, n = 0;
    for (let k = 0; k < 400; k++) { s.setParams({ rpm: 2500, load: 0.4, speed: 80 }); s.render(f, 240); if (k > 250) for (let i = 0; i < 480; i += 2) { sum += f[i] * f[i]; n++; } }
    return Math.sqrt(sum / n); };
  const eco = run('eco'), com = run('comfort'), sp = run('sport'), none = run(null);
  assert.ok(eco < com * 0.8, 'Eco leiser: ' + eco.toFixed(3) + ' vs ' + com.toFixed(3));
  assert.ok(sp > com * 1.12, 'Sport lauter: ' + sp.toFixed(3) + ' vs ' + com.toFixed(3));
  assert.ok(Math.abs(none - com) < 1e-6, 'ohne Fahrmodus wie Comfort');
});

test('Fahrmodus-Wechsel mitten im Ton: weich, ohne Knacken', () => {
  const s = new Synth(24000); s.configure({ profile: 'supra', volume: 1, enabled: true, mode: 'eco' }); s._setProfile('supra');
  const f = new Float32Array(480), out = [];
  for (let k = 0; k < 300; k++) { if (k === 150) s.configure({ mode: 'sportplus' }); s.setParams({ rpm: 3000, load: 0.6, speed: 90 }); s.render(f, 240); for (let i = 0; i < 480; i += 2) out.push(f[i]); }
  let maxStep = 0; for (let i = 24000 * 1.4; i < 24000 * 1.7; i++) maxStep = Math.max(maxStep, Math.abs(out[i] - out[i - 1]));
  let ref = 0; for (let i = 24000 * 1.0; i < 24000 * 1.3; i++) ref = Math.max(ref, Math.abs(out[i] - out[i - 1]));
  assert.ok(maxStep < ref * 2.5, 'Sprung ' + maxStep.toFixed(3) + ' vs vorher ' + ref.toFixed(3));
});

test('Breite Ansicht: Knöpfe nutzen die ganze Breite, schmale bleibt links von 1140', () => {
  const UI = require(path.join(ROOT, 'apps/tomwrks_sound/ui.js'));
  const wide = UI.hits(Profiles.list, true), narrow = UI.hits(Profiles.list, false);
  assert.ok(Math.max(...wide.map((h) => h.x + h.w)) > 1500 && Math.max(...wide.map((h) => h.x + h.w)) <= 1588);
  assert.ok(Math.max(...narrow.map((h) => h.x + h.w)) <= 1140);
  assert.ok(UI.hitAt(Profiles.list, 1500, 110, false, true), 'Tippen rechts trifft in breiter Ansicht');
  assert.ok(!UI.hitAt(Profiles.list, 1500, 110, false, false), 'in schmaler Ansicht nicht');
});

const Diagnose = require(path.join(ROOT, 'apps/tomwrks_sound/diagnose.js'));
const DIAG_BASE = { connected: true, waiting: false, why: '', ds: { version: '9.9.9', playing: true, underruns: 0 }, version: '9.9.9', outdated: '', rpm: 2210, rpmAge: 50, speed: 87.4, enabled: true, volume: 0.8,
  route: { label: 'In der Android-Auto-Musik', state: 'aus', conn: null, needsAm: false, error: null, mixing: true, held: false, vol: 33, compStep: 1, compDb: -6.5, compMax: 14, points: 4 },
  marks: [{ name: 'app', text: 'App (AUTOSTART)', up: 67 }, { name: 'play', text: 'Ton läuft', up: 70 }] };
const diagOf = (o, r) => Diagnose.build(Object.assign({}, DIAG_BASE, o, { route: Object.assign({}, DIAG_BASE.route, r) }));
const DIAG_OK = { details: false, lines: [], model: diagOf() };
const DIAG_BAD = { details: false, lines: [], model: diagOf({ connected: false, ds: null, why: 'Dienst läuft, antwortet aber nicht (ECONNREFUSED)', rpm: null, marks: [] },
  { mixing: false, needsAm: true, state: 'Fehler', error: 'connect 1048->1024 abgelehnt: E_NOT_POSSIBLE und noch sehr viel mehr Text dahinter' }) };

test('Umlaute: jede Schrift der Oberfläche hat alle Zeichen der App, die alten Atlanten bleiben unverändert', () => {
  const fonts = require(path.join(ROOT, 'kit/runtime/fonts.js')), { Recorder, atlasById } = require(path.join(ROOT, 'kit/runtime/record.js'));
  let text = fs.readFileSync(path.join(ROOT, 'apps/tomwrks_sound/app.json'), 'utf8');
  ['ui', 'main', 'diagnose', 'car_route', 'audio_link', 'profiles'].forEach((n) => { text += fs.readFileSync(path.join(ROOT, 'apps/tomwrks_sound', n + '.js'), 'utf8'); });
  const chars = Array.from(new Set(text)).filter((c) => c > '~');
  ['label', 'bold', 'light'].forEach((fam) => [15, 20, 24, 32, 40, 60].forEach((size) => {
    const f = fonts.get(fam, size, 'ä');
    chars.forEach((c) => assert.ok(f.glyphs[c.codePointAt(0)], fam + ' ' + size + ' ohne ' + c));
    const a = fonts.piece(f, 97), b = fonts.piece(f, 228);
    assert.ok(a !== b && a.y0 === 0 && !a.cacheKey && a.atlasH + b.atlasH === f.atlasH && b.alpha.some((v) => v > 100));
  }));
  const r = new Recorder(400, 100, { textScale: 1.164 });
  r.text('Lautstärke größer', 10, 50, 24, '#ffffff', { font: 'light', literal: true });
  assert.strictEqual(r.atlases.size, 2); r.atlases.forEach((id) => assert.ok(atlasById(id).alpha.length === 1024 * atlasById(id).atlasH));
  const spec = fs.readFileSync(path.join(ROOT, 'apps/tomwrks_sound/app.json'), 'utf8');
  assert.ok(!/aerke|oehn|aeg|ueck|abhaeng|fuer /.test(spec), 'umschriebene Umlaute');
});

test('Radio: Einstellung "kein Motorsound bei Radio" verbindet nicht, CarPlay und Stille schon', async () => {
  const { am, signals } = fakeAm();
  const r = new CarRoute(signals, quiet, null);
  const realNow = setClock(null); let t = realNow(); setClock(() => t);
  r.startAt = t;
  const run = async (ms) => { for (let i = 0; i < ms / 500; i++) { t += 500; r.want(r.pick('auto', {}, null), true); await r._step(); await new Promise((ok) => setImmediate(ok)); await new Promise((ok) => setImmediate(ok)); } };
  const own = () => am.conns.filter((c) => c.sourceID === 1048).length;
  try {
    am.conns.push({ mainConnectionID: 7, sourceID: 1, sinkID: 1024, connectionState: 2 });
    r.setRadio(false); await run(4000);
    assert.ok(own() === 0 && r.state === 'aus bei Radio' && !r.audible() && !am.calls.some((c) => /^connect/.test(c)), r.state);
    r.setRadio(true); await run(2000); assert.strictEqual(own(), 1, 'an: Overlay');
    r.setRadio(false); await run(2000); assert.strictEqual(own(), 0, 'wieder aus: getrennt');
    am.conns = []; await run(3000); assert.strictEqual(own(), 1, 'Radio aus: Motorsound kommt');
  } finally { setClock(realNow); }
});

test('Oben lauter: Pegel am Ausgang steigt mit der Drehzahl, beim Abgleich nicht', () => {
  const e = new E.Engine({ log() {}, onStatus() {} });
  e.synth.rpm = 1500; assert.strictEqual(e._lift(), 0);
  e.synth.rpm = e.synth.profile.maxRpm; assert.strictEqual(e._lift(), 2.5);
  e.steady = true; assert.strictEqual(e._lift(), 0); e.stop();
});

test('Musikquelle im Log: echte Wechsel, nicht jede Lücke zwischen zwei Titeln', () => {
  const lines = [], r = new CarRoute(null, { info: (m) => lines.push(m), warn() {} }, null);
  const cp = [{ source: 266, sink: 1024, state: 'CS_CONNECTED' }], radio = [{ source: 1, sink: 1024, state: 'CS_CONNECTED' }];
  [cp, [], cp, [], cp, radio, [], radio].forEach((l) => r._noteMusic(l));
  assert.deepStrictEqual(lines.map((l) => l.replace('tomwrks: Musikquelle jetzt ', '')), ['266', '1']);
  assert.strictEqual(r.music, 1);
});

test('Diagnose: Last nur aus dem Drehzahlanstieg wird angezeigt', () => {
  const m = diagOf({ src: 'rpm' }), c = m.cards.find((x) => x.title === 'Daten vom Auto');
  assert.ok(c.state === 'wait' && /Motormoment/.test(c.hint), JSON.stringify(c));
  assert.strictEqual(diagOf({ src: 'torque' }).state, 'ok');
});

test('Diagnose: klare Worte, Ampel und nächster Schritt', () => {
  const card = (m, t) => m.cards.find((c) => c.title === t);
  const ok = diagOf();
  assert.ok(ok.state === 'ok' && /läuft/.test(ok.text) && ok.cards.length === 6 && ok.cards.every((c) => c.state === 'ok'), JSON.stringify(ok));
  assert.strictEqual(card(ok, 'Lautstärke').value, 'App 80 %, Auto 33 (Ausgleich -6,5 dB)');
  assert.ok(/von selbst gestartet, 67 s/.test(card(ok, 'Start').value));
  assert.ok(/Motor aus/.test(card(diagOf({ rpm: 0 }), 'Daten vom Auto').value) && diagOf({ rpm: 0 }).state === 'ok');
  let m = diagOf({ connected: false, ds: null, why: 'Dienst läuft nicht' });
  assert.ok(m.state === 'bad' && /Store installieren/.test(m.text), m.text);
  m = diagOf({ connected: false, waiting: true, ds: null, why: 'Dienst läuft nicht' }); assert.strictEqual(card(m, 'Audio-Dienst').state, 'wait');
  m = diagOf({ outdated: '1.0.0', ds: { version: '1.0.0' } }); assert.ok(m.state === 'bad' && /aktualisieren/.test(m.text));
  m = diagOf({ enabled: false }); assert.ok(m.state === 'wait' && /stumm/.test(m.text));
  m = diagOf({ volume: 0 }); assert.ok(/0 %/.test(card(m, 'Ton').value));
  m = diagOf({ ds: { version: '9.9.9', error: 'Kanal belegt' } }); assert.ok(m.state === 'bad' && /Kanal belegt/.test(m.text));
  m = diagOf({ ds: { version: '9.9.9', playing: true, underruns: 30 } }); assert.ok(/30 Aussetzer/.test(card(m, 'Ton').value) && card(m, 'Ton').hint);
  m = diagOf({ rpm: null }); assert.ok(/Motor starten/.test(card(m, 'Daten vom Auto').hint));
  const am = { mixing: false, needsAm: true }, tw = (x) => card(diagOf({}, Object.assign({}, am, x)), 'Tonweg');
  assert.strictEqual(tw({ state: 'verbunden', conn: 'CS_CONNECTED' }).state, 'ok');
  assert.strictEqual(tw({ state: 'verbunden', conn: 'CS_CONNECTING' }).state, 'wait');
  assert.ok(/von selbst wieder/.test(tw({ state: 'Fehler', error: 'x E_NOT_POSSIBLE' }).hint));
  assert.ok(/Automatisch/.test(tw({ state: 'Fehler', error: 'x E_UNKNOWN' }).hint));
  // Media-Weg (1.6.0): grün nur bei beobachteter Wiedergabe
  const mw = (x) => card(diagOf({}, Object.assign({ mixing: true, needsAm: false, label: 'Media (CarPlay-Musik)' }, x)), 'Tonweg');
  assert.strictEqual(mw({ status: 'aktiv' }).state, 'ok');
  assert.ok(mw({ status: 'wartet' }).state === 'wait' && /Automatisch/.test(mw({ status: 'wartet' }).hint));
  assert.strictEqual(mw({ status: 'fehler' }).state, 'bad');
  assert.ok(/folgt dem Knopf/.test(card(diagOf({}, { compStep: 0 }), 'Lautstärke').value));
  assert.ok(/noch nicht abgeglichen/.test(card(diagOf({}, { points: 0 }), 'Lautstärke').hint));
  assert.ok(/aus bei Radio/.test(card(diagOf({}, { mixing: false, needsAm: true, skipped: true }), 'Tonweg').value) && !/läuft./.test(diagOf({}, { mixing: false, needsAm: true, skipped: true }).text));
  assert.ok(/Musik sehr leise/.test(card(diagOf({}, { compDb: 14 }), 'Lautstärke').hint));
});

test('BMW-Lautstärkeanzeige: nur wenn jemand am Knopf dreht, nicht bei Ansagen oder eigenem Verbinden', async () => {
  const { am, signals } = fakeAm();
  const r = new CarRoute(signals, quiet, null);
  const realNow = setClock(null); let t = realNow(); setClock(() => t);
  const got = []; r.onTurn = (v) => got.push(v);
  const read = async (v) => { am.vol = v; t += 200; await r._knobTick(); return got.join(); };
  try {
    r.page = true;
    assert.strictEqual(await read(20), '', 'erster Wert ist kein Dreh');
    assert.strictEqual(await read(22), '22', 'auch ohne Ton und ohne Verbindung');
    assert.strictEqual(await read(34), '22', 'großer Sprung macht das Auto');
    r.interrupt = true; assert.strictEqual(await read(33), '22', 'Ansage'); r.interrupt = false;
    r.knobOn = false; r.want('overlay', true); await r._step(); r.knobQuiet = t + 2000;
    assert.strictEqual(await read(35), '22', 'eigenes Verbinden');
    r.page = false; r.want('overlay', false); await r._step(); const n = am.calls.length; await read(36);
    assert.strictEqual(am.calls.length, n, 'Seite zu: nichts abfragen');
  } finally { setClock(realNow); }
});

test('Oberfläche in allen Zuständen: nichts ragt über den Rand, keine leeren Texte', () => {
  const UI = require(path.join(ROOT, 'apps/tomwrks_sound/ui.js'));
  const long = 'Overlay-Mix: verbunden · leiser (Telefon/PDC) · SmartX · 24 kHz · spielt · 12 Aussetzer';
  const states = [];
  for (const wide of [false, true]) for (const mode of [null, 'eco', 'sport', 'sportplus']) for (const enabled of [true, false])
    for (const diag of [null, DIAG_OK, DIAG_BAD, { details: true, model: DIAG_OK.model, lines: Array.from({ length: 30 }, (_, i) => 'Zeile ' + i + ' ' + 'x'.repeat(90)), page: 1 }])
      states.push({ profiles: Profiles.list, profile: 'turbo5', rpm: 7000, redline: 4800, speed: 250, volume: 1, enabled, sport: true, demo: true, mode, wide, diag, audio: { ok: false, text: long } });
  for (const st of states) {
    const limit = st.wide ? 1600 : 1140;
    const g = { rect() {}, rrect() {}, line() {}, arc() {}, text(t, x, y, size, col, align) {
      assert.ok(t !== undefined && t !== null && String(t) !== 'undefined', 'Text undefined');
      const w = String(t).length * size * 0.5, x0 = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
      assert.ok(x0 >= 0 && x0 + w <= limit + 4, 'Text ragt hinaus: ' + JSON.stringify(String(t).slice(0, 40)) + ' bis ' + Math.round(x0 + w) + ' (Grenze ' + limit + ')');
      assert.ok(y > 0 && y <= 520, 'Text außerhalb der Höhe: ' + t);
    } };
    UI.draw(g, st);
  }
});

function levelAt(cfg, params, secs) {
  const s = new Synth(24000); s.configure(Object.assign({ profile: 'turbo4', volume: 0.8, enabled: true }, cfg)); s._setProfile(cfg.profile || 'turbo4');
  const f = new Float32Array(480); let sum = 0, n = 0; const N = Math.round((secs || 3) * 100);
  for (let k = 0; k < N; k++) { s.setParams(params); s.render(f, 240); if (k > N / 2) for (let i = 0; i < 480; i += 2) { sum += f[i] * f[i]; n++; } }
  return Math.sqrt(sum / n);
}

test('Tempo-Lautstärke: bei 130 km/h um die eingestellten dB lauter, in der Stadt gleich, abschaltbar', () => {
  const p = (v) => ({ rpm: 2200, load: 0.3, speed: v });
  const db = (a, b) => 20 * Math.log10(a / b);
  const city4 = levelAt({ speedVol: 4 }, p(40)), city0 = levelAt({ speedVol: 0 }, p(40));
  // bei 50 % Lautstärke (oben begrenzt der Begrenzer, dann wirkt die Anhebung schwächer)
  const hwy4 = levelAt({ speedVol: 4, volume: 0.5 }, p(135)), hwy0 = levelAt({ speedVol: 0, volume: 0.5 }, p(135)), hwy6 = levelAt({ speedVol: 6, volume: 0.5 }, p(135));
  assert.ok(Math.abs(db(city4, city0)) < 0.2, 'Stadt unverändert: ' + db(city4, city0).toFixed(2) + ' dB');
  assert.ok(Math.abs(db(hwy4, hwy0) - 4) < 0.8, 'Autobahn +4 dB: ' + db(hwy4, hwy0).toFixed(2));
  assert.ok(db(hwy6, hwy4) > 1.2, 'Stark lauter als Mittel');
});

test('Startsound: Motor aus -> an spielt Anlassen, Hochdrehen, Leerlauf; aus = kein Ablauf', () => {
  const run = (startSound) => { const s = new Synth(24000); s.configure({ profile: 'supra', volume: 0.8, enabled: true, startSound }); s._setProfile('supra');
    const f = new Float32Array(480); let maxRpm = 0, pk = 0, crank = 0;
    for (let k = 0; k < 400; k++) { const t = k / 100; s.setParams({ rpm: t < 1 ? 0 : 820, load: 0.04, speed: 0 }); pk = Math.max(pk, s.render(f, 240));
      if (t > 1 && t < 4) maxRpm = Math.max(maxRpm, s.rpm); if (t > 1.05 && t < 1.2) crank = Math.max(crank, s.rpm); }
    return { maxRpm, pk, crank, endRpm: s.rpm }; };
  const on = run(true), off = run(false), idle = Profiles.get('supra').idleRpm;
  assert.ok(on.maxRpm > idle * 1.2 && on.maxRpm < idle * 1.6, 'kurzes Hochdrehen: ' + Math.round(on.maxRpm));
  assert.ok(on.crank < 320, 'Anlassen mit Starterdrehzahl: ' + Math.round(on.crank));
  assert.ok(Math.abs(on.endRpm - idle) < 60, 'danach Leerlauf: ' + Math.round(on.endRpm));
  assert.ok(off.maxRpm < idle * 1.15, 'ohne Startsound kein Hochdrehen: ' + Math.round(off.maxRpm));
  assert.ok(on.pk <= 1);
  // läuft der Motor schon, wenn die App startet: kein Startsound
  const s = new Synth(24000); s.configure({ profile: 'supra', volume: 0.8, enabled: true }); s._setProfile('supra');
  const f = new Float32Array(480); let mx = 0;
  for (let k = 0; k < 200; k++) { s.setParams({ rpm: 820, load: 0.04, speed: 0 }); s.render(f, 240); mx = Math.max(mx, s.rpm); }
  assert.ok(mx < idle * 1.15, 'Motor lief schon: kein Startsound');
});

test('Klang-Regler: Bass und Bellen wirken', () => {
  // Bass: Verhältnis 20–140 Hz zu 140–600 Hz (Frequenzanalyse). Der Kompressor hält die Gesamtlautstärke,
  // das Verhältnis Bass/Mitten verschiebt sich – das hört man als mehr oder weniger Bass.
  const lowShare = (cfg) => { const s = new Synth(24000); s.configure(Object.assign({ profile: 'turbo4', volume: 0.5, enabled: true }, cfg)); s._setProfile('turbo4');
    const f = new Float32Array(480), x = [];
    for (let q = 0; q < 300; q++) { s.setParams({ rpm: 1800, load: 0.5, speed: 80 }); s.render(f, 240); if (q > 150) for (let i = 0; i < 480; i += 2) x.push(f[i]); }
    const band = (lo, hi) => { let en = 0; for (let fr = lo; fr < hi; fr += 5) { let re = 0, im = 0; for (let i = 0; i < x.length; i += 2) { const w = 2 * Math.PI * fr * i / 24000; re += x[i] * Math.cos(w); im += x[i] * Math.sin(w); } en += re * re + im * im; } return en; };
    return band(20, 140) / band(140, 600); };
  const lb = lowShare({}), lp6 = lowShare({ bassDb: 6 }), lm6 = lowShare({ bassDb: -6 });
  assert.ok(lp6 > lb * 1.8 && lm6 < lb * 0.55, 'Bass/Mitten: ' + lm6.toFixed(2) + ' < ' + lb.toFixed(2) + ' < ' + lp6.toFixed(2));
  // Bellen: Anteil 250–1200 Hz gegenüber 40–250 Hz steigt deutlich
  const midShare = (cfg) => { const s = new Synth(24000); s.configure(Object.assign({ profile: 'turbo4', volume: 0.4, enabled: true }, cfg)); s._setProfile('turbo4');
    const f = new Float32Array(480), x = [];
    for (let q = 0; q < 300; q++) { s.setParams({ rpm: 3200, load: 0.8, speed: 90 }); s.render(f, 240); if (q > 150) for (let i = 0; i < 480; i += 2) x.push(f[i]); }
    const band = (lo, hi, st) => { let en = 0; for (let fr = lo; fr < hi; fr += st) { let re = 0, im = 0; for (let i = 0; i < x.length; i += 2) { const w = 2 * Math.PI * fr * i / 24000; re += x[i] * Math.cos(w); im += x[i] * Math.sin(w); } en += re * re + im * im; } return en; };
    return band(250, 1200, 6) / band(40, 250, 4); };
  const m50 = midShare({ barkPct: 0.5 }), m150 = midShare({ barkPct: 1.5 });
  assert.ok(m150 > m50 * 1.5, 'Bellen 50 % ' + m50.toFixed(3) + ' vs 150 % ' + m150.toFixed(3));
});

test('Einstellungen der neuen Funktionen vorhanden', () => {
  const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps/tomwrks_sound/app.json'), 'utf8'));
  const by = Object.fromEntries(j.settings.map((x) => [x.key, x]));
  assert.strictEqual(by.speedVol.default, 4); assert.strictEqual(by.startSound.default, true);
  assert.ok(j.settings.filter((x) => !x.hidden && !x.group).length <= 13, 'erste Seite bleibt kurz');
  ['intensity', 'sport', 'loudDb', 'masterDb', 'bassDb', 'subDb', 'react', 'bark', 'rattle'].forEach((k) => assert.ok(!by[k], k + ' ist weg'));
  assert.ok(!by.hiss, 'kein Zischen-Regler mehr');
});

test('Lautstärkeknopf: Drehen gibt den Knopf der Musik (Motorsound stumm, Verbindung frei), nach Ruhe zurück', async () => {
  const { am, signals } = fakeAm();
  const r = new CarRoute(signals, quiet, null);
  const changes = [];
  r.onChange = (a) => changes.push(a);
  r.want('overlay', true);
  await r._step();
  assert.strictEqual(r.state, 'verbunden');
  assert.ok(r.audible(), 'verbunden + CS_CONNECTED = hörbar');
  await r._knobTick();                       // Ausgangswert lesen (nach eigenem Verbinden: kurze Ruhezeit)
  r.knobQuiet = 0;                           // Ruhezeit vorbei
  am.vol = 23;                               // Knopf gedreht
  await r._knobTick();
  assert.ok(r.knobHeld(), 'Knopf gedreht erkannt');
  assert.ok(!r.audible(), 'Motorsound stumm');
  assert.ok(changes.includes(false));
  await r._step();
  assert.strictEqual(am.conns.length, 0, 'Verbindung freigegeben -> Knopf regelt wieder die Musik');
  assert.ok(/Pause/.test(r.state));
  am.vol = 25; await r._knobTick();          // weiter gedreht: bleibt frei
  await r._step();
  assert.strictEqual(am.conns.length, 0);
  r.knobAt = Clock.now() - CarRoute.KNOB_REST_MS - 100;   // Ruhe
  await r._step();
  assert.strictEqual(am.conns.length, 1, 'nach Ruhe wieder verbunden');
  assert.ok(r.audible());
  // Einstellung aus: Drehen ändert nichts (Knopf regelt dann den Motorsound, wie im Auto vorgesehen)
  r.setKnob(false); r.knobQuiet = 0; am.vol = 30; await r._knobTick(); await r._step();
  assert.ok(!r.knobHeld() && am.conns.length === 1);
});

test('Hörbar erst ab CS_CONNECTED (Auto braucht ~6 s); verlorene Verbindung sofort stumm', async () => {
  const { am, signals } = fakeAm({ state: 1 });  // CS_CONNECTING
  const r = new CarRoute(signals, quiet, null);
  r.want('overlay', true);
  await r._step();
  assert.ok(r.conn && !r.audible(), 'verbindet noch: stumm');
  am.conns.forEach((c) => { c.connectionState = 2; });
  r.lastVerify = 0; await r._step();
  assert.ok(r.audible(), 'jetzt verbunden: hörbar');
  am.conns = [];                              // CarPlay-Navi übernimmt den Overlay-Platz
  await r._pollDuck();
  assert.ok(!r.conn && !r.audible(), 'Verbindung weg -> stumm, bis neu verbunden');
  await r._step();
  assert.ok(r.conn, 'gleich neu verbunden (kurze Wartezeit)');
  // ohne CS_CONNECTED-Meldung: spätestens nach AUDIBLE_AFTER_MS hörbar
  const r2 = new CarRoute(fakeAm({ state: 1 }).signals, quiet, null);
  r2.want('overlay', true); await r2._step();
  r2.conn.at = Clock.now() - CarRoute.AUDIBLE_AFTER_MS - 10;
  assert.ok(r2.audible());
  // Wege ohne Audiomanager sind immer hörbar
  const r3 = new CarRoute(fakeAm().signals, quiet, null); r3.want('mixCarplay', true);
  assert.ok(r3.audible());
});

test('Synth: hold blendet weich aus und wieder ein, ohne Knacken', () => {
  const s = new Synth(24000); s.configure({ profile: 'turbo4', volume: 0.8, enabled: true }); s._setProfile('turbo4');
  const f = new Float32Array(480), out = [];
  for (let k = 0; k < 300; k++) { if (k === 100) s.configure({ hold: true }); if (k === 200) s.configure({ hold: false });
    s.setParams({ rpm: 2500, load: 0.4, speed: 80 }); s.render(f, 240); for (let i = 0; i < 480; i += 2) out.push(f[i]); }
  let held = 0; for (let i = 24000 * 1.6; i < 24000 * 2; i++) held = Math.max(held, Math.abs(out[i]));
  let back = 0; for (let i = 24000 * 2.6; i < 24000 * 3; i++) back = Math.max(back, Math.abs(out[i]));
  assert.ok(held < 0.003 && back > 0.1, 'gehalten ' + held.toFixed(4) + ', zurück ' + back.toFixed(3));
  let step = 0; for (let i = 24000 * 0.95; i < 24000 * 1.3; i++) step = Math.max(step, Math.abs(out[i] - out[i - 1]));
  let ref = 0; for (let i = 24000 * 0.5; i < 24000 * 0.9; i++) ref = Math.max(ref, Math.abs(out[i] - out[i - 1]));
  assert.ok(step <= ref * 1.5, 'kein Sprung beim Ausblenden');
});

test('Motor aus: Drehzahl 0 kommt nur einmal – App sendet bis 2 min weiter, laufender Motor ohne Daten nicht', () => {
  const AudioLink = require(path.join(ROOT, 'apps/tomwrks_sound/audio_link.js'));
  const l = new AudioLink(quiet, 'test');
  const sent = []; l.connected = true; l.send = (m) => { sent.push(m); return true; };
  const realNow = setClock(null); let t = 1e12; setClock(() => t);
  try {
    l.params({ rpm: 0, load: 0, speed: 0, overrun: false, at: t });
    t += 60000; l.lastSend = 0; l._tick();
    assert.ok(sent.length >= 2 && sent[sent.length - 1].rpm === 0, 'Motor aus: Lebenszeichen nach 60 s');
    t += 70000; const n = sent.length; l.lastSend = 0; l._tick();
    assert.strictEqual(sent.length, n, 'nach über 2 min nicht mehr');
    l.params({ rpm: 2500, load: 0.5, speed: 80, overrun: false, at: t });
    t += 3000; const m = sent.length; l.lastSend = 0; l._tick();
    assert.strictEqual(sent.length, m, 'laufender Motor ohne neue Daten: nicht weiter senden (sonst hinge der Ton)');
  } finally { setClock(realNow); }
});

test('Oberfläche im Auto (Kit führt den Bildschirm): kein doppelter Titel, breite Ansicht ist Standard', () => {
  const UI = require(path.join(ROOT, 'apps/tomwrks_sound/ui.js'));
  const texts = [];
  const g = { rect() {}, rrect() {}, line() {}, arc() {}, text(t) { texts.push(String(t)); } };
  UI.draw(g, { profiles: Profiles.list, profile: 'turbo4', rpm: 900, speed: 0, volume: 0.8, enabled: true, own: true, wide: true, audio: { ok: true, text: 'x' } });
  assert.ok(!texts.includes('TomWrks Sound'), 'Titel steht schon im Kopf des Kits');
  const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps/tomwrks_sound/app.json'), 'utf8'));
  const by = Object.fromEntries(j.settings.map((x) => [x.key, x]));
  assert.strictEqual(by.narrow.default, false, 'breite Ansicht ist Standard (neuer Schlüssel, alter gespeicherter Wert greift nicht)');
  assert.ok(!by.wide);
  assert.strictEqual(by.knobMusic.default, true);
  const src = fs.readFileSync(path.join(ROOT, 'apps/tomwrks_sound/main.js'), 'utf8');
  assert.ok(/hideButton\('BTN_PROFILE'\)/.test(src), 'untere Leiste ohne "Sound wechseln"');
  assert.ok(/cv\.clear\(UI\.colors\.bg\)/.test(src), 'ganze Fläche gefüllt (kein grauer Streifen)');
  assert.ok(/cv\.tabInfo = TAB_INFO/.test(src) && /tabs: \['Sound'\]/.test(src), 'eigener Reiter: zurück aus den Einstellungen');
  // im Auto verdeckt der Kopf des Kits die oberen 38 px der Seite: dort darf nichts stehen
  const tops = [];
  const g2 = { rect() {}, rrect(x, y) { if (y > 0) tops.push(y); }, line(x1, y1, x2, y2) { tops.push(Math.min(y1, y2)); },
    arc(cx, cy, r) { tops.push(cy - r - 10); }, text(t, x, y, size) { tops.push(y - size); } };
  for (const diag of [null, DIAG_OK, { details: true, lines: ['a', 'b'], page: 0 }]) UI.draw(g2, { profiles: Profiles.list, profile: 'turbo4', rpm: 900, speed: 0, volume: 0.8,
    enabled: true, own: true, wide: true, sport: true, demo: true, mode: 'sport', diag, audio: { ok: true, text: 'x' } });
  assert.ok(Math.min(...tops) >= 44, 'oberste Kante ' + Math.min(...tops) + ' (muss unter 38 + Rand liegen)');
});

test('Dienst: Profilwechsel kurz vor dem Start des Players geht nicht verloren (24-kHz-Umbau)', () => {
  const eng = new E.Engine({ log() {} });
  eng.configure({ profile: 'turbo4', volume: 0.5, enabled: true });
  eng.synth._setProfile('turbo4'); eng.synth.pending = null;
  eng.configure({ profile: 'v10' });                 // App schickt die Einstellungen ...
  assert.strictEqual(eng.synth.pending, 'v10');
  eng._rebuildSynth(24000);                          // ... dann startet der Player (24-kHz-Kanal)
  assert.strictEqual(eng.synth.cfg.profile, 'v10');
  assert.strictEqual(eng.status().profile, 'v10');
});

test('Lautstärkeknopf: Lautstärke-Sprung des Autos beim Verbinden/Trennen ist kein Knopf (keine Schleife)', async () => {
  const { am, signals } = fakeAm({ volJump: 5 });
  const r = new CarRoute(signals, quiet, null);
  const expire = () => { r.knobQuiet = 0; };
  r.want('overlay', true);
  await r._step();                                    // verbinden -> Auto hebt Senke 1 an
  await r._knobTick(); expire(); await r._knobTick();
  assert.ok(!r.knobHeld() && am.conns.length === 1, 'eigenes Verbinden löst keine Pause aus');
  am.vol += 2; await r._knobTick();                   // echter Knopfdreh
  assert.ok(r.knobHeld(), 'echter Dreh erkannt');
  await r._step();                                    // trennen -> Auto senkt Senke 1
  assert.strictEqual(am.conns.length, 0);
  await r._knobTick();                                // Sprung durchs Trennen: verlängert höchstens die Pause
  r.knobAt = Clock.now() - CarRoute.KNOB_REST_MS - 100;
  await r._step();                                    // wieder verbinden -> Auto hebt an
  assert.strictEqual(am.conns.length, 1, 'nach Ruhe wieder verbunden');
  for (let i = 0; i < 4; i++) { await r._knobTick(); expire(); }
  await r._step();
  assert.ok(!r.knobHeld() && am.conns.length === 1 && r.audible(), 'bleibt verbunden – keine Schleife');
  assert.ok(r.knobIgnored >= 1, 'Sprünge des Autos gezählt (' + r.knobIgnored + ')');
});

test('Lautstärkeknopf: Ansage (großer Sprung oder neue Verbindung) ist kein Dreh – der Sound bleibt', async () => {
  const { am, signals } = fakeAm({ conns: [{ mainConnectionID: 1, sourceID: 12, sinkID: 1024, connectionState: 2 }] });
  const r = new CarRoute(signals, quiet, null);
  r.want('overlay', true);
  await r._step(); await r._pollDuck(); await r._knobTick(); r.knobQuiet = 0;
  am.vol = 9; await r._knobTick();                    // Log aus dem Auto: 34 -> 23
  assert.ok(!r.knobHeld(), 'großer Sprung = Auto');
  am.vol = 20; await r._knobTick();
  assert.ok(!r.knobHeld());
  am.conns.push({ mainConnectionID: 9, sourceID: 77, sinkID: 1024, connectionState: 2 });   // Ansage, kleine Änderung
  am.vol = 18; await r._knobTick();
  assert.ok(!r.knobHeld(), 'neue Verbindung = Ansage');
  r.othersAt = 0; am.vol = 19; await r._knobTick();   // danach ein echter Dreh
  assert.ok(r.knobHeld());
});

test('Synth: Drehzahl kommt nur 10x je Sekunde – der Ton klettert ohne Stufen und ohne Überschwingen', () => {
  const s = new Synth(24000); s.configure({ profile: 'boxer', volume: 0.4, enabled: true, carIdle: 800, carRedline: 4800 }); s._setProfile('boxer');
  const f = new Float32Array(480), v = [];
  const truth = (t) => (t < 1 ? 1500 : t < 4 ? 1500 + 800 * (t - 1) : 3900);
  for (let k = 0; k < 600; k++) { if (k % 10 === 0) s.setParams({ rpm: truth(k / 100), load: 0.5, speed: 60 }); s.render(f, 240); v.push(s.rpm); }
  let jerk = 0; for (let i = 150; i < 390; i++) jerk += Math.abs((v[i] - v[i - 1]) - (v[i - 1] - v[i - 2]));
  assert.ok(jerk / 240 < 3, 'Stufigkeit ' + (jerk / 240).toFixed(1) + ' (ohne Fortschreiben ~7)');
  const lag = s._virtualRpm(truth(3)) - v[300];
  assert.ok(Math.abs(lag) < 60, 'hängt kaum nach: ' + lag.toFixed(0));
  assert.ok(Math.max(...v) - s._virtualRpm(3900) < 120 && Math.abs(v[599] - s._virtualRpm(3900)) < 2, 'kein Überschwingen, ruhiger Endwert');
});

test('Power Four: oben kräftiger als in der Mitte und nicht nur ein Ton', () => {
  const run = (rpm) => { const s = new Synth(24000); s.configure({ profile: 'turbo4', volume: 0.4, enabled: true, carIdle: 800, carRedline: 4800, speedVol: 0 }); s._setProfile('turbo4');
    const f = new Float32Array(4800); let lp = 0, e = 0, lo = 0; const k = 1 - Math.exp(-2 * Math.PI * 130 / 24000);
    for (let i = 0; i < 40; i++) { s.setParams({ rpm, load: 0.9, speed: 60 }); s.render(f, 2400); if (i > 20) for (let j = 0; j < 4800; j += 2) { lp += (f[j] - lp) * k; lo += lp * lp; e += f[j] * f[j]; } }
    return { rms: Math.sqrt(e), low: lo / e }; };
  const m = run(3000), h = run(4500);
  assert.ok(h.rms > m.rms, 'oben lauter: ' + h.rms.toFixed(1) + ' > ' + m.rms.toFixed(1));
  assert.ok(h.low > 0.25, 'Fülle unter der Zündfrequenz: ' + h.low.toFixed(2));
});

test('Autostart: Fahrzeugdienst beim Hochfahren noch nicht bereit – Abo wird wiederholt', async () => {
  const VehicleFeed = require(path.join(ROOT, 'apps/tomwrks_sound/vehicle_feed.js'));
  const real = global.setTimeout, waits = [];
  global.setTimeout = (fn, ms) => { waits.push({ fn, ms }); return { unref() {} }; };
  const settle = async () => { for (let i = 0; i < 6; i++) await new Promise((ok) => setImmediate(ok)); };
  const fire = async (ms) => { const i = waits.findIndex((w) => w.ms === ms); assert.ok(i >= 0, 'Timer ' + ms + ' aus ' + waits.map((w) => w.ms)); waits.splice(i, 1)[0].fn(); await settle(); };
  try {
    const tries = {}, shut = [], h = {};
    const signals = { watch: async (iface, inst, hd) => {
      tries[iface] = (tries[iface] || 0) + 1;
      if (iface === VehicleFeed.IF.FES) return { error: 'Error: no SOME/IP config for x' };
      if (iface === VehicleFeed.IF.CDS && tries[iface] === 1) return { error: 'Error: init timeout', shutdown: () => shut.push('kaputt') };
      if (iface === VehicleFeed.IF.CDS && tries[iface] === 2) throw new Error('boom');
      Object.assign(h, hd);
      return { shutdown: () => shut.push(iface) };
    } };
    const feed = new VehicleFeed(signals, quiet, () => ({ loadSource: 'auto', maxTorque: 400, carIdle: 800 }));
    feed.start(); await settle();
    assert.deepStrictEqual(shut, ['kaputt'], 'halbes Abo aufgeräumt');
    await fire(VehicleFeed.RETRY_MS[0]); await fire(VehicleFeed.RETRY_MS[1]);
    assert.strictEqual(tries[VehicleFeed.IF.CDS], 3, 'bis es klappt');
    assert.strictEqual(tries[VehicleFeed.IF.FES], 1, 'fehlende Schnittstelle nicht wiederholen');
    // steht, liefert aber nie eine Drehzahl -> neu abonnieren; danach Ruhe
    await fire(VehicleFeed.SILENT_MS[0]);
    assert.strictEqual(tries[VehicleFeed.IF.CDS], 4);
    assert.ok(shut.includes(VehicleFeed.IF.CDS), 'altes Abo beendet (keine doppelten Meldungen)');
    h.statusEngineSpeed2({ actualValueRPMEngineCrankshaft: 3200 });
    await fire(VehicleFeed.SILENT_MS[1]);
    assert.strictEqual(tries[VehicleFeed.IF.CDS], 4, 'mit Daten kein weiteres Abo');
    feed.stop();
  } finally { global.setTimeout = real; }
});

test('Autostart: Beenden gibt den Tonweg frei; springende Uhrzeit stört nicht', async () => {
  const { am, signals } = fakeAm();
  const r = new CarRoute(signals, quiet, null);
  r.want('overlay', true); await r._step();
  assert.strictEqual(am.conns.length, 1);
  await r.stop(); await r._step();
  assert.strictEqual(am.conns.length, 0, 'Verbindung getrennt und nicht neu aufgebaut');
  // die Uhrzeit springt (vor und zurück): Tonweg, Fahrdaten und Dienst merken nichts davon
  const f = fakeAm(), r2 = new CarRoute(f.signals, quiet, null), eng = new E.Engine({ log() {} }), real = Date.now;
  try {
    r2.want('overlay', true); await r2._step(); await r2._knobTick();
    eng.configure({ enabled: true, volume: 0.5 }); eng.params({ rpm: 2000, load: 0.5, speed: 50 }); eng._tick();
    for (const jump of [7200000, -7200000, 3000]) {
      Date.now = () => real() + jump;
      await r2._step(); await r2._knobTick(); eng._tick();
      assert.ok(r2.audible() && f.am.conns.length === 1 && !r2.knobHeld(), 'Tonweg nach Sprung ' + jump);
      assert.ok(!eng.synth.stale && eng.late === 0, 'Dienst nach Sprung ' + jump);
    }
  } finally { Date.now = real; }
});

test('Dienst: Python beim Hochfahren noch nicht da – wird später gefunden', () => {
  const src = fs.readFileSync(path.join(ROOT, 'tools/tomwrks-audiod/engine.js'), 'utf8');
  const fn = /function findPython\(\) \{[\s\S]*?\n\}/.exec(src)[0];
  let there = false;
  const find = new Function('findBin', 'fs', 'path', 'process', 'let pythonCache;' + fn + 'return findPython;')(
    (n) => (there && n === 'python3' ? '/x/python3' : null), { readdirSync: () => [], accessSync() { throw new Error('x'); }, constants: fs.constants }, path, { env: {} });
  assert.strictEqual(find(), null);
  there = true;
  assert.strictEqual(find(), '/x/python3');
});

test('Autostart: Paket, Zeiten im Log und in der Diagnose', () => {
  const src = fs.readFileSync(path.join(ROOT, 'apps/tomwrks_sound/main.js'), 'utf8');
  assert.ok(/mark\('app'/.test(src) && /mark\('data'/.test(src) && /mark\('route'/.test(src) && /mark\('play'/.test(src) && /'Start: ' \+ c\.marks/.test(src));
  assert.ok(/host\.app\.on\('shutdown'/.test(src));
  const b = fs.readFileSync(path.join(ROOT, 'kit/tools/build.py'), 'utf8');
  assert.ok(/pkg\['mguAppStartType'\] = 'autostart'/.test(b));
});

test('Dienst: langsames Öffnen des Kanals (nach dem Hochfahren) – kein Stau, keine bleibende Verzögerung', () => {
  const eng = new E.Engine({ log() {} });
  const o = new E.Output(() => {}, () => {}, { device: 'x' });
  let pipe = 0;                                         // was der Player noch nicht gelesen hat (Frames)
  o.child = { stdin: { write: (b) => { pipe += b.length / 2; return pipe < 32768; } } };
  o.fmt = { rate: 24000, ch: 1 }; o.backend = 'x'; o.error = null; o.played = 0; o.gotPos = false; o.sent = 0; o.opened = false;
  eng.out = o;
  eng.synth.configure({ enabled: true, volume: 0.5 });
  const realNow = setClock(null); let t = realNow(); setClock(() => t);
  const run = (ms, player) => { for (let i = 0; i < ms / 10; i++) { t += 10; eng.params({ rpm: 2000, load: 0.5, speed: 50, overrun: false }); eng._tick(); if (player) player(); } };
  try {
    o.startedAt = t; eng.lastTick = t;
    run(20000);                                         // 20 s bis der Kanal offen ist
    assert.ok(pipe <= 24 * (E.FB_LEAD_START + 10), 'nur der Vorlauf wartet: ' + Math.round(pipe / 24) + ' ms');
    assert.ok(eng.status().opening && !eng.status().playing);
    o._open();
    assert.strictEqual(o.openMs, 20000);
    run(3000, () => { pipe = Math.max(0, pipe - 240); o.played = o.sent - pipe; o.gotPos = true; o.blocked = false; });
    const lat = (o.sent - o.played) / 24;
    assert.ok(lat <= E.FB_LEAD_START + 30, 'Verzögerung danach ' + Math.round(lat) + ' ms');
    assert.ok(eng.status().playing && !eng.status().opening);
    // selbst mit Stau (Player ohne Rückmeldung, dann doch): wird wieder abgebaut
    const e2 = new E.Engine({ log() {} }), p = Object.assign(new E.Output(() => {}, () => {}, { device: 'x' }), { fmt: { rate: 24000, ch: 1 }, backend: 'x', error: null, played: 0, gotPos: false, opened: true, openedAt: t, startedAt: t });
    let q = 0; p.child = { stdin: { write: (b) => { q += b.length / 2; return true; } } };
    e2.out = p; e2.synth.configure({ enabled: true }); e2.lastTick = t;
    for (let i = 0; i < 300; i++) { t += 10; e2.params({ rpm: 2000, load: 0.5, speed: 50 }); e2._tick(); }
    assert.ok(q > 24000, 'Takt nach Uhr staut');
    for (let i = 0; i < 600; i++) { t += 10; q = Math.max(0, q - 240); p.played = p.sent - q; p.gotPos = true; e2.params({ rpm: 2000, load: 0.5, speed: 50 }); e2._tick(); }
    assert.ok(q / 24 < E.FB_LEAD_START + 30, 'Stau abgebaut: ' + Math.round(q / 24) + ' ms');
  } finally { setClock(realNow); }
});

test('Dienst: läuft in der CPU-Gruppe der Standarddienste, nicht vor der Bedienoberfläche', () => {
  const u = fs.readFileSync(path.join(ROOT, 'tools/tomwrks-audiod/tomwrks-audiod.service'), 'utf8');
  assert.ok(/^Slice=standard\.slice$/m.test(u) && !/^Nice=-/m.test(u) && /^LimitRTPRIO=10$/m.test(u));
  const py = fs.readFileSync(path.join(ROOT, 'tools/tomwrks-audiod/alsa_play.py'), 'utf8');
  assert.ok(/os\.stat\('\/run\/smartx'\)/.test(py) && !/getpwnam/.test(py), 'Besitzer wie der Ordner');
});

test('Autostart: Audiomanager beim Hochfahren tot – Verbindung wird neu aufgebaut', async () => {
  const { am, signals } = fakeAm();
  let built = 0, dead = true, subs = 0; const proxy = signals.proxy, call = signals.call;
  signals.proxy = async (a, b) => { built++; if (built > 2) dead = false; return proxy(a, b); };
  signals.onAvailable = async () => { subs++; };
  signals.call = async (...x) => { if (dead) throw new Error('Service unavailable for call ' + x[1] + '()'); return call(...x); };
  const r = new CarRoute(signals, quiet, null);
  r.want('overlay', true);
  for (let i = 0; i < 8 && !am.conns.length; i++) { r.nextTry = 0; await r._step(); }
  assert.strictEqual(am.conns.length, 1, 'verbunden nach neuem Aufbau');
  assert.ok(built >= 2 && subs === built, 'Verfügbarkeit je Aufbau abonniert: ' + subs + '/' + built);
});

test('Klang: laut heißt nicht verzerrt – Begrenzer stellt leiser, statt Wellen abzuschneiden', () => {
  const run = (volume, mode, speed) => { const s = new Synth(24000); s.configure({ profile: 'boxer', volume, mode, enabled: true, startSound: false }); s._setProfile('boxer');
    const f = new Float32Array(480), a = new Synth.Biquad().set('hp', 1500, 0.54, 24000), b = new Synth.Biquad().set('hp', 1500, 1.3, 24000); let hi = 0, e = 0, lim = 0, n = 0;
    for (let k = 0; k < 600; k++) { if (k % 6 === 0) s.setParams({ rpm: 1400 + 5 * k, load: 0.85, speed }); s.render(f, 240);
      if (k > 60) for (let i = 0; i < 480; i += 2) { const y = b.run(a.run(f[i])); hi += y * y; e += f[i] * f[i]; if (Math.abs(f[i]) > 0.8) lim++; n++; } }
    return { db: 10 * Math.log10(hi / e), lim: lim / n }; };
  for (const [v, m, sp] of [[0.5, null, 60], [0.6, null, 60], [0.45, 'sport', 130], [1, null, 60]]) {
    const r = run(v, m, sp), clean = run(0.2, m, 60);   // Vergleich: derselbe Klang leise (Sport ist von sich aus offener)
    assert.ok(r.db < clean.db + 2.5, (v * 100) + ' % ' + (m || '') + ': Höhen ' + r.db.toFixed(1) + ' dB, sauber ' + clean.db.toFixed(1));
    if (v <= 0.6) assert.ok(r.lim < 0.2, 'am Begrenzer ' + (100 * r.lim).toFixed(1) + ' %');
  }
});

test('Tonweg: fehlgeschlagenes Trennen wird nachgeholt (sonst bliebe die Musik leise und der Knopf beim Motorsound)', async () => {
  const { am, signals } = fakeAm();
  const call = signals.call; let broken = 0;
  signals.call = async (p, m, x) => { if (m === 'disconnect' && broken-- > 0) throw new Error('timeout'); return call(p, m, x); };
  const r = new CarRoute(signals, quiet, null);
  r.want('overlay', true); await r._step();
  broken = 2; r.want('overlay', false);
  await r._step(); assert.strictEqual(am.conns.length, 1, 'Trennen schlug fehl');
  for (let i = 0; i < 3; i++) { r.sweepAt = 0; await r._step(); }
  assert.strictEqual(am.conns.length, 0, 'nachgeholt'); assert.strictEqual(r.orphans.length, 0);
  // fremde Verbindung mit derselben Nummer bleibt unangetastet
  am.conns.push({ mainConnectionID: 77, sourceID: 12, sinkID: 1024, connectionState: 2 }); r.orphans = [77]; r.sweepAt = 0;
  await r._step(); assert.strictEqual(am.conns.length, 1); assert.strictEqual(r.orphans.length, 0);
  // beim Beenden
  r.want('overlay', true); await r._step(); broken = 1; await r.stop();
  assert.ok(!am.conns.some((c) => c.sourceID === 1048), 'Beenden trennt trotz Fehler');
});

test('Diagnose: Tonquellen vollständig im Log (QR-Log schneidet nach 300 Zeichen ab), einmal je Start', async () => {
  const sources = Array.from({ length: 60 }, (x, i) => ({ sourceID: 1000 + i, name: 'QuelleMitLangemNamen_' + i, sourceClassID: i % 5 }));
  const { signals } = fakeAm({ sources }); const call = signals.call;
  signals.call = async (p, m, x) => { calls.push(m); return call(p, m, x); }; const calls = [];
  const lines = [], r = new CarRoute(signals, { info: (m) => lines.push(m), warn() {} }, null);
  await r.diagLines(); await r.diagLines();
  const all = lines.join(' ');
  sources.forEach((s) => assert.strictEqual(all.split(s.sourceID + ' ' + s.name + ' K').length, 2, s.name));
  assert.ok(lines.every((l) => l.length < 290), 'längste Zeile ' + Math.max(...lines.map((l) => l.length)));
  assert.ok(/AM-Senken/.test(all) && /AM-Verbindungen/.test(all), all.slice(-400));
  assert.ok(!calls.some((m) => /Classes|Properties/.test(m)), 'keine Forschungs-Abfragen mehr');
  const am = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps/tomwrks_sound/app.json'), 'utf8')).signals['org.genivi.am.commandinterface.CommandControl']._methods;
  assert.ok(am.every((m) => /^(connect|disconnect|getList)/.test(m)), 'nur lesen und verbinden, keine Lautstärke setzen');
});

test('App: "background" gibt es nur einmal (der zweite Eintrag gewänne still)', () => {
  const src = fs.readFileSync(path.join(ROOT, 'apps/tomwrks_sound/main.js'), 'utf8');
  assert.strictEqual(src.split(/\n  background\(bg\)/).length - 1, 1);
});

test('Tempo: läuft beim Segeln (Motor aus, keine Drehzahl-Meldungen) weiter', () => {
  const VehicleFeed = require(path.join(ROOT, 'apps/tomwrks_sound/vehicle_feed.js'));
  const h = {};
  const feed = new VehicleFeed({ watch: async (i, n, x) => { Object.assign(h, x); return {}; } }, quiet, () => ({ loadSource: 'auto', maxTorque: 400, carIdle: 800 }));
  feed.start();
  const realNow = setClock(null); let t = 2e12; setClock(() => t);
  try {
    h.statusCarSpeed2({ speedVehicleCentreOfGravity: 80 / 0.015625 });
    h.statusEngineSpeed2({ actualValueRPMEngineCrankshaft: 0 });
    t += 3000; assert.strictEqual(feed.speed(), 80, 'gleichmäßige Fahrt: Wert bleibt');
    h.statusCarSpeed2({ speedVehicleCentreOfGravity: 75 / 0.015625 });
    assert.strictEqual(feed.speed(), 75, 'ohne Drehzahl-Meldung aktuell');
    t += 9000; assert.strictEqual(feed.speed(), 0, 'lange keine Daten');
  } finally { setClock(realNow); }
});

test('Tonweg: veraltete Verbindungsliste wirft eine neue Verbindung nicht weg; Pause wird angezeigt', async () => {
  const { am, signals } = fakeAm();
  const r = new CarRoute(signals, quiet, null);
  r.want('overlay', true); await r._step();
  const call = signals.call; let release;
  signals.call = async (p, m, x) => { if (m !== 'getListMainConnections') return call(p, m, x); await new Promise((ok) => { release = ok; }); return { listConnections: [] }; };
  const poll = r._pollDuck();                          // Abfrage läuft ...
  while (!release) await new Promise((ok) => setImmediate(ok));
  signals.call = call;
  await r._disconnect(); await r._step();              // ... inzwischen getrennt und neu verbunden
  const fresh = r.conn;
  release(); await poll;
  assert.ok(fresh && r.conn === fresh, 'neue Verbindung bleibt');
  r.knobAt = Clock.now(); await r._step(); await r._step();
  assert.ok(/Pause/.test(r.state), 'Zustand in der Pause: ' + r.state);
  // übernommene Verbindung, die noch aufgebaut wird: noch nicht hörbar
  const f2 = fakeAm({ conns: [{ mainConnectionID: 4, sourceID: 1048, sinkID: 1024, connectionState: 1 }] });
  const r2 = new CarRoute(f2.signals, quiet, null); r2.want('overlay', true); await r2._step();
  assert.ok(r2.conn && !r2.audible());
});

test('Dienst: nicht startbarer Player gilt nicht als laufend; Startsound übersteht den Player-Start', async () => {
  const o = new E.Output(() => {}, () => {}, { device: 'smartx:X' });
  const cp = require('child_process'), spawn = cp.spawn;
  cp.spawn = (x, a, y) => spawn(path.join(tmp, 'gibt-es-nicht'), a, y);
  try { o.start(); for (let i = 0; i < 50 && o.child; i++) await new Promise((ok) => setTimeout(ok, 20)); } finally { cp.spawn = spawn; }
  assert.ok(!o.child && /fehlgeschlagen/.test(o.error || ''), String(o.error));
  const eng = new E.Engine({ log() {} });
  eng.synth.offTime = 5; eng.synth.setParams({ rpm: 700, load: 0, speed: 0 });
  assert.strictEqual(eng.synth.startT, 0);
  eng._rebuildSynth(24000);
  assert.strictEqual(eng.synth.startT, 0, 'Startsound läuft weiter');
});

test('Synth: schnell zurück zum laufenden Profil – der angefangene Wechsel wird verworfen', () => {
  const s = new Synth(24000); s.configure({ profile: 'turbo4', enabled: true }); s._setProfile('turbo4');
  s.configure({ profile: 'v10' });
  assert.strictEqual(s.pending, 'v10');
  s.configure({ profile: 'turbo4' });                 // noch vor dem Ausblenden zurück
  assert.strictEqual(s.pending, null);
  const f = new Float32Array(4800);
  for (let k = 0; k < 20; k++) { s.setParams({ rpm: 2000, load: 0.3, speed: 50 }); s.render(f, 2400); }
  assert.strictEqual(s.cfg.profile, 'turbo4', 'es bleibt der gewählte Sound');
});

test('Dienst: Ton während des Testsounds eingeschaltet bleibt danach an', () => {
  const eng = new E.Engine({ log() {} });
  eng.configure({ profile: 'turbo4', enabled: false });
  eng.test();
  eng._tick();                                        // Test hebt "Stumm" auf
  assert.ok(eng.synth.cfg.enabled && eng._testUnmuted);
  eng.configure({ enabled: true });                   // Nutzer schaltet den Ton an
  eng.testUntil = 0; eng._tick();                     // Test vorbei
  assert.ok(eng.synth.cfg.enabled, 'nicht wieder stumm');
  // ohne Einschalten: nach dem Test wieder stumm wie vorher
  eng.configure({ enabled: false }); eng.test(); eng._tick(); eng.testUntil = 0; eng._tick();
  assert.ok(!eng.synth.cfg.enabled);
  eng.stop();
});

test('App: Tool älter als die App wird angezeigt', () => {
  const src = fs.readFileSync(path.join(ROOT, 'apps/tomwrks_sound/main.js'), 'utf8');
  const m = /function olderVersion\(a, b\) \{[\s\S]*?\n\}/.exec(src);
  const olderVersion = new Function(m[0] + '; return olderVersion;')();
  assert.ok(olderVersion('1.0.4', '1.0.5') && olderVersion('1.0.9', '1.0.10') && !olderVersion('1.0.5', '1.0.5') && !olderVersion('1.1.0', '1.0.9'));
  assert.ok(/veraltet – bitte auf/.test(src));
});

test('Profile: Namen, Bauart, Umstellung gelöschter Sounds', () => {
  const names = Profiles.list.map((p) => p.name);
  assert.deepStrictEqual(names, ['XTREME', 'Power Four', 'Supra', 'B58', 'B58 Brutal', 'Flat Four', 'Flat Six', 'Rally Five', 'Muscle V8', 'V8 Brutal', 'Track V10', 'Grand V12', 'Custom', 'Cinema', 'Raumschiff', 'Düsenjet', '8-Bit', 'Orgel', 'Furzmobil', 'Kater', 'Wankel', 'Traktor']);
  assert.ok(!/turbo/i.test(Profiles.list.map((p) => p.name + p.desc).join()), 'kein "Turbo" in Namen und Beschreibungen');
  const UI = require(path.join(ROOT, 'apps/tomwrks_sound/ui.js'));
  const texts = [];
  const g = { rect() {}, rrect() {}, line() {}, arc() {}, text(t) { texts.push(String(t)); } };
  UI.draw(g, { profiles: Profiles.list, profile: 'boxer6', rpm: 2950, speed: 87, volume: 0.8, enabled: true, wide: true, audio: { ok: true, text: 'x' } });
  assert.ok(texts.includes('Boxer · 6 Zylinder') && !texts.some((t) => /turbo/i.test(t) && !/^Turbo (an|aus)$/.test(t)), 'Bauart: ' + texts.filter((t) => /Zylinder/.test(t)));
  // Mitte des Drehzahlmessers: Tempo, keine ausgeschriebene Drehzahl
  assert.ok(texts.includes('87') && texts.includes('km/h') && !texts.some((t) => /2950|1\/min/.test(t)), texts.join('|'));
  const app = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps/tomwrks_sound/app.json'), 'utf8'));
  const ps = app.settings.find((x) => x.key === 'profile');
  assert.deepStrictEqual(ps.options.map((o) => o[0]), Profiles.ids);
  assert.deepStrictEqual(ps.aliases, { diesel4: 'turbo4', turbo4s: 'turbo4' }, 'gelöschte Sounds werden umgestellt');
  assert.strictEqual(app.screens[0].barEqual, true, 'untere Leiste: gleich große Knöpfe');
});

test('Lautstärkeknopf: Weiterdrehen nach dem Trennen hält die Pause (Sound kommt nicht mitten im Drehen zurück)', async () => {
  const { am, signals } = fakeAm();
  const r = new CarRoute(signals, quiet, null);
  r.want('overlay', true);
  await r._step(); await r._knobTick(); r.knobQuiet = 0;
  am.vol = 24; await r._knobTick();                   // erster Dreh
  await r._step();                                    // Verbindung frei -> Beruhigungszeit beginnt
  assert.strictEqual(am.conns.length, 0);
  await r._knobTick();                                // Zustand "getrennt" gemerkt (Beruhigung läuft)
  assert.ok(Clock.now() < r.knobQuiet, 'Beruhigung läuft');
  r.knobAt = Clock.now() - 600;                        // 0,6 s nach dem ersten Dreh ...
  am.vol = 27; await r._knobTick();                   // ... wird weiter gedreht
  assert.ok(Clock.now() - r.knobAt < 100, 'Weiterdrehen zählt auch während der Beruhigung');
  await r._step();
  assert.strictEqual(am.conns.length, 0, 'bleibt frei, solange gedreht wird');
});

test('Lautstärkeknopf: Auto ohne Verbindungszustand – Drehen wird trotzdem erkannt, sobald der Ton hörbar ist', async () => {
  const { am, signals } = fakeAm();
  const r = new CarRoute(signals, quiet, null);
  r.want('overlay', true);
  await r._step();
  am.conns.forEach((c) => { delete c.connectionState; });
  r.connState = null; r.conn.at = Clock.now() - CarRoute.AUDIBLE_AFTER_MS - 10;
  assert.ok(r.audible(), 'nach 8 s hörbar');
  await r._knobTick(); r.knobQuiet = 0;
  am.vol = 23; await r._knobTick();
  assert.ok(r.knobHeld(), 'Dreh erkannt, Knopf gehört der Musik');
});

// ---- Mischen in den Musikstrom ------------------------------------------------
/** Ringpuffer-Datei wie von SmartX (Intel IasAudioRingBufferReal), Kopf bei off. */
function ringFile(dir, channel, o) {
  o = Object.assign({ off: 840, per: 256, num: 4, ch: 2, fmt: 2, r: 0, w: 0, lvl: 0, base: 1024, name: true, twice: false }, o);
  const ss = o.fmt === 2 ? 2 : 4, b = Buffer.alloc(o.base + o.per * o.num * o.ch * ss + 512);
  if (o.name) b.write('smartx_' + channel + '_p_ringbuffer_ringBufferReal', 100, 'latin1');
  const head = (off) => {
    [o.per, o.num, o.ch, 0, o.r, o.w, o.fmt, ss, o.lvl].forEach((v, i) => b.writeUInt32LE(v, off + i * 4));
    b[off + 36] = 1; b[off + 37] = 1;
    b.writeUInt32LE((o.base - off - 40) >>> 0, off + 40); b.writeInt32LE(o.base - off - 40 < 0 ? -1 : 0, off + 44);
  };
  head(o.off); if (o.twice) head(o.off - 400);
  const f = path.join(dir, 'smartx_' + channel + '_p_ringbuffer');
  fs.writeFileSync(f, b);
  return { file: f, set(off, v) { const fd = fs.openSync(f, 'r+'), x = Buffer.alloc(4); x.writeUInt32LE(v, 0); fs.writeSync(fd, x, 0, 4, off); fs.closeSync(fd); }, o };
}

test('Musik-Mix: Ringpuffer wird erkannt (auch Kopf nach den Daten), Fremdes und Mehrdeutiges nicht', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tomwrks-ring-'));
  const old = process.env.TOMWRKS_SHM_DIR; process.env.TOMWRKS_SHM_DIR = dir;
  try {
    const look = (o, set) => { const r = ringFile(dir, 'C', o); if (set) set(r); const p = new E.MixProbe('C'); p.poll(5000); const s = p.state(5000); p._close(); return s; };
    assert.strictEqual(look({}).ring, '4x256 2ch s16');
    assert.strictEqual(look({ fmt: 1, per: 192 }).ring, '4x192 2ch f32');
    assert.strictEqual(look({ off: 1024 + 4096 + 64, base: 1024 }).ring, '4x256 2ch s16', 'Zeiger nach hinten');
    assert.ok(/Name fehlt/.test(look({ name: false }).err));
    assert.ok(/2 Treffer/.test(look({ twice: true }).err));
    assert.ok(/0 Treffer/.test(look({ ch: 0 }).err));
    assert.ok(/0 Treffer/.test(look({ w: 5000 }).err), 'Position außerhalb');
    assert.ok(/0 Treffer/.test(look({}, (r) => r.set(r.o.off + 40, 99999999)).err), 'Daten außerhalb der Datei');
    fs.unlinkSync(path.join(dir, 'smartx_C_p_ringbuffer'));
    const p = new E.MixProbe('C'); p.poll(5000);
    assert.deepStrictEqual(p.state(5000), { alive: false, err: 'ENOENT', ring: null });
  } finally { if (old === undefined) delete process.env.TOMWRKS_SHM_DIR; else process.env.TOMWRKS_SHM_DIR = old; }
});

test('Musik-Mix: "läuft" nur, solange sich die Schreibposition bewegt; neu angelegter Kanal wird wiedergefunden', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tomwrks-ring-'));
  const old = process.env.TOMWRKS_SHM_DIR; process.env.TOMWRKS_SHM_DIR = dir;
  try {
    const r = ringFile(dir, 'C', {});
    const p = new E.MixProbe('C');
    let t = 10000;
    for (let i = 0; i < 20; i++) { t += 40; p.poll(t); }
    assert.ok(!p.state(t).alive, 'steht');
    for (let i = 0; i < 20; i++) { t += 40; r.set(r.o.off + 20, (i * 256) % 1024); p.poll(t); }
    assert.ok(p.state(t).alive, 'läuft');
    for (let i = 0; i < 20; i++) { t += 40; p.poll(t); }
    assert.ok(!p.state(t).alive, 'steht wieder');
    p._close(); fs.unlinkSync(r.file);
    t += 1100; p.poll(t);
    assert.strictEqual(p.state(t).ring, null);
    const r2 = ringFile(dir, 'C', { per: 480, base: 4096 });
    t += 1100; p.poll(t);
    assert.strictEqual(p.state(t).ring, '4x480 2ch s16');
    r2.set(r2.o.off + 20, 480); t += 40; p.poll(t);
    assert.ok(p.state(t).alive);
    p._close();
  } finally { if (old === undefined) delete process.env.TOMWRKS_SHM_DIR; else process.env.TOMWRKS_SHM_DIR = old; }
});

test('Musik-Mix: Player-Aufruf, Format 24 kHz Stereo, Dienst beobachtet nur verlangte Kanäle', () => {
  assert.deepStrictEqual(E.formatOf('mix:CarPlayMain_CF_48_STEREO'), { rate: 24000, ch: 2 });
  assert.ok(E.isSmartx('mix:X') && E.isMix('mix:X') && !E.isMix('plug:smartx:X'));
  assert.strictEqual(E.resolveSmartx('mix:X', []), 'mix:X');
  const eng = new E.Engine({ log() {} });
  assert.strictEqual(eng.status().mix, null);
  eng.configure({ mixProbe: ['CarPlayMain_CF_48_STEREO', '../../etc/passwd'] });
  assert.deepStrictEqual(Object.keys(eng.status().mix), ['CarPlayMain_CF_48_STEREO']);
  eng.configure({ volume: 0.4 });
  assert.strictEqual(eng.probes.length, 1, 'Einstellungen ohne mixProbe ändern nichts');
  eng.configure({ mixProbe: [] });
  assert.ok(eng.status().mix === null && !eng.probeTimer);
});

test('Tonweg "auto": CarPlay-Musik -> Mix ohne Audiomanager-Verbindung, Pause/Radio -> Overlay', async () => {
  const { am, signals } = fakeAm();
  const r = new CarRoute(signals, quiet, null);
  const realNow = setClock(null); let t = realNow(); setClock(() => t);
  const CH = 'CarPlayMain_CF_48_STEREO';
  const run = async (ms, alive, err) => {
    for (let i = 0; i < ms / 500; i++) {
      t += 500;
      const id = r.pick('auto', { [CH]: { alive, err: null, ring: '4x256 2ch s16' } }, err);
      r.want(id, true); await r._step(); await new Promise((ok) => setImmediate(ok));
    }
    return r.pickId;
  };
  const own = () => am.conns.filter((c) => c.sourceID === 1048).length;
  try {
    am.conns.push({ mainConnectionID: 7, sourceID: 266, sinkID: 1024, connectionState: 2 });
    assert.strictEqual(await run(1000, false), 'overlay'); await run(1000, false);
    assert.strictEqual(own(), 1, 'ohne laufende Musik: Overlay');
    assert.strictEqual(await run(3000, true), 'mixCarplay');
    assert.strictEqual(own(), 0, 'im Mix keine eigene Verbindung: Knopf und Lautstärke bleiben bei der Musik');
    assert.ok(r.audible() && !r.knobHeld());
    am.calls.length = 0; await run(10000, true);
    assert.ok(!am.calls.some((c) => /^connect/.test(c)), 'verbindet im Mix nichts');
    // Knopf: 20 Schritte – keine Pause, keine Verbindung
    for (let i = 0; i < 20; i++) { am.vol++; t += 200; await r._knobTick(); }
    assert.ok(!r.knobHeld() && r.knobTurns === 0);
    assert.strictEqual(await run(1000, false), 'mixCarplay', 'kurze Lücke zwischen zwei Titeln');
    assert.strictEqual(await run(500, true), 'mixCarplay');
    assert.strictEqual(await run(4000, false), 'overlay', 'Pause: Overlay');
    assert.strictEqual(own(), 1);
    await run(3000, true);
    assert.strictEqual(r.pickId, 'mixCarplay');
    // Radio gewählt: sofort Overlay, auch wenn der Ringpuffer noch läuft
    am.conns = am.conns.filter((c) => c.sourceID !== 266); am.conns.push({ mainConnectionID: 8, sourceID: 1, sinkID: 1024, connectionState: 2 });
    assert.strictEqual(await run(3000, true), 'overlay');
    // zurück, dann schlägt das Mischen fehl: eine Weile Overlay, danach neuer Versuch
    am.conns = am.conns.filter((c) => c.sourceID !== 1); am.conns.push({ mainConnectionID: 9, sourceID: 266, sinkID: 1024, connectionState: 2 });
    await run(4000, true); assert.strictEqual(r.pickId, 'mixCarplay');
    await run(500, true, 'mmap'); assert.strictEqual(await run(30000, true), 'overlay');
    assert.strictEqual(await run(40000, true), 'mixCarplay');
    // Telefon: beim Mischen weiterhin leiser
    am.conns.push({ mainConnectionID: 10, sourceID: 256, sinkID: 1024, connectionState: 2 }); r.srcNames[256] = 'HFPSource_1';
    await run(3000, true); assert.ok(r.ducked);
  } finally { setClock(realNow); }
  assert.strictEqual(new CarRoute(signals, quiet, null).pick('auto', null), 'overlay', 'alter Dienst ohne Musik-Mix');
  assert.strictEqual(new CarRoute(signals, quiet, null).pick('overlayOnly', null), 'overlay');
  assert.strictEqual(new CarRoute(signals, quiet, null).pick('carlifeNav', null), 'overlay', 'alter Testweg');
  const app = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps/tomwrks_sound/app.json'), 'utf8')).settings.filter((x) => x.key === 'route')[0];
  assert.strictEqual(app.default, 'media'); assert.strictEqual(app.aliases.overlay, 'overlayOnly');
  ['overlayMain', 'carlifeMain', 'carplay', 'alsa', 'direct', 'carlife', 'carlifeNav'].forEach((k) => assert.strictEqual(app.aliases[k], 'auto', k));
  app.options.forEach((o) => assert.ok(CarRoute.setting(o[0]), o[0]));
});

test('Ausgleich: Motorsound bleibt beim Drehen gleich laut; Ansagen zählen nicht', async () => {
  const { am, signals } = fakeAm();
  const r = new CarRoute(signals, quiet, null);
  const realNow = setClock(null); let t = realNow(); setClock(() => t);
  const got = []; r.onComp = (d) => got.push(d);
  const tick = async (ms) => { for (let i = 0; i < ms / 200; i++) { t += 200; await r._knobTick(); if (i % 5 === 0) { await r._step(); await new Promise((ok) => setImmediate(ok)); } } };
  try {
    am.conns.push({ mainConnectionID: 7, sourceID: 266, sinkID: 1024, connectionState: 2 });
    r.setComp(1); r.auto = true; r.want('mixCarplay', true);
    am.vol = 25; await tick(3000);
    assert.strictEqual(r.compDb(), 0, 'bei der Bezugslautstärke unverändert');
    am.vol = 28; await tick(400);
    assert.strictEqual(r.compDb(), -3, 'lauter gedreht: sofort gegengeregelt');
    am.vol = 20; await tick(400); assert.strictEqual(r.compDb(), -3, 'großer Sprung: erst nach einer Weile');
    await tick(CarRoute.COMP_STABLE_MS + 400); assert.strictEqual(r.compDb(), 5);
    am.vol = 0; await tick(CarRoute.COMP_STABLE_MS + 400); assert.strictEqual(r.compDb(), 14, 'nach oben begrenzt');
    am.vol = 25; await tick(CarRoute.COMP_STABLE_MS + 400);
    // Navi-Ansage: das Auto zeigt deren Lautstärke
    am.conns.push({ mainConnectionID: 8, sourceID: 285, sinkID: 1024, connectionState: 2 }); am.vol = 21;
    await tick(8000); assert.strictEqual(r.compDb(), 0, 'Ansage ändert nichts');
    am.conns = am.conns.filter((c) => c.sourceID !== 285); am.vol = 25; await tick(4000);
    assert.strictEqual(r.compDb(), 0);
    assert.ok(!r.knobHeld() && !am.conns.some((c) => c.sourceID === 1048), 'keine Pause, keine eigene Verbindung');
    r.setComp(0); assert.strictEqual(r.compDb(), 0);
    am.vol = 10; await tick(6000); assert.strictEqual(r.compDb(), 0, 'aus: folgt dem Knopf');
    assert.ok(got.length >= 4);
  } finally { setClock(realNow); }
});

test('Abgleich: Nachstellen gilt bei dieser Lautstärke, dazwischen Linien; bleibt gespeichert', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tomwrks-cal-'));
  const { signals } = fakeAm();
  const r = new CarRoute(signals, quiet, dir);
  r.setComp(1); assert.ok(!r.calAdjust(1), 'ohne bekannte Lautstärke nichts tun');
  r._setVol(25); r.calStart(); assert.strictEqual(r.compDb(), 0);
  r._setVol(35); r.calAdjust(1); r.calAdjust(1); r.calAdjust(-0.5);
  assert.strictEqual(r.compDb(), -10 + 1.5);
  r._setVol(30); assert.strictEqual(r.compDb(), -5 + 0.75, 'dazwischen');
  r._setVol(25); assert.strictEqual(r.compDb(), 0, 'der Anfang bleibt');
  r._setVol(39); assert.strictEqual(r.compDb(), -14 + 1.5, 'außerhalb wie am Rand');
  r._setVol(36); r.calAdjust(2); assert.deepStrictEqual(Object.keys(r.curve), ['25', '36'], 'Nachbarpunkt ersetzt');
  const r2 = new CarRoute(signals, quiet, dir); r2.setComp(1); r2._setVol(36);
  assert.strictEqual(r2.compDb(), r.compDb(), 'nach Neustart noch da');
  r2.setComp(1.3); assert.deepStrictEqual(r2.curve, {}, 'andere Stärke: neuer Abgleich');
  fs.writeFileSync(path.join(dir, 'tomwrks_volume.json'), '{"points":{"a":1,"30":"x","31":99,"32":2}}');
  assert.deepStrictEqual(new CarRoute(signals, quiet, dir).curve, { 32: 2 }, 'kaputte Werte fallen weg');
  r.resetCurve(); assert.deepStrictEqual(r.curve, {});
});

test('Ausgleich: Auto meldet Änderungen selbst -> sofort; fehlende Meldungen stören nicht', async () => {
  const { am, signals } = fakeAm();
  const subs = {};
  signals.on = async (p, n, fn) => { if (n !== 'volumeChanged') throw new Error('not found'); subs[n] = fn; };
  const r = new CarRoute(signals, quiet, null);
  am.conns.push({ mainConnectionID: 7, sourceID: 266, sinkID: 1024, connectionState: 2 });
  r.setComp(1); r.auto = true; r.want('mixCarplay', true); am.vol = 25; await r._knobTick();
  assert.ok(subs.volumeChanged); am.vol = 27; subs.volumeChanged({ sinkID: 1, volume: 27 });
  await new Promise((ok) => setTimeout(ok, 30));
  assert.strictEqual(r.compDb(), -2); assert.strictEqual(r.volEvents, 1);
});

test('Lautstärkeknopf: ohne laufende Musik keine Pause des Motorsounds', async () => {
  for (const [music, seen, pause] of [[null, true, false], [266, true, false], [266, false, true], [1, true, true]]) {
    const { am, signals } = fakeAm();
    const r = new CarRoute(signals, quiet, null);
    if (music) am.conns.push({ mainConnectionID: 7, sourceID: music, sinkID: 1024, connectionState: 2 });
    r.auto = true; r.mixSeen = seen;
    r.want('overlay', true); await r._step(); await r._pollDuck(); await r._knobTick(); r.knobQuiet = 0;
    am.vol = 23; await r._knobTick();
    assert.strictEqual(r.knobHeld(), pause, 'Musikquelle ' + music + ', Musikstrom beobachtet ' + seen);
  }
});

test('Tonweg: Auto wirft die Verbindung immer gleich wieder weg -> seltener versuchen', async () => {
  const { am, signals } = fakeAm({ state: 1 });
  const r = new CarRoute(signals, quiet, null);
  const realNow = setClock(null); let t = realNow(); setClock(() => t);
  try {
    r.want('overlay', true);
    for (let i = 0; i < 240; i++) { t += 500; if (i % 6 === 5) am.conns = []; await r._step(); await new Promise((ok) => setImmediate(ok)); }
    const n = am.calls.filter((c) => /^connect/.test(c)).length;
    assert.ok(n >= 4 && n <= 14, 'Versuche in 2 min: ' + n);
    am.conns = []; r.conn = null; r.nextTry = 0;
    const f = fakeAm(); const r2 = new CarRoute(f.signals, quiet, null); r2.want('overlay', true); await r2._step(); r2._changed();
    f.am.conns = []; await r2._pollDuck(); assert.strictEqual(r2.nextTry, 0, 'war hörbar: sofort neu verbinden');
  } finally { setClock(realNow); }
});

// ---- Gang, Schalteffekt, B58 ---------------------------------------------------------------------------------------------
const VehicleFeed = require(path.join(ROOT, 'apps/tomwrks_sound/vehicle_feed.js'));
const AudioLink = require(path.join(ROOT, 'apps/tomwrks_sound/audio_link.js'));
const rmsOf = (x, a, b) => { let e = 0; for (let i = a; i < b; i++) e += x[i] * x[i]; return Math.sqrt(e / (b - a)); };

/** Fahrzeug-Attrappe: sammelt die Abos des Feeds, damit der Test die Signale selbst einspeisen kann. */
function fakeCar() {
  const h = {};
  const signals = { watch: async (iface, inst, handlers) => { h[iface] = handlers; return { iface, available: true, shutdown() {} }; } };
  const feed = new VehicleFeed(signals, quiet, () => ({ loadSource: 'auto', maxTorque: 400, carIdle: 800 }));
  const IF = VehicleFeed.IF;
  const car = {
    feed, h, shifts: [],
    rpm(r) { h[IF.CDS].statusEngineSpeed2({ actualValueRPMEngineCrankshaft: r * 4 }); },
    speed(k) { h[IF.V2].statusCarSpeed2({ speedVehicleCentreOfGravity: Math.round(k / 0.015625) }); },
    torque(nm) { h[IF.FES].statusActualValueTorque2({ actualValueTorqueCrankshaft: Math.round((nm + 1023.5) / 0.5) }); },
    gear(g, stage) { h[IF.VI].statusGearboxDrive({ statusActualGearDrive: g, statusActualStageDrive: stage || 'D' }); },
    sel(x) { h[IF.VI].DataPowerTrain2({ statusGearSelectionDrive: x }); }
  };
  feed.on('shift', (e) => car.shifts.push(e));
  return car;
}
const settle = () => new Promise((ok) => setTimeout(ok, 20));
/** Last einschwingen lassen (jede Drehzahl-Meldung ist eine Abtastung) */
function loadUp(car, nm, rpm, n) { car.torque(nm); for (let i = 0; i < (n || 8); i++) car.rpm(rpm + i); }

test('Gang: App liest statusGearboxDrive und DataPowerTrain2 (optional in app.json), Anzeige R/N/P/Ziffer', async () => {
  const app = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps/tomwrks_sound/app.json'), 'utf8'));
  const vi = app.signals['de.bmw.infrastructure.VehicleInformation'];
  assert.ok(vi && vi.statusGearboxDrive === 's' && vi.DataPowerTrain2 === 's' && /Gang/.test(vi._optional), 'Signale + _optional');
  const car = fakeCar(); car.feed.start(); await settle();
  assert.strictEqual(car.feed.gear(), '', 'unbekannt, solange nichts kam');
  car.gear('G3'); assert.strictEqual(car.feed.gear(), '3');
  car.gear('N_OR_P', 'P'); assert.strictEqual(car.feed.gear(), 'P');
  car.gear('R', 'R'); assert.strictEqual(car.feed.gear(), 'R');
  car.gear(12, 4); assert.strictEqual(car.feed.gear(), '10', 'Zahlen der Schnittstelle: G10 = 12, Wählhebel D = 4');
  car.feed.stop();
});

test('Gang: Ersatzquelle DataPowerTrain2 nur, solange statusGearboxDrive nichts liefert', async () => {
  const car = fakeCar(); car.feed.start(); await settle();
  car.sel('_4'); assert.strictEqual(car.feed.gear(), '4', 'ohne statusGearboxDrive gilt DataPowerTrain2');
  car.sel(1); assert.strictEqual(car.feed.gear(), 'N');
  car.gear('G2');
  car.sel('_6'); assert.strictEqual(car.feed.gear(), '2', 'statusGearboxDrive hat Vorrang, sobald es liefert');
  car.feed.stop();
});

test('Schalteffekt (App): Hochschalten unter Last löst aus, Runterschalten / ohne Last / aus N nicht', async () => {
  const car = fakeCar(); car.feed.start(); await settle();
  const t0 = Clock.now; let now = t0(); Clock.now = () => now;
  try {
    // Zeit läuft in 100-ms-Schritten, die Drehzahl-Meldungen (Abtastungen) kommen laufend – wie im Auto
    let nm = 300, rp = 3500, kmh = 60;
    const tick = (ms) => { for (let t = 0; t < ms; t += 100) { now += 100; car.speed(kmh); car.torque(nm); car.rpm(rp); } };
    // Seit 1.6.0: Die Gangmeldung kommt im Auto ~0,7 s vor dem Wechsel der Übersetzung (Logfahrt). Ausgelöst wird erst,
    // wenn die Drehzahl wirklich fällt. up(): Gangmeldung, noch 0,3 s gleiche Drehzahl, dann fällt sie um 400 U/min
    const up = (g) => { car.gear(g); tick(300); rp -= 400; tick(100); rp += 400; };
    tick(1000); car.gear('G2');
    assert.strictEqual(car.shifts.length, 0, 'erster gemeldeter Gang: keine Änderung, kein Effekt');
    tick(100); car.gear('G3'); tick(300);
    assert.strictEqual(car.shifts.length, 0, 'Gangmeldung allein: wartet auf den Drehzahlabfall');
    rp -= 400; tick(100); rp += 400;
    assert.strictEqual(car.shifts.length, 1, 'G2 -> G3 unter Last, sobald die Drehzahl fällt');
    const e = car.shifts[0];
    assert.ok(e.strength > 0.5 && e.strength <= 1 && e.from === 2 && e.to === 3, JSON.stringify(e));
    tick(100); up('G4'); assert.strictEqual(car.shifts.length, 1, 'zu kurz hintereinander: nicht gleich nochmal');
    tick(2000); up('G3'); assert.strictEqual(car.shifts.length, 1, 'Runterschalten: kein Effekt');
    tick(2000); up('G4'); assert.strictEqual(car.shifts.length, 2, 'wieder hoch: Effekt');
    // Gangmeldung ohne Drehzahlabfall (z. B. Wandler): nach 1,6 s verworfen, kein später Effekt
    tick(2000); car.gear('G5'); tick(2000); rp -= 400; tick(100); rp += 400;
    assert.strictEqual(car.shifts.length, 2, 'kein Drehzahlabfall in 1,6 s: verworfen');
    // Rollen ohne Last: kein Effekt (die Last der letzten 1,2 s zählt)
    nm = 0; rp = 2500; tick(3000); up('G6');
    assert.strictEqual(car.shifts.length, 2, 'ohne Last kein Effekt');
    // das Moment fällt beim Schalten selbst ab: die Last kurz davor zählt
    nm = 300; rp = 3000; tick(2000); nm = 0; tick(500); up('G7');
    assert.strictEqual(car.shifts.length, 3, 'Last kurz vor dem Gangwechsel zählt');
    // aus N heraus (Gang 0 -> 1) ist kein Hochschalten
    car.gear('N_OR_P', 'N'); tick(3000); nm = 300; tick(1000); up('G1');
    assert.strictEqual(car.shifts.length, 3, 'aus N/P kein Effekt');
    // Stand (kein Tempo): kein Effekt, auch wenn die Last stimmt
    kmh = 0; tick(1000); up('G2'); assert.strictEqual(car.shifts.length, 3, 'im Stand kein Effekt');
  } finally { Clock.now = t0; }
  car.feed.stop();
});

test('Antrieb 50 Hz (1.6.0): Achse dekodiert, Drehzahl zwischen Meldungen fortgeschrieben, nicht beim Schalten', () => {
  const Feed = require(path.join(ROOT, 'apps/tomwrks_sound/vehicle_feed.js'));
  // Rohwerte aus der Logfahrt: 0x0A5E byte-vertauscht = 24074 -> 2654 - 2000 = 654 U/min (bei 84 km/h)
  assert.strictEqual(Feed.axleRpmOf(24074), 654);
  assert.strictEqual(Feed.axleRpmOf(53255), 0, 'Stillstand: 0x07D0 - 2000');
  assert.strictEqual(Feed.axleRpmOf('x'), null); assert.strictEqual(Feed.axleRpmOf(-1), null);
  const h = {};
  const feed = new Feed({ watch: async (iface, i, hs) => { h[iface] = hs; return { shutdown() {} }; } }, { info() {}, warn() {} }, () => ({ loadSource: 'auto', maxTorque: 300, carIdle: 700, predictMs: 0 }));
  let axle = 600;
  const out = []; feed.on('sample', (x) => out.push(Object.assign({ est: feed.interpolating(), truth: axle * 2.94 }, x)));
  const realNow = setClock(null); let t = 1e12; setClock(() => t);
  const swap = (v) => ((v & 0xff) << 8) | ((v >> 8) & 0xff);
  const d4 = (axle, o) => Object.assign({ statusPositiveEngagementPowerTrain: 'VOLLER_KRAFTSCHLUSS_ANTRIEB_RAD', statusInterfaceDriverAssistenceSystemTargetLimit: 'FAHRPEDAL_GETRETEN__KEINE_FAS_MINUS_ANFORDERUNG',
    qualifierActualValueRPMBackAxleRedundant: 'SIGNALWERT_IST_GUELTIG', actualValueRPMBackAxleRedundant: swap(Math.round(axle) + 2000) }, o || {});
  try {
    feed.start();
    const IF = Feed.IF;
    feed.v.speed = 80; feed.v.speedAt = t;
    h[IF.FES].statusActualValueTorque2({ actualValueTorqueCrankshaft: Math.round((150 + 1023.5) * 2) });
    // Beschleunigen im 6. Gang: Motor = 2,94 x Achse; Achse alle 20 ms, Motor alle 120 ms
    for (let i = 0; i < 60; i++) {
      t += 20; axle += 1.2; feed.v.speedAt = t;
      h[IF.PT].WheelMomentDrive4(d4(axle));
      if (i % 6 === 5) h[IF.CDS].statusEngineSpeed2({ actualValueRPMEngineCrankshaft: Math.round(axle * 2.94 * 4) });
    }
    const est = out.filter((x) => x.est);
    assert.ok(out.length > 40, 'Pakete: ' + out.length + ' (statt 10 nur mit der Drehzahl)');
    assert.ok(est.length > 30, 'über die Achse fortgeschrieben: ' + est.length);
    const worst = Math.max(...est.map((x) => Math.abs(x.rpm - x.truth)));
    assert.ok(worst < 15, 'Fehler der Fortschreibung höchstens ' + worst.toFixed(1) + ' U/min');
    // Schaltvorgang: keine Fortschreibung (Übersetzung ändert sich)
    t += 20; h[IF.PT].WheelMomentDrive4(d4(axle, { statusPositiveEngagementPowerTrain: 'TEILWEISER_KRAFTSCHLUSS_ANTRIEB_RAD__AUTOMATISCHER_SCHALTVORGANG_AKTIV' }));
    assert.ok(!feed.interpolating(), 'beim Schalten aus');
    // Pedal losgelassen (Flag): sofort Schub, auch wenn das Moment noch positiv ist
    const before = out[out.length - 1].load;
    t += 20; h[IF.PT].WheelMomentDrive4(d4(axle, { statusInterfaceDriverAssistenceSystemTargetLimit: 'FAHRPEDAL_NICHT_GETRETEN__KEINE_FAS_MINUS_ANFORDERUNG' }));
    assert.ok(out[out.length - 1].overrun && out[out.length - 1].load < before * 0.7, 'Pedal-Flag: Schub sofort, Last fällt (geglättet)');
    // Tempomat/ACC fährt (Fahrer nicht auf dem Pedal, aber Moment angefordert): kein Schub
    t += 20; h[IF.PT].WheelMomentDrive4(d4(axle, { statusInterfaceDriverAssistenceSystemTargetLimit: 'FAHRPEDAL_NICHT_GETRETEN__FAHRERANFORDERUNG_KLEINER_FAS_MINUS_SOLLMOMENT_MINUS_TAR' }));
    t += 20; h[IF.FES].statusActualValueTorque2({ actualValueTorqueCrankshaft: Math.round((120 + 1023.5) * 2) });
    assert.ok(!out[out.length - 1].overrun, 'ACC: kein Schub');
    // falsche Kodierung (passt nicht zum Tempo): Achse wird nicht benutzt
    for (let i = 0; i < 60; i++) { t += 20; feed.v.speedAt = t; h[IF.PT].WheelMomentDrive4(d4(3000)); }
    assert.ok(!feed.axleOk, 'Selbstprüfung schaltet die Achse ab');
    feed.stop();
  } finally { setClock(realNow); }
});

test('Runterschalten (1.6.0): Ereignis beim Zwischengas, im Schub Knall nur in Profilen mit Fehlzündungen', () => {
  const Feed = require(path.join(ROOT, 'apps/tomwrks_sound/vehicle_feed.js'));
  const feed = new Feed(null, { info() {}, warn() {} }, () => ({ loadSource: 'auto', maxTorque: 300, carIdle: 700 }));
  const downs = []; feed.on('downshift', (e) => downs.push(e));
  const realNow = setClock(null); let t = 1e12; setClock(() => t);
  try {
    feed.v.speed = 60; feed.v.speedAt = t; feed.v.rpm = 2000; feed.gearNum = 5;
    feed._setGear(4); t += 100; feed._checkShift(t, 1950); t += 100; feed._checkShift(t, 2300);
    assert.strictEqual(downs.length, 1); assert.deepStrictEqual([downs[0].from, downs[0].to], [5, 4]);
  } finally { setClock(realNow); }
  const pops = (id, down) => { const s = new Synth(24000); s.configure({ profile: id, volume: 0.5, enabled: true, backfirePct: 1 }); s._setProfile(id);
    const f = new Float32Array(480); let n = 0;
    for (let q = 0; q < 100; q++) { s.setParams({ rpm: 3500, load: 0, speed: 60, overrun: true, down: q === 60 ? down : 0 }); const b = s.bgEnv; s.render(f, 240); if (s.bgEnv > b + 0.1) n++; }
    return n; };
  assert.ok(pops('b58x', 1) > pops('b58x', 0), 'B58 Brutal knallt beim Zwischengas im Schub');
  assert.strictEqual(pops('turbo4', 1), 0, 'Power Four (ohne Fehlzündungen) nie');
});

test('Audio-Modus Media (1.6.0): nur Medienweg, nie Overlay; Status nur aus Beobachtetem', () => {
  const r = new CarRoute(fakeAm().signals, quiet, null);
  assert.strictEqual(r.pick('media', null), 'mixCarplay', 'ohne Wiedergabe: Medienweg, kein Overlay');
  r.want(r.pickId, true);
  assert.strictEqual(r.status(), 'wartet'); assert.ok(!r.ok()); assert.ok(/Media wartet/.test(r.short()), r.short());
  const alive = { CarPlayMain_CF_48_STEREO: { alive: true, err: null, ring: '4x256 2ch s16' }, AndroidAutoMedia_CF_48_STEREO: { alive: false, err: 'ENOENT' } };
  assert.strictEqual(r.pick('media', alive), 'mixCarplay');
  assert.strictEqual(r.status(), 'aktiv'); assert.ok(r.ok()); assert.ok(/aktiv, Stereo 48 kHz/.test(r.short()), r.short());
  assert.strictEqual(r.pick('media', alive, 'Musikstrom: Kopf geändert'), 'mixCarplay', 'Fehler: kein Wechsel auf Overlay');
  assert.strictEqual(r.status(), 'fehler'); assert.ok(!r.ok());
  // Android Auto spielt: dorthin (nach kurzer Bestätigung)
  const aa = { CarPlayMain_CF_48_STEREO: { alive: false }, AndroidAutoMedia_CF_48_STEREO: { alive: true, err: null } };
  const realNow = setClock(null); let t = 1e12; setClock(() => t);
  try { r.pick('media', aa); t += 700; assert.strictEqual(r.pick('media', aa), 'mixAndroid'); } finally { setClock(realNow); }
  assert.ok(!r.needsAm(), 'Medienweg ohne Audiomanager-Verbindung (CarPlay bleibt unberührt)');
});

test('Overlay-Status: "verbunden" erst mit CS_CONNECTED, nicht schon nach connect()', async () => {
  const { signals, am } = fakeAm();
  am.state = 1;   // CS_CONNECTING
  const r = new CarRoute(signals, quiet, null);
  r.want('overlay', true); await r._step();
  if (r.connState !== 'CS_CONNECTED') { assert.strictEqual(r.status(), 'verbindet'); assert.ok(!r.ok()); assert.ok(/verbindet/.test(r.short()), r.short()); }
  r.connState = 'CS_CONNECTED';
  assert.strictEqual(r.status(), 'verbunden'); assert.ok(r.ok());
});

test('Schalteffekt (App): ohne Gang-Schnittstelle läuft alles wie bisher, kein Effekt, kein Absturz', async () => {
  const h = {};
  const signals = { watch: async (iface, inst, handlers) => { if (iface === VehicleFeed.IF.VI) return { iface, error: 'no SOME/IP config', shutdown() {} }; h[iface] = handlers; return { iface, available: true, shutdown() {} }; } };
  const feed = new VehicleFeed(signals, quiet, () => ({ loadSource: 'auto', maxTorque: 400, carIdle: 800 }));
  const samples = []; feed.on('sample', (s) => samples.push(s));
  feed.start(); await settle();
  h[VehicleFeed.IF.CDS].statusEngineSpeed2({ actualValueRPMEngineCrankshaft: 3000 * 4 });
  assert.ok(samples.length === 1 && samples[0].gear === '' && samples[0].rpm > 2900, JSON.stringify(samples[0]));
  feed.stop();
});

test('Schalteffekt (Link): shift geht genau einmal im params-Paket an den Dienst', () => {
  const link = new AudioLink(quiet, '1.0.0'), sent = [];
  link.connected = true; link.sock = { write: (m) => sent.push(JSON.parse(m)) };
  link.shift(0.9); assert.strictEqual(sent.length, 0, 'ohne Fahrdaten nichts senden');
  link.params({ rpm: 3000, load: 0.9, speed: 60, overrun: false, at: Clock.now() });
  const n = sent.length;
  link.shift(0.9);
  const withShift = sent.filter((m) => m.shift);
  assert.strictEqual(withShift.length, 1);
  assert.deepStrictEqual([withShift[0].op, withShift[0].shift, withShift[0].rpm], ['params', 0.9, 3000]);
  assert.strictEqual(sent.length, n + 1);
  link.params({ rpm: 3010, load: 0.9, speed: 60, overrun: false, at: Clock.now() });
  assert.ok(sent.length === n + 2 && !sent[sent.length - 1].shift, 'danach wieder ohne shift');
  clearInterval(link.timer);
});

test('Schalteffekt (Klang): kurzer Lastabfall, weich zurück – alle Profile ohne NaN, Übersteuern und Knackser', () => {
  const SR = 24000, T = 2.0;           // Schaltvorgang bei t = 2,0 s
  for (const id of Profiles.ids) {
    const run = (shift, effect) => {
      const s = new Synth(SR);
      s.configure({ profile: id, volume: 1, intensity: 0.7, shiftEffect: effect, backfirePct: 0, turboPct: 0 });
      s._setProfile(id); s.pending = null; s._reset();
      const blk = SR / 100, f = new Float32Array(blk * 2), out = new Float32Array(SR * 4); let peak = 0;
      for (let pos = 0; pos + blk <= out.length; pos += blk) {
        const t = pos / SR, p = { rpm: 3200 + 400 * Math.min(t, T) - (t > T ? 900 * Math.min(t - T, 0.3) : 0), load: 1, speed: 70 };
        if (shift && Math.abs(t - T) < 1e-6) p.shift = 1;
        s.setParams(p); peak = Math.max(peak, s.render(f, blk));
        for (let i = 0; i < blk; i++) out[pos + i] = f[i * 2];
      }
      return { out, peak };
    };
    const base = run(false, true), fx = run(true, true), off = run(true, false);
    assert.ok(fx.out.every((v) => v === v), id + ': NaN');
    assert.ok(fx.peak <= 1 && fx.peak > 0.05, id + ': Spitze ' + fx.peak);
    assert.ok(fx.peak <= base.peak + 0.01, id + ': Effekt wird nicht lauter als ohne (' + fx.peak.toFixed(3) + ' vs ' + base.peak.toFixed(3) + ')');
    const w = (x, a, b) => rmsOf(x, Math.round(SR * a), Math.round(SR * b));
    const before = w(fx.out, T - 0.3, T - 0.02), dip = w(fx.out, T + 0.03, T + 0.10), after = w(fx.out, T + 0.9, T + 1.4), ref = w(base.out, T + 0.9, T + 1.4);
    assert.ok(dip < before * 0.6, id + ': Lastabfall zu schwach (' + dip.toFixed(3) + ' vs ' + before.toFixed(3) + ')');
    assert.ok(dip > before * 0.02, id + ': nicht ganz still (' + dip.toFixed(3) + ')');
    assert.ok(Math.abs(after - ref) < ref * 0.12, id + ': danach wieder wie ohne Effekt (' + after.toFixed(3) + ' vs ' + ref.toFixed(3) + ')');
    assert.ok(w(off.out, T + 0.03, T + 0.10) > w(base.out, T + 0.03, T + 0.10) * 0.92, id + ': Einstellung aus -> kein Lastabfall');
    // Knackser: Spitze/RMS im Hochpass je 50 ms rund um den Schaltvorgang (wie im Knackser-Test oben)
    const hp = new Synth.Biquad().set('hp', 1000, 0.7, SR), y = fx.out.map((v) => hp.run(v));
    let worst = 0;
    for (let a = Math.round(SR * (T - 0.3)); a + 1200 <= SR * (T + 1.2); a += 1200) {
      let pk = 0, ss = 0;
      for (let i = a; i < a + 1200; i++) { ss += y[i] * y[i]; if (Math.abs(y[i]) > pk) pk = Math.abs(y[i]); }
      const r = Math.sqrt(ss / 1200); if (r > 1e-5) worst = Math.max(worst, pk / r);
    }
    assert.ok(worst < 8, id + ': Spitzenfaktor ' + worst.toFixed(1) + ' beim Schalten (Knackser?)');
  }
});

test('Schalteffekt (Klang): shift 0, NaN oder Text löst nichts aus', () => {
  const s = new Synth(24000);
  s.configure({ profile: 'b58', volume: 1, shiftEffect: true }); s._setProfile('b58'); s.pending = null; s._reset();
  [0, NaN, 'x', -1, undefined].forEach((v) => { s.setParams({ rpm: 3000, load: 1, speed: 50, shift: v }); assert.strictEqual(s.shiftT, -1, 'shift ' + v); });
  assert.strictEqual(s.shiftG, 1);
});

test('B58: Reihensechser 1-5-3-6-2-4, mehr Bass als Supra, rauer, Standardprofil bleibt Power Four', () => {
  const p = Profiles.get('b58');
  assert.strictEqual(p.id, 'b58'); assert.strictEqual(p.name, 'B58');
  assert.strictEqual(Profiles.DEFAULT, 'turbo4');
  assert.deepStrictEqual(p.layout.map((e) => e[0]), [0, 120, 240, 360, 480, 600], 'sechs Zündungen im Abstand von 120 Grad');
  assert.strictEqual(p.displacement, 3.0);
  const sup = Profiles.get('supra');
  assert.ok(p.boomDb > sup.boomDb && p.boomHz < sup.boomHz && p.rasp > sup.rasp && p.unev > sup.unev && p.vib > sup.vib, 'Bass, Rauheit, Körperschall über Supra');
  const app = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps/tomwrks_sound/app.json'), 'utf8'));
  const ps = app.settings.find((x) => x.key === 'profile');
  assert.ok(ps.options.some((o) => o[0] === 'b58'));
  assert.strictEqual(ps.default, 'turbo4');
  // Klang: Anteil unter 120 Hz höher als beim Supra, gleiche Fahrt
  const low = (id) => {
    const x = drive(id, 24000, 3, (t) => ({ rpm: 1500 + 500 * t, load: 0.7, speed: 60 })).out.subarray(24000);
    let lo = 0, tot = 0;
    for (let f = 25; f < 3000; f *= 1.05) {
      let re = 0, im = 0;
      for (let i = 0; i < x.length; i += 2) { const w = 2 * Math.PI * f * i / 24000; re += x[i] * Math.cos(w); im += x[i] * Math.sin(w); }
      const e = re * re + im * im; tot += e; if (f < 120) lo += e;
    }
    return lo / tot;
  };
  assert.ok(low('b58') > low('supra'), 'Bassanteil B58 ' + low('b58').toFixed(3) + ' vs Supra ' + low('supra').toFixed(3));
});

test('B58: Leerlauf bis Abregeln und Schub – kein NaN, kein Übersteuern, nichts Schrilles, Pegel wie die anderen', () => {
  const fn = (t) => t < 1 ? { rpm: 800, load: 0.04, speed: 0 } : t < 6 ? { rpm: 1000 + 3800 * (t - 1) / 5, load: 1, speed: 20 + 90 * (t - 1) / 5 } : { rpm: 4800 - 3000 * (t - 6) / 2, load: 0, overrun: true, speed: 100 };
  const r = drive('b58', 24000, 8, fn), sup = drive('supra', 24000, 8, fn);
  assert.ok(r.out.every((v) => v === v), 'NaN');
  assert.ok(r.peak <= 1 && r.peak > 0.2, 'Spitze ' + r.peak);
  assert.ok(bandShare(r.out.subarray(24000 * 5, 24000 * 5 + 4800), 24000, 2000) < 0.08, 'schrill');
  const wot = rmsOf(r.out, 24000 * 4, 24000 * 6), refW = rmsOf(sup.out, 24000 * 4, 24000 * 6);
  assert.ok(wot > refW * 0.7 && wot < refW * 1.4, 'Pegel B58 ' + wot.toFixed(3) + ' vs Supra ' + refW.toFixed(3));
});

test('Oberfläche: Gang groß neben dem Drehzahlmesser, alle Profile passen auf die Seite', () => {
  const UI = require(path.join(ROOT, 'apps/tomwrks_sound/ui.js'));
  const calls = [];
  const g = { rect() {}, rrect() {}, line() {}, arc() {}, text(t, x, y, size, col, al, w) { calls.push({ t: String(t), size, w }); } };
  UI.draw(g, { profiles: Profiles.list, profile: 'b58', rpm: 3000, speed: 87, gear: '4', volume: 0.8, enabled: true, wide: true, audio: { ok: true, text: 'x' } });
  const gear = calls.find((c) => c.w === 'gear');
  // (seit 1.4.0 kleinerer Drehzahlmesser: darunter der große Ein/Aus-Knopf)
  assert.ok(gear && gear.t === '4' && gear.size >= 76, 'Gang als große Ziffer in der Gang-Schrift');
  assert.ok(calls.some((c) => c.t === '87') && calls.some((c) => c.t === 'km/h'));
  calls.length = 0;
  UI.draw(g, { profiles: Profiles.list, profile: 'b58', rpm: 0, speed: 0, gear: '', volume: 0.8, enabled: true, wide: false, audio: { ok: true, text: 'x' } });
  assert.strictEqual(calls.find((c) => c.w === 'gear').t, '-', 'unbekannt: Strich (die Gang-Schrift kennt keinen Gedankenstrich)');
  // die Gang-Schrift des Kits hat alle Zeichen, die wir ihr geben
  const codes = Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, 'kit/runtime/fonts/gear.json'), 'utf8')).sizes[0].glyphs).map(Number);
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'N', 'R', 'P', '-'].forEach((ch) => assert.ok(codes.indexOf(ch.charCodeAt(0)) >= 0, 'Gang-Schrift hat "' + ch + '"'));
  const chips = UI.hits(Profiles.list, true).filter((h) => h.act === 'profile');
  assert.strictEqual(chips.length, 11);
  const per = chips.filter((c) => c.y === chips[0].y).length;
  chips.forEach((c, i) => { assert.ok(c.y + c.h <= 516 && c.h >= 70, c.key); if (i >= per) assert.ok(c.y >= chips[i - per].y + chips[i - per].h, 'Reihen überlappen nicht'); });
});

test('Node 8: Dateien von App und Dienst nutzen keine neuere Syntax (?., ??, catch ohne Bindung, ||=)', () => {
  const bad = [];
  for (const d of ['apps/tomwrks_sound', 'tools/tomwrks-audiod']) for (const f of fs.readdirSync(path.join(ROOT, d))) {
    if (!/\.js$/.test(f)) continue;
    const lines = fs.readFileSync(path.join(ROOT, d, f), 'utf8').split('\n').map((l) => l.replace(/\/\/.*$/, '').replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g, "''"));
    lines.forEach((l, i) => { if (/\?\.[A-Za-z_$(\[]|[^?]\?\?[^?]|catch\s*\{|\|\|=|&&=/.test(l)) bad.push(d + '/' + f + ':' + (i + 1) + ': ' + l.trim()); });
  }
  assert.deepStrictEqual(bad, []);
});

test('Repository: kein BMW-SDK, IDs und Manifeste stimmen, jedes gelesene Signal steht in app.json', () => {
  assert.ok(!fs.existsSync(path.join(ROOT, 'oap-sdk')) && !fs.existsSync(path.join(ROOT, 'dist')));
  const gi = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8').split('\n').map((l) => l.trim());
  assert.ok(gi.indexOf('oap-sdk') >= 0 && gi.indexOf('dist/') >= 0, '.gitignore: oap-sdk und dist/');
  const app = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps/tomwrks_sound/app.json'), 'utf8'));
  const tool = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/tomwrks-audiod/component.json'), 'utf8'));
  const repo = JSON.parse(fs.readFileSync(path.join(ROOT, 'mgu-repo.json'), 'utf8'));
  assert.strictEqual(app.id, 'tomwrks_sound'); assert.strictEqual(tool.id, 'tomwrks-audiod');
  assert.strictEqual(app.title, 'TomWrks Sound'); assert.strictEqual(app.loggingId, 'TWSD');
  assert.strictEqual(app.version, '1.6.0'); assert.strictEqual(tool.version, '1.6.0'); assert.deepStrictEqual(app.requires, { 'tomwrks-audiod': '1.6.0' });
  assert.deepStrictEqual(app.mguHmi, ['ID7']); assert.deepStrictEqual(tool.mguHmi, ['ID7']);
  assert.deepStrictEqual(repo.apps.mguHmi, ['ID7']);
  assert.deepStrictEqual(repo.tools.map((t) => [t.id, t.path, t.mguHmi]), [['tomwrks-audiod', 'tools/tomwrks-audiod', ['ID7']]]);
  assert.strictEqual(repo.apps.path, 'apps/*');
  assert.strictEqual(fs.readdirSync(path.join(ROOT, 'apps')).join(), 'tomwrks_sound', 'nur die eine App');
  const unit = fs.readFileSync(path.join(ROOT, 'tools/tomwrks-audiod/tomwrks-audiod.service'), 'utf8');
  assert.ok(/RuntimeDirectory=tomwrks-audiod/.test(unit) && /\/var\/opt\/tomwrks-audiod\/current\/tomwrks-audiod\.sh/.test(unit));
  assert.deepStrictEqual(tool.units, [{ name: 'tomwrks-audiod.service' }]);
  assert.deepStrictEqual(tool.recmgr, ['tomwrks-audiod']); assert.deepStrictEqual(tool.restart, ['tomwrks-audiod.service']);
  tool.files.forEach((f) => assert.ok(fs.existsSync(path.join(ROOT, 'tools/tomwrks-audiod', f.path)), f.path));
  // alle Signale, die die App abonniert, stehen in app.json "signals"
  const feedSrc = fs.readFileSync(path.join(ROOT, 'apps/tomwrks_sound/vehicle_feed.js'), 'utf8');
  const ifaces = { CDS: 'de.bmw.infotainment.vehicle.CDS', V2: 'de.bmw.infotainment.vehicle.Vehicle2', FES: 'de.bmw.infotainment.drivingexcitement.FES', PEDAL: 'de.bmw.powertrain.AcceleratorPedal', VI: 'de.bmw.infrastructure.VehicleInformation', PT: 'de.bmw.powertrain.Powertrain' };
  const reW = /_watch\(IF\.(\w+), \{([\s\S]*?)\n    \}\);/g; let m, n = 0;
  while ((m = reW.exec(feedSrc))) {
    (m[2].match(/^ {6}(\w+): v =>/gm) || []).forEach((l) => { const field = l.trim().split(':')[0]; n++; assert.ok(app.signals[ifaces[m[1]]] && app.signals[ifaces[m[1]]][field], ifaces[m[1]] + '.' + field + ' fehlt in app.json "signals"'); });
  }
  assert.ok(n >= 6, 'abonnierte Felder gefunden: ' + n);
});

// ---- Brutal: Backfire, Turbo, Scheppern, Lautstärke-Reserve, Bass, Reaktionszeit -------------------------------------------
/** Synth-Lauf mit Zugriff auf den Zustand; fn(t) liefert die Fahrdaten, cb(synth, t) wird nach jedem 10-ms-Block gerufen. */
function runFx(id, secs, fn, cfg, cb) {
  const sr = 24000, s = new Synth(sr);
  s.configure(Object.assign({ profile: id, volume: 1, intensity: 0.7 }, cfg || {}));
  s._setProfile(id); s.pending = null; s._reset();
  const blk = sr / 100, f = new Float32Array(blk * 2), out = new Float32Array(Math.round(secs * sr)); let peak = 0;
  for (let pos = 0; pos + blk <= out.length; pos += blk) {
    s.setParams(fn(pos / sr)); peak = Math.max(peak, s.render(f, blk));
    for (let i = 0; i < blk; i++) out[pos + i] = f[i * 2];
    if (cb) cb(s, pos / sr);
  }
  return { out, peak, s };
}
/** Energie im Band [f1, f2] Hz (Goertzel-Gitter), Zeitfenster a..b Sekunden */
function bandE(x, a, b, f1, f2) {
  let e = 0; const i0 = Math.round(a * 24000), i1 = Math.round(b * 24000);
  for (let f = f1; f < f2; f *= 1.03) { let re = 0, im = 0; for (let i = i0; i < i1; i++) { const w = 2 * Math.PI * f * i / 24000; re += x[i] * Math.cos(w); im += x[i] * Math.sin(w); } e += re * re + im * im; }
  return e / ((i1 - i0) * (i1 - i0));
}
/** Stärkster einzelner Ton (Goertzel-Gitter 0,5 %) in [f1, f2]: ein Pfeifton ragt als Linie heraus, Motorklang ist breit */
function tonePeak(x, a, b, f1, f2) {
  let best = 0; const i0 = Math.round(a * 24000), i1 = Math.round(b * 24000);
  for (let f = f1; f < f2; f *= 1.005) { let re = 0, im = 0; for (let i = i0; i < i1; i++) { const w = 2 * Math.PI * f * i / 24000; re += x[i] * Math.cos(w); im += x[i] * Math.sin(w); } best = Math.max(best, (re * re + im * im) / ((i1 - i0) * (i1 - i0))); }
  return best;
}
const LIFT = (t) => t < 2 ? { rpm: 2500 + 1500 * t / 2, load: 1, speed: 80 } : { rpm: 4000 - 500 * (t - 2), load: 0, overrun: true, speed: 80 };
function bangs(id, cfg, fn, secs) {
  let n = 0, was = false;
  const r = runFx(id, secs || 8, fn || LIFT, cfg, (s) => { const on = s.bgEnv > 0.3; if (on && !was) n++; was = on; });
  return { n, peak: r.peak, out: r.out };
}

test('Backfire: nur im Schub nach Last, nur in den Brutal-Profilen, abschaltbar, ohne NaN und Übersteuern', () => {
  for (const id of ['b58x', 'v8x', 'b58']) {
    const on = bangs(id, { turboPct: 0 }), off = bangs(id, { backfirePct: 0, turboPct: 0 });
    assert.strictEqual(off.n, 0, id + ': aus = keine Knaller');
    assert.ok(on.n >= (id === 'b58' ? 2 : 5), id + ': Knaller im Schub ' + on.n);
    assert.ok(on.n <= 90, id + ': nicht pausenlos (' + on.n + ')');
    assert.ok(on.peak <= 1 && on.out.every((v) => v === v), id + ': Spitze ' + on.peak);
    // kalt (nie Last gehabt): keine Fehlzündungen
    assert.strictEqual(bangs(id, { turboPct: 0 }, (t) => ({ rpm: 4000 - 300 * t, load: 0, overrun: true, speed: 80 }), 5).n, 0, id + ': ohne vorherige Last kein Knall');
    // unter Last: keine
    assert.strictEqual(bangs(id, { turboPct: 0 }, (t) => ({ rpm: 3000 + 300 * t, load: 1, speed: 80 }), 4).n, 0, id + ': unter Last kein Knall');
  }
  assert.strictEqual(bangs('turbo4', {}).n, 0, 'Power Four bleibt sauber');
  assert.ok(bangs('b58x', { turboPct: 0, backfirePct: 2 }).n >= bangs('b58x', { turboPct: 0, backfirePct: 0.5 }).n, 'mehr Prozent, mehr Knaller');
});

test('Backfire: Knall gut hörbar (Schlag mit Tiefen) und im Rest nur kurz zur Seite gedrückt', () => {
  const r = runFx('b58x', 8, LIFT, { turboPct: 0 }, null);
  const x = r.out; let best = 0;
  // 20-ms-Fenster: der lauteste Tiefton-Anteil im Schub muss deutlich über dem Median liegen (sonst geht der Knall im dichten Klang unter)
  const lows = [];
  for (let a = 2.2; a + 0.02 < 8; a += 0.02) lows.push(bandE(x, a, a + 0.02, 50, 110));
  const med = lows.slice().sort((p, q) => p - q)[lows.length >> 1];
  best = Math.max.apply(null, lows);
  assert.ok(best > med * 2.5, 'Tiefton-Spitze ' + (best / med).toFixed(1) + 'x über dem Median');
});

test('Backfire: Hochschalten unter Last in den Brutal-Profilen knallt am Ende der Unterbrechung', () => {
  for (const id of ['b58x', 'v8x']) {
    let n = 0, was = false;
    runFx(id, 3, (t) => { const p = { rpm: 5200 - (t > 1.5 ? 1200 * Math.min(t - 1.5, 0.3) : 0), load: 1, speed: 100 }; if (Math.abs(t - 1.5) < 1e-6) p.shift = 1; return p; }, { turboPct: 0 },
      (s, t) => { const on = s.bgEnv > 0.3; if (on && !was && t > 1.5) n++; was = on; });
    assert.ok(n >= 1, id + ': Knall beim Schalten ' + n);
  }
});

test('Turbo: Pfeifton steigt mit Ladedruck, fehlt ohne Turbo-Profil und bei 0 %, Ablassgeräusch nach Gas weg', () => {
  const steady = (t) => ({ rpm: 4200, load: t < 0.2 ? 0 : 1, speed: 100 });
  let fw = 2826;   // Pfeiffrequenz des Dienstes bei diesem Tempo (aus dem Zustand des Synthesizers)
  const hi = (cfg, id) => { const r = runFx(id || 'b58x', 5, steady, Object.assign({ backfirePct: 0 }, cfg)); if (!cfg.turboPct && cfg.turboPct !== 0) fw = r.s.wInc * 24000 / (2 * Math.PI) || fw; return { e: tonePeak(r.out, 3.5, 4.5, fw * 0.99, fw * 1.01), r }; };   // Pfeifton bei vollem Ladedruck: 2600 Hz * (1 + 0,1 * Drehzahlanteil), also rund 2,8 kHz
  const on = hi({}), off = hi({ turboPct: 0 });
  assert.ok(fw > 2000 && fw < 3500, 'Pfeiffrequenz ' + fw);
  assert.ok(on.e > off.e * 4, 'Pfeifen hörbar: ' + (on.e / off.e).toFixed(1) + 'x');
  assert.ok(on.r.peak <= 1 && on.r.out.every((v) => v === v));
  assert.ok(Math.abs(hi({}, 'v8').e - hi({ turboPct: 0 }, 'v8').e) < 1e-12, 'Muscle V8 ohne Turbo: Einstellung ohne Wirkung');
  // Lader braucht Zeit: kurz nach Gasgeben noch kaum Pfeifen, später voll
  const early = runFx('b58x', 3, steady, { backfirePct: 0 }), earlyE = tonePeak(early.out, 0.25, 0.45, fw * 0.99, fw * 1.01);
  assert.ok(earlyE < on.e * 0.5, 'Lader-Trägheit: früh ' + earlyE.toExponential(1) + ' vs spät ' + on.e.toExponential(1));
  // Gas weg: Ablassen (bovLev > 0) und abfallender Ladedruck
  let bov = 0, wAfter = 0;
  runFx('b58x', 6, (t) => t < 3 ? { rpm: 4200, load: 1, speed: 100 } : { rpm: 3800, load: 0, overrun: true, speed: 100 }, { backfirePct: 0 },
    (s, t) => { if (t > 3 && t < 3.6) bov = Math.max(bov, s.bovLev); if (t > 5.5) wAfter = Math.max(wAfter, s.wAmp); });
  assert.ok(bov > 0.01, 'Ablassgeräusch nach Gas weg: ' + bov);
  assert.ok(wAfter < 0.02, 'Pfeifen klingt ab: ' + wAfter);
});

test('Scheppern: mehr Oberwellen im Bass bei höherem Wert, ohne Profil-Wert keine Wirkung', () => {
  const drv = (t) => ({ rpm: 2000 + 1000 * t, load: 0.9, speed: 70 });
  const e = (id, pct) => { const r = runFx(id, 3, drv, { backfirePct: 0, turboPct: 0, rattlePct: pct }); assert.ok(r.out.every((v) => v === v) && r.peak <= 1); return bandE(r.out, 1, 3, 200, 900); };
  assert.ok(e('b58x', 2) > e('b58x', 0) * 1.15, 'Oberwellen: ' + (e('b58x', 2) / e('b58x', 0)).toFixed(2) + 'x');
  assert.ok(e('v8x', 2) > e('v8x', 0) * 1.1);
  assert.strictEqual(e('turbo4', 2), e('turbo4', 0), 'Power Four: unverändert');
});

test('Lautstärke-Reserve: jede Stufe lauter (Effektivwert), nie über 1, kein NaN', () => {
  const rms = (a) => Math.sqrt(a.reduce((x, v) => x + v * v, 0) / a.length);
  let last = 0;
  for (const db of [0, 6, 12, 18]) {
    const r = runFx('turbo4', 3, () => ({ rpm: 2800, load: 0.6, speed: 80 }), { volume: 0.8, loudDb: db });
    const v = rms(r.out.subarray(24000));
    assert.ok(r.peak <= 1 && r.out.every((x) => x === x), db + ' dB: Spitze ' + r.peak);
    assert.ok(v > last, db + ' dB: ' + v.toFixed(3) + ' > ' + last.toFixed(3)); last = v;
  }
  const quiet = rms(runFx('turbo4', 3, () => ({ rpm: 2800, load: 0.6, speed: 80 }), { volume: 0.8, loudDb: 0 }).out.subarray(24000));
  assert.ok(last > quiet * 1.2, '+18 dB mindestens 20 % mehr Effektivwert: ' + (last / quiet).toFixed(2));
});

test('Bass: bis +18 dB, kräftig mehr Tiefton, ohne Übersteuern', () => {
  const e = (db) => { const r = runFx('b58x', 3, () => ({ rpm: 2800, load: 0.6, speed: 80 }), { backfirePct: 0, turboPct: 0, bassDb: db }); assert.ok(r.peak <= 1 && r.out.every((v) => v === v)); return bandE(r.out, 1, 3, 40, 120); };
  assert.ok(e(14) > e(0) * 1.5, 'Bass +14: ' + (e(14) / e(0)).toFixed(2) + 'x');
  assert.ok(e(18) > e(14));
  assert.ok(e(8) > e(0) * 1.2);
  const s = new Synth(24000); s.configure({ bassDb: 40 }); assert.strictEqual(s.cfg.bassDb, 18, 'Grenze +18 dB');
});

test('Reaktion: Drehzahlsprung kommt in unter 70 ms an, Vorhersage der App ist einstellbar, Vorlauf des Dienstes knapp', async () => {
  const s = new Synth(24000); s.configure({ profile: 'supra', volume: 1 }); s._setProfile('supra'); s.pending = null; s._reset();
  const f = new Float32Array(480);
  for (let k = 0; k < 40; k++) { s.setParams({ rpm: 2000, load: 0.5, speed: 50 }); s.render(f, 240); }
  const from = s.rpm; let hit = -1;
  const to = s._virtualRpm(3000);
  for (let k = 1; k <= 20; k++) { s.setParams({ rpm: 3000, load: 0.5, speed: 50 }); s.render(f, 240); if (hit < 0 && (s.rpm - from) / (to - from) >= 0.9) hit = k * 10; }
  assert.ok(hit > 0 && hit <= 70, '90 % des Sprungs nach ' + hit + ' ms');
  assert.ok(E.FB_LEAD_MS <= 60 && E.FB_LEAD_START <= 120, 'Vorlauf ' + E.FB_LEAD_MS + '/' + E.FB_LEAD_START + ' ms');
  // Vorhersage der App: predictMs schreibt die Drehzahl um slope * predictMs fort
  const aheadFor = async (pm) => {
    const car = fakeCar(); car.feed.getCfg = () => ({ loadSource: 'auto', maxTorque: 400, carIdle: 800, predictMs: pm });
    const samples = []; car.feed.on('sample', (x) => samples.push(x));
    car.feed.start(); await settle();
    const t0 = Clock.now; let now = t0(); Clock.now = () => now;
    try { for (let i = 0; i < 12; i++) { now += 50; car.rpm(2000 + i * 50); } } finally { Clock.now = t0; }
    car.feed.stop();
    const last = samples[samples.length - 1]; return last.rpm - (2000 + 11 * 50);
  };
  const a0 = await aheadFor(0), a100 = await aheadFor(100), a200 = await aheadFor(200);
  assert.ok(Math.abs(a0) < 1, 'Vorhersage aus: ' + a0);
  assert.ok(a100 > 50 && a200 > a100 * 1.5, 'Vorhersage wirkt: ' + a100.toFixed(0) + ' / ' + a200.toFixed(0) + ' U/min voraus');
});

// Läuft schon (Vollgas, dann Schub), dann wird die Einstellung geändert: Der Ton muss sich ohne Profilwechsel ändern
function liveRun(id, base, change) {
  const s = new Synth(24000), n = 24000 * 8, out = new Float32Array(n), f = new Float32Array(480);
  s.configure(Object.assign({ profile: id, volume: 0.8 }, base)); s._setProfile(id); s.pending = null; s._reset();
  for (let i = 0; i < n; i += 240) {
    const t = i / 24000, u = t % 2;
    if (t === 3 && change) s.configure(Object.assign({ profile: id }, change));
    s.setParams(u < 1.4 ? { rpm: 2500 + 1500 * u, load: 1, speed: 80, overrun: false } : { rpm: 4400 - 1000 * (u - 1.4), load: 0, speed: 80, overrun: true });
    s.render(f, 240); for (let k = 0; k < 240; k++) out[i + k] = f[2 * k];
  }
  return out;
}
test('Einstellungen wirken sofort, ohne den Sound umzuschalten', () => {
  const custom = { cyl: 6, disp: 3, maxRpm: 6500, boomHz: 66, boomDb: 8, drive: 2, rasp: 30, bark: 100, open: 70, turbo: 50, whistle: 2600, backfire: 50, rattle: 50 };
  const differs = (id, base, change, what) => {
    const a = liveRun(id, base, null), b = liveRun(id, base, change);
    let d = 0, e = 0; for (let i = 24000 * 4; i < a.length; i++) { d += (a[i] - b[i]) * (a[i] - b[i]); e += a[i] * a[i]; }
    assert.ok(b.every((v) => v === v && Math.abs(v) <= 1), what + ': sauber');
    assert.ok(Math.sqrt(d / e) > 0.005, what + ' ändert den laufenden Ton: ' + Math.sqrt(d / e).toFixed(4));
  };
  [{ volume: 0.4 }, { loudDb: 18 }, { bassDb: 14 }, { subDb: 8 }, { protect: 2 }, { turboPct: 0 }, { backfirePct: 0 }].forEach((c) => differs('xtreme', { protect: 1 }, c, JSON.stringify(c)));
  const other = { cyl: 8, disp: 6.2, maxRpm: 8500, boomHz: 40, boomDb: 16, drive: 4, rasp: 100, bark: 0, open: 0, turbo: 160, whistle: 4000, backfire: 160, rattle: 150 };
  Object.keys(other).forEach((k) => differs('custom', { custom }, { custom: Object.assign({}, custom, { [k]: other[k] }) }, 'Custom ' + k));
});

test('Turbo und Pops abgeschaltet: wirklich weg, auch in XTREME', () => {
  for (const [cfg, f] of [[{ turboPct: 0 }, (s) => s.wAmp + s.bovLev], [{ backfirePct: 0 }, (s) => s.bgEnv + s.bgQ.length]]) {
    let on = 0, off = 0;
    runFx('xtreme', 8, LIFT, {}, (s) => { on = Math.max(on, f(s)); });
    runFx('xtreme', 8, LIFT, cfg, (s) => { off = Math.max(off, f(s)); });
    assert.ok(on > 0.01 && off === 0, JSON.stringify(cfg) + ' an ' + on + ' aus ' + off);
  }
});

test('Boxenschutz: bei Vollgas deutlich weniger Tiefbass, Mitten bleiben', () => {
  for (const id of ['xtreme', 'b58x', 'v8', 'turbo4']) {
    const e = (p) => { const r = runFx(id, 4, () => ({ rpm: 3000, load: 1, speed: 80 }), { volume: 1, bassDb: 14, subDb: 8, loudDb: 9, protect: p, turboPct: 0, backfirePct: 0 }); assert.ok(r.peak <= 1); return [bandE(r.out, 2, 4, 25, 110), bandE(r.out, 2, 4, 200, 800)]; };
    const a = e(0), b = e(1), c = e(2);
    assert.ok(b[0] < a[0] && c[0] < b[0], id + ' Bass ' + a[0].toFixed(5) + ' / ' + b[0].toFixed(5) + ' / ' + c[0].toFixed(5));
    assert.ok(b[1] > a[1] * 0.2, id + ' Mitten ' + (b[1] / a[1]).toFixed(2));
  }
});

test('Custom einstellen: Regler passen auf die Seite, stehen in app.json und überlappen nicht', () => {
  const UI = require(path.join(ROOT, 'apps/tomwrks_sound/ui.js'));
  const app = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps/tomwrks_sound/app.json'), 'utf8'));
  UI.CUSTOM.forEach((x) => { const o = app.settings.find((y) => y.key === x.key); assert.ok(o && o.hidden && o.options.some((v) => v[0] === o.default), x.key); });
  for (const wide of [false, true]) {
    const h = UI.hitsEdit(wide);
    h.forEach((a, i) => { assert.ok(a.x + a.w <= (wide ? 1600 : 1140) && a.y + a.h <= 516 && a.w >= 60 && a.h >= 60, a.key);
      h.slice(i + 1).forEach((b) => assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, a.key + ' ' + b.key)); });
  }
  const t = UI.hits(Profiles.list, false).filter((x) => x.act === 'toggle').map((x) => x.arg);
  assert.deepStrictEqual(t, ['turboOn', 'popsOn', 'dsgOn']);
});

test('DSG: Geräusch beim Hochschalten, auch ohne Schalteffekt; abgeschaltet nichts', () => {
  for (const on of [true, false]) {
    let m = 0;
    const r = runFx('turbo4', 3, (t) => { const p = { rpm: 3500, load: 1, speed: 80 }; if (Math.abs(t - 1.5) < 1e-6) p.shift = 1; return p; }, { dsg: on, shiftEffect: false }, (s, t) => { m = Math.max(m, s.dsgLev); });
    assert.ok(on ? m > 0.1 : m === 0, 'DSG ' + on + ': ' + m); assert.ok(r.peak <= 1);
  }
});

test('Overlay (Center-Lautsprecher): Bass weg, Reserve nach oben; im Musikstrom bleibt der Bass', () => {
  for (const id of ['xtreme', 'b58x', 'v8', 'turbo4', 'cinema']) {
    const go = (center) => runFx(id, 4, () => ({ rpm: 3000, load: 1, speed: 80 }), { volume: 1, loudDb: 18, bassDb: 14, subDb: 8, protect: 1, center, turboPct: 0, backfirePct: 0 });
    const a = go(false), b = go(true);
    assert.ok(bandE(b.out, 2, 4, 25, 80) < bandE(a.out, 2, 4, 25, 80) * 0.3, id + ' Bass');
    assert.ok(b.peak <= 0.85, id + ' Spitze ' + b.peak);
  }
});

test('Custom: Zylinderzahl wird wirklich neu berechnet', () => {
  const s = new Synth(24000), f = new Float32Array(480);
  for (const n of [4, 12, 6]) {
    s.configure({ profile: 'custom', custom: { cyl: n } });
    for (let i = 0; i < 200; i++) { s.setParams({ rpm: 2000, load: 0.5, speed: 50 }); s.render(f, 240); }
    assert.strictEqual(s.prep.n, n);
  }
});

(async () => {
  let fail = 0;
  for (const [name, fn] of tests) {
    try { await fn(); console.log('ok   ' + name); } catch (e) { fail++; console.log('FAIL ' + name + '\n     ' + (e && e.stack || e)); }
  }
  if (fail) { console.log(fail + ' Test(s) fehlgeschlagen'); process.exit(1); }
  console.log('Alle TomWrks-Tonweg-Tests bestanden');
})();
