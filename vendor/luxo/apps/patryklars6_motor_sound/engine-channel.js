'use strict';
/**
 * 46Wen: LUXO on the audio channel Engine Sound (lfb_enginesound) plays through, with nothing to set up.
 *
 *   engine   the AudioManager source CarLifeMedia -> the front speakers; the music pauses while it plays
 *   overlay  the AudioManager source OAPGenericOverlay -> the front speakers; plays over the music
 *
 * The routing calls are those of Engine Sound's route.js (MIT, loenne007): CarLifeMedia is marked available first,
 * then connect; the PCM goes into the SmartX device at the same time (the luxo-motor-audio service, op "channel").
 * Two differences, because both apps can be installed: a CarLifeMedia connection that is not ours is left alone (the
 * status says so), and a connection the car took away is not taken back until the sound is switched off and on (but once, in the first minute).
 */
const fs = require('fs');
const path = require('path');
const { PcmOutput, SOCKET, inspectSocket } = require('./output');
const { nativeTick } = require('./vehicle');
const net = require('net');

const CC = 'org.genivi.am.commandinterface.CommandControl';
const OBSERVER = 'org.genivi.am.routinginterface.RoutingControlObserver';
const SINK = 1024;              // MediaSink_Front
const CHANNELS = {
    engine: { source: 287, name: 'CarLifeMedia', mark: true },
    overlay: { source: 1048, name: 'OAPGenericOverlay', mark: false }
};
const RELEASE_MS = 4000;        // silent this long: the route goes back to the car
const RETRY_MS = 5000;          // after a connect that failed or found the channel in use
const CHECK_MS = 1500;          // the connection is looked at this often
const SETTLE_MS = 6000;         // the overlay not connected by then: released
const CALL_MS = 5000;
const EARLY_MS = 60000;         // taken away this soon after the connect: once connected again (see check)
// the texts (detail) stay within 29 characters where they can: the main page cuts them there
const STATES = { 0: 'CS_UNKNOWN', 1: 'CS_CONNECTING', 2: 'CS_CONNECTED', 3: 'CS_DISCONNECTING', 4: 'CS_DISCONNECTED', 5: 'CS_SUSPENDED' };
const stateOf = c => STATES[c.connectionState] || String(c.connectionState);

function listOf(reply) {
    if (Array.isArray(reply)) return reply;
    if (!reply || typeof reply !== 'object') return [];
    if (Array.isArray(reply.listConnections)) return reply.listConnections;
    if (Array.isArray(reply.listMainConnections)) return reply.listMainConnections;
    return Object.keys(reply).map(key => reply[key]).find(Array.isArray) || [];
}

/** The two AudioManager interfaces over SOME/IP: call(which, method, args). Proxies are built on the first call. */
class AudioManagerCalls {
    constructor(binding, configDir) { this.binding = binding; this.configDir = configDir; this.proxies = {}; }
    proxy(iface) {
        if (!this.proxies[iface]) {
            this.proxies[iface] = this.build(iface);
            this.proxies[iface].catch(() => { delete this.proxies[iface]; });
        }
        return this.proxies[iface];
    }
    async build(iface) {
        let config;
        try { config = JSON.parse(fs.readFileSync(path.join(this.configDir, iface.replace(/\./g, '_') + '.json'), 'utf8')); }
        catch (error) { throw Error('BMW audio manager not available to the app · reinstall it from the Store'); }
        const proxy = await nativeTick(() => this.binding.buildProxy(config, '1').then(p => p.init().then(() => p)));
        // a fresh proxy answers "Service unavailable" until the provider is found
        await new Promise(resolve => {
            const timer = setTimeout(resolve, 5000), up = value => { if (value) { clearTimeout(timer); resolve(); } };
            nativeTick(() => proxy.subscribeToAvailability(up)).catch(() => {}).then(() => { if (proxy.isAvailable && proxy.isAvailable()) up(true); });
        });
        return proxy;
    }
    async call(iface, method, args) {
        const proxy = await this.proxy(iface);
        return nativeTick(() => proxy.callMethod(method, args || {}, CALL_MS));
    }
}

/** Who may play: one connection of ours, one AudioManager call sequence at a time. */
class ChannelRoute {
    /** options: { am: { call(iface, method, args) }, log, file: our open connection's note (for a start after a crash), clock } */
    constructor(options) {
        this.am = options.am; this.log = options.log || { info() {}, warn() {} }; this.file = options.file; this.clock = options.clock;
        this.kind = null;               // the channel connected or being connected
        this.id = null;
        this.marked = false;
        this.state = 'off';             // off | connecting | connected | busy | failed | lost
        this.detail = 'Ready';
        this.connection = null;         // our connection's state as the car lists it
        this.idleSince = null; this.retryAt = 0; this.checkAt = 0; this.since = 0;
        this.early = false;             // connected again once already
        this.running = null; this.stopping = false;
        this.run(() => this.cleanUp());
    }

