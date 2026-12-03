// Núcleo numérico de la Unidad 1: errores, series de Taylor y métodos para encontrar raíces.
// Sin dependencias: funciona en el navegador y en Node (pruebas).

export const fmt = (x, d = 6) => {
  if (x === null || x === undefined || Number.isNaN(x)) return '—';
  if (!Number.isFinite(x)) return x > 0 ? '∞' : '−∞';
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a >= 1e7 || a < 1e-5) {
    const [m, e] = x.toExponential(Math.max(1, d - 2)).split('e');
    const sup = String(+e).replace(/[-0-9]/g, (c) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)]);
    return `${String(+m).replace('-', '−')}×10${sup}`;
  }
  return String(+x.toPrecision(d)).replace('-', '−');
};

// ---------- errores ----------
export function errors(trueVal, approx) {
  const Et = trueVal - approx;
  const et = trueVal !== 0 ? Math.abs(Et / trueVal) * 100 : NaN;
  return { Et, et, sig: sigFigs(et) };
}

/** Cifras significativas correctas según el criterio de Scarborough: εs = 0.5×10^(2−n) %. */
export const sigFigs = (etPercent) => (etPercent > 0 ? Math.max(0, Math.floor(2 - Math.log10(etPercent / 0.5))) : Infinity);
export const scarborough = (n) => 0.5 * 10 ** (2 - n);

export function machineEpsilon() {
  let eps = 1;
  let k = 0;
  while (1 + eps / 2 > 1) { eps /= 2; k++; }
  return { eps, k };
}

export const chop = (x, n) => {
  if (x === 0) return 0;
  const p = n - 1 - Math.floor(Math.log10(Math.abs(x)));
  const f = 10 ** p;
  return Math.trunc(x * f) / f;
};
export const round = (x, n) => (x === 0 ? 0 : +x.toPrecision(n));

// ---------- series de Taylor ----------
export const TAYLOR = {
  exp: { name: 'eˣ', f: Math.exp, d: (k, a) => Math.exp(a) },
  sin: { name: 'sen x', f: Math.sin, d: (k, a) => [Math.sin(a), Math.cos(a), -Math.sin(a), -Math.cos(a)][k % 4] },
  cos: { name: 'cos x', f: Math.cos, d: (k, a) => [Math.cos(a), -Math.sin(a), -Math.cos(a), Math.sin(a)][k % 4] },
  ln1: { name: 'ln(1 + x)', f: (x) => Math.log(1 + x), d: (k, a) => (k === 0 ? Math.log(1 + a) : ((-1) ** (k - 1) * fact(k - 1)) / (1 + a) ** k), domain: [-0.99, 3] },
  geo: { name: '1 / (1 − x)', f: (x) => 1 / (1 - x), d: (k, a) => fact(k) / (1 - a) ** (k + 1), domain: [-3, 0.99] },
};
export function fact(n) { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; }

/** Términos y aproximaciones sucesivas de la serie de Taylor de fn alrededor de a, evaluada en x. */
export function taylorTerms(key, a, x, n) {
  const T = TAYLOR[key];
  const out = [];
  let sum = 0;
  for (let k = 0; k <= n; k++) {
    const term = (T.d(k, a) / fact(k)) * (x - a) ** k;
    const prev = sum;
    sum += term;
    const tv = T.f(x);
    out.push({ k, term, sum, et: Math.abs((tv - sum) / tv) * 100, ea: k ? Math.abs((sum - prev) / sum) * 100 : null });
  }
  return out;
}
export const taylorPoly = (key, a, n) => (x) => {
  const T = TAYLOR[key];
  let s = 0;
  for (let k = 0; k <= n; k++) s += (T.d(k, a) / fact(k)) * (x - a) ** k;
  return s;
};

// ---------- derivada numérica ----------
export const derivative = (f, x) => {
  const h = 1e-6 * Math.max(1, Math.abs(x));
  return (f(x + h) - f(x - h)) / (2 * h);
};

// ---------- métodos para raíces ----------
const relErr = (xn, xo) => (xn !== 0 ? Math.abs((xn - xo) / xn) * 100 : Math.abs(xn - xo) * 100);

