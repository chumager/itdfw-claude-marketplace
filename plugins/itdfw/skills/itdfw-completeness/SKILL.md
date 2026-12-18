---
name: itdfw-completeness
description: Use BEFORE declaring any ITDFW task done — the "definition of done" of the framework. Invoke when you finished implementing a custom type, a FWPlugin, a mongoose plugin, a component, an endpoint, or any change, and are about to say "listo"/"funciona"/"done". Covers what tests are expected (green/red, e2e, memleak with WeakRef+gc+canario), how to declare tests that don't get deleted (onDev-gated), logging levels for debugging (front $log/$logDebug, back Log.XXX + logLevel), which suites to run for each class of change, what goes with the commit (JSDoc, CHANGELOG, tests with no secrets), how a test result is reported, the user walkthrough and the design screenshots of QA, and the completeness critic (what else did I touch that I didn't verify). 🔴 This is a SERVICE, not a browser — zero memleaks of any kind, proven not assumed. Every other itdfw-* skill points here at its close.
---

# ITDFW Completeness — la puerta de salida

## Referencias

| Referencia | Qué trae | Léela cuando |
|---|---|---|
| [e2e.md](references/e2e.md) | Specs de pantalla: por consola, Chrome real, esperar señales, una sola sesión, intermitentes, capturas de diseño | Escribes, corres o depuras un e2e |
| [logging.md](references/logging.md) | Logging con niveles: front `$log`/`$logDebug` (this.log Proxy condicional) y back `Log.XXX` + `logLevel` en YAML | Instrumentar logs al desarrollar o cerrar: apagar por config en vez de borrar |
| [memleak-testing.md](references/memleak-testing.md) | Test de memleak con `WeakRef` + gc + canario, esqueleto canónico y el error clásico | Tocaste algo con retención (EE/hooks/globals/cache/closures) |
| [package-delivery.md](references/package-delivery.md) | Lo que viaja con el paquete: JSDoc, CHANGELOG, `files`, pruebas sin secretos | Vas a hacer commit de algo en un publicable |
| [test-discipline.md](references/test-discipline.md) | Disciplina de tests: green+red, gateo `onTest` (no se borran), prueba de back real de un type, datos que se borran, validación externa | Declaras tests de back o de un type |

El "definition of done" transversal del FW. **No es un gate de entrada** (que se saltea), es el **cierre**:
llegás acá cuando *creés* que terminaste, y te muestra lo que NO probaste. Todos los skills `itdfw-*` apuntan acá.

**Es un SERVICIO, no un browser.** Un browser se refresca y chao; el back del FW corre meses, y un memleak crece request
a request hasta caer. No se parchea con un vigilante que mira la RAM y reinicia. La correctitud se **prueba, no se
asume**: "compila y se ve bien" no es done.

## 🔴 La salida, en orden

| # | Pregunta | Sección |
|---|---|---|
| 1 | ¿Qué clase de cambio es, y corrí su rama completa contra lo real? | §1 |
| 2 | ¿Ataqué la propiedad que promete el contrato? | §2 |
| 3 | ¿Cada rojo está arreglado o explicado, con dueño? | §3 |
| 4 | ¿Qué filas del TDD no están en ✅? | §4 |
| 5 | ¿Van con el cambio su JSDoc, su CHANGELOG, su `files` al día y sus pruebas limpias? | §5 |
| 6 | ¿El reporte dice qué se probó antes del número, y el dueño puede verlo con sus cuentas? | §6 |

### 1 · Se corre la RAMA que el cambio toca, entera y contra lo real

| Clase (se declara en el commit) | Cómo se reconoce | Qué se corre |
|---|---|---|
| **incremental inocuo** | capacidad nueva detrás de una opción que nadie usa todavía | las suites de la pieza tocada, con sus casos nuevos. Nada más |
| **cambio de comportamiento** | código por el que alguien ya pasa (layout, método heredado, default, hook) | la suite del módulo y la de todo lo que lo hereda o lo llama (core → NUI → plugins con front) |
| **cambio que rompe** | una firma, un nombre o un contrato que alguien usa | todas, y aviso a los dueños de lo que lo consume |

La rama se traza con cinco preguntas, cada una contestada con una búsqueda en el código o el MCP `inventory` (`affected`):
¿es incremental o cambia una definición? ¿quién lo usa? ¿qué parte de lo que cambió toca? ¿en qué scopes opera? ¿qué
cambia en lo que se observa? Lo último es lo que se verifica. **Sin evidencia para contestarlas, el cambio sube una clase.**

- 🔴 **Contra el sistema real, en su última versión, no un doble.** Un servidor de prueba propio sirve para el nivel 0;
  lo que depende del real (Express, nginx, el navegador: un 304, un header, un modo de cache) lleva su caso contra el
  deploy de verdad.
