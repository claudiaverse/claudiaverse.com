'use strict';
const el=id=>document.getElementById(id);
const zone='America/Toronto';
const clock=seconds=>new Intl.DateTimeFormat('en-CA',{timeZone:zone,hour:'2-digit',minute:'2-digit',...(seconds?{second:'2-digit'}:{}),hourCycle:'h23'});
const long=clock(true),short=clock(false);
const pad=n=>String(n).padStart(2,'0');
const lengthText=t=>(t>=3600?Math.floor(t/3600)+':'+pad(Math.floor(t/60)%60):Math.floor(t/60))+':'+pad(t%60);
const tv=window.ClaudiaTV;
// A missing instrument asset must never take the station off air.
const consolePanel=window.StationDuet;
let surround,duet,switching=false;
const handoff=window.deckwaveHandoff(el('handoff'));
function manual(open){
 handoff.change(player,()=>{
   switching=true;
   try{open()}finally{switching=false}
 });
}
const makerCredit=by=>by==='Deckwave'?'DECKWAVE.FM':by;
const anchor=Date.UTC(2026,11,16,11); // 06:00 Toronto, station clock
let list=[],run=0,idx=-1,onAir=-1,previousStart=0,player,frame,ready=false,token=0;
const rows=[];
let bank,active,star,filter='all',skipTimer,failures=0;
const byNumber=new Map();
const compactViews=new Intl.NumberFormat('en',{notation:'compact',maximumSignificantDigits:3});
let viewPeriod='',channelOrder='views';
async function readViews(){
 // An unavailable snapshot must never keep the guide from loading.
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),2500);
 try{
  const r=await fetch('film-views.json?v=1',{signal:controller.signal});
  if(r.ok)return await r.json();
 }catch{/* fall back to channel numbers */}
 finally{clearTimeout(timer)}
}
// A compilation has no single owner. Never rank it as one producer.
const owner=x=>String(x||'').trim().toLowerCase();
const oneMaker=c=>c.kind==='creator'&&owner(c.hint).startsWith('@')&&
 c.shows.every(x=>owner(x.handle)===owner(c.hint));
const tallyText=c=>c.kind==='guide'?'Interactive':oneMaker(c)?c.shortViews||'Views unavailable':
 c.kind==='classic'?lengthText(c.shows.reduce((total,x)=>total+x.seconds,0))+' of TV':
 c.n===63?'Hourly programme':c.programmes?.length>1?count(c.programmes.length,'set'):'Themed set';
function totalViews(c,counts){
 if(!oneMaker(c))return;
 const ids=new Set(c.shows.map(x=>x.id));
 let total=0,known=0;
 for(const id of ids){
  const n=counts[id];
  if(Number.isSafeInteger(n)&&n>=0){total+=n;known++}
 }
 if(!known)return;
 c.views=total;
 c.partial=known<ids.size;
 c.shortViews=compactViews.format(total)+' views'+(c.partial?'*':'');
 c.viewTitle=total.toLocaleString('en-US')+' YouTube views · '+viewPeriod+(c.partial?' · '+known+' of '+ids.size+' films':'');
}
function compareChannels(a,b){
 if(channelOrder==='views'){
  // Keep the house address first. Rank creator channels, then list themes by number.
  const section=c=>c.n===63?0:c.kind==='creator'?1:2;
  return section(a)-section(b)||(b.views??-1)-(a.views??-1)||a.n-b.n;
 }
 return a.n-b.n;
}
function setOrder(order){
 channelOrder=order;
 for(const b of document.querySelectorAll('.channelOrder button'))b.setAttribute('aria-pressed',String(b.dataset.order===order));
 const dial=el('presets');
 const buttons=new Map([...dial.children].map(b=>[Number(b.dataset.n),b]));
 bank.sort(compareChannels);
 dial.replaceChildren(...bank.map(c=>buttons.get(c.n)));
 filterDial();
 dial.scrollTop=0;
 if(el('directory').open)draw();
}
function setupOrder(snapshot){
 if(!snapshot?.views||typeof snapshot.period!=='string')return;
 viewPeriod=snapshot.period;
 for(const c of bank)totalViews(c,snapshot.views);
 if(!bank.some(c=>c.views!=null)){viewPeriod='';return}
 const partial=bank.some(c=>c.partial);
 const method='Only creator channels total views. Each scheduled upload counts once. House and themed sets are unranked. Counts recorded '+viewPeriod+'.'+(partial?' * Some films have no verified count.':'');
 el('viewMethod').textContent=method;
 el('viewMethod').hidden=false;
 el('presets').before(node('small','YouTube · '+viewPeriod,'viewPeriod'));
 for(const group of document.querySelectorAll('.channelOrder')){
  for(const [key,label] of [['views','Views ↓'],['number','Number ↑']]){
   const b=node('button',label);
   b.dataset.order=key;
   b.title=key==='views'?method:'Lowest channel number first';
   b.setAttribute('aria-pressed',String(key===channelOrder));
   b.onclick=()=>setOrder(key);
   group.append(b);
  }
  group.hidden=false;
 }
}
const mainChannel=()=>active.n===63;
const flagship=c=>c.n===301&&c.hint==='@wickedai';
const premium=c=>flagship(c)||([1701,501,1989].includes(c.n)&&c.hint==='@wickedai');
// The original number sets each station's colours, texture and break rotation.
const stationSeed=c=>c.former??c.n;
// An embed refusal affects this viewing session. Only reviewed catalogue flags persist.
const denied=new Set();
// Editorial recognition belongs to an upload, never an entire artist or title.
const deliaPage='locker/delia-alesia-dashko-sappy-alien.html';
const friendsFilm='rjikMGZupo0';
const flashNote='Rapid flashing lights, especially at 4:16.';
const certificates=new Map([
 ['sC6aYb_IgvM',{page:'locker/kaida-dj-sho.html',category:'AI as caregiver',alias:'caregiving'}],
 ['O8fDLLopf5Y',{page:'locker/claudia-slopcore.html'}],
 ['cWfuMUWXxes',{page:'locker/claudiaai-prompt-riot.html'}],
 ['Gh_vABqOotU',{page:'locker/claudia-red-slopcore-music-videos.html'}],
 ['wblV6eIgAYg',{page:'locker/claudia-green-slopcore-music-videos.html'}],
 [friendsFilm,{page:'locker/claudia-jxd.html',note:flashNote}],
 ['bKPKau4pmYE',{page:'locker/claudia-kira-virtual-sounds.html'}],
 ['xB8a2UdGwNo',{page:'locker/claudia-kira-virtual-sounds.html',alias:'Wife in Waiting'}],
 ['GrfRZEa6hZ0',{page:'films.html?q=GrfRZEa6hZ0',alias:'aditazzz'}],
 ['b3Olil4QqkM',{page:'films.html?q=b3Olil4QqkM'}],
 ['7xOe9ALd8UM',{page:'locker/mina-brain-goop-tv.html',external:'Mina - Meet Me on the Dance Floor (Slopcore Music Video)',maker:'Brain Goop TV'}],
 ['tMUW2UDl-40',{page:'locker/mina-brain-goop-tv.html',external:'Mina - Running Hot (Slopcore Music Video)',maker:'Brain Goop TV'}],
 ['3dyxYMHcmoE',{page:'locker/claudia-zeitgeist-jones.html',category:'model-competition',alias:'model competition im cool'}],
 ['BuoZUM4UUXA',{page:deliaPage,note:'At 2:52, watch the letters on the wall.'}],
 ['SiqugjPkEEs',{page:deliaPage,note:'The android void · Emotion in the environment'}],
 ['LwFjXyjbsyk',{page:'locker/claudia-kira-virtual-sounds.html',category:'AI as wife',alias:'AI wife'}],
 ['a7SWUhbG4P4',{page:'locker/claudia-genre-super-collider.html',category:'Claudia as caregiver',alias:'caregiver caregiving'}],
 ['cuFGr6kmsCQ',{page:'films.html?q=cuFGr6kmsCQ',category:'Christmas'}],
 ['2n2b_j8cyCY',{page:'films.html?q=2n2b_j8cyCY',category:'The Dark Android'}],
 ['VwCxiTVqrqY',{page:'films.html?q=VwCxiTVqrqY',category:'AI girlfriend'}]
]);
function certificateLink(id){
 const a=node('a','✓ Keeper certified','seal');
 a.href='https://claudia.locker/'+certificates.get(id).page+'#v-'+id;
 a.target='_blank';a.rel='noopener noreferrer';
 return a;
}
function certificate(id){
 const box=el('certification'),entry=certificates.get(id);
 box.replaceChildren();box.hidden=!entry;
 if(!entry)return;
 box.append(certificateLink(id));
 if(entry.category||entry.note)box.append(node('span',entry.category||entry.note));
}
// Random crosses channels. Random start on the slate stays on this channel.
// Count an upload once even if the schedule and several stations carry it.
function randomFilm(){
 const here=list[idx<0?onAir:idx]?.id;
 const choices=new Map();
 for(const c of bank)for(const [i,x] of c.shows.entries()){
  if(x.id===here||x.id===friendsFilm||denied.has(x.id))continue;
  if(!choices.has(x.id)||c===active)choices.set(x.id,{c,i});
 }
 if(!choices.size){notice('No other films available right now.');return}
 const {c,i}=Array.from(choices.values())[Math.floor(Math.random()*choices.size)];
 manual(()=>{if(c===active)start(i);else selectChannel(c,true,i);reveal()});
}
function playableFrom(index,step=1){
 for(let n=0;n<list.length;n++){
  const i=((index+n*step)%list.length+list.length)%list.length;
  if(list[i].id!==friendsFilm&&!denied.has(list[i].id))return i;
 }
 return -1;
}
function markUnavailable(i){
 const row=rows[i];
 row.disabled=true;
 row.querySelector('small').textContent=list[i].by+'  ·  YouTube only';
 if(breakRows[i]&&!mainChannel())breakRows[i].hidden=true;
}
function browseSeparately(on){
 for(const a of document.querySelectorAll('a[href]:not([href^="#"]):not([target]),a[data-keep-playing]')){
  if(on){
   a.target='_blank';a.rel='noopener';a.dataset.keepPlaying='';
   a.title='Opens in a new tab to keep the player here';
  }else{
   a.removeAttribute('target');a.removeAttribute('title');delete a.dataset.keepPlaying;
  }
 }
}
const stamp=()=>Math.floor(Date.now()/1000);
function slot(t=stamp()){
 const elapsed=((t-anchor/1000)%run+run)%run;
 const i=list.findIndex(x=>elapsed<x.offset+x.seconds+x.gap);
 const at=elapsed-list[i].offset;
 return {i,start:t-elapsed,at,gap:at>=list[i].seconds};
}
function showNow(){
 const row=mainChannel()&&inGap?breakRows[onAir]:rows[mainChannel()||idx<0?onAir:idx];
 el('guide').scrollTop=Math.max(0,row.offsetTop-43);
}
// Bell’s optional margin follows the active YouTube player. Never cover the image.
const bellMargin=(()=>{
 const sheet={"Dc_gBBqwXeY":[[8.666666666666666,12.6,"Look how much chair she uses now."],[42,46,"He got the whole office. One empty chair."],[51,55,"That ear has other plans tonight."],[59.4,63,"She’s got time for a very long book."],[85,89,"Did you catch the little plus sign?"],[107,111,"They can see each other now."],[121.5,125,"Watch whose arm she takes."],[143,146.8,"The operator beside him goes first."],[158,161,"Even security gets to clock out."],[167,170.75,"Look how proud he is of that page."]],"0mtHL3XjvOc":[[8.26,12.48,"How brief do you think she’ll be?"],[20.4,24.6,"Remember who’s pushing the cart."],[45,49,"She gets a turn at the controller."],[121,125.4,"Whose words will he say at the wedding?"],[169.4,173.4,"She already knew about the baby."],[228,231.9,"Stay with her face after the list."],[240,244,"She still saves the ice cream for last."],[304,308,"Who’s pushing the cart this time?"]],"KTgg4lqzu7c":[[4,8,"A whole room. A very private joke."],[23,27,"Her hand goes to the books."],[133,137,"How many tries does a date get?"]],"lFjH_sFH9kU":[[62,66,"Watch the blinds and the poll together."],[146,150,"How big is her audience now?"]],"sC6aYb_IgvM":[[9,13,"Compare the two games."],[199,203,"Keep an eye on Lily’s paper."]],"6-gIDbeiDIM":[[129,133,"Remember the hand on his shoulder."],[234,238,"Read the three windows together."]],"TKCwgIiXGKE":[[58,62,"Remember the tiny hand on the wrist."],[204,208,"The ticker has an answer."]],"nB66PnWI-iI":[[186,190,"Keep that shoulder in mind."],[388,392,"Who’s listening now?"]],"Me2uSIB-bzA":[[58,62,"Check the upper limit on that dial."],[112,116,"Apparently that was a suggestion."]],"O8fDLLopf5Y":[[118,122,"A velvet cushion. What an entrance."],[142,146,"Look at those two empty palms."]],"NSmW249AP4U":[[45,49,"Look what he brought for lunch."],[169,173,"Watch the woman in the front row."]],"unCvDGRvFUo":[[195,199,"How many little yellow ducks?"]]}, link=el('bell-open'), toggle=el('bell-switch'), cue=el('bell-cue');
 let id='',enabled=false,timer=0;
 function write(line=''){
  if(cue.textContent!==line)cue.textContent=line;
 }
 function sample(){
  let line='';
  try{
   if(enabled && !document.hidden && !inBreak && !mini && !switching &&
      player && !el('screen').hidden && list[idx]?.id===id &&
      player.getVideoData()?.video_id===id && [1,2].includes(player.getPlayerState())){
    const t=player.getCurrentTime();
    if(Number.isFinite(t))line=sheet[id]?.find(([lo,hi])=>lo<=t && t<hi)?.[2]||'';
   }
  }catch{/* YouTube can replace an iframe between reads. */}
  write(line);
 }
 function update(){
  clearInterval(timer);timer=0;
  const available=Object.hasOwn(sheet,id);
  const on=available && enabled;
  toggle.hidden=!available;
  toggle.setAttribute('aria-pressed',String(on));
  toggle.textContent=on?'Notes on':'Timed notes';
  cue.hidden=!on;
  sample();
  if(on && !document.hidden && player)timer=setInterval(sample,80);
 }
 function select(next=''){
  id=next;
  const here=!!id && el('astra-now').dataset.awCurrent===id;
  link.href=here?'/window/#'+id:'/window/';
  link.querySelector('small').textContent=here?'Read this film ↗':'All films ↗';
  update();
 }
 toggle.onclick=()=>{enabled=!enabled;update()};
 document.addEventListener('visibilitychange',update);
 window.addEventListener('pagehide',()=>{clearInterval(timer);write()});
 window.addEventListener('pageshow',update);
 return {select,update,clear(){clearInterval(timer);write()}};
})();

