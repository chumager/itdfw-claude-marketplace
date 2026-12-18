# Canal de avisos en vivo (`pool.live`) — detalle

> Back ≥ 7.13.0 y core ≥ 7.18.0. El lado del componente que escucha está en `itdfw-front-develop` →
> `references/live-channel.md`.

## Qué es

Un único flujo de eventos por persona con sesión: `GET /APP/sse/channel.sse` (con `Accept: text/event-stream`; sin él,
406). El core del front lo abre solo al iniciar sesión y lo cierra al salir. La punta cuelga la conexión de dos canales que
calcula ella misma, el de la persona (`model`, `_id`) y el del site, y entrega avisos `{topic, data}` en el evento `message`.
También manda `ready` una vez y un comentario `heartbeat` cada 30 s. De la query no lee canal, topic ni id.

🔴 **Un aviso es una pista, no una entrega.** No hay historia, ids ni reenvío: quien no tenga la conexión abierta se lo
pierde. Solo acelera; el camino normal de quien escucha (pedir el estado) tiene que existir siempre.

## Cómo publica un plugin

```js
// desde cualquier worker; req.live es el mismo pool.live
await req.live.toUser(doc.creationUserModel, doc.creationUser, "miPlugin/listo", {id: String(doc._id)});
await pool.live.toSite("miPlugin/version", {version: 3});
```

| Función | A quién | Qué lleva |
|---|---|---|
| `toUser(model, id, topic, data)` | todas las conexiones abiertas de UNA persona (todas sus pestañas, cualquier worker). El modelo va en el nombre porque un `_id` es único por colección, no entre modelos | lo que depende de quién lee |
| `toSite(topic, data)` | todas las conexiones abiertas del site | 🔴 lo lee cualquier persona con sesión: solo pistas sin contenido (`{version}`, `{changed: true}`) |

- `topic` lo elige quien publica; la convención es `<plugin>/<hecho>`. El canal no lo interpreta ni filtra.
- `data` es un JSON chico, de hasta 4 KB: uno más grande se descarta entero (no se corta) y uno ausente viaja como `null`.
- Las dos funciones **nunca lanzan ni rechazan**: un aviso que no sale es un `Log.warn`. Un aviso nunca puede hacer fallar la
  operación que lo dispara (un cobro, un guardado).
- Llave `SSE` (site o raíz, `true` por omisión): con `false` la punta no existe (404) y `pool.live` resuelve sin avisar a
  nadie. El plugin no pregunta.

## 🔴 Seguridad: los avisos viajan por un hub propio

`pool.live` publica en un hub aparte de `pool.hub`, en su propio canal de pub/sub (`<site>-live`). Una punta que suscribe a un
**nombre de canal que manda el cliente** (como `<Model>.sse?channels=`) solo alcanza `pool.hub`, así que nadie puede pedir el
canal de otra persona y leer sus avisos.

- Se publica con `pool.live`, nunca a mano por `pool.hub` con un nombre `live:...`: eso ya no llega al canal.
- `pool.live.listen` existe solo para la punta del canal. No es una vía para escuchar a otra persona ni un canal elegido.
- Una punta propia que suscribe a canales por nombre del cliente nunca debe dejar pasar datos de otra persona por ese nombre.
