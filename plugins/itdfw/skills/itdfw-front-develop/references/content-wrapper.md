# ContentWrapper — Shell estructural de App

Componente shell que vive en `App.vue` envolviendo `<router-view />`. Rendea title + description + botón de ayuda contextual al modelo de la ruta actual. Es **estructural** (no input), pero sigue el patrón core/front + tags configurables del FW.

## Ubicación

- **Core**: la vista `ContentWrapper` del core front
- **Uso**: `App.vue` lo importa via `localImport("ContentWrapper", "views")` y envuelve el `<router-view />` del root.
- **Override por front**: cada front (NUI, BV, futuros) crea su propio archivo en `views/ContentWrapper.jsx` que `extends Core` + `data()` con tags propios. Patrón documentado en `front-pattern.md`.

## Contrato — `$route.meta`

ContentWrapper es **pure receiver** del `$route.meta`. Lee tres campos, todos seteados desde el back (vía mongoose plugins en el armado de rutas — fuera de scope de este skill, viene resuelto al front):

| Campo | Uso |
|-------|-----|
| `meta.title` | h1 del header. **Gate del header**: sin title no rendea (ni botón help). |
| `meta.description` | `<p>` debajo del título. Gate propio: rendea solo si existe y `!== title`. |
| `meta.model` | Key del help system (cheap check + lazy fetch). Independiente del title. |

**Fallback chain del título** (en el computed `title`): `meta.title ?? meta.name ?? null`. `meta.name` = `route.name` de Vue Router (info de infra del router, no del shape de negocio). Sin `path` como fallback — mostrar el path crudo es feo y nunca es correcto.

**Title y model son conceptos distintos**: una ruta puede tener `title` sin `model` (página estructural con título: "Acerca de", "Términos") o `model` sin `title` (raro pero válido). El render gateа cada cosa por su propia presencia, no por la presencia de las otras.

**`title`, `description`, `model` son computed sobre `$route.meta`**, no estado interno. Reactividad gratis al navegar — no hay watcher poblando data, solo el watcher de `localModel`, que pide el help (`getHelp`).

**`document.title`** NO lo maneja ContentWrapper. Vive centralizado en el `index.js` del core front con `router.afterEach(to => document.title = to.meta?.title ?? firstTitle)`.

## Pipeline dinámico — De dónde viene el meta

Las rutas del FW se generan **dinámicamente** desde los schemas (back). En el back, mongoose plugins copian las options del schema (`name`, `description`, etc.) al `meta` de la definición de ruta. El front recibe rutas con meta poblada via store auth, y Vue Router cascadea `meta` parent→child por `matched`.

**Clave para el front dev**: nunca tocas la generación de rutas. Cambias `description` en el schema → afecta directo lo que rendea ContentWrapper en runtime. Si falta info en `meta` → arreglar back, no agregar fallback en front.

## Help system

ContentWrapper integra el Help del FW (FWPlugin `Helper.js`: modelo `Help` `{model, help}` y una sola punta):

- **Una función, un pedido**: `setup` declara `getHelp()` de `useBackend` (`lib/BackEnd.js`) → `GET
  /<API>/help.html?model=<modelo>`, con el modelo de `$route.meta` (computed `localModel`). El watcher de
  `localModel` lo pide en cada navegación, también sin modelo (sin `model` va sin param).
- **La respuesta decide**: **200** con el HTML cuando hay help; **204** sin cuerpo cuando no hay, o la ruta no
  tiene modelo; **404** solo cuando quien pide no puede hacer GET de `AAA/<modelo>`, exista o no. El gate es
  el acceso a `AAA/<modelo>` y no que exista un modelo Mongoose, así que sirve también en pantallas que son
  una punta y no un modelo (`myProfile`). El pedido va con `noError`: un 404 es esperable y no dispara la
  trampa de errores de la app.
- **El botón existe solo si llegó contenido**: el help ya está en `help` cuando el usuario hace click; el
  modal lo pinta por `ItdHtml` en modo detalle (la única puerta que sanitiza HTML).
- No hay store de help ni `checkHelp`: un pedido trae el contenido o nada (204).

## Tags configurables (data)

Idéntico al patrón input — cada front sobrecarga en su propio `data()`:

| Data | Default core |
|------|--------------|
| `headerTag` + `headerProps` + `headerClass` | `"div"` + `{}` + `content-wrapper-header` |
| `titleTag` + `titleProps` + `titleClass` | `"h1"` + `{}` + `content-wrapper-title` |
| `descriptionTag` + `descriptionProps` + `descriptionClass` | `"p"` + `{}` + `content-wrapper-description` |
| `buttonTag` + `buttonProps` + `buttonClass` | `"button"` + `{type:"button"}` + `content-wrapper-help-btn` |
| `dialogTag` + `dialogProps` + `dialogClass` | `"dialog"` (HTML5 native) + `{}` + `content-wrapper-help-dialog` |
| `iconTag` + `iconProps` | `"ItdIcon"` + `{name:"fa/solid/circle-info", size:16}` (el nombre lleva su módulo; sin él no se dibuja nada) |
| `buttonText`, `closeText` | `"Ayuda"`, `"Cerrar"` |

## `renderHelp()` — Override estratégico

Method override-able. Por default rendea `<dialog>` HTML5 con `showModal()/close()` + ref `help`. Fronts que prefieran modal imperativo (composables tipo `useDialog`) pueden sobrecargar `renderHelp()` a `null` y sobrecargar `showHelp()` para invocar el modal de su librería. Bridge a composables externos via `setup()` retornando el handle.

## Render guard

```jsx
{this.title && <Header...>}            // header solo si hay title
{this.description && <Description...>} // description solo si hay (computed gateа === title)
{slot.default}                         // siempre
{renderHelp()}                         // siempre (sobrecarga a null si front usa modal imperativo)
```

Cada elemento gateа por su propia presencia, no por la del modelo. Ruta sin title (Home, Login antes de auth) → no rendea header, va directo al slot. Ruta con `model` pero `title=null` → no rendea botón help (vive dentro del header).

## Antipatrones

- ❌ Tocar `route.meta` desde el front o agregar fallbacks que inventen info (front pure receiver). Si falta info → arreglar el back.
- ❌ Extender el fallback chain del title con `path` u otros guesses ("ya hay fallback chain, sumar uno más es consistente"). El chain actual usa solo info de router/path crudo, NO inventa shape de negocio.
- ❌ Hardcodear endpoints de help per-schema: hay una sola punta, `help.html?model=`.
- ❌ Replicar el seteo de `document.title` en el componente (vive centralizado en index.js).
- ❌ Renderear modal/dialog declarativamente cuando el front-UI tiene API imperativa — sobrecargar `renderHelp()` a null + bridgear el composable en setup.
