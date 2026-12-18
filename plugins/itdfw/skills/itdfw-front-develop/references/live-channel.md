# Escuchar el canal de avisos en vivo — detalle

> Core ≥ 7.18.0 con back que ofrezca `GET /APP/sse/channel.sse`. Cómo publica el back: `itdfw-api-system` →
> `references/live-channel.md`.

El core abre **una** conexión por navegador al iniciar sesión y la cierra al salir. Un componente no abre la suya: escucha
el bus global.

```jsx
/* global globalEmitter */
export default {
  created() {
    globalEmitter.on("live:miPlugin/listo", this.onListo);
    globalEmitter.on("live-channel:ready", this.recheck);   // el canal (re)abrió: mira el estado de nuevo
  },
  beforeDestroy() {   // en Vue 3, beforeUnmount
    globalEmitter.off("live:miPlugin/listo", this.onListo);
    globalEmitter.off("live-channel:ready", this.recheck);
  },
  methods: {
    onListo(data) { if (data?.id === this.id) this.load(); },
    recheck() { this.load(); }
  }
};
```

- Un aviso `{topic, data}` llega como `live:<topic>` con su `data`. Un mensaje que no es `{topic, data}` se ignora.
- 🔴 **Es una pista.** Sin historia ni reenvío: un aviso perdido durante un corte no vuelve. Por eso `live-channel:ready`
  existe: al reabrir, quien espera algo vuelve a pedir el estado por su camino normal. La pantalla tiene que funcionar sin
  el canal.
- Global `liveChannel`: `status` es `closed`, `connecting`, `open` u `off` (el back no lo ofrece: `SSE: false` o 404; no
  insiste hasta el próximo login). Tras un 502 al reconectar reintenta a los 5 s, doblando hasta 60 s.
- Varias pestañas comparten la conexión: la que tiene el Web Lock la abre y reparte los avisos por `BroadcastChannel`;
  cuando se cierra, otra toma el relevo. Un logout en una pestaña cierra el canal en todas. Sin `navigator.locks` (un
  navegador viejo, o una página que no es contexto seguro, como http sin `localhost`) cada pestaña abre la suya.
- `auth/logout` emite `auth:ending` cuando el back ya cerró la sesión.
- El `$sse` de un componente (una conexión por URL) sigue para flujos propios de una pantalla, como el progreso de una
  tarea larga; un aviso para una persona va por el canal único.
