# Lo ambiguo, las disyuntivas y la vara vigente

## Lo ambiguo del negocio se pregunta y queda configurable

Cuando el diseño llega a algo donde no sabemos cómo lo quiere el cliente (quién absorbe una comisión, cómo se cobra el IVA,
quién emite la boleta), no se decide:

1. **Se pregunta**, marcándolo como ambiguo.
2. **Se diseña como configuración**: se nombran los caminos posibles, y cuál aplica se elige sin tocar código. Si son baratos,
   se implementan todos.
3. **Si es caro**, se implementa un solo camino, igual detrás de la configuración.

- La configuración suele ser un campo del modelo que edita su dueño (el evento, el site), no una llave del deploy.
- 🔴 **Un catálogo que el negocio puede hacer crecer es dato** (monedas, tamaños de botella, tipos de producto): ni enum en el
  schema ni valor fijo en el código. Va en el modelo `Config` (`itdfw-deploy-config` §1, nivel 2) o en un modelo propio. El
  enum queda solo para estados donde el código decide el camino. Litmus: *si aparece un valor nuevo, ¿hay que sacar un release?*
- Una opción que abre un hoyo de seguridad no es configurable (`itdfw-deploy-config` §6).
- Si no está claro que sea ambiguo, se pregunta. Lo que no es ambiguo se decide, como sigue.

## Una disyuntiva de la capa propia se decide, se escribe y se hace

En medio de un trabajo aprobado aparecen dos formas de resolver algo, un hueco del TDD o un arreglo imprevisto. Se elige, se
anota y se hace: el dueño revisa la decisión sobre algo que ya corre.

**Antes de decidir, generaliza**: ¿va a volver a pasar? ¿lo podría necesitar alguien más? ¿qué ramas abre?

| Quién decide | Contra qué se generaliza |
|---|---|
| un plugin resolviendo lo suyo | los casos del propio plugin |
| un plugin que le pide algo al core | todos los que podrían usarlo |
| el core | el FW entero |

**Qué se escribe** (en la bitácora, o en `TDD-pendientes.md`): el problema en una línea de dominio, las opciones en una línea
cada una, la decisión con su criterio, y qué cuesta deshacerla. En §Decisiones del contrato, una línea marcada **"decidido
al implementar, por revisar"**; la misma lista abre el reporte.

**No aplica** a lo que es del dueño: un contrato público del core, algo irreversible (datos, producción, publicar), abrir o
cerrar el acceso a terceros. Eso va como pregunta, y se sigue con lo que no dependa de la respuesta. Tampoco a una duda de
forma (un nombre, un color): se elige y se sigue, sin documentar.

## La rebanada 1, en detalle

1. **Cada modelo, campo o punta nombra en qué rebanada se usa.** Si es "después", va a la lista de una línea ("Fuera de la
   rebanada 1"), sin tabla ni decisiones.
2. **El diseño termina cuando la rebanada está escrita.** Sin esa sección no se manda a implementar.
3. **La rebanada se corrige, no se agranda.** "Sin eso no hay esquina" → se reordena. "Eso es un plus" → se saca.
4. **Entra el CONCEPTO completo, no el campo.** Lo que queda fuera son conceptos enteros; el que entra, entra con su forma
   completa (¿una foto o varias? un arreglo, aunque la vista muestre una). Se recortan la interfaz y la automatización, nunca
   la forma del dato.

## Un TDD se mantiene a la vara VIGENTE

Un TDD responde a los skills con que se escribe; cuando cambian, se vuelve a medir contra ellos. "Funciona, no lo toques" es
como se pudre una base de código.

| Qué lo gatilla | Qué se hace |
|---|---|
| cualquier edición de un TDD, también una errata | en el mismo cambio, una revisión completa de conformidad contra este skill y los de sus secciones (`itdfw-aaa`, `itdfw-models`, `itdfw-api-system`, `itdfw-design`, `itdfw-completeness`) |
| cambia uno de esos skills | se revisa todo TDD cuyo último commit sea anterior. Uno bien definido se lee y no pasa nada; uno débil deja pendientes |

- **"Al día" se mide con git y nada más**: la fecha del último commit del TDD contra la del último cambio de esos skills. Como
  toda edición obliga a revisarlo entero, las fechas alcanzan y no hace falta una marca.
- La revisión devuelve solo lo que no cumple: el hueco, la sección y la gravedad. Lo corrige el dueño del TDD y después lo
  vuelven a aprobar el documentador y QA.
- Lo que la revisión descubre como defecto del código es trabajo nuevo en la cola, no algo que se arregla de pasada.
- **Un módulo sin TDD** es el primer hueco, no una excepción.
