'use strict';
// Local CC-BY 3.0 recording bank; source metadata in real-v8/ATTRIBUTION.md.
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const EMBEDDED_REAL = null; // Builder substitutes verified PCM and manifest.
const RATE=48000, ROOT=path.join(__dirname,'real-v8');
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
let cache;
function loadBank(){
    if(cache)return cache;
    try{
        const m=EMBEDDED_REAL?EMBEDDED_REAL.manifest:JSON.parse(fs.readFileSync(path.join(ROOT,'manifest.json'),'utf8'));
        if(m.schema!==1||m.sampleRate!==24000||m.channels!==1||m.format!=='S16LE'||m.loops.length!==16)throw Error('Real V8: Format ungültig');
        const groups={on:[],off:[]};let total=0;
        for(const row of m.loops){
            if(!/^(on|off)-[1-9]000\.pcm$/.test(row.file)||!groups[row.layer]||!Number.isInteger(row.rpm)||row.file!==row.layer+'-'+row.rpm+'.pcm'||!Number.isInteger(row.frames)||row.frames<256||row.frames>120000)throw Error('Real V8: Sample ungültig');
            const b=EMBEDDED_REAL?Buffer.from(EMBEDDED_REAL.samples[row.file],'base64'):fs.readFileSync(path.join(ROOT,row.file));
            total+=b.length;
            if(total>4000000||b.length!==row.frames*2||crypto.createHash('sha256').update(b).digest('hex')!==row.sha256)throw Error('Real V8: Prüfsumme falsch');
            const pcm=new Float32Array(row.frames);for(let i=0;i<pcm.length;i++)pcm[i]=b.readInt16LE(i*2)/32768;
            groups[row.layer].push({rpm:row.rpm,pcm});
        }
        for(const layer of ['on','off']){
            groups[layer].sort((a,b)=>a.rpm-b.rpm);
            if(groups[layer].length!==8||groups[layer].some((x,i)=>x.rpm!==(i+(layer==='on'?1:2))*1000))throw Error('Real V8: RPM-Stufen fehlen');
        }
        cache={groups,error:null};
    }catch(e){cache={groups:null,error:e.message};}
    return cache;
}
function smooth(x){x=clamp(x,0,1);return x*x*(3-2*x);}
function blend(a,b,t){return a+(b-a)*t;}
class RealV8 {
    constructor(){this.bank=loadBank();this.phase={on:new Float64Array(8),off:new Float64Array(8)};this.rpm=0;this.load=0;this.level=0;this.tRpm=0;this.tLoad=0;this.tLevel=0;this.low=0;this.ready=false;this.engineWeight=0;this.exhaustWeight=0;this.bassWeight=0;this.tEngine=0;this.tExhaust=0;this.tBass=0;}
    set(rpm,load,running,level){
        this.tRpm=clamp(rpm,400,12000);this.tLoad=clamp(load,0,1);this.tLevel=running?clamp(level,0,1):0;
        if(!this.ready){this.rpm=this.tRpm;this.load=this.tLoad;this.ready=true;}
    }
    setMix(engine,exhaust,bass){this.tEngine=clamp(engine,0,1);this.tExhaust=clamp(exhaust,0,1);this.tBass=clamp(bass,0,1);}
    // Both adjacent recordings are pitch-matched to the same target RPM.
    // Keep every loop's phase advancing so selection changes never restart it.
    sampleGroup(layer,rpm){
        const loops=this.bank.groups[layer], phase=this.phase[layer];
        const position=clamp((rpm-loops[0].rpm)/1000,0,loops.length-1);
        const lo=Math.floor(position),hi=Math.min(lo+1,loops.length-1),t=smooth(position-lo);
        let x=0,y=0;
        for(let i=0;i<loops.length;i++){
            const item=loops[i],pos=phase[i],idx=Math.floor(pos),next=(idx+1)%item.pcm.length;
            if(i===lo)x=blend(item.pcm[idx],item.pcm[next],pos-idx);
            if(i===hi)y=blend(item.pcm[idx],item.pcm[next],pos-idx);
            phase[i]=(pos+.5*clamp(rpm/item.rpm,.45,1.55))%item.pcm.length;
        }
        return blend(x,y,t);
    }
    render(left,right,frames){
        if(this.bank.error){left.fill(0);right.fill(0);return;}
        for(let i=0;i<frames;i++){
            this.rpm=blend(this.rpm,this.tRpm,.0007);this.load=blend(this.load,this.tLoad,.00055);this.level=blend(this.level,this.tLevel,.001);
            const on=this.sampleGroup('on',this.rpm);
            const off=this.sampleGroup('off',this.rpm);
            // Below the lowest measured off-loop prefer the 1000/2000-RPM
            // on material, rather than pitch-stretching a 2000-RPM overrun.
            const offWeight=(1-smooth(this.load))*smooth((this.rpm-1300)/700);
            const raw=blend(on,off,offWeight);
            // Preserve recording timbre, add a mild cabin/exhaust weight
            // (no synthetic oscillator, whistle or randomly triggered bangs).
            this.low=blend(this.low,raw,.035);
            this.engineWeight=blend(this.engineWeight,this.tEngine,.001);
            this.exhaustWeight=blend(this.exhaustWeight,this.tExhaust,.001);
            this.bassWeight=blend(this.bassWeight,this.tBass,.001);
            const engine=(raw-this.low*.72)*this.engineWeight;
            const exhaust=(this.low*(1.12+.35*this.bassWeight)+raw*.22)*this.exhaustWeight;
            const sample=clamp((engine+exhaust)*(0.55+.45*this.load)*this.level*2.7,-.36,.36);
            left[i]=sample;right[i]=sample;
        }
    }
}
module.exports={RealV8,loadBank,smooth};
