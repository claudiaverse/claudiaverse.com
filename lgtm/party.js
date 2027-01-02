// ClaudiaVerse.TV LGTM watch party · AGPL-3.0-or-later
// LGTM · one original YouTube player. Only the station meter data drives the lights.
(() => {
'use strict';
const $=id=>document.getElementById(id), id='3TNpOD6bov8';
const args=new URLSearchParams(location.search);
const home=new URL('./',location.href), clamp=(s,m)=>Math.max(0,Math.min(s,m));
const time=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const fmt=ms=>new Date(ms).toLocaleString(undefined,{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit',timeZoneName:'short'});
const pressed=(el,v)=>el.setAttribute('aria-pressed',String(v));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let buffering=false;
let player,frame,ready=false,playing=false,mounted=false,ended=false,wanted=false,warning;
let length=305,pos=clamp(Math.floor(Number(args.get('t'))||0),304),levels,lights=!reduced.matches,notes=true;
let spin=true,intermission=0,plays=0,startedThisRound=false,manual=false;
const canvas=$('wave'),ctx=canvas.getContext('2d');
let lastFrame=-1,lastWave=-1;
function wave(){
 const x=Math.floor(pos/length*canvas.width);
 if(lastWave===x)return;
 lastWave=x;
 const w=canvas.width;
 ctx.clearRect(0,0,w,72);
 for(let j=0;j<220;j++){
  let peak=0;
  if(levels){
   const a=Math.floor(j*levels.length/440),b=Math.floor((j+1)*levels.length/440);
   for(let k=a;k<b;k++){const lr=levels.charCodeAt(2*k);peak=Math.max(peak,(lr>>4)+(lr&15))}
  }
  const h=3+peak*2.2;
  ctx.fillStyle=j*6<x?'#c2ff59':'#77798c';ctx.fillRect(j*6,36-h/2,4,h);
 }
 ctx.fillStyle='#fff';ctx.fillRect(x-2,0,5,72);
}
function clearLights(){
 lastFrame=-1;
 document.querySelectorAll('.dw u').forEach(el=>el.style.removeProperty('transform'));
}
// Observations follow the original upload's clock, including seeks.
const comments=[
 [0,'There’s a name above that first message. Remember Brad.'],
 [5,'I get nervous when someone says “quick” on a Friday.'],
 [11,'The message has outgrown its little chat window.'],
 [17,'Look how small the chat looks from inside the code.'],
 [22,'Top left. How many files did they actually open?'],
 [26,'They’re assembling our new colleague in midair.'],
 [31,'I liked him better before he came with a monthly rate.'],
 [35,'There’s a whole auditorium watching one tiny stick figure.'],
 [40,'That little figure gets the entire stage to himself.'],
 [44,'Even the hands at the meeting have to spell it out.'],
 [47,'Count how many things get to be the top priority.'],
 [51,'Keep an eye on Greg, bottom row, under Ruth.'],
 [55,'That whole year has to fit to the left of the red line.'],
 [59,'A little gold key. Remember who gets to keep it.'],
 [63,'That beige monitor has been waiting since 2009.'],
 [67,'Count the exclamation marks. That ought to do it.'],
 [72,'Read the small print beside all those green ticks.'],
 [76,'That rising graph just stood on its end.'],
 [79,'I can see the wires going in. I’d like a look inside.'],
 [84,'Four separate stamps. Somebody had to approve each letter.'],
 [89,'Top right. We’re at forty thousand lines. Save that number.'],
 [92,'The stamp gets there before the stopwatch finishes.'],
 [96,'Even the letters are starting to pass for numbers.'],
 [100,'I was wondering where they’d put the shipping department.'],
 [104,'Five on Friday. Even the clock wants to go home.'],
 [108,'Count the people at that table. We’ll be back.'],
 [112,'Bottom row, centre desk. Watch that little green light.'],
 [118,'The bot gets a speech bubble. Everybody else gets red ink.'],
 [123,'The corrections are multiplying faster than the apology.'],
 [128,'Someone’s correcting the library card in red ink.'],
 [133,'Tuesday. That’s quite a young library.'],
 [136,'Greg! I remember when you were a box on the org chart.'],
 [139,'Watch where the last of Greg’s salary goes.'],
 [143,'G., 2014. He even signed the warning.'],
 [146,'Two identical charges on one very small receipt.'],
 [149,'I’m watching the bug underneath that green stamp.'],
 [153,'The ticket on the left is giving the help desk orders.'],
 [158,'Same box. That crack is new.'],
 [162,'Watch the number in the upper right again.'],
 [166,'We’ve added fifty thousand lines. Same stopwatch.'],
 [171,'All those green checks are coming apart.'],
 [176,'The same four letters are going back out to sea.'],
 [181,'Another Friday. Another little trip to the cloud.'],
 [185,'Third chair from the left. That’s a very short executive.'],
 [189,'There’s our green light. Bottom row, right in the middle.'],
 [194,'Same apology. This time the floor’s on fire.'],
 [198,'His little feet are getting awfully close to those flames.'],
 [202,'Two clocks. I wish either one of them said morning.'],
 [206,'There’s that gold key from the first minute.'],
 [209,'Watch the red rows turn green, one service at a time.'],
 [214,'The price tag on the right is the part that gets me.'],
 [218,'I’d like you to compare his first answer with his second.'],
 [223,'He’s changed the greeting.'],
 [227,'Look where the blue arrow lands at the blameless review.'],
 [230,'Watch the empty square. How long does it stay empty?'],
 [233,'A remedy already. Still no cause.'],
 [237,'That’s a lot of zeroes on one person’s cheque.'],
 [240,'Every red stamp is somebody who tried to tell Brad.'],
 [244,'There’s Greg’s handwriting again.'],
 [247,'That red pen finally got around to circling back.'],
 [251,'Look inside the little monitor. Then look inside that one.'],
 [255,'The counter hit a million. Follow the paper people.'],
 [259,'Same three seconds. I’m starting to suspect the stopwatch.'],
 [263,'The letters and the numbers are almost interchangeable now.'],
 [267,'That ship’s made three trips. Same four containers.'],
 [272,'Back to the boardroom. Count the people this time.'],
 [276,'Look how much empty chair there is above all those heads.'],
 [279,'Find the green light one last time.'],
 [283,'Oh. That’s who gets the desk.'],
 [286,'The credits have to pass review too.'],
 [291,'Back to chat. Listen for one last M.'],
 [295,'Greg left at five. Brad made it one whole minute.'],
 [301,'I hope Greg has his phone on silent.']
];

// The counter follows the original upload, even on a silent seek.
// L starts at the first attack, including stuttered entries. M earns one count.
// Each row contains L, G, T, M and the end of the green hold in milliseconds.
// The vocal spells it once more as the picture returns to chat.
const spellings=[
 [84300,84500,84720,84980,85680],
 [99600,100480,100710,100980,101690],
 [111610,112480,112710,112980,113760],
 [160300,160490,160720,160980,161690],
 [175600,176480,176700,176970,177700],
 [187610,188480,188710,188980,189740],
 [250300,250480,250720,250980,251600],
 [265600,266480,266700,266980,267680],
 [277610,278480,278710,278980,279760],
 [283600,283890,284130,284360,285140],
 [285600,285890,286130,286360,287140],
 [287600,287890,288130,288360,289140],
 [289600,289890,290130,290360,291380],
 [291600,291920,292140,292430,293380]
];
const stamped=Array.from(document.querySelectorAll('#keys b'),b=>b.parentElement);
const tally=$('num_lgtm');
let lastCount=-1,letters=-1;
function spelling(t){
 const ms=Math.round(t*1000);
 const row=spellings.findLastIndex(c=>ms>=c[0]);
 const cue=spellings[row];
 const count=cue?row+Number(ms>=cue[3]):0;
 const ink=lights&&cue&&ms<cue[4]?cue.findIndex(at=>at>ms):0;
 if(letters!==ink){
  stamped.forEach((key,j)=>key.classList.toggle('sung',j<ink));
  tally.classList.toggle('landed',ink===4);
  letters=ink;
 }
 if(count!==lastCount){
  tally.textContent=String(count).padStart(2,'0');
  tally.setAttribute('aria-label','Completed L G T M phrases, '+count);
  lastCount=count;
 }
}
// Song time in milliseconds. Every claim counts once, even when the reply repeats.
// The first claim stands alone. The other pairs mark the claim and its red correction.
const doneClaims=[
 [71400], [117920,118380], [119350,119770], [124400,124750],
 [193900,194230], [195350,195770], [200400,200720]
];
const ships=[103000,179000,269000];
const claims=$('num_isnt_done'),elapsed=$('since_prod');
function prodClock(t){
 const ms=Math.round(t*1000);
 const ship=ships.findLast(at=>ms>=at);
 const claim=doneClaims.findLast(([at])=>ms>=at);
 const count=doneClaims.filter(([at])=>at>(ship??-1)&&at<=ms).length;
 const value=String(count).padStart(2,'0');
 const seconds=ship===undefined?'—':String(Math.floor((ms-ship)/1000)).padStart(2,'0')+'s';
 if(claims.textContent!==value)claims.textContent=value;
 if(elapsed.textContent!==seconds)elapsed.textContent=seconds;
 const reply=claim?.[1];
 const state=lights&&count&&ms<claim[0]+950?(reply!==undefined&&ms>=reply?'denied':'claimed'):'';
 if(claims.className!==state)claims.className=state;
 elapsed.classList.toggle('shipped',lights&&ship!==undefined&&ms-ship<850);
}
function render(){
 spelling(pos);
 prodClock(pos);
 $('now').textContent=time(pos);$('seek').value=pos;$('seek').setAttribute('aria-valuetext',time(pos));
 wave();
 const line=!notes?'Commentary off.':ended?'“I have one request. Run it back.”':!mounted&&!pos?'I’ll point out details as the video plays.':comments.findLast(([s])=>s<=pos)[1];
 if($('line').textContent!==line)$('line').textContent=line;
 updateRoom();
 const n=Math.floor(pos*25);
 if(n===lastFrame||!lights||!levels||!playing||buffering||Math.abs(length-305)>1.1)return;
 lastFrame=n;
 const lr=levels.charCodeAt(n*2)||0,hit=levels.charCodeAt(n*2+1)||0;
 const values=[lr>>4,hit>>4,((lr>>4)+(lr&15))/2,hit&15,lr&15];
 document.querySelectorAll('.dw u').forEach((el,i)=>el.style.transform='scaleY('+(.32+values[i]/14)+')');
}
fetch('../tv/readings/1.json?v=meters2',{credentials:'omit'}).then(r=>r.json()).then(data=>{
 const [ms,b64]=data[id],raw=atob(b64);
 if(ms===305006&&raw.length===15252){levels=raw;lastWave=-1;render()}
}).catch(()=>{}); // No levels means a plain seek line, never invented audio activity.
pressed($('lights'),lights);
$('lights').onclick=()=>{lights=!lights;pressed($('lights'),lights);clearLights();render()};
reduced.addEventListener('change',()=>{if(reduced.matches&&lights)$('lights').click()});
$('notes').onclick=()=>{notes=!notes;pressed($('notes'),notes);$('notes').textContent=notes?'On':'Off';render()};
$('big').onclick=()=>{
 const big=document.body.classList.toggle('cinema');pressed($('big'),big);
 $('big').textContent=big?'Exit':'Theatre';$('screen').scrollIntoView({block:'start'});
};
function status(message){$('notice').textContent=message}
function setPlaying(active){
 buffering=false;
 if(active){startedThisRound=true;cancelBreak()}
 playing=active;
 const btn=$('toggle');
 btn.title=active?'Pause':'Play';btn.setAttribute('aria-label',btn.title);
 btn.innerHTML=active?'Ⅱ':'<svg><use href="#playIcon"/></svg>';
 if(!active){clearLights();window.lgtmRack?.(pos,false)}
}
function failure(){
 cancelBreak();
 clearTimeout(warning);setPlaying(false);
 status('Player unavailable? Open the original on YouTube below.');
}
function mount(start,play){
 mounted=true;wanted=play;
 frame=document.createElement('iframe');frame.title='LGTM (Looks Good to Me) by Degenerative Pixels on YouTube';
 frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;
 frame.referrerPolicy='strict-origin-when-cross-origin';
 frame.src='https://www.youtube-nocookie.com/embed/'+id+'?'+new URLSearchParams({
  origin:location.origin,enablejsapi:1,playsinline:1,rel:0,start:Math.floor(start),autoplay:play?1:0
 });
 $('screen').replaceChildren(frame);
 warning=setTimeout(()=>{if(!ready)failure()},14000);
 const attach=()=>{
  if(player)return;
  player=new YT.Player(frame,{events:{
   onReady(e){
    player=e.target;ready=true;clearTimeout(warning);status('');
    const d=player.getDuration();
    if(d>0){length=d;$('seek').max=Math.floor(d);$('runtime').textContent=time(d)}
    if(wanted){if(Math.abs(pos-start)>.5)player.seekTo(pos,true);player.playVideo()}
   },
   onAutoplayBlocked(){status('Press play in the video to start with sound.')},
   onError:failure,
   onStateChange(e){
    if(e.data===0){ended=true;pos=length;$('curtain').hidden=false;setPlaying(false);render();if(startedThisRound){startedThisRound=false;startBreak()}}
    if(e.data===1){
     $('sound').hidden=!(player.isMuted?.()||player.getVolume?.()===0);
     armed=false;ended=false;$('curtain').hidden=true;setPlaying(true);status('');tick();
    }
    if(e.data===2&&!ended){setPlaying(false);tick()}
    if(e.data===3){buffering=true;clearLights();window.lgtmRack?.(pos,false)}
   }
  }});
 };
 if(window.YT?.Player)attach();
 else{window.onYouTubeIframeAPIReady=attach;const api=document.createElement('script');api.src='https://www.youtube.com/iframe_api';api.onerror=failure;document.head.append(api)}
}
// Stamp the M. Only the original player supplies time. Never start a second clock.
const finale=spellings.slice(-5),marks=Array.from($('mScore').children);
let round=null,best=null;
function closeRound(){
 round=null;
 $('encore').hidden=true;
 $('playM').setAttribute('aria-expanded','false');
}
function beginRound(){
 const begin=finale[0][0]/1000-3.6;
 round={next:0,hits:0,finished:false,waiting:true,last:begin};
 $('playM').setAttribute('aria-expanded','true');
 $('encore').hidden=false;
 $('mState').textContent='Five to catch';
 for(const t of marks){t.className='';t.textContent='M'}
 $('mHit').classList.remove('onM');$('mHit').dataset.note='';
 $('mHit').hidden=false;$('mAgain').hidden=$('mTicket').hidden=true;
 $('mHelp').textContent='Tap or press M as she sings each M. Listen past the credits.';
 if(!$('game').hidden)$('quiz').click();
 play(begin,true);
 $('mHit').focus({preventScroll:true});
 const deck=$('deck'),end=$('encore').getBoundingClientRect().bottom;
 if(end-deck.getBoundingClientRect().top<innerHeight-8)deck.scrollIntoView({block:'start'});
 else $('encore').scrollIntoView({block:'end'});
}
function scoreM(hit){
 const slot=marks[round.next++];
 slot.className=hit?'got':'miss';slot.textContent=hit?'M':'×';
 if(hit)round.hits++;
 $('mState').textContent=(hit?'Stamped!':'Missed')+' · '+round.hits+'/5';
 if(round.next<5)return;
 round.finished=true;
 best=Math.max(best??0,round.hits);
 $('mState').textContent=round.hits+'/5 · '+(round.hits===5?'Ship it!':'In review');
 $('mHelp').textContent='Best this visit · '+best+'/5. It’s on your ticket.';
 const focused=document.activeElement===$('mHit');
 $('mHit').hidden=true;$('mAgain').hidden=$('mTicket').hidden=false;
 if(focused)$('mTicket').focus({preventScroll:true});
}
function syncM(t){
 if(!round||round.finished||!ready||!playing||buffering||document.hidden)return;
 if(round.waiting){
  if(Math.abs(t-round.last)>3)return;
  round.waiting=false;
 }
 if(t<round.last-.5||t>round.last+2.5){closeRound();return}
 round.last=t;
 while(!round.finished&&t*1000>finale[round.next][3]+540)scoreM(false);
 if(round.finished)return;
 const [l,g,tee,m]=finale[round.next],now=t*1000;
 const active=now>=m-280;
 const hint=active?'now':now>=l-400?'soon':'';
 if(marks[round.next].className!==hint)marks[round.next].className=hint;
 $('mHit').classList.toggle('onM',active&&lights);
 const step=now>=m?'M':now>=tee?'T':now>=g?'G':now>=l?'L':'';
 if($('mHit').dataset.note!==step)$('mHit').dataset.note=step;
}
function stampM(){
 if(!round||round.finished)return;
 if(!playing||!ready||buffering){$('mState').textContent='Waiting for play';return}
 const t=player.getCurrentTime();
 if(!Number.isFinite(t))return;
 syncM(t);
 if(!round||round.waiting||round.finished)return;
 const delta=t*1000-finale[round.next][3];
 if(delta< -280){
  if(!round.next||t*1000-finale[round.next-1][3]>700)$('mState').textContent='Wait for M';
  return;
 }
 scoreM(true);
}
$('playM').onclick=()=>round?closeRound():beginRound();
$('mAgain').onclick=beginRound;
$('mHit').onclick=stampM;
$('mLeave').onclick=()=>{closeRound();$('playM').focus({preventScroll:true})};
$('mTicket').onclick=ticket;
document.addEventListener('keydown',e=>{
 if(!round||e.altKey||e.ctrlKey||e.metaKey||e.repeat||document.querySelector('dialog[open]')||e.target.closest('input,textarea,select,[contenteditable]'))return;
 if(e.key==='Escape')$('mLeave').click();
 else if(e.key.toLowerCase()==='m'&&!round.finished){e.preventDefault();stampM()}
});


function tick(){
 if(!ready||ended)return;
 const s=player.getCurrentTime?.();
 if(Number.isFinite(s)){pos=clamp(s,length);syncM(pos)}
 render();
}
setInterval(()=>{if(playing&&!buffering&&!document.hidden)tick()},40);
function play(at,keepRound=false){
 if(round&&!keepRound)closeRound();
 cancelBreak();manual=false;
 armed=false;ended=false;$('curtain').hidden=true;wanted=true;
 pos=clamp(at,Math.max(0,length-.25));render();
 if(!mounted)mount(pos,true);
 else if(ready){player.seekTo(pos,true);player.playVideo()}
 else status('Use the YouTube controls if the player is still connecting.');
}
$('sound').onclick=()=>{if(ready){player.unMute?.();player.setVolume?.(100);$('sound').hidden=true;if(!playing)player.playVideo()}};
$('start').onclick=e=>{if(!e.metaKey&&!e.ctrlKey){e.preventDefault();play(pos)}};
$('toggle').onclick=()=>{
 if(ready&&playing){wanted=false;player.pauseVideo()}
 else if(ready&&!ended){armed=false;player.playVideo()}
 else play(ended?0:pos)
};
function seek(s){
 if(round)closeRound();
 if(ready&&!playing&&!ended){pos=clamp(s,length-.25);player.seekTo(pos,true);render()}
 else play(s)
}
$('minus').onclick=()=>seek(pos-10);$('plus').onclick=()=>seek(pos+10);
$('restart').onclick=$('again').onclick=()=>play(0);
$('seek').onchange=e=>seek(+e.target.value);
function cue(at){play(at);$('screen').scrollIntoView({block:'center'})}
document.querySelectorAll('[data-time]').forEach(el=>el.onclick=()=>cue(+el.dataset.time));
if(pos)$('start').querySelector('span').append(' · '+time(pos));
// The URL carries only a start time. Each viewer opts in on their own device.
let armed=false,introShown=false,shared=Number(args.get('at')||args.get('show'))*1000;
const party=$('party');
function shareLink(instant){
 const u=new URL(home);
 $('plan').hidden=$('enter').hidden=instant;
 $('partyTitle').textContent=instant?'Share '+time(pos):'Watch together';
 if(instant)u.searchParams.set('t',Math.floor(pos));
 else{
  const when=Math.ceil(Date.now()/1000)+Number($('delay').value);
  u.searchParams.set('at',when);$('when').textContent=fmt(when*1000);
 }
 $('url').value=u.href;$('enter').href=u.href;$('copied').textContent='';
 if(!party.open)party.showModal();
}
$('invite').onclick=$('delay').onchange=()=>shareLink(false);
$('share').onclick=()=>shareLink(true);
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('url').value);$('copied').textContent='Link copied.'}
 catch{$('url').select();$('copied').textContent='Copy the selected link.'}
};
function sync(){
 const t=(Date.now()-shared)/1000;
 if(t>=length){
  $('meetTitle').textContent='That screening has ended.';$('clock').textContent='';
  $('meetDetail').textContent='Watch from the start or invite a new group.';$('catch').hidden=true;armed=false;return;
 }
 $('catch').hidden=false;
 if(t<0){
  if(armed&&t>=-15&&!document.hidden&&!introShown&&!document.querySelector('dialog[open]'))bulletin(15+t);
  $('meetTitle').textContent=armed?'You’re in. Starting in':'Party starts in';
  $('clock').textContent=time(Math.ceil(-t));
  $('meetDetail').textContent=fmt(shared);
  $('catch').textContent=armed?'Leave countdown':'Join countdown';
 }else{
  $('meetTitle').textContent='Party time';$('clock').textContent=time(t);
  $('meetDetail').textContent='Playing on separate devices. Catch up after ads or pauses.';
  $('catch').textContent='Catch up';
  if(armed&&!document.hidden){if($('broadcast').open){$('voice').pause();$('broadcast').close()}play(t);status('If the video hasn’t started, tap Catch up.')}
 }
}
if(Number.isSafeInteger(shared)&&shared>0&&shared<Date.now()+86400000){
 $('meeting').hidden=false;
 $('catch').onclick=()=>{
  if(Date.now()>=shared){play((Date.now()-shared)/1000);return}
  armed=!armed;
  if(armed){introShown=false;if(!mounted)mount(0,false);if(ready&&playing)player.pauseVideo()}
  sync();
 };
 sync();setInterval(sync,250);
}
// The review desk
const questions=[
 ['In a code review, what does LGTM usually mean?', ['Let’s Get This Merged','Looks Good to Me','Let Greg Test Mine'],1,'Looks Good to Me. Greg has quite enough on his plate.',19],
 ['A customer clicks Pay once. Which receipt would you flag?', ['Two charges for the same order','One charge plus a subtotal','One charge with a receipt number'],0,'Two charges for one order. That little duplicate line is the whole joke.',143],
 ['What do programmers call an error in their code?', ['A fork','A branch','A bug'],2,'A bug. This one even gets a scientific illustration.',148],
 ['A dashboard is green, but customers can’t sign in. What would you check first?', ['The shade of green','A customer sign-in','The stock price'],1,'Try signing in. A dashboard can only report what it measures.',209],
 ['What’s the best way to know a backup works?', ['Restore a test copy','Check the file name','Ask the bot twice'],0,'Restore a test copy. Asking twice can get you the same wrong answer twice.',218],
 ['How many single-upload views earn three ClaudiaVerse platinum records?', ['Three thousand','Three hundred thousand','Three million'],2,'One house record per million views on the same original upload.']
];

let index=0,score=0,answered=false;
function question(){
 const done=index===questions.length;
 $('number').textContent=done?'Review complete':'Q '+(index+1)+' / '+questions.length;
 $('points').textContent=score+' correct';$('choices').replaceChildren();
 $('clue').hidden=done||questions[index][4]===undefined;
 $('next').hidden=!done;$('result').textContent='';
 if(done){
  $('question').textContent=score+' / 6 · '+(score===6?'Ship it.':'Review submitted.');
  $('result').textContent='Your score is on your ticket. The last checkbox is yours.';
  const again=document.createElement('button');again.textContent='Play again';again.onclick=()=>{index=score=0;answered=false;question()};
  $('choices').append(again);$('next').textContent='My ticket →';return;
 }
 const [q,answers,right,note,at]=questions[index];
 $('question').textContent=q;
 $('clue').onclick=()=>{play(at);$('screen').scrollIntoView({block:'start'})};
 const buttons=answers.map((a,i)=>{
  const b=document.createElement('button');b.textContent=a;
  b.onclick=()=>{
   if(answered)return;
   answered=true;score+=Number(i===right);
   $('points').textContent=score+' correct';
   buttons.forEach((el,k)=>{
    el.disabled=true;
    if(k===right){el.className='correct';el.prepend('✓ ')}
    else if(k===i){el.className='wrong';el.prepend('× ')}
   });
   $('result').textContent=note;$('next').hidden=false;
   $('next').textContent=index===5?'Score →':'Next →';$('next').focus({preventScroll:true});$('game').scrollIntoView({block:'nearest'});
  };
  return b;
 });
 $('choices').append(...buttons);
}
$('quiz').onclick=()=>{
 const open=$('game').hidden;
 if(open&&round)closeRound();
 $('game').hidden=!open;$('quiz').setAttribute('aria-expanded',String(open));
 $('quiz').innerHTML=open?'Close trivia <span>←</span>':'Play trivia <span>6 questions →</span>';
 if(open&&!$('question').textContent)question();
 if(open)$('game').scrollIntoView({block:'nearest'});
};
$('next').onclick=()=>{
 if(index===questions.length)return ticket();
 if(!answered)return;
 index++;answered=false;question();
 $('choices').firstElementChild.focus({preventScroll:true});
};
function draw(){
 const g=$('ticketArt').getContext('2d'),lime='#c2ff59',ink='#131422',white='#f5f1e6';
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 const txt=(s,x,y,font,c=ink,width=1250)=>{g.fillStyle=c;g.font=font;g.fillText(s,x,y,width)};
 rect(0,0,1440,840,white);rect(0,0,1440,126,lime);
 txt('CLAUDIAVERSE.TV',50,87,'italic 900 68px Barlow, Arial');
 txt('DECKWAVE.FM    /    ADMIT ONE',735,82,'bold 38px monospace',ink,655);
 txt('LGTM',47,420,'305px Anton, sans-serif',ink,530);
 txt('LOOKS GOOD TO ME',626,263,'85px Anton, sans-serif',ink,750);
 txt('Degenerative Pixels',626,342,'800 59px DM, sans-serif',ink,750);
 txt('3,000,000 VIEWS    ✦    TRIPLE PLATINUM',630,412,'bold 32px monospace',ink,750);
 for(let i=0;i<1440;i+=34)rect(i,478,18,4,ink);
 txt('GUEST   /   '+($('guest').value.trim()||'Seat 63'),55,571,'bold 43px monospace',ink,858);
 txt(index===6?'TRIVIA    '+score+' / 6':'CH 63    ·    WATCH PARTY',55,649,'bold 43px monospace');
 g.save();g.translate(1153,606);g.rotate(-.078);g.strokeStyle=$('approve').checked?'#086047':'#49445e';g.lineWidth=9;
 g.strokeRect(-203,-76,407,148);
 txt($('approve').checked?'✓ APPROVED':'□ IN REVIEW',-179,23,'bold 62px monospace',g.strokeStyle,360);g.restore();
 rect(0,718,1440,122,ink);txt('claudiaverse.com/lgtm/',53,796,'bold 44px monospace',white);
 if(best!==null)txt('M STAMPS  '+best+' / 5',724,792,'bold 34px monospace',lime,349);
 for(let i=best===null?0:34;i<67;i++)rect(838+i*8,745,1+(i*13%7),64,lime);
}
function ticket(){
 draw();$('printing').textContent='';$('printer').showModal();document.fonts.ready.then(draw);
}
$('guest').oninput=$('approve').onchange=draw;
$('souvenir').onclick=$('stub').onclick=ticket;
$('keep').onclick=()=>$('printer').close();
$('save').onclick=()=>{
 draw();const a=document.createElement('a');
 a.href=$('ticketArt').toDataURL('image/png');a.download='LGTM-3M-ticket.png';a.click();
 $('printing').textContent='Ticket created on this device.';
};

// Every sample belongs to the original upload. Only the replay interpolates.
const classic=args.get('party')==='off';
document.body.classList.toggle('classic',classic);
const num=n=>Math.round(n).toLocaleString('en-US');
const day=t=>new Date(t).toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'});
const timed=s=>Date.parse(s.length===10?s+'T12:00:00Z':s);
const dayMs=86400000,opening=Date.parse('2026-10-06T00:38:43Z');
const graph=$('graph'),pen=graph.getContext('2d');
const paint=['#c2ff59','#76eaff','#ff966f'];
let rows=[],dates=[],gates=[],inspected=null,progress=-1,selectedGate=3,replay=[];
const dated=i=>day(dates[i])+(rows[i][0].length>10?' · '+rows[i][0].slice(11,19)+' UTC':'');
const ramp=(a,b,f)=>a+(b-a)*f;
function gateAt(n){
 const after=rows.findIndex(r=>r[1]>=n*1e6);
 if(after<1)return null;
 const before=after-1;
 const share=(n*1e6-rows[before][1])/(rows[after][1]-rows[before][1]);
 return {before,after,centre:ramp(dates[before],dates[after],share)};
}
function routeClock(){
 // First two acts follow the calendar. Stretch the last narrow gap so it can be seen.
 gates=[1,2,3].map(gateAt);
 const [first,second,third]=gates;
 replay=[[0,opening],[100,first.centre],[200,second.centre],
  [296,dates[third.before]],[297.4,dates[third.before]],[300,third.centre],
  [300.75,dates[third.after]],[302.6,dates[third.after]],[305,dates.at(-1)]];
}
function sample(at){
 const step=replay.findLastIndex(([s])=>at>=s);
 const [lo,t0]=replay[step], [hi,t1]=replay[step+1]||[306,t0];
 const t=ramp(t0,t1,(at-lo)/(hi-lo));
 const i=dates.findLastIndex(d=>d<=t);
 const a=i<0?0:rows[i][1],b=rows[i+1]?.[1]??a;
 const start=i<0?opening:dates[i];
 const v=b===a?a:ramp(a,b,(t-start)/(dates[i+1]-start));
 const tier=Math.min(3,Math.floor(at/100));
 // Round down at a boundary until the record actually spins.
 return {t,i,v:clamp(Math.round(v),tier<3?(tier+1)*1e6-1:rows.at(-1)[1]),exact:t===start&&i>=0};
}
function showGate(n){
 selectedGate=n;
 const {before,after}=gates[n-1];
 const ms=dates[after]-dates[before], seconds=Math.round(ms/1000);
 const gap=seconds<7200?Math.floor(seconds/60)+'m '+seconds%60+'s':
  Math.floor(seconds/86400)+'d '+Math.floor(seconds%86400/3600)+'h '+Math.floor(seconds%3600/60)+'m '+seconds%60+'s';
 $('finish').hidden=false;
 $('finish').style.setProperty('--gate',paint[n-1]);
 document.querySelectorAll('[data-gate]').forEach(b=>pressed(b,+b.dataset.gate===n));
 $('spanTime').textContent=gap;
 $('margin').textContent=num(n*1e6-rows[before][1])+' short → '+num(rows[after][1]-n*1e6)+' over';
 $('land').textContent='▶ Replay '+n+'M';
 for(const [name,i,caption] of [['beforeGate',before,'Last below'],['afterGate',after,'First above']]){
  const a=$(name);
  a.querySelector('small').textContent=caption+' '+n+'M ↗';
  a.querySelector('b').textContent=num(rows[i][1]);
  a.querySelector('span').textContent=dated(i);
  a.href=rows[i][3]||'https://www.youtube.com/watch?v='+id;
 }
}
function plot(i){
 if(!rows.length)return;
 const w=graph.clientWidth,h=graph.clientHeight;
 if(!w||!h)return;
 const d=Math.min(devicePixelRatio||1,2);
 graph.width=Math.round(w*d);graph.height=Math.round(h*d);
 pen.setTransform(d,0,0,d,0,0);
 const left=12,right=w-40,base=h-27,top=22;
 const x=t=>left+(right-left)*clamp((t-opening)/(dates.at(-1)-opening),1);
 const y=v=>base-(base-top)*v/Math.max(rows.at(-1)[1],3100000);
 pen.font='bold 11px Consolas, monospace';pen.textBaseline='middle';
 for(const [n,gate] of gates.entries()){
  const yy=y((n+1)*1e6),color=paint[n];
  pen.fillStyle='#354055';pen.fillRect(left,yy,right-left,1);
  pen.fillStyle=color;pen.fillText((n+1)+'M',right+10,yy);
  pen.fillStyle=color+'16';
  pen.fillRect(x(dates[gate.before]),top-6,Math.max(2,x(dates[gate.after])-x(dates[gate.before])),base-top+6);
 }
 const ticks=[opening,Date.UTC(2026,10,1),Date.UTC(2026,11,1),dates.at(-1)];
 ticks.forEach((date,j)=>{
  const xx=x(date);pen.fillStyle='#31374b';pen.fillRect(xx,top-6,1,base-top+6);
  pen.textAlign=j===0?'left':j===ticks.length-1?'right':'center';
  pen.fillStyle='#b0bad5';pen.fillText(day(date).slice(0,-5),xx,h-11);
 });
 const gradient=pen.createLinearGradient(0,base,0,top);
 for(let j=0;j<3;j++){gradient.addColorStop(j/3,paint[j]);gradient.addColorStop((j+1)/3,paint[j])}
 pen.beginPath();
 rows.forEach((r,k)=>pen.lineTo(x(dates[k]),y(r[1])));
 pen.strokeStyle=gradient;pen.lineWidth=2;pen.stroke();
 pen.lineTo(right,base);pen.lineTo(x(dates[0]),base);pen.closePath();
 pen.fillStyle=gradient;pen.globalAlpha=.10;pen.fill();pen.globalAlpha=1;
 const dot=(k,rad,fill)=>{pen.fillStyle=fill;pen.beginPath();pen.arc(x(dates[k]),y(rows[k][1]),rad,0,Math.PI*2);pen.fill()};
 rows.forEach((r,k)=>dot(k,w>640?2.4:1.65,paint[Math.min(2,Math.floor(r[1]/1e6))]));
 if(i>=0){
  const xx=x(dates[i]);pen.fillStyle='#fffb';pen.fillRect(xx-0.75,6,1.5,base-6);
  dot(i,7,'#fff');dot(i,4,'#0b0d1c');
 }
}
new ResizeObserver(()=>plot(inspected??-1)).observe(graph);
function inspect(i){
 if(!rows.length)return;
 i=clamp(i,rows.length-1);
 const [date,v,source,url]=rows[i];
 $('stamp').textContent=dated(i);$('stamp').dateTime=date;
 $('readout').textContent=num(v)+' views';
 $('who').textContent=(source||'Channel 63 · YouTube')+(url?' ↗':'');
 if(url)$('who').href=url;
 else $('who').removeAttribute('href');
 const since=rows.slice(0,i).findIndex((r,k)=>{const gap=(dates[i]-dates[k])/dayMs;return gap>=1&&gap<=7});
 const past=since>=0?since:dates.findLastIndex(t=>dates[i]-t>=dayMs);
 const pace=past>=0?(v-rows[past][1])*dayMs/(dates[i]-dates[past]):0;
 $('pastGuess').textContent=pace>0&&v<3e6?'At the pace since '+day(dates[past])+', 3M would have landed around '+day(dates[i]+(3e6-v)*dayMs/pace)+'.':v>=3e6?'Triple platinum confirmed on this check.':'The first day of recorded views.';
 $('point').value=i;
 $('point').setAttribute('aria-valuetext',dated(i)+' · '+num(v)+' views');
 $('earlier').disabled=i===0;$('later').disabled=i===rows.length-1;
 plot(i);inspected=i;
}
function follow(on){
 manual=!on;
 for(const key of ['follow','trackFilm'])pressed($(key),on);
}
function selectCheck(i){
 if(!rows.length)return;
 follow(false);inspect(i);
}
function followFilm(){follow(true);inspected=null;progress=-1;historyFrame()}
$('earlier').onclick=()=>selectCheck(inspected-1);
$('later').onclick=()=>selectCheck(inspected+1);
$('point').oninput=e=>selectCheck(+e.target.value);
$('point').onkeydown=e=>{
 if(e.key==='Home'||e.key==='End'){e.preventDefault();selectCheck(e.key==='Home'?0:rows.length-1)}
};
function scrubDate(e){
 if(!rows.length)return;
 const rect=graph.getBoundingClientRect();
 const t=ramp(opening,dates.at(-1),clamp((e.clientX-rect.left-12)/(rect.width-52),1));
 const i=dates.reduce((best,x,k)=>Math.abs(x-t)<Math.abs(dates[best]-t)?k:best,0);
 if(i!==inspected||!manual)selectCheck(i);
}
graph.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 graph.setPointerCapture(e.pointerId);$('point').focus({preventScroll:true});scrubDate(e);
};
graph.onpointermove=e=>{if(graph.hasPointerCapture(e.pointerId))scrubDate(e)};
$('follow').onclick=$('trackFilm').onclick=followFilm;
document.querySelectorAll('[data-gate]').forEach(b=>b.onclick=()=>{
 const n=+b.dataset.gate;showGate(n);selectCheck(gates[n-1].after);
});

