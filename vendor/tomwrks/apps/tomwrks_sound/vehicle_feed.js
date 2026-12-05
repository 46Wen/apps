'use strict';
/*
 * TomWrks Sound – Fahrzeugdaten über SOME/IP (ctx.signals des idrive7-apps-Kits)
 *
 * Signale und Skalierung laut idrive7-apps (live_data/signals.js, README Abschnitt 7):
 *   Drehzahl  CDS.statusEngineSpeed2.actualValueRPMEngineCrankshaft      * 0.25      (65535 = ungültig)
 *   Tempo     Vehicle2.statusCarSpeed2.speedVehicleCentreOfGravity        * 0.015625  (65535 = ungültig)
 *   Moment    FES.statusActualValueTorque2.actualValueTorqueCrankshaft    * 0.5 - 1023.5 Nm (4095 = ungültig)
 *   Gaspedal  AcceleratorPedal.AngleAcceleratorPedal.actualValueAngleAcceleratorPedal * 0.025 % (UNBESTÄTIGT)
 *   Gang      VehicleInformation.statusGearboxDrive (statusActualGearDrive, statusActualStageDrive), ersatzweise
 *             VehicleInformation.DataPowerTrain2.statusGearSelectionDrive – Aufzählungen wie in kit/runtime/car.js
 *
 *   Antrieb   Powertrain.WheelMomentDrive4 (seit 1.6.0, optional; 50 Hz gemessen in der Logfahrt vom 04.12.2026):
 *             actualValueRPMBackAxleRedundant  Hinterachsdrehzahl: Rohwert byte-vertauscht, swap16(raw) - 2000 = U/min
 *                                              (aus den Logdaten abgeleitet: 7,78 U/min je km/h, p5–p95 ±0,6 %)
 *             statusPositiveEngagementPowerTrain  VOLLER_KRAFTSCHLUSS… / TEILWEISER_…_SCHALTVORGANG_AKTIV (Schaltung läuft)
 *             statusInterfaceDriverAssistenceSystemTargetLimit  FAHRPEDAL_GETRETEN… / FAHRPEDAL_NICHT_GETRETEN…
 *
 * Messwerte der Logfahrt, die diese Datei begründen (docs/LOG_ANALYSIS.md):
 *   - Drehzahl (CDS) kommt nur mit 8,8 Hz (Mittel 114 ms). Zwischen zwei Meldungen wird sie mit der 50-Hz-Hinterachse
 *     fortgeschrieben (Drehzahl = letztes Verhältnis Motor/Achse x Achse jetzt), nur bei vollem Kraftschluss, ohne
 *     Schaltvorgang und bei stabilem Verhältnis. Gemessen: Achse und Motor sind zeitgleich (Versatz ~20 ms).
 *   - Moment (23 Hz) und Pedal-Flag (50 Hz) lösen selbst ein Paket aus, nicht erst die nächste Drehzahl.
 *   - Pedal losgelassen meldet das 50-Hz-Flag im Mittel 140 ms vor dem Momentabfall: Schub/Gas weg sofort.
 *   - Die Gangmeldung kommt beim Hochschalten im Mittel 710 ms VOR dem Drehzahlabfall: Der Schalteffekt wird darum
 *     erst ausgelöst, wenn die Drehzahl tatsächlich fällt (vorher klang er zu früh).
 *
 * Abgeglichen mit idrive7-apps: kit/runtime/signals.js (watch ist async, liefert das Struct mit Rohwerten,
 * abonniert die Felder – kein Polling nötig) und kit/runtime/car.js (Faktoren, ungültige Rohwerte).
 * Die ersten Rohwerte werden geloggt (data/tomwrks_sound.log).
 */
const EventEmitter = require('events');
const Clock = require('./clock');

