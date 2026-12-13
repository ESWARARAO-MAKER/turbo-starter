# ADR 0001: pin TypeScript 6.0, ESLint 10

Date: 14 Dec 2026. Status: accepted.

**Context.** The registry's latest TypeScript is 7.0.2, but `typescript-eslint` 8.75 and `eslint-config-next` 16.5 both declare support for TypeScript `>=4.8.4 <6.1.0`. ESLint 9.39.5 is marked deprecated, so ESLint 10 is used.

**Decision.** Pin `typescript` to 6.0.3 in every package. Revisit when `typescript-eslint` supports 7.

**Rejected.** TypeScript 7: lint rules would run on an unsupported compiler. Dropping typescript-eslint: loses the type-aware rules.

**Check.** `pnpm turbo run lint typecheck test build` passes with this set (12 of 12 tasks).

## Addendum: tsx 4.23.15

pnpm 12 rejects lockfile entries published within its minimum release age (one day by default), a protection against freshly published malicious versions. `tsx` 4.23.16 was under a day old, so CI refused it. Pinned to 4.23.15. The policy stays on.
