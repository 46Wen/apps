'use strict';
/* 46Wen: LUXO on Engine Sound's channel (engine-channel.js) against a pretended AudioManager and audio service.
 *   node --test vendor/patches/luxo/test_channel.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const net = require('net');
const os = require('os');
const path = require('path');
const APP = path.join(__dirname, '..', '..', 'luxo', 'apps', 'patryklars6_motor_sound');
const { ChannelRoute, ChannelOutput, CC, OBSERVER } = require(path.join(APP, 'engine-channel.js'));
const { RoutedOutput } = require(path.join(APP, 'carplay-output.js'));
const { resolveSettings, Synth } = require(path.join(APP, 'sound.js'));
const spec = require(path.join(APP, 'app.json'));
const ENGINE_ROUTE = require(path.join(APP, '..', '..', '..', 'enginesound', 'apps', 'lfb_enginesound', 'route.js'));
const { CHANNELS, SINK } = require(path.join(APP, 'engine-channel.js'));

class Car {
    constructor() { this.list = [{ mainConnectionID: 1, sourceID: 5, sinkID: SINK, connectionState: 'CS_CONNECTED' }]; this.available = {}; this.calls = []; this.next = 10; this.refuse = null; }
    async call(iface, method, args) {
        this.calls.push(method + ' ' + JSON.stringify(args));
        if (iface === OBSERVER) { this.available[args.sourceID] = args.availability.availability; return {}; }
        assert.equal(iface, CC);
        if (method === 'getListMainConnections') return { amError: 'E_OK', listConnections: this.list.map(c => Object.assign({}, c)) };
        if (method === 'connect') {
            if (this.refuse) return { amError: this.refuse };
            if (this.list.some(c => c.sourceID === args.sourceID)) return { amError: 'E_ALREADY_EXISTS', mainConnectionID: 0 };
            const id = this.next++;
            this.list.push({ mainConnectionID: id, sourceID: args.sourceID, sinkID: args.sinkID,
                connectionState: args.sourceID !== 287 || this.available[287] === 'A_AVAILABLE' ? 'CS_CONNECTED' : 'CS_CONNECTING' });
            return { amError: 'E_OK', mainConnectionID: id };
        }
        this.list = this.list.filter(c => c.mainConnectionID !== args.mainConnectionID);
        return { amError: 'E_OK' };
    }
    of(source) { return this.list.filter(c => c.sourceID === source); }
}
const settle = () => new Promise(resolve => setTimeout(resolve, 5));
function rig(car, file) {
    const t = { now: 1000 };
    const route = new ChannelRoute({ am: car, clock: () => t.now, file });
    const step = async (ms, kind) => { t.now += ms; route.want(kind); await settle(); };
    return { t, route, step };
}

test('the channels are the ones Engine Sound plays through', () => {
    for (const [kind, theirs] of [['engine', ENGINE_ROUTE.EXCLUSIVE], ['overlay', ENGINE_ROUTE.MIX_DEFAULT]]) {
        assert.equal(CHANNELS[kind].source, theirs.source); assert.equal(CHANNELS[kind].name, theirs.name);
        assert.equal(CHANNELS[kind].mark, theirs.markAvailable); assert.equal(SINK, theirs.sink);
    }
});

test('connects by itself, holds over a short gap, gives the speakers back after 4 s', async () => {
    const car = new Car(), { route, step } = rig(car); await settle();
    await step(10, 'engine');
    assert.equal(route.state, 'connected'); assert.equal(car.of(287).length, 1);
    await step(2000, 'engine'); assert.equal(route.connection, 'CS_CONNECTED');
    await step(10, null); await step(1000, null); assert.equal(car.of(287).length, 1);
    await step(10, 'engine'); await step(10, null); await step(4100, null);
    assert.equal(car.of(287).length, 0); assert.equal(car.available[287], 'A_UNAVAILABLE'); assert.equal(route.state, 'off');
});

test('Engine Sound playing is left alone and named; LUXO follows once it is off', async () => {
    const car = new Car(); car.list.push({ mainConnectionID: 7, sourceID: 287, sinkID: SINK, connectionState: 'CS_CONNECTED' });
    const { route, step } = rig(car); await settle(); await step(10, 'engine');
    assert.equal(route.state, 'busy'); assert.match(route.detail, /Engine Sound/); assert.equal(route.open, false);
    assert.equal(car.of(287)[0].mainConnectionID, 7); assert.equal(car.available[287], undefined);
    car.list = car.list.filter(c => c.mainConnectionID !== 7);
    await step(5100, 'engine'); assert.equal(route.state, 'connected');
});

test('cut by Engine Sound starting with the car: back once; another source later: not taken back', async () => {
    const car = new Car(), { route, step } = rig(car); await settle();
    await step(10, 'engine'); await step(2000, 'engine');
    car.list = car.list.filter(c => c.sourceID !== 287); car.available[287] = 'A_UNAVAILABLE';
    await step(2000, 'engine'); await step(10, 'engine');
    assert.equal(route.state, 'connected'); assert.equal(car.of(287)[0].connectionState, 'CS_CONNECTED');
    await step(2000, 'engine');
    car.list = car.list.filter(c => c.sourceID !== 287);
    await step(2000, 'engine'); for (let i = 0; i < 10; i++) await step(5000, 'engine');
    assert.equal(route.state, 'lost'); assert.equal(car.of(287).length, 0);
    route.again(); await step(10, 'engine'); assert.equal(route.state, 'connected');
});

test('a refused connect leaves nothing behind and is tried again', async () => {
    const car = new Car(); car.refuse = 'E_NOT_POSSIBLE';
    const { route, step } = rig(car); await settle(); await step(10, 'engine');
    assert.equal(route.state, 'failed'); assert.equal(car.available[287], 'A_UNAVAILABLE'); assert.match(route.detail, /E_NOT_POSSIBLE/);
    car.refuse = null; await step(1000, 'engine'); assert.equal(route.state, 'failed');
    await step(5000, 'engine'); assert.equal(route.state, 'connected');
});

test('a connection a crash left is removed at the start, only ours', async () => {
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'luxo-')), 'state.json');
    const car = new Car(), first = rig(car, file); await settle(); await first.step(10, 'engine');
    assert.ok(fs.existsSync(file));
    const second = rig(car, file); await settle();
    assert.equal(car.of(287).length, 0); assert.equal(car.list.length, 1); assert.ok(!fs.existsSync(file));
    await second.step(10, 'overlay'); assert.equal(car.of(1048).length, 1);
    await second.route.stop(true); assert.equal(car.of(1048).length, 0);
});

test('the sound goes to the service on that channel, and the choice between the outputs releases it', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'luxo-')), sock = path.join(dir, 's'); let hello = '', bytes = 0;
    const server = net.createServer(c => { let head = true; c.on('error', () => {}); c.on('data', d => { if (head) { hello += d; if (hello.indexOf('\n') >= 0) { head = false; c.write('READY 2\n'); } } else bytes += d.length; }); });
    await new Promise(resolve => server.listen(sock, resolve));
    const car = new Car(), clock = () => performance.now(), route = new ChannelRoute({ am: car, clock });
    const idle = { close() {}, retry() {}, tick() {}, channels: 0 };
    const channel = new ChannelOutput(clock, route, { trusted: () => true, open: () => net.createConnection(sock) });
    const output = new RoutedOutput(idle, idle, channel);
    output.setRoute('engine'); assert.equal(output.active, channel);
    output.tick(false); assert.match(output.detail, /Ready/);
    for (let i = 0; i < 40 && !output.channels; i++) { output.tick(); await settle(); }
    assert.equal(output.channels, 2); assert.equal(hello, 'LUXO/2 {"op":"channel","channel":"engine"}\n');
    assert.equal(output.detail, 'Same channel as Engine Sound');
    output.write(Buffer.alloc(3840)); await settle(); assert.equal(bytes, 3840);
    output.setRoute('carplay'); await settle(); await settle();
    assert.equal(car.of(287).length, 0); assert.equal(output.active, idle);
    server.close();
});

test('the default plays there, loud enough, never clipped; no drive mode is no silence', () => {
    const values = Object.assign({}, ...spec.settings.map(s => ({ [s.key]: s.default })), { enabled: true });
    const level = (over, mode) => {
        const cfg = resolveSettings(key => Object.assign({}, values, over)[key], mode), synth = new Synth(); let sum = 0, n = 0, peak = 0;
        for (let i = 0; i < 120; i++) {
            const pcm = synth.render({ rpm: 1800, engine: 'running', pedal: { value: .35, at: i * 20, sequence: i }, torque: 200, stage: 'D', idle: false, speed: 50 }, cfg, 2);
            if (i > 60) for (let at = 0; at < pcm.length; at += 2) { const x = pcm.readInt16LE(at) / 32768; sum += x * x; n++; peak = Math.max(peak, Math.abs(x)); }
        }
        return { db: 10 * Math.log10(sum / n), peak, cfg };
    };
    assert.equal(level({}, null).cfg.audioRoute, 'engine');
    for (const mode of [null, 'sport']) for (const over of [{}, { soundEngine: 'studio' }, { soundEngine: 'studio', studioProfile: 'real_v8_novitec' }]) {
        const r = level(over, mode); assert.ok(r.db > -34 && r.db < -14, JSON.stringify([mode, over, r.db]));
    }
    const loud = level({ level: 100, limit: 100, mixPriority: 'direct' }, 'sportPlus'); assert.ok(loud.peak <= .901, String(loud.peak));
    const before = level({ audioRoute: 'carplay' }, 'sport'); assert.equal(before.cfg.outputGain, 1); assert.ok(before.db < -36);
});
