# Archivos en un modelo: `File` y el archivo-función

> El contrato corto vive en `SKILL.md` §4f; aquí está el detalle.

## 4f. Archivos: `File`, y el ARCHIVO-FUNCIÓN

`File` (core, GridFS) guarda bytes… salvo cuando **`metadata.method`** está presente: entonces no hay bytes, el
documento guarda `{ownerModel, ownerId, method, params}` y `stream()` **llama al método del documento dueño para
generar el archivo al vuelo**, con `Cache-Control: no-store` (`File.js`: `const isFunc = !!localFile.metadata?.method`;
almacenar un stream en uno de estos tira `HTTPError` 500 a propósito). Las llaves de `metadata` (`ownerId`,
`ownerModel`, `isFunction`, `method`, `args`) están comentadas en `File.js`.

Principio de diseño detrás: **el back compone el JSON y el documento se genera en el front** (pdfMake sobre una
DocDefinition en `ItdFile`), para no gastar procesamiento del servidor en lo que el cliente puede hacer. ⟹ Antes
de generar un Excel/PDF y guardar sus bytes en GridFS: ¿el archivo es evidencia que hay que conservar (sí: bytes) o
una vista de datos que se puede regenerar (archivo-función)?

🔴 **Todo lo de un archivo lo maneja `File`**: ponerle dueño (`metadata.ownerModel`/`ownerId`, siempre el documento raíz),
marcarlo, reemplazarlo y borrarlo. Tu modelo solo guarda la referencia: no borres a mano el archivo anterior. Al
reemplazarlo, o al borrar el documento con borrado suave, se va cuando el guardado quedó confirmado, solo si es de ese
documento y ya no lo usa en ningún campo. Una copia que comparte el archivo no se lo quita al dueño, pero lo pierde si el
dueño lo reemplaza. Con borrado `hard`, o al sacarlo de una lista, el archivo queda.

Subida: el front manda multipart con el path del campo como `fieldname` y el JSON en `__data`; la punta custom
declara `hasFiles`; `file.originalname` llega en UTF-8 desde back 7.3.6 (`itdfw-api-system` §Archivos).
