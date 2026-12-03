// Profe Raíz: responde al instante con las explicaciones del curso y, si se activa, con una IA que corre en el navegador (sin clave ni costo).
import { $, $$, esc, getContext } from '../ui.js';
import { reply, md, typeInto, localAI, references, mountLocalAI } from '../freeai.js';
import { newton, bisection, npv, fmt } from '../num.js';

const KB = [
  { id: 'newton', keys: ['newton', 'tangente', 'rapido', 'cuadratic', 'raphson'], text: '**Newton-Raphson** traza la tangente en xᵢ y toma su corte con el eje: xᵢ₊₁ = xᵢ − f(xᵢ)/f′(xᵢ). Sale de cortar la serie de Taylor en el término lineal.\n\n- **Por qué es rápido:** cerca de la raíz el error se eleva al cuadrado en cada paso (convergencia cuadrática). Si tienes 3 cifras correctas, en el siguiente paso tendrás unas 6.\n- **Por qué puede fallar:** si f′(x) ≈ 0 la tangente es casi horizontal y te manda lejos; si x₀ está lejos puede divergir; y en algunas funciones entra en un ciclo.\n\nPruébalo en el capítulo 4 con el ejemplo «arctan» y x₀ = 1.5, y luego con x₀ = 1.' },
  { id: 'biseccion', keys: ['biseccion', 'intervalo', 'cerrado', 'mitad', 'en vez de newton', 'conviene'], text: '**Bisección** necesita un intervalo [a, b] con f(a)·f(b) < 0. Toma el punto medio, mira en qué mitad cambia el signo y descarta la otra.\n\n- **Ventaja:** siempre converge, y sabes de antemano cuántas iteraciones necesitas: n ≥ log₂(Δx₀/Eₐ).\n- **Desventaja:** es lento, gana unas 0.3 cifras por paso.\n\n**¿Cuándo usarla en vez de Newton?** Cuando no puedes permitirte que falle (un controlador, un programa automático), cuando no tienes buen punto inicial o cuando la derivada no existe o es difícil. Muchas librerías combinan ambos: bisección para acercarse y Newton para terminar rápido.' },
  { id: 'falsa', keys: ['falsa posicion', 'regula', 'falsa'], text: '**Falsa posición** también encierra la raíz, pero en lugar del punto medio usa el corte de la recta que une (a, f(a)) y (b, f(b)): xᵣ = b − f(b)(a − b)/(f(a) − f(b)). Suele converger más rápido que bisección, aunque si la función es muy curva uno de los extremos se queda fijo y avanza lento.' },
  { id: 'secante', keys: ['secante', 'sin derivada', 'derivada cara'], text: 'La **secante** reemplaza la derivada de Newton por la pendiente entre los dos últimos puntos: xᵢ₊₁ = xᵢ − f(xᵢ)(xᵢ₋₁ − xᵢ)/(f(xᵢ₋₁) − f(xᵢ)). Su orden de convergencia es ≈ 1.618 (el número áureo) y solo evalúa f una vez por iteración. Conviene cuando la derivada es difícil o cara de calcular.' },
  { id: 'cifras', keys: ['cifra', 'significativa', 'tolerancia', 'scarborough', 'detener', 'parar', 'criterio'], text: 'Tener **n cifras significativas correctas** quiere decir que los primeros n dígitos (sin contar ceros a la izquierda) son confiables. Para lograrlo, detén la iteración cuando el error aproximado\n\nεₐ = |(xᵢ₊₁ − xᵢ)/xᵢ₊₁| · 100 %\n\nsea menor que εₛ = 0.5 × 10^(2−n) %. Con n = 4: εₛ = 0.5 × 10⁻² = **0.005 %**. Pruébalo en el capítulo 1 con el control «¿Cuándo detener una iteración?».' },
  { id: 'error', keys: ['error relativo', 'error absoluto', 'error verdadero', 'error aproximado', 'que es el error'], text: 'El **error verdadero** es Eₜ = valor verdadero − aproximación. El **error relativo** εₜ = |Eₜ / valor verdadero| · 100 % compara el error con el tamaño de lo que mides: 1 cm de error en un puente de 100 m es mínimo, en un tornillo de 2 cm es enorme. Cuando no conoces el valor verdadero (casi siempre), usas el **error aproximado** εₐ entre dos iteraciones seguidas.' },
  { id: 'taylor', keys: ['taylor', 'serie', 'polinomio', 'truncamiento', 'propagacion'], text: 'La **serie de Taylor** aproxima f cerca de un punto a con un polinomio: f(a) + f′(a)(x − a) + f″(a)(x − a)²/2! + … Cortarla en el término n deja un **error de truncamiento** del orden de (x − a)ⁿ⁺¹: más términos y más cerca de a, mejor.\n\nTambién sirve para la **propagación del error**: si x tiene un error Δx, entonces Δf ≈ |f′(x)|·Δx. Y Newton-Raphson sale de cortar Taylor en el término lineal.' },
  { id: 'flotante', keys: ['flotante', '0.1', 'redondeo', 'epsilon', 'maquina', 'binario'], text: 'La computadora guarda los números en binario con 52 bits de mantisa (unas 16 cifras decimales). 0.1 no tiene representación exacta en binario (como 1/3 en decimal), por eso **0.1 + 0.2 = 0.30000000000000004**. El **épsilon de máquina** 2⁻⁵² ≈ 2.2×10⁻¹⁶ es el número más pequeño que, sumado a 1, cambia el resultado.' },
  { id: 'cancelacion', keys: ['cancelacion', 'restar', 'catastrof'], text: 'La **cancelación catastrófica** ocurre al restar dos números casi iguales: las cifras iguales se anulan y solo queda el ruido del redondeo. Ejemplo: 1 − cos(10⁻⁸) da 0 en la computadora, aunque el valor real es 5×10⁻¹⁷. Se evita reescribiendo la fórmula, por ejemplo 2·sen²(x/2) en lugar de 1 − cos x.' },
  { id: 'tir', keys: ['tir', 'van', 'inversion', 'proyecto', 'cok', 'empresarial'], text: 'La **TIR** es la tasa r que hace VAN(r) = Σ Fₜ/(1 + r)ᵗ = 0. Con más de 4 periodos no hay fórmula para despejar r, así que se busca la raíz con bisección o Newton.\n\n**Regla de decisión:** si TIR > COK (lo que exige el inversionista), el VAN al COK es positivo y conviene invertir; si no, el proyecto destruye valor. Practica en el capítulo 7 cambiando los flujos.' },
  { id: 'colebrook', keys: ['colebrook', 'friccion', 'tuberia', 'reynolds', 'civil'], text: 'La ecuación de **Colebrook** da el factor de fricción f en tuberías: 1/√f = −2·log₁₀(ε/(3.7D) + 2.51/(Re·√f)). Como f aparece en ambos lados, se resuelve con Newton (converge en 3 o 4 iteraciones). Con f se calcula la pérdida de carga h_f = f·(L/D)·V²/(2g) y la potencia de la bomba. Es la base del diseño de redes de agua.' },
  { id: 'paracaidista', keys: ['paracaid', 'arrastre', 'chapra'], text: 'En el **paracaidista**, v(t) = (g·m/c)(1 − e^(−c·t/m)). Si quieres que a los 10 s vaya a 40 m/s, necesitas el c que cumple f(c) = v(10; c) − 40 = 0. No se puede despejar c, así que se busca la raíz: con m = 68.1 kg, c ≈ 14.80 kg/s.' },
  { id: 'convergencia', keys: ['convergencia', 'orden', 'converge', 'carrera', 'gana'], text: 'El **orden de convergencia** p indica cómo baja el error: eᵢ₊₁ ≈ C·eᵢᵖ.\n\n- Bisección: p = 1 (lineal).\n- Falsa posición: lineal, a veces algo mejor.\n- Secante: p ≈ 1.618.\n- Newton: p = 2 (cuadrática).\n\nPero el costo real son las evaluaciones de f: Newton evalúa f y f′ en cada paso. En el capítulo 5 ves ambos datos con tu propia función.' },
  { id: 'fractal', keys: ['fractal', 'cuenca', 'complejo', 'falla', 'ciclo', 'diverge'], text: 'El **fractal de Newton** pinta cada punto inicial del plano complejo según la raíz a la que llega. En las fronteras, dos puntos de partida casi iguales llevan a raíces distintas: los métodos abiertos son **sensibles al punto inicial**. Las tres fallas típicas son: ciclo (x³ − 2x + 2 desde 0), divergencia (arctan desde 1.5) y raíz múltiple, donde Newton se vuelve lento.' },
  { id: 'carreras', keys: ['carrera', 'sirve', 'para que', 'vida real', 'aplica', 'ingenieria'], text: 'Encontrar raíces aparece en todas las carreras:\n\n- **Civil:** factor de fricción (Colebrook), profundidad normal en canales (Manning), deflexión de vigas.\n- **Sistemas:** algoritmos de optimización, gráficos 3D (intersección de rayos), aprendizaje automático.\n- **Empresarial:** TIR, punto de equilibrio no lineal, tasas de interés de un crédito.' },
  { default: true, keys: [], text: 'Puedo explicarte el **error** y el punto flotante, las **series de Taylor**, **bisección**, **falsa posición**, **Newton-Raphson**, **secante**, el **orden de convergencia**, por qué **Newton falla** y las aplicaciones (**TIR, Colebrook, paracaidista**). También puedo **ponerte un ejercicio** o **explicarte lo último que hiciste** en el simulador. Prueba: «¿cuándo conviene bisección en vez de Newton?».' },
];

