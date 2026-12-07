# Closing means the COMPLETE SUITE against the REAL thing, never "the last case passed"

Before saying "green", "closed" or "you can test": the entire suite of the branch the change touches, against the real system. No foreign layer is right until it is measured against the real thing, on its latest version.

## 1. The BRANCH that the change touches is run, in full

| Class (declared in the commit) | How it is recognized | Branch that is run |
|---|---|---|
| **harmless incremental** | new capability behind an option (opt-in) | the suites of the touched piece, with their new cases. Nothing else |
| **behavior change** | code someone already goes through (layout, inherited method, default, hook) | the module's suite and that of everything that inherits or calls it (core → NUI → plugins with a front) |
| **breaking change** | a signature, name or contract someone uses | all of them, and a notice to the sessions owning the consumers |

Tracing the branch, each answered with `rg`, the graph or `inventory affected`:
1. Incremental or does it change a definition?
2. Who uses it?
3. How (which part of what changed do they touch)?
4. On which scopes does it operate?
5. What changes in observable behavior? That is what gets verified.

Without evidence to answer them, the change moves up a class.

## 2. The real back is tested, not a double

Your own test server is good for level 0, but certifies nothing that depends on the real server (Express, nginx, browser): a 304, a header, a cache mode. That property has its case against the real deploy.

## When
While working, each change runs only the cases that prove it. The complete suite runs once, at delivery.

## Red flag
Reporting "green" with `-g "Q15"`, with the local harness, or "you can test" without the branch's N/N → STOP. The report carries the class, the branch (and what traced it) and the N/N. The other extreme, running everything by reflex, is not having traced the branch.
