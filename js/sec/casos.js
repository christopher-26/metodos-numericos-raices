// Capítulo 7: decidir en la vida real. TIR de un proyecto, fricción en tuberías (Colebrook) y paracaidista.
import { bisection, newton, npv, colebrookG } from '../num.js';
import { $, $$, fmt, plot, K, kpi, chalkNote, setContext, debounce } from '../ui.js';

export function initCasos(root) {
  root.innerHTML = `
    <div class="seg big" role="tablist" data-tabs>
      <button type="button" role="tab" data-t="tir" aria-selected="true">Empresarial: TIR de un proyecto</button>
      <button type="button" role="tab" data-t="cole" aria-selected="false">Civil: fricción en tuberías</button>
      <button type="button" role="tab" data-t="para" aria-selected="false">Física: paracaidista</button>
    </div>

    <article class="board-card wide" data-case="tir">
      <h3>¿Conviene invertir? La Tasa Interna de Retorno</h3>
      <p>Una empresa evalúa comprar una máquina. La TIR es la tasa r que hace cero el Valor Actual Neto: VAN(r) = Σ Fₜ/(1 + r)ᵗ = 0. Es una ecuación no lineal: no hay fórmula para despejar r con más de 4 periodos, así que se busca su raíz.</p>
      <div class="duo flush">
        <div>
          <div class="flows" data-flows></div>
          <label class="field"><span>Costo de oportunidad del capital (COK): <b data-cok-v></b></span><input type="range" data-cok min="0" max="40" step="0.5" value="12"></label>
          <div class="kpis" data-tir-k></div>
          <p class="decision" data-tir-d></p>
        </div>
        <div class="plot tall" data-tir-plot></div>
      </div>
    </article>

    <article class="board-card wide" data-case="cole" hidden>
      <h3>Factor de fricción con la ecuación de Colebrook</h3>
      <p>Para diseñar una red de agua se necesita el factor de fricción f, que aparece a ambos lados de la ecuación de Colebrook: 1/√f = −2·log₁₀(ε/(3.7D) + 2.51/(Re·√f)). No se puede despejar: se resuelve con Newton.</p>
      <div class="duo flush">
        <div>
          <div class="row2">
            <label class="field"><span>Material</span><select data-mat>
              <option value="0.0015">PVC (ε = 0.0015 mm)</option><option value="0.045" selected>Acero comercial (0.045 mm)</option><option value="0.26">Hierro fundido (0.26 mm)</option><option value="1.0">Concreto (1.0 mm)</option></select></label>
            <label class="field"><span>Diámetro D: <b data-d-v></b></span><input type="range" data-d min="50" max="600" step="10" value="200"></label>
            <label class="field"><span>Caudal Q: <b data-q-v></b></span><input type="range" data-q min="5" max="300" step="5" value="60"></label>
            <label class="field"><span>Longitud L: <b data-l-v></b></span><input type="range" data-l min="100" max="5000" step="100" value="1000"></label>
          </div>
          <div class="kpis" data-cole-k></div>
          <p class="decision" data-cole-d></p>
        </div>
        <div class="plot tall" data-cole-plot></div>
      </div>
    </article>

    <article class="board-card wide" data-case="para" hidden>
      <h3>¿Qué coeficiente de arrastre necesita el paracaidista?</h3>
      <p>Un paracaidista de masa m cae con velocidad v(t) = (g·m/c)(1 − e^(−c·t/m)). Para que a los t segundos lleve una velocidad v, hay que hallar c tal que f(c) = v(t; c) − v = 0. Es el ejemplo clásico de Chapra.</p>
      <div class="duo flush">
        <div>
          <div class="row2">
            <label class="field"><span>Masa m: <b data-m-v></b></span><input type="range" data-m min="40" max="120" step="0.1" value="68.1"></label>
            <label class="field"><span>Tiempo t: <b data-t-v></b></span><input type="range" data-t min="2" max="20" step="0.5" value="10"></label>
            <label class="field"><span>Velocidad objetivo v: <b data-v-v></b></span><input type="range" data-v min="10" max="60" step="0.5" value="40"></label>
          </div>
          <div class="kpis" data-para-k></div>
          <p class="decision" data-para-d></p>
        </div>
        <div class="plot tall" data-para-plot></div>
      </div>
    </article>`;
  const el = (s) => $(s, root);
  let tab = 'tir';
  const flows = [-50000, 12000, 15000, 18000, 20000, 22000];

  // ---------- TIR ----------
  function renderFlows() {
    el('[data-flows]').innerHTML = `<table class="data flows-t"><thead><tr><th>Año</th><th>Flujo (S/)</th></tr></thead><tbody>${flows.map((f, t) => `<tr><td>${t}</td><td><input class="mono" data-f="${t}" type="text" inputmode="decimal" value="${f}" aria-label="Flujo del año ${t}"></td></tr>`).join('')}</tbody></table>`;
  }
  function tir() {
    const cok = +el('[data-cok]').value / 100;
    el('[data-cok-v]').textContent = `${fmt(cok * 100, 3)} %`;
    const g = (r) => npv(r, flows);
    const b = bisection(g, -0.9, 3, { tol: 1e-10, maxIter: 200 });
    const n = newton(g, 0.1, { tol: 1e-10 });
    const rs = [];
    const vs = [];
    for (let r = -0.2; r <= 0.6; r += 0.005) { rs.push(r * 100); vs.push(g(r)); }
    const irr = b.ok ? b.root : n.ok ? n.root : NaN;
    const van = g(cok);
    el('[data-tir-k]').innerHTML = kpi('TIR', Number.isFinite(irr) ? `${fmt(irr * 100, 5)} %` : 'no existe', b.ok ? `bisección: ${b.iters.length} it. · Newton: ${n.ok ? n.iters.length : '—'} it.` : 'el VAN no cambia de signo') + kpi(`VAN al COK (${fmt(cok * 100, 3)} %)`, `S/ ${fmt(van, 8)}`, '', van >= 0 ? 'good' : 'bad');
    el('[data-tir-d]').innerHTML = !Number.isFinite(irr) ? 'Con estos flujos el VAN no cruza el cero: revisa que haya una inversión inicial negativa.'
      : irr > cok ? `<b>Decisión: invertir.</b> El proyecto rinde ${fmt(irr * 100, 4)} % anual, más que el ${fmt(cok * 100, 3)} % que exige el inversionista. Su VAN es positivo.`
        : `<b>Decisión: no invertir.</b> El proyecto rinde ${fmt(irr * 100, 4)} %, menos que el ${fmt(cok * 100, 3)} % exigido: destruye valor.`;
    plot(el('[data-tir-plot]'), [
      { x: rs, y: vs, mode: 'lines', line: { color: K.chalk, width: 3 }, name: 'VAN(r)' },
      { x: [cok * 100], y: [van], mode: 'markers', marker: { size: 11, color: van >= 0 ? K.mint : K.coral }, name: 'COK' },
      ...(Number.isFinite(irr) ? [{ x: [irr * 100], y: [0], mode: 'markers', marker: { size: 14, color: K.yellow, symbol: 'diamond' }, name: 'TIR' }] : []),
    ], { showlegend: false, xaxis: { title: { text: 'tasa r (%)' } }, yaxis: { title: { text: 'VAN (S/)' } }, annotations: Number.isFinite(irr) ? [chalkNote(irr * 100, 0, `TIR = ${fmt(irr * 100, 4)} %`)] : [] });
    setContext('casos', `TIR: flujos ${flows.join(', ')}; TIR=${fmt(irr * 100, 5)} %, COK=${fmt(cok * 100, 3)} %, VAN al COK=${fmt(van, 6)}.`);
  }
  el('[data-flows]').addEventListener('input', debounce((e) => {
    const t = e.target.dataset.f;
    const v = parseFloat(e.target.value);
    if (t !== undefined && Number.isFinite(v)) { flows[+t] = v; tir(); }
  }, 200));
  el('[data-cok]').addEventListener('input', tir);

  // ---------- Colebrook ----------
  function cole() {
    const eps = +el('[data-mat]').value / 1000;
    const D = +el('[data-d]').value / 1000;
    const Q = +el('[data-q]').value / 1000;
    const L = +el('[data-l]').value;
    el('[data-d-v]').textContent = `${fmt(D * 1000, 4)} mm`;
    el('[data-q-v]').textContent = `${fmt(Q * 1000, 4)} L/s`;
    el('[data-l-v]').textContent = `${fmt(L, 5)} m`;
    const nu = 1.004e-6;
    const V = Q / (Math.PI * D * D / 4);
    const Re = (V * D) / nu;
    const rr = eps / D;
    let fric;
    let its = '—';
    let regime;
    if (Re < 2300) { fric = 64 / Re; regime = 'laminar (f = 64/Re, sin iterar)'; } else {
      const g = colebrookG(rr, Re);
      const r = newton(g, 7, { tol: 1e-12 });
      fric = 1 / r.root ** 2;
      its = r.iters.length;
      regime = Re < 4000 ? 'transición' : 'turbulento';
    }
    const sj = 0.25 / Math.log10(rr / 3.7 + 5.74 / Re ** 0.9) ** 2;
    const hf = fric * (L / D) * (V * V) / (2 * 9.81);
    const P = (1000 * 9.81 * Q * hf) / 0.7 / 1000;
    el('[data-cole-k]').innerHTML = kpi('Reynolds', fmt(Re, 5), regime) + kpi('Factor de fricción f', fmt(fric, 6), `Newton: ${its} iteraciones · Swamee-Jain: ${fmt(sj, 5)}`) + kpi('Velocidad', `${fmt(V, 4)} m/s`, V > 3 ? 'muy alta: ruido y golpe de ariete' : V < 0.6 ? 'muy baja: sedimentación' : 'en rango recomendado (0.6–3 m/s)', V > 3 || V < 0.6 ? 'bad' : 'good') + kpi('Pérdida de carga h_f', `${fmt(hf, 4)} m`, `bomba ≈ ${fmt(P, 4)} kW (η = 70 %)`);
    el('[data-cole-d]').innerHTML = V > 3 ? `<b>Decisión:</b> el diámetro de ${fmt(D * 1000, 4)} mm es chico para ${fmt(Q * 1000, 4)} L/s. Sube el diámetro: la pérdida de carga y el costo de bombeo bajan rápido.`
      : V < 0.6 ? `<b>Decisión:</b> la tubería está sobredimensionada; un diámetro menor sería más barato y evitaría sedimentos.`
        : `<b>Decisión:</b> el diseño es razonable. Compara materiales: con PVC la pérdida sería menor que con concreto para el mismo caudal.`;
    const Res = [];
    const fs = {};
    for (let p = 3.4; p <= 8; p += 0.05) Res.push(10 ** p);
    const mats = { 'PVC': 0.0015e-3, 'Acero': 0.045e-3, 'Hierro fundido': 0.26e-3, 'Concreto': 1e-3 };
    const traces = Object.entries(mats).map(([name, e], i) => ({
      x: Res, y: Res.map((R) => { const r = newton(colebrookG(e / D, R), 7, { tol: 1e-10 }); return 1 / r.root ** 2; }),
      name, mode: 'lines', line: { color: [K.sky, K.mint, K.lilac, K.coral][i], width: 2 },
    }));
    traces.push({ x: [Re], y: [fric], mode: 'markers', name: 'tu tubería', marker: { size: 14, color: K.yellow, symbol: 'diamond' } });
    plot(el('[data-cole-plot]'), traces, { xaxis: { type: 'log', title: { text: 'Reynolds' }, exponentformat: 'power' }, yaxis: { type: 'log', title: { text: 'factor de fricción f' } }, annotations: [chalkNote(Math.log10(Re), Math.log10(fric), 'tu tubería')] });
    setContext('casos', `Colebrook: D=${D * 1000} mm, Q=${Q * 1000} L/s, Re=${fmt(Re, 5)}, f=${fmt(fric, 6)}, V=${fmt(V, 4)} m/s, hf=${fmt(hf, 4)} m.`);
  }
  ['[data-mat]', '[data-d]', '[data-q]', '[data-l]'].forEach((s) => el(s).addEventListener('input', debounce(cole, 60)));

  // ---------- paracaidista ----------
  function para() {
    const m = +el('[data-m]').value;
    const t = +el('[data-t]').value;
    const v = +el('[data-v]').value;
    el('[data-m-v]').textContent = `${m} kg`;
    el('[data-t-v]').textContent = `${t} s`;
    el('[data-v-v]').textContent = `${v} m/s`;
    const g = 9.81;
    const f = (c) => ((g * m) / c) * (1 - Math.exp((-c * t) / m)) - v;
    const nr = newton(f, 10, { tol: 1e-10 });
    const bs = bisection(f, 0.5, 200, { tol: 1e-10, maxIter: 200 });
    const c = nr.ok && nr.converged && nr.root > 0 ? nr.root : bs.ok ? bs.root : NaN;
    const ok = Number.isFinite(c) && c > 0;
    el('[data-para-k]').innerHTML = kpi('Coeficiente de arrastre c', ok ? `${fmt(c, 6)} kg/s` : 'imposible', ok ? `Newton: ${nr.iters.length} it. · bisección: ${bs.ok ? bs.iters.length : '—'} it.` : '') + kpi('Velocidad terminal', ok ? `${fmt((g * m) / c, 4)} m/s` : '—', ok ? `${fmt(((g * m) / c) * 3.6, 4)} km/h` : '');
    el('[data-para-d]').innerHTML = ok ? `<b>Decisión:</b> el traje y la postura deben dar un arrastre de ${fmt(c, 4)} kg/s. Ese valor no se puede despejar de la fórmula: se obtuvo como raíz de f(c).`
      : `En caída libre sin aire, a los ${t} s irías a ${fmt(g * t, 4)} m/s. No se puede llegar a ${v} m/s porque es más que la caída libre o porque el problema no tiene solución con c &gt; 0.`;
    const ts = [];
    for (let s = 0; s <= 2 * t; s += t / 50) ts.push(s);
    const traces = ok ? [
      { x: ts, y: ts.map((s) => ((g * m) / c) * (1 - Math.exp((-c * s) / m))), mode: 'lines', line: { color: K.sky, width: 3 }, name: 'v(t) con este c' },
      { x: ts, y: ts.map(() => (g * m) / c), mode: 'lines', line: { color: K.dim, dash: 'dot' }, name: 'velocidad terminal' },
      { x: [t], y: [v], mode: 'markers', marker: { size: 14, color: K.yellow, symbol: 'diamond' }, name: 'objetivo' },
    ] : [{ x: ts, y: ts.map((s) => g * s), mode: 'lines', line: { color: K.coral }, name: 'caída libre' }];
    plot(el('[data-para-plot]'), traces, { xaxis: { title: { text: 't (s)' } }, yaxis: { title: { text: 'v (m/s)' } }, annotations: ok ? [chalkNote(t, v, `v(${t}) = ${v}`)] : [] });
    setContext('casos', `Paracaidista m=${m}, t=${t}, v=${v}: c=${fmt(c, 6)}.`);
  }
  ['[data-m]', '[data-t]', '[data-v]'].forEach((s) => el(s).addEventListener('input', para));

  const draw = { tir, cole, para };
  $$('[data-tabs] [data-t]', root).forEach((b) => b.addEventListener('click', () => {
    tab = b.dataset.t;
    $$('[data-tabs] [data-t]', root).forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    $$('[data-case]', root).forEach((c) => { c.hidden = c.dataset.case !== tab; });
    draw[tab]();
  }));
  renderFlows();
  return { show() { draw[tab](); } };
}
