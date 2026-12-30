# travel

[![Sponsor](https://img.shields.io/badge/Sponsor-charles2ke-ea4aaa?logo=githubsponsors)](https://github.com/sponsors/charles2ke)

> Explore.. Dream.. Discover..

## 🌐 Live site

👉 **[https://charles2ke.github.io/travel/](https://charles2ke.github.io/travel/)**

[![View the live site](https://img.shields.io/badge/View%20the%20live%20site-1985ff?style=for-the-badge&logo=githubpages&logoColor=white)](https://charles2ke.github.io/travel/)

Trip plans, travel map and public transport guide, available offline.

## Pages

- [US East Coast 2026](trips/us-east-coast-2026.html) — Ten days by plane and train from Dublin to New York, Washington DC and Boston. 23 May 2026 – 1 Jun 2026, with maps, bookings, calendar and print view.
- [US East Coast Itinerary](us-east-coast-itinerary-day6-rebalanced-museum.html) — Explore a detailed travel guide through the historic landmarks and vibrant cities of America's East Coast.
- [Tito's Travel Map](titos_travel_map_progress_with_cities.html) — Track Tito's adventures across the globe with an interactive travel map and city progress updates.
- [Public Transport Guide](public-transport.html) — Metros, trains, buses and ferries for every country, with practical tips for getting around.
- [Travel Statistics](travel-stats.html) — Countries and cities visited so far, counted by continent, country and year.
- [Weekend from Dublin](weekend-from-dublin.html) — Turn a destination and flight times into a ready-to-use AI prompt for a two-night city break.

## Project structure

```
├── index.html                               Entry point / page index
├── public-transport.html
├── titos_travel_map_progress_with_cities.html
├── travel-stats.html
├── us-east-coast-itinerary-day6-rebalanced-museum.html
├── weekend-from-dublin.html
├── assets/                                  Styles, scripts, icons and share image
├── calendars/                               Generated .ics files
├── data/trips/                              Trip data: one JSON file per trip
├── serve.json                               Local server settings
├── skills/                                  AI skill for planning weekends from Dublin
├── sw.js                                    Offline support (service worker)
├── trips/                                   Generated trip pages
└── tests/
    ├── itinerary.test.js
    ├── port-config.test.js
    ├── site-scripts.test.js
    ├── smoke.spec.js
    ├── transport.test.js
    ├── trip-library.spec.js
    ├── trip-library.test.js
```

## Add a trip

Copy `data/trips/_template.json` to `data/trips/<trip-id>.json` and fill it in.
The build generates the trip page with sketch maps, bookings, budget, print view
and calendar files, and adds it to the home page, search, sitemap and offline
cache. See the [trip data guide](data/trips/README.md) for every field.

This repository is public: never commit booking references or other private
details. References typed into a trip page stay in that browser.

## Offline use

The first visit saves the site for offline use. Links to other sites, live weather
and photos still need a connection, and so does the interactive map until
it has been opened online a second time.

## Weekend from Dublin skill

[skills/](skills/README.md) contains an AI prompt for planning a two-night Schengen
city break from Dublin. The [planner page](weekend-from-dublin.html) fills in your
details and copies the finished prompt.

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
| `npm run build` | Generate trip pages, calendars, search index, sitemap and offline cache list |
| `npm run check:links` | Check links and "last verified" dates (`-- --internal` skips external sites) |
| `npm test` | Run Jest unit tests with coverage |
| `npm run test:smoke` | Run Playwright smoke tests (Desktop Chrome, Tablet Chrome, Mobile Chrome) |
| `npm run test:all` | Run all tests (Jest + Playwright) |
| `npm run package` | Package site files into site-package.zip |
| `npm run serve` | Serve pages locally at http://localhost:1985 |
| `npm run lint` | Lint JavaScript source, tests and tooling |

## Testing

- **Unit tests** (Jest): `tests/itinerary.test.js`
- **Unit tests** (Jest): `tests/port-config.test.js`
- **Unit tests** (Jest): `tests/site-scripts.test.js`
- **Unit tests** (Jest): `tests/transport.test.js`
- **Unit tests** (Jest): `tests/trip-library.test.js`
- **Smoke tests** (Playwright): `tests/smoke.spec.js` — Desktop Chrome, Tablet Chrome, Mobile Chrome
- **Smoke tests** (Playwright): `tests/trip-library.spec.js` — Desktop Chrome, Tablet Chrome, Mobile Chrome

## CI / CD

| Workflow | Trigger | Description |
|---|---|---|
| Auto Create PR | push to non-`main` branches | Opens a draft PR to `main` if one doesn't already exist |
| CI | push / PR (all branches) | Runs lint, npm audit, Jest, Playwright and packages the site |
| Content check | weekly, or manual dispatch | Fails on broken links; warns about unverified or old content |
| Deploy to GitHub Pages | successful CI on `main`, or manual dispatch | Publishes static files to Pages |
| Update README | push to `main` | Rebuilds the generated pages and this file from the current codebase |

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
