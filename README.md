# travel

[![Sponsor](https://img.shields.io/badge/Sponsor-charles2ke-ea4aaa?logo=githubsponsors)](https://github.com/sponsors/charles2ke)

> Explore.. Dream.. Discover..

## 🌐 Live site

👉 **[https://charles2ke.github.io/travel/](https://charles2ke.github.io/travel/)**

[![View the live site](https://img.shields.io/badge/View%20the%20live%20site-1985ff?style=for-the-badge&logo=githubpages&logoColor=white)](https://charles2ke.github.io/travel/)

Tito & Kanika US East Coast trip itinerary.

## Pages

- [<div class="card-header"> <div class="card-icon">🗽</div> </div> <div class="card-body"> <div> <div class="card-title">US East Coast Itinerary</div> <p class="card-description">Explore a detailed travel guide through the historic landmarks and vibrant cities of America's East Coast.</p> </div> <span class="card-button">View Itinerary →</span> </div>](us-east-coast-itinerary-day6-rebalanced-museum.html)
- [<div class="card-header"> <div class="card-icon">🗺️</div> </div> <div class="card-body"> <div> <div class="card-title">Tito's Travel Map</div> <p class="card-description">Track Tito's adventures across the globe with an interactive travel map and city progress updates.</p> </div> <span class="card-button">View Map →</span> </div>](titos_travel_map_progress_with_cities.html)
- [<div class="card-header"> <div class="card-icon">🚆</div> </div> <div class="card-body"> <div> <div class="card-title">Public Transport Guide</div> <p class="card-description">Metros, trains, buses and ferries for every country, with practical tips for getting around.</p> </div> <span class="card-button">View Guide →</span> </div>](public-transport.html)

## Project structure

```
├── index.html                               Entry point / page index
├── public-transport.html
├── titos_travel_map_progress_with_cities.html
├── us-east-coast-itinerary-day6-rebalanced-museum.html
├── assets/
│   ├── css/styles.css
│   └── js/script.js
└── tests/
    ├── itinerary.test.js
    ├── port-config.test.js
    ├── smoke.spec.js
    ├── transport.test.js
```

## Getting started

Use Node.js 24.15 or later in the Node 24 release line.

```bash
npm ci
npx playwright install chromium
npm run serve   # opens http://localhost:1985
```

## Architecture and configuration

This is a static HTML, CSS and browser JavaScript site, published on GitHub
Pages. There is no application server, database, authentication or runtime
environment-variable configuration. The map and some page assets depend on
third-party services; browser smoke tests deliberately block external requests.
Never put credentials in the site: all published files are public.

## Scripts

| Command | Description |
|---|---|
| `npm test` | Run Jest unit tests with coverage |
| `npm run test:smoke` | Run Playwright smoke tests (Desktop Chrome, Tablet Chrome, Mobile Chrome) |
| `npm run test:all` | Run all tests (Jest + Playwright) |
| `npm run package` | Package site files into site-package.zip |
| `npm run serve` | Serve pages locally at http://localhost:1985 |
| `npm run lint` | Lint JavaScript source, tests and tooling |

## Testing

- **Unit tests** (Jest): `tests/itinerary.test.js`
- **Unit tests** (Jest): `tests/port-config.test.js`
- **Unit tests** (Jest): `tests/transport.test.js`
- **Smoke tests** (Playwright): `tests/smoke.spec.js` — Desktop Chrome, Tablet Chrome, Mobile Chrome

## CI / CD

| Workflow | Trigger | Description |
|---|---|---|
| Auto Create PR | push to non-`main` branches | Opens a draft PR to `main` if one doesn't already exist |
| CI | push / PR (all branches) | Runs lint, npm audit, Jest, Playwright and packages the site |
| Deploy to GitHub Pages | successful CI on `main`, or manual dispatch | Publishes static files to Pages |
| Update README | push to `main` | Regenerates this file from the current codebase |

Automatic deployments use the exact commit from a successful CI run. Manual
deployments run unit tests only; use the normal PR and CI process for releases.
To preview changes, run the local server; no separate hosted staging environment
is configured. GitHub Pages hosts production. See [CONTRIBUTING.md](CONTRIBUTING.md)
for release steps and [SECURITY.md](SECURITY.md) for reporting vulnerabilities.

## Readiness and operational limits

- Dependencies are locked with `npm ci`, audited in CI at high severity and
  updated by Dependabot. Moderate development-tool findings can remain; review
  `npm audit` and remove compatibility overrides when upstream fixes permit.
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

_This README is automatically regenerated on every push to `main`._
