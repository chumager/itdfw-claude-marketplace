---
name: itdfw-models
description: Use when creating or modifying ITDFW backend business models (mongooseSchema files) — where the file lives (DEFAULT vs app), how the Schema function works (params, bind, async, return), how to define fields and model options, how to verify via MCP, and the specializations: authenticatable models, public registration, multitenant fields, state flows, field conventions.
---

# ITDFW Models — Implementar modelos de negocio

## Referencias

| Referencia | Léela cuando |
|---|---|
| [fields.md](references/fields.md) | vas a usar un atributo de campo de la tabla de §3: el detalle y los casos de cada uno |
| [field-filters.md](references/field-filters.md) | tocas el filtro de un campo: `filterXXX`, `onlyRef`, multiselección |
| [conventions.md](references/conventions.md) | identificación nacional, formato local, hidden/readonly, índices, nombres reservados, `query` como scope por quién mira |
| [special-refs.md](references/special-refs.md) | la referencia es polimórfica, por función o a un catálogo con nombre |
| [object-types-docarray.md](references/object-types-docarray.md) | declaras un embedded/docArray, o el boot cae con `eachVirtualPath is not a function` |
| [options-catalog.md](references/options-catalog.md) | necesitas saber qué option existe, o el detalle de `nameField`, `deleteMode`, `cache` o `group` |
| [save-flow.md](references/save-flow.md) | escribes sin `save()`, cuelgas algo de un hook de sub-schema, o insertas con un script (`_id`) |
| [files.md](references/files.md) | el modelo tiene un `File`: subida, dueño, reemplazo, archivo generado al vuelo |
| [config-driven.md](references/config-driven.md) | un valor o política varía por despliegue/tenant y no debe ir fijo en el código |
| [state-flows.md](references/state-flows.md) | el modelo tiene flujo de estados y estás tentado a un `status` editable |
| [authenticatable.md](references/authenticatable.md) | el modelo se LOGUEA, o un TDD/plugin dice quién puede qué (la asignación es configuración, no código) |
| [schema-engine.md](references/schema-engine.md) | un modelo espera o reacciona a otro; orden de carga e interconexión por el pool |
| [after-creating.md](references/after-creating.md) | el modelo nuevo da 403/404 al llamar sus puntas |
| [example-model.js](references/example-model.js) · [example-authenticatable.js](references/example-authenticatable.js) | quieres la forma mínima completa |

**Audiencia: un dev SIN acceso al código del FW.** Este archivo es la BASE de todo modelo. Hermanos: `itdfw-api-system`
(puntas/AAA), `itdfw-mongoose-types` (types custom), `itdfw-fwplugin` (plugins), `itdfw-db-models` (el modelo definido en la BD).

## 0. 🔴 ANTES de los campos — cuatro preguntas por entidad

Un modelo nace de estas respuestas, no de la tabla de campos.

| # | Pregunta | Qué decide |
|---|---|---|
| 1 | **¿Existe sola, o no existe sin otra?** (fuerte o débil) | quién es su dueño y qué pasa con ella si el dueño se va: la feria no existe sin su organizador; la viña existe sin ninguna feria |
| 2 | **¿Se crea una vez y se reusa, o se repite en el tiempo?** | qué se carga una sola vez (la viña, su carta) y qué es cada edición (la feria de este año) |
| 3 | **Entre dos entidades, ¿1:N o N:M?** | si es N:M, la asociación es **una entidad propia** con los atributos de la relación, y no es dueña de ninguna de las dos: el stand es feria ↔ viña, con lo que la viña vende en esa feria |
| 4 | **¿A qué nivel pertenece?** | al nivel que contiene todo lo que hace (la regla de `itdfw-aaa` §1, aplicada a los datos): un cliente que va a varias ferias es del sistema |

**Por default, un subdocumento vive dentro de su padre.** Sale a modelo propio si cruza padres (N:M) o si algo falla de
verdad; no por tamaño, ciclo de vida ni permisos, porque con `weakEntity` ya tiene su grilla y sus puntas.

