/* Deckwave instruments · AGPL-3.0. One file, no engine or player required.
   The four original panel drawings are shared by the dashboard and embeds.
   See docs/HOUSE.md for the recording format and mounting contract. */
window.DWMETERS = (function () {
'use strict';
const drawers = Object.create(null);
const names = {spectrum:'Spectrum analyzer', vu:'VU · 300ms', chroma:'Pitch classes', scope:'Oscilloscope'};
const DWP_col = (l, a) => (window.DWREGISTER && window.DWREGISTER.col(l, a)) || null;
const DWP_PITCH = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

drawers.spectrum = function (c, w, h, T, D) {
  c.fillStyle = T.bg; c.fillRect(0, 0, w, h); if (!D.freq) return;
  const n = Math.max(16, Math.floor(w / 9)), bw = w / n;
  for (let i = 0; i < n; i++) {
    const lo = Math.floor(Math.pow(i / n, 2.2) * D.freq.length);
    const hb = Math.max(lo + 1, Math.floor(Math.pow((i + 1) / n, 2.2) * D.freq.length));
    let m = 0; for (let j = lo; j < hb; j++) m = Math.max(m, D.freq[j]);
    const bh = (m / 255) * (h - 3);
    const gr = c.createLinearGradient(0, h, 0, h - bh);
    gr.addColorStop(0, DWP_col(52) || T.ac2); gr.addColorStop(1, DWP_col(72) || T.ac);
    c.fillStyle = gr; T.g(c, DWP_col(52) || T.ac2, 7);
    c.fillRect(i * bw + 1, h - bh, bw - 2, bh);
  }
  c.shadowBlur = 0;
};

drawers.chroma = function (c, w, h, T, D) {
  c.fillStyle = T.bg; c.fillRect(0, 0, w, h); if (!D.freq) return;
  const b = new Float32Array(12), N = D.freq.length * 2;
  for (let i = 1; i < D.freq.length; i++) {
    const f = i * 44100 / N;
    if (f < 55 || f > 5000) continue;
    b[((Math.round(69 + 12 * Math.log2(f / 440)) % 12) + 12) % 12] += D.freq[i] / 255;
  }
  let mx = 0; for (const v of b) mx = Math.max(mx, v);
  const cx = w / 2, cy = h / 2, r = Math.min(w, h) / 2 - 13;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2, v = mx ? b[i] / mx : 0;
    c.strokeStyle = T.line; c.lineWidth = 1; c.beginPath(); c.moveTo(cx, cy);
    c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); c.stroke();
    if (v > .12) {
      const k = v > .6 ? (DWP_col(58) || T.ac2) : (DWP_col(70) || T.ac);
      c.strokeStyle = k; c.lineWidth = 3; T.g(c, k, 10); c.beginPath(); c.moveTo(cx, cy);
      c.lineTo(cx + Math.cos(a) * r * v, cy + Math.sin(a) * r * v); c.stroke(); c.shadowBlur = 0;
    }
    c.fillStyle = v > .5 ? (DWP_col(75) || T.ac) : T.dim;
    c.font = '9px ' + T.fn; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(DWP_PITCH[i], cx + Math.cos(a) * (r + 8), cy + Math.sin(a) * (r + 8));
  }
};

drawers.scope = function (c, w, h, T, D) {
  c.fillStyle = T.bg; c.fillRect(0, 0, w, h);
  if (!D.wave) {
    c.strokeStyle = T.line; c.beginPath();
    c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); return;
  }
  const k = DWP_col(62) || T.ac; c.strokeStyle = k; c.lineWidth = 1.5; T.g(c, k, 9);
  c.beginPath(); const s = D.wave.length / w;
  for (let x = 0; x < w; x++) {
    const v = (D.wave[Math.floor(x * s)] - 128) / 128;
    const y = h / 2 + v * (h / 2 - 3); x ? c.lineTo(x, y) : c.moveTo(x, y);
  }
  c.stroke(); c.shadowBlur = 0;
};

drawers.vu = function (c, w, h, T, D) {
  c.fillStyle = T.bg; c.fillRect(0, 0, w, h);
  const s = D.vu; if (!s) return;
  const cx = w / 2, cy = h * .92, r = Math.min(w / 2, h) * .86;
  c.strokeStyle = T.line; c.lineWidth = 1;
  c.beginPath(); c.arc(cx, cy, r, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 1.15 + (i / 10) * Math.PI * .7, over = i > 7;
    c.strokeStyle = over ? T.bad : T.dim; c.lineWidth = over ? 1.6 : 1;
    c.beginPath(); c.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    c.lineTo(cx + Math.cos(a) * r * .88, cy + Math.sin(a) * r * .88); c.stroke();
  }
  const needle = function (v, pk, off, k) {
    const a = Math.PI * 1.15 + Math.min(1, v) * Math.PI * .7;
    c.strokeStyle = k; c.lineWidth = 2; T.g(c, k, 9);
    c.beginPath(); c.moveTo(cx + off, cy);
    c.lineTo(cx + off + Math.cos(a) * r * .82, cy + Math.sin(a) * r * .82);
    c.stroke(); c.shadowBlur = 0;
    const pa = Math.PI * 1.15 + Math.min(1, pk) * Math.PI * .7;
    c.fillStyle = k; c.beginPath();
    c.arc(cx + off + Math.cos(pa) * r * .9, cy + Math.sin(pa) * r * .9, 2, 0, 7); c.fill();
  };
  needle(s.L, s.pkL, -w * .012, DWP_col(68) || T.ac);
  needle(s.R, s.pkR, w * .012, DWP_col(56) || T.ac2);
  c.fillStyle = T.dim; c.font = '7.5px ' + T.fn; c.textAlign = 'center';
  c.fillText('VU', cx, h - 2);
};

