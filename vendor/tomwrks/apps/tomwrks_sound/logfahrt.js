'use strict';

const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const readline = require('readline');
const { promisify } = require('util');
const read = promisify(fs.readFile), dirs = promisify(fs.readdir), access = promisify(fs.access);
const { IF } = require('./vehicle_feed');
const { ROUTES } = require('./car_route');

const SHARED = {
  [IF.CDS]: ['statusEngineSpeed2'], [IF.V2]: ['statusCarSpeed2'],
  [IF.FES]: ['statusFESVehicleDynamicSwitchHMI', 'statusActualValueTorque2'],
  [IF.VI]: ['statusGearboxDrive', 'DataPowerTrain2']
};
const MAX_PENDING_BYTES = 256 * 1024;
const MAX_ROW_BYTES = 64 * 1024;
const AM = ['getListMainSources', 'getListMainSinks', 'getListMainConnections'];
function endpoint(iface, instance) { return instance === '1' ? iface : iface + '@' + instance; }
function mono() { const t = process.hrtime(); return t[0] * 1000 + t[1] / 1e6; }
async function python() {
  if (process.env.TOMWRKS_PYTHON) return process.env.TOMWRKS_PYTHON;
  const candidates = [];
  (process.env.PATH || '').split(path.delimiter).filter(Boolean).forEach(d => {
    (process.platform === 'win32' ? ['python.exe','python3.exe'] : ['python3']).forEach(n => candidates.push(path.join(d,n)));
  });
  const stores = await dirs('/var/opt').catch(() => []);
  stores.filter(n => /python/i.test(n)).forEach(n => {
    ['current/bin/python3', 'current/python3', 'current/python/bin/python3','current/usr/bin/python3','bin/python3'].forEach(
      suffix => candidates.push(path.join('/var/opt', n, suffix)));
  });
  for (const p of candidates) { try { await access(p, fs.constants.X_OK); return p; } catch (_) {} }
  throw Error('Python 3 für den Diagnoseexport fehlt');
}

class Logfahrt {
  constructor(host, feed, link, route) {
    this.host = host;
    this.feed = feed;
    this.link = link;
    this.route = route;
    this.root = path.join(host.dataDir || '.', 'logfahrten');
    this.state = 'idle'; this.activeMs = 0; this.traceId = 0; this.clock = mono;
  }

  elapsed() { return this.activeMs + (this.state === 'recording' ? this.clock() - this.since : 0); }

  async start() {
    if (!['idle','done','failed'].includes(this.state)) return;
    this.state = 'scan'; this.message = ''; this.watches = []; this.byEndpoint = {}; this.sources = {};
    this.seq = 0; this.count = 0; this.dropped = 0; this.dropReasons = {}; this.queuePeak = 0; this.errors = 0; this.rate = 0;
    this.activeMs = 0; this.limit = 600000; this.segment = 1; this.engineSamples = new WeakMap();
    this.inputs = {}; this.pedalShared = false; this.seen = new Set(); this.ecus = new Set(); this.assignments = {};
    this.origin = this.clock(); this.utc = new Date().toISOString();
    const spec = this.host.spec;
    this.declared = Object.assign({}, spec.signals);
    Object.keys(spec.diagnosticCandidates || {}).forEach(iface => {
      const fields = this.declared[iface] = Object.assign({}, this.declared[iface]);
      spec.diagnosticCandidates[iface].forEach(field => { fields[field] = 's'; });
    });
    const token = this.token = {};
    try {
      const exe = await python();
      if (token !== this.token) return;
      const child = this.child = cp.spawn(exe, ['-B', '-u', path.join(__dirname, 'logfahrt_worker.py'), this.root],
        {stdio: ['pipe', 'pipe', 'pipe']});
      let reason = '', done = false;
      child.stderr.on('data', b => { reason = (reason + b).slice(-600); });
      child.stdin.on('error', e => { reason = e.message; });
      child.on('error', e => { reason = e.message; });
      child.once('close', () => {
        if (this.token !== token) return;
        this.detach(); this.child = null;
        this.state = done ? 'done' : 'failed';
        if (!done) this.message = reason.trim() || this.message || 'Diagnoseprozess unerwartet beendet';
      });
      readline.createInterface({input: child.stdout}).on('line', line => {
        if (this.token !== token) return;
        try {
          const m = JSON.parse(line);
          if (m.ready && this.state === 'scan') {
            this.assignments = m.documentedEcus || {};
            this.initialize(token).catch(e => { if (this.token === token && this.state === 'scan') this.abort(e); });
          }
          if (m.stop && ['scan','recording','paused'].includes(this.state)) this.stop('storage');
          if (m.archive) { this.message = m.archive; done = true; }
        } catch (e) { this.abort(e); }
      });
      this.control({op:'init', utc:this.utc, origin:this.origin, version:this.host.spec.version,
        simulator:!!(this.host.app && this.host.app.startReason === 'SIMULATOR'),
        declared:this.declared, routes:Object.assign({}, ROUTES, {activeSound:Object.assign({}, ROUTES.activeSound, {source:null})})});
    } catch (e) {
      if (this.token === token) this.abort(e);
    }
  }

