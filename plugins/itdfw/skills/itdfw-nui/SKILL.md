---
name: itdfw-nui
description: Use when writing or modifying any component that renders Naive UI in ITDFW — n-card, n-tag, n-button, n-input, n-progress, n-timeline, or any n-* tag — including new site components, and whenever a component needs a color, a theme token, or asks how to avoid hardcoding colors.
---

# ITDFW + Naive UI

## Referencias

| Referencia | Qué trae | Léela cuando |
|---|---|---|
| [loader-and-builder.md](references/loader-and-builder.md) | El código del loader de `$NUI` (kebab, dedup global, import dinámico), la lista `NO_ASYNC_WRAPPER` y cómo se suma un componente, el código del `NUIBuilder`, por qué `useThemeVars` y `--n-*` no resuelven | un tag `n-*` no rinde, un archivo de `src/NUI/` desapareció, o un hijo de Naive se descarta sin error |
| [nav-store.md](references/nav-store.md) | El ítem de barra completo, celdas y zonas, la base del drawer, la tabla del store `app` (breakpoints, display, menu, zones, drawer), los componentes de la base, el menú y las opciones con descripción | agregas o cambias algo en las barras, el menú o el layout de un sink |

Naive UI **no se importa**. Se declara con `$NUI` y se usa por tag. Si el tema ya trae el token (color,
espaciado, radio), se usa el token, y el tema vive en la base de datos.

🔴 **NUI primero, no solo NUI.** NUI es la base, no el límite. Si NUI no da lo que pide el diseño, se implementa
lo que falta: CSS propio, Tailwind o un componente portado desde otro ecosistema (React, por ejemplo). La única
regla es no chocar con el tema: no se duplica a mano un valor que el tema ya da, y lo que el tema no tiene (un
acento, un gradiente, una ilustración) se define libremente, como variable propia y probado en claro (y en oscuro si el site lo activa).

## Quick reference

| Necesitas | Haces | NUNCA |
|---|---|---|
| usar `n-card` en tu render | `$NUI: ["Card"]` en el componente | `import ... from "naive-ui"` ni de `itdfw/NUI/*` |
| color por estado | `type`/`status` semántico (`success`/`info`/`warning`/`error`) | un hex que repite un color que el tema ya da |
| un color o un efecto que el tema no tiene | se define como variable CSS propia (o con Tailwind), probado en claro (y en oscuro si el site lo activa) | pisar una variable `--n-*` del tema |
| algo que NUI no ofrece | se construye: CSS propio, Tailwind o un componente portado, consumiendo los tokens del tema donde los haya | resignar el diseño porque «NUI no lo trae» |
| un layout (página, form, tarjetas, barra) | CSS **grid** (`itdfw-design` §5) | flex por costumbre: solo para cajas de ancho variable que fluyen en línea, con su motivo al lado |
| un token del tema en un elemento nativo | `n-element` + `var(--error-color)` (§4) | inventar un wrapper en `NUI/`; `useThemeVars` NO está disponible |
| nombrar el componente | prefijo `Itd` (`ItdSectionCard`) | `SectionCard` |
| idioma del código | inglés camelCase en identificadores, funciones, variables, comentarios; español solo en textos visibles (vía traducción) | `const tarjetas = ...`, `function cargarOfertas()` |
| un `index.html` propio del front (más vistoso) | ponerlo junto a su `src/main.js`: gana el `root`; `public/` igual se suma por cascada (`itdfw-front-app` → `vite-setup.md`) | un `index.html` sin su `main.js` al lado; espacios dentro de `#app` (matan el splash `:empty`) |

## 1 · El contrato: `$NUI` declara, el loader registra

```js
export default {
  name: "ItdSectionCard",
  $NUI: ["Card", "Tag", "Progress"],
  render() {
    return <n-card><n-tag type="success">Completa</n-tag></n-card>;
  }
};
```

El loader de NUI (su `init`) convierte cada nombre a kebab y lo registra global con **import dinámico** (el código:
[references/loader-and-builder.md](references/loader-and-builder.md)).

Consecuencias que hay que tener presentes:

- **El nombre que declaras es el de Naive sin la `N`**: `"InputGroupLabel"` → `<n-input-group-label>`.
- **Import dinámico ⟹ el bundle solo carga lo que se declara.** Importar el módulo directo mata ese
  lazy y rompe el tree-shake.
