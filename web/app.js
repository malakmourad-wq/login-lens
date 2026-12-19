// Login Lens · UI state stays local. All user and log values enter the DOM as text.
(() => {
'use strict';
const $ = id => document.getElementById(id);
const make = (name, cls='', value='') => {
  const el=document.createElement(name);
  el.className=cls; el.textContent=value;
  return el;
};
const paths = {
  focus:'M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m13-5v3a2 2 0 0 1-2 2h-3M16 12a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
  list:'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',
  sliders:'M3 6h3m4 0h11M3 12h10m4 0h4M3 18h5m4 0h9M10 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M12 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  upload:'M12 15V3M7 8l5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  travel:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2.5 12h19M12 2a16 16 0 0 0 0 20 16 16 0 0 0 0-20Z',
  recovery:'M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM8 10V7a4 4 0 0 1 7.8-1.4M12 14v3',
  repeat:'M12 2 3.8 5.4v5.2q0 7 8.2 11.4 8.2-4.4 8.2-11.4V5.4ZM9.6 9l4.8 5m0-5-4.8 5',
  shared:'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1M17 4a4 4 0 0 1 0 8m2 3q3 1 3 5',
  filter:'M3 5h18l-7 8v6l-4 2v-8Z', x:'M6 6l12 12M6 18 18 6', check:'M4 12l5 5L20 6',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
  note:'M14 5H5a2 2 0 0 0-2 2v12q0 2 2 2h12q2 0 2-2v-9M9 15l1-4L19 2l3 3-9 9Z',
  arrow:'M4 12h16m-6-6 6 6-6 6', reset:'M3 5v6h6M3 11a9 9 0 1 1 2 7',
  offline:'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v2',
  flask:'M9 3h6m-5 0v7l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V3M7.5 14h9',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v5m0-9v.5',
  file:'M6 3h8l5 5v13H5V3h1m8 0v6h5M8 13h8m-8 4h6'
};
function icon(name){
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  path.setAttribute('d',paths[name]);svg.append(path);
  return svg;
}
function btn(label,fn,cls='',symbol){
  const b=make('button',cls,label);b.type='button';b.onclick=fn;
  if(symbol)b.prepend(icon(symbol));return b;
}
document.querySelectorAll('[data-i]').forEach(el=>el.prepend(icon(el.dataset.i)));
const data=JSON.parse($('report').textContent), cfg=data.cfg;
const demo={...data,reviews:new Map()};
let dataset=demo, threshold=data.threshold;
let cases=[], selected=null, view='cases', focusIds=null, page=0, timer;
const {seconds}=lensEngine;
const titles={travel:'Rapid location change',recovery:'Success after failures',shared:'Multiple accounts, one IP',repeat:'Repeated failures'};
const hints={
  travel:'A VPN can change the reported city. Verify the sign-ins with the account owner before escalating.',
  recovery:'A correct password after several errors can be an ordinary retry. Check whether the account owner recognizes the successful sign-in.',
  shared:'Several people can share a public IP. Check whether the address belongs to an expected office or campus network.',
  repeat:'Check for a forgotten password or a saved credential that is out of date. Review nearby sign-ins for the same account.'
};
const prettyDay=()=>new Date(dataset.day+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const eventsOf=c=>c.ids.map(i=>dataset.events[i]);
const who=c=>dataset.events[c.ids[0]][c.kind==='shared'?'ip':'account'];
const review=c=>dataset.reviews.get(c.key)||{status:'Open',notes:''};
const age=secs=>secs<60?secs+' sec':Math.floor(secs/60)+' min'+(secs%60?' '+secs%60+' sec':'');
const labelId=c=>'LL-'+String(c.id).padStart(3,'0');
const choices=()=>data.choices;
function refreshCases(){
  if(!dataset.alerts[threshold])dataset.alerts[threshold]=lensEngine.analyze(dataset.events,threshold,cfg);
  const raw=dataset.alerts[threshold];
  cases=raw.map((c,i)=>({...c,id:raw.length-i,key:c.kind+'-'+c.ids.join('.')}));
  selected=cases.find(c=>c.key===selected?.key)||cases[0]||null;
  $('alertTotal').textContent=cases.length;
}
function toast(s){
  clearTimeout(timer);$('notice').textContent=s;$('notice').hidden=false;
  timer=setTimeout(()=>$('notice').hidden=true,3300);
}
function chart(){
  const rows=dataset.events, first=Math.floor(seconds(rows[0].time)/3600)*60;
  const end=(1+Math.floor(seconds(rows.at(-1).time)/3600))*60;
  const span=end-first, width=[5,10,15,20,30,60].find(v=>span/v<=40);
  const bins=Array.from({length:span/width},()=>({success:0,failure:0}));
  const hm=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  for(const e of rows)bins[Math.floor((seconds(e.time)/60-first)/width)][e.result]++;
  const peak=Math.max(...bins.map(b=>b.failure+b.success));
  const source=dataset.demo?'Sample data':dataset.name;
  $('source').replaceChildren(icon(dataset.demo?'flask':'file'),make('span','',source));
  $('source').title=source;
  $('date').textContent=prettyDay()+' · UTC';
  $('total').textContent=rows.length.toLocaleString('en-US');
  $('failed').textContent=rows.filter(e=>e.result==='failure').length.toLocaleString('en-US');
  $('interval').textContent=width+' min bins';
  $('bars').replaceChildren();$('ticks').replaceChildren();
  const steps=span<=180?span/30:4;
  for(let n=0;n<=steps;n++)$('ticks').append(make('time','',hm(first+n*span/steps)));
  bins.forEach((b,i)=>{
    const bar=make('div','bar'),tip=$('tooltip');
    const msg=hm(first+i*width)+' – '+hm(first+(i+1)*width)+' UTC\n'+b.success+' successful · '+b.failure+' failed';
    bar.setAttribute('role','img');bar.setAttribute('aria-label',msg);
    for(const key of ['failure','success']){
      if(!b[key])continue;
      const part=make('i',key==='failure'?'bad':'');
      part.style.height=(b[key]/peak)*98+'%';bar.append(part);
    }
    bar.onpointerenter=()=>{
      tip.textContent=msg;tip.hidden=false;
      const r=bar.getBoundingClientRect();
      tip.style.left=Math.max(5,Math.min(innerWidth-tip.offsetWidth-6,r.x-tip.offsetWidth/2))+'px';
      tip.style.top=Math.max(4,r.y-tip.offsetHeight-8)+'px';
    };
    bar.onpointerleave=bar.onpointercancel=()=>tip.hidden=true;
    $('bars').append(bar);
  });
  $('sourceInfo').textContent=dataset.demo?'Fictional accounts and simulated locations.':'Local CSV · Only recognized cities are used for location checks.';
  $('resetData').hidden=dataset===demo;
}
function level(risk){
  const el=make('span','level '+risk.toLowerCase(),risk);el.prepend(make('i'));return el;
}
function symbol(kind,risk){
  const el=make('span','symbol '+risk.toLowerCase());el.append(icon(kind));return el;
}
function filtered(){
  return cases.filter(c=>(!$('severity').value||c.risk===$('severity').value)&&
    (!$('state').value||review(c).status===$('state').value));
}
function clearFilters(){
  $('state').value='';$('severity').value='';
}
function renderQueue(){
  const visible=filtered(), queue=$('queue');
  if(!visible.includes(selected))selected=visible[0]||null;
  $('queueCount').textContent=visible.length;
  $('filterBtn').replaceChildren(icon('filter'),document.createTextNode($('severity').value||$('state').value?'Filtered':'Filter'));
  const items=visible.map(c=>{
    const row=btn('',()=>{
      selected=c;
      for(const el of queue.children)el.setAttribute('aria-pressed',el===row);
      detail();
      if(innerWidth<=775){$('case').focus({preventScroll:true});$('case').scrollIntoView({block:'start'});}
    },'alert');
    row.setAttribute('aria-pressed',c===selected);
    const center=make('span');
    center.style.minWidth='0';
    const name=make('span','who',who(c));
    if(review(c).status!=='Open')name.append(make('span','reviewed','· '+review(c).status));
    center.append(make('strong','',titles[c.kind]),name);
    const last=make('span','side');
    last.append(make('time','',dataset.events[c.ids.at(-1)].time.slice(0,5)),level(c.risk));
    row.append(symbol(c.kind,c.risk),center,last);return row;
  });
  queue.replaceChildren(...items);
  if(!visible.length)queue.append(make('p','empty',cases.length?'No alerts match these filters.':'No alerts triggered for this file.'));
  detail();
}
const resultIcon=ok=>{
  const el=make('span',ok?'result ok':'result');el.append(icon(ok?'check':'x'));
  el.setAttribute('role','img');el.setAttribute('aria-label',ok?'Successful':'Failed');return el;
};
function summary(c){
  const rows=eventsOf(c),first=rows[0],last=rows.at(-1);
  const duration=age(seconds(last.time)-seconds(first.time));
  const names=new Set(rows.map(e=>e.account));
  if(c.kind==='travel')return [first.account,' signed in from two cities approximately ',c.km.toLocaleString('en-US')+' km',' apart in ',duration,'.'];
  if(c.kind==='shared')return [first.ip,' recorded failed sign-ins for ',names.size+' accounts',' over ',duration,'.'];
  if(c.kind==='recovery')return [first.account,' had ',(rows.length-1)+' failures',' followed by a successful sign-in from ',first.ip,'.'];
  return [first.account,' had ',rows.length+' failed sign-ins',' from '+first.ip+' over ',duration,'.'];
}
let watchMap;
function detail(){
  if(watchMap)watchMap.disconnect();
  const panel=$('case'),c=selected;
  panel.replaceChildren();
  if(!c){
    panel.append(make('h2','','No alert selected'),make('p','summary','Review the event log or adjust the filters.'));
    return;
  }
  const r=review(c),meta=make('div','caseMeta');
  meta.append(level(c.risk),make('span','caseId',labelId(c)),make('span','reviewTag'+(r.status==='Open'?'':' done'),r.status),
    btn(r.status==='Open'&&!r.notes?'Review alert':'Edit review',()=>openReview(c),'','note'));
  const desc=make('p','summary');
  summary(c).forEach((text,i)=>desc.append(i%2?text:make('strong','',text)));
  panel.append(meta,make('h2','',titles[c.kind]),desc);
  if(r.notes)panel.append(make('p','notes',r.notes));
  const rows=eventsOf(c),first=rows[0],last=rows.at(-1);
  if(c.kind==='travel'){
    const box=make('div','map'),canvas=make('canvas');
    const draw=()=>drawRoute(canvas,cfg.cities[first.city],cfg.cities[last.city],first.city,last.city);
    canvas.setAttribute('role','img');canvas.setAttribute('aria-label',first.city+' to '+last.city+' · approximate route');
    box.append(canvas,make('span','stamp','SCHEMATIC ROUTE'));panel.append(box);
    watchMap=new ResizeObserver(draw);watchMap.observe(canvas);
    document.fonts.ready.then(()=>{if(canvas.isConnected)draw();});
  }else{
    const box=make('div','moments'),seq=make('div','sequence'),labels=make('div','labels');
    const pos=c.ids.indexOf(c.trigger);
    if(rows.length<=10){
      rows.forEach((e,i)=>{
        const item=resultIcon(e.result==='success');item.title=e.time+' UTC';
        if(pos===i)item.classList.add('trigger');seq.append(item);
      });
      box.append(seq);
    }
    labels.append(make('time','',first.time),make('span','', 'Triggered at '+dataset.events[c.trigger].time),make('time','',last.time));
    box.append(labels);panel.append(box);
  }
  const head=make('div','proofHead');
  head.append(make('h3','','Event timeline'),btn('View in log',()=>{clearLog();focusIds=new Set(c.ids);renderView('events');},'link','arrow'));
  const trail=make('div','trail');
  rows.forEach(e=>{
    const el=make('div','event'),ok=e.result==='success';
    el.append(resultIcon(ok),make('time','',e.time),make('span','',c.kind==='shared'?e.account:e.city||e.account),
      make('span','ip',e.ip),make('span','last',ok?'Successful':'Failed'));
    trail.append(el);
  });
  const hint=make('div','hint'),copy=make('p');
  copy.append(make('b','','Review tip. '),hints[c.kind]);
  hint.append(icon('info'),copy);panel.append(head,trail,hint);
}
function clearLog(){
  focusIds=null;page=0;$('query').value='';$('result').value='';
}
function log(){
  const search=$('query').value.trim().toLowerCase(), result=$('result').value;
  const rows=dataset.events.filter((e,i)=>(!focusIds||focusIds.has(i))&&
    (!result||e.result===result)&&[e.account,e.ip,e.city].some(v=>v.toLowerCase().includes(search))).reverse();
  const size=15;
  page=Math.max(0,Math.min(page,Math.ceil(rows.length/size)-1));
  const begin=page*size;
  $('logCount').textContent=rows.length;
  $('scope').hidden=!focusIds;
  if(focusIds)$('scope').replaceChildren(document.createTextNode('Evidence for '+labelId(selected)),
      btn('Show all events',()=>{focusIds=null;page=0;log();},'link','x'));
  $('logRows').replaceChildren(...rows.slice(begin,begin+size).map(e=>{
    const tr=make('tr'),cell=make('td'),ok=e.result==='success';
    const status=make('span','withIcon',ok?'Successful':'Failed');
    status.prepend(resultIcon(ok));cell.append(status);
    tr.append(make('td','mono',e.time),make('td','',e.account),make('td','mono',e.ip),
        make('td','',e.city||'—'),cell);
    return tr;
  }));
  $('range').textContent=rows.length?(begin+1)+'–'+Math.min(rows.length,begin+size)+' of '+rows.length+' events':'No matching events';
  $('prev').disabled=page===0;$('next').disabled=begin+size>=rows.length;
}
function rules(){
  const list=$('ruleCards');list.replaceChildren();
  const known=dataset.events.filter(e=>e.result==='success'&&Object.hasOwn(cfg.cities,e.city)).length;
  const totalOK=dataset.events.filter(e=>e.result==='success').length;
  function rule(kind,risk,title,explain,extra,label,setting){
    const row=make('div','rule'),copy=make('div'),rhs=make('div','settings');
    copy.append(make('h2','',title),make('p','',explain),make('span','dim',extra));
    rhs.append(make('span','settingTitle',label),setting);
    row.append(symbol(kind,risk),copy,rhs);list.append(row);
  }
  const buttons=make('div','buttons');
  for(const n of choices()){
    const button=btn(String(n),()=>{
      setThreshold(n);$('ruleCards').querySelector('[aria-pressed="true"]').focus({preventScroll:true});
    });
    button.setAttribute('aria-pressed',n===threshold);button.setAttribute('aria-label',n+' failures');
    buttons.append(button);
  }
  rule('repeat','low','Repeated failures', 'Count failures for one account and IP within '+cfg.minutes+' minutes. A success resets the count. Extra failures extend a triggered alert until a success or a gap longer than the window.',
       'Low for up to four failures. Medium for five or more. A follow-up success raises the risk to High.',
       'Failures needed',buttons);
  rule('shared','medium',titles.shared,'Count distinct accounts with failures at the same IP within '+cfg.minutes+' minutes. Further failures stay in the same alert until a gap longer than the window.',
       'Medium risk. An office network can have many legitimate users.', 'Distinct accounts',make('strong','mono',cfg.accounts+' or more'));
  const geo=make('div');
  geo.append(make('strong','mono','≥ '+cfg.km+' km in ≤ '+cfg.travel+' min'));
  const atlas=make('details');atlas.append(make('summary','','Supported cities'),make('p','dim',Object.keys(cfg.cities).sort().join(', ')));
  geo.append(atlas);
  rule('travel','high',titles.travel,'Compare consecutive successes for one account using the city column. Distance is estimated between city centers. Unknown cities break the comparison. City spelling must match the list.',
       'High risk. '+known+' of '+totalOK+' successes have a recognized city. VPNs can explain a change.', 'Distance and time',geo);
  $('ruleResult').textContent=cases.length+' alerts at the current settings. Risk suggests what to review first.';
}
function setThreshold(n){
  threshold=n;clearFilters();clearLog();refreshCases();rules();
}
function renderView(name){
  view=name;
  document.querySelectorAll('[data-view]').forEach(b=>{
    b.setAttribute('aria-pressed',name===b.dataset.view);
    $(b.dataset.view).hidden=name!==b.dataset.view;
  });
  if(name==='cases')renderQueue();
  else if(name==='events')log();
  else rules();
}
const dialog=$('dialog');
function openDialog(title, ...content){
  $('dialogTitle').textContent=title;$('dialogBody').replaceChildren(...content);
  dialog.showModal();
}
function fields(label,id){
  const el=make('label','',label);el.htmlFor=id;return el;
}
function selector(id, choices){
  const el=make('select');el.id=id;
  for(const label of choices)el.append(make('option','',label));
  return el;
}
function dialogFooter(...buttons){
  const row=make('div','dialogActions');row.append(...buttons);return row;
}
function openReview(c){
  const options=selector('status',['Open','In review','Benign','Suspicious']);
  options.value=review(c).status;
  const notes=make('textarea');notes.id='notes';notes.rows=4;notes.maxLength=1400;
  notes.value=review(c).notes;
  notes.placeholder=c.kind==='travel'?'What could explain the change? What would you verify next?':'What did you see in the events? What would you verify next?';
  const save=()=>{
    dataset.reviews.set(c.key,{status:options.value,notes:notes.value.trim()});
    dialog.close();renderQueue();toast('Review saved for this session');
  };
  openDialog('Review alert',make('p','',labelId(c)+' · '+titles[c.kind]+' · '+who(c)),
    fields('Status','status'),options,fields('Investigation notes','notes'),notes,
    make('p','dim','Reviews stay in this tab until you reload or replace the data. Export a report to keep your notes.'),
    dialogFooter(btn('Cancel',()=>dialog.close()),btn('Save review',save,'primary','check')));
}
function download(name,text,type){
  const url=URL.createObjectURL(new Blob([text],{type}));
  const link=make('a');link.href=url;link.download=name;document.body.append(link);
  link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function importBox(){
  const file=make('input');file.type='file';file.id='csvFile';file.accept='.csv,text/csv';
  const paste=make('details'),raw=make('textarea','mono');raw.id='pasted';raw.rows=5;
  raw.placeholder='timestamp,account,ip,result,city\n2026-12-18T09:00:00Z,demo,192.0.2.1,success,Prishtina';
  raw.setAttribute('aria-label','CSV text');paste.append(make('summary','','Or paste CSV text'),raw);
  file.onchange=()=>{if(file.files.length)raw.value='';};
  raw.oninput=()=>{if(raw.value)file.value='';};
  const error=make('p','error');error.setAttribute('role','alert');
  const parsed=btn('Analyze CSV',async()=>{
    parsed.disabled=true;
    try{
      const source=file.files[0];
      if(!source&&!raw.value.trim())throw Error('Choose a CSV file or paste its contents first.');
      if((source?.size??new Blob([raw.value]).size)>1048576)throw Error('Choose a file up to 1 MiB.');
      const text=source?new TextDecoder('utf-8',{fatal:true}).decode(await source.arrayBuffer()):raw.value;
      const input=lensEngine.parse(text,cfg);
      if(!dialog.open||!parsed.isConnected)return;
      const imported={...input,name:source?.name||'Pasted CSV',demo:false,alerts:{},reviews:new Map()};
      load(imported);dialog.close();toast(input.events.length+' sign-ins analyzed locally');
    }catch(e){error.textContent=e.message;}finally{parsed.disabled=false;}
  },'primary','focus');
  const format=make('p','dim','Column order ');
  format.append(make('code','','timestamp,account,ip,result,city'));
  const parts=[
    make('p','','Use anonymized records from one UTC date. Your browser reads the CSV locally. Up to '+cfg.limit+' rows and 1 MiB.'),
    format,make('p','dim','Use success or failure. The city column is optional. Without a recognized city, the location rule skips that sign-in.'),
    fields('Choose a CSV file','csvFile'),file,paste,error
  ];
  if(dataset.demo)parts.push(btn('Download example CSV',()=>{
    const rows=dataset.events.map(e=>[dataset.day+'T'+e.time+'Z',e.account,e.ip,e.result,e.city].join(','));
    download('login-lens-sample.csv',['timestamp,account,ip,result,city',...rows].join('\n')+'\n','text/csv;charset=utf-8');
  },'link','download'));
  if(dataset!==demo&&dataset.reviews.size)parts.push(make('p','dim','Importing a new file will clear your current reviews. Export first to keep them.'));
  openDialog('Import CSV',...parts,dialogFooter(btn('Cancel',()=>dialog.close()),parsed));
}
function reportText(list){
  const report=['LOGIN LENS   /   SIGN-IN INVESTIGATION',dataset.name+'   ·   '+dataset.day+'   ·   UTC',
    dataset.demo?'Fictional sign-ins and simulated locations':'Local CSV import',
    '',dataset.events.length+' sign-ins   /   '+$('failed').textContent+' failed   /   '+cases.length+' alerts',
    'Alerts included in this export  '+list.length,
    'Repeated failures  '+threshold+' in '+cfg.minutes+' minutes per account and IP',
    'Shared source  '+cfg.accounts+' accounts in '+cfg.minutes+' minutes at one IP',
    'Location change  At least '+cfg.km+' km in at most '+cfg.travel+' minutes between consecutive successes',
    'Priorities are prompts for review. The records alone cannot establish who signed in.'];
  for(const c of list){
    const r=review(c);
    report.push('', '─'.repeat(49),labelId(c)+'   /   '+titles[c.kind]+'   /   '+c.risk+' risk',summary(c).join(''),
      'Status   '+r.status,'Notes    '+(r.notes||'No notes recorded'),'','Time (UTC)  |  Account  |  IP  |  City  |  Result');
    for(const i of c.ids){
      const e=dataset.events[i];
      report.push([e.time,e.account,e.ip,e.city||'—',e.result].join('  |  ')+(i===c.trigger?'   ← triggered':''));
    }
  }
  return report.join('\n')+'\n';
}
function exportBox(){
  const modes=['All alerts ('+cases.length+')'];
  if(selected)modes.push('Selected alert ('+labelId(selected)+')');
  const mode=selector('scopeSelect',modes);
  const current=()=>reportText(mode.selectedIndex===0?cases:[selected]);
  const print=()=>{const s=current();dialog.close();$('print').textContent=s;window.print();};
  const save=()=>{
    download('login-lens-'+dataset.day+(mode.selectedIndex?'-'+labelId(selected):'')+'.txt',current(),'text/plain;charset=utf-8');
    dialog.close();toast('Report prepared for download');
  };
  openDialog('Export report',
    make('p','',prettyDay()+' · '+cases.filter(c=>review(c).status!=='Open').length+' of '+cases.length+' alerts reviewed or in progress.'),
    fields('Include','scopeSelect'),mode,
    make('p','dim','Includes rule settings, account names, IPs, evidence and your current notes. Check for private details before sharing.'),
    dialogFooter(btn('Print / PDF',print),btn('Download TXT',save,'primary','download')));
}
function load(next){
  dataset=next;threshold=data.threshold;selected=null;
  clearLog();clearFilters();refreshCases();chart();renderView('cases');
  $('queue').scrollTop=0;
}
$('resetData').onclick=()=>{
  if(dataset.reviews.size){
    openDialog('Restore original data?',make('p','','Your imported events and their reviews will be cleared from this tab. Export your report first if you want a copy.'),
      dialogFooter(btn('Cancel',()=>dialog.close()),btn('Restore data',()=>{dialog.close();load(demo);},'primary')));
  }else load(demo);
};
$('importBtn').onclick=importBox;
$('exportBtn').onclick=exportBox;
$('dismiss').onclick=()=>dialog.close();
$('filterBtn').onclick=()=>{
  $('filters').hidden=!$('filters').hidden;
  $('filterBtn').setAttribute('aria-expanded',!$('filters').hidden);
};
$('severity').onchange=$('state').onchange=()=>{$('queue').scrollTop=0;renderQueue();};
$('clearFilters').onclick=()=>{clearFilters();renderQueue();};
$('query').oninput=$('result').onchange=()=>{page=0;log();};
$('resetLog').onclick=()=>{clearLog();log();};
$('prev').onclick=()=>{page--;log();};$('next').onclick=()=>{page++;log();};
$('defaultRules').onclick=()=>setThreshold(data.threshold);
$('showCases').onclick=()=>renderView('cases');
document.querySelectorAll('[data-view]').forEach(button=>{
  button.onclick=()=>{
    if(button.dataset.view==='events'&&focusIds)clearLog();
    renderView(button.dataset.view);
  };
});
window.addEventListener('beforeprint',()=>{
  if(!$('print').textContent)$('print').textContent=reportText(cases);
});
window.addEventListener('afterprint',()=>{$('print').textContent='';});
load(demo);
})();