  abort(e) {
    this.message = String(e); this.detach();
    if (this.child) this.child.kill(); else this.state = 'failed';
  }

  control(obj) {
    if (this.child && !this.child.stdin.destroyed && !this.child.stdin.writableEnded)
      this.child.stdin.write(JSON.stringify(obj) + '\n');
  }

  async initialize(token) {
    const active = () => this.token === token && this.state === 'scan';
    const signals = this.host.signals;
    const declared = this.declared;
    const subscribe = async (iface, instance) => {
      const id = endpoint(iface, instance);
      if (!active()) return;
      const fields = Object.keys(declared[iface]).filter(k => declared[iface][k] === 's');
      if (!fields.length) return;
      const handlers = {};
      let expired = false;
      let config, failure;
      try {
        if (signals && signals.readConfig) config = await signals.readConfig(iface);
        else if (signals && signals.loadConfig) config = signals.loadConfig(iface);
      } catch (e) { failure = String(e); }
      if (!active()) return;
      fields.forEach(field => {
        const key = id + '.' + field;
        const shared = instance === '1' && ((SHARED[iface] || []).includes(field) || (iface === IF.PEDAL && this.feed.pedalOn));
        const permitted = !failure && (!config || !!(config.fields && config.fields[field]));
        this.sources[key] = {iface, field, instance, access:'SOME/IP notification', shared, ecu:null,
          status: permitted ? 'awaiting_event' : 'unavailable', error:failure || (!permitted ? 'Kein freigegebener Notifier' : null)};
        if (permitted && !shared) handlers[field] = (v, method) => {
          if (active() && !expired) {
            this.sources[key].scanEvent = true;
            this.write({kind:'scanValue', at:this.clock()-this.origin, iface, instance, field, value:v});
          }
          if (!expired && this.token === token && this.state === 'recording' && !(instance === '1' && iface === IF.PEDAL && this.pedalShared))
            this.record(this.received(iface, field, v, method, instance));
        };
      });
      if (!Object.keys(handlers).length) return;
      try {
        if (!signals || !signals.watch) throw Error('SOME/IP nicht verfügbar');
        let timer;
        const setup = Promise.resolve(signals.watch(iface, instance, handlers, {
          warn:msg => { if (active() || (token === this.token && this.state === 'recording')) this.error(id, msg); }
        }, config ? {notificationsOnly:true, config} : {notificationsOnly:true})).then(w => {
          if (expired && w && w.shutdown) { Promise.resolve().then(() => w.shutdown()).catch(() => {}); return null; }
          return w;
        });
        let w;
        try {
          w = await Promise.race([setup, new Promise((_, reject) => {
            timer = setTimeout(() => { expired = true; reject(Error('Zeitlimit beim Abonnieren')); }, 4000);
          })]);
        } finally { clearTimeout(timer); }
        if (!active()) { if (w && w.shutdown) await w.shutdown(); return; }
        if (w) { this.watches.push(w); this.byEndpoint[id] = w; }
        if (!w || w.error) throw Error(w && w.error || 'Kein Abo');
      } catch (e) {
        if (!active()) return;
        this.error(id, String(e));
        Object.keys(handlers).forEach(f => Object.assign(this.sources[id + '.' + f], {status:'unavailable', error:String(e)}));
      }
    };
    for (const iface of Object.keys(declared)) {
      for (const instance of [].concat(declared[iface]._instances || '1')) {
        if (!active()) return;
        await subscribe(iface, instance);
      }
    }
    const audio = {};
    for (const method of AM) {
      if (!active()) return;
      try {
        if (!this.route.am) throw Error('AudioManager-Proxy nicht verfügbar');
        const reply = await signals.call(this.route.am, method, {}, 1500);
        if (!reply || (reply.amError != null && !['E_OK',0].includes(reply.amError))) throw Error(JSON.stringify(reply));
        audio[method] = {reply, at:this.clock()-this.origin};
      } catch (e) { if (!active()) return; audio[method] = {error:String(e)}; this.error(method, String(e)); }
    }
    if (!active()) return;
    this.since = this.clock();
    this.control({op:'inventory', at:this.since - this.origin, sources:this.sources, audio});
    this.state = 'recording';
    this.feed.diagnostics = this;
    this.route.onDiagnosticList = (method, reply) => {
      if (this.state === 'recording') this.write({kind:'audioManager', at:this.clock()-this.origin, method, reply});
    };
    this.pending = new Map();
    this.link.traceParams = msg => {
      if (this.state !== 'recording' || this.pending.size >= 256) return;
      msg.traceId = ++this.traceId;
      this.pending.set(msg.traceId, this.clock() - this.origin);
    };
    this.link.onParamsObserved = m => {
      if (!this.pending.has(m.traceId)) return;
      const at = this.clock() - this.origin;
      this.write({kind:'daemon', at, traceId:m.traceId, processingMs:m.processingMs, synth:m.synth,
        roundTripMs:at - this.pending.get(m.traceId)});
      this.pending.delete(m.traceId);
    };
    this.link.onDiagnosticStatus = value => {
      if (this.state === 'recording') this.write({kind:'audioStatus', at:this.clock()-this.origin, value});
    };
    this.link.onParamsSent = (sample, params, sent) => {
      const at = this.clock() - this.origin;
      if (this.state !== 'recording') return;
      const origin = this.engineSamples.get(sample);
      this.write({kind:'socket', at, segment:this.segment, sampleSeq:origin && origin.seq,
        ageMs:origin && at-origin.at, immediate:!!(origin && this.current && this.current.seq === origin.seq),
        triggerSeq:this.current && this.current.seq, sent, value:params});
      if (!sent) this.pending.delete(params.traceId);
      if (!sent) this.error('audio socket', 'Parameter nicht übergeben');
    };
    this.lastCount = 0; this.lastTick = this.since;
    this.tick();
    this.timer = setInterval(() => this.tick(), 1000);
  }

