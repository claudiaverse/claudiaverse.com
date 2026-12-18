/* Channel 63 / Deckwave FM • AGPL-3.0-or-later. Original video plays only on YouTube. */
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

  // The sleeve is a first-party link until the visitor explicitly chooses to play.
  el('sleeve').addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    loaded = true;
    const frame = document.createElement('iframe');
    frame.title = 'Working as Intended (Official Original) by Telosapien on YouTube';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?' + new URLSearchParams({
      enablejsapi:1, origin:location.origin, rel:0, playsinline:1, autoplay:1
    });
    screen.replaceChildren(frame);
    frame.focus({preventScroll:true});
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
          if (!stopped) notice.textContent = '';
          sync(true);
        },
        onStateChange({data}={}){
          if(data===1 || data===2 || data===0) { videoPaused=data!==1; motion(); }
          sync(true);
        },
        onAutoplayBlocked(){ notice.textContent = 'Press play inside the video to start.'; },
        onError(){ unavailable('This video couldn’t play here. Try Watch on YouTube below.'); }
      }});
    }
    if (window.YT?.Player) return attach();
    window.onYouTubeIframeAPIReady = attach;
    const api = document.createElement('script');
    api.src = 'https://www.youtube.com/iframe_api';
    api.onerror = () => unavailable('Deckwave couldn’t connect to the player. You can still use the video controls.');
    document.head.append(api);
  });
  function unavailable(message) {
    stopped = true;
    videoPaused=false; motion();
    clearTimeout(timer);
    deck.classList.remove('meters');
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

  // A single published observation supplies the numbers and both turntables.
  const race=el('race'), target=2000000;
  let observed=0, manualStop=reduce.matches, videoPaused=false, checking=false, finished=false;
  function motion() {
    race.classList.toggle('still',manualStop||videoPaused);
    el('spin').textContent=manualStop||videoPaused?'Spin records':'Pause records';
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
  document.addEventListener('visibilitychange',refresh);
  refresh();

  function edit(open) {
    choices.hidden = !open;
    lock.setAttribute('aria-expanded',String(open));
    lock.textContent = (open?'Lock':'Unlock')+' DECKWAVE.FM panels';
    for (const item of choices.querySelectorAll('select,button')) item.disabled = !open;
  }
  function show(on) {
    if (!on) edit(false);
    deck.classList.toggle('fold',!on);
    fold.textContent = on?'Hide panels':'Show panels';
    fold.setAttribute('aria-expanded',String(on));
    sync(true);
  }
  lock.onclick = () => edit(choices.hidden);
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
    if (!bank || stopped || document.hidden) return;
    let t=null, state=-1, label='Ready';
    if (!loaded) {
      t=63;
      label='Preview · 1:03';
    } else if (player) {
      const current=player.getVideoData?.()?.video_id;
      const duration=player.getDuration();
      if ((current && current!==id) || (duration>0 && Math.abs(duration-bank.duration)>1.1)) {
        return unavailable('Deckwave readings are unavailable for this version.');
      }
      state=player.getPlayerState();
      label=({0:'Ended',1:'Synced',2:'Paused',3:'Buffering'})[state]||'Ready';
      if ([1,2,3].includes(state)) {
        const now=player.getCurrentTime();
        if(Number.isFinite(now)) t=Math.max(0,Math.min(now,bank.duration-.001));
      }
      if(state===1 && notice.textContent.startsWith('Press play')) notice.textContent='';
    } else label='Connecting';
    if(el('status').textContent!==label) el('status').textContent=label;
    const frame=t==null?-1:Math.floor(t*25);
    if (!deck.classList.contains('fold') && (frame!==lastFrame || force)) {
      lastFrame=frame;
      const data=bank.frame(t);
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
      document.querySelector('.instruments').hidden=false;
      deck.classList.add('meters');
      tiles.forEach(g=>g.hidden=false);
      show(!reduce.matches);
      const observer=new ResizeObserver(()=>sync(true));
      observer.observe(el('rack'));
      document.addEventListener('visibilitychange',()=>sync(true));
      reduce.addEventListener('change',()=>show(!reduce.matches));
    }).catch(()=>unavailable('The meters are unavailable. The video still plays on YouTube.'));
})();
