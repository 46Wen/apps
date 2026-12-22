'use strict';
const fs = require('fs');
const path = require('path');
const net = require('net');
const cp = require('child_process');
const { SOCKET, inspectSocket, audioErrorText } = require('./output');
const { FRAMES } = require('./sound');

function parked(data) { return data.speed !== null && data.speed === 0 && data.stage === 'P' && data.engine === 'off'; }
function readComponent() {
    try { return { installed: true, version: JSON.parse(fs.readFileSync('/var/opt/luxo-motor-audio/current/component.json', 'utf8')).version }; }
    catch (error) { return { installed: error.code === 'ENOENT' ? false : null, error: error.code || 'INVALID_JSON' }; }
}
const DIAGNOSTIC_SOCKET = '/run/luxo-motor-sound/diagnostics.sock';
function localFile(file) {
    try { return { value: fs.readFileSync(file, 'utf8').slice(0, 8192) }; }
    catch (error) { return { error: error.code || 'READ_FAILED' }; }
}
function request(value, connect, diagnostic) {
    const endpointPath = diagnostic ? DIAGNOSTIC_SOCKET : SOCKET;
    return new Promise((resolve, reject) => {
        if (!connect) {
            const endpoint = inspectSocket(endpointPath);
            if (!endpoint.trusted) return reject(Object.assign(Error('Audio socket not accessible or not trusted'),
                { code: endpoint.error || 'UNTRUSTED_ENDPOINT', path: endpoint.errorPath || endpointPath,
                    endpointPath, syscall: endpoint.syscall }));
        }
        const socket = connect ? connect() : net.createConnection(endpointPath);
        let data = '', finished = false;
        function finish(error, result) {
            if (finished) return; finished = true; clearTimeout(timer); socket.destroy();
            if (error) reject(error); else resolve(result);
        }
        const timer = setTimeout(() => finish(Object.assign(Error('Audio diagnosis: timed out'), { code: 'DIAG_TIMEOUT', path: endpointPath })), 20000);
        socket.on('connect', () => socket.write((diagnostic ? 'LUXODIAG/1 ' : 'LUXO/2 ') + JSON.stringify(value) + '\n'));
        socket.on('error', error => finish(error));
        socket.on('end', () => { if (!finished) finish(Object.assign(Error('No diagnosis reply'), { code: 'NO_RESPONSE' })); });
        socket.on('data', chunk => {
            data += chunk.toString('utf8');
            if (data.length > 393216) return finish(Object.assign(Error('Diagnosis reply too large'), { code: 'REPORT_LIMIT' }));
            if (data.indexOf('\n') < 0) return;
            try {
                if (data.indexOf('ERROR ') === 0) throw Object.assign(Error(audioErrorText(data.trim().slice(6))), { code: data.trim().slice(6) });
                const result = JSON.parse(data);
                if (!result.ok) throw Object.assign(Error(audioErrorText(result.error)), { code: result.error, detail: result.detail });
                finish(null, result.data);
            } catch (error) { finish(error); }
        });
    });
}
function unitStatus() {
    return new Promise(resolve => cp.execFile('systemctl', ['show', 'luxo-motor-audio.socket', 'luxo-motor-audio.service',
        'luxo-motor-diagnostics.socket', 'luxo-motor-diagnostics.service',
        '--property=Id,LoadState,ActiveState,SubState,Result,MainPID,FragmentPath,UnitFileState,Listen,NeedDaemonReload,ExecMainStatus', '--no-pager'], { timeout: 2000, maxBuffer: 16384, encoding: 'utf8' },
        (error, stdout) => resolve(error ? { error: error.code || String(error.message).slice(0, 160) } : { observations: stdout.slice(0, 16384) })));
}

