#!/usr/bin/env python3
"""Bring the apps in vendor/ and the native components in tools-prebuilt/ up to their origins.

    python3 scripts/vendor_sync.py            update what changed upstream, then check the repo
    python3 scripts/vendor_sync.py --check    only check the repo (as the MGU Store reads and builds it)

What comes from where is in vendor/sources.json (an origin's "subdir": its folder in that repo). For each origin whose commit moved, the apps it lists
are replaced by the origin's, the kit and the other folders it lists likewise, the files under "drop" are
removed again and the "patch" for an app is applied again (Redline without the HUD). A native component
is updated when its author's release catalog has a newer version: the artifact is downloaded, checked
against the catalog's sha256 and unpacked as a repo-tree tool folder. Cluster Themes comes from
bimmer-lab/apps by a git merge (scripts/README.md), not from here.

Needs git, node and network to github.com. Exit status 0 when everything checks out; the summary
(what changed, what failed) is printed as JSON on the last line and written to <work>/summary.json.
"""
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
import urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SOURCES = os.path.join(ROOT, 'vendor', 'sources.json')
IGNORE = shutil.ignore_patterns('dist', 'oap-sdk', '__pycache__', '*.log', '.git', 'node_modules', 'preview')


class PatchError(Exception):
    pass


def run(cmd, cwd=None, timeout=900):
    return subprocess.run(cmd, cwd=cwd, check=True, capture_output=True, text=True, timeout=timeout).stdout.strip()


def head_of(repo):
    return run(['git', 'ls-remote', 'https://github.com/' + repo, 'HEAD']).split()[0]


def clone(repo, into):
    if not os.path.isdir(into):
        run(['git', 'clone', '-q', '--depth', '1', 'https://github.com/' + repo, into])
    return into


def replace(src, dst):
    if os.path.isdir(dst):
        shutil.rmtree(dst)
    elif os.path.exists(dst):
        os.remove(dst)
    if os.path.isdir(src):
        shutil.copytree(src, dst, ignore=IGNORE)
    else:
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy2(src, dst)


def version_of(app_dir):
    for name in ('app.json', 'mgu-app.json'):
        p = os.path.join(app_dir, name)
        if os.path.exists(p):
            return json.load(open(p, encoding='utf-8')).get('version')
    return None


# ---------- patches: our changes to an origin's app, applied again after every update ----------

def redline_no_hud(app_dir):
    """Redline without the HUD output (this car has none). Fails (PatchError) when Redline's code moved
    so far that the edits no longer fit: then the old Redline is kept and the summary says so."""
    p = os.path.join(app_dir, 'main.js')
    s = open(p, encoding='utf-8').read()

    def rep(a, b):
        nonlocal s
        if s.count(a) != 1:
            raise PatchError('redline main.js: %r found %d times, expected once' % (a[:60], s.count(a)))
        s = s.replace(a, b)
    rep("const Sheet = require('./kit/sheet');",
        "const Sheet = require('./kit/sheet');\n// 46Wen: this car has no head-up display. The HUD output, its directions probe, its call watch and the\n"
        "// HUD looks page are left out; hud.js stays only for the shift cue and the helpers the screen shares.\nconst HUD = false;")
    rep("tyres.handlers(), torqueWatch, powerLog.handlers(), call.handlers()]",
        "tyres.handlers(), torqueWatch, powerLog.handlers()].concat(HUD ? [call.handlers()] : [])")
    rep("const call = Call.start({ log });", "const call = HUD ? Call.start({ log }) : null;")
    # Redline 2.1+: the shift timing pages come after HUD looks (page 3), so page 3 is skipped and the tabs shift
    rep("G.frame(cv, t, ['Tach', 'Shift log', 'Learned', 'HUD looks'].concat(ShiftPages.PAGES), page,",
        "G.frame(cv, t, ['Tach', 'Shift log', 'Learned'].concat(HUD ? ['HUD looks'] : [], ShiftPages.PAGES), HUD || page < 3 ? page : page - 1,")
    rep("        let nav = null;\n        try {", "        let nav = null;\n        if (HUD) try {")
    rep("        hud = Hud.start(ctx, {", "        if (HUD) hud = Hud.start(ctx, {")
    rep("const flip = () => { page = (page + 1) % PAGES; return render(); };",
        "const flip = () => { page = (page + 1) % PAGES; if (!HUD && page === 3) page = 4 % PAGES; return render(); };")
    rep("const flipBack = () => { page = (page + PAGES - 1) % PAGES; return render(); };",
        "const flipBack = () => { page = (page + PAGES - 1) % PAGES; if (!HUD && page === 3) page = 2; return render(); };")
    rep("ctx.onTab((i) => { if (i !== page", "ctx.onTab((i) => { if (!HUD && i >= 3) i += 1; if (i !== page")
    # 46Wen: nothing of Redline's own runs while its screen is not shown (the launch timer was 10 looks a second
    # for as long as the app stayed up, which on this unit is until the next restart)
    rep("        const launchIdle = setInterval(() => { if (!car.data().demo) launch.idle(Date.now()); }, 100);\n"
        "        if (launchIdle.unref) launchIdle.unref();\n",
        "        // 46Wen: only while the screen is shown (the app stays up after it is left: nothing of it runs then)\n"
        "        whileShown(ui, 'MAIN', () => { if (!car.data().demo) launch.idle(Date.now()); }, 100);\n")
    rep("const HUD = false;", "const HUD = false;\n" + WHILE_SHOWN)
    open(p, 'w', encoding='utf-8', newline='\n').write(s)
    subprocess.run(['node', '--check', p], check=True)

    p = os.path.join(app_dir, 'app.json')
    a = json.load(open(p, encoding='utf-8'))
    for iface in ['de.bmw.infotainment.connectivity.telephony.ConnectivityAggregator',
                  'de.bmw.infotainment.navigation.guiding.Guidance',
                  'de.bmw.infotainment.navigation.guiding.GuidanceEventList',
                  'de.bmw.infotainment.navigation.projectedmodeguiding.ProjectedModeGuiding',
                  'de.bmw.infotainment.a4a.carplay.CarPlayManager',
                  'de.bmw.infotainment.sdi.aap.androidautoprojectedmanager.AndroidAutoProjectedManager']:
        a['signals'].pop(iface, None)
    a['description'] = a['description'].split('; HUD by')[0] + ' (46Wen: without the HUD output; idle when not shown)'
    # 46Wen: not started with the head unit. Autostart was for the HUD; without it Redline only waited in memory
    # (a whole Node process) until its tile was opened. Now it starts when opened, as Draggy and Dyno do.
    a['autostart'] = False
    mark_version(a, 2)
    keep = {'hudLead', 'hudTempUnit', 'hudTorqueUnit', 'hudPowerUnit', 'hudBoostUnit', 'hudFuelUnit', 'hudTyreUnit'}
    for st in a['settings']:
        if st['key'] == 'hud' or (st['key'].startswith('hud') and st['key'] not in keep):
            st['hidden'] = True
            if st['key'] == 'hud':
                st['default'] = 'off'
    open(p, 'w', encoding='utf-8', newline='\n').write(json.dumps(a, indent=2, ensure_ascii=False) + '\n')


