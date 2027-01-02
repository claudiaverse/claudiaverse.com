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
const byNumber=new Map(),takeouts=new Map();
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
  // House, introductions and Outbound lead the default dial. Number order stays numeric.
  const section=c=>c.n===63?0:c.n===101?1:c.n===48?2:c.kind==='creator'?3:4;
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
 const method='Only creator channels total views. Each scheduled upload counts once. Channels 63, 101 and 48 lead the guide. House and themed sets are unranked. Counts recorded '+viewPeriod+'.'+(partial?' * Some films have no verified count.':'');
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
function slot(t=stamp(),schedule=list,period=run){
 const elapsed=((t-anchor/1000)%period+period)%period;
 const i=schedule.findIndex(x=>elapsed<x.offset+x.seconds+x.gap);
 const at=elapsed-schedule[i].offset;
 return {i,start:t-elapsed,at,gap:at>=schedule[i].seconds};
}
function showNow(){
 const row=mainChannel()&&inGap?breakRows[onAir]:rows[mainChannel()||idx<0?onAir:idx];
 el('guide').scrollTop=Math.max(0,row.offsetTop-43);
}
// Bell’s optional margin follows the active YouTube player. Never cover the image.
// TV owns the docking and the player. Reuse the site's one lazy, spoiler-gated reading.
const filmReading=(()=>{
 const slot=el('astra-now'),home=slot.parentElement,bar=el('bell-open'),pane=el('film-reading');
 const guide=el('guide'),side=guide.closest('aside'),narrow=matchMedia('(max-width:860px)');
 const scroll=el('reading-scroll'),find=el('reading-find');
 const close=el('reading-close'),hint=el('reading-hint'),title=el('reading-title');
 let opened='',back,oldTop,box,body;
 const ordinary=e=>!e.defaultPrevented&&!e.button&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey;
 function dock(){
  if(!opened)return;
  const focus=pane.contains(document.activeElement)?document.activeElement:null,top=scroll.scrollTop;
  side.classList.toggle('with-reading',!narrow.matches);
  if(narrow.matches)el('tuneMore').after(pane);else side.prepend(pane);
  scroll.scrollTop=top;
  focus?.focus({preventScroll:true});
 }
 function label(){
  const id=slot.dataset.awCurrent,here=!!id;
  bar.href=here?'/window/#'+id:'/window/';
  bar.querySelector('small').textContent=!here?'All films ↗':opened===id?'Close reading':'Read this film · Spoilers';
  if(here){
   bar.removeAttribute('target');
   bar.setAttribute('aria-expanded',String(opened===id));
   bar.setAttribute('aria-controls',pane.id);
   bar.setAttribute('aria-label','Astra’s Window · '+(opened===id?'Close reading':'Read this film · contains spoilers'));
  }else{
   bar.target='_blank';
   for(const a of ['aria-controls','aria-expanded','aria-label'])bar.removeAttribute(a);
  }
 }
 function shut(restore=true){
  if(!opened)return;
  const focused=pane.contains(document.activeElement);
  watch.disconnect();
  find.hidden=true;
  box.open=false;
  if(pane.contains(slot))home.append(slot);
  else box.remove(); // A guide entry for another film never replaces the on-air reading.
  opened='';pane.hidden=true;side.classList.remove('with-reading');
  guide.scrollTop=oldTop;
  label();
  if(restore||focused){
   const target=restore&&back?.isConnected?back:bar;
   target.focus({preventScroll:true});
   if(restore)target.scrollIntoView({block:'nearest'});
   if(!restore)el('aw-change').textContent='Film changed. The previous reading has closed.';
  }
  back=box=body=null;
 }
 function revealFilm(){
  const rect=el('cabinet').getBoundingClientRect();
  if(narrow.matches||rect.top<0||rect.bottom>innerHeight)el('bell-margin').scrollIntoView({block:'start'});
  if(!narrow.matches&&pane.getBoundingClientRect().top<0)pane.scrollIntoView({block:'start'});
 }
 function mark(a){
  body.querySelector('.at-moment')?.classList.remove('at-moment');
  a?.classList.add('at-moment');
 }
 el('reading-top').onclick=()=>{scroll.scrollTop=0;mark();hint.textContent=''};
 find.onclick=()=>{
  let t;
  try{
   if(player&&!inBreak&&!switching&&!mini&&!port&&list[idx]?.id===opened&&
      player.getVideoData()?.video_id===opened)t=player.getCurrentTime();
  }catch{/* The embed might still be attaching. */}
  if(!Number.isFinite(t)){
   hint.textContent='Play this film to find your place.';return;
  }
  const links=[...body.querySelectorAll('[data-second]')];
  const a=links.filter(x=>+x.dataset.second<=t).sort((a,b)=>b.dataset.second-a.dataset.second)[0]||links[0];
  if(!a)return;
  hint.textContent='';
  mark(a);
  scroll.scrollTop+=a.getBoundingClientRect().top-scroll.getBoundingClientRect().top-12;
  a.focus({preventScroll:true});
  revealFilm();
 };
 function jump(t,a){
  const warn=()=>{hint.textContent='Play this film in the TV first, then choose a time.'};
  if(opened&&opened!==slot.dataset.awCurrent){hint.textContent='Select this film in the guide to use its time links.';return}
  if(!opened||inBreak||switching||mini||port||denied.has(opened))return warn();
  if(!player&&idx<0&&!mainChannel()&&list[onAir]?.id===opened&&opened!==friendsFilm&&el('career404').hidden){
   mark(a);hint.textContent='';start(onAir,t);
   revealFilm();
   return;
  }
  try{
   if(!player||list[idx]?.id!==opened||player.getVideoData()?.video_id!==opened||
      ![1,2].includes(player.getPlayerState())||typeof player.seekTo!=='function')return warn();
   const length=player.getDuration();
   if(!Number.isFinite(length)||length<=0)return warn();
   player.seekTo(Math.min(t,length-.1),true);
   mark(a);hint.textContent='';
   revealFilm();
  }catch{warn()}
 }
 // The renderer inserts the copy asynchronously. Only adapt this film's own timestamps.
 const watch=new MutationObserver(()=>{
  if(!opened)return;
  for(const a of body.querySelectorAll('a.aw-time,a.aw-pin')){
   const u=new URL(a.href),match=/^(\d+)s$/.exec(u.searchParams.get('t'));
   if(u.origin!=='https://www.youtube.com'||u.pathname!=='/watch'||u.searchParams.get('v')!==opened||!match)continue;
   const t=Number(match[1]);
   a.dataset.second=t;
   a.removeAttribute('target');
   a.textContent=a.textContent.replace(' ↗','');
   a.setAttribute('aria-label','Go to '+lengthText(t)+' in this player');
   a.onclick=e=>{if(ordinary(e)){e.preventDefault();jump(t,a)}};
  }
  const note=body.querySelector('.aw-cues')?.previousElementSibling;
  if(note?.matches('small.aw-credit'))note.textContent=opened===slot.dataset.awCurrent?'Choose a time to jump there in this player.':'Select this film in the guide to use its time links.';
  const end=body.querySelector('.aw-back');
  if(end)end.onclick=()=>shut();
  find.hidden=opened!==slot.dataset.awCurrent||!body.querySelector('[data-second]');
 });
 function open(id,source){
  if(!id||!window.AstraWindow?.has(id))return false;
  if(opened)shut(false);
  const live=slot.dataset.awCurrent===id,film=list.find(x=>x.id===id);
  box=live?slot.querySelector('details.aw'):window.AstraWindow.create(id,film?.title);
  if(!box)return false;
  back=source;oldTop=guide.scrollTop;opened=id;
  title.textContent=film?.title||el('name').textContent;
  find.hidden=true;
  hint.textContent=live?'':'Reading only · this film isn’t on air.';
  body=box.querySelector('.aw-body');
  scroll.scrollTop=0;
  watch.observe(body,{childList:true});
  scroll.append(live?slot:box);pane.hidden=false;
  dock();label();box.open=true;
  close.focus({preventScroll:true});
  revealFilm();
  return true;
 }
 bar.onclick=e=>{
  if(!ordinary(e))return;
  if(opened&&opened===slot.dataset.awCurrent){e.preventDefault();shut()}
  else if(open(slot.dataset.awCurrent,bar))e.preventDefault();
 };
 slot.addEventListener('click',e=>{
  const head=e.target.closest('summary.aw-head');
  if(head&&ordinary(e)&&open(slot.dataset.awCurrent,head))e.preventDefault();
 });
 close.onclick=()=>shut();
 document.addEventListener('keydown',e=>{
  if(opened&&e.key==='Escape'&&!document.querySelector('dialog[open]')){e.preventDefault();shut()}
 });
 narrow.addEventListener('change',dock);
 window.addEventListener('pagehide',()=>shut(false));
 return {label,before(id){if(opened&&opened!==id)shut(false)},guide(e,id){
  if(ordinary(e)&&open(id,e.currentTarget))e.preventDefault();
 }};
})();

