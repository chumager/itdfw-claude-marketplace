# What only the owner can do goes FIRST: the product does not advance until he does it

A product with an outside date (sold, with a launch day) lists, before any implementation, the tasks only the owner
can do: signatures, validations with a provider, accounts, contracts, a TDD he must close. They block the product.

| Moment | What is done |
|---|---|
| before implementing | the PMO (or `Comercial`, for a product on sale) lists the owner's tasks, in order, each with a date, in the portfolio as `pendiente --go` or `--pregunta` |
| one of them is open | the work that hangs from it does not start: strike until he does it. Work that does not depend on it goes on |
| every day | `Comercial` asks him for the first open one, alone; the next is not shown until the previous closes |
| he answers "later" | it does not count as an answer: the task stays open and blocking |

- 🔴 The date of a product comes from outside (the customer, the sale), never from the list of what is missing: the
  list is prioritized to fit the date, not the date stretched to fit the list.
- 🔴 The owner's tasks are the **critical path** of the pipe, with their priority set like any task. A request
  to a provider left a day or two can expire silently and has to be redone from zero.
- 🔴 An extension of the date is for fixing what fails in real use, never for adding something new.

Complements `cartera`, slice 1 (skill `tdd-narrativo`) and `produccion-vale-mas-que-dev`.
