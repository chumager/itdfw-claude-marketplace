---
name: itdfw-design
description: Use when designing, briefing or reviewing any ITDFW screen or UI piece — a plugin's view, a NUI component, a filter bar, a list that may grow, a form, a modal — and before choosing a control, a scroll, a pagination or a layout; also when an implementer hands back a screen to review, or when the FW's own piece for a case looks dated. The design judgement layer over itdfw-nui (how to paint) and itdfw-front-develop (how to build).
---

# ITDFW design — criterio antes que reglas

**Manda el sentido común.** Una guía orienta, pero no reemplaza pensar el caso: cada decisión se analiza en su mérito.
Este skill es el **criterio** con que se diseña una pantalla del FW. No es una lista cerrada: orienta, no restringe.
Cómo se pinta (tokens, `$NUI`) está en `itdfw-nui`, y cómo se construye un componente, en `itdfw-front-develop`. Aquí
está el **qué y el porqué**.

## 0 · Dos cortes: primero que funcione, después que se vea bien

Diseñar no es pintar. Es una disciplina documentada (heurísticas de usabilidad, Gestalt, tipografía, percepción del
color, carga cognitiva) y cada decisión se justifica con esos principios, no con el gusto. Para no frenar todo esperando
que algo se vea bonito, el trabajo va en dos cortes:

| Corte | La pregunta | Qué se entrega | Quién lo cierra |
|---|---|---|---|
| **1 · Funcional (UI y UX)** | ¿tiene lo que el usuario necesita y hace lo que tiene que hacer? | la pantalla con piezas del FW (§2), sus estados (§4) y la **coherencia de la información** (§0a). Puede ser tosca | QA, contra el TDD; el producto avanza con esto |
| **2 · Propuestas** | ¿qué tiene que sentir quien la mira, y cómo se logra? | **tres propuestas** visibles, cada una con su justificación (§0b) y su medición. El dueño elige | el dueño |

- El corte 2 no bloquea al 1: corre después, sobre algo que ya funciona.
- En lo que ve un cliente final (una carta, la portada, una firma) el corte 2 no es opcional ni «un refinamiento para
  después»: es parte de la venta, porque se mira antes de probar el producto.
- En lo que ve un cliente final manda el **menor roce posible**: entra con lo mínimo (idealmente Google, que llena sus
  datos) y los datos extra se piden después, opcionales. Un campo o paso obligatorio antes del valor es un hallazgo
  (`producto-antes-del-tdd`).
- Para el corte 2 se cargan además `frontend-design:frontend-design` y `design-system`. Las propuestas se arman donde
  convenga: Stitch (su MCP genera pantallas, variantes y sistemas de diseño), Figma, 21st.dev (inspiración y
  componentes para portar) o directo en código.
- Si Stitch corta la llamada por tiempo, la generación sigue de su lado: antes de reintentar, mira `list_screens` del
  proyecto, porque la pantalla suele llegar minutos después.

🔴 **NUI primero, no solo NUI.** NUI es la base, no el límite. Si el diseño pide algo que NUI no da, se construye: CSS
propio, Tailwind o un componente portado de otro ecosistema (pasar un componente de React a Vue es trabajo menor). La
única regla de estilo es no chocar con el tema: si el tema ya da el token, se usa, y lo que no da se define libremente.
La regla de oro de los datos (`itdfw-front-develop`, "Un valor con type") es de lógica, no de pintura: el valor pasa por la base de
su tipo, y la pintura es libre.

### 0a · Coherencia de la información (UX, corte 1)

Lo que se nota al primer vistazo y nadie sabe explicar. Se revisa antes de entregar:

- **El resumen y el detalle cuentan lo mismo.** Si arriba dice "compraste 10 tickets", abajo se ve en qué se fueron esos
  10, con la misma unidad y el mismo nombre. Un resumen que no se puede reconciliar con su detalle rompe la confianza.
- **Un concepto, un nombre** en toda la pantalla y en todo el producto.
- **La misma granularidad** en lo que se compara (por compra con por compra, por día con por día).
- **Lo más importante para esa persona en ese momento va primero.** Lo secundario no compite con eso.

### 0b · Coherencia visual y justificación (corte 2)

- **El layout antes que el tema**: grilla, espacio, alineación y jerarquía tienen que funcionar en blanco y negro. El color y
  las fotos vienen después.
- **Un solo sistema tipográfico**: escala, pesos y roles. Si cambia la tipografía del texto informativo, los botones,
  las etiquetas y los títulos siguen la misma escala. Dos sistemas en una pantalla se perciben como descuido.
- **Una acción primaria por vista**, y la jerarquía se lee sin leer el texto.
- **El ritmo del espaciado** sale de una sola escala.
- **Cada decisión cita su principio**: la tipografía (largo de línea, escala modular, legibilidad al tamaño del celular),
  el color (contraste perceptual APCA, significado del color en ese mercado), la forma y el layout (Gestalt, Fitts,
  Hick, carga cognitiva) y las heurísticas de Nielsen. El criterio estético propio cuenta, siempre que se explique.
