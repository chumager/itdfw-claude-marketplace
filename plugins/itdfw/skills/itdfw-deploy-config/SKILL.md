---
name: itdfw-deploy-config
description: Use when configuring an ITDFW deploy or a site within it — adding a site, giving a site its own database, declaring plugins, choosing which config file the process starts with (-c/-C, ITDFW_CONFIG_PATH/FILE), deciding whether a setting belongs in the config file or in the runtime Config model, or debugging why a site is not picking up its configuration.
---

# ITDFW Deploy Config — configurar un deploy y sus sites

## Referencias

| Referencia | Léela cuando |
|---|---|
| [keys-catalog.md](references/keys-catalog.md) | buscas si existe una llave de config, qué hace, o cuáles son obligatorias |
| [fast-response.md](references/fast-response.md) | necesitas una respuesta HTTP antes de la app, el `og:` de un link compartido, o armar URLs absolutas |
| [levels-and-isolation.md](references/levels-and-isolation.md) | dudas por qué algo va en un nivel o en un archivo, por qué un plugin se importa y no se nombra, o cómo aislar tenants |

Un **deploy** es un proceso que sirve uno o más **sites**. Lo que el proceso necesita para arrancar sale de un archivo de
configuración; lo que diferencia a cada site sale de su propia carpeta.

## 1. 🔴 Los DOS niveles, y el criterio para elegir

Hay dos lugares donde vive configuración, y **la pregunta que decide no es de comodidad, es de arranque**:

> **¿El servicio puede partir sin este dato?**
> **NO** → archivo de configuración (nivel 1). **SÍ** → nivel 2, por ejemplo el modelo `Config` en la BD.

Es un criterio, no una obligación: el archivo no es estricto (§6). Tiene llaves obligatorias y llaves que el FW lee, y
admite cualquier otra que el site necesite, que se lee con `configGet` o `configMerge`. El nivel 2 tampoco es un único
modelo: la punta `getConfig` entrega al front `Locale`, `forceLocale` y `TZ` del archivo, más lo que aporte cada función
registrada en `pool.configInjection`. El modelo `Config` es un aporte más; cualquier plugin o site puede sumar el suyo, y
si uno falla se registra en el log y la punta responde igual, sin ese dato.

```js
// en el plugin del site: el front recibe {soporte: "..."} junto al resto de getConfig
pool.configInjection.push(req => ({soporte: configGet("soporte")}));
```

| | Nivel 1 — archivo | Nivel 2 — modelo `Config` en BD |
|---|---|---|
| Cuándo | el dato se **requiere para iniciar** | el sistema **opera sin él** y lo pide después |
| Quién lo edita | quien despliega (root o dueño del site) | el usuario, por interfaz, sin redeploy |
| Alcance | por deploy / por site | por zona (multitenant), con `level` de permiso |
| Se aplica | al arrancar el proceso | **en caliente** (PubSub invalida `pool.Config`) |

- **`Zones` va en el archivo**: es estructural, define cómo se filtran todas las queries. 🔴 Apagarlo en un deploy mono-zona es
  `Zones: {zoneOptions: false}`, **no** `Zones: false` (queda con los valores por omisión).
- **`Currency` va en el nivel 2**: el deploy arranca sin saber su moneda. Un plugin que necesita config del usuario registra su
  `configDefinition`.
- 🔴 **Una Config CRÍTICA se registra con `level` bajo (≤ 100)**: `setConfigDefinition(name, schema, {level: 0})`. Crítica: api keys,
  credenciales, cuentas bancarias, secretos de firma. Sin `level` queda en 10000 y la ve cualquiera con lectura sobre Config; `send: false`
  **no** la protege. Se prueba con dos usuarios: el de level 0 la ve y la edita; al de level 100 no le aparece ni la puede modificar.

Detalle: [references/levels-and-isolation.md](references/levels-and-isolation.md).

## 2. El archivo de configuración — cuál se usa

```sh
node itdfwd.js                      # /etc/itdfw/config.{yaml,json,json5,js,cjs,mjs}
node itdfwd.js -C <deploy>          # /etc/itdfw/<deploy>.<ext>  — la extensión se resuelve sola
node itdfwd.js -c /otra/ruta        # cambia el directorio
```

| Flag | Env equivalente | Qué define |
|---|---|---|
| `-c` `--configPath` | `ITDFW_CONFIG_PATH` | el **directorio** (default `/etc/itdfw`) |
| `-C` `--configFile` | `ITDFW_CONFIG_FILE` | el **archivo** (absoluto, o relativo al directorio) |

