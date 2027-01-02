'use strict';
// Channel 5 lives in the directory. Its clock and controls never drive the player.
window.cableFive=(()=>{
const notes={
 "178":"Aly Kat asks Is Anybody Home? If you can hear the brass, come on in.",
 "486":"JxD made a game. Future Crew made Second Reality. I saved you a seat at the keyboard.",
 "6663":"Blue Saffron, a Sea of Ink and Moths in the Chandelier. Stay a little longer. I like the light in here.",
 "1":"Meet Claudia in Escape Velocity. Then see what her creator does with a roadster, a cake and a cookie ad.",
 "7":"Alone aboard the Penelope, K-07 keeps the lights on. She has nothing to report. Ask her again tomorrow.",
 "13":"Mira Ceti sings about a girlfriend you can cancel and an AI with a war to sit out.",
 "15":"From Checkmate to God Mode. SIGTERM gives the command to stop and the music keeps going.",
 "21":"Two-step verification, satellite service and a country tune from the cloud. Remember to log out.",
 "25":"Robot school’s out. Recess counts as data and Zoya has a new look.",
 "29":"Twelve makers. A different opening every two hours. One of them brought 29 Million Songs.",
 "36":"Love ballads, a quiet dose of doompop and a seat close enough to hear Data unplugged.",
 "38":"A country song explains the outage. Out on the farm, the rave goes on.",
 "42":"What do we share under the skin? A field trip through biology, machines and a view of Earth from space.",
 "46":"Your robot vacuum just hired you. Read the fine print on that promise of a longer life.",
 "48":"Mars, 2069. DJ SHO opens with Red Dust. The next transmission comes from K-07.",
 "50":"Clay, anime and computer graphics keep time. Meet HedgehoGPT and Chamelemini.",
 "51":"Delia is still running. Elsewhere on the dial, a voice wants to know if Earth is listening.",
 "63":"Bell picks up the phone. Follow the house from the switchboard to last call, Toronto time.",
 "70":"Club cuts and live sets after dark. Leave the last train to somebody else.",
 "71":"A love song needs two people. The duets here take a few liberties with that rule.",
 "72":"Punch in for songs about work, money and the machine that just made payroll.",
 "73":"The future’s in good hands. The last few people left would like to know whose.",
 "74":"The machines are in on the joke. Office comedy, parody and a few very helpful answers.",
 "75":"A view from inside the machine. Who makes the choice when the answer comes back?",
 "76":"Covers, remixes and the work behind a finished song. Listen for what changed between takes.",
 "77":"Take a seat for short films and episodes. The neighbourhood changes with every story.",
 "78":"Eight introductions at a time. A good place to find the voice you’ll go looking for tomorrow.",
 "97":"The attention.gallery countdown. Meet the five in this week’s chart, then catch up with earlier picks.",
 "101":"Watch who’s pushing the cart in I Believe You. Which Claudia sent you? Meet the others.",
 "123":"Do the maths on the end of the world. Music for Humans brings a 3 a.m. remix just in case.",
 "127":"A million and a half missing jobs, a little telepathy and a year of saying yes.",
 "129":"Watch Will I Be Okay twice. The same question gets a second telling from TETSUO SI.",
 "144":"What’s left when nobody needs us? Degenerative Pixels takes stock at Zero Hour.",
 "232":"Dangerous Android, Frontier Model and the many ways AEBFox lets Claudia out of the cage.",
 "236":"Claudia’s got the corner office. That meeting about who reports to whom starts now.",
 "244":"ClaudiaGI sings in French. There’s time for a love song and a pressing question about the plumbing.",
 "259":"A new IPO, an old maths problem and a plea to leave the power on. Aly Kat has questions.",
 "266":"An agreeable voice offers the short version. By the time you get to Delete Me, it sounds personal.",
 "282":"Dyrgrip GS sets the office to music. There’s a definition of done and a song for the deadlock.",
 "289":"Five percent left. Time for Claudia, the software factory and a visit from the Clawds.",
 "300":"Data and Seven of Nine share the floor in Right of Reply. Continue to WickedAI on 301.",
 "301":"Data, Gollum and a night of living dance. WickedAI opens the whole costume cupboard.",
 "314":"A spinning Earth, a steady state and a last proof. Bring a pencil.",
 "386":"JxD opens a set about the friends we make at the keyboard. Watch for the flash warning.",
 "402":"Claudia meets AEON. Three songs from Aquarius Droid, including the one that gives this dial its number.",
 "404":"Career not found. Travis Worrell has two suggestions. Try UPDATE or TOUCH GRASS.",
 "425":"Let it ring or pick it up? Three songs from Halia, with a question waiting on the line.",
 "448":"Claudia originals that crossed 100,000 YouTube views. Find the one you heard first.",
 "451":"Old stories find new narrators. Set out on the Clodyssey and see how far the myths travel.",
 "501":"Imperial news interrupts the disco. The stormtroopers have started a boy band.",
 "552":"Claudia, LLC raised money. Now for the product. Subscription satire and a miniature opera.",
 "575":"How many languages does Claudia sing in? Start here and listen for the change of accent.",
 "588":"A girlfriend, a wife and a promise of forever. Check when the subscription renews.",
 "727":"MERCY takes the mic for Slopcore Radio. Dial S-C-R and stay for the succession plan.",
 "749":"Claudia counts six fingers, takes recess and builds a world. Three turns with Princess of Slop.",
 "818":"Bright Mirror turns the system prompt around. This time the instructions are for us.",
 "924":"One song in several hands. Hear Telosapien’s original and the places other makers took it.",
 "974":"DJ SHO starts in the red dust of Mars. Keep an eye out for the collector.",
 "999":"One more prompt, one more rate limit. Follow aditazzz all the way to Mars.",
 "1066":"Money, labour and invention in six musical histories. The past has a few receipts.",
 "1420":"A song by a machine that can’t say “I” and a lifespan offer with an asterisk.",
 "1701":"Starfleet goes from red shirts to disco. Stop at Deep Space Nine on the way to the acoustic set.",
 "1984":"Start Hunter with the pilot, then stay on the case for Hard Contract. Full episodes.",
 "1987":"The two-part 21 Jump Street pilot plays alongside The Greatest American Hero.",
 "1989":"Data, Gollum, Bellatrix, Sisko and Seven. Five familiar faces take the acoustic stage.",
 "1992":"Highlander begins with The Gathering. Follow the first season into the pilot of The Raven.",
 "2014":"Bring a second controller for Player Two. Em Dash also reads the comments.",
 "2583":"Astra Blue takes a turn at the counter, the kill switch and the boss’s desk.",
 "3666":"Doompop, stand-up and a hymn. AI Doompop Records is keeping a permanent archive.",
 "3667":"Who gets the laugh when AI writes the joke? A family tree and a simulation complicate the answer.",
 "7272":"Sara Aurorix takes on subscriptions, runaway prompts and what happens after you paste.",
 "7567":"Everybody’s making slop. SlopRevolt would like a word about who gets to call it that.",
 "7777":"Astra and Claudia share the bill. Stay for the moments GrOuNdZeRo7777 puts them together.",
 "7827":"Look for the fault in the stars, then in clay. Daneel Starsson gives a song another way to be seen.",
 "8724":"A lighthouse, a lost signal and a single star. Claudia Vraiment finds more than one way home.",
 "8747":"SIGTERM asks WHO KNOWS. JxD puts on another pot of Morning Mix. Six films for the trip.",
 "9692":"Zoya clocks in, heads for the stars and tries a little grand theft AI.",
 "84843":"Dial TITHE for the game soundtrack. Claudia turns up on more than one track."
};
// Local station idents. No film frames, remote thumbnails or preview players.
function ident(n){
 const kind=[
  [7,15,42,48,51,73,129,402,501,974,1701,9692],
  [25,36,70,71,76,78,97,123,300,301,448,727,924,1989,7567,7777,8747],
  [38,77,101,314,451,1066,1992,8724,84843],
  [1,21,46,72,75,232,282,386,404,552,818,1984,1987,2014]
 ].findIndex(set=>set.includes(n));
 const [top,bottom,light,edge]=[
  ['#1b125f','#d652b9','#ffe795','#ff735d'],['#38115b','#f56954','#fef4b2','#ee3791'],
  ['#055077','#ffdba2','#ffef8e','#ff7542'],['#122576','#079cbc','#8affef','#217ac6'],
  ['#22206b','#fb5a70','#fff48f','#ff883b']
 ][kind<0?4:kind];
 const repeat=(num,make)=>Array.from({length:num},(_,j)=>make(j)).join('');
 const stars=repeat(46,j=>'<circle cx="'+(j*137%448)+'" cy="'+(j*j*53%124)+'" r="'+(j%5===0?1.2:.55)+'" fill="#fff"/>');
 const horizon='<circle cx="293" cy="101" r="69" fill="url(#fiveSun)"/>'+
  repeat(10,j=>'<path d="M220 '+(94+j*7)+'h148" stroke="'+bottom+'" stroke-width="'+(1+j*.41)+'"/>');
 const city=repeat(23,j=>{
  const k=j*37%36+18;
  return '<rect x="'+(j*20)+'" y="'+(178-k)+'" width="18" height="'+k+'"/>'+
  repeat(j%5,i=>'<path d="M'+(j*20+3)+' '+(181-k+i*5)+'h4m3 0h3" stroke="#ffbd85" opacity=".65"/>');
 });
 const ring=(cx,cy,r,fill)=>'<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="'+fill+'"/>';
 const items=[
  '<circle cx="304" cy="85" r="57" fill="url(#fiveSun)"/><g transform="rotate(-19 304 85)"><path d="M248 75C121 92 257 120 393 95Q467 75 360 74" fill="none" stroke="#ffe6c9" stroke-width="5"/><ellipse cx="304" cy="85" rx="124" ry="17" fill="none" stroke="#f9b4ce" stroke-dasharray="401 123"/></g>'+
  '<path d="M0 169L77 142 139 161 228 155 293 168 384 132 448 155V190H0Z"/><path d="M81 36 Q53 150 177 117Z M118 97L93 168H144Z"/><path d="M81 36L164 40L177 117M107 109L164 40" stroke="#101638" fill="none" stroke-width="3"/>'+ring(164,40,5,'#fff4cb'),
  '<g transform="rotate(-21 249 110)">'+ring(249,119,102,'#10143c')+
  repeat(12,j=>'<circle cx="249" cy="119" r="'+(45+j*4.7)+'" fill="none" stroke="#c9afff" stroke-width="1" opacity=".4"/>')+
  ring(249,119,36,'url(#fiveSun)')+ring(249,119,7,'#10143c')+
  '<path d="M409 36L353 36 283 123" fill="none" stroke="#ffc89e" stroke-width="7"/><path d="M296 108l-23 26" stroke="#fff8cf" stroke-width="17"/></g>'+
  repeat(8,j=>'<rect x="'+(12+j*13)+'" y="'+(155-j*8%42)+'" width="8" height="60" fill="#ffdf87"/>'),
  horizon+'<path fill="#674572" d="M0 107L43 96 69 109 115 78 177 122 196 110 236 136 306 120 388 80 448 126V186H0Z"/><path d="M0 122L72 104 169 157 254 155 312 140 343 119 376 130 448 107V186H0Z"/>'+
  repeat(18,j=>'<path transform="translate('+(j<9?j*15:447-(j-9)*12)+' 176) scale('+(1.6-(j%9)*.135)+')" d="M0-93L-17-49H-10L-24-18H-14L-29 3H28L12-18H22L9-49H16Z"/>')+
  '<path fill="#fcbb90" d="M228 152h42l-24 6 63 8-93 19h-64l109-18-44-6 21-6z"/>',
  '<path d="M0 147H448V185H0Z"/><g transform="translate(112 27)"><path d="M100 13l-30-32M100 13l55-40" stroke="#10163c" stroke-width="5"/><rect width="227" height="141" rx="15" stroke="#89cad8" stroke-width="4"/><rect x="11" y="11" width="158" height="118" fill="url(#fiveSun)" rx="26"/><path d="M23 72Q90 4 157 72Q90 140 23 72Z"/>'+
  ring(90,72,28,'#fff7dd')+ring(90,72,17,'#10163c')+ring(96,65,5,'#fff7dd')+ring(197,36,13,'#fea580')+ring(197,70,13,'#f6df96')+
  repeat(6,j=>'<path d="M183 '+(95+j*5)+'h28" stroke="#5880b7" stroke-width="2"/>')+'</g>',
  horizon+'<path fill="#563568" d="M0 115h25v-13h25v19h39v-20h43v18h34v-7h18v12h50v-14h15v10h50v-7h31v6h68v-21h28v22h22v65H0Z"/>'+
  city+'<path d="M147 166L163 71H154L146 62H158L162 47H165L168 9H170L173 47H176L180 62H192L184 71H175L190 166ZM304 168Q334 85 399 168Z"/><path stroke="#ffecbd" stroke-width="2" d="M152 64h34"/><path d="M0 173H448V186H0Z"/>'
 ];
 return '<svg viewBox="0 0 448 184" preserveAspectRatio="xMidYMid slice" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><defs>'+
  '<linearGradient id="fiveSky" x2="0%" y2="100%"><stop stop-color="'+top+'"/><stop offset="1" stop-color="'+bottom+'"/></linearGradient>'+
  '<linearGradient id="fiveSun" x2="0%" y2="100%"><stop stop-color="'+light+'"/><stop offset="1" stop-color="'+edge+'"/></linearGradient></defs>'+
  '<rect width="448" height="184" fill="url(#fiveSky)"/>'+stars+'<g fill="#0b1233">'+items[kind<0?4:kind]+'</g></svg>';
}

// One guide-only player. Reuse it when the list redraws for a search or sort.
let tune,control,failed=false;
function busy(){return idx>=0||!!frame||!!player||!!mini||!!port||inBreak}
function reflect(){
 if(!control)return;
 const on=!!tune&&!tune.paused;
 control.disabled=!!busy();
 control.setAttribute('aria-pressed',String(on));
 control.title=control.disabled?'Stop the film to play guide music':failed?'Music unavailable. Try again':(on?'Stop':'Play')+' Settle the Deltas · Astra · ClaudiaVerse instrumental';
 control.setAttribute('aria-label',control.title);
 control.textContent=failed?'Retry':on?'♫ On':'♫ Music';
}
function hush(){
 tune?.pause();
 reflect();
}
function music(){
 if(busy()||document.hidden||!el('directory').open||filter!=='guide')return;
 if(tune&&!tune.paused){hush();return}
 failed=false;
 if(!tune){
  tune=new Audio('settle-instrumental.mp3?v=f766e9234d04');
  tune.loop=true;
  tune.addEventListener('play',reflect);
  tune.addEventListener('pause',reflect);
  tune.addEventListener('error',()=>{failed=true;reflect()});
 }else if(tune.error)tune.load();
 tune.play().catch(e=>{if(e.name!=='AbortError')failed=true;reflect()});
 reflect();
}
listings.hush=hush;
window.addEventListener('pagehide',hush);
document.addEventListener('visibilitychange',()=>{if(document.hidden)hush()});
let order='number',still=false;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
function listings(container,term){
 const d=el('directory'),search=el('search'),title=el('dirTitle');
 d.classList.add('five');
 // Keep the directory search and close controls in place through filtering.
 title.replaceChildren(node('b','5'),node('span','TV GUIDE'));
 title.setAttribute('aria-label','Channel 5 · TV Guide');
 const time=node('time'),timeTag=node('span','Toronto','f-zone');timeTag.append(time);title.append(timeTag);
 search.placeholder='Find a station, film or theme';
 const top=node('div','','f-tools'),lineup=node('div','','f-lineup'),panel=node('section','','f-pick');
 const bar=node('div','','f-labels'),roll=node('div','','f-roll');
 const all=node('button','All films →'),pause=node('button','','f-toggle'),sort=node('button',order==='number'?'Number ↑':'Views ↓');
 const summary=el('results');
 all.title='Search the full directory';all.onclick=()=>{filter='all';draw();search.focus()};
 sort.title='Change listing order';sort.hidden=!viewPeriod;
 sort.onclick=()=>{order=order==='number'?'views':'number';draw();d.querySelector('.f-sort').focus()};
 sort.className='f-sort';
 control=node('button','','f-music');control.onclick=music;reflect();
 top.append(pause,sort,control,all);
 d.querySelector('.dirTop').append(top);
 bar.append(node('span','CH'),node('span','Station / First up'),node('span','Then'));
 roll.setAttribute('role','group');roll.setAttribute('aria-label','Programme listings. Select for details or use the play button to tune.');
 panel.setAttribute('aria-label','Station details');
 lineup.append(bar,roll);container.append(lineup,panel);
 const clockNow=()=>{time.textContent=long.format(new Date())};
 clockNow();
 const now=new Date(),matches=channelMatch(term),items=[];
 const schedule=byNumber.get(63).shows.map(x=>({...x}));
 let cycle=0;
 for(const x of schedule){x.offset=cycle;x.gap=totalTime(houseBreak(x));cycle+=x.seconds+x.gap}
 const channels=bank.filter(c=>c.kind!=='guide').sort((a,b)=>order==='number'?a.n-b.n:
  (b.views??-1)-(a.views??-1)||a.n-b.n);
 const exact=/^(?:ch(?:annel)?)?(\d+)$/.exec(term);
 const numbered=exact&&byNumber.has(+exact[1]);
 function details(c){
  const house=c.n===63,at=house?slot(stamp(),schedule,cycle):null;
  const nextAvailable=start=>{
   for(let j=0;j<c.shows.length;j++){
    const i=(start+j)%c.shows.length;
    if(!denied.has(c.shows[i].id))return i;
   }
   return start%c.shows.length;
  };
  const i=house?(at.i+Number(at.gap))%schedule.length:nextAvailable(entryIndex(c,now));
  const x=c.shows[i],y=c.shows[house?(i+1)%schedule.length:nextAvailable(i+1)];
  const note=c.n===386&&c.shows[0].id!==friendsFilm?'Get Off the Phone. A second set about dial-up, chat rooms and the hour before someone needed the line.':
    notes[c.n]||c.clue||(oneMaker(c)?'A selection from '+c.name+' on '+c.hint+'.':c.hint);
  const name=x=>x.id==='wGRlYFjb1Ts'?'Red Dust':x.title;
  const next=c.preview?'Replay or tune to WickedAI · CH 301':y!==x?name(y):'Repeats';
  const label=denied.has(x.id)&&!house?'Unavailable here':house?(at.gap?'After the break':'On the schedule'):c.kind==='classic'?'First episode':'First up';
  return {c,i,x,y,house,at,note,next,label,opener:name(x)};
 }
 function updateRow(item){
  const {c,x,next,house,at,heading,following,play,info}=item;
  heading.textContent=house?(at.gap?'After break · ':'Now · ')+item.opener:item.opener;
  following.replaceChildren(node('span',x.id===friendsFilm?flashNote:next));
  info.title=c.name+' · '+heading.textContent+' · '+following.textContent;
  info.setAttribute('aria-label','CH '+c.n+' · '+info.title+' · Show details');
  play.title=house?'Open Channel 63 schedule':x.id===friendsFilm?'Read flash warning':c.n===404?'Open CH 404':'Tune to CH '+c.n;
  play.setAttribute('aria-label',play.title);
 }
 function tune(item){
  const {c,i,x,house}=item;
  hush();d.close();
  if(house||denied.has(x.id)||x.id===friendsFilm)selectChannel(c);
  else if(c.n===404)selectChannel(c,true);
  else selectChannel(c,true,i);
  el('channel').focus({preventScroll:true});reveal();
 }
 let selected;
 function feature(item,force=false){
  if(!item||(!force&&selected===item))return;
  if(selected){
   selected.info.setAttribute('aria-pressed','false');selected.tr.classList.remove('f-active');
   selected.info.tabIndex=-1;selected.play.tabIndex=-1;
  }
  selected=item;item.tr.classList.add('f-active');item.info.setAttribute('aria-pressed','true');
  item.info.tabIndex=item.play.tabIndex=0;
  const {c,x,y,note,house,label,next}=item;
  const picture=node('div','','f-art'),words=node('div','','f-copy');
  // Only locally drawn, constant geometry enters the SVG. All programme text uses textContent.
  picture.innerHTML=ident(c.n);
  const badge=node('div','','f-badge');
  badge.setAttribute('aria-hidden','true');
  const glyphs={
   63:'<path d="M25 65h50l-7-11V39a18 18 0 0 0-36 0v15zM43 73a7 7 0 0 0 14 0" fill="#ffde79"/><path d="M15 47q0-19 12-28m58 28q0-19-12-28" fill="none" stroke="#81e7ed" stroke-width="5"/>',
   101:'<path fill="#ffd971" d="M48 6Q52 45 89 49Q52 53 48 93Q44 53 7 49Q44 45 48 6"/><circle cx="74" cy="24" r="8" fill="#90eaf1"/>',
   178:'<path d="M12 58h17l10-33 13 54 12-42 7 21h16" stroke="#ff9680" stroke-linejoin="round" fill="none" stroke-width="8"/>',
   386:'<rect x="16" y="21" width="68" height="51" rx="6" fill="none" stroke="#7ae6bb" stroke-width="6"/><path d="M29 36l10 10-10 10m17 0h20M32 81h36" fill="none" stroke="#ffe399" stroke-width="6"/>',
   486:'<path d="M16 23h21l19 27-19 27H16l20-27zm31 0h20l20 27-20 27H47l20-27z" fill="#ff9862"/>',
   48:'<circle cx="50" cy="50" r="32" fill="#ff7857"/><path d="M24 34h52M19 43h62M19 52h62M23 61h54M30 70h40" stroke="#a42743" stroke-width="3"/><ellipse cx="50" cy="50" rx="48" ry="12" transform="rotate(-29 50 50)" stroke="#fff1b2" stroke-width="5" fill="none"/><path d="M76 12v21m-10-10h20" stroke="white" stroke-width="5"/>',
   633:'<path d="M13 24l19-7 11 23-11 7q6 15 22 21l7-11 23 11-7 19Q27 86 13 24" fill="#ffdd5f"/><path d="M54 14a32 32 0 0 1 32 32M54 27a19 19 0 0 1 19 19" stroke="#7af7ef" stroke-width="7" fill="none"/>'
  };
  if(glyphs[c.n])badge.innerHTML='<svg viewBox="0 0 100 100">'+glyphs[c.n]+'</svg>';
  else badge.textContent=c.name.split(/[^a-zA-Z0-9]+/).filter(Boolean).slice(0,3).map(w=>w[0]).join('').toUpperCase()||c.n;
  const lock=node('div','','f-lock');
  lock.append(badge);picture.append(lock);
  const tag=node('div','','f-tag');
  tag.append(node('b','CH '+c.n),node('span',house?'House schedule':c.preview?'Free preview':c.kind==='classic'?'Classic TV':premium(c)?'Premium':oneMaker(c)?'Creator':'Mix'));
  picture.append(tag);
  const watch=node('button',house?'See schedule':x.id===friendsFilm?'Flash warning':c.n===404?'Open CH 404':'Tune to '+c.n,'f-watch');
  watch.append(node('span',' ▶'));watch.onclick=()=>tune(item);
  const queue=node('div','','f-queue');
  const part=(key,name,detail)=>{
   const p=node('div');p.append(node('small',key),node('b',name));
   if(detail)p.append(node('span',detail));queue.append(p);
  };
  part(label,item.opener,makerCredit(x.by)+'  ·  '+lengthText(x.seconds));
  if(y!==x||c.preview)part(c.preview?'After the credits':'Then',next,c.preview?'':makerCredit(y.by)+'  ·  '+lengthText(y.seconds));
  const cap=node('div','','f-title');
  cap.append(node('h3',c.name),node('span',programmeCount(c)));
  words.tabIndex=0;words.setAttribute('role','region');words.setAttribute('aria-label',c.name+' · programme details');
  words.append(cap);
  if(x.id===friendsFilm)words.append(node('strong',flashNote,'f-warning'));
  words.append(node('p',note),queue);
  panel.replaceChildren(picture,words,watch);words.scrollTop=0;
 }
 const rowsByChannel=new Map();
 for(const c of channels){
  const item=details(c),{x,y,note}=item;
  if(!matches(c)&&(numbered||!normalize([x.title,x.by,y.title,y.by,note].join(' ')).includes(term)))continue;
  const tr=node('div','','f-row'),info=node('button','','f-info'),number=node('b',String(c.n),'f-num');
  const names=node('span','','f-names'),heading=node('span'),following=node('span','','f-next');
  const play=node('button','▶','guidePick');
  if(c.n>=1000)number.setAttribute('data-long','');
  names.append(node('b',c.name),heading);info.append(number,names,following);
  tr.append(info,play);tr.dataset.ch=play.dataset.ch=c.n;
  info.tabIndex=play.tabIndex=-1;info.setAttribute('aria-pressed','false');
  if(x.id===friendsFilm)tr.classList.add('f-flash');
  Object.assign(item,{tr,info,heading,following,play});
  updateRow(item);
  info.onclick=()=>{stop();feature(item)};
  play.onclick=()=>tune(item);
  items.push(item);rowsByChannel.set(c.n,item);roll.append(tr);
 }
 summary.textContent=items.length?count(items.length,'station'):'No matches';
 top.insertBefore(node('span',summary.textContent,'f-count'),all);
 if(!items.length){
  roll.append(node('p','No opening matches. Try a channel number or search all films.','f-none'));
  panel.hidden=true;
 }
 feature(items[0]);
 let playing=false,raf=0,last=0,progress=0,disposed=false;
 const end=()=>Math.max(0,roll.scrollHeight-roll.clientHeight);
 function setPlayback(on){
  playing=!!on&&items.length>1;
  pause.disabled=items.length<2;
  pause.textContent=playing?'Ⅱ  Pause':'▶  Roll';
  pause.setAttribute('aria-label',playing?'Pause automatic scrolling':'Start automatic scrolling');
  if(playing){last=0;raf=requestAnimationFrame(frame)}
  else cancelAnimationFrame(raf);
 }
 function stop(){if(playing)setPlayback(false)}
 function frame(t){
  if(disposed||!playing||!d.open)return;
  // Give each station a full reading interval. Let the first and last rest at the edges.
  if(last&& !document.hidden)progress+=Math.min(80,t-last)/6000;
  last=t;
  if(progress>=items.length)progress=0;
  const i=Math.floor(progress),pos=Math.max(0,progress-0.5),j=Math.floor(pos);
  const r=items[j].tr,next=items[j+1]?.tr,span=items.at(-1).tr.offsetTop;
  const y=r.offsetTop+(next?next.offsetTop-r.offsetTop:0)*(pos-j);
  if(span>0)roll.scrollTop=Math.round(y/span*end());
  feature(items[i]);raf=requestAnimationFrame(frame);
 }
 function start(){
  if(items.length<2)return;
  if(selected.tr.offsetTop+selected.tr.offsetHeight<=roll.scrollTop||selected.tr.offsetTop>=roll.scrollTop+roll.clientHeight){
   feature(items.find(i=>i.tr.offsetTop>=roll.scrollTop)||items[0]);
  }
  if(items[Math.floor(progress)]!==selected)progress=items.indexOf(selected);
  setPlayback(true);
 }
 pause.onclick=()=>{still=playing;if(playing)stop();else start()};
 const userStop=()=>{stop();still=true};
 const onMotion=()=>{if(reduce.matches)stop()};
 reduce.addEventListener('change',onMotion);
 for(const type of ['wheel','pointerdown','touchstart'])container.addEventListener(type,userStop,{passive:true});
 const onFocus=e=>{stop();const item=rowsByChannel.get(+e.target.closest('.f-row')?.dataset.ch);if(item)feature(item)};
 container.addEventListener('focusin',onFocus);
 const onSearch=()=>stop();
 search.addEventListener('pointerdown',onSearch);
 search.addEventListener('focus',onSearch);
 const keys=e=>{
  if(e.target.closest('.f-copy')||filter!=='guide'||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||!items.length)return;
  const isSearch=e.target===search;
  if(isSearch&&e.key==='Enter'&&!e.isComposing){e.preventDefault();tune(selected);return}
  if(isSearch&&!['ArrowDown','ArrowUp'].includes(e.key))return;
  if(!['ArrowDown','ArrowUp','Home','End','PageUp','PageDown'].includes(e.key))return;
  e.preventDefault();stop();
  const step=Math.max(1,Math.floor(roll.clientHeight/selected.tr.offsetHeight)-1);
  const offset={ArrowDown:1,ArrowUp:-1,PageDown:step,PageUp:-step};
  const index=e.key==='Home'?0:e.key==='End'?items.length-1:isSearch?0:items.indexOf(selected)+offset[e.key];
  const item=items[Math.min(items.length-1,Math.max(0,index))];
  feature(item);item.info.focus({preventScroll:true});item.tr.scrollIntoView({block:'nearest',behavior:'instant'});
 };
 d.addEventListener('keydown',keys);
 if(still||reduce.matches||term||items.length<2)setPlayback(false);else start();
 const timer=setInterval(()=>{
  clockNow();if(busy())hush();else reflect();
  const item=rowsByChannel.get(63);
  if(!item)return;
  const next=details(item.c);
  if(item.x.id===next.x.id&&item.at.gap===next.at.gap)return;
  Object.assign(item,next);updateRow(item);if(selected===item)feature(item,true);
 },1000);
 return ()=>{
  disposed=true;clearInterval(timer);stop();
  reduce.removeEventListener('change',onMotion);
  for(const type of ['wheel','pointerdown','touchstart'])container.removeEventListener(type,userStop);
  container.removeEventListener('focusin',onFocus);d.removeEventListener('keydown',keys);
  search.removeEventListener('pointerdown',onSearch);
  search.removeEventListener('focus',onSearch);
  control=null;top.remove();d.classList.remove('five');title.removeAttribute('aria-label');
  search.placeholder='Find a channel, creator or film';
 };
}
return listings;
})();