export function bisection(f, a, b, { tol = 1e-6, maxIter = 100 } = {}) {
  let fa = f(a);
  const fb = f(b);
  let evals = 2;
  if (!Number.isFinite(fa) || !Number.isFinite(fb)) return { ok: false, error: 'f no está definida en algún extremo del intervalo.', iters: [] };
  if (fa * fb > 0) return { ok: false, error: `f(a) = ${fmt(fa, 4)} y f(b) = ${fmt(fb, 4)} tienen el mismo signo: el intervalo no encierra una raíz (o encierra un número par).`, iters: [] };
  const iters = [];
  let xr = a;
  for (let k = 1; k <= maxIter; k++) {
    const xo = xr;
    xr = (a + b) / 2;
    const fr = f(xr);
    evals++;
    const ea = k > 1 ? relErr(xr, xo) : null;
    iters.push({ k, a, b, x: xr, fx: fr, ea, evals });
    if (fr === 0 || (ea !== null && ea < tol * 100)) return { ok: true, root: xr, iters, evals, converged: true };
    if (fa * fr < 0) b = xr; else { a = xr; fa = fr; }
  }
  return { ok: true, root: xr, iters, evals, converged: false };
}

export function falsePosition(f, a, b, { tol = 1e-6, maxIter = 100 } = {}) {
  let fa = f(a);
  let fb = f(b);
  let evals = 2;
  if (!Number.isFinite(fa) || !Number.isFinite(fb)) return { ok: false, error: 'f no está definida en algún extremo del intervalo.', iters: [] };
  if (fa * fb > 0) return { ok: false, error: `f(a) y f(b) tienen el mismo signo: el intervalo no encierra una raíz.`, iters: [] };
  const iters = [];
  let xr = a;
  for (let k = 1; k <= maxIter; k++) {
    const xo = xr;
    xr = b - (fb * (a - b)) / (fa - fb);
    const fr = f(xr);
    evals++;
    const ea = k > 1 ? relErr(xr, xo) : null;
    iters.push({ k, a, b, fa, fb, x: xr, fx: fr, ea, evals });
    if (fr === 0 || (ea !== null && ea < tol * 100)) return { ok: true, root: xr, iters, evals, converged: true };
    if (fa * fr < 0) { b = xr; fb = fr; } else { a = xr; fa = fr; }
  }
  return { ok: true, root: xr, iters, evals, converged: false };
}

export function newton(f, x0, { df = null, tol = 1e-6, maxIter = 50 } = {}) {
  const d = df || ((x) => derivative(f, x));
  const iters = [];
  let x = x0;
  let evals = 0;
  for (let k = 1; k <= maxIter; k++) {
    const fx = f(x);
    const dfx = d(x);
    evals += df ? 2 : 3;
    if (!Number.isFinite(fx) || !Number.isFinite(dfx)) return { ok: false, error: `f o f′ no están definidas en x = ${fmt(x)}.`, iters, evals };
    if (Math.abs(dfx) < 1e-14) return { ok: false, error: `f′(${fmt(x, 5)}) ≈ 0: la tangente es horizontal y no corta al eje x.`, iters, evals };
    const xn = x - fx / dfx;
    const ea = relErr(xn, x);
    iters.push({ k, x, fx, dfx, xn, ea, evals });
    x = xn;
    if (!Number.isFinite(x) || Math.abs(x) > 1e12) return { ok: false, error: 'Las iteraciones se alejan sin control: el método diverge desde este punto inicial.', iters, evals };
    if (ea < tol * 100 || f(x) === 0) return { ok: true, root: x, iters, evals, converged: true };
  }
  return { ok: true, root: x, iters, evals, converged: false };
}

export function secant(f, x0, x1, { tol = 1e-6, maxIter = 50 } = {}) {
  const iters = [];
  let a = x0;
  let b = x1;
  let fa = f(a);
  let fb = f(b);
  let evals = 2;
  for (let k = 1; k <= maxIter; k++) {
    if (fb - fa === 0) return { ok: false, error: 'f(xᵢ₋₁) = f(xᵢ): la secante es horizontal.', iters, evals };
    const xn = b - (fb * (a - b)) / (fa - fb);
    const ea = relErr(xn, b);
    iters.push({ k, xPrev: a, x: b, fPrev: fa, fx: fb, xn, ea, evals });
    a = b; fa = fb;
    b = xn; fb = f(b);
    evals++;
    if (!Number.isFinite(b) || Math.abs(b) > 1e12) return { ok: false, error: 'Las iteraciones divergen.', iters, evals };
    if (ea < tol * 100 || fb === 0) return { ok: true, root: b, iters, evals, converged: true };
  }
  return { ok: true, root: b, iters, evals, converged: false };
}

