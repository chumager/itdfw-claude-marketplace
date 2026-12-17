# Reglas core — detalle

> El contrato corto de cada regla vive en `SKILL.md`; aquí está la prosa completa y los casos.

## Traducción: `t`, `rt` y el `text` compuesto

- 🔴 **Traducción: los globales `t` y `rt` (core ≥ 7.1.0), no `$t` ni `<itd-wc-t>`.**
  `t(context, subcontext, text, {data})` **declara una Query y devuelve un ref reactivo** (se lee `.value`): se
  llama en `created`/`setup`, **nunca en el render** (smart-fetch corta "a Query cannot be declared inside render()";
  detalle en `references/translation-front.md`). Sirve para lo que no se dibuja como texto (título de columna, `Alert`, opciones de un select,
  labels de ECharts). `rt(context, subcontext, text, props)` devuelve el **VNode** de `ItdT` para JSX (title de
  `ContentWrapper`, labels de `GenericInputWrapper`, botones del form). Sin el plugin `translate` los dos son espejo
  (devuelven el texto). El web component `<itd-wc-t>` **salió del core en 7.1.0**: un site que lo use lo migra a
  `rt()`; el WC vive solo dentro del plugin `translate`.
  🔴 **Lo que NO se traduce: datos.** El nombre de un documento o cualquier valor que el usuario escribe en la BD
  pasa crudo. 🔴 **Excepción: `name`/`description` de una función del perfil son SEMIESTÁTICOS**: nacen de la declaración del modelo o la punta y se escriben una vez;
  quedan editables porque un perfil puede recibir un acceso acotado a un administrador (deja de ser "Administración
  de X" y pasa a ser "Visor de X"). Uno es el *intent* (lo declarado) y el otro el que define al final (lo que el
  perfil fija), y **los dos se traducen siempre**, sobre su valor, con la coordenada `Interface` ·
  `name-<path>` / `description-<path>` (lo que llega son interfaces, no puntas). `checkLogin` los entrega crudos y
  declara esas coordenadas (`optionsTranslation`); quien los pinta (el select del menú, los atajos, el shell) traduce
  con ellas. Un select traduce sus opciones con la `optionsTranslation` que le declara quien las manda
  (`references/translation-front.md` §Opciones de un select). Nadie pasa los `name` de los modelos a español para
  "arreglar" el menú.
  🔴 **El `text` puede ser COMPUESTO, no solo un string** (core `init.js`). Tres formas:

  | Forma | Qué hace |
  |---|---|
  | `"texto"` | se traduce con `(context, subcontext)` y se rellena con `data` vía Mustache |
  | `[a, b, c]` | traduce cada item y los **une con el `separator`** del nivel que contiene el array (default `", "`) |
  | `{text, context?, subcontext?, data?, separator?, onlyTranslated?}` | descriptor: traduce `text` con lo que declare, heredando lo que no declare |

  Las tres se **anidan**: un array puede traer descriptores, y un descriptor puede traer otro array.
  **La herencia es por `??`, el más cercano gana**, y el default de `separator` solo aplica en la raíz — un
  descriptor hijo que no declara `context` usa el del padre, y así con `subcontext`, `data`, `separator` y
  `onlyTranslated`. Cada nivel pasa por `unref`, así que acepta refs y sigue siendo reactivo. Un `text` nulo
  devuelve `""` en vez de reventar. Sirve para un mensaje armado de partes con contextos distintos (un error
  del back + una aclaración de la UI) sin concatenar strings ya traducidos, que es lo que rompe el orden en
  otros idiomas. `ItdT` con un array pinta exactamente ese join, porque su `content()` llama a `t`.
  ⚠️ El relleno final es **Mustache sobre `data`**: si el `data` no trae la key, `{{loQueSea}}` sale vacío
  (p. ej. `{{input.label}}` sale vacío en los mensajes de validación).

## Clone guards

- **🔴🔴 REGLA DE ORO — CLONE GUARDS**: todo dato que CRUZA una frontera viaja CLONADO,
  jamás por referencia compartida — y el clonador ES el helper **`GI.clone(v)`** (Blob/File pasan por
  ref — no son deep-clonables; el resto `cloneDeep`): memorias de comparación (`vModelLastEmitted`,
  old-values de guards), asignación de `input`/config a estado local, transferencia de objetos entre
  componentes (definir el dueño, clonar en la frontera). JAMÁS `cloneDeep` pelado en una frontera —
  saltarse la regla del Blob rompe campos File. El getter del VSV y vModelEmit/Sync ya lo usan. Una ref compartida entre dos dueños "se pierde en las pasadas": guards
  que se auto-actualizan (el GF no emite jamás), inputs que quedan reactivos y suben la
  cadena (sobrecargas en todos lados). Red flag: un `=` de objeto cruzando frontera sin clone; ante un
  bug raro de reactividad/transferencia, probar IDENTIDAD COMPARTIDA antes que nada. Excepción
  DELIBERADA: la mutación in-place del contenedor del GF (performance) — legítima porque sus observadores
  comparan contra snapshots CLONADOS (ambos lados se sostienen mutuamente).

