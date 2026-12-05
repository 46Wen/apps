'use strict';
/**
 * Autostart von TomWrks Sound ohne Auto: Die Plattform startet nur den Hintergrund (impl.background), niemand öffnet die
 * App. Fahrzeugdienst und Audiomanager sind anfangs noch nicht bereit, der Audio-Dienst kommt erst später dazu.
 * Geprüft: Danach kommen Einstellungen und Drehzahl beim (hier nachgebildeten) Dienst an, der Tonweg wird verbunden und
 * der Ton freigegeben (hold aus); beim Beenden wird der Tonweg getrennt.
 *
 *   node kit/tools/test_autostart.js
 */
const assert = require('assert');
const EventEmitter = require('events');
const fs = require('fs');
const net = require('net');
const os = require('os');
const path = require('path');
const Module = require('module');

const ROOT = path.resolve(__dirname, '..', '..');
const SOCK = process.platform === 'win32' ? '\\\\.\\pipe\\tomwrks-autostart-' + process.pid : path.join(os.tmpdir(), 'tomwrks-autostart-' + process.pid + '.sock');
process.env.TOMWRKS_AUDIOD_SOCKET = SOCK;
process.env.TOMWRKS_STATUS_FILE = path.join(os.tmpdir(), 'tomwrks-autostart-none.json');
process.env.TOMWRKS_FALLBACK_MS = '600000';   // kein Ton aus der App selbst

let impl = null;
const load = Module._load;
Module._load = function (r) { return r === './kit/mgu' ? { run(x) { impl = x; } } : load.apply(this, arguments); };
require(path.join(ROOT, 'apps/tomwrks_sound/main.js'));

