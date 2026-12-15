# Por qué cada cosa va donde va: niveles, plugins importados y tenants aislados

> El contrato corto vive en `SKILL.md`; aquí está el detalle.

## Nivel 1 o nivel 2: los ejemplos y la Config crítica

**Los dos ejemplos que fijan el criterio:**

- **`Zones`** → va en el **archivo**. Es un plugin **estructural**: define cómo se filtran las queries de
  todo el sistema. Si no está desde el arranque, no tiene cómo polutar el sistema de queries — llega tarde.
  🔴 **Apagarlo en un deploy mono-zona NO es `Zones: false`**: el motor hace `pluginOptions[name] || undefined`,
  así que `false` se vuelve "sin options" y el plugin (GLOBAL) corre con defaults. La perilla está adentro del
  plugin: `Zones: {zoneOptions: false}` → `zones.js` retorna antes de tocar el schema.
- **`Currency`** → va en el **nivel 2**. Un deploy arranca perfectamente sin saber su moneda; la necesita
  recién cuando alguien opera plata. Por eso un deploy que opera plata tiene su configuración de moneda **y no está en
  el yaml**: subió a nivel 2, con su `configDefinition`.

🔴 **El nivel 2 no es "el otro lugar donde poner cosas"**: es parte del flujo de operación del sistema —
cómo cada pieza declara sus propias necesidades. Un plugin que necesita config del usuario registra su
`configDefinition` y listo; no ensucia el archivo de arranque de nadie.

🔴 **Una Config CRÍTICA se registra con `level` bajo, de preferencia <= 100**: `setConfigDefinition(name, schema,
{level: 0})`. Crítica es todo lo que permitiría mal uso de la plataforma a un admin: api keys, credenciales de validadores
externos, cuentas bancarias o de pago, secretos de firma. Un admin no es el dueño: darle eso es darle al cajero acceso
a las cámaras del local. El `level` decide quién la ve y quién la edita; `send: false` dentro de la definición **no**
la protege. Sin `level` queda en 10000 y la ve cualquiera con lectura sobre Config. El documento copia el `level` (y
`private`) de la definición en cada guardado: cambiar la definición se aplica en el próximo guardado del documento.
Quién ve una config son tres capas que se cruzan (AAA del perfil, `level` y `canOverride`): tabla en `itdfw-models`
→ [config-driven.md](../../itdfw-models/references/config-driven.md). Se prueba en dos tiempos: con el
usuario en level 0 se ve y se edita; con level 100 no aparece en `tableData` ni se puede modificar.

⟹ Si te ves agregando al archivo algo que el servicio no necesita para levantarse, va en nivel 2.

## Por qué `.itdfw.js` es JS (y por qué eso importa)

**Primero: porque ahí va CÓDIGO.** No es un archivo de valores con otra sintaxis — permite calcular,
condicionar y declarar funciones (ver `fastResponse` más abajo). Puede exportar un objeto o una función
(async incluida, si necesita resolver algo antes de entregar la config).

**Segundo: por la RESOLUCIÓN de los plugins.** Se declaran como **módulos importados**, no como nombres:

```js
// <documentRoot>/DEFAULT/.itdfw.js
import Config from "@chumager/itdfw-plugin-config";
import Chile from "@chumager/itdfw-plugin-chile";
import Financial from "@chumager/itdfw-plugin-financial";

export default {
  plugins: [Config, Financial, Chile()]   // Chile() = plugin parametrizable
};
```

## El secreto que es la identidad del site

🔴 **Un secreto que es la IDENTIDAD del site** (el par VAPID del push, la llave de firma de sus tokens) es igual en
toda máquina donde corra el site: por la prueba de arriba no es del ambiente. Dónde va lo decide **cada deployer**:
en el `.itdfw.js` viaja con el site (menos configuración de máquinas, pero lo ve todo el que tenga el git o el tar);
en `/etc` no queda en el repo (pero hay que copiarlo a cada máquina). El plugin lo lee con `configGet` y anda en los
dos lugares; no se le impone uno.

## Por qué un nombre en texto no se puede resolver

🔴 **Un nombre en texto no se puede resolver, y no es un problema de sintaxis.** Al consumidor le llega el
**merge ya hecho** — perdió de qué archivo vino cada entrada. Entonces `"mi-plugin"` ¿contra qué
`node_modules` se resuelve? Ni el `DEFAULT/` ni la carpeta del site están en el scope de importación de
quien recibe la config. La referencia queda huérfana.

Con un import, **la resolución ocurre donde se declara**: el `.itdfw.js` de DEFAULT resuelve contra su
propio contexto, el del site contra el suyo, y al merge llega un objeto ya resuelto. El import se lleva su
contexto consigo; el string lo pierde justo en el merge.

⟹ Y peor con el yaml de `/etc`: está **fuera del `documentRoot`**, así que desde ahí no hay contexto de
resolución posible. Por eso los plugins se declaran en el `.itdfw.js`, no en el archivo central.

## Aislar los tenants de un SaaS

🔴 **Así se aíslan los tenants de un SaaS: una BD por tenant, no zones**. Misma réplica, una
base por tenant, cada una con **su propio usuario de Mongo**, con permiso solo sobre su base. Un usuario administrador
del cluster crea esos usuarios, y ningún site usa el usuario de poder total. Así nadie ve ni entra a otra base, y lo
que un tenant haga en la suya solo alcanza sus datos. Zones (varios tenants en una misma BD) es para el servicio que
necesita una vista sobre todos los tenants a la vez; se decide por servicio y va apagado por omisión (`Zones:
{zoneOptions: false}`, arriba). Superficie de ataque completa: skill `tdd-narrativo` §2g.
