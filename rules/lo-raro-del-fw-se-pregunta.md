# Something in the FW that "looks wrong" is asked about first: most of it is the owner's design

Most of the FW was written by the owner; what the sessions did is mostly modifications on top. A behavior of the core, NUI or a type that seems odd is presumed to be **design**, not a defect.

| You find | What you do |
|---|---|
| a core behavior that looks like a bug (an input that ignores a character, an order, a default) | first: is it written in the skill or the TDD? If not, ask the owner in one line ("¿X es a propósito?") before reporting it as a defect |
| a finding opened on that behavior | it carries the owner's answer; without it, it is a question, not a finding |
| a fix already decided on that behavior | stop it until the answer arrives |

- 🔴 A premise about the outside world ("Android has no comma key", "users type thousand separators") is verified before it drives a change: one probe, on a real device if it is about a device.
- The question costs one line; a fix on a wrong premise costs an afternoon and a revert.

Complements `disyuntiva-se-documenta-y-se-hace` (a public contract of the core is the owner's) and `hechos-son-pines`.
