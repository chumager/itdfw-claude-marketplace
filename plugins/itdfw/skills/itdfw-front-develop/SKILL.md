---
name: itdfw-front-develop
description: Use when developing inside an ITDFW frontend — creating/modifying/extending components (Itd* inputs, ItdView grid, ItdBForm, ContentWrapper shell), migrating .vue to JSX, debugging render pipeline (slots, tag resolution), value/validation pipeline issues, loader registration, core→front cascade overrides, or applying ITDFW front patterns and anti-patterns. NOT for setting up a new front library (use itdfw-front-creation) or wiring a new app/site (use itdfw-front-app).
---

# ITDFW Front Develop

## Referencias

| Referencia | Trae | Léela cuando |
|---|---|---|
| [anti-patterns.md](references/anti-patterns.md) | Errores típicos | Antes de escribir o revisar |
| [back-end.md](references/back-end.md) | Defaults por type del back y `toInput.js` hasta el front | Un atributo no llega al front |
| [cascade-inheritance.md](references/cascade-inheritance.md) | Extender con `localImport`, named-export-setup | Un componente extiende otro que se puede pisar |
| [checklist.md](references/checklist.md) | Pasos para un input nuevo | Construyes un componente desde cero |
| [content-wrapper.md](references/content-wrapper.md) | Shell: título, ayuda (`getHelp`), `$route.meta` | Tocas el shell |
| [controllers.md](references/controllers.md) | `controller`, `generalController`, `runsControllers` | Cross-field, filas de una tabla, o un form que solo valida |
| [core-rules-detail.md](references/core-rules-detail.md) | Las reglas core completas | Una pide su detalle |
| [data-props.md](references/data-props.md) | `data()` del GI, `localTag`/`localLazy`, `localImport` | Configuras un GI o depuras su tag/evento |
| [deadlock-initval.md](references/deadlock-initval.md) | `initVal` que depende del hijo muere en silencio | Un componente renderiza y nunca emite |
| [embedded-and-filter.md](references/embedded-and-filter.md) | `ItdEmbedded`, contexto Filter, `ItdFilter` | Sub-formularios o filtros |
| [examples.md](references/examples.md) | Código por nivel | Necesitas un ejemplo |
| [front-pattern.md](references/front-pattern.md) | Overrides del front, `defaultX` | Escribes el componente front de un type |
| [front-pure-receiver.md](references/front-pure-receiver.md) | El shape es del back | Vas a cambiar `component`/`filter` en el front |
| [gf-direct-extension.md](references/gf-direct-extension.md) | Nivel 5: extender GF, `innerForm` | El valor es un objeto |
| [http-error-traps.md](references/http-error-traps.md) | Traps de status del `$http`, `noError`, body del 400 | Depuras un error HTTP |
| [live-channel.md](references/live-channel.md) | Escuchar avisos en vivo del back (`live:<topic>`, `live-channel:ready`) | Un componente reacciona a algo que pasó en el back |
| [inventory.md](references/inventory.md) | 🔴 El MCP `inventory` | Antes de tocar un componente |
| [itd-file.md](references/itd-file.md) | `ItdFile`: modos, preview | Antes de construir preview o descarga |
| [itd-prefix-resolve-tag.md](references/itd-prefix-resolve-tag.md) | Prefijo `Itd`, `resolveTags`/`resolveComp` | Nombras un componente o resuelves tags |
| [layout-columns.md](references/layout-columns.md) | `colWidth`, `cols`, `fit` | Ajustas anchos o spans |
| [lazy-formatters.md](references/lazy-formatters.md) | `lazy` en formateadores, cómo probarlos | Escribes un formateador o el cursor salta |
| [loaders.md](references/loaders.md) | `addLoader`, cuándo crear uno | Creas o depuras un loader |
| [local-pascal-pattern.md](references/local-pascal-pattern.md) | `localX` | Transformas una prop |
| [migration-workflow.md](references/migration-workflow.md) | Migrar `.vue` a JSX | Migras un componente |
| [mixins-model-context.md](references/mixins-model-context.md) | `modelTransitivity`, `hasFormBus` | `model`/`contextType` llegan inyectados |
| [nested-wrappers.md](references/nested-wrappers.md) | Collapse/drawer por `nested`, `parentName` | Campos embedded/docArray/ref-en-filter |
| [over-render.md](references/over-render.md) | Flujo lineal del render | Pisas `renderInput` o ves renders en cascada |
| [override-chain.md](references/override-chain.md) | No romper la herencia al override | Antes de pisar un método heredable |
| [render-methods.md](references/render-methods.md) | `renderInput/View/Detail…`, `rootTag`, celda de grilla, `copy`/`copyInput` | Personalizas cómo se pinta por viewType |
| [setup-lazy-async.md](references/setup-lazy-async.md) | `setup` vs Options, `formBus.getValue` | Escribes setup/created o lees otros campos |
| [slot-or-render.md](references/slot-or-render.md) | Mixin `slotOrRender` | Expones o consumes slots |
| [tag-subcomponent.md](references/tag-subcomponent.md) | Nivel 6: subcomponente como `this.tag` | Un widget custom |
| [timeframe-postmortem.md](references/timeframe-postmortem.md) | Errores al armar un composite | Antes de uno nuevo |
| [translation-front.md](references/translation-front.md) | `rt`/`t`/`useTranslation`, coordenadas, cómo probar | Traduces textos u opciones |
| [validate-self.md](references/validate-self.md) | validateSelf, `addCast`, carriles, `validate:false` | Agregas o depuras una validación |
| [value-pipeline.md](references/value-pipeline.md) | Flujo de valores, `renderGI` | Tocas valor, formato o emisión |
| [viewtype-contract.md](references/viewtype-contract.md) | `data.viewTypes` y `support(cap, silent)` | Condicionas por viewType |
| [vo-gi-contract.md](references/vo-gi-contract.md) | pseudoDoc, wrapper del VO | Enchufas un Value Object a un GI |