# 46Wen: a timer that runs only while an app's screen is shown. OAP apps stay up after their screen is left (until
# the head unit restarts) and an app must not exit by itself (the car takes an exit for a crash: its data wiped, a
# second one uninstalls it), so "closed when left" is: nothing of its own runs once it is not shown.
WHILE_SHOWN = (
    "/** 46Wen: fn every ms while screen `name` is shown, nothing while it is not (the app stays up after it is left). */\n"
    "function whileShown(ui, name, fn, ms) {\n"
    "    let t = null;\n"
    "    const set = (on) => { if (on && !t) t = setInterval(fn, ms); else if (!on && t) { clearInterval(t); t = null; } };\n"
    "    if (!ui || typeof ui.onVisible !== 'function') return set(true);\n"
    "    ui.onVisible((n, on) => { if (n === name) set(on); });\n"
    "    try { set(ui.isVisible(name)); } catch (e) { set(true); }\n"
    "}")


def mark_version(a, rev):
    """x.y.z -> x.y.(z*100 + rev): newer than the original for the Store, older than the original's next one."""
    x, y, z = [int(n) for n in a['version'].split('.')]
    a['version'] = '%d.%d.%d' % (x, y, z * 100 + rev)


def draggy_idle_hidden(app_dir):
    """Draggy idle while its screen is not shown (46Wen): its 20-a-second run timer and its 5 s air pressure look
    only while shown. Fails (PatchError) when Draggy's code moved so far that the edits no longer fit."""
    p = os.path.join(app_dir, 'main.js')
    s = open(p, encoding='utf-8').read()

    def rep(a, b):
        nonlocal s
        if s.count(a) != 1:
            raise PatchError('draggy main.js: %r found %d times, expected once' % (a[:60], s.count(a)))
        s = s.replace(a, b)
    rep("const { Diag } = require('./kit/diag');", "const { Diag } = require('./kit/diag');\n" + WHILE_SHOWN)
    rep("        setInterval(() => { readBaro(); }, 5000);",
        "        // 46Wen: only while the screen is shown (the app stays up after it is left: nothing of it runs then)\n"
        "        whileShown(ctx.ui, 'MAIN', () => { readBaro(); }, 5000);")
    i = s.index("        // demo feed at 20 Hz; switching source starts a clean run\n\n        setInterval(() => {")
    j = s.index("        }, 50);\n", i)
    body = s[i:j]
    s = s[:i] + body.replace("        setInterval(() => {", "        whileShown(ctx.ui, 'MAIN', () => {", 1) + "        }, 50);\n" + s[j + len("        }, 50);\n"):]
    open(p, 'w', encoding='utf-8', newline='\n').write(s)
    subprocess.run(['node', '--check', p], check=True)
    p = os.path.join(app_dir, 'app.json')
    a = json.load(open(p, encoding='utf-8'))
    a['description'] = a['description'] + ' (46Wen: idle when not shown)'
    mark_version(a, 2)
    open(p, 'w', encoding='utf-8', newline='\n').write(json.dumps(a, indent=2, ensure_ascii=False) + '\n')


def ambient_pace(app_dir):
    """Ambient config, lighter (46Wen): the Animation pace setting (Light by default: about half the writes to the
    lights), and the version as x.y.(z*100 + PATCH_REV) so the Store sees it as newer than the original and older
    than the original's next one. (PATCH_REV 1-5 also carried a Music wave, taken out on Nov 28 2026: the lights take
    about 2.5 colours a second through the gateway, too few to follow a beat; a look saved as 'music' becomes the
    Colour wave.) Fails (PatchError) when Ambient config's code moved so far that the edits no longer fit."""
    PATCH_REV = 7   # 7: the kit at nice 19 (Nov 30 2026)

    def edit(name, pairs):
        p = os.path.join(app_dir, name)
        s = open(p, encoding='utf-8').read()
        for a, b in pairs:
            if s.count(a) != 1:
                raise PatchError('ambient_config %s: %r found %d times, expected once' % (name, a[:60], s.count(a)))
            s = s.replace(a, b)
        open(p, 'w', encoding='utf-8', newline='\n').write(s)
        subprocess.run(['node', '--check', p], check=True)

    # a moving scene's writes go back to back through the head unit's gateway (~5 a second, each ~200 ms); "Light"
    # leaves PACE_MS between two of them, about half the writes, so the head unit's own traffic and the CPU get room
    edit('lights.js', [
        ("                // one write at a time (the gateway takes no second); a busy gateway is asked again soon, not after 1 s\n",
         "                // 46Wen: the animation pace: a moving scene's next write no sooner than paceMs after the last\n"
         "                if (this.paceMs && this._wroteAt && S.moves(this.scene)) {\n"
         "                    const g = this._wroteAt + this.paceMs - this.now();\n"
         "                    if (g > 0) await new Promise((r) => setTimeout(r, g));\n"
         "                    if (this._stopped || this._holds.size) return;\n"
         "                }\n"
         "                // one write at a time (the gateway takes no second); a busy gateway is asked again soon, not after 1 s\n"),
        ("                try { reply = await this.diag.physical(this.bdc, 0x2e, w.frame, 1500, echo(0x2e, w.frame), { retryBaseMs: 20, maxRetries: 10 }); } catch (e) { this.error = String(e && e.message || e); }\n",
         "                try { reply = await this.diag.physical(this.bdc, 0x2e, w.frame, 1500, echo(0x2e, w.frame), { retryBaseMs: 20, maxRetries: 10 }); } catch (e) { this.error = String(e && e.message || e); }\n"
         "                this._wroteAt = this.now();\n"),
    ])
    edit('main.js', [
        ("    const control = new Control({ settings, lights, ambient, log });\n",
         "    // (46Wen) the animation pace: Light (the default) about half the writes of Normal\n"
         "    const pace = () => { lights.paceMs = settings.get('animPace') === 'normal' ? 0 : 250; };\n"
         "    pace();\n"
         "    settings.onChange((key) => { if (key === 'animPace') pace(); });\n"
         "    // (46Wen) the Music wave is gone (Nov 2026): a look saved with it becomes the Colour wave\n"
         "    ['look', 'mode_sport', 'mode_comfort', 'mode_eco', 'mode_adaptive', 'mode_hybrid', 'mode_electric'].forEach((k) => {\n"
         "        const l = settings.get(k);\n"
         "        if (l && typeof l === 'object' && l.kind === 'music') settings.set(k, Object.assign({}, l, { kind: 'wave' }));\n"
         "    });\n"
         "    const control = new Control({ settings, lights, ambient, log });\n"),
    ])

    p = os.path.join(app_dir, 'app.json')
    a = json.load(open(p, encoding='utf-8'))
    x, y, z = (int(n) for n in a['version'].split('.'))
    a['version'] = '%d.%d.%d' % (x, y, z * 100 + PATCH_REV)
    a['description'] = a['description'] + ' (46Wen: lighter animations)'
    if not any(st['key'] == 'animPace' for st in a['settings']):
        a['settings'].insert(0, {'key': 'animPace', 'label': 'Animation pace', 'type': 'choice', 'default': 'light',
                                 'options': [['light', 'Light (about half the writes, less load on the head unit)'],
                                             ['normal', 'Normal (as fast as the gateway takes them)']]})
    open(p, 'w', encoding='utf-8', newline='\n').write(json.dumps(a, indent=2, ensure_ascii=False) + '\n')