- **Mientras trabajas**, cada cambio corre solo los casos que lo prueban. **La rama completa se corre una vez, al entregar.**
- Red flag: decir "verde" o "ya puedes probar" con un filtro (`-g`), con un arnés local o sin el N/N de la rama. El otro
  extremo, correr todo por reflejo, es no haber trazado la rama.

### 2 · Verificado es haber atacado la PROPIEDAD, no la apariencia

Antes de decir "verificado": nombra la propiedad exacta del contrato (no lo que se ve cuando se cumple) y la prueba que
la haría **fallar** si no se cumpliera. "Se ve bien" o "salió el texto" no verifica: si lo prometido es reactividad, se
prueba que el cambio llega al DOM. El rojo previo contra el código viejo se corre para algo nuevo; si el defecto ya está
medido, se escribe el caso y se corre en verde.

**El componente DECLARA su prueba (`@spec`).** Un cambio en un componente, type o plugin no está hecho sin la prueba que
lo cubre, declarada en su JSDoc con `@spec <ruta del spec>` (uno por línea): quien vuelva a tocarlo sabe qué correr. Si
cambias una prueba, corrige su `@spec`; si no tenía ninguno, este cambio lo estrena. "La prueba que lo cubre" se lee
sobre el GRAFO: si ya lo recorren specs existentes no se agrega otro, solo se cubre el nodo que quedó colgando
(`tdd-narrativo` §4).

**Un cambio verde puede traer una decisión que nadie tomó.** Al aprobar un set de pruebas o recibir un fix, pregunta qué
asume ahora que antes no se asumía (el formato de un dato, el idioma, quién interpreta qué). Si cambia cómo se lee un dato
o un contrato, se frena con un caso concreto y lo decide el dueño, aunque la prueba pase.

### 3 · No existe "el rojo de siempre"

Una prueba corre al 100 % o algo está mal: un rojo que se arrastra enseña a no mirarlo y esconde el día que falla de verdad.

| Un caso en rojo | Qué se hace |
|---|---|
| el código está mal | se arregla el código |
| la prueba quedó vieja (cambió la infra, la lógica o el contrato) | se arregla la prueba |
| todavía no se puede cubrir | `fixme`/`skip` explícito, con el porqué, la condición para volver y el dueño, en la prueba y en el TDD |

Un N/M que no explica cada rojo no es un cierre, aunque "ya estuvieran": "los mismos de antes" describe una deuda, no un
verde, y va primero en la cola de su dueño.

### 4 · "Listo" se LEE del TDD, no se recuerda

Antes de contestar "listo", "cerrado" o "a nivel de código estoy", se abre el `TDD.md` del módulo y se recorren sus tablas
de estado (diferencial, casos por nivel, rebanada). La respuesta es la lista de filas que **no** están en ✅, o "ninguna".
La memoria de una sesión se compacta y se sesga hacia lo último que hizo.

### 5 · Lo que viaja con el cambio

| Pieza | Regla |
|---|---|
| **JSDoc** | toda función, getter, static, export o punta pública que nace o se toca en el back, una lib o el lado back de un plugin lo lleva **en el mismo cambio**: qué hace, `@param`, `@returns` y el porqué si no es obvio |
| **CHANGELOG** | lo que nota quien usa el paquete se anota el día que sale, bajo la versión sin publicar. Un release sin su CHANGELOG al día no sale |
| **`files`** | todo publicable (plugin, lib, front) declara qué publica en su `package.json`, una lista blanca, nunca `.npmignore`. En cada commit que lo toca: `pnpm pack --dry-run`, y se cruza que lo que importa quedó adentro |
| **Pruebas publicables** | nada que no se pueda leer afuera: ni credenciales, ni hosts o rutas propias, ni datos de personas, ni lógica de un cliente |

Detalle: [package-delivery.md](references/package-delivery.md).

### 6 · El reporte: QUÉ se probó, antes del número

Es para quien revisa (al dueño del producto le llega solo lo que se desvió del plan). En este orden:

1. **La propiedad**, en una línea de dominio.
2. **Cómo se ataca**: qué se pide, a qué punta o pantalla, con qué datos. Sin código.
3. **Qué la haría fallar.**
4. **El resultado**, separando lo visto de lo deducido: la clase del cambio, la rama corrida y qué la trazó, el N/N y
   cuánto tardó.

Un número sin la prueba al lado es un "créeme".

🔴 **"Listo para presentar" significa que el dueño lo puede recorrer con SUS cuentas.** Antes de decirlo, el PMO recorre el
guion por la URL pública con las cuentas exactas que se van a usar, una por rol (existe, tiene el perfil correcto, entra por
su puerta), y entrega la tabla **rol → cuenta → entra sí/no**. Sin esa tabla nadie dice "listo".