> **Autenticación de modelos** (`modelAuth`/`modelOption` del store, `meta.redirect`): vive en el back → skill
> **`itdfw-api-system`**, "Autenticación y registro". 🔴 **Red flag**: una vista que hace `push("/auth")`,
> arma un `?redirect=` o guarda un "siguiente" en `sessionStorage` → **PARA**. La vista declara su modelo
> (`auth/setAuthMode`) y llama a sus puntas: el 401 abre el login sobre la misma URL y reintenta. Las puertas de
> `AuthRoutes` son entradas deliberadas, no esto.

> **Un botón o link que lleva a una pantalla sale del perfil, nunca se pone a mano.** Cada pantalla es una función
> del back con su `route`, asignada en el perfil de quien la usa: eso ya la pone en el menú, y `inNav: true` le
> agrega un atajo en la barra (skill **`itdfw-api-system`**, §Una RUTA no es una PUNTA). 🔴 **Red flag**: un componente que
> arma botones de navegación según `modelAuth`, el tipo de cuenta o un campo del perfil → **PARA**: reimplementa el
> perfil y decide en el cliente lo que decide el AAA.
>
> | Lo que va en la barra | Cómo |
> |---|---|
> | un acceso a una pantalla ("Mis tickets", "Cobrar", "Boletas") | función del perfil con `inNav: true`. Siempre |
> | algo que cambia o muestra un estado, sin ir a una pantalla (el select de usuarios representados de un delegado, un selector de contexto, un visor de saldo) | **la única excepción**: componente inyectable en la barra. Sus datos vienen de una punta del back que ya filtra por el usuario |

## Reglas core

Detalle de cada una: [core-rules-detail.md](references/core-rules-detail.md), salvo donde se indica otro.

- 🔴 **Idioma del código: inglés** (identificadores, props, archivos, comentarios; componentes `Itd*`). Lo visible
  al usuario va en español y por traducción, nunca hardcodeado.
