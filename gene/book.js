(() => {
  const $ = s => document.querySelector(s);
  const menu = $('header details');
  document.addEventListener('click', e => {
    if (!menu.contains(e.target) || e.target.closest('nav a')) menu.open = false;
  });
  document.addEventListener('keydown', e => {
    if (menu.open && e.key === 'Escape') {
      menu.open = false;
      $('summary').focus();
    }
  });
  menu.addEventListener('focusout', e => {
    if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false;
  });

  const copy = $('#copy');
  if (navigator.clipboard) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText($('#prompt').textContent);
        $('#copied').textContent = 'Copied';
      } catch {
        const selection = window.getSelection();
        selection.selectAllChildren($('#prompt'));
        $('#copied').textContent = 'Select Copy';
      }
    });
  }

  // The printed list doubles as the complete rehearsal when scripts are off.
  const poses = [...document.querySelectorAll('.beats li')];
  const play = $('#play'), speed = $('#speed'), sheet = $('#sheet');
  const shots = [], keys = [];
  let index = 0, timer;
  function show(n) {
    index = n;
    const item = poses[n];
    shots.forEach((shot, i) => {
      shot.hidden = i !== n;
      keys[i].setAttribute('aria-pressed', String(i === n));
    });
    $('.cue').replaceChildren(item.querySelector('h3').cloneNode(true), item.querySelector('p').cloneNode(true));
  }
  function pause() {
    clearTimeout(timer);
    timer = null;
    play.textContent = (index === 0 || index === 7) ? 'Play all eight' : 'Resume';
    $('.cue').setAttribute('aria-live', 'polite');
  }
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (index === 7) { pause(); return; }
      show(index + 1);
      schedule();
    }, Number(speed.value));
  }
  poses.forEach((item, n) => {
    const shot = item.querySelector('.pose').cloneNode(true);
    $('.frame').append(shot);
    shots.push(shot);
    const key = document.createElement('button');
    key.type = 'button';
    key.textContent = String(n + 1);
    key.setAttribute('aria-label',item.querySelector('h3').textContent);
    key.addEventListener('click', () => { show(n); pause(); });
    $('.keys').append(key);
    keys.push(key);
  });
  const load = () => shots.forEach(shot => { shot.querySelector('img').loading = 'eager'; });
  if (window.IntersectionObserver) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { load(); observer.disconnect(); }
    }, {rootMargin:'900px'});
    observer.observe($('#p8'));
  } else load();
  play.addEventListener('click', () => {
    if (timer) { pause(); return; }
    if (index === 7) show(0);
    play.textContent = 'Pause';
    $('.cue').setAttribute('aria-live','off');
    schedule();
  });
  speed.addEventListener('change', () => { if (timer) schedule(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  sheet.addEventListener('click', () => {
    pause();
    const list = $('.beats');
    list.hidden = !list.hidden;
    sheet.setAttribute('aria-expanded',String(!list.hidden));
    sheet.textContent = list.hidden ? 'See all eight poses ↓' : 'Hide the poses ↑';
  });
  show(0);
  $('.rehearsal').prepend($('.practice'));
  $('.beats').hidden = true;
  $('.practice').hidden = false;
})();