Las respuestas van escritas en el TDD, en la línea de ALCANCE de cada entidad (`tdd-narrativo` §2b).

## 1. DÓNDE — ubicación del archivo

La raíz NO es una convención: es **`documentRoot`**, definido en la configuración del deploy
(`/etc/itdfw/<deploy>.yaml`, p.ej. `documentRoot: /var/www/<deploy>`). De ahí el FW deriva
`<documentRoot>/DEFAULT/` y `<documentRoot>/<app>/` (la app/site también viene de la config).
Primero verifica el `documentRoot` del deploy donde trabajas.

| El modelo lo usan... | Archivo |
|---|---|
| TODAS las apps del deploy | `<documentRoot>/DEFAULT/mongooseSchema/<Modelo>.js` |
| SOLO una app | `<documentRoot>/<app>/mongooseSchema/<Modelo>.js` |
| (sin archivo) definición dinámica | **la BD** — la definición se crea como DOCUMENTO (por interfaz, API o MCP), el PubSub avisa a todos los workers y la cargan en caliente, y al existir ya es asignable a perfiles. Dos vías: `DBModelRaw` (código, mismo patrón que un archivo) y `DBModel` (formulario guiado, más limitado). 🔴 **Detalle completo: skill `itdfw-db-models`** |

La carga busca primero en la app y cae a DEFAULT (cascada). DEFAULT = lo genérico del deploy;
lo específico va en su app. Misma regla para `mongoosePlugins/`, `mongooseTypes/`, `APP/`.

## 2. CÓMO — la función Schema

El archivo exporta UNA función. El FW la invoca con **`this` = instancia Schema del FW**, que provee:
- `this.db` — la conexión Mongoose extendida (`db.Schema`, `db.model()`, types custom).
- `this.init(name, deps?)` — registra el modelo y resuelve dependencias.
- `this.pool` — recursos compartidos del FW (API, libs).

```js
// Modelo SIN dependencias — síncrono, init simple:
function Schema() {
  const {db} = this;
  this.init("Vehicle");
  const Vehicle = new db.Schema({/* campos */}, {/* options */});
  return {Vehicle};
}
export default Schema;
```

**¿Cuándo `async`?** Solo si: (a) esperas un recurso externo — otro **schema** (para clonarlo/
referenciar su definición) o un **modelo** (para usarlo) — vía `this.init`; o (b) tienes awaits
propios. Si no, síncrona.

```js
// Modelo CON dependencias — async + await del init:
async function Schema() {
  const {db} = this;
  const {
    Schemas: {User},          // schema crudo (p.ej. para User.safeClone)
    Models: {PubSub}          // modelo operativo (para consultarlo/usarlo)
  } = await this.init("Member", {schemas: ["User"], models: ["PubSub"]});
  // ...
}
```

## 3. CAMPOS — cómo se define un campo

```js
fieldName: {            // camelCase SIEMPRE; identificadores en inglés
  type: String,          // ← ÚNICO obligatorio. Nativos (String, Number, Date, Boolean, [..]) o
                         //   del catálogo del FW: "Email", "Phone", "Address", "Password", "Url",
                         //   "File", "Html", "Percentage"... → MCP listTypes para verlos TODOS.
                         //   🔴 "Address" (plugin address) persiste un GeoJSON Point pero NO declara
                         //   índice geo: el modelo que pregunte por cercanía declara
                         //   `Schema.index({address: "2dsphere"})` y usa `$geoNear` con `key: "address"`
                         //   (ej. un modelo `Place`). Sin el índice, `$near` revienta.
  name: "Label visible"  // ← en la práctica siempre: es el label del form/grilla (se traduce)
}
```

**Opcionales comunes** (se agregan según necesidad, NUNCA preventivamente; el detalle de cada uno: [references/fields.md](references/fields.md)):

