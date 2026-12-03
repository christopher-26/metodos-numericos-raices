// Capítulo 6: cuando Newton falla. Cuencas de atracción (fractal de Newton) y casos patológicos.
import { POLYS, newtonBasin } from '../num.js';
import { $, $$, fmt, setFn, FUNCS, setContext } from '../ui.js';

const PALETTE = [[244, 211, 94], [255, 138, 112], [124, 198, 242], [123, 224, 173]];

export function initFractal(root, { goTo }) {
  root.innerHTML = `
    <div class="duo">
      <article class="board-card">
        <h3>El fractal de Newton</h3>
        <p>Cada píxel es un punto de partida z₀ en el plano complejo. Se aplica Newton y se pinta del color de la raíz a la que llega; más oscuro significa que tardó más. En las fronteras, un cambio minúsculo en z₀ te lleva a una raíz totalmente distinta: eso es <b>sensibilidad a las condiciones iniciales</b>.</p>
        <div class="controls">
          <div class="seg" role="tablist" data-poly>${Object.entries(POLYS).map(([k, p], i) => `<button type="button" role="tab" data-v="${k}" aria-selected="${i === 0}">${p.name}</button>`).join('')}</div>
        </div>
        <div class="row wrap">
          <button class="ibtn" type="button" data-zoom="in" aria-label="Acercar">＋</button>
          <button class="ibtn" type="button" data-zoom="out" aria-label="Alejar">－</button>
          <button class="btn ghost small" type="button" data-zoom="reset">Vista completa</button>
        </div>
        <p class="hint">Toca el fractal para ver el recorrido de Newton desde ese punto. Arrastra para moverte.</p>
        <p class="explain" data-orbit aria-live="polite">Las regiones negras de z³ − 2z + 2 son puntos desde donde Newton entra en un <b>ciclo</b> (0 → 1 → 0 → …) y nunca converge.</p>
      </article>
      <figure class="fractal-fig">
        <canvas data-canvas width="720" height="720" aria-label="Fractal de Newton"></canvas>
        <figcaption class="mono" data-view></figcaption>
      </figure>
    </div>
    <h3 class="sub-h">Tres maneras de que un método abierto falle</h3>
    <div class="fails">
      <article class="fail"><h4>Ciclo</h4><p>En x³ − 2x + 2 con x₀ = 0, la tangente lleva a 1 y desde 1 vuelve a 0. Newton salta para siempre entre los dos.</p><button class="btn ghost small" type="button" data-load="ciclo">Verlo paso a paso</button></article>
      <article class="fail"><h4>Divergencia</h4><p>En arctan(x) con x₀ = 1.5 cada tangente es tan plana que manda la siguiente aproximación más lejos: −1.69, 2.32, −5.11…</p><button class="btn ghost small" type="button" data-load="atan">Verlo paso a paso</button></article>
      <article class="fail"><h4>Raíz múltiple</h4><p>En (x − 1)²(x + 2) la raíz x = 1 es doble: f′ también se anula y Newton pierde su convergencia cuadrática; avanza de forma lineal.</p><button class="btn ghost small" type="button" data-load="doble">Verlo paso a paso</button></article>
    </div>`;
  const el = (s) => $(s, root);
  const canvas = el('[data-canvas]');
  const ctx = canvas.getContext('2d');
  let poly = 'cubic';
  let view = { cx: 0, cy: 0, w: 4 };
  let job = 0;
  let image = null;

  function render() {
    const my = ++job;
    const W = canvas.width;
    const H = canvas.height;
    const img = ctx.createImageData(W, H);
    const scale = view.w / W;
    const P = POLYS[poly];
    let y = 0;
    el('[data-view]').textContent = `centro ${fmt(view.cx, 5)} ${view.cy >= 0 ? '+' : '−'} ${fmt(Math.abs(view.cy), 5)}i · ancho ${fmt(view.w, 4)}`;
    const chunk = () => {
      if (my !== job) return;
      const end = Math.min(H, y + 48);
      for (; y < end; y++) {
        for (let x = 0; x < W; x++) {
          const zr = view.cx + (x - W / 2) * scale;
          const zi = view.cy - (y - H / 2) * scale;
          const { root: r, k } = newtonBasin(poly, zr, zi, 48);
          const i = (y * W + x) * 4;
          if (r < 0) { img.data[i] = 10; img.data[i + 1] = 22; img.data[i + 2] = 19; } else {
            const shade = Math.max(0.18, 1 - k / 26);
            const c = PALETTE[r % PALETTE.length];
            img.data[i] = c[0] * shade + 22 * (1 - shade);
            img.data[i + 1] = c[1] * shade + 48 * (1 - shade);
            img.data[i + 2] = c[2] * shade + 43 * (1 - shade);
          }
          img.data[i + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      if (y < H) requestAnimationFrame(chunk);
      else {
        image = img;
        ctx.fillStyle = '#fff';
        P.roots.forEach(([rx, ry]) => {
          const px = W / 2 + (rx - view.cx) / scale;
          const py = H / 2 - (ry - view.cy) / scale;
          ctx.beginPath(); ctx.arc(px, py, 6, 0, 2 * Math.PI); ctx.fill();
          ctx.strokeStyle = '#16302B'; ctx.lineWidth = 2; ctx.stroke();
        });
      }
    };
    chunk();
  }

  function toComplex(ev) {
    const r = canvas.getBoundingClientRect();
    const px = ((ev.clientX - r.left) / r.width) * canvas.width;
    const py = ((ev.clientY - r.top) / r.height) * canvas.height;
    const scale = view.w / canvas.width;
    return [view.cx + (px - canvas.width / 2) * scale, view.cy - (py - canvas.height / 2) * scale];
  }

  function orbit([zr, zi]) {
    if (!image) return;
    ctx.putImageData(image, 0, 0);
    const P = POLYS[poly];
    const scale = view.w / canvas.width;
    const toPx = (x, y) => [canvas.width / 2 + (x - view.cx) / scale, canvas.height / 2 - (y - view.cy) / scale];
    let x = zr;
    let y = zi;
    const pts = [[x, y]];
    for (let k = 0; k < 30; k++) { [x, y] = P.step(x, y); pts.push([x, y]); if (!Number.isFinite(x)) break; }
    ctx.strokeStyle = '#EEF3EC'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 5]);
    ctx.beginPath();
    pts.forEach(([a, b], i) => { const [px, py] = toPx(a, b); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
    ctx.stroke(); ctx.setLineDash([]);
    pts.slice(0, 12).forEach(([a, b], i) => {
      const [px, py] = toPx(a, b);
      ctx.fillStyle = i ? '#EEF3EC' : '#FF8A70';
      ctx.beginPath(); ctx.arc(px, py, i ? 4 : 7, 0, 2 * Math.PI); ctx.fill();
    });
    const res = newtonBasin(poly, zr, zi, 60);
    const rootTxt = res.root < 0 ? '<b>no converge</b> (ciclo o caos)' : `converge a z = ${fmt(P.roots[res.root][0], 4)} ${P.roots[res.root][1] >= 0 ? '+' : '−'} ${fmt(Math.abs(P.roots[res.root][1]), 4)}i en <b>${res.k} iteraciones</b>`;
    el('[data-orbit]').innerHTML = `Desde z₀ = ${fmt(zr, 4)} ${zi >= 0 ? '+' : '−'} ${fmt(Math.abs(zi), 4)}i, Newton ${rootTxt}.`;
    setContext('fractal', `Fractal de Newton para ${P.name}: desde z0=${fmt(zr, 4)}+${fmt(zi, 4)}i ${res.root < 0 ? 'no converge' : `converge en ${res.k} it.`}.`);
  }

  // arrastrar para mover, tocar para ver la órbita
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, cx: view.cx, cy: view.cy, moved: false }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 6) drag.moved = true;
    if (drag.moved && image) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const k = canvas.width / canvas.getBoundingClientRect().width;
      ctx.putImageData(image, dx * k, dy * k);
    }
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!drag) return;
    const r = canvas.getBoundingClientRect();
    if (drag.moved) {
      const scale = view.w / r.width;
      view.cx = drag.cx - (e.clientX - drag.x) * scale;
      view.cy = drag.cy + (e.clientY - drag.y) * scale;
      render();
    } else orbit(toComplex(e));
    drag = null;
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const [zr, zi] = toComplex(e);
    const f = e.deltaY < 0 ? 0.7 : 1 / 0.7;
    view = { cx: zr + (view.cx - zr) * f, cy: zi + (view.cy - zi) * f, w: view.w * f };
    render();
  }, { passive: false });
  $$('[data-zoom]', root).forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.zoom === 'reset') view = { cx: 0, cy: 0, w: 4 };
    else view.w *= b.dataset.zoom === 'in' ? 0.5 : 2;
    render();
  }));
  $$('[data-poly] [data-v]', root).forEach((b) => b.addEventListener('click', () => {
    poly = b.dataset.v;
    $$('[data-poly] [data-v]', root).forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    view = { cx: 0, cy: 0, w: 4 };
    render();
  }));
  $$('[data-load]', root).forEach((b) => b.addEventListener('click', () => {
    setFn(FUNCS.find((f) => f.id === b.dataset.load));
    goTo('abiertos');
  }));
  let started = false;
  return { show() { if (!started) { started = true; render(); } } };
}
