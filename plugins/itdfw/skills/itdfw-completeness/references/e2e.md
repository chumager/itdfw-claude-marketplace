# e2e — specs de pantalla: cómo se escriben, se corren y se miran

Los escribe y los corre QA (`SKILL.md`, § "Quién prueba qué").

## Siempre un spec por consola, nunca un MCP de browser

Toda verificación en un navegador, tuya o de un agente, es un spec de `@playwright/test` (`npx playwright test <ruta>
--reporter=line`). Un MCP de browser no se usa para probar: ni una mirada rápida, ni una captura, ni un snapshot. Trae la
página entera al contexto en cada llamada y no deja una prueba.

- El spec vive con la unidad que prueba: `plugins/<x>/test/e2e/*.spec.js`, `fronts/<front>/test/*.spec.js`.
- **La consola del navegador es un caso más**: `page.on("console")` en el spec, con cero errores y avisos de Vue.
- **Un rojo trae su red**: la respuesta o la línea de consola que lo prueba, capturada por la misma corrida
  (`testInfo.attach`). Una medición suelta no es evidencia.
- **Idioma y zona horaria fijos** en la base compartida de los specs; el que necesita otros los declara con `test.use`.
- **Cada elemento se ubica por `data-test`**, nunca por clase CSS, que es del diseño y cambia con él. Si falta, se pide que
  el componente lo agregue. Las alertas de NUI ya lo traen: `itd-alert`, con su variante en `data-type` (`error`, `warning`,
  `success`, `info`).
- Excepción: el recorrido de usuario de QA, a mano y una vez. Lo que se encuentra pasa a ser un caso.
- Si un MCP de browser se usa para algo que no es probar (una presentación en vivo), a su captura **no se le pasa un
  `filename` pelado**: cae en la raíz del proyecto. Sin `filename` le pone nombre solo, dentro de `.playwright-mcp/`; con
  nombre propio, `.playwright-mcp/<nombre>.png`.
- Red flag: un brief que dice "verifica con Playwright (MCP)", o un `browser_navigate` para comprobar algo. Es un spec.

## 🔴 Sin pantalla, con `DISPLAY` vacío

Un browser headless lanzado por un cron, un servicio, un MCP o una sesión remota lleva `DISPLAY=""`. Con un `DISPLAY` que
apunta a una pantalla que ya no responde se queda esperando hasta el timeout, sin un error que lo diga: `--headless` no lo evita.

## Con el Chrome instalado, y al día

Todo `playwright.config.js` declara `channel: "chrome"`, nunca el Chromium que trae Playwright. Al partir un set (no en
cada corrida) se compara `google-chrome --version` con la estable publicada, se actualiza **antes** de escribir los specs y
la versión se anota en el registro de corridas del TDD. Un intermitente del Chrome real es un dato, no un motivo para
cambiar de navegador.

## 🔴 Nunca más lento que una persona haciendo lo mismo a mano

| En vez de | Se espera o se hace |
|---|---|
| un tiempo fijo (`waitForTimeout`, `sleep`) | la señal: un locator visible, la respuesta de la punta (`waitForResponse`), el texto que cambió |
| `networkidle` (con SSE o polling nunca llega) | la respuesta o el elemento que importa |
| una espera larga tras reiniciar el back | consultar la punta de salud cada ~200 ms hasta que conteste, con tope |
| un contexto y un login por prueba | **entrar una sola vez**: el fixture `signedIn` (una sesión por worker), o `sharedPage(test, {signIn, use})` para otro usuario o el anónimo (una sesión por `describe`). Para partir limpio se navega o se refresca. Sin `describe.serial`. `login(page)` pelado, solo en el spec que prueba el login |
| logueado, anónimo y otro usuario uno tras otro | **en paralelo**, cada uno en su contexto o worker. Se serializa solo lo que pisa estado compartido del site (una config, un contador) |
| sembrar y borrar por la pantalla | la API, en `before`/`after` |
| esperar que venza un plazo real (un pago, una sesión, un token) | **mover la fecha**: escribir el vencimiento en el pasado en el documento de la prueba, o contestar como el tercero con su doble. La espera real se mide UNA vez, al escribir el contrato con el tercero |
| `workers: 1` o reintentos por omisión | paralelo si no hay estado compartido; un reintento esconde un intermitente |

- 🔴 Un `timeout` es un tope, no una espera. Una espera fija se justifica por escrito al lado: qué señal no existe y por qué.
- El reporte de una corrida trae su duración. Un spec más lento que el recorrido a mano es un hallazgo para su dueño.
- Los helpers (`session`, `signals`, `state`…) se importan de `@chumager/itdfw-plugin-test-suite/e2e/<nombre>`, con su patrón en el `test/README.md` del módulo:
  `settle(page)` (pantalla quieta), `track(page, match, method)` (contar pedidos, para afirmar que algo NO salió) y
  `keep(model, id, fields)` (guardar y devolver estado compartido). El que falte se le pide a QA, no se escribe en el spec.

## Un intermitente se resuelve en este orden

0. **Correlación**: ¿lo que cambió toca el camino de la prueba que cae? Si no, se informa la caída sin sospechar del cambio.
1. **¿Hay una carrera en el código?** Se arregla.
2. **No hay carrera**: es el entorno o el spec. Se verifica a mano en la pantalla de banco del módulo; si ahí siempre
   funciona, se clasifica como entorno.

Una carrera que solo aparece a la velocidad del spec y nunca en uso real es un borde de baja probabilidad: se anota, y se
arregla si es barato. Para la evidencia, contadores, `page.on("request")` y `error-context.md`; `--trace on` cuelga la corrida.

## Capturas de diseño

- Las saca el spec (`page.screenshot`), a **360 y 1280 px como mínimo**, en el estado que cambió, en
  `test-results/design/<spec>/` (fuera de git y del paquete).
- Con la pantalla **quieta**: primero llegó la respuesta que importa, y después `settle(page)`.
- Quien implementa puede sacar las suyas para revisarse antes de entregar; no reemplazan las de QA.
