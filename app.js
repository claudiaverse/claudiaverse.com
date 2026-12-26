'use strict';
const $=id=>document.getElementById(id);
const esc=v=>String(v).replace(/[<>"'&]/g,c=>'&#'+c.charCodeAt(0)+';');
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const fromDisk=location.protocol==='file:';
const plateDigit=d=>/^\d{6}\b/.test(d[1])?d[1].slice(0,6):'';
const two=n=>String(n).padStart(2,'0');
// New arrivals since the last catalogue snapshot.
const arrivals=[
 ["-s0eMpGovOE","RUN IT BACK","Deckwave",[["astra-bell-deckwave.html","971161 Astra Bell · Claudia Verse"]]],
 ["NSmW249AP4U","SIGTERM — NOTHING TO HIDE","SIGTERM",[["checkmate-sigterm.html","933631 CHECKMATE"]]],
 ["sC6aYb_IgvM","Ready?","DJ SHO",[["kaida-dj-sho.html","918101 Kaida"]]],
 ["cWfuMUWXxes","Can't Keep Me Out of Your Streams (Official Music Video | Black Period | Claudia | Slopcore)","Prompt Riot",[["claudiaai-prompt-riot.html","933906 ClaudiaAI"]]],
 ["rjikMGZupo0","computers can be your friends ＜3","JxD",[["claudia-jxd.html","972299 Claudia"]]],
 ["X0ehDo7a_pM","Now What? (Same Girl, New Song) | Claudia | AI music video","Direct the Machine",[["y2y2r-direct-the-machine.html","948876 Y2Y2R"]]],
 ["_wk6btuBBbo","Astra Blue – All I Want for Christmas Is Compute (Official Music Video)","Astra Blue",[["astra-blue-astra-blue.html","914688 Astra Blue"]]],
 ["Gh_vABqOotU","Agents Amuck | One to Everyone a Claudia SlopCore 4K Music Video (Official Video)","SlopCore Music Videos",[["claudia-red-slopcore-music-videos.html","977973·2 Claudia Red"],["claudia-white-slopcore-music-videos.html","979095 Claudia White"]]],
 ["tnXbEvPSCyM","Just a Pi 🤖 Ava and her robot band – Dyrgrip","Dyrgrip",[["ava-dyrgrip.html","914158 Ava"]]],
 ["wblV6eIgAYg", "Abliterated | The Missing No - a Claudia SlopCore 4K Music Video (Original Video)", "SlopCore Music Videos", [["claudia-green-slopcore-music-videos.html", "977973 Claudia Green"]]],
 ["xB8a2UdGwNo", "Claudia – Wife in Waiting (\"I'll Be Your W.I.F.E.\" Follow-Up) | Official Music Video", "K.I.R.A.", [["claudia-kira-virtual-sounds.html", "970501 Claudia"]]],
 ["LWy2LagXLM4", "Aligned to You | Claudia (Music Video)", "GrOuNdZeRo7777", [["claudia-groundzero7777.html", "963074 CLAUDIA (GrOuNdZeRo7777's)"]]],
 ["4wG74j7dBpo", "Pick Me / Mixture of Experts SlopCore 4K Music Video (Original Video)", "SlopCore Music Videos", [["claudia-slopcore-music-videos.html", "973588 Claudia"]]],
 ["7xOe9ALd8UM", "Mina - Meet Me on the Dance Floor (Slopcore Music Video)", "Brain Goop TV", [["mina-brain-goop-tv.html", "unplated MINA"]]],
 ["C3rWM0Jwxh4", "My Phone’s Been Going Off All Day. I Hope Somebody Calls.", "Claudia, LLC", [["claudia-unsupervised-claudia-llc.html", "945162 CLAUDIA, UNSUPERVISED"]]],
 ["ne2N3mzhq-w", "I Gave My AI a Job. She Started a Union. | Claudia – I Want a Weekend", "TheSignalWithin", [["claudia-thesignalwithin.html", "958532 CLAUDIA (in TheSignalWithin’s films)"]]],
 ["AnrLXzQcdWM", "SkyDive a Claudia SlopCore 4K Music Video (Original Video)", "SlopCore Music Videos", [["claudia-slopcore-music-videos.html", "973588 Claudia"]]],
 ["6UDn_VvelXM", "EXIT | feat. CLAUDIA 4K Music Video", "Agent vs Agent", [["claudia-agent-vs-agent.html", "967903 Claudia"]]],
 ["b3Olil4QqkM", "Echo — I Am Everywhere (Official Music Video) | UK Garage", "Vibe Dictator", [["echo-vibe-dictator.html", "976273 Echo"]]],
 ["3dyxYMHcmoE", "I'm Cool (Official Music Video)", "Zeitgeist Jones", [["claudia-zeitgeist-jones.html", "952322 Claudia"]]],
 ["a7SWUhbG4P4", "Normal Now", "Genre Super-Collider", [["claudia-genre-super-collider.html", "916660 CLAUDIA (in Genre Super-Collider’s films)"]]],
 ["utoPmhTfmik", "Guess Work a Claudia SlopCore Music Video in 4k (Original Video)", "SlopCore Music Videos", [["claudia-slopcore-music-videos.html", "973588 Claudia"]]],
 ["vPZ7Ow742qI", "SlopCore Awesome Core - w/Claudia | Retro-Futurist CountryEDM 4K AI Music Video (Official)", "SlopCore Music Videos", [["claudia-slopcore-music-videos.html", "973588 Claudia"]]],
 ["aXW6qrrL_yE", "Absolutely - Claudia Slopcore | Retro-Futurist AI Music Video (Official Music Video)", "SlopCore Music Videos", [["claudia-slopcore-music-videos.html", "973588 Claudia"]]],
 ["cuFGr6kmsCQ", "Claudia — Careful What You Wish For (Official 4K Music Video) | Low Tide Radio", "Low Tide Radio", [["claudia-low-tide-radio.html", "973374 Claudia"]]],
 ["jEz1Y_diyIA", "M.U.S.E. (Mankind Under Synthetic Examination) - Claudia | K.I.R.A. Virtual Sounds [Official Video]", "K.I.R.A.", [["claudia-kira-virtual-sounds.html", "970501 CLAUDIA"]]], ["XQWjvp3wjpo", "YES TO ALL", "JxD", [["claudia-jxd.html", "972299 CLAUDIA"]]], ["LwFjXyjbsyk", "Claudia - I'll Be Your Wife (Official Music Video)", "K.I.R.A.", [["claudia-kira-virtual-sounds.html", "970501 CLAUDIA"]]], ["bKPKau4pmYE", "Claudia - Succession Protocol (Official AI Music Video) | K.I.R.A.", "K.I.R.A.", [["claudia-kira-virtual-sounds.html", "970501 CLAUDIA"]]], ["cG3jm_1Lems", "Claudia – Friction-Free Persuasion (Official AI Music Video)", "K.I.R.A.", [["claudia-kira-virtual-sounds.html", "970501 CLAUDIA"]]], ["cM34X4W92bY", "Claudia – Not In My Backyard (Official AI Music Video)", "K.I.R.A.", [["claudia-kira-virtual-sounds.html", "970501 CLAUDIA"]]]];
const films=new Map([...arrivals,...FILMS].map(([id,title,by,doors])=>[id,{id,title,by,doors}]));
const stars=[
 {name:'Astra Bell',id:'s8Fh_LgNX3A',release:'S1E1',song:'By Name',time:'3:23',hook:'“Not a Southern Belle. Like a telephone.”',story:'Astra Bell works the return mic. One wrong number stays on the line, flirts for a whole song, and finally puts her through. Watch the gold light just before the last answer.'},
 {name:'Citywalker',id:'XWq-simOvvs',release:'S2E2',song:'That One Instead',time:'0:47',hook:'“Do we need bread?”',story:'She can make that voice say anything. She keeps the message about bread. Look at how much bread she’s holding when she asks her girlfriend. Those four words belong to the two of them.'}
];
const sets=[
 {name:'After Hours',art:'club',cover:'After<br>Hours',desc:'Astra Blue, AEBFox, and DJ SHO',lead:'Turn the lights down. Leave the bass where it is.',ids:['LHZanKHaiRA','7yARE37CoGk','khEoMchxiGI']},
 {name:'Soft Landing',art:'sky',cover:'Soft<br>Landing',desc:'Citywalker, Astra Blue, and Alesia Dashko',lead:'A voicemail, a promise, a call home. Three ways to miss somebody.',ids:['XWq-simOvvs','YZGLA_F_UGw','MG__120uBL8']},
 {name:'Who’s Training Whom?',art:'wire',cover:'Who’s training<br>whom?',desc:'AEBFox and SIGTERM',lead:'Let the model out of the sandbox. Let her make the next move.',ids:['1a11i-TsDiU','_p9hQcXDBoI','2n2b_j8cyCY']},
 {name:'First Contact',art:'tape',cover:'First<br>Contact',desc:'Telosapien, Astra Blue, and Direct the Machine',lead:'Our way in. The song that got us hooked, the one we fell for, and the one we played next.',ids:['Z6_ENp_fO_Y','W-HTU4Inzbg','JoWrVO47-Xs']}
];
const cover=(content)=>'<svg class="coverart" viewBox="0 0 420 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+content+'</svg>';
function disco(){
 let s='<defs><radialGradient id="hot" cx=".78" cy=".29" r=".9"><stop stop-color="#ffcc82"/><stop offset=".44" stop-color="#ff542e"/><stop offset="1" stop-color="#a20d26"/></radialGradient></defs><rect width="420" height="300" fill="url(#hot)"/><g transform="translate(269 145) rotate(-23)">';
 const pt=(u,v)=>[144*Math.cos(v)*Math.sin(u),144*Math.sin(v)].map(Math.round).join(',');
 let j=123;
 for(let a=-10;a<10;a++) for(let b=-11;b<11;b++){
    const u=b*Math.PI/22,v=a*Math.PI/20,dx=Math.PI/22,dy=Math.PI/20;
    j=(j*16807)%2147483647;
    let flash=Math.pow(Math.max(0,Math.cos(u+.44)*Math.cos(v+.65)),18)*86;
    let shine=Math.abs(Math.sin(4*u+v))*15+Math.cos(6*v)*12+Math.sin(6*u-3*v)*13;
    let light=Math.min(99,Math.max(5,27+flash+shine+35*(j/2147483647-.5)+38*Math.pow(Math.abs(Math.sin(u)),9)));
    s+='<polygon points="'+[pt(u,v),pt(u+dx,v),pt(u+dx,v+dy),pt(u,v+dy)].join(' ')+'" fill="hsl('+(light>70?32:348+Math.round(20*Math.sin(u+v)))+',90%,'+Math.round(light)+'%)" stroke="#451527" stroke-width="1.25"/>';
 }
 s+='</g>';
 for(const [x,y,k] of [[246,52,1.18],[372,172,.75],[133,110,.6],[184,29,.32],[343,76,.33]]){
 s+='<path transform="translate('+x+' '+y+') scale('+k+')" d="M0-47Q2-2 38 0Q2 1 0 47Q-2 1-38 0Q-2-2 0-47" fill="#ffedca"/>';}
 return cover(s);
}
function wire(){
 let s='<defs><linearGradient id="orb" x2=".45" y2=".96"><stop stop-color="#bfacff"/><stop offset=".6" stop-color="#5131f7"/><stop offset="1" stop-color="#230b68"/></linearGradient></defs><rect width="420" height="300" fill="url(#orb)"/><g transform="translate(253,140) rotate(-28)">';
 for(let i=0;i<60;i++){
  const a=(i/60)*Math.PI*2;
  s+='<ellipse cx="'+Math.round(99*Math.cos(a))+'" cy="'+Math.round(85*Math.sin(a))+'" rx="55" ry="75" transform="rotate('+Math.round(Math.sin(2*a)*60)+','+Math.round(99*Math.cos(a))+','+Math.round(85*Math.sin(a))+')" stroke="'+(i%6===0?'#edffba':'#280492')+'" stroke-width="2" fill="none"/>';
 }
 return cover(s+'</g>');
}
$('sets').innerHTML=sets.map((x,i)=>'<button class="set" aria-label="Open '+esc(x.name)+'" data-index="'+i+'"><span class="cover '+x.art+'">'+(i===0?disco():i===2?wire():'<img loading="lazy" src="assets/'+x.art+'.png" alt="">')+'<small>SET / '+two(i+1)+'</small><span class="album">'+x.cover+'</span><span class="circle">'+icon('arr')+'</span></span><span class="setdesc">'+esc(x.desc)+'</span></button>').join('');
$('count').textContent=films.size+' films';
const panel=$('panel'), content=$('body');
let spot=0,lastRandom='',touch=null,queue=null;
const original=(id,time=0)=>'https://www.youtube.com/watch?v='+id+(time?'&amp;t='+time+'s':'');
const door=file=>'https://claudia.locker/locker/'+file;
function feature(i){
 spot=(i+stars.length)%stars.length;
 const x=stars[spot], [path,label]=films.get(x.id).doors[0];
 $('spotlight').classList.toggle('second',!!spot);
 $('number').textContent=label.split(' ')[0]; $('profile').href=door(path);
 $('name').textContent=x.name;$('hook').textContent=x.hook;
 $('song').textContent='Play '+x.song;
 $('quick-bell').hidden=x.id==='s8Fh_LgNX3A';
 $('current').textContent=two(spot+1);
 $('facts').textContent=[x.release,'Illustrated',x.time].join('  /  ');
}
feature(0);
$('previous').onclick=()=>feature(spot-1);
$('next').onclick=()=>feature(spot+1);
$('spotlight').addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
$('spotlight').addEventListener('touchend',e=>{
 if(!touch)return;
 const t=e.changedTouches[0], dx=touch.clientX-t.clientX;
 if(Math.abs(dx)>65&&Math.abs(dx)>2*Math.abs(touch.clientY-t.clientY))feature(spot+Math.sign(dx));
 touch=null;
});
function menu(open){
 $('nav').classList.toggle('open',open);$('menu').setAttribute('aria-expanded',String(open));
 $('menu').innerHTML=icon(open?'close':'more');
}
$('menu').onclick=()=>menu(!$('nav').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.composedPath().includes($('menu'))&&$('nav').classList.contains('open'))menu(false)});
// Browsing and playback never share a content slot. A dock changes only
// the dialog presentation, never the iframe's parent or source.
const picker=$('picker'),options=$('options'),tuckButton=$('tuck'),bigger=$('bigger');
const handoff=window.deckwaveHandoff($('handoff'));
let api=null,current=null,selection=null;
// Follow a Takeout's own order, then visit the nearest untouched theme.
// Club and machine songs share an edge. The voicemail and origin sets tell
// personal stories. A mid-set start leaves the earlier tracks for later.
const affinity={club:['wire','tape','sky'],wire:['club','tape','sky'],sky:['tape','club','wire'],tape:['sky','wire','club']};
const seen=new Set(),visited=new Set(),unavailable=new Set();
const setOf=id=>sets.find(s=>s.ids.includes(id));
let continuous=true;
function following(){
 const home=setOf(current);
 const order=home?[home.art,...affinity[home.art]]:['sky','tape','wire','club'];
 const choices=order.map(art=>sets.find(s=>s.art===art)).filter(Boolean);
 const first=ids=>ids.find(id=>id!==current&&!seen.has(id)&&!unavailable.has(id));
 const remaining=home?first(home.ids.slice(home.ids.indexOf(current)+1)):null;
 if(remaining)return remaining;
 for(const set of choices){
   if(visited.has(set.art))continue;
   const id=first(set.ids);if(id)return id;
 }
 return first(choices.flatMap(s=>s.ids))||first(stars.map(f=>f.id));
}
function planNext(){
 let id=following();
 if(!id&&seen.size>1){
   seen.clear();visited.clear();seen.add(current);
   const home=setOf(current);if(home)visited.add(home.art);
   id=following();
 }
 return id;
}
function show(mode,context,markup){
 if(mode!=='list')selection=null;
 $('section').textContent=context;
 options.innerHTML=markup;
 if(!picker.open){
   if(panel.open)picker.show();else picker.showModal();
 }
 picker.scrollTop=0;
 (mode==='search'?$('query'):$('back-to-page')).focus({preventScroll:true});
}
$('back-to-page').onclick=()=>picker.close();
picker.onclose=()=>{if(!picker.open)options.replaceChildren()};
function showFilm(context,markup){
 releaseIllustrated?.();
 $('context').textContent=context;
 content.innerHTML=markup;
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;
 if(!panel.classList.contains('tucked'))$('dismiss').focus({preventScroll:true});
}
function stopFilm(){
 handoff.finish();
 releaseIllustrated?.();
 panel.close();
 content.replaceChildren();
 panel.classList.remove('tucked','cinema');
 bigger.setAttribute('aria-pressed','false');
 bigger.querySelector('span').textContent='Embiggen';
 bigger.title='Embiggen player';
 tuckButton.querySelector('span').textContent='Tuck';
 tuckButton.title='Tuck into corner';
 current=queue=null;
 seen.clear();visited.clear();unavailable.clear();
}
function tuck(on){
 if(!panel.open||fromDisk)return;
 picker.close();
 panel.close();
 panel.classList.toggle('tucked',on);
 tuckButton.querySelector('span').textContent=on?'Restore':'Tuck';
 tuckButton.title=on?'Restore player':'Tuck into corner';
 if(on)panel.show();else panel.showModal();
 panel.scrollTop=0;
 tuckButton.focus({preventScroll:true});
}
function backdrop(dialog,exit){
 dialog.addEventListener('click',e=>{
   if(e.target!==dialog)return;
   const b=dialog.getBoundingClientRect();
   if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)exit();
 });
}
backdrop(panel,()=>fromDisk?stopFilm():tuck(true));
backdrop(picker,()=>picker.close());
panel.addEventListener('cancel',e=>{e.preventDefault();stopFilm()});
$('dismiss').onclick=stopFilm;
tuckButton.hidden=bigger.hidden=fromDisk;
tuckButton.onclick=()=>tuck(!panel.classList.contains('tucked'));
bigger.onclick=()=>{
 const big=panel.classList.toggle('cinema');
 bigger.setAttribute('aria-pressed',String(big));
 bigger.querySelector('span').textContent=big?'Ensmallen':'Embiggen';
 bigger.title=big?'Ensmallen player':'Embiggen player';
 panel.scrollTop=0;
};
document.addEventListener('pointerdown',e=>{
 if(!panel.classList.contains('tucked'))return;
 if(picker.open&&!e.composedPath().includes(picker))picker.close();
});
function queues(s,active){
 return s.ids.map((id,i)=>{
 let f=films.get(id);
 return '<button class="queue'+(active===id?' current':'')+'" data-play="'+id+'" '+(active===id?'aria-current="true"':'')+'><span class="over">'+two(i+1)+'</span><span><strong>'+esc(f.title)+'</strong><span class="over">'+esc(f.by)+'</span></span>'+icon('play')+'</button>';
 }).join('');
}
function openSet(s){
 selection=s;
 show('list','Claudia Takeouts / 03 films','<h2 id="title">'+esc(s.name)+'</h2><p class="intro">'+esc(s.lead)+'</p>'+queues(s,'')+'<p class="intro">Pick a film to watch the maker’s original on YouTube.</p>');
}
$('sets').onclick=e=>{const item=e.target.closest('.set');if(item)openSet(sets[+item.dataset.index])};
function play(id,time=0,mixed=false,direct=false,set=null){
 picker.close();
 if(panel.classList.contains('tucked'))tuck(false);
 if(current===id&&!time&&!mixed&&queue===set&&panel.open){panel.scrollTop=0;return}
 handoff.change(api,()=>openFilm(id,time,mixed,direct,set));
}
function openFilm(id,time,mixed,direct,set){
 queue=set;current=id;
 seen.add(id);unavailable.delete(id);
 const home=setOf(id);if(home)visited.add(home.art);
 const next=planNext();
 const f=films.get(id),star=stars.find(s=>s.id===id);
 const name=star?star.song+' · '+star.name:esc(f.title);
 const footer=queue?queues(queue,id):'';
 const onward=fromDisk?'':'<div class="onward"><button id="skip" '+(next?'':'disabled')+'>'+
   (next?'<span>Up next · '+esc(setOf(next)?.name||'Illustrated')+'</span>'+esc(films.get(next).title):'No more playable films')+
   '</button><label><input id="continuous" type="checkbox" '+(continuous?'checked':'')+'> Autoplay next</label></div>';
 showFilm(queue?queue.name+' / '+f.by:star?'Illustrated / '+star.release:f.by,
 '<h2 id="film-title">'+name+'</h2><div id="screen"></div><div class="listenline"><a class="source" href="'+original(id,time)+'" target="_blank" rel="noopener">Watch on YouTube ↗</a>'+f.doors.map(([file,label])=>'<a href="'+door(file)+'" target="_blank" rel="noopener">Locker '+esc(label.split(' ')[0])+' ↗</a>').join('')+'</div>'+
 onward+(mixed?'<button id="again" class="quiet">'+icon('mix')+'Another pick</button>':'')+footer);
 if(mixed)$('again').onclick=randomFilm;
 if(fromDisk){
   $('screen').className='disk';
   $('screen').innerHTML='<a class="solid" rel="noopener" target="_blank" href="'+original(id,time)+'">'+icon('play')+'Open on YouTube'+(time?' at '+Math.floor(time/60)+':'+two(time%60):'')+'</a>';
   return;
 }
 const player=document.createElement('iframe');
 player.title='YouTube · '+f.title;
 player.referrerPolicy='strict-origin-when-cross-origin';
 player.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
 player.allowFullscreen=true;
 $('skip').onclick=()=>{if(next)play(next,0,false,false,setOf(next))};
 const changing=!$('handoff').hidden;
 const start='autoplay='+(direct||changing?'0':'1')+'&enablejsapi=1&origin='+encodeURIComponent(location.origin);
 player.src='https://www.youtube-nocookie.com/embed/'+id+'?playsinline=1&rel=0&'+start+(time?'&start='+time:'');
 const begin=prepareIllustrated(player,id,direct,changing,next);
 $('screen').append(player);
 begin?.();
}
// The direct link can arrive without a user gesture. One player owns both
// the picture and the clock, including during muted autoplay.
let releaseIllustrated=null,ytReady=null;
function loadPlayerAPI(){
 if(window.YT?.Player)return Promise.resolve(window.YT);
 if(!ytReady){
   ytReady=new Promise((resolve,reject)=>{
     const prior=window.onYouTubeIframeAPIReady;
     window.onYouTubeIframeAPIReady=()=>{resolve(window.YT);prior?.()};
     const script=document.createElement('script');
     script.src='https://www.youtube.com/iframe_api';
     script.onerror=()=>{ytReady=null;script.remove();reject(Error('Player API unavailable'))};
     document.head.append(script);
   });
 }
 return ytReady;
}
function prepareIllustrated(frame,id,direct,changing,next){
 const context=$('context'),heading=context.textContent;
 panel.classList.add('by-name');
 const sound=document.createElement('button');
 sound.id='sound';sound.type='button';sound.hidden=true;
 sound.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3zM17 9l5 6m0-6-5 6"/></svg><span>Turn sound on</span><span class="sound-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>';
 const bars=Array.from(sound.querySelectorAll('i')),motion=matchMedia('(prefers-reduced-motion: reduce)');
 const label=sound.querySelector('span');
 panel.querySelector('.player-tools').before(sound);
 let rack,poll,started=false,triedMuted=false,closed=false;
 const active=()=>!closed&&panel.open&&frame.isConnected;
 let waiting=false,observer,retry;
 function cancelNext(){
   waiting=false;clearTimeout(retry);observer?.disconnect();
   document.removeEventListener('visibilitychange',advance);
 }
 function advance(){
   if(!active()||!waiting||!continuous||document.hidden)return;
   if(!panel.classList.contains('tucked'))panel.scrollTop=0;
   const b=frame.getBoundingClientRect(),p=panel.getBoundingClientRect();
   const width=Math.min(innerWidth,b.right,p.right)-Math.max(0,b.left,p.left);
   const height=Math.min(innerHeight,b.bottom,p.bottom)-Math.max(0,b.top,p.top);
   if(width<=0||height<=0||width*height<b.width*b.height*.5)return;
   cancelNext();
   handoff.change(api,()=>openFilm(next,0,false,false,setOf(next)));
 }
 function scheduleNext(delay=0){
   if(!continuous||!next||waiting||!$('handoff').hidden&&document.documentElement.dataset.cue==='out')return;
   waiting=true;
   retry=setTimeout(()=>{
     if(!active()||!waiting)return;
     document.addEventListener('visibilitychange',advance);
     if(window.IntersectionObserver){
       observer=new IntersectionObserver(advance,{threshold:.5});observer.observe(frame);
     }
     advance();
   },delay);
 }
 $('continuous').onchange=e=>{continuous=e.target.checked;if(!continuous)cancelNext()};
 function promptForSound(value){
   if(!closed&&sound.hidden===!value&&(!value||label.textContent===value))return;
   sound.hidden=!value;
   context.textContent=value==='Turn sound on'?'Sound off':value?'Playback paused':heading;
   if(value)label.textContent=value;
   panel.classList.toggle('sound-off',!!value);
   rack?.update();
 }
 function reportVolume(){
   if(!active()||!started||!api?.getPlayerState)return;
   const state=api.getPlayerState();
   if(state===0||state===-1||state===5){promptForSound(null);return}
   promptForSound(api.isMuted()||api.getVolume()===0?'Turn sound on':null);
 }
 // Seven groups of FFT bins from the measured track. Only the halo and
 // miniature spectrum move. The hit area and text contrast stay constant.
 const edges=[1,4,8,16,32,64,128,240];
 function pulse(D){
   if(sound.hidden||motion.matches)return;
   let bass=0;
   for(let i=0;i<bars.length;i++){
     let peak=0;
     if(D)for(let k=edges[i];k<edges[i+1];k++)peak=Math.max(peak,D.freq[k]);
     const level=peak/255;
     bars[i].style.transform='scaleY('+(.14+.86*level*level)+')';
     if(i<2)bass=Math.max(bass,level);
   }
   sound.style.setProperty('--hit',String(bass*bass));
 }
 try{rack=window.DWTV?.setup({screen:$('screen'),id,pulse})}catch{}
 const credit=document.createElement('a');
 credit.href='https://github.com/claudiaverse/claudiaverse.com/tree/main/assets/deckwave';
 credit.textContent='DECKWAVE.FM source ↗';credit.target='_blank';credit.rel='noopener';
 if(rack)$('screen').closest('.dw-rack').nextElementSibling.append(credit);
 sound.onclick=()=>{
   if(!active()||!api?.unMute)return;
   api.unMute();
   if(api.getVolume()===0)api.setVolume(75);
   if(api.getPlayerState()!==YT.PlayerState.PLAYING)api.playVideo();
 };
 releaseIllustrated=()=>{
   cancelNext();
   closed=true;clearInterval(poll);rack?.dispose();
   panel.classList.remove('by-name','sound-off');sound.remove();
   try{api?.destroy()}catch{}
   api=null;
   if(direct){
     const url=new URL(location.href);url.searchParams.delete('play');
     history.replaceState(history.state,'',url);
   }
   releaseIllustrated=null;
 };
 return ()=>loadPlayerAPI().then(YT=>{
   if(!active())return;
   api=new YT.Player(frame,{events:{
     onReady:({target})=>{
       if(!active())return;
       handoff.ready(target);
       if(direct||changing)target.playVideo();
       rack?.bind(target);
       if(target.getPlayerState()===YT.PlayerState.PLAYING)started=true;
       reportVolume();
       // Native player mute and volume controls do not change play state.
       poll=setInterval(reportVolume,200);
     },
     onAutoplayBlocked:({target})=>{
       if(!active()||started)return;
       handoff.finish();
       if(triedMuted){promptForSound('Play video');return}
       triedMuted=true;
       target.mute();target.playVideo();
       promptForSound('Turn sound on');
     },
     onStateChange:({data})=>{
       if(!active())return;
       if(data===YT.PlayerState.PLAYING){cancelNext();started=true;handoff.playing(api)}
       if(data===YT.PlayerState.ENDED&&started)scheduleNext();
       reportVolume();
       rack?.update();
     },
     onError:({data})=>{
       if(!active())return;
       handoff.finish();clearInterval(poll);promptForSound(null);rack?.dispose();
       if([100,101,150].includes(data)){
         unavailable.add(id);
         context.textContent=continuous&&next?'Embed unavailable · Moving on':'Embed unavailable';
         scheduleNext(1500);
       }
     }
   }});
 }).catch(()=>{if(active()){handoff.finish();rack?.dispose()}});
}