- 🔴 **Traducción con los globales `t` y `rt`** (core ≥ 7.1.0), no `$t` ni `<itd-wc-t>`. `t(context, subcontext,
  text, {data})` declara una Query y devuelve un ref (`.value`): se llama en `created`/`setup`, **nunca en el
  render** (smart-fetch corta "a Query cannot be declared inside render()"). `rt(...)` devuelve el VNode de `ItdT`
  para JSX. **Los datos no se traducen**, salvo `name`/`description` de una función del perfil. `text` acepta string, arreglo o descriptor anidable. Ver también
  [translation-front.md](references/translation-front.md).
- 🔴🔴 **Clone guards**: todo dato que cruza una frontera viaja clonado con **`GI.clone(v)`** (Blob/File por
  referencia, el resto `cloneDeep`). Nunca `cloneDeep` pelado en una frontera (rompe File). Ante un bug raro, prueba identidad compartida primero.
- 🔴 **Antes de tocar un componente, MCP `inventory`**: `branch` (cadena real) y `affected` (qué se vuelve a probar).
- 🔴 **No romper la cadena al override**: se sobrecarga el `defaultX`, no el wrapper `X`
  ([override-chain.md](references/override-chain.md)).
- 🔴 **Un `watch` no se pisa con `extends`: Vue lo mergea** (también los hooks). Para reemplazarlo, se extiende una
  copia superficial del padre sin esa key; si vive inline en un `render()`, primero el seam `renderX()` en la capa
  dueña. `methods`/`computed` sí se pisan.
- 🔴 **En el front, la ubicación es la declaración**: `router.js`, `store/modules`, `components/`, `views/`,
  `mixins/`, `controllers/`, `injections/` entran por dónde están (no `loaders/`). Nombrar igual pisa al de abajo
  en silencio. Detalle: skill `itdfw-fwplugin`.
- **`index.html` en cascada** (site → DEFAULT → front → core): gana el nivel que lo pone, con su `src/main.js`;
  `public/` se suma. Splash: `#app:empty`, con `#app` sin nada adentro. Skill `itdfw-front-app`.
- **Menú lateral**: `ItdNav` ya lo trae; otro menú extiende `ItdNav`. **Quitar partes del shell** por ruta con
  `meta.shell` (`false` = ninguna, arreglo = solo esas; site-vue-core ≥ 7.3.0); para todo un site, pisar el
  componente con `render() { return null; }`.
- **Barras del shell = sinks** (`nav`, `drawer`, `side`, `bottom`, `fab`; TDD-nav-items): un sink se monta solo si
  tiene un ítem cuyo `when` se cumple, y aparece o se va sin recargar; la hamburguesa, solo si el drawer tiene algo.
  Un ítem se agrega con `commit("app/setNavItem", {key, component, sink, position, when})` y se ajusta con
  `commit("app/updateNavItem", {key, ...patch})`: **las funciones del patch van bindeadas al ítem anterior** (`this`;
  con flecha se pierde). La barra de abajo y el FAB flotan: el aire lo da `--itd-nav-bottom-space`.
- 🔴🔴 **Un valor con type** (monto, fecha, porcentaje, HTML…) **pasa por la base de su type**: en una vista propia,
  `this.renderGI({name, key, type: "Currency", component: "ItdCurrency", currency: doc._currency}, valor, null,
  {viewType: "detail"})`. Nunca `Intl.NumberFormat` ni formateo a mano.
- 🔴 **Todo HTML inyectado pasa por `ItdHtml` en `detail`**, sin `plain`: `this.renderGI({name, key, type: "Html",
  component: "ItdHtml"}, valor, null, {viewType: "detail"})`. Nunca `innerHTML`/`v-html` (DOMPurify).
- 🔴 **Flujo de valores sellado**: los gates raw→VSV→VSR→emisión no se tocan sin un motivo muy fuerte
  ([value-pipeline.md](references/value-pipeline.md)).
