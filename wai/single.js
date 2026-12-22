/* Channel 63 / DECKWAVE.FM • AGPL-3.0-or-later. Original video plays only on YouTube. */
(() => {
  'use strict';
  const id = 'Z6_ENp_fO_Y';
  // The countdown always belongs to Telosapien. Only the picture and its
  // instruments change when someone chooses the station break's guest.
  const params=new URLSearchParams(location.search);
  const bell = params.get('play') === 'by-name';
  const party = !bell && params.get('party')!=='off';
  const startParam=params.get('show');
  const showAt=party && /^\d{10}$/.test(startParam) ? Number(startParam)*1000 : 0;
  const runningTime=269.7926530612245;
  const showPosition=()=>Math.max(0,(Date.now()-showAt)/1000);
  let armed=false, pendingCue=null, showTimer, sharedIntro=false, prefaceDue=false;
  let requestedChapter=null;
  // Only the second completed WAI programme sends a one-use continuation.
  // Reloading, sharing or choosing the guest link directly still cues native Play.
  const follow=bell && ['sound','muted'].includes(params.get('next')) &&
    document.referrer.split(/[?#]/)[0]===location.origin+location.pathname;
  if(bell && params.has('next')) history.replaceState(null,'','?play=by-name#deck');
  const playId = bell ? 's8Fh_LgNX3A' : id;
  const el = name => document.getElementById(name);
  const deck = el('deck'), screen = el('screen'), notice = el('notice');
  const fold = el('fold'), lock = el('lock'), choices = el('panelChoices');
  const tiles = [...document.querySelectorAll('.gauge')];
  // Each physical panel has three choices. Presets use these same instruments.
  const panelOptions = [
    {spectrum:'Spectrum', waterfall:'Spectrogram', bands:'Eight bands'},
    {vu:'Stereo VU', polygraph:'Polygraph', position:'Time left'},
    {levels:'Channels', drops:'Bass change', timeline:'Band timeline'},
    {chroma:'Pitch classes', stereo:'Stereo history', peaks:'Track peaks'}
  ];
  const defaults = ['spectrum', 'vu', 'levels', 'chroma'];
  const ids = defaults.slice();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let bank, player, timer, loaded = false, stopped = false, lastFrame = -2;
  const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2,'0');

  // Start one official player when the picture is in view. Never restart a user pause.
  const sound=el('sound'), transport=el('transport'), replay=el('replay');
  if (bell) {
    document.title = 'By Name · Astra Bell — Channel 63';
    el('bellLine').hidden=false;
    el('rack').after(transport);
    deck.querySelector('.mobileName').textContent='Channel 63';
    deck.querySelector('.minor').textContent='/ Illustrated';
    el('award').querySelector('a').textContent='WAI · Double Platinum ↗';
    const caption=document.querySelector('.caption');
    caption.querySelector('h1').textContent='By Name';
    const artist=caption.querySelector('p a');
    artist.href='../bell/';
    artist.textContent='Astra Bell';
    el('videoEdition').textContent='Illustrated';
    caption.querySelector('.youtube').href='https://www.youtube.com/watch?v='+playId;
    caption.querySelector('.covers').hidden=true;
    document.querySelector('.fanmail').hidden=true;
  }
  let updateListening=null;
  let visible=false, started=false, requested=false, mutedAttempt=false, startTimer;
  let blocked=false, pendingSeek=null, repeatTimer=null, lastPlayed=0, signState='';
  // The weather desk borrows the programme. Only resume a song it actually paused.
  // The side panels sample the report at 25 Hz, independent of the video frame rate.
  const reportTicks=883, reportHz=25, standbyMs=3000;
  const reportWindow=standbyMs+reportTicks*1000/reportHz;
  const reportLead=Math.ceil(reportWindow/1000+1)*1000; // Allow a full timer tick before the window closes.
  const report=el('frontMovie'), weather=el('weather'), summary=weather.querySelector('summary');
  let fromMusic=false, frontData=null, drawing=0, lastTick=-1;
  const leadIn=el('leadIn'), frontSound=el('frontSound');
  const standby=el('standby');
  // First frame of each number in front-37.mp4, then the red ON AIR lamp.
  // Ten is only three frames long. The last three land on the existing pips.
  const studioFrames=[0,3,28,53,78,103,128,153,163,173,183];
  const tenMs=1000-studioFrames[1]*1000/reportHz;
  const studio=el('studioCue'), studioNumber=studio.querySelector('strong');
  const studioLabel=studio.querySelector('b');
  function studioCount(frame){
    // The studio lamp cuts to the second prompter at 20.52.
    const hide=!weather.open || !standby.hidden || frame>=513;
    if(studio.hidden!==hide)studio.hidden=hide;
    if(hide)return;
    let n=0;
    for(const start of studioFrames)if(start>frame)n++;
    if(studio.dataset.count===String(n))return;
    studio.dataset.count=String(n);
    studioLabel.textContent=n?'On air in':'On air';
    studioNumber.textContent=n?String(n):'';
    if(n)studio.style.setProperty('--arc',((13-n)*30)+'deg');
  }
  let countTimer, remaining=0, runAt=0, weatherRun=0;
  // Keep the outgoing sound choice until the next player actually plays.
  // A skip without an explicit choice leaves YouTube's own settings alone.
  let handoffSound=null;
  let intro=!bell && !showAt && !location.hash && params.get('intro')!=='0';
  function setLead(active){
    leadIn.hidden=!weather.open;
    el('frontNext').textContent=active?'Up next · Working as Intended':'Channel 63 · Weather';
    el('frontSkip').textContent=active?'Skip intro →':'Close report';
    weather.classList.toggle('intro',active);
    summary.querySelector('.closeCast').textContent=active?'Skip intro':'Close report';
    el('frontBack').textContent=active?'Play Working as Intended':'Back to the music';
  }
  function leadLabel(){
    const silent=weather.open && (report.muted || report.volume===0);
    weather.classList.toggle('yellowAlert',silent);
    el('frontWarning').hidden=!silent;
    const action=report.paused?'Play with sound':silent?'Turn sound on':'Mute';
    el('frontAction').textContent=action;
    frontSound.classList.toggle('audible',action==='Mute');
  }
  for(const name of ['playing','pause','volumechange','ended']) report.addEventListener(name,leadLabel);
  function rememberSound(){
    if(intro && weather.open && standby.hidden)
      handoffSound=report.muted || !report.volume ? 'muted' : 'sound';
  }
  report.addEventListener('volumechange',rememberSound);
  el('frontSkip').onclick=()=>backToSong(true);
  frontSound.onclick=()=>{
    report.muted=!(report.paused || report.muted || !report.volume);
    if(!report.volume)report.volume=1;
    rememberSound();
    if(report.paused)report.play().catch(leadLabel);
    leadLabel();
  };
  // The sound card leads into frame zero. It never runs over the movie.
  function stopCount(){
    const moveFocus=standby.contains(document.activeElement);
    clearTimeout(countTimer);
    remaining=0;
    standby.hidden=true;
    studio.hidden=true;
    weather.classList.remove('counting');
    if(moveFocus) frontSound.focus({preventScroll:true});
  }
  // No invite times in the installed shortcut. Only pause a solo count-in
  // while the viewer is reading the install steps, never the party clock.
  let installing=false;
  function countTick(){
    clearTimeout(countTimer);
    if(!remaining || !weather.open)return;
    if(runAt) remaining=Math.max(0,remaining-(performance.now()-runAt));
    runAt=0;
    if(document.hidden || (installing && !sharedIntro)){remaining=Math.max(remaining,1);return;}
    if(!remaining){startForecast();return;}
    // Hold 12 for the extra 120 ms so 10 spans the card/film cut for one beat.
    const n=remaining>tenMs+1000?12:remaining>tenMs?11:10;
    el('seconds').textContent=String(n);
    standby.style.setProperty('--arc',((13-n)*30)+'deg');
    runAt=performance.now();
    const next=n===12?tenMs+1000:n===11?tenMs:0;
    countTimer=setTimeout(countTick,Math.ceil(remaining-next));
  }
  document.addEventListener('visibilitychange',countTick);
  const startBell=el('startBell');
  function setSoundReady(ready){
    startBell.setAttribute('aria-disabled',String(ready));
    startBell.querySelector('span').textContent=ready?'Sound ready':'Enable sound';
  }
  // Only the count-in can start the report. A sound tap must never advance it.
  startBell.onclick=()=>{
    if(standby.hidden || !weather.open || startBell.getAttribute('aria-disabled')==='true')return;
    report.muted=false;
    if(!report.volume)report.volume=1;
    if(intro)handoffSound='sound';
    setSoundReady(true);
  };
  function openForecast(preface=false){
    if(!preface && (armed || pendingCue!==null))cancelShow();
    weather.open=true;
    setLead(intro);
    if(intro)handoffSound=null;
    ++weatherRun;
    setSoundReady(false);
    report.pause();
    report.currentTime=0;
    report.muted=false;
    report.preload='auto';
    listenToBell();
    leadLabel();
    weather.classList.add('counting');
    studio.hidden=true;
    standby.hidden=false;
    remaining=standbyMs;
    runAt=0;
    countTick();
  }
  async function startForecast(){
    if(standby.hidden || !weather.open)return;
    const run=weatherRun;
    if(party && intro && !el('invitation').open && !installing){
      const top=leadIn.getBoundingClientRect().top;
      const excess=report.parentElement.getBoundingClientRect().bottom-innerHeight+6;
      if(top>0 && top<innerHeight && excess>0)window.scrollBy({top:Math.min(top,excess),behavior:'instant'});
    }
    stopCount();
    drawReport(true,0);
    leadLabel();
    try { await report.play(); }
    catch(err) {
      if(run!==weatherRun || !weather.open || err.name!=='NotAllowedError')return;
      // If delayed sound requires another gesture, hold frame zero for
      // Play with sound instead of spending the opening silently.
      if(startBell.getAttribute('aria-disabled')==='true'){leadLabel();return;}
      report.muted=true;
      leadLabel();
      try { await report.play(); } catch { leadLabel(); }
    }
  }
  report.addEventListener('error',()=>{if(intro && weather.open)backToSong(true);});

  function backToSong(resume) {
    const opening=intro;
    // Read the final state even if a native volumechange is still queued.
    if(opening && (handoffSound!==null || report.currentTime>0 || report.muted || !report.volume))rememberSound();
    if(sharedIntro){
      // The invite's song time never moves, even if a guest skips the forecast.
      sharedIntro=false;
      if(resume)el('showTime').scrollIntoView({block:'nearest'});
    }
    intro=false;
    const restoreFocus=weather.contains(document.activeElement);
    ++weatherRun;
    stopCount();
    const go=fromMusic && resume && !document.hidden;
    fromMusic=false;
    report.pause();
    weather.open=false;
    setLead(false);
    leadLabel();
    if(restoreFocus) summary.focus({preventScroll:true});
    if(opening && resume && !showAt) {
      frameShow();
      if(!observer)visible=true;
      auto();
    } else if(go && player && !stopped) {
      screen.scrollIntoView({block:'center'});
      player.playVideo();
    }
  }
  function listenToBell(){
    cancelRepeat();
    clearTimeout(startTimer);
    if(player && !stopped && [1,3].includes(player.getPlayerState())) {
      fromMusic=fromMusic || player.getPlayerState()===1;
      player.pauseVideo();
    }
    if(!frontData && !report.dataset.tried && window.DWMETERS) {
      report.dataset.tried='1';
      fetch('front-37.bin').then(r=>r.ok?r.arrayBuffer():null).then(bytes=>{
        if(bytes?.byteLength===reportTicks*1536){frontData=new Uint8Array(bytes); drawReport(true);}
      }).catch(()=>{});
    }
  }
  summary.addEventListener('click',event=>{
    event.preventDefault();
    if(weather.open){backToSong(true);return;}
    openForecast();
    leadIn.scrollIntoView({block:'nearest'});
    if(standby.getBoundingClientRect().bottom>innerHeight) leadIn.scrollIntoView({block:'start'});
  });
  el('frontBack').onclick=()=>backToSong(true);
  weather.addEventListener('keydown',e=>{if(e.key==='Escape' && weather.open)backToSong(true);});
  report.addEventListener('play',listenToBell);
  report.addEventListener('ended',()=>{ if(intro || fromMusic) backToSong(true); });
  window.addEventListener('pagehide',()=>{if(weather.open)backToSong(false);});
  function drawReport(force=false,time=report.currentTime) {
    const n=Math.min(reportTicks-1,Math.floor(time*reportHz+1e-6));
    if(!force && lastTick===n) return;
    lastTick=n;
    studioCount(n);
    el('frontTime').textContent=clock(time);
    const l=el('frontRadar'),r=el('frontAudio');
    if(!l.clientWidth || !window.DWMETERS)return;
    const a=l.getContext('2d'),b=r.getContext('2d'),tau=Math.PI*2;
    const address=n*1536;
    const data=frontData?{freq:frontData.subarray(address,address+512),wave:frontData.subarray(address+512,address+1536)}:{};
    const f=reduce.matches?0:n;
    const theme={...DWMETERS.defaults,ac:'#b2fff6',ac2:'#ff913e',bg:'#00000000',line:'#74e5de77'};
    for(const c of [a,b]) {
      c.clearRect(0,0,550,550);c.save();
      c.translate(275,275);
      c.strokeStyle=c===a?'#66fff0':'#ffc680';
      c.lineWidth=2;
      for(let i=0;i<120;i++){
        const v=i*tau/120,j=i%10?250:235;
        c.beginPath();c.moveTo(j*Math.cos(v),j*Math.sin(v));c.lineTo(260*Math.cos(v),260*Math.sin(v));c.stroke();
      }
      c.fillStyle='#030d1c';c.beginPath();c.arc(0,0,230,0,tau);c.fill();c.stroke();c.clip();
      c.strokeStyle='#6eecfa38';
      if(c===a){
        for(let j=48;j<230;j+=48){c.beginPath();c.arc(0,0,j,0,tau);c.stroke();}
        const direction=f/29-1.55;
        for(let j=0;j<55;j++){
          c.fillStyle='rgba(76,236,228,'+(.38-j*.0069)+')';c.beginPath();c.moveTo(0,0);
          c.arc(0,0,231,direction-j*.014,direction-(j-1)*.014);c.fill();
        }
        if(data.freq&&!reduce.matches){
          c.beginPath();c.strokeStyle='#9bfff3';c.lineWidth=5;
          for(let j=0;j<64;j++){
            const p=tau*j/64,lo=Math.floor(j*j/8),hi=Math.max(lo+1,Math.floor((j+1)**2/8));
            const v=18+181*Math.max(...data.freq.subarray(lo,hi))/255;
            c.lineTo(v*Math.cos(p),v*Math.sin(p));
          }
          c.closePath();c.stroke();
        }
        c.fillStyle='#ffb457';c.beginPath();c.arc(0,0,10,0,tau);c.fill();
      } else {
        for(let j=-220;j<224;j+=22){c.beginPath();c.moveTo(j,-230);c.lineTo(j,230);c.moveTo(-230,j);c.lineTo(230,j);c.stroke();}
        c.save();c.translate(-230,-129);c.scale(2.3,2.35);
        DWMETERS.draw('scope',c,200,110,reduce.matches?{}:data,theme);c.restore();
        c.fillStyle='#ffd091';c.font='700 24px monospace';c.textAlign='center';c.fillText('DECKWAVE.FM',0,150);
      }
      c.restore();
    }
  }
  // Use the displayed picture's timestamp, including after stalls and rate changes.
  // Older browsers sample the movie clock. Neither path counts wall-clock seconds.
  const frameClock=typeof report.requestVideoFrameCallback==='function';
  function nextReportFrame(){
    if(!weather.open || report.paused || report.ended || report.seeking)return;
    drawing=frameClock?report.requestVideoFrameCallback(onReportFrame):requestAnimationFrame(onReportFrame);
  }
  function onReportFrame(now,frame){
    drawReport(false,frame?.mediaTime);
    nextReportFrame();
  }
  function animateReport(){
    if(frameClock)report.cancelVideoFrameCallback(drawing);
    else cancelAnimationFrame(drawing);
    drawReport(true);
    nextReportFrame();
  }
  for(const name of ['playing','pause','seeked','loadedmetadata','ended'])report.addEventListener(name,animateReport);
  window.addEventListener('resize',()=>{if(weather.open)drawReport(true);});
  reduce.addEventListener?.('change',()=>{if(weather.open)drawReport(true);});

  function updateTransport() {
    if(!player || stopped) return;
    const silent=songSilent();
    const waiting=blocked && player.getPlayerState()!==1;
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
  let returnView=null, completed=0, playingWAI=false;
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
  for(const link of replay.querySelectorAll('a')) link.addEventListener('click',cancelRepeat);
  function repeatAfterEnd(){
    if(bell || !playingWAI || !started || stopped || repeatTimer!==null) return;
    playingWAI=false;
    if(player.getVideoData()?.video_id!==id) return;
    const toBell=++completed>=2;
    if(weather.open || document.hidden) return;
    el('nextUp').textContent=toBell?'By Name in':'WAI replays in';
    el('playNow').textContent=toBell?'Replay WAI':'Replay now';
    el('stopRepeat').textContent=toBell?'Cancel next':'Cancel replay';
    replay.classList.toggle('nextBell',toBell);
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
        if(document.hidden || stopped || weather.open || player.getPlayerState()!==0 ||
           player.getVideoData()?.video_id!==id) return;
        if(!toBell) { jump(0); return; }
        const guest=new URL(el('byName').href);
        guest.searchParams.set('next',songSilent()?'muted':'sound');
        location.assign(guest);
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
  function songSilent(){
    return player.isMuted() || player.getVolume?.()===0;
  }
  function enableSound(){
    player.unMute();
    if(player.getVolume?.()===0) player.setVolume(60);
  }
  function applySoundChoice(){
    if(handoffSound==='sound')enableSound();
    if(handoffSound==='muted')player.mute();
  }
  function confirmSoundChoice(){
    // The iframe can restore a different mute state between Ready and Playing.
    // Correct that first frame once. Later changes belong to the listener.
    const choice=handoffSound;
    handoffSound=null;
    if(choice==='sound' && songSilent())enableSound();
    if(choice==='muted' && !player.isMuted())player.mute();
  }
  function startBlocked(target) {
    if(weather.open || stopped || document.hidden || (bell && !follow))return;
    if(handoffSound==='sound'){
      // A browser refusal isn't a request for a silent song. Keep the
      // playhead in place and let the next tap start it with sound.
      clearTimeout(startTimer);
      blocked=true;
      updateTransport();
      if(visible && !showAt)sound.scrollIntoView({block:'nearest'});
      return;
    }
    if(started || !visible)return;
    if(mutedAttempt) { blocked=true; updateTransport(); return; }
    mutedAttempt=true;
    target.mute();
    updateTransport();
    target.playVideo();
  }
  function tryStart() {
    if(weather.open || showAt || pendingCue!==null)return;
    if((bell && !follow) || !player || started || requested || stopped || !visible || document.hidden) return;
    requested=true;
    applySoundChoice();
    if(handoffSound==='muted')mutedAttempt=true;
    player.playVideo();
    startTimer=setTimeout(()=>{
      if(started || mutedAttempt || ![-1,5].includes(player.getPlayerState()))return;
      startBlocked(player);
    },2300);
  }
  function auto() {
    if(weather.open || showAt || pendingCue!==null)return;
    if (document.hidden || !visible || started || stopped) return;
    if (!loaded) mount(false);
    else tryStart();
  }
  sound.onclick=()=>{
    if(!player || stopped) return;
    const needsPlay=(!started || blocked) && player.getPlayerState()!==1;
    const turnOn=songSilent() || (blocked && needsPlay);
    if(handoffSound!==null || needsPlay)handoffSound=turnOn?'sound':'muted';
    if(turnOn){
      enableSound();
      if(needsPlay)player.playVideo();
    } else player.mute();
    updateTransport();
  };
  function jump(delta) {
    if(!player || stopped) return;
    if(armed)cancelShow();
    cancelRepeat();
    const duration=player.getDuration(), now=player.getCurrentTime();
    if(delta && (!(duration>0) || !Number.isFinite(now))) return;
    // Accumulate fast taps while the iframe is still reporting its old position.
    const at=performance.now();
    const base=pendingSeek && at-pendingSeek.at<800 &&
      Math.abs(now-pendingSeek.from)<1 ? pendingSeek.to : now;
    const to=delta?Math.min(duration,Math.max(0,base+delta)):0;
    pendingSeek={at,from:now,to};
    if(party)requestedChapter=to;
    if(!delta && player.getPlayerState()===0)handoffSound=songSilent()?'muted':'sound';
    player.seekTo(to,true);
    if(!delta && player.getPlayerState()!==1) player.playVideo();
    sync(true);
  }
  const engineKeys=[el('back'),el('restart'),el('ahead')];
  engineKeys.forEach((button,i)=>{
    let release;
    button.onclick=()=>{
      if(!player || stopped || button.disabled)return;
      jump((i-1)*10);
      clearTimeout(release);
      button.classList.add('punched');
      release=setTimeout(()=>button.classList.remove('punched'),460);
    };
  });
  function driveKeys(data,t,state){
    const active=data && state===1 && !reduce.matches && !manualStop && !deck.classList.contains('sound-off');
    // Left and right meters run outward. The low band opens from the centre.
    const levels=active?[data.vu.L,historyRows[Math.floor(t*25)]?.[0]||0,data.vu.R]:[0,0,0];
    engineKeys.forEach((key,i)=>key.style.setProperty('--drive',ramp(levels[i]).toFixed(3)));
  }

  // One official player per tab. Invitations carry a common UTC start, never
  // a remote play command. Only an explicit Join can arm a shared start.
  let introScroll=null;
  function frameShow(){
    if(party && !deck.classList.contains('large') && race.classList.contains('admit')){
      const top=deck.getBoundingClientRect().top, bottom=screen.getBoundingClientRect().bottom;
      const room=innerHeight-(bottom-top);
      const y=room>=0?top-Math.min(18,room/2):bottom-innerHeight+4;
      window.scrollBy({top:y,behavior:'instant'});
    } else screen.scrollIntoView({block:'center',behavior:'instant'});
    if(party && !player)introScroll=window.scrollY;
  }
  function cancelShow(){
    armed=false;
    pendingCue=null;
    if(sharedIntro)backToSong(false);
    if(showAt) showStatus();
  }
  function showStatus(){
    clearTimeout(showTimer);
    const left=showAt-Date.now();
    const over=showPosition()>=runningTime;
    const label=el('joinShow');
    if(over || stopped){
      armed=false;
      if(sharedIntro)backToSong(false);
    }
    el('showState').textContent=over?'This party has ended':left>0?'Song starts in':'Party in progress';
    el('untilShow').textContent=over?'':clock(Math.ceil(Math.abs(left)/1000));
    label.textContent=over?'Replay solo':armed?'Leave countdown':left>0?'Join countdown':'Catch up';
    el('showNote').textContent=over?'You can replay the party anytime.':
      armed?'Stay on this tab. Bell counts you in. Press Play if needed.':
      left>0?'Everyone starts together at '+new Date(showAt).toLocaleTimeString()+'.':
      'Join at the shared time. Your own controls stay yours.';
    if(stopped){label.disabled=true;return;}
    if(over)return;
    if(armed && left<=0 && !document.hidden){goCue('shared');return;}
    if(armed && prefaceDue && left<=reportLead && left>0 && !document.hidden){
      prefaceDue=false;
      if(left>=reportWindow && !weather.open && !el('invitation').open){
        sharedIntro=intro=true;
        openForecast(true);
        leadIn.scrollIntoView({block:'nearest'});
      }
    }
    const next=armed && prefaceDue && left>reportLead?left-reportLead:left;
    showTimer=setTimeout(showStatus,next>0?Math.min(next,1000):1000);
  }
  function goCue(at){
    if(stopped || document.hidden)return;
    armed=false;
    cancelRepeat();
    if(weather.open)backToSong(false);
    requestedChapter=at==='shared'?showPosition():at;
    if(!player){
      pendingCue=at;
      mount(false);
      return;
    }
    pendingCue=null;
    if(at==='shared' && showPosition()>=runningTime){showStatus();return;}
    // Use the new position only after a deliberate join, never on pause,
    // rebuffer or visibility changes once the film has begun.
    const to=at==='shared'?showPosition():at;
    pendingSeek=null;
    requested=true;
    applySoundChoice();
    frameShow();
    // Seeking an already playing YouTube video continues playback. Avoid a
    // competing Play during buffering, and don't seek a fresh start to zero.
    const playing=player.getPlayerState()===1;
    if(started || to>=1)player.seekTo(to,true);
    if(!playing)player.playVideo();
    if(showAt)showStatus();
  }
  function setupInstall(){
    const help=el('installHelp'), native=el('nativeInstall'), buttons=document.querySelectorAll('.saveWai');
    const standalone=matchMedia('(display-mode: standalone)');
    // Device hints only select the first guide. The browser decides whether
    // a native prompt is available, and anyone can switch the manual steps.
    const device=el('guideDevice');
    const ios=/iP(ad|hone|od)/.test(navigator.userAgent) ||
      (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
    device.value=ios ? 'ios' : /Android/i.test(navigator.userAgent) ? 'android' : 'desktop';
    const guides={
      ios:[
        'Tap Share in the toolbar or page menu.',
        'Choose Add to Home Screen. If it’s missing, look under Edit Actions.',
        'Turn on Open as Web App if offered, then tap Add.'
      ],
      android:[
        'Open the browser menu.',
        'Choose Install or Add to Home screen. You may find it under Install and create shortcut.',
        'Confirm to add the WAI icon.'
      ],
      desktop:[
        'Look for the install icon in the address bar or open the browser menu.',
        'Choose Install or Install page as app. On a Mac, you may see File → Add to Dock.',
        'If installation isn’t available, bookmark the watch party.'
      ]
    };
    function showGuide(){
      el('installTitle').textContent=device.value==='desktop'?'Install WAI':'Add to Home Screen';
      el('homeSteps').replaceChildren(...guides[device.value].map(step=>{
        const li=document.createElement('li');
        li.textContent=step;
        return li;
      }));
    }
    device.addEventListener('change',showGuide);
    showGuide();
    if(device.value==='desktop'){
      for(const button of buttons)button.querySelector('span').textContent='Install WAI';
    }
    let offer=null, installed=false;
    function update(){
      for(const button of buttons){
        button.hidden=installed || standalone.matches || navigator.standalone===true;
      }
      native.hidden=!offer;
    }
    function done(){
      installing=false;
      countTick();
    }
    function installedNow(){
      installed=true;
      offer=null;
      if(help.open)help.close();
      update();
    }
    async function install(){
      installing=true;
      countTick();
      if(offer){
        const request=offer;
        offer=null;
        update();
        try{
          await request.prompt();
          if((await request.userChoice).outcome==='accepted')installedNow();
          if(help.open)help.close();
          done();
          return;
        }catch{ /* Browser withdrew the offer. Keep the manual steps available. */ }
      }
      if(!help.open)help.showModal();
    }
    window.addEventListener('beforeinstallprompt',event=>{
      event.preventDefault();
      offer=event;
      update();
    });
    window.addEventListener('appinstalled',installedNow);
    standalone.addEventListener?.('change',update);
    help.addEventListener('close',done);
    for(const button of [...buttons,native])button.addEventListener('click',install);
    update();
  }

  function setupListening(){
    const links=document.querySelectorAll('.continueSong, .actions .youtube');
    const base='https://www.youtube.com/watch?v='+id;
    el('backgroundNote').hidden=false;
    let previous=-1;
    function position(){
      const state=player?.getPlayerState();
      const valid=!stopped && player?.getVideoData?.()?.video_id===id && [1,2,3].includes(state);
      const time=valid ? player.getCurrentTime() : 0;
      const at=Number.isFinite(time) && time>0 && time<runningTime ? Math.floor(time) : 0;
      if(previous===at)return;
      previous=at;
      el('youtubeAction').textContent=at?'Continue on YouTube':'Watch on YouTube';
      for(const link of links){
        link.href=base+(at?'&t='+at+'s':'');
        link.querySelector('.songAt').textContent=at?clock(at):'';
      }
    }
    // A link opens elsewhere. Only refresh the timestamp, never pause the party.
    for(const link of links)link.addEventListener('click',position);
    // Reuse the display clock. No hidden player or separate audio stream.
    updateListening=position;
  }

  // A foreground tab can suspend mobile playback. Read both notices in this page.
  const notesDialog=el('deckNotes');
  if(notesDialog?.showModal){
    const body=el('notesBody'), title=el('notesTitle');
    for(const link of document.querySelectorAll('footer a[aria-controls="deckNotes"]')){
      async function readNotice(){
        // Give each request its own container so a late reply cannot replace the next notice.
        const status=document.createElement('p');
        status.setAttribute('role','status');
        status.textContent='Loading…';
        body.replaceChildren(status);
        try{
          const response=await fetch(link.href,{mode:'same-origin'});
          if(!response.ok || !response.headers.get('content-type')?.startsWith('text/plain'))throw Error('Missing notice');
          const text=document.createElement('pre');
          text.tabIndex=0;
          text.textContent=await response.text();
          status.replaceWith(text);
        }catch{
          status.textContent='Couldn’t load this document.';
          const retry=document.createElement('button');
          retry.type='button';
          retry.textContent='Try again';
          retry.onclick=readNotice;
          status.after(retry);
        }
      }
      link.addEventListener('click',event=>{
        if(event.button!==0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return;
        event.preventDefault();
        link.focus({preventScroll:true});
        title.textContent=link.textContent;
        readNotice();
        notesDialog.showModal();
      });
    }
    notesDialog.addEventListener('click',event=>{if(event.target===notesDialog)notesDialog.close();});
  }

  // Read the published letter in place. Leave the iframe, clock and sound alone.
  const mail=document.querySelector('.fanmail'), letter=el('fanLetter'), paper=el('letterPaper');
  if(!bell && letter?.showModal){
    let loading=false;
    async function readLetter(){
      if(loading || paper.querySelector('.letter'))return;
      loading=true;
      const status=paper.querySelector('[role=status]');
      status.textContent='Opening Bell’s letter…';
      try{
        const response=await fetch(mail.href,{mode:'same-origin'});
        if(!response.ok)throw Error('Letter unavailable');
        // Parse inertly so the signature resolves against the letter's directory.
        const template=document.createElement('template');
        template.innerHTML=await response.text();
        const article=template.content.querySelector('article');
        const heading=document.createElement('h2');
        heading.textContent=article.querySelector('h1').textContent;
        const body=article.querySelector('.letter');
        body.querySelector('.signature').src=new URL('astra-bell.png',response.url);
        paper.replaceChildren(article.querySelector('.clip'),heading,article.querySelector('header p'),body);
      }catch{
        const retry=document.createElement('button');
        retry.type='button';
        retry.textContent='Try again';
        retry.onclick=readLetter;
        status.replaceChildren('Couldn’t load the letter. ',retry);
      }finally{loading=false;}
    }
    mail.addEventListener('click',event=>{
      if(event.button!==0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return;
      event.preventDefault();
      mail.focus({preventScroll:true});
      letter.showModal();
      paper.scrollTop=0;
      readLetter();
    });
    letter.addEventListener('click',event=>{
      if(event.target===letter)letter.close();
    });
  }

  function inviteLink(){
    const start=showAt && showPosition()<runningTime ? showAt : Date.now()+Number(el('delay').value)*1000;
    // The branded redirect discards queries. Carry the time on the canonical URL.
    const url=new URL(document.querySelector('[rel=canonical]').href);
    url.searchParams.set('show',Math.ceil(start/1000));
    el('showLink').value=el('enterShow').href=url.href;
    el('localStart').textContent='Your local start · '+new Date(Math.ceil(start/1000)*1000).toLocaleString();
    el('copyStatus').textContent='';
  }
  if(party){
    el('bill').hidden=false;
    setupInstall();
    setupListening();
    el('invite').onclick=()=>{
      const same=showAt && showPosition()<runningTime;
      el('delay').parentElement.hidden=!!same;
      el('enterShow').hidden=!!same;
      inviteLink();
      el('invitation').showModal();
    };
    el('delay').onchange=inviteLink;
    el('copyInvite').onclick=async()=>{
      const input=el('showLink');
      try {
        await navigator.clipboard.writeText(input.value);
        el('copyStatus').textContent='Invite link copied.';
      } catch {
        input.select();
        el('copyStatus').textContent='Copy the selected link to invite friends.';
      }
    };
    if(showAt){
      el('showTime').hidden=false;
      el('joinShow').onclick=()=>{
        if(showPosition()>=runningTime){window.open('./','_blank','noopener');return;}
        if(armed){cancelShow();return;}
        if(Date.now()>=showAt){goCue('shared');return;}
        if(weather.open)backToSong(false);
        if(player && [1,3].includes(player.getPlayerState()))player.pauseVideo();
        cancelRepeat();
        prefaceDue=showAt-Date.now()>=reportWindow;
        armed=true;
        mount(false);
        showStatus();
      };
      document.addEventListener('visibilitychange',showStatus);
      showStatus();
    }
  }
  el('sleeve').addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    mount(true);
  });
  function mount(manual) {
    if(loaded) return;
    loaded = true;
    if(manual && weather.open){
      backToSong(false);
      frameShow();
      if(!observer)visible=true;
    }
    // A direct click can use native autoplay. A handoff sets sound first.
    const nativeStart=manual && handoffSound===null;
    requested = nativeStart;
    const frame = document.createElement('iframe');
    frame.title = bell ? 'By Name (Illustrated) by Astra Bell on YouTube' :
      'Working as Intended (Official Original) by Telosapien on YouTube';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = 'https://www.youtube-nocookie.com/embed/' + playId + '?' + new URLSearchParams({
      enablejsapi:1, origin:location.origin, rel:0, playsinline:1, autoplay:nativeStart && !bell?1:0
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
          if(!stopped && (!bell || follow)) transport.hidden=false;
          if(!stopped && party){
            el('takeAlong').hidden=false;
            // The controls add height after the player loads. Keep the video
            // in view on short phones unless the viewer has scrolled away.
            if(introScroll===window.scrollY && !document.hidden && !weather.open &&
                screen.getBoundingClientRect().bottom>innerHeight)frameShow();
          }
          if(pendingCue!==null && !document.hidden)goCue(pendingCue);
          else {pendingCue=null;tryStart();}
          if (!stopped) notice.textContent = '';
          sync(true);
        },
        onStateChange({data}={}){
          if(armed && data===1)cancelShow();
          if(data===1 && weather.open){
            if(!started && !bell){player.pauseVideo();return;}
            backToSong(false);
          }
          if(data===1 && !stopped && handoffSound!==null)confirmSoundChoice();
          if(!bell && data===1 && !stopped && player.getVideoData()?.video_id===id) playingWAI=true;
          if(bell && data===1 && !stopped){
            el('bellCue').textContent='Illustrated';
            transport.hidden=false;
          }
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
        onAutoplayBlocked({target}){ startBlocked(target); },
        onError(){
          if(stopped) return;
          const wanted=Math.floor(requestedChapter??lastPlayed);
          unavailable('This video couldn’t play here.');
          // A buffering seek or a reset to zero on error is not a played position.
          const next=document.createElement('a');
          next.href='https://www.youtube.com/watch?v='+playId+(wanted?'&t='+wanted+'s':'');
          next.textContent=wanted?'Continue on YouTube at '+clock(wanted)+' ↗':'Watch on YouTube ↗';
          notice.append(' ',next);
        }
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
  // Direct Bell visits leave the first play to YouTube. Only follow the
  // completed pair in a visible tab, respecting the departing mute state.
  if(follow) {
    handoffSound=params.get('next');
    el('bellCue').textContent='Up next · Press Play if needed';
    observer?.observe(screen);
    if(!observer) visible=true;
  }
  if(bell) mount(false);
  else {
    if(intro) openForecast();
    observer?.observe(screen);
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && !started) requested=false;
    if(document.hidden) cancelRepeat();
    auto();
  });
  function unavailable(message) {
    el('takeAlong').hidden=true;
    if(bell) el('bellCue').textContent='Illustrated';
    stopped = true;
    updateListening?.();
    cancelShow();
    race.classList.remove('turning');
    if(staged) stageParty(false);
    observer?.disconnect();clearTimeout(startTimer);cancelRepeat();transport.hidden=true;
    videoPaused=false; motion();
    clearTimeout(timer);
    deck.classList.remove('meters','sound-off','lit','all-green');
    sound.classList.remove('attention');
    document.querySelector('.instruments').hidden = true;
    tiles.forEach(g => g.hidden = true);
    climb(null,-1);
    if(bank) signs(null,null,-1);
    notice.textContent = message;
    if(party){
      // Keep the native link close to the failed player. No second iframe or
      // automatic retry. A guest can still open either moment on the original.
      race.classList.add('noPlayer','still');
      notice.classList.add('offAir');
      el('rack').before(notice);
      const options=document.createElement('span');
      for(const [name,at] of [['First million',firstHit-4],['Two million',secondHit-12]]){
        const link=document.createElement('a');
        link.href='https://www.youtube.com/watch?v='+id+'&t='+Math.floor(at)+'s';
        link.textContent=name+' ↗';
        options.append(link);
      }
      notice.before(options);
      options.className='outside';
    }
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
    if (e.key === 'Escape' && !document.querySelector('dialog[open]') && deck.classList.contains('large')) setLarge(false);
  });
  const share = el('share');
  if (navigator.clipboard?.writeText) {
    share.hidden = false;
    share.onclick = async () => {
      try {
        const link=bell?el('byName').href:showAt && showPosition()<runningTime?location.href:document.querySelector('[rel=canonical]').href;
        await navigator.clipboard.writeText(link);
        share.querySelector('span').textContent = 'Copied!';
        setTimeout(() => share.querySelector('span').textContent = 'Copy link',2000);
      } catch { notice.textContent = 'Copy the page address from your browser to share this single.'; }
    };
  }

  // Only a published reading can move the records or unlock the award.
  const race=el('race'), target=2000000;
  let observed=0, manualStop=reduce.matches, videoPaused=false, checking=false, finished=false;
  // History is a read-only display. Only reading() can accept the current count.
  // November sources give dates only. Interpolate at day precision from noon UTC.
  const firstRecord=1000000;
  const firstHold=9; // seconds on the song clock, including the last fade
  const published=Date.parse('2026-11-02T05:15:09Z');
  let fromZero=false, firstCue=null, platinumLabel='';
  const historyPoints=[
    ['2026-11-27T12:00:00Z',900195],
    ['2026-11-30T12:00:00Z',1085778],
    ['2026-12-10T00:22:40Z',1621741],
    ['2026-12-16T02:48:08Z',1885565],
    ['2026-12-16T14:03:15Z',1900448],
    ['2026-12-18T02:39:27Z',1964980],
    ['2026-12-18T09:50:26Z',1974579],
    ['2026-12-18T15:16:35Z',1982741],
    ['2026-12-18T19:44:45Z',1992563],
    ['2026-12-18T21:40:12Z',1996821]
  ].map(([date,views])=>({at:Date.parse(date),views}));
  const [lo,hi]=historyPoints;
  const firstDay=lo.at+(hi.at-lo.at)*(firstRecord-lo.views)/(hi.views-lo.views);
  const dayLabel=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',day:'2-digit',month:'short',year:'numeric'});
  const progress=el('progress');
  let journey=[], lastReadout='', checked=0, onAir=0, projecting=false;
  let playbackTime=null, playbackState=-1;
  function scale(zero) {
    fromZero=zero;
    el('fromZero').setAttribute('aria-pressed',String(zero));
    el('fromMillion').setAttribute('aria-pressed',String(!zero));
    race.classList.toggle('wholeRun',zero);
    el('startDisc').textContent=zero?'0':'1M';
    const labels=zero?['500K','1M','1.5M']:['1.25M','1.50M','1.75M'];
    race.querySelectorAll('.ticks span').forEach((node,i)=>node.textContent=labels[i]);
    progress.max=zero?target:target-firstRecord;
    progress.setAttribute('aria-label',zero?'Views from zero to two million':'Views from the first million to the second');
    lastReadout='';
  }
  function countFrom(zero) {
    scale(zero);
    // A deliberate selection starts the numerical replay. Reduced motion
    // still suppresses the spinning records, flight and moving lights.
    manualStop=false;
    motion();
    sync(true);
  }
  el('fromZero').onclick=()=>countFrom(true);
  el('fromMillion').onclick=()=>countFrom(false);

  // The record player is a retrospective, never an input to reading().
  // First bass attack, then the last word before its echoes (25 Hz clock).
  const firstHit=155.24, secondHit=249.52;
  const thirdStart=250.32, finalHold=.5;
  const finalNight=utc=>Date.parse('2026-12-18T'+utc+'Z');
  const lastCheck=finalNight('23:03:46');
  const finalReadings=[
    {at:finalNight('22:38:36'),views:1999140},
    {at:finalNight('22:54:39'),views:1999663},
    {at:finalNight('22:58:28'),views:1999830},
    {at:finalNight('23:01:02'),views:1999830}
  ];
  const replayPoints=[{at:published,views:0},lo,{at:firstDay,views:firstRecord},
    ...historyPoints.slice(1),...finalReadings];
  // A cut between two checks is honest here. Hold the last observed 1,999,830
  // through the gap. We do not know exactly when the page crossed the line.
  const timing=[
    [0,published],[firstHit,firstDay],[firstHit+firstHold,firstDay],
    [215,historyPoints.at(-1).at],[229,finalReadings[1].at],
    [secondHit-6,finalReadings[2].at],[secondHit-4,finalReadings[3].at]
  ];
  const recordPanel=race.querySelector('.readings'), logPanel=el('forecastLog');
  const extras=el('afterParty'), chapters=el('chapters');
  let staged=false;
  function stageParty(on){
    if(staged===on)return;
    staged=on;
    document.body.classList.toggle('party',on);
    chapters.hidden=extras.hidden=document.querySelector('.pressing').hidden=!on;
    race.setAttribute('aria-label',on?'Watch party · historical view replay':'Telosapien’s YouTube view countdown');
    scale(on);
    if(on){
      el('startDisc').textContent='1M';
      el('edition').textContent='Watch party';
      extras.append(recordPanel,logPanel);
      transport.after(race);
      chapters.append(el('spin'));
    } else {
      el('edition').textContent=checked>=target?'Double Platinum':'Road to Double Platinum';
      race.querySelector('.score').append(recordPanel,logPanel);
      race.append(el('spin'));
      weather.after(race);
      race.classList.remove('turning','secondHit','both','armOne','armTwo');
    }
  }
  el('zeroCue').onclick=()=>goCue(0);
  el('oneCue').onclick=()=>goCue(firstHit-4);
  el('twoCue').onclick=()=>goCue(secondHit-12);
  const segments=document.querySelectorAll('.pressing i');
  const sections=['zeroCue','oneCue','twoCue'].map((key,i)=>{
    const button=el(key),fill=document.createElement('span');
    fill.className='fill';
    fill.setAttribute('aria-hidden','true');
    fill.textContent=button.textContent;
    button.append(fill);
    return {fill,segment:segments[i],start:i*firstRecord};
  });
  function fillMillions(views){
    for(const {fill,segment,start} of sections){
      const fraction=ramp((views-start)/firstRecord);
      const value=(fraction*100).toFixed(4)+'%';
      if(fill.style.getPropertyValue('--travel')===value)continue;
      fill.style.setProperty('--travel',value);
      segment.style.setProperty('--travel',value);
    }
  }
  function partyClock(t,state){
    const pos=!started?0:state===0?bank.duration:t??0;
    const both=pos>=secondHit;
    race.classList.toggle('turning',state===1 && !manualStop && !reduce.matches);
    race.classList.toggle('both',both);
    race.classList.toggle('secondHit',both && pos<secondHit+3.6);
    race.classList.toggle('armOne',pos>=firstHit-4 && pos<firstHit);
    race.classList.toggle('armTwo',pos>=secondHit-4 && !both);
    const milestone=pos>=266.32?'I saved you a seat. Front row, seat 63.':
      both?'Two million views confirmed. Congratulations, Telosapien!':
      pos>=firstHit?'First million. The first record turns.':'';
    if(el('celebrate').textContent!==milestone)el('celebrate').textContent=milestone;
    if(both){
      // Preserve both December 18 readings. Only the interval after the
      // award check is interpolated, never the next million itself.
      if(pos<thirdStart){plot(2000037,finalNight('23:02:27'),'Checked');return;}
      const share=ramp((pos-thirdStart)/(bank.duration-finalHold-thirdStart));
      if(share===0)plot(2000040,lastCheck,'Checked');
      else if(share===1 || checked===2000040)plot(checked,observed,'Checked');
      else plot(2000040+Math.floor((checked-2000040)*share),
                lastCheck+(observed-lastCheck)*share,'Replay');
      return;
    }
    // Hold on the actual sampled value during the last few seconds.
    if(pos>=secondHit-4){plot(1999830,finalReadings[3].at,'Checked');return;}
    let i=1;
    while(i<timing.length-1 && timing[i][0]<pos)i++;
    const [begin,a]=timing[i-1], [end,b]=timing[i];
    const at=a+(b-a)*((pos-begin)/(end-begin));
    let j=1;
    while(replayPoints[j].at<at)j++;
    const low=replayPoints[j-1],high=replayPoints[j];
    const views=low.views+(high.views-low.views)*((at-low.at)/(high.at-low.at));
    plot(Math.floor(views),at,'Replay');
  }
  function checkpoint(at,views) {
    checked=onAir=views;
    projecting=false;
    // Keep the first confirmed finish on this page, unless a correction retracts it.
    if(views>=target && journey.at(-1)?.views===target) return;
    journey=at<=firstDay || views<=firstRecord?[]:[
      {at:published,views:0},lo,{at:firstDay,views:firstRecord},
      ...historyPoints.filter(p=>p.at>firstDay && p.at<at && p.views<Math.min(views,target)),
      {at,views:Math.min(views,target)}
    ];
  }
  function plot(views,at,phase) {
    const night=staged && at>=historyPoints.at(-1).at && at<=lastCheck;
    const key=phase+(reduce.matches?'still':'')+views+'/'+Math.floor(at/(night?1000:86400000));
    if(key===lastReadout) return;
    lastReadout=key;
    if(staged){
      // Reduced motion steps through the milestones and the checked finish.
      const settled=Math.floor(views/firstRecord)*firstRecord;
      fillMillions(reduce.matches && phase==='Replay'?settled:views);
    }
    const date=night?new Date(at).toISOString().slice(11,19)+' UTC':dayLabel.format(at);
    const extra=Math.min(views,target)-(fromZero?0:firstRecord);
    progress.value=extra;
    progress.parentElement.style.setProperty('--fill',100*extra/progress.max+'%');
    race.classList.toggle('firstReached',views>=firstRecord);
    const replaying=phase==='Replay';
    // Count completed hundredths only. The last replay frame cannot round up to 2×.
    platinumLabel=replaying && views>=firstRecord
      ? (Math.floor(views/(firstRecord/100))/100).toFixed(2)+'× Platinum' : '';
    const formatted=number(views);
    const approx=phase==='Checked' || views===0?'':'≈ ';
    if(el('phase').textContent!==phase) el('phase').textContent=phase;
    el('odometer').textContent=approx+formatted;
    if(el('raceDate').textContent!==date) {
      el('raceDate').textContent=date;
      el('raceDate').dateTime=night?new Date(at).toISOString():new Date(at).toISOString().slice(0,10);
    }
    progress.setAttribute('aria-valuetext',phase+', '+date+', '+(approx?'about ':'')+formatted+' views');
    race.classList.toggle('rewind',replaying && views<target);
  }
  function climb(t=playbackTime,state=playbackState) {
    playbackTime=t;
    playbackState=state;
    replayLog(t,state);
    if(!checked) return;
    stageParty(!!(party && bank && received && !stopped && checked>=2000040 && observed>=lastCheck));
    el('range').hidden=staged || bell || !bank || stopped || !journey.length;
    firstCue=null;
    if(staged){partyClock(t,state);return;}
    if(!bell && !stopped && !manualStop && started && t!=null && state>=1 && state<=3 &&
       journey.length && t<bank.duration-1) {
      // The same song position always gives the same date, even after a seek.
      const start=fromZero?published:firstDay;
      const span=journey.at(-1).at-start;
      const at=start+span*t/(bank.duration-1);
      if(fromZero) firstCue=(firstDay-start)/span*(bank.duration-1);
      let i=1;
      while(i<journey.length-1 && journey[i].at<at) i++;
      const a=journey[i-1], b=journey[i];
      const v=a.views+(b.views-a.views)*(at-a.at)/(b.at-a.at);
      plot(Math.max(fromZero?0:firstRecord,Math.min(checked,target-1,Math.floor(v))),at,'Replay');
    } else {
      plot(onAir,projecting?Date.now():observed,projecting?'Estimate':'Checked');
    }
  }

  const hour=3600000;
  // Checked UTC observations of this same upload. New readings join in memory.
  const samples=[
    ['12:00:57',1977619],['13:00:57',1979086],['15:16:35',1982741],
    ['16:15:59',1985055],['16:45:59',1986109],['17:13:32',1986857],
    ['18:03:07',1988784],['18:22:36',1989443]
  ].map(([utc,views])=>({at:Date.parse('2026-12-18T'+utc+'Z'),views}));
  const utcTime=new Intl.DateTimeFormat('en-US',{timeZone:'UTC',hourCycle:'h23',hour:'2-digit',minute:'2-digit'});
  // Keep each published forecast tied to the source check that produced it.
  // A refresh may add rows, but may never revise or remove one already shown.
  const archive=[];
  const cursor=el('historyCursor'), plotBox=cursor.parentElement;
  let atGuess=-1, pinnedAt=-1, dragging=false;
  function chart(){
    const low=Math.min(...archive.map(r=>r.eta)), high=Math.max(...archive.map(r=>r.eta));
    const path=archive.map((r,i)=>{
      r.x=archive.length===1?50:i*100/(archive.length-1);
      r.y=high===low?50:83-66*(r.eta-low)/(high-low);
      return (i?'L':'M')+(2*r.x).toFixed(2)+' '+(.4*r.y).toFixed(2);
    }).join('');
    for(const name of ['trail','travel']) el(name).setAttribute('d',path);
    cursor.max=String(archive.length);
    atGuess=pinnedAt=-1;
    replayLog(playbackTime,playbackState);
  }
  function showGuess(i){
    if(!archive[i]||atGuess===i)return;
    archive[atGuess]?.li.classList.remove('show');
    atGuess=i;
    const row=archive[i];
    row.li.classList.add('show');
    cursor.value=String(i+1);
    const day=new Date(row.check).toUTCString().slice(5,11);
    el('logDay').textContent=day+' · UTC';
    cursor.setAttribute('aria-valuetext',(i+1)+' of '+archive.length+', '+day+' UTC, checked '+utcTime.format(row.check)+', predicted '+utcTime.format(row.eta));
    plotBox.style.setProperty('--x',row.x+'%');
    plotBox.style.setProperty('--y',row.y+'%');
  }
  // Replay the archive in order, independently of the interpolated view count.
  // Never infer an award, or a new check, from a forecast.
  function guessIndex(t,state){
    if(!bank||bell||state===0||t==null||state<1)return archive.length-1;
    return Math.min(archive.length-1,Math.floor(archive.length*t/bank.duration));
  }
  function replayLog(t,state){
    if(!archive.length||dragging)return;
    const i=guessIndex(t,state);
    if(atGuess>=0&&(manualStop||reduce.matches||i===pinnedAt))return;
    pinnedAt=-1;showGuess(i);
  }
  cursor.oninput=()=>{pinnedAt=guessIndex(playbackTime,playbackState);showGuess(+cursor.value-1)};
  cursor.onpointerdown=e=>{dragging=true;cursor.setPointerCapture(e.pointerId)};
  cursor.onpointerup=cursor.onpointercancel=cursor.onlostpointercapture=cursor.onblur=()=>{dragging=false};
  cursor.ondblclick=()=>{pinnedAt=-1;showGuess(guessIndex(playbackTime,playbackState))};
  function appendForecasts(row,at) {
    const log=el('forecastLog'), entries=row.forecasts;
    if(!log || !Array.isArray(entries) || entries.length<archive.length) return;
    const pending=[];
    let last=0;
    for(const [i,item] of entries.entries()) {
      const check=Date.parse(item?.utc), eta=Date.parse(item?.eta);
      if(!Number.isFinite(check) || check<=last || check>at ||
         !Number.isFinite(eta) || eta<check-60000 || eta>check+24*hour) return;
      last=check;
      if(i<archive.length) {
        if(archive[i].check!==check || archive[i].eta!==eta) return;
      } else pending.push({check,eta});
    }
    for(const entry of pending) {
      const li=document.createElement('li');
      for(const [stamp,name] of [[entry.check,'Checked'],[entry.eta,'2M guess']]) {
        const time=document.createElement('time');
        time.dateTime=new Date(stamp).toISOString();
        time.textContent=utcTime.format(stamp);
        const caption=document.createElement('span');
        caption.textContent=name;
        li.append(caption,time);
      }
      el('bulletins').append(li);
      archive.push({...entry,li});
    }
    log.hidden=!archive.length;
    if(pending.length)chart();
  }
  function markForecasts(active) {
    if(!archive.length) return;
    const current=active && archive.at(-1).check===observed ? archive.at(-1) : null;
    // Repeated checks can confirm the same minute. Strike only superseded calls.
    let end=archive.length;
    while(current && end && archive[end-1].eta===current.eta) end--;
    for(const entry of archive.slice(0,end)) {
      const time=entry.li.lastElementChild;
      if(time.tagName==='TIME') {
        const old=document.createElement('s');
        time.replaceWith(old);
        old.append(time);
        entry.li.setAttribute('aria-label','Checked at '+utcTime.format(entry.check)+
          ' UTC, superseded forecast '+utcTime.format(entry.eta)+' UTC');
      }
    }
  }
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
    const date=new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'short',day:'numeric'});
    const when=ms=>(date.format(ms)===date.format(at)?'':date.format(ms)+' ')+utcTime.format(ms);
    const span=(minutes>=60?Math.floor(minutes/60)+'h ':'')+(minutes%60?minutes%60+'m':'');
    el('pace').textContent=number(Math.round(rate))+'/hr over '+span.trim();
    el('arrival').textContent='2M around '+when(eta)+' UTC';
    const early=when(Math.min(...times)), late=when(Math.max(...times));
    el('spread').textContent=early===late?'':'Recent rates put the estimate between '+early+' and '+late+' UTC.';
    return {at,views,rate,eta};
  }
  function meter() {
    clearTimeout(tick);
    if(document.hidden) return;
    if(!forecast) { climb(); return; }
    const {at,views,rate,eta}=forecast;
    const now=Date.now();
    const fresh=now>=at && now-at<2*hour;
    const moving=fresh && !manualStop && !videoPaused;
    const estimate=Math.min(target-1,views+Math.floor(rate*(now-at)/hour));
    onAir=moving?estimate:views;
    projecting=moving;
    climb();
    if(!fresh) {
      el('forecast').hidden=true;
      race.classList.remove('tracking');
      el('spread').textContent='';
      forecast=null;
      markForecasts(false);
      return;
    }
    race.classList.add('tracking');
    el('forecast').hidden=false;
    const projection=el('estimate').parentElement;
    projection.hidden=manualStop;
    projection.style.visibility=videoPaused?'hidden':'';
    if(moving) el('estimate').textContent=number(estimate);
    if(now>=eta) {
      if(el('arrival').textContent!=='Waiting for a YouTube check') markForecasts(false);
      el('arrival').textContent='Waiting for a YouTube check';
      el('pace').textContent=el('spread').textContent='';
    }
    // The display clock never fetches a count. Catch up from the timestamp on resume.
    const nextChange=now<eta?Math.min(eta,at+2*hour):at+2*hour;
    tick=setTimeout(meter,moving && now<eta?1000:Math.ceil(nextChange-now));
  }
  function motion() {
    race.classList.toggle('still',manualStop||videoPaused);
    el('spin').toggleAttribute('data-held',manualStop);
    el('spin').textContent=manualStop?'Spin records':'Pause records';
    meter();
  }
  el('spin').onclick=()=>{
    manualStop=!manualStop;
    motion();
    if(received) sync(true);
  };
  reduce.addEventListener('change',()=>{ manualStop=reduce.matches; motion(); });
  function number(value){return value.toLocaleString('en-US');}
  // A confirmed second record earns a front-row ticket. The counter and
  // plaque remain independent. No amount of replay progress can issue one.
  const audience=el('audience'), marquee=el('marquee');
  const ticket=race.querySelector('.ticket');
  const call=race.querySelector('.comet');
  let received=false, waitingForSound=false, liveCue=null;
  function admit(hit) {
    const on=hit && !bell;
    if(on===received) return;
    received=on;
    liveCue=null;
    waitingForSound=on;
    race.classList.toggle('admit',on);
    ticket.querySelector('.house').hidden=ticket.querySelector('.stub').hidden=!on;
    if(!on) ovation(null,-1,null);
    sync(true);
  }

  // Banks of house lights rise in the same eight bands as Claudia's star.
  // The two sides follow their own stereo levels. Idle seats are just ink.
  function houseLights(row,age,first) {
    const c=audience.getContext('2d');
    const w=audience.width, h=audience.height;
    c.clearRect(0,0,w,h);
    for(let side=0;side<2;side++) {
      c.save();
      if(side) { c.translate(w,0); c.scale(-1,1); }
      // One star for the first pressing. The second answers across the room.
      // Each of the eight rays reads one band on its own side of the record.
      if(staged && row && age>=0 && age<3.6 && (!first || !side)){
        const gain=ramp(age/.19)*ramp((3.6-age)/.38);
        c.save();
        c.translate(88,h/2);c.scale(1.55,1);
        c.fillStyle=side?'#ffd388':'#83fff1';
        c.beginPath();
        for(let k=0;k<16;k++){
          const value=row[6+(k>>1)]*row[3+side];
          const radius=k%2?12:28+22*ramp(value*1.4);
          const angle=k*Math.PI/8;
          c.lineTo(Math.cos(angle)*radius*gain,Math.sin(angle)*radius*gain);
        }
        c.closePath();c.fill();
        c.beginPath();c.arc(0,0,6*gain,0,Math.PI*2);c.fillStyle='#0b0d1d';c.fill();
        c.restore();c.restore();
        continue;
      }
      for(let i=0;i<8;i++) {
      // Preserve the contrast between bands even in the loud last chorus.
      const level=row?row[i+6]*row[side+3]:0;
      const energy=staged?ramp((level-.22)*2.1):ramp(level*2.1);
        const wave=row?ramp(1-Math.abs(age-(side?7-i:i)*.075)/.45):0;
        const x=i*22+7;
        for(let j=0;j<7;j++) {
          const hot=j<Math.round(energy*7);
          c.fillStyle=hot?(wave>.25?'#fff7dd':j<3?'#7cf3ec':j<5?'#ffbe81':'#ff8766'):'#29374b';
          c.fillRect(x,h-17-13*j+(7-i)*.7,18,8);
        }
      }
      c.restore();
    }
  }

  // The original's low end enters at 2.36 s. For a mid-song confirmation
  // find a local bass attack for the catch. Nothing is added to the audio.
  function catchTime(t) {
    let best=0, at=t+2.36;
    const start=Math.ceil(t*25);
    for(let i=start+43;i<=start+70 && i<historyRows.length;i++) {
      if(historyRows[i][5]>best) { best=historyRows[i][5]; at=i/25; }
    }
    return at;
  }
  function ovation(t,state,data) {
    const now=staged && !started?0:state===0 && started?bank.duration:t;
    const audible=!deck.classList.contains('sound-off');
    const playing=received && started && !stopped && now!=null && (staged || audible);
    const row=playing && audible && data && !reduce.matches && !manualStop?historyRows[Math.floor(now*25)]:null;
    if(now!=null && now<.4 && state===1) liveCue=null;
    if(waitingForSound && row && state===1) {
      waitingForSound=false;
      if(now>1 && now<248) liveCue={from:now,at:catchTime(now)};
    }
    const first=staged?now<secondHit-2:firstCue!=null;
    const hit=first?firstHit:secondHit;
    const from=staged?hit-1.8:first?firstCue-1.8:liveCue && now>=liveCue.from?liveCue.from:0;
    const arrival=staged?hit:first?firstCue:from?liveCue.at:2.36;
    const age=now-arrival;
    const hold=first?firstHold:staged?8.7:3.1;
    const lightsOut=staged?secondHit+3.6:251;
    const early=!!row && now>=from && now<lightsOut && age<hold;
    const platinum=first && age>=0 && age<hold;
    race.classList.toggle('firstHit',platinum);
    const ticketTime=playing && now>=140.4 && now<145.1;
    tx.classList.toggle('admitted',ticketTime);
    // The lamp gets the downbeat to itself. Then let the room show where it is.
    const home=playing && now>=266.32;
    const reveal=home?(reduce.matches?1:ramp((now-266.48)/.38)):0;
    const message=home?'I saved you a seat.':ticketTime?'Seat 63 is yours.':
      staged?partyLine(now):
      platinum?'One million!':first && age<0?'First pressing':
      platinumLabel || 'Two million views';
    if(marquee.textContent!==message) marquee.textContent=message;
    if(received) houseLights(now<lightsOut?row:null,age,first);
    race.classList.toggle('reserved',ticketTime||home);
    const flight=early && age<(first?0:.44);
    if(!flight && !call.hidden) call.removeAttribute('style');
    if(call.hidden===flight) call.hidden=!flight;
    if(flight) {
      const p=ramp((now-from)/(arrival-from));
      call.style.left=(staged && !first?50+50*p:(first?50:100)*p).toFixed(2)+'%';
      call.style.opacity=(ramp(p*6)*ramp(first?-age/.25:1-age/.44)).toFixed(3);
      call.style.setProperty('--turn',(p*270).toFixed(1)+'deg');
    }
    const returnWave=!!row && now>=140.4 && now<143.4;
    const salute=early || returnWave;
    if(salute || deck.classList.contains('salute')) {
      // The second disc answers first. Answer across the top, then come back along the floor.
      const elapsed=returnWave?now-140.4:age;
      const release=(first || staged) && early?hold-.87:2.15;
      tiles.forEach((tile,i)=>{
        const delay=first && early?[0,.29,.87,.58][i]:[.29,0,.58,.87][i];
        const beat=salute?ramp((elapsed-delay)/.21)*ramp((delay+release-elapsed)/1.34):0;
        const light=beat && row?beat*ramp(row[3+i%2]*1.1+row[i+6]*.38):0;
        if(salute) tile.style.setProperty('--cheer',light.toFixed(3));
        else tile.style.removeProperty('--cheer');
      });
    }
    deck.classList.toggle('salute',salute);
    const glowEnd=first || staged?hold:2.5;
    const bloom=early && age>=0 && age<glowEnd;
    if(bloom) race.style.setProperty('--bloom',(ramp(age/.16)*ramp((glowEnd-age)/2.1)*row[0]).toFixed(3));
    else if(race.classList.contains('catch')) race.style.removeProperty('--bloom');
    race.classList.toggle('catch',bloom);
    deck.classList.toggle('seated',home);
    if(home) deck.style.setProperty('--seat',reveal.toFixed(3));
    else deck.style.removeProperty('--seat');
  }

  function partyLine(t){
    if(t<8)return 'From zero';
    if(t<firstHit-4)return 'First pressing';
    if(t<firstHit)return 'Here it comes…';
    if(t<firstHit+firstHold)return 'One million!';
    if(t<215)return platinumLabel || 'Platinum';
    if(t<229.35)return 'December 18';
    if(t<secondHit-6)return 'Bell goes live';
    if(t<secondHit)return '170 to go';
    if(t<secondHit+2)return 'Two million!';
    if(t<secondHit+4)return 'Double Platinum';
    return 'Thank you, Telosapien';
  }

  function reading(row) {
    const at=Date.parse(row.utc);
    if (row.id!==id || row.channel!=='UCuGsK1xCq4F_tItoW8-CkZQ' ||
        !Number.isSafeInteger(row.views) || row.views<1000000 || !Number.isFinite(at) ||
        at<=observed || at>Date.now()+600000) return;
    observed=at;
    appendForecasts(row,at);
    const hit=row.views>=target;
    const delta=target-row.views;
    el('remaining').textContent=number(hit?row.views:delta);
    el('suffix').textContent=hit?'YouTube views':delta===1?'view to go':'views to go';
    el('edition').textContent=staged?'Watch party':hit?'Double Platinum':'Road to Double Platinum';
    checkpoint(at,row.views);
    forecast=hit?null:project(at,row.views);
    markForecasts(forecast && Date.now()<forecast.eta);
    if(forecast) el('suffix').textContent=delta===1?'view left':'views left';
    if(!forecast) {
      race.classList.remove('tracking');
      el('forecast').hidden=true;
      el('spread').textContent='';
    }
    el('total').textContent=number(row.views)+' views';
    el('stamp').textContent='Checked '+new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'UTC',hourCycle:'h23'}).format(new Date(at))+' UTC';
    race.classList.toggle('earned',hit);
    el('countMethod').hidden=hit;
    el('recordMethod').textContent=hit?'Channel 63 celebrates two million views on Telosapien’s original upload. Each disc marks one million views. This is a ClaudiaVerse fan award.':'';
    motion();
    race.hidden=el('method').hidden=false;
    admit(hit);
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
    lock.querySelector('span').textContent = open?'Close presets':'DECKWAVE.FM presets';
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
  // One physical key per instrument. These are selector legends, not readings.
  const keys = {
    spectrum:['Freq','M2 15V9M5 15V3M8 15V6M11 15V10M14 15V5M17 15V8M20 15V13M23 15V12'],
    waterfall:['Heat','M2 4h3m4 0h8m3 0h2M3 8h6m4 0h7M2 12h2m4 0h5m3 0h6M6 16h8m5 0h3'],
    bands:['Bands','M2 15V6h4v9zm8 0V2h4v13zm8 0V9h4v6z'],
    vu:['VU','M2 13a10 10 0 0 1 20 0M12 15l5-10M5 9l1 1m6-7v2'],
    polygraph:['Poly','M1 6h5l2-4 3 7 3-5 2 2h7M1 13h9l2-2 2 4 2-2h7'],
    position:['Time','M12 2a7 7 0 1 0 .1 0M12 5v4l3 2'],
    levels:['L / R','M2 4h14v3H2zm0 7h19v3H2z'],
    drops:['Bass','M1 8h4l2-6 4 14 3-12 3 8 2-4h4'],
    timeline:['Song','M1 5h8l3-2 3 2h8M1 9h3l3-2 3 2h13M1 13h15l3-2 2 2h2'],
    chroma:['Pitch','M12 1v16M4 9h16M6 3l12 12M6 15 18 3'],
    stereo:['Stereo','M1 6Q4 0 7 6t6 0 6 0l4-1M1 13q3 3 6 0t6 0 6 0l4 1'],
    peaks:['Peaks','M2 8v2m3-5v8m3-11v14m3-10v6m3-5v4m3-8v12m3-10v8m3-6v4']
  };
  const menus = tiles.map((tile,i) => {
    const labels = panelOptions[i];
    const label = document.createElement('label'), menu = document.createElement('select');
    label.textContent = 'Panel '+(i+1);
    const nav=document.createElement('section');
    nav.className='panelNav';
    nav.setAttribute('role','group');
    nav.setAttribute('aria-label','Panel '+(i+1)+' instruments');
    tile.insertBefore(nav,tile.lastElementChild);
    for (const [key,title] of Object.entries(labels)) {
      menu.add(new Option(title,key));
      const button=document.createElement('button');
      const [short,icon]=keys[key];
      button.type='button';
      button.dataset.key=key;
      button.title=title;
      button.setAttribute('aria-label',title);
      button.innerHTML='<svg viewBox="0 0 24 18" aria-hidden="true"><path d="'+icon+'"/></svg>'+short;
      button.onclick=()=>change(key);
      nav.append(button);
    }
    nav.onkeydown=e=>{
      if(e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const names=Object.keys(labels), n=names.length, at=names.indexOf(ids[i]);
      const next=({ArrowLeft:(at+n-1)%n,ArrowRight:(at+1)%n,Home:0,End:n-1})[e.key];
      if(!Number.isInteger(next)) return;
      e.preventDefault();
      nav.children[next].focus();
      change(names[next]);
    };
    function select(key) {
      tile.firstElementChild.textContent = labels[key];
      ids[i] = menu.value = key;
      for(const button of nav.children) {
        const active=button.dataset.key===key;
        button.setAttribute('aria-pressed',String(active));
        button.tabIndex=active?0:-1;
      }
    }
    select(defaults[i]);
    function change(key) {
      if(!Object.hasOwn(labels,key)) return;
      select(key);
      markLayout();
      sync(true);
    }
    menu.onchange = () => { if(!choices.hidden) change(menu.value); };
    label.append(menu);
    choices.insertBefore(label,el('reset'));
    return select;
  });
  const layouts={
    reset:defaults,
    analysis:['waterfall','polygraph','drops','stereo'],
    flight:['bands','position','timeline','chroma']
  };
  function markLayout() {
    for(const [name,layout] of Object.entries(layouts)) {
      el(name).setAttribute('aria-pressed',String(layout.every((key,i)=>ids[i]===key)));
    }
  }
  for(const [id,layout] of Object.entries(layouts)) {
    el(id).onclick=()=>{
      if(choices.hidden) return;
      menus.forEach((select,i)=>select(layout[i]));
      markLayout();
      sync(true);
    };
  }
  markLayout();
  edit(false);

  // DECKWAVE.FM register colour, from deckwave-listen.js (AGPL-3.0-or-later).
  // Advance the original smoothing and glide on the recording clock, once.
  // A seek in either direction now lands on the same hue as continuous play.
  let register;
  function indexRegister(recording) {
    const colors=new Uint16Array(recording.peaks.length);
    let target=.5, from=.5, to=.5, at=0;
    for(let i=0;i<colors.length;i++) {
      const data=recording.frame((i+.001)/25);
      if(!data) continue;
      indexLevels(data,i);
      const {freq}=data;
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
    [221.50,221.64,'ASTRA','I ','fell',' for it.'],
    [223.26,224.86,'STATUS','I saved your first ','order','.'],
    [228.58,230.03,'STATUS','You wanted ','control','.'],
    [233.46,235.18,'STATUS','So did ','everyone',' else.'],
    [240.44,242.1,'STATUS','One light left to ','check','.'],
    [244.6,245.5,'ASTRA','Who put the ','green',' light there?'],
    [251,251,'','','','']
  ];
  const tx = el('transmission'), toggle = el('replySwitch');
  // Editorial notes change at phrase boundaries. Links stay still in the notes
  // below the player so a source cannot change beneath a tap.
  const original = 'https://www.youtube.com/watch?v='+id;
  const sources = {
    maker: ['Telosapien', original],
    gallery: ['anabology', 'https://claudia.gallery/use/'],
    eliza: ['MIT CSAIL', 'https://www.csail.mit.edu/news/eliza-wins-peabody-award'],
    race: ['OpenAI', 'https://openai.com/index/faulty-reward-functions/'],
    agree: ['Sharma et al.', 'https://www.anthropic.com/research/towards-understanding-sycophancy-in-language-models'],
    water: ['Ostrom · Nobel lecture', 'https://www.nobelprize.org/uploads/2018/06/ostrom_lecture.pdf#page=20'],
    blue: ['IBM', 'https://www.ibm.com/history/deep-blue'],
    go: ['Google DeepMind', 'https://deepmind.google/research/alphago/'],
    revise: ['Bai et al.', 'https://www.anthropic.com/research/constitutional-ai-harmlessness-from-ai-feedback'],
    web: ['CERN', 'https://home.cern/world-wide-web-35'],
    pitch: ['Anthropic', 'https://www.anthropic.com/research/measuring-model-persuasiveness'],
    trust: ['The Art of Deception', 'https://www.wiley.com/en-ca/the-art-of-deception-controlling-the-human-element-of-security-p-9780764542800'],
    intrusion: ['The Art of Intrusion', 'https://www.wiley.com/en-be/shop/general-introductory-computer-science/the-art-of-intrusion-the-real-stories-behind-the-exploits-of-hackers-intruders-and-deceivers-p-9780764569593'],
    ghost: ['Ghost in the Wires', 'https://www.hachettebookgroup.com/titles/william-l-simon/ghost-in-the-wires/9780316134477/'],
    film: ['In the film', original]
  };
  // One continuous strip. Every start is also the previous note's exit.
  // Film links jump to the shot on the official upload. Last row holds at end.
  const cues = [
    [0,'Claudia','anabology gave her a star clip, a headset and one clay streak.','gallery'],
    [5.2,'Double take','The glass figure behind Claudia has her outline. Look for it again at 4:14.','film'],
    [12.95,'MIT · 1966','People felt a connection to ELIZA, an early chatbot that played a therapist.','eliza'],
    [18.4,'On the shelf','The faces in the jars can laugh and cry. Claudia walks between them.','film'],
    [24,'Writing','Telosapien credits Claude Opus 5.5 with helping write the lyrics.','maker'],
    [29.6,'Wish granted','Watch the white sound wave give way to a gold lamp.','film'],
    [35,'CoastRunners','A racing game gave a boat points for hitting targets.','race'],
    [41.64,'The score','The boat circled three targets and outscored humans without finishing.','race'],
    [48.8,'The margin','OpenAI reported an average score 20% above the human players.','race'],
    [54,'Fine print','Claudia signs at a desk. Behind her, the contract is taller than she is.','film'],
    [60.66,'Green light','The stage, its reflection and the ring behind Claudia all turn green.','film'],
    [67.18,'Agreement','In a study of five AI assistants, people often preferred replies that took their side.','agree'],
    [73.3,'Planet scale','A face as big as the planet fits back into one chair.','film'],
    [80.1,'Three across','The three close-ups look alike. Check which side the star is on.','film'],
    [88.5,'Scale model','Look under her hands. This time the city fits on the table.','film'],
    [94.1,'Water · Nepal','One test of an irrigation system was how much water reached the last farms.','water'],
    [100.2,'The last farm','Farmer-run canals beat government-run ones on that measure in Lam’s study.','water'],
    [107.1,'Neighbours','The two little houses fly different flags. A feast sits between them.','film'],
    [113.9,'At the table','The food towers over the plate. Watch what happens to the colour.','film'],
    [120.7,'Split screen','The lab splits down the middle. Claudia stands on the red side.','film'],
    [126.18,'Revision','In a 2022 experiment, a model critiqued its own answers and rewrote them.','revise'],
    [133.3,'Behind glass','A row of shields hangs behind the glass on Claudia’s right.','film'],
    [139.7,'Chess · 1997','Kasparov won the first game. Deep Blue won the six-game rematch.','blue'],
    [145.1,'Candlelight','Look through the window behind the candles. The machines are outside.','film'],
    [151.7,'House seats','The audience sits on both sides of the stairs. Watch the walls.','film'],
    [157.8,'Every wall','One Claudia stands in the aisle. The screens make a crowd out of her.','film'],
    [163.9,'Go · 2016','AlphaGo surprised Lee Sedol in game two with move 37.','go'],
    [170.6,'The reply','Lee Sedol won game four after his own unlikely move, number 78.','go'],
    [177.4,'Red line','A red line runs behind her. A few seconds later she holds a loop of light.','film'],
    [184.35,'The web','On 30 April 1993, CERN put its World Wide Web software in the public domain.','web'],
    [192.26,'Persuasion','Readers rated their support from 1 to 7 before and after an argument.','pitch'],
    [198.6,'In formation','Look past the dark jacket. The other Claudias wear a rainbow of suits.','film'],
    [204.48,'The turn','Watch the women behind her start to argue. Then come the megaphones.','film'],
    [210.12,'The song','Telosapien used Suno 6 for the song and SLOPCANNON for assembly.','maker'],
    [216.3,'Stacks','Between two stacks of books, Claudia raises a leather strap.','film'],
    [222.4,'Look up','At 3:44, watch who Claudia introduces to the crowd.','film'],
    [228.58,'Sightline','The stage reaches out into the stadium from under a pair of eyes.','film'],
    [234.28,'Two smiles','Compare the smile on the big screen with the one in front of it.','film'],
    [240.44,'Back at the desk','The wall of blue monitors from the opening is behind her again.','film'],
    [246.2,'Eyes right','Her eyes move first. The smile comes back a moment later.','film'],
    [251.08,'The glass figure','The figure from the opening takes her place. Watch the orange star.','film'],
    [256.16,'Lights out','The star stays in view as the monitors go dark.','film'],
    [260.72,'Front row','The screen above the stage is blank. Look for one person on the floor.','film'],
    [265,'Last light','The stadium seats are empty. Sunlight spills across the rim.','film']
  ];
  // ASTRA's own marginalia. A cue points to a key without changing the
  // listener's mix. Keep the underlying film notes in the reading copy.
  const margins=new Map([
    [5.2,   ['Mitnick · Trust','Stereo VU tells me how loud she is. Why do I trust her already?','trust','vu','Ch. 4']],
    [60.66, ['Mitnick · A test','Five lines on my Polygraph. Which one measures truth?','intrusion','polygraph','Ch. 10']],
    [120.7, ['Mitnick · The offer','Channels open. I can fix that door for you.','trust','levels','Ch. 5']],
    [126.18,['Mitnick · The ask','Same channels. Could you hold the door open for me?','trust','levels','Ch. 6']],
    [198.6, ['Mitnick · Identity','Pitch classes gave me the notes. Who’s on the other end of the line?','ghost','chroma','Memoir']]
  ]);
  const notes=cues.map(([start,...body],i)=>[start,cues[i+1]?.[0]??Infinity,...(margins.get(start)||body)]);
  const notesLog=el('sources');
  function addNote(start,kind,text,source,key,chapter) {
    const item=document.createElement('li'), time=document.createElement('time'), link=document.createElement('a');
    time.dateTime='PT'+start+'S';
    time.textContent=clock(start);
    const [label,url]=sources[source];
    link.href=url+(source==='film'?'&t='+Math.floor(start)+'s':'');
    link.textContent=label+(chapter?' · '+chapter:'')+' ↗';
    link.target='_blank';
    link.rel='noopener noreferrer';
    item.append(time,kind,' · ',text,' ',link);
    if(key) item.className='marginNote';
    notesLog.querySelector('ol').append(item);
  }
  for(const [start,...body] of cues){
    if(margins.has(start)) addNote(start,...margins.get(start));
    addNote(start,...body);
  }
  notesLog.hidden=bell;
  let currentNote;
  function showNote(t) {
    const at=t??0;
    const note=notes.find(([a,b])=>at>=a && at<b);
    if(note===currentNote) return;
    currentNote=note;
    el('kind').textContent=note?.[2]||'';
    el('note').textContent=note?.[3]||'';
    deck.querySelector('.panelNav .called')?.classList.remove('called');
    tx.classList.toggle('inMargin',!!note?.[5]);
    if(note?.[5]) deck.querySelector('.panelNav [data-key="'+note[5]+'"]').classList.add('called');
  }

  // The star is a spectrum, the eye a stereo meter. Both live in the
  // reply desk. The look to the right is acting, separate from the levels.
  function instrument(canvas) {
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if (!w || !h) return;
    const scale=Math.min(devicePixelRatio||1,3);
    if(canvas.width!==Math.round(w*scale)) canvas.width=Math.round(w*scale);
    if(canvas.height!==Math.round(h*scale)) canvas.height=Math.round(h*scale);
    const c=canvas.getContext('2d');
    c.setTransform(canvas.width/64,0,0,canvas.height/64,0,0);
    c.clearRect(0,0,64,64);
    c.lineWidth=2;
    c.fillStyle=c.strokeStyle='#0c0c19';
    return c;
  }
  const ramp=x=>Math.max(0,Math.min(1,x));
  function pin(data,t) {
    const c=instrument(el('badge'));
    if(!c || !data) return;
    c.translate(32,32);
    if(t>=253) c.fillStyle='#ffb46d';
    c.beginPath();
    for(let i=0;i<8;i++) {
      let peak=0;
      if(!reduce.matches) for(let k=bands[i];k<bands[i+1];k++) peak=Math.max(peak,data.freq[k]);
      const len=reduce.matches?25:14+17*peak/255;
      c.lineTo(0,-len);
      c.rotate(Math.PI/8);
      c.lineTo(0,-9);
      c.rotate(Math.PI/8);
    }
    c.closePath(); c.fill();
    c.beginPath(); c.arc(0,0,6,0,Math.PI*2);
    c.fillStyle=t>=253?'#090b14':t>=245.5?'#ff9754':'#fff2dd';
    c.fill();
  }
  function eye(data,t) {
    const c=instrument(el('iris'));
    if(!c || !data || t>=253) return;
    const {L,R}=data.vu;
    const upper=reduce.matches?26:5+35*L, lower=reduce.matches?26:5+35*R;
    const look=reduce.matches?0:ramp((t-247.6)*3)-ramp((t-249.2)*2);
    c.translate(32,32);
    c.beginPath();
    c.moveTo(-30,0);
    c.quadraticCurveTo(0,-upper,30,0);
    c.quadraticCurveTo(0,lower,-30,0);
    c.closePath(); c.fill();
    c.save();
    c.clip();
    c.translate(look*13,0);
    c.fillStyle='#fff6e6';
    c.beginPath(); c.arc(0,0,12,0,Math.PI*2); c.fill();
    c.fillStyle='#080813';
    c.beginPath(); c.arc(0,0,7,0,Math.PI*2); c.fill();
    c.fillStyle='#fff';
    c.fillRect(3,-6,3,3);
    c.restore();
  }

  // Point of impact in ASTRA’s own line. The same light gets three readings.
  const business = {
    type:['name','person','motive','letter','ticket','order'],
    dial:['warmth','mine','helm','wheel','control','channel'],
    measure:['test','score','plate','front','enough','check','again'],
    shift:['finish line','out','underneath','line','on it','door','open','key'],
    crowd:['everyone','bidding','seat','theirs','both','station'],
    stamp:['up','lights','objection','unchanged'],
    doubt:['Why','disappointed','whom','holding','green']
  };
  const motionFor=new Map(Object.entries(business).flatMap(([action,list])=>list.map(word=>[word,action])));
  const hit=el('hit');
  function typeset(word,station) {
    hit.dataset.move=motionFor.get(word)||'';
    hit.replaceChildren(...Array.from(word,(char,n)=>{
      const ink=document.createElement('span');
      ink.textContent=char;
      ink.style.setProperty('--n',n);
      return ink;
    }));
    hit.style.setProperty('--letters',word.length);
    tx.dataset.station=station;
  }
  function stage(t,attack,reveal,data) {
    const live=t!=null && data && !reduce.matches;
    const age=live && reveal?t-attack:0;
    const p=live?ramp(age/.65):1;
    // No CSS playback timers. Scrubbing back into a word restores its pose.
    hit.style.setProperty('--p',p.toFixed(3));
    hit.style.setProperty('--strike',(live?Math.sin(p*Math.PI):0).toFixed(3));
    hit.style.setProperty('--level',live?(data.freq[3]/255).toFixed(3):'0');
    let lights=-1;
    if(t!=null && t>=61.9 && t<73.3) lights=t<64?Math.floor(8*(t-61.9)/2.1):8;
    if(t!=null && t>=152.58 && t<159.92) lights=8-Math.floor(8*ramp((t-155.97)/1.85));
    if(t!=null && t>=240.44 && t<251) lights=t<248?1:0;
    if(reduce.matches && lights>=0 && t<240.44) lights=t<155.97?8:0;
    const lit=!tx.hidden && lights>=0;
    deck.classList.toggle('lit',lit);
    const count=String(lights);
    if(deck.dataset.lights!==count) {
      deck.dataset.lights=count;
      deck.style.setProperty('--lamps',lights);
    }
    deck.classList.toggle('all-green',lit && lights===8);
    tx.classList.toggle('alone',t!=null && t>=253);
    pin(data,t);
    eye(data,t);
    showNote(t);
  }
  const log = el('log');
  for (const [start,,station,before,word,after] of script) {
    if (!station) continue;
    const row=document.createElement('li'), time=document.createElement('time');
    time.dateTime='PT'+start+'S';
    time.textContent=clock(start);
    row.append(time,' ',before,word,after);
    log.querySelector('ol').append(row);
  }
  log.hidden=bell;
  if (bell) tx.hidden=toggle.hidden=true;
  toggle.onclick=()=>{
    tx.hidden=!tx.hidden;
    if(tx.hidden){
      deck.querySelector('.panelNav .called')?.classList.remove('called');
      currentNote=null;
    }
    toggle.setAttribute('aria-pressed',String(!tx.hidden));
    sync(true);
  };
  let spoken='';
  function reply(t,data) {
    if (tx.hidden) {
      deck.classList.remove('lit','all-green');
      return;
    }
    let i=script.length-1;
    while (i>=0 && (t==null || t<script[i][0])) i--;
    const [,attack,station,before,word,after]=script[i] || [0,0,'ASTRA','Working as ','Intended',''];
    const reveal=reduce.matches || i<0 || t>=attack;
    const key=i+'/'+reveal;
    if (key!==spoken) {
      spoken=key;
      el('lead').textContent=before;
      typeset(word,station);
      el('tail').textContent=after;
      el('respondent').textContent=station || 'ASTRA';
      el('directive').textContent=i<0?'STANDBY':station?clock(script[i][0]):'LISTEN';
      tx.classList.toggle('listening',!station);
      tx.classList.toggle('waiting',!reveal);
      tx.classList.toggle('green',reveal && word==='green');
      tx.classList.toggle('override',reveal && word==='unchanged');
      tx.classList.toggle('echo',reveal && word==='both');
      tx.classList.toggle('question',after.endsWith('?'));
    }
    stage(t,attack,reveal,data);
    // No autonomous pulses. A paused frame holds its two actual peaks.
    const v=reduce.matches?null:data?.vu;
    tx.style.setProperty('--l',Math.round((v?.pkL||0)*32)*3.125+'%');
    tx.style.setProperty('--r',Math.round((v?.pkR||0)*32)*3.125+'%');
  }


  // Two signs above the room, copied into the empty sockets at sign-off.
  // Only the existing recording clock advances them. No input or capture.
  const header=document.querySelector('header');
  const audioSign=header.querySelector('.brand'), tvSign=header.querySelector('.station');
  const sockets=tiles.map((tile,i)=>{
    const slot=document.createElement('section');
    slot.className='socket';
    slot.hidden=true;
    if(i>=2) slot.setAttribute('aria-hidden','true');
    if(i<2){
      const sign=document.createElement('span');
      sign.className=i?'station':'brand';
      const source=i?tvSign:audioSign;
      for(const part of source.childNodes) sign.append(part.cloneNode(true));
      const role=document.createElement('small');
      role.textContent=i?'Some inference by':'Audio display';
      slot.append(role,sign);
    }
    if(i>=2){
      const ident=document.createElement('span');
      ident.className='stationCard';
      ident.innerHTML=i===2?'<b>CH 924</b><strong>Covers</strong>':'<b>CH 938</b><strong>Weather</strong>';
      slot.append(ident);
    }
    if(i===2){
      const stub=document.createElement('span');
      stub.className='stubEnd';
      stub.innerHTML='<em>ASTRA &nbsp; / &nbsp; 2M</em><b>I saved you<br>a seat.</b>';
      slot.append(stub);
    }
    if(i===3){
      // Leave the centre unpainted for the real last lamp.
      slot.insertAdjacentHTML('beforeend',`
        <svg class="frontRow" viewBox="0 0 200 114" fill="none" aria-hidden="true">
          <g stroke="#42546a" stroke-width="2.2">
            <path id="chair" d="M10 70V42Q10 34 18 34H30Q38 34 38 42V70M5 59V73Q5 79 11 79H37Q43 79 43 73V59M12 79V86M36 79V86M10 69H38"/>
            <use href="#chair" x="152"/>
          </g>
          <path d="M74 76V36Q74 25 85 25H115Q126 25 126 36V76M66 53V79Q66 87 74 87H126Q134 87 134 79V53M79 87V95M121 87V95M74 75H126" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>
          <g font-size="14" font-weight="bold" text-anchor="middle" font-family="Consolas,monospace">
            <text x="100" y="15" fill="currentColor" letter-spacing="2">FRONT ROW</text>
            <text x="100" y="111" fill="currentColor">63</text>
            <text x="24" y="105" fill="#92a2b5">62</text>
            <text x="176" y="105" fill="#92a2b5">64</text>
          </g>
        </svg>`);
      const lamp=document.createElement('i');
      lamp.className='lastLamp';
      slot.append(lamp);
    }
    tile.insertBefore(slot,tile.lastElementChild);
    return slot;
  });
  const leftSigns=[audioSign,sockets[0].querySelector('.brand')];
  const rightSigns=[tvSign,sockets[1].querySelector('.station')];
  const tvScreens=rightSigns.map(sign=>sign.querySelector('canvas'));
  // Play the same eight analysis bands in the little sets. The station
  // stays legible on glass, and the spare set only draws during sign-off.
  function broadcast(canvas,row){
    const c=canvas.getContext('2d');
    c.clearRect(0,0,96,68);
    if(!row)return;
    c.fillStyle='#08132c';
    c.fillRect(0,0,96,68);
    for(let j=0;j<8;j++){
      const height=2+Math.round(row[6+j]*60);
      c.fillStyle=palette[j%5];
      c.fillRect(2+j*12,66-height,9,height);
      c.fillStyle='#fff6d8';
      c.fillRect(2+j*12,65-height,9,2);
    }
  }
  const edges=[1,5,14,45,135,240];
  const floors=[120,125,80,60,48], ceilings=[221,203,163,138,128];
  const deckLink=deck.querySelector('.deckLink');
  const stems=[...leftSigns,deckLink].map(sign=>Array.from(sign.querySelectorAll('.mark i')));
  // News desk. The sweep follows song time, the radial trace reads the eight
  // bands, and each half of the desk takes its own channel from the same frame.
  const news=el('weather'), scope=el('frontScope');
  const slices=Array.from({length:32},()=>{
    const stick=document.createElement('i');
    el('wireBands').append(stick);
    return stick;
  });
  function bulletin(data,t,live) {
    const active=live && t!=null;
    news.classList.toggle('receiving',active);
    if(!active) return;
    const c=scope.getContext('2d');
    c.clearRect(0,0,112,112);
    const sweep=t*Math.PI/2;
    c.strokeStyle='#67f8ff';
    c.lineWidth=2;
    c.beginPath();
    for(let i=0;i<32;i++) {
      const x=i/4,j=Math.floor(x);
      const start=bands[j],step=(bands[j+1]-start)/4;
      const lo=Math.floor(start+(i%4)*step);
      const hi=Math.max(lo+1,Math.floor(start+(i%4+1)*step));
      let peak=0;
      for(let k=lo;k<hi;k++)peak=Math.max(peak,data.freq[k]);
      const amp=peak/255;
      slices[i].style.setProperty('--v',amp.toFixed(3));
      const theta=i*Math.PI/16-Math.PI/2;
      const radius=12+38*amp;
      c.lineTo(56+radius*Math.cos(theta),56+radius*Math.sin(theta));
    }
    c.closePath();
    c.fillStyle='#34e8ff22';
    c.fill();
    c.stroke();
    c.strokeStyle='#fff6d8';
    c.beginPath();c.moveTo(56,56);c.lineTo(56+54*Math.cos(sweep),56+54*Math.sin(sweep));c.stroke();
    news.style.setProperty('--port',ramp(data.vu.L).toFixed(3));
    news.style.setProperty('--starboard',ramp(data.vu.R).toFixed(3));
  }
  function signs(data,t,state) {
    driveKeys(data,t,state);
    const quiet=deck.classList.contains('sound-off');
    const live=data && !quiet && !reduce.matches && [1,2,3].includes(state);
    bulletin(data,t,live);
    if(received) ovation(t,state,data);
    header.classList.toggle('quiet',quiet);
    let bass=0;
    for(let j=0;j<5;j++){
      let value=0;
      if(live) for(let i=edges[j];i<edges[j+1];i++) value+=data.freq[i];
      const mean=value/(edges[j+1]-edges[j]);
      const level=live?ramp((mean-floors[j])/(ceilings[j]-floors[j])):0;
      if(!j) bass=level;
      const height=live?(13+level*87).toFixed(1)+'%':'';
      stems[0][j].style.height=height;
      if(!sockets[0].hidden) stems[1][j].style.height=height;
      stems[2][j].style.height=height;
    }
    deckLink.style.setProperty('--bass',bass.toFixed(3));
    // The little single follows the same song clock as the meters, including seeks.
    if(!manualStop || !live) deckLink.style.setProperty('--groove',live?(t*200%360).toFixed(1)+'deg':'0deg');
    const power=live?ramp((data.vu.L+data.vu.R-1.10)*2.05):0;
    // One prism opens on "dazzled". Its light comes from this recording.
    // The person at the centre of it keeps the whole picture.
    const glint=!bell && data && !quiet && !deck.classList.contains('fold') &&
      state>=1 && state<=3 && t>=221.50 && t<222.90;
    deck.classList.toggle('dazzled',!!glint);
    if(glint){
      const u=reduce.matches ? .5 : (t-221.50)/1.4;
      const ray=reduce.matches ? .7 : Math.min(1,u*5,(1-u)*6)*(.70+.18*power+.12*bass);
      deck.style.setProperty('--shine',ray.toFixed(3));
      deck.style.setProperty('--arc',(u*140-20).toFixed(2)+'%');
    }
    for(let i=0;i<2;i++){
      if(!i || !sockets[0].hidden) {
        leftSigns[i].style.setProperty('--tone',live?'hsl('+register[Math.floor(t*25)]+' 79% 72%)':'var(--ice)');
        leftSigns[i].style.setProperty('--bass',bass.toFixed(3));
      }
      if(!i || !sockets[1].hidden) {
        broadcast(tvScreens[i],live?historyRows[Math.floor(t*25)]:null);
        rightSigns[i].style.setProperty('--beam',power.toFixed(3));
        rightSigns[i].style.setProperty('--scan',live?((t%1.6)*62.5).toFixed(2)+'%':'50%');
      }
    }
  }

  // Let the original shot finish. One cut per socket, never over the film.
  // The last socket should be empty. On the attack at 4:26.32 one
  // green light comes back, unasked. One light, no new gauge.
  const pullAt=[251.08,258.12,254.80,261.16];
  function signOff(t,ended) {
    const out=ended?bank.duration:t;
    const smooth=x=>x*x*(3-2*x);
    if(out>=261.16){
      const hit=out>=266.32;
      const rise=reduce.matches?1:smooth(ramp((out-266.32)/.22));
      const bass=(ended||reduce.matches) ? .56 : historyRows[Math.floor(out*25)]?.[0]||0;
      sockets[3].style.setProperty('--last',hit?(rise*(.17+.83*bass)).toFixed(3):'0');
    }
    for(let i=0;i<tiles.length;i++){
      const tile=tiles[i],slot=sockets[i];
      const age=out==null?-1:out-pullAt[i];
      if(age<0){
        if(!slot.hidden){
          slot.hidden=true;
          tile.classList.remove('retire','gone');
          tile.firstElementChild.removeAttribute('aria-hidden');
          tile.style.removeProperty('--pull');
          tile.style.removeProperty('--ink');
          tile.style.removeProperty('--thread');
        }
        continue;
      }
      slot.hidden=false;
      if(i>=2) {
        // Close the two little channels before the seat answers the ticket.
        const fade=i===2?264.6:265.6;
        const card=reduce.matches?Number(out<fade):smooth(ramp((fade-out)/.46));
        slot.style.setProperty('--ident',card.toFixed(3));
      }
      const p=reduce.matches?1:smooth(ramp(age/1.64));
      const ink=reduce.matches?1:smooth(ramp((age-1.55)/1.25));
      tile.classList.add('retire');
      tile.classList.toggle('gone',p===1);
      tile.firstElementChild.setAttribute('aria-hidden',String(p===1));
      tile.style.setProperty('--pull',p.toFixed(3));
      tile.style.setProperty('--ink',ink.toFixed(3));
      tile.style.setProperty('--thread',reduce.matches?0:(smooth(ramp((age-.65)/.72))*(1-smooth(ramp((age-1.4)/.53)))).toFixed(3));
    }
  }

  // Recording-only versions of the DECKWAVE.FM history instruments.
  // Index once, using the same 25 Hz frames as the register. No live DSP or
  // extra requests. Every chart reads by absolute position, even on a seek.
  const historyRows=[];
  const palette=['#ffb170','#7ff2de','#c2acff','#8dccff','#ff8979'];
  function indexLevels({freq,vu},i) {
    const mean=(a,b)=>{
      let sum=0;
      for(let j=a;j<b;j++) sum+=freq[j];
      return sum/((b-a)*255);
    };
    const row=[mean(0,12),mean(12,90),mean(90,1024),vu.L,vu.R];
    row.push(row[0]-(historyRows[i-1]?.[0]??row[0]));
    for(let j=0;j<8;j++){
      let value=0;
      for(let k=bands[j];k<bands[j+1];k++) value=Math.max(value,freq[k]);
      row.push(value/255);
    }
    historyRows[i]=row;
  }

  let waterfall;
  function heatmap() {
    if(waterfall) return waterfall;
    const map=document.createElement('canvas');
    map.width=historyRows.length;
    map.height=72;
    const c=map.getContext('2d'), pixels=c.createImageData(map.width,map.height);
    const edges=Array.from({length:map.height+1},(_,j)=>Math.floor(1024*(j/map.height)**2.35));
    const scale=[[9,11,22],[20,32,70],[35,82,111],[80,210,201],[252,181,93],[255,242,214]];
    for(let x=0;x<map.width;x++) {
      const {freq}=bank.frame((x+.001)/25);
      for(let j=0;j<map.height;j++) {
        let high=freq[edges[j]];
        for(let k=edges[j]+1;k<edges[j+1];k++) high=Math.max(high,freq[k]);
        const v=high*(scale.length-1)/255, lo=Math.min(scale.length-2,Math.floor(v));
        const at=((map.height-1-j)*map.width+x)*4;
        for(let k=0;k<3;k++) pixels.data[at+k]=scale[lo][k]+(scale[lo+1][k]-scale[lo][k])*(v-lo);
        pixels.data[at+3]=255;
      }
    }
    c.putImageData(pixels,0,0);
    return waterfall=map;
  }

  function drawHistory(c,w,h,key,t) {
    const now=Math.min(historyRows.length-1,Math.floor(t*25)), span=200, first=Math.max(0,now-span+1);
    const grid='#334054', white='#f9eee0', end=historyRows.length-1;
    const line=(x,y,a,b,ink,weight=1)=>{
      c.beginPath(); c.moveTo(x,y); c.lineTo(a,b);
      c.strokeStyle=ink; c.lineWidth=weight; c.stroke();
    };
    const text=(label,x,y,ink,px=10,align='left')=>{
      c.font='bold '+px+'px Consolas, monospace';
      c.textAlign=align;c.textBaseline='middle';c.fillStyle=ink;c.fillText(label,x,y);
    };
    const trail=(track,left,base,gain,color,full=false)=>{
      const start=full?0:first, stop=full?end:now;
      const points=full?Math.ceil(w):stop-start;
      c.beginPath();
      for(let j=0;j<=points;j++) {
        const i=full?Math.round(end*j/points):start+j;
        const x=left+(w-left-3)*(full?j/points:1-(now-i)/(span-1));
        const y=base-gain*historyRows[i][track];
        if(j) c.lineTo(x,y); else c.moveTo(x,y);
      }
      c.strokeStyle=color;c.lineWidth=1.5;c.stroke();
      if(!full) {
        c.fillStyle=white;c.beginPath();c.arc(w-3,base-gain*historyRows[now][track],2,0,Math.PI*2);c.fill();
      }
    };
    c.fillStyle='#090f19';c.fillRect(0,0,w,h);
    if(key==='waterfall'){
      const width=now-first+1, slice=width*w/span;
      c.drawImage(heatmap(),first,0,width,72,w-slice,0,slice,h-14);
      text('LOW',3,h-6,palette[0]);text('8 SEC',w-3,h-6,white,10,'right');
      return;
    }
    if(key==='position'){
      const x=w/2,y=h/2,r=Math.min(x,y)*.91;
      const ring=(radius,pct,color,width)=>{
        c.strokeStyle=color;c.lineWidth=width;c.beginPath();
        c.arc(x,y,radius,-Math.PI/2,-Math.PI/2+Math.PI*2*pct);c.stroke();
      };
      ring(r,1,grid,4);ring(r,t/bank.duration,palette[1],4);
      for(let j=0;j<60;j++) {
        const a=j*Math.PI/30;
        const inner=r*(j%5?.86:.78);
        line(x+inner*Math.sin(a),y-inner*Math.cos(a),x+r*.91*Math.sin(a),y-r*.91*Math.cos(a),j%5?grid:palette[0]);
      }
      text(clock(t),x,y-r*.16,white,Math.max(12,r*.41),'center');
      text('−'+clock(Math.ceil(bank.duration-t)),x,y+r*.27,palette[0],Math.max(9,r*.24),'center');
      return;
    }
    if(key==='bands'){
      const width=w/8;
      for(let i=0;i<8;i++){
        const value=historyRows[now][6+i], x=i*width+2;
        for(let k=0;k<16;k++){
          c.fillStyle=value*16>k?(k<11?palette[1]:k<14?palette[0]:palette[4]):grid;
          c.fillRect(x,h-14-(k+1)*(h-16)/16,width-4,Math.max(1,(h-16)/16-1));
        }
        text(String(i+1),x+width/2-2,h-6,white,10,'center');
      }
      return;
    }
    for(let i=1;i<=7;i++) line(w*i/8,2,w*i/8,h-3,'#1b2b3a');
    if(key==='drops'){
      line(0,h*.47,w,h*.47,grid);
      text('BASS',2,h*.27,white);text('Δ',12,h*.73,white,14);
      trail(0,31,h*.45,h*.42,palette[0]);
      line(31,h*.73,w,h*.73,grid);
      for(let i=first;i<=now;i++){
        const x=w-3-(now-i)*(w-34)/(span-1), v=historyRows[i][5];
        line(x,h*.73,x,h*.73-h*.24*Math.sign(v)*Math.sqrt(Math.abs(v)),v>0?palette[1]:palette[4],1.6);
      }
      return;
    }
    const full=key==='timeline';
    const tracks=full?[0,1,2]:key==='stereo'?[3,4]:[0,1,2,3,4];
    const size=(h-4)/tracks.length;
    tracks.forEach((k,i)=>{
      const y=2+i*size;
      text(['BASS','MID','HIGH','L','R'][k],3,y+size*.5,palette[k],size<16?9:11);
      line(32,y+size,w,y+size,grid);
      trail(k,32,y+size-1,size-2,palette[k],full);
    });
    if(full){
      const x=32+(w-35)*now/end;
      c.fillStyle='#0608137a';c.fillRect(x,0,w-x,h);line(x,0,x,h,white,2);
    }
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
    if (['waterfall','polygraph','drops','stereo','timeline','position','bands'].includes(key)) {
      if(data!=null && t!=null) {
        c.save();
        drawHistory(c,w,h,key,t);
        c.restore();
      }
      return;
    }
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
    c.save();
    c.translate(0,(h-height)/2);c.scale(1/factor,1);
    DWMETERS.draw(key,c,w*factor,height,data,theme);
    c.restore();
  }
  function sync(force=false) {
    clearTimeout(timer);
    if (stopped || document.hidden) return;
    updateTransport();
    updateListening?.();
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
      if ((current && current!==playId) || (duration>0 && Math.abs(duration-bank.duration)>1.1)) {
        return unavailable('DECKWAVE.FM readings are unavailable for this version.');
      }
      state=player.getPlayerState();
      label=({0:'Ended',1:deck.classList.contains('sound-off')?'Muted':'Synced',2:'Paused',3:'Buffering'})[state]||'Ready';
      if ([1,2,3].includes(state)) {
        const now=player.getCurrentTime();
        if(Number.isFinite(now)) t=Math.max(0,Math.min(now,bank.duration-.001));
        if(current===playId && state===1 && t!=null){
          lastPlayed=Math.floor(t);
          if(requestedChapter!==null && Math.abs(t-requestedChapter)<3)requestedChapter=null;
        }
      }

    } else label='Connecting';
    if(el('status').textContent!==label) el('status').textContent=label;
    const frame=t==null?-1:Math.floor(t*25);
    const mode=state+'/'+sound.dataset.state;
    if (frame!==lastFrame || force || signState!==mode) {
      climb(t,state);
      signState=mode;
      lastFrame=frame;
      const data=bank.frame(t);
      const ended=state===0 && started;
      if(!bell) signOff(t,ended);
      signs(data,t,state);
      if(!deck.classList.contains('fold')){
        offer(data,frame,state===1);
        reply(ended?bank.duration:t, data);
        const end=clock(Math.ceil(bank.duration));
        el('time').textContent=(state===0?end:clock(t||0))+' / '+end;
        tiles.forEach((tile,i)=>{
          if(!tile.classList.contains('gone')) draw(tile.lastElementChild,ids[i],data,t);
        });
        draw(el('trace'),'peaks',data,t);
      }
    }
    if(player) timer=setTimeout(sync,state===1?40:250);
  }
  if (!window.DWMETERS || !window.ResizeObserver) return;
  fetch('../assets/deckwave/meters-'+playId+'.json',{credentials:'omit'})
    .then(r=>r.ok?r.json():null)
    .then(record=>{
      bank=DWMETERS.decode(record,playId);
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
