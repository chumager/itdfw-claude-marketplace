# Los niveles de una punta: código, clave registrada y ejemplos

> Movido sin cambios desde `SKILL.md` (reordenamiento por tamaño). El contrato corto vive en `SKILL.md`; aquí está el detalle y los casos.

Canonical example: `mongooseTypes/Password.js`:

```js
export default {
  Password: {
    cast(val) { /* ... */ },
    options: {
      component: "Password",
      keepOnEmpty: true,
      forceAttrs: ["minUpper", "minLower", "minNumber", "minSymbols", "minStrength"],
      API: {
        checkStrength: {
          validate: true,
          isAnonymous: true,
          hidden: true,
          defaultMethods: ["POST"], // the password goes in the body: in a GET it would be in the URL, and so in the access logs
          POST(req, res) {
            const {password} = req.body ?? {};
            if (!password) throw new HTTPError("password required", 400);
            const result = zxcvbn(password);
            res.json({score: result.score, feedback: result.feedback});
          }
        }
      }
    }
  }
};
```

URL: `/APP/checkStrength.json` (or whatever path key declared). Independent of any schema — the endpoint exists once for the type, accessible globally. Cualquier form que use type Password puede llamar `checkStrength` desde el front sin que el modelo padre lo redeclare.

🔴 Una clave, un token o cualquier dato secreto viaja en el cuerpo de un POST, nunca en el query de un GET: la URL queda en los logs de acceso.

Use cases:
- **Validation utilities** intrinsic to the type (Password strength, Email DNS check, URL reachability).
- **Decoding/encoding** services (cipher-decipher of refs, Base64 of File metadata).
- **Type-specific format helpers** (Currency conversion endpoint, Date parsing).

When to choose this over `options.API` of a model: the logic doesn't need a specific Model — it's about the TYPE itself. If 5 schemas use type Password, all 5 need the same `checkStrength` → declare once at type level.

## Cómo arma el loader la clave

ITDFW exposes HTTP via four implementation levels that all collapse into a single `pool.API` registry consumed by `execEndpoint`. URL shape is `/APP/<func>.<ext>` where `<func>` is the registered key in `pool.API`.

**Crítico — cómo se construye `<func>` para archivos de `APP/`**: el loader `api.loadAPI` (`addToTreeGeneric` en el loader de APIs del core) hace `path.join(filename_sin_ext, exportedKey)`. **El filename del archivo entra como prefijo automático del path**. Un export `setVersion` en `APP/AAA.js` queda registrado como `pool.API["AAA/setVersion"]` y se accede en `/APP/AAA/setVersion.<ext>`. Si estuviera en `APP/payment/webpay.js` quedaría en `/APP/payment/webpay/<key>.<ext>`. **El filename ES literalmente el scope**, no es solo agrupación lógica — viaja al path.
🔴 **Dos escapes para acortar** (`addToTreeGeneric`): (a) a nivel de
ARCHIVO, un archivo llamado **`APP.js`** no pone prefijo: sus exports quedan en `/APP/<punta>` en vez de
`/APP/APP/<punta>`; (b) a nivel de PUNTA, la propiedad **`__name`** en el objeto exportado **reemplaza la KEY
del export, no el prefijo del archivo**: el loader hace `path.join(name, funcName)` con `funcName = __name || key`,
así que `__name: "x/y"` en `APP/bank.js` queda en `/APP/bank/x/y`. El único escape del prefijo es llamar al archivo
`APP.js` (`__name` no fija el path literal).
⚠️ Esto es SOLO para archivos cargados por `loadAPI` (la carpeta
`APP/` de un site/deploy). **La key `API` de un FWPlugin NO lleva prefijo**: `Object.assign(pool.API, value)`
copia las claves tal cual, así que el plugin escribe el path completo (`"openid/token"`, como
`"notifications/vapidKey"`); con la clave pelada da 404 (plugin `openid`).

🔴 **Idioma del código: inglés.** Nombres de puntas, funciones, parámetros, campos y comentarios en inglés camelCase
(`getActiveOffers`, no `obtenerOfertasActivas`). Solo los mensajes que ve el usuario van en español, por traducción.

Choice of level is driven by **two axes**: ownership of permissions and structural relation to data (Model, Type, file group, or none). Encapsulación baja hasta el dato mismo: `mongooseTypes` declaran APIs que cualquier schema usando ese tipo hereda gratis.