🔴 **Que el archivo se elija por flag/env es lo que permite correr N deploys del FW en la misma máquina**,
cada uno con su configuración. No hay un archivo base fijo que amarre el arranque a un único punto de
entrada — se le pasan sus envs y conviven.

⟹ **Antes de editar nada, averigua qué archivo corre**: `ps aux | grep itdfwd` te muestra el `-C`. Editar
el archivo equivocado es el error más caro de esta área, porque no falla — simplemente no pasa nada.

Formatos soportados: `yaml`, `json`, `json5`, `js`, `cjs`, `mjs`.

## 3. Las DOS capas del nivel 1

```
/etc/itdfw/<deploy>.yaml          ← la base del deploy (la pone el admin)
   sites:
     <host>:                      ← bloque del site, dentro del archivo central

<documentRoot>/<host>/.itdfw.js   ← configuración PROPIA del site, en su carpeta
<documentRoot>/DEFAULT/.itdfw.js  ← lo común a todos los sites del deploy
```

**Es el patrón de `/etc/default` de Linux**: el admin fija la base en `/etc`, y quien despliega el site
ajusta lo suyo **sin necesitar acceso a `/etc`**.

### 🔴 El orden: el `.itdfw.js` del site GANA

Al arrancar, para cada carpeta del `documentRoot` se construye la config del site mezclando, **en este
orden de precedencia creciente**:

```
DEFAULT/.itdfw.js   →   bloque sites:<host> del /etc   →   <host>/.itdfw.js
   (lo común)              (lo que puso el admin)          (lo que pone el site) ← MANDA
```

Y encima de eso, al leer cualquier llave hay un **fallback a la raíz** del archivo central:

```
la llave existe en el site  →  se usa la del site
no existe                   →  se usa la de la raíz del /etc
```

⟹ Dos mecanismos encadenados: uno **construye** la config del site (merge de 3 fuentes), otro **resuelve**
cada llave (site → raíz). Ponés en la raíz lo común a todo el deploy, y en el site solo la diferencia.

### 🔴 Los sites se descubren por CARPETA, no por el archivo central

El arranque hace un `readdir` del `documentRoot`: **toda carpeta que no sea `DEFAULT` ni empiece con punto
se sirve como site**, tenga o no un bloque en `sites:`. El bloque central es **opcional** — existe para que
el admin pueda configurar un site desde `/etc`, no para autorizarlo.

⟹ Por eso un site completo se puede montar **sin tocar `/etc`**: carpeta + su `.itdfw.js`, y queda servido.

### Por qué `.itdfw.js` es JS (y por qué eso importa)

Porque ahí va CÓDIGO (exporta un objeto o una función, async incluida), y porque los plugins se declaran como **módulos importados, no
como nombres**: `import Chile from "@chumager/itdfw-plugin-chile"` y `plugins: [Chile()]`. 🔴 Un nombre en texto no se puede resolver: al
consumidor le llega el merge ya hecho, sin saber de qué carpeta vino. Por eso los plugins no van en el yaml de `/etc`.

### 🔴 Qué va en `.itdfw.js` y qué va en `/etc`: lo INHERENTE al site vs lo del AMBIENTE

| Va en el `.itdfw.js` (viaja con el site, igual en dev, QA y prod) | Va en `/etc/itdfw/<deploy>.yaml` (cambia por máquina) |
|---|---|
| `plugins`, `withDefault`, `fastResponse`, `middlewares` (back ≥ 7.13.0: `(req,res,next)` o `{name, handler, pos}`, ordenados con `pos` como los autenticadores, montados después de `/APP/` y antes del fallback de la SPA; un plugin los EXPORTA y el dev los enchufa acá, nunca el plugin), `genericPlaceholder`, `mongoosePlugins` | `Hosts`, `redirect`, `devHost`, `devPort`, `Port`, `Protocol`, `fakeHTTPS`, `mongoURL`, `Procs`, credenciales |

La prueba: *si hago `git pull` del site en otra máquina, ¿tengo que tocar esta llave?* Si la respuesta es sí, la
llave es del ambiente y va en `/etc`. Un `devHost` en el `.itdfw.js` obliga a editar el site en cada máquina, y
además **le gana** al yaml (el `.itdfw.js` del site manda), así que el admin no lo puede corregir desde `/etc`. Se
puede escribir ahí, pero está mal.

🔴 **Un secreto que es la IDENTIDAD del site** (el par VAPID, la llave de firma de sus tokens) es igual en toda máquina. Dónde va lo decide
**cada deployer**: en el `.itdfw.js` lo ve quien tenga el git; en `/etc` hay que copiarlo a cada máquina. El plugin lo lee con `configGet`.

