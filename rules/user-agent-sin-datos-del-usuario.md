# A site that asks for contact in the User-Agent receives a generic one, never the owner's email

If an external service demands identification (email, name or contact URL in the `User-Agent` or a `From` header) to answer an automated client, give a generic one:

```
User-Agent: itdfw-agent/1.0 (+https://example.invalid/contact)
```

- 🔴 **Never** the owner's email, name or username, nor anything from his account, even if the site asks explicitly or rejects the request without it.
- If the generic one is not enough, ask the owner what to hand over; do not decide for him.
- Applies to `curl -A`, `fetch` in a script, a header built by hand and whatever an agent does on his behalf.
