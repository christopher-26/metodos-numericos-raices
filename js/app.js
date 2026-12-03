// Arranque: cada capítulo se inicializa cuando entra en pantalla; el riel lateral marca el capítulo actual.
import { $, $$ } from './ui.js';
import { initErrores } from './sec/errores.js';
import { initTaylor } from './sec/taylor.js';
import { initCerrados } from './sec/cerrados.js';
import { initAbiertos } from './sec/abiertos.js';
import { initCarrera } from './sec/carrera.js';
import { initFractal } from './sec/fractal.js';
import { initCasos } from './sec/casos.js';
import { initQuiz } from './sec/quiz.js';
import { initTutor } from './sec/tutor.js';

const goTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
const INITS = {
  errores: initErrores, taylor: initTaylor, cerrados: initCerrados, abiertos: initAbiertos, carrera: initCarrera,
  fractal: (r) => initFractal(r, { goTo }), casos: initCasos, quiz: initQuiz, tutor: initTutor,
};
const mods = {};

const guard = (id, fn) => {
  try { fn(); } catch (err) {
    console.error(err);
    $(`#${id} [data-mount]`)?.insertAdjacentHTML('afterbegin', `<p class="note bad">Este capítulo tuvo un error: ${err.message}</p>`);
  }
};

// Todos los capítulos se construyen y dibujan al cargar, uno tras otro, para que la página
// no cambie de alto después y los enlaces del menú lleven exactamente al capítulo.
Object.keys(INITS).forEach((id) => guard(id, () => { mods[id] = INITS[id]($(`#${id} [data-mount]`)); }));
(async () => {
  for (const id of Object.keys(INITS)) {
    guard(id, () => mods[id]?.show?.());
    await new Promise((r) => setTimeout(r, 40));
  }
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
})();
// La carrera arranca sola la primera vez que se ve
let raced = false;
new IntersectionObserver((entries) => {
  if (!raced && entries.some((e) => e.isIntersecting) && mods.carrera?.race) { raced = true; setTimeout(() => mods.carrera.race(), 400); }
}, { threshold: 0.3 }).observe($('#carrera .track') || $('#carrera'));

// Riel: marca el capítulo visible
const links = $$('.rail a');
const spy = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    links.forEach((a) => {
      const on = a.getAttribute('href') === `#${e.target.id}`;
      a.classList.toggle('on', on);
      if (on) { a.setAttribute('aria-current', 'true'); a.scrollIntoView?.({ block: 'nearest', inline: 'center' }); } else a.removeAttribute('aria-current');
    });
  });
}, { rootMargin: '-45% 0px -50% 0px' });
$$('.chapter, #inicio').forEach((s) => spy.observe(s));

// Cuando un capítulo pide ir a otro con una función cargada, se vuelve a dibujar al llegar
window.addEventListener('hashchange', () => { const id = location.hash.slice(1); if (mods[id]) mods[id].show?.(); });

// ---------- portada: Newton dibujado con tiza ----------
(function hero() {
  const canvas = $('#chalk');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const f = (x) => x ** 3 - x - 2;
  const df = (x) => 3 * x * x - 1;
  const X = [-1.2, 3.3];
  const Y = [-4, 12];
  let W;
  let H;
  const size = () => {
    const r = canvas.getBoundingClientRect();
    W = canvas.width = Math.round(r.width * dpr);
    H = canvas.height = Math.round(r.height * dpr);
  };
  const px = (x) => ((x - X[0]) / (X[1] - X[0])) * W;
  const py = (y) => H - ((y - Y[0]) / (Y[1] - Y[0])) * H;
  const steps = [];
  let x = 3;
  for (let k = 0; k < 4; k++) { const xn = x - f(x) / df(x); steps.push([x, xn]); x = xn; }

  function chalkLine(pts, color, width, t = 1) {
    const n = Math.max(2, Math.floor(pts.length * t));
    for (let pass = 0; pass < 3; pass++) {
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.globalAlpha = pass === 0 ? 0.95 : 0.25;
      ctx.lineWidth = width * dpr * (pass === 0 ? 1 : 1.8);
      ctx.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const j = pass ? (Math.sin(i * 12.9898 + pass * 78.233) * 0.8) * dpr : 0;
        const [a, b] = pts[i];
        if (i) ctx.lineTo(a + j, b - j); else ctx.moveTo(a + j, b - j);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  const label = (text, a, b, color) => { ctx.font = `${Math.max(15, Math.min(26, W / dpr / 24)) * dpr}px Caveat, cursive`; ctx.fillStyle = color; ctx.fillText(text, a, b); };

  let start = null;
  function frame(ts) {
    if (start === null) start = ts;
    const t = reduce ? 99 : (ts - start) / 1000;
    ctx.clearRect(0, 0, W, H);
    // ejes
    chalkLine([[px(X[0]), py(0)], [px(X[1]), py(0)]], 'rgba(238,243,236,.55)', 1.6);
    chalkLine([[px(0), py(Y[0])], [px(0), py(Y[1])]], 'rgba(238,243,236,.35)', 1.2);
    // curva
    const curve = [];
    for (let i = 0; i <= 160; i++) { const xx = X[0] + ((X[1] - X[0]) * i) / 160; curve.push([px(xx), py(f(xx))]); }
    chalkLine(curve, '#EEF3EC', 3, Math.min(1, t / 1.6));
    label('f(x) = x³ − x − 2', px(1.85), py(10.2), 'rgba(238,243,236,.8)');
    // pasos de Newton
    steps.forEach(([a, b], k) => {
      const t0 = 1.8 + k * 1.5;
      if (t < t0) return;
      const p = Math.min(1, (t - t0) / 0.9);
      chalkLine([[px(a), py(0)], [px(a), py(f(a))]], 'rgba(244,211,94,.7)', 1.4, p);
      if (p > 0.3) {
        const xa = a + 0.35;
        chalkLine([[px(xa), py(f(a) + df(a) * (xa - a))], [px(b - 0.12), py(f(a) + df(a) * (b - 0.12 - a))]], '#FF8A70', 2.4, Math.min(1, (p - 0.3) / 0.7));
      }
      if (p >= 1) {
        ctx.fillStyle = '#F4D35E';
        ctx.beginPath(); ctx.arc(px(b), py(0), 5 * dpr, 0, 2 * Math.PI); ctx.fill();
        if (k < 3) label(`x${['₁', '₂', '₃'][k]}`, px(b) - 8 * dpr, py(0) + 30 * dpr, '#F4D35E');
      }
    });
    if (t > 8.2) label('¡raíz! x ≈ 1.52138', px(0.25), py(-2.6), '#7BE0AD');
    if (!reduce) {
      if (t > 11.5) start = ts;
      requestAnimationFrame(frame);
    }
  }
  size();
  window.addEventListener('resize', size);
  if (document.fonts?.ready) document.fonts.ready.then(() => requestAnimationFrame(frame)); else requestAnimationFrame(frame);
})();