### 🔴 `redirect`: «tráemelos para acá», no «ándate para allá»

La declara el site **de destino**, con los hosts viejos o alternativos (uno o una lista) que deben terminar en él. El
proceso principal responde `302` hacia el nombre de ese site (el de su carpeta), con el mismo protocolo, ruta y query,
antes del proxy y sin levantar otro site. Va en el bloque del site en `/etc`: qué dominios apuntan a esta máquina es del
ambiente.

```yaml
sites:
  example.org:
    redirect: [www.example.org, example-viejo.com]   # quien llegue por esos dos, termina en example.org
```

El orden: `/alive`; después los hosts que un site atiende (su carpeta, `Hosts`, `devHost`), que **siempre ganan**; después
la tabla de `redirect`; y si nada calza, 404. Si dos sites piden el mismo host gana el primero, con un aviso en el log.
🔴 No la pongas en el `.itdfw.js` de `DEFAULT`: ese archivo es de todos los sites, y todos pedirían los mismos hosts.

### Dos perillas de corte

| | Qué hace |
|---|---|
| `withDefault: false` | el site **no hereda** `DEFAULT/.itdfw.js`. Declarable en el bloque `sites:` o en el `.itdfw.js` del site — cualquiera de los dos corta |
| archivo `.disabled` en la carpeta | el site **desaparece** del árbol: no se sirve |

**Un site que va a salir a su propio repositorio** declara `withDefault: false`, todo lo que usa y sus dependencias en su
propio `package.json`: así se mueve de carpeta sin perder lo que le daba `DEFAULT`.

## 4. Los tres accesores — hacen cosas DISTINTAS

Quien lee configuración desde el código elige uno de tres, y la diferencia importa al declarar la llave:

| Accesor | Comportamiento site vs raíz | Cuándo se usa |
|---|---|---|
| `configGet(k)` | el site **PISA** a la raíz | valores simples: `Port`, `mongoURL`, `Locale` |
| `configArray(k)` | **CONCATENA** site + raíz | listas que se suman: `plugins`, `fastResponse` |
| `configMerge(k)` | **deep merge**, el site gana en colisión | objetos: `headers`, `env`, `mongoosePlugins` |

🔴 **Los arrays se concatenan en el merge**, no se reemplazan. Si la raíz declara plugins y el site también,
el site termina con **los dos conjuntos**, no con el suyo pisando al otro.

## 5. `fastResponse` — la config que ES código

`fastResponse` declara respuestas HTTP de bajo nivel **sin rutas ni métodos**: se evalúa antes que la app, contra el `req` crudo; es la prueba de que el `.itdfw.js` no es un yaml con otra sintaxis. Su caso típico es **Open Graph en una SPA** (el `type: "tag"` inyecta los `<meta property="og:…">` según la URL o el User-Agent del crawler, sin tocar el build). 🔴 **No sirve para el chequeo de un balanceador**: corre en el worker, y un pedido sin el `Host` de un site recibe 404 antes de llegar ahí. Ese chequeo va a `GET /alive` (back ≥ 7.13.0): lo responde el proceso principal con 200 `ok`, en todo puerto y a cualquier `Host` o IP, sin site, worker ni BD. El `req` llega **COMPLETO**, incluido `req.db`, así que la respuesta puede consultar la BD; dos condiciones se aplican en AND (sift).

🔴 **Para armar URLs absolutas, los getters del `req`, nunca a mano**: `req.baseURL` (`protocolo://host`, respeta `fakeHTTPS`), `req.fullURL`, `req.pathURL` y `req.sameOrigin`. Sobre `baseURL` se compone con `new URL(path, req.baseURL)`; nunca `${req.protocol}://${req.get("Host")}`.

Los ejemplos completos (Open Graph con datos de la BD), la tabla de getters y por qué no a mano: [references/fast-response.md](references/fast-response.md).

## 6. 🔴 El archivo es ABIERTO — no hay whitelist

No existe una lista cerrada de llaves válidas. **Quien necesita una configuración, la pone en el archivo y
la lee con el accesor que corresponda.** Un plugin, un modelo o una punta pueden declarar la suya sin pedir
permiso a nadie y sin tocar el core — es el mismo criterio que las options de schema.

⟹ El inventario de abajo es **lo que el FW lee hoy**, no un contrato de lo que se puede escribir.

### 🔴 Una llave nunca abre un hoyo de seguridad

Una llave (del archivo o del modelo `Config`) prende comodidades; nunca permite dañar a terceros: redefinir contenido
ajeno, escribir datos de otros, saltarse el AAA. Eso queda **negado en el código, sin llave**, aunque el cliente la pida.