- 🔴 **Contrato VO↔GI**: el VO se enchufa (`data.VO` + pseudoDoc `this.doc`) y el GI delega los hooks espejo.
  Hooks de clase sin externalidades: `locale`/`mask` **nunca** van al pseudoDoc; eso va en
  un **wrapper del VO** (`class extends VO` + `setLocale(vm.staticLocale)`, snapshot plano)
  ([vo-gi-contract.md](references/vo-gi-contract.md)).
- 🔴 **Capacidades por viewType**: `data.viewTypes` es la fuente; la punta discierne con `support(cap, silent?)` y
  el consumer llama pelado. Nunca `if (viewType === ...)` ([viewtype-contract.md](references/viewtype-contract.md)).
- **`GenericInput` siempre global** (`/*global GenericInput*/`): vive en `lib/GenericInput.jsx`, no en
  `components/`; se carga como global (loadFormFactories). Import directo = sin loaders. Igual GF/GFMin.
- **Front pure receiver**: el front no transforma el shape del back
  ([front-pure-receiver.md](references/front-pure-receiver.md)).
- 🔴 **Config del back y la cadena `input`**: en el form los atributos custom llegan laxos a `localInput` directo
  (no a `localInput.attrs`); la grilla (`tableFields`) es restrictiva y pide `forceAttrs` en el type, solo si la
  grilla lo consume. De dónde sale un atributo de `localInput` se responde con `itdfw-mongoose-types` y
  `itdfw-api-system`, no grepeando el core.
- 🔴 **Una petición al back la dispara una acción del usuario o la vista que muestra ese dato**: carga lazy por default, sin
  pedir al montar lo que todavía no se ve. El back puede correr en una máquina chica: eso ordena cuándo se pide, no es
  motivo para negar una función.
- **Tags/classes en `data()`** (no props ni globals); **`mode`**: GI `"input"`, GF `"form"`, hijos del GF `"input"`.
- 🔴 **`readContext(field)`** para un dato del root (`_currency`, un campo del padre): en form lee
  `rootBus.getValue`, en grilla `row[field]`. Nunca bus ni row pelados.
- 🔴 **`hasFormBus`** para todo condicional de bus (nunca `mode === "input"`); un dato del root se lee del
  `rootBus`, no del `formBus` ([mixins-model-context.md](references/mixins-model-context.md)).
- 🔴 **`size` es prop transitiva**: `localSize = forceSize ?? localConfig?.size ?? size`; un componente no fija su
  tamaño (imponerlo = `forceSize`).
- **Patrón `localX`**: un computed por prop, de métodos puros ([local-pascal-pattern.md](references/local-pascal-pattern.md)).
- **Siempre `localImport`**; quien **extiende una base de `lib/`** la carga con
  `await import("core/lib/X.jsx").applyLoaders().get("default")` ([data-props.md](references/data-props.md)).
- **Setup vs Options**: en `setup` no existe `this` ([setup-lazy-async.md](references/setup-lazy-async.md)).
- 🔴 **Derivar del contenedor crudo, nunca de `validateSelfValue`**: el getter del VSV clona y re-rinde a todos.
  El crudo: `this[this.$options.$validateSelfValue]`. VSV = comparar/emitir/guardar; contenedor = derivar.
- 🔴 **Sin dato-on-create**: `setup`/`created` no leen value/options esperando que estén; se lee por reactividad
  ([setup-lazy-async.md](references/setup-lazy-async.md)).
- 🔴 **Prefijo `Itd`**: `name:` siempre `Itd*`; en el back, `component:"X"` prefijado solo si choca con un tag HTML
  ([itd-prefix-resolve-tag.md](references/itd-prefix-resolve-tag.md)).

## 🔴 Mixins globales: model / contextType

`modelTransitivity` y `contextTypeTransitivity` (init.js) resuelven `localModel`/`localContextType` en todo
componente por `prop → inject → route.meta`. Usa esos (nunca crudos), **no** declares `model`/`contextType` como
props; override = pasar el prop. `props.model === undefined` no es bug
([mixins-model-context.md](references/mixins-model-context.md)).

## 🔴 Índice por síntoma