const IF = {
  CDS: 'de.bmw.infotainment.vehicle.CDS',
  V2: 'de.bmw.infotainment.vehicle.Vehicle2',
  FES: 'de.bmw.infotainment.drivingexcitement.FES',
  PEDAL: 'de.bmw.powertrain.AcceleratorPedal',
  VI: 'de.bmw.infrastructure.VehicleInformation',
  PT: 'de.bmw.powertrain.Powertrain'
};
// Hinterachse -> Motordrehzahl (siehe Kopf). Nur bei frischen Daten, ab AXLE_MIN U/min (~8 km/h) und wenn das Verhältnis
// Motor/Achse zwischen zwei Drehzahlmeldungen um höchstens RATIO_TOL schwankt. Die Schätzung darf höchstens EST_DEV vom
// letzten echten Wert abweichen und gilt höchstens EST_MAX_MS nach ihm.
const AXLE_FRESH_MS = 80, AXLE_MIN = 60, RATIO_TOL = 0.03, EST_DEV = 0.15, EST_MAX_MS = 350;
// Selbstprüfung der Achs-Dekodierung: U/min je km/h muss in diesem Bereich liegen (Reifenumfang 1,8–2,5 m), sonst aus
const AXLE_PER_KMH = [6.6, 9.3];
const EMIT_MIN_MS = 15;      // Pakete aus Moment/Achse/Pedal höchstens so oft (Drehzahlmeldungen gehen immer sofort)
const FLAG_FRESH_MS = 200;   // Pedal-/Schalt-Flag gilt so lange
// Schalteffekt: nach der Gangmeldung auf den echten Drehzahlabfall warten (gemessen im Mittel 710 ms, bis 1,2 s)
const SHIFT_ARM_MS = 1600, SHIFT_DROP_MIN = 50, SHIFT_DROP_REL = 0.02;
function swap16(v) { return ((v & 0xff) << 8) | ((v >> 8) & 0xff); }
/** Rohwert actualValueRPMBackAxleRedundant -> U/min (oder null) */
function axleRpmOf(raw) {
  if (typeof raw !== 'number' || !isFinite(raw) || raw < 0 || raw > 65535) return null;
  const r = swap16(raw) - 2000;
  return r >= -300 && r <= 4000 ? r : null;
}
const FRESH_MS = 1500;
// Das Tempo kommt nur bei Änderung: länger gültig, sonst stünde bei gleichmäßiger Fahrt 0 km/h da
const SPEED_FRESH_MS = 8000;
// Beim Autostart (Head Unit fährt noch hoch) kann ein Fahrzeugdienst fehlen. Das Kit versucht ein Abo nur einmal – darum
// hier wiederholen, sonst bliebe es still, bis die App neu startet. Abstände in ms, der letzte gilt danach weiter.
const RETRY_MS = [3000, 5000, 10000, 20000, 60000];
// Abo steht, aber es kam noch nie eine Drehzahl: nach so langer Zeit neu abonnieren (danach immer seltener)
const SILENT_MS = [30000, 60000, 120000, 300000];
// Vorhersage: die Drehzahl um so viel voraus schätzen (Steigung der letzten ~250 ms), wie Ton im Puffer steht –
// so wirkt der Sound weniger verzögert. Begrenzt, damit Schaltknicke nicht überschießen.
const PREDICT_S = 0.12, PREDICT_MAX = 600;   // PREDICT_S ist die Voreinstellung; die Einstellung "Verzögerung ausgleichen" (predictMs) ersetzt sie

function pick(v, member) {
  if (typeof v === 'number') return v;
  if (v && typeof v === 'object' && typeof v[member] === 'number') return v[member];
  return null;
}

// Gang: Namen oder Zahlen der Schnittstelle (G1 = 3 ... G10 = 12, R = 1, N_OR_P = 2) -> 1..10, -1 (R), 0 (N/P) oder undefined
const GEARS = { G1: 1, G2: 2, G3: 3, G4: 4, G5: 5, G6: 6, G7: 7, G8: 8, G9: 9, G10: 10, R: -1, N_OR_P: 0 };
function gearOf(x) {
  if (typeof x === 'number') return x >= 3 && x <= 12 ? x - 2 : x === 1 ? -1 : x === 2 ? 0 : undefined;
  return GEARS[x];
}
// Wählhebel (statusActualStageDrive): P = 1, R = 2, N = 3, D = 4
const STAGES = { P: 'P', R: 'R', N: 'N', D: 'D', 1: 'P', 2: 'R', 3: 'N', 4: 'D' };
// DataPowerTrain2.statusGearSelectionDrive: N = 1, R = 2, P = 3, NP = 4, _1 = 5 ... _9 = 13 -> { stage, gear }
function selectionOf(x) {
  const n = typeof x === 'number' ? x : ({ N: 1, R: 2, P: 3, NP: 4 }[x] || (/^_\d$/.test(String(x)) ? 4 + Number(String(x).slice(1)) : undefined));
  if (n === 1) return { stage: 'N', gear: 0 };
  if (n === 2) return { stage: 'R', gear: -1 };
  if (n === 3) return { stage: 'P', gear: 0 };
  if (n === 4) return { stage: undefined, gear: 0 };
  if (n >= 5 && n <= 13) return { stage: 'D', gear: n - 4 };
  return undefined;
}
// Schalteffekt: Hochschalten zählt nur mit Last in den letzten SHIFT_LOAD_MS (beim Schalten fällt das Moment selbst ab)
const SHIFT_LOAD_MS = 1200, SHIFT_MIN_LOAD = 0.3, SHIFT_GAP_MS = 600;

