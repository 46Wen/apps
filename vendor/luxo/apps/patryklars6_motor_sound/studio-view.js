'use strict';
const { BANK, PROFILE_PAGES }=require('./studio');
const { themeFor }=require('./themes');
const { WIDTH,HEIGHT }=require('./view');
function button(cv,x,y,w,h,title,active,t,fn,key){
    cv.roundRect(x,y,w,h,10,active?t.fill:t.panel);
    cv.strokeRoundRect(x,y,w,h,10,1.3,active?t.accent:t.line);
    cv.text(title,x+w/2,y+h/2+8,23,active?t.light:t.text,{align:'center',font:'bold'});
    if(cv.own)cv.target(x,y,w,h,fn,key);
}
function drawStudio(cv,cfg,theme,page,actions){
    const t=themeFor(theme),h=HEIGHT+Math.max(0,cv.extra||0);
    cv.fillRect(0,0,WIDTH,h,t.bg);
    cv.text('1 real recording · 24 synthesised sounds',1560,41,20,t.dim,{align:'right'});
    button(cv,36,81,335,48,'Original recordings',cfg.soundEngine==='recorded',t,actions.original,'studio-original');
    button(cv,386,81,335,48,'By main profile',cfg.soundEngine==='studio'&&cfg.studioProfile==='auto',t,()=>actions.studioSelect('auto'),'studio-auto');
    cv.text('Real V8: recording mix · synthesis can be chosen separately.',740,111,18,t.dim);
    const list=BANK.slice(page*6,page*6+6),w=500;
    list.forEach((p,i)=>{
        const x=36+(i%3)*514,y=142+Math.floor(i/3)*130,active=cfg.soundEngine==='studio'&&cfg.studioProfile===p.id;
        cv.roundRect(x,y,w,116,13,active?t.fill:t.panel);
        cv.strokeRoundRect(x,y,w,116,13,1.6,active?t.accent:t.line);
        cv.text(p.name,x+23,y+45,29,t.text,{font:'bold'});
        cv.text(p.kind==='recording'?'Real exhaust/engine recordings':p.id.indexOf('luxo_')===0?'LUXO tuning':p.group+' · Active Sound',x+23,y+82,22,t.dim);
        if(cv.own)cv.target(x,y,w,116,()=>actions.studioSelect(p.id),'studio-'+p.id);
    });
    button(cv,36,h-75,240,50,'Back',page>0,t,()=>actions.studioPage(-1),'studio-prev');
    button(cv,1324,h-75,240,50,'Next',page<PROFILE_PAGES-1,t,()=>actions.studioPage(1),'studio-next');
    cv.text('Page '+(page+1)+' / '+PROFILE_PAGES,800,h-43,23,t.dim,{align:'center'});
}
// Only an on-screen color illustration; no exterior lighting or vehicle commands.
function parked(d){return d.speed===0&&d.stage==='P'&&d.rpm===0&&d.engine==='off';}
function drawShow(cv,d,theme,elapsed,actions){
    const t=themeFor(theme),h=HEIGHT+Math.max(0,cv.extra||0),allowed=parked(d);
    cv.fillRect(0,0,WIDTH,h,t.bg);
    cv.text('Display only · exterior lights stay unchanged',800,114,27,t.text,{align:'center',font:'bold'});
    if(elapsed!==null && allowed){
        // Slow, soft color changes with no strobe.
        const colors=['#393050','#49366c','#29465b','#28534d','#51414d'];
        for(let i=0;i<8;i++){
            const phase=Math.floor(elapsed/12)+i;
            cv.roundRect(150+i*165,185,143,156,20,colors[phase%colors.length]);
        }
        button(cv,575,h-110,450,67,'Stop',true,t,actions.showStop,'show-stop');
    }else{
        cv.text(allowed?'Car stationary · P · engine off':'Locked: needs engine off, P and standstill',800,245,30,t.dim,{align:'center'});
        if(allowed)button(cv,500,h-110,600,67,'Start the display light studio',true,t,actions.showStart,'show-start');
        else cv.text('The view stops when the car moves or vehicle data is missing.',800,h-55,23,t.dim,{align:'center'});
    }
}
module.exports={drawStudio,drawShow,parked};