const AI_SYSTEM = 'Eres Profe Raíz, tutor de Métodos Numéricos (Unidad 1: errores, series de Taylor, bisección, falsa posición, Newton-Raphson y secante) para estudiantes de ingeniería de la Universidad Continental, en Perú. Responde SIEMPRE en español, claro y breve (máximo 90 palabras, sin repetir la referencia), con la intuición antes que la fórmula. Usa la REFERENCIA DEL CURSO como fuente principal y no inventes datos. Escribe la matemática con símbolos simples, sin LaTeX.';

const MODULE_KEYS = { errores: 'error', taylor: 'taylor', cerrados: 'biseccion', abiertos: 'newton', carrera: 'convergencia', fractal: 'fractal', casos: 'tir', quiz: 'convergencia' };

function exercise() {
  const pick = Math.floor(Math.random() * 4);
  if (pick === 0) {
    const a = [3, 5, 7, 10, 11, 13][Math.floor(Math.random() * 6)];
    const x0 = Math.ceil(Math.sqrt(a));
    const r = newton((x) => x * x - a, x0, { tol: 1e-12 });
    const xs = r.iters.slice(0, 3).map((s) => fmt(s.xn, 10));
    return `**Ejercicio (Newton-Raphson):** calcula √${a} resolviendo f(x) = x² − ${a} = 0 con x₀ = ${x0}. Haz 3 iteraciones y calcula εₐ en cada una.\n\nPista: f′(x) = 2x, así que xᵢ₊₁ = xᵢ − (xᵢ² − ${a})/(2xᵢ).\n\n[[x₁ = ${xs[0]}, x₂ = ${xs[1]}, x₃ = ${xs[2]}. Valor real: √${a} = ${fmt(Math.sqrt(a), 12)}. Fíjate cómo se duplican las cifras correctas.]]`;
  }
  if (pick === 1) {
    const c = [2, 3, 4, 5][Math.floor(Math.random() * 4)];
    const f = (x) => x ** 3 + x - c;
    const r = bisection(f, 0, 2, { tol: 1e-12, maxIter: 4 });
    const last = r.iters[r.iters.length - 1];
    const fin = f(last.a) * last.fx < 0 ? [last.a, last.x] : [last.x, last.b];
    return `**Ejercicio (bisección):** encuentra la raíz de f(x) = x³ + x − ${c} en [0, 2]. Haz 4 iteraciones e indica el intervalo final.\n\n[[Puntos medios: ${r.iters.map((s) => fmt(s.x, 6)).join(', ')}. Intervalo final: [${fmt(fin[0], 6)}, ${fmt(fin[1], 6)}]. La raíz verdadera es ${fmt(newton(f, 1, { tol: 1e-14 }).root, 10)}. ¿Cuántas iteraciones necesitarías para un error menor que 0.001? n ≥ log₂(2/0.001) ≈ 11.]]`;
  }
  if (pick === 2) {
    const I = [1000, 2000, 5000][Math.floor(Math.random() * 3)];
    const f1 = Math.round(I * (0.5 + Math.random() * 0.2));
    const f2 = Math.round(I * (0.6 + Math.random() * 0.2));
    const flows = [-I, f1, f2];
    const r = bisection((x) => npv(x, flows), -0.5, 2, { tol: 1e-12, maxIter: 200 });
    return `**Ejercicio (TIR):** un proyecto cuesta S/ ${I} hoy y devuelve S/ ${f1} en el año 1 y S/ ${f2} en el año 2. Plantea VAN(r) = 0 y encuentra la TIR. ¿Conviene si el COK es 12 %?\n\nPista: −${I} + ${f1}/(1 + r) + ${f2}/(1 + r)² = 0.\n\n[[TIR = ${fmt(r.root * 100, 6)} %. ${r.root > 0.12 ? 'Como supera el 12 %, conviene invertir.' : 'Como es menor que 12 %, no conviene.'} Con 2 periodos también puedes despejar con la fórmula cuadrática usando u = 1/(1 + r).]]`;
  }
  const tv = +(Math.PI).toFixed(10);
  const ap = [3.14, 3.1416, 22 / 7][Math.floor(Math.random() * 3)];
  const et = Math.abs((tv - ap) / tv) * 100;
  return `**Ejercicio (errores):** si aproximas π con ${fmt(ap, 8)}, ¿cuál es el error verdadero, el error relativo porcentual y cuántas cifras significativas son correctas?\n\n[[Eₜ = ${fmt(tv - ap, 6)}; εₜ = ${fmt(et, 4)} %; cifras significativas correctas: ${Math.max(0, Math.floor(2 - Math.log10(et / 0.5)))} (criterio εₜ < 0.5 × 10^(2−n) %).]]`;
}

