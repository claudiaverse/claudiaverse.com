/* ClaudiaVerse Studio. Timings are whole frames at 25 fps. No network calls. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const fps = 25;
  const pad = n => String(n).padStart(2, '0');
  const clamp = (n, hi) => Math.min(hi, Math.max(0, n));
  const stamp = f => pad(Math.floor(f / 1500)) + ':' + pad(Math.floor(f / fps) % 60) + '.' + pad((f % fps) * 4);
  const frame = s => {
    const m = /^(?:(\d+):)?(\d+)(?:\.(\d{1,3}))?$/.exec(s.trim());
    if (!m || (m[1] && Number(m[2]) > 59)) return NaN;
    return Math.round((Number(m[1] || 0) * 60 + Number(m[2] + '.' + (m[3] || '0'))) * fps);
  };
  const button = (text, label, action, cls) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.setAttribute('aria-label', label);
    b.className = cls;
    b.onclick = action;
    return b;
  };

  // A / B / A, three locked stills. Only the edit changes.
  const cuts = [...document.querySelectorAll('[data-cut]')];
  const captions = ['Who’s she looking at?', 'Somebody hears the song.', 'Same glance. Different story.'];
  let timer = 0, elapsed = 0, started = 0;
  function show(t) {
    elapsed = Math.min(12, t);
    const n = Math.min(2, Math.floor(elapsed / 4));
    $('reverse').hidden = n !== 1;
    $('reading').textContent = captions[n];
    $('clock').textContent = '00:' + pad(Math.floor(elapsed)) + ':' + pad(Math.floor(elapsed * fps) % fps);
    cuts.forEach((b, i) => {
      b.classList.toggle('selected', n === i);
      b.setAttribute('aria-pressed', String(n === i));
      b.style.setProperty('--fill', clamp((elapsed - i * 4) * 25, 100) + '%');
    });
  }
  function stop() {
    cancelAnimationFrame(timer);
    timer = 0;
    $('play').textContent = '▶';
    $('play').setAttribute('aria-label', elapsed >= 12 ? 'Replay the silent example' : 'Play the silent example');
  }
  function tick(now) {
    show(Math.max(0, (now - started) / 1000));
    if (elapsed >= 12) stop();
    else timer = requestAnimationFrame(tick);
  }
  $('play').onclick = () => {
    if (timer) return stop();
    started = performance.now() - (elapsed >= 12 ? 0 : elapsed * 1000);
    $('play').textContent = 'Ⅱ';
    $('play').setAttribute('aria-label', 'Pause the silent example');
    timer = requestAnimationFrame(tick);
  };
  cuts.forEach((b, i) => b.onclick = () => { show(i * 4); stop(); });
  show(0);
  document.querySelector('.demoControls').hidden = false;

  // Rows end on the first frame of the next shot. An insert keeps existing IDs.
  const states = ['Plan', 'Still OK', 'Take OK', 'Repair'];
  const example = [
    [4, 'Look past the mic. Hold.'], [8, 'Cut to the listener by the train window.'],
    [12, 'Return to the very same glance.']
  ];
  const story = [
    [24, 'Studio lamp and train signal.'], [68, 'Dedicate the song to an empty chair.'],
    [100, 'One earbud. She hears the dedication.'], [154, 'The doors open. She stays.'],
    [198, 'Thumb above the call button.'], [276, 'The mic turns toward the phone.'],
    [300, 'Train leaves. Empty chair. Credits.']
  ];
  const make = pairs => pairs.map(([sec, note], i) => ({id: i + 1, end: Math.round(sec * fps), note, status: states[0]}));
  let shots = make(example);
  let cursor = 0, current = -1, dirty = false, previous = null, audioURL = '', nextId = 4;
  const music = $('song'), bar = $('playhead');
  const label = s => 'S' + pad(s.id) + '.png';
  const total = () => shots[shots.length - 1].end;
  const warn = s => { $('note').textContent = s; };
  const confirmLoss = () => !dirty || window.confirm('Replace unsaved shot notes and cuts? Cancel to save them first.');
  const touch = () => { dirty = true; warn('Changes in this tab. Save a list before leaving.'); };
  const boundaries = i => i ? shots[i - 1].end : 0;
  function head(f) {
    cursor = clamp(Math.round(f), total() - 1);
    bar.value = cursor;
    const i = shots.findIndex(s => s.end > cursor);
    if (i !== current) {
      $('rows').children[current]?.classList.remove('current');
      $('rows').children[i]?.classList.add('current');
      current = i;
    }
    const readout = stamp(cursor) + ' / ' + stamp(total()) + ' · S' + pad(shots[i].id);
    $('pos').textContent = readout;
    bar.setAttribute('aria-valuetext', readout);
  }
  function jump(f) {
    head(f);
    if (audioURL) music.currentTime = cursor / fps;
  }
  function remember() {
    previous = JSON.stringify(shots);
    $('undo').disabled = false;
  }
  function revise() {
    touch();
    paint();
  }
  function moveEnd(i, input) {
    const end = frame(input.value);
    const s = shots[i];
    if (!Number.isInteger(end) || end <= boundaries(i) || end >= shots[i + 1].end) {
      input.value = stamp(s.end);
      warn('Enter minutes:seconds or seconds between the neighbouring cuts. Previous timing restored.');
    } else if (end !== s.end) {
      remember();
      s.end = end;
      revise();
    } else input.value = stamp(end);
  }
  function merge(i) {
    if (i === 0) return;
    remember();
    shots[i - 1].end = shots[i].end;
    shots.splice(i, 1);
    revise();
    warn('Merged into the preceding shot. Undo cut restores the removed row.');
  }
  function paint() {
    current = -1;
    progress();
    bar.max = total() - 1;
    $('rows').replaceChildren();
    $('segments').replaceChildren();
    shots.forEach((s, i) => {
      const seg = document.createElement('span');
      seg.style.flex = String(s.end - boundaries(i));
      $('segments').append(seg);
      const row = document.createElement('div');
      row.className = 'entry';
      const name = label(s);
      const go = button(name, 'Jump to ' + name + ' at ' + stamp(boundaries(i)), () => jump(boundaries(i)), 'shot');
      const time = document.createElement('input');
      time.value = stamp(s.end);
      time.setAttribute('aria-label', name + ' ends at minutes:seconds');
      time.title = 'End time in minutes:seconds or seconds';
      time.readOnly = i === shots.length - 1;
      if (time.readOnly) time.title = 'End of the recording';
      time.onchange = () => moveEnd(i, time);
      time.onkeydown = e => { if (e.key === 'Enter') time.blur(); };
      const notes = document.createElement('textarea');
      notes.rows = 2;
      notes.maxLength = 2000;
      notes.setAttribute('aria-label', name + ' action and take notes');
      notes.placeholder = 'What changes in this shot?';
      notes.value = s.note;
      notes.oninput = () => { s.note = notes.value; editedNote(); };
      const status = document.createElement('select');
      status.setAttribute('aria-label', name + ' decision');
      states.forEach(t => status.add(new Option(t, t)));
      status.value = s.status;
      status.onchange = () => { s.status = status.value; progress(); editedNote(); };
      const del = button('×', 'Merge ' + name + ' into previous shot', () => merge(i), 'remove');
      del.disabled = i === 0;
      del.title = i ? 'Merge into preceding shot' : 'First shot';
      row.append(go, time, notes, status, del);
      $('rows').append(row);
    });
    $('command').textContent = 'ffmpeg -n -f concat -safe 1 -i cut.ffconcat -i mix.wav -map 0:v:0 -map 1:a:0 -vf fps=25,format=yuv420p -t ' + (total()/fps).toFixed(2) + ' -c:v libx264 -c:a aac -b:a 192k rough.mp4';
    $('copied').textContent = '';
    head(cursor);
  }
  function progress() {
    const n = status => shots.filter(s => s.status === status).length;
    $('progress').textContent = shots.length + (shots.length === 1 ? ' shot' : ' shots') +
      ' · ' + n('Plan') + ' planned · ' + n('Still OK') + ' stills OK · ' + n('Take OK') + ' takes OK · ' + n('Repair') + ' to fix';
  }
  function editedNote() {
    // Never discard later typing with a timing undo.
    if (previous) {
      const before = JSON.parse(previous);
      for (const s of before) {
        const now = shots.find(x => x.id === s.id);
        if (now) { s.note = now.note; s.status = now.status; }
      }
      previous = JSON.stringify(before);
    }
    if (!dirty || !$('note').textContent.startsWith('Changes')) touch();
  }
  $('undo').onclick = () => {
    if (!previous) return;
    const before = JSON.parse(previous);
    if (shots.some(s => !before.some(b => b.id === s.id) && (s.note || s.status !== states[0])) &&
        !window.confirm('Undoing the split will also remove its new notes. Continue?')) return;
    shots = before;
    previous = null;
    $('undo').disabled = true;
    revise();
  };
  $('split').onclick = () => {
    if (audioURL) head(music.currentTime * fps);
    if (shots.length >= 500) return warn('This list has reached 500 shots.');
    if (boundaries(current) === cursor) return warn('There’s already a cut here. Move the playhead between two cuts.');
    const s = shots[current];
    remember();
    shots.splice(current + 1, 0, {id:nextId++, end:s.end, note:'', status:states[0]});
    s.end = cursor;
    revise();
  };
  bar.oninput = () => jump(Number(bar.value));
  music.ontimeupdate = () => { if (audioURL) head(music.currentTime * fps); };
  function replace(rows, name, url = '') {
    music.pause();
    if (audioURL) URL.revokeObjectURL(audioURL);
    audioURL = url;
    music.hidden = !url;
    if (url) music.src = url;
    else { music.removeAttribute('src'); music.load(); }
    shots = rows;
    nextId = Math.max(...rows.map(s => s.id)) + 1;
    previous = null;
    $('undo').disabled = true;
    dirty = false;
    cursor = 0;
    $('source').textContent = name + ' · 25 fps';
    paint();
    warn('Drag or play, then cut. Edit an end time to move a cut. Tap a filename to jump. × merges into the row above.');
  }
  const sample = (data, name) => replace(make(data), name + ' · silent');
  $('demo12').onclick = () => { if (confirmLoss()) sample(example, '12 second study'); };
  $('demo300').onclick = () => { if (confirmLoss()) sample(story, 'Five minute story'); };
  $('clear').onclick = () => {
    if (!window.confirm('Clear all shots and notes? This keeps the current duration and any connected recording.')) return;
    remember();
    shots = [{id:nextId++, end:total(), note:'', status:states[0]}];
    music.pause();
    cursor = 0;
    revise();
    jump(0);
  };
  $('choose').onclick = () => $('track').click();
  $('track').onchange = () => {
    const file = $('track').files[0];
    if (!file) return;
    $('track').value = '';
    const url = URL.createObjectURL(file);
    const probe = new Audio();
    probe.preload = 'metadata';
    $('choose').disabled = true;
    function fail() {
      URL.revokeObjectURL(url);
      $('choose').disabled = false;
      warn('Choose a playable recording between 1 second and 3 hours. Try a WAV or MP3.');
    }
    probe.onerror = fail;
    probe.onloadedmetadata = () => {
      probe.onerror = null;
      $('choose').disabled = false;
      const n = Math.round(probe.duration * fps);
      if (!Number.isFinite(n) || n < fps || n > 10800 * fps) return fail();
      if (n === total()) {
        const unsaved = dirty;
        replace(shots, file.name, url);
        dirty = unsaved;
        warn('Shots retained. Check the take and timing against this recording before saving.');
        return;
      }
      if (!confirmLoss()) return URL.revokeObjectURL(url);
      replace(make([[n/fps, '']]), file.name, url);
    };
    probe.src = url;
  };
  function download(name, data, type) {
    const url = URL.createObjectURL(new Blob([data], {type}));
    const a = document.createElement('a');
    a.download = name;
    a.href = url;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  $('save').onclick = () => {
    download('studio.json', JSON.stringify({format:'ClaudiaVerse-1', fps, shots}, null, 2), 'application/json');
    dirty = false;
    warn('Save requested. Check for studio.json in your downloads. Keep the mix alongside it.');
  };
  $('load').onclick = () => $('upload').click();
  $('upload').onchange = async () => {
    const file = $('upload').files[0];
    if (!file) return;
    $('upload').value = '';
    try {
      if (file.size > 5000000) throw Error();
      const data = JSON.parse(await file.text());
      const seen = new Set();
      if (data.format !== 'ClaudiaVerse-1' || data.fps !== fps || !Array.isArray(data.shots) ||
          !data.shots.length || data.shots.length > 500) throw Error();
      const rows = data.shots.map(({id,end,note,status}, i) => {
        if (!Number.isInteger(id) || seen.has(id) || id < 1 || id > 100000000 ||
            !Number.isInteger(end) || end <= (i ? data.shots[i-1].end : 0) || end > 10800*fps ||
            typeof note !== 'string' || note.length > 2000 || !states.includes(status)) throw Error();
        seen.add(id);
        return {id,end,note,status};
      });
      if (confirmLoss()) replace(rows, file.name + ' · reconnect the matching mix');
    } catch {
      warn('Could not open that list. Use a valid Studio JSON file. Current shots are unchanged.');
    }
  };
  $('csv').onclick = () => {
    const quote = text => {
      const s = String(text);
      return '"' + (/^[\s\u0000-\u001f]*[=+@\-]/.test(s) ? "'" : '') + s.replaceAll('"','""') + '"';
    };
    const rows = shots.map((s,i) => [label(s), stamp(boundaries(i)), stamp(s.end),
      boundaries(i), s.end, s.status, s.note].map(quote).join(','));
    download('shots.csv', '\uFEFFfile,in,out,in_frame,out_exclusive_25fps,decision,note\r\n' + rows.join('\r\n'), 'text/csv;charset=utf-8');
  };
  $('concat').onclick = () => {
    const items = shots.map((s,i) => "file '" + label(s) + "'\nduration " + ((s.end - boundaries(i))/fps).toFixed(2));
    download('cut.ffconcat', 'ffconcat version 1.0\n' + items.join('\n') + "\nfile '" + label(shots[shots.length-1]) + "'\n", 'text/plain');
    $('render').open = true;
    warn('Place cut.ffconcat beside your own PNGs and mix.wav. Use the MP4 instructions below.');
  };
  if (navigator.clipboard?.writeText) {
    $('copy').hidden = false;
    $('copy').onclick = async () => {
      try {
        await navigator.clipboard.writeText($('command').textContent);
        $('copied').textContent = 'Copied';
      } catch {
        $('copied').textContent = 'Select and copy the line above.';
      }
    };
  }
  $('editor').hidden = false;
  sample(example, '12 second study');
  const price = new Intl.NumberFormat('en-US',{style:'currency', currency:'USD'});
  function calculate() {
    const [spent,kept,sec,minutes,other,count] = ['spend','kept','new','length','fixed','films'].map(k => $(k).valueAsNumber);
    const target = $('estimate');
    if (!$('budget').checkValidity()) {
      target.textContent = 'Check each field. Enter positive lengths and a whole number of films.';
      return;
    }
    if (sec > minutes * 60 + 1e-7) {
      target.textContent = 'New footage exceeds the song length. Enter the unique seconds used in the final cut.';
      return;
    }
    const cost = spent / kept * sec + other;
    const top = document.createElement('b');
    top.textContent = price.format(cost) + ' per film';
    target.replaceChildren(top, price.format(spent/kept) + ' per usable second · ' +
      price.format(cost/minutes) + ' per finished minute · ' + price.format(cost*count) + ' total');
  }
  $('budget').onsubmit = e => e.preventDefault();
  $('budget').oninput = calculate;
  $('budget').hidden = false;
  calculate();
})();
