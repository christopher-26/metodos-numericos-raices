// Capítulo 8: pon a prueba tu criterio. Situaciones de decisión con retroalimentación.
import { $, $$, setContext } from '../ui.js';

const Q = [
  { q: 'Programas un controlador que debe encontrar una raíz en un intervalo conocido y <b>nunca puede fallar</b>, aunque tarde un poco más.', opts: ['Newton-Raphson', 'Bisección', 'Secante'], a: 1,
    why: 'Bisección siempre converge si f(a)·f(b) &lt; 0 y además sabes de antemano cuántas iteraciones necesitas: n = log₂(Δx₀/Eₐ). Los métodos abiertos pueden divergir.' },
  { q: 'Necesitas 14 cifras correctas lo más rápido posible, tienes un buen punto inicial y la derivada es fácil de calcular.', opts: ['Newton-Raphson', 'Bisección', 'Falsa posición'], a: 0,
    why: 'Cerca de la raíz Newton duplica las cifras correctas en cada iteración (convergencia cuadrática). Con 4 o 5 pasos tienes las 14 cifras.' },
  { q: 'La función viene de una simulación costosa: no tienes fórmula para f′(x) y cada evaluación tarda 10 minutos.', opts: ['Newton con derivada analítica', 'Secante', 'Bisección con 60 iteraciones'], a: 1,
    why: 'La secante no necesita derivada y solo hace una evaluación nueva por iteración, con orden ≈ 1.618. Es la opción más económica.' },
  { q: 'Newton avanza muy lento en f(x) = (x − 1)²(x + 2) cerca de x = 1. ¿Por qué?', opts: ['Por error de redondeo', 'Porque x = 1 es raíz doble y f′(1) = 0', 'Porque el punto inicial es negativo'], a: 1,
    why: 'En una raíz múltiple la derivada también se anula, y Newton pasa de convergencia cuadrática a lineal. Se arregla con Newton modificado: xᵢ₊₁ = xᵢ − m·f/f′, con m la multiplicidad.' },
  { q: 'Un programa calcula (1 − cos x)/x² con x = 10⁻⁸ y devuelve 0 en vez de 0.5. ¿Qué pasó?', opts: ['Error de truncamiento de Taylor', 'Cancelación catastrófica por restar números casi iguales', 'Overflow'], a: 1,
    why: 'cos(10⁻⁸) se redondea a exactamente 1 en doble precisión, y 1 − 1 = 0. Reescribir como 2·sen²(x/2)/x² evita la resta y conserva todas las cifras.' },
  { q: 'Quieres detener la iteración cuando tengas 4 cifras significativas correctas. ¿Qué tolerancia εₛ usas?', opts: ['εₛ = 0.0005 %', 'εₛ = 0.005 %', 'εₛ = 0.5 %'], a: 1,
    why: 'Criterio de Scarborough: εₛ = 0.5 × 10^(2−n) %. Con n = 4: 0.5 × 10⁻² = 0.005 %.' },
  { q: 'Un proyecto tiene TIR = 9 % y el inversionista exige un COK de 12 %. ¿Qué recomiendas?', opts: ['Invertir: la TIR es positiva', 'No invertir: rinde menos de lo exigido', 'Depende solo del VAN a 0 %'], a: 1,
    why: 'Si la TIR es menor que el costo de oportunidad, el VAN al COK es negativo: el proyecto destruye valor aunque su TIR sea positiva.' },
];

export function initQuiz(root) {
  let i = 0;
  let score = 0;
  let answered = false;
  root.innerHTML = `
    <article class="board-card wide quiz">
      <div class="quiz-top"><span class="mono" data-count></span><span class="mono" data-score></span></div>
      <div class="quiz-bar"><span data-bar></span></div>
      <p class="quiz-q" data-q></p>
      <div class="quiz-opts" data-opts></div>
      <p class="quiz-why" data-why aria-live="polite"></p>
      <button class="btn" type="button" data-next hidden>Siguiente</button>
    </article>`;
  const el = (s) => $(s, root);
  function render() {
    answered = false;
    if (i >= Q.length) {
      el('[data-q]').innerHTML = `Terminaste con <b>${score} de ${Q.length}</b>. ${score === Q.length ? '¡Criterio de ingeniero! Ya sabes elegir el método según el problema.' : score >= 5 ? 'Muy bien. Repasa las explicaciones de las que fallaste.' : 'Vuelve a los capítulos 3 a 6 y pruébalo otra vez.'}`;
      el('[data-opts]').innerHTML = '<button class="btn" type="button" data-restart>Intentar de nuevo</button>';
      el('[data-why]').textContent = '';
      el('[data-next]').hidden = true;
      el('[data-bar]').style.width = '100%';
      setContext('quiz', `Quiz terminado: ${score}/${Q.length}.`);
      return;
    }
    const q = Q[i];
    el('[data-count]').textContent = `Situación ${i + 1} de ${Q.length}`;
    el('[data-score]').textContent = `Aciertos: ${score}`;
    el('[data-bar]').style.width = `${(i / Q.length) * 100}%`;
    el('[data-q]').innerHTML = q.q;
    el('[data-opts]').innerHTML = q.opts.map((o, k) => `<button class="opt" type="button" data-k="${k}">${o}</button>`).join('');
    el('[data-why]').innerHTML = '';
    el('[data-next]').hidden = true;
  }
  el('[data-opts]').addEventListener('click', (e) => {
    if (e.target.closest('[data-restart]')) { i = 0; score = 0; render(); return; }
    const b = e.target.closest('[data-k]');
    if (!b || answered) return;
    answered = true;
    const q = Q[i];
    const ok = +b.dataset.k === q.a;
    if (ok) score++;
    $$('[data-k]', root).forEach((x) => { x.disabled = true; if (+x.dataset.k === q.a) x.classList.add('right'); });
    if (!ok) b.classList.add('wrong');
    el('[data-why]').innerHTML = `${ok ? '<b>¡Bien!</b>' : '<b>No exactamente.</b>'} ${q.why}`;
    el('[data-score]').textContent = `Aciertos: ${score}`;
    el('[data-next]').hidden = false;
    el('[data-next]').focus();
  });
  el('[data-next]').addEventListener('click', () => { i++; render(); });
  render();
  return { show() {} };
}
