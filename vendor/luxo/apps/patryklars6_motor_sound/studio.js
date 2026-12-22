'use strict';
// LUXO integration of Active Sound by NamelsMissing (GPL-3.0).
const { PROFILES } = require('./engines');
const { EngineSynth } = require('./synth');
const { RealV8, loadBank } = require('./real-v8');
const { softLimit } = require('./limiter');
const FRAMES = 960, RATE = 48000;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const originals = [
    { id: 'luxo_touring', base: 'v8_cross', name: 'LUXO V8 Touring', pipe: 3.8, tone: 610, bright: 1800, rough: .14 },
    { id: 'luxo_d530', base: 'diesel6', name: 'LUXO 530d Sport', pipe: 3.4, tone: 780, bright: 2100, rough: .13 },
    { id: 'luxo_gt', base: 'v12', name: 'LUXO V12 Grand Touring', pipe: 3.6, tone: 1000, bright: 2700, rough: .035 }
].map(p => Object.assign({}, PROFILES.find(x => x.id === p.base), p));
const REAL = {id:'real_v8_novitec',name:'Real V8 · NOVITEC',group:'Recording',kind:'recording',redline:9000};
const BANK = [REAL].concat(originals,PROFILES);
const PROFILE_PAGES = Math.ceil(BANK.length/6);
const AUTO = { v6: 'inline6', v8: 'luxo_touring', f90: 'v8_cross', m: 'v8_flat', diesel: 'luxo_d530', individual: 'luxo_gt' };
const select = (id, legacy) => BANK.find(p => p.id === id) || BANK.find(p => p.id === AUTO[legacy]) || originals[0];
function studioTune(v) {
    return {
        bass: v.bassGain * v.bass * 2, rasp: v.engine * v.engineGain * 2,
        intake: v.engine * v.engineGain * 2, pipe: v.exhaust * v.exhaustGain * 2,
        turbo: v.turbo * v.turboGain * 2, bov: v.lift * v.liftGain * 2,
        pops: v.bang * v.bangRate * v.bangVolume * 2,
        bangs: v.bang * v.bangVolume * v.hardness * 2,
        clatter: v.engineGain, whine: v.engineGain
    };
}
const FADE_FRAMES=5760; // 120 ms, bounded to two active voices.
class Studio {
    constructor() { this.reset(); }
    reset() { this.engine=null;this.profile=null;this.active=null;this.previous=null;this.fade=0;this.gain=0;this.error=null; }
    allows(data,cfg) {
        const profile=select(cfg.studioProfile,cfg.profileId);
        if(!cfg.enabled||!cfg.profileId||!(cfg.gain>0)||data.engine!=='running'||
            !Number.isFinite(data.rpm)||data.rpm<400||data.rpm>12000||
            !(cfg.voice.engineGain>0||cfg.voice.exhaustGain>0)||
            (profile.source==='speed'&&!Number.isFinite(data.speed)))return false;
        this.error=profile.kind==='recording'?loadBank().error:null;
        return !this.error;
    }
    voice(profile,tune) {
        const engine=profile.kind==='recording'?new RealV8():new EngineSynth(RATE,profile,0x89d7aa,tune);
        if(profile.kind!=='recording')engine.setCharacter('detailed');
        return {engine,profile,tuneKey:JSON.stringify(tune)};
    }
    samples(state,data,cfg,tune,key,load,level) {
        const {engine,profile}=state;
        const l=new Float32Array(FRAMES),r=new Float32Array(FRAMES);
        if(profile.source==='speed'&&!Number.isFinite(data.speed))return [l,r];
        if(profile.kind!=='recording'&&key!==state.tuneKey){engine.setTune(tune);state.tuneKey=key;}
        const rpm=profile.source==='speed'?clamp(data.speed/240,0,1)*profile.redline:data.rpm;
        if(profile.kind==='recording'){
            engine.setMix(cfg.voice.engine*cfg.voice.engineGain,cfg.voice.exhaust*cfg.voice.exhaustGain,cfg.voice.bass*cfg.voice.bassGain);
            engine.set(rpm,load,true,clamp(cfg.gain,0,1));
        }else engine.set(rpm,load,true,cfg.outputGain>1?1:clamp(cfg.gain*level,0,1));
        engine.render(l,r,FRAMES);
        return [l,r];
    }
    block(data,cfg,channels,matrix) {
        const pcm=Buffer.alloc(FRAMES*channels*2);
        if(!this.allows(data,cfg)){const error=this.error;this.reset();this.error=error;return pcm;}
        const profile=select(cfg.studioProfile,cfg.profileId),tune=studioTune(cfg.voice),key=JSON.stringify(tune);
        if(!this.active){
            this.active=this.voice(profile,tune);
        }else if(this.active.profile.id!==profile.id&&!this.previous){
            // During rapid repeated selections finish the current fade, then
            // transition to the newest request; never run three voices.
            this.previous=this.active;this.active=this.voice(profile,tune);this.fade=0;
        }
        this.engine=this.active.engine;this.profile=this.active.profile.id;
        const load=Number.isFinite(data.torque)?clamp(data.torque/cfg.torqueMax,0,1)
            : data.pedal&&Number.isFinite(data.pedal.value)?clamp(data.pedal.value,0,1):0;
        const level=Math.max(cfg.voice.engine*cfg.voice.engineGain,cfg.voice.exhaust*cfg.voice.exhaustGain);
        const [l,r]=this.samples(this.active,data,cfg,tune,key,load,level);
        const old=this.previous?this.samples(this.previous,data,cfg,tune,key,load,level):null;
        const route=matrix(cfg.routes,channels);
        const mix=route[0].map((x,i)=>(x+route[2][i])*.5);
        // 46Wen: on Engine Sound's channel (outputGain) the level is applied here, linear like the recordings': the
        // synthesizers square it, which left the default at -65 dB, nothing to hear. The V8 recording is louder.
        const shared=cfg.outputGain>1,real=profile.kind==='recording';
        const target=!shared?1:real?cfg.outputGain*.5:clamp(cfg.gain*level,0,1)*cfg.outputGain;
        // Keep the existing conservative peak bound. The studio program is
        // combined, not isolated exhaust/engine tracks.
        for(let n=0;n<FRAMES;n++){
            this.gain+=(target-this.gain)*.002;
            let left=l[n],right=r[n];
            if(old){
                const t=clamp(this.fade/FADE_FRAMES,0,1);
                const w=t*t*(3-2*t);
                left=old[0][n]*(1-w)+left*w;right=old[1][n]*(1-w)+right*w;
                this.fade++;
            }
            for(let c=0;c<channels;c++){
                const signal=channels===5&&c===4?(left+right)*.5:c%2===0?left:right;
                const v=!Number.isFinite(signal)?0:shared?softLimit(signal*mix[c]*this.gain):clamp(signal*mix[c]*this.gain,-.36,.36);
                pcm.writeInt16LE(Math.round(v*32767),(n*channels+c)*2);
            }
        }
        if(this.previous&&this.fade>=FADE_FRAMES){this.previous=null;this.fade=0;}
        return pcm;
    }
}
module.exports={Studio,BANK,select,studioTune,PROFILE_PAGES,FADE_FRAMES};