    /** One sequence at a time; a second one waits for the caller's next tick. */
    run(fn) {
        this.running = Promise.resolve().then(fn).catch(error => this.log.warn('LUXO audio route: ' + (error && error.message || error)))
            .then(() => { this.running = null; });
        return this.running;
    }

    /** May PCM go out now? From the connect on, as Engine Sound does it. */
    get open() { return (this.state === 'connecting' && this.opened) || this.state === 'connected'; }

    /** Every few ms: the channel wanted now, null for silence. */
    want(kind) {
        const now = this.clock();
        if (this.stopping) return;
        if (!kind) {
            if (this.idleSince === null) this.idleSince = now;
            if (this.state === 'busy' || this.state === 'failed') { this.state = 'off'; this.detail = 'Ready'; this.retryAt = 0; }
            if (!this.running && now - this.idleSince >= RELEASE_MS && (this.kind || this.state === 'lost')) { this.early = false; this.run(() => this.release('off', 'Ready')); }
            return;
        }
        this.idleSince = null;
        if (this.running) return;
        if (this.kind && this.kind !== kind) { this.run(() => this.release('off', 'Ready')); return; }
        if (this.state === 'connected') {
            if (now >= this.checkAt) { this.checkAt = now + CHECK_MS; this.run(() => this.check()); }
            return;
        }
        if (this.state === 'lost' || now < this.retryAt) return;
        this.run(() => this.connect(kind));
    }

    connections() { return this.am.call(CC, 'getListMainConnections', {}).then(listOf); }

    async available(channel, on) {
        // a refused mark is logged only: the connect decides
        try {
            await this.am.call(OBSERVER, 'hookSourceAvailablityStatusChange', { sourceID: channel.source,
                availability: { availability: on ? 'A_AVAILABLE' : 'A_UNAVAILABLE', availabilityReason: 0 } });
        } catch (error) { this.log.warn('LUXO audio source ' + channel.name + ': ' + error.message); }
        this.marked = on;
    }

    async connect(kind) {
        const channel = CHANNELS[kind];
        this.state = 'connecting'; this.detail = 'Connecting the speakers'; this.opened = false;
        try {
            if (channel.mark) {
                const other = (await this.connections()).find(c => c && c.sourceID === channel.source && stateOf(c) !== 'CS_DISCONNECTED');
                if (other) return this.busy();
            }
            this.kind = kind; this.opened = true;
            if (channel.mark) await this.available(channel, true);
            const reply = await this.am.call(CC, 'connect', { sourceID: channel.source, sinkID: SINK });
            const answer = reply && reply.amError;
            this.log.info('LUXO audio: connect ' + channel.name + ' ' + JSON.stringify(reply));
            if (answer === 'E_ALREADY_EXISTS') {
                // not our connection. The overlay is BMW's for all apps: played into, left alone
                if (channel.mark) { this.kind = null; this.marked = false; return this.busy(); }
            } else if (answer !== 'E_OK' && answer !== 0) throw Error('the car refused the speakers (' + answer + ')');
            this.id = answer === 'E_ALREADY_EXISTS' || !Number.isInteger(reply.mainConnectionID) ? null : reply.mainConnectionID;
            this.note({ kind, id: this.id });
            this.state = 'connected'; this.connection = null; this.since = this.clock(); this.checkAt = this.since + 400;
            this.detail = 'Same channel as Engine Sound';
        } catch (error) {
            await this.release('failed', 'Speakers not connected: ' + String(error && error.message || error).slice(0, 90));
            this.log.warn('LUXO audio: ' + this.detail);
            this.retryAt = this.clock() + RETRY_MS;
        }
    }

    busy() {
        this.state = 'busy'; this.opened = false; this.retryAt = this.clock() + RETRY_MS;
        this.detail = 'Switch Engine Sound off first';
    }

