'use strict';

const { PROFILE_CARDS } = require('./view');
const { EFFECTS, channelStatus } = require('./tuning-view');
const { MODES } = require('./sound');

const PAGE_SIZE = 8;

class NativeMenu {
    constructor(ui, settings, background, callbacks) {
        this.ui = ui;
        this.settings = settings;
        this.background = background;
        this.callbacks = callbacks;
        this.stack = [];
        this.page = { kind: 'root', offset: 0 };
        this.last = null;
        this.actions = [];
        this.rendering = false;
        this.pending = false;
        for (let index = 0; index < PAGE_SIZE; index++) {
            ui.onClick('NATIVE_ROW_' + index, () => this.choose(index));
        }
        ui.onClick('NATIVE_BACK', () => this.back());
        ui.onClick('NATIVE_PREV', () => this.turn(-1));
        ui.onClick('NATIVE_NEXT', () => this.turn(1));
    }

    open(page) {
        this.stack.push(Object.assign({}, this.page));
        this.page = Object.assign({ offset: 0 }, page);
        return this.render();
    }

    back() {
        if (this.page.kind === 'diagnostics' && this.callbacks.diagnostics.backSub()) return this.render();
        this.page = this.stack.pop() || { kind: 'root', offset: 0 };
        return this.render();
    }

    turn(direction) {
        const count = this.rows().length;
        const max = Math.max(0, Math.floor((count - 1) / PAGE_SIZE) * PAGE_SIZE);
        this.page.offset = Math.max(0, Math.min(max, this.page.offset + direction * PAGE_SIZE));
        return this.render();
    }

    choose(index) {
        const action = this.actions[index];
        if (action) return Promise.resolve(action()).then(() => this.render());
    }

    rows() {
        const s = this.settings;
        const data = this.background.vehicle.snapshot();
        const cfg = this.background.effective(data.mode);
        const out = this.background.output;
        const row = (label, value, action) => ({ label, value: value || '', action });
        const group = name => this.open({ kind: 'settings', group: name });
        if (this.page.kind === 'root') {
            return [
                row('Engine sound', cfg.enabled ? 'On · press to mute' : 'Off · press to switch on', () => s.set('enabled', !cfg.enabled)),
                row('LUXO interface', this.callbacks.graphicsStatus(), this.callbacks.canGraphics() ? () => this.callbacks.graphics() : null),
                row('Sound profiles', cfg.profileLabel || 'Automatic is waiting for the drive mode', () => this.open({ kind: 'profiles' })),
                row('Sound tuning', 'Engine, turbo, exhaust, pops & bangs', () => this.open({ kind: 'tuningProfiles' })),
                row('Volume and audio', out.detail || 'Check the audio path', () => this.open({ kind: 'audio' })),
                row('Audio diagnosis', 'Service, devices, channel test and JSON/USB report', () => {
                    void this.callbacks.diagnostics.refresh(); return this.open({ kind: 'diagnostics' });
                }),
                row('Live vehicle data', 'Show the values received', () => this.open({ kind: 'live' })),
                row('Speakers', cfg.speaker.label, () => group('Speakers')),
                row('Drive modes', s.get('autoMode') ? 'Automatic on' : 'Manual', () => group('Drive modes')),
                row('Design and display', s.display('theme'), () => group('Interface')),
                row('All settings', 'Saved settings', () => this.open({ kind: 'groups' })),
                row('Help', 'Controls and audio requirements', () => this.open({ kind: 'help' }))
            ];
        }
        if (this.page.kind === 'profiles' || this.page.kind === 'tuningProfiles') {
            return PROFILE_CARDS.map(profile => row(profile.name,
                this.page.kind === 'profiles' ? cfg.profileId === profile.id ? 'Selected' : 'Select manually' : 'Edit settings', () => {
                    if (this.page.kind === 'profiles') this.callbacks.select(profile.id);
                    else return this.open({ kind: 'effects', profile: profile.id });
                }));
        }
        if (this.page.kind === 'effects') {
            const profile = PROFILE_CARDS.find(item => item.id === this.page.profile);
            return EFFECTS.map(effect => row(effect.name, profile.name, () => this.open({
                kind: 'settings', group: profile.name, profile: profile.id, effect: effect.id
            }))).concat([
                row('All profile values', profile.name, () => group(profile.name)),
                row('Reset the profile', profile.name + ' back to defaults', () => this.open({ kind: 'reset', profile: profile.id }))
            ]);
        }
        if (this.page.kind === 'reset') return [row('Confirm the reset', 'Only ' + this.page.profile,
            () => { this.callbacks.reset(this.page.profile); return this.back(); })];
        if (this.page.kind === 'groups') {
            const groups = Array.from(new Set(s.schema.filter(item => !item.hidden).map(item => item.group)));
            return groups.map(name => row(name, 'Open', () => group(name)));
        }
        if (this.page.kind === 'settings') {
            const items = this.callbacks.offered(this.page.group, this.page.profile, this.page.effect);
            return items.map(item => row(item.label,
                item.type === 'bool' ? s.get(item.key) ? 'On' : 'Off' : s.display(item.key), () => {
                    if (item.type === 'bool') s.set(item.key, s.get(item.key) !== true);
                    else return this.open({ kind: 'values', key: item.key });
                }));
        }
        if (this.page.kind === 'values') {
            const item = s.item(this.page.key);
            const options = item.type === 'choice' ? item.options : item.steps.map(value => [value, s.numberText(item, value)]);
            return options.map(option => row(String(option[1]), option[0] === s.get(item.key) ? 'Selected' : '', () => {
                s.set(item.key, option[0]);
                return this.back();
            }));
        }
        if (this.page.kind === 'audio') {
            return [row('Audio diagnosis', 'Check devices and the cause of the error', () => {
                void this.callbacks.diagnostics.refresh(); return this.open({ kind: 'diagnostics' });
            }), row('Audio output', out.detail || 'Checking'), row('Channels', channelStatus(out.channels)),
                row('App level', s.display('level'), () => this.open({ kind: 'values', key: 'level' })),
                row('Level limit', s.display('limit'), () => this.open({ kind: 'values', key: 'limit' })),
                row('Check audio again', 'Test the connection to the audio service', () => out.retry()),
                row('Audio output path', s.display('audioRoute'), () => this.open({ kind: 'values', key: 'audioRoute' })),
                row('Music / engine sound', s.display('mixPriority'), () => this.open({ kind: 'values', key: 'mixPriority' })),
                row('Music in parallel', 'Output path: over the music, or CarPlay Mix with Equalizer DSP 0.4.2'),
                row('BMW volume', 'Independence depends on the RAM and amplifier path')];
        }
        if (this.page.kind === 'diagnostics') return this.callbacks.diagnostics.rows();
        if (this.page.kind === 'live') {
            const unknown = 'Not available';
            return [row('Engine speed', data.rpm === null ? unknown : Math.round(data.rpm) + ' rpm'),
                row('Speed', data.speed === null ? unknown : Math.round(data.speed) + ' km/h'),
                row('Engine', ({ off: 'Off', starting: 'Starting', running: 'On' })[data.engine] || unknown),
                row('Drive mode', data.mode === null ? unknown : MODES[data.mode].label),
                row('Gear', data.gear === null ? data.stage || unknown : [data.stage, data.gear].filter(x => x !== null).join(' ')),
                row('Engine idling', data.idle === null ? unknown : data.idle ? 'Yes · also possible in D at standstill' : 'No'),
                row('Car stationary', data.stationary === null || data.stationary === undefined ? unknown : data.stationary ? 'Yes' : 'No'),
                row('Pedal movement', ({ rising: 'Accelerating', falling: 'Lifting off', steady: 'Unchanged' })[data.pedalPhase] || unknown),
                row('Acceleration', data.acceleration === null ? unknown : data.acceleration.toFixed(1) + ' m/s²')];
        }
        return [row('Controls', 'Press a row by touch or controller. Back and more pages at the bottom.'),
            row('LUXO graphics', 'Needs mgu-render/1 with touch routing. The BMW menus also work without a renderer.'),
            row('Graphic navigation', 'Back and main menu are on every page. The BMW menu is the fallback.'),
            row('Diagnosis report', 'Audio diagnosis: save locally; a separate diagnosis access exports to USB even if PCM fails.'),
            row('Settings', 'Every change is saved automatically in data/settings.json.'),
            row('No sound', out.detail || 'Open the audio diagnosis and check the available outputs.'),
            row('Vehicle data', 'Real data only. Optional short tail after a reported engine stop in P.'),
            row('Sound bank', 'Real V8, 24 synthesised profiles or the previous recording bank. No confirmed original BMW recordings.'),
            row('Pops & bangs', 'Switch on per profile. Intensity, volume, hardness and frequency are set separately.'),
            row('Shift effects', 'Turbo/bang need reported gears. The gear is never guessed from engine speed or road speed.'),
            row('Background', 'Sound runs without the menu open while the MGU is on and vehicle data is current.'),
            row('Audio mode', 'Audio diagnosis: the BMW media source is stereo, replaces music and follows the BMW volume.'),
            row('MGU Store update', '0.5.3 for testing in the car: refresh the existing GitHub source.')];
    }

