---
name: itdfw-api-system
description: Use when adding a backend endpoint to ITDFW, choosing between APP/, schema.options.<verb> and schema.options.API, debugging endpoint resolution (UNKNOWN FUNCTION, 404, 401/403), wiring permissions for a route, understanding `this === Model` binding inside schema endpoints, AAA authentication flow (x-itd-access, JWT, session, anonymous), or working with `pool.API`, execEndpoint and the URL pattern `/APP/<func>.<ext>`.
---

# ITDFW API System

## Referencias

| Referencia | Léela cuando |
|---|---|
| [levels-detail.md](references/levels-detail.md) | escribes una punta de cualquier nivel, o la clave registrada no es la que esperabas (`init`, `share`, tabla URL → handler) |
| [call-levels.md](references/call-levels.md) | eliges entre función, verbo o verbo+extensión, o los permisos no discriminan por verbo |
| [aaa-access.md](references/aaa-access.md) | dudas de quién puede llamar una punta, level, `getRef`/`getFile`/`getLogo`, `isAnonymous`, 401/403 inesperados |
| [error-flow.md](references/error-flow.md) | lanzas o interpretas errores, el formato de `ValidationError`, o una respuesta llega envuelta en `{execute, response}` |
| [cache-policy.md](references/cache-policy.md) | declaras o depuras `Cache-Control` |
| [live-channel.md](references/live-channel.md) | avisas en vivo a una persona o al site desde un plugin (`pool.live`), o depuras por qué un aviso no llegó |
| [csrf-and-files.md](references/csrf-and-files.md) | un webhook choca con el CSRF, o una subida responde 403 |
| [front-routes.md](references/front-routes.md) | un curl recibe HTML en vez de JSON, o declaras rutas del front desde el back |
| [model-administration.md](references/model-administration.md) | haces administrable un modelo: filtros, POST vs PUT, "guardé y no pasó nada", espejos GET, modelo sin Mongoose, checklist |
| [model-auth-register.md](references/model-auth-register.md) | un modelo se loguea o se registra públicamente |
| [history-and-findings.md](references/history-and-findings.md) | nombras un archivo nuevo de nivel 1 (scope real, `APP/icons.js`; el prefijo `AAA/` es vestigial) o revisas deuda |

🔴 **Quién puede usar qué lo decide el AAA**: funciones asignadas a perfiles; un modelo autenticable clonado de User
nace con su perfil base, que se llama como el modelo (`itdfw-models` → `references/authenticatable.md`); para
administrar usuarios, el level (solo a los de level más alto que el propio). Una punta que decide en su código qué rol puede
usarla es hallazgo. Filtrar lo que el que llama puede ver o mover (lo suyo) es scope de negocio, y ese sí va en la punta.
🔴 **Acceso no es capacidad**: para habilitar una acción se hace su propia punta, nunca se abre el recurso entero
([aaa-access.md](references/aaa-access.md)).

## 🔴 Lo que puede correr en el cliente, corre en el cliente

Antes de diseñar trabajo en el back: **(1) ¿lo puede ejecutar el cliente?** Entonces va ahí; el back compone y entrega el
objeto (un XLS, un PDF, una foto que se achica antes de subir). **(2) ¿Lo que se entrega lleva algo que debe ocultarse**
(secretos, llaves, lógica de negocio)? Eso se queda en el back. Lo que el cliente decide **no protege nada**: esconder en
pantalla no es ocultar, y lo que llega del cliente se verifica barato (tipo, tamaño, firma, permiso), sin rehacerlo. Red
flag: una cola, un spool o un semáforo en el back para trabajo de un usuario → vuelve a la pregunta 1.

## 🔴 Índice por SÍNTOMA — entra por acá si vienes de un problema, no de una definición

| Síntoma | Sección |
|---|---|
| "mi pantalla no aparece en el menú" / "la ruta del `router.js` del site queda oculta" | §Una RUTA no es una PUNTA |
| "¿pongo `inNav` para que salga en el menú?" | §Una RUTA no es una PUNTA → flags |
| "la sección anidada del formulario sale vacía" / "guardar borró lo que había" | `references/model-administration.md` §setRoute (el `id` sale de `route.params`) |
| "el formulario manda POST cuando debería mandar PUT" | `references/model-administration.md` §setRoute (`meta.method` → `formBundle`) |
| "guardé y no pasó nada, sin error" | `references/model-administration.md` §Filtro de emisión → campos omitidos en silencio · y el límite del cuerpo (`bodyParser`, skill `itdfw-deploy-config`) |
| "filtré `tableData` y me devuelve todo" | `references/model-administration.md` §Las puntas del contrato (`filter[campo]=valor`) |
| "mi error de validación llega como 500" | §Flujo de errores (`HTTPError` es global; se tira desde `pre save`) |
| "en las pruebas responde 200 o 401 al azar" / "`getConfig` da 401 en el arnés" | §AAA → JWT es headless, el front espera sesión |
| "¿le muestro el 403 al usuario?" | §AAA → 401/403 son flujo, no fallas |
| "UNKNOWN FUNCTION" / 404 en una punta que existe | §Executor (falta la ext) · §Forma de la llamada |
| "¿esta punta va en `APP/`, en `options.<VERB>` o en `options.API`?" | §Decision Tree |
| "un webhook de un tercero no pasa" | §CSRF (`skipCSRF`) · §AAA (`Authorization` ajeno) |

