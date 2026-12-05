'use strict';
// Run the real feed, recorder, subprocess and archive reader with synthetic notification providers.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');
const app = '../../apps/tomwrks_sound/';
const Logfahrt = require(app + 'logfahrt');
const Feed = require(app + 'vehicle_feed');
const Audio = require(app + 'audio_link');
const {menu} = require(app + 'logfahrt_ui');
const spec = require(app + 'app.json');
const {IF} = Feed;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(fn, drive) {
  for (let i=0; i<1000; i++) {
    if (fn()) return;
    if (drive.state === 'failed') throw Error(drive.message);
    await wait(10);
  }
  throw Error('Zeitlimit: ' + drive.state);
}
async function run() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tw-trip-'));
  const controllers = [], calls = [], sent = [], forbidden = [];
  const fail = name => () => { forbidden.push(name); throw Error(name); };
  const host = {dataDir:dir, spec, app:{startReason:'SIMULATOR'}, signals:{
    set:fail('set'), proxy:fail('proxy'),
    watch:async (iface, instance, handlers, log, opts) => {
      if (opts) assert.deepStrictEqual(opts,{notificationsOnly:true});
      const w = {iface, handlers, available:true, shutdown() { this.closed = true; }};
      if (iface.endsWith('CDS2')) w.error = 'provider unavailable';
      controllers.push(w); return w;
    },
    call:async (_, method) => {
      calls.push(method);
      if (method === 'getListMainSinks') throw Error('offline');
      assert(['getListMainConnections','getListMainSources'].includes(method));
      return {data:[]};
    }
  }};
  let now = 1000000;
  const feed = new Feed(host.signals,{info(){},warn(){}},() => ({loadSource:'torque',carIdle:700}));
  const audio = new Audio({}); audio.connected = true;
  audio.sock = {write:line => sent.push(JSON.parse(line))};
  const drive = new Logfahrt(host, feed, audio, {am:{}});
  drive.clock = () => now;
  feed.on('sample', sample => { if (feed.diagnostics) feed.diagnostics.processed(sample); audio.params(sample); });
  feed.start();
  function emit(iface, field, value) {
    controllers.filter(w => !w.closed && w.iface === iface && w.handlers[field]).forEach(w => w.handlers[field](value,'notification'));
  }
  const rpm = v => emit(IF.CDS,'statusEngineSpeed2',{actualValueRPMEngineCrankshaft:v});
  try {
    const ui = menu(drive);
    await ui.rows()[0].run();
    await until(() => drive.state === 'recording',drive);
    assert.deepStrictEqual(calls,['getListMainSources','getListMainSinks','getListMainConnections']);
    emit(IF.FES,'statusActualValueTorque2',{actualValueTorqueCrankshaft:2400});
    rpm(4000); now += 10; rpm(4000); now += 30; rpm(65535);
    emit(IF.PEDAL,'AngleAcceleratorPedal',{actualValueAngleAcceleratorPedal:2000});
    const before = drive.count;
    drive.pause(); now += 123456; rpm(8000);
    assert.strictEqual(drive.count,before);
    assert.strictEqual(drive.elapsed(),40);
    drive.resume(); rpm(4400);
    audio.connected = false; now += 20; rpm(4404);
    now += 100; emit(IF.PEDAL,'AngleAcceleratorPedal',{actualValueAngleAcceleratorPedal:2000});
    assert(drive.errors >= 3);
    drive.extend(); assert.strictEqual(drive.limit,900000);
    drive.stop(); drive.stop();
    await until(() => drive.state === 'done',drive);
    const first = (await drive.history())[0];
    const archived = await drive.export(first);
    assert.strictEqual(await drive.export(first),archived);
    cp.execFileSync('python3',[path.join(__dirname,'test_logfahrt_export.py'), archived]);
    const n = sent.length;
    audio.connected = true;
    rpm(8000); assert(sent.length > n); assert.strictEqual(feed.diagnostics,null);
    assert(!controllers.find(w => w.handlers.AngleAcceleratorPedal && !w.closed));
    // Controlled disk backpressure must lose a counted diagnostic row without blocking a caller.
    const overloaded = new Logfahrt(host,feed,audio,{});
    overloaded.child = {stdin:{writableLength:300000,write:fail('queue overflow')}};
    overloaded.dropped = 0; overloaded.dropReasons = {}; overloaded.queuePeak = 0;
    assert.strictEqual(overloaded.write({kind:'probe'}),false);
    assert.strictEqual(overloaded.dropped,1);
    // Optionally run the ten-minute session on the real monotonic clock as a bench soak.
    const real = process.argv.includes('--realtime');
    if (real) drive.clock = new Logfahrt(host,feed,audio,{}).clock;
    await drive.start(); await until(() => drive.state === 'recording',drive);
    let i = 0, expected = 0;
    while (drive.state === 'recording') {
      rpm(4000+i%200);
      expected++;
      if (i%4 === 0) {
        emit(IF.PEDAL,'AngleAcceleratorPedal',{actualValueAngleAcceleratorPedal:i%4000});
        expected++;
      }
      i++;
      if (real) await wait(50);
      else {
        now += 50;
        if (i%20 === 0) {
          drive.tick();
          // Pace the accelerated fixture so the real disk writer sees less than its queue budget.
          await wait(12);
        }
      }
    }
    await until(() => drive.state === 'done',drive);
    assert(drive.activeMs >= 600000 && drive.activeMs < 603000);
    assert.strictEqual(drive.count,expected);
    if (!real) assert.strictEqual(expected,15000);
    assert.strictEqual(drive.dropped,0);
    assert.strictEqual((await drive.history()).length,2);
    assert.deepStrictEqual(forbidden,[]);
    const broken = new Logfahrt(host,feed,audio,{});
    const saved = process.env.TOMWRKS_PYTHON;
    process.env.TOMWRKS_PYTHON = path.join(dir,'missing-python');
    await broken.start(); await until(() => broken.state === 'failed',broken);
    if (saved) process.env.TOMWRKS_PYTHON = saved; else delete process.env.TOMWRKS_PYTHON;
    assert.strictEqual(feed.diagnostics,null);
    console.log('Logfahrt: ZIP, ' + drive.activeMs.toFixed(0) + ' ms (' + (real ? 'Echtzeit' : 'virtuell') + '), ' + expected + ' Feldereignisse, keine Verluste oder Fahrzeugschreibzugriffe.');
  } finally { drive.stop(); feed.stop(); fs.rmSync(dir,{recursive:true,force:true}); }
}
run().catch(e => { console.error(e); process.exitCode = 1; });
