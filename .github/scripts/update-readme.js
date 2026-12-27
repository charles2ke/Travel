#!/usr/bin/env node
'use strict';

/**
 * update-readme.js
 *
 * Generates README.md from the current state of the repository.
 * Run directly:  node .github/scripts/update-readme.js
 * Run via CI:    see .github/workflows/update-readme.yml
 */

const fs   = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');

// ── helpers ───────────────────────────────────────────────────────────────────

/** Extract <a href="...">title</a> pairs from index.html */
function extractPages() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf-8');
  const pages = [];
  const re = /<a\s+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    pages.push({ href: m[1].trim(), title: m[2].replace(/\s+/g, ' ').trim() });
  }
  return pages;
}

/** Read package.json */
function readPkg() {
  return JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'));
}

/** List files in a directory (relative to ROOT), filtered by extension */
function listFiles(dir, ext) {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) return [];
  return fs.readdirSync(abs)
    .filter(f => !ext || f.endsWith(ext))
    .sort();
}

/** HTML files at the repo root */
function rootHtmlFiles() {
  return fs.readdirSync(ROOT)
    .filter(f => f.endsWith('.html'))
    .sort();
}

// ── README generation ─────────────────────────────────────────────────────────

const DEFAULT_LIVE_URL = 'https://charles2ke.github.io/travel/';

const SCRIPT_LABELS = {
  test:          'Run Jest unit tests with coverage',
  'test:smoke':  'Run Playwright smoke tests (Desktop Chrome, Tablet Chrome, Mobile Chrome)',
  'test:all':    'Run all tests (Jest + Playwright)',
  package:       'Package site files into site-package.zip',
  serve:         'Serve pages locally at http://localhost:1985',
  lint:          'Lint JavaScript source, tests and tooling',
};

function generateReadme() {
  const pages     = extractPages();
  const pkg       = readPkg();
  const testFiles = listFiles('tests');
  const htmlFiles = rootHtmlFiles();

  const pageLines = pages
    .map(p => `- [${p.title}](${p.href})`)
    .join('\n');

  const scriptRows = Object.entries(pkg.scripts || {})
    .map(([k, _]) => {
      const cmd  = k === 'test' ? '`npm test`' : `\`npm run ${k}\``;
      const desc = SCRIPT_LABELS[k] || pkg.scripts[k];
      return `| ${cmd} | ${desc} |`;
    })
    .join('\n');

  const nonIndexHtml = htmlFiles
    .filter(f => f !== 'index.html')
    .map(f => `├── ${f}`)
    .join('\n');

  const testLines = testFiles
    .map(f => `    ├── ${f}`)
    .join('\n');

  const unitTests  = testFiles.filter(f => f.endsWith('.test.js'));
  const smokeTests = testFiles.filter(f => f.endsWith('.spec.js'));

  const liveUrl = pkg.homepage || DEFAULT_LIVE_URL;

  return `# travel

> Explore.. Dream.. Discover..

## 🌐 Live site

👉 **[${liveUrl}](${liveUrl})**

[![View the live site](https://img.shields.io/badge/View%20the%20live%20site-1985ff?style=for-the-badge&logo=githubpages&logoColor=white)](${liveUrl})

${pkg.description}.

## Pages

${pageLines}

## Project structure

\`\`\`
├── index.html                               Entry point / page index
${nonIndexHtml}
├── assets/
│   ├── css/styles.css
│   └── js/script.js
└── tests/
${testLines}
\`\`\`

## Getting started

Use Node.js 24.15 or later in the Node 24 release line.

\`\`\`bash
npm ci
npx playwright install chromium
npm run serve   # opens http://localhost:1985
\`\`\`

## Architecture and configuration

This is a static HTML, CSS and browser JavaScript site, published on GitHub
Pages. There is no application server, database, authentication or runtime
environment-variable configuration. The map and some page assets depend on
third-party services; browser smoke tests deliberately block external requests.
Never put credentials in the site: all published files are public.

## Scripts

| Command | Description |
|---|---|
${scriptRows}

## Testing

${unitTests.map(f => `- **Unit tests** (Jest): \`tests/${f}\``).join('\n')}
${smokeTests.map(f => `- **Smoke tests** (Playwright): \`tests/${f}\` — Desktop Chrome, Tablet Chrome, Mobile Chrome`).join('\n')}

## CI / CD

| Workflow | Trigger | Description |
|---|---|---|
| Auto Create PR | push to non-\`main\` branches | Opens a draft PR to \`main\` if one doesn't already exist |
| CI | push / PR (all branches) | Runs lint, npm audit, Jest, Playwright and packages the site |
| Deploy to GitHub Pages | successful CI on \`main\`, or manual dispatch | Publishes static files to Pages |
| Update README | push to \`main\` | Regenerates this file from the current codebase |

Automatic deployments use the exact commit from a successful CI run. Manual
deployments run unit tests only; use the normal PR and CI process for releases.
To preview changes, run the local server; no separate hosted staging environment
is configured. GitHub Pages hosts production. See [CONTRIBUTING.md](CONTRIBUTING.md)
for release steps and [SECURITY.md](SECURITY.md) for reporting vulnerabilities.

## Readiness and operational limits

- Dependencies are locked with \`npm ci\`, audited in CI at high severity and
  updated by Dependabot. Moderate development-tool findings can remain; review
  \`npm audit\` and remove compatibility overrides when upstream fixes permit.
- GitHub's repository-managed CodeQL default setup scans the project; repository
  administrators should monitor its alerts and keep the setup enabled.
- Tests cover core interactions; the coverage report is a CI artifact. The
  offline browser tests do not validate third-party services or the live map.
- Authentication/authorization, server-side input validation, structured server
  logs, metrics, health checks, error tracking, server timeouts, retries and
  graceful shutdown are N/A: this repository has no application backend. Browser
  inputs still need safe handling, and availability/monitoring are responsibilities
  of the hosting and external-service operators.
- No application secrets or environment variables are required. Repository
  administrators should enable secret scanning and push protection, review
  historical commits and configure branch protection; these settings and a clean
  history cannot be verified solely from this repository.
- A load test and hosted staging environment are not configured. Assess these
  with the hosting provider before relying on the site for production traffic.

---

_This README is automatically regenerated on every push to \`main\`._
`;
}

// ── main ──────────────────────────────────────────────────────────────────────

const content = generateReadme();
fs.writeFileSync(path.join(ROOT, 'README.md'), content, 'utf-8');
console.log('README.md updated.');