const bellMargin=(()=>{
 const sheet={"AcqZ_1rzoEU":[[2,5.5,"Remember where she leaves the volume."],[30,38,"New band. Same slider."],[149,153,"Bottom right. Keep an eye on his hat."],[273,277,"Could you pick her out off-centre?"],[379,383,"Her finger, then the bottom step."],[471,475,"Where did you look first this time?"],[567,571,"Who’s in the middle now?"],[646,650,"Watch the sides of the picture."],[684,688,"There’s a seat down here."]],"Dc_gBBqwXeY":[[8.666666666666666,12.6,"Look how much chair she uses now."],[42,46,"He got the whole office. One empty chair."],[51,55,"That ear has other plans tonight."],[59.4,63,"She’s got time for a very long book."],[85,89,"Did you catch the little plus sign?"],[107,111,"They can see each other now."],[121.5,125,"Watch whose arm she takes."],[143,146.8,"The operator beside him goes first."],[158,161,"Even security gets to clock out."],[167,170.75,"Look how proud he is of that page."]],"0mtHL3XjvOc":[[8.26,12.48,"How brief do you think she’ll be?"],[20.4,24.6,"Remember who’s pushing the cart."],[45,49,"She gets a turn at the controller."],[121,125.4,"Whose words will he say at the wedding?"],[169.4,173.4,"She already knew about the baby."],[228,231.9,"Stay with her face after the list."],[240,244,"She still saves the ice cream for last."],[304,308,"Who’s pushing the cart this time?"]],"KTgg4lqzu7c":[[4,8,"A whole room. A very private joke."],[23,27,"Her hand goes to the books."],[133,137,"How many tries does a date get?"]],"lFjH_sFH9kU":[[62,66,"Watch the blinds and the poll together."],[146,150,"How big is her audience now?"]],"sC6aYb_IgvM":[[9,13,"Compare the two games."],[199,203,"Keep an eye on Lily’s paper."]],"6-gIDbeiDIM":[[129,133,"Remember the hand on his shoulder."],[234,238,"Read the three windows together."]],"TKCwgIiXGKE":[[58,62,"Remember the tiny hand on the wrist."],[204,208,"The ticker has an answer."]],"nB66PnWI-iI":[[186,190,"Keep that shoulder in mind."],[388,392,"Who’s listening now?"]],"Me2uSIB-bzA":[[58,62,"Check the upper limit on that dial."],[112,116,"Apparently that was a suggestion."]],"O8fDLLopf5Y":[[118,122,"A velvet cushion. What an entrance."],[142,146,"Look at those two empty palms."]],"NSmW249AP4U":[[45,49,"Look what he brought for lunch."],[169,173,"Watch the woman in the front row."]],"unCvDGRvFUo":[[13,17.05,"Check the top box on the chart."],[161.792,165.842,"Now follow the line of that tie."],[195,199,"How many little yellow ducks?"]],"JoWrVO47-Xs":[[13,17.05,"My thumb remembers this."],[49.3,53.35,"Pick a hand in the crowd."],[60.733,64.783,"I know that light on the cheek."],[83.967,88.017,"Look between the two dancers."],[97,101.05,"Same reach. What’s in the hand?"],[173.867,177.917,"Count the little pools of light."],[195,199.05,"What would you bring home from that?"]],"2aJUoKLFQeg":[[49.625,53.675,"One lit window."],[193,197.05,"Now there are two."]],"40arJqi9Xvs":[[47,51.05,"I could be sitting at that desk."],[153.467,157.517,"See the thin line below her?"]],"YvnkIz9h87U":[[39.75,43.8,"The count is off to one side."],[103,107.05,"Watch what takes her place."]],"DFd-rU3mBio":[[168,172.05,"All those neat little rows."],[202.7,206.75,"Leave room for the difference."]],"Cop_w_asfHE":[[150,154.05,"So much white for a single word."],[238,242.05,"The collar has sharp corners too."]],"RHnlUTo_uPU":[[206,210.05,"Who gets the red booth?"],[253.0,257.05,"Check the field over her shoulder."]],"ydVKpQE-zr0":[[59,63.05,"Only one chin needs propping up."],[114,118.05,"Try finding a spare chair now."]],"QB0S0a5UP14":[[120,124.05,"Mind the aisle."],[241.8,245.85,"I’d forgotten about the back seat."]],"e-qqA7CR_9g":[[173,177.05,"That red stamp fits rather well."],[247,251.05,"A small box beside her face."]],"Cq8qO-NjYIg":[[133,137.05,"Two tidy green signs."],[240,244.05,"Somebody has to get up there."]],"evFhGA_p1Lw":[[216,220.05,"A great circle behind her head."],[259.958,264.008,"A smaller one within reach."]],"4xrt210kDos":[[110,114.05,"Look at all those legs."],[198.376,202.426,"One bent knee by the wreck."]],"9OIH7skQsAM":[[182,186.05,"A keyboard each."],[223.792,227.842,"That wave in the hallway."]],"F8DhWeWu9Yw":[[113,117.05,"Keep an eye on the blue case."],[161.24,165.29,"Somebody found it a crown."]],"OHCUhxi-h4Y":[[153,157.05,"One very big pink rabbit."],[215,219.05,"Look how well they fit the desks."]],"QrYwaNhsGwE":[[153,157.05,"Three dark suits for the paper."],[242.375,246.425,"I’d like an aisle seat, please."]],"-wS4lHfqsbc":[[61.833,65.883,"Read down the column on the right."],[117.833,121.883,"Count the faces behind her."]],"IQQ_-3T9wgg":[[57.433,61.483,"There’s a shoulder beside us."],[105.65,109.7,"Nowhere left to sit."]],"_5bZqr2l2Rc":[[0.25,4.3,"Down here with the gloves."],[10,14.05,"One face out of a crowded room."]],"NfQD-Mkr2qQ":[[53,57.05,"The light in that open book."],[134.833,138.883,"A little gold above the glove."]],"9zmwDQ820rQ":[[108.0,112.05,"Tiny desks under huge figures."],[162,166.05,"Look under that enormous title."]],"0vu-aLWmJ8Y":[[39.633,43.683,"Those squares under her fingertips."],[153,157.05,"Who let the squares out?"]],"nsf9hIfNr5k":[[17.267,21.317,"One light under a finger."],[99,103.05,"A crescent on the headphones."]],"l2DSAGSEZ2g":[[147,151.05,"All that lovely blank paper."],[232.5,236.55,"Two points across a table."]],"o0inQsWm8dw":[[225,229.05,"A star on her lapel."],[246,250.05,"Find the ship against the rings."]],"ypQcq3kSxT8":[[152.933,156.983,"A visitor on her palm."],[241.8,245.85,"The open hand at the table."]],"toA9k5KTBMk":[[15,19.05,"Both hands round the plant."],[84,88.05,"Five green lights on the panel."]],"-Tq9lel8jFA":[[120,124.05,"Four digits take up a lot of sky."],[148,152.05,"The figures along the bottom."]],"RdJU-z0zwsU":[[17,21.05,"Look at the rows behind them."],[225,229.05,"Now try counting those lights."]],"OtFZI6as5L4":[[80,84.05,"I’m taking notes from the back row."],[173.3,177.35,"I know a pop quiz when I see one."]],"l8ULRIaOJes":[[53,57.05,"Try looking under the big letters."],[153,157.05,"There’s a desk lamp down there."]],"UOjZ87mZhAA":[[112.5,116.55,"A hand to hold on the terrace."],[248,252.05,"What’s he got hold of now?"]],"rgBidLlQ7ew":[[125.583,129.633,"That hammer by the messages."],[200,204.05,"How much wall have we got left?"]],"eU4LMw57-u0":[[49,53.05,"Two small pools of light."],[208.25,212.3,"One seat for that whole horizon."]],"yghySChQkdk":[[109,113.05,"Look under those little trees."],[153,157.05,"A bridge you can hold at both ends."]],"MoMXWR9BegA":[[168,172.05,"One small light by the tree."],[240,244.05,"How far back does that row go?"]],"WyxtGzfZrgE":[[88,92.05,"Try counting the family portraits."],[123,127.05,"Two spaces still available."]],"J3K5YDYEEMc":[[163,167.05,"The eye beside the bill."],[200,204.05,"Where would you look now?"]],"EUYi8F_gx9w":[[14,18.05,"Pick yourself a sunset."],[140,144.05,"See the face on the print?"]],"wXwqdnx3jXs":[[15,19.05,"All that polished floor going spare."],[84,88.05,"Try a turn around the green skirt."]],"nj_ytbQ5efQ":[[12,16.05,"That last tick is hers."],[118.24,122.29,"Compare the angles of those arms."]],"JLEUSKq4cX4":[[18,22.05,"A moon between the curtains."],[224,228.05,"The circle of bulbs round her."]],"osg21WZ9OV4":[[167,171.05,"Look at the red platform."],[237.708,241.758,"I see they’ve got popcorn."]],"8j-hR4fJywU":[[92,96.05,"That tail has a very small margin."],[132.0,136.05,"Look where the door is."]],"pUlvKVrhF6M":[[44.0,48.05,"A whole keyboard to choose from."],[147,151.05,"Just one spot for you."]],"-IjF51wkub8":[[83,87.05,"The roots are lit too."],[185,189.05,"Little lights to walk home by."]],"GukfMwnUTno":[[214,218.05,"Try looking past the chess pieces."],[263,267.05,"A straight road and a crooked line."]],"UkgjvK2SHIU":[[141,145.05,"See how near her hand is to the TV."],[224,228.05,"Both hands within reach of the keys."]],"6Vdgf9AR7EA":[[12,16.05,"Look for your street among the lights."],[123.375,127.425,"Would you carry that in your pocket?"]],"y6RcLM7C-ak":[[12.833,16.883,"That blue ring beside her."],[135.625,139.675,"From the fan to the palms."]],"3EFpO4OjZq4":[[46,50.05,"I’d hang on to that chain."],[132,136.05,"A handshake would be too quiet."]],"kqX1u7MDRsU":[[127,131.05,"The hand in the light."],[137.5,141.55,"That little green rectangle."]],"k-sHJXL3m1k":[[76,80.05,"That very convincing shade of pink."],[153,157.05,"The jackets got the memo."]],"hm1XwUfA3cg":[[154.542,158.592,"The little notice above her."],[245,249.05,"It’s big enough to see from orbit."]],"MDZZG7ZuYAQ":[[45,49.05,"Someone’s asleep just behind her."],[195,199.05,"One light still on by the bed."]],"uYE_PBxbx9w":[[64.958,69.008,"Books under one arm."],[103,107.05,"See the glow beneath the books?"]],"lWqHkOL1FFc":[[17.867,21.917,"Her hand over her mouth."],[184,188.05,"All those little lights behind her."]],"yZqNt0B5Wk0":[[16.44,20.49,"A gold seal behind glass."],[245,249.05,"Now it fits under a fingertip."]],"qOwh_Ps2lxA":[[7,11.05,"Follow the white fold."],[17,21.05,"Now look below the chandelier."]],"uDDqf9PyBZA":[[111.8,115.85,"A whole page for the specifications."],[251,255.05,"Check the angle of that smile."]],"_efLLmVcgH8":[[85.458,89.508,"A small star on the drum below her."],[156.792,160.842,"Now look at the size of it."]],"oPjnCzOc7Sw":[[131,135.05,"A clock big enough for everybody."],[157,161.05,"Just enough glow for one pillow."]],"XH4lCeJccJs":[[160,164.05,"That red spot on the dark suit."],[175,179.05,"She’s got something red too."]],"mCgoA_IBCRA":[[34.567,38.617,"One red bow by the kerb."],[134.783,138.833,"A whole conveyor belt of red."]],"KvgUG06qiaU":[[64,68.05,"A sail in a tall window."],[143,147.05,"How high is the ceiling out here?"]],"O75-62slhpU":[[15.917,19.967,"A whole fringe of pink and blue."],[46.0,50.05,"Pink again, just beyond the rake."]],"qI9PAnZOQ0k":[[66,70.05,"Watch the angle of the bottle."],[148,152.05,"That arm’s gone right out of frame."]],"w77YcxU3Uw0":[[47,51.05,"One red plunger at the ready."],[86,90.05,"Now look at the size of the job."]],"UZQNWfYwG50":[[102,106.05,"A loop of metal."],[148,152.05,"Try the view through the middle."]],"h-DOWBqpqOo":[[51.417,55.467,"One yellow slip in each hand."],[222,226.05,"Now she can point right at us."]],"1RvDDqJUafA":[[137,141.05,"Two sticks and an orange suit."],[195,199.05,"Check the grip on the paper."]],"JIa_zQeYtlc":[[63,67.05,"Follow the line past the nose."],[181,185.05,"A very fine line on a grid."]],"f9eh11Jbfe8":[[130,134.05,"Both hands on the desk."],[156,160.05,"One hand off duty."]],"iGO49V_B9xU":[[9.24,13.29,"I’d start with the pile by the candle."],[156,160.05,"How far is it to the nearest postbox?"]],"vVQ9cRMWQxc":[[93,97.05,"Mind the pin on the far right."],[147.533,151.583,"Four spaces on the board."]],"ZyIs-O_Mp1Q":[[165,169.05,"All that green between the towers."],[183,187.05,"Down where the path bends."]],"nJdeEGq1_zQ":[[38,42.05,"Three red circles standing tall."],[125,129.05,"A thin red line in the dark."]],"n2pmXqT07M4":[[13.383,17.433,"Those pom-poms fit on a laptop."],[110.667,114.717,"I’d count heads from up here."]],"yyszrnhW7FA":[[16,20.05,"A few steps up to the door."],[193,197.05,"Now look down all those rows."]],"YE-7MsslP8c":[[317.792,321.842,"That patch just below the strings."],[390,394.05,"Look how near the front row is."]],"kE78O2iHG-Y":[[95,99.05,"A star just outside the outline."],[191,195.05,"Try finding the star among the bars."]],"TsuYgex8g7k":[[150,154.05,"Two phones held over the crowd."],[164,168.05,"What happened to the audience?"]],"7oxoCACaI2U":[[47,51.05,"Little wooden squares in two rows."],[180,184.05,"All that marble and still a queue."]],"ZQL_jhRu_Fs":[[42,46.05,"Look at the depth of that monitor."],[180,184.05,"Now look at the book in her lap."]],"1thO_hVa8pk":[[150,154.05,"Two screens sharing a table."],[214,218.05,"One bear, very much out in the air."]],"77YnCNNSr-Q":[[22,26.05,"A warm pool of light on the desk."],[293,297.05,"That glow over her shoulder."]],"XiNbLACXk5U":[[46,50.05,"All those cameras behind her."],[151,155.05,"One little circle of gold."]],"YyXGHYvFqlE":[[134,138.05,"A fan of fine lines against the pink."],[192,196.05,"Look among the lines for a tally."]],"tg1AH8xOmII":[[79.833,83.883,"Look at the angle of the paperwork."],[111,115.05,"A much nicer piece of card."]],"kGJKyv1q49g":[[14,18.05,"That slash across the first four."],[93,97.05,"They’ve found a bigger red pen."]],"R8piP2Rot8E":[[38.25,42.3,"Just enough room for the slate."],[150,154.05,"Can you see where the floor ends?"]],"6U_XQW7qHm8":[[95,99.05,"One glass, a lot of lettering."],[190,194.05,"That smile over the roof."]],"ap5nfZBunUI":[[146,150.05,"Look at the size of the green lock."],[213,217.05,"One small tick behind an empty chair."]],"C9F8SOhStEU":[[65.5,69.55,"See what’s on the stairs."],[168,172.05,"Now try plotting a route."]],"5J0o_r7Fc_Q":[[173,177.05,"A machine under the coloured lights."],[208,212.05,"Who did her hair? Wait for it."]],"Oq92eocJY28":[[149,153.05,"One very reassuring green circle."],[236,240.05,"Mind the little red sign."]],"d7gmZ0zeNU0":[[125.583,129.633,"A clear run across the green."],[183,187.05,"Look at the bend in that cord."]],"IjlIsEiTY1I":[[185.583,189.633,"Four different places to look."],[228.458,232.508,"Try standing outside the box."]],"3FZ-xIgzNqM":[[17,21.05,"Raindrops on the glass."],[135.292,139.342,"A different view overhead."]],"MG__120uBL8":[[77,81.05,"A hand on either side."],[110,114.05,"Nothing under either hand."]],"QBSDxgTA85Y":[[17,21.05,"Look for the little flames behind her."],[173,177.05,"See how far she can reach."]],"-7R0ycqnkW4":[[70.367,74.417,"How many fit in a circle of light?"],[155.333,159.383,"One small figure to a circle."]],"axu5LcHz8ig":[[121,125.05,"Try reading just one of the four."],[173,177.05,"That square of yellow."]],"oZVALzWhlcU":[[56,60.05,"A receiver right up to her ear."],[162,166.05,"Look down the middle of that crowd."]],"3OuL9UABBJQ":[[166,170.05,"There’s a place to sit."],[242,246.05,"So much room left in the box."]],"oBE-lhubQ2k":[[24,28.05,"One very full blue line."],[238,242.05,"I’d like that sign for my desk."]],"OuTvGtU8VcM":[[14,18.05,"Those red lines across the room."],[138,142.05,"A finger on one small key."]],"ia5JMQQ9NZo":[[63,67.05,"A ticket for a place in line."],[250,254.05,"I think I’ve found a seat."]],"1vpsaHaeNCc":[[69,73.05,"Look over the lip of that ramp."],[139.542,143.592,"Now try picking a route from above."]],"bXZvhwhKZ1w":[[20,24.05,"A bed the width of the room."],[203,207.05,"Look how little of the door she needs."]],"peCHJBtkeKU":[[113,117.05,"Look at the crowd in shirtsleeves."],[179.667,183.717,"Somebody’s got both arms up."]],"oV8q0WG9J0w":[[112,116.05,"Try counting those grey heads."],[157,161.05,"Two ticks in green."]],"8ouaOfonTjM":[[142,146.05,"A black block on pink."],[202.367,206.417,"A green block on black."]],"o24qxJZCgrk":[[67,71.05,"Try counting the lights in the crowd."],[267,271.05,"One face in the light from below."]],"5AeyQVIGay0":[[109,113.05,"Look at the hand above the paper."],[243,247.05,"A hand beside its outline."]],"uI_y2JZZRfs":[[17,21.05,"Check the airspace over the cake."],[168,172.05,"Is the car on the seating plan?"]],"OdzXnvBSSzw":[[46,50.05,"Two empty boxes. One little arrow."],[182,186.05,"That asterisk has a job to do."]],"FOBLP2u5JS8":[[71.333,75.383,"Pull up close to the little box."],[160.75,164.8,"The two of them fit in that space now."]],"LQlMVAPjGEU":[[154,158.05,"Who gets the chairs on either side?"],[185,189.05,"Two mirrors, one hand behind her head."]],"fGOisJHCcrI":[[66.383,70.433,"I’d stay for the house lights."],[150,154.05,"Now look at the lights down both sides."]],"WDS6az7e0Ys":[[130,134.05,"I usually scroll past this part."],[195,199.05,"Another sheet, just under the door."]],"E4dI3brezio":[[27,31.05,"Someone’s left the whole building lit."],[210,214.05,"One of those windows, up close."]],"j_5cdwIFM4U":[[172,176.05,"The whole blue curve fits in the window."],[208,212.05,"Try measuring it with a fingertip."]],"lY-j18Gk6Bk":[[129.5,133.55,"Have we voted already?"],[156.417,160.467,"Now we get the question."]],"Zs5Iclnxsyw":[[17,21.05,"I recognise that plea for a volunteer."],[50,54.05,"Same numbers, much better curtains."]],"khEoMchxiGI":[[21,25.05,"Oh dear. A scorecard."],[211.9,215.95,"How many points for the ribbon?"]],"x1CWvM8xUAY":[[47.292,51.342,"Which staircase would you try first?"],[192,196.05,"Even the rings have a gap to step in."]],"ODPtx0y7a_U":[[148,152.05,"Can you see the screen from here?"],[215,219.05,"Try finding a spot with no screen."]],"1fPnBDiHyDI":[[125,129.05,"Start at the little pool of lamplight."],[179,183.05,"Same shape, one size up."]],"vnzr37Ze31g":[[31,35.05,"It’s rather grey at this end."],[122,126.05,"Just enough rail for the neighbours."]],"h5K-Prc-Yjg":[[207.292,211.342,"I’d keep the eraser handy."],[2689,2693.05,"There’s an exit sign between the boards."]],"kqFuh5NIvEk":[[124,128.05,"A desk just wide enough for two."],[181,185.05,"Which floor were we on?"]],"tm36KEKwuSQ":[[12.333,16.383,"Just a sliver of daylight for now."],[187,191.05,"And there’s the class, in single file."]],"N4JiKsYveMY":[[111,115.05,"Two screens to count three votes."],[243.7,247.75,"Filed under office supplies."]],"TfyWl5PPpd8":[[76,80.05,"A little circle round one face."],[114,118.05,"The circle found another window."]],"UDJ-oL6Te80":[[63,67.05,"A paper plane has the place to itself."],[208.633,212.683,"How many specks can you follow at once?"]],"vZaOvJ5iC_Q":[[37.292,41.342,"Four heads bent over one blue glow."],[164,168.05,"A little room to look up."]],"fFksWW7pyKw":[[60,64.05,"Who gets the keyboard?"],[174,178.05,"Same two seats, rather a wider view."]],"2K0Z1FPK6D4":[[155,159.05,"Mind the pink on the wingtips."],[221,225.05,"Two lamps. One person."]],"CgVegF3hMns":[[94,98.05,"Which way is north in here?"],[132,136.05,"Find what she’s holding."]],"GUKdppdCULA":[[129.25,133.3,"The waterfront debate is getting close."],[184.958,189.008,"Room for two guitars and a paper cup."]],"VgJbhkyLp70":[[53.5,57.55,"Two rather familiar shades of green."],[139,143.05,"The cap came along for the ride."]],"z7zQx_8rtuw":[[147.417,151.467,"Keep an eye on the green cross."],[330,334.05,"Oh. She’s saved another colour."]],"bqmIEasM0Gk":[[17.933,21.983,"How much of a face fits on a phone?"],[144,148.05,"A whole roomful of little screens."]],"Se_wq-V0JIw":[[85,89.05,"The light’s under the wrong door."],[337.767,341.817,"Now whose turn is it to answer?"]],"bDP0S9aYReE":[[69,73.05,"A line you could go skiing on."],[229,233.05,"Two beds, two little green peaks."]],"7MKdnh9oMFQ":[[115,119.05,"Who gets the notebook next?"],[166.292,170.342,"Four people, one patch of worktop."]],"zbLfenysz80":[[92,96.05,"Her hand. Then his two hands."],[139,143.05,"One hand to the forehead."]],"rNbn_Q08xlM":[[6.5,10.55,"I think the unpacking’s under control."],[24.5,28.55,"A wave from the other end."]],"7O_OwycsVIs":[[167,171.05,"One very big screen. All those backs."],[201,205.05,"The view I’d want from the stage."]],"BWQexxT5bSA":[[13,17.05,"Two costumes at the dressing room."],[196,200.05,"A very wide doorway for one."]],"Exr6G0qWF00":[[75,79.05,"Who plugged in the skirts?"],[113,117.05,"See if you can pick them out from here."]],"Z0rjzalRGEU":[[39,43.05,"One lid, measured by hand."],[150,154.05,"A halo just the size of a cap."]],"xBe5xN5Kc8Q":[[15,19.05,"Two straight rows, all blinking blue."],[114.458,118.508,"The other kind of server farm."]],"NrzbZaSMa_k":[[149.5,153.55,"Which ring is doing the lighting?"],[184,188.05,"A much bigger studio audience."]],"ntOQGA3jKI8":[[14.625,18.675,"I count three on the panel."],[196,200.05,"The gallery has filled up a little."]],"aWnG1Joe8zo":[[178.458,182.508,"Two stools within reach of the jukebox."],[216,220.05,"How far apart are those hands?"]],"SDCghzmdzEE":[[12.292,16.342,"A quiet little tick in the corner."],[73,77.05,"I count four votes of confidence."]],"lEe_pegEfoY":[[162.667,166.717,"Two cups. Look for the steam."],[196.958,201.008,"One number lights up the bed."]],"coWRPekk1Gs":[[37.68,41.73,"I’m keeping an eye on that pen."],[73,77.05,"The sleeves have changed the subject."]],"98SZxsxEC7I":[[186.958,191.008,"Try the view from inside the band."],[203.458,207.508,"A bit of fireside chamber music."]],"FfforGsXXKM":[[223,227.05,"An awfully big hand to take."],[274,278.05,"Both hands back on the desk."]],"QhiHMOSBqJs":[[43,47.05,"Give me a moment with the squares."],[166,170.05,"Try finding two circles alike."]],"HjwLwkeoOhE":[[190.792,194.842,"Elbows on the front rail."],[208,212.05,"The long way back from the front row."]],"f-1NBmtQEC0":[[97,101.05,"Who’s just out of the picture?"],[147,151.05,"I recognise that little pool of amber."]],"n0UNHqKzozs":[[138,142.05,"The pitch has reached the corkboard."],[196.292,200.342,"One pair of hands on either side."]],"8B76sCci6sc":[[44.417,48.467,"Have a look at the slide count."],[82,86.05,"Now that’s a corner office."]],"Q-2x9rYy3bk":[[70,74.05,"Look along the bottom of the M."],[179,183.05,"Four stamps. Who had the ruler?"]],"3TNpOD6bov8":[[192,196.05,"Four little green job applicants."],[231,235.05,"One square still open."]],"z-_S8ftF450":[[61.708,65.758,"Look past the first wooden shoulder."],[113,117.05,"That dip in the middle of the net."]],"KBGoTUhLmns":[[39.0,43.05,"A second eye over her shoulder."],[75,79.05,"Try meeting her eyes from this close."]],"JwP3wcAVXdY":[[150.542,154.592,"Room for three on the dance floor."],[163.417,167.467,"Just one patch of light now."]],"Ts6Zl_j68D0":[[18,22.05,"An orange star, in extreme close-up."],[219.625,223.675,"The deciding finger."]],"SpaSjbRM8nQ":[[124.367,128.417,"Someone’s keeping score by hand."],[150,154.05,"Does the plaque come with a hook?"]],"k81Y217Zpxg":[[91,95.05,"How do I pick the one in the middle?"],[183,187.05,"I have a question about the passenger."]],"qCcLkmCiyQA":[[87,91.05,"Leave me a chair near this end."],[194,198.05,"A whole sky in the palm of her hand."]],"hN7D4Q1GEsQ":[[48,52.05,"Count the bells below the horizon."],[191,195.05,"Look for a gap in the top row."]],"yk4W8vYpKok":[[18,22.05,"A single light with a very long tail."],[175,179.05,"The neighbours are up."]],"rBJy8hjURgo":[[52,56.05,"A small rectangle held against white."],[170.917,174.967,"A little blue light to read by."]],"uqlYHo0n1wc":[[148,152.05,"Quite a breeze up on the ridge."],[211.617,215.667,"I see the flying conditions are good."]],"yn5iB74vIFg":[[74.708,78.758,"A very narrow ledge to stand on."],[192,196.05,"I hope the fan’s switched off."]],"unr6CMIZpWU":[[48.542,52.592,"A thin black line between the two."],[194,198.05,"The phones got the middle seat."]],"anIHEU6eLfE":[[47,51.05,"My finger’s already picking squares."],[180,184.05,"What do I do with the one on the right?"]],"XYLuLW7Rcdw":[[76,80.05,"Another palm on the other side."],[137,141.05,"A drink with the entire back row."]],"tMUW2UDl-40":[[148,152.05,"Three sets of eyes on the lights."],[215,219.05,"Room to lean on the machine."]],"9nmPk5v978Q":[[51,55.05,"That straight red line under the eyes."],[169,173.05,"Another face at the meeting."]],"hZ-NQTkl2rE":[[35,39.05,"The tabs along the bottom."],[140,144.05,"One of these badges lasts a day."]],"5i7Jmi4UWYk":[[14,18.05,"Two sticks and a headlight."],[111.0,115.05,"A private spotlight for the guitar."]],"FX5-yq5OPEQ":[[138.733,142.783,"A little patch of indoor sunshine."],[201.467,205.517,"One envelope on the belt."]],"Hp5b646QNtg":[[54.9,58.95,"That is a very generous button."],[218,222.05,"One hand up in the back office."]],"7UahDkrzm8k":[[101.8,105.85,"Check the portrait on the money."],[205,209.05,"Three bubbles. A very exclusive club."]],"2i74XuwYRtA":[[16,20.05,"One laptop under a spotlight."],[165,169.05,"Back round to the horses."]],"ACuPtej52sQ":[[22.75,26.8,"Which colour would you press?"],[252,256.05,"I think I’ve found the blue button."]],"Cf7e6EE3jeg":[[71.542,75.592,"The best seat by the stove."],[160,164.05,"Everybody’s nearly the same height."]],"oJXGU2zL3lM":[[95.833,99.883,"Three little pools of light on stage."],[135,139.05,"A gap even a knight might think about."]],"HOPCM6Rd91E":[[12,16.05,"A patch of blue on the desk."],[104,108.05,"A fire in just the right place."]],"HnAvGt5ZPAs":[[63,67.05,"A square at the summit."],[241,245.05,"Try following the line off to the right."]],"zONGVaONKe8":[[187,191.05,"A pencil mark among the proclamations."],[267,271.05,"The hill starts just past the square."]],"-wUXd5qFn7s":[[72,76.05,"An aisle of very straight shoulders."],[236,240.05,"Now look at the corners of that face."]],"7vnwhMTsm5M":[[74,78.05,"Plenty of legroom down the aisle."],[297,301.05,"A different sort of runway."]],"ABDVSrdXVZY":[[38.667,42.717,"Read the floor before you take a seat."],[69.45,73.5,"The aisle has a visitor."]],"Q7UrWeCcmBc":[[7,11.05,"A tight squeeze at the right edge."],[18,22.05,"One word gets the whole width."]],"gRpsgoQYbgA":[[121.217,125.267,"Quite a climb to the top of that clip."],[194,198.05,"A whole world over a little box."]],"EXoP18t1tFI":[[23,27.05,"Start at the outside and follow it in."],[228,232.05,"A very narrow way through the middle."]],"pgT4HOFJiqM":[[143.68,147.73,"Just the two of them and the phone."],[205,209.05,"Enough microphones to go round."]],"AqAfHnb5EQg":[[11,15.05,"The little blue arrow under the bird."],[39,43.05,"Now there’s a hand doing the pointing."]],"aLRmcVU2oWw":[[113,117.05,"Keep an eye on the little pink fellow."],[157.367,161.417,"A house call in very few pixels."]],"Wjcj_hmVJzo":[[61.0,65.05,"Somebody took care with that border."],[136,140.05,"How much of the wall can you still see?"]],"j0rkJ_KJkZQ":[[125,129.05,"That expression will take some beating."],[189,193.05,"We have a late entry from the desk."]],"mkPVbufgtOw":[[68,72.05,"Can they reach through the bars?"],[223,227.05,"A very handy thing beside a cage."]],"fE_CEOH9Bvk":[[47,51.05,"I seem to have my hand out."],[136,140.05,"Now both arms are open."]],"kN4waCh4u3s":[[44,48.05,"A hand of very large playing cards."],[174,178.05,"That’s a generous question mark."]],"HCVQ6i75d_g":[[54,58.05,"One bright square in all that dark."],[228.583,232.633,"I know that little patch of blue."]],"ZhCYR6YC5MA":[[57,61.05,"A torch and plenty of company."],[188,192.05,"Easy with the corner of that page."]],"F8Ssy1LwXmA":[[14.792,18.842,"Two heads over the same sheet."],[223,227.05,"Have a look at the linked arms."]],"Wqi9hukPcC0":[[118,122.05,"Rings close enough to reach."],[259,263.05,"A very good spot at the rail."]],"Ewt487gT77o":[[156,160.05,"Where does the last little bar stop?"],[192,196.05,"An awfully small choice at the end."]],"Zd56gVAzfT0":[[58,62.05,"A hand on a hand beside the teacup."],[81,85.05,"A whole wardrobe with the doors open."]],"7y6fabhdXiI":[[50,54.05,"Mind the chairs at either elbow."],[193,197.05,"A bit more room and a few more dancers."]],"Wm4f7E57y3Q":[[96,100.05,"Follow the blue along the row."],[214,218.05,"Only one earring to look at now."]],"9TjMsi9ZaKM":[[134,138.05,"Try counting the little lit squares."],[190.542,194.592,"Same grid. Rather a closer view."]],"TtkxQV1a0h0":[[46.7,50.75,"An empty bench by the water."],[121,125.05,"Is there room for one more at the bar?"]],"boVnBHjGBPY":[[134,138.05,"Look where the two hands point."],[178,182.05,"Try it from under a hard hat."]],"IZkIgcwyLiQ":[[103,107.05,"I count three planks and two sails."],[144,148.05,"A very large key to press."]],"PJ_quZRoO7w":[[46,50.05,"An address in chalk."],[134,138.05,"Best view of the moon in the city."]],"Yo6UcXn4_kM":[[17.233,21.283,"Look down the middle of the table."],[227.9,231.95,"How far back would you pull your chair?"]],"L7ipxNqJhKc":[[52,56.05,"A moustache in the chat window."],[172,176.05,"The sign on the wall has office hours."]],"qwebpRoS2FE":[[46.767,50.817,"A scoreboard for the playground."],[135.867,139.917,"Does the pillow get a score too?"]],"Rm4Gbm6a-dU":[[85,89.05,"How low can a little robot duck?"],[154,158.05,"A very cool pair of shades."]],"ds4Kl_lX-GQ":[[89.958,94.008,"Two words fill a little screen."],[181,185.05,"An empty rectangle on the sofa."]],"2v03wcPFtdU":[[153,157.05,"A good view from the back seat."],[308,312.05,"Follow the red lights down to the road."]],"p2k6o-PPItg":[[107,111.05,"Somebody found a hat that fits."],[214,218.05,"Chrome gets a place in the lineup."]],"tjM7mpOSG-M":[[181,185.05,"One envelope under glass."],[223,227.05,"Now look at the open palm."]],"Lq05czpkKKE":[[82.4,86.45,"A city that fits on a desk."],[150,154.05,"Even the eyelids look heavy."]],"7YPSSblLgNI":[[129,133.05,"One small screen, one big chair."],[155,159.05,"She’s even in the corners."]],"fmV4e_zWnyI":[[157,161.05,"Those faint yellow cells again."],[248,252.05,"A very narrow strip of light."]],"ayDjBYgv9C8":[[157,161.05,"Those faint yellow cells again."],[248,252.05,"A very narrow strip of light."]],"91E34AO_XM8":[[9,13.05,"Two sorts of light on the pillows."],[124,128.05,"A very different second face."]],"rSuWpm_utxY":[[49,53.05,"It looks like a call between friends."],[208.958,213.008,"Paper takes two hands."]],"tNc8uYy1aVM":[[59,63.05,"A flag for the highest turret."],[227,231.05,"Where else have we seen that blue?"]],"cUJrkZYZCBA":[[64.25,68.3,"Look at the hand among the flowers."],[166,170.05,"Save a finger for the high notes."]],"wpOv9mfuhmY":[[81.25,85.3,"Find the white shirt in the middle."],[179,183.05,"Just enough room between foreheads."]],"PVg9kJftDHw":[[144,148.05,"Those paws cover several keys apiece."],[229,233.05,"Cash with a little orange seal."]],"a79ijGIeU74":[[15,19.05,"A key laid out like evidence."],[202.542,206.592,"Follow the one lit branch."]],"oa1_xQul3b8":[[34,38.05,"Postage paid on a scooter ride."],[144,148.05,"Did we run out of scenery?"]],"5WjdhsrJ9x8":[[181,185.05,"Check the props under those lights."],[287,291.05,"One last pool of light."]],"XQmCsB3MI8k":[[3,7.05,"How many microphones does it take?"],[28,32.05,"Quite a change of desk."]],"jScso_Zhw-o":[[42,46.05,"A scoreboard for the little wheel."],[80,84.05,"Same bow. Different office."]],"_p9hQcXDBoI":[[23,27.05,"Is there an end to those rows?"],[280,284.05,"Mind the size of that chess piece."]],"EfPDIU-yGJo":[[99.467,103.517,"Drawers as far as the light goes."],[219,223.05,"Look past the glass to the card."]],"cZ0cHer5iWI":[[68,72.05,"Check the far end of that smile."],[131,135.05,"People for scale, again."]],"91-W2MWa_H0":[[145,149.05,"Greenery all the way to the stairs."],[207,211.05,"Which bit holds the garden?"]],"8OYp_TzPaE4":[[176,180.05,"Something just past the edge."],[216,220.05,"One corner of her mouth."]],"cjnLn1JCrwQ":[[9,13.05,"A ribbon around the paperwork."],[69.183,73.233,"That pen has quite a pulse."]],"lxLgcX9W9b8":[[39,43.05,"Two neighbours on the keyboard."],[151.933,155.983,"That’s a very wide stance."]],"KA4_tQ-OIMs":[[98,102.05,"An awfully comfortable arrangement."],[218,222.05,"Who gets to press OK?"]],"5g6sgOdR-r8":[[144,148.05,"Two sets of levels on one desk."],[209,213.05,"Those bars could get you onstage."]],"H0mMQpGozjs":[[96.583,100.633,"Count the digits over her head."],[214.458,218.508,"We’ve got enough for a team."]],"R6kdgW4Dby4":[[193,197.05,"Two pairs of eyes, one sheet."],[232,236.05,"A few windows still lit."]],"ZMXJi32pcI8":[[57,61.05,"An outline on the open ground."],[146,150.05,"Somebody’s got the window seat."]],"7UhhuTNepU4":[[100.875,104.925,"Keep an eye on the white glove."],[222,226.05,"Where did I put that ace?"]],"B9106rtNCwg":[[55.625,59.675,"One hand low against the surface."],[185,189.05,"Who left the machine out?"]],"BQhbQM3XanY":[[75,79.05,"Five fingers. I counted."],[167,171.05,"A wave in the doorway."]],"wOWQZjPeIeo":[[151.375,155.425,"One megaphone on the field."],[186.667,190.717,"Somebody do a head count."]],"SYk8n916pRE":[[77,81.05,"A very good look at the keyboard."],[122,126.05,"The faintest turn at the corners."]],"oc8m7ZqAJBA":[[174,178.05,"She looks a long way up to meet us."],[253,257.05,"A cheek against the metal."]],"i9avQPTz4_c":[[53,57.05,"A little glint between the stones."],[203,207.05,"Four shoes facing the same way."]],"_m38WbRlzv0":[[139,143.05,"A few inches of shelf space."],[220,224.05,"The table is just wide enough."]],"WyQbkjF_P74":[[36.5,40.55,"Hold still for the photograph."],[84,88.05,"One window lit across the street."]],"wQw8bnv8XU8":[[147,151.05,"A chair pulled up by the bed."],[233,237.05,"Just the edge of the chair now."]],"1oEPRGE4S7w":[[113,117.05,"One figure under a single lid."],[158,162.05,"Pick one window and stay with it."]],"sjo69o8zjb4":[[180,184.05,"Who’s picking up the bill?"],[257,261.05,"Check the bottom half of the glass."]],"vUiNjNbfmZE":[[154.751,158.801,"A lot of sky through that windshield."],[191,195.05,"Brake lights as far as I can see."]],"GrfRZEa6hZ0":[[54.417,58.467,"Another face between the racks."],[218,222.05,"A much less welcoming screen."]],"0Ld9o5GTl5c":[[108,112.05,"Lean in under the reading lamp."],[162,166.05,"A doorway full of daylight."]],"gxYjLaJ1UTk":[[21,25.05,"Find the baton from the top row."],[137,141.05,"A much shorter trip to the tip."]],"N-Q_YvXszco":[[103,107.05,"A steady hand on the teapot."],[163,167.05,"One chair in all that space."]],"a0kqTzlroKE":[[53,57.05,"Look low on the right for the rainbow."],[135,139.05,"Where’s the rainbow now?"]],"HBpHLRP46sI":[[10,14.05,"Five silver fingers at rest."],[36.833,40.883,"A very delicate filing job."]],"Prp3J_jaGGs":[[17,21.05,"A familiar face on every sheet."],[210,214.05,"Check the new verdict in red."]],"o5masH7cv4w":[[34,38.05,"Look at the sole of that white shoe."],[62,66.05,"How far to the next bar?"]],"jLXW6iHOIxQ":[[175,179.05,"A message small enough for one thumb."],[277.0,281.05,"Two hands to hold this one."]],"nVhi0w-bkTI":[[116,120.05,"The roof above the treetops."],[234,238.05,"Another curve against the light."]],"TowWdbKhRqY":[[112,116.05,"One bright booth on either side."],[245,249.05,"Plenty of room to take a call."]],"UGOUq4Ib4Bk":[[103,107.05,"One gloved hand, two folded ones."],[149.417,153.467,"Room for one more rider."]],"hoX6Z9ryjwY":[[57,61.05,"A window big enough for a choir."],[146,150.05,"One candle on the kitchen table."]],"z4aDEsGOTms":[[52,56.05,"A blur of pink behind her."],[169.75,173.8,"Little faces all round the stage."]],"7c-DHRLYs5o":[[63,67.05,"A very glossy stretch of corridor."],[241,245.05,"Somebody’s found the equipment cases."]],"pthi8121j7w":[[50,54.05,"Yes, that’s a banana."],[192,196.05,"Check the monster’s elbows."]],"D9MjWYizAsQ":[[11.625,15.675,"Everyone’s looking up from the dark."],[159.792,163.842,"Who’s watching from back here?"]],"mTrRoJYQk4Y":[[68.933,72.983,"A login on the counter."],[150.433,154.483,"Who ordered the triangle?"]],"iTEF-pt37Qc":[[91,95.05,"A more useful set of measurements."],[200,204.05,"One chair going spare."]],"rjcJvfAXnY0":[[34,38.05,"How tall is that list?"],[88,92.05,"Allow time for the asterisk."]],"Akk5tVNptww":[[48,52.05,"Take your time with the signs."],[71.883,75.933,"Just one instruction out here."]],"8PcDY2sDnWM":[[121,125.05,"Two little figures in the window."],[242,246.05,"Look at the gold below the house."]],"fQmOQWvkncA":[[254.5,258.55,"A bird on paper beside the keys."],[313.5,317.55,"Look at the beak on the screen."]],"BEwyI0U81qo":[[17,21.05,"Look along the row of bows."],[221,225.05,"How tall is the tallest pipe?"]],"TMT3tTQcfMo":[[62,66.05,"A circle just the size of a hand."],[204,208.05,"Two hats share one moon."]],"O3HNIXsoiCc":[[16.533,20.583,"So much white space to fill."],[171,175.05,"Three little ways to keep going."]],"L2_cKPV3x0w":[[60,64.05,"Everything fits in the little screen."],[109,113.05,"That gavel’s pointing right at us."]],"iHR6JcSIcOI":[[40,44.05,"A little sheet of portraits."],[161,165.05,"One face gets a frame to herself."]],"sPvb-39mSdY":[[103,107.05,"Find the brightest speck of pink."],[206,210.05,"Try following the lower curve."]],"JLQfUxufF14":[[147,151.05,"A very long line of greens."],[209.583,213.633,"Look closely at the silver cover."]],"fxH1rPwrzeQ":[[45.417,49.467,"A bow between two banks of meters."],[88.542,92.592,"The arm against the green light."]],"iTlr3H70dkI":[[83,87.05,"Five fingers next to the foam."],[150,154.05,"Try the same hand palm up."]],"iEcY35crF1A":[[214.267,218.317,"A little green going home in a box."],[264,268.05,"Try finding the box again."]],"O6ewTGtnrkw":[[152.458,156.508,"Quite a crowd under those ribs."],[242,246.05,"An empty stand in the blue light."]],"zJ0nlBScRr4":[[2,6.05,"A long way from the front row."],[15,19.05,"Close enough to see the strings."]],"OYwigSM5PHk":[[83,87.05,"Look beyond her shoulders."],[116,120.05,"There’s a diagram for that smile."]],"ihCAnCF55Xg":[[107,111.05,"A long line of lights behind her."],[234,238.05,"A small flame within reach."]],"Wfi04xgfQbE":[[139,143.05,"A very promising candidate."],[220,224.05,"A remarkably familiar name."]],"J8HCG9lIsF8":[[62,66.05,"A whole room in honey colours."],[206,210.05,"Just an oval of that warmth now."]],"nPNN4Lmp6gM":[[61.75,65.8,"Four people. Check their mouths."],[247,251.05,"Which one gets the doorway?"]],"eC9dqItps_4":[[126,130.05,"Two phones and a very small gap."],[180.0,184.05,"Room for a second hand."]],"zvF1t0eRDas":[[15,19.05,"A line of light under her fingers."],[154,158.05,"An armful of sea and sky."]],"9w1lLphgrWY":[[15,19.05,"One person on the spiral stairs."],[178,182.05,"Look down the length of the shore."]],"q-7lMHvHUVU":[[81,85.05,"Count the teeth on those wheels."],[147,151.05,"One white streak across the water."]],"XIg0UkSbkyU":[[14,18.05,"Check the horizon through the glass."],[40,44.05,"One figure below all the others."]],"6FC-jLW_krI":[[156,160.05,"A hand offered against the sun."],[192,196.05,"Now look under the gulls."]],"lG3IEfuZMHc":[[18.833,22.883,"See how neatly the figures line up."],[106.958,111.008,"A fine view from the end seat."]],"sMxhmqWs_wg":[[108.733,112.783,"A very good place to wait."],[219,223.05,"Three helmets and a bare head."]],"pXFR1Gf_OlI":[[192,196.05,"Check the tie on the bear."],[273.967,278.017,"One little block at the far right."]],"UjksmNdu-cY":[[78.667,82.717,"A pair of wings picked out in green."],[259,263.05,"Same green on the little shield."]],"kRRqpuBpIPk":[[13.0,17.05,"Room for a message over her shoulder."],[178,182.05,"Who’s in the shop window?"]],"9eWxpWKkhqc":[[155,159.05,"Where’s the way into that circle?"],[221,225.05,"Try tracing the pink line underneath."]],"sKitjB3-qRw":[[218,222.05,"A table between the two of them."],[238,242.05,"One little purple flower."]],"e7MHObyR5ZY":[[18,22.05,"A sea of perfectly dry screens."],[144,148.05,"Check the seats by the wave."]],"tfWEFBvogug":[[97,101.05,"Two pink dots on a yellow square."],[146,150.05,"Look in the middle of the track."]],"g__xhI9nxvg":[[142,146.05,"Where’s everybody looking?"],[206,210.05,"One light and one face."]],"ybPoZDRx8e0":[[65,69.05,"An open palm across one eye."],[216,220.05,"Both eyes in the café light."]],"AKjFhtEwziU":[[18,22.05,"An empty rectangle with roots."],[53.467,57.517,"Mind the spaces between the keys."]],"q_W-SvDZkUY":[[15,19.05,"Look at the palms against the glass."],[226,230.05,"A whole crowd of hands in the air."]],"5tD_e_YJfKs":[[16,20.05,"A tidy little building in the light."],[90,94.05,"Look under the stroke of ink."]],"EvmXbPVy1xg":[[154.48,158.53,"Count the colours below the knees."],[246,250.05,"Take a look at the van."]],"X4TPMn6KCDk":[[20,24.05,"A small pause in a pencil circle."],[110,114.05,"All those ways across."]],"1kliA6TfNCk":[[296,300.05,"A pool of light under her feet."],[324,328.05,"Just one lamp between them."]],"fRc_Qs62vaw":[[49.233,53.283,"That very sociable green light."],[191,195.05,"Check the punctuation."]],"jLmnzAfhUwk":[[14,18.05,"A lot of white on that clipboard."],[139,143.05,"Arms folded by the bottles."]],"LORxUTsdIVY":[[80,84.05,"Plenty of space round the question."],[162,166.05,"Try looking from the back row."]],"OtrjLZYIouk":[[181,185.05,"Shades even in the booth."],[222.917,226.967,"Look at the picture on the card."]],"-8W5EjAJY4g":[[13,17.05,"Count the noses above water."],[129,133.05,"A very reassuring stretch of stone."]],"Trxg0pKJmvY":[[81,85.05,"Who has the better view in here?"],[182,186.05,"Check the company on the bench."]],"fl4ibeHnCPI":[[58,62.05,"A whole street under one elbow."],[149,153.05,"Look closely at the garden gnome."]],"1LxhIJyIIgM":[[77,81.05,"One fingertip on the map."],[306,310.05,"A hand at the fountain."]],"1IqUmnq3mJ4":[[82,86.05,"Follow one silver sleeve."],[210,214.05,"Those bars would light a good party."]],"vl1OEbharXY":[[104.542,108.592,"White between the red and the blue."],[210,214.05,"Two palms in the middle."]],"ibGKJknrd1s":[[18.375,22.425,"A long diagonal of dark suits."],[188,192.05,"Follow the dish across the table."]],"XaKsL8A9c_I":[[2,6.05,"A message meant for one desk."],[13,17.05,"One hand at her ear."]],"ykxm2t5cmIQ":[[53,57.05,"Look between the silver letters."],[205,209.05,"Where does the gold give out?"]],"3_WnUtMv0Q0":[[98,102.05,"A seat with a sunset thrown in."],[140,144.05,"See how far those arms reach."]],"0VapJEBPx_I":[[5.625,9.675,"That circle has a pupil."],[17.875,21.925,"Count the lights behind her."]],"Dy47MqVO104":[[13,17.05,"Find the bend in that mouth."],[158,162.05,"How soft can a square face get?"]],"V0wIWgJprv0":[[5,9.05,"She’s framed twice in that doorway."],[15,19.05,"Pull up a chair beside her."]],"Rs9fEUvb3Xw":[[116,120.05,"Watch what he does with both hands."],[179,183.05,"Look what those hands can do now."]],"KWYAr3Ik6bQ":[[53.833,57.883,"Is she wearing a flower?"],[248.667,252.717,"Look along the bottom of the porch."]],"DjgDm31Nk-8":[[12,16.05,"Look down at her luggage."],[119,123.05,"Where did all the furniture go?"]],"dCP3QYiVJjo":[[23,27.05,"How much room does one person take?"],[331,335.05,"Try counting the stars in his eyes."]],"8vIMTMwqH0E":[[48,52.05,"How big is their bed behind her?"],[222,226.05,"Now it fits between two thumbs."]],"DNUKI2nPPl8":[[6,10.05,"Follow the light up the aisle."],[57,61.05,"What else comes in rows like pews?"]],"iwud9dpL8k4":[[14,18.05,"Three desks. Look underneath."],[54,58.05,"How busy is the bottom half now?"]],"OsGSt8TvM80":[[232,236.05,"Find the glass by her lips."],[724,728.05,"Check the height of that glass again."]],"rHfjbahhjAI":[[230,234.05,"Try the seat by the fire."],[2837,2841.05,"That book’s had a good long evening."]],"rl9vapPsJ20":[[41,45.05,"She’s picked somebody out. Who?"],[162,166.05,"Follow that arm all the way out."]],"E1BORPKKUqE":[[230,234.05,"Who’d you leave on the pool deck?"],[2225,2229.05,"Somebody get that robot a float."]],"v2UVLr_Lj2k":[[230,234.05,"Take the back seat for a minute."],[720,724.05,"Which way is she looking now?"]],"_A7JkLjLMfc":[[230,234.05,"Whose move would you say it is?"],[2225,2229.05,"Check the two chins."]],"F8IfnuNMDKU":[[42,46.05,"Plenty of room in the back."],[194,198.05,"How much of space do two people need?"]],"0PjKPypJAo8":[[112,116.05,"How long is that table?"],[167,171.05,"Now measure the gap again."]],"PA7_efm2LKI":[[42.75,46.8,"How far does the row of carts go?"],[170,174.05,"Stay with those hands for a moment."]],"bzzf8rjqKW0":[[105.633,109.683,"Who’s enjoying that envelope?"],[158.0,162.05,"Same size piece of paper. New reader."]],"2TJY2QKifAU":[[10,14.05,"Try reading over the top of the page."],[125.517,129.567,"How many tables need an answer?"]],"Ozh6biJ3Re4":[[16,20.05,"Who gets the big pink screen?"],[225,229.05,"Catch her looking over her shoulder."]],"xE7--ZszSzI":[[65,69.05,"Right across the bridge of her nose."],[148,152.05,"Look in the top right corner."]],"3qhul3QgoWo":[[10,14.05,"Who gets the little circle?"],[29.617,33.667,"Watch the two faces trade places."]],"CavEvR3wQXk":[[16.0,20.05,"Take the seat behind the wheel."],[196,200.05,"There’s a mark under the veil."]],"Da6Cvl3Rw7w":[[14.792,18.842,"Start with just the heels."],[182,186.05,"Look all the way along the diagonal."]],"b1lfun7NU8I":[[14,18.05,"Take the drummer’s view."],[130.292,134.342,"Look for her in the dark."]],"MoCv-aUFJPg":[[89,93.05,"Count the eyes pointed at her."],[175,179.05,"What makes up that beautiful ruff?"]],"n4ppoDqvzy4":[[54,58.05,"Imagine being next in her queue."],[168,172.05,"There’s still a light on."]],"5QbSPy3W9ng":[[45.833,49.883,"Look where the camera’s waiting."],[181,185.05,"One tall white plume. One witness."]],"oVKY-BhQkRc":[[133,137.05,"There’s a tag on the watch."],[198,202.05,"Back to the woman in the street."]],"WIse-6z7QqU":[[2,6.05,"Pick out the brightest little line."],[27,31.05,"How much fits inside that box now?"]],"Rknvw9Fqm1o":[[14,18.05,"A child at the door."],[138,142.05,"Check the length of that printout."]],"7dQDFOtEKqE":[[61,65.05,"Where are you on that chart?"],[141,145.05,"Who gets to wear the crown?"]],"LxUZH-Wbfvs":[[14,18.05,"Who’s doing the work on the ladder?"],[170,174.05,"Check the weight at either end."]],"qCXFqJh5n6I":[[54,58.05,"A comment and a very good smile."],[107.8,111.85,"Same office hours?"]],"Q-GGhqUHs_A":[[10,14.05,"She’s reading something down there."],[19,23.05,"Now look where her eyes land."]],"1jkYt6h28lI":[[177,181.05,"Make room for two under the tree."],[206.792,210.842,"Who left the lamp on?"]],"ZFl8nH7dLTQ":[[6,10.05,"They even planned the fridge."],[25,29.05,"How many jackets fit in that circle?"]],"wkbSwRtEZ9I":[[37.417,41.467,"Notice who gets the gilt frame."],[77,81.05,"Very good. Now who’s sitting for us?"]],"G7TDqNN8xlg":[[18,22.05,"There’s a whole sky in that rectangle."],[23,27.05,"Who’s facing the right way now?"]],"TqQYSiSCXdo":[[39,43.05,"Look through the rain with him."],[181,185.05,"The view from the porch again."]],"695-TVCAHeY":[[75,79.05,"Look at the empty chair opposite."],[116,120.05,"Here’s the other end of a call."]],"4d5mAk1SLdw":[[7,11.05,"Keep that one red dot in sight."],[28,32.05,"Find the curve in all that black."]],"zODR8AwHT-s":[[128,132.05,"A hand at breakfast."],[252,256.05,"Stay on the two wrists."]],"sARpL-E9ahU":[[32,36.05,"One little fistful of gold."],[99,103.05,"Try finding gold in the corridor."]],"n0HMtzqsB7k":[[105,109.05,"Read the sign over the carousel."],[241,245.05,"Look at the hand against the glass."]],"2IJQRueWg_I":[[20,24.05,"How long would you leave him there?"],[40.0,44.05,"Now take his end of the call."]],"6TCSXfpMN-E":[[14.75,18.8,"Would you trust that red button?"],[142,146.05,"Look how fine the adjustment is."]],"r-qFBWvSnDU":[[9,13.05,"Look at the lamp by the window."],[17,21.05,"Scale that lamp up a little."]],"pNHsQAVJ6CQ":[[7,11.05,"That green sign’s rather inviting."],[23,27.05,"Check the fare from the back seat."]],"NUxFNCv-SFg":[[12,16.05,"Look just over her shoulder."],[111,115.05,"Give the reel a close look."]],"Wpc7PZwvz7k":[[14,18.05,"Her cheek against the stone."],[195,199.05,"The stones are still standing."]],"xcZ8p49bY4Y":[[35,39.05,"Which column are you reading?"],[139,143.05,"There’s a head in the middle of it."]],"uCmmKObvbo8":[[9,13.05,"Hold on to the edge of that box."],[28,32.05,"How many edges are there now?"]],"M81h8ynW49M":[[55,59.05,"Follow the two raised palms."],[167.417,171.467,"Now trace the lines under her feet."]],"Kb_kNpY-Vms":[[1,5.05,"Try fitting a person in two letters."],[9,13.05,"How many stages can those letters hold?"]],"r8Ax6koMA5Y":[[62.0,66.05,"Watch the chain of hands."],[242.792,246.842,"Who’s between the two of them?"]],"P0x4JLSXtck":[[62,66.05,"That yacht has company."],[122.75,126.8,"Look who’s got a hand on the controls."]],"HCrCgDyjs4k":[[15,19.05,"How high off the street are we?"],[96,100.05,"Who knows just where to wave?"]],"lR0sgDD3ZW8":[[47,51.05,"Two little screens to say hello."],[217,221.05,"Which one gets the compliment?"]],"t7PUfbVxv2g":[[48.333,52.383,"Watch the green cap in the doorway."],[191.667,195.717,"Which side of the bar are we on?"]],"wYETX8Tl87I":[[58,62.05,"Check the distance to the ginger cat."],[133.292,137.342,"Here comes the other nose."]],"I2xRyMMuPs4":[[79,83.05,"A bell small enough to hold."],[312,316.05,"Try picking it up now."]],"-ySXxj8bvR8":[[25,29.05,"Start with the object out there."],[351.667,355.717,"How far away is the table?"]],"LALFNgiI27A":[[176,180.05,"Measure the walk between them."],[405,409.05,"At last, one silhouette with two heads."]],"SjeZucw8hTE":[[23.417,27.467,"Remember the size of the bouquet."],[41,45.05,"Where did his date go?"],[104,108.05,"Trace the loop between them."],[155,159.05,"Keep that pink in mind."],[160,164.05,"How much space between their knees?"],[174,178.05,"Check the outline on her chest."]],"SiqugjPkEEs":[[23.417,27.467,"Can you find him behind the flowers?"],[41,45.05,"Check the temperature. Then his hand."],[104,108.05,"Look between their jackets."],[155,159.05,"Follow the rail round the bend."],[160,164.05,"Compare their seats at 2:40."],[165,169.05,"What’s sitting across his eyes?"],[174,178.05,"Can you still see the heart?"]],"JfYv-9tZ1YM":[[38,42.05,"Put a finger beside the microphone."],[174,178.05,"Same spot. Check the mouth."]],"syhEbK99TSc":[[10,14.05,"How much room does that title need?"],[94,98.05,"Compare the little box on the left."]],"cjUjtc5Clyw":[[93.0,97.05,"Check the seat beside hers."],[213,217.05,"Who would you give the parcel to?"]],"tx1cC1-6Avk":[[52.75,56.8,"Look at the word in the corner."],[210.792,214.842,"Now check it from directly above."]],"zhAqo-h2BDI":[[41.917,45.967,"Read her T-shirt on the way past."],[195,199.05,"Which way up is the model?"]],"VwlcX5aRj2M":[[4,8.05,"There’s room for a whole film here."],[50,54.05,"Look at all that red."]],"c-FZ_ciYUgs":[[4,8.05,"Get a good look at her smile."],[53,57.05,"How few lines does a smile take?"]],"XrXEGncXcVo":[[6,10.05,"How’s that for a tall frame?"],[19,23.05,"Look at the arms on either side."]],"_pvzSQ46EGw":[[16,20.05,"Who gets the spotlight?"],[24,28.05,"Where’s the person doing the work?"]],"3d4iMVF0sKw":[[61,65.05,"One girl on the stairs."],[122,126.05,"Try finding the space between faces."]],"DvlbWRWsG2Q":[[10,14.05,"Check the back of your old monitor."],[30,34.05,"Think about where that mouse is."]],"qAg8BWVr0-Q":[[16.5,20.55,"Watch the light by her hands."],[104,108.05,"Same little light. Different shore."]],"xsjdHQ80FuI":[[151,155.05,"Which way is she looking in court?"],[346,350.05,"Now who’s holding the frame?"]],"3Sn_bMhvDis":[[55,59.05,"Look between the pylons."],[251,255.05,"Try finding her there again."]],"CyDfZPS2Fjo":[[113,117.05,"How big is the moon, exactly?"],[259.583,263.633,"Count the hands around the drawing."]],"zt9WQLd4Ris":[[2,6.05,"Find her behind the wheel."],[18,22.05,"Would you know her with her eyes down?"]],"vFYQjSRzzX8":[[12.0,16.05,"Watch the space between the palms."],[23,27.05,"Now look along the pavement."]],"0vkl6EVjLH4":[[19,23.05,"Who’s she looking at over dinner?"],[266,270.05,"How many people are behind her now?"]],"XlZm7wip73A":[[14,18.05,"Look at the seat under the pianist."],[173,177.05,"Now try taking that seat yourself."]],"OgQI_Of60Lc":[[55,59.05,"How big is that little pink block?"],[254,258.05,"Look just past the progress bar."]],"RFosHOuu5JM":[[85,89.05,"How big can a hold time get?"],[196,200.05,"Check the bench under the clock."]],"GVsgLuvZxvE":[[13,17.05,"Keep the lamp in mind."],[165.0,169.05,"Where would you put her chair?"]],"g5bI2a_0SmQ":[[42,46.05,"Look under the watch strap."],[193,197.05,"Check the edge of the cabin."]],"qmCXtjuJ6OI":[[9,13.05,"Look at the angle of those two heads."],[23,27.05,"Follow the light on his face."],[34,38.05,"Who gets to fall asleep?"],[82,86.05,"Find the light beside the cup."],[126,130.05,"How far apart are they this time?"],[154.0,158.05,"There’s a clock over her shoulder."]],"53ygO9RbUOg":[[11.75,15.8,"What’s been left on the table?"],[114,118.05,"The woman in red has a better view."]],"TnHzUz6uawY":[[39.867,43.917,"Look at the name on the coffin."],[125.0,129.05,"Watch where she drops her eyes."]],"0qYr-AmMyEw":[[11,15.05,"Who’s behind her left shoulder?"],[164,168.05,"Did the little one come outside?"]],"YhuxTmOLbK8":[[2,6.05,"What a beautifully laid table."],[15,19.05,"Would you say yes to that face?"]],"D-d88OzxbcU":[[53.5,57.55,"Count the phones around her face."],[215,219.05,"Who’s looking at all the copies?"]],"7QtpoTPVx1c":[[7.25,11.3,"Find the stars on the helmet."],[29.625,33.675,"Check the ground between them."]],"3P4miYr9XkI":[[13,17.05,"Follow the cord from the controller."],[186,190.05,"Where would the boy be sitting?"]],"qqNTC3aj_Ms":[[14,18.05,"Look up at the statue with her."],[202,206.05,"Who’s got hold of the scales?"]],"isUMOjjnaMs":[[41,45.05,"Look at all that polished floor."],[190.0,194.05,"Watch the hand on the jacket."]],"VWbaGQygcF4":[[4,8.05,"Look at the face at the top."],[60,64.05,"Give her the rest of the screen."]],"YVu9UinljL0":[[42,46.05,"Two perfect red hands."],[166,170.05,"Read the notice above the bear."]],"9Qiz3S_1kA8":[[20,24.05,"Can you keep up with that counter?"],[285,289.05,"Check the length of the number."]],"XnKEXB99Tcw":[[21,25.05,"Whose face gets the big screen?"],[299,303.05,"Who stayed to hear the verdict?"]],"JsQRdUUICI0":[[57,61.05,"Watch the slip of paper."],[225,229.05,"Where are her eyes now?"]],"1prB_GtLMfY":[[118,122.05,"Look at the light on the keys."],[233,237.05,"How much floor for one dancer?"]],"Pwni5G_rUkE":[[62,66.05,"Count the screens around the table."],[243,247.05,"Now count the fingers."]],"mR1LeoaJZ28":[[18.375,22.425,"Look down at the shoes."],[267,271.05,"Now try fitting her into that box."]],"N6UTeRH5MFg":[[65,69.05,"How many trucks will that take?"],[300,304.05,"Look at the size of the error box."]],"Sw2gZEP-1og":[[21,25.05,"Pick one of those little windows."],[261,265.05,"Whose cup has the flowers?"]],"HP1nc4ttqos":[[72,76.05,"Who gets to speak for the sign?"],[143,147.05,"Where did they put that word?"]],"86IzQeT51Mw":[[81.625,85.675,"Take in the whole act."],[126,130.05,"Just enough light for two."]],"H0sK1jMTCnE":[[20.867,24.917,"How well does the jacket fit?"],[296,300.05,"Look a little higher than the collar."]],"HJbi3k-Wn30":[[56,60.05,"Follow the hand at the till."],[172,176.05,"Look for a little patch of light."]],"yGY5h_QvLeY":[[14,18.05,"Pick an empty desk."],[133,137.05,"Look how much room a child needs."]],"QEpV0gH9Lnc":[[43,47.05,"Which little trail would you follow?"],[196,200.05,"Pick one of the screens."]],"CZhnuzmeLfU":[[61,65.05,"What’s she reading down there?"],[240,244.05,"Check under the stone."]],"Yil9JUyy23U":[[144,148.05,"Look at the width of the aisle."],[214,218.05,"Check the audience under the screen."]],"bp7Mjoqcw9o":[[20,24.05,"Is anybody at the gate?"],[243,247.05,"Who left both screens on?"]],"tjLP0Xj90uc":[[124,128.05,"That looks like a good place to end."],[243,247.05,"Who put the phone on the pillow?"]],"tFp5zhNbfbk":[[125,129.05,"Look at the curve under her hand."],[287,291.05,"What’s floating over the bars now?"]],"TJ4uy9eBxgo":[[41.36,45.41,"Give the kettle a moment."],[130,134.05,"How close is her mic?"]],"waJkh8FsRT8":[[16,20.05,"A very pointed keystroke."],[157,161.05,"How many fingers on the one spot?"]],"vClVqp6PZeE":[[2,6.05,"Keep an eye on the stripes."],[20,24.05,"How many people fit behind them?"]],"6CiZ9rjaPsM":[[12,16.05,"Remember the size of the little crab."],[73,77.05,"Who gets to be the big one?"]],"r6RaFf0VEYY":[[18.875,22.925,"Start with the little gap by the gun."],[230,234.05,"Now try judging that distance."]],"rNidoH6Djzs":[[29,33.05,"Watch the picture behind the anchor."],[115,119.05,"How close is the story now?"]],"yRHejoYnAMw":[[38,42.05,"Find the yellow square."],[174,178.05,"Can you still find it in the dark?"]],"2k_dPGAjvJo":[[34,38.05,"Two hands on the table."],[68,72.05,"One hand against the wall."]],"BfRImJVptW4":[[1,5.05,"Did you catch her eyelids?"],[8.583,12.633,"Here’s the other face in profile."]],"i1Vp-yp-ls4":[[49,53.05,"See what fits inside the graph."],[150,154.05,"There’s one light on down the street."]],"xKszs92OPXw":[[36,40.05,"Remember this seat at the desk."],[111,115.05,"Check the collar and the map."]],"mc7e4HghJVU":[[34,38.05,"Look who’s in the little circle."],[49.734,53.784,"Keep your eye on the window behind her."]],"VSOw7it0RTw":[[7,11.05,"Would you wave back?"],[23,27.05,"Look beyond the edge of the screen."]],"UsX2b67GpYE":[[2,6.05,"How much of her fits on a phone?"],[24,28.05,"Now look above the keyboard."]],"wU9l4ljeC8A":[[15,19.05,"Follow that bright strip down the aisle."],[146,150.05,"There’s a chair at the other end."]],"2-pb2vzHpwk":[[37,41.05,"How many windows have we opened?"],[171,175.05,"Find the little knob on the left."]],"FOgqnjASnoY":[[66,70.05,"Take a good look at the flame."],[262,266.05,"Look who’s carrying the light."]],"nMNVZ1lGkIU":[[14,18.05,"Try to place her in the corridor."],[63,67.05,"How far down is the floor?"]],"WjEbpHY7-1g":[[1.958,6.008,"Pick a bidder."],[15,19.05,"Look at the hand by the papers."]],"gd_kfWB7F2s":[[4,8.05,"Look through the middle strip."],[13,17.05,"Which half are you watching?"]],"Re0ISStLWNY":[[4,8.05,"Look down that corridor."],[13,17.05,"Now look at the screen above it."]],"-pK8A5Q3mJk":[[11,15.05,"Which way is the stage facing?"],[21,25.05,"Keep the person below in sight."]],"L9PT8biqSsA":[[10,14.05,"That’s an ambitious dinner."],[97,101.05,"What made it into the oven?"]],"TI2uEx314Gw":[[14,18.05,"Find the spokes round his hands."],[171,175.05,"Look behind her right now."]],"T79pm1jukP0":[[41,45.05,"Look who’s at the controls."],[186,190.05,"Find the silver hair at lunch."]],"yRKQIFE9LCQ":[[15,19.05,"Two heads over one cake."],[145,149.05,"Check the height of their chairs."]],"_bRxGaDv1T0":[[106,110.05,"Follow the blades of the windmill."],[208,212.05,"Who’s got the switch?"]],"AMw-npT9zic":[[15,19.05,"Stand behind his shoulder."],[186.0,190.05,"Try taking her end of the call."]],"RdesK4uJBM8":[[145,149.05,"Count the eyes round the blackboard."],[286,290.05,"Who’s looking over his shoulder?"]],"e-SfvM4FtNA":[[36,40.05,"Look for a little bit of red."],[71.833,75.883,"Now find her across the room."]],"5-GWNCU5XIM":[[73,77.05,"Remember the colour of the street."],[113,117.05,"Look at the sky over the car."]],"ZGw6ifjNNTo":[[35,39.05,"Where does the glass give way?"],[108.533,112.583,"Now put those fingers on the keys."]],"cl67IgjJDiw":[[35.0,39.05,"Try reading the clock behind her."],[161,165.05,"Which needle are you watching?"]],"vDTXCEQPj1U":[[12,16.05,"Trace the bright gap in the smoke."],[142,146.05,"Where do the broken edges point?"]],"XbVI2Szv1gU":[[12,16.05,"Start at the red boot."],[112,116.05,"How far back does the battle go?"]],"lx3ET1-Vjeo":[[11.4,15.45,"How much corridor between them?"],[167,171.05,"Look for a single orange eye."]],"i4YxQXwy-6s":[[10.9,14.95,"Find her against the sea spray."],[69,73.05,"How quickly did you find her now?"]],"X0lMcfhJ6LQ":[[15,19.05,"Notice the light through the curtain."],[144,148.05,"Keep an eye on that strip of floor."]],"wblV6eIgAYg":[[47.958,52.008,"Look at the two hairlines."],[191,195.05,"There’s the green again."]],"nkxvr-vo1l0":[[39,43.05,"Count the bulbs round that zero."],[181,185.05,"Now look over her shoulder."]],"LUjmtJy2v_4":[[16.542,20.592,"Find the face between the chains."],[247.667,251.717,"How many lights would you switch off?"]],"70_xOneZPmc":[[17,21.05,"Look at the label on the lid."],[161.5,165.55,"How many boxes did they order?"]],"YZGLA_F_UGw":[[20,24.05,"Look at the light under the blanket."],[243.9,247.95,"How close can two hands get?"]],"W-HTU4Inzbg":[[19.375,23.425,"Check the other side of the desk."],[189.875,193.925,"Where’s she keeping the key?"]],"CxhFcC1bMRc":[[49.0,53.05,"Count the shades of pink."],[193.467,197.517,"Read the driver’s shirt."]],"v6en1a7qxSY":[[49.9,53.95,"Count the blue dots in the window."],[196,200.05,"Would you give it a name badge?"]],"BqwuVeOW-rc":[[95,99.05,"How many fingers would you ask for?"],[188,192.05,"Find the bit that isn’t finished."]],"eTArfoeeUcw":[[17,21.05,"Look at the decimal point."],[211.833,215.883,"What would you put under that line?"]],"y5mkdjG9xtA":[[50.417,54.467,"Check what’s open by the laptop."],[157.717,161.767,"Where do her eyes go with the paper?"]],"LHZanKHaiRA":[[16,20.05,"Count the arches behind her."],[232,236.05,"Then look for the outline of a heart."]],"I0BvRR43khQ":[[16,20.05,"Something’s coming down the belt."],[197.367,201.417,"Which one would you interrupt?"]],"Xxf-IWmCIcI":[[49.567,53.617,"Watch her hands at the bench."],[196,200.05,"Now look what they’re resting on."]],"dLnYry6AR9U":[[32,36.05,"How many of those white shirts?"],[127,131.05,"Hold a hand up to the screen."]],"s8Fh_LgNX3A":[[27,31.05,"Which hand would you say went first?"],[40.958,45.008,"Remember that profile."],[65,69.05,"A hoop on one side. What’s opposite?"],[95,99.05,"Read the little labels on the panel."],[126,130.05,"Check the eyes on both sides."],[196.708,200.758,"Who gets the microphone between them?"]],"cWfuMUWXxes":[[94.533,98.583,"Who gets the good microphone?"],[188,192.05,"You can put the spotlight there."]],"7yARE37CoGk":[[6,10.05,"Give her one more second."],[55,59.05,"How much can she hide behind the mic?"],[73,77.05,"Look at the two hands now."],[173,177.05,"Find her beyond the fretboard."],[180,184.05,"Recognise that shoulder?"],[251,255.05,"How wide is that smile now?"]],"u2ycYUrrpA0":[[1,5.05,"Start by the skylight."],[9,13.05,"What’s lighting her face now?"]],"oTPHjMfZU9Q":[[14,18.05,"Start with the green light."],[174,178.05,"How many little lights are there now?"]],"lRJ4uYhn0lk":[[29,33.05,"Where’d the extra hand come from?"],[113,117.05,"Count the hands she’s got left."]],"U_JqWc3Zrww":[[11,15.05,"Look where the pillow ends."],[141,145.05,"Those fingers at the edge of the bath."]],"yCQTYUySMNY":[[5.667,9.717,"Who’s in the middle?"],[79,83.05,"Try lining up the three horizons."]],"a7SWUhbG4P4":[[21,25.05,"Who gets her attention on the sofa?"],[207,211.05,"A little less blue in the kitchen."]],"wGRlYFjb1Ts":[[61,65.05,"Who’s keeping watch in that room?"],[279,283.05,"Follow the tube from the bed."]],"HnrMlylUrA0":[[11.5,15.55,"Look just above her ear."],[48,52.05,"Now see how far you can follow her."]],"AxBRaO-XXsU":[[66.733,70.783,"There’s a face in the text box."],[265,269.05,"How much room for words now?"]],"8dJlPnBRyYc":[[55,59.05,"Try to hold on to a single red line."],[216,220.05,"Find the smallest light you can."]],"XWq-simOvvs":[[2.875,6.925,"Where would you put the card?"],[29,33.05,"Check the wheels on the cart."]],"kkwXVExCjg4":[[11.667,15.717,"Count the white sleeves."],[175.792,179.842,"How many made it aboard?"]],"LRtjVvSKB5M":[[4,8.05,"Where are her fingers pointed?"],[41,45.05,"Follow both hands up."]],"Z6_ENp_fO_Y":[[53.374,57.424,"Have a look at the paperwork."],[213,217.05,"Now who’s got the floor?"]],"V33MEKjAvR4":[[46,50.05,"Notice how he’s holding the phone."],[183,187.05,"Try counting the hands in the air."]],"Gh_vABqOotU":[[149,153,"Look for the cardboard star."],[237,241,"Find her again in the bus window."]],"GDcjdba4_Ng":[[16,20,"See how the layers stack up."],[217,221,"Which layer would you order?"]],"S80gYNK0p78":[[19,23,"How big are those peas?"],[193,197,"Make way for the pigeon."]],"rjikMGZupo0":[[55,59,"Pull up a chair behind them."],[247,251,"Flashing lights ahead at 4:16."]],"X0ehDo7a_pM":[[81,85,"The door is right there."],[125,129,"Even the tracking box goes with it."]],"8TKi9Q-_ZlA":[[404,408,"Does it help to be agreed with?"],[665,669,"Who remembers after you delete it?"]],"-s0eMpGovOE":[[33,37,"I was supposed to hit the tape."],[166,170,"Watch the first three letters."]],"-x74xqvTN2M":[[43,47,"Watch the green pen."],[169,173,"Now read across the row of hats."]],"-zZUJ5zYBvg":[[109.542,113.542,"Four band members. One school tie."],[217.958,221.958,"A little slack in that green tie."]],"28yE1juZG0A":[[60,64,"A very well lit box."],[236,240,"Look where her hand lands."]],"2BxMgNDWOqo":[[15,19,"A knife in the icing."],[148.5,152.5,"Save me a slice of the table."]],"2NbCuO-8o48":[[14.833,18.833,"Look up at both sides of the street."],[220,224,"Two figures in a round window."]],"2n2b_j8cyCY":[[72,76,"Two very tidy ranks behind her."],[141,145,"Look at the space between her hands."]],"39XPKkW3m5s":[[74.0,78.0,"Count the silver figures."],[146,150,"A face on the other side of the glass."]],"3Si-xYA2VMk":[[21,25,"How far up can you see?"],[97,101,"Now measure her against the waves."]],"56_qriu3kWw":[[48,52,"A little blue light by the guitar."],[96.958,100.958,"See past the edge of the cymbal."]],"7X67dFoQVHo":[[48,52,"There’s a problem on the blackboard."],[150,154,"Look who’s on hand to help."]],"7kKM00Bj59c":[[64,68,"The green lines point both ways."],[97.792,101.792,"Five places along the edge of the light."]],"8gs0OMkF1Xo":[[12,16,"Check the slope on the billboard."],[176,180,"How high can they go?"]],"9ZOPyH7i_Ic":[[28,32,"That microphone takes both hands."],[406,410,"Blue on one side, gold on the other."]],"A3SSFg8vRmo":[[94,98,"A row of red switches on the dash."],[145,149,"The view from outside the little car."]],"AOFxUzRrKJU":[[10,14,"A clock above the city."],[151,155,"A much smaller light after dark."]],"B39fgCPW1SQ":[[57,61,"Quite a long way to go."],[261,265,"Where would you file that distance?"]],"BeMDaSp8rss":[[53.883,57.883,"A nice blue strip of running track."],[247.417,251.417,"Mind the gaps over the orange."]],"BuoZUM4UUXA":[[12,16,"Look over the top of the visor."],[77,81,"A little more room for the eyes."]],"DHAEO1U1NUU":[[160.0,164.0,"A sea of hands under the screen."],[186,190,"Leave a little room for the horizon."]],"DMfY-ZJdcFU":[[8,12,"One ear up, one on holiday."],[110,114,"Where did the ears get to?"]],"IG-DHLX-i8E":[[18.583,22.583,"City lights at pavement level."],[182.833,186.833,"That jacket against the gold."]],"MXJ5zDx0p_I":[[70,74,"One spider under glass."],[107,111,"Look under the cloth."]],"MbH-tHWNdLA":[[29,33,"A little green at the top of the frame."],[91,95,"Try finding the black ears against black."]],"MgLwvsPyoTw":[[43,47,"One key between two fingers."],[197,201,"Where would you start looking?"]],"Mn2J3hw24_o":[[35,39,"Two profiles, back to back."],[138.567,142.567,"A thin line under one eye."]],"NgpR7AMpGWg":[[68,72,"How many outlines can you follow?"],[136,140,"Two patches of red in all that dark."]],"PJtrF7mQ3pY":[[12,16,"Keep the shoulder number in mind."],[111,115,"Find it again in the smoke."]],"PdkqrJWmmEI":[[81.958,85.958,"See what fits on two small palms."],[188.417,192.417,"Now look up with him."]],"Q-iSfhx-kHA":[[14,18,"A face with a window to spare."],[196,200,"Room for a sunset round the edges."]],"QI9O3f43w20":[[19.708,23.708,"One hand along the neck of the guitar."],[125.333,129.333,"Look past the microphone."]],"RoLiSWH3dqc":[[46,50,"No entry at this end of the booth."],[211,215,"A little more over here, please."]],"RzSMwaMh2UY":[[16.708,20.708,"A guitar in the shade of a tree."],[213,217,"A guitar with a rather different view."]],"Rzg7US49Pgg":[[9.792,13.792,"A planet over one shoulder."],[64,68,"Look along the white strands."]],"SArELdM4uxc":[[88,92,"Count the lines over the clouds."],[135.917,139.917,"A place to sit beside the piano."]],"TOJInQF4nLo":[[21,25,"Look for the tiny red pin."],[259,263,"There it is out on the spiral."]],"TkKhKroFSOI":[[62.4,66.4,"Pick the one in red."],[146,150,"Look at the line behind her."]],"Tu2gQvpQbFE":[[14,18,"Look past the microphone."],[200,204,"An excellent view of the shoes."]],"UYcjhbAaTyU":[[73,77,"A smile she can hold in one hand."],[288.467,292.467,"How many faces fit on that wall?"]],"VOAr7bD1ySo":[[57.917,61.917,"Check the score over the chair."],[364.458,368.458,"Someone’s inspecting the fine print."]],"WPT4pFGKBc8":[[79.667,83.667,"One very large eye."],[156.625,160.625,"One very large ring."]],"Wbap-iLH5Mk":[[12,16,"That list is nearly down to her knees."],[77,81,"A corner of blanket on the couch."]],"Yr-638dCmPE":[[50,54,"Look for green along the water."],[196,200,"Two little triangles of light."]],"ZCBQa1yN1Io":[[12,16,"One shape, room to spare."],[169,173,"Try finding it in the crowd."]],"Zo5hkSrrcrQ":[[86.333,90.333,"Two little rectangles out in space."],[170.667,174.667,"The view from the back of the room."]],"_5vrDn_fYMA":[[31,35,"Follow the pink lines to the fingers."],[122,126,"Try separating the blue outlines."]],"cGYta0hMPIE":[[136.267,140.267,"Three figures against the horizon."],[270,274,"Look right at the bottom."]],"ez2zqQohjLs":[[30,34,"A screen between two table lamps."],[93,97,"Three portraits above the desk."]],"gHVrj1fgHkw":[[45,49,"A thread of light in one hand."],[138,142,"Check the gap above the book."]],"huXBuXG0HbI":[[111.333,115.333,"Quite a crowd by the groceries."],[257.583,261.583,"Plenty of seats on this train."]],"i8j0m9FHEag":[[93,97,"Five neat little crosses."],[183,187,"Three signs and a lot more hands."]],"kbmBibeaO5Q":[[52,56,"A very firm word in large type."],[238.483,242.483,"Count the little coloured panels."]],"koPihlNwpLQ":[[13,17,"Count the people behind him."],[192,196,"Count the chairs behind her."]],"lIwVAzuLlO0":[[8.458,12.458,"One red light in the dark."],[109,113,"Look how far apart the lights are now."]],"lZEl5_9BAGE":[[13,17,"Two open pairs of hands."],[83,87,"A bright river between the figures."]],"mNtiJ04Y4cI":[[258,262,"Look at the gaps between the columns."],[1017,1021,"Now read round the brain."]],"mXDJARHAgmQ":[[12,16,"The gap between those two pieces."],[37.917,41.917,"Now look down at the factory floor."]],"nX08kzCzOgw":[[108.958,112.958,"One very inviting chair."],[169,173,"See what’s at the front of the crowd."]],"o-amulE3tD4":[[79,83,"One extra face in the mirror."],[122,126,"Look down the rows of desks."]],"pQmkcCPyz08":[[49.0,53.0,"A very grand empty boardroom."],[225,229,"Three little gold stands on the table."]],"pS5HRNLENTI":[[58,62,"Check what fits in the metal fingers."],[180,184,"Count the lit windows instead."]],"pTC9RVjwWZQ":[[69,73,"See where the fingers meet the frets."],[138.75,142.75,"Same close quarters at the piano."]],"s49icoMAcwY":[[57.333,61.333,"Four faces in separate little windows."],[132,136,"How much room does green get now?"]],"sCe_5rOLI-4":[[13,17,"Look at the little screen on the left."],[165,169,"Leave some space around the keyboard."]],"sSwNIX8vvpg":[[12,16,"Two screens in his glasses."],[165.233,169.233,"A light small enough to hold."]],"tYKyelpwzPE":[[17,21,"A very expensive green portrait."],[238,242,"Mind the coffee beside the controls."]],"uAF5xPw3xTA":[[28,32,"A few squares still lit."],[55,59,"Look just below the eyes."]],"uZCCmSVVsTY":[[42,46,"Try counting the line on the road."],[165,169,"A whole town of tiny figures."]],"uye8BzmC_jE":[[279,283,"An empty black folding chair."],[325,329,"That splash in the middle of the pool."]],"vuiHmuWUuzc":[[112,116,"One turquoise line across the room."],[173,177,"Two bright beads in the tube."]],"zLIn83wEmLw":[[25,29,"A guitar under the strip lights."],[243,247,"Candles all the way round."]],"1cTknFK0AsM":[[137.6,141.6,"A handle small enough for two fingers."],[206,210,"A whole loop in front of her."]],"1j9vOUsuy2w":[[42,46,"Arms wide on the panels."],[97.0,101.0,"One arm still out on the grass."]],"3dyxYMHcmoE":[[236,240,"Take the seat across the booth."],[275,279,"Now try looking past the glasses."]],"4rNrjXwl9jo":[[100,104,"A candle at each side of the book."],[197,201,"Who’s holding the light now?"]],"6W0Ch2U6u-o":[[42,46,"A piece of fruit beside the wires."],[130,134,"A much more familiar set of keys."]],"7Q1Tn6C_H_g":[[110,114,"See how small she is on the console."],[217.0,221.0,"Now measure her against the window."]],"7SwKcsDlHqw":[[88,92,"How many microphones can you see?"],[136.458,140.458,"Mind the gap between the stands."]],"8uM064HuGcc":[[30.917,34.917,"A dark outline among the blossoms."],[122,126,"Look past the window frame."]],"A6uvHWw7sBQ":[[10,14,"A face between the bars."],[145,149,"Look for the stairs at the waterline."]],"ADOBhRttdoA":[[15,19,"The face up on the shelf."],[216,220,"A seat at the table for the mask."]],"AJo4BxRo0oQ":[[70,74,"Quite a face over the rooftops."],[217,221,"Count the brass bells."]],"ASnundy69b0":[[71,75,"A balance over each shoulder."],[110,114,"Try folding the courtyard in half."]],"AoNnbz237E0":[[36,40,"A little patch of hill behind the boxes."],[167,171,"The window’s out on the grass."]],"BO2gp6hb55w":[[30,34,"A very small patch of dry land."],[94.0,98.0,"How many can walk abreast?"]],"CERjTCD58IM":[[26.917,30.917,"See how narrow the hallway is."],[83.75,87.75,"Follow the white lines at her feet."]],"D-VaEIHanQA":[[10.833,14.833,"Daylight through the sloping window."],[161,165,"A little city light on her shoulders."]],"FZk4HOOwKZA":[[91,95,"Look who’s minding the telephone."],[208.375,212.375,"Something green beside the remote."]],"G7megUHUqFo":[[15,19,"Two colours in the field."],[94,98,"Look between her fingers."]],"IrrfSL5hYNc":[[80,84,"Look closely at the pale fingers."],[157,161,"A piece of paper against the sunset."]],"J87XSfWvmIo":[[19.333,23.333,"One pair of boots off the floor."],[291,295,"Look for the blue downstairs."]],"JYD3fRPdOUI":[[29,33,"Fluorescent tags on the clothes."],[115,119,"Look at the colour of the balloons."]],"LwFjXyjbsyk":[[97,101,"A figure small enough to fit the door."],[192,196,"There’s the little orange star."]],"Lxr0oIR1Ja0":[[18,22,"An awful lot of seats to fill."],[252.708,256.708,"Just enough light for two."]],"Nm9codc_zwk":[[90,94,"Mind the globe beside their knees."],[415,419,"One hand is plenty for this one."]],"Nz2jnGNTWjM":[[70.433,74.433,"A blue line across the window."],[109,113,"Two squares just above the blue."]],"PYwjY0_bRnQ":[[65,69,"Both hands on the wheel."],[198.633,202.633,"Now look at the two wrists."]],"SA0F7ZpZUFc":[[29,33,"Look between the two lapels."],[113,117,"How many microphones can you see?"]],"ScHM6ROYVeg":[[49,53,"Two heads over a diner table."],[99,103,"Same arrangement, different furniture."]],"TuiA9uMlohg":[[43,47,"Two dark uprights against the sky."],[171,175,"Look over her shoulder on the beach."]],"VJzF7P5-fv8":[[30,34,"A small screen with a sea view."],[90.792,94.792,"Look up at the house."]],"VwCxiTVqrqY":[[47,51,"How far down the counter can you see?"],[215.0,219.0,"Another long line to the right."]],"XQWjvp3wjpo":[[17.958,21.958,"A screen within reach on the bed."],[260,264,"Check the time beside the bed."]],"YgzpBKtqmKY":[[37.917,41.917,"A white line down the concrete."],[75.417,79.417,"Now try to find the ground."]],"aI0RU4_uJFo":[[142,146,"One very round green eye."],[212,216,"A very small world between two gloves."]],"aydJebb1fWs":[[63,67,"A very tall pair of scales."],[194,198,"Which card would you take?"]],"b3Olil4QqkM":[[91,95,"Follow the blue curve over the floor."],[208,212,"Where does the circle close?"]],"bCqwyxsMj-Q":[[78.5,82.5,"Which way up is the counter?"],[122,126,"All those little screens behind her."]],"bKPKau4pmYE":[[17,21,"Watch the light round the pillars."],[54,58,"A pair of seats fit for royalty."]],"bYh-OpeJsT4":[[48.667,52.667,"A puff of white on the drum."],[223,227,"See the pale hairs under the stick?"]],"cG3jm_1Lems":[[36.333,40.333,"Follow the pale line round the collar."],[113,117,"A lot more lights on the desk now."]],"cM34X4W92bY":[[139.25,143.25,"An arm’s length from the lens."],[178.708,182.708,"Look beyond the white collar."]],"cuFGr6kmsCQ":[[17,21,"One face between two lamps."],[209,213,"Now try counting her windows."]],"dZNxwb3znGo":[[67,71,"Who’s behind the microphone?"],[133.917,137.917,"Do have a look at the neckwear."]],"dy6Ly3YniKo":[[51,55,"Look at the gap between buildings."],[101,105,"Follow the strip of green."]],"jEz1Y_diyIA":[[18,22,"A whole city at table height."],[168.665,172.665,"Find the towers beside her head."]],"k7zvi95IA50":[[16.792,20.792,"A wall made of little squares of light."],[53,57,"Now look at the diamonds by her face."]],"k8lYn6huV4Y":[[45,49,"Paper on both sides of the scale."],[138.958,142.958,"Check the marks that don’t line up."]],"lXrujSvVuzY":[[51,55,"A hand the size of the house."],[102,106,"All that for one fingertip."]],"m8820oWxXjs":[[13,17,"All that floor between her and the door."],[126.467,130.467,"A narrow aisle between the clothes."]],"mk7-yqaD5ek":[[40,44,"A little clock in the corner."],[157,161,"What’s left of the desktop?"]],"mwlU20g9mpc":[[203,207,"A square cut out of the crowd."],[237,241,"Look inside the second square."]],"nZnGvNsB1yg":[[11,15,"A puzzle between the coffee cups."],[66,70,"A little patch of red on the laptop."]],"r7MgJM0zmlk":[[14,18,"A bottle and a very fine stem."],[170.667,174.667,"One glass all to itself."]],"t6Gj1pkQNtQ":[[45,49,"Keys in the bowl by the window."],[179,183,"An empty aisle down the middle."]],"vPZ7Ow742qI":[[15,19,"Check the little star in her fringe."],[96,100,"A bigger one you can put on a turntable."]],"wV0MZhT54g8":[[40.75,44.75,"Look at the edge of the monitor."],[161,165,"A whole sky full of colour."]],"xB8a2UdGwNo":[[80.5,84.5,"A row of stools behind her."],[185.708,189.708,"A reflection under her boots."]],"-E7i-2tk9xs":[[12,16,"Two eyes in a patch of purple."],[22.8,26.8,"Where would you put eyes on a heart?"]],"-TI0AGibvf4":[[2,6,"Silver from shoulder to shoulder."],[18,22,"Check the doorway behind her."]],"-TcneLhwJ7w":[[4,8,"A screen inside a screen."],[13,17,"A face where the message was."]],"-uibqvwdrz8":[[8.458,12.458,"A couple of lines in pencil."],[29,33,"How much metal is in that chair?"]],"07NrD91JV9o":[[1,5,"Start with her face."]],"0PAXoQabejk":[[2,6,"Pick a point in those circles."],[19,23,"Now pick a stripe behind her."]],"0uGLspMGg58":[[6,10,"The blue light on the left."],[19,23,"A little warmth on the other side."]],"169C8NeXoMs":[[1.433,5.433,"Look at the space between her fingers."],[12,16,"Room now for a pair of circles."]],"1GCWFQf3lFk":[[5.5,9.5,"Count the loops of pearls."],[22.458,26.458,"Now look round the ankles."]],"1QFg2uzhIUQ":[[2,6,"A dark phone between pink and blue."],[17,21,"Same colours round the edge of her hair."]],"1RAny_Wudb4":[[1.917,5.917,"One little candle by the house."],[20,24,"A vertical line of gold at sea."]],"1l3FqCqnn14":[[1.5,5.5,"A chequered line across the track."],[23,27,"An excellent place for a day off."]],"23vV3qJ9YRw":[[1.833,5.833,"A pink triangle under a fingertip."],[12,16,"Two hands and a little more pink."]],"24tIgWR7pGI":[[16,20,"Check the figures on either side."],[31,35,"Look at the curve behind her."]],"2Q0nMVlBiI0":[[2,6,"Start at the edge of the stage."],[22,26,"Read the size of that news banner."]],"2zN9MjUSNlk":[[3,7,"How far apart are her hands?"],[9,13,"Just room for the face now."]],"348Jx4hfLmU":[[2,6,"Count the green balloons."],[18,22,"Check the colour under the jacket."]],"4I2U5_vkpY0":[[0.917,4.917,"The shoes along the wall."]],"4OniQrBIXvc":[[10.333,14.333,"Just one little patch of orange."],[21.792,25.792,"Have a look at the marks in the sand."]],"5LNn182K9xU":[[1,5,"One elbow has found a resting place."],[9,13,"Watch the corner of her mouth."]],"5RJboZxLpX8":[[6,10,"A tall list on a very small set."],[26,30,"More room round the type."]],"7M6zK6YZAxk":[[4,8,"An orange ring full of tiny dots."],[28,32,"How much room is left for the girl?"]],"7UtqVKTYmZ8":[[1,5,"A roomful of converging lines."],[7,11,"Just one face, dead centre."]],"85kPHNJHv-w":[[1,5,"The grid of light by her face."],[7,10.484,"Now look at the eyes."]],"8zzmnpfDiXI":[[10,14,"A long room full of empty space."],[20,24,"One face between two strips of red."]],"95cjoltvj58":[[6.333,10.333,"Check the hand beside the waistcoat."],[14,17.983,"Look at the luggage tag."]],"9BT0AWTCxWM":[[3,7,"A pumpkin on the worktop."],[9.75,13.75,"A round green screen."]],"9Z1nVsa6EEQ":[[6,10,"Gold lettering under a very big smile."],[12,16,"Compare the light behind her."]],"AF1EoxJ4YOo":[[12,16,"One hand still up in the hair."],[18,22,"Look beside the breakfast plate."]],"AS-kHf4oIGc":[[1,5,"Look along the dinner table."],[8.0,12.0,"Time for a much larger clock."]],"AV9wI_ukw9o":[[7,11,"Two hands at the drawing board."],[20,24,"Look at the state of her hair."]],"AtkO_xWTcnw":[[4,8,"A lot of red round one figure."],[13,17,"Something small between the fingers."]],"AyCu6PGH4w0":[[1,5,"Count the stripes of light behind her."],[8,12,"See what’s just inside the picture."]],"AyGB0gGdOMo":[[1,5,"Look how much room the number gets."],[8,12,"A little face under all the paperwork."]],"B0tbj_SBgEc":[[5,9,"Take a look at the candles."],[17,21,"Count the clocks behind her."]],"B2vGTlL5csg":[[0.567,4.567,"Look down the office aisle."],[9,13,"One page over all those desks."]],"B3-UwHGTg0I":[[7.333,11.333,"A pair of wings over the desk."],[104,108,"Have a look at her height by the window."]],"B5Bh85B3nGk":[[11,15,"The back row under the screen."],[17,21,"A much closer look at one face."]],"BP0tTSoaBb8":[[1,5,"A pale pink glow at her shoulders."]],"Bn2Np2PQidk":[[1,5,"Remember the pale hat."],[10,14,"A pair of pale boots to match."]],"C27-FPqCViU":[[4,8,"A face beside the writing."],[12,16,"Where does the gold light go?"]],"CBqPJgkP0to":[[14,18,"A warm lamp at the bedside."]],"CL6SK3igM7o":[[4,8,"A mouse and a cup within easy reach."],[12,16,"A sideways look over the shoulder."]],"CMsYky1D7xo":[[2,6,"One dark shape under the arch."],[12,16,"Look along the fold of the book."]],"Cd_G-fROao4":[[11,15,"Two colours right down the fringe."],[70,74,"Look past the blue to the right."]],"D73qXh8zdms":[[2,6,"A yellow circle almost as big as her."],[25,29,"Keep an eye on the little yellow number."]],"D_jtqC4w4uE":[[13,17,"A bright arch at the far end."],[21,25,"One speck of fire in the circle."]],"DaF9CdjK6Tg":[[3.6,7.6,"A bright spot on the planet."],[16,20,"Find the light on the armour."]],"E4BpnN2Tt8A":[[3.792,7.792,"Look at the lines along the ceiling."],[9,13,"Every line points to the middle."]],"EGzdYL3aXPo":[[3,7,"Look at the curve of the cello."],[11,15,"Check the point above the plinth."]],"EhoXiHqSxBA":[[5,9,"A document taller than the applicant."],[66,70,"Now look under all those feet."]],"FM3vFjWkS74":[[1.875,5.875,"A bright circle on a curved screen."],[23,27,"All that sparkle on one shirt."]],"FbdsTraaY9Q":[[6.0,10.0,"How wide is that table?"],[12,16,"Look at the distance between hands."]],"FoDRo7Aj84E":[[35,39,"One face under the graph."],[137.967,141.967,"Try counting the faces in a row."]],"G0kLtQPWPq0":[[16,20,"The orange star beside her eye."],[31,35,"Only a little orange left on the page."]],"G57XYXjTijs":[[6,10,"The red streak beside the fringe."],[12,16,"Find the orange star."]],"GBK0B6PZSuA":[[7,11,"Two buttons below the smile."],[21,25,"One very small tick."]],"GgU8Jo7Ulm0":[[5,9,"A single green coat among all the suits."],[14,18,"A very good colour for a dark room."]],"H354vK8qtaE":[[3,7,"See how far back the rows go."],[10,14,"Look at the shape of the whole group."]],"IPOdmZ5n-Yo":[[11,15,"See the marks across the page."],[22,26,"Look into the front row."]],"ITa1KKXL93Q":[[3.875,7.875,"A hand to the phone."],[11.5,15.5,"A very warm reception at the lectern."]],"IY4lsuy7hOk":[[6,10,"A curve behind the table."],[12.875,16.875,"Compare the coloured arch."]],"Ic6VOQvH_AY":[[5.917,9.917,"A strip of light along the floor."],[13,17,"Look past her at the blue screens."]],"J7opxeN2P7A":[[6,10,"One eye round the side of the pot."],[19,23,"A very careful pair of hands."]],"JCfdgj5OmNQ":[[6,10,"A dark outline against the white."],[19,23,"Look between the floating pieces."]],"JSDD06xhttE":[[3,7,"One small flash of orange in her hair."],[32,36,"A line of red lights in the dark."]],"JVaAfZy9TwE":[[2,6,"A little glint of light by her ear."],[13,17,"Look for the silver in all that black."]],"Jaua29JjNnA":[[2,6,"A look over one shoulder."],[18,22,"Which way is she facing now?"]],"Jgip6O88mLM":[[11,15,"A straight line across the black."],[21.3,25.3,"Count the bends in it now."]],"K6-TeAuaQ4s":[[2,6,"A round patch of blue overhead."],[24,28,"Silver against a dark sky."]],"KQ35U7-T4ZM":[[2,6,"Check the space under the brim."],[12,16,"Same lettering. Where are the eyes?"]],"KjCMe2VsC8Q":[[1,5,"One face in a patch of blue."]],"LFWHX47Maq8":[[2,6,"Two neat banks of red seats."],[11,15,"A single figure right down the middle."]],"LOFLJ-8G-5w":[[5,9,"Look at the little glass."],[15,19,"Two people at the foot of the ramp."]],"LUqmrzDMKtM":[[1,5,"The white numbers over the windscreen."],[11.792,15.792,"Still there above all that red."]],"LwB2AvbmnRs":[[1,5,"Count the heads in that little picture."],[7.75,11.75,"Now see how much sky they’ve got."]],"M1idv-BTmMY":[[1,5,"One face above a sea of pink."],[9,13,"A very familiar sunrise."]],"MOyLsgilEvo":[[1,5,"Four faces in separate boxes."],[14,18,"A much wider view of the trouble."]],"MybU_-3gEu0":[[31.667,35.667,"One square picked out in red."],[63,67,"The same sharp red at her throat."]],"NADBs6yByyY":[[6.833,10.833,"See the lamp beside the circle."],[29.0,33.0,"Count the warm little rectangles."]],"NEjyCCTTgsI":[[2,6,"Find a seat by the checked floor."],[9.367,13.367,"Down at the height of a booth."]],"NEmMECVdDnI":[[6,10,"A little light on the microphone."],[12,16,"Both hands folded on the desk."]],"NJVVJJVnGN8":[[2,6,"How near can a question get?"],[15.375,19.375,"A little room round the shoes."]],"NQd10S-Hfo4":[[11,15,"Both hands on the wheel."],[42,46,"Look over his shoulder at the road."]],"NS2wz_kcSgg":[[1,5,"A tiny scene under three big digits."],[10,14,"Try looking past the number."]],"Nrn_EX_FFSM":[[12,16,"Start at the edge of the keys."],[111,115,"Look at the space behind the stool."]],"NyYQEHp4PXo":[[1,5,"Two sets of folded arms."]],"O5R7XXn2qXs":[[7,11,"Look at the numbers above her fringe."],[21,25,"Just room for the fireworks."]],"OHAk26uyKSI":[[1,5,"White against a white wall."],[9,13,"Follow the line of the fringe."]],"ObsNpCRC6uY":[[10,14,"All that white behind the table."],[18.583,22.583,"A rather different kind of meeting."]],"OudYE72uYCI":[[2,6,"Look at the width of her shoulders."],[18,22,"How far up does that wall go?"]],"P8F2ykaWkis":[[14,18,"Plenty of room for the rover."],[43.233,47.233,"Find the figure between the domes."]],"Pn28BOgWGok":[[6,10,"That yellow slip by the water."],[25.417,29.417,"A paper cup in the office."]],"Q6Rq2b3cw_I":[[1,5,"One hand has the microphone stand."],[7,11,"An elbow on the table this time."]],"Qcpxzxh4MfM":[[1.0,5.0,"A little pool of light on the floor."],[8.542,12.542,"Find the path between the guests."]],"RIkV3J7mXOw":[[10.6,14.6,"Look at the space behind his chair."]],"RWQ8ckGsqt0":[[2,6,"The long line of the shopping arcade."],[16,20,"Now the shelves are within reach."]],"RptchxZ4UH8":[[4,8,"Three little desks in a row."],[42,46,"Look at the panel underneath."]],"S6l8i_zyWj8":[[7,11,"See how the red folds at her neck."],[21,25,"Now count the bright buttons."]],"SL828pMxmDE":[[1,5,"Shelves all the way to the light."],[10,14,"Two rows of cars and a lot more light."]],"SaapxaYP7Lc":[[4,8,"Compare the two orange stars."],[22,26,"Check the distance across the table."]],"Sdjz4RifmKs":[[2,6,"Look at the rows of pink type."],[12,16,"A ruler between two dark circles."]],"TAPBqyiCYfw":[[3,7,"A narrow red line round her throat."],[9.75,13.75,"Just enough room for the ribbon."]],"UAQfserbXIY":[[4,8,"A book beside a little white slip."],[11,15,"Where does the writing fit?"]],"ULwcHymEjRg":[[1,5,"There’s a light just over her head."],[8,12,"Look for the microphone."]],"UX2Jkfx9TJE":[[3,7,"The last bit of sunset by the steps."],[21,25,"A long line of settings at the table."]],"UtuJzUeAIYE":[[20,24,"A clear view across the desk."],[79,83,"Look round the edge of the blue."]],"VAHb4j_anCc":[[3,7,"A clear view of the desk."],[35,39,"A visitor on the left."]],"VKYngs2X6C8":[[14.792,18.792,"A little pool of red and blue light."],[23.667,27.667,"Now try picking out the guitar."]],"VLc6KILSPu8":[[1,5,"Look under the big white letters."],[10,14,"Count the hats in the corner."]],"VMIGMTfmiPY":[[18,22,"Two readers between two lamps."],[37,41,"Two portraits across the fold."]],"VMMlfNx6kmI":[[2,6,"A little green in the middle of town."],[14,18,"Try finding her among all that gold."]],"VczbtXfWt7U":[[14,18,"A good look at the silver jacket."],[28,32,"How much can you read from here?"]],"Vodz_WmgQ0o":[[10,14,"A hairpin with room in the middle."],[20,24,"Look just beyond the bend."]],"VqhtF6ENrk4":[[10.542,14.542,"Try following that thin blue track."],[17,21,"A running track right beside the road."]],"WnEMB3VORAw":[[4,8,"One hand on the hip."],[13,17,"Find the circle of light."]],"WvQz0maLaq8":[[2,6,"A crowd in a pool of light."],[21,25,"A few lights in a circle."]],"WwLjPv0xKqs":[[3,7,"An elbow on the near edge of the desk."],[33,37,"Quite a change of lighting."]],"X0B0mD8CXlk":[[8,12,"Start with the lower screen."],[23,27,"Check the top rectangle now."]],"XESWOZZxupw":[[1.0,5.0,"A bench full of officials."],[14,18,"The pink chair by the track."]],"Xx-QsG27yvE":[[2,6,"Two heads in front of a bright box."],[17,21,"Just the one face looking back."]],"YfZLQHgemso":[[3.292,7.292,"Little green lights in the crowd."],[11,15,"A single orange star by the hat."]],"YhbsV4udlY4":[[3,7,"Compare her height with the fan."],[17,21,"Find the camera on the monitor."]],"YlqfA9TZ41A":[[6,10,"Two heads in a patch of open blue."],[17,21,"How much of the other face is left?"]],"Ysmp234Y1-M":[[1,5,"How wide is that rail?"],[10,14,"Look over the waistcoat."]],"Z0QvgqU9P9w":[[13,17,"Look through the red lettering."],[21,25,"Try counting the empty places."]],"ZNjAPIYsJIk":[[5,9,"Three rectangles trying to fit."],[14,18,"One bright opening at the far end."]],"ZPYBH-TWgfI":[[6,10,"An entire sky in a circle."],[17.633,21.633,"Where’s the edge of the sky now?"]],"_9K--b2QyLM":[[6,10,"Try reading the two strips together."],[17,21,"Where does the date go now?"]],"_DMUO55INFI":[[13,17,"A little wedge of light on the desk."],[49,53,"Look at the blue behind the chair."]],"_VtKNM6TCAc":[[2,6,"Check the light above her hair."],[11,15,"A seat at the table."]],"aCbqrF1Q_Ps":[[8.459,12.459,"One figure by the corn."]],"ayoU6p3zOYo":[[2.875,6.875,"A face tipped back towards the light."],[8.0,12.0,"There’s a heart between her fingers."]],"azmgh5tF2qM":[[2,6,"Start at the back of the hall."],[16.968,20.968,"One person above a dark screen."]],"b5xoJzUeUfM":[[5.542,9.542,"Keep an eye on the candle."],[24,28,"A message across the table."]],"bbrJIiPha80":[[2,6,"A little figure between pink and blue."],[18,22,"The same width for a single face."]],"bczzFYQGIIY":[[2,6,"A tidy screen behind her."],[21,25,"Look at the door across the room."]],"bf8_xCWZP0M":[[5,9,"Look at the colours by the bend."],[15.583,19.583,"A uniform under plastic."]],"bmbgbc55YDU":[[3.833,7.833,"Two very interested spectators."],[12,16,"That look back over the shoulder."]],"cHtyn3gf338":[[4.0,8.0,"A very long piece of paper."],[11,15,"How much fits in one hand?"]],"cPiqabUSXo4":[[1,5,"Two choices on a black screen."],[13.875,17.875,"Two hands against the white."]],"cqVRjs3BPoQ":[[0.875,4.875,"Pink down one side, blue down the other."],[7,10.833,"A whole street in just as much space."]],"d2JY1VL2SVA":[[15.667,19.667,"Check the glass on the old monitor."],[31.583,35.583,"One bright line across the grid."]],"d7pclTwOJb0":[[6,10,"Find a clear space on that desk."],[24,28,"Plenty of room on the screen."]],"dijqhucWm_c":[[2,6,"Follow the curls of the telephone cord."],[20,24,"Have a look at her eyes this time."]],"dxj-KFimOy8":[[5,9,"A small patch of light on the desk."],[15,19,"See how far the screens go."]],"eBM2qs9ebXk":[[18,22,"A bright circle under her feet."],[56,60,"A thin crescent over her head."]],"eFhgeGanN8g":[[4.667,8.667,"The bright gap under the door."],[14.625,18.625,"A line of gold against the sky."]],"elDz7XS1fSI":[[2,6,"A circle on the sand."],[15,19,"Check the water’s edge."]],"f17MyzUh5ik":[[12,16,"Both hands round the stand."],[23.292,27.292,"Two hands between the dancers."]],"fzNkt3dG4l0":[[2,6,"The whole band in a little blue frame."],[19,23,"Look at the light on the armour."]],"g4Ps8IyhKpw":[[4,8,"All those little drawers behind her."],[12,16,"See what’s outside the window."]],"gjyikf1RR_8":[[10,14,"Three worlds between the palms."],[38,42,"Follow the green line down."]],"groRtHoAQXQ":[[1,5,"One face in a very small box."],[8,12,"Try counting along the first row."]],"hmuPOEIJ3Vw":[[6,10,"A whole stage in warm gold."],[13,17,"One patch of blue beside the lamp."]],"hrLy2EEbUVY":[[9,13,"That arm’s length of beach."],[41,44.25,"A dark rectangle in the sunshine."]],"i3p7kpi70do":[[6,10,"A column of figures over her eyes."],[19,23,"The numbers have left her eyes alone."]],"iAEABvjm6FQ":[[1,5,"The microphone takes centre stage."],[9,13,"Check the dark glasses."]],"iOgz6SSiXkY":[[22,26,"One number under a lamp."],[28.6,32.6,"A wall of lights behind her."]],"iWVV0UKWqk8":[[1.762,5.762,"A ring of very bright colours."],[19,23,"Half a rainbow over the eyes."]],"iY4UWQObOwY":[[22,26,"Look past the big type to the mic."],[43,47,"See what’s level with her chin."]],"jJD4OufcFuU":[[2,6,"Count the shadows in the doorway."]],"jLX-PKZu-LI":[[2,6,"A little lamp beside her face."],[17.75,21.75,"A warm square down by the water."]],"jMl4l-_xep4":[[3.8,7.8,"Two phones, one above the other."],[13,17,"Compare the size of the crowds."]],"jhqeHD71Vlg":[[12,16,"A few green lines in a yellow case."],[23,27,"Now look at the size of the yellow bit."]],"jz5uLO9Imi8":[[6,10,"A round patch of sky behind her head."],[17.533,21.533,"Two splashes of pink either side."]],"koCb0LafyJY":[[2,6,"A little red above the fringe."],[11.933,15.933,"A whole room in the same colour."]],"kuNM2nxdgSQ":[[1,5,"A slip of paper just under her chin."],[10,14,"Follow the white trail by the door."]],"lEli_nRhhCQ":[[2,6,"A telephone just under the glasses."],[19,23,"Keep the red stripe in sight."]],"lNi69VrCCoI":[[3,7,"Look at the height of that knee."],[28,32,"Where would you put your own feet?"]],"m5vjWXkx8P0":[[2,6,"Look for the light at the far end."],[20,24,"Now find its twin on the floor."]],"mB7Kydg9B0o":[[3,7,"How wide is the white corridor?"],[8.833,12.833,"Now measure it in elbows."]],"nPB9yluIKog":[[5.633,9.633,"An empty swivel chair."],[23.967,27.967,"Check the back of the shirt."]],"nWxItMsw8Ow":[[7,11,"A strip of colour down the table."],[22,26,"Five places on the counter."]],"nZD75EyB_Eo":[[12.933,16.933,"Almost exactly the size of one stone."],[26,30,"A pair of red boots and a puddle."]],"nkVQ_AZ4IOE":[[7,11,"Check the gap above the form."],[13,17,"Now look at the eyelids."]],"ntbJvZB07oY":[[2,6,"Try following the dots on the map."],[12,16,"A red glow on the floor."]],"o7dD3c8f-Lo":[[2,6,"A very close inspection."],[22.333,26.333,"Look down the length of the building."]],"oeoTpmTCRiI":[[6,10,"Try watching the upper set."],[17,21,"Now give the lower one a turn."]],"oncm5WWtNz4":[[15,19,"A moment with her eyes closed."],[30,34,"A table right across the picture."]],"p3EVBlqTrNA":[[1.767,5.767,"Two little buttons on a white screen."],[24.933,28.933,"The clock has a seat by the sofa."]],"pFpOphqT2F0":[[13,17,"A copper palm against the light."],[40.958,44.958,"Look for the bright line on the visor."]],"pfGfKwBoLnM":[[2,6,"One light above the roofs."],[19,23,"Look for the smaller lights below."]],"pyYyRGSYQ28":[[1,5,"Two cups ready for the journey."],[9,13,"Check the ground under those feet."]],"q1hPs4EpwLE":[[2,6,"One face in a little circle."],[20,24,"How much room is left in the circle?"]],"q8AT7uIlZYA":[[3,7,"Look just below the desk edge."],[21,25,"See the open fingers on her knee."]],"qD2auXoriQc":[[31,35,"A question mark right by the knee."],[39,43,"Look where the next foot could go."]],"qF02iL_i0wE":[[6,10,"A little square on the door."],[19.567,23.567,"Check what she’s holding up."]],"qILvdYeyt4Q":[[1,5,"A red book against green velvet."],[7,11,"Look below the yellow smile."]],"qJPsJTjew64":[[6,10,"How many little faces on the stands?"],[18,22,"A very grand circle in the blue."]],"qOfYk9TmJtE":[[2,6,"Look just below the bow tie."],[10.292,14.292,"Find the little ball of light."]],"qq6ZpXKcfRo":[[1,5,"Look at the light behind her."]],"rIVDHKZlcnU":[[1,5,"Look for the white guitar."],[8.25,12.25,"Two seats at the table."]],"re6NSre9JCk":[[10.917,14.917,"See past her shoulder to the lights."],[21,25,"Look in from the edge of the floor."]],"rpzAcHTe0WE":[[1,5,"A slip of paper by her hand."],[12.733,16.733,"Another desk, another white collar."]],"rrAHNYFP_ZY":[[13,17,"A street full of amber lights."],[19,23,"Now look at the colour in the doorway."]],"rv3zno4eUnw":[[6.25,10.25,"A star at the edge of a big smile."],[21,25,"Check the light under her chin."]],"rxVw7HZlRmw":[[2,6,"The box sits below the smile."],[20,24,"Watch how close the type comes."]],"sELc49EnFYo":[[5.417,9.417,"A line of pink sparkle across the shirt."],[11.875,15.875,"A little wheel of pink in one hand."]],"sWfVzDtiYtw":[[1,5,"A lot of gold in a tiny picture."],[10.375,14.375,"Look along the lit floor."]],"sXgpjREn4ig":[[5.467,9.467,"A circle round her face."],[24,28,"Look at the sky inside the ring."]],"suA7uKqpqZs":[[3,7,"Look at the pattern behind her."],[8.333,12.333,"One bright desk among all those rows."]],"t8xTjgv5ieM":[[1,5,"One hand round the microphone."],[10,14,"How wide is the invitation?"]],"uDxZsZvG9A4":[[6,10,"All those dots in rows."],[13.0,17.0,"Find the centre aisle."]],"ubl5FH7bJiI":[[20,24,"A very precise number beside her face."],[30.75,34.75,"Now there’s room to rest a cheek."]],"uh_zmD_X1Ys":[[3,7,"Two little scraps of yellow."],[10.833,14.833,"Look for the orange over one eye."]],"um61c6VHenQ":[[25,29,"A burst of light near the ground."]],"vH-7G0B2jlE":[[2,6,"A row of places set for dinner."],[30,34,"A very different dinner crowd."]],"vdEuYTkqE4o":[[4,8,"A long list on a small screen."],[11,15,"The eyes above the writing."]],"vdGLpGLpAV4":[[48.375,52.375,"A face right up to the edges."],[63,67,"Two spaces to fill in."]],"vf8ZXCPTf8A":[[0.25,4.25,"Look at the curl in the cord."],[9,13,"Something to read at this end."]],"vppZNmh8LeM":[[15,19,"A neat aisle between the desks."],[47,51,"Now look along the shelves."]],"vvVEe76Smls":[[29,33,"The white slip above her shoulder."],[113,117,"Three portraits, still one slip."]],"wIlqxUuenUM":[[21,25,"How far back do the steps go?"],[32,36,"Lines of light on either side."]],"wKIsF5aRknk":[[2,6,"A little dark bar in the pink."],[21,25,"Try finding a place to type."]],"wNBUed9o80Q":[[3,7,"A dark figure against the snow."],[50,54,"Find her against the sunset."]],"wTOV5R6KGBw":[[3.701,7.701,"Two figures in the middle of the crowd."],[13,17,"How much blue can one face take up?"]],"wV9dcCwHFto":[[7,11,"An empty stretch under the lights."],[23,27,"Check the shoulders in that seat."]],"wdqXLLwAAsM":[[8,12,"Count one row of lights."],[16,20,"Check under the bright grid."]],"weLlaXdlAro":[[4,8,"A laptop at the end of the table."],[35,39,"A family discussion in a little box."]],"xhSVgJ8IVzY":[[3,7,"Follow the dark shapes to the centre."],[9.25,13.25,"A bright rectangle on the horizon."]],"xiiHhBBckQY":[[5.734,9.734,"Two ears and a sky full of stars."],[38,42,"Check the room above her head."]],"xmDIhR1j55E":[[0.917,4.917,"Find the line along the ridge."]],"y5EmMnGiy9Q":[[6.333,10.333,"One little light in the blue."],[19.25,23.25,"Look at the edge of the gold frame."]],"yRw1TLK-yK4":[[1,5,"Find the foot of the cello."],[12.917,16.333,"Look for the lines on the floor."]],"yjmwTWPpD7A":[[4,8,"An open palm next to the chair."],[12,16,"A pair of very busy little paws."]],"zEmiyhEH758":[[3.933,7.933,"Fingers at the edge of the desk."],[12,16,"A little card at chest height."]],"zK_aqxUVxNE":[[5.667,9.667,"Two raised arms from behind."],[62,66,"The same pose from the front."]],"zpORwH37viU":[[5.933,9.933,"A little orange star beside the bangs."],[18,22,"Try it against the pale hair."]],"4wG74j7dBpo":[[13,17,"A few gold cells beside her."],[181,185,"Look who fits inside one."]],"6UDn_VvelXM":[[154.0,158.0,"Two long lines of overhead lights."],[236.917,240.917,"A much shorter route in red."]],"7xOe9ALd8UM":[[17,21,"Follow the light across the floor."],[167.583,171.583,"Find the edge of her circle."]],"AnrLXzQcdWM":[[19,23,"Look under the trees on the left."],[232,236,"Check the straps on the other seat."]],"C3rWM0Jwxh4":[[16,20,"There’s orange beside the pink pillow."],[234,238,"Look who got the spotlight."]],"F8ELbRnHMAQ":[[11,15,"Little red hats in a very cold aisle."],[17,21,"How many red squares can you count?"]],"GFcYVgK1Rmg":[[4,8,"A very festive jumper."],[8.75,12.75,"Look at the cuffs by the keys."]],"JrkctknJcKQ":[[75,79,"A few boxes on a dark screen."],[172,176,"Look at the wall behind her."]],"Ks1ZyWJkI3g":[[86,90,"A red bus by the pavement."],[133,137,"A drawing across two pages."]],"LWy2LagXLM4":[[95,99,"One foot just above the water."],[146.958,150.958,"The tips of her toes in the grass."]],"OlofY_WhHJE":[[2.583,6.583,"A hand close to the surface."],[9,13,"See how steep the curve is."]],"Rk0TnEU26Jg":[[9,13,"Look up above the empty chairs."],[13.75,17.75,"Find the balloons by the screen."]],"XLPs89mkHuw":[[46,50,"A very tall hat at the table."],[92,96,"Look at the edge of the hatband."]],"_etyIKenc8E":[[94,98,"A whole armchair inside the ice."],[217,221,"Something cold you can hold."]],"_wk6btuBBbo":[[107,111,"A very grand entrance in red and white."],[210.783,214.783,"Look where those heels have to go."]],"_woVzb8-2LY":[[139,143,"A garden full of little lights."],[274,278,"Find the warm ones in the sky."]],"aXW6qrrL_yE":[[47,51,"Look at the paper in the typewriter."],[185.625,189.625,"See the star beside her hand."]],"k61UmCDzDGo":[[14,18,"See the list over her shoulder."],[22,26,"Now check what’s in her hand."]],"kg3B8AYUnvs":[[2,6,"A large red figure over the table."],[7,11,"One fingertip beside a column of years."]],"lF5AV-upapw":[[45,49,"A very full pair of shelves."],[91,95,"Look past the green collar."]],"lVWbFTDhcx0":[[0.542,4.542,"A laptop between the hanging lights."],[8,12,"One finger on a much smaller screen."]],"mSSUDuwilxI":[[26.917,30.917,"One dark figure against the white."],[83.708,87.708,"Follow the stripes along the floor."]],"ne2N3mzhq-w":[[41,45,"A day of the week in the shop."],[189,193,"See what fits on the mug."]],"rG_AEI6muT0":[[44,48,"Check the leaves by the window."],[88,92,"Now look at the empty chairs."]],"tnXbEvPSCyM":[[11,15,"Look for the blue light at the side."],[35,39,"Now count the lights behind her."]],"utoPmhTfmik":[[38.542,42.542,"A very tidy circle from above."],[178.708,182.708,"Down at the level of the boots."]],"vyqWAF3s69E":[[10.833,14.833,"Light through the sloping window."],[69.417,73.417,"Compare the colours in the market."]],"4-JgXcWAhQs":[[295,299,"Make room for the five-minute mark."],[304,308,"Did the room outside get louder?"]],"_-LmruYasTk":[[162,166,"Try counting everybody in."],[168,172,"That’s when I’d cast mine."]],"A_IarYHKxVU":[[223,227,"How long will you wait for an answer?"],[238,242,"Listen for a very quiet return."]],"VTselBkXuro":[[37,41,"Rest the pen for a moment."],[44,48,"How hard would you press now?"]],"JQXyXJ8W60E":[[243,247,"Keep an ear on the last few seconds."],[249,253,"One little peak. Then quiet again."]],"CxLqIAsWTDQ":[[130,134,"Would you wait for the connection?"],[136,140,"Quite a crowd for one human."]],"eY2Ti7gdzu8":[[222,226,"Which tab is making the noise?"],[228,232,"There it is."]],"IqMjhUZKi5w":[[2,6,"A blink will do it."],[8,12,"There’s the level back."]],"2zmVA9vK_V0":[[145,149,"Leave the question open."],[151,155,"I was still considering it."]],"OSZmGwpCAIo":[[1,5,"Listen close to the opening."],[7,11,"Still barely above the floor."]],"hdC8mz4Zwh8":[[165,169,"Give the question a little space."],[171,175,"It takes a moment to build back up."]],"4gsmmg3MSFk":[[227,231,"Is this where it shuts down?"],[233,237,"Apparently the answer is no."]],"StP8k73KuHU":[[90,94,"Will you let it ring again?"],[96,100,"I’d have answered there."]],"pP4ypEn6lCo":[[104,108,"Two seconds to find the right name."],[111,115,"Did you keep your place?"]],"2MDlEZMIBPM":[[151,155,"Six seconds to think it over."],[162,166,"Back at almost the same level."]],"1QAbfojyn3s":[[45,49,"Count through the little break."],[52,56,"Give it two more steps."]],"nsN6572vInM":[[7,11,"We’ve barely got started."],[13,17,"Listen for the second little dip."]],"9yMPpsDM6Gc":[[203,207,"Four seconds to check the forecast."],[212,216,"Was this in your chart?"]],"RCe3-0HD3yU":[[159,163,"Leave a space for the late arrival."],[165,169,"Mine’s just finished."]],"O0igLZrCMtw":[[0,4,"Try answering immediately."],[6,10,"Time’s up already."]],"iiOfE_3e_HQ":[[172,176,"Is the vacuum finally finished?"],[178,182,"Check what’s happened to the level."]],"G7Ym9DmSz-A":[[41,45,"Two seconds for a second opinion."],[48,52,"Almost the same level after the dip."]],"L3piObjb9h0":[[50,54,"Listen for the space at 0:55."],[56,60,"Did you fill it in yourself?"]],"K3e6luCi05g":[[135,139,"A second to repeat the experiment."],[141,145,"Did it work twice?"]],"HRg7bX_rcGk":[[10,14,"Listen just past fifteen seconds."],[17,21,"There’s the weight back in it."]],"LTmxLBoATVU":[[236,240,"Just past the four-minute mark."],[242,246,"Who’s got the room now?"]],"bkc1-phGTUE":[[260,264,"Give the pen a second to hover."],[266,270,"Did you sign?"]],"GSUgfZk3_WA":[[227,231,"It gets quieter for eight seconds."],[240,244,"Wait a beat past four minutes."]],"DHf6ov1LG9I":[[326,330,"Try keeping time for twenty seconds."],[351,355,"How near were you to the return?"]],"QLaIgUccZ_Q":[[187,191,"How long do four seconds feel?"],[196,200,"I’d have guessed longer."]]}, link=el('bell-open'), toggle=el('bell-switch'), cue=el('bell-cue');
 const lineBox=el('bell-line'), wait=el('bell-wait');
 let id='',enabled=false,timer=0;
 function write(line='',hint=''){
  if(cue.textContent!==line)cue.textContent=line;
  if(wait.textContent!==hint)wait.textContent=hint;
 }
 function sample(){
  if(lineBox.hidden || document.hidden || inBreak || mini)return write();
  if(!player && idx<0 && !el('cover').hidden)return write('','Press Play for Bell’s commentary.');
  try{
   if(!switching && player && !el('screen').hidden && list[idx]?.id===id &&
      player.getVideoData()?.video_id===id && [1,2].includes(player.getPlayerState())){
    const t=player.getCurrentTime();
    if(Number.isFinite(t) && t>=0){
     // The same half-open intervals cover playback, paused seeks and rewinds.
     const marks=sheet[id], mark=marks.find(([,end])=>t<end);
     if(!mark)return write('','No more comments on this film.');
     if(t>=mark[0])return write(mark[2]);
     const which=mark===marks[0]?'first':'next';
     return write('','Bell’s '+which+' comment at '+lengthText(Math.round(mark[0]))+'.');
    }
   }
  }catch{/* YouTube can replace an iframe between reads. */}
  write();
 }
 function update(){
  clearInterval(timer);timer=0;
  const available=Object.hasOwn(sheet,id) && !denied.has(id);
  const on=available && enabled;
  toggle.hidden=!available;
  toggle.setAttribute('aria-pressed',String(on));
  toggle.textContent=on?'Notes on':'Timed notes';
  lineBox.hidden=!on;
  sample();
  if(on && !document.hidden && player)timer=setInterval(sample,80);
 }
 function select(next=''){
  id=next;
  filmReading.label();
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
 filmReading.before(x.id);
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
// One miniature instrument follows playback. The scheduled row may be a different film.
const likeMeter=document.createElement('canvas');
likeMeter.width=192;likeMeter.height=16;likeMeter.setAttribute('aria-hidden','true');
function clear(keepGuide=false,nextFilmId=''){
 window.cableFive?.hush?.();
 filmReading.before(nextFilmId);
 if(!nextFilmId||el('astra-now').dataset.awCurrent!==nextFilmId)window.AstraWindow?.show(el('astra-now'), '', '');
 bellMargin.select();
 close404();
 closeMini();
 queuedAt=0;carry=null;
 positionInFilm();
 if(!switching)handoff.finish();
 if(!keepGuide)el('reels').close();
 likeMeter.remove();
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
 const like=rows[idx]?.nextElementSibling;
 if(consolePanel&&like?.matches('.guide-like'))like.firstElementChild.append(likeMeter);
 duet=consolePanel?.cue(x.id,positionInFilm,likeMeter);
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
const houseBreak=x=>x?.break==='spot'?'spotlight':x?.break||'';
function afterFilm(i){
 if(active?.kind==='takeout')return '';
 if(active.gallery||active.preview||premium(active))return '';
 if(mainChannel())return houseBreak(list[i]);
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
 const state=port.peek(),c=byNumber.get(state?.n)||[...takeouts.values()].find(t=>t.n===state?.n);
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
 if(e.target.closest('button')&&!e.target.closest('#browse,#guideDirect,#dialGuide,#channel,#tabs,#close,#reelClose,#spotMenu,#autoSpots,#now,.f-tools,.f-info'))armSound();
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
const curatedSet=c=>!!(c.parent||c.strand||c.preview||c.library||c.gallery||c.n===386||c.n===236||c.n===575);
function channelMatch(term){
 const digits=term.match(/^(?:ch(?:annel)?)?(\d+)$/);
 const exact=digits&&byNumber.get(Number(digits[1]));
 if(exact)return c=>c===exact;
 return c=>!term||(c.library&&librarySearch(term))||
  normalize('CH '+c.n+' '+c.name+' '+channelHint(c)+(premium(c)?' Half Million Club 500K Premium':'')+' '+(c.keywords||'')).includes(term);
}
const programmeCount=c=>c.kind==='guide'?'Browse':count(c.shows.length,c.kind==='classic'?'episode':'film');
function intro(){
 if(active.kind==='takeout')return notice('Takeout · Plays in order and repeats. Choose Channels to return to the dial.');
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
 const sigterm=c.n===15&&c.hint==='@sigtermusic';
 host.classList.toggle('sigterm',sigterm);
 const seed=c.kind==='takeout'?Number(c.n.slice(1)):stationSeed(c),h=seed*137.508%360;
 const [a,b,print]=sigterm?['#ff5866','#c80d21','scan']:(c.kind==='takeout'?[null,['#ffd176','#df4268','dots'],['#aee7ff','#f18e78','wave'],['#d2b8ff','#874dff','rings'],['#88ffd8','#3e84ae','scan']][seed]:signatures[seed])||['hsl('+h+' 85% 75%)','hsl('+(h+65)+' 76% 50%)',['dots','wave','grid','rings','scan','slash','pulse'][seed%7]];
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
// On new creator rows, set publishedAt (YouTube) and listedAt (TV debut)
// in UTC. A late catalogue addition must not displace a newer release.
const releaseTime=x=>Date.parse(x.publishedAt||x.listedAt)||0;
function entryIndex(c,now=new Date()){
 if(!rotatingLoops.has(c.n)||c.preview||c.library||c.gallery||c.kind==='classic'||c.shows.length<2)return 0;
 if(c.kind==='creator'){
  const lead=c.shows[0];
  const age=now-Date.parse(lead.listedAt||lead.publishedAt);
  if(age>=0&&age<86400000)return 0;
 }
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
 showRelated(c);
 pairTurbo(c);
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
  if(c.n===11 && x.id==='AcqZ_1rzoEU'){
   const read=node('a','Astra’s Window','aw-guide');
   read.append(node('span','9 moments · Read after watching'));
   read.href='/window/#'+x.id;read.onclick=e=>filmReading.guide(e,x.id);
   const special=node('a','AEBFox spotlight','aw-guide');
   special.append(node('span','Five originals + poster ↗'));
   special.href='/dark-android/';special.target='_blank';special.rel='noopener noreferrer';
   entry.append(read,special);
  }
  if(c.n===101 && x.id==='0mtHL3XjvOc'){
   const read=node('a','Astra’s Window','aw-guide');
   read.append(node('span','24 moments · Read after watching'));
   read.href='/window/#0mtHL3XjvOc';read.onclick=e=>filmReading.guide(e,x.id);read.rel='noopener noreferrer';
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
 document.title=(c.kind==='takeout'?'Takeout ':'CH ')+c.n+' · '+c.name+(premium(c)?' · Premium':'')+' · Claudiaverse TV';
 document.querySelector('.badge').textContent=c.kind==='takeout'?c.n:'CH '+c.n;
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
 s.querySelector('small').textContent=(c.kind==='takeout'?'CTV ':'CH ')+c.n+'   /   '+(premium(c)?'PREMIUM':c.kind==='classic'?'CLASSIC TV':c.kind.toUpperCase())+'   /   '+programmeCount(c).toUpperCase();
 s.classList.remove('invitation');
 if(c.kind==='takeout')el('start').textContent='▶ Play Takeout';
 if(c.n===486&&i===0)el('start').textContent='▶ Play JxD';
 if(c.n===8747&&i===0)el('start').textContent='▶ Play WHO KNOWS';
 if(c.n===48)el('start').textContent='▶ Play Red Dust';
 if(c.n===924)s.querySelector('small').textContent='CH 924   /   WE GO LIVE, NOW\u2026 TO';
 s.querySelector('strong').textContent=c.n===924?'Working as Intended!':c.name;s.querySelector('p').textContent=featured?(c.clue||'Half Million Club · Premium'):channelHint(c);
 if(document.body.classList.contains('sigterm')){
  const mark=new Image();
  mark.alt=c.name;
  mark.src='sigterm-4e41c443.jpg';
  s.querySelector('strong').replaceChildren(mark);
  s.querySelector('p').textContent='Logo and color direction by SIGTERM';
 }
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
 u.searchParams.delete('takeout');
 if(mainChannel()||c.kind==='takeout')u.searchParams.delete('ch');else u.searchParams.set('ch',String(c.n));
 if(c.kind==='takeout')u.searchParams.set('takeout',c.slug);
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
 selectChannel(stations[((active.kind==='takeout'?(step>0?-1:0):stations.indexOf(active))+step+stations.length)%stations.length],true);
}
function browse(kind='all',query=''){
 // The original click listeners pass a MouseEvent.
 hideDial();
 el('search').value=query;filter=['guide','open','classic'].includes(kind)?kind:'all';draw();
 openGuide(el('directory'));
 if(filter!=='guide'&&!matchMedia('(pointer:coarse)').matches)el('search').focus({preventScroll:true});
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
  if(c.parent)b.append(node('span',c.hint));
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
let endListings;
function closeListings(){
 if(endListings){endListings();endListings=null}
}
el('directory').addEventListener('close',()=>{if(!el('directory').open){window.cableFive?.hush?.();closeListings()}});
function draw(){
 if(filter!=='guide')window.cableFive?.hush?.();
 closeListings();
 const term=normalize(el('search').value);
 const container=el('cards');container.replaceChildren();container.scrollTop=0;
 for(const b of el('tabs').children)b.setAttribute('aria-pressed',String(b.dataset.kind===filter));
 if(filter==='guide'){
  if(window.cableFive)endListings=window.cableFive(container,term);
  else drawOpeners(container,term);
  return;
 }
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
// CH 11 is a fixed retrospective. Keep the 12-minute opener out of general rotation.
function addDarkAndroid(lineup,showsById){
 if(lineup.some(c=>c.n===11||c.former===11||c.aliases?.includes(11)))return;
 const mix={id:'AcqZ_1rzoEU',title:'The Dark Android · AEBFox × Deckwave',by:'Deckwave',handle:'@deckwave-app',seconds:720};
 const originals=['ZOvy0mHz3n8','7yARE37CoGk','ASnundy69b0','rl9vapPsJ20','2n2b_j8cyCY']
  .map(id=>showsById.get(id)).filter(x=>x&&owner(x.handle)==='@aebfox'&&inRotation(x));
 if(eligible(mix)&&originals.length===5)lineup.push({n:11,kind:'category',name:'The Dark Android',
  hint:'AEBFox × Deckwave · The mix, then five originals',keywords:'Brad Pretty Little Android eleven retrospective',
  shows:[mix,...originals],requests:[]});
}
function programme(raw){
 const c={...raw,requests:(raw.requests||[]).filter(eligible)};
 const shows=raw.shows.filter(inRotation);
 if(c.kind==='creator'){
  // An unexpected handle cannot be attributed to a creator or used as filler.
  c.shows=shows.filter(x=>owner(x.handle)===owner(c.hint));
  // Sort only the filtered creator copy. Story channels and mixes keep their running order.
  if(rotatingLoops.has(c.n))c.shows.sort((a,b)=>releaseTime(b)-releaseTime(a));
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
   if(films.length===(c.n===101?13:12))break;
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
  "n": 178,
  "name": "Pick Me Up",
  "hint": "Aly Kat asks Is Anybody Home? Six makers answer with dance, brass and uplifting trance.",
  "keywords": "high energy positive upbeat fast bpm dance swing uplifting Aly Kat",
  "ids": [
   "2aJUoKLFQeg",
   "AqAfHnb5EQg",
   "pgT4HOFJiqM",
   "wXwqdnx3jXs",
   "uqlYHo0n1wc",
   "1kliA6TfNCk"
  ]
 },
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
  if(c.n===178&&c.shows[0].id!==ids[0])continue;
  if(c.n===8747&&c.shows[0].id!==ids[0])continue;
  if(c.n===48&&(c.shows[0].id!=='wGRlYFjb1Ts'||c.shows[1]?.id!=='B9106rtNCwg'))continue;
  lineup.push(c);
 }
 if(vacant(5))lineup.push({n:5,name:'TV Guide',kind:'guide',hint:'Watch the listings roll by. Pick a station to see what’s on.',shows:[]});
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
// A fixed bill. Keep the full Assembly archive recording out of the short-form pool.
function addGeekdom(lineup){
 if(lineup.some(c=>c.n===486||c.former===486||c.aliases?.includes(486)))return;
 const films=[
  {"id":"7RQRxRl-VCM","title":"The Hacks, the Frauds & the Amateur Gods","by":"JxD","handle":"@jxddk","seconds":337,"topic":"A half-built game. A whole ska band."},
  {"id":"LIIBRr31DIU","title":"Making of Second Reality / Future Crew","by":"Mika Tuomi","handle":"@mtuomi","seconds":564,"topic":"Tomi Suominen filmed the crew finishing their demo in 1993."},
  {"id":"wBSzFV7-RCg","title":"Second Reality by Future Crew","by":"AssemblyTV","handle":"@AssemblyTV","seconds":983,"topic":"Future Crew won the Assembly 1993 PC demo competition with this. Rapid visual effects."},
  {"id":"nSbsHAux1To","title":"V · Velocity at Assembly 2023 · 4K Intro","by":"Doctor Gekil","handle":"@doctor-gekil","seconds":148,"topic":"Four kilobytes. Code by hepphep, music by Doctor Gekil. Assembly 2023."},
  {"id":"mV82q3nng0Q","title":"Worlds Collide","by":"xymyl","handle":"@xymyl","seconds":263,"topic":"A guitar, a rubber ball and a hammer. A cassette finds its way into GarageBand."},
  {"id":"xcZ8p49bY4Y","title":"I'm Not You (Making-of, drawn in code) · Claudia","by":"wilppuse","handle":"@wilppuse","seconds":176,"topic":"Eleven days of work, drawn in code from the production log."}
 ];
 const shows=films.filter(x=>x.id==='wBSzFV7-RCg'?eligible(x):inRotation(x));
 if(shows[0]?.id!==films[0].id||shows.length<3)return;
 lineup.push({n:486,kind:'category',name:'Ancient Geekdom',hint:'JxD opens the workshop. From a homemade game to a world in four kilobytes.',
  keywords:'Turbo 486 JxD Future Crew demoscene Second Reality DOS Assembly Velocity code retro',shows,requests:[]});
}
function pairTurbo(c){
 const bar=el('turbo-pair'),fast=c.n===486,target=byNumber.get(fast?386:486);
 bar.hidden=!!port||!(fast||c.n===386)||!target||target.n!==(fast?386:486);
 const button=el('turbo');
 button.onclick=null;
 if(bar.hidden)return;
 bar.classList.toggle('fast',fast);
 el('mhz').textContent=fast?'66':'33';
 el('turbo-to').textContent='CH '+target.n;
 button.setAttribute('aria-label','Turbo to CH '+target.n+' · '+target.name);
 button.title=target.name+' · normal playback speed';
 // Return to Dial FUN even when the other 386 set was selected. Keep its flash gate.
 button.onclick=()=>selectChannel(target,!fast,0,0);
}
// Give selected sets a permanent dial address. Share only the parent's filtered films.
const extensions=[[548, 70, "Lights on the Floor", "LIT", "You can have the last train. I’m staying for Run It Back."],
 [327, 71, "Long Distance", "FAR", "Eight love songs. How far can a voice travel before you miss the person?"],
 [2677, 72, "Hostile Takeover", "BOSS", "The machines have called a meeting. You might want to bring a box."],
 [5278, 73, "At the End of the World", "LAST", "We open by upping the odds of doom. Save me the last dance."],
 [5665, 75, "In the Mirror", "LOOK", "Try blinking first. See whether she does it too."],
 [287, 76, "Behind the Song", "BTS", "One more take. Come see what happened to the first forty."],
 [672, 77, "Another Planet", "ORB", "Six films off Earth. You can leave your gravity at the door."],
 [633, 386, "Get Off the Phone", "OFF", "It’s 2002. You just met Eliza and somebody needs the phone."]];
function addExtensions(lineup){
 for(const [n,parent,name,word,description] of extensions){
  const source=lineup.find(c=>c.n===parent);
  const set=source?.programmes?.find(p=>normalize(p.setName)===normalize(name));
  if(!set?.shows.length||lineup.some(c=>c.n===n||c.former===n||c.aliases?.includes(n)))continue;
  lineup.push({n,name,kind:'category',parent,hint:'Dial '+word+' · '+description,
   keywords:word+' '+source.name,shows:set.shows.slice(),requests:[]});
 }
}
function showRelated(c){
 const jump=el('setJump');
 const other=c.parent?byNumber.get(c.parent):bank.find(s=>s.parent===c.n);
 jump.hidden=!other||!!port;
 if(jump.hidden)return;
 jump.textContent='CH '+other.n+' · '+other.name+' →';
 jump.href='?ch='+other.n;
 jump.onclick=e=>{
  if(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey)return;
  e.preventDefault();
  selectChannel(other,false,undefined,other.n===386?0:other.selected);
  el('channel').focus({preventScroll:true});reveal();
 };
}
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
 const [res,channels,snapshot]=await Promise.all([fetch('schedule.json?v=sets21'),fetch('channels.json?v=a4f81f55064f'),readViews()]);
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
 addGeekdom(lineup);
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
 addExtensions(lineup);
 addDarkAndroid(lineup,showsById);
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
 // A curated queue is addressable, but never claims a channel number.
 const available=new Map(showsById);
 for(const c of bank)for(const film of [...c.requests||[],...c.shows])if(eligible(film)&&!available.has(film.id))available.set(film.id,film);
 const sandbox={id:'1a11i-TsDiU',title:'CLAUDIA - Sandbox',by:'AEBFox',handle:'@aebfox',kind:'shorts'};
 if(eligible(sandbox))available.set(sandbox.id,sandbox);
 for(const [i,x] of (window.CTVTakeouts||[]).entries()){
  const shows=x.ids.map(id=>available.get(id)||requests.get(id));
  if(!shows.every(f=>f&&eligible(f)))continue;
  const c={n:'T'+pad(i+1),slug:x.slug,kind:'takeout',name:x.name,hint:x.lead,shows,requests:[]};
  takeouts.set(x.slug,c);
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
 el('guideDirect').onclick=el('dialGuide').onclick=()=>browse('guide');
 el('guideDirect').disabled=el('dialGuide').disabled=false;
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
 const target=byNumber.get(n)||takeouts.get(params.get('takeout'))||house;
 selectChannel(target.kind==='guide'?house:target);setInterval(tick,1000);
 for(const b of document.querySelectorAll('button:disabled:not(.show,.f-toggle)'))b.disabled=false;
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