/** Estima el orden de convergencia p con tres errores consecutivos respecto a la raíz. */
export function convergenceOrder(xs, root) {
  const e = xs.map((x) => Math.abs(x - root)).filter((v) => v > 1e-13);
  const ps = [];
  for (let i = 2; i < e.length; i++) {
    const p = Math.log(e[i] / e[i - 1]) / Math.log(e[i - 1] / e[i - 2]);
    if (Number.isFinite(p)) ps.push(p);
  }
  return ps.length ? ps[ps.length - 1] : NaN;
}

/** Busca intervalos con cambio de signo (búsqueda incremental). */
export function bracketScan(f, a, b, n = 400) {
  const out = [];
  let x0 = a;
  let f0 = f(a);
  for (let i = 1; i <= n; i++) {
    const x1 = a + ((b - a) * i) / n;
    const f1 = f(x1);
    if (Number.isFinite(f0) && Number.isFinite(f1) && f0 * f1 <= 0 && Math.abs(f1 - f0) < 1e6) out.push([x0, x1]);
    x0 = x1; f0 = f1;
  }
  return out;
}

// ---------- Newton en los complejos (fractal) ----------
export const POLYS = {
  cubic: { name: 'z³ − 1', roots: [[1, 0], [-0.5, Math.sqrt(3) / 2], [-0.5, -Math.sqrt(3) / 2]], step: (x, y) => {
    // z − (z³−1)/(3z²)
    const x2 = x * x; const y2 = y * y;
    const zr3 = x * x2 - 3 * x * y2 - 1; const zi3 = 3 * x2 * y - y * y2;
    const dr = 3 * (x2 - y2); const di = 6 * x * y;
    const den = dr * dr + di * di;
    return [x - (zr3 * dr + zi3 * di) / den, y - (zi3 * dr - zr3 * di) / den];
  } },
  quartic: { name: 'z⁴ − 1', roots: [[1, 0], [0, 1], [-1, 0], [0, -1]], step: (x, y) => {
    const x2 = x * x; const y2 = y * y;
    const z2r = x2 - y2; const z2i = 2 * x * y;
    const z3r = z2r * x - z2i * y; const z3i = z2r * y + z2i * x;
    const fr = z3r * x - z3i * y - 1; const fi = z3r * y + z3i * x;
    const dr = 4 * z3r; const di = 4 * z3i;
    const den = dr * dr + di * di;
    return [x - (fr * dr + fi * di) / den, y - (fi * dr - fr * di) / den];
  } },
  tricky: { name: 'z³ − 2z + 2', roots: null, step: (x, y) => {
    const x2 = x * x; const y2 = y * y;
    const fr = x * x2 - 3 * x * y2 - 2 * x + 2; const fi = 3 * x2 * y - y * y2 - 2 * y;
    const dr = 3 * (x2 - y2) - 2; const di = 6 * x * y;
    const den = dr * dr + di * di;
    return [x - (fr * dr + fi * di) / den, y - (fi * dr - fr * di) / den];
  } },
};
// raíces de z³ − 2z + 2 (una real, dos complejas)
POLYS.tricky.roots = (() => {
  let r = -1.7693;
  for (let i = 0; i < 50; i++) r -= (r ** 3 - 2 * r + 2) / (3 * r * r - 2);
  // z³ − 2z + 2 = (z − r)(z² + r z + (r² − 2))
  const p = r; const q = r * r - 2;
  const disc = p * p - 4 * q;
  return [[r, 0], [-p / 2, Math.sqrt(-disc) / 2], [-p / 2, -Math.sqrt(-disc) / 2]];
})();

export function newtonBasin(poly, x, y, maxIter = 40) {
  const P = POLYS[poly];
  for (let k = 0; k < maxIter; k++) {
    const den = x * x + y * y;
    if (den < 1e-20) return { root: -1, k };
    [x, y] = P.step(x, y);
    for (let r = 0; r < P.roots.length; r++) {
      const dx = x - P.roots[r][0];
      const dy = y - P.roots[r][1];
      if (dx * dx + dy * dy < 1e-6) return { root: r, k };
    }
  }
  return { root: -1, k: maxIter };
}

// ---------- finanzas e hidráulica ----------
export const npv = (r, flows) => flows.reduce((s, c, t) => s + c / (1 + r) ** t, 0);

/** Colebrook-White: 1/√f = −2 log10(ε/(3.7D) + 2.51/(Re √f)). Se resuelve para u = 1/√f. */
export function colebrookG(relRough, Re) {
  return (u) => u + 2 * Math.log10(relRough / 3.7 + (2.51 * u) / Re);
}