// One turntable per million. Follow the film, including backwards seeks.
// The saved total before playback is an award, not a replay crossing.
const discs=Array.from(document.querySelectorAll('.disc'));
const cheers=['First pressing!','Double platinum!','Triple platinum!'];
let earned=0,previousTime=null,clearCheer;
function hush(){
 clearTimeout(clearCheer);
 $('cheer').textContent='';
 discs.forEach(d=>d.querySelector('.burst')?.remove());
}
function celebrate(i,motion){
 hush();
 $('cheer').textContent=(i+1)+'M · '+cheers[i];
 clearCheer=setTimeout(hush,2600);
 if(!motion)return;
 const burst=document.createElement('span');
 burst.className='burst';
 for(let j=0;j<14;j++){
  const bit=document.createElement('b');
  bit.style.setProperty('--direction',j*360/14+'deg');
  burst.append(bit);
 }
 discs[i].append(burst);
}
function updateDiscs(v,preview){
 const count=preview?0:Math.min(3,Math.floor(v/1e6));
 const motion=lights&&spin&&!reduced.matches;
 if(count<earned||preview||previousTime!==null&&pos<previousTime)hush();
 if(count>earned&&playing&&previousTime!==null&&pos>=previousTime&&pos-previousTime<1)
  celebrate(count-1,motion);
 if(count!==earned||previousTime===null){
  discs.forEach((disc,i)=>disc.classList.toggle('earned',i<count));
  earned=count;
 }
 discs.forEach((disc,i)=>{
  if(i>=count){disc.style.removeProperty('--angle');return}
  if(motion&&playing){
   const start=(i+1)*(length-5)/3;
   disc.style.setProperty('--angle',((pos-start)*45%360)+'deg');
  }
 });
 previousTime=preview?null:pos;
}

