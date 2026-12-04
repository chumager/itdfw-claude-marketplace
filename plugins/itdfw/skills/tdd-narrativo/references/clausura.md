# Clausura — una fila probada queda cerrada hasta que cambia lo que la prueba recorrió

Una pieza madura es la que cumple su contrato: **hace X, se probó el día D, y esa prueba depende de Z**, la parte
de Y que de verdad recorre, no Y entero. Mientras Z no cambie, la fila sigue cerrada y nadie la vuelve a correr ni a
revisar. Si Y cambia y Z no, la clausura se mantiene.

## Qué es Z: lo que la prueba recorrió, medido

Z no lo declara nadie a mano: una lista escrita se queda corta y la clausura miente. Lo da la cobertura de V8 de
**esa** prueba, función por función:

| Parte de Z | Cómo se fija |
|---|---|
| cada función propia que la prueba ejecutó (del módulo, del core, de otro plugin) | archivo, ruta de nombres en el árbol (`Counter.next`, `default/<anónima #2>`) y la huella de su texto **normalizado** (reimpreso con esbuild `--minify-whitespace`, sin comentarios): un espacio o un comentario no la invalidan |
| cada dependencia externa que cargó (`node_modules`) | nombre y versión del lockfile |
| el runtime | la versión de Node |

## La sección `## Clausura` del TDD

| Fila del contrato | Probado | Prueba | Huella |
|---|---|---|---|
| N1.2 — el número no se repite en serie | 2026-12-04 | `test/level1.test.js › N1.2` | `clausura/level1/N1.2.json` |

- La fila del contrato es la misma ID que lleva la prueba al inicio de su título (`N1.2 …`): así se cruzan.
- La huella la escribe la herramienta, nunca una persona, en `clausura/<archivo de prueba>/<fila>.json` (dos suites pueden repetir una ID).

## El ciclo

| Momento | Qué se corre | Resultado |
|---|---|---|
| la fila pasa a verde por primera vez | `clausura close <módulo> [<fila>]`: corre cada prueba sola con cobertura y guarda su Z | la fila queda **cerrada** con fecha |
| cualquier cambio después | `clausura check <módulo>`: recalcula la huella de cada pieza de Z | lista de filas **vigentes** y **caídas**, con la pieza que cambió |
| hay filas caídas | `clausura check <módulo> --run`: corre solo esas pruebas y, si pasan, las vuelve a cerrar | nada más corre |
| la prueba le pega a un back por HTTP | `close`/`check --run` con `--server <inspector>`: el back corre con `--inspect` y la cobertura del servidor de esa prueba también entra en Z | el core del back cuenta igual que el local |

- Una pieza de Z que ya no se encuentra (renombrada, borrada) cuenta como cambiada.
- Una fila caída que vuelve a pasar se cierra con fecha nueva; si no pasa, es un rojo de verdad (rule `rojo-conocido-no-existe`).
- 🔴 **Hacia dónde va**: lo que la clausura dice vigente no se vuelve a correr, y la rama tocada que pide
  `cierre-es-la-suite-completa-contra-lo-real` pasa a ser exactamente el conjunto de filas caídas. Mientras dura el
  piloto, la regla sigue como está.

## Lo que todavía no cubre

- **e2e de pantalla**: la cobertura del navegador es otra. Su Z, más grueso: los archivos del front del módulo y la
  versión de Chrome.
- **Concurrencia**: la prueba de carrera cierra igual que las demás; si nadie toca su Z, no se repite.
