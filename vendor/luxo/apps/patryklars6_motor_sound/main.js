'use strict';

const path = require('path');
const mgu = require('./kit/mgu');
const themes = require('./kit/themes');
const { Telemetry } = require('./telemetry');
const { connectVehicle } = require('./vehicle');
const { resolveSettings, Synth, profileSetting } = require('./sound');
const { PcmOutput } = require('./output');
const { CarPlayOutput, RoutedOutput } = require('./carplay-output');
const { AudioManagerCalls, ChannelRoute, ChannelOutput } = require('./engine-channel');
const { NativeMenu } = require('./native-menu');
const { AudioDiagnostics } = require('./audio-diagnostics');
const { AudioClock } = require('./audio-clock');
const { navigation, drawDiagnostics } = require('./navigation');
const { WIDTH, HEIGHT, PROFILE_CARDS, smoothGauge, audioStatus, drawLive, drawProfiles } = require('./view');

const { drawHome, drawInfo } = require('./home');
const { drawSettings } = require('./settings-view');
const { EFFECTS, channelStatus, drawTuning } = require('./tuning-view');
const { THEMES, kitTheme } = require('./themes');
const { drawStudio, drawShow, parked } = require('./studio-view');
const { PROFILE_PAGES, select: selectStudio } = require('./studio');

const clock = () => process.uptime() * 1000;
for (const id of Object.keys(THEMES)) {
    themes.THEMES[id] = Object.assign({}, themes.theme('ice'), kitTheme(THEMES[id]));
}