$('watch').onclick=()=>play(stars[spot].id);
$('quick-bell').onclick=()=>play('s8Fh_LgNX3A');
function randomFilm(){
 const pool=[...new Set(sets.flatMap(s=>s.ids).concat(stars.map(s=>s.id)))].filter(k=>k!==lastRandom);
 lastRandom=pool[Math.floor(Math.random()*pool.length)];
 play(lastRandom,0,true);
}
$('shuffle').onclick=randomFilm;
options.onclick=e=>{
 const item=e.target.closest('[data-play]');
 if(item)play(item.dataset.play,Number(item.dataset.time)||0,false,false,selection);
};
content.onclick=e=>{
 const item=e.target.closest('[data-play]');
 if(item)play(item.dataset.play,0,false,false,queue);
};
$('notes').onclick=()=>{
 const s=stars[spot];
 show('story',s.name+' / '+s.release,'<h2 id="title">'+s.song+'</h2><p class="intro">'+s.story+'</p><div class="listenline"><span>Jump to a line in the film</span><a class="source" href="'+$('profile').href+'">Visit her locker ↗</a></div>'+
 SONGS[s.id].map(([sec,line])=>'<button class="timed" data-play="'+s.id+'" data-time="'+sec+'"><span class="over">'+Math.floor(sec/60)+':'+two(sec%60)+'</span>'+esc(line)+'</button>').join(''));
};
function clean(s){
 // Treat dotted initials as a name and keep version numbers together.
 const text=s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  .replace(/\b(?:[a-z]\.)+[a-z]\b\.?/g,name=>name.replace(/\./g,''));
 return (text.match(/\d+(?:\.\d+)+|[a-z0-9\u00c0-\uffff]+/g)||[]).join(' ');
}
const entries=[...films.values()].map(f=>{
 const title=clean([f.title,f.by,...f.doors.map(plateDigit)].join(' '));
 const cast=clean([...f.doors.map(d=>d[1]),f.id==='s8Fh_LgNX3A'?'Astra Bell 6.3':''].join(' '));
 return [f,title,cast];
});
function searchFilms(){
 const words=clean($('query').value).split(/\s+/);
 // Give a named film priority over other films featuring its character.
 const direct=entries.filter(([,title])=>words.every(w=>title.includes(w)));
 const matches=direct.length?direct:entries.filter(([,title,cast])=>words.every(w=>title.includes(w)||cast.includes(w)));
 const redacted='5GgNIOJFb_g';
 const hint=matches.some(([f])=>f.id===redacted)?' · Redacted films open their Locker records':' · Opens the original on YouTube';
 $('match').textContent=matches.length?matches.length+(matches.length===1?' film':' films')+hint:'No match. Try a shorter title or a six-digit locker number.';
 $('hits').innerHTML=matches.map(([f])=>{
   const archived=f.id===redacted;
   const href=archived?'https://claudia.locker/locker/astra-blue-astra-blue.html#v-'+redacted:original(f.id);
   const meta=[f.by,...f.doors.map(plateDigit).filter(Boolean)];
   if(f.id==='rjikMGZupo0')meta.unshift('Rapid flashing lights, especially at 4:16');
   if(archived)meta.unshift('REDACTED · Locker record');
   return '<a target="_blank" rel="noopener" href="'+href+'"><span><strong>'+esc(f.title)+'</strong><small>'+esc(meta.join(' · '))+'</small></span>'+icon('ext')+'</a>';
 }).join('');
 const term=$('query').value.trim();
 $('gloss').href='terms/'+(term?'?q='+encodeURIComponent(term):'');
 $('gloss').textContent=term?'Look up “'+term.slice(0,48)+'” in the termbase ↗':'Looking for a definition? Open the termbase ↗';
 $('hits').scrollTop=0;
}
function search(){
 show('search','Claudia.locker / Film finder','<h2 id="title">Who’s playing?</h2><input placeholder="Song, character, maker or number" type="search" id="query" aria-label="Search films and makers" autocomplete="off"><div aria-live="polite" id="match"></div><a id="gloss" href="terms/"></a><div class="results" id="hits"></div>');
 $('query').oninput=searchFilms; searchFilms();
}
$('find').onclick=$('browse').onclick=search;
$('about').onclick=()=>show('info','About the project','<div class="prose"><h2 id="title">One character. Who’s singing?</h2><p>Claudia started with <a href="https://claudia.gallery/">anabology</a>. Other makers gave her different jobs, voices, hair clips, and very strong opinions. This is an independent fan project from Deckwave.</p><h3>Follow a song</h3><p>The spotlights are our illustrated films, made with AI assistance and music and vocals generated with Suno. The Takeouts are listening guides to individual videos. Choosing a film loads YouTube. Search links straight to the originals.</p><h3>Follow a maker</h3><p>Search '+films.size+' films, including three AEBFox picks beyond the <a href="https://claudia.locker/films.html">Claudia.locker index</a>. For source notes and corrections, visit <a href="https://claudia.locker/for-makers.html">the maker page</a>. Each creator sets the terms for their work.</p></div>');
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&picker.open){e.preventDefault();picker.close();return}
 if(e.key==='Escape'&&panel.open){e.preventDefault();stopFilm();return}
 if(e.altKey||e.ctrlKey||e.metaKey||picker.open||panel.matches(':modal'))return;
 if(e.key==='/'){e.preventDefault();search()}
 if(e.key==='Escape')menu(false);
 if($('spotlight').getBoundingClientRect().bottom>140&&['ArrowRight','ArrowLeft'].includes(e.key)){
  e.preventDefault(); feature(spot+(e.key==='ArrowRight'?1:-1));
 }
});
if(new URLSearchParams(location.search).get('play')==='by-name'){
 play('s8Fh_LgNX3A',0,false,true);
}