def ridetube_on_demand(app_dir):
    """RideTube only while it is used (46Wen): ondemand.js from vendor/patches/jap_ridetube (the service started
    when the app is opened, "¿Sigues aquí?" after a minute without playing, stopped on No or no answer), and the
    downloads, auto-downloads and phone remote hidden (the owner uses none). yt-dlp's own updates stay. Goes with
    the tool patch ridetube_d_on_demand. Fails (PatchError) when RideTube's code moved too far."""
    shutil.copy2(os.path.join(ROOT, 'vendor', 'patches', 'jap_ridetube', 'ondemand.js'), os.path.join(app_dir, 'ondemand.js'))

    def edit(name, pairs):
        p = os.path.join(app_dir, name)
        s = open(p, encoding='utf-8').read()
        for a, b in pairs:
            if s.count(a) != 1:
                raise PatchError('jap_ridetube %s: %r found %d times, expected once' % (name, a[:60], s.count(a)))
            s = s.replace(a, b)
        open(p, 'w', encoding='utf-8', newline='\n').write(s)
        subprocess.run(['node', '--check', p], check=True)

    edit('main.js', [
        # RideTube 0.7: the loop is kept in viewLoop
        ("        viewLoop = ctx.loop('VIEW', 10, render);",
         "        // 46Wen: the service only while RideTube is used (ondemand.js)\n"
         "        const onDemand = require('./ondemand')({ ui, model, ctl, log });\n"
         "        viewLoop = ctx.loop('VIEW', 10, render);"),
        ("                drawVolume(cv);\n                last = cv;",
         "                onDemand.draw(cv, { mode, focus: focusKey, MID, W, H, C });\n                drawVolume(cv);\n                last = cv;"),
    ])
    edit('yt.js', [
        ("    can(cap) { return this.caps.indexOf(cap) >= 0; }",
         "    // 46Wen: no downloads and no phone remote (not used on this car): their pages and buttons stay hidden\n"
         "    can(cap) { return cap !== 'download' && cap !== 'remote' && this.caps.indexOf(cap) >= 0; }"),
    ])
    p = os.path.join(app_dir, 'app.json')
    a = json.load(open(p, encoding='utf-8'))
    for st in a.get('settings', []):
        if st['key'] == 'auto_download':
            st['hidden'] = True
            st['default'] = 0
    a['description'] = a['description'] + ' (46Wen: its service only while used; no downloads or phone remote)'
    # the tool as patched here (tools-prebuilt): its 'quit' and its path unit
    tc = json.load(open(os.path.join(ROOT, 'tools-prebuilt', 'jap-ridetube-d', 'component.json'), encoding='utf-8'))
    a.setdefault('requires', {})['jap-ridetube-d'] = tc['version']
    mark_version(a, 2)
    open(p, 'w', encoding='utf-8', newline='\n').write(json.dumps(a, indent=2, ensure_ascii=False) + '\n')


RIDETUBE_D_REV = 1


def ridetube_d_on_demand(tool_dir):
    """RideTube's service only while RideTube is used (46Wen): not started with the car but by the path unit
    jap-ridetube-d.path when the app writes /dev/shm/jap-ridetube-d.want; a 'quit' command (the app's "No" or no
    answer) and, as a safety net, 3 minutes with no app connected and nothing playing end it (SIGTERM to itself: the
    daemon's own clean stop); ExecStopPost removes the want file. Auto-downloads off. Fails (PatchError) when the
    daemon's code moved too far."""
    p = os.path.join(tool_dir, 'files', 'ytd.js')
    s = open(p, encoding='utf-8').read()

    def rep(a, b):
        nonlocal s
        if s.count(a) != 1:
            raise PatchError('jap-ridetube-d ytd.js: %r found %d times, expected once' % (a[:60], s.count(a)))
        s = s.replace(a, b)
    rep("    case 'stop': return this.stop('idle');",
        "    case 'stop': return this.stop('idle');\n"
        "    // 46Wen: the app's \"¿Sigues aquí?\" answered No (or not): the daemon's own clean stop, started again by the app\n"
        "    case 'quit': this.log('quit: asked by the app'); setTimeout(() => process.kill(process.pid, 'SIGTERM'), 200); return undefined;")
    rep("    this.timers.push(setInterval(() => this.guard(() => this.downloadTick()), this.opts.tickMs));",
        "    this.timers.push(setInterval(() => this.guard(() => this.downloadTick()), this.opts.tickMs));\n"
        "    // 46Wen: no app connected and nothing playing for 3 minutes: stop (the app starts it again when opened)\n"
        "    this.usedLast = Date.now();\n"
        "    this.timers.push(setInterval(() => this.guard(() => {\n"
        "        if (this.client || this.state === 'playing' || this.state === 'preparing') { this.usedLast = Date.now(); return; }\n"
        "        if (Date.now() - this.usedLast > 180000) { this.log('no app and nothing playing for 3 min: stopping'); process.kill(process.pid, 'SIGTERM'); }\n"
        "    }), 10000));")
    rep("Daemon.prototype.autoMax = function () {\n",
        "Daemon.prototype.autoMax = function () {\n    if (process.env.MGU_YT_AUTODL !== 'on') return 0;   // 46Wen: auto-downloads off\n")
    open(p, 'w', encoding='utf-8', newline='\n').write(s)
    subprocess.run(['node', '--check', p], check=True)

    u = os.path.join(tool_dir, 'units', 'jap-ridetube-d.service')
    s = open(u, encoding='utf-8').read()
    rep("ExecStopPost=-/bin/sh -c 'umount /run/jap-ridetube-media 2>/dev/null; rmdir /run/jap-ridetube-media 2>/dev/null; true'",
        "ExecStopPost=-/bin/sh -c 'umount /run/jap-ridetube-media 2>/dev/null; rmdir /run/jap-ridetube-media 2>/dev/null; true'\n"
        "# 46Wen: started by jap-ridetube-d.path while RideTube is used; the want file goes with it\n"
        "ExecStopPost=-/bin/rm -f /dev/shm/jap-ridetube-d.want")
    open(u, 'w', encoding='utf-8', newline='\n').write(s)
    open(os.path.join(tool_dir, 'units', 'jap-ridetube-d.path'), 'w', encoding='utf-8', newline='\n').write(
        "# 46Wen: RideTube's service only while RideTube is used: the app writes the want file when it is opened,\n"
        "# the service removes it when it stops (\"¿Sigues aquí?\" answered No, or no app for 3 minutes).\n"
        "[Unit]\nDescription=jap-ridetube-d on demand: started when the RideTube app is opened\n\n"
        "[Path]\nPathExists=/dev/shm/jap-ridetube-d.want\nUnit=jap-ridetube-d.service\n\n"
        "[Install]\nWantedBy=multi-user.target\n")
    p = os.path.join(tool_dir, 'component.json')
    c = json.load(open(p, encoding='utf-8'))
    if not any(x['name'] == 'jap-ridetube-d.path' for x in c['units']):
        c['units'].append({'name': 'jap-ridetube-d.path', 'from': 'units/jap-ridetube-d.path'})
    c['enable'] = [{'unit': 'jap-ridetube-d.path', 'target': 'multi-user.target'}]
    c['restart'] = ['jap-ridetube-d.path']
    c['description'] = c.get('description', '') + ' (46Wen: started only while the RideTube app is used)'
    x, y, z = [int(n) for n in c['version'].split('.')]
    c['version'] = '%d.%d.%d' % (x, y, z * 100 + RIDETUBE_D_REV)
    open(p, 'w', encoding='utf-8', newline='\n').write(json.dumps(c, indent=2, ensure_ascii=False) + '\n')