  tick() {
    if (this.state !== 'recording') return;
    const now = this.clock();
    if (now > this.lastTick) this.rate = (this.count-this.lastCount)*1000/(now-this.lastTick);
    this.lastCount = this.count; this.lastTick = now;
    const at = now-this.origin;
    this.pending.forEach((at, id) => { if (now-this.origin-at > 3000) this.pending.delete(id); });
    const watches = this.feed.watchStatus || {};
    Object.keys(this.sources).forEach(k => {
      const s = this.sources[k], w = s.shared ? watches[s.iface] : this.byEndpoint[endpoint(s.iface, s.instance)];
      if (!w) return;
      const available = typeof w.available === 'boolean' ? w.available : null;
      if (s.providerAvailable === true && available === false) this.error(k, 'Provider nicht mehr verfügbar');
      s.providerAvailable = available;
      const error = w.error || (w.fieldErrors && w.fieldErrors[s.field]);
      if (error && s.error !== String(error)) this.error(k, error);
      if (error) { s.status = 'unavailable'; s.error = String(error); }
      else if (s.shared && s.status === 'unavailable' && w.proxy) { s.status = 'awaiting_event'; s.error = null; }
    });
    this.write({kind:'health', at, segment:this.segment, rss:process.memoryUsage().rss,
      cpu:process.cpuUsage(), connected:this.link.connected, audio:this.link.daemonStatus, socketErrors:this.link.errors, route:{id:this.route.routeId, state:this.route.connState, connection:this.route.conn}, config:this.link.cfg});
    if (this.elapsed() >= this.limit) this.stop('duration');
  }

  error(source, reason) {
    this.errors++;
    this.write({kind:'error', at:this.clock()-this.origin, source, reason:String(reason)});
  }

  received(iface, field, value, method, instance) {
    return {kind:'vehicle', seq:++this.seq, at:this.clock()-this.origin, segment:this.segment, iface, field, instance:instance || '1', method:method || 'unspecified', value};
  }

  accepted(input) {
    if (this.current) this.inputs[input] = {seq:this.current.seq, at:this.current.at};
  }

  processed(sample) {
    if (!this.current) return;
    this.current.processedAt = this.clock()-this.origin;
    this.current.engine = {rpm:sample.rpm, load:sample.load, speed:sample.speed,
      overrun:sample.overrun, gear:sample.gear, src:sample.src};
    this.current.inputs = {};
    if (this.inputs[sample.src] && this.feed.fresh(sample.src))
      this.current.inputs[sample.src] = this.inputs[sample.src];
    if (this.inputs.speed && this.feed.speedFresh()) this.current.inputs.speed = this.inputs.speed;
    this.engineSamples.set(sample, {at:this.current.at, seq:this.current.seq});
  }

