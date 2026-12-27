(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const poses = [
    ['Step', 'Gene strides right, toe up and trailing heel high.', 'A long coat flies open as Gene strides past a car carrying flowers.', 'Watch the space between his boots. Even with the coat flying out, the long stride gives him away.'],
    ['Look back', 'Gene looks over his shoulder in mid-stride.', 'A woman on her way into a lounge glances back.', 'This time somebody else gets the look. The cut suggests a reply, even though we never see the two share a room.'],
    ['Sink', 'Gene bends his knees and lets his hands drop to his shins.', 'He sings towards the round window of a dryer.', 'His eyes stay up as his hands drop. He gets low enough to sing the dryer a duet.'],
    ['Hang', 'Gene leans back with knees bent and arms slack.', 'Beside a pool table he tips back with his cue low.', 'The belt comes forward and the shoulders fall behind it. A missed shot could look magnificent.'],
    ['Elbow', 'His right elbow sticks out with the wrist low.', 'Gene raises one bent arm on the dance floor.', 'The wrist changes height. The corner of the elbow survives the change of shirt and room.'],
    ['Open', get('stage').alt, get('room').alt, 'His arms fill the curtain. In the lime shirt, one hand nearly touches the lens.'],
    ['Choose', 'Boots together, hands behind his back, Gene looks to one side.', 'A woman seated at the front looks up at Gene onstage.', 'He puts both hands out of sight. Follow his gaze. In the room, a guest has already looked up.'],
    ['Offer', 'Gene bows, reaching one palm forward.', 'Gene offers the microphone to a laughing silver-haired guest in gold.', 'The empty right palm becomes a hand holding a microphone. The guest gets the line.']
  ];
  let count = 6;
  let timer = null;
  let playing = null;
  const buttons = poses.map(([title], i) => {
    const button = document.createElement('button');
    button.textContent = i + 1;
    button.setAttribute('aria-label', (i + 1) + ' · ' + title);
    button.onclick = () => { stop(); show(i + 1); };
    get('beats').append(button);
    return button;
  });
  function show(n) {
    count = n;
    const held = n === 7 && get('hold').checked;
    const left = held ? 6 : n;
    get('stage').src = 'stage' + left + '.jpg';
    get('stage').alt = poses[left - 1][1];
    get('room').src = 'room' + n + '.jpg';
    get('room').alt = poses[n - 1][2];
    get('when').textContent = (held ? 'Held ' : '') + (10 + (left - 1) / 2).toFixed(2) + 's';
    get('then').textContent = (14 + (n - 1) / 2).toFixed(2) + 's';
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i + 1 === n)));
    const heading = document.createElement('b');
    heading.textContent = n + ' · ' + (held ? 'Hold' : poses[n - 1][0]);
    get('note').replaceChildren(heading, held ?
      'The guest looks up while Gene still has his arms wide. Does the next bow feel as personal?' : poses[n - 1][3]);
  }
  function stop() {
    clearTimeout(timer);
    if (playing) playing.textContent = playing === get('end') ? 'Play 6–8' : 'Play all 8';
    playing = null;
    get('note').setAttribute('aria-live', 'polite');
  }
  function play(button, start) {
    const wasPlaying = playing === button;
    stop();
    if (wasPlaying) return;
    playing = button;
    button.textContent = 'Stop';
    get('note').setAttribute('aria-live', 'off');
    function advance(n) {
      show(n);
      timer = setTimeout(() => n === 8 ? stop() : advance(n + 1), get('slow').checked ? 1000 : 500);
    }
    advance(start);
  }
  get('hold').onchange = () => { stop(); show(7); };
  get('end').onclick = () => play(get('end'), 6);
  get('all').onclick = () => play(get('all'), 1);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  show(count);
  get('controls').hidden = false;
  const images = poses.flatMap((_, i) => ['stage', 'room'].map(name => {
    const image = new Image();
    image.src = name + (i + 1) + '.jpg';
    return image.decode();
  }));
  const players = [get('all'), get('end')];
  players.forEach(button => button.disabled = true);
  Promise.all(images).then(() => players.forEach(button => button.disabled = false))
    .catch(() => { get('note').textContent = 'Some pictures could not load. Reload the page to play the full sequence.'; });
})();