## Overview

ITDFW expone HTTP en cuatro niveles que terminan en un solo registro, `pool.API`, que consume `execEndpoint`. La URL es
`/APP/<func>.<ext>` y `<func>` es la clave registrada.

| De dónde viene la punta | Clave que queda en `pool.API` |
|---|---|
| archivo de `APP/` | 🔴 **el nombre del archivo entra como prefijo**: `setVersion` en `APP/AAA.js` es `AAA/setVersion`; `pay` en `APP/payment/webpay.js` es `payment/webpay/pay` |
| un archivo llamado **`APP.js`** | sin prefijo: `/APP/<punta>`. Es el único escape de un archivo |
| `__name` en el objeto exportado | reemplaza la clave del export, **no** el prefijo: `__name: "x/y"` en `APP/bank.js` es `bank/x/y` |
| ⚠️ key `API` de un FWPlugin | tal cual, sin prefijo: el plugin escribe el path completo (`"openid/token"`); con la clave pelada da 404 |

🔴 **Idioma del código: inglés** camelCase en puntas, funciones, parámetros, campos y comentarios (`getActiveOffers`). Lo
que ve el usuario va en español, por traducción.

## 🔴 Premisa: puntas dinámicas con ORIGEN en el back

El front es **receptor puro**: **qué pide** (`contextType`: Create/Update/Register/Profile/View) y **cómo** (`method`: POST/PUT)
viajan del back en la ruta (`setRoute` → `route.props`). 🔴 Un componente que mapea o deriva el verbo o el tipo
(`methodMap = {Create: "post", …}`) usurpa esa decisión: se borra y se lee `route.props.method`.
**Único contrato inverso**: el front puede pedir SWR sobre una mutación por una **punta GET espejo** del back
(`req.changeMethod`), con **todo por QS, nunca body**. Detalle: [front-routes.md](references/front-routes.md).

## Decision Tree: which level?

| Necesitas | Nivel |
|---|---|
| reporte, integración, dashboard o RPC que cruza modelos; herramienta de desarrollo | **1 · `APP/`** |
| CRUD, listado o filtro de UN modelo, con los permisos del modelo | **2 · `schema.options.<VERB>`** |
| acción SOBRE un modelo que NO debe heredar sus permisos (lo propio del usuario, por documento, form público) | **3 · `schema.options.API`** |
| operación propia de un TYPE (fuerza, decodificar, formato) | **4 · `options.API` del type** |
| la entrega un plugin | key `API` del FWPlugin (skill REQUERIDA `itdfw-fwplugin`) |

**Litmus 2 vs 3**: "hay que tener permiso sobre el modelo" → 2. "Edita LO SUYO, o no está autenticado" → 3. Ejemplo del 3:
`AAA/myProfile` de `User.js`, con `isAnonymous: "auth"`: cada uno edita su perfil sin permisos sobre `User`.

## Los cuatro niveles

| Nivel | Se declara en | `this` | Permisos | Ejemplo |
|---|---|---|---|---|
| **1** | archivo de `APP/` (cascada core, DEFAULT, site); las claves del export son las puntas | — | los de cada punta | `APP/AAA.js` → `GET /APP/AAA/setVersion.json` |
| **2** | `schema.options.<VERB>` | el Model | 🔴 los del modelo (`Model.canSee`, la misma puerta del CRUD) | plugin `FrontEnd`: `tableForm`, `tableData`… en `/APP/AAA/<Modelo>.<ext>` |
| **3** | `schema.options.API`, con la clave literal (`"AAA/myProfile"`) | el Model | los propios: `isAnonymous`, `auth`, `defaultMethods` | `User`: `AAA/myProfile`, `AAA/recovery` |
| **4** | `mongooseTypes/<Type>.js` → `options.API` | — | los propios | `Password.checkStrength` → `/APP/checkStrength.json`, una vez y sin prefijo |

