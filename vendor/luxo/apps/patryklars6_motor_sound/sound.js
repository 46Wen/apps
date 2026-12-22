'use strict';

const RATE = 48000;
const FRAMES = 960;
const PEAK = 0.36;
const CHANNEL_GAIN = 8;      // 46Wen: +18 dB
const { RecordedSynth } = require('./recorded-synth');
const { Studio, select } = require('./studio');

const PROFILES = {
    v6: { label: 'V6 Sound', engine: 0.75, exhaust: 0.56, turbo: 0.23, bass: 0.43, lift: 0.25, voice: [0.85, 0.5, 0.32, 0.13], uneven: 0.08, pulses: 3 },
    v8: { label: 'V8 Sound', engine: 0.77, exhaust: 0.75, turbo: 0.13, bass: 0.62, lift: 0.17, voice: [1, 0.46, 0.22, 0.09], uneven: 0.19 },
    f90: { label: 'BMW M5 F90', engine: 0.82, exhaust: 0.64, turbo: 0.35, bass: 0.51, lift: 0.33, voice: [0.91, 0.55, 0.34, 0.21], uneven: 0.1 },
    m: { label: 'BMW M Sound', engine: 0.73, exhaust: 0.69, turbo: 0.22, bass: 0.39, lift: 0.27, voice: [0.78, 0.42, 0.48, 0.23], uneven: 0.065 },
    diesel: { label: 'Sport Diesel', engine: 0.66, exhaust: 0.6, turbo: 0.43, bass: 0.7, lift: 0.36, voice: [0.9, 0.28, 0.16, 0.07], uneven: 0.26, pulses: 3 }
};
const SPEAKERS = {
    standard: { label: 'Standard', trim: 0.76, bass: 0.3, rear: true },
    hifi: { label: 'BMW HiFi', trim: 0.82, bass: 0.4, rear: true },
    hk: { label: 'Harman Kardon', trim: 0.78, bass: 0.46, rear: true },
    bw: { label: 'Bowers & Wilkins', trim: 0.72, bass: 0.44, rear: true },
    up8: { label: 'MATCH UP 8', trim: 0.72, bass: 0.43, rear: true },
    up10: { label: 'MATCH UP 10', trim: 0.7, bass: 0.45, rear: true },
    other: { label: 'Other / aftermarket', trim: 0.7, bass: 0.5, rear: true }
};
const MODES = {
    eco: { label: 'ECO PRO', profile: 'v8', level: 0.35 },
    comfort: { label: 'COMFORT', profile: 'v8', level: 0.55 },
    sport: { label: 'SPORT', profile: 'f90', level: 0.8 },
    sportPlus: { label: 'SPORT PLUS', profile: 'm', level: 1 },
    individualMode: { label: 'INDIVIDUAL', profile: 'individual', level: 0.8 }
};

const CHARACTERS = {
    natural: { harmonic: 1, body: 1, rough: 1 },
    deep: { harmonic: 0.55, body: 1.4, rough: 0.85 },
    balanced: { harmonic: 0.83, body: 0.85, rough: 0.72 },
    sport: { harmonic: 1.24, body: 0.9, rough: 1.15 },
    mperformance: { harmonic: 1.45, body: 1.08, rough: 1.32 }
};
const TURBOS = {
    soft: { base: 360, pitch: 0.9, second: 0.03 },
    classic: { base: 530, pitch: 1, second: 0.06 },
    high: { base: 720, pitch: 1.2, second: 0.13 },
    twin: { base: 570, pitch: 1.08, second: 0.31 }
};
const ROUTES = [
    { id: 'engine', balance: 0, fader: -0.85, center: 0.55 },
    { id: 'turbo', balance: 0.7, fader: -0.8, center: 0 },
    { id: 'exhaust', balance: 0, fader: 0.8, center: 0 },
    { id: 'bang', balance: 0, fader: 0.9, center: 0 }
];

const ZONE_PRESETS = {
    natural: [1,1,.15], front: [1,.35,.10], rear: [.40,1,.05], touring: [.90,1,.10]
};
const LEVEL_KEYS = new Set(['engine', 'turbo', 'exhaust', 'bass', 'lift']);

function profileSetting(profile, key) {
    return profile === 'individual' && LEVEL_KEYS.has(key) ? key : profile + '_' + key;
}