function clamp(x, a, b) { return x < a ? a : (x > b ? b : x); }

/**
 * Fahrerlebnisschalter (FES.statusFESVehicleDynamicSwitchHMI.actualValueModeDrivingExperience) -> Fahrmodus.
 * Zahlen wie im Kit-Projekt (apps/redline/hud.js): 1-3, 15, 16, 23, 28 Sport/Boost; 4-6, 10 Comfort/Adaptiv;
 * 7-9 Eco Pro; 17-22 Hybrid/Elektro (wie Comfort). Texte: SPORT_PLUS -> sportplus.
 */
function driveModeOf(raw) {
  if (raw === undefined || raw === null || String(raw).trim() === '') return null;
  const n = Number(raw);
  if (!isNaN(n)) return (n >= 1 && n <= 3) || n === 15 || n === 16 || n === 23 || n === 28 ? 'sport'
    : (n >= 7 && n <= 9) ? 'eco' : (n >= 4 && n <= 6) || n === 10 || (n >= 17 && n <= 22) ? 'comfort' : null;
  const w = String(raw).toUpperCase();
  return /SPORT.?PLUS|SPORT\+|BOOST/.test(w) ? 'sportplus' : /SPORT/.test(w) ? 'sport' : /ECO/.test(w) ? 'eco'
    : /COMFORT|ADAPTIV|HYBRID|ELECTRIC|TRAFFIC/.test(w) ? 'comfort' : null;
}

class VehicleFeed extends EventEmitter {
  /**
   * @param signals  ctx.signals (Kit)
   * @param log      ctx.log
   * @param getCfg   () => { loadSource, maxTorque, carIdle }
   */
  constructor(signals, log, getCfg) {
    super();
    this.signals = signals;
    this.log = log;
    this.getCfg = getCfg;
    this.v = { rpm: 0, rpmAt: 0, speed: 0, speedAt: 0, torque: 0, torqueAt: 0, pedal: 0, pedalAt: 0 };
    this.rpmHist = [];
    this.load = 0;
    this.watches = [];
    this.logged = {};
    this.mode = null;
    this.gearNum = undefined;   // 1..10 = Gang, -1 = R, 0 = N/P, undefined = unbekannt
    this.stage = undefined;     // 'P' | 'R' | 'N' | 'D'
    this.gearboxSeen = false;   // statusGearboxDrive hat geliefert: DataPowerTrain2 wird dann nicht mehr gebraucht
    this.loadHist = [];         // [Zeit, Last] der letzten SHIFT_LOAD_MS
    this.lastShift = 0;
    // 50-Hz-Antriebsdaten (WheelMomentDrive4)
    this.axle = { rpm: null, at: 0, locked: false, shifting: false, shiftAt: 0, pedal: null, pedalAt: 0, fas: false };
    this.ratio = null; this.ratioPrev = null; this.ratioAt = 0;   // Motor/Achse beim letzten echten Drehzahlwert
    this.axleOk = true; this.axleChk = []; this.axleBad = 0;     // Selbstprüfung der Dekodierung
    this.est = null;            // geschätzte Drehzahl zwischen zwei Meldungen (oder null)
    this.lastEmit = 0;
    this.stats = { engine: 0, axle: 0, est: 0, shiftArmed: 0, shiftFired: 0, shiftDropped: 0, downFired: 0, pedalOverrun: 0 };
    this.armed = null;          // Hochschalten erkannt, wartet auf den Drehzahlabfall
    this.armedDown = null;      // Runterschalten erkannt, wartet auf den Drehzahlanstieg (Zwischengas)
  }

