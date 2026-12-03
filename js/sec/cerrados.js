// Capítulo 3: métodos cerrados (bisección y falsa posición) con el intervalo animado.
import { bisection, falsePosition, bracketScan, scarborough } from '../num.js';
import { $, $$, fmt, plot, K, METHOD_COLORS, kpi, chalkNote, getFn, setFn, onFn, mountFnBar, samples, stepper, setContext } from '../ui.js';

export function initCerrados(root) {
  root.innerHTML = `
    <article class="board-card wide">
      <div data-fnbar></div>
      <div class="controls">
        <div class="seg" role="tablist" data-m>
          <button type="button" role="tab" data-v="biseccion" aria-selected="true">Bisección</button>
          <button type="button" role="tab" data-v="falsa" aria-selected="false">Falsa posición</button>
        </div>
        <label class="field"><span>a</span><input class="mono short" data-a type="text"></label>
        <label class="field"><span>b</span><input class="mono short" data-b type="text"></label>
        <label class="field"><span>Cifras significativas: <b data-sc-v></b></span><input type="range" data-sc min="2" max="12" value="6"></label>
        <button class="btn ghost" type="button" data-scan>Buscar intervalos con raíz</button>
      </div>
      <p class="hint" data-scan-out></p>
      <div class="duo flush">
        <div>
          <div data-stepper></div>
          <div class="plot tall" data-plot></div>
        </div>
        <div>
          <p class="explain" data-explain aria-live="polite"></p>
          <div class="kpis" data-k></div>
          <div class="table-wrap short"><table class="data" data-table></table></div>
        </div>
      </div>
    </article>`;
  mountFnBar($('[data-fnbar]', root));
  const el = (s) => $(s, root);
  let method = 'biseccion';
  let ctl = null;

  function readAB() {
    const fn = getFn();
    const a = parseFloat(el('[data-a]').value);
    const b = parseFloat(el('[data-b]').value);
    return { fn, a: Number.isFinite(a) ? a : fn.a, b: Number.isFinite(b) ? b : fn.b };
  }

  function run() {
    const { fn, a, b } = readAB();
    const n = +el('[data-sc]').value;
    el('[data-sc-v]').textContent = n;
    const tol = scarborough(n) / 100;
    const res = (method === 'biseccion' ? bisection : falsePosition)(fn.f, a, b, { tol, maxIter: 200 });
    ctl?.stop();
    $$('[data-m] [data-v]', root).forEach((x) => x.setAttribute('aria-selected', String(x.dataset.v === method)));
    if (!res.ok) {
      el('[data-explain]').innerHTML = `<b>No se puede empezar.</b> ${res.error} Prueba «Buscar intervalos con raíz».`;
      el('[data-k]').innerHTML = '';
      el('[data-table]').innerHTML = '';
      el('[data-stepper]').innerHTML = '';
      const s = samples(fn.f, [Math.min(a, b) - 1, Math.max(a, b) + 1]);
      plot(el('[data-plot]'), [{ x: s.xs, y: s.ys, mode: 'lines', line: { color: K.chalk, width: 3 } }, { x: [a, b], y: [fn.f(a), fn.f(b)], mode: 'markers', marker: { size: 10, color: K.coral } }], { showlegend: false });
      return;
    }
    const its = res.iters;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const span = hi - lo;
    const view = [lo - span * 0.25, hi + span * 0.25];
    const s = samples(fn.f, view);
    const color = METHOD_COLORS[method];
    const nTheory = Math.ceil(Math.log2(span / Math.max(Math.abs(res.root) * tol, 1e-300)));
    el('[data-k]').innerHTML = kpi('Raíz aproximada', fmt(res.root, 12)) + kpi('Iteraciones', its.length, method === 'biseccion' ? `teoría: n ≥ log₂(Δx₀/Eₐ) ≈ ${nTheory}` : 'suele necesitar menos que bisección', res.converged ? 'good' : 'warn') + kpi('f(raíz)', fmt(fn.f(res.root), 4));
    el('[data-table]').innerHTML = `<thead><tr><th>i</th><th>a</th><th>b</th><th>xᵣ</th><th>f(xᵣ)</th><th>εₐ %</th></tr></thead><tbody>${its.map((r, i) => `<tr data-row="${i}"><td>${r.k}</td><td>${fmt(r.a, 8)}</td><td>${fmt(r.b, 8)}</td><td>${fmt(r.x, 10)}</td><td>${fmt(r.fx, 4)}</td><td>${r.ea === null ? '—' : fmt(r.ea, 3)}</td></tr>`).join('')}</tbody>`;
    ctl = stepper(el('[data-stepper]'), its.length, (i) => {
      const r = its[i];
      $$('[data-row]', root).forEach((tr) => tr.classList.toggle('hit', +tr.dataset.row === i));
      const row = el(`[data-row="${i}"]`);
      const wrap = row?.closest('.table-wrap');
      if (wrap) wrap.scrollTop = Math.max(0, row.offsetTop - wrap.clientHeight / 2);
      const fa = fn.f(r.a);
      const fb = fn.f(r.b);
      const keepLeft = fa * r.fx < 0;
      el('[data-explain]').innerHTML = method === 'biseccion'
        ? `Intervalo [${fmt(r.a, 6)}, ${fmt(r.b, 6)}]. Se toma el punto medio x<sub>r</sub> = (a + b)/2 = <b>${fmt(r.x, 8)}</b>. Como f(a)·f(x<sub>r</sub>) ${keepLeft ? '&lt; 0, la raíz está a la izquierda: b ← xᵣ' : '&gt; 0, la raíz está a la derecha: a ← xᵣ'}. El intervalo se reduce a la mitad.`
        : `Se traza la recta (en lila) entre (a, f(a)) y (b, f(b)) y se toma su corte con el eje: x<sub>r</sub> = b − f(b)(a − b)/(f(a) − f(b)) = <b>${fmt(r.x, 8)}</b>. Luego ${keepLeft ? 'b ← xᵣ' : 'a ← xᵣ'}, como en bisección.`;
      const traces = [
        { x: [r.a, r.a, r.b, r.b], y: [-1e6, 1e6, 1e6, -1e6], fill: 'toself', fillcolor: 'rgba(244,211,94,.10)', line: { width: 0 }, hoverinfo: 'skip', name: 'intervalo' },
        { x: s.xs, y: s.ys, mode: 'lines', line: { color: K.chalk, width: 3 }, name: 'f(x)' },
        { x: [r.a, r.b], y: [fa, fb], mode: 'markers', marker: { size: 10, color: K.yellow }, name: 'a, b' },
        { x: [r.x], y: [0], mode: 'markers', marker: { size: 13, color, symbol: 'diamond', line: { color: K.board, width: 2 } }, name: 'xᵣ' },
        { x: [r.x, r.x], y: [0, r.fx], mode: 'lines', line: { color, dash: 'dot', width: 2 }, hoverinfo: 'skip', showlegend: false },
      ];
      if (method === 'falsa') traces.push({ x: [r.a, r.b], y: [fa, fb], mode: 'lines', line: { color, width: 2 }, name: 'recta secante' });
      const yv = s.ys.filter((v) => v !== null);
      const ylo = Math.min(...yv);
      const yhi = Math.max(...yv);
      plot(el('[data-plot]'), traces, {
        showlegend: false, xaxis: { range: view }, yaxis: { range: [ylo - (yhi - ylo) * 0.1, yhi + (yhi - ylo) * 0.1] },
        annotations: [chalkNote(r.x, 0, `x${r.k}`, color), chalkNote(r.a, fa, 'a', K.yellow, { ax: -20, ay: -26 }), chalkNote(r.b, fb, 'b', K.yellow, { ax: 20, ay: -26 })],
      });
    });
    setContext('cerrados', `${method === 'biseccion' ? 'Bisección' : 'Falsa posición'} en f(x) = ${fn.expr}, [${a}, ${b}]: raíz ${fmt(res.root, 10)} en ${its.length} iteraciones.`);
  }

  function syncInputs() { const fn = getFn(); el('[data-a]').value = fn.a; el('[data-b]').value = fn.b; el('[data-scan-out]').textContent = ''; }
  el('[data-scan]').addEventListener('click', () => {
    const fn = getFn();
    const found = bracketScan(fn.f, fn.range[0], fn.range[1], 600);
    const out = el('[data-scan-out]');
    if (!found.length) { out.textContent = `No encontré cambios de signo entre ${fn.range[0]} y ${fn.range[1]}.`; return; }
    out.innerHTML = `Búsqueda incremental en [${fn.range[0]}, ${fn.range[1]}]: ${found.slice(0, 6).map(([p, q]) => `<button type="button" class="chip" data-br="${p},${q}">[${fmt(p, 4)}, ${fmt(q, 4)}]</button>`).join(' ')}`;
  });
  el('[data-scan-out]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-br]');
    if (!b) return;
    const [p, q] = b.dataset.br.split(',').map(Number);
    const w = Math.max(q - p, 0.1);
    el('[data-a]').value = +(p - w).toFixed(6);
    el('[data-b]').value = +(q + w).toFixed(6);
    run();
  });
  $$('[data-m] [data-v]', root).forEach((x) => x.addEventListener('click', () => { method = x.dataset.v; run(); }));
  ['[data-a]', '[data-b]'].forEach((s) => el(s).addEventListener('change', run));
  el('[data-sc]').addEventListener('change', run);
  onFn(() => { syncInputs(); if (root.dataset.ready) run(); });
  syncInputs();
  return { show() { root.dataset.ready = '1'; run(); }, setMethod(m) { method = m; } };
}
