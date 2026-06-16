# AGENTS.md

## Cursor Cloud specific instructions

### Repository state
- This is currently a **placeholder Node.js repository** (`package.json` name `mobile`). It contains no application source code, no dependencies, and no real tooling yet.
- Runtime: Node.js v22 + npm (already available in the environment).

### Setup / run / test / build
- Setup: `npm install` (this is the registered startup update script). With no dependencies declared it only generates a `package-lock.json`.
- Tests: none defined. `npm test` intentionally fails with `Error: no test specified` (the default stub script). This is expected until real tests are added.
- Lint / build / run: not defined yet — there is no entrypoint (`index.js` referenced in `package.json` does not exist) and no `dev`/`build`/`lint` scripts.

### Notes for future agents
- There is nothing to run or demonstrate end-to-end until application code is added. When code is introduced, update this section with the real run/test/build/lint commands.
