# Formateadores: cuándo `lazy` y el desplazamiento de formato

> El contrato corto vive en `SKILL.md` §Configurar; aquí está el detalle.

🔴 **REGLA lazy para FORMATEADORES**: si el formateo
**cambia la estructura HACIA ADELANTE del cursor** → el componente DEBE ser `lazy`. 🔴 **La dirección es
RELATIVA AL CURSOR, no propiedad del formato**: el MISMO formateo de agrupación (Rut, miles) es
hacia-atrás ESCRIBIENDO (append: los puntos se insertan detrás, cursor feliz) y hacia-ADELANTE al
**EDITAR un dígito INTERMEDIO** (la re-agrupación re-acomoda desde el punto de edición → cursor a la
cola). ⟹ el DEFAULT se decide por el TIPEO NORMAL (empírico: la gente NO edita al medio — borra
desde el error y re-escribe): **rompe tipeando ⟹ lazy obligatorio** (Currency/Number: el decimal);
**hacia-atrás en append (Rut) ⟹ sin lazy por default**, y si un deploy/cliente sufre la edición
intermedia → perilla declarativa (`types.Rut.set("lazy", true)` o en el type del plugin), cero código.
Con la CADENA REACTIVA COMPLETA del GF (formValues/VSV
directo a los hijos, sube y baja viva) esto es REQUISITO ESTRUCTURAL, no UX: la re-bajada mid-tipeo
re-alimenta el input controlled y repinta. El lazy corta el ciclo en el único punto seguro: el blur.
(Bonus descubierto: campos con validación remota — Password/checkStrength — se vuelven naturalmente
lazy: UN request al blur en vez de throttle sufriendo por tecla.)
🔴 La prueba OBLIGADA de todo formateador: **tipeo SECUENCIAL real (no fill) en TODOS los niveles de
nesting + EDICIÓN de un dígito INTERMEDIO de un valor existente** — fill/paste/append no gatillan
estos bugs; solo el tipeo real y la edición al medio los cazan.

🔴 **FCC — DESPLAZAMIENTO DE FORMATEO: `lazyFormatter` + emitter formateador** (patrón consagrado, ItdString): el formato NO se aplica al display mid-tipeo (lazy)
sino EN LA SALIDA — `defaultEmitter(v) { return this.formatter(v) }` — el dato viaja SIEMPRE canónico.
La composición con la cadena reactiva completa produce la UX perfecta SOLA: (1) tipeas libre (display
raw, lazy no formatea el VSV); (2) el emitter sube el canónico (espacios trailing → trim → MISMO valor
canónico); (3) la re-bajada es el ECO de mi propia emisión → el corte de eco del watcher EV
(`isEqual(this.emitter(val), this.validateSelfRaw)` — [value-pipeline.md](references/value-pipeline.md))
la corta ANTES de tocar VSV → tu display intacto y CERO over-render; (4) solo cuando el canónico CAMBIA el watcher pisa y el display
converge al formato. Resultado: **display "eventualmente canónico"** — data SIEMPRE consistente,
cambios de display solo cuando es necesario, cursor sano. Aplica igual en componente puro (formatter
del componente) y DDD (`vo.emitter`). Contraejemplo vivo: Email emite RAW (sin defaultEmitter) → la
re-bajada formatea → lowercase EN VIVO ("no te deja meter mayúsculas") — correcto pa formatos
no-disruptivos, letal pa disruptivos (trim). Regla: **formato DISRUPTIVO (cambia length/estructura) ⟹
lazyFormatter + defaultEmitter formateador; no-disruptivo ⟹ puede formatear vivo**.
