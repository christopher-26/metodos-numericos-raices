// Capítulo 4: métodos abiertos (Newton-Raphson y secante) con tangentes y secantes animadas.
import { newton, secant, scarborough, derivative } from '../num.js';
import { $, $$, fmt, plot, K, METHOD_COLORS, kpi, chalkNote, getFn, onFn, mountFnBar, samples, stepper, setContext } from '../ui.js';

export function initAbiertos(root) {
  root.innerHTML = `
    <article class="board-card wide">
      <div data-fnbar></div>
      <div class="controls">
        <div class="seg" role="tablist" data-m>
          <button type="button" role="tab" data-v="newton" aria-selected="true">Newton-Raphson</button>
          <button type="button" role="tab" data-v="secante" aria-selected="false">Secante</button>
        </div>
        <label class="field"><span>x₀</span><input class="mono short" data-x0 type="text"></label>
        <label class="field" data-x1-wrap><span>x₁</span><input class="mono short" data-x1 type="text"></label>
        <label class="field"><span>Cifras significativas: <b data-sc-v></b></span><input type="range" data-sc min="2" max="14" value="8"></label>
      </div>
      <p class="hint">Consejo: haz clic sobre la curva para empezar desde ese punto.</p>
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
  let method = 'newton';
  let ctl = null;

  function run() {
    const fn = getFn();
    const x0 = parseFloat(el('[data-x0]').value);
    const x1 = parseFloat(el('[data-x1]').value);
    const n = +el('[data-sc]').value;
    el('[data-sc-v]').textContent = n;
    el('[data-x1-wrap]').hidden = method !== 'secante';
    $$('[data-m] [data-v]', root).forEach((x) => x.setAttribute('aria-selected', String(x.dataset.v === method)));
    const tol = scarborough(n) / 100;
    const res = method === 'newton' ? newton(fn.f, x0, { tol, maxIter: 40 }) : secant(fn.f, x0, x1, { tol, maxIter: 40 });
    ctl?.stop();
    const its = res.iters;
    const color = METHOD_COLORS[method];
    const pts = its.flatMap((r) => [r.x, r.xn, r.xPrev].filter((v) => v !== undefined && Number.isFinite(v) && Math.abs(v) < 1e4));
    let lo = Math.min(fn.range[0], ...pts.slice(0, 8));
    let hi = Math.max(fn.range[1], ...pts.slice(0, 8));
    if (hi - lo > 200) { lo = Math.max(lo, -100); hi = Math.min(hi, 100); }
    const s = samples(fn.f, [lo, hi], 600);
    const yv = s.ys.filter((v) => v !== null);
    const ylo = Math.min(...yv);
    const yhi = Math.max(...yv);
    const yr = [ylo - (yhi - ylo) * 0.08, yhi + (yhi - ylo) * 0.08];

    const tone = res.ok && res.converged ? 'good' : 'bad';
    const status = !res.ok ? 'falló' : res.converged ? `${its.length} iteraciones` : 'no convergió';
    el('[data-k]').innerHTML = kpi('Raíz aproximada', res.ok ? fmt(res.root, 14) : '—') + kpi('Resultado', status, `${res.evals ?? 0} evaluaciones de f`, tone) + kpi('Fórmula', method === 'newton' ? 'xᵢ₊₁ = xᵢ − f(xᵢ)/f′(xᵢ)' : 'xᵢ₊₁ = xᵢ − f(xᵢ)(xᵢ₋₁ − xᵢ)/(f(xᵢ₋₁) − f(xᵢ))');
    el('[data-table]').innerHTML = `<thead><tr><th>i</th><th>xᵢ</th><th>f(xᵢ)</th><th>${method === 'newton' ? 'f′(xᵢ)' : 'xᵢ₋₁'}</th><th>xᵢ₊₁</th><th>εₐ %</th></tr></thead><tbody>${its.map((r, i) => `<tr data-row="${i}"><td>${r.k}</td><td>${fmt(r.x, 12)}</td><td>${fmt(r.fx, 4)}</td><td>${fmt(method === 'newton' ? r.dfx : r.xPrev, 8)}</td><td>${fmt(r.xn, 14)}</td><td>${fmt(r.ea, 3)}</td></tr>`).join('')}</tbody>`;

    const base = [{ x: s.xs, y: s.ys, mode: 'lines', line: { color: K.chalk, width: 3 }, name: 'f(x)', hoverinfo: 'x+y' }];
    const drawStep = (i) => {
      const traces = base.slice();
      const notes = [];
      for (let j = 0; j <= i && j < its.length; j++) {
        const r = its[j];
        const op = j === i ? 1 : 0.28;
        if (method === 'newton') {
          const xa = Math.min(r.x, r.xn) - (hi - lo) * 0.08;
          const xb = Math.max(r.x, r.xn) + (hi - lo) * 0.08;
          traces.push({ x: [xa, xb], y: [r.fx + r.dfx * (xa - r.x), r.fx + r.dfx * (xb - r.x)], mode: 'lines', line: { color, width: 2 }, opacity: op, hoverinfo: 'skip', showlegend: false });
        } else {
          traces.push({ x: [r.xPrev, r.x, r.xn], y: [r.fPrev, r.fx, 0], mode: 'lines', line: { color, width: 2 }, opacity: op, hoverinfo: 'skip', showlegend: false });
        }
        traces.push({ x: [r.x, r.x], y: [0, r.fx], mode: 'lines', line: { color: K.yellow, dash: 'dot', width: 1.5 }, opacity: op, hoverinfo: 'skip', showlegend: false });
        traces.push({ x: [r.x], y: [r.fx], mode: 'markers', marker: { size: 9, color: K.yellow }, opacity: op, showlegend: false, hovertemplate: `x${j} = %{x:.8g}<extra></extra>` });
      }
      const r = its[i];
      if (r && Number.isFinite(r.xn)) {
        traces.push({ x: [r.xn], y: [0], mode: 'markers', marker: { size: 13, color, symbol: 'diamond', line: { color: K.board, width: 2 } }, showlegend: false, hovertemplate: `x${i + 1} = %{x:.10g}<extra></extra>` });
        if (r.xn > lo && r.xn < hi) notes.push(chalkNote(r.xn, 0, `x${i + 1}`, color, { ay: 34 }));
        notes.push(chalkNote(r.x, r.fx, `x${i}`, K.yellow));
      }
      plot(el('[data-plot]'), traces, { showlegend: false, xaxis: { range: [lo, hi] }, yaxis: { range: yr }, annotations: notes, clickmode: 'event' });
    };

    if (!its.length) {
      el('[data-stepper]').innerHTML = '';
      el('[data-explain]').innerHTML = `<b>No se pudo iterar.</b> ${res.error || ''}`;
      drawStep(-1);
    } else {
      ctl = stepper(el('[data-stepper]'), its.length, (i) => {
        const r = its[i];
        $$('[data-row]', root).forEach((tr) => tr.classList.toggle('hit', +tr.dataset.row === i));
        const row = el(`[data-row="${i}"]`);
        const wrap = row?.closest('.table-wrap');
        if (wrap) wrap.scrollTop = Math.max(0, row.offsetTop - wrap.clientHeight / 2);
        el('[data-explain]').innerHTML = method === 'newton'
          ? `En x<sub>${i}</sub> = ${fmt(r.x, 8)} se traza la <b>tangente</b> (pendiente f′ = ${fmt(r.dfx, 5)}). Donde corta al eje x está la nueva aproximación x<sub>${i + 1}</sub> = <b>${fmt(r.xn, 12)}</b>. Error aproximado: ${fmt(r.ea, 3)} %.`
          : `No hace falta la derivada: se traza la recta que pasa por los dos últimos puntos y su corte con el eje da x<sub>${i + 1}</sub> = <b>${fmt(r.xn, 12)}</b>. Error aproximado: ${fmt(r.ea, 3)} %.`;
        if (i === its.length - 1 && !res.ok) el('[data-explain]').innerHTML += `<br><b class="bad">${res.error}</b>`;
        drawStep(i);
      }, { interval: 1400 });
    }
    const plotEl = el('[data-plot]');
    plotEl.removeAllListeners?.('plotly_click');
    plotEl.on?.('plotly_click', (ev) => {
      const x = ev.points?.[0]?.x;
      if (!Number.isFinite(x)) return;
      el('[data-x0]').value = +x.toFixed(4);
      if (method === 'secante') el('[data-x1]').value = +(x + (hi - lo) * 0.05).toFixed(4);
      run();
    });
    setContext('abiertos', `${method === 'newton' ? 'Newton-Raphson' : 'Secante'} en f(x) = ${fn.expr} desde x0=${x0}${method === 'secante' ? `, x1=${x1}` : ''}: ${status}${res.ok ? `, raíz ${fmt(res.root, 12)}` : `, ${res.error}`}. f'(x0) ≈ ${fmt(derivative(fn.f, x0), 5)}.`);
  }

  const sync = () => { const fn = getFn(); el('[data-x0]').value = fn.x0; el('[data-x1]').value = fn.x1; };
  $$('[data-m] [data-v]', root).forEach((x) => x.addEventListener('click', () => { method = x.dataset.v; run(); }));
  ['[data-x0]', '[data-x1]'].forEach((s) => el(s).addEventListener('change', run));
  el('[data-sc]').addEventListener('change', run);
  onFn(() => { sync(); if (root.dataset.ready) run(); });
  sync();
  return { show() { root.dataset.ready = '1'; run(); } };
}