function historyFrame(){
 if(!rows.length)return;
 const preview=!mounted&&!wanted&&!pos;
 const clock=preview||ended?305:Math.min(305,pos*300/Math.max(1,length-5));
 const {t,i,v,exact}=sample(clock);
 updateDiscs(v,preview);
 const key=Math.floor(clock*25);
 if(key===progress)return;
 progress=key;
 const last=preview||i===rows.length-1;
 const label=last?'Last check':exact?'On record':'Replay';
 const count=(exact?'':'≈ ')+num(v);
 if($('odo').textContent!==count)$('odo').textContent=count;
 const log=$('openLog').firstElementChild;
 if(log.textContent!==label)log.textContent=label;
 const date=day(t);
 if($('atDate').textContent!==date)$('atDate').textContent=date;
 const gap=clock>=296&&clock<300;
 const tag=preview?'Tap a record to see it land':gap?'131 short at the last check':clock>=300&&clock<302.6?'855 over · New Year’s Eve':'';
 if($('recordHint').textContent!==tag)$('recordHint').textContent=tag;
 for(let j=1;j<4;j++)$('meter'+j).style.setProperty('--full',clamp(v/1e4-100*(j-1),100)+'%');
 if(!manual&&inspected!==i){
  if(i<0){
   $('stamp').textContent=day(opening);$('stamp').removeAttribute('datetime');
   $('readout').textContent='Before the first check';$('who').textContent='';$('who').removeAttribute('href');
   $('pastGuess').textContent='The first saved page shows '+num(rows[0][1])+' views.';
   $('point').value=0;$('point').setAttribute('aria-valuetext','Before the first reading');
   $('earlier').disabled=true;$('later').disabled=false;plot(-1);inspected=-1;
  }else inspect(i);
 }
}
function receive(d){
 if(d.id!==id||d.channel!=='UCUtOwdq47Km76XXIwNK7CWQ'||!Array.isArray(d.checks)||d.checks.length<146)return;
 let prev=opening,value=0;
 const incoming=new Map();
 for(const r of d.checks){
  if(!Array.isArray(r)||!Number.isSafeInteger(r[1])||r[1]<value||!(timed(r[0])>prev)||r[3]&&!/^https:\/\//.test(r[3]))return;
  prev=timed(r[0]);value=r[1];incoming.set(r[0],value);
 }
 if(value<3e6||d.checks[0][1]>=1e6||d.checks.length<=rows.length||rows.some(r=>incoming.get(r[0])!==r[1]))return;
 const saved=manual?rows[inspected]?.[0]:null;
 rows=d.checks;
 dates=rows.map(r=>timed(r[0]));
 routeClock();
 showGate(selectedGate);
 $('historySize').textContent=rows.length+' checks · '+new Set(rows.map(r=>r[0].slice(0,10))).size+' dates · UTC';
 $('point').max=rows.length-1;
 $('ledger').replaceChildren(...rows.map(([date,v,name,url])=>{
  const li=document.createElement('li'),when=document.createElement('time'),count=document.createElement('strong'),src=document.createElement(url?'a':'span');
  when.dateTime=date;when.textContent=date.replace('T',' ').replace('Z','');
  count.textContent=num(v);src.textContent=name||'Channel 63 · YouTube';
  if(url){src.href=url;src.target='_blank';src.rel='noopener'}
  li.append(when,count,src);return li;
 }));
 const [date,v]=rows.at(-1),ref=rows.find(a=>a[0]==='2026-12-18T23:03:47Z');
 if(ref&&v>ref[1]&&v<4e6){
  const pace=(v-ref[1])*dayMs/(timed(date)-timed(ref[0]));
  $('prediction').textContent='Around '+day(timed(date)+(4e6-v)*dayMs/pace);
  $('rate').textContent='About '+num(pace)+' views a day from 18 Dec to '+day(timed(date))+'. A straight-line guess if that pace holds. The counter uses saved checks only.';
 }
 progress=-1;inspected=null;
 follow(!saved);historyFrame();
 if(saved)inspect(rows.findIndex(r=>r[0]===saved));
}
async function refresh(){
 if(document.hidden||classic)return;
 try{
  const r=await fetch('count.json?v=7',{cache:'no-cache'});
  if(r.ok)receive(await r.json());
 }catch{}
 if(!rows.length){
  $('readout').textContent='History unavailable';
  $('pastGuess').textContent='We’ll check again in a minute. The video still plays.';
 }
}
refresh();setInterval(refresh,60000);
$('openLog').onclick=()=>$('timeline').scrollIntoView({block:'start'});
function jumpRecord(n){
 follow(true);progress=-1;
 play(n*(length-5)/3-6);
 $('ticker').scrollIntoView({block:'start'});
}
discs.forEach((button,k)=>button.onclick=()=>jumpRecord(k+1));
$('land').onclick=()=>jumpRecord(selectedGate);
document.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>{follow(true);progress=-1;play(+b.dataset.part*(length-5)/3)});