    async render() {
        if (this.rendering) { this.pending = true; return; }
        this.rendering = true;
        try {
            do {
                this.pending = false;
                const all = this.rows();
                this.page.offset = Math.min(this.page.offset, Math.max(0, Math.floor((all.length - 1) / PAGE_SIZE) * PAGE_SIZE));
                const rows = all.slice(this.page.offset, this.page.offset + PAGE_SIZE);
                const signature = JSON.stringify([this.page, rows.map(item => [item.label, item.value])]);
                if (signature === this.last) continue;
                // Block actions until the displayed rows have been replaced.
                this.actions = [];
                await Promise.all(Array.from({ length: PAGE_SIZE }, (_, index) => {
                    const item = rows[index];
                    const writes = [
                        this.ui.cells('NATIVE_ROW_' + index, 0, { Text1stRow: item ? item.label : '', Text2ndRow: item ? item.value : '' }),
                        this.ui.visible('NATIVE_ROW_' + index, !!item)
                    ];
                    if (this.ui.enabled) writes.push(this.ui.enabled('NATIVE_ROW_' + index, !!(item && item.action)));
                    return Promise.all(writes);
                }));
                await Promise.all([
                    this.ui.cells('NATIVE_BACK', 0, { Text1stRow: 'Back / main menu', Text2ndRow: '' }),
                    this.ui.cells('NATIVE_PREV', 0, { Text1stRow: 'Previous page', Text2ndRow: '' }),
                    this.ui.cells('NATIVE_NEXT', 0, { Text1stRow: 'More entries', Text2ndRow: '' }),
                    this.ui.visible('NATIVE_BACK', this.stack.length > 0),
                    this.ui.visible('NATIVE_PREV', this.page.offset > 0),
                    this.ui.visible('NATIVE_NEXT', this.page.offset + PAGE_SIZE < all.length)
                ]);
                this.actions = rows.map(item => item.action);
                this.last = signature;
            } while (this.pending);
        } finally { this.rendering = false; }
    }
}

module.exports = { NativeMenu };
