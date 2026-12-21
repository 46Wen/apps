'use strict';
// Separate opt-in client of the published Equalizer DSP protocol (no firmware writes).
const fs = require('fs');
const net = require('net');
const path = require('path');
const RUNTIME = '/run/mgu-equalizer-dsp';
const SOURCE = 'patryklars6_motor_sound';
function trusted(socket, filesystem) {
    try {
        const f = filesystem || fs, dir = f.lstatSync(path.dirname(socket)), sock = f.lstatSync(socket);
        // Upstream service is root:12202 and explicitly uses runtime 0770, sockets 0660.
        return dir.isDirectory() && dir.uid === 0 && dir.gid === 12202 && (dir.mode & 0o777) === 0o770 &&
            sock.isSocket() && sock.uid === 0 && sock.gid === 12202 && (sock.mode & 0o777) === 0o660;
    } catch (_) { return false; }
}
function statusRequest(runtime, connect, check) {
    return new Promise((resolve,reject) => {
        const p = path.join(runtime,'control.sock');
        if (!check(p)) return reject(Error('Equalizer-DSP fehlt oder Socketrechte abweichend'));
        let socket, timer, raw='', done=false;
        function finish(err,value) {
            if (done) return; done=true; clearTimeout(timer);
            if (socket) socket.destroy();
            if (err) reject(err); else resolve(value);
        }
        try {
            socket=connect(p);
            timer=setTimeout(()=>finish(Error('DSP-Status: Zeitüberschreitung')),1500);
            socket.on('error',finish);
            socket.on('close',()=>finish(Error('DSP-Status: Verbindung geschlossen')));
            socket.on('connect',()=>socket.write('{"op":"status"}\n'));
            socket.on('data',chunk=>{
                raw+=chunk.toString('utf8');
                if(raw.length>65536) return finish(Error('DSP-Status: zu groß'));
                const n=raw.indexOf('\n'); if(n<0)return;
                try { const r=JSON.parse(raw.slice(0,n)); if(!r.ok||!r.data) throw Error('DSP-Status nicht bestätigt'); finish(null,r.data); }
                catch(e){ finish(e); }
            });
        } catch(e){ finish(e); }
    });
}
class CarPlayOutput {
    constructor(clock, options) {
        const o=options||{}; this.clock=clock;this.runtime=o.runtime||RUNTIME;
        this.check=o.trusted||trusted;this.connect=o.connect||(p=>net.connect(p));
        this.statusRequest=o.status||(()=>statusRequest(this.runtime,this.connect,this.check));
        this.nextAttempt=0;this.nextStatus=0;this.attempt=0;this.state='waiting';this.detail='Equalizer DSP wird geprüft';
        this.channels=0;this.acceptedBytes=0;this.blocks=0;this.socket=null;this.blockedAt=null;
        this.pending=false;this.prime=0;
    }
    // Only read the DSP status and verify the existing mix endpoint. Never
    // connect a PCM producer or enable the other component during discovery.
    async readiness() {
        try {
            const st=await this.statusRequest();
            if(!st.carplay || !st.carplay.enabled)return {ready:false,reason:'CarPlay im Equalizer deaktiviert'};
            if(st.mix && st.mix.active && st.mix.source!==SOURCE)return {ready:false,reason:'Andere Sound-App nutzt den Mix'};
            if(!this.check(path.join(this.runtime,'mix.sock')))return {ready:false,reason:'DSP-Mix-Socket fehlt oder Rechte abweichend'};
            // Upstream live filter: 0=no ring, 1=mapped, 2=mixing.
            // Requiring 2 before opening would deadlock the first producer.
            if(st.carplay.active!==true || !st.carplay.filter || ![1,2].includes(st.carplay.filter.mix_state))return {ready:false,reason:'CarPlay-Filter noch nicht bereit'};
            return {ready:true,reason:st.carplay.filter.mix_state===2?'DSP-Mix aktiv':'DSP-Ring bereit · Musik und Ton am Fahrzeug prüfen'};
        }catch(e){return {ready:false,reason:String(e.message||e)};}
    }
    tick(active) {
        if(active===false){if(this.socket||this.pending)this.close();return;}
        const now=this.clock();
        if(this.socket){
            if(this.blockedAt!==null && now-this.blockedAt>40){this.close();this.detail='CarPlay-Mix überlastet';return;}
            if(this.channels && now>=this.nextStatus){
                this.nextStatus=now+2000; const socket=this.socket;
                this.statusRequest().then(st=>{
                    if(this.socket!==socket)return;
                    const cp=st.carplay,f=cp&&cp.filter;
                    if(!cp||!cp.enabled){this.close();this.detail='CarPlay-Filter deaktiviert';return;}
                    if(st.mix && st.mix.active && st.mix.source!==SOURCE){this.close();this.detail='Anderer Motorsound aktiv';return;}
                    this.detail=f&&f.mix_state===2?'CarPlay · Mischung aktiv (DSP)':'CarPlay · wartet auf Musik/Filter';
                },()=>{if(this.socket===socket){this.close();this.detail='DSP-Status nicht erreichbar';}});
            }
            return;
        }
        if(this.pending||now<this.nextAttempt)return;
        this.nextAttempt=now+3500;this.pending=true;const id=++this.attempt;
        this.state='connecting';this.detail='Prüfe Equalizer DSP';
        this.statusRequest().then(st=>{
            if(id!==this.attempt)return;this.pending=false;
            if(!st.carplay||!st.carplay.enabled){this.state='waiting';this.detail='CarPlay im Equalizer einschalten';return;}
            if(st.mix&&st.mix.active&&st.mix.source!==SOURCE){this.state='waiting';this.detail='Anderen Active Sound zuerst ausschalten';return;}
            const p=path.join(this.runtime,'mix.sock');
            if(!this.check(p)){this.state='waiting';this.detail='DSP-Mix-Socket fehlt oder Rechte abweichend';return;}
            this.open(p);
        },e=>{if(id===this.attempt){this.pending=false;this.state='waiting';this.detail=e.message;}});
    }
    open(p) {
        try {
            const socket=this.socket=this.connect(p);let raw='';
            this.timer=setTimeout(()=>{if(this.socket===socket){this.close();this.detail='DSP-Mix antwortet nicht';}},2000);
            const lost=()=>{if(this.socket===socket){this.close();this.detail='DSP-Verbindung unterbrochen';}};
            socket.on('error',lost);socket.on('close',lost);socket.on('end',lost);
            socket.on('drain',()=>{if(this.socket===socket)this.blockedAt=null;});
            socket.on('connect',()=>socket.write(JSON.stringify({protocol:1,format:'s16le',sampleRate:48000,channels:2,source:SOURCE,gain:1})+'\n'));
            socket.on('data',chunk=>{
                if(this.socket!==socket||this.channels)return;
                raw+=chunk.toString('utf8');if(raw.length>1024)return lost();
                const n=raw.indexOf('\n');if(n<0)return;
                try {
                    const r=JSON.parse(raw.slice(0,n));
                    if(!r.ok||r.protocol!==1||r.rate!==48000)throw Error('Protokoll');
                    clearTimeout(this.timer);this.channels=2;this.state='connected';
                    this.detail='CarPlay · PCM verbunden, Musik erforderlich';this.prime=2;this.nextStatus=0;
                }catch(_){lost();}
            });
        }catch(e){this.close();this.detail=e.message;}
    }
    extraBlocks(){const n=this.prime;this.prime=0;return n;}
    write(pcm){
        if(!this.socket||this.channels!==2||pcm.length!==3840||this.blockedAt!==null)return;
        const h=Buffer.alloc(4);h.writeUInt32LE(pcm.length,0);
        try{
            if(!this.socket.write(Buffer.concat([h,pcm])))this.blockedAt=this.clock();
            this.acceptedBytes+=pcm.length;this.blocks++;
        }catch(_){this.close();}
    }
    close(){this.attempt++;this.pending=false;clearTimeout(this.timer);const socket=this.socket;this.socket=null;
        if(socket){socket.destroy();this.nextAttempt=this.clock()+3500;}
        this.channels=0;this.state='waiting';this.blockedAt=null;this.prime=0;
    }
    retry(){this.close();this.nextAttempt=0;}
}
class RoutedOutput {
    constructor(standard,carplay){this.standard=standard;this.carplay=carplay;this.route='standard';}
    get active(){return this.route==='carplay'?this.carplay:this.standard;}
    setRoute(route){if(route!==this.route){this.active.close();this.route=route;this.active.retry();}}
    get channels(){return this.active.channels;} get state(){return this.active.state;}
    get detail(){return this.active.detail;} get acceptedBytes(){return this.active.acceptedBytes;} get blocks(){return this.active.blocks;}
    tick(on){this.active.tick(on);} write(pcm){this.active.write(pcm);}
    extraBlocks(){return this.route==='carplay'?this.carplay.extraBlocks():0;}
    close(){this.standard.close();this.carplay.close();}
    retry(){this.active.retry();}
}
module.exports={CarPlayOutput,RoutedOutput,trusted,statusRequest};