| Síntoma | Dónde |
|---|---|
| "mi pantalla no aparece en el menú" | no es del front: `itdfw-api-system` §Una RUTA no es una PUNTA |
| "voy a construir archivos / preview / descarga" | **ya existe `ItdFile`**: [itd-file.md](references/itd-file.md) |
| "¿le muestro el 401/403 al usuario?" | no: son flujo (`itdfw-api-system` §AAA) |
| "el value no llega / llega tarde" | [value-pipeline.md](references/value-pipeline.md) |
| "el componente compila y no rinde nada" | `$NUI` no declarado (`itdfw-nui`) |
| "el override del site no toma" | `itdfw-front-app` (cascada) |
| "`r.data` sale undefined" tras subir el front | `$http` resuelve con el cuerpo: [http-error-traps.md](references/http-error-traps.md) |
| "un botón por fila / una acción sobre la selección" | ya existe: back `addActionButton`/`addToggleButton` (capa `mongooseDB`) y `tableSpecs.buttons`; front `ItdActionButton`/`ItdActionToggleButton`/`ItdBulkButton`; la grilla NUI da `itdGridRefresh`/`itdGridMerge` |
| "el cursor salta al tipear en un formateador" | [lazy-formatters.md](references/lazy-formatters.md) |
| "llevo varios parches y sigue fallando" | para: revisa el flujo completo desde la raíz, y sospecha de lo que pusiste por costumbre (un `reactive()` de más, un `asyncComputed`) |
| "`this.$refs.x` vacío dentro de un `n-card` en JSX" | ref de **función**: `ref={el => { if (el) this.x = el; }}` (los hijos son slot functions del otro componente) |

## Architecture

`Back (z99base.js, defaults del type) → Core (Itd*.jsx, extends GenericInput) → Front (extends Core, pisa data)`.
El front importa el core directo: `import CoreX from "core/components/ItdX.jsx"`. Tags:
`resolveTags("button")`, `this.resolveComp(tag)`, `resolveTag(name)` global; en JSX, `const X =
resolveTag("itdX")`, nunca `components: ci(...)` ([itd-prefix-resolve-tag.md](references/itd-prefix-resolve-tag.md)).

## Complexity Decision Tree

| Tu input es... | Level | Configure | Skeleton |
|----------------|-------|-----------|----------|
| Text + formatting | 1 | Methods | `methods: {formatter, keypress}` |
| Text + type validation | 2 | data + validator | `{type:"email"}` + `addValidator` |
| Non-text HTML (checkbox) | 3 | data props | `{lazy:false, type:"checkbox", valueProp:"checked", targetValue:"checked"}`: el click es el commit |
| Numeric con locale | 4 | Extend ItdNumber | Override `numberFormatStyle()`, `afterSetNumberData()` |
| Display ≠ stored | 4b | initVal + emitter | `initVal(stored)→display`, `emitter(display)→stored` |
| Typeahead (Datalist) | 4c | `validate: {options: true}`, ya puesto por default | un texto que no calza con una opción emite `null` y se valida; nunca se gatea la emisión |
| Select con una opción (NUI) | 4d | `autoSelect` | asigna sola la única opción; una ACCIÓN declara `autoSelect: false` |
| GI que es una ACCIÓN (menú, buscador, filtro rápido) | 4e | `validate: false` | `validateState` queda `null`, sin color; sin el flag un input sin reglas queda verde |
| Object value (sub-form) | 5 | Extend GF | `extends GenericFormCore` + `innerForm` + `initVal/emitter` ([gf-direct-extension.md](references/gf-direct-extension.md)) |
| Widget ultra-complejo (file/editor/mapa) | 6 | Subcomponente como `this.tag` | `$vModel:true` + `vModelEmit` ([tag-subcomponent.md](references/tag-subcomponent.md)) |

## Configurar (data)