- Al diseñarla o revisarla: ***¿con esta llave, un anónimo o alguien sin permiso puede cambiar lo que otro ve?*** Si sí, la
  capacidad va por el AAA (una función asignable), no por config.
- El cliente asigna mal una función en un perfil → el hoyo es del cliente. Una llave nuestra habilita algo peligroso → es
  **nuestro**, y encontrarla en un TDD o en un plugin es un hallazgo alto, sin discusión.
- Sanear el HTML no lo cubre: un link `https` a un sitio falso es HTML válido.
- Un modelo que un admin puede editar no es una config: lo decide el perfil (`itdfw-aaa` §2).

### Lo que el FW lee hoy

El inventario por área (servidor/HTTP, base de datos, sesión/auth, correo, licencia, operación, formularios), cada llave con su nota, está en [references/keys-catalog.md](references/keys-catalog.md). Lo que un deploy nuevo no puede olvidar:

- 🔴 **Dos llaves obligatorias para ARRANCAR** (no se adivinan): **`masterEmail`** (con `from`; sin ella el back muere antes de escuchar con `Cannot read properties of undefined (reading 'from')`; si no manda correo basta un transporte inerte) e **`instanceId`** (el fingerprint **de la máquina**; sin él arranca pero responde **423** `MACHINE_LOCK_VIOLATION` a todo).
- 🔴 **`Procs` multiplica por SITE**: cada carpeta del `documentRoot` es un host y cada host levanta `Procs` workers; un worker pesa ~250 MB de base. **`RAM ≈ sites × Procs × 250 MB`** más lo que más corra en la máquina.
- **Con valor por omisión**: `documentRoot` (`/var/www/itdfw`), `logs` (`/var/log/itdfw`), `logLevel` (`WARN`), `defaultPage` (`index.html`), `user` (`root`), `packageManager` (`pnpm`).
- **`bodyParser`**: tamaño máximo del cuerpo, por deploy o por site (10 mb por tipo por omisión); va en el archivo (nivel 1) porque el parser arranca antes de que carguen los modelos.
- **`icons`**: módulos de íconos propios, `{<módulo>: <carpeta absoluta>}`; un ícono se nombra `<módulo>/<ruta>` sin `.svg`. `fa` ya viene.
  Una carpeta que no existe se registra como error y se omite.
- Un deploy sin `html/index.html` arranca igual en modo **HEADLESS** (solo API), con un WARN.

### 🔴 El modo test: la llave `test`, y por qué no sale a producción

`test` va en la **raíz** del archivo del deploy (`/etc/itdfw/<deploy>.yaml`), nunca en un site: un deploy está en modo test
o no lo está. El cargador de config la fija como el global de solo lectura `onTest`, antes de importar cualquier
`.itdfw.js`, así que un plugin la puede leer mientras se evalúa. Un `test: true` en el `.itdfw.js` de un site o en
`sites.<host>` no abre nada (back ≥ 7.13.0; antes era llave del site).

🔴 **`onTest` y `onDev` son ortogonales.** `onDev` dice que el site se está desarrollando (`NODE_ENV`) y no abre nada de
pruebas; `onTest` dice que el deploy se está probando. Se puede probar con `NODE_ENV=production` y desarrollar sin modo test.

| Dónde | Qué pasa con `onTest` encendido |
|---|---|
| el back, al arrancar | el **primer worker** de cada site registra un **WARN** `TEST` en desarrollo y un **ERROR** `TEST` en producción. En producción solo las pruebas finales previas a un release corren así: la llave se saca antes de publicar |
| las piezas de prueba | existen las puntas, modelos y types que un plugin declara solo para probar (sus bancos); sin `onTest` no se declaran y responden 404 |
| el log de errores | un error que la prueba provoca a propósito, con su marca de caso, se registra como WARN `[expected <caso>]` y no como ERROR |
| el front | `checkLogin` le entrega la llave `test` |
| `guard` (pre-push) y `publish` de `itdfw-deps` | **frenan** si algo versionado del workspace trae `test`: un `.itdfw.js` con la llave, o un yaml del repo con `test` encendido en la raíz. El yaml del deploy (`/etc/itdfw`) es de cada máquina: si trae `test` solo **avisan** |

### 🔴 Back office y front de cliente: dos sites, siempre

Un producto con front de cliente se arma con **dos sites**: el front de cliente y el back office. Comparten la misma
base (la configuración estándar de BD), los mismos modelos y DEFAULT. Si alguna vez hay que separar los logins, se enchufan por ruta directa
en el `router.js` del site.

