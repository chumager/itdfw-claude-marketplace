# El MCP `inventory`: quién extiende a quién, antes de tocar un componente

Antes de cualquier intervención sobre un componente (arreglo, override, mover lógica) se consulta el MCP `inventory`. "NUI
extiende al core" **no es cierto para todos los componentes**: la cadena se verifica, no se supone.

| Consulta | Qué entrega |
|---|---|
| `branch <componente>` | ancestros, instancias por capa y descendientes |
| `affected <componente>` | la lista de regresión: descendientes (recursivos) y quienes lo declaran en el back y en los proyectos. Es lo que se vuelve a probar |

| Cuando… | Herramienta |
|---|---|
| no sé qué pieza resuelve esto | buscar en el código |
| sé el componente y lo voy a tocar | `inventory` |
| sé el archivo y quiero un símbolo | leerlo, o un servidor de lenguaje |

**También sirve para inventariar fronts**: un componente con una sola instancia, que vive en un proyecto, es candidato a
bajar al core o a NUI. El inventario da el **dato**; si conviene moverlo se decide leyendo el código.

Se configura con `inventory.config.json` en la raíz del monorepo: `frontDirs` (core, fronts y `plugins/*/vue*`),
`callerDirs` (back y plugins) y, por proyecto, `projectFrontSubdirs` y `projectScanSubdirs`. `inventory.json` se
reescribe en cada consulta y queda fuera de git. La herramienta y su documentación: `agent-tools/inventory` de este marketplace.