| Atributo | Qué hace |
|---|---|
| `required` | `true` o string (el mensaje de error). Back y front |
| `filter` | `true` (el FW crea el índice), `"between"`, `"$lte"`…, objeto `{...}` (query fija) o función `(input) => query`. 🔴 Sin `filter` el front no lo ofrece, pero la punta lo acepta igual. **`filter: false` es imperativo**: va en todo secreto guardado como campo |
| `hidden` | `true`, por contexto (`["view","create","update","register","profile"]`) o función del `req`. 🔴 Es una puerta de seguridad del back: oculto no se entrega ni se acepta. `hiddenDetail` lo saca también del detalle |
| `readonly` / `disabled` | por contexto, igual que `hidden` |
| `unique` / `immutable` | índice único (multitenant y borrado suave incluidos) / se escribe una vez |
| `default` | valor o función. 🔴 Se guarda en cada documento nuevo |
| `toInput: {default}` | el valor que **propone el form**, sin guardarse en el schema: el que corresponde en un campo que un plugin agrega a un modelo ajeno |
| `enum` | en inglés camelCase. 🔴 **Solo para estados en que el código decide por dónde sigue**; un catálogo que el negocio agranda va al Config o a un modelo. Litmus: *si aparece un valor nuevo, ¿hay que sacar un release?* |
| `ref` / `refPath` / `myRef` | a un modelo / al modelo que diga otro campo / por función ([special-refs.md](references/special-refs.md)) |
| `minMatchingChars` | letras antes de pedir opciones (3); **`0`** muestra la lista entera al abrir |
| `pos` / `tablePos` | fuerza un lugar en el form / la grilla. 🔴 **El orden normal es el de declaración** |
| `description` | ayuda para personas |
| `aiDescription` | 🔴 **obligatoria en todo campo nuevo**, en inglés: qué guarda, para qué se usa y qué NO es si hay un vecino parecido. Si no lo sabes con certeza, no la inventes: anótala como pendiente |
| `placeholder` | **no hace falta**: lo pone el type o el genérico del deploy. Solo para cambiarlo |
| `controller` | comportamiento dinámico del form (`"changeOptions"`; skill `itdfw-front-develop`) |

**Derivados — NO los declares si no necesitas cambiarlos**: `component` deriva del `type`
(type "Phone" → componente Phone; solo se declara para override), `options` deriva de `enum`,
`label` deriva de `name`, validación/cast vienen del type (NO los dupliques en pre-save).

**Un calculado se guarda si sale solo de su propio documento**: se calcula en `pre("validate")` y no se edita a mano. Es
virtual solo si depende de algo externo (la fecha de la consulta, una variable): un virtual no se ordena en la grilla.

**En el filtro**: un campo puede cambiar solo ahí con la familia `filterXXX` (`filterType`, `filterComponent`, `filterDefault`…).
🔴 Un `ref` se expande al FORM del modelo referenciado salvo **`onlyRef: true`**. 🔴 **La multiselección se DERIVA, no se declara.**
Tabla y casos: [references/field-filters.md](references/field-filters.md).

## 3b. 🔴🔴 DOS ejes ORTOGONALES que se cruzan en el docArray (y por eso se confunden)

| Eje | La pregunta | ✅ | ❌ |
|---|---|---|---|
| **1. Cómo se CONSTRUYE el objeto** | ¿pasó por la fábrica del FW? | `new db.Schema({...})` | literal `{a: …, b: …}` |
| **2. Dónde va el ARREGLO** | ¿en el type o en el campo? | `{type: [X], ...options}` | `campo: [ … ]` |

- 🔴🔴 **Eje 1: TODO tipo objeto se construye con `db.Schema`**, embedded y docArray: `const Line = new db.Schema({...})` y
  `{type: Line}` / `{type: [Line]}`. Un literal **REVIENTA EL BOOT COMPLETO**, no solo tu modelo. 🔴 **`eachVirtualPath is not a
  function` = alguien declaró un sub-schema con literal**: busca el más reciente, los plugins primero. Un plugin que agrega campos
  anidados necesita `db`: decláralo como función, `db => ({name, plugin(schema){…}})`.