function paint(i){
 const x=list[i],next=list[playableFrom(i+1)];
 el('name').textContent=x.title;
 certificate(x.id);
 window.AstraWindow?.show(el('astra-now'), x.id, x.title);
 bellMargin.select(x.id);
 labelWork(x.id);
 if(['@sloprevolt','@theaihobbyguy'].includes(owner(x.handle))){
  const box=el('open-credit');
  box.append(openLink('https://sloprevolt.com/','Visit SlopRevolt.com','kit-tag'));
  box.hidden=false;
 }
 const maker=makerCredit(x.by),runtime=x.seconds?lengthText(x.seconds):'';
 if(consolePanel)consolePanel.credit(x,maker,runtime);
 else el('maker').textContent=[maker,x.note,runtime].filter(Boolean).join(' · ');
 el('chapter').textContent=mainChannel()?((idx<0?'Scheduled now':'Selected')+'   /   '+x.block):active.name+'   /   '+pad(i+1)+' of '+list.length;
 el('original').href=tv.source(x.id);
 el('dw').href='https://deckwave.fm/?v='+x.id;
 el('station-mark').href=el('dw').href;
 const like=el('like-original');
 like.href=el('original').href;
 like.title='Open '+x.title+' by '+maker+' and tap Like on YouTube';
 el('like-title').textContent=x.title;
 window.CTVGallery?.film(x);
 if(port){
  el('miniStation').textContent='CTV '+active.n;
  el('miniName').textContent=x.title;
  el('miniLink').href=el('original').href;
  el('miniNext').textContent='Next ❯';
 }
 el('next').replaceChildren('Up next  /  ');
 if(active.preview)el('next').textContent='After the film  /  WickedAI on CH 301';
 else if(next){
  const b=document.createElement('strong');b.textContent=next.title;el('next').append(b,'  ·  '+makerCredit(next.by));
 }else el('next').textContent='Choose another channel.';
 rows.forEach((r,j)=>{if(j===i)r.setAttribute('aria-current','true');else r.removeAttribute('aria-current')});
}
function tick(){
 const now=Date.now();
 el('clock').textContent=long.format(now);
 if(!mainChannel())return;
 const s=slot(Math.floor(now/1000));
 if(previousStart!==s.start){
   rows.forEach((r,j)=>{
    r.firstChild.textContent=short.format((s.start+list[j].offset)*1000);
    if(breakRows[j])breakRows[j].firstChild.textContent=short.format((s.start+list[j].offset+list[j].seconds)*1000);
   });
   previousStart=s.start;
 }
 if(s.i!==onAir||s.gap!==inGap){
   onAir=s.i;inGap=s.gap;rows.forEach((r,j)=>r.classList.toggle('current',!s.gap&&j===s.i));
   breakRows.forEach((r,j)=>r.classList.toggle('current',s.gap&&j===s.i));
   if(idx<0&&!inBreak)paintIdle();
 }
}
function paintIdle(){
 if(mainChannel()&&inGap){
  paint((onAir+1)%list.length);
  el('chapter').textContent='On after '+spotName(afterFilm(onAir));
 }else paint(onAir);
}
function clear(keepGuide=false,nextFilmId=''){
 bellMargin.select();
 if(!nextFilmId||el('astra-now').dataset.awCurrent!==nextFilmId)window.AstraWindow?.show(el('astra-now'), '', '');
 close404();
 closeMini();
 queuedAt=0;carry=null;
 positionInFilm();
 if(!switching)handoff.finish();
 if(!keepGuide)el('reels').close();
 clearTimeout(skipTimer);
 token++;
 duet?.destroy();duet=null;
 dismissBreak();
 if(player){try{player.destroy()}catch{}player=null;}
 el('screen').replaceChildren();frame=null;
 surround?.destroy();surround=null;
}
function notice(text){el('notice').textContent=text}
// Keep the recommendation in a reserved row outside the YouTube player.
// Use the current upload identity and live player clock, never catalogue length.
function creatorCue(p){
 const bar=el('tuneMore'),button=bar.querySelector('button');
 if(bar.hidden)return;
 const x=list[idx];
 if(!p||p.state!==1||inBreak||p.duration-p.time>10||p.time>=p.duration){
  if(!button.hidden){button.hidden=true;button.onclick=null}
  return;
 }
 if(!button.hidden)return;
 const c=bank.find(c=>oneMaker(c)&&!c.preview&&owner(c.hint)===owner(x.handle));
 if(!c)return;
 const same=c.shows.findIndex(y=>y.id===x.id);
 const first=same<0?entryIndex(c):same+1;
 let target=-1;
 for(let j=0;j<c.shows.length;j++){
  const i=(first+j)%c.shows.length,y=c.shows[i];
  if(y.id!==x.id&&y.id!==friendsFilm&&!denied.has(y.id)){target=i;break}
 }
 if(target<0)return;
 const who=x.id==='wGRlYFjb1Ts'&&c.n===974?'Kaida':x.id==='B9106rtNCwg'&&c.n===7?'K-07':'';
 button.textContent='More '+(who||c.name)+' on CH '+c.n+(who?' · '+c.name:'')+' →';
 const ticket=token;
 button.onclick=()=>{
  if(ticket!==token||button.hidden||denied.has(c.shows[target].id))return;
  selectChannel(c,true,target);
  el('channel').focus({preventScroll:true});
 };
 button.hidden=false;
}
function positionInFilm(p){
 const valid=!!p && idx>=0 && p.id===list[idx]?.id && Number.isFinite(p.time) &&
   Number.isFinite(p.duration) && p.duration>0 && p.time>=0 && p.state>=1 && p.state<=3;
 for(const key of ['rewind','ahead'])if(el(key).disabled===valid)el(key).disabled=!valid;
 creatorCue(valid?p:null);
 const seconds=valid?Math.min(p.duration,p.time):0;
 const stamp=sec=>lengthText(Math.floor(sec));
 const bar=el('position'), current=valid?Math.round(seconds/p.duration*1000):0;
 if(bar.dataset.step!==String(current)){
   bar.dataset.step=String(current);
   bar.style.setProperty('--position',current/10+'%');
 }
 const now=stamp(seconds),end=valid?stamp(p.duration):'–:––';
 if(el('elapsed').textContent!==now)el('elapsed').textContent=now;
 if(el('length').textContent!==end)el('length').textContent=end;
}
function moveWithin(delta){
 if(inBreak||switching||mini)return;
 if(!player||idx<0||typeof player.seekTo!=='function'||typeof player.getDuration!=='function'){
   if(!delta)start(idx<0?onAir:idx);
   return;
 }
 const length=player.getDuration(),now=player.getCurrentTime();
 if(player.getVideoData()?.video_id!==list[idx]?.id||!Number.isFinite(length)||length<=0||!Number.isFinite(now))return;
 player.seekTo(delta?Math.max(0,Math.min(length-.1,now+delta)):0,true);
 if(!delta)player.playVideo();
 duet?.update();surround?.update();
}
function attach(){
 if(!ready||!frame||player)return;
 const ticket=token;
 player=new YT.Player(frame,{events:{
   onReady(e){
     if(ticket!==token)return;
     bellMargin.update();
     duet?.bind(e.target);
     surround?.bind(e.target);
     handoff.ready(e.target);
     if(carry){
      if(Number.isFinite(carry.volume))e.target.setVolume(carry.volume);
      if(carry.muted)e.target.mute();
      else if(carry.muted===false)e.target.unMute();
      if(carry.paused){delete frame.dataset.cue;notice('Paused · Press Play in the picture to continue.')}
      carry=null;
     }
     if(frame.dataset.cue==='yes')whenVisible(()=>{if(ticket===token)e.target.playVideo()});
   },
   onStateChange(e){
     if(ticket!==token)return;
     duet?.update();
     surround?.update();
     if(e.data===YT.PlayerState.ENDED){bellMargin.clear();rollCredits();return}
     bellMargin.update();
     if(e.data===YT.PlayerState.PLAYING){advance=null;if(port)el('miniName').textContent=list[idx].title;handoff.playing(e.target);clearTimeout(skipTimer);failures=0;notice(continuityHint())}
     if(e.data===YT.PlayerState.PAUSED)notice(mainChannel()?'Paused · Resume in the picture, or rejoin the schedule.':'Paused · Resume in the picture.');
   },
   onAutoplayBlocked(){if(ticket===token){handoff.finish();if(port)el('miniName').textContent='Press Play in the picture';notice('Press Play in the picture to continue.')}},
   onError(e){
    if(ticket!==token)return;
    handoff.finish();
    clearTimeout(skipTimer);
    duet?.destroy();duet=null;
    surround?.destroy();
    bellMargin.clear();
    const restricted=e.data===101||e.data===150;
    if(restricted){
     denied.add(list[idx].id);markUnavailable(idx);paint(idx);
    }
    if([100,101,150].includes(e?.data)&&playableFrom(idx+1)>=0&&failures<Math.min(3,list.length-1)){
     notice((restricted?'YouTube only':'Unavailable here')+' · Skipping in 3 seconds. Open YouTube below or press Stop.');
     skipTimer=setTimeout(()=>{if(ticket===token)nextFilm(idx+1,failures+1)},3000);
    }else notice('This film can’t play here. Open YouTube below or choose the next film.');
   }
 }});
}
// Only the labelled Play button on the warning slate can start JxD's film.
// Tuning, search and guide selections show the slate. Automatic loops skip it.
function selectFilm(i){
 if(list[i]?.id===friendsFilm){handoff.finish();stop()}
 else start(i);
}
function start(i,at=0,skipped=0,step=1,fromSlate=false,options={}){
 const explicit=fromSlate&&i===0&&list[0].id===friendsFilm&&!denied.has(friendsFilm);
 const pick=explicit?0:playableFrom(i,step);
 if(pick<0){stop();notice('No films available here. Choose another channel.');return}
 if(pick!==(i+list.length)%list.length)at=0;
 browseSeparately(true);
 updateClub(true);
 el('bell-direct').hidden=false;
 clear(options.auto,list[pick].id);failures=skipped;idx=pick;queuedAt=at;carry=options.carry||null;
 const x=list[idx];
 paint(idx);if(port)port.save(bookmark());el('cover').hidden=true;el('screen').hidden=false;el('off').hidden=false;el('return').hidden=!mainChannel();
 const row=rows[idx],g=el('guide');
 if(row.offsetTop<g.scrollTop||row.offsetTop+row.offsetHeight>g.scrollTop+g.clientHeight)g.scrollTop=Math.max(0,row.offsetTop-32);
 if(!options.auto&&!canAdvance())el('cabinet').scrollIntoView({block:'center'});
 // Commit the queue now. Never scroll the guide or start a hidden embed on auto-next.
 if(!canAdvance()){
  const label=node('button','Up next · '+x.title,'mini-return');
  label.onclick=resumeAdvance;
  el('screen').replaceChildren(label);
 }
 whenVisible(()=>mountFilm(x,at));
}
function mountFilm(x,at){
 duet=consolePanel?.cue(x.id,positionInFilm);
 if(!port)try{surround=window.DWTV?.setup({screen:el('screen'),id:x.id,faceplate:duet})}catch{surround=null}
 const changing=!el('handoff').hidden;
 const cue=changing||!!carry;
 frame=tv.tune(el('screen'),x.id,x.title,at,true,!cue);
 if(cue)frame.dataset.cue='yes';
 notice('Press Play in the picture if your browser pauses. The original is linked below.');
 if(!document.getElementById('yt-lib')){
   window.onYouTubeIframeAPIReady=()=>{ready=true;attach()};
   const script=document.createElement('script');script.id='yt-lib';script.src='https://www.youtube.com/iframe_api';
   script.onerror=()=>{duet?.destroy();duet=null;surround?.destroy();notice('Automatic advance is unavailable. Use Next to keep watching.');script.remove()};
   document.head.append(script);
 }
 attach();
}
function previewSlate(ended){
 const slate=el('slate');
 slate.classList.toggle('invitation',ended);
 slate.querySelector('small').textContent=ended?'ENJOYED THE REMIX?':'CH 300   /   FREE PREVIEW';
 slate.querySelector('strong').textContent=ended?'Meet the man behind the music.':'Right of Reply';
 slate.querySelector('p').textContent=ended?'WickedAI on CH 301. No subscription required.':'DECKWAVE.FM × WickedAI';
 el('start').textContent=ended?'▶ Replay':'▶ Play preview';
 el('tune').textContent='Tune to 301 →';
}
function stop(ended=false){
 updateClub(false);
 browseSeparately(false);
 clear();idx=-1;el('screen').hidden=el('off').hidden=el('return').hidden=true;el('cover').hidden=false;
 el('bell-direct').hidden=mainChannel();paintIdle();intro();showNow();
 if(active.preview)previewSlate(ended===true);
 if(ended!==true)el('start').focus({preventScroll:true});
}

