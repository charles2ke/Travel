# Contributing

Use Node.js 24.15 or later in the Node 24 release line. Run `npm ci`,
`npx playwright install chromium`, `npm run lint`, `npm test` and
`npm run test:smoke` before opening a pull request. CI uploads coverage and
browser screenshots. Do not commit credentials or generated test artifacts.

## Releases

Document user-facing changes in `CHANGELOG.md` under Unreleased. After review
and successful CI, maintainers can move those entries to a dated version, update
the package version and lockfile with `npm version`, and tag the release.
GitHub Pages deploys the successful main-branch CI commit. `npm ci` reproduces
the locked dependency installation; the zip package is not byte-reproducible
because file timestamps and zip tooling can vary.
