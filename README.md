# Cazar ceros: errores, Taylor y raíces

Libro interactivo para la **Unidad 1 de Métodos Numéricos** (Universidad Continental, 2026):
*Fundamentos numéricos: errores, aproximaciones y raíces*.
Docente: **Ms. Jeanett Chipana Soto**.

Funciona en computadora y en celular, sin instalar nada y sin cuentas: todos los cálculos se hacen en el navegador.

## Capítulos

1. **El error.** Punto flotante (0.1 + 0.2), épsilon de máquina, error acumulado, error verdadero y relativo, cifras significativas (criterio de Scarborough), corte y redondeo, cancelación catastrófica.
2. **Taylor.** Polinomios de cualquier orden y centro, error de truncamiento, tabla término a término con criterio de parada y propagación del error con número de condición.
3. **Encerrar la raíz.** Bisección y falsa posición animadas paso a paso, búsqueda incremental de intervalos.
4. **Seguir la tangente.** Newton-Raphson y secante con tangentes animadas; clic en la curva para elegir x₀.
5. **La carrera.** Los cuatro métodos compiten en la misma función: cifras correctas, evaluaciones y orden de convergencia estimado.
6. **Cuando Newton falla.** Fractal de Newton interactivo (z³ − 1, z⁴ − 1, z³ − 2z + 2) y los casos de ciclo, divergencia y raíz múltiple.
7. **Decidir de verdad.** TIR de un proyecto (empresarial), factor de fricción con Colebrook (civil) y el paracaidista de Chapra.
8. **Pon a prueba tu criterio.** Siete situaciones de decisión con retroalimentación.
9. **Profe Raíz.** Tutor que responde al instante, sin clave y sin internet: explica los temas, comenta tus resultados y genera ejercicios con solución.

Cualquier función se puede escribir como texto: `x^3 - x - 2`, `exp(-x) - x`, `cos(x) - x`.

## Ejecutar localmente

```bash
python -m http.server 8000
# abrir http://localhost:8000
node --test tests/num.test.mjs
```

## Bibliografía

- Chapra, S. C. y Canale, R. P. (2023). *Métodos numéricos para ingenieros* (8.ª ed.). McGraw-Hill.
- Arévalo, D., Bernal, M. Á. y Posada, J. A. (2021). *Métodos numéricos con Python*. Politécnico Grancolombiano.
