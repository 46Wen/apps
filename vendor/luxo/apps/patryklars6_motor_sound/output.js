'use strict';

const fs = require('fs');
const net = require('net');
const path = require('path');
const { FRAMES } = require('./sound');

const SOCKET = '/run/luxo-motor-sound/pcm.sock';
const HELLO = 'LUXO/1 S16LE 48000\n';
const RETRY_MS = 3500;
const HANDSHAKE_MS = 18000;
const HEADER_LIMIT = 160;
const ERRORS = {
    ALSA_UNAVAILABLE: 'The audio service\'s ALSA library is not available',
    ALSA_ROUTE_MISSING: 'Audio service present · no confirmed ALSA mixing path',
    ALSA_OPEN_FAILED: 'Channel in use or not allowed · is Engine Sound still playing?',
    ALSA_FORMAT_UNSUPPORTED: 'Audio mixing path does not support the PCM format',
    CONFIG_INVALID: 'The audio service\'s configuration is invalid',
    AUDIO_WRITE_FAILED: 'Write error on the audio mixing path · check the service log'
};
Object.assign(ERRORS, {
    ROUTE_NOT_SELECTED: 'No audio path selected · open Set up the audio mode',
    ROUTE_APPROVAL_REQUIRED: 'Audio path saved, but the required approval is missing',
    ROUTE_BACKEND_UNSUPPORTED: 'This service does not support the saved audio mode',
    ROUTE_INVENTORY_UNAVAILABLE: 'Audio devices could not be read · no proof of missing hardware',
    MEDIA_UNSUPPORTED: 'BMW media source not fully available on this MGU · check the diagnosis report',
    MEDIA_SOURCE_BUSY: 'Another session is already using the BMW media source',
    MEDIA_CONNECT_FAILED: 'The BMW audio manager did not confirm the media connection',
    MEDIA_CONNECT_TIMEOUT: 'The BMW source does not reach a confirmed connection state',
    MEDIA_MANAGER_UNAVAILABLE: 'BMW audio services are not reachable',
    MEDIA_SOURCE_LOST: 'Another BMW audio source was chosen · select the media mode again to continue',
    MEDIA_LOCK_UNSAFE: 'Unexpected SmartX runtime permissions · output not opened',
    CHANNEL_UNKNOWN: 'The audio service does not know this channel · update it in the Store',
    CHANNEL_ACCESS: 'The audio service may not open the BMW audio channel',
    ENOENT: 'Audio socket missing · check that the service is installed and started',
    EACCES: 'Access to the audio service denied · check UID and socket permissions',
    ECONNREFUSED: 'Audio socket present, but the service accepts no connection',
    UNTRUSTED_ENDPOINT: 'The audio socket or its folder is not trusted',
    DIAG_TIMEOUT: 'The audio diagnosis does not answer in time',
    NO_RESPONSE: 'The audio service sent no diagnosis reply',
    TEST_REQUIRED: 'No matching finished channel test, or it has expired',
    HEARING_CONFIRMATION_REQUIRED: 'You must expressly confirm the mapping you heard for every channel',
    NO_APPROVED_ROUTE: 'No separately approved mixing path selected', ROUTE_MISSING: 'Selected ALSA device missing',
    ROUTE_CHANGED: 'Audio setup changed · check the path approval again', PEER_DENIED: 'App UID rejected by the audio service',
    ALSA_OPEN_TIMEOUT: 'Audio device does not answer when opened', AUDIO_BUSY: 'An audio stream is already active',
    AUDIO_WORKER_EXITED: 'ALSA output process ended', PARK_REQUIRED: 'Audio test needs engine off, P and standstill',
    ROUTE_NOT_SELECTABLE: 'This OEM or default source is not an approved mixing path',
    APPROVAL_REQUIRED: 'The separate mixing route must be expressly approved', NO_USB: 'No writable USB drive found'
});

function inspectSocket(socketPath, fileSystem) {
    fileSystem = fileSystem || fs;
    let checkedPath = path.dirname(socketPath);
    try {
        const dir = fileSystem.lstatSync(checkedPath);
        checkedPath = socketPath;
        const socket = fileSystem.lstatSync(checkedPath);
        const trusted = dir.isDirectory() && dir.uid === 0 && (dir.mode & 0o022) === 0 && socket.isSocket() && socket.uid === 0;
        return { path: socketPath, exists: true, trusted, uid: socket.uid, gid: socket.gid, mode: (socket.mode & 0o777).toString(8),
            error: trusted ? null : 'UNTRUSTED_ENDPOINT' };
    } catch (error) { return { path: socketPath, checkedPath, errorPath: error.path || checkedPath,
        syscall: error.syscall || 'lstat', exists: error.code === 'ENOENT' ? false : null,
        trusted: false, error: error.code || 'STAT_FAILED' }; }
}

