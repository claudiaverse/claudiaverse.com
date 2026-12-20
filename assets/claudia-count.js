/* One public count, two front doors. Each number must be strictly exceeded. */
(() => {
  'use strict';
  const root = document.querySelector('[data-claudia-tally]');
  if (!root) return;
  const find = key => root.querySelector('[data-cc-' + key + ']');
  const format = n => n.toLocaleString('en-US');
  const dates = new Intl.DateTimeFormat('en-GB', {timeZone:'UTC',day:'numeric',month:'short',year:'numeric'});
  const checked = find('date');
  let last = Date.parse(checked.dateTime);
  function milestones(n) {
    const step = n > 1000 ? 1000 : 100;
    const top = Math.floor((n - 1) / step) * step;
    const marks = [];
    for (let t = Math.max(step, top - 8 * step); t <= top; t += step) marks.push(t);
    if (step === 1000 && top === 1000) marks.unshift(500);
    return marks;
  }
  function paint(data) {
    const {version, total, astraOnly} = data || {};
    const at = Date.parse(data?.checked);
    if (version !== 1 || !Number.isSafeInteger(total) || total < 1 ||
        !Number.isSafeInteger(astraOnly) || astraOnly < 0 || astraOnly > total ||
        !Number.isFinite(at) || at < last || at > Date.now() + 300000) return;
    last = at;
    const marks = milestones(total);
    const head = find('steps');
    const nodes = [];
    if (marks.length) nodes.push('Over ');
    for (const value of marks.slice(0,-1)) {
      const crossed = document.createElement('s');
      crossed.textContent = format(value);
      nodes.push(crossed, ' ');
    }
    const current = document.createElement('strong');
    current.textContent = format(marks.at(-1) || total);
    nodes.push(current, total === 1 ? ' Claudia video!' : ' Claudia videos!');
    head.replaceChildren(...nodes);
    find('total').textContent = format(total);
    find('spoken').textContent = format(total) + ' verified Claudia videos on YouTube. How we count.';
    find('astra').textContent = format(astraOnly);
    find('target').textContent = total > 9000 ? 'IT’S OVER 9,000!' :
      format(9001 - total) + ' more until we can yell “OVER 9,000!”';
    root.classList.toggle('cc-burst', total > 9000);
    checked.dateTime = data.checked;
    checked.textContent = dates.format(at);
  }
  let lastRequest = 0;
  async function refresh() {
    if (document.hidden || Date.now() - lastRequest < 3600000) return;
    lastRequest = Date.now();
    try {
      const res = await fetch(root.dataset.claudiaTally,
        {cache:'no-cache', credentials:'omit', referrerPolicy:'no-referrer'});
      if (res.ok) paint(await res.json());
    } catch { /* Keep the last dated reading if the directory is offline. */ }
  }
  if (location.protocol === 'https:' || location.protocol === 'http:') {
    refresh();
    document.addEventListener('visibilitychange', refresh);
    setInterval(refresh, 3600000);
  }
})();