def woc_light(tool_dir):
    """Waze on Cluster's map at 20 updates a second (46Wen; was 30), each picture made only for an update the cluster
    takes (picture_fps 20; was 0: every phone frame converted, VPP + copy + packing, most of them never shown)."""
    p = os.path.join(tool_dir, 'files', 'waze-on-cluster.conf')
    s = open(p, encoding='utf-8').read()
    for k, v in (('target_fps', '20'), ('picture_fps', '20')):
        line = re.search(r'\n' + k + r' = \d+\n', s)
        if not line:
            raise PatchError('waze-on-cluster.conf: no "%s = n" line' % k)
        s = s.replace(line.group(0), '\n# 46Wen: %s (was %s)\n%s = %s\n' % (v, line.group(0).split('=')[1].strip(), k, v), 1)
    open(p, 'w', encoding='utf-8', newline='\n').write(s)


def woc_no_journal(tool_dir):
    """Waze on Cluster without its journal keeper (46Wen): waze-on-cluster-journal.timer is no longer enabled, so the
    Node process that follows the whole journal (the kernel's, CarPlay's, systemd's) from 10 s after boot until the
    unit sleeps is not started. It only keeps logs for a bug report; the map, the patch and the boot recovery do
    not use it. The version as x.y.(z*100+1)."""
    p = os.path.join(tool_dir, 'component.json')
    c = json.load(open(p, encoding='utf-8'))
    n = len(c.get('enable', []))
    c['enable'] = [e for e in c.get('enable', []) if e.get('unit') != 'waze-on-cluster-journal.timer']
    if len(c['enable']) != n - 1:
        raise PatchError('waze-on-cluster component.json: the journal timer is not enabled there any more')
    # a unit that had the timer enabled before keeps it: the service itself starts only when this file exists
    # (touch it to have the journal keeper back), and a condition not met is no failure and no restart loop
    u = os.path.join(tool_dir, 'units', 'waze-on-cluster-journal.service')
    us = open(u, encoding='utf-8').read()
    if us.count('[Unit]\n') != 1:
        raise PatchError('waze-on-cluster-journal.service: no [Unit] section')
    us = us.replace('[Unit]\n', '[Unit]\n# 46Wen: off unless this file exists (the journal keeper only keeps logs)\n'
                    'ConditionPathExists=/var/opt/waze-on-cluster/journal-on\n', 1)
    open(u, 'w', encoding='utf-8', newline='\n').write(us)
    # nor restarted (and health-checked) by the installer: off by its condition it is "inactive", which the installer
    # took for a failure and kept the previous version (0.14.2501 in the car, Dec 1)
    c['restart'] = [r for r in c.get('restart', []) if r != 'waze-on-cluster-journal.service']
    # and lighter on the CPU: 20 map updates a second instead of 30, and pictures made only for those (picture_fps:
    # the frames the cluster never takes were converted for nothing; the conf's own advice: picture_fps = target_fps)
    woc_light(tool_dir)
    c['description'] = c['description'] + ' (46Wen: without the journal keeper; 20 fps)'
    mark_version(c, 3)
    open(p, 'w', encoding='utf-8', newline='\n').write(json.dumps(c, indent=2, ensure_ascii=False) + '\n')


def cr_quick_release(tool_dir):
    """cluster-render giving the panel back quickly (46Wen): panel_linger_ms 3000 -> 300. When an app's last visible
    layer on the panel goes (M Cluster leaving Sport: its layers kept invisible with preload), the panel stayed on
    screen for the linger with nothing drawn on it: about 3 s of a black cluster before BMW's own came back. A client
    that shows again within the 300 ms is shown at once as before. The version as x.y.(z*100+1)."""
    p = os.path.join(tool_dir, 'files', 'cluster-render.conf')
    s = open(p, encoding='utf-8').read()
    if s.count('\npanel_linger_ms = 3000\n') != 1:
        raise PatchError('cluster-render.conf: no "panel_linger_ms = 3000" line')
    s = s.replace('\npanel_linger_ms = 3000\n', '\n# 46Wen: 300 (was 3000): no black panel for 3 s after an app hides its layers (M Cluster leaving Sport)\npanel_linger_ms = 300\n')
    open(p, 'w', encoding='utf-8', newline='\n').write(s)
    c = os.path.join(tool_dir, 'component.json')
    j = json.load(open(c, encoding='utf-8'))
    j['description'] = j['description'] + ' (46Wen: the panel given back 0.3 s after its last layer hides, not 3 s)'
    mark_version(j, 1)
    open(c, 'w', encoding='utf-8', newline='\n').write(json.dumps(j, indent=2, ensure_ascii=False) + '\n')


TOOL_PATCHES = {'jap-ridetube-d': ridetube_d_on_demand, 'waze-on-cluster': woc_no_journal, 'cluster-render': cr_quick_release}


