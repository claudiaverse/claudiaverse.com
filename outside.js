// Local switchboard gag. Only "Continue as a human" leaves the site.
(() => {
  const call = document.getElementById('outside');
  if (!call?.showModal) return;
  const cord = call.querySelector('#cord63');
  const tip = call.querySelector('#tip63');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame, audio, opener;

  function stop() {
    cancelAnimationFrame(frame);
    if (audio) audio.close().catch(() => {});
    audio = null;
  }

  // Two mechanical contacts followed by a short band-limited burst of static.
  function clickAndSquelch() {
    if (audio?.state !== 'running' || document.hidden) return;
    const rate = audio.sampleRate;
    const clip = audio.createBuffer(1, Math.ceil(rate * 0.28), rate);
    const samples = clip.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      const t = i / rate;
      const noise = Math.random() * 2 - 1;
      const click = Math.exp(-t * 185) + (t > .045 ? .7 * Math.exp(-190 * (t - .045)) : 0);
      const hiss = t < .065 ? 0 : Math.sin(Math.PI * (t - .065) / .215) ** 2;
      samples[i] = click * (.32 * noise + .18 * Math.sin(4200 * t)) + .065 * hiss * noise;
    }
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1650;
    filter.Q.value = .8;
    source.buffer = clip;
    source.connect(filter).connect(audio.destination);
    source.start();
  }

  function draw(t) {
    // Lift the free plug, seat it below Citywalker, then let the slack settle.
    const u = Math.max(0, Math.min(1, (t - 950) / 780));
    const progress = u * u * (3 - 2 * u);
    const lift = u === 1 ? 0 : Math.sin(progress * Math.PI);
    const x = 225 + 225 * progress;
    const y = 59 - 29 * progress - 22 * lift;
    const s = Math.max(0, t - 1730);
    const sag = 102 + 2 * progress + 7 * Math.exp(-s / 140) * Math.sin(s / 48);
    cord.setAttribute('d', `M150 30 C150 ${sag} ${x - 90 * lift} ${sag} ${x} ${y}`);
    tip.setAttribute('transform', `translate(${x} ${y}) rotate(${28 * lift})`);
    tip.firstElementChild.style.visibility = u === 1 ? 'hidden' : 'visible';
  }

  function connect(withSound) {
    stop();
    call.classList.remove('connected');
    if (motion.matches || document.hidden) {
      draw(3000);
      call.classList.add('connected');
      return;
    }
    // A film owns the sound while it plays. The call also works silently.
    if (withSound && !document.querySelector('#panel[open]') && window.AudioContext) {
      try {
        audio = new AudioContext();
        audio.resume().catch(() => {});
      } catch { /* Sound is optional. */ }
    }
    const start = performance.now();
    function tick() {
      if (!call.open) return;
      const t = motion.matches ? 3000 : performance.now() - start;
      draw(t);
      if (t >= 1730 && !call.classList.contains('connected')) {
        call.classList.add('connected');
        if (t < 1950) clickAndSquelch();
      }
      if (t < 2450) frame = requestAnimationFrame(tick);
      else stop();
    }
    tick();
  }

  function answer(button) {
    opener = button;
    call.showModal();
    call.scrollTop = 0;
    connect(Boolean(button));
  }
  for (const button of document.querySelectorAll('.log-off')) {
    button.hidden = false;
    button.addEventListener('click', () => answer(button));
  }
  call.querySelector('[data-hangup]').onclick = () => call.close();
  call.querySelector('[data-replay]').onclick = () => connect(true);
  // Leave Escape to the native modal. Don't pass it through to the tucked film.
  call.addEventListener('keydown', event => event.stopPropagation());
  call.addEventListener('click', event => {
    if (event.target !== call) return;
    const b = call.getBoundingClientRect();
    if (event.clientX < b.left || event.clientX > b.right ||
        event.clientY < b.top || event.clientY > b.bottom) call.close();
  });
  call.addEventListener('close', () => {
    if (call.open) return;
    stop();
    if (location.hash === '#log-off') {
      history.replaceState(history.state, '', location.href.split('#')[0]);
    }
    const target = opener || document.querySelector('#nav .log-off');
    const visible = target.getClientRects().length ? target : document.getElementById('menu');
    visible.focus({preventScroll:true});
  });
  call.querySelector('a').addEventListener('click', () => call.close());
  // A shared link opens silently. Only a user gesture can play the sound.
  function sharedCall() {
    if (location.hash === '#log-off' && !document.querySelector('dialog[open]')) answer(null);
  }
  window.addEventListener('hashchange', sharedCall);
  sharedCall();
})();