- 🔴🔴 **Eje 2: el ARREGLO va en el `type`**: `files: {type: ["File"], name: "Files"}` ✅; `files: [{type: "File", name: "Files"}]` ❌ (tus
  options se vuelven PATHS y pierdes label y filtro **en silencio**; con un type custom revienta el boot).
- 🔴 **Toda fila que llega al front conserva su `_id`**: es su clave para rendir, expandir y editar, y sin ella la falla aparece
  lejos. `{_id: false}` queda para un sub-schema que el front nunca lista ni edita.
- Son **independientes**: `{type: [{a, b}]}` tiene el arreglo bien puesto y explota igual.

Ejemplo completo y causa raíz: [references/object-types-docarray.md](references/object-types-docarray.md).

## 4. OPTIONS — el segundo argumento de `new db.Schema(campos, options)`

| Option | Qué es |
|---|---|
| `name` | Nombre visible del ADMINISTRADOR del modelo ("Vehicle Administration") — título de la interfaz |
| `modelName` | Nombre plural/colección ("Vehicles") |
| `nameField` | el campo que nombra al documento (default `"name"`): lo usan el select que apunta al modelo, `getSimpleName` y la respuesta de guardar. 🔴 **Es un campo GUARDADO**, nunca un virtual: si es calculado, se calcula en `pre("validate")` sobre un campo real |
| `description` | Descripción del modelo (UI admin, ayuda) |
| `aiDescription` | 🔴 **Obligatoria en todo modelo nuevo**: qué es y qué guarda, en una o dos frases, para un LLM. Viaja por `checkLogin` y las tools del plugin `mcp`. Va también en las puntas y en los types |
| `icon` | Ícono del menú/admin |
| `defaultMethods` | Verbos habilitados: `["GET","POST","PUT","DELETE"]` — define qué CRUD existe |
| `userData` | (autenticables) campos que viajan en la sesión al front |
| `deleteMode` | `"soft"` (default: borrar = `active: false`, y el unique pasa a parcial), `"hard"`, `"none"`. 🔴 **`active` es nombre RESERVADO** |
| `noCreate` / `noUpdate` / `noCRUD` | apagar operaciones del administrador |
| `registrable` | (autenticables) habilita registro público externo — ver references |
| `Bitacora` | historial de hechos embebido — ver references |
| `API` / `route` | puntas y rutas propias del modelo — skill `itdfw-api-system` |
| `cache` | política de cache de las puntas del modelo: `{maxAge, swr, public, noStore}` o `(req) => política` por `req.params.ext`. Un modelo normal no declara nada (`itdfw-api-system` §cache) |
| `group` + `formSpecs: {grouped: true}` | **el formulario en SECCIONES**: `group: [{name, title}, …]` en las options y `group: "<name>"` en cada campo; los que no lo traen van a un bloque que sale primero. Requiere back ≥ 7.3.9 |

🔴 **El namespace de options es ABIERTO**: las de arriba son el núcleo; cada plugin es una OFERTA que se activa cuando el modelo
declara SU option. Inventario por familias: [options-catalog.md](references/options-catalog.md). Un clon puede sobreescribirlas (safeClone
resetea/reemplaza).

## 4b. CLONAR un modelo existente — `safeClone` (mecanismo general)

Cualquier schema se puede clonar para **heredar su estructura Y su lógica de negocio** y especializarla:
```js
const MySupport = Request.safeClone({name: "...", modelName: "...", ...});  // opciones FLAT
```
El clon resetea name/description/methods/API y
sobreescribe las options que le pases; después se le agregan/ajustan campos como a cualquier schema.
**Corolario**: clonar `User` replica la lógica de autenticación completa → así se hacen los modelos
autenticables (ver references/authenticatable.md). Requiere pedir el schema base vía
`await this.init("X", {schemas: ["Request"]})` (función async).

## 4c. 🔴 Escribir con `save()` = estar en el flujo. Saltárselo se puede, pero te haces cargo.