🔴 **Lo simulado se dice en el mismo mensaje**, antes de la tabla: qué corrió de verdad y qué fue un mock, un valor inventado
o una función sin implementar.

**Si el cambio toca lógica, seguridad o un contrato**, el reporte lleva además: qué cambió (antes y después), qué implica
(consumidores y bordes), qué falta probar y si necesita validación antes de salir a producción.

## Checklist de done (creá un todo por ítem que aplique)

- [ ] **Los seis pasos de arriba**, contestados.
- [ ] **Probado lo que hiciste** — según la tabla de abajo (no "lo probé a ojo": test ejecutable).
- [ ] **Memleak descartado** si tocaste algo con **retención** (EE del doc, hooks `pre/post`, globals,
      cache, singletons, `pool`, closures que capturan el doc) → `WeakRef`+`gc()`+**canario**. → [memleak-testing.md](references/memleak-testing.md)
- [ ] **Completitud** — el critic: *"¿qué MÁS toqué (herencia, consumers, side-effects) que quedó sin probar?"*
      Ampliá el scope antes de cerrar.
- [ ] **Piezas de prueba detrás de `onTest`, NO borradas** — viven en el código como red de seguridad. → [test-discipline.md](references/test-discipline.md)
- [ ] **Modo test fuera de lo que se publica** — si probaste con la llave `test` en la raíz del archivo del deploy (`itdfw-deploy-config`, § «El modo test»), se saca antes de publicar: en producción es un ERROR en el log y `guard`/`publish` la frenan.
- [ ] **Los datos de la prueba se borran, la vitrina queda** — el modo de borrado lo decide el modelo (un modelo
      solo de prueba declara `deleteMode: "hard"`; una colección solo de prueba se elimina entera), y el reporte trae
      la URL de la vitrina y qué mirar. → [test-discipline.md](references/test-discipline.md)
- [ ] **Ninguna verificación quedó como RITUAL MANUAL** — si el resultado es un número/conteo (renders por
      tecla, requests, ms, "¿reaccionó alguien más?"), se automatiza EN EL ACTO. Una prueba cara no se
      repite, y su número caduca callado cuando cambia el régimen. → [test-discipline.md](references/test-discipline.md)
- [ ] **Logs con niveles** instrumentados (y el debug ruidoso apagado por config, no borrado). → [logging.md](references/logging.md)
- [ ] 🔴 **`aiDescription` en todo lo nuevo que se declara**: modelo (`schema.options`), campo, punta (`API`/`APP/`) y
      type (`options`). Es lo que lee un LLM por MCP o la paleta para elegir; sin ella elige por la `description`
      corta y se equivoca. Qué es, para qué se usa y qué NO es si hay un vecino parecido; en inglés. Lo dudoso no se
      inventa: queda como pendiente. Detalle: `itdfw-models` §3-4, `itdfw-api-system` §Quick endpoint shape.
- [ ] 🔴 **La VERTICAL cerrada** si tocaste un componente o un tipo propio: **XLS y PDF**. Es la salida menos
      reversible (un contrato o una planilla que ya salió al cliente) y la que más depende de contexto
      goteado — locale, moneda, request. Un test unitario del objeto de valor NO la ejerce: el objeto
      formatea bien aunque el pipe que le entrega el locale esté roto. Y es barata: `toPDF` devuelve un
      `{text, ...style}` plano → se afirma sobre el objeto, **sin renderizar el archivo**.
- [ ] **Borrar incluye desenchufar** — si borraste o moviste un archivo: sus importadores se buscaron y se quitaron, y el
      sistema levanta.
- [ ] **Cero avisos del runtime** (Vue, navegador, Node) — ninguno es cosmético: se limpian antes de seguir, y el que queda
      fuera de alcance se registra con su motivo.
- [ ] **Validación externa** — el "Done" no se da sobre tu propio testing: e2e real / browser / datos reales,
      y ese e2e lo escribe y lo corre QA, no quien implementó (§ "Quién prueba qué"). Lo que vos probás prueba que
      TU modelo mental anda, no que el sistema anda.

## 🔴 Quién prueba qué

| Quién | Qué prueba |
|---|---|
| quien implementa (el PMO y sus esclavos) | **headless**: lo que declara en su TDD, su back y su lógica |
| QA | **todo e2e**, por complejo que sea: el recorrido completo por pantalla contra el back real, la UI/UX y las capturas, sin repetir lo headless |

