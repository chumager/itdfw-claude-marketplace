# A push is a doorbell: the content ALWAYS stays in the session's chat

The push does not stay in the session, only in the notification. The owner sees who called him and goes into that chat: if there is nothing there, he lost it.

- Push: one line, only to call attention ("CTO: I need your GO on captcha").
- Full corpus (what I need, what he has to decide or write): in the final message of the chat, before or together with the push.
- Never a push with information that is not also in the chat.
- 🔴 **Exception: a push that already says everything.** If the line is the whole message ("Toca tanda. Responde Voy"),
  or the detail already lives somewhere he looks ("Tienes tareas pendientes en el tablero"), it is not repeated in the
  chat: the turn ends with `[listo]` alone, which the `sala-limpia` mod does not draw. The chat is for what does not
  fit in a notification.
- 🔴 **The error is the reverse**: a long push (a paragraph in the notification) and nothing in the chat.
- 🔴 **`Not sent — this terminal is active` is not believed nor reported.** The harness misreads who is in front of the
  terminal, and a push answered that way has reached the phone. The push is sent whenever it is due, whatever the presence
  reading says, and the turn ends as if it had gone out: no "the push did not go out" in the chat.

Complements `jcmunoz-pregunta`.
