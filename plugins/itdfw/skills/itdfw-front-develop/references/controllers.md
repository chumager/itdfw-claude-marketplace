# Controllers — comportamiento especial SIN componentes custom

## El espíritu

**Los forms y GIs NO manejan externalidades**: no saben de condiciones que escapan a su estructura
natural — un form es un form y punto. ¿Necesitas algo especial (cross-field, deshabilitar según
valor, traer un valor de una punta, cambiar el componente del value)? → **le metes un controller**.
Eso da libertad total pa manejar flujos SIN implementar componentes custom ni formularios especiales.

## controller vs generalController — el criterio es QUÉ ALTERA

| | `controller` | `generalController` |
|---|---|---|
| **Qué hace** | Cambia **valores y propiedades de inputs** (casi cualquier cosa) | **Modifica el FORM en sí**: cambio de componentes, agregar/sacar inputs |
| **Por qué la separación** | Un GI puede resolverlo | Un GI NO puede — lo tiene que hacer el FORM |
| **Caso canon** | `disableFields`, `setDisabled`, `changeOptions`, `calc` | `configValue` (config cambia el COMPONENTE del value según el name elegido) |

Hasta ahora el ÚNICO generalController necesario ha sido el de config — si dudas, es `controller`.

## Ubicación de la declaración = ALCANCE y TRAZA

Corren **bindeados a `this`** (la instancia GI/GF), así que funcionarían declarados en cualquier
input — pero **se declara en el input INICIADOR (o el afectado) pa no perder la traza del origen**:
si el controller cambia preferentemente un componente, se lo pones a ÉL; si un input dispara el
comportamiento, va en ese. La ubicación comunica quién manda.

## Cuándo corren y qué pueden hacer

Corren en **`created`** → pueden hacer **prácticamente cualquier cosa** del componente/form
(propiedades, valores, estructura — posiblemente hasta renders). Esa es la diferencia clave con las directivas Vue.

**Por qué son funciones y no directivas**: una directiva Vue implica race conditions permanentes (definir cosas en el `bind` pa usarlas en el
`update`) y side effects por falta de encapsulamiento. Las **funciones
directas bindeadas al `this` del componente** evitan todo eso.

El mixin que los corre (`formController`) vive solo en el core: un front agrega o pisa un controller por su archivo en
`controllers/`, y no copia el mixin.

## Mecánica

- **Declaración (back)**: `controller: "<nombre>"` en el campo (o `generalController: "<nombre>"`).
  String → archivo bajo `controllers/` (cascada localImport); función inline solo pa tests/demos.
- **Firma**: `function miController(inputName)` — `this` = la instancia (GI o GF), `inputName` = el
  input donde se declaró. Opera vía `formBus.getInput/setInput`.
- Las OPTIONS del controller van como atributos hermanos en el mismo campo (ej.
  `disableFields: ["a","b"]`). 🔴 Diseñar las options pensando que también pueden declararse a nivel
  de TYPE — un type NO conoce el form donde vivirá, así que una lista de inputs hermanos a nivel
  type es basura contextual: la firma sobre-sí-mismo es la type-safe.

## Catálogo (core `controllers/`)

| Controller | Qué hace |
|---|---|
| `disableFields` | Disabled SOLO de UI — el valor round-trippea intacto. Sin options → a sí mismo; `disableFields: [...]` → otros campos. 🔴 Por qué existe: `disabled` de SCHEMA es contrato de DATO (setData lo bota, y el campo pierde su valor). Ver skill `itdfw-models` → conventions.md. |
| `changeOptions` | Overlay por VALOR de este input sobre otros campos (hidden/required/options...) — cache+overlay, revalida post-inputUpdate |
| `setDisabled` | Azúcar sobre changeOptions: `{CLP: ["porcentaje"]}` → disabled condicionado por valor |
| `calc` | Valores calculados cross-field |
| `Percentage` | Agrega un input de porcentaje antes del campo y lo mantiene como esa parte de otro (`from`). En la fila de una tabla el porcentaje no tiene columna, pero el campo sigue a su base |
| `configValue` | (generalController) el value de Config cambia de COMPONENTE según la definición del name elegido |
| `getEndpointValue` | Trae el valor desde una punta |

## Dentro de una fila de un docArray (NUI), cada fila es su form

`ItdArrayForm` NUI es un wrapper de `ItdGrid`: cada celda es un `renderGI(field, valor, cb, {row, viewType…})`. Desde
NUI 7.15.0 cada fila tiene su propio form, como `SubdocRow` del core, y la grilla pinta las celdas de la fila bajo él
(prop `rowScope(row)` de `ItdGrid`).

| | En una celda |
|---|---|
| un campo de la raíz con el mismo nombre | no llega a la celda, y lo escrito en la celda no llega a la raíz ni a otra fila |
| `controller` y `refPath` | leen su fila (antes de 7.15.0, la raíz) |
| un campo de la misma fila | `this.row?.campo` |
| `cellUpdate` de `ItdGrid` | recibe la fila como cuarto argumento: en la página 2 o más, el índice solo apunta a otra fila |

Una tabla dentro de una fila de otra tabla guarda lo que se escribe en ella, igual que el primer nivel.

El form de una fila nace la primera vez que la fila se muestra, y se conserva. Una fila de una página que nadie abrió no
tiene form: guarda el valor con que se cargó, y sus controllers no han corrido.

- **Un form que solo valida** declara `runsControllers: false` en su `data()`: ni sus inputs ni los de sus subforms cablean
  controllers. Sin eso, un form oculto con los mismos campos corre cada controller otra vez.
- **Un guardado rechazado por errores** se anuncia como `saveRefused`, con el árbol de errores, en el bus del form. Un
  campo con filas que pueden no estar a la vista lo oye con `this.rootBusOn("saveRefused", …)`; así `ItdArrayForm` se
  va a la página de la primera fila con error.

## Red flags

- Implementar un componente custom pa un comportamiento condicional → probablemente era un controller.
- `disabled: true` en el SCHEMA pa "que no lo editen en el form" → si el valor debe round-trippear
  (identidades en docArrays), eso PIERDE DATA al guardar — usa `disableFields`.
- Options de controller con nombres de inputs hermanos declaradas en un TYPE → contextual/frágil.
