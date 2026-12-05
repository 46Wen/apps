'use strict';
/*
 * TomWrks Sound – Logfahrt nachspielen: schickt die aufgezeichneten Fahrzeugereignisse (vehicle_data.jsonl einer
 * Logfahrt) mit ihren Empfangszeiten durch den echten apps/tomwrks_sound/vehicle_feed.js und misst, was beim Dienst
 * ankommen würde. Nur lesend, kein Auto, kein Ton.
 *
 *   node kit/tools/tomwrks_replay.js <Logfahrt-Ordner oder vehicle_data.jsonl> [--json]
 *
 * Gemessen:
 *   - Pakete je Sekunde an den Dienst und wie viele davon über die Hinterachse fortgeschrieben sind
 *   - Fehler der Drehzahl zwischen zwei echten Meldungen: "halten" (bis 1.5) gegen "Achse" (ab 1.6), jeweils gegen die
 *     lineare Verbindung der echten Meldungen (Näherung der wahren Drehzahl)
 *   - Schalteffekt: Wartezeit nach der Gangmeldung bis zum Auslösen (Drehzahl fällt), ausgelassene Schaltungen
 *   - Schub über das Pedal-Flag
 * Die Logdateien gehören nicht ins Repository (Fahrzeugdaten, ~200 MB).
 */
const fs = require('fs');
const path = require('path');
const readline = require('readline');
const app = path.join(__dirname, '../../apps/tomwrks_sound/');
const Clock = require(app + 'clock');
const Feed = require(app + 'vehicle_feed');

const arg = process.argv[2];
if (!arg) { console.error('Aufruf: node kit/tools/tomwrks_replay.js <Logfahrt-Ordner | vehicle_data.jsonl> [--json]'); process.exit(1); }
const file = fs.statSync(arg).isDirectory() ? path.join(arg, 'vehicle_data.jsonl') : arg;
const asJson = process.argv.indexOf('--json') > 0;

let t = 0;
Clock.now = () => 1e9 + t;
const handlers = {};
const signals = { watch: async (iface, inst, h) => { handlers[iface] = h; return { iface, shutdown() {} }; } };
const quiet = { info() {}, warn() {}, error() {} };
const cfg = { loadSource: 'auto', maxTorque: 300, carIdle: 700, predictMs: 0 };
const feed = new Feed(signals, quiet, () => cfg);
const samples = [], shifts = [], downs = [], engine = [], gearMsgs = [];
feed.on('sample', s => samples.push({ at: t, rpm: s.rpm, est: feed.interpolating(), overrun: s.overrun, load: s.load }));
feed.on('shift', e => shifts.push(Object.assign({ at: t }, e)));
feed.on('downshift', e => downs.push(Object.assign({ at: t }, e)));
feed.start();

function pct(a, p) { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; }
function r1(x) { return x == null ? null : Math.round(x * 10) / 10; }