def enginesound_six(app_dir):
    """Engine Sound on a six-cylinder car (46Wen: G22 430d, B57): the "locked" rev ratios assume the car's own engine is
    a four-cylinder (firing order 2). A setting "Car's engine" (default six-cylinder) picks ratios that put each
    preset's firing order on an order of the car's six (3): i6 1, V8 1.5, V10 1.2, V12 1; and the max torque goes to
    650 Nm (B57 in the 430d). The 100 Hz tick only while it plays (4 Hz otherwise). Fails (PatchError) when Engine
    Sound's code moved."""
    p = os.path.join(app_dir, 'core.js')
    s = open(p, encoding='utf-8').read()

    def rep(a, b):
        nonlocal s
        if s.count(a) != 1:
            raise PatchError('enginesound core.js: %r found %d times, expected once' % (a[:60], s.count(a)))
        s = s.replace(a, b)
    rep("        if (map !== 'scaled') return Math.min(real * p.lock, p.red * 1.03);          // locked",
        "        // 46Wen: on a six-cylinder car (setting carCyl) the ratios that put the firing order on an order of 3\n"
        "        const lock = String(this.settings.get('carCyl')) === '4' ? p.lock : ({ i6: 1, v8: 1.5, v10: 1.2, v12: 1 })[this.preset()] || 1;\n"
        "        if (map !== 'scaled') return Math.min(real * lock, p.red * 1.03);          // locked")
    # 46Wen: the 100 Hz tick only while the sound plays or its route is held; 4 Hz otherwise (engine off, switched
    # off, waiting for Sport): the app runs with the car all the time, and 100 wake-ups a second for nothing add up
    rep("        this.timer = setInterval(() => this.tick(), SEND_MS);",
        "        // 46Wen: 100 Hz only while playing (or the route held), 4 Hz otherwise\n"
        "        const loop = () => { this.timer = setTimeout(() => { this.tick(); loop(); }, this.playing || this.routed || this.now() < this.testUntil ? SEND_MS : IDLE_TICK_MS); };\n"
        "        loop();")
    rep("const SEND_MS = 10;", "const IDLE_TICK_MS = 250;     // 46Wen: the tick while nothing plays\nconst SEND_MS = 10;")
    open(p, 'w', encoding='utf-8', newline='\n').write(s)
    subprocess.run(['node', '--check', p], check=True)
    p = os.path.join(app_dir, 'app.json')
    a = json.load(open(p, encoding='utf-8'))
    keys = [x['key'] for x in a['settings']]
    if 'maxTorque' not in keys or 'rpmMap' not in keys:
        raise PatchError('enginesound app.json: no maxTorque or rpmMap setting')
    for x in a['settings']:
        if x['key'] == 'maxTorque':
            x['steps'] = sorted(set(x['steps']) | {650, 700})
            x['default'] = 650
    if 'carCyl' not in keys:
        a['settings'].insert(keys.index('rpmMap') + 1, {'key': 'carCyl', 'label': "Car's engine", 'type': 'choice', 'default': '6',
                                                        'options': [['6', 'Six-cylinder (430d, 40d)'], ['4', 'Four-cylinder (320d, 20d)']]})
    a['description'] = a['description'] + ' (46Wen: six-cylinder diesel, 650 Nm, idle tick)'
    mark_version(a, 2)
    open(p, 'w', encoding='utf-8', newline='\n').write(json.dumps(a, indent=2, ensure_ascii=False) + '\n')


def aref_apps_names(app_dir):
    """App Manager (46Wen): an app without a name is one of BMW's own (the Store's apps get theirs from the app-names
    tool), so it says "BMW app <handle>" instead of "App <handle>". Fails (PatchError) when the line moved."""
    p = os.path.join(app_dir, 'main.js')
    s = open(p, encoding='utf-8').read()
    a = "title: n ? n.title : 'App ' + x.appHandle,"
    if s.count(a) != 1:
        raise PatchError('aref_apps main.js: the nameless title line moved')
    s = s.replace(a, "title: n ? n.title : (Object.keys(names).length ? 'BMW app ' : 'App ') + x.appHandle,   // 46Wen: names from the app-names tool\n                        ")
    open(p, 'w', encoding='utf-8', newline='\n').write(s)
    subprocess.run(['node', '--check', p], check=True)
    p = os.path.join(app_dir, 'app.json')
    a = json.load(open(p, encoding='utf-8'))
    a['description'] = a['description'] + ' (46Wen: the Store apps by name, from the app-names tool)'
    mark_version(a, 1)
    open(p, 'w', encoding='utf-8', newline='\n').write(json.dumps(a, indent=2, ensure_ascii=False) + '\n')


def speedcam_es(app_dir):
    """SpeedCam for Spain (46Wen): its camera packs come from this repository (data/speedcam/packs/, rebuilt every
    morning by .github/workflows/speedcam-es.yml: Spain from the DGT's official list and OpenStreetMap, the other
    countries mirrored from Zakh294) and the car checks for new ones once a day instead of once a month. Fails
    (PatchError) when the updater or the config moved."""
    p = os.path.join(app_dir, 'updater.js')
    s = open(p, encoding='utf-8').read()
    a = "const MONTH = 30 * 24 * 3600 * 1000;"
    if s.count(a) != 1:
        raise PatchError('speedcam updater.js: %r found %d times, expected once' % (a, s.count(a)))
    s = s.replace(a, "const MONTH = 24 * 3600 * 1000;      // 46Wen: once a day (the name kept: main.js and the tests import it)")
    open(p, 'w', encoding='utf-8', newline='\n').write(s)
    subprocess.run(['node', '--check', p], check=True)
    p = os.path.join(app_dir, 'app.json')
    a = json.load(open(p, encoding='utf-8'))
    c = a.get('config') or {}
    if 'packsUrl' not in c or 'indexUrl' not in c:
        raise PatchError('speedcam app.json: no packsUrl or indexUrl in config')
    c['packsUrl'] = 'https://raw.githubusercontent.com/46Wen/apps/main/data/speedcam/packs/'
    c['indexUrl'] = ''
    a['description'] = a['description'] + ' (46Wen: Spain from the DGT and OpenStreetMap, updated every day)'
    mark_version(a, 1)
    open(p, 'w', encoding='utf-8', newline='\n').write(json.dumps(a, indent=2, ensure_ascii=False) + '\n')


JS_TOKEN = re.compile(r"//[^\n]*|/\*[\s\S]*?\*/|'(?:\\.|[^'\\\n])*'|\"(?:\\.|[^\"\\\n])*\"")
GERMAN = re.compile(r"[äöüßÄÖÜ]|\b(?:und|oder|nicht|kein|keine|wird|ist|mit|bei|vorn|hinten|ein|aus|prüfen|Fahrzeug|Motorsound|Lautsprecher|"
                    r"Drehzahl|Klang|Pegel|Auspuff|Gang|Aufnahme|Einstellungen|Dienst|Diagnose|Fehler|Mischpfad)\b|U/min|MOTOR[A-Z]")


def luxo_texts(s, words):
    """The JavaScript source s with every string in words (German: English) replaced; the comments stay."""
    def one(m):
        t = m.group(0)
        if t[0] == '/' or t[1:-1] not in words:
            return t
        return t[0] + words[t[1:-1]].replace(t[0], '\\' + t[0]) + t[0]
    return JS_TOKEN.sub(one, s)