- **El dedup es global** (un `Set` en el loader): declarar `"Button"` en diez componentes registra uno.
  Declarar de más no cuesta nada; declarar de menos deja el tag sin registrar.

🔴 **NO existe "auto-import global de Naive UI".** Es la invención más común y la más cara: produce un
componente que compila y no rinde, sin error que apunte a la causa. Si un `n-*` no aparece en pantalla,
lo primero que se revisa es si su nombre está en el `$NUI` de **ese** componente.

## 2 · `src/NUI/` es una carpeta GENERADA — jamás se escribe a mano

El `NUIBuilder` de NUI **borra la carpeta ENTERA** en cada corrida y la regenera desde el `export` de
`naive-ui`, quedándose **SOLO con los componentes `N` + Mayúscula**. ⟹ Un archivo que pongas ahí **desaparece**, y lo
que no matchea `N[A-Z]` tampoco se regenera. Los `use*` de Naive (`useThemeVars`, `useDialog`, `useMessage`) **no están**
y no los agregues tú: son composables, no componentes. El código: [references/loader-and-builder.md](references/loader-and-builder.md).

## 3 · El tema viene de la BASE DE DATOS — por eso el color no se toca

El front NUI es un FWPlugin que trae el tema consigo; absorbió al viejo
`plugins/nui-theme`. Un site que tiene NUI tiene el tema, sin declarar nada más:

| Pieza | Qué hace |
|---|---|
| modelo `ThemeNui` | los **102 tokens de `common`** de Naive, en `light` y `dark`, con `default` = el valor real del tema de Naive. Editables con `ItdColor`/`ItdCSS` |
| `db.setConfigDefinition("NUITheme", {ref: "ThemeNui"})` | cada deploy elige su tema por config |
| punta `/APP/theme.json` | anónima (`isAnonymous`, `noProfile`), devuelve `{name, hasDark, bottomBar, light, dark}` |
| `src/injections/App.js` | pide el tema en `created` y lo mergea en `themeOverrides.common` del `n-config-provider` |

⟹ **Un admin edita los 102 tokens y todo Naive se re-tematiza solo.** Si escribes a mano un color que el tema
ya ofrece, abres un agujero en ese sistema: ese pedazo de UI deja de responder al tema del cliente. Un color que
el tema no ofrece es libre.

Por eso los estados se expresan en **semántica**, que es lo que `type`/`status` consumen:

| Semántica | Significa |
|---|---|
| `success` | completa · al día · aprobado |
| `info` | en curso · en revisión |
| `warning` | pendiente · por vencer |
| `error` | observada · vencida · rechazada |

**Alinear las etiquetas de varios campos**: el contenedor fija `--itd-field-label-width`, el ancho mínimo de sus etiquetas.

## 4 · Cuando necesitas un token de color (y no hay `type` que sirva)

Caso típico: un borde de "error" en un `n-card`, que no tiene variante semántica.

**`useThemeVars` NO está disponible** (no lo genera el builder, y `naive-ui` no resuelve desde un site). **`n-element`
es el wrapper de transferencia de variables**: vuelca `common` COMPLETO como CSS vars sobre su propio elemento.

```jsx
$NUI: ["Element"]

<n-element tag="div" style={{border: "1px solid var(--error-color)"}}>
  {body}
</n-element>
```

- Nombre kebab **sin prefijo `n-`**: `errorColor` → `--error-color`, `textColor3` → `--text-color-3`.
- `tag` configurable (default `div`) → sirve para cualquier elemento nativo; entrega `styleScheme` por slot para JS.
- 🔴 Las `--n-*` de un componente son **por instancia** (en el root de ESE componente): `var(--n-error-color)` en un
  `<div>` suelto no resuelve.
- 🔴 Lo que NO se hace: agregar el composable al `NUIBuilder`, crear un wrapper a mano en `NUI/`, o instalar `naive-ui`
  como dependencia del site (**dos copias de Naive**, dos contextos de tema que no se hablan).

## 5 · Las barras y lo que va en ellas: el store `app` (NUI ≥ 7.2.0)