## Un `watch` no se pisa con `extends`

- **🔴 Un `watch` NO se pisa con `extends`: Vue lo MERGEA** (`mergeWatchOptions` → `mergeAsArray` por key: corren el
  handler del padre Y el del hijo). Lo mismo para los hooks de ciclo de vida. Para REEMPLAZAR un watcher desde un
  nivel de arriba (site, plugin), se extiende una **copia superficial del objeto del padre sin esa key**
  (`const base = {...Parent, watch: {...Parent.watch}}; delete base.watch.x; export default {extends: base, watch: {x: …}}`).
  Los `methods` y `computed` sí se pisan (gana el hijo). Y si lo que hay que pisar vive INLINE en un `render()`
  monolítico, el seam mínimo (`renderX()`) se agrega en la capa dueña sin cambiar conducta y recién ahí se pisa
  (p. ej. `ViewNUI.renderDeleteModal`).

## Un valor con type pasa por la base de su type

- 🔴🔴 **REGLA DE ORO: un valor con type (monto, fecha, duración, porcentaje, teléfono, HTML…) pasa por la base de
  lógica del core de su type; la pintura es libre.** Se puede reimplementar o pisar el componente desde cualquier capa
  (decide la precedencia en la cascada), siempre extendiendo esa base. En una vista propia: `renderGI` en modo
  `detail`. Nunca un `Intl.NumberFormat` o un formateo a mano: la base (saneo, locale, moneda, máscara, VO) es lo que
  da las capacidades, y saltársela rompe en silencio reglas ya establecidas. Monto: `this.renderGI({name, key, type: "Currency", component: "ItdCurrency", currency: doc._currency}, valor,
  null, {viewType: "detail"})` (el componente declara `$renderGI: true`). Ejemplo: formatear con
  `Intl` fijo en es-CL hace que al elegir otro idioma los precios no cambien.

| Base | Qué se pierde al saltársela |
|---|---|
| `ItdHtml` | el saneo (DOMPurify): XSS |
| `ItdCurrency` | la moneda del documento o del campo y el locale de quien mira, en forma reactiva |
| las que tienen un VO | máscara, validación de esencia, formato por locale, XLS y PDF |

Red flag: `Intl.`, `toLocaleString`, `toFixed` para plata, `innerHTML`/`v-html`, o armar a mano el texto de un valor con
type → PARA y pregunta qué base del core tiene la lógica de ese type.

## Todo HTML inyectado pasa por `ItdHtml`

- 🔴 **Todo HTML que se inyecta pasa por `ItdHtml` en modo `detail`**, **nunca `innerHTML` ni `v-html` directo**.
  Se monta con `this.renderGI({name, key, type: "Html", component: "ItdHtml"}, valor, null, {viewType: "detail"})`
  (el componente declara `$vModel` y `$renderGI`). Sin `plain`: esa opción aplica `all: initial` y le quita al
  contenido su formato. `ItdHtml.sanitizeHtml` sanea con DOMPurify (quita scripts, `on*` y links
  `javascript:`, conserva el formato) y deja pasar intacto el texto sin etiquetas, así que no hay que preguntarse si lo
  que llega es texto o HTML. El back además sanea el type `Html` al guardarlo (setter con `sanitize-html`). Vale para
  la ayuda de un modelo, alertas, acciones, traducciones y cualquier texto que venga del back o de un usuario.

## `contextType`, `hasFormBus` y los buses

- **🔴 `contextType` + `hasFormBus`** (buses SOLO dentro de un form) — usa el computed SSoT `hasFormBus` (doble trap viewType + localContextType) para CUALQUIER condicional de bus, nunca `mode === "input"`. 🔴 **Los 3 buses (`root`/`parent`/`form`) son TRANSITIVOS por provide**: un GF los recastea (pasa los que tiene; si no los pisa, los hereda) y el GI recibe el provide generado → **si hay `formBus`, SIEMPRE hay `rootBus`/`parentBus`**. ⟹ un dato que vive en el ROOT (ej. `_currency`) se lee del **`rootBus`**, NUNCA del `formBus`: en un **embedded** (que es un GF con formBus PROPIO) el `formBus` local no tiene ese dato. (arrayForm no-GF "funcionaba" de casualidad: su formBus ES el del root.) Aplica al suscribir/usar formBus/rootBus. [mixins-model-context.md](mixins-model-context.md).

