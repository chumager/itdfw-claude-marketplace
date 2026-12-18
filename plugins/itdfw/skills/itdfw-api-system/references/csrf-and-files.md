# CSRF y subida de archivos en una punta

> El contrato corto vive en `SKILL.md`; aquí está el detalle.

## CSRF: cómo se salta y cuándo se justifica (`skipCSRF`)

`skipCSRF` NO es una option de la punta: es un **arreglo global de predicados** (`global.skipCSRF` en `server.js`,
`global.skipCSRF = []`). Antes del router, si `configGet("csrf")` está activo, el middleware corre
`skipCSRF.some(fn => fn(req))`: si alguno devuelve true la request pasa sin token; si no, `csrfProtection`.
Predicados de fábrica: `GET` que no sea `getCSRF` · request autenticada por **JWT** (`req.auth`) · rutas
conocidas (`getFile`, `getIcon`, `Pago.json`, status page).

Un plugin que expone una punta para un tercero que NO puede mandar el token (webhook) **empuja su
predicado**, lo más acotado posible — nunca por verbo ni por prefijo ancho:
```js
/*global skipCSRF*/
skipCSRF.push(req => !!req.headers["x-telegram-bot-api-secret-token"]);   // plugin telegram: por header propio
skipCSRF.push(req => /^\/APP\/MCP\/\w+\.\w+$/.test(req.path) && !!req.headers.authorization);  // plugin mcp: la ruta ENTERA y con token
```
🔴 **Por ruta, la ruta entera**: el router acepta `/APP/<punta>.<ext>/<id>`, así que un `includes("/MCP/")` dejaba pasar
`/APP/AAA/User.json/MCP/x` sin CSRF en cualquier punta. Un predicado por ruta la compara completa, con `^…$`.

El error CSRF en el log de un flujo normal **no es falla**: es el trapping de flujos de la replicación
(diseño). Solo se investiga si la punta es la que se está llamando a mano.

## 🔴 Archivos: la punta DEBE declarar `hasFiles` (capa de seguridad)

`AAA.js` → `multer.fileFilter`: si `req.API[func].hasFiles` es falsy, **cualquier archivo en el multipart se rechaza
con 403** `not allowed to upload file to <url>`. No hay subida "por defecto".

| Punta | `hasFiles` |
|---|---|
| `AAA/<Modelo>` (CRUD del modelo) | **derivado** por `mongoosePlugins/02hasFiles.js`: la lista de paths `File` del schema (+ virtuals `File` con setter, + nested). Un modelo con campos `File` no declara nada |
| `schema.options.API` / `APP/` (punta custom) | **hay que declararlo** (`hasFiles: true` o la lista de paths). Nadie lo deriva por ti — aunque la punta escriba en un modelo que sí tiene `File` |

El front manda los archivos como **multipart** con el path del campo como `fieldname` + el JSON en el text field
`__data` (el form y el registro; ver la doc «multipart-flow»); `setData` los lee de `req.files`.
🔴 Si el front manda JSON con el `Blob` adentro, el archivo llega como OBJETO: `saveRefs` lo toma por "ref con payload",
llama `File.FWcreate` y revienta con `req.files undefined`. Ejemplo: una punta `myFolder`.

El nombre de un archivo subido llega en UTF-8 desde back 7.3.6 (`defParamCharset: "utf8"`); antes llegaba en latin1, con los acentos rotos.
