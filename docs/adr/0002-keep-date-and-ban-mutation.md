# 2. Keep `Date` for now and lint against mutating it

Status: Accepted (2026-12-13), revisit when stable Safari ships Temporal

## Context

Time logs hold native `Date` objects, which are mutable and shared between
objects and components. Temporal is immutable by design (issue #1272).

As of December 2026, Temporal is part of the language standard (TC39 Stage 4)
and ships in Chrome, Edge and Firefox. We could not confirm support in a stable
Safari release; see the [WebKit release notes](https://webkit.org/blog/). This
app is used on phones, so iOS would most likely need
`@js-temporal/polyfill`.

A migration would also touch storage (Dexie stores `Date` values natively, not
Temporal objects), the backup format and every date-fns call.

## Decision

Stay with `Date` and date-fns. ESLint rejects the `Date` mutator methods in
`lib/` and `pages/`.

## Consequences

- Accidental mutation fails the lint step instead of relying on convention.
- The rule matches by method name, so an unrelated `setTime()` or `setDate()`
  method would be rejected as well.
- When Temporal is available in all target browsers, start at the domain layer
  and convert at the storage and file boundaries.
