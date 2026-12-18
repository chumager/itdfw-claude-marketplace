---
name: itdfw-core-init
description: Use when working with the ITDFW bootstrap system, pack proxy, init.js cascade, module loading (global, vueGlobal, plugin, mixin, component), addLoader, or debugging initialization order issues. Also use when adding new modules to the pack or modifying init blocks.
---

# ITDFW Core Init & Pack System

## Referencias

| Referencia | Qué trae | Léela cuando |
|---|---|---|
| [assign-flags.md](references/assign-flags.md) | Tipos de ítem de bloque, flags de registro (`global`, etc.), flujo de ejecución y `addLoader` | Necesitas todas las flags de registro o el flujo de ejecución |
| [pack-proxy.md](references/pack-proxy.md) | Estructura del pack en bloques y sus cuatro operaciones por nombre; un nombre se declara una sola vez | Navegar o manipular el pack, o dudas de estructura |
| [writing-loaders.md](references/writing-loaders.md) | Cómo escribir loaders (`addLoader`): firma, inyección, `pos`/`hoist`, 5 ejemplos built-in (`$lodash`, `$emitter`, `$BVP`, `$validateSelf`, `$vModel`) y reglas | Escribes un loader: patrones, inyección, hoist, pos |

## Overview

The bootstrap loads the Vue app through a **Pack** — a Proxy array of blocks. Sequential between blocks, parallel within. Each layer (core → plugins → front → site) pushes blocks via `init.js`.

## Architecture

```
index.js (run)
  ├→ import Vue 2/3
  ├→ store + router factories
  ├→ customImportArray("init.js") — cascade discovers all inits
  ├→ applyPack(vars) — processes all blocks
  └→ loadFormFactories() — GI, GF, GFMin globals
```

The order matters: the generic forms load after `applyPack`, when their loaders are already registered. The root component
is a thin wrapper that brings `App` in with `localImport`, so `App` also goes through the loaders.

Before all of it: the `index.html` that wins the cascade (site → DEFAULT → front → core; today the core's) loads
`/src/main.js` from its own level, so whoever ships an `index.html` ships its `src/main.js` next to it. While the
bootstrap runs, the core's `index.html` paints a pure-CSS splash (`#app:empty`, `#app` with nothing inside, not even
whitespace). The build logs the winner: `[itdfw] index: <root>`. Detail: `itdfw-front-app` → `references/vite-setup.md`.

## Init.js Pattern

Each init exports `async function(pack)`. Use `pack.push([...])` to add blocks:

```js
export default async function(pack) {
  pack.push([
    { name: "myModule", global: true, func: () => import("my-module") },
    function setup() { this.base.mixin(someMixin); }  // this = vars
  ]);
}
```

Later inits modify earlier blocks by name: `pack.search(name)` (the block), `pack.before/after(name, [items])` (a new
block), `pack.replace(name, obj)`, `pack.delete(name)`. 🔴 A name is declared once: `applyPack` throws on a repeat.
Detail: [pack-proxy.md](references/pack-proxy.md).

## Quick Reference

| Need to... | Do this |
|------------|---------|
| Add global module | `{name, global: true, func}` |
| Add Vue prototype method | `{name, inner: true, func}` |
| Register component | `{name, component: true, func}` |
| Install plugin | `{name, plugin: true, func, options}` |
| Add mixin | `{name, mixin: true, func}` |
| Run post-processing | Add `post: (result, raw) => {}` |
| Pass options to func | Add `options: {}` or `options: async function() {}` (this=vars) |
| Tree-shake import | Wrapper in `lib/` with named imports, not `import("whole-lib")` |
| Deferred component processing | `addLoader("$option", async (comp, value) => {...})` |

## Loaders — The Holy Grail

Loaders are async functions that modify components DURING localImport, BEFORE Vue sees them. They enable deferred processing that plugins (Vue.use) can't do — plugins run at boot, loaders run at component load time.

```js
addLoader("$myOption", async (comp, value) => { ... }, pos, hoist);
```

Built-in: `$lodash` (methods+global, pos:-1), `$emitter` (mitt pubsub, pos:0), `$BVP` (BV plugins, front only), `$validateSelf` (validation mixin, hoist:false), `$vModel` (v-model agnostic Vue 2/3), `$log` (computed `this.log` = Proxy condicional sobre `log.getLogger`; no-op si el activador off — `$options.$logDebug ?? this.debug ?? "debug" in $attrs`. Los `this.log.*` quedan SIEMPRE en el código; solo se apaga el activador).

Full patterns + examples: [writing-loaders.md](references/writing-loaders.md)

## 🔴 Estado inicial: promesa diferida. Evento: lo que cambia después

| Qué necesitas saber | Cómo se lee |
|---|---|
| el estado con que arrancó la app (quién es el usuario, la config del site, si es modo test) | **una promesa diferida** que el productor resuelve una vez (`Promise.withResolvers`) y que se consulta con `await`. Canon: el getter `auth/firstLogin`, que checkLogin resuelve, también cuando falla |
| una transición posterior (login, logout, cambio de perfil) | **el evento** (`auth:changed`, `auth:correct`) |