def luxo_english(app_dir):
    """LUXO Motor Sound in English (46Wen): its texts are German strings in the code and app.json, replaced from
    vendor/patches/luxo/en.json (German: English); numbers with a decimal point. Fails (PatchError) when a new
    version brings a German text that is not in en.json yet: add it there and sync again."""
    words = json.load(open(os.path.join(ROOT, 'vendor', 'patches', 'luxo', 'en.json'), encoding='utf-8'))
    left = []
    for name in sorted(os.listdir(app_dir)):
        if not name.endswith('.js'):
            continue
        p = os.path.join(app_dir, name)
        s = luxo_texts(open(p, encoding='utf-8').read(), words)
        if name == 'view.js':
            s, n = re.subn(r"\.replace\('\.', ?','\)", '', s)
            if n != 2:
                raise PatchError('luxo view.js: the decimal comma found %d times, expected twice' % n)
        left += [name + ': ' + t for t in JS_TOKEN.findall(s) if t[0] != '/' and GERMAN.search(t)]
        open(p, 'w', encoding='utf-8', newline='\n').write(s)
        subprocess.run(['node', '--check', p], check=True)

    def walk(o):
        if isinstance(o, dict):
            return {k: walk(v) for k, v in o.items()}
        if isinstance(o, list):
            return [walk(v) for v in o]
        if isinstance(o, str):
            o = words.get(o, o)
            if GERMAN.search(o):
                left.append('app.json: ' + o)
        return o
    p = os.path.join(app_dir, 'app.json')
    a = json.load(open(p, encoding='utf-8'))
    # the description names the version, so it is not in en.json: written here
    a['description'] = ('LUXO Studio: live engine sound, Real V8, direct interface and automatic audio path check '
                        'for iDrive 7. (46Wen: in English)')
    a = walk(a)
    if left:
        raise PatchError('luxo: German texts missing in vendor/patches/luxo/en.json: ' + ' | '.join(left[:20]))
    mark_version(a, 1)
    open(p, 'w', encoding='utf-8', newline='\n').write(json.dumps(a, indent=2, ensure_ascii=False) + '\n')


def apply_diff(name, folder):
    """vendor/patches/<name> (a git diff relative to folder) applied to folder, whole or not at all."""
    diff = os.path.join(ROOT, 'vendor', 'patches', name)
    # (outside a repository on purpose: git apply inside one skips the files it takes for outside)
    with tempfile.TemporaryDirectory(prefix='vendor-patch-') as t:
        work = os.path.join(t, 'x')
        shutil.copytree(folder, work)
        for f in re.findall(r'^--- /dev/null\n\+\+\+ b/(.+)$', open(diff, encoding='utf-8').read(), re.M):
            if os.path.exists(os.path.join(work, f)):      # our own new file, from the last time
                os.remove(os.path.join(work, f))
        r = subprocess.run(['git', 'apply', diff], cwd=work, capture_output=True, text=True,
                           env=dict(os.environ, GIT_CEILING_DIRECTORIES=t))
        if r.returncode:
            raise PatchError('%s: %s' % (name, ' | '.join(r.stderr.strip().splitlines()[:4])))
        for f in re.findall(r'^\+\+\+ b/(.+)$', open(diff, encoding='utf-8').read(), re.M):
            shutil.copyfile(os.path.join(work, f), os.path.join(folder, f))


def luxo(app_dir):
    """LUXO Motor Sound: in English (luxo_english), then on the audio channel Engine Sound plays through, without any
    set-up (46Wen; vendor/patches/luxo/channel-app.patch, engine-channel.js). LUXO itself stays silent until a path is
    approved by hand, and its levels are some 20 dB below Engine Sound's. The path is the default for everybody who
    had the old default saved ("aliases"). Its service: luxo_service."""
    luxo_english(app_dir)
    apply_diff('luxo/channel-app.patch', app_dir)
    for name in sorted(os.listdir(app_dir)):
        if name.endswith('.js'):
            subprocess.run(['node', '--check', os.path.join(app_dir, name)], check=True)
    p = os.path.join(app_dir, 'app.json')
    a = json.load(open(p, encoding='utf-8'))
    route = [x for x in a['settings'] if x['key'] == 'audioRoute']
    if len(route) != 1 or [o[0] for o in route[0]['options']] != ['standard', 'carplay']:
        raise PatchError('luxo app.json: the setting audioRoute moved')
    route[0]['default'] = 'engine'
    route[0]['options'] = [['engine', "Engine Sound's channel, instead of the music"],
                           ['overlay', "Engine Sound's channel, over the music"],
                           route[0]['options'][1], ['service', 'A path set up by hand']]
    route[0]['aliases'] = {'standard': 'engine'}
    am = 'the speakers (audio channel)'
    a['signals']['org.genivi.am.commandinterface.CommandControl'] = {
        '_optional': am, '_instances': '1', '_methods': ['connect', 'disconnect', 'getListMainConnections']}
    a['signals']['org.genivi.am.routinginterface.RoutingControlObserver'] = {
        '_optional': am, '_instances': '1', '_methods': ['hookSourceAvailablityStatusChange']}
    a['description'] = a['description'].replace('(46Wen: in English)', "(46Wen: in English, plays by itself on Engine Sound's channel)")
    a['version'] = a['version'][:-2] + '02'
    a['requires']['luxo-motor-audio'] = luxo_version(a['requires']['luxo-motor-audio'])
    open(p, 'w', encoding='utf-8', newline='\n').write(json.dumps(a, indent=2, ensure_ascii=False) + '\n')


def luxo_version(v):
    m = {'version': v}
    mark_version(m, 1)
    return m['version']


def luxo_service(base):
    """LUXO's audio service with the channel Engine Sound plays through (46Wen; vendor/patches/luxo/channel-service.patch,
    engine_channel.py), after its files were copied; mgu-repo.json asks for the same versions as the app."""
    tools = os.path.join(base, 'tools')
    p = os.path.join(tools, 'component.json')
    m = json.load(open(p, encoding='utf-8'))
    old, new = m['version'], luxo_version(m['version'])
    apply_diff('luxo/channel-service.patch', tools)
    for name in ('audio_backend.py', 'diagnostics_bridge.py'):
        f = os.path.join(tools, name)
        s = open(f, encoding='utf-8').read()
        if s.count('"serviceVersion": "%s"' % old) != 1:
            raise PatchError('luxo %s: its version moved' % name)
        open(f, 'w', encoding='utf-8', newline='\n').write(s.replace('"serviceVersion": "%s"' % old, '"serviceVersion": "%s"' % new))
    m['version'] = new
    at = [f['path'] for f in m['files']].index('managed_media.py')
    m['files'].insert(at + 1, {'path': 'engine_channel.py', 'from': 'engine_channel.py', 'mode': '0644'})
    open(p, 'w', encoding='utf-8', newline='\n').write(json.dumps(m, indent=2, ensure_ascii=False) + '\n')
    want = json.load(open(os.path.join(base, 'apps', 'patryklars6_motor_sound', 'app.json'), encoding='utf-8'))['requires']['luxo-motor-audio']
    if want != new:
        raise PatchError('luxo: the app asks for the audio service %s, it is %s' % (want, new))
    p = os.path.join(ROOT, 'mgu-repo.json')
    s, n = re.subn(r'("luxo-motor-audio": ")[^"]+(")', r'\g<1>%s\g<2>' % new, open(p, encoding='utf-8').read())
    if n != 1:
        raise PatchError('mgu-repo.json: the version of luxo-motor-audio found %d times, expected once' % n)
    open(p, 'w', encoding='utf-8', newline='\n').write(s)