class AudioDiagnostics {
    constructor(options) {
        Object.assign(this, options);
        this.page = 'root'; this.offset = 0; this.version = 0; this.busy = false;
        this.message = 'Not checked yet'; this.service = null; this.error = null; this.local = null;
        this.selected = null; this.channelChoice = 2; this.testResult = null; this.testing = false; this.cancelTest = () => {};
        this.rpc = options.rpc || (value => request(value));
        this.supportRpc = options.supportRpc || (value => request(value, null, true));
        this.support = null; this.supportError = null; this.autoSetupResult = null; this.autoSetupBusy = false;
    }
    /** 46Wen: on the channel Engine Sound plays through (engine-channel.js)? No set-up, no approval there. */
    shared() { return ['service', 'carplay'].indexOf(this.settings.get('audioRoute')) < 0; }
    useChannel(route) { this.settings.set('audioRoute', route); this.output.retry(); this.version++; }
    refresh(extended) {
        if (this.refreshPromise) {
            if (extended !== false && !this.refreshExtended) return this.refreshPromise.then(() => this.refresh(true));
            return this.refreshPromise;
        }
        this.refreshExtended = extended !== false;
        this.refreshPromise = this.collect(extended).then(() => { this.refreshPromise = null; }, error => {
            this.refreshPromise = null; throw error;
        });
        return this.refreshPromise;
    }
    async collect(extended) {
        this.busy = true; this.message = 'Audio diagnosis running'; this.version++;
        try {
            this.local = { component: readComponent(), socket: inspectSocket(SOCKET),
                diagnosticsSocket: inspectSocket(DIAGNOSTIC_SOCKET),
                uid: process.getuid ? process.getuid() : null, gid: process.getgid ? process.getgid() : null,
                groups: process.getgroups ? process.getgroups() : [],
                firmware: localFile('/etc/os-release-id-dlt'),
                cards: localFile('/proc/asound/cards'), pcms: localFile('/proc/asound/pcm'),
                systemd: extended !== false || !this.local ? await unitStatus() : this.local.systemd };
            const answers = await Promise.all([
                this.rpc({ op: 'diagnose', extended: extended !== false }).then(data => ({ data }), error => ({ error })),
                this.supportRpc({ op: 'diagnose', extended: extended !== false }).then(data => ({ data }), error => ({ error }))
            ]);
            const audio = answers[0], support = answers[1];
            if (support.error) {
                this.support = null;
                this.supportError = { code: support.error.code || 'DIAG_FAILED', message: support.error.message,
                    path: support.error.path || DIAGNOSTIC_SOCKET, endpointPath: support.error.endpointPath || DIAGNOSTIC_SOCKET,
                    syscall: support.error.syscall, detail: support.error.detail };
            } else {
                const previous = this.support;
                this.support = support.data; this.supportError = null;
                if (extended === false && previous) {
                    this.support.audioManager = previous.audioManager;
                    this.support.audioJournal = previous.audioJournal;
                }
            }
            if (audio.error) throw audio.error;
            const next = audio.data;
            if (extended === false && this.service) {
                next.systemd = this.service.systemd; next.audioManager = this.service.audioManager;
                next.mediaPrerequisites = this.service.mediaPrerequisites;
                next.diagnosticEndpointHealth = this.service.diagnosticEndpointHealth;
            }
            this.service = next;
            this.error = null;
            this.message = this.settings.get('audioRoute') === 'carplay' ? 'CarPlay Mix: '+(this.output.detail || 'Output not connected yet') : this.shared() ? this.output.detail || 'Same channel as Engine Sound' : this.service.routeError ? audioErrorText(this.service.routeError.code) : 'Service reachable · check sound in the car separately';
        } catch (error) {
            this.service = null; this.error = { code: error.code || 'DIAG_FAILED', message: error.message };
            this.message = audioErrorText(this.error.code) || error.message;
        } finally { this.busy = false; this.version++; }
    }