- **Lo que molesta sin que se sepa por qué** (desorden visual, dos cosas que compiten por la atención, una alineación
  casi igual) se busca a propósito en las capturas: es lo que el usuario rechaza sin poder decirlo.

## 1 · La responsabilidad es del diseñador, aunque delegue

La UI/UX es de quien diseña, de punta a punta, también lo que hace un implementer. La vara no es que el implementer la
deje "ok": es que el dueño del producto la apruebe sin tener que corregirla, y lo que se busca es que lo sorprenda.
Lo que no se aprobaría, se devuelve antes de que llegue a él.

## 2 · Dos preguntas a la vez: ¿qué pieza del FW es esto, y qué hace mejor el mercado?

Ninguna va primero por decreto. El FW trae el tema desde el back, reutiliza componentes y resuelve cada tipo de dato con
la misma pieza en todas partes: esa es la base de la coherencia. Lo que el mercado resuelve mejor se trae, y si el
diseño lo pide, se construye.

**Cómo se encuentra la pieza, cada vez** (no hay una tabla de respuestas: el FW cambia y una tabla envejece):

1. **¿Qué es esto en el dominio?** Un estado sí/no, un filtro, un conjunto de campos que se guardan, un valor con tipo,
   una lista, una acción sobre una fila.
2. **¿Cómo lo resuelve hoy otra pantalla del FW?** La grilla, el form o la vista del modelo son la referencia: si ahí ya
   está resuelto, aquí se usa lo mismo.
3. **¿Qué componente es y quién lo usa?** El MCP `inventory` (`branch` y `affected` sobre el componente) da la cadena
   y los usos. Los skills `itdfw-front-develop` e `itdfw-nui` dicen cómo se usa.
4. **Si el FW no lo resuelve, o lo resuelve peor que el mercado**, se implementa (CSS propio, Tailwind, componente
   portado). Puede ser propio de una pantalla; si sirve a otras, se propone subirlo a NUI.

Por ejemplo: un filtro que se prende y apaga es un interruptor, y si filtra datos de un modelo es el form de filtro del
FW, igual que en la grilla. Un monto o una fecha pasan por el componente de su tipo (`renderGI` en `detail`), pero eso
es lógica: cómo se ven es libre. Para el scroll se prefiere el scrollbar de NUI, aunque otra solución vale si el diseño
la pide.

**La coherencia es de la pieza de cada dato, no de la disposición.** El mismo input para el mismo dato, con su
lógica; cómo se ordenan esas piezas en la pantalla sale del contexto de *esta* pantalla. Por ejemplo, el filtro de una
grilla va en una columna porque vive en un drawer angosto y la grilla ya filtra en su cabecera. El filtro de un tablero
es una barra de herramientas y va en fila. Copiar la disposición de otra pantalla sin su porqué es el mismo error que
copiar a otro producto.

### Pero no en modo esclavo

Si la pieza del FW quedó vieja o va contra lo que hoy usa el mercado (colores pastel de los 90, todo exageradamente
redondeado, encabezados que se comen la pantalla), **se levanta la bandera en el momento**, con capturas de antes y
después. Mientras tanto, la pantalla puede tener su propia solución visual. Si esa solución sirve a otras, se propone
subirla a la pieza para todos.

## 3 · La escala se analiza en su mérito, con números

No hay reglas fijas del tipo "un modelo de la BD siempre se pagina". Ante algo que puede crecer, las preguntas son:

1. **¿Cuánto pesa cada ítem** (en la red, en memoria) **y cuántos hay hoy?**
2. **¿A qué ritmo crece, y qué parte crece sin techo?**
3. **¿Dónde pega primero:** en la red, al parsear, en la memoria del front o en el DOM?
4. **¿Qué pasa si alguien quiere verlo todo?**
5. **¿En qué número cambia la respuesta?** Esa es la vara, y se escribe.

La solución sale de ese análisis. Por ejemplo, un tablero de unos cientos de tarjetas: los datos pesaban menos de
1 MB y no le pesaban a ningún teléfono, pero armadas en el DOM arrastraban la pantalla. En ese caso la respuesta fue
una lista virtual con todos los datos en memoria, y paginar por red al bajar quedó para cuando la medición lo pida
(cerca de diez mil ítems).

Una palabra ambigua de quien pide ("infinito", "rápido", "simple") no se traduce a una regla: se pregunta qué quiso decir.

## 4 · Los estados de toda pantalla

Cada vista se diseña con todos sus estados, no solo con el feliz:

- vacío, con lo que hay que hacer para salir de él;
- cargando;
- error, con su "Try again", sin perder lo que ya estaba;
- un nombre largo y un N grande;
- sin permiso: lo que el perfil no puede hacer no se ofrece; lo decide el back;
- sin red, y la vuelta;
- cómo se entra y cómo se sale de cada estado (modal, drawer, filtro), también en el celular.

