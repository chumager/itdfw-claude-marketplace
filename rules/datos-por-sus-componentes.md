# GOLDEN RULE: a data value goes through its component's logic; the painting is free

Every typed value (amount, date, duration, percentage, phone, RUT, HTML, file…) is displayed and edited with a component that **extends the core's business-logic base** for that type. Any layer may override the painting; what is forbidden is processing the data outside that base.

In a custom view: `renderGI` in `detail` mode with the component of its type (skill `itdfw-front-develop`), or a custom component extending the same base.

| Base | What is lost by skipping it |
|---|---|
| `ItdHtml` | the sanitizing (DOMPurify): XSS |
| `ItdCurrency` | the document's or field's currency and the visitor's locale, reactively |
| those with a VO | mask, essence validation, locale formatting, XLS and PDF |

Red flag: `Intl.`, `toLocaleString`, `toFixed` for money, `innerHTML`/`v-html`, or the text of a typed value assembled by hand → STOP. *Which core base has the logic of this type?* (See `fw-ya-lo-provee`.)
