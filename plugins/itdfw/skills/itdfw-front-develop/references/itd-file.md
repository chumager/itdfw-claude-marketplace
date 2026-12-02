# `ItdFile` — archivos, preview y descarga

> El contrato corto vive en `SKILL.md`; aquí está el detalle.

`ItdFile` (core front) + `ItdFile` (NUI):

- **Modos**: `input` (uploader + botón ojo), `view` (grilla), `detail` (preview inline directo).
- Un archivo recién elegido y sin guardar (un `File` del navegador) se muestra en el cliente: `loadPreview` lee el
  valor propio del componente, arma una URL `blob:` y saca tipo, nombre y tamaño del `File`, sin pedirle nada al back.
  La URL se revoca al cambiar el archivo, vaciar el valor o desmontar. Un `File` nunca arma una URL del servidor.
- `loadPreview()` de un archivo guardado resuelve el descriptor (`/APP/File/fileDesc.json?id=`, o directo si el value ya trae `URL`), baja el
  blob y devuelve un sub-componente que pinta **sync** con todo cerrado en closure: cero estados intermedios, cero fetch
  en la grilla.
- Preview por `contentType`: imagen, video, pdf/json en iframe; lo demás cae en "tipo no soportado" **pero igual entrega
  nombre y botón Descargar**.
- `ItdFileNUI` sobrecarga `togglePreview` y abre un **modal** (`NUIdialog`, 80vw) en vez del preview inline.
- El "PDF que en realidad es JSON" (DocDefinition → pdfMake en el front) es un caso previsto: se verifica que el primer
  byte sea `%`. Principio del FW: el back compone el JSON, el documento se genera en el cliente (`itdfw-models`
  §Archivos).
