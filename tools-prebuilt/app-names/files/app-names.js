'use strict';
/**
 * app-names (46Wen, MIT): the names of the Store apps for App Manager (aref_apps).
 *
 * An app can't read the other apps' folders, so App Manager lists them as "App <handle>" and closes none. This tool
 * (root) reads each installed app's package.json under /var/opt/public/oap/oap_<uid>/ and writes
 *   { "<uid>": { "id", "title", "lock" } }
 * to App Manager's data/apps.json, the file it reads its names from. Titles: titles.json (this source's apps), else
 * the package's own name made readable. Locked (no Close): App Manager itself and the Store. BMW's own apps are not
 * in that folder: App Manager keeps them nameless and locked. Run by app-names.path (an app installed or removed)
 * and app-names.timer (start-up, then every 10 min). Node 8.
 */
const fs = require('fs');
const path = require('path');

const OAP = process.env.APP_NAMES_OAP || '/var/opt/public/oap';
const TARGET = 'aref_apps';
const TITLES = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'titles.json'), 'utf8')); } catch (e) { return {}; } })();

const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const pretty = (id) => String(id).replace(/^[a-z]{2,6}_(?=[a-z])/, '').split(/[_-]+/).filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

function main() {
    let dirs = [];
    try { dirs = fs.readdirSync(OAP).filter((d) => /^oap_\d+$/.test(d)); } catch (e) { console.error('app-names: ' + OAP + ': ' + e.message); return 1; }
    const out = {};
    let target = null;
    dirs.forEach((d) => {
        const pkg = readJson(path.join(OAP, d, 'source', 'package.json')) || readJson(path.join(OAP, d, 'package.json'));
        if (!pkg || !pkg.name) return;
        const uid = d.slice(4), id = String(pkg.name);
        if (id === TARGET) target = d;
        out[uid] = { id: id, title: TITLES[id] || pretty(id), lock: id === TARGET || /store/i.test(id) };
    });
    if (!target) { console.log('app-names: App Manager is not installed; ' + Object.keys(out).length + ' apps seen'); return 0; }
    const dataDir = path.join(OAP, target, 'data');
    const file = path.join(dataDir, 'apps.json'), text = JSON.stringify(out, null, 1) + '\n';
    try { if (fs.readFileSync(file, 'utf8') === text) return 0; } catch (e) { /* not written yet */ }
    let st = null;
    try { st = fs.statSync(dataDir); } catch (e) { fs.mkdirSync(dataDir); st = fs.statSync(path.join(OAP, target)); }
    const tmp = file + '.tmp';
    fs.writeFileSync(tmp, text, { mode: 0o644 });
    try { fs.chownSync(tmp, st.uid, st.gid); } catch (e) { /* readable anyway */ }
    fs.renameSync(tmp, file);
    console.log('app-names: ' + Object.keys(out).length + ' apps named for App Manager');
    return 0;
}

if (require.main === module) process.exitCode = main();
module.exports = { main, pretty };