  /** Beste Drehzahl jetzt: Schätzung über die Achse, sonst der letzte echte Wert. */
  rpmNow() { return this.est != null ? this.est : this.v.rpm; }

  /** Wird gerade über die Hinterachse fortgeschrieben? (Diagnose) */
  interpolating() { return this.est != null; }

  /** Aktueller Gang als Anzeige: '1'..'10', 'R', 'N', 'P' oder '' (unbekannt). */
  gear() {
    if (this.stage === 'P' || this.stage === 'N' || this.stage === 'R') return this.stage;
    if (this.gearNum === undefined) return '';
    return this.gearNum > 0 ? String(this.gearNum) : this.gearNum < 0 ? 'R' : 'N';
  }

  _setGear(g, stage) {
    if (stage !== undefined) this.stage = stage;
    if (g === undefined) return;
    const old = this.gearNum;
    this.gearNum = g;
    const now = Clock.now();
    // Hochschalten (n -> n+1 oder höher, nur Fahrstufen) unter Last: Schalteffekt vormerken. Ausgelöst wird er erst, wenn
    // die Drehzahl wirklich fällt (_checkShift): Die Gangmeldung kommt im Mittel 710 ms vor dem Wechsel der Übersetzung.
    if (old >= 1 && g > old && g <= 10) {
      let peak = 0;
      for (let i = 0; i < this.loadHist.length; i++) if (now - this.loadHist[i][0] <= SHIFT_LOAD_MS && this.loadHist[i][1] > peak) peak = this.loadHist[i][1];
      if (peak >= SHIFT_MIN_LOAD && now - this.lastShift > SHIFT_GAP_MS && this.v.rpm > 1000 && this.speed() > 5) {
        this.armed = { at: now, strength: clamp(peak, 0, 1), from: old, to: g, peak: this.v.rpm };
        this.armedDown = null;
        this.stats.shiftArmed++;
      }
    } else if (old >= 2 && g >= 1 && g < old) {
      // Runterschalten: Zwischengas kommt mit dem Drehzahlanstieg (gemessen im Mittel 440 ms nach der Meldung)
      this.armed = null;
      this.armedDown = this.v.rpm > 900 && this.speed() > 10 ? { at: now, from: old, to: g, low: this.v.rpm } : null;
    } else if (g < 1) { this.armed = null; this.armedDown = null; }
  }

  /** Bei jeder echten Drehzahlmeldung: vorgemerkten Schaltvorgang auslösen, sobald die Drehzahl fällt (hoch) bzw. steigt (runter). */
  _checkShift(now, rpm) {
    const a = this.armed;
    if (a) {
      if (now - a.at > SHIFT_ARM_MS) { this.armed = null; this.stats.shiftDropped++; }
      else if (rpm > a.peak) a.peak = rpm;
      else if (rpm <= a.peak - Math.max(SHIFT_DROP_MIN, a.peak * SHIFT_DROP_REL)) {
        this.armed = null;
        this.lastShift = now;
        this.stats.shiftFired++;
        this.emit('shift', { strength: a.strength, from: a.from, to: a.to, waitMs: now - a.at });
      }
    }
    const d = this.armedDown;
    if (d) {
      if (now - d.at > SHIFT_ARM_MS) this.armedDown = null;
      else if (rpm < d.low) d.low = rpm;
      else if (rpm >= d.low + Math.max(80, d.low * 0.04)) {
        this.armedDown = null;
        this.stats.downFired++;
        this.emit('downshift', { from: d.from, to: d.to, overrun: this._pedalReleased(now), waitMs: now - d.at });
      }
    }
  }

  /** Fahrer hat das Pedal losgelassen (50-Hz-Flag, ohne Tempomat/ACC-Anforderung)? null = unbekannt */
  _pedalReleased(now) {
    const a = this.axle;
    if (a.pedal === null || now - a.pedalAt > FLAG_FRESH_MS) return null;
    return a.pedal === 'released' ? true : a.pedal === 'pressed' ? false : null;
  }

