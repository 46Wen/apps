'use strict';

const STATES = {idle:'Bereit', scan:'Systemscan', recording:'Aufzeichnung', paused:'Pausiert',
  finishing:'ZIP wird geprüft', failed:'Fehler', done:'Abgeschlossen'};
const TITLE = 'Logfahrt & Vehicle Diagnostics';
function clock(ms) {
  const s = Math.floor((ms || 0)/1000);
  return Math.floor(s/60) + ':' + ('0' + s%60).slice(-2);
}
function lines(value) {
  return String(value).match(/.{1,78}(?:\s|$)|.{1,78}/g) || [''];
}
function menu(d) {
  let page = 'live', history = [], selected, reportRows = [], notice = '', busy = false;
  function show(p) { page = p; notice = ''; }
  async function loadHistory() {
    show('history'); history = []; busy = true;
    try { history = await d.history(); } catch (e) { notice = e.message; }
    busy = false;
  }
  function back() {
    if (page === 'live') return 'close';
    show(page === 'report' ? 'history' : 'live');
  }
  function rows() {
    const row = (label, run) => ({label, run});
    const result = [];
    if (page === 'history') {
      result.push(row(busy ? 'Lade Fahrten …' : history.length + ' abgeschlossene Fahrten'));
      history.forEach(h => result.push(row(h.utc, async () => {
        try {
          const report = await d.report(h);
          reportRows = [];
          report.sections.forEach(pair => {
            lines(pair[0]).concat(lines(pair[1])).forEach(l => reportRows.push(row(l)));
          });
          selected = h; show('report');
        } catch (e) { notice = e.message; }
      })));
    } else if (page === 'report') {
      result.push(row('Diagnosebericht exportieren', async () => {
        try { notice = await d.export(selected); } catch (e) { notice = e.message; }
      }));
      lines(notice).filter(Boolean).forEach(l => result.push(row(l)));
      return result.concat(reportRows);
    } else if (page === 'sources') {
      Object.keys(d.sources || {}).forEach(k => {
        const s = d.sources[k];
        result.push(row(s.iface), row(s.field + ' · ' + (d.seen.has(k) ? 'empfangen' : s.error || s.status)));
      });
      if (!result.length) result.push(row('Inventar wird beim Start aufgebaut'));
    } else {
      if (['idle','done','failed'].includes(d.state)) result.push(row('Neue Logfahrt starten · 10 min', () => d.start()));
      if (d.state === 'recording') result.push(row('Pausieren', () => d.pause()));
      if (d.state === 'paused') result.push(row('Fortsetzen', () => d.resume()));
      if (['recording','paused'].includes(d.state)) result.push(row('Um 5 Minuten verlängern', () => d.extend()));
      if (['scan','recording','paused'].includes(d.state)) result.push(row('Logfahrt beenden', () => d.stop()));
      result.push(row(STATES[d.state] + ' · ' + clock(d.elapsed()) + ' / ' + clock(d.limit || 600000)),
        row((d.count || 0) + ' Feldereignisse · ' + (d.rate || 0).toFixed(1) + '/s · ' + (d.errors || 0) + ' Fehler'),
        row((d.ecus ? d.ecus.size : 0) + ' zugeordnete Steuergeräte · ' + (d.seen ? d.seen.size : 0) + ' empfangene Felder'),
        row('Diagnosequellen anzeigen', () => show('sources')), row('Abgeschlossene Logfahrten und Export', loadHistory));
      if (d.message) lines(d.message).forEach(l => result.push(row(l)));
    }
    if (notice && page === 'history') result.push(row(notice));
    return result;
  }
  return {rows, back, page:() => page};
}

function sheet(d) {
  const {list, pill} = require('./kit/sheet');
  const model = menu(d);
  return {
    focus:0, controller:false,
    draw(r, t) {
      r.clear(t.bg);
      r.text(TITLE, 44, 85, 32, t.text);
      pill(r, t, 1380, 49, 175, 48, 'Zurück', false);
      const rows = model.rows();
      this.focus = Math.min(this.focus, rows.length-1);
      const actions = list(r,t,'logfahrt_'+model.page(),rows,this.focus,120,this.controller).map(
        q => Object.assign(q,{act:() => { this.focus = q.i; return this.choose(rows[q.i]); }}));
      return actions.concat([{x:1370,y:45,w:190,h:58,act:() => this.back()}]);
    },
    choose(row) {
      const before = model.page();
      if (row && row.run) return Promise.resolve(row.run()).then(() => { if (before !== model.page()) this.focus = 0; });
    },
    move(delta) { this.controller = true; this.focus = Math.max(0,Math.min(model.rows().length-1,this.focus+delta)); },
    press() { return this.choose(model.rows()[this.focus]); },
    back() { this.focus = 0; return model.back(); },
    scroll(dy) { const s = list.scroll['logfahrt_'+model.page()]; if (s) { s.y += dy; s.drag = true; } },
    release() { const s = list.scroll['logfahrt_'+model.page()]; if (s) s.drag = false; }
  };
}

function install(ctx,d) {
  if (ctx.settingsRow) ctx.settingsRow({label:TITLE, open:() => sheet(d)});
  if (!ctx.ui.open || !ctx.ui.text) return;
  const model = menu(d);
  let page = 0, visible = false, timer, displayed = [], previous = [];
  function refresh() {
    if (!visible) return;
    const rows = model.rows();
    page = Math.max(0, Math.min(page, Math.ceil(rows.length/5)-1));
    displayed = rows.slice(page*5,page*5+5);
    for (let i=0; i<5; i++) {
      const label = displayed[i] ? displayed[i].label : ' ';
      if (label !== previous[i]) {
        previous[i] = label;
        Promise.resolve(ctx.ui.text('TRIP_ROW'+i,label)).catch(() => { previous[i] = null; });
      }
    }
  }
  ctx.ui.onClick('OPEN_LOGFAHRT', () => ctx.ui.open('LOGFAHRT'));
  ctx.ui.onVisible((name,on) => {
    if (name !== 'LOGFAHRT') return;
    visible = on; clearInterval(timer);
    if (on) { previous = []; refresh(); timer = setInterval(refresh,1000); }
  });
  for (let i=0; i<5; i++) ctx.ui.onClick('TRIP_ROW'+i, async () => {
    const row = displayed[i], before = model.page();
    if (row && row.run) await row.run();
    if (model.page() !== before) page = 0;
    refresh();
  });
  ctx.ui.onClick('TRIP_PREV', () => { page--; refresh(); });
  ctx.ui.onClick('TRIP_NEXT', () => { page++; refresh(); });
  ctx.ui.onClick('TRIP_BACK', () => { page = 0; if (model.back() === 'close') return ctx.ui.open('SETTINGS'); refresh(); });
}
module.exports = {install, menu};
