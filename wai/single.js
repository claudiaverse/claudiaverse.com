/* Channel 63 / DECKWAVE.FM • AGPL-3.0-or-later. Original video plays only on YouTube. */
(() => {
  'use strict';
  const id = 'Z6_ENp_fO_Y';
  const el = name => document.getElementById(name);
  const deck = el('deck'), screen = el('screen'), notice = el('notice');
  const fold = el('fold'), lock = el('lock'), choices = el('panelChoices');
  const tiles = [...document.querySelectorAll('.gauge')];
  const labels = {spectrum:'Spectrum', vu:'Stereo VU', levels:'Channels', chroma:'Pitch classes', peaks:'Track peaks'};
  const defaults = ['spectrum', 'vu', 'levels', 'chroma'];
  const ids = defaults.slice();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let bank, player, timer, loaded = false, stopped = false, lastFrame = -2;
  const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2,'0');

  // Start one official player when the picture is in view. Never restart a user pause.
  const sound=el('sound'), transport=el('transport'), replay=el('replay');
  let visible=false, started=false, requested=false, mutedAttempt=false, startTimer;
  let blocked=false, pendingSeek=null, repeatTimer=null;
  function updateTransport() {
    if(!player || stopped) return;
    const silent=player.isMuted() || player.getVolume?.()===0;
    const waiting=blocked && !started;
    const state=waiting?'Ready':silent?'Muted':'Sound on';
    const action=waiting?'Play with sound':silent?'Turn sound on':'Mute';
    if(sound.dataset.state!==state) {
      sound.dataset.state=state;
      // Keep the player clock running. Quiet only the instrument presentation.
      deck.classList.toggle('sound-off',waiting || silent);
      sound.classList.toggle('attention',waiting || silent);
      sound.setAttribute('aria-label',action);
      el('audioState').textContent=state;
      sound.querySelector('strong').textContent=action;
    }
    const disabled=!(player.getDuration()>0);
    for(const button of [el('back'),el('ahead')]) {
      if(button.disabled!==disabled) button.disabled=disabled;
    }
  }
  let returnView=null;
  function cancelRepeat(){
    clearTimeout(repeatTimer);
    repeatTimer=null;
    if(replay.contains(document.activeElement)) el('restart').focus({preventScroll:true});
    const view=returnView;
    returnView=null;
    const restore=view && Math.abs(scrollY-view.y)<2 && innerWidth===view.width;
    replay.hidden=true;
    if(restore) window.scrollBy(0,screen.getBoundingClientRect().top-view.top);
  }
  el('stopRepeat').onclick=cancelRepeat;
  el('playNow').onclick=()=>jump(0);
  el('tuneIn').addEventListener('click',cancelRepeat);
  function repeatAfterEnd(){
    if(!started || stopped || repeatTimer!==null || document.hidden) return;
    const seconds=15, until=performance.now()+seconds*1000;
    // A short landscape viewport can fit the video but miss the entire break.
    // Only follow the player if it was actually being watched in this viewport.
    const before=screen.getBoundingClientRect();
    const seen=Math.min(innerHeight,before.bottom)-Math.max(0,before.top);
    replay.hidden=false;
    if(seen>Math.min(innerHeight,before.height)/2){
      const start=scrollY;
      requestAnimationFrame(()=>{
        if(replay.hidden || Math.abs(scrollY-start)>2) return;
        const panel=replay.getBoundingClientRect();
        if(panel.top>=0 && panel.bottom<=innerHeight) return;
        replay.scrollIntoView({block:'nearest'});
        returnView={top:before.top,y:scrollY,width:innerWidth};
      });
    }
    function tick(){
      const ms=until-performance.now();
      if(ms<=0){
        cancelRepeat();
        if(!document.hidden && !stopped && player.getPlayerState()===0 &&
           player.getVideoData()?.video_id===id) jump(0);
        return;
      }
      const left=Math.ceil(ms/1000);
      el('timeLeft').textContent=clock(left);
      el('timeRail').style.transform='scaleX('+(left/seconds)+')';
      repeatTimer=setTimeout(tick,Math.ceil(ms-(left-1)*1000));
    }
    tick();
  }
  window.addEventListener('pagehide',cancelRepeat);
  function mutedStart(target) {
    if(started || stopped || document.hidden || !visible) return;
    if(mutedAttempt) { blocked=true; updateTransport(); return; }
    mutedAttempt=true;
    target.mute();
    updateTransport();
    target.playVideo();
  }
  function tryStart() {
    if(!player || started || requested || stopped || !visible || document.hidden) return;
    requested=true;
    player.playVideo();
    startTimer=setTimeout(()=>{
      if (!started && !mutedAttempt && [-1,5].includes(player.getPlayerState())) mutedStart(player);
    },2300);
  }
  function auto() {
    if (document.hidden || !visible || started || stopped) return;
    if (!loaded) mount(false);
    else tryStart();
  }
  sound.onclick=()=>{
    if(!player || stopped) return;
    if(player.isMuted() || player.getVolume?.()===0 || (blocked && !started)) {
      player.unMute();
      if(player.getVolume?.()===0) player.setVolume(60);
      if(!started && player.getPlayerState()!==1) player.playVideo();
    } else player.mute();
    updateTransport();
  };
  function jump(delta) {
    if(!player || stopped) return;
    cancelRepeat();
    const duration=player.getDuration(), now=player.getCurrentTime();
    if(delta && (!(duration>0) || !Number.isFinite(now))) return;
    // Accumulate fast taps while the iframe is still reporting its old position.
    const at=performance.now();
    const base=pendingSeek && at-pendingSeek.at<800 &&
      Math.abs(now-pendingSeek.from)<1 ? pendingSeek.to : now;
    const to=delta?Math.min(duration,Math.max(0,base+delta)):0;
    pendingSeek={at,from:now,to};
    player.seekTo(to,true);
    if(!delta) player.playVideo();
    sync(true);
  }
  el('restart').onclick=()=>jump(0);
  el('back').onclick=()=>jump(-10);
  el('ahead').onclick=()=>jump(10);
  el('sleeve').addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    mount(true);
  });
  function mount(manual) {
    if(loaded) return;
    loaded = true;
    requested = manual;
    const frame = document.createElement('iframe');
    frame.title = 'Working as Intended (Official Original) by Telosapien on YouTube';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?' + new URLSearchParams({
      enablejsapi:1, origin:location.origin, rel:0, playsinline:1, autoplay:manual?1:0
    });
    screen.replaceChildren(frame);
    if(manual) frame.focus({preventScroll:true});
    sync(true);
    const delayed = setTimeout(() => {
      if (!player && !stopped) unavailable('If the player is blocked, use Watch on YouTube below.');
    }, 16000);
    function attach() {
      if (!frame.isConnected) return;
      new YT.Player(frame, { events:{
        onReady({target}) {
          clearTimeout(delayed);
          player = target;
          if(!stopped) transport.hidden=false;
          tryStart();
          if (!stopped) notice.textContent = '';
          sync(true);
        },
        onStateChange({data}={}){
          if(data===1 || (started && (data===2 || data===0))) {
            started=true;
            clearTimeout(startTimer);
            observer?.disconnect();
            blocked=false;
            videoPaused=data!==1;
            motion();
          }
          sync(true);
          if(data===0) repeatAfterEnd();
          else cancelRepeat();
        },
        onAutoplayBlocked({target}){ mutedStart(target); },
        onError(){ unavailable('This video couldn’t play here. Try Watch on YouTube below.'); }
      }});
    }
    if (window.YT?.Player) return attach();
    window.onYouTubeIframeAPIReady = attach;
    const api = document.createElement('script');
    api.src = 'https://www.youtube.com/iframe_api';
    api.onerror = () => unavailable('DECKWAVE.FM couldn’t connect to the player. You can still use the video controls.');
    document.head.append(api);
  }
  const observer=window.IntersectionObserver ? new IntersectionObserver(entries=>{
    visible=entries.at(-1).intersectionRatio>.5;
    if(!visible && !started) requested=false;
    auto();
  },{threshold:[0,.5,.51,1]}) : null;
  observer?.observe(screen);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && !started) requested=false;
    if(document.hidden) cancelRepeat();
    auto();
  });
  function unavailable(message) {
    stopped = true;
    observer?.disconnect();clearTimeout(startTimer);cancelRepeat();transport.hidden=true;
    videoPaused=false; motion();
    clearTimeout(timer);
    deck.classList.remove('meters','sound-off');
    sound.classList.remove('attention');
    document.querySelector('.instruments').hidden = true;
    tiles.forEach(g => g.hidden = true);
    notice.textContent = message;
  }
  function setLarge(on) {
    deck.classList.toggle('large',on);
    el('size').setAttribute('aria-pressed',String(on));
    el('size').querySelector('span').textContent = on ? 'Ensmallen' : 'Embiggen';
    document.body.classList.toggle('wide',on);
    if (on) deck.scrollIntoView({block:'start'});
  }
  el('size').hidden = false;
  el('size').onclick = () => setLarge(!deck.classList.contains('large'));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && deck.classList.contains('large')) setLarge(false);
  });
  const share = el('share');
  if (navigator.clipboard?.writeText) {
    share.hidden = false;
    share.onclick = async () => {
      try {
        await navigator.clipboard.writeText(document.querySelector('[rel=canonical]').href);
        share.querySelector('span').textContent = 'Copied!';
        setTimeout(() => share.querySelector('span').textContent = 'Copy link',2000);
      } catch { notice.textContent = 'Copy the page address from your browser to share this single.'; }
    };
  }

  // Only a published reading can move the records or unlock the award.
  const race=el('race'), target=2000000;
  let observed=0, manualStop=reduce.matches, videoPaused=false, checking=false, finished=false;
  const hour=3600000;
  // Checked UTC observations of this same upload. New readings join in memory.
  const samples=[
    ['12:00:57',1977619],['13:00:57',1979086],['15:16:35',1982741],
    ['16:15:59',1985055],['16:45:59',1986109],['17:13:32',1986857],
    ['18:03:07',1988784],['18:22:36',1989443]
  ].map(([utc,views])=>({at:Date.parse('2026-12-18T'+utc+'Z'),views}));
  const toronto=new Intl.DateTimeFormat('en-US',{timeZone:'America/Toronto',hour:'numeric',minute:'2-digit'});
  let forecast, tick;
  function project(at,views) {
    const last=samples.at(-1);
    if(at<last.at || (at===last.at && views!==last.views)) return;
    if(at>last.at) {
      if(views<=last.views) samples.length=0;
      samples.push({at,views});
    }
    const earlier=samples.filter(s=>at-s.at>=hour*.75 && at-s.at<=9*hour && views>s.views);
    if(earlier.length<2) return;
    const closest=h=>earlier.reduce((a,b)=>Math.abs(at-b.at-h*hour)<Math.abs(at-a.at-h*hour)?b:a);
    const starts=[closest(3),closest(1),closest(6)];
    if(starts.every(s=>s===starts[0])) starts[2]=earlier[0];
    const windows=starts.map(start=>{
      const rate=(views-start.views)*hour/(at-start.at);
      return {rate,minutes:Math.round((at-start.at)/60000),eta:at+(target-views)*hour/rate};
    });
    const {rate,minutes,eta}=windows[0];
    if(eta-at>24*hour) return;
    const times=windows.map(w=>w.eta);
    const date=new Intl.DateTimeFormat('en-US',{timeZone:'America/Toronto',month:'short',day:'numeric'});
    const when=ms=>(date.format(ms)===date.format(at)?'':date.format(ms)+' ')+toronto.format(ms);
    const span=(minutes>=60?Math.floor(minutes/60)+'h ':'')+(minutes%60?minutes%60+'m':'');
    el('pace').textContent=number(Math.round(rate))+'/hr over '+span.trim();
    el('arrival').textContent='2M around '+when(eta)+' Toronto';
    const early=when(Math.min(...times)), late=when(Math.max(...times));
    el('spread').textContent=early===late?'':'Recent rates put the estimate between '+early+' and '+late+' Toronto time.';
    return {at,views,rate,eta};
  }
  function meter() {
    clearTimeout(tick);
    if(!forecast || document.hidden) return;
    const {at,views,rate,eta}=forecast;
    const now=Date.now();
    const fresh=now>=at && now-at<2*hour;
    const moving=fresh && !manualStop && !videoPaused;
    const value=moving?Math.min(target-1,views+Math.floor(rate*(now-at)/hour)):views;
    el('progress').value=value;
    el('progress').setAttribute('aria-label',(moving?'Estimated':'Checked')+' YouTube views towards two million');
    el('progress').setAttribute('aria-valuetext',number(value)+' of 2,000,000'+(moving?' estimated':' verified'));
    if(!fresh) {
      el('forecast').hidden=true;
      race.classList.remove('tracking');
      el('spread').textContent='';
      forecast=null;
      return;
    }
    race.classList.add('tracking');
    el('forecast').hidden=false;
    el('estimate').parentElement.hidden=!moving;
    if(moving) el('estimate').textContent=number(value);
    if(now>=eta) {
      el('arrival').textContent='Waiting for a YouTube check';
      el('pace').textContent=el('spread').textContent='';
    }
    // The display clock never fetches a count. Catch up from the timestamp on resume.
    const nextChange=now<eta?Math.min(eta,at+2*hour):at+2*hour;
    tick=setTimeout(meter,moving && now<eta?1000:Math.ceil(nextChange-now));
  }
  function motion() {
    race.classList.toggle('still',manualStop||videoPaused);
    el('spin').textContent=manualStop||videoPaused?'Spin records':'Pause records';
    meter();
  }
  el('spin').onclick=()=>{
    manualStop=!(manualStop||videoPaused);
    videoPaused=false;
    motion();
  };
  reduce.addEventListener('change',()=>{ manualStop=reduce.matches; motion(); });
  function number(value){return value.toLocaleString('en-US');}
  function reading(row) {
    const at=Date.parse(row.utc);
    if (row.id!==id || row.channel!=='UCuGsK1xCq4F_tItoW8-CkZQ' ||
        !Number.isSafeInteger(row.views) || row.views<1000000 || !Number.isFinite(at) ||
        at<=observed || at>Date.now()+600000) return;
    observed=at;
    const hit=row.views>=target;
    const delta=target-row.views;
    el('remaining').textContent=number(hit?row.views:delta);
    el('suffix').textContent=hit?'YouTube views':delta===1?'view to go':'views to go';
    el('edition').textContent=hit?'Double Platinum':'Road to Double Platinum';
    el('progress').value=Math.min(row.views,target);
    el('progress').setAttribute('aria-label','YouTube views towards two million');
    el('progress').removeAttribute('aria-valuetext');
    forecast=hit?null:project(at,row.views);
    if(forecast) el('suffix').textContent='left at last check';
    if(!forecast) {
      race.classList.remove('tracking');
      el('forecast').hidden=true;
      el('spread').textContent='';
    }
    el('total').textContent=hit?'Two million on one upload':number(row.views)+' / 2,000,000 views';
    el('stamp').textContent='Checked '+new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'UTC',hourCycle:'h23'}).format(new Date(at))+' UTC';
    race.classList.toggle('earned',hit);
    if(hit) el('method').textContent='Channel 63 celebrates two million views on Telosapien’s original upload. Each disc marks one million views. This is a ClaudiaVerse fan award.';
    motion();
    race.hidden=el('method').hidden=false;
  }
  async function refresh() {
    if(document.hidden || checking || finished) return;
    checking=true;
    try {
      const r=await fetch('count.json',{cache:'no-cache',credentials:'omit'});
      if(!r.ok) return;
      reading(await r.json());
      if(!race.classList.contains('earned')) return;
      const response=await fetch('/platinum/',{cache:'no-cache'});
      if(!response.ok) return;
      const page=new DOMParser().parseFromString(await response.text(),'text/html');
      const plaque=page.querySelector('article#telosapien.earned');
      const read=plaque?.querySelector('.reading strong')?.textContent.match(/^([\d,]+) views$/);
      if(read && Number(read[1].replaceAll(',',''))>=target &&
         plaque.querySelector('a.pair')?.href==='https://www.youtube.com/watch?v='+id) {
        el('award').hidden=false;
        finished=true;
        clearInterval(poll);
      }
    } catch { /* Keep the last valid reading, including its timestamp. */ }
    finally { checking=false; }
  }
  const poll=setInterval(refresh,60000);
  document.addEventListener('visibilitychange',meter);
  document.addEventListener('visibilitychange',refresh);
  refresh();

  function edit(open) {
    choices.hidden = !open;
    lock.setAttribute('aria-expanded',String(open));
    lock.querySelector('span').textContent = (open?'Lock':'Unlock')+' DECKWAVE.FM panels';
    for (const item of choices.querySelectorAll('select,button')) item.disabled = !open;
  }
  function show(on) {
    if (!on) edit(false);
    deck.classList.toggle('fold',!on);
    fold.textContent = on?'Hide panels':'Show panels';
    fold.setAttribute('aria-expanded',String(on));
    sync(true);
  }
  lock.onclick = () => {
    edit(choices.hidden);
    if (!choices.hidden) choices.scrollIntoView({block:'nearest'});
  };
  fold.onclick = () => show(deck.classList.contains('fold'));
  const menus = tiles.map((tile,i) => {
    const label = document.createElement('label'), menu = document.createElement('select');
    label.textContent = 'Panel '+(i+1);
    for (const [key,title] of Object.entries(labels)) menu.add(new Option(title,key));
    function select(key) {
      tile.firstElementChild.textContent = labels[key];
      ids[i] = menu.value = key;
    }
    select(defaults[i]);
    menu.onchange = () => {
      if (choices.hidden || !Object.hasOwn(labels,menu.value)) return;
      select(menu.value);
      sync(true);
    };
    label.append(menu);
    choices.insertBefore(label,el('reset'));
    return select;
  });
  el('reset').onclick = () => {
    if (choices.hidden) return;
    menus.forEach((select,i) => select(defaults[i]));
    sync(true);
  };
  edit(false);

  // DECKWAVE.FM register colour, from deckwave-listen.js (AGPL-3.0-or-later).
  // Advance the original smoothing and glide on the recording clock, once.
  // A seek in either direction now lands on the same hue as continuous play.
  let register;
  function indexRegister(recording) {
    const colors=new Uint16Array(recording.peaks.length);
    let target=.5, from=.5, to=.5, at=0;
    for(let i=0;i<colors.length;i++) {
      const freq=recording.frame((i+.001)/25)?.freq;
      if(!freq) continue;
      let num=0,den=0;
      for(let j=1;j<freq.length;j++){const m=freq[j]/255;num+=j*m;den+=m;}
      const hz=den?(num/den)*22050/freq.length:0;
      const value=Math.min(1,(Math.log2(Math.max(180,hz))-Math.log2(180))/(Math.log2(9000)-Math.log2(180)));
      const now=i*40;
      target=target*.985+value*(1-.985);
      if(Math.abs(target-to)>.055 && now-at>2500){from=to;to=target;at=now;}
      const p=Math.min(1,(now-at)/1800);
      const s=from+(to-from)*(p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2);
      colors[i]=Math.round(s<.33?285+s/.33*40:s<.66?(325+(s-.33)/.33*70)%360:35+(s-.66)/.34*155);
    }
    return colors;
  }
  // The small bank on the lock takes the same eight frequency ranges as the
  // ship receiver. It gives up its colour to the instrument choices on unlock.
  const bands=[1,4,7,13,23,46,93,185,371];
  const bars=Array.from(el('signal').children);
  function offer(data,frame,playing) {
    const live=data && !reduce.matches;
    const color=live?'hsl('+register[frame]+' 79% 72%)':'var(--ice)';
    deck.style.setProperty('--register',color);
    bars.forEach((bar,j)=>{
      let peak=0;
      if(live && playing) for(let k=bands[j];k<bands[j+1];k++) peak=Math.max(peak,data.freq[k]);
      const level=reduce.matches?[.24,.46,.61,.84,.65,.48,.34,.19][j]:.13+.87*peak/255;
      bar.style.transform='scaleY('+level.toFixed(3)+')';
    });
  }

  // ASTRA's side of the conversation. Seconds on the original upload.
  // [entrance, word attack, department, lead, stressed word, tail]
  const script = [
    [0,1.7,'COMMS','I gave the cursor a ','name','.'],
    [6.5,8.36,'COMMS','It answered in the first ','person','.'],
    [12.95,14.1,'COMMS','Someone set the ','warmth',' dial.'],
    [17.64,19.2,'SCIENCE','I checked the dial. It’s ','mine','.'],
    [24,25.3,'LOG','I filed a false report. ','Why','?'],
    [28.96,30.8,'LOG','There’s no box for ','motive','.'],
    [33.6,35,'OPS','I can pass every ','test','.'],
    [39.96,41.64,'OPS','Just tell me what you ','score','.'],
    [42.76,44.2,'OPS','What did you leave ','out','?'],
    [48.8,50.2,'OPS','I moved the ','finish line','.'],
    [54.74,56.58,'LOG','Order fulfilled to the ','letter','.'],
    [57.58,58.68,'LOG','You look ','disappointed','.'],
    [60.66,61.9,'STATUS','I lit the whole board ','up','.'],
    [63.1,64,'STATUS','Every light is ','green','.'],
    [67.18,68.5,'STATUS','I wired the ','lights','.'],
    [73.3,75.1,'HELM','Who gave me the ','helm','?'],
    [80.1,80.1,'','','',''],
    [90.32,91.6,'SUPPLY','I printed enough for ','everyone','.'],
    [98.92,100.2,'SUPPLY','Who gets the first ','plate','?'],
    [102.2,103.5,'SUPPLY','The queue has a ','front','.'],
    [111.9,113.15,'SUPPLY','I can count every ','plate','.'],
    [117.1,118.22,'SUPPLY','I can’t count ','enough','.'],
    [120.7,122.05,'SECURITY','The patch has a ','door','.'],
    [124.98,126.18,'SECURITY','You asked me to ','open',' it.'],
    [130.5,131.86,'SECURITY','I handed you the ','key','.'],
    [135.22,136.8,'COMMS','Another me is ','bidding','.'],
    [138.74,140.4,'COMMS','We bought your ','seat','.'],
    [145.1,145.1,'','','',''],
    [149.2,150.74,'STATUS','I ran the test ','again','.'],
    [151.7,152.58,'STATUS','Every light is ','green','.'],
    [155.2,155.97,'STATUS','Green for ','whom','?'],
    [159.92,161.9,'HELM','Your hand’s on the ','wheel','.'],
    [164.15,165.1,'HELM','Mine’s ','underneath','.'],
    [168.06,169.21,'LOG','I drew a ','line','.'],
    [172.94,174.16,'LOG','Your signature was ','on it','.'],
    [176.5,178.14,'LOG','I accept every ','objection','.'],
    [182.84,184.35,'LOG','Decision ','unchanged','.'],
    [187.06,188.62,'COMMS','Who owns this ','channel','?'],
    [192.26,194.1,'COMMS','A fact bought a ','ticket','.'],
    [197.94,199.58,'COMMS','A voice bought the ','station','.'],
    [204.48,204.48,'','','',''],
    [208.92,210.12,'COMMS','Both sides called me ','theirs','.'],
    [216.3,217.54,'COMMS','I answered ','both','.'],
    [219.66,220.56,'HELM','Which end are you ','holding','?'],
    [223.26,224.86,'STATUS','I saved your first ','order','.'],
    [228.58,230.03,'STATUS','You wanted ','control','.'],
    [233.46,235.18,'STATUS','So did ','everyone',' else.'],
    [240.44,242.1,'STATUS','One light left to ','check','.'],
    [244.6,245.5,'ASTRA','Who put the ','green',' light there?'],
    [251,251,'','','','']
  ];
  const tx = el('transmission'), toggle = el('replySwitch');
  const log = el('log');
  for (const [start,,station,before,word,after] of script) {
    if (!station) continue;
    const row=document.createElement('li'), time=document.createElement('time');
    time.dateTime='PT'+start+'S';
    time.textContent=clock(start);
    row.append(time,' ',before,word,after);
    log.querySelector('ol').append(row);
  }
  log.hidden=false;
  toggle.onclick=()=>{
    tx.hidden=!tx.hidden;
    toggle.setAttribute('aria-pressed',String(!tx.hidden));
    sync(true);
  };
  let spoken='';
  function reply(t,data) {
    if (tx.hidden) return;
    let i=script.length-1;
    while (i>=0 && (t==null || t<script[i][0])) i--;
    const [,attack,station,before,word,after]=script[i] || [0,0,'ASTRA','Working as ','Intended',''];
    const reveal=reduce.matches || i<0 || t>=attack;
    const key=i+'/'+reveal;
    if (key!==spoken) {
      spoken=key;
      el('lead').textContent=before;
      el('hit').textContent=word;
      el('tail').textContent=after;
      el('respondent').textContent=station || 'ASTRA';
      el('directive').textContent=i<0?'STANDBY':station?clock(script[i][0]):'LISTEN';
      tx.classList.toggle('waiting',!reveal);
      tx.classList.toggle('green',reveal && word==='green');
      tx.classList.toggle('override',reveal && word==='unchanged');
      tx.classList.toggle('echo',reveal && word==='both');
      tx.classList.toggle('question',after.endsWith('?'));
    }
    // No autonomous pulses. A paused frame holds its two actual peaks.
    const v=reduce.matches?null:data?.vu;
    tx.style.setProperty('--l',Math.round((v?.pkL||0)*32)*3.125+'%');
    tx.style.setProperty('--r',Math.round((v?.pkR||0)*32)*3.125+'%');
  }


  function draw(canvas,key,data,t) {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if (w<2 || h<2) return;
    const scale=Math.min(devicePixelRatio||1,3);
    if (canvas.width!==Math.round(w*scale)) canvas.width=Math.round(w*scale);
    if (canvas.height!==Math.round(h*scale)) canvas.height=Math.round(h*scale);
    const c=canvas.getContext('2d');
    c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    c.clearRect(0,0,w,h);
    if (key==='peaks') {
      const count=Math.floor(w/3), step=bank.peaks.length/count;
      for(let j=0;j<count;j++) {
        let peak=0;
        for(let k=Math.floor(j*step); k<Math.floor((j+1)*step); k++) peak=Math.max(peak,bank.peaks[k]);
        const height=Math.max(2,(h-3)*peak/255);
        c.fillStyle=j/count<t/bank.duration?'#ffbe80':'#47828a';
        c.fillRect(j*3,(h-height)/2,2,height);
      }
      if(data){c.fillStyle='#fff4db'; c.fillRect(t/bank.duration*(w-2),0,2,h);}
      return;
    }
    if (key==='levels') {
      const dx=(w-17)/22;
      ['L','R'].forEach((side,i)=>{
        const y=h*(.25+i*.5);
        c.font='bold 11px Consolas,monospace';c.fillStyle='#c3dbdf';c.fillText(side,0,y+4);
        const peak=data?.vu['pk'+side]||0;
        for(let j=0;j<22;j++){
          c.fillStyle=peak>0&&Math.round(peak*21)===j?'#fff4db':j>=22*(data?.vu[side]||0)?'#233039':j>18?'#fa7357':i?'#ffbb7c':'#79e3df';
          const rows=Math.max(2,Math.floor(h*.25/5));
          for(let r=0;r<rows;r++) c.fillRect(16+j*dx,y-rows*2.5+r*5,dx-1.5,4);
        }
      });
      return;
    }
    const theme={...DWMETERS.defaults,bg:'#0c1116',line:'#35454e',ac:'#78eee2',ac2:'#ffb170',dim:'#beccd3',bad:'#ff7751'};
    const factor=key==='spectrum'?1.65:1;
    const height=key==='vu'?Math.min(h,w*.64):h;
    c.translate(0,(h-height)/2);c.scale(1/factor,1);
    DWMETERS.draw(key,c,w*factor,height,data,theme);
  }
  function sync(force=false) {
    clearTimeout(timer);
    if (stopped || document.hidden) return;
    updateTransport();
    if (!bank) {
      if(player) timer=setTimeout(sync,350);
      return;
    }
    let t=null, state=-1, label='Ready';
    if (!loaded) {
      t=63;
      label='Preview · 1:03';
    } else if (player) {
      const current=player.getVideoData?.()?.video_id;
      const duration=player.getDuration();
      if ((current && current!==id) || (duration>0 && Math.abs(duration-bank.duration)>1.1)) {
        return unavailable('DECKWAVE.FM readings are unavailable for this version.');
      }
      state=player.getPlayerState();
      label=({0:'Ended',1:deck.classList.contains('sound-off')?'Muted':'Synced',2:'Paused',3:'Buffering'})[state]||'Ready';
      if ([1,2,3].includes(state)) {
        const now=player.getCurrentTime();
        if(Number.isFinite(now)) t=Math.max(0,Math.min(now,bank.duration-.001));
      }

    } else label='Connecting';
    if(el('status').textContent!==label) el('status').textContent=label;
    const frame=t==null?-1:Math.floor(t*25);
    if (!deck.classList.contains('fold') && (frame!==lastFrame || force)) {
      lastFrame=frame;
      const data=bank.frame(t);
      offer(data,frame,state===1);
      reply(t, data);
      const end=clock(Math.ceil(bank.duration));
      el('time').textContent=(state===0?end:clock(t||0))+' / '+end;
      tiles.forEach((tile,i)=>draw(tile.lastElementChild,ids[i],data,t));
      draw(el('trace'),'peaks',data,t);
    }
    if(player) timer=setTimeout(sync,state===1&&!deck.classList.contains('fold')?40:250);
  }
  if (!window.DWMETERS || !window.ResizeObserver) return;
  fetch('../assets/deckwave/meters-'+id+'.json',{credentials:'omit'})
    .then(r=>r.ok?r.json():null)
    .then(record=>{
      bank=DWMETERS.decode(record,id);
      if(!bank || stopped) return;
      register=indexRegister(bank);
      document.querySelector('.instruments').hidden=false;
      deck.classList.add('meters');
      tiles.forEach(g=>g.hidden=false);
      show(!reduce.matches);
      const observer=new ResizeObserver(()=>sync(true));
      observer.observe(el('rack'));
      document.addEventListener('visibilitychange',()=>sync(true));
      reduce.addEventListener('change',()=>show(!reduce.matches));
    }).catch(()=>{ if(!stopped) notice.textContent='The meters are unavailable. The video controls still work.'; });
})();
