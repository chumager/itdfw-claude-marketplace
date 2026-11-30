# Autenticación y registro de un modelo nuevo — detalle

> Movido sin cambios desde `SKILL.md` (reordenamiento por tamaño). El contrato corto vive en `SKILL.md`; aquí está el detalle y los casos.

## Autenticación de un modelo nuevo (autenticable = clon de User)

**🔴 Premisa: NO se implementa NADA de auth para un modelo nuevo.** Si un modelo es **autenticable**
(sus instancias se loguean) se declara como **clon de User** (`User.safeClone(...)`). Con eso hereda
TODO el aparato de auth del back, gratis y sin una línea nueva:
- `authForm.json` — genera el form de login según `{model, option}`.
- `checkLogin.json` — valida credenciales, puebla sesión, devuelve `userData` + `link` (página del perfil).
- `recovery.json` — recuperación de contraseña.
- 🔴 **Dejar logueada a una cuenta recién creada** (una invitación o un alta con contraseña en el mismo form): la punta
  que la crea NO abre la sesión. `POST checkLogin.json` es el único lugar que la escribe. Cuando la punta responde
  200, el front hace ese POST con `{modelAuth, username, password}` que la persona acaba de escribir, con el CSRF
  normal y sin pasar por la pantalla de login. Copiar en la punta las líneas que escriben `req.session` la deja fuera
  el día que la apertura de sesión cambie.
- **Límite de intentos por IP con 429:** el FW no lo trae. El limitador del server cuenta pedidos idénticos en vuelo,
  no intentos. Contra el abuso de una punta anónima con un token secreto está el captcha del core
  (`Model.assertCaptcha(req)`, llamable desde una punta libre).
- Los paths con `auth: "password"` (username/email/identidad) ya son las opciones de login.
- Perfil forzado (en `pre("validate")` el modelo asigna su perfil único — buscar por **`profileName`**
  camelCase (se verifica vía MCP `modelFields Profile`), NUNCA copiar `profile_name` snake de un corpus viejo).

### La frontera back↔front (zona gris)
El **back provee el flujo completo**; el **front solo lo activa con valores de store** (módulo `auth`):

| Valor (store `auth`) | Qué hace | Cómo se setea |
|----------------------|----------|---------------|
| `modelAuth` | Modelo a autenticar (default `"User"`) | `commit("auth/setAuthMode", {modelAuth: "Member"})` |
| `modelOption` | Método de login fijo → salta el select de "forma de autenticar" | mismo `setAuthMode`, `{modelOption: "email"}` |

**La pega del front es trivial (~5 min) y opcional**: basta setear esos valores de store **en cualquier
parte** (el botón Auth del nav ya dispara el flujo — no es obligatorio crear una vista ni una ruta
dedicada). Si se quiere una ruta/portal propio (ej. `/Member`), la ruta lleva **`meta: {redirect: true}`**
→ tras autenticar, el FW manda al socio al `link` (página principal) de su perfil. Las rutas "puerta"
(login/register/recovery/home) llevan ese meta; es polimórfico (cada perfil define su `link`).

### 🔴 Una vista que necesita sesión no hace ida y vuelta al login

Una vista con un flujo entrante que necesita sesión (la vuelta de un pago, el QR de un stand, un link de un
correo) **sabe a qué modelo pertenece**, y el modelo basta: sus opciones de autenticación ya están declaradas
y se consultan.
1. La vista declara su modelo de entrada: `commit("auth/setAuthMode", {modelAuth: "<Modelo>"})`.
2. Llama a sus puntas perfiladas. El **401** abre el login con ese modelo **sobre la misma URL** y, al entrar,
   los pedidos se reintentan solos (`$http`, trap 401 → `auth:correct`).
3. **Nunca** navega a `/auth`, **nunca** guarda un "siguiente" (sessionStorage, store) y **nunca** arma un
   `?redirect=`. El ciclo de autenticación ya está embebido: rehacerlo por fuera solo agrega estados.

Las puertas de `AuthRoutes` (y las rutas con `meta.redirect`) siguen siendo **entradas deliberadas**: alguien
que va a entrar, no una página que necesita sesión.

`forceLink` (state del store) es OTRO caso (DelegatedUser fuerza redirect al cambiar a modo delegado);
su branch en el store está comentado (deuda). Para login normal el mecanismo es `meta.redirect`.

> Detalle de cómo construir el MODELO autenticable (clon, perfil forzado, multitenant): ver
> Doc «principios-modelos» §1.

## Registro público de un modelo (registrable = clon de User + flag)

**🔴 Premisa hermana de la anterior: NO se implementan puntas de registro para un modelo nuevo.** Las
puntas globales YA existen (`User.options.API` key `register`, anónimas, nivel 2):
- `GET /APP/register.json?model=X` → `{form, specs}` (form filtrado por contexto register).
- `POST /APP/register.json?model=X` → `FWregister` → `setData("register")` → `pickRegister` filtra el body.

Para hacer registrable un modelo (que DEBE ser clon de User):
1. **`registrable: true`** en sus schema options — gate ESTRUCTURAL de la punta (no AAA; el QS no puede
   volver registrable a un modelo que no lo es). User NO la lleva (internos, sin registro público).
2. Campos propios que el registrante no debe tocar → `hidden:["register"]` (los de User ya vienen
   blindados de la raíz).
3. Front: ruta `{path:"/Register", component:"Register", props:{authModel:"X"}}` — **SIN `meta.model`**
   (activaría el shell → pide help AAA-gated → 401 en anónimo → login indebido). La vista resuelve
   `props.authModel ?? store.auth.modelAuth` (frontoffice usa el store; landing pasa el prop). La vista
   `Register` (core/views) es sobrecargable por cascade; monta `ItdRegister` (core/components) que consume
   `getRegisterForm()`/`setRegister({data})` de BackEnd.js (model del closure, sin argumento).

**CSRF normal** (el front manda token como checkLogin) — `skipCSRF` NUNCA para forms de browser.
**Anti-vestigio**: register como CRUD del modelo (child Register en setRoute, espejos formRegister,
`case "register"`) ya no existe — si aparece en un corpus viejo (código legacy), NO imitarlo.
Capas pendientes del flujo: verificación de correo (doble opt-in, patrón recovery) + captcha (Config).

> Enseñanza completa: doc «principios-modelos» §6.