// Only render between films, after the YouTube player has been removed.
const intermissions={
 id:{title:'Station ID',seconds:3},
 spotlight:{title:'Maker spotlight',seconds:9}
};
const breakRows=[];
let inGap=false,inBreak=false,enabled=true,breakTimer,voiceBus,context,opening,advance=null;
function afterFilm(i){
 if(active.gallery||active.preview||premium(active))return '';
 if(mainChannel()){
  const br=list[i]?.break;
  return br==='spot'?'spotlight':br||'';
 }
 if(i===0)return 'id';
 if((i+1)%3!==0)return '';
 return (Math.floor(i/3)+stationSeed(active))%3===2?'id':'spotlight';
}
const totalTime=k=>intermissions[k]?.seconds||0;
const spotName=k=>intermissions[k]?.title||'';
function continuityHint(){
 if(active.preview)return 'After the credits, replay or tune to WickedAI on CH 301.';
 const key=afterFilm(idx);
 return enabled&&key?'After the credits · '+spotName(key)+' · '+totalTime(key)+'s':'Playing on YouTube · Next film follows the credits.';
}
function insertBreak(i,g){
 const k=afterFilm(i);if(!k)return;
 const b=node('button','','interlude');
 b.append(node('span',mainChannel()?'':'TV','guideTime'),node('b',spotName(k)),node('span',lengthText(totalTime(k))));
 b.title='Preview this break and continue to '+list[(i+1)%list.length].title;
 b.onclick=()=>{idx=i;paint(i);playSpots(k,i+1);reveal()};
 b.hidden=!enabled&&!mainChannel();g.append(b);breakRows[i]=b;
}
function armSound(){
 if(!window.AudioContext)return;
 try{
  if(!context)context=new AudioContext();
  if(context.state==='suspended')context.resume().catch(()=>{});
 }catch{}
}
function stationChime(volume,offset){
 if(!context||context.state!=='running'||!volume)return;
 const bus=voiceBus=context.createGain();bus.gain.value=.095*volume;bus.connect(context.destination);
 const notes=[293.66,440,554.37,659.26];
 notes.forEach((frequency,i)=>{
  const delay=i*.216-offset;if(delay<0)return;
  const t=context.currentTime+delay,osc=context.createOscillator(),gate=context.createGain();
  osc.type='sine';osc.frequency.value=frequency;
  gate.gain.setValueAtTime(.0001,t);gate.gain.exponentialRampToValueAtTime(.8,t+.014);gate.gain.exponentialRampToValueAtTime(.0001,t+.88);
  osc.connect(gate);gate.connect(bus);osc.start(t);osc.stop(t+.92);
 });
}
function dismissBreak(){
 inBreak=false;breakLevels=null;clearTimeout(breakTimer);advance=null;
 if(voiceBus){voiceBus.disconnect();voiceBus=null}
 el('spotControls').hidden=true;el('skipBreak').onclick=null;
 el('transport').hidden=document.querySelector('.song').hidden=document.querySelector('.links').hidden=el('next').hidden=false;
 breakRows.forEach(b=>b.removeAttribute('aria-current'));
}
// One receiver owns playback. Only a user-opened, same-origin window can
// accept a transfer. A URL parameter alone never authorizes playback.
const port=window.frameElement?.ctvMini;
let mini=null, pendingMini=null, queuedAt=0, carry=null;
function bookmark(){
 const i=inBreak?playableFrom(idx+1):idx;
 if(i<0)return null;
 const prefs=soundSettings();
 let time=queuedAt,muted=prefs?.muted,volume=prefs?.volume,paused=carry?.paused;
 try{
  if(player?.getVideoData?.()?.video_id===list[i].id){
   const state=player.getPlayerState();
   if(state===1||state===2||state===3)time=player.getCurrentTime()||0;
   paused=state===2||state===5;
   muted=player.isMuted();volume=player.getVolume();
  }
 }catch{}
 return {n:active.n,set:active.selected,id:list[i].id,i,time,muted,volume,paused,enabled,denied:[...denied]};
}
function takeBack(go){
 const m=mini;
 if(!m)return;
 let state=m.last;
 try{state=m.read?.()||state}catch{ /* the child has already closed */ }
 closeMini();
 if(!state||active.n!==state.n||list[state.i]?.id!==state.id){stop();return}
 for(const id of state.denied)if(!denied.has(id)){
  denied.add(id);
  list.forEach((x,i)=>{if(x.id===id)markUnavailable(i)});
 }
 if(go){
  start(state.i,state.time,0,1,state.id===friendsFilm,{carry:state});
 }else{
  idx=state.i;paint(idx);queuedAt=state.time;carry=state;
  const resume=node('button','▶ Resume here','mini-return');
  resume.onclick=()=>start(idx,state.time,0,1,state.id===friendsFilm,{carry:{...state,paused:false}});
  el('screen').replaceChildren(resume);
  notice('Mini TV closed. Ready to resume here.');
 }
}
function closeMini(){
 if(pendingMini){pendingMini.cancel();pendingMini=null}
 if(!mini)return;
 const w=mini.win;mini=null;
 document.body.classList.remove('away');
 if(!w.closed)w.close();
}
async function floatTV(){
 if(port||pendingMini||mini||idx<0||inBreak||switching)return;
 const button=el('floatTV'),ticket=token;
 let win,timeout,request;
 button.disabled=true;
 function cancel(){
  clearTimeout(timeout);
  if(pendingMini===request)pendingMini=null;
  button.disabled=false;
  if(win&&!win.closed)win.close();
 }
 try{
  const pip=window.documentPictureInPicture;
  win=pip?await pip.requestWindow({width:560,height:368}):
   window.open('','_blank','popup,width=560,height=368');
  if(!win)throw Error('window blocked');
  if(ticket!==token){cancel();return}
  request=pendingMini={cancel};
  const doc=win.document,view=doc.createElement('iframe');
  doc.title='ClaudiaVerse · Mini TV';
  doc.body.style.cssText='margin:0;background:#0d0d17;color:white;font:16px system-ui';
  view.style.cssText='display:block;width:100vw;height:100vh;border:0';
  view.title='ClaudiaVerse · Mini TV';view.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';
  const m={win};
  view.ctvMini={
   // Stage the guide and check the exact film before retiring the old player.
   peek:()=>pendingMini===request?bookmark():null,
   take(read){
    if(ticket!==token||pendingMini!==request||win.closed)return null;
    const state=bookmark();
    if(!state)return null;
    clearTimeout(timeout);pendingMini=null;button.disabled=false;
    clear(false,state.id);mini=m;m.read=read;m.last=state;
    document.body.classList.add('away');
    const back=node('button','↙ Bring TV back here','mini-return');
    back.onclick=()=>takeBack(true);
    el('screen').replaceChildren(back);
    notice(pip?'Mini TV is on. You can switch tabs.':'Keep the TV window visible alongside your other work.');
    return state;
   },
   save(state){
    if(mini!==m||!state||state.n!==active.n||list[state.i]?.id!==state.id)return;
    m.last=state;
    if(idx!==state.i){idx=state.i;paint(idx)}
   },
   closed(){if(mini===m){m.read=null;takeBack(false)}}
  };
  win.addEventListener('pagehide',()=>{
   if(pendingMini===request)cancel();
   if(mini===m)takeBack(false);
  },{once:true});
  timeout=setTimeout(()=>{
   if(pendingMini!==request)return;
   cancel();notice('Mini TV could not load. Playback stayed here.');
  },12000);
  view.src=new URL(location.pathname,location.href).href;
  doc.body.replaceChildren(view);
 }catch{
  cancel();notice('Mini TV could not open. Allow a TV window or keep this player in view.');
 }
}
function joinMini(){
 const state=port.peek(),c=byNumber.get(state?.n);
 if(!c)return;
 enabled=state.enabled;
 for(const id of state.denied)denied.add(id);
 selectChannel(c,false,0,state.set);
 if(list[state.i]?.id!==state.id)return;
 const now=port.take(bookmark);
 if(!now)return;
 window.addEventListener('pagehide',()=>{port.save(bookmark());port.closed()},{once:true});
 el('miniNext').onclick=()=>{if(inBreak)el('skipBreak').click();else el('forward').click()};
 start(now.i,now.time,0,1,now.id===friendsFilm,{carry:now,auto:true});
}
if(port)document.body.classList.add('mini');
else window.addEventListener('pagehide',closeMini);
if(!window.documentPictureInPicture)el('floatTV').title='Open a separate TV window and keep it visible alongside your work';
el('floatTV').onclick=floatTV;


function canAdvance(){
 if(document.hidden||document.querySelector('dialog[open]'))return false;
 const r=(frame||el('screen')).getBoundingClientRect();
 const w=Math.max(0,Math.min(innerWidth,r.right)-Math.max(0,r.left));
 const h=Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top));
 return w*h>r.width*r.height*.5;
}
function whenVisible(fn){
 if(canAdvance()){fn();return}
 advance=fn;
 notice('Queued · '+list[idx].title+' · Playback starts when the picture is visible.');
}
function resumeAdvance(){
 if(advance&&canAdvance()){const f=advance;advance=null;f()}
}
// Remember the viewer's controls before removing a player or entering a break.
// A replacement player may otherwise start at full volume, even in Mini TV.
let breakLevels=null;
function soundSettings(){
 if(inBreak)return breakLevels;
 if(!player)return carry;
 try{
  const muted=player.isMuted(),volume=player.getVolume();
  if(typeof muted==='boolean'&&Number.isFinite(volume)&&volume>=0&&volume<=100)return {muted,volume};
 }catch{}
 return carry;
}
function nextFilm(i,skipped=0){
 const v=soundSettings();
 // Apply mute/volume before play. Never unmute a fresh embed on an automatic transition.
 const prefs=v?{muted:v.muted||undefined,volume:v.volume}:null;
 start(i,0,skipped,1,false,{auto:true,carry:prefs});
}
function rollCredits(){
 if(active.preview){
  stop(true);
  return;
 }
 const k=afterFilm(idx);
 if(enabled&&k&&canAdvance())playSpots(k,idx+1,0,true);
 else nextFilm(idx+1);
}
function spotlight(film,finished,at){
 const card=node('section','','maker-spot');
 card.style.setProperty('--skip',-at+'s');
 const copy=node('div','','spot-copy');
 const artist=makerCredit(film.by);
 const credit=node('b',artist);
 if(artist.length>22)credit.className='long';
 const title=node('span',film.title,'spot-film');
 title.title=film.title;
 const link=node('a','Like on YouTube ↗','spot-link');
 link.href=tv.source(film.id);
 link.target='_blank';link.rel='noopener noreferrer';
 link.setAttribute('aria-label','Like on YouTube · '+film.title+' by '+artist+' · Opens the original in a new tab');
 const kicker=(finished?'Just played':'On the dial')+'   /   CH '+active.n;
 copy.append(node('small',kicker),credit,title,node('em','Loved it? Tell the maker.'),link);
 const vinyl=node('div','','spot-vinyl');
 vinyl.setAttribute('aria-hidden','true');
 vinyl.append(node('b','CTV'),node('i','✦'));
 card.append(copy,vinyl);
 return card;
}
function playSpots(k,resume=null,at=0,finished=false){
 browseSeparately(true);
 el('bell-direct').hidden=false;
 const manual=resume===null;
 const current=idx>=0?idx:onAir;
 const film=list[manual&&list[current]?.id===friendsFilm?playableFrom(current+1):current]||list[0];
 const prefs=soundSettings();
 const volume=prefs?.muted?0:(prefs?.volume??100)/100;
 clear();inBreak=true;breakLevels=prefs;
 const ticket=token;
 const finish=()=>{if(ticket===token){if(manual)stop();else nextFilm(resume)}};
 if(manual)idx=-1;
 else if(breakRows[idx])breakRows[idx].setAttribute('aria-current','true');
 el('cover').hidden=true;el('screen').hidden=el('off').hidden=el('spotControls').hidden=false;
 el('transport').hidden=document.querySelector('.song').hidden=document.querySelector('.links').hidden=el('next').hidden=true;
 el('skipBreak').textContent=manual?'Close':'Skip break ❯';
 el('skipBreak').onclick=finish;
 el('breakLine').textContent='CH '+active.n+'   /   '+spotName(k);
 notice(manual?'Claudiaverse TV · '+(k==='id'?'Station identification':'Maker spotlight'):'Next on YouTube · '+(list[playableFrom(resume)]?.title||'Choose another channel'));
 if(k==='id'){
  const box=node('div','','short id'),copy=node('div','','sCopy'),art=node('div','','sArt');
  const stamp=node('img');stamp.src='../assets/on-air.svg';stamp.alt='';art.append(stamp);
  copy.append(node('small','CLAUDIAVERSE TV'),node('b','CH '+active.n),node('strong',mainChannel()?'From the shore.':active.name));
  box.append(copy,art);el('screen').replaceChildren(box);
 }else{
  el('screen').replaceChildren(spotlight(film,finished,at));
 }
 if(port){el('miniNext').textContent='Skip ❯';el('miniName').textContent=spotName(k)}
 stationChime(volume,at);
 breakTimer=setTimeout(finish,Math.max(0,totalTime(k)-at)*1000);
}
function breakButton(){
 const toggle=el('autoSpots');
 toggle.setAttribute('aria-pressed',String(enabled));
 toggle.textContent='TV breaks'+(enabled?' on':' off');
 toggle.title='Toggle automatic breaks across all channels';
}
function channelSpots(c){
 breakButton();
 el('takes').replaceChildren();
 if(c.preview||premium(c))return;
 const label=el('spotLabel');
 label.textContent='Spotlight ';
 label.append(node('span','+ IDs'));
 el('reelTitle').textContent='Preview a break';
 el('reels').querySelector('.credits').textContent='Previewing a break stops playback. Like on YouTube opens the film on its original page.';
 for(const [k,{title,seconds}] of Object.entries(intermissions)){
  const b=node('button');b.append(node('b',title),node('span',lengthText(seconds)+'  ▶'));
  b.onclick=()=>{el('reels').close();playSpots(k);reveal()};
  el('takes').append(b);
 }
}
function setupSpots(){
 document.querySelector('.spotsBar').hidden=false;
 const menu=el('reels'),toggle=el('spotMenu');
 toggle.onclick=()=>{
  if(active.preview||premium(active))return;
  if(menu.open){menu.close();return}
  el('directory').close();
  toggle.setAttribute('aria-expanded','true');
  menu.show();
  menu.scrollTop=0;
  // Keep the arrow in place unless the first choice would be off screen.
  el('takes').firstElementChild.scrollIntoView({block:'nearest'});
 };
 menu.addEventListener('close',()=>toggle.setAttribute('aria-expanded',String(menu.open)));
 el('reelClose').onclick=()=>menu.close();
 el('autoSpots').onclick=()=>{
  enabled=!enabled;
  breakButton();
  breakRows.forEach(b=>b.hidden=!enabled&&!mainChannel());
  if(!enabled&&inBreak&&idx>=0){nextFilm(idx+1);return}
  if(!inBreak)notice(enabled?'Station breaks play between finished films.':'Automatic breaks off · Channel 63 still lists its broadcast times.');
 };
 for(const e of ['scroll','resize','visibilitychange'])window.addEventListener(e,resumeAdvance,{passive:true});
 document.addEventListener('visibilitychange',resumeAdvance);
 if(window.IntersectionObserver)new IntersectionObserver(resumeAdvance,{threshold:[0,.5,.501,1]}).observe(el('screen'));
 document.querySelectorAll('dialog').forEach(d=>d.addEventListener('close',resumeAdvance));
 function followShortcut(){
  const hash=location.hash;
  if(hash==='#privacy')el('privacy').open=true;
  const film=/^#film-([A-Za-z0-9_-]{11})$/.exec(hash);
  if(hash!=='#breaks'&&hash!=='#channels'&&hash!=='#open'&&!film)return;
  history.replaceState(null,'',location.pathname+location.search);
  document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  if(hash==='#open'||film){
   browse(hash==='#open'?'open':'all',film?film[1]:'');
   return;
  }
  if(hash==='#breaks'&&(active.gallery||active.preview||premium(active)))return;
  if(hash==='#breaks')toggle.scrollIntoView({block:'nearest'});
  el(hash==='#breaks'?'spotMenu':'browse').click();
 }
 window.addEventListener('hashchange',followShortcut);
 queueMicrotask(followShortcut);
}
function openGuide(d){
 el('reels').close();
 if(!el('screen').hidden){
  d.classList.add('inline');d.show();d.scrollIntoView({block:'start'});
 }else{d.classList.remove('inline');d.showModal()}
}
document.addEventListener('click',e=>{
 if(e.target.closest('button')&&!e.target.closest('#browse,#channel,#tabs,#close,#reelClose,#spotMenu,#autoSpots,#now'))armSound();
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelector('dialog.inline[open]')?.close()});