  /** WheelMomentDrive4 (50 Hz): Achsdrehzahl, Kraftschluss/Schalten, Pedal-Flag. */
  _onDrive4(v) {
    if (!v || typeof v !== 'object') return;
    const now = Clock.now(), a = this.axle;
    const eng = String(v.statusPositiveEngagementPowerTrain || '');
    a.locked = /^VOLLER_KRAFTSCHLUSS/.test(eng);
    const sh = /SCHALTVORGANG_AKTIV/.test(eng);
    if (sh && !a.shifting) a.shiftAt = now;
    a.shifting = sh;
    const fas = String(v.statusInterfaceDriverAssistenceSystemTargetLimit || '');
    // "…NICHT_GETRETEN__FAHRERANFORDERUNG_KLEINER_FAS…": Tempomat/ACC fährt – dann ist losgelassen kein Schub
    a.fas = /FAS_MINUS_SOLL|FAHRERANFORDERUNG_KLEINER/.test(fas);
    a.pedal = /^FAHRPEDAL_NICHT_GETRETEN/.test(fas) ? (a.fas ? 'fas' : 'released') : /^FAHRPEDAL_GETRETEN/.test(fas) ? 'pressed' : null;
    a.pedalAt = now;
    const q = String(v.qualifierActualValueRPMBackAxleRedundant || '');
    const r = /UNGUELTIG|NICHT_|FEHLER/.test(q) ? null : axleRpmOf(v.actualValueRPMBackAxleRedundant);
    a.rpm = r; a.at = r === null ? 0 : now;
    this.stats.axle++;
    if (r !== null) this._checkAxle(r);
    this._estimate(now);
    this._kick(now);
  }

  /** Dekodierung der Achse gegen das Tempo prüfen; passt sie nicht (anderes Fahrzeug, andere Kodierung), Achse nicht nutzen. */
  _checkAxle(r) {
    const s = this.speed();
    if (s < 25 || !this.speedFresh()) return;
    const k = r / s;
    this.axleChk.push(k);
    if (this.axleChk.length < 50) return;
    const sorted = this.axleChk.slice().sort((x, y) => x - y), med = sorted[sorted.length >> 1];
    this.axleChk = [];
    const ok = med >= AXLE_PER_KMH[0] && med <= AXLE_PER_KMH[1];
    if (ok !== this.axleOk) this.log[ok ? 'info' : 'warn']('tomwrks: Hinterachse ' + (ok ? 'passt wieder' : 'passt nicht zum Tempo') + ' (' + med.toFixed(2) + ' U/min je km/h) – Drehzahl-Feinauflösung ' + (ok ? 'an' : 'aus'));
    this.axleOk = ok;
    this.axlePerKmh = med;
  }

  /** Drehzahl zwischen zwei Meldungen über die Achse fortschreiben (oder est = null). */
  _estimate(now) {
    const a = this.axle;
    const usable = this.axleOk && this.ratio !== null && this.ratioPrev !== null && a.locked && !a.shifting &&
      a.rpm !== null && a.rpm >= AXLE_MIN && now - a.at < AXLE_FRESH_MS && now - this.v.rpmAt < EST_MAX_MS &&
      Math.abs(this.ratio - this.ratioPrev) <= RATIO_TOL * this.ratio;
    if (!usable) { this.est = null; return; }
    const e = this.ratio * a.rpm, base = this.v.rpm;
    this.est = clamp(e, base * (1 - EST_DEV), base * (1 + EST_DEV));
  }

  /** Paket aus Moment/Achse/Pedal (höchstens alle EMIT_MIN_MS), sofern schon eine Drehzahl da ist. */
  _kick(now) {
    if (!this.v.rpmAt || now - this.lastEmit < EMIT_MIN_MS || !this.fresh('rpm')) return;
    if (this.est != null) this.stats.est++;
    this._sample();
  }

