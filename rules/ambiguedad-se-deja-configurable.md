# A business ambiguity is not decided: it is asked about and left configurable

When a TDD or design reaches something where we do not know how the customer wants it (who absorbs a fee, how VAT is charged, who issues the receipt):

1. **Ask**, marking it as ambiguous.
2. **Design it as configuration**: name the possible paths; which applies is chosen without touching code. If the paths are cheap, implement all of them.
3. **If it is expensive**, implement a single path, still behind the configuration.

- In ITDFW, configuration is usually a field of the model that the owner edits (event, site), not a key of the deploy config.
- 🔴 **A catalog the business can grow is data, never fixed in code** (currencies, bottle sizes, product types): no schema enum, no hard-wired value. It goes to the runtime Config (skill `itdfw-deploy-config`, level 2) or to a model. An enum stays only for states where the code decides the path. Litmus: *if a new value shows up, do we have to release?*
- If an option opens a security hole, it is not configurable (`config-nunca-abre-un-hoyo`).
- What is not ambiguous gets decided (`disyuntiva-se-documenta-y-se-hace`).