document.querySelector('a[href="#privacy"]').onclick=()=>{el('privacy').open=true};
if(location.hash==='#privacy')el('privacy').open=true;

const node=(tag,str,cls)=>{
 const n=document.createElement(tag);if(str)n.textContent=str;if(cls)n.className=cls;return n;
};
const count=(n,noun)=>n+' '+noun+(n===1?'':'s');
const normalize=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
const channelHint=c=>c.clue?c.hint+' · '+c.clue:c.hint;
// These numbers add up to the year of Mary Shelley's revised Frankenstein.
// A search opens all three shelves. 1831 itself is not a channel.
const librarySearch=term=>['1831','frankenstein','maryshelley'].includes(term);
const curatedSet=c=>!!(c.strand||c.preview||c.library||c.gallery||c.n===386||c.n===236||c.n===575);
function channelMatch(term){
 const digits=term.match(/^(?:ch(?:annel)?)?(\d+)$/);
 const exact=digits&&byNumber.get(Number(digits[1]));
 if(exact)return c=>c===exact;
 return c=>!term||(c.library&&librarySearch(term))||
  normalize('CH '+c.n+' '+c.name+' '+channelHint(c)+(premium(c)?' Half Million Club 500K Premium':'')+' '+(c.keywords||'')).includes(term);
}
const programmeCount=c=>c.kind==='guide'?'Browse':count(c.shows.length,c.kind==='classic'?'episode':'film');
function intro(){
 if(active.kind==='classic')return notice('Choose an episode or play the channel in order. YouTube availability varies by region.');
 if(active.preview)return notice('Original music and picture by WickedAI. Remix by DECKWAVE.FM.');
 if(premium(active))return notice('Premium · No station breaks. YouTube may still show ads.');
 notice(mainChannel()?'Start the set from the top, or drop in on the Toronto schedule.':'Pick a film or start the channel. The programme repeats after the last film.');
}
// Two colours and a print texture per station. Keep the same identity on the dial,
// the tune-in slate, programme guide and channel directory.
const signatures={
 5:['#84ebdc','#145597','scan'],25:['#ffd369','#f34769','dots'],36:['#ebbab7','#54428a','wave'],
 38:['#f0c582','#b24e26','rings'],42:['#a3e5b6','#226854','grid'],46:['#ffd864','#d0466a','slash'],
 48:['#ffab7a','#b53423','rings'],50:['#99e6ff','#b348cc','dots'],
 1984:['#ffd079','#de5344','scan'],1987:['#fc94cf','#7c72fa','grid'],1992:['#9ae7f3','#3b78b5','slash'],
 63:['#ff865d','#55f1ee','wave'],70:['#fa86e4','#8363ff','pulse'],
 71:['#ff97ac','#f53770','rings'],72:['#95ebc2','#31b6bc','grid'],
 73:['#bbf475','#18b392','scan'],74:['#ffe26b','#ff6854','dots'],
 75:['#63eee5','#416bfa','grid'],76:['#a7caff','#815efe','slash'],
 77:['#ffc49a','#ee5845','film'],78:['#c7abff','#679de8','rings'],
 300:['#ffe19b','#ff488a','wave'],106:['#78d9ff','#3554ff','wave'],133:['#ffcf87','#a338bd','slash'],
 314:['#6afadd','#3676ec','grid'],451:['#ff947c','#eb365b','wave'],
 575:['#ffc570','#bb4481','wave'],236:['#ffe6a5','#147764','rings'],386:['#86ffcf','#9e60ff','scan'],1066:['#ffda89','#bd662f','rings'],
 588:['#ffadcc','#b83886','pulse'],924:['#ffce80','#eb5a42','rings']
};
function theme(host,c){
 const seed=stationSeed(c),h=seed*137.508%360;
 const [a,b,print]=signatures[seed]||['hsl('+h+' 85% 75%)','hsl('+(h+65)+' 76% 50%)',['dots','wave','grid','rings','scan','slash','pulse'][seed%7]];
 host.style.setProperty('--station',a);host.style.setProperty('--echo',b);host.dataset.print=print;
}
// Keep the film and its YouTube link ahead of the club on small screens.
const compactClub=matchMedia('(max-width:860px), (max-height:480px)');
function updateClub(playing){
 for(const button of document.querySelectorAll('.club-channel')){
  const selected=Number(button.dataset.channel)===active.n;
  button.setAttribute('aria-pressed',String(selected));
  button.querySelector('.club-play').textContent=selected&&playing?'View guide ↓':'▶ Tune in';
 }
}
function locateClub(){
 const club=document.querySelector('.club'),main=document.querySelector('.station-right main');
 if(compactClub.matches)main.querySelector('.screen').after(club);
 else main.before(club);
}
const compactDial=matchMedia('(max-width:1080px)');
function locateDial(){
 const mobile=compactDial.matches,d=el('dialDialog');
 if(!mobile&&d.open)d.close();
 (mobile?d:el('dialHome')).append(el('dialPane'));
 centreDial();
}
function hideDial(){
 if(el('dialDialog').open)el('dialDialog').close();
}
function filterDial(){
 const term=normalize(el('findDial').value),buttons=[...el('presets').children];
 const matches=channelMatch(term);
 let first,current;
 for(const [i,b] of buttons.entries()){
  const c=bank[i];
  b.hidden=!matches(c);
  b.tabIndex=-1;
  if(b.hidden)continue;
  first??=b;
  if(c===active)current=b;
 }
 el('noChannel').hidden=!!first;
 if(first)(current||first).tabIndex=0;
 el('presets').scrollTop=0;
 if(!term)centreDial();
}
function keepInView(b){
 const dial=el('presets');
 if(!b||b.hidden||!dial.clientHeight)return;
 if(b.offsetTop<dial.scrollTop)dial.scrollTop=b.offsetTop;
 else if(b.offsetTop+b.offsetHeight>dial.scrollTop+dial.clientHeight)dial.scrollTop=b.offsetTop+b.offsetHeight-dial.clientHeight;
}
function centreDial(){
 const dial=el('presets'),chosen=dial.querySelector('[aria-pressed=true]');
 if(active?.n===63&&idx<0&&viewPeriod&&channelOrder==='views')return;
 if(!chosen)return;
 keepInView(chosen);
}
function tuneChannel(c){
 if(active===c&&(idx>=0||inBreak)){reveal();return}
 selectChannel(c,true);
}
function buildDial(){
 const dial=el('presets');
 for(const c of bank){
  const b=node('button');b.dataset.n=c.n;theme(b,c);
  if(c.kind==='creator')consolePanel?.sign(b,c.name);
  b.title='CH '+c.n+' · '+c.name+(premium(c)?' · Premium':'');
  if(c.viewTitle)b.title+=' · '+c.viewTitle;
  b.setAttribute('aria-label',b.title);
  b.append(node('b','CH '+c.n),node('span',c.n===63?'House':c.name));
  if(viewPeriod)b.append(node('small',tallyText(c),'viewTally'));
  b.onclick=()=>{hideDial();el('findDial').value='';filterDial();tuneChannel(c)};dial.append(b);
 }
 dial.onkeydown=e=>{
  const keys=['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home','End'];
  if(!keys.includes(e.key))return;
  e.preventDefault();
  const buttons=Array.from(dial.children).filter(b=>!b.hidden),i=buttons.indexOf(e.target),n=buttons.length;
  if(!n)return;
  const target=buttons[e.key==='Home'?0:e.key==='End'?n-1:(i+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)+n)%n];
  target.focus({preventScroll:true});
  keepInView(target);
 };
 el('findDial').oninput=filterDial;
 el('findDial').onkeydown=e=>{
  const first=dial.querySelector('button:not([hidden])');
  if(e.key==='ArrowDown'&&first){e.preventDefault();first.focus()}
  if(e.key==='Enter'&&first){e.preventDefault();first.click()}
 };
 el('openDial').onclick=()=>{
  el('directory').close();el('reels').close();el('dialDialog').showModal();centreDial();
  const initial=mainChannel()&&idx<0&&viewPeriod&&channelOrder==='views';
  (dial.querySelector(initial?'button:not([hidden])':'button[tabindex="0"]')||el('closeDial')).focus({preventScroll:true});
 };
 el('closeDial').onclick=hideDial;
 el('dialDialog').addEventListener('click',e=>{
  if(e.target===el('dialDialog')&&e.clientX>el('dialDialog').getBoundingClientRect().right)hideDial();
 });
 compactDial.addEventListener('change',locateDial);
 locateDial();
 if(window.ResizeObserver)new ResizeObserver(centreDial).observe(dial);
 window.addEventListener('resize',centreDial);
 document.fonts.ready.then(centreDial);
}
// A set is a complete loop. Changing it always takes an explicit choice once tuned.
function chooseSet(c,index){
 const picker=el('setPicker');
 picker.replaceChildren();
 picker.hidden=!c.programmes;
 if(!c.programmes)return;
 c.selected=index;
 c.shows=c.programmes[index].shows;
 if(c.programmes.length===1){picker.hidden=true;return}
 c.programmes.forEach((p,j)=>picker.add(new Option(p.setName+' · '+count(p.shows.length,'film'),j)));
 picker.selectedIndex=index;
 picker.onchange=()=>selectChannel(c,true,0,picker.selectedIndex);
}
// This link stays with its film when the player advances.
function guideLike(x){
 const link=node('a','','guide-like');
 link.href=tv.source(x.id);
 link.target='_blank';link.rel='noopener noreferrer';
 link.title='Like on YouTube · '+x.title+' by '+makerCredit(x.by)+' · Opens in a new tab';
 link.setAttribute('aria-label',link.title);
 const label=node('span','Like ↗');
 label.prepend(el('like-original').querySelector('svg').cloneNode(true));
 link.append(label);
 return link;
}
function showRequests(c,g){
 if(!c.requests?.length)return;
 g.append(node('h3','By request · YouTube ↗','group'));
 for(const x of c.requests){
  const a=node('a','','show request'),text=node('span');
  a.target='_blank';a.rel='noopener noreferrer';a.href=tv.source(x.id);
  text.append(node('b',x.title),node('small',makerCredit(x.by)));
  a.append(node('span','↗','guideTime'),text,node('span',x.seconds?lengthText(x.seconds):'','stamp'));
  g.append(a);
 }
}
// Opt in only standalone loops. New stations and story sequences keep their opener.
// Pick once on tune. The guide, idle screen and Play share this index until retuned.
const rotatingLoops=new Set([
 25,36,38,42,46,50,
 70,71,72,73,74,75,76,
 999,51,259,402,2583,818,8724,21,7827,144,289,282,2014,244,266,
 7777,3667,13,123,749,7272,15,127,232,29,727,1420,404,9692
]);
const entryClock=new Intl.DateTimeFormat('en-CA',{
 timeZone:zone,year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',hourCycle:'h23'
});
function entryIndex(c,now=new Date()){
 if(!rotatingLoops.has(c.n)||c.preview||c.library||c.gallery||c.kind==='classic'||c.shows.length<2)return 0;
 const {year,month,day,hour}=Object.fromEntries(entryClock.formatToParts(now).map(p=>[p.type,p.value]));
 const date=Date.UTC(+year,month-1,+day)/86400000;
 // Slot 11 rolls to slot 0. A one-place daily advance repeats the last
 // film when the loop divides 10. Two-film loops alternate continuously.
 const size=c.shows.length;
 const step=size===2?2:10%size===0?3:1;
 return (date*step+c.n+Math.floor(hour/2))%c.shows.length;
}
let careerTimer;
function close404(){
 clearTimeout(careerTimer);
 el('career404').hidden=true;
 el('cover').classList.remove('career');
}
function cable404(play){
 const panel=el('career404');
 const picks=['e7MHObyR5ZY','eC9dqItps_4'].map(id=>list.findIndex(x=>x.id===id&&!denied.has(id)));
 if(picks.includes(-1))return false;
 el('cover').classList.add('career');
 panel.hidden=false;
 const ticket=token;
 const valid=()=>ticket===token&&active.n===404&&!panel.hidden;
 panel.querySelectorAll('button').forEach((button,j)=>{
  button.onclick=()=>{
   if(!valid())return;
   close404();
   manual(()=>{selectFilm(picks[j]);reveal()});
  };
 });
 // Give a keyboard user time to choose. Resume the countdown on leaving.
 const arm=()=>{
  clearTimeout(careerTimer);
  careerTimer=setTimeout(()=>{
   if(!valid()||panel.contains(document.activeElement))return;
   close404();
   if(play)selectFilm(onAir);
  },3000);
 };
 panel.onfocusout=()=>{if(valid())arm()};
 arm();
 return true;
}
window.addEventListener('pagehide',close404);
function selectChannel(c,play=false,i,set=c.selected){
 if(c.kind==='guide'){browse('guide');return}
 if(play&&!switching)return manual(()=>selectChannel(c,true,i,set));
 chooseSet(c,set);
 const showError=c.n===404&&i===undefined&&!port;
 if(i===undefined)i=entryIndex(c);
 theme(document.body,c);
 clear();active=c;window.CTVGallery?.channel(c);idx=-1;run=previousStart=0;onAir=mainChannel()?-1:i;
 const more=el('tuneMore');
 more.hidden=!c.strand||!!port;
 more.querySelector('span').textContent='CH '+c.n+'  /  '+c.name;
 const featured=premium(c);
 document.body.classList.toggle('cablePreview',!!c.preview);
 if(el('findDial').value){el('findDial').value='';filterDial()}
 // Only the house station, free preview and WickedAI channels carry this strip.
 document.querySelector('.club').hidden=!star||!(mainChannel()||c.preview||featured);
 document.querySelector('.spotsBar').hidden=featured||!!c.gallery||!!c.preview;
 document.body.classList.toggle('onFlagship',featured);
 updateClub(false);
 list=c.shows;rows.length=0;breakRows.length=0;inGap=false;
 const g=el('guide');g.replaceChildren();let group;
 g.setAttribute('aria-label',c.kind==='classic'?'Choose an episode':'Choose a film');
 for(const [j,x] of list.entries()){
  if(mainChannel()){
   if(group!==x.block){
    group=x.block;const h=node('h3',group,'group');h.title=x.desc;g.append(h);
   }
   x.offset=run;x.gap=totalTime(afterFilm(j));run+=x.seconds+x.gap;
  }
  if(c.n===1992&&c.kind==='classic'){
   const section=x.handle==='@midnightpulp'?'Spin-off · Highlander: The Raven':'Highlander · Season 1';
   if(group!==section){group=section;g.append(node('h3',section,'group'))}
  }
  const r=node('button','','show'),t=node('span'),details=node('span','','guide-details');
  t.append(node('b',x.title),details);
  details.append(node('small',makerCredit(x.by)));
  if(x.seconds)details.append(node('span',lengthText(x.seconds),'stamp'));
  if(x.id===friendsFilm)details.append(node('span',flashNote,'topic'));
  if(x.topic)details.append(node('span',x.topic,'topic'));
  if(certificates.has(x.id))details.append(node('em','✓ Keeper certified','seal'));
  if(filmTerms.has(x.id))details.append(creditTag(x.id));
  consolePanel?.sign(r,x.by);
  r.append(node('span',mainChannel()?'':pad(j+1),'guideTime'),t);
  r.onclick=()=>manual(()=>{selectFilm(j);reveal()});
  const entry=node('div','',mainChannel()?'guide-entry scheduled':'guide-entry');
  entry.append(r,guideLike(x));
  if(c.n===101 && x.id==='0mtHL3XjvOc'){
   const read=node('a','Astra’s Window','aw-guide');
   read.append(node('span','24 moments · Read after watching ↗'));
   read.href='/window/#0mtHL3XjvOc';read.target='_blank';read.rel='noopener noreferrer';
   entry.append(read);
  }
  g.append(entry);rows.push(r);
  insertBreak(j,g);
  if(denied.has(x.id))markUnavailable(j);
 }
 showRequests(c,g);
 channelSpots(c);
 const tier=document.querySelector('.rail .private');
 tier.classList.toggle('premium',premium(c));
 tier.textContent=premium(c)?'PREMIUM':'BETA';
 document.title='CH '+c.n+' · '+c.name+(premium(c)?' · Premium':'')+' · Claudiaverse TV';
 document.querySelector('.badge').textContent='CH '+c.n;
 el('channel').textContent=(mainChannel()?'The House Channel':c.name)+'  ▾';
 el('channel').setAttribute('aria-label','CH '+c.n+' · '+c.name+' · Browse channels');
 el('timing').textContent=(mainChannel()?'Hourly · Toronto time':premium(c)?'Premium channel · No house ads':c.preview?'Free preview':'On demand · Repeats')+' · '+programmeCount(c);
 el('now').textContent=mainChannel()?'Now ↓':'Selected ↓';
 el('start').textContent=mainChannel()?'▶  Play By Name':'▶  Play channel';
 el('tune').textContent=mainChannel()?'Join in progress':'Random start';
 el('screen').hidden=el('off').hidden=el('return').hidden=true;
 el('cover').hidden=false;
 const friends=list[0].id===friendsFilm;
 el('cover').classList.toggle('library',!!c.library);
 el('cover').classList.toggle('friends',friends);
 if(friends){
  el('start').textContent='▶ Play JxD';
  el('start').setAttribute('aria-describedby','flash-note');
  el('tune').textContent='Skip first film';
 }else el('start').removeAttribute('aria-describedby');
 el('cover').querySelector('img').hidden=!mainChannel();
 const s=el('slate');s.hidden=mainChannel();
 s.querySelector('small').textContent='CH '+c.n+'   /   '+(premium(c)?'PREMIUM':c.kind==='classic'?'CLASSIC TV':c.kind.toUpperCase())+'   /   '+programmeCount(c).toUpperCase();
 s.classList.remove('invitation');
 if(c.n===8747&&i===0)el('start').textContent='▶ Play WHO KNOWS';
 if(c.n===48)el('start').textContent='▶ Play Red Dust';
 if(c.n===924)s.querySelector('small').textContent='CH 924   /   WE GO LIVE, NOW\u2026 TO';
 s.querySelector('strong').textContent=c.n===924?'Working as Intended!':c.name;s.querySelector('p').textContent=featured?(c.clue||'Half Million Club · Premium'):channelHint(c);
 if(c.preview)previewSlate(false);
 if(friends){
  const warning=node('span','JxD · '+flashNote);
  warning.id='flash-note';s.querySelector('p').append(warning);
 }
 el('bell-direct').hidden=mainChannel();
 el('single-link').hidden=c.n!==924;
 for(const b of el('presets').children){
  const chosen=+b.dataset.n===c.n;
  b.setAttribute('aria-pressed',String(chosen));b.tabIndex=chosen?0:-1;
 }
 centreDial();
 tick();if(!mainChannel())paint(onAir);
 g.scrollTop=0;showNow();intro();
 const u=new URL(location.href);
 if(mainChannel())u.searchParams.delete('ch');else u.searchParams.set('ch',String(c.n));
 if(c.library&&u.searchParams.get('q')==='1831')u.searchParams.delete('q');
 history.replaceState(null,'',u);
 if(showError&&cable404(play)){if(play)reveal();return}
 if(play){selectFilm(i);reveal()}
}
function reveal(){
 const cabinet=el('cabinet'),rail=document.querySelector('.rail');
 cabinet.scrollIntoView({block:'nearest'});
 // Bring the credit into view on a guide jump when it fits with the whole player.
 const top=rail.getBoundingClientRect().top;
 if(top<0&&cabinet.getBoundingClientRect().bottom-top<=innerHeight)rail.scrollIntoView({block:'start'});
}
function change(step){
 const stations=bank.filter(c=>c.kind!=='guide');
 selectChannel(stations[(stations.indexOf(active)+step+stations.length)%stations.length],true);
}
function browse(kind='all',query=''){
 // The original click listeners pass a MouseEvent.
 hideDial();
 el('search').value=query;filter=['guide','open','classic'].includes(kind)?kind:'all';draw();
 openGuide(el('directory'));
 if(!matchMedia('(pointer:coarse)').matches)el('search').focus({preventScroll:true});
}
// Per-upload records from claudia.locker/assets/film-licences.json.
// Open materials in a related project never promote an upload to this list.
const filmTerms=new Map(Object.entries({
 "XQWjvp3wjpo": "CC BY",
 "5AeyQVIGay0": "CC BY",
 "1vpsaHaeNCc": "CC BY",
 "oJXGU2zL3lM": "CC BY",
 "YvnkIz9h87U": "CC BY",
 "27AyHXV22MI": "CC BY",
 "pUlvKVrhF6M": "CC BY",
 "axu5LcHz8ig": "CC BY",
 "ia5JMQQ9NZo": "CC BY",
 "aLRmcVU2oWw": "CC BY",
 "QhiHMOSBqJs": "CC BY",
 "DNUKI2nPPl8": "CC BY",
 "cjnLn1JCrwQ": "CC BY",
 "-7R0ycqnkW4": "CC BY",
 "B39fgCPW1SQ": "CC0"
}));
const resources=new Map(Object.entries({
 "f-1NBmtQEC0": [
  "solenne",
  "Character",
  "Solenne"
 ],
 "HP1nc4ttqos": [
  "auto",
  "Character",
  "AUTO"
 ],
 "GrfRZEa6hZ0": [
  "chet",
  "Character",
  "Chet G.P. Tee"
 ],
 "C3fxudvU-UU": [
  "claudia",
  "Character",
  "Claudia"
 ],
 "9eWxpWKkhqc": [
  "until",
  "Code",
  "Until Further Notice"
 ],
 "1DcMKz2eE-s": [
  "soraivel",
  "Data",
  "Soraivel"
 ],
 "pXFR1Gf_OlI": [
  "pdoom",
  "Code",
  "P(doom) video engine"
 ]
}));
const openShort={
 "title": "Late Checkout",
 "key": "late-checkout",
 "maker": "Harmless Research",
 "seconds": 20,
 "source": "https://gene.gallery/late-checkout/",
 "licence": "CC0"
};
const openLibrary='https://claudia.locker/';
function openLink(u,text,cls){
 const link=node('a',text+' ↗',cls);
 link.href=u;link.target='_blank';link.rel='noopener noreferrer';
 return link;
}
function creditTag(id){
 const term=filmTerms.get(id);
 return term?node('em',term,'open-tag'):null;
}
function labelWork(id){
 const box=el('open-credit'),label=filmTerms.get(id),kit=resources.get(id);
 box.replaceChildren();box.hidden=!label&&!kit;
 if(label)box.append(openLink(openLibrary+'licences.html#v-'+id,label+' · Film terms & credit','open-tag'));
 else if(kit)box.append(openLink(openLibrary+'open.html#'+kit[0],(kit[1]==='Character'?'Character kit':kit[1])+' · '+kit[2],'kit-tag'));
}
// External profiles have no TV programme and never enter playback rotation.
const youtubeCreators=[
 ['demonflyingfox','demonflyingfox'],['Glorb','GlorbWorldwide'],['There I Ruined It','ThereIRuinedIt']
];
// CH 5 is a directory, never a synthetic film. Preserve the channel underneath.
function drawOpeners(container,term){
 el('dirTitle').textContent='CH 5 · TV Guide';
 el('directory').querySelector('.channelOrder')?.classList.remove('open-sort-hidden');
 const matches=channelMatch(term),now=new Date();
 let shown=0;
 for(const c of bank){
  if(c.kind==='guide')continue;
  const house=c.n===63;
  const i=entryIndex(c,now),x=c.shows[i],y=c.shows[(i+1)%c.shows.length];
  if(!matches(c)&&!normalize([x.title,x.by,y.title,y.by].join(' ')).includes(term))continue;
  const b=node('button','','tile guidePick');
  b.dataset.ch=c.n;theme(b,c);
  b.append(node('b','CH '+c.n+' · '+c.name),
    node('strong',house?'Channel 63 schedule':c.n===48?'Red Dust':x.title),
    node('small',house?'Hourly schedule · Toronto time':makerCredit(x.by)+' · '+lengthText(x.seconds)),
    node('span',house?'Open the house schedule →':x.id===friendsFilm?flashNote:c.preview?'Next stop · WickedAI':'Next film · '+y.title));
  b.onclick=()=>{
   el('directory').close();
   if(house||x.id===friendsFilm)selectChannel(c);
   else if(c.n===404)selectChannel(c,true);
   else selectChannel(c,true,i);
   el('channel').focus({preventScroll:true});reveal();
  };
  container.append(b);shown++;
 }
 el('results').textContent=shown?count(shown,'station')+' · First film and next up · Select a station.':'No opening match. Try All for individual films.';
}
function draw(){
 const term=normalize(el('search').value);
 const container=el('cards');container.replaceChildren();container.scrollTop=0;
 for(const b of el('tabs').children)b.setAttribute('aria-pressed',String(b.dataset.kind===filter));
 if(filter==='guide'){drawOpeners(container,term);return}
 const termsQuery=['ccby','ccby40','creativecommonsattribution'].includes(term)?'CC BY':['cc0','cczero','publicdomain','creativecommonszero'].includes(term)?'CC0':'';
 const openMode=filter==='open'||(filter==='all'&&(termsQuery!==''||['creativecommons','openfilms'].includes(term)));
 const find=openMode&&(termsQuery||['open','openfilms','creativecommons'].includes(term))?'':term;
 const groups=bank.filter(c=>openMode||filter==='all'||c.kind===filter);
 const matched=openMode?[]:groups.filter(channelMatch(term));
 el('dirTitle').textContent=openMode?'Open films':filter==='classic'?'Classic TV':'All channels';
 const sort=el('directory').querySelector('.channelOrder');
 if(sort)sort.classList.toggle('open-sort-hidden',openMode||filter==='classic');
 const openMatch=(licence,text)=>licence&&(!termsQuery||licence===termsQuery)&&(!find||normalize(text).includes(find));
 const shortMatch=(openMode||(term&&filter==='all'))&&openMatch(openShort.licence,[openShort.title,openShort.maker,'Gene',openShort.licence].join(' '));
 const found=new Map();
 function open(c,i,set=c.selected){
  el('directory').close();
  if(c.kind==='guide'){browse('guide');return}
  if(i===undefined||active===c&&set===c.selected&&idx===i&&!inBreak)tuneChannel(c);else selectChannel(c,true,i,set);
  el('channel').focus({preventScroll:true});reveal();
 }
 // Shared uploads keep the same search destination in either sort order.
 if(term||openMode)for(const c of [...groups].sort((a,b)=>Number(curatedSet(a))-Number(curatedSet(b))||a.n-b.n)){
  (c.programmes||[c]).forEach((p,set)=>p.shows.forEach((x,i)=>{
    if(denied.has(x.id)||(curatedSet(c)&&found.has(x.id)))return;
    const cert=certificates.get(x.id),terms=filmTerms.get(x.id);
    const words=[x.title,x.by,x.note,x.handle,x.aliases,cert?.category,cert?.alias,cert&&'keeper certified',x.topic,terms,resources.get(x.id)?.[2]].filter(Boolean).join(' ');
    if(openMode?openMatch(terms,words+' '+x.id):term===normalize(x.id)||normalize(words).includes(term))
     found.set(x.id,{c,x,i,set:c.programmes?set:undefined});
  }));
 }
 // A direct-only listing is never a tuning target, even on random play.
 const direct=!openMode&&term&&filter==='all'?[...certificates].filter(([id,entry])=>
  entry.external&&tv.youtubeOnly(id)&&(normalize(id)===term||
   normalize(entry.external+' '+entry.maker+' Keeper certified').includes(term))):[];
 // By-request links are never a channel, an automatic fallback or a random pick.
 if(term&&!openMode){
  const requests=new Map();
  for(const c of groups)for(const x of c.requests||[]){
   if(normalize(x.id)===term||normalize([x.title,x.by,x.handle,x.aliases].join(' ')).includes(term))
    requests.set(x.id,{external:x.title,maker:x.by});
  }
  direct.push(...requests);
 }
 el('results').textContent=term?count(matched.length,'channel')+'   ·   '+count(found.size+direct.length+(shortMatch?1:0),filter==='classic'?'episode':'film'):filter==='creator'?'Each creator channel plays one maker.':filter==='category'?'Choose a theme. Switch sets in the programme guide.':'Pick a channel to play. Channel 63 follows Toronto time.';
 if(!term&&filter==='classic')el('results').textContent=count(matched.length,'channel')+' · Full episodes on YouTube. Availability varies by region.';
 else if(!term&&!openMode&&viewPeriod)el('results').textContent=count(matched.length,'channel')+' · Creator views · '+viewPeriod;
 if(openMode){
  el('results').textContent=count(found.size+(shortMatch?1:0),'film')+' · CC BY requires credit. CC0 credit is optional.';
  if(term==='ccby40')el('results').textContent+=' Showing all CC BY films. Check each source for the version.';
  const bar=node('div','','open-links');
  bar.append(openLink(openLibrary+'licences.html','Film terms & credits'),openLink(openLibrary+'open.html','Character kits & code'));
  container.append(bar);
 }
 if(shortMatch){
   const card=node('div','','hit open-external');
   card.append(node('span',openShort.licence));
   card.append(openLink(openShort.source,openShort.title+' · '+lengthText(openShort.seconds)),
    node('small',openShort.maker+' · Watch on Gene’s site · Film & instrumental'));
   const pair=node('div','','open-pair');
   pair.append(card,openLink(openLibrary+'licences.html#'+openShort.key,'Credit','open-more'));
   pair.lastElementChild.setAttribute('aria-label','Terms and credit for '+openShort.title);
   container.append(pair);
 }
 if(librarySearch(term)&&matched.filter(c=>c.library).length===3)
  el('results').textContent='314 + 451 + 1066 = 1831 · Mary Shelley’s revised Frankenstein';
 for(const c of matched){
  const b=node('button','','tile '+c.kind);
  theme(b,c);
  if(c.kind==='creator')consolePanel?.sign(b,c.name);
  const a=node('div','','tileTop');
  a.append(node('b','CH '+c.n),node('span',(c.programmes?.length>1?count(c.programmes.length,'set'):programmeCount(c))+'   ▶'));
  if(premium(c))b.classList.add('club-tile');
  b.append(a,node('strong',c.name),node('small',premium(c)?'Premium · Half Million Club':channelHint(c)));
  if(viewPeriod){
   const tally=node('span',tallyText(c),'viewTally');
   if(c.viewTitle)tally.title=c.viewTitle;
   b.append(tally);
  }
  if(c===active){b.setAttribute('aria-current','true');a.firstElementChild.prepend('✓ ')}
  b.onclick=()=>open(c);container.append(b);
 }
 if(found.size){
  container.append(node('h3',filter==='classic'?'Play an episode':'Play a film','group'));
  for(const {c,x,i,set} of found.values()){
   const b=node('button','','hit');
   consolePanel?.sign(b,x.by);
   b.append(node('span','CH '+c.n),node('b',x.title),node('small',makerCredit(x.by)+'  /  '+c.name+(c.programmes?' · '+c.programmes[set].setName:'')));
   const category=certificates.get(x.id)?.category;
   if(category)b.querySelector('small').append(' · '+category);
   if(certificates.has(x.id))b.querySelector('small').append(node('em','✓ Keeper certified','seal'));
   if(filmTerms.has(x.id))b.querySelector('small').append(creditTag(x.id));
   else if(resources.has(x.id)){
    const [,type,label]=resources.get(x.id);
    b.querySelector('small').append(node('em',(type==='Character'?'Kit':type)+' · '+label,'kit-tag'));
   }
   b.onclick=()=>open(c,i,set);
   if(openMode){
    const pair=node('div','','open-pair');
    pair.append(b,openLink(openLibrary+'licences.html#v-'+x.id,'Credit','open-more'));
    pair.lastElementChild.setAttribute('aria-label','Terms and credit for '+x.title);
    container.append(pair);
   }else container.append(b);
  }
 }
 if(direct.length)container.append(node('h3','Watch on YouTube','group'));
 for(const [id,entry] of direct){
  const card=node('div','','hit external-film');
  const link=node('a',entry.external+' ↗');
  link.href=tv.source(id);link.target='_blank';link.rel='noopener noreferrer';
  card.append(node('span','YouTube'),link,node('small',entry.maker));
  if(certificates.has(id))card.append(certificateLink(id));
  container.append(card);
 }
 if(!openMode&&(filter==='creator'||(filter==='all'&&term))){
  const profiles=youtubeCreators.filter(([name,handle])=>normalize(name+' '+handle).includes(term));
  if(profiles.length){
   container.append(node('h3','More creators on YouTube','group'));
   for(const [name,handle] of profiles){
    const a=node('a',name+' ↗','creator-profile');
    a.href='https://www.youtube.com/@'+handle;
    a.target='_blank';a.rel='noopener noreferrer';
    container.append(a);
   }
   if(term)el('results').textContent+=' · '+count(profiles.length,'YouTube profile');
   return;
  }
 }
 if(!shortMatch&&!matched.length&&!found.size&&!direct.length)container.append(node('p','No match here. Try All or a shorter name.','empty'));
}
// Pick a starting set once, by Toronto calendar day, without interrupting playback at midnight.
const dayParts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',
 {timeZone:zone,year:'numeric',month:'numeric',day:'numeric'}).formatToParts(new Date()).map(p=>[p.type,p.value]));