- Quien llega tarde a una promesa la recibe ya resuelta. Quien llega tarde a un evento se lo pierde en silencio. Por eso el estado inicial nunca se lee como «el primer evento».
- El arranque espera el primer checkLogin antes del `mount`, así que un componente que se suscribe en `created` ya no ve ese primer evento.
- Lo que necesita las dos cosas hace `await` de la promesa para arrancar y escucha el evento para los cambios.
- Red flag: un `created` que se suscribe a un evento «para estar puesto antes de que dispare». Eso es una carrera; usa la promesa.

## 🔴 Lo que el montaje espera: `vars.bootWaits`, nunca un `await` de red en un bloque

Los bloques corren uno tras otro: un `await` de red dentro de uno deja en fila todo lo que sigue, también el primer
checkLogin. Lo que la app necesita **antes de montar**, pero ningún bloque posterior lee, se entrega como promesa:

```js
function mySetting() {
  this.bootWaits.push(
    this.askUntilAnswered({attempt: ({signal}) => askMine(signal)}).catch(() => null).then(v => this.store.dispatch("app/setMine", v))
  );
}
```

| Pieza | Qué hace |
|---|---|
| `this.bootWaits` | promesas que el montaje espera junto al primer checkLogin. Cada una termina y degrada sola; la que rechaza se registra y no frena el montaje |
| `this.askUntilAnswered({attempt, isNoAnswer})` | corta el intento colgado (10, 20 y después 30 s) y lo repite sin tope hasta que el back **responda**. `isNoAnswer(error)` dice qué falla es «no respondió» (red, 502/503/504); cualquier otra es una respuesta y termina. Sin `isNoAnswer`, todo error termina |
| `this.forceHeaders(number)` | headers del intento `number` para un `fetch` directo: desde el segundo, si un service worker controla la página, lo obliga a pedir de nuevo en vez de juntarlo al pedido colgado. `attempt` recibe `{signal, number}` |
| el aviso de tardanza | lo pone el core a los 10 s sin montar, en español o inglés según el navegador, y lo saca al montar. No se pinta otro |

- `addValidator` se puede llamar en cualquier momento del pack: se guarda y se aplica sobre la tabla del back al llegar.
- El primer checkLogin se **pide** apenas existe `$http`, pero se **aplica** después del pack (rutas, eventos y Config).
- La primera navegación espera a que termine ese checkLogin, bien o mal (Vue 3): una ruta comodín no se abre antes de que
  existan el login y las rutas del perfil.
- No cubre lo que cuelga antes del bundle: `/env.js` y el script de entrada.

### 🔴 El orden del código no es razón para esperar; una dependencia real sí

En una red lenta, cada paso que espera al anterior es un viaje más. El core pide junto lo que no depende entre sí (Vue, el
store, el router, los plugins del store mientras llegan sus módulos), y lo mismo vale para un bloque propio.

- **Lo que la página de entrada va a necesitar se pide al arrancar, sin esperar a la vista.** El bloque resuelve la URL de
  entrada con `this.router.resolve(location.pathname + location.search)` (no navega), y si es la página que lo necesita
  despacha la acción del store que lo pide, sin `await`. La vista pinta del store y no pide nada. La primera navegación usa
  esa lectura si cae en lo mismo; si no, pide como siempre. La adivinanza va en `try/catch`: si falla, la navegación pide y
  el arranque sigue. Puede errar (una ruta que el perfil aún no agregó): el costo es un pedido de más.
- `loadStorePlugins(modules)` acepta la promesa de los módulos: los archivos de los plugins se piden mientras llegan.

## Common Mistakes

| WRONG | RIGHT | Why |
|-------|-------|-----|
| Redeclare a name to override it | `pack.replace(name, obj)`, or a block after it that rewrites `this.name` | a repeated name throws at `applyPack` |
| Modify pack after applyPack | Modify in init.js | the pack is only handed to init.js |
| `import` with loaders needed | `localImport` | Direct import bypasses $BVP etc |
| Assume vars.X in same block | Use `post` or later block | Parallel — no order within block |
| `await` a request inside a block | push its promise to `this.bootWaits` | it queues every later block and the first checkLogin |

---

## 🔴 Antes de dar por terminado → `itdfw-completeness`

No declares "listo"/"funciona" sin pasar por la **puerta de salida** del FW: tests **green + red**, **memleak**
si tocaste algo con retención (EE/hooks/globals/cache → `WeakRef`+gc+canario), completitud (*¿qué más toqué que
no probé?*), logs con niveles (front `$log`/`$logDebug`, back `Log.XXX`+`logLevel`), y validación **externa** (el
"Done" no se da sobre tu propio testing). Es un **servicio**, no un browser → cero memleaks. Skill **`itdfw-completeness`**.
