import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/num.js';

const close = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) < tol, `${a} ≉ ${b}`);
const f = (x) => x ** 3 - x - 2;
const R = 1.5213797068045676;

test('Bisección', () => {
  const r = N.bisection(f, 1, 2, { tol: 1e-9 });
  assert.ok(r.converged); close(r.root, R, 1e-7);
  assert.equal(N.bisection(f, 2, 3).ok, false);
});
test('Falsa posición', () => { const r = N.falsePosition(f, 1, 2, { tol: 1e-10 }); assert.ok(r.converged); close(r.root, R); });
test('Newton converge cuadráticamente', () => {
  const r = N.newton(f, 1.5, { tol: 1e-12 });
  close(r.root, R, 1e-12);
  assert.ok(r.iters.length <= 5);
  const p = N.convergenceOrder([1.5, ...r.iters.map((s) => s.xn)], R);
  assert.ok(p > 1.6, String(p));
});
test('Newton detecta tangente horizontal', () => { assert.equal(N.newton((x) => x * x - 1, 0).ok, false); });
test('Secante', () => { const r = N.secant(f, 1, 2, { tol: 1e-12 }); close(r.root, R, 1e-10); });
test('Paracaidista de Chapra', () => {
  const g = (c) => ((9.81 * 68.1) / c) * (1 - Math.exp(-(c / 68.1) * 10)) - 40;
  close(N.newton(g, 15, { tol: 1e-10 }).root, 14.8011, 1e-3);
});
test('Errores y cifras significativas', () => {
  const e = N.errors(10000, 9999);
  close(e.et, 0.01); assert.equal(N.sigFigs(0.01), 3);
  close(N.scarborough(3), 0.05);
  assert.equal(N.chop(Math.PI, 4), 3.141); assert.equal(N.round(Math.PI, 4), 3.142);
  assert.equal(N.machineEpsilon().eps, Number.EPSILON);
});
test('Taylor de e^0.5 (ejemplo de Chapra)', () => {
  const t = N.taylorTerms('exp', 0, 0.5, 5);
  close(t[5].sum, 1.648697917, 1e-9);
  close(N.taylorPoly('sin', 0, 7)(0.5), Math.sin(0.5), 1e-6);
  close(N.taylorPoly('ln1', 0, 30)(0.5), Math.log(1.5), 1e-6);
});
test('TIR y Colebrook', () => {
  const flows = [-1000, 300, 400, 500];
  const r = N.newton((x) => N.npv(x, flows), 0.1, { tol: 1e-12 }).root;
  close(N.npv(r, flows), 0, 1e-8); close(r, 0.0889633947, 1e-6);
  const u = N.newton(N.colebrookG(0.0001, 1e5), 7, { tol: 1e-12 }).root;
  close(1 / (u * u), 0.0185, 5e-4);
});
test('Fractal de Newton', () => {
  assert.equal(N.newtonBasin('cubic', 2, 0.1).root, 0);
  assert.equal(N.newtonBasin('cubic', -1, 1.5).root, 1);
  const t = N.POLYS.tricky.roots[0][0];
  close(t ** 3 - 2 * t + 2, 0, 1e-10);
  assert.equal(N.newtonBasin('tricky', 0, 0).root, -1); // ciclo 0 → 1 → 0
});
test('Búsqueda incremental', () => { assert.equal(N.bracketScan(Math.sin, 1, 10).length, 3); });