  start() {
    if (!this.signals || typeof this.signals.watch !== 'function') {
      this.log.warn('tomwrks: ctx.signals.watch nicht verfügbar – keine Fahrzeugdaten');
      return;
    }
    this._watch(IF.CDS, {
      statusEngineSpeed2: v => {
        const raw = pick(v, 'actualValueRPMEngineCrankshaft');
        this._first('rpm', v);
        if (raw === null || raw === 65535) return;
        const now = Clock.now(), rpm = raw * 0.25, a = this.axle;
        this.v.rpm = rpm; this.v.rpmAt = now;
        this.stats.engine++;
        // Verhältnis Motor/Achse für die Fortschreibung bis zur nächsten Meldung
        if (a.rpm !== null && a.rpm >= AXLE_MIN && now - a.at < AXLE_FRESH_MS && a.locked && !a.shifting) { this.ratioPrev = this.ratio; this.ratio = rpm / a.rpm; }
        else { this.ratio = null; this.ratioPrev = null; }
        this.est = null;
        this._checkShift(now, rpm);
        this._sample();
      }
    });
    // 50-Hz-Antriebsdaten (optional: ohne sie wie bis 1.5 – Drehzahl nur mit ~9 Hz, Schub aus dem Moment)
    this._watch(IF.PT, {
      WheelMomentDrive4: v => { this._first('drive4', v); this._onDrive4(v); }
    });
    this._watch(IF.V2, {
      statusCarSpeed2: v => {
        const raw = pick(v, 'speedVehicleCentreOfGravity');
        this._first('speed', v);
        if (raw === null || raw === 65535) return;
        this.v.speed = raw * 0.015625; this.v.speedAt = Clock.now();
        if (this.diagnostics) this.diagnostics.accepted('speed');
      }
    });
    this._watch(IF.FES, {
      statusFESVehicleDynamicSwitchHMI: v => {
        const raw = v && typeof v === 'object' ? v.actualValueModeDrivingExperience : v;
        this._first('mode', v);
        const m = driveModeOf(raw);
        if (m && m !== this.mode) { this.mode = m; this.emit('mode', m); }
      },
      statusActualValueTorque2: v => {
        const raw = pick(v, 'actualValueTorqueCrankshaft');
        this._first('torque', v);
        if (raw === null || raw >= 4095) return; // 12 Bit, 4095 = kein Wert (car.js)
        this.v.torque = raw * 0.5 - 1023.5; this.v.torqueAt = Clock.now();
        if (this.diagnostics) this.diagnostics.accepted('torque');
        // Moment kommt mit 23 Hz: nicht bis zur nächsten Drehzahl (9 Hz) warten
        this._kick(this.v.torqueAt);
      }
    });
    // Gang (optional: Auto ohne diese Schnittstelle läuft wie bisher, nur ohne Gang und Schalteffekt)
    this._watch(IF.VI, {
      statusGearboxDrive: v => {
        this._first('gearbox', v);
        if (!v || typeof v !== 'object') return;
        const g = gearOf(v.statusActualGearDrive), st = STAGES[v.statusActualStageDrive];
        if (g === undefined && st === undefined) return;
        this.gearboxSeen = true;
        this._setGear(g, st);
      },
      DataPowerTrain2: v => {
        const raw = v && typeof v === 'object' ? v.statusGearSelectionDrive : undefined;
        this._first('gearsel', v);
        if (this.gearboxSeen) return;
        const sel = selectionOf(raw);
        if (sel) this._setGear(sel.gear, sel.stage);
      }
    });
    this.startAt = Clock.now();
    this._watchSilent(0);
    // Gaspedal nur bei Bedarf abonnieren (siehe _pedalNeeded): jedes Abo kostet beim Hochfahren des Head Units Zeit,
    // und mit Motormoment (FES) wird das Pedal nicht gebraucht
    if (this.getCfg().loadSource === 'pedal') this._watchPedal();
  }

  _watchPedal() {
    if (this.pedalOn) return;
    this.pedalOn = true;
    this.log.info('tomwrks: Gaspedal wird als Lastquelle abonniert');
    this._watch(IF.PEDAL, {
      AngleAcceleratorPedal: v => {
        const raw = pick(v, 'actualValueAngleAcceleratorPedal');
        this._first('pedal', v);
        if (raw === null) return;
        const pct = raw * 0.025;
        if (pct < -2 || pct > 102) return;
        this.v.pedal = clamp(pct, 0, 100); this.v.pedalAt = Clock.now();
        if (this.diagnostics) this.diagnostics.accepted('pedal');
      }
    });
  }

  stop() {
    this.stopped = true;
    if (this.silentTimer) clearTimeout(this.silentTimer);
    this.watches.forEach(w => { try { if (w && w.shutdown) w.shutdown(); } catch (e) { /* egal */ } });
    this.watches = [];
  }

