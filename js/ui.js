// Utilidades de interfaz: tema de gráficos tipo pizarra, función compartida, reproductor de pasos.
import { compile } from './expr.js';
import { fmt } from './num.js';

export { fmt };
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const debounce = (fn, ms = 120) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

export const K = {
  board: '#16302B', board2: '#1D3B34', chalk: '#EEF3EC', dim: '#A9BDB3', line: 'rgba(234,242,236,.14)',
  yellow: '#F4D35E', coral: '#FF8A70', sky: '#7CC6F2', mint: '#7BE0AD', lilac: '#C3A6FF',
};
export const METHOD_COLORS = { biseccion: K.sky, falsa: K.lilac, newton: K.coral, secante: K.mint };

function merge(a, b) {
  const o = { ...a };
  for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === 'object' && !Array.isArray(v) && a[k] && typeof a[k] === 'object' ? merge(a[k], v) : v;
  return o;
}
const axis = { gridcolor: 'rgba(234,242,236,.10)', zerolinecolor: 'rgba(234,242,236,.45)', zerolinewidth: 1.5, linecolor: 'rgba(234,242,236,.25)', tickfont: { family: 'IBM Plex Mono, monospace', size: 11, color: K.dim }, title: { font: { color: K.dim, size: 12 } } };
export function plot(el, traces, layout = {}, config = {}) {
  if (!window.Plotly) { el.innerHTML = '<p class="note">No se pudo cargar la librería de gráficos.</p>'; return; }
  const base = {
    paper_bgcolor: 'rgba(0,0,0,0)', plot_bgcolor: 'rgba(0,0,0,0)',
    font: { family: 'Source Sans 3, system-ui, sans-serif', color: K.chalk, size: 13 },
    margin: { l: 52, r: 14, t: 18, b: 44 }, xaxis: axis, yaxis: axis,
    legend: { orientation: 'h', y: -0.22, x: 0, font: { color: K.dim } },
    hoverlabel: { bgcolor: K.board, bordercolor: K.yellow, font: { family: 'IBM Plex Mono, monospace', color: K.chalk } },
  };
  window.Plotly.react(el, traces, merge(base, layout), { responsive: true, displaylogo: false, locale: 'es', modeBarButtonsToRemove: ['select2d', 'lasso2d', 'autoScale2d', 'toggleSpikelines'], ...config });
}
export const chalkNote = (x, y, text, color = K.yellow, extra = {}) => ({ x, y, text, showarrow: true, arrowcolor: color, arrowwidth: 1.5, ax: 30, ay: -34, font: { family: 'Caveat, cursive', size: 19, color }, ...extra });

// ---------- función compartida por los capítulos de raíces ----------
export const FUNCS = [
  { id: 'cubica', expr: 'x^3 - x - 2', a: 1, b: 2, x0: 1.5, x1: 2, range: [-1, 3], name: 'Cúbica clásica' },
  { id: 'paraca', expr: '9.81*68.1/x*(1 - exp(-x/68.1*10)) - 40', a: 12, b: 16, x0: 12, x1: 16, range: [4, 24], name: 'Paracaidista (coef. de arrastre)' },
  { id: 'expx', expr: 'exp(-x) - x', a: 0, b: 1, x0: 0, x1: 1, range: [-0.5, 1.5], name: 'e⁻ˣ = x' },
  { id: 'cosx', expr: 'cos(x) - x', a: 0, b: 1, x0: 1, x1: 0.5, range: [-1, 2], name: 'cos x = x' },
  { id: 'raiz2', expr: 'x^2 - 2', a: 1, b: 2, x0: 1, x1: 2, range: [-0.5, 2.5], name: 'Calcular √2' },
  { id: 'doble', expr: '(x - 1)^2*(x + 2)', a: 0.5, b: 1.2, x0: 2, x1: 1.8, range: [-2.5, 2.5], name: 'Raíz doble (Newton se vuelve lento)' },
  { id: 'ciclo', expr: 'x^3 - 2x + 2', a: -2, b: -1, x0: 0, x1: 0.5, range: [-2.5, 2], name: 'Newton entra en un ciclo' },
  { id: 'atan', expr: 'atan(x)', a: -1, b: 2, x0: 1.5, x1: 1.4, range: [-6, 6], name: 'arctan: Newton diverge si x₀ > 1.39' },
];