$('spin').onclick=()=>{
 spin=!spin;pressed($('spin'),!spin);$('spin').textContent=spin?'Pause records':'Spin records';
 if(spin&&!lights)$('lights').click();
 historyFrame();
};
$('mail').onclick=()=>$('letter').showModal();
function updateRoom(){
 if(classic)return;
 historyFrame();
 window.lgtmRack?.(pos,playing&&lights&&!buffering);
}
$('keyboard').onclick=()=>{
 const visible=$('transmit').hidden;
 $('transmit').hidden=!visible;
 pressed($('keyboard'),visible);
};
function cancelBreak(){
 clearInterval(intermission);intermission=0;$('cancelReplay').hidden=true;
 $('endMessage').textContent='You made it through review.';
}
function startBreak(){
 if(round)return;
 cancelBreak();
 if(document.hidden||classic||$('meeting').hidden===false)return;
 plays++;const guest=plays%2===0;
 const stop=Date.now()+15000;
 $('cancelReplay').hidden=false;$('cancelReplay').textContent=guest?'Stay here':'Cancel replay';
 const step=()=>{
  if(document.hidden||document.querySelector('dialog[open]'))return cancelBreak();
  const left=Math.ceil((stop-Date.now())/1000);
  if(left>0){$('endMessage').textContent=(guest?'By Name':'LGTM replay')+' in '+left+'s';return}
  cancelBreak();
  if(guest)location.assign($('guestSong').href);
  else play(0)
 };
 intermission=setInterval(step,250);step()
}
$('cancelReplay').onclick=cancelBreak;
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelBreak();else refresh()});
document.addEventListener('click',e=>{if(intermission&&e.target.closest('a,button,input,select'))cancelBreak()},true);
const stories=[
 [0,'Channel 63.'],
 [1.8,'Three million views for Looks Good to Me, by Degenerative Pixels.'],
 [6.98,'We asked one viewer to approve this bulletin.'],
 [10.15,'She actually read it.'],
 [12.36,'Which is why we’re running a little late.']
];
let bulletinTimer,returnPlay=false;
function bulletin(offset=0){
 const dlg=$('broadcast');
 if(!dlg.open){
  returnPlay=playing;if(playing&&ready)player.pauseVideo();
  dlg.showModal();
 }
 introShown=true;
 const voice=$('voice');
 const zero=Date.now()-offset*1000;
 $('voiceHint').hidden=true;
 voice.currentTime=offset;
 voice.play().catch(()=>{if(dlg.open)$('voiceHint').hidden=false});
 clearInterval(bulletinTimer);
 function frame(){
  const t=!voice.paused&&!armed?voice.currentTime:(Date.now()-zero)/1000;
  if(t>=15||(!armed&&voice.ended)){dlg.close();return}
  $('bulletinTime').textContent='ON AIR · '+time(15-t);
  $('headline').textContent=stories.filter(s=>s[0]<=t).at(-1)[1];
 }
 frame();bulletinTimer=setInterval(frame,60)
}
$('news').onclick=()=>bulletin();
$('againNews').onclick=()=>bulletin();
$('leaveNews').onclick=()=>{$('voice').pause();$('broadcast').close()};
$('broadcast').onbeforetoggle=e=>{if(e.newState==='closed')$('voice').pause()};
$('broadcast').onclose=()=>{$('voice').pause();clearInterval(bulletinTimer);if(returnPlay&&!armed&&ready&&!document.hidden)player.playVideo();returnPlay=false};
let installPrompt;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('native').hidden=false});
$('native').onclick=async()=>{if(installPrompt){await installPrompt.prompt();installPrompt=null;$('native').hidden=true}};
$('device').onchange=()=>$('guide').textContent=[
 'Open this page in Safari. Tap Share, choose Add to Home Screen and tap Add.',
 'In your browser menu choose Add to Home screen or Install app. Confirm the shortcut.',
 'Use the install icon in the address bar if offered, or save the party as a bookmark.'
][$('device').selectedIndex];
$('install').onclick=()=>{
 $('device').selectedIndex=/iPhone|iPad|iPod/.test(navigator.userAgent)?0:/Android/.test(navigator.userAgent)?1:2;
 $('device').onchange();$('installHelp').showModal()
};


render();
})();
