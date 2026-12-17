# Lo que viaja con el paquete: JSDoc, CHANGELOG y pruebas sin secretos

## JSDoc en todo lo público, al nacer o al tocarlo

Una función, un getter, un static, un export o una punta pública que nace o se modifica en `back/itdfw`, `libs/*` o el lado
back de `plugins/*` lleva su JSDoc en el mismo cambio: qué hace, `@param`, `@returns`, y el porqué si no es obvio. Corto y
preciso. Lo escribe quien escribe el código, y vale también para un agente: su brief lo pide y se revisa en su diff.

Los comentarios internos se siguen podando (solo queda la magia negra); el JSDoc no se poda: de ahí sale la documentación
HTML del back.

## CHANGELOG por paquete

Cada publicable (`plugins/*`, `libs/*`, `back/itdfw`, `fronts/*`) tiene su `CHANGELOG.md`, con la versión más nueva arriba.
El TDD dice por qué, el skill dice cómo se usa, git dice qué líneas; el CHANGELOG dice **qué cambió para quien usa el paquete**.

| Sección de una versión | Qué entra |
|---|---|
| **New** | una capacidad, en una línea, con el nombre con que se usa y dónde se explica (skill o README) |
| **Changed** | lo que ya existía y ahora se comporta distinto, y qué hay que hacer al respecto |
| **Fixed** | un defecto que el usuario pudo notar |

- En inglés y en el lenguaje de quien usa el paquete, nunca una copia del mensaje del commit. Un refactor, una prueba o un
  documento no entran.
- Se publica: sin clientes, sesiones, hosts internos, hallazgos ni rutas nuestras. Va declarado en `files`.
- La línea se escribe el día que sale el cambio, bajo la versión que todavía no se publica.

## Nada en una prueba que no se pueda leer afuera

Las pruebas sin pantalla pueden viajar en el paquete, y lo que está en una prueba lo lee cualquiera que lo instale. Los e2e
(`test/e2e/`, `*.spec.*`) no viajan: dependen de la base de pruebas del monorepo. La regla vale para todas.

| Prohibido en una prueba | En su lugar |
|---|---|
| credenciales: clave, token, API key, URL de Mongo con usuario, cookie, secreto | del entorno (`ITDFW_USER`, `ITDFW_PASSWORD`, `ITDFW_TOKEN`, `ITDFW_MONGO`…); si falta, error |
| hosts e infraestructura propios: dominios, IP, puertos internos, rutas de una máquina | `BASE_URL` y variables de entorno, sin valores por omisión que lleven lo nuestro |
| datos reales de personas o clientes | fixtures inventados y reconocibles (`e2e …`, un RUT de prueba generado) |
| lógica interna del negocio de un cliente | datos genéricos: la prueba del módulo prueba el módulo |
| comentarios con contexto interno (sesiones, clientes, hallazgos, quién pidió qué) | el porqué técnico; el contexto va a la bitácora del TDD |

El control de empaquetado la revisa antes del commit y al publicar, pero no reemplaza leer el diff: vale para todo agente que
escriba una prueba, y su brief lo dice.