Los ítems de las barras viven en el **store del app**, no en inyecciones de `ItdNav`. Cualquier capa (core, front,
plugin, site) los agrega, reemplaza o saca con una mutación, desde un bloque de su `init.js`. Las barras son **sinks**
(`nav` arriba, `side` al costado, `drawer` el de la hamburguesa) y **todo** lo que se pinta en ellas es un ítem (logo,
hamburguesa, login, avatar, modo oscuro, menú): el core trae una base y el site la borra, la condiciona o la pisa.

| Quieres | Mutación (desde un bloque del `init.js`: `pack.push([function () { this.store.commit(...) }])`) |
|---|---|
| un ítem | `app/setNavItem` con `{key, component, props?, sink, position, pos?, when?, class?, style?}`: `sink` uno o un arreglo (default `"nav"`), `position` `first`\|`center`\|`last`, `pos` `^`/`$` (sin él, orden de llegada), `when` reactivo, `class`/`style` van a la CELDA del ítem |
| reemplazar / sacar un ítem | la misma `key` **reemplaza en su lugar**; `app/removeNavItem(key)` la saca |
| el wrapper de una zona (gap, padding, flex del drawer) | `app/setZone({sink, position, class?, style?})`: mezcla solo lo que declaras |
| el alto, el fondo o la clase de una barra ENTERA | `app/setSink({sink, height?, class?, style?})`: valor o función del contexto, mezcla solo lo que declaras; `height` solo en `nav`; `class` y `style` en `nav`, `side` y `drawer` |
| un bloque sobre o bajo la grilla de un modelo | `app/setViewBlock({key, component, position: "above" \| "below", props?})` y `removeViewBlock(key)`; la vista lo pinta con sus `props` y el `filter` vigente |
| la fuente del menú | `app/setMenu({ref})` o `{options: [{value, text, description, icon}]}`, crudo; si sus opciones se traducen, con `optionsTranslation` (y `minMatchingChars` para un `ref`): sin ellos se pinta crudo. `checkLogin` enchufa las funciones del usuario solo si nadie enchufó antes |
| otros breakpoints / qué sinks existen por tramo | `setBreakpoints` (anchos mínimos en **px CSS**: `xs` 0 · `s` 360 · `m` 600 · `l` 900 · `xl` 1280 · `2xl` 1600 · `3xl` 1920 · `4xl` 2560 · `5xl` 3840) / `setDisplay` (mobile-first; base `{xs: ["nav", "drawer", "bottom", "fab"], m: ["nav", "drawer", "fab"], xl: ["nav", "fab"]}`) |

🔴 **`sink`, `position`, `pos`, `when`, `class` y `style` pueden ser funciones, con UNA sola firma**:
`({breakpoint, touch, store, route, atLeast, sink})` — `sink` es el que está pintando el ítem; **sin `this`
bindeado**; `pos` recibe además los ítems de su tramo. Ejemplo de la base:
`sink: ({atLeast}) => (atLeast("xl") ? "nav" : "drawer")` (arriba en escritorio, al drawer en lo chico).

- Cada sink (`ItdNav`, `ItdSide`, `ItdDrawer`) hace **`provide("sink")`**: un componente a cualquier profundidad dentro
  del ítem sabe dónde está con `inject: {sink: {default: "nav"}}`.
- El store da `breakpoint`, `touch` y los getters `app/atLeast(nombre)` y `app/sinks` como **utilidad general**, y
  **no guarda ancho en px**, a propósito: quien lo necesite lo mide él.
- El menú (`ItdMenu`) es un receptor puro con una sola presentación: otra es un componente propio en el ítem `menu`.
- 🔴 Los textos propios de estos componentes se declaran con `t()` en **`created`**: un `t()` dentro del render declara
  una Query por render y smart-fetch lo corta con error.

Reglas que blinda el contrato: el store es reactivo (una mutación o un cambio de ancho repinta sin recargar); un `when`
que revienta no tumba la barra (el ítem se omite y se loguea en `onDev`); los slots `preMenu/postMenu` (alrededor de
`first`) y `preRight/postRight` (alrededor de `last`) siguen.

🔴 **La barra de abajo (`bottom`): core da la ESTRUCTURA, la forma es pintura del proyecto.** Core decide qué va
(las funciones del perfil marcadas `inBottom`, más los ítems que un site o plugin inyecta con `sink: "bottom"`) y
cuándo se monta (`when`; un sink vacío no se monta). La forma la fija el tema con el campo `bottomBar` de `ThemeNui`:
`flat` (omisión: pegada al borde, a todo el ancho) o `floating` (píldora con márgenes). El tamaño y la sombra los elige
`designer` para cada proyecto, y el site los pisa. Es acceso rápido: lo que el usuario toca seguido (cartas, favoritos)
va abajo, no arriba.

