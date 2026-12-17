# Atributos de un campo: detalle y casos

> El contrato corto vive en `SKILL.md` §3; aquí está el detalle de cada atributo.

**Opcionales comunes** (se agregan según necesidad, NUNCA preventivamente):

| Atributo | Qué hace |
|---|---|
| `required` | `true` o string (mensaje de error). Back+front. |
| `filter` | `true` filtrable (FW genera el índice solo) · `"between"` rangos · `"$lte"`/`"$gte"`… operador Mongo · objeto `{...}` query fija · función `(input)=>query` filtro calculado. Ver familia filterXXX abajo. 🔴 Sin `filter` el front no ofrece el filtro, pero la punta lo acepta igual (así funcionan los links), salvo que el type traiga `filter: false` por omisión (`Password`, `Object`). **`filter: false` es imperativo**: el back lo saca de todo filtro, aunque llegue por punta o a través de un ref, en silencio. Va en todo secreto guardado como campo (una llave, un token); los types de secreto (`Password`) ya lo traen por omisión. Un filtro nunca ejecuta código: un path que el modelo no tiene se descarta, y cada valor pasa por el `toFilter` de su type. Para recortar lo que un campo acepta como condición: `filter: false`, o un `toFilter` propio en el campo o en el type. |
| `hidden` | `true` global, por contexto (`["view","create","update","register","profile"]`) o **función** del `req`. 🔴 Es una puerta de seguridad que se resuelve en el back: un campo oculto no se entrega ni se acepta al guardar, es como si no existiera para ese scope (solo `send` saca datos). Por eso un `hidden` función de lo contratado da capacidades distintas por cliente sobre el mismo modelo, sin partirlo. `hiddenDetail` lo saca también del detalle. Detalle: `itdfw-mongoose-types` → `toinput-pipeline.md` §C |
| `readonly` / `disabled` | por contexto igual que hidden (`["profile"]`) |
| `unique` | índice unique (el FW agrega multitenant + soft-delete partial solo) |
| `immutable` | se escribe una vez, nadie lo cambia (identidades) |
| `default` | valor o función |
| `toInput: {default}` | el valor que **propone el form** sin guardarse en el schema (el `toInput` del campo se mezcla en el input y su `default` pasa a `value`, `toInput.js:91-109`). 🔴 Un `default` del schema se escribe en cada documento nuevo: en un campo que un plugin agrega a un modelo ajeno lo ensucia (un tamaño de botella 750 por omisión terminaba guardado en todos los productos del modelo, también en los que no son vino) |
| `enum` | values SIEMPRE inglés camelCase: `["draft","approved"]`. 🔴 **Solo para estados en que el código decide por dónde sigue.** Un catálogo que el negocio puede agrandar (monedas, tamaños, tipos de producto) es dato: va al Config ([config-driven.md](config-driven.md)) o a un modelo, y el campo valida contra él. Lo mismo vale para fijar un valor que ya da la config (un precio con `currency: "CLP"` fijo cuando las monedas vienen del Config). Litmus: *si aparece un valor nuevo, ¿hay que sacar un release?* (`tdd-narrativo`, "Lo ambiguo se pregunta y queda configurable") |
| `ref` / `refPath` / `myRef` | referencia a otro modelo (Select con options dinámicas). `refPath`=modelo polimórfico desde otro campo. `myRef`=ref por FUNCIÓN (getRef custom, no un modelo). Detalle: [special-refs.md](special-refs.md) |
| `minMatchingChars` | en un `ref`/`myRef`, cuántas letras hay que escribir antes de pedir opciones (por omisión 3). **`0`** = una lista corta que se muestra entera al abrir el select, sin escribir (`GenericInput.jsx:1051-1066`) |
| `pos` / `tablePos` | orden en form / grilla. 🔴 **El orden de un form es el de declaración**: si un campo va al final, se declara al final. `pos` es solo para forzar un lugar aunque otro enchufe campos. Si un plugin agrega campos a un modelo ajeno y lo desordena, el orden lo cuida el dev del plugin, no el dueño del modelo |
| `description` | ayuda contextual |
| `aiDescription` | 🔴 **obligatoria en todo campo nuevo**: la descripción para máquinas (la lee un LLM vía MCP o la paleta). Qué guarda, para qué se usa y, si hay un vecino parecido, qué NO es (`updateDate`: "last change to the record, NOT related to sign-ins"). En inglés. Si no sabes con certeza qué guarda, no la inventes: déjala anotada como pendiente (una descripción mala hace que el LLM elija mal, medido) |
| `placeholder` | texto del input vacío. **No hace falta declararlo**: si el campo no lo trae, `toInput` pone el del type (`Phone` trae el suyo) y si no el **genérico por type** del deploy (`genericPlaceholder` en `.itdfw.js`/yaml, skill `itdfw-deploy-config`), y sin nada `"Enter data"`. Se declara solo para cambiarlo (un `ref` que quiera "Buscar" en vez del genérico). Se traduce como cualquier texto (back desde 22-sep-2026) |
| `controller` | comportamiento dinámico del form, p.ej. `"changeOptions"` (ver references) |
