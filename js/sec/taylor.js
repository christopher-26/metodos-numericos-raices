// Capítulo 2: series de Taylor (aproximación local, error de truncamiento) y propagación del error.
import { TAYLOR, taylorTerms, taylorPoly, scarborough, derivative } from '../num.js';
import { compile } from '../expr.js';
import { $, fmt, plot, K, kpi, chalkNote, setContext, debounce } from '../ui.js';

export function initTaylor(root) {
  root.innerHTML = `
    <article class="board-card wide">
      <div class="controls">
        <label class="field"><span>Función</span><select data-fn>${Object.entries(TAYLOR).map(([k, t]) => `<option value="${k}">${t.name}</option>`).join('')}</select></label>
        <label class="field grow"><span>Orden n del polinomio: <b data-n-v></b></span><input type="range" data-n min="0" max="15" value="3"></label>
        <label class="field grow"><span>Centro a: <b data-a-v></b></span><input type="range" data-a min="-2" max="2" step="0.1" value="0"></label>
        <label class="field grow"><span>Evaluar en x: <b data-x-v></b></span><input type="range" data-x min="-3" max="3" step="0.05" value="0.5"></label>
      </div>
      <div class="duo flush">
        <div class="plot tall" data-plot></div>
        <div>
          <div class="kpis" data-k></div>
          <p class="formula">f(x) ≈ f(a) + f′(a)(x − a) + f″(a)(x − a)²/2! + … + f⁽ⁿ⁾(a)(x − a)ⁿ/n! &nbsp; con error de truncamiento R<sub>n</sub> = O(hⁿ⁺¹)</p>
          <p class="hint">Mientras más cerca de a, mejor la aproximación; cada término nuevo corrige el anterior. Aleja x del centro o usa ln(1 + x) con x &gt; 1 y verás que la serie deja de converger.</p>
        </div>
      </div>
    </article>
    <div class="duo">
      <article class="board-card">
        <h3>Término por término, con criterio de parada</h3>
        <label class="field"><span>Cifras significativas deseadas: <b data-sc-v></b></span><input type="range" data-sc min="1" max="10" value="3"></label>
        <div class="table-wrap"><table class="data" data-table></table></div>
      </article>
      <article class="board-card">
        <h3>Propagación del error</h3>
        <p>Si mides x con un error Δx, el error en f(x) es aproximadamente Δf ≈ |f′(x̃)|·Δx (Taylor de primer orden).</p>
        <div class="row2">
          <label class="field"><span>f(x) =</span><input class="mono" data-pf type="text" value="x^3"></label>
          <label class="field"><span>x̃ medido</span><input class="mono" data-px type="text" value="2.5"></label>
          <label class="field"><span>Δx (error de medición)</span><input class="mono" data-pdx type="text" value="0.01"></label>
        </div>
        <div class="kpis" data-prop></div>
        <p class="hint" data-prop-note></p>
      </article>
    </div>`;
  const el = (s) => $(s, root);

  function draw() {
    const key = el('[data-fn]').value;
    const T = TAYLOR[key];
    const n = +el('[data-n]').value;
    let a = +el('[data-a]').value;
    let x = +el('[data-x]').value;
    const dom = T.domain || [-3, 3];
    a = Math.min(Math.max(a, dom[0] + 0.05), dom[1] - 0.05);
    x = Math.min(Math.max(x, dom[0]), dom[1]);
    el('[data-n-v]').textContent = n; el('[data-a-v]').textContent = fmt(a, 3); el('[data-x-v]').textContent = fmt(x, 3);
    const P = taylorPoly(key, a, n);
    const xs = [];
    for (let i = 0; i <= 400; i++) xs.push(dom[0] + ((dom[1] - dom[0]) * i) / 400);
    const fy = xs.map(T.f);
    const py = xs.map((v) => { const y = P(v); return Math.abs(y) < 50 ? y : null; });
    const lo = Math.min(...fy.filter(Number.isFinite));
    const hi = Math.max(...fy.filter(Number.isFinite));
    const pad = (hi - lo) * 0.25 + 0.5;
    const tv = T.f(x);
    const pv = P(x);
    plot(el('[data-plot]'), [
      { x: xs, y: fy, name: T.name, mode: 'lines', line: { color: K.chalk, width: 3 } },
      { x: xs, y: py, name: `P${n}(x)`, mode: 'lines', line: { color: K.yellow, width: 2.5, dash: 'dash' } },
      { x: [x, x], y: [tv, pv], name: 'error', mode: 'lines', line: { color: K.coral, width: 4 } },
      { x: [a], y: [T.f(a)], name: 'centro', mode: 'markers', marker: { size: 11, color: K.mint, line: { color: K.board, width: 2 } } },
    ], { yaxis: { range: [lo - pad, hi + pad] }, annotations: [chalkNote(x, pv, `error = ${fmt(Math.abs(tv - pv), 3)}`, K.coral)] });
    el('[data-k]').innerHTML = kpi(`Valor verdadero ${T.name.replace('x', fmt(x, 3))}`, fmt(tv, 10)) + kpi(`Aproximación de orden ${n}`, fmt(pv, 10)) + kpi('Error relativo verdadero', `${fmt(Math.abs((tv - pv) / tv) * 100, 3)} %`, '', Math.abs((tv - pv) / tv) < 1e-3 ? 'good' : 'warn');
    table(key, a, x);
    setContext('taylor', `Taylor de ${T.name} centrada en ${fmt(a, 3)}, orden ${n}, evaluada en x=${fmt(x, 3)}: aproximación ${fmt(pv, 8)} vs ${fmt(tv, 8)}.`);
  }

  function table(key, a, x) {
    const nsig = +el('[data-sc]').value;
    el('[data-sc-v]').textContent = nsig;
    const es = scarborough(nsig);
    const rows = taylorTerms(key, a, x, 14);
    const stop = rows.findIndex((r) => r.ea !== null && r.ea < es);
    el('[data-table]').innerHTML = `<thead><tr><th>n</th><th>término</th><th>suma</th><th>εₜ (%)</th><th>εₐ (%)</th></tr></thead><tbody>${rows.map((r, i) => `<tr class="${i === stop ? 'hit' : ''}${stop >= 0 && i > stop ? ' after' : ''}"><td>${r.k}</td><td>${fmt(r.term, 6)}</td><td>${fmt(r.sum, 10)}</td><td>${fmt(r.et, 3)}</td><td>${r.ea === null ? '—' : fmt(r.ea, 3)}</td></tr>`).join('')}</tbody><caption>εₛ = ${fmt(es, 3)} %. ${stop >= 0 ? `Se detiene en n = ${stop}: εₐ ya es menor que εₛ.` : 'Con 15 términos aún no se alcanza εₛ.'}</caption>`;
  }

  function prop() {
    try {
      const f = compile(el('[data-pf]').value, ['x']);
      const x = parseFloat(el('[data-px]').value);
      const dx = Math.abs(parseFloat(el('[data-pdx]').value));
      const d = derivative(f, x);
      const df = Math.abs(d) * dx;
      const cn = Math.abs((x * d) / f(x));
      el('[data-prop]').innerHTML = kpi('f(x̃)', fmt(f(x), 8)) + kpi('Δf ≈ |f′(x̃)|·Δx', `± ${fmt(df, 4)}`, `f′(x̃) ≈ ${fmt(d, 6)}`) + kpi('Número de condición', fmt(cn, 4), cn > 10 ? 'mal condicionada: amplifica el error' : 'el error relativo casi no crece', cn > 10 ? 'bad' : 'good');
      el('[data-prop-note]').textContent = `Un error relativo de ${fmt((dx / Math.abs(x)) * 100, 3)} % en x produce un error relativo de ≈ ${fmt((df / Math.abs(f(x))) * 100, 3)} % en f(x). El número de condición x·f′(x)/f(x) es justo ese factor de amplificación.`;
    } catch (e) { el('[data-prop]').innerHTML = `<p class="note">${e.message}</p>`; }
  }

  const d = debounce(draw, 30);
  ['[data-fn]', '[data-n]', '[data-a]', '[data-x]'].forEach((s) => el(s).addEventListener('input', d));
  el('[data-sc]').addEventListener('input', d);
  ['[data-pf]', '[data-px]', '[data-pdx]'].forEach((s) => el(s).addEventListener('input', prop));
  return { show() { draw(); prop(); } };
}