  // signals.watch ist async und liefert { iface, available, proxy, error, shutdown }
  _watch(iface, handlers, attempt) {
    const n = attempt || 0;
    const again = () => {
      if (this.stopped) return;
      const t = setTimeout(() => { if (!this.stopped) this._watch(iface, handlers, n + 1); }, RETRY_MS[Math.min(n, RETRY_MS.length - 1)]);
      if (t.unref) t.unref();
    };
    // dauerhaft nicht da (Auto/Vorschau ohne diese Schnittstelle): nicht wiederholen
    const never = e => /no SOME\/IP config|native module not available|^preview$/.test(String(e));
    if (iface === IF.CDS) this.cds = handlers;
    let p;
    const observed = {};
    Object.keys(handlers).forEach(field => {
      observed[field] = (value, method) => {
        const d = this.diagnostics;
        if (!d || d.state !== 'recording') return handlers[field](value);
        const event = d.received(iface, field, value, method);
        if (iface === IF.PEDAL) d.pedalShared = true;
        d.current = event;
        try { handlers[field](value); } finally { d.current = null; d.record(event); }
      };
    });
    try { p = this.signals.watch(iface, '1', observed, this.log); } catch (e) { p = Promise.reject(e); }
    Promise.resolve(p).then(w => {
      if (!w) return;
      (this.watchStatus || (this.watchStatus = {}))[iface] = w;
      if (w.error) {
        if (n < 3 || n % 10 === 0) this.log.warn('tomwrks: ' + iface + ' nicht verfügbar' + (n ? ' (Versuch ' + (n + 1) + ')' : '') + ': ' + w.error);
        try { if (w.shutdown) w.shutdown(); } catch (e) { /* egal */ }   // halb eingerichtetes Abo nicht stehen lassen
        if (!never(w.error)) again();
        return;
      }
      if (this.stopped) { try { if (w.shutdown) w.shutdown(); } catch (e) { /* egal */ } return; }
      this.watches.push(w);
      if (iface === IF.CDS) this.cdsWatch = w;
      this.log.info('tomwrks: ' + iface + ' abonniert' + (n ? ' (Versuch ' + (n + 1) + ')' : ''));
    }).catch(e => { (this.watchStatus || (this.watchStatus = {}))[iface] = {error: String(e)}; this.log.warn('tomwrks: watch ' + iface + ' fehlgeschlagen: ' + (e && e.message)); again(); });
  }

  // Abo der Drehzahl steht, liefert aber nie etwas (Dienst beim Abonnieren noch nicht bereit): neu abonnieren
  _watchSilent(n) {
    this.silentTimer = setTimeout(() => {
      if (this.stopped || this.v.rpmAt) return;
      const old = this.cdsWatch;
      if (old) {
        this.log.warn('tomwrks: noch keine Drehzahl – abonniere neu (' + (n + 1) + ')');
        this.cdsWatch = null;
        this.watches = this.watches.filter(w => w !== old);
        try { if (old.shutdown) old.shutdown(); } catch (e) { /* egal */ }
        this._watch(IF.CDS, this.cds);
      }
      this._watchSilent(n + 1);
    }, SILENT_MS[Math.min(n, SILENT_MS.length - 1)]);
    if (this.silentTimer.unref) this.silentTimer.unref();
  }

  // die ersten Rohwerte ins Log schreiben (zur Kontrolle der Skalierung)
  _first(name, v) {
    const n = this.logged[name] || 0;
    if (n < 3) {
      this.logged[name] = n + 1;
      try { this.log.info('tomwrks: raw ' + name + ' = ' + JSON.stringify(v)); } catch (e) { /* egal */ }
    }
  }

  fresh(key) { return Clock.now() - this.v[key + 'At'] < FRESH_MS; }

  /** Tempo jetzt (km/h) – unabhängig von der Drehzahl: beim Segeln (Motor aus) kommen keine Drehzahl-Meldungen. */
  speedFresh() { return Clock.now() - this.v.speedAt < SPEED_FRESH_MS; }
  speed() { return this.speedFresh() ? this.v.speed : 0; }

