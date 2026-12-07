# An FW config NEVER opens a security hole: what is dangerous is DENIED, fixed in the code

A configuration key may turn on conveniences, but never open something that allows harming third parties (redefining content, writing other people's data, bypassing the AAA). That stays denied in the code, with no key, even if the customer asks.

- Customer assigns a function wrongly in a profile (AAA) → the customer's hole. A config of ours enables something dangerous → **ours**.
- When designing or reviewing a config: *with this key, can an anonymous user or one without permission change what another sees?* If so, the capability goes through the AAA (an assignable function), not config.
- One found in a TDD, plugin or review is an immediate DENIED: HIGH finding, no discussion.
- HTML sanitizing does not cover this (an `https` link to a fake site is valid HTML).
- A model an admin can edit is not a config: the profile decides (`el-plugin-entrega-la-herramienta`).