## 5 · Pisos que no se discuten

- **360 px es el ancho mínimo** de un front móvil: se diseña y se prueba ahí. Es el más angosto entre los anchos móviles
  más usados (StatCounter, noviembre de 2026); el 320 de la norma WCAG quedó desactualizado. Más angosto (un plegable
  cerrado, ~340) solo tiene que verse razonable: sin scroll horizontal y con los botones usables.
- **44 px** en todo lo que se toca, en el celular. En escritorio puede haber más densidad, pero siempre con **una sola
  altura de control por breakpoint**, para que campos y botones alineen.
- **Grid por preferencia**, al revés de la costumbre: flex solo donde grid no sirve, como cajas de ancho variable que
  fluyen en línea (etiquetas, chips, una barra de botones disparejos), y con su motivo en una línea al lado. Para un mosaico tipo Pinterest existe `display: grid-lanes` (MDN: aún no es
  Baseline; Safari estable, el resto detrás de una flag), que se usa como mejora progresiva con `@supports` y cae a la
  grilla normal.
- **Token del tema cuando existe.** Lo que el tema no tiene (un acento, un gradiente, una ilustración) se define
  libremente, como variable propia, probada en claro (y en oscuro si el site lo activa). Un token que no existe en ese contexto falla en silencio,
  así que se verifica en la captura.
- **Tema claro por omisión.** El oscuro es la excepción: existe solo si el tema del site declara `hasDark: true`. Ahí se diseña y se revisa en los dos.
- **Textos por traducción** (`t()`), con base en inglés.
- **Una fecha se lee en el formato del país y se edita en ISO** (`yyyy-MM-dd`, con su placeholder). Leer y editar son
  acciones distintas: casi todos solo miran, y quien escribe necesita un formato sin ambigüedad (01-12 no es 12-01).
  Que la grilla y el selector se vean distintos no es incoherencia.
- **Nada de memoria.** Qué soporta un navegador se coteja en caniuse o MDN. La API de una librería (Naive UI, Vue) se
  consulta con Context7 en la **versión instalada**, o en su código instalado. La afirmación va con su fuente; lo que no
  se pudo cotejar se dice "sin verificar" y no se vuelve requisito. Vale para el brief (§6) y para la revisión (§7): un
  brief que nombra una API la nombra cotejada.

## 6 · El brief al implementer sale con el cómo ya decidido

Lo que un implementer recibe ya trae:

- **el bloque de decisiones** (abajo);
- **la idea visual**, y la pieza de cada elemento: del FW, de NUI o una que hay que construir (con su CSS o su
  origen, si se porta);
- **el volumen real** y el análisis de escala, si aplica;
- **los estados** de la §4;
- qué **no** hace la pieza;
- cómo se mide: qué captura, a qué ancho y qué número.

Un brief que deja elegir la pieza al implementer delega el diseño, y el diseño no se delega.

### 🔴 El bloque de decisiones acompaña a cada pantalla

Se escribe **antes** del brief y va en el brief y en la entrega: el brief son las decisiones, no una lista de piezas.

| Decisión | Qué se escribe |
|---|---|
| línea de diseño | cuál sigue la pantalla |
| lo primero que ve el ojo | qué es, y por qué eso |
| la acción principal | una sola, y dónde está |
| ubicación y espaciado | según su escala |
| ritmo | la separación entre secciones es mayor que la que hay entre los ítems de una sección |
| lo que quedó afuera o secundario | y por qué |
| a 360 px, y en oscuro si el site lo activa | cómo se comporta |

- Sin ese bloque la entrega vuelve a quien diseñó, antes de mirar cualquier captura.
- Una decisión que cambia en una iteración dice qué se aprendió. **Tres iteraciones sobre la misma pantalla → PARA**: falta
  la línea de diseño, y eso no lo arregla una cuarta.

## 7 · La revisión es con ojo de diseñador, sobre capturas

Lo que vuelve de un implementer se revisa mirando las capturas, no leyendo su reporte:

- **a 360 y a 1280, en claro (y en oscuro si el site lo activa);**
- si toca una pieza común de NUI, **en todos los sites que la usan**, porque el cambio es de todos;
- la pregunta es si el dueño diría "bien" sin corregir nada: coherencia con el resto del sistema, jerarquía, respiro,
  alineación, lo que no se lee, dos cosas que parecen una;
- lo que no pasa esa vara se devuelve con el caso concreto.

La prueba de pantalla formal es de QA, y no reemplaza esta mirada.

---

**Antes de dar por terminado → `itdfw-completeness`.** Complementa a `itdfw-nui`, `itdfw-front-develop` y
`producto-antes-del-tdd` (el estudio de la competencia para pantallas de cliente final).