## Quien extiende una base de `lib/` la carga con `applyLoaders`

- **🔴 Quien EXTIENDE una base de `lib/` la carga con `applyLoaders`** — `const Base = await import("core/lib/X.jsx").applyLoaders().get("default")` (canon: GI NUI). Los loaders que la base DECLARA ($vModel, $emitter, $validateSelf…) se aplican A SU objeto (singleton de módulo → todo el universo hereda; el mixin queda en el nivel de precedencia correcto → un computed del front pisa legítimo al mixin del loader). Import directo pelado deja los loaders huérfanos (con hoist:false nadie los aplica); con hoist:true se aplicarían en la HOJA y su mixin pisaría los computeds del front.

## Derivar datos: el contenedor crudo, nunca `validateSelfValue`

- **🔴 DERIVAR datos: el CONTENEDOR CRUDO, NUNCA `validateSelfValue`** — el getter del VSV **CLONA** para
  ser comparable (plugin `validateSelf`), y **clonar LEE TODAS LAS LLAVES** → quien lo lee queda
  dependiente del objeto ENTERO → una tecla en cualquier campo re-rinde a TODOS los hijos. El crudo se lee
  **por llave** y el proxy de Vue 3 (`WeakMap<objeto, Map<llave, Dep>>`) despierta solo al dueño.
  🔴 Se accede por su DECLARACIÓN: **`this[this.$options.$validateSelfValue]`** — `localValue` es solo el
  DEFAULT de esa opción (`:218`), es declarable por componente; escribir `this.localValue` a mano es bug
  latente. **VSV = COMPARAR/emitir/guardar (el todo como unidad); contenedor = DERIVAR (un dato de
  adentro).** Litmus: *¿necesito el objeto entero comparable, o UN dato?* Doc de arquitectura: «derivacion-vsv-vs-localvalue».


## De dónde lee un componente su config, y la cadena `input`

**🔴 De dónde lee un componente su CONFIG (atributos del back)**: en modo input (FORM) los atributos custom del campo llegan LAXOS → `localInput` directo (`localInput.miConfig`). NO `localInput.attrs` (eso se spreadea al control interno, GI:388). La grilla (`tableFields`) es RESTRICTIVA → la config del type ahí necesita `forceAttrs`. Mecánica completa (pick/whitelist vs omit/blacklist por endpoint): skill `itdfw-mongoose-types` → toinput-pipeline.md §5.

**🔴 LA CADENA — todo lo que viene de `input`/`localInput`/`localConfig` viene de la DEFINICIÓN DEL INPUT** (la base estructural de los componentes GI). Para entender CUALQUIER atributo que leas de ahí, cruza DOS skills, NO el core: (1) **`itdfw-mongoose-types`** → cómo se DEFINE (option del type, cómo se aplica al SchemaType, `forceAttrs`); (2) **`itdfw-api-system`** → qué PUNTA lo entrega y con qué rigor (grilla `tableFields` = RESTRICTIVA/whitelist → necesita `forceAttrs`; forms `formCreate`/`formUpdate`/`formFilter` = LAXOS → entregan los attrs custom solos). `forceAttrs` SOLO si un contexto restrictivo consume el attr; "por si acaso" es flaw. Si te ves grepeando el core para saber de dónde sale un attr de `localInput` → PARA, está en types+API.

**`localConfig` depende del `mode`**: en `"input"` es `localInput` (la definición del input); en cualquier otro (un GF raíz)
es `localSpecs`, las specs del formulario. El pipeline de GI (lazy, tamaño, disabled, readonly, tag, formatters) lee
`localConfig`; un componente hijo lee `localInput` para lo propio de su input.

## `readContext(field)`

- **🔴 `readContext(field)` — LA punta FCC pa leer datos de CONTEXTO**: un dato del root
(capital, `_currency`, cualquier campo del crédito/form padre) se lee SIEMPRE vía `this.readContext(field)`
del GI — discierne solo: form → `rootBus.getValue` / grilla-view (sin bus) → `row[field]`. NUNCA bus
pelado (en view no existe → computed explota mudo) ni row pelado (en form la fila no es la fuente viva).
Canon: `localCurrency`, `ItdQuotes`.

## `size` es prop transitiva

**🔴 `size` es PROP transitiva — un componente NO fija su tamaño**: `localSize = forceSize ?? localConfig?.size ?? size` (componente → back → prop, con el default del front; el core no opina). Baja por DOS vías: el GF en `renderFormInput`, y el loader **`renderGI`** para los hijos rendidos a mano (Address, doubleCheck) que nacen fuera de esa cadena. Imponerlo por construcción = `forceSize` (hermano de `forceLazy`).

## `contextType`, `hasFormBus` (texto del índice)