  record(event) {
    const k = endpoint(event.iface, event.instance) + '.' + event.field;
    if (this.write(event)) {
      this.count++;
      if (!this.seen.has(k) && this.assignments[event.iface]) this.ecus.add(JSON.stringify(this.assignments[event.iface]));
      this.seen.add(k);
    }
  }

  write(event) {
    const child = this.child;
    const drop = reason => {
      this.dropped++;
      const source = event.iface ? endpoint(event.iface, event.instance || '1') + '.' + event.field : event.kind;
      const key = source + ': ' + reason;
      this.dropReasons[key] = (this.dropReasons[key] || 0) + 1;
      return false;
    };
    if (!child || child.stdin.destroyed) return drop('writer_closed');
    const stream = child.stdin;
    // Node 8 exposes the byte count through _writableState.
    const queued = stream.writableLength === undefined ? stream._writableState.length : stream.writableLength;
    this.queuePeak = Math.max(this.queuePeak, queued);
    if (queued >= MAX_PENDING_BYTES) return drop('backpressure');
    try {
      const line = JSON.stringify(event);
      if (Buffer.byteLength(line) > MAX_ROW_BYTES) return drop('row_too_large');
      stream.write(line + '\n');
      return true;
    } catch (e) { return drop('encode_or_write'); }
  }

  pause() {
    if (this.state !== 'recording') return;
    this.activeMs = this.elapsed(); this.state = 'paused'; this.rate = 0;
    this.control({op:'pause', at:this.clock()-this.origin});
  }
  resume() {
    if (this.state !== 'paused') return;
    this.inputs = {}; this.segment++; this.engineSamples = new WeakMap(); this.since = this.lastTick = this.clock(); this.lastCount = this.count;
    this.state = 'recording'; this.control({op:'resume', at:this.since-this.origin});
  }
  extend() { if (['paused','recording'].includes(this.state)) this.limit += 300000; }
  detach() {
    this.route.onDiagnosticList = null;
    clearTimeout(this.finishTimer);
    clearInterval(this.timer); this.feed.diagnostics = null; this.link.onParamsSent = null;
    this.link.traceParams = this.link.onParamsObserved = this.link.onDiagnosticStatus = null;
    (this.watches || []).splice(0).forEach(w => Promise.resolve().then(() => w.shutdown()).catch(() => {}));
  }
  stop(reason) {
    if (!['scan','recording','paused'].includes(this.state)) return;
    this.activeMs = this.elapsed();
    const endAt = this.clock() - this.origin;
    const observe = this.link.onParamsObserved;
    this.state = 'finishing';
    this.detach();
    if (!this.child) { this.token = null; this.state = 'idle'; return; }
    const finish = () => {
      clearTimeout(this.finishTimer);
      this.link.onParamsObserved = null;
      if (!this.child) return;
      this.control({op:'stop', reason:reason || 'manual', activeMs:this.activeMs, at:endAt,
        limitMs:this.limit, dropped:this.dropped, dropReasons:this.dropReasons, queuePeak:this.queuePeak,
        accepted:this.count, sources:this.sources});
      this.child.stdin.end();
    };
    if (observe && this.pending.size && reason !== 'shutdown') {
      // Only acknowledgements for already queued audio messages may enter during the drain.
      this.link.onParamsObserved = m => { observe(m); if (!this.pending.size) finish(); };
      this.finishTimer = setTimeout(finish, 200);
    } else finish();
  }

  async report(entry) {
    return JSON.parse(await read(path.join(entry.dir, 'report.json'), 'utf8'));
  }
  async export(entry) {
    // Same filesystem: publish the verified ZIP without doubling disk usage.
    const dest = path.join(this.root, 'Export');
    await promisify(fs.mkdir)(dest, 0o700).catch(e => { if (e.code !== 'EEXIST') throw e; });
    const trip = path.join(dest, path.basename(entry.dir));
    await promisify(fs.mkdir)(trip, 0o700).catch(e => { if (e.code !== 'EEXIST') throw e; });
    const target = path.join(trip, path.basename(entry.archive));
    await promisify(fs.link)(path.join(entry.dir, entry.archive), target).catch(e => { if (e.code !== 'EEXIST') throw e; });
    return target;
  }
  async history() {
    const names = await dirs(this.root).catch(e => { if (e.code === 'ENOENT') return []; throw e; });
    const results = [];
    for (const name of names.sort().reverse()) {
      if (!/^trip-[\w.-]+$/.test(name)) continue;
      const dir = path.join(this.root, name);
      try {
        const entry = JSON.parse(await read(path.join(dir, 'index.json'), 'utf8'));
        results.push(Object.assign(entry, {dir}));
      } catch (_) { /* only published reports */ }
    }
    return results;
  }
}
module.exports = Logfahrt;