function trustedSocket(socketPath) {
    try {
        return inspectSocket(socketPath).trusted;
    } catch (e) {
        return false;
    }
}

class PcmOutput {
    constructor(clock, endpoint) {
        this.clock = clock;
        this.endpoint = endpoint || { trusted: () => trustedSocket(SOCKET), open: () => net.createConnection(SOCKET) };
        this.nextAttempt = 0;
        this.socket = null;
        this.channels = 0;
        this.blockedAt = null;
        this.state = 'waiting';
        this.detail = 'Checking the audio service';
        this.timer = null;
        this.probing = false;
        this.acceptedBytes = 0;
        this.blocks = 0;
    }

    tick(active) {
        active = active !== false;
        const now = this.clock();
        if (this.socket && this.probing === active) this.close('waiting');
        if (this.socket) {
            if (this.blockedAt !== null && now - this.blockedAt > 40) {
                this.detail = 'Audio output overloaded · reconnecting';
                this.close('waiting');
            }
            return;
        }
        if (now < this.nextAttempt) return;
        this.nextAttempt = now + RETRY_MS;
        if (!this.endpoint.trusted()) {
            this.detail = 'Audio service not reachable · check luxo-motor-audio in the Store';
            return;
        }
        try {
            const socket = this.endpoint.open();
            this.socket = socket;
            this.probing = !active;
            let header = '';
            this.timer = setTimeout(() => {
                if (this.socket === socket && this.channels === 0) {
                    this.detail = 'The audio service does not answer in time';
                    this.close('waiting');
                }
            }, HANDSHAKE_MS);
            const disconnected = error => {
                if (this.socket === socket) {
                    this.detail = error && error.code ? 'Audio-Socket: ' + error.code : 'Connection to the audio service lost';
                    this.close('waiting');
                }
            };
            socket.on('error', disconnected);
            socket.on('end', disconnected);
            socket.on('close', disconnected);
            socket.on('connect', () => {
                if (this.socket === socket) socket.write(active ? this.hello || HELLO : 'PROBE\n');
            });
            socket.on('drain', () => {
                if (this.socket === socket) this.blockedAt = null;
            });
            socket.on('data', chunk => {
                if (this.socket !== socket) return;
                if (header.length + chunk.length > HEADER_LIMIT) return this.close('waiting');
                header += chunk.toString('ascii');
                if (header.indexOf('\n') < 0) return;
                const error = /^ERROR ([A-Z_]+)\n$/.exec(header);
                if (error) {
                    this.detail = ERRORS[error[1]] || 'The audio service reports an error';
                    return this.close('unavailable');
                }
                if (!active && /^STATUS available [245]\n$/.test(header)) {
                    this.detail = 'ALSA mixing path present · check the speaker connection in the car';
                    return this.close('available');
                }
                if (this.channels || !/^READY [245]\n$/.test(header)) {
                    this.detail = 'The audio service uses an unknown protocol';
                    return this.close('unavailable');
                }
                clearTimeout(this.timer);
                this.channels = Number(header[6]);
                header = '';
                this.state = 'connected';
                this.detail = 'PCM connected · ' + this.channels + ' channels · check sound in the car';
            });
            this.state = 'connecting';
        } catch (e) {
            this.close('waiting');
        }
    }

    write(pcm) {
        if (!this.socket || !this.channels || this.blockedAt !== null || pcm.length !== FRAMES * this.channels * 2) return;
        try {
            if (!this.socket.write(pcm)) this.blockedAt = this.clock();
            this.acceptedBytes += pcm.length;
            this.blocks++;
        } catch (e) {
            this.close('waiting');
        }
    }

    close(state) {
        clearTimeout(this.timer);
        this.timer = null;
        const socket = this.socket;
        if (socket) {
            this.nextAttempt = this.clock() + RETRY_MS;
            this.socket = null;
            socket.destroy();
        }
        this.channels = 0;
        this.blockedAt = null;
        this.state = state || 'waiting';
    }

    retry() {
        this.close();
        this.nextAttempt = 0;
    }
}

module.exports = { PcmOutput, inspectSocket, SOCKET, audioErrorText: code => ERRORS[code] || code };
