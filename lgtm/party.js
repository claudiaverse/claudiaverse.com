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
 [292,'Back to Brad’s chat. That’s how we came in.'],
 [296,'I’ve heard the start of this message before.'],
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
const tally=$('lgtm_num');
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
function tick(){
 if(!ready||ended)return;
 const s=player.getCurrentTime?.();
 if(Number.isFinite(s))pos=clamp(s,length);
 render();
}
setInterval(()=>{if(playing&&!buffering&&!document.hidden)tick()},40);
function play(at){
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
 for(let i=0;i<67;i++)rect(838+i*8,745,1+(i*13%7),64,lime);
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

// History, the independently checked count and the video clock are separate.
const classic=args.get('party')==='off';
document.body.classList.toggle('classic',classic);
const num=n=>Math.round(n).toLocaleString('en-US');
const day=t=>new Date(t).toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'});
const timed=s=>Date.parse(s.length===10?s+'T12:00:00Z':s);
const dayMs=86400000;
let rows=[],inspected=null,progress=-1;
const opening=Date.parse('2026-10-06T00:38:43Z');
const graph=$('graph'),pen=graph.getContext('2d');
function plot(x){
 const w=graph.width,h=graph.height,dx=(w-32)/(rows.length-1);
 const y=v=>h-14-v*(h-30)/Math.max(3100000,rows.at(-1)[1]);
 pen.clearRect(0,0,w,h);
 for(let i=1;i<=3;i++){pen.fillStyle='#28364a';pen.fillRect(0,y(i*1e6),w,1)}
 pen.strokeStyle='#62dcea';pen.lineWidth=3;pen.beginPath();
 rows.forEach((r,i)=>pen.lineTo(16+i*dx,y(r[1])));pen.stroke();
 rows.forEach((r,i)=>{
  pen.fillStyle=i===x?'#c2ff59':'#9bcbd4';pen.beginPath();pen.arc(16+i*dx,y(r[1]),i===x?9:4,0,7);pen.fill();
 });
 pen.fillStyle='#c2ff59';pen.fillRect(16+dx*x,0,2,h);
}
function inspect(i){
 if(!rows.length)return;
 const [date,v,source]=rows[i];
 $('stamp').textContent=day(timed(date))+(date.length>10?' · '+date.slice(11,19)+' UTC':'');
 $('readout').textContent=num(v)+' views';
 $('who').textContent=source||'Channel 63 · YouTube check';
 const since=rows.slice(0,i).find(r=>{const gap=(timed(date)-timed(r[0]))/dayMs;return gap>=1&&gap<=7})||rows.slice(0,i).reverse().find(r=>timed(date)-timed(r[0])>=dayMs);
 const pace=since?(v-since[1])*dayMs/(timed(date)-timed(since[0])):0;
 $('pastGuess').textContent=pace>0&&v<3e6?'At the pace since '+day(timed(since[0]))+', 3M would have landed around '+day(timed(date)+(3e6-v)*dayMs/pace)+'.':v>=3e6?'Triple Platinum confirmed on this check.':'';
 $('point').value=i;$('point').setAttribute('aria-valuetext',$('stamp').textContent+' · '+num(v)+' views');
 $('follow').setAttribute('aria-pressed',String(!manual));plot(i);inspected=i;
}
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
 const v=preview||ended?rows.at(-1)[1]:Math.min(3e6,3e6*pos/Math.max(1,length-5));
 updateDiscs(v,preview);
 const key=Math.floor(v/1000);if(key===progress)return;progress=key;
 const last=v>=3e6,at=last?rows.length-1:rows.findLastIndex(a=>a[1]<=v);
 const a=at<0?[new Date(opening).toISOString(),0]:rows[at],b=rows[at+1]||a;
 const t=last?timed(a[0]):timed(a[0])+(timed(b[0])-timed(a[0]))*(v-a[1])/(b[1]-a[1]);
 $('openLog').firstElementChild.textContent=last?'Last check':'Replay';
 $('odo').textContent=last?num(a[1]):'≈ '+num(v);
 $('atDate').textContent=day(t);
 for(let i=1;i<4;i++)$('meter'+i).style.setProperty('--full',clamp(v/1e4-100*(i-1),100)+'%');
 if(!manual){
  if(at<0){
   $('stamp').textContent='Before the first dated count';$('readout').textContent='≈ '+num(v);$('who').textContent='Replay estimate';$('pastGuess').textContent='';inspected=-1;
   $('point').value=0;$('point').setAttribute('aria-valuetext','Before the first reading');plot(0);
  }else if(inspected!==at)inspect(at);
 }
}
function receive(d){
 if(d.id!==id||d.channel!=='UCUtOwdq47Km76XXIwNK7CWQ'||!Array.isArray(d.checks)||!d.checks.length)return;
 let prev=opening;
 for(const r of d.checks){
  if(!Array.isArray(r)||!Number.isSafeInteger(r[1])||r[1]<0||!(timed(r[0])>prev)||r[3]&&!/^https:\/\//.test(r[3]))return;
  prev=timed(r[0]);
 }
 if(d.checks.length<=rows.length||!rows.every((r,i)=>JSON.stringify(r)===JSON.stringify(d.checks[i])))return;
 rows=d.checks;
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
 progress=-1;historyFrame();if(manual)inspect(inspected);
}
async function refresh(){
 if(document.hidden||classic)return;
 try{const r=await fetch('count.json',{cache:'no-cache'});if(r.ok)receive(await r.json())}catch{}
}
refresh();setInterval(refresh,60000);
$('openLog').onclick=()=>$('timeline').scrollIntoView({block:'center'});
$('point').oninput=$('point').onpointerdown=e=>{manual=true;inspect(+e.target.value)};
$('point').onkeydown=e=>{if(e.key==='Home'||e.key==='End'){e.preventDefault();manual=true;inspect(e.key==='Home'?0:rows.length-1)}};
$('follow').onclick=()=>{manual=false;inspected=null;progress=-1;historyFrame();pressed($('follow'),true)};
document.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>{manual=false;progress=-1;play(+b.dataset.part*(length-5)/3)});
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