mgu.run({
    background({ app, settings, log, spec, dataDir }) {
        const vehicle = new Telemetry(clock);
        const interfaces = path.resolve(__dirname, '..', '..', 'someipInterfaces');
        let binding = null;
        try { binding = require('someip'); } catch (e) { log.warn('The native SOME/IP binding is not available.'); }
        // 46Wen: the channel Engine Sound plays through, used without any set-up (engine-channel.js)
        const channel = new ChannelOutput(clock, new ChannelRoute({ am: new AudioManagerCalls(binding, interfaces), log, clock,
            file: dataDir ? path.join(dataDir, 'channel-state.json') : null }));
        const output = new RoutedOutput(new PcmOutput(clock), new CarPlayOutput(clock), channel);
        const synth = new Synth();
        const pacing = new AudioClock();
        const engine = { blocks: 0, frames: 0, active: false, lastPeak: 0, source: 'vehicle recording development bank',
            soundQuality: synth.audio.bank.quality, bankSource: synth.audio.bank.source,
            error: synth.error, events: synth.events, background: true };
        const diagnostics = new AudioDiagnostics({ vehicle, output, settings, spec, dataDir, engine, effective: mode => effective(mode) });
        const get = key => settings.get(key);
        let stopVehicle = () => {};
        if (binding) stopVehicle = connectVehicle(vehicle, log, binding, interfaces);
        let currentMode;
        let prefs;
        settings.onChange(key => { prefs = null; if (key === 'enabled') channel.route.again(); });
        function effective(mode) {
            if (!prefs || currentMode !== mode) {
                currentMode = mode;
                prefs = resolveSettings(get, mode);
            }
            return prefs;
        }
        const timer = setInterval(() => {
            if (diagnostics.testing || diagnostics.changingMode) { engine.active = false; output.close(); pacing.reset(); return; }
            const data = vehicle.snapshot();
            const cfg = effective(data.mode);
            if (output.route !== cfg.audioRoute) { output.setRoute(cfg.audioRoute); pacing.reset(); synth.reset(); }
            const active = synth.wantsAudio(data, cfg);
            engine.route = cfg.audioRoute; engine.soundEngine = cfg.soundEngine;
            engine.error = synth.error; engine.pack = synth.currentPack;
            const realStudio=cfg.soundEngine==='studio' && selectStudio(cfg.studioProfile,cfg.profileId).kind==='recording';
            engine.soundQuality = cfg.soundEngine === 'studio' ? {status:realStudio?'recording-host-test':'synthetic-unverified'} : synth.audio.bank.quality;
            engine.bankSource = cfg.soundEngine === 'studio' ? (realStudio?'NOVITEC / real V8 recording':'LUXO Studio / Active Sound synthesis') : synth.audio.bank.source;
            if (!active) {
                engine.active = false;
                engine.tailActive = false;
                if (output.channels) output.close();
                output.tick(false);
                synth.reset();
                pacing.reset();
                return;
            }
            output.tick();
            if (output.channels) {
                const due = pacing.due(clock()) + output.extraBlocks();
                engine.clockSkippedBlocks = pacing.skippedBlocks;
                for (let block = 0; block < due; block++) {
                const currentData = block ? vehicle.snapshot() : data;
                if (!synth.wantsAudio(currentData, cfg)) { pacing.reset(); break; }
                const pcm = synth.render(currentData, cfg, output.channels);
                let peak = 0;
                for (let at = 0; at < pcm.length; at += 2) peak = Math.max(peak, Math.abs(pcm.readInt16LE(at)));
                engine.lastPeak = peak;
                output.write(pcm);
                engine.blocks++; engine.frames += 960; engine.active = true;
                engine.tailActive = synth.tailFrames > 0;
                }
            }
            else { engine.active = false; synth.reset(); pacing.reset(); }
        }, 8);
        app.once('shutdown', () => {
            clearInterval(timer);
            output.close();
            void channel.stop(true);
            diagnostics.cancelTest();
            clearTimeout(diagnosticStart);
            stopVehicle();
        });
        const diagnosticStart = setTimeout(() => diagnostics.refresh().catch(error => log.warn(error.message)), 2000);
        return { vehicle, output, effective, diagnostics };
    },


    start(ctx) {
        if (!ctx.background) return;
        const { vehicle, output, effective } = ctx.background;
        const diagnostics = ctx.background.diagnostics || new AudioDiagnostics({ vehicle, output, effective, settings: ctx.settings, spec: ctx.spec, dataDir: ctx.dataDir });
        const { ui, settings } = ctx;
        let screen = 'MAIN';
        let sliders = [];
        let group = 'Engine sound';
        let row = 0;
        let choice = 0;
        let tuneProfile = 'individual';
        let tuneEffect = 0;
        let effectSettings = null;
        let refreshTuning = () => {};
        let refreshSettings = () => {};
        let refreshProfiles = () => {};
        const pages = { home: 'MAIN', live: 'LIVE', profiles: 'PROFILES', info: 'INFO', audio: 'DIAG', show: 'SHOW' };
        let studioPage = 0, showStarted = null;
        const groups = { modes: 'Drive modes', speakers: 'Speakers', design: 'Interface' };
        const categories = [...new Set(settings.schema.filter(item => !item.hidden).map(item => item.group))];

        const viewTicks = {};
        let physicalTick;
        let nativeMenu;
        let nativeVisible = false;
        let autoOpened = false;
        let nativeExplicit = false;
        let opening = null;
        const history = [];
        // Called by the pinned runtime on every real tile execution.
        ctx.onLUXOEntry = name => {
            history.length = 0; screen = 'MAIN'; nativeExplicit = false; autoOpened = false;
            nativeVisible = name === 'NATIVE'; showStarted = null;
            Object.keys(last).forEach(key => { last[key] = null; });
        };
        const capture = () => ({ screen, group, row, choice, tuneProfile, tuneEffect, effectSettings });
        function back() {
            if (screen === 'DIAG' && diagnostics.backSub()) return;
            diagnostics.cancelTest();
            const previous = history.pop();
            if (!previous) return screen === 'MAIN' ? openNative() : home();
            ({ screen, group, row, choice, tuneProfile, tuneEffect, effectSettings } = previous);
            return show(screen);
        }
        function home() {
            history.length = 0; diagnostics.cancelTest(); return show('MAIN');
        }

        function graphicsReady() {
            return !!(ctx.display && !ctx.display.blocked && ctx.display.ownable() && ctx.display.gpu.native && ctx.display.gpu.touch);
        }

        function graphicsStatus() {
            if (graphicsReady()) {
                return ctx.display.gpu.info && ctx.display.gpu.info.controller ? 'Touch and controller available' : 'Touch available · controller through the BMW menu';
            }
            return 'BMW menu active · needs mgu-render/1 with touch';
        }

        function openNative(explicit) {
            if (explicit !== false) nativeExplicit = true;
            else autoOpened = false;
            if (opening) return opening;
            diagnostics.cancelTest();
            nativeVisible = true;
            opening = Promise.resolve(ui.close('MAIN')).then(() => {
                if (nativeMenu) return nativeMenu.render();
            }).then(() => {
                if (!ui.isVisible('NATIVE')) return ui.open('NATIVE');
            }).then(() => { opening = null; }, error => { opening = null; throw error; });
            return opening;
        }

        function show(to) {
            if (to !== 'SHOW') showStarted = null;
            screen = to;
            Object.keys(last).forEach(key => { last[key] = null; });
            if (!graphicsReady()) return openNative(false);
            nativeVisible = false;
            if (physicalTick) physicalTick.kick();
            return ui.isVisible('MAIN') ? Promise.resolve() : ui.open('MAIN');
        }
        function go(to, configure) {
            const previous = capture();
            if (configure) configure();
            if (to !== previous.screen || configure) history.push(previous);
            if (to === 'DIAG') { diagnostics.page = 'root'; diagnostics.offset = 0; void diagnostics.refresh(); }
            return show(to);
        }

        function loop(name, fps, fn) {
            viewTicks[name] = fn;
            return { kick() { if (screen === name && physicalTick) physicalTick.kick(); } };
        }

        function chooseGroup(value) {
            group = value;
            effectSettings = null;
            row = 0;
            refreshSettings();
        }

        function offered(groupName, profile, effectId) {
            const effect = effectId ? EFFECTS.find(item => item.id === effectId) : groupName ? null : effectSettings;
            const selectedProfile = profile || tuneProfile;
            return settings.schema.filter(item => item.group === (groupName || group) && settings.shown(item)
                && (!effect || effect.settings.some(key => profileSetting(selectedProfile, key) === item.key))
                && (output.channels === 5 || !item.key.endsWith('_engineCenter')));
        }

        function moveRow() {
            const count = offered().length;
            row = count ? (row + 1) % count : 0;
            refreshSettings();
        }

        function changeRow(index, step) {
            const item = offered()[index];
            if (!item) return;
            row = index;
            if (item.type === 'bool') {
                settings.set(item.key, settings.get(item.key) !== true);
                return;
            }
            const list = item.type === 'choice' ? item.options.map(option => option[0]) : item.steps;
            const position = list.indexOf(setting(item.key));
            const next = item.type === 'choice' ? (position + step + list.length) % list.length
                : Math.max(0, Math.min(list.length - 1, position + step));
            settings.set(item.key, list[next]);
        }

        function openAudioSetup() {
            return go('DIAG').then(() => { diagnostics.page = 'modes'; diagnostics.offset = 0; diagnostics.version++; return diagnostics.autoSetup(); });
        }
        function goSettings(value) {
            return go('CONFIG', () => chooseGroup(value || 'Engine sound'));
        }

        function moveProfile(step) {
            choice = (choice + step + PROFILE_CARDS.length) % PROFILE_CARDS.length;
            refreshProfiles();
        }

        function openTuning(profile) {
            return go('TUNING', () => {
            tuneProfile = editing(profile);
            tuneEffect = 0;
            refreshTuning();
            });
        }

        function openEffect(index) {
            return go('CONFIG', () => {
            tuneEffect = index;
            const card = PROFILE_CARDS.find(item => item.id === tuneProfile);
            chooseGroup(card.name);
            effectSettings = EFFECTS[index];
            });
        }

        function toggleEffect(index) {
            const key = profileSetting(tuneProfile, EFFECTS[index].id + 'On');
            settings.set(key, setting(key) !== true);
        }

        function editing(profile) {
            if (PROFILE_CARDS.some(card => card.id === profile)) return profile;
            const manual = settings.get('manualProfile');
            return PROFILE_CARDS.some(card => card.id === manual) ? manual : 'v8';
        }

        function currentProfile() {
            return editing(effective(vehicle.snapshot().mode).profileId);
        }

        function setting(key) {
            const value = settings.get(key);
            const definition = settings.item(key);
            return value === undefined && definition ? definition.default : value;
        }

        function level(key) {
            const value = setting(key);
            return Number.isFinite(value) ? Math.round(Math.max(0, Math.min(100, value))) : 0;
        }

        function realSelected() {
            const cfg=effective(vehicle.snapshot().mode);
            return cfg.soundEngine==='studio'&&selectStudio(cfg.studioProfile,cfg.profileId).kind==='recording';
        }
        function currentLevelKey(layer) {
            return realSelected()&&/^(engine|exhaust|bass)(On)?$/.test(layer)?'realV8_'+layer:profileSetting(currentProfile(),layer);
        }
        function applyLevel(layer, value) {
            settings.set(currentLevelKey(layer), Math.max(0, Math.min(100, value)));
        }

        const actions = {
            toggle: () => settings.set('enabled', settings.get('enabled') !== true),
            auto: () => settings.set('autoMode', settings.get('autoMode') === false),
            studio: () => go('STUDIO'),
            studioSelect(id) { settings.set('studioProfile',id); settings.set('soundEngine','studio'); if(id!=='auto') settings.set('autoMode',false); },
            original() { settings.set('soundEngine','recorded'); },
            mix() { const modes=['background','balanced','direct']; const i=modes.indexOf(settings.get('mixPriority')); settings.set('mixPriority',modes[(i+1)%modes.length]); },
            studioPage(delta) { studioPage=Math.max(0,Math.min(PROFILE_PAGES-1,studioPage+delta)); physicalTick.kick(); },
            showStart() { if (parked(vehicle.snapshot())) showStarted=clock(); physicalTick.kick(); },
            showStop() { showStarted=null; physicalTick.kick(); },
            power: () => actions.toggle(),
            audioSetup: openAudioSetup,
            nav(key) {
                if (key === 'native') return openNative();
                if (key === 'home') return home();
                if (key === 'individual') return openTuning('individual');
                return pages[key] ? go(pages[key]) : goSettings(groups[key]);
            },
            tune: profile => openTuning(profile || currentProfile()),
            select(profile) {
                if (settings.get('soundEngine') === 'studio') settings.set('studioProfile','auto');
                if (settings.get('manualProfile') !== profile) settings.set('manualProfile', profile);
                if (settings.get('autoMode') !== false) settings.set('autoMode', false);
            },
            adjust(layer, offset) {
                const old = level(currentLevelKey(layer));
                const step = offset > 0 ? Math.floor(old / 10) + 1 : Math.ceil(old / 10) - 1;
                applyLevel(layer, step * 10);
            },
            flip(layer) {
                const key = currentLevelKey(layer + 'On');
                settings.set(key, setting(key) !== true);
            },
            reset(requestedProfile) {
                if(!requestedProfile&&realSelected()){
                    settings.schema.filter(row=>row.group==='Real V8').forEach(row=>settings.set(row.key,row.default));return;
                }
                const profile = editing(requestedProfile || currentProfile());
                const card = PROFILE_CARDS.find(row => row.id === profile);
                settings.schema.filter(row => row.group === card.name).forEach(row => {
                    if (settings.get(row.key) !== row.default) settings.set(row.key, row.default);
                });
            }
        };

        ui.onClick('BTN_BMW_MENU', openNative);
        ui.onClick('BTN_BACK', back);
        ui.onClick('BTN_HOME', home);
        ui.onClick('BTN_AUDIO', () => go('DIAG'));
        if (ctx.display) ctx.display.onBack = back;
        ui.onClick('BTN_MUTE', () => settings.set('enabled', false));

        const last = Object.create(null);
        nativeMenu = new NativeMenu(ui, settings, ctx.background, {
            select: actions.select, reset: actions.reset, offered,
            diagnostics, graphicsStatus, canGraphics: graphicsReady, graphics: home
        });
        function paint(name, key, draw) {
            if (last[name] === key) return;
            const canvas = draw(ctx.canvas(WIDTH, HEIGHT));
            if (name !== 'MAIN') navigation(canvas, ({ LIVE: 'Live vehicle data', PROFILES: 'Sound profiles',
                STUDIO: 'LUXO Studio', SHOW: 'Light studio', TUNING: 'Sound tuning', CONFIG: group, INFO: 'Help and guide', DIAG: 'Audio diagnosis' })[name], settings.get('theme'),
                { back, home, native: openNative });
            return Promise.resolve(ui.image('MAIN_GFX', canvas)).then(() => {
                last[name] = key;
            });
        }

        const homeTick = loop('MAIN', 8, () => {
            const data = vehicle.snapshot();
            const cfg = effective(data.mode);
            const profile = editing(cfg.profileId);
            const effects = {};
            const real=cfg.soundEngine==='studio'&&selectStudio(cfg.studioProfile,cfg.profileId).kind==='recording';
            for (const layer of real?['engine','exhaust','bass']:['turbo', 'exhaust', 'bang']) {
                effects[layer] = { level: level(currentLevelKey(layer)), on: setting(currentLevelKey(layer + 'On')) === true };
            }
            const status = cfg.enabled ? audioStatus(cfg, data, output)
                : 'Level ' + Math.round(cfg.level * 100) + ' %  ·  Limit ' + Math.round(cfg.limit * 100) + ' %';
            const values = { version: ctx.spec.version, enabled: cfg.enabled, status, setupNeeded: !!(cfg.outputGain > 1 ? false : cfg.audioRoute === 'service' ? (!diagnostics.service || diagnostics.service.routeError) : output.state !== 'connected'), auto: cfg.auto, selected: profile, theme: settings.get('theme'),
                label: cfg.profileLabel || PROFILE_CARDS.find(card => card.id === profile).name, studio: cfg.soundEngine === 'studio', real, mixPriority:cfg.mixPriority, effects };
            const key = JSON.stringify([values, data.mode, data.rpm, data.speed, data.stage, data.gear, data.torque]);
            return paint('MAIN', key, cv => { sliders = drawHome(cv, data, values, actions); return cv; });
        });
        ctx.onTap((x, y) => {
            if (screen !== 'MAIN') return;
            const row = sliders.find(r => y >= r.top && y < r.bottom && x >= r.start && x <= r.stop);
            if (row) applyLevel(row.name, 10 * Math.round((x - row.start) * 10 / (row.stop - row.start)));
        });

        let at = clock();
        let needle = null;
        const liveTick = loop('LIVE', 12, () => {
            const data = vehicle.snapshot();
            const cfg = effective(data.mode);
            const now = clock();
            needle = smoothGauge(needle, data.rpm, now - at);
            at = now;
            const theme = settings.get('theme');
            const showAcceleration = settings.get('dashboardAccel');
            const key = JSON.stringify([theme, showAcceleration,
                data.rpm === null ? null : Math.round(data.rpm), data.speed === null ? null : Math.round(data.speed),
                data.acceleration === null ? null : Math.round(data.acceleration * 10),
                data.engine, data.stage, data.gear, data.mode, data.torque, output.state, output.channels, output.detail,
                cfg.profileLabel, cfg.speaker.label, cfg.enabled, cfg.level, cfg.limit,
                needle === null ? null : Math.round(needle)
            ]);
            return paint('LIVE', key, cv => { drawLive(cv, data, cfg, output, needle, actions, theme, showAcceleration); return cv; });
        });
        const profileTick = loop('PROFILES', 6, () => {
            const cfg = effective(vehicle.snapshot().mode);
            const theme = settings.get('theme');
            return paint('PROFILES', [cfg.profileId, cfg.auto, theme, choice].join('/'), cv => {
                drawProfiles(cv, cfg, actions, theme, PROFILE_CARDS[choice].id);
                return cv;
            });
        });
        loop('STUDIO', 6, () => {
            const cfg=effective(vehicle.snapshot().mode), theme=settings.get('theme');
            return paint('STUDIO',JSON.stringify([cfg.soundEngine,cfg.studioProfile,theme,studioPage]),cv=>{
                drawStudio(cv,cfg,theme,studioPage,actions);return cv;
            });
        });
        loop('SHOW', 4, () => {
            const data=vehicle.snapshot(), theme=settings.get('theme');
            if(!parked(data)) showStarted=null;
            const elapsed=showStarted===null?null:Math.floor((clock()-showStarted)/250);
            return paint('SHOW',JSON.stringify([parked(data),elapsed,theme]),cv=>{
                drawShow(cv,data,theme,elapsed,actions);return cv;
            });
        });
        const infoTick = loop('INFO', 2, () =>
            paint('INFO', ctx.spec.version + settings.get('theme'), cv => {
                drawInfo(cv, actions.nav, ctx.spec.version, settings.get('theme'));
                return cv;
            }));
        loop('DIAG', 6, () => { diagnostics.maybeRefresh(); return paint('DIAG', diagnostics.version + '/' + diagnostics.offset + '/' + diagnostics.page + '/' + settings.get('theme'), cv => {
            drawDiagnostics(cv, diagnostics, settings.get('theme')); return cv;
        }); });
        const configTick = loop('CONFIG', 6, () => {
            const rows = offered().map(item => ({
                key: item.key, label: item.label,
                value: item.type === 'bool' ? settings.get(item.key) ? 'On' : 'Off' : settings.display(item.key)
            }));
            row = Math.max(0, Math.min(rows.length - 1, row));
            const page = { groups: categories, group, index: row, rows, theme: settings.get('theme'),
                title: effectSettings ? group + ' · ' + effectSettings.name : group,
                status: group === 'Speakers' || effectSettings ? channelStatus(output.channels) : null };
            return paint('CONFIG', JSON.stringify(page), cv => {
                drawSettings(cv, page, { group: chooseGroup, change: changeRow, page(delta) {
                    row = Math.max(0, Math.min(rows.length - 1, row + delta));
                    refreshSettings();
                } });
                return cv;
            });
        });
        const tuningTick = loop('TUNING', 6, () => {
            const model = {
                theme: settings.get('theme'), channels: output.channels, focus: tuneEffect,
                label: PROFILE_CARDS.find(card => card.id === tuneProfile).name,
                effects: EFFECTS.map(effect => ({
                    level: level(profileSetting(tuneProfile, effect.id)),
                    on: setting(profileSetting(tuneProfile, effect.id + 'On')) === true
                }))
            };
            return paint('TUNING', JSON.stringify(model), cv => {
                drawTuning(cv, model, { open: openEffect, flip: toggleEffect });
                return cv;
            });
        });
        refreshTuning = () => tuningTick.kick();
        refreshSettings = () => configTick.kick();
        refreshProfiles = () => profileTick.kick();
        physicalTick = ctx.loop('MAIN', 60, () => {
            if (!graphicsReady()) return openNative(false);
            const tick = viewTicks[screen] || viewTicks.MAIN;
            return tick();
        });
        const nativeTimer = setInterval(() => {
            if (nativeVisible && ui.isVisible('NATIVE')) nativeMenu.render().catch(error => ctx.log.warn('BMW menu: ' + error.message));
        }, 500);
        ctx.app.once('shutdown', () => clearInterval(nativeTimer));
        ctx.onLayout(() => {
            Object.keys(last).forEach(name => { last[name] = null; });
            if (!graphicsReady() && ui.isVisible('MAIN')) void openNative(false);
            else if (!autoOpened && !nativeExplicit && graphicsReady() && ui.isVisible('NATIVE') && settings.get('autoGraphics') !== false) {
                autoOpened = true; void home();
            }
        });
        ui.onVisible((name, visible) => {
            if (name === 'MAIN' && !visible) { diagnostics.cancelTest(); showStarted=null; }
            if (name === 'NATIVE') {
                if (!visible && !ui.isVisible('MAIN')) { autoOpened = false; nativeExplicit = false; }
                if (visible && !autoOpened && !nativeExplicit && graphicsReady() && settings.get('autoGraphics') !== false) {
                    autoOpened = true; return home();
                }
                const hardwareBack = visible && !nativeVisible && screen !== 'MAIN' && graphicsReady();
                if (hardwareBack) { void back(); return; }
                nativeVisible = visible;
                if (visible) nativeMenu.render().catch(error => ctx.log.warn('BMW menu: ' + error.message));
            }
        });
        ctx.app.once('shutdown', () => diagnostics.cancelTest());
        settings.onChange(() => {
            Object.keys(last).forEach(name => { last[name] = null; });
            if (physicalTick) physicalTick.kick();
            if (nativeVisible) nativeMenu.render().catch(error => ctx.log.warn('BMW menu: ' + error.message));
        });
        return nativeMenu.render().then(() => {
            if (graphicsReady() && ui.isVisible('NATIVE') && settings.get('autoGraphics') !== false && !nativeExplicit) {
                autoOpened = true; return home();
            }
        });
    }
}).catch(error => mgu.log.error('LUXO start: ' + (error && error.stack || error)));