export function initTutor(root) {
  root.innerHTML = `
    <article class="board-card wide tutor">
      <div class="tutor-head">
        <div class="avatar" aria-hidden="true">√</div>
        <div><h3>Profe Raíz</h3><p class="hint">Escribe tu duda y responde al instante, también sin internet. Ve lo que hiciste en los capítulos y te pone ejercicios con solución.</p></div>
      </div>
      <div class="chat" data-chat aria-live="polite"><p class="chat-empty">Pregúntame lo que no te quedó claro, o toca una de estas preguntas:</p></div>
      <div class="chips">
        <button type="button" class="chip">¿Por qué Newton es tan rápido y a la vez puede fallar?</button>
        <button type="button" class="chip">Explícame lo último que hice en el simulador</button>
        <button type="button" class="chip">¿Cuándo conviene bisección en vez de Newton?</button>
        <button type="button" class="chip">Ponme un ejercicio para practicar</button>
        <button type="button" class="chip">¿Qué significa tener 4 cifras significativas correctas?</button>
        <button type="button" class="chip">¿Para qué sirve esto en mi carrera?</button>
      </div>
      <div data-localai></div>
      <form class="ask" data-ask>
        <textarea data-q rows="2" placeholder="Escribe tu pregunta…" aria-label="Pregunta para el tutor"></textarea>
        <button class="btn" type="submit" data-send>Preguntar</button>
      </form>
    </article>`;
  const el = (s) => $(s, root);
  const chat = el('[data-chat]');
  let busy = false;
  const bubble = (role, html) => {
    $('.chat-empty', chat)?.remove();
    const d = document.createElement('div');
    d.className = `msg ${role}`;
    d.innerHTML = `<p>${html}</p>`;
    chat.appendChild(d);
    chat.scrollTop = chat.scrollHeight;
    return d;
  };
  const aiReady = mountLocalAI(el('[data-localai]'));
  const history = [];
  async function ask(q) {
    if (busy || !q.trim()) return;
    busy = true;
    bubble('user', esc(q));
    const out = bubble('assistant', 'Pensando…');
    out.classList.add('pending');
    const p = out.querySelector('p');
    const instant = reply(q, { kb: KB, context: getContext(), moduleKeys: MODULE_KEYS, exercise });
    const n = q.toLowerCase();
    const useAI = aiReady() && !/(ejercicio|practicar|practica|reto)/.test(n);
    if (!useAI) {
      setTimeout(() => {
        out.classList.remove('pending');
        typeInto(p, md(instant, esc), () => { busy = false; chat.scrollTop = chat.scrollHeight; });
      }, 450);
      return;
    }
    // 1) Si el curso tiene una explicación para esta pregunta, sale al instante.
    const refs = references(q, KB, 1);
    let aiOut = out;
    if (refs) {
      await new Promise((r) => setTimeout(r, 350));
      out.classList.remove('pending');
      await new Promise((r) => typeInto(p, md(instant, esc), r));
      aiOut = bubble('assistant ai', 'La IA de tu dispositivo está escribiendo…');
      aiOut.classList.add('pending');
    }
    // 2) La IA del dispositivo escribe su propia respuesta, corta, con el curso y tus resultados como referencia.
    const ap = aiOut.querySelector('p');
    const ctx = Object.entries(getContext()).slice(-2).map(([k, v]) => `- ${k}: ${v}`).join('\n') || '- (sin resultados todavía)';
    const messages = [
      { role: 'system', content: AI_SYSTEM },
      ...history.slice(-2),
      { role: 'user', content: `REFERENCIA DEL CURSO:\n${refs || 'No hay referencia específica.'}\n\nRESULTADOS DEL ESTUDIANTE:\n${ctx}\n\nPREGUNTA: ${q}` },
    ];
    try {
      const text = await localAI.chat(messages, (t) => { aiOut.classList.remove('pending'); ap.innerHTML = `<b class="ai-tag">IA en tu dispositivo:</b> ${md(t, esc)}`; chat.scrollTop = chat.scrollHeight; });
      history.push({ role: 'user', content: q }, { role: 'assistant', content: text });
    } catch {
      aiOut.classList.remove('pending');
      if (refs) aiOut.remove(); else ap.innerHTML = md(instant, esc);
    }
    busy = false;
  }

  el('[data-ask]').addEventListener('submit', (e) => { e.preventDefault(); const q = el('[data-q]').value; el('[data-q]').value = ''; ask(q); });
  el('[data-q]').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); el('[data-ask]').requestSubmit(); } });
  $$('.chip', root).forEach((c) => c.addEventListener('click', () => ask(c.textContent)));
  return { show() {} };
}