- **3 en vez de 1**: la lógica es del modelo (necesita `this`, virtuals, statics), pero quien llama no pasa por sus permisos.
- **4**: lo intrínseco al type (validar fuerza, decodificar, formatear).
- `schema.checkAndLoadEndpoint({GET: {…}})` solo pone la extensión que falta: un plugin o schema posterior puede pisarla.

Código de cada nivel y cómo arma el loader la clave: [levels-detail.md](references/levels-detail.md).

## 🔴 Una RUTA no es una PUNTA; las rutas del front se declaran en el BACK

- Lo que no tiene `/APP/` y extensión es una ruta del router del front: se sirve `index.html` con **200** y un `Log.warn("404 …")`
  normal. Se prueba en el browser (Playwright), no por curl/MCP.
- El menú se arma desde el back (perfil → `userData.functions[]`, cada una con su `route`). **El `router.js` del site sirve solo para
  rutas que no salen en él.** La ruta se declara en **`schema.options.route`** (de un modelo: deep merge, `children` por `path`) o
  completa en la punta libre.
- Estar en el perfil ya la pone en el menú. `hidden: true`: no sale. `inNav: true`: además, link en la barra superior.
  `inBottom: true`: además, en la barra inferior del celular (bajo 600 px; llega también sin sesión). `noProfile: true`: no asignable.

Ejemplos: [front-routes.md](references/front-routes.md).

## Executor: `execEndpoint`

`execEndpoint` (`AAA.js`). Cascade resolution by `func`, `method`, `ext`:

```
API[func] is function       → call it
API[func][method] is fn     → call it (e.g. ANY-style)
API[func][method][ext] fn   → call it (typical: .json, .csv, .pdf)
fallback chain              → API[func][method].any
                            → API[func].any
                            → API[func][method].UNKNOWN
                            → API[func].UNKNOWN
                            → 404 { err: "UNKNOWN FUNCTION" }  (missing ext: add `any` or it)
```

## Flujo de errores — el gate es `HTTPError`

🔴 **El único error aceptado en el flujo es `HTTPError`** (`new HTTPError(msg, status, extras)`): es **global** (no se importa), sus
`extras` viajan al cliente y se tira también desde `pre("validate")`/`pre("save")`. Un `throw new Error` pelado llega como **500**. Una
**punta** hace `res.json(new HTTPError(...))` o `throw`; un **helper**, `throw`; un **middleware** (como `auth`),
`next(new HTTPError(...))`: en Express 4 el throw de un middleware async deja el pedido colgado. **4XX es respuesta y no se loguea;
5XX deja un `Log.error("UNCONTROLLED", …)`.** Detalle: [error-flow.md](references/error-flow.md).

## Forma de la llamada, verbo, extensión y status

- `API[func]` es una función = **composición** (decide TU código); `[method]` o `[method][ext]` = **estructura** (decide el FW).
- 🔴🔒 **El AAA gatea por verbo solo en estructura.** En composición, con permiso `GET` se llega a lógica de mutación:
  **escalada de privilegio**. La función DEBE volver a mirar `req.method`/`req.requestedMethod` antes de mutar; si cruza
  verbos con efectos distintos, usa estructura.
- 🔴 **La extensión es SIEMPRE obligatoria** en la llamada. Anti-patrón: `/APP/register/form`.
- **Declaración = existencia.** Lo que el modelo niega (`noCreate`/`noUpdate`/`noCRUD`, Upload sin `transform`) no se
  registra: 404. `setRoute` es solo presentación (su 404 es del front, sin tráfico). Los checkers (`checkCreate`…) viven siempre.

| Status | Significa | Lo decide |
|---|---|---|
| **401** | la punta existe pero no estás autenticado | AAA |
| **403** | estás autenticado pero sin permiso | AAA/perfiles |
| **404** | la punta no está registrada (`endpoint not found`), o está y no tiene ese verbo o extensión (`UNKNOWN FUNCTION`) | `auth` · el executor |

Una punta viva **nunca** responde 404 sobre sí misma; sí de **recurso** (un documento que no está). Un handler declarado en un
plugin opera SIEMPRE con `this`, nunca por clausura sobre `schema`. Detalle: [call-levels.md](references/call-levels.md).

## AAA: authentication & permissions

Orden de `hasAccess(req)`: (1) `x-itd-access` (firma entre workers, **salta perfiles**, no es vía de cliente); (2) JWT (`req.auth`);
(3) sesión; (4) anónimo. Antes, el middleware `auth`: 404 si la punta no existe; sin permiso, **403 si `req.isAuth`, 401 si no**.
Un perfil concede una función cuando `path === func` y el verbo está en el `defaultMethods` **guardado en el perfil** (una copia
hecha al asignar); las anónimas leen el de la punta. **Level** 0–10000, menor = más poder.

