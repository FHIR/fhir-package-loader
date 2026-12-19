As of 2026-12-19

## Deferred major upgrades

- `@types/node` 22.20.8 → 26.6.12. Keep types aligned with Node 22 until the project drops support for it.
- `typescript` 6.0.3 → 7.1.2. Wait for TypeScript 7 peer support in typescript-eslint, ts-jest and jest-mock-extended.

## Temporary development dependency overrides

These overrides cross major versions to address npm advisories in Jest and coverage tooling. Remove each override when its parent resolves a patched version on its own. Verify with `npm ci`, `npm ls glob minimatch`, `npm audit` and `npm run check`.

- `glob` 14.0.9 replaces 13.x under `@jest/reporters`, `jest-config` and `jest-runtime`, and 10.x under `test-exclude`. The [ignore pattern fix](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) requires 14.0.6 or later.
- `minimatch` 11.0.19 replaces 10.x under `test-exclude`. The [escaping fix](https://github.com/advisories/GHSA-c859-jr93-m5j4) requires 11.0.8 or later on this path.