🔴 **Formateadores**: si el formateo cambia la estructura **hacia adelante del cursor** al tipear normal (el decimal
de Currency/Number), el componente **debe ser `lazy`**; uno que agrega hacia atrás (Rut) no, y se vuelve lazy por
config del type si hace falta. Formato disruptivo (cambia largo/estructura) ⟹ `lazyFormatter` + `defaultEmitter`
formateador (el dato viaja canónico). 🔴 Todo formateador se prueba con **tipeo secuencial real en todos los niveles
de nesting + edición de un dígito intermedio**. Detalle: [lazy-formatters.md](references/lazy-formatters.md).

| Data | Default | Set when |
|------|---------|----------|
| `tag` | `inputTag` | Non-input: `"select"`, native: `"input"` |
| `lazy` | `false` | depende de emisión diferida; formateadores hacia adelante |
| `childrenLazy` | `false` (GF) | 🔴 el contenedor (Embedded/SubdocRow) hace lazy a sus hijos sin serlo él. **Nunca** `lazy` en el GF padre (gatea su assignVSR y bloquea todo) |
| `forceLazy` | `undefined` (GI) | 🔴 veto: boolean manda sobre el arrastre (ArrayAdd, Radio/CheckboxGroup NUI) |
| `type` | `"text"` | `"email"`, `"checkbox"` |
| `valueProp` / `targetValue` | `"value"` | `"checked"` (checkbox) |
| `iconProp` | `"name"` | front: `"icon"` (BIcon) |
| `inputDefaults` | none | merge en localInput on created; cada llave reemplaza a la del campo, salvo `validate`: se combinan las reglas y, en la misma regla, gana la del campo (`validate: false` sigue apagado) |

## Override (methods)

`initVal(v)` (object values, coerción) · `emitter(v)` (limpiar salida) · `formatter(v)` (Intl, trim) ·
`keypress(e)` (solo números, largo). El valor propio es `this.validateSelfValue`; para **derivar** una llave, el
contenedor (regla arriba). Transient: `External → initVal → VSV (display) → emitter → validateSelfRaw`.

## Render, layout, validación

- **Render**: `preInput + InputGroup(prepend + mainInput + append) + postInput`; slots por `slotOrRender`
  ([render-methods.md](references/render-methods.md), [slot-or-render.md](references/slot-or-render.md)).
  `copy: true` = copiar en view/detail; `copyInput: true` = copiar en modo input, y **no** hereda el `disabled` (un
  campo read-only debe poder copiarse). Se declaran en el schema del back.
- **Columnas** por container, no por viewport: `N = floor(containerWidth / colWidth)` (default 280), `fit`, span
  `cols` ([layout-columns.md](references/layout-columns.md)).
- **DoubleCheck**: instancia independiente vía `resolveComp(inputDC.component ?? inputDC.type)`, sin estado compartido.
  En NUI lleva su etiqueta, «Confirm» más la del campo, traducible (`Generics` · `label-doubleCheck`).
- **`buttonsBlock`** (prop de `GenericForm` del core): los botones ocupan todo el ancho. La versión NUI no la lee.
- **Validación**: `addValidator("type", "type", fn)`; el compuesto itera `$refs.inputs`
  ([validate-self.md](references/validate-self.md)).
- **Front**: extiende el core y pisa tags/classes en `data()` (`{inputTag: "BFormInput", iconProp: "icon"}`), sin
  `Object.assign` a globals ([front-pattern.md](references/front-pattern.md)).

## Componentes estructurales

| Componente | Rol | Reference |
|------------|-----|-----------|
| `ContentWrapper` | shell del router-view: título, descripción y ayuda del modelo, desde `$route.meta` | [content-wrapper.md](references/content-wrapper.md) |
| `ItdEmbedded` / `ItdFilter` | sub-form anidado lazy y el contexto Filter | [embedded-and-filter.md](references/embedded-and-filter.md) |
| `ItdGrid` y su vista | la grilla solo muestra: recibe `items(ctx)` (función o arreglo) y `count(ctx)` y no conoce el dominio. La vista es dueña del fetch, del CRUD y de los permisos, y le pasa las dos | — |

## 🔴 Antes de dar por terminado → `itdfw-completeness`

Nada está "listo" sin pasar por esa skill.