## Level 1 — APP/ file (free endpoints)

Files in the `APP/` folder of the cascade (core `SITE/`, DEFAULT, site) export an object whose keys become endpoint names. **El filename del archivo se concatena como prefijo del path** (ver Overview).

```js
// APP/AAA.js — el filename "AAA" entra al path
const setVersion = {
  GET: { any(req, res) { /* ... */ } },
  defaultMethods: ["GET"],
  hidden: true,
  name: "Versión del cliente"
};
export default { setVersion, logout, getCSRF, /* ... */ };
```

Resultado:
- `logout` → `pool.API["AAA/logout"]` → `GET /APP/AAA/logout.json`
- `setVersion` → `pool.API["AAA/setVersion"]` → `GET /APP/AAA/setVersion.json`

Si el archivo fuera `APP/payment/webpay.js` con export `pay`, el path sería `/APP/payment/webpay/pay.<ext>`. El loader hace `path.join(name, funcName)` donde `name` es la ruta del archivo sin `.js`.

Loaded by `api.loadAPI([localAPI, defaultAPI, siteAPI])` cascade in `AAA.start()` (`AAA.js`, `const APIfolders`).

Use cases: cross-model RPC, dev tooling (`Slow`, `logLevel`), session lifecycle (`logout`), version negotiation (`setVersion`), the CSRF token (`getCSRF`).

## Level 2 — `schema.options.<VERB>` (Model-bound CRUD)

Verbs `GET|POST|PUT|DELETE` declared on the schema's options. AAA's `Schema.on("model")` binds every handler with `value.bind(Model)` so `this === Model` (`AAA.js`, `Schema.on("model")`). Permissions are gated by `Model.canSee(req)` via the AAA model route — same gate as the auto-CRUD.

Canonical example: the `FrontEnd` mongoose plugin registers all the model-aware endpoints (`tableForm`, `formFilter`, `tableData`, `formSpecs`, `formCreate`, `formUpdate`, etc.) via `schema.checkAndLoadEndpoint({GET:{...}, POST:{...}, ...})`. Helper `checkAndLoadEndpoint` only sets the extension if not already present — letting later plugins/schemas override.

URL: `/APP/AAA/<ModelName>.<ext>` (e.g. `/APP/AAA/User.json?type=update`).

## Level 3 — `schema.options.API` (Model-attached, own permissions)

Same `this === Model` binding (`AAA.js`, `Schema.on("model")`: `const localAPI = schema.get("API")`), but registered as **free endpoints** in `pool.API` under their own path key. Each endpoint declares its own `isAnonymous`, `auth`, `defaultMethods`. Path key is literal (e.g. `"AAA/myProfile"`, `"AAA/recovery"`).

```js
// User.js options.API
"AAA/myProfile": {
  PUT: { async json(req, res) { /* uses req.session.user, NOT User permissions */ } },
  isAnonymous: "auth",   // any authenticated user, regardless of User-model perms
  hidden: true,
  defaultMethods: ["PUT"]
}
```

When to choose this over an APP/ file: the logic is intrinsically about the Model (needs `this`, virtuals, statics, schema introspection) but the **caller is not gated by Model permissions**.

## Level 4 — `mongooseTypes/<Type>.js options.API` (Type-attached, inherited by all consumers)

Custom Mongoose types declared in the `mongooseTypes/` folder of the cascade can ship their own `options.API`. The endpoint is registered at type-load time and any schema using that type gets the API gratis — no need to redeclare in each model. This is the **lowest encapsulation level**: the API lives with the data definition itself.

Declarado en `mongooseTypes/<Type>.js` → `options.API` (ejemplo canónico: `Password.checkStrength`, `isAnonymous: true`, `defaultMethods: ["POST"]`). La punta se registra al cargar el type, existe **una vez** (`/APP/checkStrength.json`, sin prefijo de archivo) y todo schema que use el type la hereda gratis. Úsalo para lo intrínseco al TYPE (validar fuerza, decodificar, formatear): si 5 schemas usan el type, se declara una vez. Ejemplo completo y casos de uso: [references/levels-detail.md](levels-detail.md).

## URL → handler

**Regla del `<ext>`**: la extension en la URL es **literalmente el nombre de la función registrada** bajo el verbo. Si el handler se llama `tableFields(req,res)`, la URL es `.tableFields` (sin `.json`). Si el handler se llama `json(req,res)`, la URL es `.json`. **NO se concatenan**.