PATCHES = {'redline_no_hud': redline_no_hud, 'ambient_pace': ambient_pace, 'draggy_idle_hidden': draggy_idle_hidden, 'ridetube_on_demand': ridetube_on_demand, 'enginesound_six': enginesound_six, 'aref_apps_names': aref_apps_names, 'speedcam_es': speedcam_es, 'luxo': luxo}
# patches to what an origin's "copy" brought (sources.json "patchCopy"), called with its vendor folder
COPY_PATCHES = {'luxo_service': luxo_service}

PRIORITY_MARK = "require('./priority').lower(log, SPEC.config)"


def kit_low_priority(base):
    """Every app of an origin's kit below the car's own processes, CarPlay first (kit/runtime/priority.js, ours):
    the module is copied in and the kit's mgu.js calls it at start. Applied again after every kit update; nothing is
    done to an origin without kit/runtime/mgu.js. Fails (PatchError) when mgu.js no longer has the line it goes after."""
    mgu = os.path.join(base, 'kit', 'runtime', 'mgu.js')
    if not os.path.exists(mgu):
        return
    shutil.copy2(os.path.join(ROOT, 'kit', 'runtime', 'priority.js'), os.path.join(base, 'kit', 'runtime', 'priority.js'))
    s = open(mgu, encoding='utf-8').read()
    if PRIORITY_MARK in s:
        return
    a = "    const app = new OnlineApp();\n"
    if s.count(a) != 1:
        raise PatchError('kit mgu.js: %r found %d times, expected once' % (a.strip(), s.count(a)))
    s = s.replace(a, a + "    // 46Wen: below the car's own processes (CarPlay first): kit/runtime/priority.js, app.json config.nice\n"
                  "    try { " + PRIORITY_MARK + "; } catch (e) { log.warn('priority: ' + e); }\n")
    open(mgu, 'w', encoding='utf-8', newline='\n').write(s)
    subprocess.run(['node', '--check', mgu], check=True)


# ---------- native components ----------

def kit_to_folder(tgz, out):
    """An author's tool kit (component.json, files/, units/, dropins/) as a repo-tree tool folder."""
    keep = {}
    for extra in ('LICENSE',):
        p = os.path.join(out, extra)
        if os.path.exists(p):
            keep[extra] = open(p, 'rb').read()
    if os.path.isdir(out):
        shutil.rmtree(out)
    os.makedirs(out)
    with tarfile.open(tgz) as t:
        t.extractall(out, filter='data')
    m = json.load(open(os.path.join(out, 'component.json')))
    for f in m.get('files', []):
        f.pop('sha256', None)
        f['from'] = 'files/' + f['path']
    for u in m.get('units', []):
        u['from'] = 'units/' + u['name']
    for d in m.get('dropins', []):
        d['from'] = 'dropins/%s.d/%s' % (d['unit'], d['name'])
    open(os.path.join(out, 'component.json'), 'w').write(json.dumps(m, indent=2) + '\n')
    for name, data in keep.items():
        open(os.path.join(out, name), 'wb').write(data)
    return m


def vtuple(v):
    return tuple(int(x) for x in v.split('-')[0].split('.'))


# ---------- the check: the repo as the Store's updater reads it, every build from its shared files ----------

VALIDATE_JS = r"""
const fs = require('fs'), path = require('path');
const S = require(process.argv[2]);
const root = process.argv[3];
const readFile = (rel) => new Promise((res, rej) => fs.readFile(path.join(root, rel), (e, b) => e ? rej(Object.assign(e, { missing: e.code === 'ENOENT' })) : res(b)));
const listDir = (rel) => Promise.resolve(fs.readdirSync(path.join(root, rel), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name));
const walk = (dir, base = '') => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => d.isDirectory() ? walk(path.join(dir, d.name), base + d.name + '/') :
    [{ name: base + d.name, data: fs.readFileSync(path.join(dir, d.name)), mode: fs.statSync(path.join(dir, d.name)).mode }]);
S.repoCatalog(readFile, null, null, listDir, null).then((r) => {
    const out = { skipped: r.skipped, components: [], errors: [] };
    r.components.forEach((c) => {
        if (c.kind === 'tool' || c.script === null) {
            try { S.packComponent(c, walk(path.join(root, c.path))); } catch (e) { out.errors.push(c.id + ': ' + e.message); }
        }
        out.components.push({ id: c.id, kind: c.kind, version: c.version });
    });
    console.log(JSON.stringify(out));
}).catch((e) => { console.log(JSON.stringify({ errors: ['mgu-repo.json: ' + e.message] })); });
"""


def check(work):
    problems = []
    store = clone('robertnisipeanu/mgu-store', os.path.join(work, 'mgu-store'))
    tree = os.path.join(work, 'tree')
    if os.path.isdir(tree):
        shutil.rmtree(tree)
    run(['git', 'add', '-A'], cwd=ROOT)
    run(['git', 'checkout-index', '-a', '--prefix=' + tree + '/'], cwd=ROOT)
    js = os.path.join(work, 'validate.js')
    open(js, 'w').write(VALIDATE_JS)
    v = json.loads(run(['node', js, os.path.join(store, 'native/mgu-updater/js/sources.js'), tree]).splitlines()[-1])
    problems += ['skipped ' + s for s in v.get('skipped', [])] + v.get('errors', [])
    doc = json.load(open(os.path.join(tree, 'mgu-repo.json')))
    builds = [e for e in doc['components'] if isinstance(e.get('build'), dict)]
    # our own apps are listed one by one, each with only what its build reads (build.shared), so one app's change
    # leaves the others as they are in the Store; an "apps" pattern, if any, still builds each folder
    if 'apps' in doc:
        listed = set(e['id'] for e in builds)
        for name in sorted(os.listdir(os.path.join(tree, 'apps'))):
            if name not in listed:
                builds.append({'id': name, 'path': 'apps/' + name, 'build': dict(doc['apps']['build'], shared=['kit', 'shared', 'oap-sdk'])})
    for e in builds:
        b = e['build']
        t = tempfile.mkdtemp(dir=work)
        for p in [e['path']] + b['shared'] + [b['python']]:
            d = os.path.join(t, p)
            if p.endswith('oap-sdk'):           # the car makes the real one; a stub that throws if loaded
                os.makedirs(d, exist_ok=True)
                open(os.path.join(d, 'index.js'), 'w').write("throw new Error('stub oap-sdk')\n")
                open(os.path.join(d, 'package.json'), 'w').write('{"name": "oap-sdk", "version": "0.0.0"}\n')
            elif os.path.isdir(os.path.join(tree, p)):
                shutil.copytree(os.path.join(tree, p), d)
            elif os.path.exists(os.path.join(tree, p)):
                os.makedirs(os.path.dirname(d), exist_ok=True)
                shutil.copy2(os.path.join(tree, p), d)
        r = subprocess.run(['python3', b['python'], e['id']], cwd=t, capture_output=True, text=True, timeout=600)
        if r.returncode:
            problems.append('build %s: %s' % (e['id'], (r.stdout + r.stderr).strip().splitlines()[-1:]))
        shutil.rmtree(t)
    # Redline's own run test, on the patched copy
    red = os.path.join(ROOT, 'vendor/idrive7-apps/kit/tools/test_redline_running.js')
    if os.path.exists(red):
        r = subprocess.run(['node', red], capture_output=True, text=True, timeout=600)
        if r.returncode or ' 0 failed' not in r.stdout:
            problems.append('test_redline_running: ' + r.stdout.strip().splitlines()[-1:][0] if r.stdout.strip() else 'test_redline_running failed')
    return v.get('components', []), problems