- Nunca la oficina del dueño dentro del site del cliente: la pintura base es distinta (el front tiene identidad, el
  back office es el FW) y se decide por site, con su tema: de él sale también si hay oscuro (`hasDark`). Skill `itdfw-nui`.

## 7. Agregar un site a un deploy existente

### 🔴 El nombre de la carpeta ES el hostname

La carpeta bajo `documentRoot` **debe llamarse igual** que la clave del bloque `sites:`, y ese nombre entra
solo a la lista de vhosts junto con `Hosts` y `devHost`. Si no coinciden, el bloque `sites:` **se ignora en
silencio** y el site levanta solo con lo que herede de DEFAULT.

```
<documentRoot>/
  DEFAULT/                        .itdfw.js con lo común (plugins)
  sitio-a.example.org/            ← el nombre es el host
  sitio-b.example.org/
```

### Los pasos

1. **Carpeta** con el nombre del host, replicando la estructura de un site que ya exista
   (`mongooseSchema/`, `mongoosePlugins/`, `mongooseTypes/`, `mongooseDB/`, `FWPlugins/`, `APP/`, `html/`).
2. **Su `package.json`** si el `documentRoot` es un workspace pnpm (`packages: ["*"]` toma cada carpeta).
3. **Su configuración**: en el `.itdfw.js` de la carpeta (no necesita `/etc`), o en el bloque `sites:` del
   archivo central. **Nada** si alcanza con heredar de DEFAULT.
4. **Reiniciar el proceso.** El archivo se lee una sola vez al arrancar; no hay watch propio. (En dev suele
   haber un `nodemon` que vigila el `documentRoot` y `/etc/itdfw` y reinicia solo.)

### Darle su propia base de datos

Un `mongoURL` en el site basta: cada site abre **su propia conexión**, así que sus modelos y datos quedan
separados de los demás aunque compartan réplica.

```js
// <documentRoot>/mi-site.ejemplo.cl/.itdfw.js
export default {
  mongoURL: "mongodb+srv://usuario:clave@cluster.mongodb.net/mi-site?appName=mi-site"
};
```

🔴 **Sin esto, todos los sites del deploy comparten la BD de la raíz.** Y eso incluye los modelos definidos
en BD (`DBModelRaw`, skill `itdfw-db-models`): un modelo creado en un site **aparece en todos los demás**,
porque el PubSub lo anuncia a todos los workers de esa base. Si el aislamiento entre sites importa, la BD
propia no es opcional.

⚠️ El usuario de la base tiene que tener permiso sobre la BD nueva; eso se resuelve en el motor, no acá.

🔴 **Así se aíslan los tenants de un SaaS: una BD por tenant, no zones**, cada una con **su propio usuario de Mongo** y permiso solo
sobre su base. Zones (varios tenants en una BD) es para el servicio que necesita ver todos los tenants a la vez. Detalle:
[references/levels-and-isolation.md](references/levels-and-isolation.md).

## 8. 🔴 Dónde termina este skill

El FW provee `Hosts`, `Port` y `Protocol`. **Ahí termina su responsabilidad.**

Cómo se resuelve ese nombre (DNS, `/etc/hosts`), si hay TLS y quién lo termina, si hay balanceador — **nada
de eso es del framework**. Un deploy perfectamente válido corre con `/etc/hosts` sobre HTTP, sin balanceo y
sin certificados.

⟹ Si la tarea pide DNS, certificados o balanceo, eso es de la capa de infraestructura: se chutea a quien
tenga esa pega, no se inventa acá.

## Red flags

- Editar `/etc/itdfw/config.yaml` sin haber corrido `ps aux | grep itdfwd` → puede que el proceso corra con
  otro archivo y tu cambio no haga nada.
- Poner en el archivo algo que el servicio **no necesita para arrancar** → eso es nivel 2.
- Carpeta del site con nombre distinto a la clave de `sites:` → el bloque se ignora sin avisar.
- Asumir que el bloque `sites:` de `/etc` pisa al `.itdfw.js` del site → es al revés.
- Esperar que un cambio en el archivo se aplique en caliente → se lee al arrancar.
- Documentar DNS/TLS/balanceo como parte de la configuración del FW → no lo es.

## Skills hermanos

| Skill | Para qué |
|---|---|
| **`itdfw-db-models`** | modelos definidos en la BD — y por qué comparten base si los sites comparten `mongoURL` |
| **`itdfw-fwplugin`** | qué es un plugin de los que van en `plugins` |
| **`itdfw-front-app`** | el CLI del front (`-c`/`-C`, `devHost`) y la cascada del front |
| **`itdfw-models`** | dónde vive un modelo según `documentRoot` (DEFAULT vs site) |