| URL | Resolution |
|-----|------------|
| `/APP/AAA/User.tableFields` | `API["AAA/User"].GET.tableFields` — handler nombrado `tableFields` |
| `/APP/AAA/User.formSpecs` | `API["AAA/User"].GET.formSpecs` — handler nombrado `formSpecs` |
| `/APP/AAA/User.json?type=update` | `API["AAA/User"].PUT.json` — handler nombrado `json` (legacy switch internal) |
| `/APP/utils/getIcon.svg?name=fa/solid/truck` | `API["utils/getIcon"].GET.svg` — Level 4: la declara el type `Icon` con esa clave; un ícono que no existe responde 204 |
| `/APP/AAA/setVersion.json` | `API["AAA/setVersion"].GET.json` — Level 1, handler ext `json` declarado via `GET: {any: handler}` (cascade fallback) |
| `/APP/AAA/myProfile.json` | `API["AAA/myProfile"].PUT.json` — Level 3 |
| `/APP/AAA/recovery.json` | `API["AAA/recovery"].GET.json` — Level 3 anonymous |
| `/APP/checkStrength.json` (POST, `{password}` en el cuerpo) | `API.checkStrength.POST.json` — Level 4 (sin prefijo de archivo) |

**Anti-patrón frecuente**: agregar `.json` a una ext que ya tiene nombre propio (ej: `User.tableFields.json` → 404). La función `tableFields` ya ES la ext, no se sufija.

## `init(db, Schema, key)` y `share`

**`init(db, Schema, key)`** corre una vez cuando la punta se registra, con la MISMA firma en los cinco caminos:
archivo `APP/`, key `API` de un FWPlugin, `options.API` de un schema (además con `this` = el Model), `options.API` de
un type, y `DBAPI` (en la BD: corre en cada compilación, y si tira, la compilación queda `FAILED` y la punta no se
publica). `key` es la clave con que quedó en `pool.API` (con el prefijo del archivo ya puesto): una fábrica de puntas
no necesita que le repitan su nombre. Puede ser `async`; un error se loguea y no detiene a las demás. Regresión:
la prueba de back `apiInitKey` (K1-K4; el del FWPlugin lo cubre el plugin `conversation`).

> **Atributo `share`** (plugin `share`, raíz del descriptor como `cache`): en una punta con `route` de front, `share: {title, description, image, url}` o una función de `req`; el middleware del plugin (que el dev enchufa en `middlewares` del `.itdfw.js`) les responde a los bots de las redes las etiquetas `og:` si el AAA anónimo deja hacer GET a esa punta.

## Dónde vive cada pieza

- The core `AAA` — `start()`, `Schema.on("model")` binding, `execEndpoint`, `hasAccess`.
- The `FrontEnd` mongoose plugin — canonical Level 2 example.
- The `User` schema — canonical Level 3 (`options.API`) examples.
- The `Password` type — canonical Level 4 (type-attached `options.API` con `checkStrength`).
- The `AAA`, `WebPay` and `Log` files of `APP/` — Level 1 examples.
- The `mongooseDB` layer — `checkAndLoadEndpoint` helper.
- REQUIRED skill `itdfw-fwplugin` for plugin-injected endpoints (FWPlugin `API` key).
- Related: skill `itdfw-mongoose-types` for types referenced by endpoint payloads.

## Anti-patterns

| Anti-pattern | Fix |
|--------------|-----|
| Giant `switch (req.query.type)` inside `.json` (form/specs/value bundled per type) | Split into separate extensions (`tableForm`, `formSpecs`, `formCreate`) — see the `//FIX` markers in the `FrontEnd` plugin |
| Prefixing API key with `APP/` | Router already mounts `/APP/`. Use bare key: `getRef`, `AAA/myProfile` |
| Putting per-user logic in `options.<VERB>` and then bypassing perms inside | Wrong level — use `options.API` with own `isAnonymous` |
| Putting Model-introspecting logic in APP/ and importing the Model manually | Use `options.API` to get `this === Model` binding for free |
| Forgetting `defaultMethods` | Endpoint won't be assignable in profiles, plus method validation breaks |
| POST without CSRF skip when needed | `skipCSRF.push(req => req.path.includes("/rpc."))` (REQUIRED skill `itdfw-fwplugin`) |
| Mutating `pool.API` after `Schema.process()` | All registration must happen during `Schema.on("model")` or before |