- Ni el PMO ni el designer ni core escriben ni commitean un spec e2e: quien prueba lo propio en pantalla prueba lo
  que él entendió. Si QA necesita definiciones o un scope inicial, se le dan **en prosa** (casos, datos, qué
  observar), no como spec. Un spec e2e que ya tenías escrito se le entrega a QA como insumo.
- Los specs e2e que ya viven en `plugins/*/test/e2e` y `fronts/*/test` siguen donde están, pero son de QA: no se
  borran ni se reescriben de golpe.
- El control propio de quien implementa (una sonda o una captura en su tmp antes de entregar) se permite: no se
  commitea y no reemplaza nada de QA.

🔴 **Un hallazgo existe si falla el flujo normal de la interfaz.** Si la interfaz lo hace bien y solo falla el script, el
problema es del script: se corrige la prueba, o arma su propia punta. La plataforma no cambia para que pase un arnés.

### El recorrido de QA: con el sombrero de usuario

QA es el usuario promedio que mete los dedos, y reporta lo que le molesta aunque nadie lo pida:

1. **¿Cómo entro y cómo SALGO de cada estado?** (drawer, modal, dropdown, form, filtro). Si solo se sale "tocando
   afuera", falta la salida.
2. **¿Los dos mundos?** Anónimo y logueado; claro, y oscuro solo si el tema lo trae (`hasDark: true`).
3. **¿En el teléfono del CLIENTE?** A 360 px; más angosto solo tiene que verse razonable (`itdfw-design` §5).
4. **¿Qué toco con el pulgar, y cabe?** 44 px, y el fondo del modal también se toca.
5. **¿Sin red, con datos vacíos, con un nombre largo?**
6. **¿Sé qué hacer sin que me expliquen?** Un select con `minChars` sobre un campo cuyos valores no conozco se ve lindo y
   no sirve.

Lo que se recorre sale del TDD y de su sección UI/UX; lo que se encuentra pasa a ser un caso de la suite de QA.

### Una entrega de pantalla se MIRA

Un spec en verde no dice si se ve bien. Todo cambio visible trae capturas que saca el spec, **al menos a 360 y 1280 px, en
claro** (y en oscuro si el site lo activa), en el estado que cambió y con la pantalla quieta. Las critica QA abriendo la
imagen, no quien implementó: alineación, respiro, jerarquía, lo que no se lee, dos cosas que parecen una. Lo que no pasa
vuelve a su dueño antes del "listo". Cómo se toman: [e2e.md](references/e2e.md).

## Tabla: hiciste X → se espera Y

| Hiciste… | Pruebas esperadas |
|---|---|
| **custom type / Value Object** | `cast`/`parse`/`toBSON`/`toJSON` **green + red** (molde: `itdfw-mongoose-types/templates/*.test.js`) · 🔴 **+ la VERTICAL: un caso de descarga XLS y uno de PDF** |
| **FWPlugin / plugin con EE, hooks, globals, cache, closures-con-doc** | **memleak** (`WeakRef`+`gc()`+canario) + green/red de la lógica |
| **componente front** | headless de su lógica, lo que declara el TDD · 🔴 **el e2e de pantalla es de QA, no de quien implementa**: se le entrega el scope en prosa (casos, datos, qué observar: render por cada `mode`/`viewType` y las seis preguntas del recorrido) y QA arma y corre el spec por consola ([e2e.md](references/e2e.md)), 🔴 **jamás por un MCP de browser** · 🔴 **+ la VERTICAL: un caso de descarga XLS y uno de PDF** |
| **endpoint / API** | el verbo correcto gateado (401/403/404 según la tríada), ext obligatoria |
| **mongoose plugin (global/filtered/named)** | que el modelo objetivo lo reciba (o NO, si no aplica) + idempotencia del re-cast |
| **cualquier cosa** | completitud critic + logs con niveles + validación externa |
| **cualquier cosa, para decir TERMINADO** | 🔴 **está OPERANDO**: commit + versión publicada + deploy nombrado + alguien lo usó (evidencia). "Probado" ≠ "terminado": el auth-chain estuvo 90 verdes y cuatro días sin deploy (skill `tdd-narrativo` §6) |
| **pruebas contra el back con JWT / headless** | 🔴 JWT es el camino headless/MCP, ya autenticado; el front espera SESIÓN (un 401 corta, encola y pide login). Un arnés por JWT no reproduce el flujo del navegador: dos "defectos" reportados eran el arnés |

## 🔴 Por qué este skill existe

La disciplina de cierre vivía dispersa (logs condicionales, probar-antes-de-documentar, no-Done-sobre-mi-
testing, TDD onDev) — folklore repetido en memorias sueltas. Acá se vuelve **canónica y citable**: un solo
lugar al que todo skill apunta. Crece orgánico: a medida que hagamos cosas nuevas dependientes de los
skills, lo que falte se agrega acá.