    async check() {
        const channel = CHANNELS[this.kind];
        let list;
        try { list = await this.connections(); } catch (error) { return; }          // unreadable: nothing is concluded
        const ours = list.find(c => c && c.sourceID === channel.source && c.sinkID === SINK && (this.id === null || c.mainConnectionID === this.id));
        const before = this.connection;
        this.connection = ours ? stateOf(ours) : 'none';
        if (this.connection !== before) this.log.info('LUXO audio: ' + channel.name + ' ' + this.connection);
        if (this.connection === 'CS_CONNECTED') { this.detail = 'Same channel as Engine Sound'; this.settled = true; return; }
        if (this.connection === 'CS_SUSPENDED') { this.detail = 'Paused by the car'; return; }
        if (this.settled && (!ours || this.connection === 'CS_DISCONNECTED')) {
            // Engine Sound's start removes every CarLifeMedia connection, also ours when both apps start with the car
            if (channel.mark && !this.early && this.clock() - this.since < EARLY_MS) {
                this.early = true;
                await this.release('off', 'Connecting the speakers');
                return;
            }
            // the driver chose another source: not taken back by itself
            await this.release('lost', 'Other audio · turn off and on');
            return;
        }
        if (this.clock() - this.since < SETTLE_MS) { this.detail = 'Connecting the speakers'; return; }
        if (channel.mark) { this.detail = 'Car: speakers not connected'; return; }
        await this.release('failed', 'Overlay refused by the car');
        this.retryAt = this.clock() + 6 * RETRY_MS;
    }

    async release(state, detail) {
        const channel = this.kind && CHANNELS[this.kind], id = this.id;
        this.kind = null; this.id = null; this.connection = null; this.settled = false; this.opened = false;
        this.state = state; this.detail = detail;
        if (!channel) return;
        if (id !== null) {
            try { await this.am.call(CC, 'disconnect', { mainConnectionID: id }); }
            catch (error) { this.log.warn('LUXO audio disconnect: ' + error.message); }
        }
        if (this.marked) await this.available(channel, false);
        this.note(null);
    }

    /** What a crash or a power-off left: only the connection we noted. */
    async cleanUp() {
        let left;
        try { left = JSON.parse(fs.readFileSync(this.file, 'utf8')); } catch (error) { return; }
        const channel = CHANNELS[left.kind];
        if (channel && Number.isInteger(left.id)) {
            const ours = (await this.connections()).find(c => c && c.mainConnectionID === left.id && c.sourceID === channel.source);
            if (ours) {
                await this.am.call(CC, 'disconnect', { mainConnectionID: left.id });
                if (channel.mark) await this.available(channel, false);
            }
        }
        this.note(null);
    }

    note(value) {
        if (!this.file) return;
        try { if (value) fs.writeFileSync(this.file, JSON.stringify(value)); else if (fs.existsSync(this.file)) fs.unlinkSync(this.file); }
        catch (error) { this.log.warn('LUXO audio note: ' + error.message); }
    }

    /** Try again at once, also after another source took over. */
    again() { this.early = false; if (this.state === 'lost' || this.state === 'failed' || this.state === 'busy') { this.state = 'off'; this.detail = 'Ready'; } this.retryAt = 0; }

    /** Another output path was chosen, or the app ends. */
    async stop(last) {
        if (last) this.stopping = true;
        while (this.running) await this.running;
        if (this.kind || this.state !== 'off') await this.run(() => this.release('off', 'Ready'));
    }
}

/** The output main.js plays into (as PcmOutput and CarPlayOutput), for both channels. */
class ChannelOutput {
    constructor(clock, route, endpoint) {
        this.clock = clock; this.route = route; this.kind = 'engine'; this.playing = false;
        this.pcm = new PcmOutput(clock, endpoint || { trusted: () => inspectSocket(SOCKET).trusted, open: () => net.createConnection(SOCKET) });
        this.setKind('engine');
    }
    setKind(kind) {
        this.kind = kind;
        this.pcm.hello = 'LUXO/2 ' + JSON.stringify({ op: 'channel', channel: kind }) + '\n';
    }
    tick(active) {
        this.playing = active !== false;
        this.route.want(this.playing ? this.kind : null);
        if (this.playing && this.route.open) this.pcm.tick(true);
        else if (this.pcm.socket) this.close();
    }
    get channels() { return this.pcm.channels; }
    get acceptedBytes() { return this.pcm.acceptedBytes; }
    get blocks() { return this.pcm.blocks; }
    get state() {
        if (!this.playing) return 'available';
        return !this.route.open ? (this.route.state === 'connecting' || this.route.state === 'off' ? 'connecting' : 'unavailable') : this.pcm.state;
    }
    get detail() {
        if (!this.playing) return 'Ready · same channel as Engine Sound';
        return this.route.open && !this.pcm.channels ? this.pcm.detail : this.route.detail;
    }
    write(pcm) { this.pcm.write(pcm); }
    // our own close is no failure: the next start does not wait
    close() { const open = this.pcm.channels > 0; this.pcm.close(); if (open) this.pcm.nextAttempt = 0; }
    retry() { this.route.again(); this.pcm.retry(); }
    stop(last) { this.close(); return this.route.stop(last); }
}

module.exports = { AudioManagerCalls, ChannelRoute, ChannelOutput, CHANNELS, SINK, CC, OBSERVER };