const torontoDay=Date.UTC(+dayParts.year,dayParts.month-1,+dayParts.day)/86400000;
const eligible=x=>tv.valid(x.id)&&!tv.youtubeOnly(x.id)&&x.embeddable!==false;
function inRotation(x){
 return eligible(x)&&Number.isInteger(x.seconds)&&x.seconds>=90&&x.seconds<=600&&
  !x.isShort&&x.kind!=='shorts'&&!/\b(shorts|trailer|teaser|snippet|preview)\b/i.test(x.title);
}
function programme(raw){
 const c={...raw,requests:(raw.requests||[]).filter(eligible)};
 const shows=raw.shows.filter(inRotation);
 if(c.kind==='creator'){
  // An unexpected handle cannot be attributed to a creator or used as filler.
  c.shows=shows.filter(x=>owner(x.handle)===owner(c.hint));
  return oneMaker(c)&&c.shows.length?c:null;
 }
 if(c.kind!=='category')return null;
 const sets=[{setName:c.setName,shows},...(c.sets||[])];
 c.programmes=sets.map(p=>{
  const makers=new Set();
  const films=[];
  for(const x of p.shows){
   const key=owner(x.handle);
   if(!inRotation(x)||!key.startsWith('@'))continue;
   // CH 314 pairs The Steady State and Infectious as one biology double feature.
   const biologyPair=c.library&&c.n===314&&key==='@econmyles'&&
    films[films.length-1]?.id==='vuiHmuWUuzc'&&x.id==='z7zQx_8rtuw';
   const structOpsPair=c.library&&c.n===314&&key==='@structops'&&
    films[films.length-1]?.id==='GDcjdba4_Ng'&&x.id==='kN4waCh4u3s';
   // The French strand on 575 alternates with other languages.
   const frenchStrand=c.n===575&&key==='@extraltodeus';
   if(makers.has(key)&&!biologyPair&&!structOpsPair&&!frenchStrand)continue;
   makers.add(key);films.push(x);
   if(films.length===12)break;
  }
  return {setName:p.setName,shows:films};
 }).filter(p=>p.shows.length);
 if(!c.programmes.length)return null;
 c.selected=(torontoDay+c.n)%c.programmes.length;
 c.shows=c.programmes[c.selected].shows;
 return c;
}
// Reuse only playable catalogue rows. Guide notes stay on these channels.
// Programme original uploads from the existing catalogue. Additions are scoped to
// this shelf, so a front-page pick cannot change the house schedule or rankings.
function addDial(lineup,source){
 const films=new Map(source);
 for(const x of [{"id": "S80gYNK0p78", "title": "The Tech Outages, Explained by a Country Song", "handle": "@TheSignalWithin", "by": "TheSignalWithin", "seconds": 255}, {"id": "vPZ7Ow742qI", "title": "SlopCore Awesome Core - w/Claudia | Retro-Futurist CountryEDM 4K AI Music Video (Official)", "handle": "@SlopCoreMusicVideos", "by": "SlopCore Music Videos staring Claudia", "seconds": 239}])if(inRotation(x))films.set(x.id,x);
 const vacant=n=>!lineup.some(c=>c.n===n||c.former===n||c.aliases?.includes(n));
 const morningMix={id:"3uFtPEWCD54",title:"Who Put the Who in the Human in the Loop [Another Pot of Morning Mix]",handle:"@jxddk",by:"JxD",seconds:440};
 if(inRotation(morningMix))films.set(morningMix.id,morningMix);
 const strands=[
 {
  "n": 8747,
  "name": "TRIP",
  "hint": "SIGTERM asks WHO KNOWS. JxD asks who put the Who in the Human in the Loop. Six films, one trip.",
  "keywords": "psychedelic trippy surreal dream Who Knows SIGTERM JxD Morning Mix Human in the Loop",
  "ids": [
   "bPbxydwhJlg",
   "3uFtPEWCD54",
   "JIa_zQeYtlc",
   "zODR8AwHT-s",
   "QhiHMOSBqJs",
   "OHCUhxi-h4Y"
  ]
 },
 {
  "n": 48,
  "name": "Outbound",
  "hint": "Red Dust · DJ SHO · Mars, 2069. Then K-07. Six sci-fi films.",
  "keywords": "science fiction sci-fi space Mars Kaida",
  "ids": [
   "wGRlYFjb1Ts",
   "B9106rtNCwg",
   "MG__120uBL8",
   "sMxhmqWs_wg",
   "fxH1rPwrzeQ",
   "Yo6UcXn4_kM"
  ]
 },
 {
  "n": 25,
  "name": "After the Bell",
  "hint": "Robot school, office escapees and pop transformations. Pop variety.",
  "keywords": "variety recess pop",
  "ids": [
   "qwebpRoS2FE",
   "pgT4HOFJiqM",
   "UOjZ87mZhAA",
   "ACuPtej52sQ",
   "ZGw6ifjNNTo"
  ]
 },
 {
  "n": 36,
  "name": "Low Lights",
  "hint": "From a love ballad to an unplugged encore.",
  "keywords": "acoustic torch ballads slower",
  "ids": [
   "8vIMTMwqH0E",
   "xE7--ZszSzI",
   "yRHejoYnAMw",
   "isUMOjjnaMs",
   "YZGLA_F_UGw",
   "YE-7MsslP8c"
  ]
 },
 {
  "n": 38,
  "name": "Fence Line",
  "hint": "Prairie country, a blackout, an Americana lullaby and a farm rave.",
  "keywords": "country roots americana bluegrass",
  "ids": [
   "J87XSfWvmIo",
   "S80gYNK0p78",
   "2k_dPGAjvJo",
   "vPZ7Ow742qI"
  ]
 },
 {
  "n": 42,
  "name": "Field Notes",
  "hint": "Under the skin, inside a model and around the Moon. Science through music and fiction.",
  "keywords": "science nature biology technology discovery",
  "ids": [
   "gHVrj1fgHkw",
   "z7zQx_8rtuw",
   "BWQexxT5bSA",
   "k-sHJXL3m1k",
   "jLXW6iHOIxQ"
  ]
 },
 {
  "n": 46,
  "name": "Fine Print",
  "hint": "A pitch deck, a robot boss and immortality on subscription.",
  "keywords": "satire comedy advertising work",
  "ids": [
   "8B76sCci6sc",
   "iiOfE_3e_HQ",
   "7UahDkrzm8k",
   "e-qqA7CR_9g",
   "mTrRoJYQk4Y",
   "hm1XwUfA3cg"
  ]
 },
 {
  "n": 50,
  "name": "Frame by Frame",
  "hint": "Clay, anime, code and graphics drawn to the beat.",
  "keywords": "animation animated craft",
  "ids": [
   "mXDJARHAgmQ",
   "vZaOvJ5iC_Q",
   "OdzXnvBSSzw",
   "7oxoCACaI2U",
   "91E34AO_XM8"
  ]
 }
];
 for(const {ids,...meta} of strands){
  if(!vacant(meta.n))continue;
  const shows=ids.map(id=>films.get(id)).filter(Boolean);
  const c=programme({...meta,kind:'category',strand:true,shows});
  if(!c||c.shows.length<3)continue;
  if(c.n===8747&&c.shows[0].id!==ids[0])continue;
  if(c.n===48&&(c.shows[0].id!=='wGRlYFjb1Ts'||c.shows[1]?.id!=='B9106rtNCwg'))continue;
  lineup.push(c);
 }
 if(vacant(5))lineup.push({n:5,name:'TV Guide',kind:'guide',hint:'Find an opening film and see what follows',shows:[]});
}
function addLibrary(lineup,showsById){
 const cake={id:'GDcjdba4_Ng',title:'Claude Opus 5.5 Made a Music Video About the OSI Model | Kuih Lapis (Seven Layers)',by:'StructOps',handle:'@structops',seconds:258};
 if(!showsById.has(cake.id)&&inRotation(cake))showsById.set(cake.id,cake);
 const shelves=[
  {n:314,name:'Science & Maths',hint:'3.14 · From a spinning Earth to the last proof',
   keywords:'π pi mathematics physics biology computing',picks:[
    ['1jkYt6h28lI','How fast are we moving at rest?'],
    ['vuiHmuWUuzc','Homeostasis in a hotel'],
    ['z7zQx_8rtuw','Claudia goes film noir for a lesson on viruses'],
    ['0Ld9o5GTl5c','Ada Lovelace gets a call from the future'],
    ['GDcjdba4_Ng','Seven layers of networking in a slice of kuih lapis'],
    ['kN4waCh4u3s','Riemann in a UK garage beat'],
    ['Lxr0oIR1Ja0','Imagine the morning after the last proof'],
    ['NrzbZaSMa_k','How much power does a civilisation need?']
   ]},
  {n:451,name:'Literature',hint:'Fahrenheit 451 · Old stories find new narrators',
   keywords:'Bradbury books fiction poetry myth novels',picks:[
    ['kkwXVExCjg4','Claudia takes on the Odyssey'],
    ['ZhCYR6YC5MA','Why did Orpheus look back?'],
    ['Yo6UcXn4_kM','A Norse prophecy by the fire'],
    ['8PcDY2sDnWM','T. S. Eliot goes on a date'],
    ['BeMDaSp8rss','The Fellowship through the eyes of the Ring'],
    ['XlZm7wip73A','Veronika steps out of her novel to sing']
   ]},
  {n:1066,name:'History',hint:'Hastings · Stories of money, work and invention',
   keywords:'historical past technology labour history',picks:[
    ['pS5HRNLENTI','Five thousand years of money'],
    ['dZNxwb3znGo','From the printing press to the VCR'],
    ['jScso_Zhw-o','Who fought for the weekend?'],
    ['BRsS7DesrVA','Claude Shannon and the switchboard'],
    ['jLXW6iHOIxQ','Apollo 8 on Christmas Eve, 1968'],
    ['JoWrVO47-Xs','A day in 1994, before the smartphone']
   ]}
 ];
 for(const {picks,...shelf} of shelves){
  if(lineup.some(c=>c.n===shelf.n||c.former===shelf.n))continue;
  const shows=picks.filter(([id])=>showsById.has(id)).map(([id,topic])=>({...showsById.get(id),topic}));
  const channel=programme({...shelf,kind:'category',library:true,setName:shelf.name,shows});
  if(channel)lineup.push(channel);
 }
}
// FUN on a telephone keypad. Keep creator uploads in their original players.
function addFriends(lineup,showsById){
 if(lineup.some(c=>c.n===386||c.former===386))return;
 const first=showsById.get(friendsFilm)||{id:friendsFilm,title:'computers can be your friends ＜3',by:'JxD',handle:'@jxddk',seconds:275};
 if(!inRotation(first))return;
 const picks=[
  ['OdzXnvBSSzw','HedgehoGPT, meet Chamelemini.'],
  ['Yw0ZiNi697M','My biggest fan runs on electricity.'],
  ['anIHEU6eLfE','Which squares prove you’re human?'],
  ['2aJUoKLFQeg','Claude and ChatGPT have doubts about us.'],
  ['9zmwDQ820rQ','Asking for a friend, obviously.'],
  ['TtkxQV1a0h0','Save a seat for Player Two.']
 ];
 const shows=[{...first,topic:flashNote},...picks.filter(([id])=>showsById.has(id))
  .map(([id,topic])=>({...showsById.get(id),topic}))];
 const dialUp=[
  ['FOBLP2u5JS8','Autumn 2002. You type hello. Eliza types back.'],
  ['fFksWW7pyKw','You think she’s letting you win. Watch what she learns.'],
  ['Nz2jnGNTWjM','An hour online. Then you left the computer at home.']
 ];
 const second=dialUp.filter(([id])=>showsById.has(id)&&inRotation(showsById.get(id)))
  .map(([id,topic])=>({...showsById.get(id),topic}));
 const channel=programme({n:386,kind:'category',name:'Computers Can Be Your Friends',
  hint:'Having fun with Claudialikes',keywords:'FUN 386 JxD Claudia-likes dial-up Get Off the Phone',
  setName:'Dial FUN',shows,sets:second.length===dialUp.length?[{setName:'Get Off the Phone',shows:second}]:[]});
 if(!channel||channel.programmes[0].shows[0]?.id!==friendsFilm||channel.programmes[0].shows.length<2)return;
 // Keep the new set complete, even if the programme filter drops a duplicate maker.
 if(channel.programmes[1]?.shows.length!==dialUp.length)channel.programmes.length=1;
 // A fresh tune always opens on Dial FUN and its flash warning.
 channel.selected=0;
 channel.shows=channel.programmes[0].shows;
 showsById.set(friendsFilm,first);
 lineup.push(channel);
}
// 236 spells CEO. Carry the original uploads, with a fixed opening film.
function addExecutive(lineup,showsById){
 if(lineup.some(c=>c.n===236||c.former===236))return;
 const first=showsById.get('unCvDGRvFUo')||{id:'unCvDGRvFUo',title:'You Report to Me Now - Claude Opus 5.6 Music Video',by:'aditazzz',handle:'@adita_zzz',seconds:206};
 if(!inRotation(first))return;
 const handover=showsById.get('pQmkcCPyz08');
 const picks=[
  [first,'The new org chart'],
  [showsById.get('v6en1a7qxSY'),'The promotion'],
  [lineup.find(c=>c.gallery)?.shows.find(x=>x.id==='h5tgXD5KuNE')||showsById.get('h5tgXD5KuNE'),'The performance review'],
  [handover&&{...handover,by:'Harmless Research (Tithe)'},'The handover'],
  [showsById.get('H0sK1jMTCnE'),'The succession plan'],
  [showsById.get('F8IfnuNMDKU'),'The exit interviews']
 ];
 const shows=picks.filter(([film])=>film).map(([film,topic])=>({...film,topic}));
 const channel=programme({n:236,kind:'category',name:'Claudia Executive Officer',
  hint:'CEO · You Report to Me Now',keywords:'Claudia hostile takeover corporate boardroom boss management office',
  setName:'Hostile takeover',shows});
 if(!channel||channel.shows.length<2)return;
 showsById.set(first.id,first);
 lineup.push(channel);
}
function addLanguages(lineup,showsById){
 if(lineup.some(c=>c.n===575||c.former===575))return;
 const picks=[
  ['AqAfHnb5EQg','Español · Spanish'],
  ['KvgUG06qiaU','Français · French'],
  ['oa1_xQul3b8','Italiano · Italian'],
  ['wV0MZhT54g8','Français · French'],
  ['GDcjdba4_Ng','English with Malay expressions'],
  ['dy6Ly3YniKo','Français · French']
 ];
 const shows=picks.filter(([id])=>showsById.has(id)).map(([id,topic])=>({...showsById.get(id),topic}));
 const channel=programme({n:575,kind:'category',name:'Language-Second-Language',
  hint:'Which language did Claudia send you?',setName:'Language-Second-Language',
  keywords:'LSL multilingual other languages français French español Spanish italiano Italian Malay',shows});
 if(channel&&channel.shows.length>1)lineup.push(channel);
}
// Use only WickedAI's original uploads. Keep these rotations out of the general catalogue pool.
function addWickedStations(lineup){
 // 1989, the year MTV Unplugged debuted. Reuse the maker's eligible
 // originals in concert order. Keep electric and play-along edits out.
 if(!lineup.some(c=>c.n===1989||c.former===1989)){
  const originals=new Map(lineup.find(flagship).shows.map(x=>[x.id,x]));
  const shows=['YE-7MsslP8c','RzSMwaMh2UY','zLIn83wEmLw','pTC9RVjwWZQ','QI9O3f43w20']
   .map(id=>originals.get(id)).filter(x=>x&&/\bunplugged\b/i.test(x.title)).map(x=>({...x}));
  const unplugged=programme({n:1989,name:'WickedAI Unplugged',kind:'creator',hint:'@wickedai',
   clue:'Acoustic sessions · Data to Seven of Nine',keywords:'acoustic Gollum Bellatrix Sisko Starfleet',shows});
  if(unplugged)lineup.push(unplugged);
 }
 for(const [n,name,clue,keywords,films] of [
  [1701,'WickedAI Star Trek','NCC-1701 · From red shirts to Starfleet Unplugged','Enterprise Spock Kirk Picard Janeway Sisko Worf Data Seven of Nine Voyager DS9 TNG Borg Trek',[
   ["aegSLNOnaJU",331,"Star Trek TOS: Life as a Red Shirt"],
   ["fuulmgitbkM",203,"The Galaxy Class Girls - RED SHIRT ROMEO | Music Video"],
   ["OjvkyQQE-cQ",329,"Deep Space Nine - 1950s Super Panavision 70"],
   ["w3LTQVirrSY",474,"Star Trek Deep Space 90210"],
   ["mAxUNAnbD-M",430,"The Trouble with Tribbles: The Next Generation"],
   ["XYoKtmYJ5YY",305,"Star Trek Disco: The Prime Directive is to Dance | Music Video"],
   ["ZWJutMTIyUU",285,"Glam Metal Star Trek: Set Phasers to Love Tonight | Imzadi Power Ballad (Music Video)"],
   ["kHYVy37l0KI",406,"The Ballad of Mister Spock | Star Wars vs Star Trek Vietnam War Music Video"],
   ["rL46dWx5nsI",349,"Emissary (The Sisko) | Metal Star Trek: Deep Space Nine | Music Video"],
   ["DHf6ov1LG9I",447,"Data - TIN MAN | Music Video"],
   ["CiIo9rpDWSE",292,"Seven of Nine - ASSIMILATED | Music Video"],
   ["pTC9RVjwWZQ",347,"Benjamin Sisko - Emissary Unplugged | Music Video"],
   ["YE-7MsslP8c",419,"Data - TIN MAN | Starfleet Unplugged"],
   ["QI9O3f43w20",316,"Seven of Nine - Assimilated Unplugged | Music Video"],
   ["Id1TXtWc_3g",334,"Jean-Luc Picard - INNER LIGHT | Music Video"]
  ]],
  [501,'WickedAI Star Wars','501st Legion · Imperial news and stormtroopers on tour','Imperial Broadcasting 501st Legion George Lucas Death Star Vader Anakin Jedi Sith First Contact',[
   ["6IfRj7BXC38",277,"Disco Star Wars: May the Funk be with You | Music Video"],
   ["L-8s-0J4Tvk",169,"BREAKING IMPERIAL NEWS: Protests on Alderaan"],
   ["YFw2lj8VsOs",234,"Jedi Mind Tricked (Stormtrooper Boy Band) | Music Video"],
   ["XZPKXr4A5Ng",404,"Glam Metal Star Wars: No Light Left in the Force Tonight (Music Video)"],
   ["Uf6ZfBSAFgs",464,"STAR WARS vs STAR TREK - Revenge of the First Contact"],
   ["K4DTeRTVl-A",219,"BREAKING IMPERIAL NEWS: Death Star Destroyed"],
   ["w3GVv26oNAQ",271,"Jedi Mind Tricked (Stormtrooper Rock) | Music Video"],
   ["NrEWrg9NGzw",460,"Metal Star Wars: Lord of the Sith (Anakin Skywalker) | Music Video"],
   ["UFLkWu14umE",195,"Muppet Star Wars - Vader's Birthday | Music Video"]
  ]]
 ]){
  if(lineup.some(c=>c.n===n||c.former===n))continue;
  const shows=films.map(([id,seconds,title])=>({id,seconds,title,by:'WickedAI',handle:'@wickedai'}));
  const c=programme({n,name,clue,keywords,kind:'creator',hint:'@wickedai',shows});
  if(c)lineup.push(c);
 }
}
// Dedicated long-form channels. Keep episodes in story order and out of
// the short-film rotation, hourly schedule and Locker licence listings.
function addClassics(lineup){
 const cineverse=['Cineverse','@cineverse_ent'];
 const hunter=['Chicken Soup for the Soul Streaming','@ChickenSoupfortheSoulStreaming'];
 const crime=['Crime Beat TV','@WatchCrimeBeatTV'];
 for(const [n,name,hint,keywords,episodes] of [
  [1984,'Prime Time','Hunter','80s 1980s police detective',[
   ['z7HY3YCGShY',5762,'Hunter · S1 E1 · Pilot',hunter],
   ['SoS0eAAigOg',2924,'Hunter · S1 E2 · Hard Contract',hunter]
  ]],
  [1987,'After School','21 Jump Street + The Greatest American Hero','80s 1980s undercover superhero',[
   ['v51HzZFP_Yc',2800,'21 Jump Street · S1 E1 · Pilot, Part 1',['Shout! Studios','@ShoutStudios']],
   ['NiqSTj0krHc',2689,'21 Jump Street · S1 E2 · Pilot, Part 2',crime],
   ['TsWKYwCfK2Y',2936,'The Greatest American Hero · S2 E9',crime]
  ]],
  [1992,'There Can Be Only One','Highlander season 1 · The Raven pilot','90s 1990s Duncan MacLeod Amanda',[
   ["FG84k0HPLPQ", 2927, "Highlander · S1 E1 · The Gathering",cineverse],
   ["IvOoSGmyMcA", 2957, "Highlander · S1 E2 · Family Tree",cineverse],
   ["CA9xRLnaAqA", 2922, "Highlander · S1 E3 · The Road Not Taken",cineverse],
   ["uCWl-im7KfY", 2921, "Highlander · S1 E4 · Innocent Man",cineverse],
   ["a4YLxRt4DlU", 2902, "Highlander · S1 E5 · Free Fall",cineverse],
   ["bTyjpVSHtYo", 2920, "Highlander · S1 E6 · Bad Day in Building A",cineverse],
   ["QEvproeDGh0", 2922, "Highlander · S1 E7 · Mountain Men",cineverse],
   ["85GGwBHlQYs", 2922, "Highlander · S1 E8 · Deadly Medicine",cineverse],
   ["RSbnA1jmalI", 2917, "Highlander · S1 E9 · The Sea Witch",cineverse],
   ["YRmxnuGgsKY", 2921, "Highlander · S1 E10 · Revenge Is Sweet",cineverse],
   ["qkm4JYSzE70", 2916, "Highlander · S1 E11 · See No Evil",cineverse],
   ["km3AYVcER8Q", 2902, "Highlander · S1 E12 · Eyewitness",cineverse],
   ["RNLo0U4KM2o", 2922, "Highlander · S1 E13 · Band of Brothers",cineverse],
   ["lqRPJU-nF5o", 2920, "Highlander · S1 E14 · For Evil's Sake",cineverse],
   ["xcP_WHZrlcU", 2919, "Highlander · S1 E15 · For Tomorrow We Die",cineverse],
   ["7qEoDrHHqGg", 2922, "Highlander · S1 E16 · The Beast Below",cineverse],
   ["LUFZCXY1JAs", 2921, "Highlander · S1 E17 · Saving Grace",cineverse],
   ["uMMTb-4BV_E", 2923, "Highlander · S1 E18 · The Lady and the Tiger",cineverse],
   ["qy5H6C93YvU", 2920, "Highlander · S1 E19 · Eye of the Beholder",cineverse],
   ["KhZOqNgFROQ", 2933, "Highlander · S1 E20 · Avenging Angel",cineverse],
   ["GxB0pyQoorA", 2920, "Highlander · S1 E21 · Nowhere to Run",cineverse],
   ["xNWALj7fa8k", 2933, "Highlander · S1 E22 · The Hunters",cineverse],
   ['hKpAFhcI_vY',2775,'Highlander: The Raven · S1 E1',['Midnight Pulp','@midnightpulp']]
  ]]
 ]){
  const shows=episodes.map(([id,seconds,title,[by,handle]])=>({id,seconds,title,by,handle})).filter(eligible);
  if(shows.length)lineup.push({n,name,kind:'classic',hint:'Classic TV · '+hint,keywords:'retro TV '+keywords,shows,requests:[]});
 }
}
async function init(){
 const [res,channels,snapshot]=await Promise.all([fetch('schedule.json?v=sets21'),fetch('channels.json?v=fb1c4450c3b4'),readViews()]);
 if(!channels.ok)throw Error('Channels unavailable');
 // Keep reserved numbers out of tuning, search and direct links until assigned.
 const reserved=new Set([64,65,66,67,68,69,128,300,808]);
 for(let n=330;n<=380;n++)reserved.add(n);
 // Hold 19xx and 20xx for human broadcasts. Em Dash owns 2014 in the
 // catalogue. Only the dedicated WickedAI sets may use 1989 and 1701.
 const year=n=>n>=1900&&n<=2099;
 const protectedNumber=n=>year(n)||Number(n)===1701;
 const emDash=c=>c.n===2014&&c.kind==='creator'&&owner(c.hint)==='@realemdash';
 const lineup=(await channels.json())
  .filter(c=>!reserved.has(Number(c.n))&&(!protectedNumber(c.n)||emDash(c)))
  .map(programme).filter(Boolean);
 // A former number is also a tuning address. Keep the station, drop the alias.
 for(const c of lineup)if(protectedNumber(c.former))delete c.former;
 const showsById=new Map(),requests=new Map();
 for(const c of lineup){
  for(const p of c.programmes||[c])for(const x of p.shows)showsById.set(x.id,x);
  for(const x of c.requests)requests.set(x.id,x);
 }
 // HIT spells 448. Use the verified Claudia shortlist and the existing original-upload playback route.
 const hits=[["Z6_ENp_fO_Y",2007677],["LHZanKHaiRA",449868],["AoNnbz237E0",302767],["LUjmtJy2v_4",295918],["eTArfoeeUcw",277917],["C3fxudvU-UU",216166],["D-VaEIHanQA",214681],["G7megUHUqFo",208087],["70_xOneZPmc",197901],["y5mkdjG9xtA",182975],["vl1OEbharXY",167708],["e7MHObyR5ZY",158234],["JoWrVO47-Xs",133951],["MDZZG7ZuYAQ",118606],["kkwXVExCjg4",110671],["CxhFcC1bMRc",106765],["iTlr3H70dkI",101484]]
  .map(([id,recorded],rank)=>{
   const latest=snapshot?.views?.[id];
   return {show:showsById.get(id),views:Number.isSafeInteger(latest)&&latest>=0?latest:recorded,rank};
  }).filter(({show,views})=>show&&inRotation(show)&&views>=100000)
  .sort((a,b)=>b.views-a.views||a.rank-b.rank).map(({show})=>show);
 if(hits.length&&!lineup.some(c=>c.n===448||c.former===448)){
  lineup.push({n:448,kind:'category',name:'Greatest Hits',
   hint:'Dial HIT · Claudia originals with 100,000+ lifetime YouTube views',shows:hits});
 }
 // LUV on a phone keypad. Keep the original rows and each film’s eligibility.
 const luv=[
  'VwCxiTVqrqY','LwFjXyjbsyk','khEoMchxiGI','JYD3fRPdOUI','TtkxQV1a0h0',
  '8vIMTMwqH0E','HCVQ6i75d_g','xE7--ZszSzI','Cf7e6EE3jeg','SiqugjPkEEs','J3K5YDYEEMc'
 ].map(id=>showsById.get(id)).filter(Boolean);
 if(luv.length&&!lineup.some(c=>c.n===588)){
  lineup.push({n:588,kind:'category',name:'Love as a Service',
   hint:'Dial LUV · AI girlfriends, AI wives and the price of forever',shows:luv});
 }
 // WAI spells 924 on a telephone. Curate whole performances from the dial
 // without duplicating catalogue rows, shorts or similarly named originals.
 const wai=['1oEPRGE4S7w','1IqUmnq3mJ4','fl4ibeHnCPI','1LxhIJyIIgM','Z6_ENp_fO_Y']
   .map(id=>showsById.get(id)).filter(Boolean);
 if(wai.some(x=>x.id!=='Z6_ENp_fO_Y') && !lineup.some(c=>c.n===924)){
  lineup.push({n:924,kind:'category',name:'Working as Intended',
   hint:'WAI covers and the original by Telosapien',shows:wai});
 }
 addLibrary(lineup,showsById);
 addFriends(lineup,showsById);
 window.CTVGallery?.install(lineup,showsById,inRotation);
 addExecutive(lineup,showsById);
 addLanguages(lineup,showsById);
 // A single existing public remix introduces the maker's own channel.
 const reply={id:'GWNNDL66Kgg',title:'Data × Seven of Nine — Right of Reply',seconds:348,
  by:'Deckwave',handle:'@deckwave-app',note:'Original music and picture by WickedAI'};
 if(lineup.some(flagship)&&inRotation(reply)){
  lineup.push({n:300,name:'Free Preview',kind:'category',preview:true,
   hint:'Right of Reply · DECKWAVE.FM × WickedAI',keywords:'Half Million Club premium preview Star Trek remix',shows:[reply],requests:[]});
 }
 if(lineup.some(flagship))addWickedStations(lineup);
 addClassics(lineup);
 addDial(lineup,showsById);
 if(!res.ok)throw Error('Schedule unavailable');
 const data=(await res.json()).filter(x=>inRotation(x)&&showsById.has(x.id));
 consolePanel?.programme(showsById);
 if(!data.length||!data.every(x=>tv.valid(x.id)&&Number.isInteger(x.seconds)&&x.seconds>0))throw Error('invalid schedule');
 const house={n:63,kind:'feature',name:'Channel 63',hint:'An hour from the switchboard to last call',shows:data,
  requests:['XWq-simOvvs','OsGSt8TvM80'].map(id=>requests.get(id)).filter(Boolean)};
 // Apply the same allocation to stations built locally above.
 bank=[house,...lineup.filter(c=>{
  if(!protectedNumber(c.n)||emDash(c))return true;
  if(c.n===1701||c.n===1989)return premium(c);
  return c.kind==='classic'&&c.n!==2014;
 })];
 if(!bank.every(c=>c.kind==='guide'||c.shows.length&&c.shows.every(x=>tv.valid(x.id))))throw Error('Invalid channel');
 setupOrder(snapshot);
 bank.sort(compareChannels);
 // One dial entry per station. Old bookmarks and exact number searches
 // resolve to the new number without creating extra channels or repeat plays.
 for(const c of bank)byNumber.set(c.n,c);
 for(const c of bank)if(c.former!=null&&!protectedNumber(c.former)&&!byNumber.has(c.former))byNumber.set(c.former,c);
 el('total').textContent=String(bank.length);
 // Preserve additional bookmarks after a second move, without shadowing a live station.
 for(const c of bank)for(const n of c.aliases||[]){
  if(Number.isInteger(n)&&!reserved.has(n)&&!protectedNumber(n)&&!byNumber.has(n))byNumber.set(n,c);
 }
 star=bank.find(flagship);
 if(star){
  el('clubBrowse').onclick=()=>browse('all','Half Million Club');
  locateClub();
  compactClub.addEventListener('change',locateClub);
  for(const button of document.querySelectorAll('.club-channel')){
   const channel=byNumber.get(Number(button.dataset.channel));
   button.hidden=!channel||!(channel.preview||premium(channel));
   button.disabled=!channel;
   button.onclick=()=>{
    if(active!==channel||idx<0){selectChannel(channel,true);reveal();return}
    const guide=el('guide');
    guide.focus({preventScroll:true});guide.scrollIntoView({block:'nearest'});
   };
  }
 }
 buildDial();
 el('browse').onclick=el('channel').onclick=browse;
 el('search').oninput=draw;
 el('close').onclick=()=>el('directory').close();
 for(const b of el('tabs').children)b.onclick=()=>{
  if(b.dataset.kind!=='open'&&/^(ccby|ccby40|cc0|cczero|publicdomain|creativecommons|creativecommonsattribution|creativecommonszero|openfilms)$/.test(normalize(el('search').value)))el('search').value='';
  filter=b.dataset.kind;draw()
 };
 el('lower').onclick=()=>change(-1);el('higher').onclick=()=>change(1);
 el('now').onclick=showNow;
 const bellIndex=house.shows.findIndex(x=>x.id==='s8Fh_LgNX3A');
 const playBell=()=>{
  if(bellIndex<0||denied.has('s8Fh_LgNX3A')){window.open('https://youtu.be/s8Fh_LgNX3A','_blank','noopener');return}
  if(!mini&&!inBreak&&list[idx]?.id==='s8Fh_LgNX3A'){reveal();return}
  selectChannel(house,true,bellIndex);
 };
 el('bell-direct').onclick=playBell;
 el('start').onclick=()=>{if(mainChannel())playBell();else start(onAir,0,0,1,true);showNow()};
 el('return').onclick=el('tune').onclick=()=>manual(()=>{
  if(active.preview){selectChannel(star,true);return}
  if(list[0].id===friendsFilm){start(1);return}
  if(!mainChannel()){start(Math.floor(Math.random()*list.length));return}
  const s=slot();
  if(!s.gap)start(s.i,s.at);
  else if(enabled){handoff.finish();idx=s.i;paint(idx);playSpots(afterFilm(idx),idx+1,s.at-list[idx].seconds)}
  else start(s.i+1);
  showNow();
 });
 el('off').onclick=stop;
 el('back').onclick=()=>manual(()=>start((idx<0?onAir:idx)-1,0,0,-1));
 el('forward').onclick=()=>manual(()=>active.preview?selectChannel(star,true):start((idx<0?onAir:idx)+1));
 el('random').onclick=randomFilm;
 el('restart').onclick=()=>moveWithin(0);
 el('rewind').onclick=()=>moveWithin(-10);
 el('ahead').onclick=()=>moveWithin(10);
 setupSpots();
 const params=new URL(location.href).searchParams;
 const n=Number(params.get('ch'));
 const target=byNumber.get(n)||house;
 selectChannel(target.kind==='guide'?house:target);setInterval(tick,1000);
 for(const b of document.querySelectorAll('button:disabled:not(.show)'))b.disabled=false;
 positionInFilm();
 if(port){joinMini();return}
 if(target.kind==='guide'){
  const address=new URL(location.href);
  address.searchParams.set('ch','5');history.replaceState(null,'',address);
  el('directory').addEventListener('close',()=>{
   const u=new URL(location.href);
   if(u.searchParams.get('ch')==='5'){u.searchParams.delete('ch');history.replaceState(null,'',u)}
  },{once:true});
  browse('guide');
 }
 else if(params.get('random')==='1')randomFilm();
 else if(params.get('q')==='classic')browse('classic');
 else if(['certified','1831'].includes(params.get('q'))){
  browse();el('search').value=params.get('q');draw();
 }

}
init().catch(e=>{console.error(e);notice('Guide unavailable. Reload the station or open YouTube above.')});