function position(value, fallback) {
    if (Number.isFinite(value)) return percent(value, fallback, -1);
    if (typeof value !== 'string' || value === 'global' || value === '') return fallback;
    const number = Number(value);
    return Number.isFinite(number) ? percent(number, fallback, -1) : fallback;
}

const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));
function percent(value, fallback, low) {
    return Number.isFinite(value) ? clamp(value / 100, low || 0, 1) : fallback;
}

function resolveSettings(get, mode) {
    const auto = get('autoMode') !== false;
    const drive = auto && has(MODES, mode) ? MODES[mode] : null;
    const requested = get(drive ? mode : 'manualProfile');
    // 46Wen: no drive mode from the car: the manual profile instead of silence
    const profileId = (requested === 'individual' || has(PROFILES, requested) ? requested : (drive ? drive.profile : 'v8'));
    const individual = profileId === 'individual';
    const base = get('individualBase');
    const preset = PROFILES[individual && has(PROFILES, base) ? base : (has(PROFILES, profileId) ? profileId : 'v8')];
    const source = profileId || 'v8';
    const value = key => get(profileSetting(source, key));
    const voice = Object.assign({}, preset);
    voice.bank = Object.keys(PROFILES).find(id => PROFILES[id] === preset);
    voice.popPitch = ({ v6: 1.08, v8: .82, f90: .97, m: 1.12, diesel: .7 })[voice.bank];
    for (const key of LEVEL_KEYS) voice[key] = percent(value(key), preset[key]);
    for (const layer of ['engine', 'turbo', 'exhaust']) {
        const level = percent(value(layer + 'Volume'), 1);
        voice[layer + 'Gain'] = value(layer + 'On') === false ? 0 : level;
    }
    voice.liftGain = value('liftOn') === false ? 0 : voice.turboGain;
    voice.bang = value('bangOn') === true ? percent(value('bang'), 0.5) : 0;
    voice.bassGain = value('bassOn') === false ? 0 : 1;
    voice.depth = percent(value('depth'), 0.5);
    voice.boost = value('boostOn') === false ? 0 : percent(value('boost'), 0.4);
    voice.bangRate = percent(value('bangRate'), 0.3);
    voice.bangVolume = percent(value('bangVolume'), 1);
    voice.hardness = percent(value('bangHardness'), .85);
    voice.shiftOn = value('shiftOn') !== false;
    voice.shiftBangOn = value('shiftBangOn') !== false;
    voice.shiftTurboOn = value('shiftTurboOn') !== false;
    voice.shiftLevel = percent(value('shiftLevel'), .65);
    voice.shutdownTailOn = value('shutdownTailOn') !== false;
    voice.shutdownLevel = percent(value('shutdownLevel'), .45);
    const turboStyle = value('turboStyle');
    voice.turboStyle = has(TURBOS, turboStyle) ? TURBOS[turboStyle] : TURBOS.classic;
    const character = value('character');
    voice.character = has(CHARACTERS, character) ? CHARACTERS[character] : CHARACTERS.natural;
    const requestedSpeaker = get('speakers');
    const speakerId = has(SPEAKERS, requestedSpeaker) ? requestedSpeaker : 'standard';
    const speaker = speakerId === 'other' ? Object.assign({}, SPEAKERS.other, {
        rear: get('rear') !== false, trim: percent(get('otherTrim'), 0.7), bass: percent(get('otherBass'), 0.5)
    }) : SPEAKERS[speakerId];
    const balance = position(value('balance'), percent(get('balance'), 0, -1));
    const fader = speaker.rear ? position(value('fader'), percent(get('fader'), 0, -1)) : -1;
    const presetZones = ZONE_PRESETS[get('speakerPreset')];
    const zones = presetZones || [percent(get('frontGain'),1),percent(get('rearGain'),1),percent(get('centerGain'),1)];
    const routes = ROUTES.map(route => ({
        balance: panOffset(position(value(route.id + 'Pan'), route.balance), balance),
        fader: speaker.rear ? panOffset(position(value(route.id + 'Fader'), route.fader), fader) : -1,
        center: route.id === 'engine' ? percent(value('engineCenter'), route.center) : 0,
        trim: percent(value(route.id + 'RouteGain'), 1), zones
    }));
    if (get('soundEngine')==='studio' && select(get('studioProfile'),profileId).kind==='recording') {
        voice.engine=percent(get('realV8_engine'),.75);voice.engineGain=get('realV8_engineOn')===false?0:1;
        voice.exhaust=percent(get('realV8_exhaust'),.75);voice.exhaustGain=get('realV8_exhaustOn')===false?0:1;
        voice.bass=percent(get('realV8_bass'),.55);voice.bassGain=get('realV8_bassOn')===false?0:1;
    }
    const audioRoute = ['overlay', 'carplay', 'service'].indexOf(get('audioRoute')) >= 0 ? get('audioRoute') : 'engine';
    const level = percent(get('level'), 0.3);
    const limit = percent(get('limit'), 0.55);
    const ceiling = Math.min(level, limit);
    const mixPriority = ['background','balanced','direct'].indexOf(get('mixPriority'))>=0?get('mixPriority'):'background';
    const mixFactor = {background:.50,balanced:.78,direct:1}[mixPriority];
    return {
        auto, soundEngine: get('soundEngine') === 'studio' ? 'studio' : 'recorded',
        studioProfile: get('studioProfile') || 'auto', torqueMax: Number(get('torqueMax')) > 0 ? Number(get('torqueMax')) : 820,
        // 46Wen: engine / overlay = the channel Engine Sound plays through (engine-channel.js); service = a path set up
        // by hand. The levels are made for a sound in the background of loud music: on Engine Sound's channel that is
        // some 20 dB below Engine Sound, so it is made up there (soft limited)
        audioRoute, outputGain: audioRoute === 'engine' || audioRoute === 'overlay' ? CHANNEL_GAIN : 1,
        audioPack: get('audioPack') === 'installed' ? 'installed' : 'builtin', profileId, profileLabel: get('soundEngine') === 'studio' && profileId ? select(get('studioProfile'),profileId).name : individual ? 'Individual' : profileId ? preset.label : null,
        speaker, voice, routes, zones, level, limit, ceiling, mixPriority,
        gain: ceiling * speaker.trim * (drive ? drive.level : 1) * mixFactor,
        enabled: get('enabled') === true
    };
}