Los plugins del FW enganchan los hooks de documento (`pre`/`post` de `validate` y `save`). `doc.campo = valor; await doc.save()` pasa por
ellos; `updateOne`, `updateMany`, `findOneAndUpdate`, `bulkWrite` e `insertMany` **no**: se saltan bitácora, `__history`, `updateUser`/`updateDate`,
multitenant, cast de types y validación, **y no avisan**.

- 🔴 **No es "no se puede": sin `save()`, lo que se saltó es tuyo**, más la coordinación entre procesos. A veces es obligatorio (un plugin
  que escribe con `save()` se dispara a sí mismo). Lo que no vale es saltárselo **sin saberlo**.
- 🔴 **Todo `_id` nuevo es un uuid v4 en texto**, y lo pone el modelo. Un insert directo (semilla, script, mongosh) lleva
  `_id: crypto.randomUUID()`. Conviven con los ObjectId anteriores: la referencia es type `Uuid`, dos ids se comparan con
  `String(a) === String(b)`, y "el último" es `sort({creationDate: -1})`. Un `_id` declarado a mano en las filas de un
  docArray tiene que ser `Uuid` u `ObjectId`: con otro type, agregar una fila en NUI lanza.
- 🔴 Los hooks del **sub-schema** de un docArray corren sobre **todos** los subdocumentos en cada `save()`: no cuelgues de ellos un
  efecto externo (evento, correo, API).
- 🔴 **Los `$locals` del cliente son entrada no confiable**: ninguna decisión de seguridad se toma por ellos. Una marca interna va por un
  `Symbol` del módulo.
- 🔴 **`setLocal`/`setLocals`/`setLocalsFromObj` se saltan cuatro palabras reservadas**: `req`, `callerRefs`, `isNew` y `__toUpdate`. Las
  omiten con un warn y sin error, y asignan el resto de la llamada. `req` se pone con `setReq`; las otras tres las escribe a mano el código
  del back que las usa (`doc.$locals.__toUpdate = true`). La lista es interna del back: no se exporta, no se configura ni se amplía.

Detalle, código y mediciones: [references/save-flow.md](references/save-flow.md).

## 4d. 🔴 Rechazos de regla desde el modelo: `HTTPError`, no `Error`

Desde `pre("validate")` / `pre("save")` se tira `HTTPError` (global de `server.js`, no se importa) y **llega al
cliente con su status y su texto**: `throw new HTTPError("El plan ya está cerrado", 409, {planId})`. Un `throw new
Error(...)` pelado llega como **500 UNCONTROLLED** y le manda un correo al admin. Firma y extras: skill
`itdfw-api-system` §Flujo de errores.

## 4e. 🔴 Al guardar, los campos ajenos se omiten en SILENCIO

Un campo `readonly`, `disabled`, `hidden` para ese contexto o inexistente en el schema **se descarta sin error**, a
propósito (no dar pistas). Solo vuelven los fallos de lógica, permisos u operación. "Guardé y no pasó nada" NO es
el modelo callándose un error: es esa regla, y el problema real está en otro lado (tamaño del cuerpo, permiso, una
regla que tira `Error` pelado).

## 4f. Archivos: `File`

- 🔴 **Todo lo de un archivo lo maneja `File`** (dueño, marca, reemplazo, borrado). Tu modelo solo guarda la referencia: no borres a mano
  el archivo anterior.
- Con `metadata.method` no hay bytes: `stream()` **llama al método del documento dueño y genera el archivo al vuelo**. Antes de guardar un
  Excel o un PDF: ¿es evidencia (bytes) o una vista que se puede regenerar (archivo-función)?
- Subida por multipart; una punta custom declara `hasFiles` (`itdfw-api-system` §Archivos).

Detalle: [references/files.md](references/files.md).

## 5. RETORNO — qué devuelve la función