  _sample() {
    const cfg = this.getCfg();
    const now = Clock.now();
    const rpm = this.rpmNow();
    this.lastEmit = now;
    let load = 0, overrun = false, src = cfg.loadSource;
    // Pedal erst abonnieren, wenn es gebraucht wird: Motor läuft, aber kein Motormoment kommt (Auto ohne FES-Moment)
    if (!this.pedalOn && (src === 'pedal' || (src === 'auto' && rpm > 300 && !this.fresh('torque') && now - (this.startAt || now) > 5000))) this._watchPedal();

    if (src === 'auto') src = this.fresh('torque') ? 'torque' : (this.fresh('pedal') ? 'pedal' : 'rpm');
    // Drehzahlanstieg der letzten ~250 ms (U/min pro s) – für alle Lastquellen
    this.rpmHist.push([now, rpm]);
    while (this.rpmHist.length > 2 && now - this.rpmHist[0][0] > 140) this.rpmHist.shift();
    const h0 = this.rpmHist[0];
    const dt = (now - h0[0]) / 1000;
    const slope = dt > 0.04 ? (rpm - h0[1]) / dt : 0;

    if (src === 'torque' && this.fresh('torque')) {
      load = clamp(this.v.torque / (cfg.maxTorque || 400), 0, 1);
      overrun = this.v.torque < -3 && rpm > cfg.carIdle + 300;
    } else if (src === 'pedal' && this.fresh('pedal')) {
      load = this.v.pedal / 100;
      overrun = this.v.pedal < 1 && rpm > cfg.carIdle + 400;
    } else {
      // Ersatz: Drehzahlanstieg
      load = clamp(slope / 1500, 0, 1);
      overrun = slope < -300 && rpm > cfg.carIdle + 400;
    }
    // Runterschalten: Das Getriebe gibt Zwischengas, die Drehzahl springt hoch, das Moment bleibt aber klein oder
    // negativ (Schub). Ohne Ausgleich klang das wie Schub. Schneller Drehzahlanstieg = Gasstoß -> Last und kein Schub.
    if (slope > 900 && rpm > cfg.carIdle + 200) {
      // laufender Gasstoß: den stärkeren Wert halten; ein abgelaufener zählt nicht mehr (vor dem Verlängern prüfen)
      const prev = this.blipUntil > now ? this.blip || 0 : 0;
      this.blipUntil = now + 250;
      this.blip = Math.max(prev, clamp((slope - 900) / 2500, 0.25, 0.75));
    }
    // Pedal-Flag (50 Hz) ist im Mittel 140 ms schneller als das Moment: losgelassen = sofort Schub (nur mit eingelegter
    // Fahrstufe und über dem Leerlauf); getreten = nie Schub (beim Gasgeben ist das Moment kurz noch negativ – das klang
    // wie ein Knall beim Antippen)
    const rel = this._pedalReleased(now);
    if (rel === true && rpm > cfg.carIdle + 300 && this.gearNum !== 0 && this.stage !== 'N' && this.stage !== 'P') {
      if (!overrun) this.stats.pedalOverrun++;
      load = 0; overrun = true;
    } else if (rel === false && overrun) overrun = false;
    if (this.blipUntil > now) { load = Math.max(load, this.blip); overrun = false; } else this.blip = 0;
    // leicht glätten, damit Lastsprünge nicht knacken (steigend schneller als fallend)
    this.load += (load - this.load) * (load > this.load ? 0.6 : 0.4);
    this.loadHist.push([now, this.load]);
    while (this.loadHist.length > 2 && now - this.loadHist[0][0] > SHIFT_LOAD_MS) this.loadHist.shift();

    const pm = cfg.predictMs;
    // Über die Achse fortgeschrieben ist der Wert im Mittel ~40 ms frischer (20-ms-Takt statt 114 ms): weniger vorausrechnen
    const predS = Math.max(0, (typeof pm === 'number' && pm >= 0 ? pm / 1000 : PREDICT_S) - (this.est != null ? 0.04 : 0));
    const ahead = clamp(slope * predS, -PREDICT_MAX, PREDICT_MAX);
    this.emit('sample', {
      rpm: Math.max(0, rpm + ahead),
      load: this.load,
      speed: this.speed(),
      overrun: overrun,
      gear: this.gear(),
      src: src,
      at: now
    });
  }
}

module.exports = VehicleFeed;
module.exports.IF = IF;
module.exports.RETRY_MS = RETRY_MS;
module.exports.SILENT_MS = SILENT_MS;
module.exports.driveModeOf = driveModeOf;
module.exports.gearOf = gearOf;
module.exports.selectionOf = selectionOf;
module.exports.axleRpmOf = axleRpmOf;
module.exports.SHIFT_ARM_MS = SHIFT_ARM_MS;