- **`req.hasAccess(func, verb)`** pregunta si el que llama puede, **sin despachar nada**. `func` es obligatorio.
- Identidad: `req.isAuth`, `req.sessAuth` (cookie) y `req.browserAuth` (cookie y mismo origen: con él decide su respaldo una punta
  que paga un servicio externo).
- El `Authorization` ajeno sigue su camino: una punta anónima **puede** recibir un webhook firmado de un tercero.
- 🔴 **JWT es headless; el front espera SESIÓN.** Un arnés por JWT produce falsos defectos ("200 o 401 al azar"): lo que ve el
  usuario se prueba con sesión (Playwright con login).
- 🔴 **401 y 403 son FLUJO**: el 403 queda en consola y no se le muestra a la persona; el 401 dispara el login.

### 🔴🔒 Los 3 estados de acceso — el descenso se JUSTIFICA, el default no

| Estado | `isAnonymous` | Qué significa | Cuándo |
|---|---|---|---|
| **Perfilada** | falsy (default) | asignada en el perfil del que llama | siempre, salvo demostración en contra |
| **Anónima autenticada** | `"auth"` | sin asignación, **pero con un usuario autenticado** | la regla de todo lo que se abre |
| **Anónima sin autenticar** | `true` / `fn` | abierta a internet | solo si el ORIGEN no puede tener usuario: login, registro, webhook, `.well-known` |

- Una anónima sin autenticar **no acepta un identificador arbitrario**. Cruza siempre permiso × verbos: `true` con todos los
  verbos es CRUD abierto a internet.
- 🔴🔴 `isAnonymous: true` **es** la autorización: no se gobierna por perfil y **cualquier autenticado entra**. Abierta en un
  escenario y perfilada en el resto = **dos puntas**. La forma función se evalúa por pedido, pero **no abre una ESCRITURA**.
- 🔴 **`getRef` está cerrado por construcción**: una referencia directa a un modelo exige su token de origen (403 sin él); las
  custom (pool y `Model.x`) son responsabilidad de quien las escribe. Solo es hallazgo una directa que responda sin token.

Paso a paso: [aaa-access.md](references/aaa-access.md).

## Autenticación y registro de un modelo nuevo

🔴 **No se implementa NADA de auth.** Un modelo **autenticable** es **clon de User** (`User.safeClone(...)`) y hereda `authForm`,
`checkLogin` y `recovery`; el front lo activa con el store `auth` (`modelAuth`, `modelOption`) y una ruta propia lleva
`meta: {redirect: true}`. **Registro público**: `registrable: true` en sus options, `hidden: ["register"]` en lo que el registrante no
toca, y la ruta `{path: "/Register", component: "Register", props: {authModel: "X"}}` **SIN `meta.model`**.
Detalle: [model-auth-register.md](references/model-auth-register.md).

## URL → handler

La extensión de la URL es **literalmente el nombre de la función registrada** bajo el verbo: el handler `tableFields` se llama
`/APP/AAA/User.tableFields` y `json`, `/APP/AAA/User.json`. 🔴 No se concatenan: `User.tableFields.json` da 404. Tabla de
ejemplos: [levels-detail.md](references/levels-detail.md).

## 🔴 Avisos en vivo: `pool.live`, nunca un SSE propio

Para avisarle algo al navegador de una persona, el plugin llama `req.live.toUser(model, id, topic, data)` (o `toSite` para
todo el site, solo pistas sin contenido). Viaja por el único canal que el core abre por sesión; el componente lo escucha con
`globalEmitter.on("live:<topic>")`. Es una pista, no una entrega: sin historia ni reenvío, y nunca lanza. No se abre otro
`EventSource` por pantalla ni se publica a mano en `pool.hub`. Detalle: [live-channel.md](references/live-channel.md).

## CSRF: cómo se salta y cuándo se justifica (`skipCSRF`)

`skipCSRF` NO es una option de la punta: es un **arreglo global de predicados** sobre el `req`. Pasan sin token, de fábrica, los
`GET` (menos `getCSRF`) y lo autenticado por JWT. Una punta para un tercero que no puede mandar el token (webhook) empuja el suyo,
lo más acotado posible, nunca por verbo ni por prefijo ancho: `skipCSRF.push(req => !!req.headers["x-…-secret-token"])`.
🔴 Nunca para un form de browser, aunque sea anónimo. Detalle: [csrf-and-files.md](references/csrf-and-files.md).

