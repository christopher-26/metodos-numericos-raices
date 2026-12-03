// Capítulo 5: la carrera. Los cuatro métodos sobre la misma función: cifras correctas, evaluaciones y orden.
import { bisection, falsePosition, newton, secant, convergenceOrder } from '../num.js';
import { $, fmt, plot, K, METHOD_COLORS, kpi, getFn, onFn, mountFnBar, setContext, esc } from '../ui.js';

const M = [
  { id: 'biseccion', name: 'Bisección', kind: 'cerrado', theory: 'lineal (p = 1), cada paso gana ~0.3 cifras' },
  { id: 'falsa', name: 'Falsa posición', kind: 'cerrado', theory: 'lineal, a veces superlineal' },
  { id: 'newton', name: 'Newton-Raphson', kind: 'abierto', theory: 'cuadrática (p = 2): duplica las cifras en cada paso' },
  { id: 'secante', name: 'Secante', kind: 'abierto', theory: 'superlineal (p ≈ 1.618, el número áureo)' },
];

export function initCarrera(root) {
  root.innerHTML = `
    <article class="board-card wide">
      <div data-fnbar></div>
      <div class="controls">
        <button class="btn" type="button" data-go>▶ Largar la carrera</button>
        <span class="hint" data-setup></span>
      </div>
      <div class="track" data-track>${M.map((m) => `
        <div class="lane" style="--c:${METHOD_COLORS[m.id]}">
          <span class="lane-name">${m.name}</span>
          <div class="lane-bar"><span class="runner" data-run="${m.id}"></span></div>
          <span class="lane-v mono" data-lv="${m.id}">0 cifras</span>
        </div>`).join('')}
        <div class="lane-scale mono"><span>0</span><span>4</span><span>8</span><span>12</span><span>15 cifras correctas</span></div>
      </div>
      <p class="decision" data-podium aria-live="polite"></p>
    </article>
    <div class="duo">
      <article class="board-card"><h3>Error |xᵢ − raíz| en cada iteración</h3><div class="plot" data-err></div>
        <p class="hint">En escala logarítmica, una recta es convergencia lineal; una curva que cae cada vez más rápido es convergencia cuadrática.</p></article>
      <article class="board-card"><h3>Costo real: evaluaciones de f</h3><div class="plot" data-cost></div>
        <p class="hint">Newton evalúa f y f′ en cada paso. Si la derivada es cara o no se conoce, la secante puede ganar en tiempo total aunque necesite más iteraciones.</p></article>
    </div>
    <article class="board-card wide">
      <h3>Ficha técnica</h3>
      <div class="table-wrap"><table class="data" data-sheet></table></div>
    </article>`;
  mountFnBar($('[data-fnbar]', root));
  const el = (s) => $(s, root);
  let anim = null;
  let data = null;

  function compute() {
    const fn = getFn();
    const tol = 1e-14;
    const R = {
      biseccion: bisection(fn.f, fn.a, fn.b, { tol, maxIter: 80 }),
      falsa: falsePosition(fn.f, fn.a, fn.b, { tol, maxIter: 80 }),
      newton: newton(fn.f, fn.x0, { tol, maxIter: 60 }),
      secante: secant(fn.f, fn.x0, fn.x1, { tol, maxIter: 60 }),
    };
    // raíz de referencia: la mejor disponible, refinada con Newton
    const cand = Object.values(R).filter((r) => r.ok && r.converged).map((r) => r.root);
    let ref = cand.length ? cand[0] : NaN;
    if (Number.isFinite(ref)) { const nr = newton(fn.f, ref, { tol: 1e-16, maxIter: 20 }); if (nr.ok) ref = nr.root; }
    const series = {};
    for (const m of M) {
      const r = R[m.id];
      const xs = (r.iters || []).map((s) => (s.xn !== undefined ? s.xn : s.x));
      const errs = xs.map((x) => Math.abs(x - ref));
      const digits = errs.map((e) => Math.max(0, Math.min(15, -Math.log10(Math.max(e / Math.max(Math.abs(ref), 1e-300), 1e-16)))));
      const evals = (r.iters || []).map((s) => s.evals);
      series[m.id] = { r, xs, errs, digits, evals, order: convergenceOrder(xs, ref) };
    }
    data = { fn, ref, series };
    el('[data-setup]').innerHTML = `Cerrados en [${fn.a}, ${fn.b}]; abiertos desde x₀ = ${fn.x0}${''} (secante con x₁ = ${fn.x1}). Raíz: <b class="mono">${fmt(ref, 15)}</b>`;
    plots();
    sheet();
    reset();
  }

  function plots() {
    const { series } = data;
    plot(el('[data-err]'), M.map((m) => ({
      x: series[m.id].errs.map((_, i) => i + 1), y: series[m.id].errs.map((e) => Math.max(e, 1e-16)),
      name: m.name, mode: 'lines+markers', line: { color: METHOD_COLORS[m.id], width: 2.5 }, marker: { size: 5 },
    })), { xaxis: { title: { text: 'iteración' } }, yaxis: { type: 'log', exponentformat: 'power', title: { text: 'error' } } });
    plot(el('[data-cost]'), [{
      type: 'bar', x: M.map((m) => m.name), marker: { color: M.map((m) => METHOD_COLORS[m.id]) },
      y: M.map((m) => { const s = series[m.id]; const i = s.digits.findIndex((d) => d >= 10); return i >= 0 ? s.evals[i] : 0; }),
      text: M.map((m) => { const s = series[m.id]; const i = s.digits.findIndex((d) => d >= 10); return i >= 0 ? `${s.evals[i]} evaluaciones` : 'no llegó'; }),
      textposition: 'outside', textfont: { color: K.chalk },
    }], { yaxis: { title: { text: 'evaluaciones para 10 cifras' } }, showlegend: false });
  }

  function sheet() {
    const { series } = data;
    el('[data-sheet]').innerHTML = `<thead><tr><th>Método</th><th>Tipo</th><th>Iteraciones</th><th>Orden estimado p</th><th>Orden teórico</th><th>¿Garantiza converger?</th></tr></thead><tbody>${M.map((m) => {
      const s = series[m.id];
      const st = !s.r.ok ? `falló: ${esc(s.r.error || '')}` : s.r.converged ? s.xs.length : 'no convergió';
      return `<tr><td style="color:${METHOD_COLORS[m.id]}">${m.name}</td><td>${m.kind}</td><td>${st}</td><td>${fmt(s.order, 3)}</td><td>${m.theory}</td><td>${m.kind === 'cerrado' ? 'Sí, si f(a)·f(b) &lt; 0' : 'No: depende del punto inicial'}</td></tr>`;
    }).join('')}</tbody>`;
  }

  function reset() {
    cancelAnimationFrame(anim);
    M.forEach((m) => { el(`[data-run="${m.id}"]`).style.width = '0%'; el(`[data-lv="${m.id}"]`).textContent = '0 cifras'; });
    el('[data-podium]').textContent = '';
  }

  function race() {
    reset();
    const { series } = data;
    const t0 = performance.now();
    const perStep = 450;
    const finish = {};
    const frame = (t) => {
      const step = (t - t0) / perStep;
      let alive = false;
      for (const m of M) {
        const d = series[m.id].digits;
        if (!d.length) { el(`[data-lv="${m.id}"]`).textContent = series[m.id].r.ok ? '—' : 'falló'; continue; }
        const i = Math.min(d.length - 1, Math.floor(step));
        const frac = Math.min(1, step - Math.floor(step));
        const prev = i > 0 ? d[i - 1] : 0;
        const cur = step >= d.length ? d[d.length - 1] : prev + (d[i] - prev) * frac;
        el(`[data-run="${m.id}"]`).style.width = `${(cur / 15) * 100}%`;
        el(`[data-lv="${m.id}"]`).textContent = `${cur.toFixed(1)} cifras · it. ${Math.min(i + 1, d.length)}`;
        if (cur >= 12 && finish[m.id] === undefined) finish[m.id] = i + 1;
        if (step < d.length) alive = true;
      }
      if (alive) anim = requestAnimationFrame(frame);
      else {
        const ranked = M.filter((m) => finish[m.id] !== undefined).sort((a, b) => finish[a.id] - finish[b.id]);
        const lost = M.filter((m) => finish[m.id] === undefined);
        el('[data-podium]').innerHTML = ranked.length
          ? `<b>Podio (12 cifras correctas):</b> ${ranked.map((m, i) => `${['🥇', '🥈', '🥉', '4.º'][i]} ${m.name} en ${finish[m.id]} iteraciones`).join(' · ')}${lost.length ? `. No llegaron: ${lost.map((m) => m.name).join(', ')}.` : '.'}`
          : 'Ningún método llegó a 12 cifras con estos puntos de partida. Cambia el intervalo o x₀.';
      }
    };
    anim = requestAnimationFrame(frame);
    setContext('carrera', `Carrera en f(x)=${data.fn.expr}: ${M.map((m) => `${m.name}: ${data.series[m.id].xs.length} it., p≈${fmt(data.series[m.id].order, 3)}`).join('; ')}.`);
  }

  el('[data-go]').addEventListener('click', race);
  onFn(() => { if (root.dataset.ready) compute(); });
  return { show() { root.dataset.ready = '1'; compute(); setTimeout(race, 500); } };
}