function panOffset(local, global) {
    return local + global * (global < 0 ? 1 + local : 1 - local);
}

function channelMatrix(routes, channels) {
    return routes.map(route => {
        const left = Math.cos((route.balance + 1) * Math.PI / 4);
        const right = Math.sin((route.balance + 1) * Math.PI / 4);
        if (channels === 2) return [left, right].map(gain => gain < 1e-8 ? 0 : gain * route.trim);
        const front = Math.cos((route.fader + 1) * Math.PI / 4);
        const rear = Math.sin((route.fader + 1) * Math.PI / 4);
        const center = channels === 5 ? route.center * front * (1 - Math.abs(route.balance)) : 0;
        const spread = Math.sqrt(1 - center * center);
        const gains = [front * left * spread, front * right * spread, rear * left, rear * right];
        if (channels === 5) gains.push(center);
        return gains.map((gain,i) => gain < 1e-8 ? 0 : gain * route.trim * (route.zones || [1,1,1])[i<2?0:i<4?1:2]);
    });
}

class Synth extends RecordedSynth {
    constructor() { super(channelMatrix); this.studio = new Studio(); this.activeEngine = 'recorded'; }
    reset() { super.reset(); if (this.studio) this.studio.reset(); }
    wantsAudio(data,cfg) {
        const engine = cfg.soundEngine === 'studio' ? 'studio' : 'recorded';
        if (engine !== this.activeEngine) {
            this.activeEngine = engine; this.reset(); this.error = engine === 'studio' ? null : this.audio.bank.error;
        }
        if (engine === 'studio') {const ok=this.studio.allows(data,cfg);this.error=this.studio.error;return ok;}
        return super.wantsAudio(data,cfg);
    }
    render(data,cfg,channels) {
        if (cfg.soundEngine === 'studio') {
            if (!this.wantsAudio(data,cfg)) {const error=this.studio.error;this.studio.reset();this.studio.error=error;return Buffer.alloc(FRAMES*channels*2);}
            return this.studio.block(data,cfg,channels,channelMatrix);
        }
        return super.render(data,cfg,channels);
    }
}

module.exports = { RATE, FRAMES, PEAK, MODES, profileSetting, resolveSettings, channelMatrix, Synth };
