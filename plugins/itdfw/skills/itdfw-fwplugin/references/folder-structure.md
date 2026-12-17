# El template, su `package.json` y los FWP inline del core

> Movido sin cambios desde `SKILL.md` (reordenamiento por tamaño). El contrato corto vive en `SKILL.md`; aquí está el detalle.

🔴 **Es RECOMENDADA, no obligatoria**: salvo la carpeta del front, el motor solo lee las **keys del objeto**
que exportás — podrías poner todo inline y funciona igual. Pero espejar el back es lo que mantiene el FWP
legible y coherente con el resto del FW. Para arrancar bien, **copiá el template** (`assets/fwplugin-template/`),
🔴 **incluido su `package.json`**: trae la whitelist `files` con las carpetas del
espejo, `README.md` y `CHANGELOG.md`, y **sin `TDD*.md`**: el README es la cara del paquete, el TDD es la cocina y va en
git pero no en el tarball. Un plugin que declara `TDD.md` a mano en `files` lo viola; el veto de `itdfw-deps.sh files`
lo detecta.

🔴 **`test/` va en `files` solo si las pruebas sin pantalla se valen solas**: `node:test`, ninguna ruta que salga del paquete y
dependencias declaradas. Si no cumplen, no viajan y no se declara (el template no la trae: se agrega cuando cumple). Los e2e
no viajan nunca. Detalle: `itdfw-completeness`, `references/package-delivery.md`.

🔴 **`files`, no `.npmignore`.** `.npmignore` es una lista negra: todo archivo nuevo entra solo. `files` publica lo declarado, y
un paquete sin `files` publica la carpeta entera. Se declara al nacer, antes de publicar, en todo paquete (plugin, lib o
front), y se comprueba con `pnpm pack --dry-run` en cada commit que toca un publicable: ni TDD, ni respaldos
(`.bak`, `.old`, `.orig`), ni imágenes de prueba, ni `_retired/`. Al sumar una carpeta, se cruza a mano que todo lo que el
paquete importa quedó adentro: falta un archivo y solo se nota al instalarlo.

Los FWP que viven INLINE en la carpeta `FWPlugins/` del core (Currency, PDF) están así por **migración desde el
core** (se movieron/mergearon), NO porque sea el patrón a imitar.