    maybeRefresh() {
        if (!this.busy && Date.now() >= (this.nextRefresh || 0)) {
            this.nextRefresh = Date.now() + 5000; void this.refresh(false);
        }
    }
    snapshot() {
        const data = this.vehicle.snapshot(), cfg = this.effective ? this.effective(data.mode) : null;
        return { schema: 1, appId: this.spec.id, appVersion: this.spec.version, createdAt: new Date().toISOString(),
            local: this.local, service: this.service, error: this.error,
            independentDiagnostics: this.support, independentDiagnosticsError: this.supportError, autoSetup: this.autoSetupResult,
            engine: this.engine ? Object.assign({}, this.engine) : null,
            transport: { route: this.output.route || 'standard', detail: this.output.detail || null, state: this.output.state, pcmChannels: this.output.channels,
                bytesQueuedToSocket: this.output.acceptedBytes || 0, blocks: this.output.blocks || 0 },
            vehicle: data, signalDiagnostics: this.vehicle.diagnostics ? this.vehicle.diagnostics() : null,
            configuration: cfg ? { zones: cfg.zones, enabled: cfg.enabled, profileId: cfg.profileId, automatic: cfg.auto, audioPack: cfg.audioPack, audioRoute: cfg.audioRoute, soundEngine: cfg.soundEngine, studioProfile: cfg.studioProfile, mixPriority: cfg.mixPriority,
                level: cfg.level, limit: cfg.limit, voice: cfg.voice, routes: cfg.routes } : null,
            applicationGate: this.gate(), amplifierSelection: { value: this.settings.get('speakers'), source: 'user setting', automaticallyVerified: false },
            testResult: this.testResult, audibleOutputAutomaticallyVerified: false };
    }
    gate() {
        const data = this.vehicle.snapshot(), cfg = this.effective ? this.effective(data.mode) : null;
        if (this.engine && this.engine.error) {
            if (cfg && cfg.audioPack === 'installed') return 'Optional recording pack not readable · choose Settings → Engine sound → Recording pack → Built-in. ' + this.engine.error;
            return 'Built-in sound bank not usable: ' + this.engine.error;
        }
        if (!cfg) return 'Configuration not read';
        if (!cfg.enabled) return 'Engine sound switched off';
        if (this.engine && this.engine.tailActive) return 'Short tail after a confirmed engine stop';
        if (!cfg.profileId) return 'Automatic is waiting for the drive mode · choose a profile manually';
        if (!(cfg.gain > 0)) return 'App level or level limit is zero';
        if (cfg.voice && !cfg.voice.engineGain && !cfg.voice.turboGain && !cfg.voice.exhaustGain && !cfg.voice.bang) return 'All sound layers are muted';
        if (data.engine !== 'running') return 'Engine not reported as running';
        if (data.rpm === null) return 'No current engine speed';
        if (data.rpm < 400) return 'Engine speed below the playback threshold';
        return 'Engine and profile ready';
    }
    async save() {
        if (!this.dataDir) { this.message = 'App data folder not available'; this.version++; return; }
        try {
        // A save waits for the current diagnosis instead of serializing a half-filled report.
        await this.refresh();
        const directory = path.join(this.dataDir, 'diagnostics');
        if (!fs.existsSync(directory)) fs.mkdirSync(directory);
        const file = path.join(directory, 'audio-report.json'), temp = file + '.tmp';
        fs.writeFileSync(temp, JSON.stringify(this.snapshot(), null, 2) + '\n', { mode: 0o600 });
        fs.renameSync(temp, file);
        this.saved = file; this.message = 'Diagnosis report saved in the app data'; this.version++;
        return file;
        } catch (error) { this.message = 'Report not saved: ' + (error.code || error.message); this.version++; return null; }
    }
    async operation(value) {
        try { const result = await this.rpc(value); this.message = 'Saved'; this.version++; return result; }
        catch (error) { this.message = audioErrorText(error.code) || error.message; this.version++; return null; }
    }
    // User-requested, read-only discovery first. Reuse an approved overlay,
    // or select a genuinely running/reachable CarPlay mix. Never guess an
    // ALSA device name or replace music without separate consent.
    async autoSetup() {
        if(this.autoSetupBusy || this.changingMode || this.testing)return;
        this.autoSetupBusy=true;this.autoSetupResult={state:'checking',detail:'Checking audio paths'};this.version++;
        try{
            // 46Wen: Engine Sound's channel needs no search
            if (this.output.channel) {
                if (!this.shared()) this.settings.set('audioRoute', 'engine');
                this.output.retry();
                this.autoSetupResult = { state: 'selected', detail: 'Ready · same channel as Engine Sound' };
                return;
            }
            await this.refresh(true);
            const svc=this.service||{},route=svc.route||{},before=this.settings.get('audioRoute');
            let cp={ready:false,reason:'CarPlay DSP not available'};
            if(this.output.carplay && this.output.carplay.readiness)cp=await this.output.carplay.readiness();
            const approvedOverlay=!!(svc.serviceStarted && !svc.routeError && route.approvedOverlay===true && route.device && route.backend!=='bmw-media-source');
            const chosen=approvedOverlay && (before!=='carplay'||!cp.ready)?'service':cp.ready?'carplay':approvedOverlay?'service':null;
            if(chosen){
                this.settings.set('audioRoute',chosen);this.output.retry();
                this.autoSetupResult={state:'selected',detail:chosen==='carplay'?'CarPlay mix selected · check sound in the car':'Approved mixing path selected · check sound in the car',carplay:cp};
            }else{
                const mediaReady=svc.mediaPrerequisites && svc.mediaPrerequisites.state==='requirements-observed';
                this.autoSetupResult={state:'no-mix',detail:mediaReady?'BMW media source possible · needs your consent (it replaces music)':'No confirmed mixing path. Check the devices or export a report.',carplay:cp,mediaReady:!!mediaReady};
            }
        }catch(e){this.autoSetupResult={state:'error',detail:String(e.message||e)};}
        finally{this.autoSetupBusy=false;this.version++;}
    }
    async select() {
        if (await this.operation({ op: 'select', device: this.selected, channels: this.channelChoice, approvedOverlay: true })) {
            this.settings.set('audioRoute','service');
            this.page = 'root'; this.offset = 0; this.output.retry(); await this.refresh();
        }
    }
    async selectMedia() {
        if (this.changingMode) return;
        this.changingMode = true; this.output.close(); this.version++;
        let result;
        try {
            for (let attempt = 0; attempt < 20; attempt++) {
                try { result = await this.rpc({ op: 'select-media', acceptSharedMedia: true }); break; }
                catch (error) {
                    if (error.code !== 'AUDIO_BUSY' || attempt === 19) throw error;
                    await new Promise(resolve => setTimeout(resolve, 150));
                }
            }
            if (result && this.settings.set) this.settings.set('audioRoute','service');
            this.page = 'root'; this.offset = 0;
        } catch (error) { this.message = audioErrorText(error.code) || error.message; }
        finally { this.changingMode = false; this.output.retry(); this.version++; }
        if (result) await this.refresh();
    }
    backSub() { if (this.page === 'root') return false; this.page = 'root'; this.offset = 0; this.version++; return true; }
    turn(step, size) {
        size = size || 5;
        const max = Math.floor((this.rows().length - 1) / size) * size;
        this.offset = Math.max(0, Math.min(max, this.offset + step * size)); this.version++;
    }
    rows() {
        this.maybeRefresh();
        const row = (id, label, value, action) => ({ id, label, value: String(value === undefined || value === null ? 'Not available' : value), action });
        const service = this.service || {}, support = this.support || {}, inventory = service.inventory || support.inventory || {}, route = service.route || {}, negotiated = service.negotiated || {};
        const media = route.backend === 'bmw-media-source';
        const usable = (route.approvedOverlay || (media && route.acceptedSharedMedia)) && !service.routeError;
        const usbMounts = support.usbMounts || service.usbMounts || [];
        const open = page => { this.page = page; this.offset = 0; this.version++; };

        const assessment = service.routeAssessment || {}, prerequisites = service.mediaPrerequisites || {};
        const endpointHealth = service.diagnosticEndpointHealth || support.diagnosticEndpointHealth || {};
        const socketState = (this.local || {}).diagnosticsSocket || {};
        const stateText = state => ({
            'not-selected': 'No audio path selected yet',
            'approval-required': 'Saved · required approval missing',
            'device-not-observed': 'Selected device not seen in the inventory',
            'device-observed': 'Device seen · speaker output not checked',
            'unsupported-device': 'This device cannot be approved as a separate mixing path',
            'unsupported-backend': 'Saved audio mode not supported',
            'inventory-unavailable': 'Inventory not readable · device availability unknown',
            'inventory-changed': 'Inventory changed · check the saved path again',
            'invalid': 'Invalid service configuration',
            'observed': 'Seen · output not proven yet',
            'not-observed': 'Not seen in the current inventory',
            'not-assessed': 'Not checked', 'ambiguous': 'Ambiguous',
            'unavailable': 'List not available · says nothing about missing hardware',
            'unknown': 'Cannot be determined'
        })[state] || 'Not determined yet';
        if (this.page === 'route-check') return [
            row('route-state', 'Selection / approval', stateText(assessment.state)),
            row('media-pcm', 'Media output in the inventory', stateText(prerequisites.pcmState)),
            row('media-manager', 'BMW audio manager', prerequisites.audioManager === 'reachable' ? 'Readable' : 'Not reachable or not checked yet'),
            row('media-source', 'Matching media source', stateText(prerequisites.sourceState)),
            row('media-sink', 'Matching audio sink', stateText(prerequisites.sinkState)),
            row('media-observer', 'Routing interface', prerequisites.routingObserver ?
                prerequisites.routingObserver.requiredMethodDeclared && prerequisites.routingObserver.unambiguousInstance ? 'Catalogue entry unambiguous · reachability not checked yet' : 'Required catalogue entry missing or ambiguous' : 'Not checked'),
            row('check-readonly', 'This check', 'Read only · no approval, source change or PCM opening'),
            row('check-next', 'Set up the audio mode', 'Choose a supported mode yourself', () => open('modes'))
        ];
        if (this.page === 'diagnostic-path') return [
            row('diag-expected', 'Expected diagnosis socket', DIAGNOSTIC_SOCKET),
            row('diag-failed-path', 'Failed file access', this.supportError && this.supportError.path || socketState.errorPath || 'No file error reported'),
            row('diag-unit-state', 'Diagnosis socket state', ({
                'socket-unit-not-installed': 'Socket unit not installed',
                'socket-unit-not-active': 'Socket unit not active',
                'socket-node-not-visible': 'Socket file not visible · check units and namespace in the report',
                'socket-node-observed': 'Socket file seen · check the connection separately'
            })[endpointHealth.state] || 'Not determined yet'),
            row('diag-units', 'Unit details and errors', 'In the JSON report · also through the audio service if reachable'),
            row('diag-export-path', 'USB export if the diagnosis fails', this.service ? 'Possible through the audio service if USB is mounted and writable' : 'Save locally; the report shows whether both accesses are available')
        ];
        if (this.page === 'modes') return [
            row('mode-current', 'Selected audio mode', this.settings.get('audioRoute') === 'carplay' ? 'CarPlay Mix · '+(this.output.detail || 'not connected yet') : this.shared() ? this.output.detail || 'Same channel as Engine Sound' : media ? 'BMW media source · Stereo' : route.device ? 'Separate mixing path' : 'No audio path selected yet'),
            row('mode-engine', 'Engine Sound\'s channel · instead of the music', this.settings.get('audioRoute') === 'engine' ? 'Selected · nothing to set up' : 'Tap to use · the music pauses while it plays', () => this.useChannel('engine')),
            row('mode-over', 'Engine Sound\'s channel · over the music', this.settings.get('audioRoute') === 'overlay' ? 'Selected · nothing to set up' : 'Tap to use · as a navigation prompt', () => this.useChannel('overlay')),
            row('mode-auto', 'Set up automatically', this.autoSetupBusy?'Checking …':this.autoSetupResult?this.autoSetupResult.detail:'Find and select known mixing paths', this.autoSetupBusy?null:()=>this.autoSetup()),
            row('mode-auto-result', 'CarPlay check', this.autoSetupResult && this.autoSetupResult.carplay ? this.autoSetupResult.carplay.reason : 'Start automatic setup'),
            row('mode-power', 'Engine sound', this.settings.get('enabled')===true?'On · '+this.gate():'Off · tap to switch on', this.settings.get('enabled')===true?null:()=>{this.settings.set('enabled',true);this.version++;}),
            row('mode-check', 'Check the audio path · without activating it', 'Show devices, media source and audio manager', () => open('route-check')),
            row('mode-media', 'Set up the BMW media source', prerequisites.state==='requirements-observed'?'Requirements met · replaces music · Stereo':'Check requirements · replaces music · Stereo', () => open('media-consent')),
            row('mode-overlay', 'Choose a separate mixing path', 'Existing mode for proven overlay outputs', () => open('devices')),
            row('mode-carplay', 'CarPlay Mix (Equalizer DSP)', this.settings.get('audioRoute') === 'carplay' ? 'Selected · needs CarPlay music playing' : 'Only with a compatible Equalizer DSP installed', () => {this.settings.set('audioRoute','carplay');this.output.retry();this.version++;}),
            row('mode-standard', 'Use a path set up by hand', this.settings.get('audioRoute') === 'service' ? 'Selected · choose an approved output' : 'Switch to the path chosen above', () => {this.settings.set('audioRoute','service');this.output.retry();this.version++;}),
            row('mode-limit', 'ID7 support', 'Checks the real catalogues, sources and PCMs; no blanket approval')
        ];
        if (this.page === 'media-consent') return [
            row('media-description', 'Managed BMW media source', 'Source and sink from the real AudioManager lists; no fixed numeric IDs'),
            row('media-music', 'Music and volume', 'Replaces radio/CarPlay as the source; the BMW volume also controls the engine sound'),
            row('media-stereo', 'Speakers', 'Stereo only · no separate rear/centre control confirmed'),
            row('media-enable', 'Use this media mode', this.service ? 'Activate on purpose · replaces the current music source' : 'Audio service not reachable at the moment', this.service ? () => this.selectMedia() : null)
        ];
        if (this.page === 'devices') return (inventory.devices || []).map((item, index) => row('device-' + index, item.name,
            item.selectable ? 'Visible · mixing and speakers not checked' : 'OEM/default source · not approved as an overlay', item.selectable && this.service ? () => {
                this.selected = item.name; this.channelChoice = 2; open('approve');
            } : null)).concat([row('device-note', 'No device to choose?', 'Export a diagnosis report; an OEM source is never taken automatically')]);
        if (this.page === 'approve') return [row('chosen-device', 'ALSA device', this.selected),
            row('route-note', 'Requirement', 'The separate mixing path must already be approved in the car'),
            row('channels', 'Requested PCM channels', this.channelChoice, () => { this.channelChoice = ({ 2: 4, 4: 5, 5: 2 })[this.channelChoice]; this.version++; }),
            row('approve', 'Use the approved mixing path', 'Does not confirm audible or independent output', () => this.select())];
        if (this.page === 'usb') return usbMounts.map((target, i) => row('usb-' + i, target, 'Save the diagnosis report here', async () => {
            await this.save();
            let result;
            try {
                const rpc = this.support ? this.supportRpc : this.rpc;
                result = await rpc({ op: 'export', target, report: this.snapshot() });
            } catch (error) {
                this.message = 'USB export failed: ' + (error.code || error.message); this.version++;
            }
            if (result) { this.message = 'USB report: ' + result.path; this.exported = result.path; this.version++; }
        })).concat([row('usb-note', 'USB detection', usbMounts.length ? 'Only existing USB mounts; nothing is formatted' : this.supportError && !this.service ? 'No diagnosis access · save the report locally; photograph the error page' : 'No writable USB mount found')]);
        const mapping = route.speakerMappingVerified ? 'Confirmed by the user after the channel test' : 'Not checked at the speakers';
        const local = this.local || {}, component = local.component || {}, socketInfo = local.socket || {};
        return [row('setup-first', 'Set up audio', this.shared() ? this.output.detail || 'Same channel as Engine Sound' : route.device && !service.routeError ? 'Audio path selected · check the speakers' : 'No confirmed output · set it up here', () => open('modes')),
            row('route-first', 'Check the audio devices found', (inventory.devices || []).length + ' visible PCMs · no automatic approval', () => open('devices')),
            row('refresh', 'Refresh the diagnosis', this.busy ? 'Running' : this.message, () => this.refresh()),
            row('independent', 'Independent diagnosis access', this.support ? 'Reachable · without the PCM process' : this.supportError ? this.supportError.code + ' · show the file path' : 'Not checked yet', () => open('diagnostic-path')),
            row('app-version', 'LUXO app version', this.spec.version),
            row('installed', 'Audio service installed', component.installed === true ? component.version : component.installed === false ? 'Not found' : 'Unknown · ' + (component.error || 'not checked yet')),
            row('started', 'Audio service started / reachable', service.serviceStarted ? 'Yes · PID ' + service.pid : 'Not confirmed · ' + (this.error ? this.error.code : 'not checked yet')),
            row('socket', 'Socket connection', service.serviceStarted ? 'Successful' : socketInfo.error || 'Not checked yet'),
            row('engine', 'PCM engine', this.engine ? this.engine.blocks + ' blocks made · engine state ' + (this.vehicle.snapshot().engine || 'unknown') : 'Not checked'),
            row('sound-quality', 'Sound state', this.engine && this.engine.soundQuality && this.engine.soundQuality.status === 'rejected-by-user' ? 'Working bank rejected for its sound · not released' : 'Recordings and sound quality not finally confirmed'),
            row('gate', 'Engine and profile state', this.gate()),
            row('route', 'Audio path', this.shared() ? 'Same channel as Engine Sound · ' + (this.settings.get('audioRoute') === 'overlay' ? 'over the music' : 'instead of the music') : !this.service ? 'Not checked · service not reachable' : route.device ? (service.stream ? 'Active: ' : 'Selected, no stream: ') + route.device : stateText(assessment.state)),
            row('route-check', 'Check the audio path · without activating it', stateText(assessment.state), () => open('route-check')),
            row('audio-mode', 'Set up the audio mode', media ? 'BMW media source · Stereo · shared BMW volume' : 'Choose a mixing path or the managed BMW media source', () => open('modes')),
            row('devices', 'Show / choose audio devices', !this.service && !this.support ? 'Not determined · both diagnosis accesses missing' : inventory.alsaError ? 'ALSA inventory error: ' + inventory.alsaError.code : (inventory.devices || []).length + ' visible ALSA PCMs', () => open('devices')),
            row('pcm-channels', 'ALSA PCM channels', negotiated.channels ? negotiated.channels + ' accepted · offers ' + (negotiated.supportedChannels || []).join(', ') : 'Known only after a successful opening'),
            row('mapping', 'Speaker mapping', mapping),
            row('stream', 'PCM output to ALSA', service.stream ? service.stream.writtenFrames + ' accepted frames' : 'No active stream'),
            row('ram', 'RAM module / amplifier', 'Not identified automatically · the choice is yours'),
            row('manager', 'BMW audio manager', (service.audioManager || support.audioManager) ? (service.audioManager || support.audioManager).available ? 'Readable · details in the report' : (service.audioManager || support.audioManager).error : 'Not checked'),
            row('music', 'Music in parallel / BMW volume', media ? 'Media mode replaces the music source and follows the BMW volume' : 'Not confirmed in the car; the app level only affects its own PCM data'),
            row('test-stereo', 'Start a quiet stereo test', parked(this.vehicle.snapshot()) ? 'Approved path only · PCM peak 2 % at most' : 'Locked · needs engine off, P, speed 0', usable && parked(this.vehicle.snapshot()) && !this.testing ? () => this.test(2) : null),
            row('test-multi', 'Start a quiet multichannel test', route.channels > 2 ? route.channels + ' requested channels; ALSA checks support' : 'Only with a multichannel path selected', usable && route.channels > 2 && parked(this.vehicle.snapshot()) && !this.testing ? () => this.test(route.channels) : null),
            row('heard', 'Confirm the channel mapping you heard', 'Only after hearing the test of every requested channel', this.testResult && this.testResult.writtenFrames > 0 && this.testResult.channels === route.channels && parked(this.vehicle.snapshot()) ? async () => {
                if (await this.operation({ op: 'confirm', testId: this.testResult.id, heardAllChannels: true })) await this.refresh();
            } : null),
            row('stop-test', 'Stop the audio test', this.testing ? 'Test running' : 'No test active', this.testing ? () => this.cancelTest() : null),
            row('save', 'Save a diagnosis report', this.saved || 'JSON in the existing app data', () => this.save()),
            row('usb', 'Export the diagnosis report to USB', usbMounts.length ? 'Choose a USB drive · independent of the PCM process' : this.supportError && !this.service ? 'No diagnosis access · save locally / photograph the error page' : 'No writable USB mount confirmed', () => open('usb')),
            row('error', 'What blocks the output', this.shared() ? this.gate() === 'Engine and profile ready' ? this.output.detail : this.gate() : service.lastError ? audioErrorText(service.lastError.code) : service.routeError ? audioErrorText(service.routeError.code) : this.message)];
    }
    test(channels, connect) {
        if (this.testing || !parked(this.vehicle.snapshot())) return;
        if (!connect && !inspectSocket(SOCKET).trusted) { this.message = 'Audio test: no trusted socket'; this.version++; return; }
        this.testing = true; this.testResult = null; this.output.close(); this.version++;
        const socket = connect ? connect() : net.createConnection(SOCKET);
        let text = '', timer, ticks = 0, count = 0, complete = false;
        const timeout = setTimeout(() => finish('Audio test: timed out'), 15000);
        const finish = message => { if (complete) return; complete = true; clearTimeout(timeout); clearInterval(timer); socket.destroy(); this.testing = false; this.message = message; this.version++; };
        this.cancelTest = () => finish('Audio test stopped');
        socket.on('error', error => finish('Audio test: ' + (error.code || error.message)));
        socket.on('end', () => finish(this.testResult ? 'Test data sent to ALSA · still confirm the mapping you hear' : 'Test ended without a transfer confirmation'));
        socket.on('connect', () => socket.write('LUXO/2 ' + JSON.stringify({ op: 'test', stationary: true, park: true, engineOff: true, channels }) + '\n'));
        socket.on('data', chunk => {
            text += chunk.toString('utf8');
            if (text.length > 8192) return finish('Invalid test reply');
            while (text.indexOf('\n') >= 0) {
                const at = text.indexOf('\n'), line = text.slice(0, at); text = text.slice(at + 1);
                if (/^ERROR /.test(line)) return finish(audioErrorText(line.slice(6)));
                if (/^READY [245]$/.test(line) && !timer) {
                    count = Number(line.slice(6));
                    timer = setInterval(() => {
                        if (!parked(this.vehicle.snapshot())) return finish('Audio test cancelled · car not safely parked');
                        if (ticks >= count * 50) { clearInterval(timer); return socket.end(); }
                        const channel = Math.floor(ticks / 50), part = ticks % 50, frame = Buffer.alloc(FRAMES * count * 2);
                        if (part === 0) { this.message = 'Audio test ' + (channel + 1) + '/' + count + ': ' + ['Front left', 'Front right', 'Rear left', 'Rear right', 'Center'][channel] + ' expected'; this.version++; }
                        if (part < 30) for (let i = 0; i < FRAMES; i++) {
                            const sample = part * FRAMES + i, edge = Math.min(1, sample / 480, (30 * FRAMES - sample) / 480);
                            const value = Math.round(491 * edge * Math.sin(2 * Math.PI * (440 + channel * 110) * sample / 48000));
                            frame.writeInt16LE(value, (i * count + channel) * 2);
                        }
                        ticks++;
                        if (!socket.write(frame)) finish('Audio test stopped · output congested');
                    }, 20);
                } else if (line.indexOf('TEST_DONE ') === 0) {
                    try { this.testResult = JSON.parse(line.slice(10)); }
                    catch (error) { return finish('Invalid test report'); }
                    finish('PCM test finished · the audible channel mapping is not confirmed automatically');
                }
            }
        });
    }
}
module.exports = { AudioDiagnostics, request, parked, DIAGNOSTIC_SOCKET };