**🔴 `contextType` + `hasFormBus`** (buses SOLO dentro de un form): usa el computed `hasFormBus` para CUALQUIER condicional de bus, nunca `mode === "input"`. Los 3 buses (`root`/`parent`/`form`) son **transitivos**: si hay `formBus` siempre hay `rootBus`/`parentBus`; un dato del ROOT (ej. `_currency`) se lee del **`rootBus`**, nunca del `formBus` (en un embedded, que es un GF con formBus PROPIO, el local no lo tiene). [mixins-model-context.md](mixins-model-context.md); detalle: [references/core-rules-detail.md](core-rules-detail.md) §buses.

## Contrato VO↔GI (texto del índice)

**🔴 Contrato VO↔GI** — si el campo tiene un Value Object, se ENCHUFA (`data.VO` + pseudoDoc `this.doc`) y el GI delega los hooks espejo 1:1 con fallback nativo + warn onDev. 🔴 Hooks de clase SOLO SIN externalidades (los valores deben existir REALMENTE en doc y GI — `_currency` sí; `locale`/`mask` JAMÁS: son del USUARIO, nunca se parchan al pseudoDoc); externalidades → **WRAPPER del VO** en el componente (`class extends VO` + `setLocale(vm.staticLocale)` — snapshot PLANO, nunca el getter reactivo: getter-tubo). SSoT del flujo = VSR (nada de revertir display). La herencia por similitud MUERE cuando el VO suple la implementación. [vo-gi-contract.md](vo-gi-contract.md).

## Contrato de capacidades por viewType (texto del índice)

**🔴 Contrato de capacidades por viewType (`support`)** — la tabla `data.viewTypes` (keys homologadas 1:1 a la punta: validateSelf/assignVSR/formBus) es la SSoT de qué puede hacer cada modo. LA PUNTA discierne (`support(cap, silent?)`: forma rota EXPLOTA siempre; capability false → false + weeo default); el CONSUMER llama PELADO — NUNCA `if (viewType === ...)` en un componente (whitelist ad-hoc = invariante replicado). [viewtype-contract.md](viewtype-contract.md).

## En el front, la ubicación es la declaración

**🔴 En el front, la UBICACIÓN es la declaración** — un nivel de la cascada (core / front-lib / DEFAULT / app / **y la carpeta de framework de un FWPlugin**) aporta cosas por **dónde las pone**, sin registrar nada: `router.js` en la raíz → sus rutas entran al router; `store/modules/*.js` y `store/plugins/*.js` → al store; `components/X` · `views/X` · `mixins/` · `controllers/` · `injections/` → resuelven por nombre (🔴 `loaders/` NO: van por función, deliberadamente fuera de la cascada para que nadie los pise). La cascada es *first-return* con la app arriba ⟹ **nombrar igual PISA al de abajo, en silencio** (en rutas hay un `console.warn` por `name` duplicado, pero igual gana el último). Es la contracara del back, donde declaras keys y el espejo de carpetas es solo coherencia. Detalle y tabla completa: skill **`itdfw-fwplugin`** §"En el FRONT el espejo es IMPERATIVO".

## `ref` en JSX dentro de otro componente

🔴 **`ref` en JSX dentro del contenido de otro componente → ref de FUNCIÓN, nunca string.** En Vue 3 un
`ref="canvas"` se ata a la instancia que está renderizando cuando se crea el vnode; los hijos de un
componente en JSX son slot functions y corren dentro del hijo, así que el ref queda en el `n-card`/`n-element`
y `this.$refs.canvas` sale vacío, sin error. Se escribe `ref={el => { if (el) this.canvasEl = el; }}` (así lo
hace `ItdTimeFrame.jsx` en NUI). Es Vue, no el FW (síntoma: gráficos que no se dibujan).

## El core corre en Vue 2 y en Vue 3

- Sin `$on`, `$once` ni `hook:beforeDestroy`, que Vue 3 no tiene. El pubsub interno es `this.on` / `this.off` / `this.emit`
  (loader `$emitter`); `$emit` queda para los eventos de interfaz (`input`, `change`).
- `$set` se conserva: Vue 2 lo necesita para una propiedad nueva.
- Globales disponibles en un componente: `PascalCase`, `camelCase`, `resolveComp`, `resolveTag`, `isVue2` e `isVue3`.

## Campos numéricos (`ItdNumber` y los que lo extienden)

- `reverseVal(texto)` convierte lo mostrado en número, y un número lo devuelve tal cual: llamarlo dos veces es inocuo.
- `numberFormatStyle()` es el punto que se sobrecarga para el formato de cada tipo.
- `precision` son los decimales que se ven; `roundPrecision`, los que se guardan (por default, los mismos).