def main():
    only_check = '--check' in sys.argv
    work = tempfile.mkdtemp(prefix='vendor-sync-')
    src = json.load(open(SOURCES, encoding='utf-8'))
    summary = {'apps': [], 'tools': [], 'failed': [], 'problems': []}
    clones = {}
    if not only_check:
        for v in src['vendor']:
            try:
                head = head_of(v['repo'])
                if head == v['commit']:
                    continue
                # "subdir": the origin keeps its apps, kit and tool in a folder of its repo (Rbt1411/id7: enginesound/)
                up = clones[v['dir']] = os.path.join(clone(v['repo'], os.path.join(work, v['dir'])), v.get('subdir', ''))
                base = os.path.join(ROOT, 'vendor', v['dir'])
                for app in v['apps']:
                    dst = os.path.join(base, 'apps', app)
                    old = version_of(dst)
                    backup = os.path.join(work, 'backup-' + app)
                    shutil.copytree(dst, backup)
                    replace(os.path.join(up, 'apps', app), dst)
                    try:
                        if app in v.get('patch', {}):
                            PATCHES[v['patch'][app]](dst)
                    except (PatchError, subprocess.CalledProcessError) as e:
                        replace(backup, dst)
                        summary['failed'].append('%s: our patch no longer fits the new version (%s); the old one is kept' % (app, e))
                        continue
                    new = version_of(dst)
                    if new != old:
                        summary['apps'].append({'id': app, 'from': old, 'to': new, 'repo': v['repo']})
                for frm, to in v.get('copy', {}).items():
                    if os.path.exists(os.path.join(up, frm)):
                        replace(os.path.join(up, frm), os.path.join(base, to))
                if 'patchCopy' in v:
                    try:
                        COPY_PATCHES[v['patchCopy']](base)
                    except (PatchError, subprocess.CalledProcessError) as e:
                        # the app and what it needs go together: all of the origin back as it was
                        run(['git', 'checkout', '--', os.path.join('vendor', v['dir'])], cwd=ROOT)
                        summary['apps'] = [a for a in summary['apps'] if a['repo'] != v['repo']]
                        summary['failed'].append('%s: our patch no longer fits the new version (%s); the old one is kept' % (v['repo'], e))
                        continue
                for d in v.get('drop', []):
                    p = os.path.join(base, d)
                    if os.path.isdir(p):
                        shutil.rmtree(p)
                    elif os.path.exists(p):
                        os.remove(p)
                try:
                    kit_low_priority(base)
                except (PatchError, subprocess.CalledProcessError) as e:
                    summary['failed'].append('%s: the low priority patch no longer fits its kit (%s)' % (v['repo'], e))
                for readme in ('vendor/README.md',):
                    p = os.path.join(ROOT, readme)
                    s = open(p, encoding='utf-8').read().replace('`%s`' % v['commit'][:7], '`%s`' % head[:7])
                    for a in summary['apps']:
                        if a['repo'] == v['repo'] and a['from']:
                            s = s.replace('%s %s' % (a['id'], a['from']), '%s %s' % (a['id'], a['to']))
                    open(p, 'w', encoding='utf-8').write(s)
                v['commit'] = head
            except Exception as e:  # one origin failing leaves the others to update
                summary['failed'].append('%s: %s' % (v['repo'], e))
        catalogs = {}
        for t in src['tools']:
            try:
                out = os.path.join(ROOT, 'tools-prebuilt', t['id'])
                if 'catalog' in t:
                    if t['catalog'] not in catalogs:
                        url = 'https://github.com/%s/releases/download/catalog/catalog.json' % t['catalog']
                        catalogs[t['catalog']] = {c['id']: c for c in json.load(urllib.request.urlopen(url, timeout=60))['components']}
                    c = catalogs[t['catalog']][t['id']]
                    if vtuple(c['version']) <= vtuple(t['version']):
                        continue
                    a = c['artifact']
                    tgz = os.path.join(work, a['name'])
                    urllib.request.urlretrieve(a['url'], tgz)
                    if hashlib.sha256(open(tgz, 'rb').read()).hexdigest() != a['sha256']:
                        raise RuntimeError('%s: sha256 does not match the catalog' % a['name'])
                    kit_to_folder(tgz, out)
                    new = c['version']
                else:
                    vdir, rel = t['folder'].split(':')
                    if vdir not in clones:
                        continue                     # that origin did not move
                    folder = os.path.join(clones[vdir], rel)
                    new = json.load(open(os.path.join(folder, 'component.json')))['version']
                    if new == t['version']:
                        continue
                    replace(folder, out)
                if t['id'] in TOOL_PATCHES:
                    TOOL_PATCHES[t['id']](out)
                summary['tools'].append({'id': t['id'], 'from': t['version'], 'to': new})
                p = os.path.join(ROOT, 'tools-prebuilt', 'README.md')
                s = open(p, encoding='utf-8').read().replace('| `%s/` | %s |' % (t['id'], t['version']), '| `%s/` | %s |' % (t['id'], new))
                s = s.replace('%s@%s' % (t['id'], t['version']), '%s@%s' % (t['id'], new))
                open(p, 'w', encoding='utf-8').write(s)
                t['version'] = new
            except Exception as e:
                summary['failed'].append('%s: %s' % (t['id'], e))
        open(SOURCES, 'w', encoding='utf-8').write(json.dumps(src, indent=2, ensure_ascii=False) + '\n')
        # the apps are patched before the tools are updated: RideTube asks again for the service as it is now
        rt = os.path.join(ROOT, 'vendor', 'ridetube', 'apps', 'jap_ridetube', 'app.json')
        tc = os.path.join(ROOT, 'tools-prebuilt', 'jap-ridetube-d', 'component.json')
        if os.path.exists(rt) and os.path.exists(tc):
            a = json.load(open(rt, encoding='utf-8'))
            want = json.load(open(tc, encoding='utf-8'))['version']
            if a.get('requires', {}).get('jap-ridetube-d') != want:
                a.setdefault('requires', {})['jap-ridetube-d'] = want
                open(rt, 'w', encoding='utf-8', newline='\n').write(json.dumps(a, indent=2, ensure_ascii=False) + '\n')
    try:
        _, summary['problems'] = check(work)
    except Exception as e:
        summary['problems'].append('check: %s' % e)
    open(os.path.join(work, 'summary.json'), 'w').write(json.dumps(summary, indent=2))
    print(json.dumps(summary))
    return 1 if summary['problems'] else 0


if __name__ == '__main__':
    sys.exit(main())