const lines = [], log = {};
['info', 'warn', 'error', 'debug'].forEach((k) => { log[k] = (m) => lines.push(String(m)); });
const app = new EventEmitter(); app.startReason = 'AUTOSTART';
const handlers = {}, tries = {};
const am = { conns: [], id: 2, down: true };
const signals = {
  watch: async (iface, inst, h) => {
    tries[iface] = (tries[iface] || 0) + 1;
    if (/vehicle\.CDS$/.test(iface) && tries[iface] === 1) return { error: 'Error: init timeout', shutdown() {} };
    handlers[iface] = h;
    return { shutdown() {} };
  },
  proxy: async (iface) => { if (am.down) throw new Error('not available yet'); return { iface }; },
  call: async (p, m, x) => {
    if (m === 'getListMainConnections') return { listConnections: am.conns.map((c) => Object.assign({}, c)) };
    if (m === 'getListMainSinks') return { listMainSinks: [{ sinkID: 1, volume: 20 }] };
    if (m === 'getListMainSources') return { listMainSources: [] };
    if (m === 'connect') { am.conns.push({ mainConnectionID: am.id, sourceID: x.sourceID, sinkID: x.sinkID, connectionState: 2 }); return { amError: 'E_OK', mainConnectionID: am.id++ }; }
    if (m === 'disconnect') { am.conns = am.conns.filter((c) => c.mainConnectionID !== x.mainConnectionID); return { amError: 'E_OK' }; }
    return {};
  }
};
const got = { config: [], params: [] };
const clients = [];
const server = net.createServer((s) => {
  clients.push(s);
  let rx = ''; s.setEncoding('utf8'); s.on('error', () => {});
  s.on('data', (d) => { rx += d; const l = rx.split('\n'); rx = l.pop(); l.filter(Boolean).forEach((x) => { const m = JSON.parse(x); if (got[m.op]) got[m.op].push(m); }); });
  s.write(JSON.stringify({ op: 'status', version: '99.0.0', backend: 'x', playing: true, wants: true }) + '\n');
});
async function until(what, fn, ms) {
  const end = Date.now() + ms;
  while (!fn()) { if (Date.now() > end) throw new Error('nicht erreicht: ' + what + '\n' + lines.join('\n')); await new Promise((ok) => setTimeout(ok, 25)); }
  console.log('ok   ' + what);
}

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tomwrks-autostart-'));
  // Einstellungen aus app.json, wie sie das Kit liefert
  const spec = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps/tomwrks_sound/app.json'), 'utf8')), values = {};
  spec.settings.forEach((x) => { values[x.key] = x.default; });
  // Standard seit 1.6.0 ist "media" (nur Medienweg). Dieser Ablauf prüft den Wechsel Overlay <-> Musik-Mix: "Automatisch"
  assert.strictEqual(values.route, 'media');
  values.route = 'auto';
  const subs = [];
  const settings = { schema: spec.settings, get: (k) => values[k], set(k, v) { values[k] = v; subs.forEach((fn) => fn(k, v)); }, onChange(fn) { subs.push(fn); } };
  await impl.background({ app, log, settings, signals, spec, dataDir: dir });
  // Head Unit noch nicht so weit: kein Dienst, kein Audiomanager, kein Drehzahl-Dienst
  await new Promise((ok) => setTimeout(ok, 700));
  assert.ok(!handlers['de.bmw.infotainment.vehicle.CDS'] && !am.conns.length);
  server.listen(SOCK);
  await until('Drehzahl-Abo wird nachgeholt', () => handlers['de.bmw.infotainment.vehicle.CDS'], 8000);
  const rpm = setInterval(() => handlers['de.bmw.infotainment.vehicle.CDS'].statusEngineSpeed2({ actualValueRPMEngineCrankshaft: 3200 + Math.round(Math.random() * 40) }), 60);
  await until('Audio-Dienst verbunden, Einstellungen da', () => got.config.length, 8000);
  await until('Drehzahl kommt beim Dienst an', () => got.params.some((m) => m.rpm > 700), 5000);
  am.down = false;
  const say = (o) => clients.forEach((s) => s.write(JSON.stringify(Object.assign({ op: 'status', version: '99.0.0', backend: 'x', playing: true, wants: true }, o)) + '\n'));
  await until('Tonweg verbunden', () => am.conns.length === 1, 6000);
  await until('Ton freigegeben', () => got.config.length && got.config[got.config.length - 1].cfg.hold === false, 6000);
  // CarPlay spielt Musik: der Dienst meldet den laufenden Musikstrom -> Mix, eigene Verbindung weg
  const lastCfg = () => got.config[got.config.length - 1].cfg;
  assert.ok(lastCfg().mixProbe.indexOf('CarPlayMain_CF_48_STEREO') >= 0, 'Dienst soll den Musikstrom beobachten');
  am.conns.push({ mainConnectionID: 900, sourceID: 266, sinkID: 1024, connectionState: 2 });
  let alive = true;
  const beat = setInterval(() => say({ device: lastCfg().device, mix: { CarPlayMain_CF_48_STEREO: { alive, err: null, ring: '4x256 2ch s16' } } }), 100);
  await until('Musik läuft: mischt in die Musik', () => lastCfg().device === 'mix:CarPlayMain_CF_48_STEREO' && lastCfg().hold === false, 8000);
  await until('dabei keine eigene Verbindung', () => am.conns.length === 1 && am.conns[0].sourceID === 266, 4000);
  alive = false;
  await until('Musik pausiert: wieder Overlay', () => /^smartx:Media_Overlay/.test(lastCfg().device) && lastCfg().hold === false && am.conns.length === 2, 10000);
  clearInterval(beat);
  am.conns = am.conns.filter((c) => c.sourceID !== 266);
  assert.ok(got.config[got.config.length - 1].cfg.enabled, 'Sound an');
  await until('Zeiten stehen im Log', () => ['App (AUTOSTART)', 'erste Drehzahl', 'Audio-Dienst verbunden', 'Tonweg hörbar', 'Ton läuft'].every((t) => lines.some((l) => l.indexOf('tomwrks: Start: ' + t) === 0)), 3000);
  // Einstellungen ändern: kommt sofort beim Dienst an, ohne App-Seite
  const live = [['volume', 40, (c) => c.volume === 0.4], ['loud', 3, (c) => c.loudDb === 18], ['bass', 3, (c) => c.bassDb === 14 && c.subDb === 8], ['protect', 2, (c) => c.protect === 2],
    ['turboOn', false, (c) => c.turboPct === 0], ['popsOn', false, (c) => c.backfirePct === 0], ['turboOn', true, (c) => c.turboPct === 1], ['popsOn', true, (c) => c.backfirePct === 1],
    ['profile', 'xtreme', (c) => c.profile === 'xtreme'], ['profile', 'custom', (c) => c.profile === 'custom'], ['speedVol', 0, (c) => c.speedVol === 0],
    ['shiftEffect', false, (c) => c.shiftEffect === false], ['startSound', false, (c) => c.startSound === false], ['carRedline', 6500, (c) => c.carRedline === 6500], ['carIdle', 700, (c) => c.carIdle === 700],
    ['cuCyl', 8, (c) => c.custom.cyl === 8], ['cuBackfire', 160, (c) => c.custom.backfire === 160]];
  for (const [k, v, ok] of live) { settings.set(k, v); await until('live: ' + k + ' = ' + v, () => ok(lastCfg()), 500); }
  clearInterval(rpm);
  app.emit('shutdown');
  await until('Beenden gibt den Tonweg frei', () => am.conns.length === 0, 200);
  console.log('Autostart-Test bestanden');
  process.exit(0);
})().catch((e) => { console.log('FAIL ' + (e && e.stack || e)); process.exit(1); });