function decode(data, id=data?.id) {
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{11}$/.test(id) || data?.id !== id || data.fps !== 25 ||
      !Number.isFinite(data.duration) || !(data.duration > 0 && data.duration <= 3600) || typeof data.bytes !== 'string') return null;
  const stride = 294, n = Math.ceil(data.duration * data.fps);
  if (data.bytes.length !== 4 * Math.ceil(n * stride / 3)) return null;
  let bytes;
  try { bytes = Uint8Array.from(atob(data.bytes), c => c.charCodeAt(0)); } catch (_) { return null; }
  if (bytes.length !== n * stride) return null;
  const peaks = Uint8Array.from({length:n}, (_,i) => bytes[(i+1)*stride-1]);
  let previous, sample;
  return { id, duration:data.duration, peaks, frame(t) {
    if (!Number.isFinite(t) || t < 0 || t >= data.duration) return null;
    const offset = Math.floor(t * data.fps) * stride;
    if (offset === previous) return sample;
    previous = offset;
    // 44.1 kHz, 2048-point Blackman FFT. Preserve every pitch-class
    // input through 5 kHz. Above bin 239 use maxima in bands of 16.
    const freq = new Uint8Array(1024);
    freq.set(bytes.subarray(offset, offset + 240));
    for (let i = 0; i < 49; i++) freq.fill(bytes[offset+240+i],240+i*16,256+i*16);
    const [L,R,pkL,pkR] = Array.from(bytes.subarray(offset+289,offset+293), v => v/255);
    sample = {freq,vu:{L,R,pkL,pkR}};
    return sample;
  }};
}

// A host can render one instrument directly into a composition, or mount
// a responsive row. There is no internal clock. Draw only the supplied frame.
const defaults = Object.freeze({
  bg:'#04010f', ac:'#22e8ff', ac2:'#ff2d95', dim:'#7d6eb0', line:'#22125c',
  bad:'#ff5470', fn:'ui-monospace, Menlo, monospace',
  g(c,ink,blur) { c.shadowBlur=blur; c.shadowColor=ink; }
});
function draw(id, ctx, width, height, sample, theme=defaults) {
  if (!Object.hasOwn(drawers,id)) throw new RangeError('Unknown DECKWAVE.FM instrument: '+id);
  ctx.save();
  try { drawers[id](ctx,width,height,theme,sample || {}); }
  finally { ctx.restore(); }
}
function mount(host, {panels=['spectrum','vu','chroma'], theme={}, labels=true}={}) {
  if (!Array.isArray(panels) || !panels.length || panels.some(k=>!Object.hasOwn(drawers,k)))
    throw new RangeError('Choose spectrum, vu, chroma or scope.');
  const colors={...defaults,...theme};
  const root=document.createElement('div');
  root.style.cssText='display:grid;gap:1px;min-width:0;height:100%;grid-template-columns:repeat('+panels.length+', minmax(0,1fr))';
  const cells=panels.map(id=>{
    const cell=document.createElement('div'), cv=document.createElement('canvas');
    cell.style.cssText='min-width:0;min-height:0;display:flex;flex-flow:column;overflow:hidden';
    cell.style.background=colors.bg;
    cell.dataset.instrument=id;
    const title = names[id];
    if(labels){
      const text=document.createElement('span');
      text.textContent=title.toUpperCase();
      text.style.cssText='font-size:10px;letter-spacing:.13em;padding:8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:none';
      text.style.fontFamily=colors.fn; text.style.color=colors.ac;
      cell.append(text);
    }
    cv.setAttribute('role','img'); cv.setAttribute('aria-label',title);
    cv.style.cssText='width:100%;min-height:0;height:0;flex:1;display:block';
    cell.append(cv); root.append(cell);
    return {id,cv,ctx:cv.getContext('2d')};
  });
  host.append(root);
  let current=null,disposed=false;
  function paint() {
    if(disposed) return;
    const ratio=window.devicePixelRatio || 1;
    for (const {id,cv,ctx} of cells) {
      const w=cv.clientWidth,h=cv.clientHeight;
      if (w<2 || h<2) continue;
      if(cv.width!==Math.round(w*ratio)) cv.width=Math.round(w*ratio);
      if(cv.height!==Math.round(h*ratio)) cv.height=Math.round(h*ratio);
      ctx.setTransform(cv.width/w,0,0,cv.height/h,0,0);
      draw(id,ctx,w,h,current,colors);
    }
  }
  const observer=new ResizeObserver(paint);
  observer.observe(root);
  paint();
  return {
    render(sample) { if(!disposed) { current=sample || null; paint(); } },
    destroy() { disposed=true; observer.disconnect(); root.remove(); current=null; }
  };
}
return Object.freeze({decode,draw,mount,defaults,drawers:Object.freeze(drawers),names:Object.freeze(names)});
})();