Un **objeto con los schemas definidos**: `return {Vehicle}` o varios `return {Vehicle, VehicleType}`.
La KEY es el nombre con que el modelo se registra (`db.model("Vehicle")`, MCP, puntas); el nombre del archivo no significa
nada fuera de `APP/`, donde sí es parte de la ruta. El archivo
exporta la función: `export default Schema;`.

## 6. PRUEBAS — cómo verifico que quedó bien (MCP itdfw)

| Verificar | Tool MCP |
|---|---|
| El modelo existe y registró | `listModels` |
| Paths, types (¿promovió el tenant?), labels | `modelFields <Modelo>` |
| El form que verá el usuario (create/update) | `schemaToForm <Modelo>` |
| La grilla (columnas) | `schemaToTable <Modelo>` |
| Datos reales / el CRUD opera | `query <Modelo>` |
| Cualquier punta (p.ej. registro) | `callEndpoint GET APP/register.json?model=X` |
| Catálogo de types disponibles | `listTypes` |

Regla: **NO declarar "listo" sin verificar vía MCP.**

- La forma real de un modelo se le pregunta al MCP, no al archivo del schema: el archivo no muestra lo que agregan los
  plugins, los virtuals ni el tenant.
- Ante algo que no conoces, pide el objeto completo y sigue su `ref`. Se filtra con `jq` cuando ya sabes qué buscas.

### 🔴 Un modelo recién creado NO es accesible hasta ASIGNARLO A UN PERFIL

Que el modelo cargue **no** lo hace visible ni llamable: un **403** al llamar sus puntas justo después de crearlo (un **401** sin identidad) es el sistema de perfiles funcionando, **no un error**. Antes de dudar del código: **¿está asignado a un perfil?** (`Profile.functions`, con los verbos que corresponda: el formulario del perfil o el MCP `assignFunction {profile, path, defaultMethods?}`, idempotente). Ningún mecanismo agrega funciones a un perfil que ya existe; un plugin solo siembra perfiles propios nuevos.

### 🔴 La ruta de las puntas (y por qué el 404 miente)

`APP/AAA/<Modelo>.<func>` ✅ (ej. `APP/AAA/Vehicle.formCreate`) · `APP/AAA/<Modelo>.<func>.json` ❌ → 404 `endpoint not found`: la FUNCIÓN ocupa el lugar de la extensión. **404 = la punta no está registrada · 403 = existe y tu perfil no la tiene · 401 = no hay identidad.** Si el modelo aparece en `listModels`, el modelo NO es el problema.

Las dos vías de asignación con su detalle y la trampa del 404: [references/after-creating.md](references/after-creating.md).

## Red flags — si te ves haciendo esto, PARA

- 🔴🔴 Un tipo objeto con LITERAL, o el arreglo en el CAMPO → el boot entero se cae, o pierdes las options en silencio (§3b). Son dos
  errores distintos.
- 🔴 `updateOne`/`findOneAndUpdate`/`bulkWrite` "porque es más directo", o un efecto externo en el `post("save")` de un sub-schema (§4c).
- Tocar código porque el modelo "no aparece" **sin haberlo asignado a un perfil** (§6).
- Login, password, hash o recovery a mano → es clon de User ([authenticatable.md](references/authenticatable.md)).
- Enum en español o snake_case → inglés camelCase. Única excepción: lo que llega de una API externa se guarda tal cual viene.
- `String` para teléfono, dirección o email → catálogo de types (`listTypes`).
- `state`/`status` de negocio editable → bitácora de hechos ([state-flows.md](references/state-flows.md)).
- Type local (Rut/Cuit) declarado EN el modelo → plugin de tenant ([conventions.md](references/conventions.md)).
- Declarar `component` o validaciones que el type ya deriva.
- Copiar nombres de otros proyectos sin verificar por MCP (`profileName`, no `profile_name`).

## 🔴 Antes de dar por terminado → `itdfw-completeness`

Nada está "listo" sin pasar por esa skill: pruebas en verde y en rojo, memleak si algo retiene, qué más se tocó, logs con
niveles y validación **externa**.
