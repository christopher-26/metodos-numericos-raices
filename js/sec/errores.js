// Capítulo 1: el error. Punto flotante, error absoluto/relativo, cifras significativas, truncamiento y cancelación.
import { errors, sigFigs, scarborough, machineEpsilon, chop, round } from '../num.js';
import { $, fmt, plot, K, kpi, chalkNote, setContext } from '../ui.js';

function bits(x) {
  const buf = new DataView(new ArrayBuffer(8));
  buf.setFloat64(0, x);
  let s = '';
  for (let i = 0; i < 8; i++) s += buf.getUint8(i).toString(2).padStart(8, '0');
  return { sign: s[0], exp: s.slice(1, 12), frac: s.slice(12) };
}

export function initErrores(root) {
  const eps = machineEpsilon();
  const b = bits(0.1);
  root.innerHTML = `
    <div class="duo">
      <article class="board-card">
        <h3>La computadora no sabe sumar 0.1 + 0.2</h3>
        <pre class="console"><span class="p">&gt;</span> 0.1 + 0.2
<span class="out">${0.1 + 0.2}</span>
<span class="p">&gt;</span> 0.1 + 0.2 === 0.3
<span class="out bad">false</span></pre>
        <p>0.1 no se puede escribir exacto en binario, igual que 1/3 no se puede escribir exacto en decimal. La computadora guarda 52 bits de mantisa y redondea:</p>
        <p class="bits"><span class="b-s" title="signo">${b.sign}</span> <span class="b-e" title="exponente">${b.exp}</span> <span class="b-f" title="mantisa">${b.frac}</span></p>
        <p class="hint"><span class="sw s"></span>signo <span class="sw e"></span>exponente (11 bits) <span class="sw f"></span>mantisa (52 bits): el patrón 1001 se repite para siempre y se corta.</p>
        <div class="kpis">${kpi('Épsilon de máquina', `2⁻⁵² ≈ ${fmt(eps.eps, 4)}`, 'el menor ε con 1 + ε ≠ 1')}${kpi('Cifras decimales confiables', '≈ 15 a 16', 'en doble precisión (64 bits)')}</div>
      </article>
      <article class="board-card">
        <h3>Suma 0.1 muchas veces</h3>
        <label class="field"><span>Número de sumas: <b data-n-v></b></span><input type="range" data-n min="1" max="7" step="0.25" value="3"></label>
        <div class="kpis" data-sum></div>
        <div class="plot short" data-sum-plot></div>
        <p class="hint">El error de redondeo de cada suma es diminuto, pero se acumula. En un programa que suma millones de veces (una simulación, un balance contable) el resultado deja de ser exacto.</p>
      </article>
    </div>

    <div class="duo">
      <article class="board-card">
        <h3>Error verdadero, relativo y cifras significativas</h3>
        <div class="row2">
          <label class="field"><span>Valor verdadero</span><input class="mono" data-tv type="text" value="10000"></label>
          <label class="field"><span>Valor aproximado</span><input class="mono" data-av type="text" value="9999"></label>
        </div>
        <div class="kpis" data-err></div>
        <div class="formula">E<sub>t</sub> = valor verdadero − aproximación &nbsp;&nbsp; ε<sub>t</sub> = |E<sub>t</sub> / valor verdadero| × 100 %</div>
        <p class="hint">Medir un puente de 10 000 cm con 1 cm de error es excelente (0.01 %). Medir un remache de 10 cm con 1 cm de error es pésimo (10 %). Por eso importa el error <em>relativo</em>.</p>
      </article>
      <article class="board-card">
        <h3>Cortar o redondear</h3>
        <div class="row2">
          <label class="field"><span>Número</span><input class="mono" data-num type="text" value="3.14159265358979"></label>
          <label class="field"><span>Cifras significativas: <b data-d-v></b></span><input type="range" data-d min="1" max="12" value="4"></label>
        </div>
        <div class="kpis" data-chop></div>
        <p class="hint">Cortar (truncar los dígitos) siempre se queda corto; redondear reparte el error hacia arriba y hacia abajo y en promedio se equivoca la mitad.</p>
        <h4>¿Cuándo detener una iteración?</h4>
        <label class="field"><span>Quiero <b data-sc-v></b> cifras significativas correctas</span><input type="range" data-sc min="1" max="10" value="3"></label>
        <p class="formula" data-sc-out></p>
      </article>
    </div>

    <article class="board-card wide">
      <h3>Cancelación catastrófica: dos fórmulas iguales, dos resultados distintos</h3>
      <p>En papel, (1 − cos x)/x² y 2·sen²(x/2)/x² son la misma función, y las dos tienden a 0.5 cuando x → 0. En la computadora, la primera resta dos números casi iguales y pierde todas sus cifras.</p>
      <div class="plot" data-cancel></div>
      <p class="decision">Lección para el resto del curso: el error no solo viene del método; también viene de <b>cómo</b> escribimos la fórmula. Reescribirla para evitar restar números casi iguales puede salvar todas las cifras.</p>
    </article>`;

  const el = (s) => $(s, root);

  function sumDemo() {
    const n = Math.round(10 ** +el('[data-n]').value);
    el('[data-n-v]').textContent = n.toLocaleString('es-PE');
    let s = 0;
    for (let i = 0; i < n; i++) s += 0.1;
    const exact = n / 10;
    const e = errors(exact, s);
    el('[data-sum]').innerHTML = kpi('Resultado de la computadora', fmt(s, 17)) + kpi('Debería ser', fmt(exact, 17)) + kpi('Error relativo', `${fmt(e.et, 3)} %`, '', e.et > 1e-12 ? 'warn' : 'good');
    const ns = [];
    const es = [];
    for (let p = 0; p <= 7; p += 0.25) {
      const m = Math.round(10 ** p);
      let t = 0;
      for (let i = 0; i < m; i++) t += 0.1;
      ns.push(m);
      es.push(Math.max(Math.abs(t - m / 10) / (m / 10), 1e-17));
    }
    plot(el('[data-sum-plot]'), [
      { x: ns, y: es, mode: 'lines+markers', line: { color: K.coral, width: 2.5 }, marker: { size: 5 }, name: 'error relativo' },
      { x: [n], y: [Math.max(e.et / 100, 1e-17)], mode: 'markers', marker: { size: 13, color: K.yellow }, name: 'tu elección' },
    ], { xaxis: { type: 'log', title: { text: 'cantidad de sumas' } }, yaxis: { type: 'log', title: { text: 'error relativo' }, exponentformat: 'power' }, showlegend: false, margin: { t: 8 } });
  }

  function errCalc() {
    const tv = parseFloat(el('[data-tv]').value);
    const av = parseFloat(el('[data-av]').value);
    if (!Number.isFinite(tv) || !Number.isFinite(av)) { el('[data-err]').innerHTML = '<p class="note">Escribe dos números.</p>'; return; }
    const e = errors(tv, av);
    el('[data-err]').innerHTML = kpi('Error verdadero Eₜ', fmt(e.Et, 6)) + kpi('Error relativo εₜ', `${fmt(e.et, 4)} %`, '', e.et < 1 ? 'good' : e.et < 10 ? 'warn' : 'bad') + kpi('Cifras significativas correctas', Number.isFinite(e.sig) ? e.sig : 'todas', 'criterio εₜ < 0.5×10²⁻ⁿ %');
    setContext('errores', `Calculadora de errores: verdadero ${tv}, aproximado ${av}, εt = ${fmt(e.et, 4)} %, ${e.sig} cifras significativas.`);
  }

  function chopCalc() {
    const x = parseFloat(el('[data-num]').value);
    const d = +el('[data-d]').value;
    el('[data-d-v]').textContent = d;
    if (!Number.isFinite(x)) return;
    const c = chop(x, d);
    const r = round(x, d);
    el('[data-chop]').innerHTML = kpi('Cortando', fmt(c, 14), `error ${fmt(Math.abs((x - c) / x) * 100, 3)} %`, 'warn') + kpi('Redondeando', fmt(r, 14), `error ${fmt(Math.abs((x - r) / x) * 100, 3)} %`, 'good');
    const n = +el('[data-sc]').value;
    el('[data-sc-v]').textContent = n;
    el('[data-sc-out]').innerHTML = `Detén el cálculo cuando el error aproximado ε<sub>a</sub> &lt; ε<sub>s</sub> = 0.5 × 10<sup>2−${n}</sup> % = <b>${fmt(scarborough(n), 3)} %</b>. Ese ε<sub>s</sub> es el que usan los capítulos siguientes.`;
  }

  function cancel() {
    const xs = [];
    const naive = [];
    const stable = [];
    for (let p = -9; p <= 0; p += 0.05) {
      const x = 10 ** p;
      const truth = 2 * Math.sin(x / 2) ** 2 / (x * x);
      xs.push(x);
      naive.push(Math.max(Math.abs(((1 - Math.cos(x)) / (x * x) - truth) / truth), 1e-17));
      stable.push(Math.max(Math.abs((2 * Math.sin(x / 2) ** 2 / (x * x) - truth) / truth), 1e-17));
    }
    plot(el('[data-cancel]'), [
      { x: xs, y: naive, name: '(1 − cos x)/x²', mode: 'lines', line: { color: K.coral, width: 2.5 } },
      { x: xs, y: stable, name: '2·sen²(x/2)/x²', mode: 'lines', line: { color: K.mint, width: 2.5 } },
    ], {
      xaxis: { type: 'log', title: { text: 'x' }, exponentformat: 'power' },
      yaxis: { type: 'log', title: { text: 'error relativo' }, exponentformat: 'power', range: [-17.5, 0.5] },
      annotations: [chalkNote(-7.5, 0, '¡100 % de error!', K.coral, { xref: 'x', yref: 'y', ax: 40, ay: 40 }), chalkNote(-4, -16, 'siempre exacta', K.mint, { ax: 20, ay: -40 })],
    });
  }

  el('[data-n]').addEventListener('input', sumDemo);
  ['[data-tv]', '[data-av]'].forEach((s) => el(s).addEventListener('input', errCalc));
  ['[data-num]', '[data-d]', '[data-sc]'].forEach((s) => el(s).addEventListener('input', chopCalc));
  return { show() { sumDemo(); errCalc(); chopCalc(); cancel(); } };
}