const rl = readline.createInterface({ input: fs.createReadStream(file, { encoding: 'utf8' }), crlfDelay: Infinity });
let rows = 0;
rl.on('line', line => {
  if (line.indexOf('"kind":"vehicle"') < 0) return;
  let d;
  try { d = JSON.parse(line); } catch (e) { return; }
  const h = handlers[d.iface];
  if (!h || !h[d.field]) return;
  t = d.at; rows++;
  if (d.field === 'statusEngineSpeed2') engine.push([t, d.value.actualValueRPMEngineCrankshaft * 0.25]);
  if (d.field === 'DataPowerTrain2') gearMsgs.push([t, d.value.statusGearSelectionDrive]);
  try { h[d.field](d.value, 'notification'); } catch (e) { console.error('Fehler bei', d.iface, d.field, e.message); }
});
rl.on('close', () => {
  // Fehler zwischen zwei echten Meldungen
  const holdErr = [], estErr = [], holdDyn = [], estDyn = [];
  let j = 0;
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    while (j + 1 < engine.length && engine[j + 1][0] <= s.at) j++;
    if (j + 1 >= engine.length || engine[j][0] > s.at || s.at === engine[j][0]) continue;
    const a = engine[j], b = engine[j + 1];
    if (b[0] - a[0] > 300) continue;
    const truth = a[1] + (b[1] - a[1]) * (s.at - a[0]) / (b[0] - a[0]);
    const dyn = Math.abs(b[1] - a[1]) >= 50;   // Drehzahl ändert sich (Beschleunigen, Schalten, Schub)
    if (s.est) { holdErr.push(Math.abs(a[1] - truth)); estErr.push(Math.abs(s.rpm - truth)); if (dyn) { holdDyn.push(Math.abs(a[1] - truth)); estDyn.push(Math.abs(s.rpm - truth)); } }
  }
  const dur = (samples.length ? samples[samples.length - 1].at - samples[0].at : 0) / 1000;
  const out = {
    file: path.basename(path.dirname(file)),
    vehicleRows: rows, engineSamples: engine.length, seconds: r1(dur),
    packetsPerSecond: r1(samples.length / Math.max(1, dur)),
    oldPacketsPerSecond: r1(engine.length / Math.max(1, dur)),
    axleShare: r1(100 * samples.filter(s => s.est).length / Math.max(1, samples.length)),
    rpmErrorBetweenSamples: {
      hold: { median: r1(pct(holdErr, 0.5)), p90: r1(pct(holdErr, 0.9)), n: holdErr.length },
      axleEstimate: { median: r1(pct(estErr, 0.5)), p90: r1(pct(estErr, 0.9)), n: estErr.length },
      dynamicHold: { median: r1(pct(holdDyn, 0.5)), p90: r1(pct(holdDyn, 0.9)), n: holdDyn.length },
      dynamicAxle: { median: r1(pct(estDyn, 0.5)), p90: r1(pct(estDyn, 0.9)), n: estDyn.length }
    },
    shift: {
      gearMessages: gearMsgs.length, armed: feed.stats.shiftArmed, fired: feed.stats.shiftFired, dropped: feed.stats.shiftDropped,
      waitMs: { median: r1(pct(shifts.map(s => s.waitMs), 0.5)), p10: r1(pct(shifts.map(s => s.waitMs), 0.1)), p90: r1(pct(shifts.map(s => s.waitMs), 0.9)) },
      downshiftBlips: downs.length, downshiftInOverrun: downs.filter(d => d.overrun).length
    },
    pedalFlagOverrunStarts: feed.stats.pedalOverrun,
    axleDecodePerKmh: feed.axlePerKmh != null ? Math.round(feed.axlePerKmh * 100) / 100 : null,
    axleOk: feed.axleOk
  };
  if (asJson) { console.log(JSON.stringify(out, null, 1)); return; }
  console.log('Logfahrt ' + out.file + ': ' + out.seconds + ' s, ' + out.engineSamples + ' Drehzahlmeldungen');
  console.log('Pakete an den Dienst: ' + out.packetsPerSecond + '/s (bis 1.5: ' + out.oldPacketsPerSecond + '/s), davon über die Achse: ' + out.axleShare + ' %');
  console.log('Drehzahlfehler zwischen Meldungen: halten median ' + out.rpmErrorBetweenSamples.hold.median + ' / p90 ' + out.rpmErrorBetweenSamples.hold.p90 +
    ' U/min · Achse median ' + out.rpmErrorBetweenSamples.axleEstimate.median + ' / p90 ' + out.rpmErrorBetweenSamples.axleEstimate.p90 + ' U/min');
  console.log('  nur bei Drehzahländerung (>= 50 U/min je Meldung): halten median ' + out.rpmErrorBetweenSamples.dynamicHold.median + ' / p90 ' + out.rpmErrorBetweenSamples.dynamicHold.p90 +
    ' · Achse median ' + out.rpmErrorBetweenSamples.dynamicAxle.median + ' / p90 ' + out.rpmErrorBetweenSamples.dynamicAxle.p90 + ' U/min (n ' + out.rpmErrorBetweenSamples.dynamicAxle.n + ')');
  console.log('Hochschalten: ' + out.shift.armed + ' vorgemerkt, ' + out.shift.fired + ' ausgelöst (Wartezeit median ' + out.shift.waitMs.median + ' ms, p10 ' + out.shift.waitMs.p10 + ', p90 ' + out.shift.waitMs.p90 + '), ' + out.shift.dropped + ' ohne Drehzahlabfall verworfen');
  console.log('Runterschalten mit Zwischengas: ' + out.shift.downshiftBlips + ' (davon im Schub ' + out.shift.downshiftInOverrun + ')');
  console.log('Schub über das Pedal-Flag begonnen: ' + out.pedalFlagOverrunStarts + ' mal · Achse ' + out.axleDecodePerKmh + ' U/min je km/h (' + (out.axleOk ? 'plausibel' : 'NICHT plausibel') + ')');
});
