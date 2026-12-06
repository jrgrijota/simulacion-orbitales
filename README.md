# Orbitales atómicos — Visor interactivo

Visor de orbitales atómicos para **Bachillerato y universidad**, de la gama de laboratorio de
[simulaciencia.es](https://simulaciencia.es). Sin sellos ni retos: una herramienta para mirar, medir y exportar.

## Qué muestra

- **Orbital** (exacto): solución analítica de un electrón con carga nuclear *Z* (H, He⁺, Li²⁺…),
  ψ = R<sub>nl</sub>(r) · Y<sub>lm</sub>(θ, φ) con orbitales reales, *n* de 1 a 6 y *l* de s a f.
- **Átomo** (aproximado): de H a Kr, un orbital de tipo Slater por subnivel con carga efectiva de
  Slater (1930) o de Clementi y Raimondi (1963), y la distribución radial 4πr²ρ(r) con sus capas.
- **Representaciones:** isosuperficie que encierra la probabilidad elegida (con el valor de |ψ|),
  densidad |ψ|² y puntos. Cada punto se sortea con |ψ|² en el instante en que aparece; no hay puntos
  precalculados. Con «Acumular» se cuentan las posiciones registradas.
- **Fase** (signo de ψ) en color, **cortes** por la mitad o en cuña con curvas de nivel y líneas nodales.
- **Parte radial:** fórmula exacta de R<sub>nl</sub>, gráficas de R(r) y r²R² con nodos, radio más
  probable y radio medio en a₀ y pm. Las gráficas se amplían y, al recorrerlas, marcan ese radio en el visor.
- **Nivel** Bachillerato · Universidad (abre en Bachillerato; `?nivel=uni`).
- **Exportar** PNG y CSV, **enlace reproducible** (todo el estado va en la dirección) y cita.
- **Modo proyección** para proyector o pizarra digital; manejo táctil (arrastrar y pellizcar) y teclado
  (flechas, + y −, 0).

## Técnica

HTML, CSS y SVG para la interfaz; WebGL2 propio, sin bibliotecas, para el visor (`js/motor.js`): ψ se
evalúa en cada píxel con su fórmula. KaTeX (local, `js/vendor/katex`) para las fórmulas. Si el
navegador no admite WebGL2 se muestra la nube de puntos en un lienzo 2D (`?webgl=0` para probarlo).
Mientras se gira se dibuja a menor resolución y al soltar se afina; `?fps=1` muestra los tiempos.

- `js/fisica.js`: funciones de onda, sorteo exacto con |ψ|², isovalores, fórmulas, Z efectiva y datos.
- `js/motor.js`: sombreadores (isosuperficie, densidad, cortes y puntos).
- `js/graficas.js`: gráficas SVG con lectura.
- `js/app.js`: estado, interfaz, exportación y enlace.

## Licencia

Código MIT; contenido CC BY-SA 4.0 (ver `LICENSE` y `LICENSE-CONTENT.md`). Autor: Juan Ramón Grijota.