## 🔴 Si la punta ESCRIBE: `save()` o te haces cargo

`updateOne`/`updateMany`, `findOneAndUpdate`, `bulkWrite` e `insertMany` **se saltan todos los plugins del FW** (bitácora, `__history`, multitenant, validación) y no
avisan. Se puede, pero entonces es tu responsabilidad: **`itdfw-models` §4c**.

## Anti-patterns

| Anti-patrón | Arreglo |
|---|---|
| un `switch (req.query.type)` gigante dentro de `.json` | extensiones separadas (`tableForm`, `formSpecs`, `formCreate`) |
| `APP/` en la clave | el router ya monta `/APP/`: clave pelada |
| lógica por usuario en `options.<VERB>` que se salta los permisos adentro, o importar el modelo a mano en `APP/` | `options.API`: trae `this === Model` y su propio `isAnonymous` |
| olvidar `defaultMethods` | la punta no se puede asignar a un perfil y falla la validación del verbo |
| mutar `pool.API` después de `Schema.process()` | registrar en `Schema.on("model")` o antes |

## Quick endpoint shape

```js
{
  GET(req, res) {},                  // simple: any extension
  POST: {                             // by-extension
    json(req, res) {},
    upload(req, res) {},
    any(req, res) {}                  // fallback for missing ext
  },
  PUT: { UNKNOWN(req, res) {} },     // fallback when only some ext supported
  defaultMethods: ["GET", "POST"],   // declared verbs
  isAnonymous: false,                 // or true | "auth" | (req)=>bool
  hidden: true,                       // hide from profile UI
  noProfile: true,                    // not assignable in profiles
  name: "...", description: "...",    // UI metadata
  aiDescription: "...",               // 🔴 required: what it does and when to use it, for an LLM; English
  hasFiles: ["fieldName"],            // multer fileFilter gate
  cache: {maxAge: 0, swr: 604800, public: true},  // see below
  component: "MyComp", route: {...}, // optional front route
  init(db, Schema, key) {}           // once at load; key = its name in pool.API (see below)
}
```

`init` corre una vez al registrar la punta, con la misma firma en los cinco caminos (`APP/`, FWPlugin, `options.API`, type, `DBAPI`);
`key` es su clave en `pool.API`. `share` (plugin `share`, en la raíz) da las etiquetas `og:` a los bots de las redes. Detalle de
los dos: [levels-detail.md](references/levels-detail.md).

## 🔴 La política de cache se DECLARA en la punta: atributo `cache` (back ≥ 7.4.0)

Nadie escribe `Cache-Control` a mano. `cache` va en la **raíz del descriptor** (🔴 nunca bajo un verbo) o en las options de un
modelo; acepta `(req) => política` (`req.params.ext` decide por punta; `undefined` cede al default del deploy). Sin declarar,
`private, max-age=0` (se guarda y se revalida con 304); `{noStore: true}` no guarda. 🔴 `public` solo si la respuesta es igual para
cualquiera; una punta con `isAnonymous: true` sale `public` salvo que declare `private: true`. 🔴 **`Vary` no existe en el FW**: lo que cambia el contenido va en la URL
(`?locale=`). Solo GET/HEAD. `req.locale` = `x-locale` ?? config `Locale` ?? `es-CL`.
Tabla y razones: [cache-policy.md](references/cache-policy.md).

## 🔴 Archivos: la punta DEBE declarar `hasFiles` (capa de seguridad)

Sin `hasFiles`, cualquier archivo del multipart se rechaza con **403** `not allowed to upload file to <url>`. En el CRUD de un
modelo con campos `File` se deriva solo; en `options.API` y `APP/` **hay que declararlo** (`true` o la lista de paths), aunque la
punta escriba en un modelo con `File`. El archivo viaja como multipart (el `fieldname` es el path del campo, el resto en
`__data`); un `Blob` dentro del JSON revienta. Detalle: [csrf-and-files.md](references/csrf-and-files.md).

## Administración de Modelos → [model-administration.md](references/model-administration.md)

El contrato back↔front para administrar un modelo: View (cerrado), Form (`{type, model, method}`) e `ItdRowDetail`. Léelo al tocar
las puntas que pide cada componente, filtrar `tableData` (🔴 `filter[campo]=valor`; un `?campo=` pelado se ignora y responde TODO),
POST vs PUT, los espejos GET, `send`/`hidden`, un modelo sin Mongoose o el checklist de un modelo administrable.

## 🔴 Antes de dar por terminado → `itdfw-completeness`

Nada está "listo" sin pasar por esa skill.