const store = { ...FUNCS[0], f: compile(FUNCS[0].expr, ['x']), listeners: new Set() };
export const getFn = () => store;
export const onFn = (fn) => store.listeners.add(fn);
export function setFn(p, src) {
  Object.assign(store, p, { f: compile(p.expr, ['x']) });
  store.listeners.forEach((l) => l(src));
}

/** Barra para elegir o escribir la función f(x) (compartida entre capítulos). */
export function mountFnBar(root) {
  const id = Math.random().toString(36).slice(2);
  root.classList.add('fnbar');
  root.innerHTML = `
    <label class="field grow"><span>f(x) =</span><input class="mono" data-expr type="text" spellcheck="false" autocomplete="off"></label>
    <label class="field"><span>Ejemplos</span><select data-preset><option value="">Elegir…</option>${FUNCS.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label>
    <p class="fn-msg" data-msg role="status"></p>`;
  const inp = $('[data-expr]', root);
  const msg = $('[data-msg]', root);
  const sync = () => { inp.value = store.expr; msg.textContent = ''; };
  inp.addEventListener('change', () => {
    try {
      const f = compile(inp.value, ['x']);
      f(1.234);
      const r = store.range;
      setFn({ id: 'custom', expr: inp.value, name: 'Tu función', a: store.a, b: store.b, x0: store.x0, x1: store.x1, range: r }, id);
      msg.textContent = 'Función actualizada en todos los capítulos.';
      msg.classList.remove('bad');
    } catch (e) { msg.textContent = e.message; msg.classList.add('bad'); }
  });
  $('[data-preset]', root).addEventListener('change', (e) => {
    const p = FUNCS.find((q) => q.id === e.target.value);
    if (p) setFn(p, id);
    e.target.value = '';
  });
  onFn((src) => { if (src !== id) sync(); });
  sync();
}

export function samples(f, [lo, hi], n = 500) {
  const xs = [];
  const ys = [];
  for (let i = 0; i <= n; i++) {
    const x = lo + ((hi - lo) * i) / n;
    const y = f(x);
    xs.push(x);
    ys.push(Number.isFinite(y) && Math.abs(y) < 1e6 ? y : null);
  }
  return { xs, ys };
}

export function stepper(root, n, render, { interval = 1200 } = {}) {
  let i = 0;
  let timer = null;
  root.innerHTML = `<div class="stepper">
    <button class="ibtn" data-a="first" type="button" aria-label="Primer paso">⏮</button>
    <button class="ibtn" data-a="prev" type="button" aria-label="Paso anterior">◀</button>
    <button class="ibtn play" data-a="play" type="button" aria-label="Reproducir">▶</button>
    <button class="ibtn" data-a="next" type="button" aria-label="Paso siguiente">▶|</button>
    <input type="range" min="0" max="${Math.max(0, n - 1)}" value="0" aria-label="Iteración">
    <span class="step-n"></span></div>`;
  const range = $('input', root);
  const label = $('.step-n', root);
  const play = $('.play', root);
  const stop = () => { clearInterval(timer); timer = null; play.textContent = '▶'; play.setAttribute('aria-label', 'Reproducir'); };
  const go = (k) => {
    i = Math.max(0, Math.min(n - 1, k));
    range.value = i;
    label.textContent = `Iteración ${i + 1} de ${n}`;
    render(i);
    if (i === n - 1) stop();
  };
  root.onclick = (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'first') go(0);
    if (a === 'prev') go(i - 1);
    if (a === 'next') go(i + 1);
    if (a === 'play') {
      if (timer) return stop();
      if (i === n - 1) go(0);
      play.textContent = '❚❚';
      play.setAttribute('aria-label', 'Pausar');
      timer = setInterval(() => go(i + 1), interval);
    }
  };
  range.oninput = () => go(+range.value);
  if (n) go(0);
  return { stop, go };
}

export const kpi = (label, value, note = '', tone = '') => `<div class="kpi ${tone}"><span class="kpi-v">${value}</span><span class="kpi-l">${label}</span>${note ? `<span class="kpi-n">${note}</span>` : ''}</div>`;

const context = {};
export const setContext = (k, s) => { delete context[k]; context[k] = s; };
export const getContext = () => context;