🔴 **El oscuro lo decide el tema, y nada más**: existe solo si el `ThemeNui` del site declara `hasDark: true`. Ahí el site
sigue al sistema y la barra muestra el selector. Sin tema, o sin `hasDark`, el site es siempre claro y no hay selector. Un
site sin `NUITheme` puede ofrecer la versión oscura del tema de Naive UI con la clave de Config `NUIDefaultDark: true`.
Las claves de site `darkMode` y `kind` ya no existen. El oscuro se diseña y se mide solo donde existe.

La pieza que pinta cada botón de esa barra es `ItdBottomTab`. `show`: `"both"` (omisión), `"icon"` (el nombre queda en
`aria-label`; sin ícono muestra el nombre) o `"text"`. `busy`: un spinner en lugar del ícono mientras se hace lo que el
toque pidió; lo prende el padre, que tiene que dejar pintar un cuadro antes de partir el trabajo pesado. `count`: una
insignia con el número (sobre 99, «99+»; con 0 no pinta nada), que también va en el `aria-label`. `mark`: `"pill"`
(omisión, la activa va en una píldora del color primario) o `"ink"` (sin relleno, el primario como color del texto), para
una pantalla cuya acción principal ya es un relleno primario.

**El botón atrás cierra lo que está abierto.** `ItdDrawer` e `ItdModal` ya lo hacen: se cierran y la página se queda. Un
overlay propio lo logra con el mixin `overlayBack({isOpen: vm => …, close: vm => …})` de `nui/composables/overlayBack.js`.
Si escribes en el router mientras puede haber un overlay abierto, pasa la escritura por `afterOverlayHistory(() => …)`, del
mismo archivo: corre después de los pasos de historia que el overlay debe, y su rechazo lo manejas tú.

**Sin «¿Olvidaste tu contraseña?»**: un site que no envía correo extiende `ItdAuth` y devuelve `null` en `renderRecovery()`.
Dentro de una modal, `ItdAuth` va con `titled={false}`: sin título y sin centrarse en vertical.

El ejemplo completo, la tabla del store, las celdas, la base del drawer y las opciones con descripción:
[references/nav-store.md](references/nav-store.md).

## Red flags — si te ves haciendo esto, PARA

- `import {X} from "naive-ui"` en un site → no resuelve, y no es la vía.
- `import NCard from "itdfw/NUI/NCard.js"` → resuelve, pero mata el lazy y se salta el loader.
  🔴 Los que Naive reconoce por una marca (`RadioButton`, `Tab`, `TabPane`, `GridItem`, `FormItemGridItem`,
  `CarouselItem`) también se declaran en `$NUI` y **no** se importan: el loader los registra sin envoltorio async
  (lista `NO_ASYNC_WRAPPER`; cómo se suma otro: [references/loader-and-builder.md](references/loader-and-builder.md)).
- Escribir un archivo en la carpeta generada `NUI/` del front → basura, el builder la borra.
- Un `#hex` que duplica un token del tema → usa el token. Si el tema no lo tiene, defínelo como variable propia.
- Renunciar a un diseño porque NUI no trae la pieza → constrúyela.
- Usar `<n-algo>` sin haberlo puesto en `$NUI` → compila, no rinde, no avisa.
- Nombrar el componente sin prefijo `Itd`.

## Skills hermanos

| Skill | Para qué |
|---|---|
| **`itdfw-front-develop`** | escribir el componente: GI, render pipeline, `resolveTag`, prefijo `Itd`, patrón `localX`, cascada core→front |
| **`itdfw-front-app`** | dónde vive el archivo en el site y cómo lo resuelve la cascada (🔴 la ubicación ES la declaración) |
| **`itdfw-front-creation`** | crear un front-library nuevo (ahí sí se toca `NUIBuilder` y el loader) |
| **`itdfw-fwplugin`** | empaquetar un plugin con su carpeta `vue/` o `nui/` (suites); NUI mismo es el ejemplo |

---

## 🔴 Antes de dar por terminado → `itdfw-completeness`
