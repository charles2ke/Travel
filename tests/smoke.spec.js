// @ts-check
'use strict';

/**
 * Playwright smoke tests — runs against every HTML page in the project.
 *
 * For each page and viewport (Desktop / Tablet / Mobile) the suite:
 *   1. Loads the page and verifies it renders without fatal errors
 *   2. Checks the page title
 *   3. Asserts key structural elements are visible
 *   4. Captures a full-page screenshot saved under screenshots/
 *
 * Additional itinerary-specific checks:
 *   - CSS is applied (accent colour is not the browser default)
 *   - Countdown timer text is populated (not the placeholder "--d --h")
 *   - Live clocks are populated (not "--:--:--")
 *   - All six main sections scroll into view without error
 *   - Theme toggle switches dark mode on and off
 *   - Day-card expand / collapse works
 *   - FAB navigation bar is visible and links are present
 *
 * Travel-map checks:
 *   - Progress stats count up to the same values the static page shows
 *   - With reduced motion the stats are final at once and nothing animates
 *   - Sections below the fold fade in when scrolled into view
 *   - Theme toggle switches dark mode off and on
 *   - Country details pane shows public transport info
 *
 * Public-transport guide checks:
 *   - Every country card renders and the result count matches
 *   - Search, region and transport-type filters narrow the list
 *
 * Screenshots are taken with reduced motion emulated so they show the settled
 * page rather than half-finished entrance animations.
 */

const { test, expect } = require('@playwright/test');
const path  = require('path');
const fs    = require('fs');

// ── Screenshot output directory ───────────────────────────────────────────────
const SCREENSHOTS_DIR = path.join(__dirname, '..', 'screenshots');
if (!fs.existsSync(SCREENSHOTS_DIR)) fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });

/** Derive a safe filename prefix from the Playwright project name */
function viewportLabel(testInfo) {
  return testInfo.project.name.toLowerCase().replace(/\s+/g, '-');
}

// ─────────────────────────────────────────────────────────────────────────────
// Page catalogue
// ─────────────────────────────────────────────────────────────────────────────
const PAGES = [
  {
    url:   '/',
    name:  'home',
    title: 'Tito Travel Pages',
  },
  {
    url:   '/us-east-coast-itinerary-day6-rebalanced-museum.html',
    name:  'itinerary',
    title: 'Tito & Kanika — US East Coast Itinerary',
  },
  {
    url:   '/titos_travel_map_progress_with_cities.html',
    name:  'travel-map',
    title: "Tito's Travel Map",
  },
  {
    url:   '/public-transport.html',
    name:  'public-transport',
    title: 'Public Transport Guide',
  },
  {
    url:   '/trips/us-east-coast-2026.html',
    name:  'trip-us-east-coast-2026',
    title: 'US East Coast 2026 — Trip plan',
  },
  {
    url:   '/travel-stats.html',
    name:  'travel-stats',
    title: 'Travel Statistics',
  },
  {
    url:   '/weekend-from-dublin.html',
    name:  'weekend-from-dublin',
    title: 'Weekend from Dublin',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Helper: block external network requests so tests don't depend on 3rd-party
// services (weatherwidget.io, Unsplash, Google Maps, etc.)
// ─────────────────────────────────────────────────────────────────────────────
async function blockExternalRequests(page) {
  await page.route('**/*', (route) => {
    const url = route.request().url();
    // Allow localhost (our server)
    if (url.startsWith('http://localhost') || url.startsWith('data:')) {
      route.continue();
    } else {
      route.abort();
    }
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Generic smoke tests — run for EVERY page × EVERY viewport
// ─────────────────────────────────────────────────────────────────────────────
for (const pg of PAGES) {
  test.describe(`${pg.name} — generic smoke`, () => {
    test.beforeEach(async ({ page }) => {
      await blockExternalRequests(page);
      await page.goto(pg.url, { waitUntil: 'domcontentloaded' });
    });

    test(`has correct title [${pg.name}]`, async ({ page }) => {
      await expect(page).toHaveTitle(pg.title);
    });

    test(`page body is not empty [${pg.name}]`, async ({ page }) => {
      const body = page.locator('body');
      await expect(body).not.toBeEmpty();
    });

    test(`no uncaught JavaScript errors [${pg.name}]`, async ({ page }) => {
      const errors = [];
      page.on('pageerror', (err) => errors.push(err.message));
      await page.waitForTimeout(500);
      // Filter out errors caused by deliberately blocked external scripts
      const realErrors = errors.filter(
        (e) => !e.includes('net::ERR_ABORTED') && !e.includes('Failed to fetch')
      );
      expect(realErrors).toHaveLength(0);
    });

    test(`full-page screenshot [${pg.name}]`, async ({ page }, testInfo) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.reload({ waitUntil: 'domcontentloaded' });
      const screenshotPath = path.join(
        SCREENSHOTS_DIR,
        `${pg.name}-${viewportLabel(testInfo)}-full.png`
      );
      await page.screenshot({ path: screenshotPath, fullPage: true, scale: 'css' });
      expect(fs.existsSync(screenshotPath)).toBe(true);
    });
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Per-viewport screenshots — every page × every viewport
// ─────────────────────────────────────────────────────────────────────────────
for (const pg of PAGES) {
  test.describe(`${pg.name} — viewport screenshots`, () => {
    test(`full-page screenshot [${pg.name}]`, async ({ page }, testInfo) => {
      await blockExternalRequests(page);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(pg.url, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(400); // let JS settle

      const vp = viewportLabel(testInfo);
      const screenshotPath = path.join(SCREENSHOTS_DIR, `${pg.name}-${vp}.png`);
      await page.screenshot({ path: screenshotPath, fullPage: true, scale: 'css' });
      expect(fs.existsSync(screenshotPath)).toBe(true);
    });
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Itinerary-specific smoke tests
// ─────────────────────────────────────────────────────────────────────────────
test.describe('itinerary — structural checks', () => {
  const URL = '/us-east-coast-itinerary-day6-rebalanced-museum.html';

  test.beforeEach(async ({ page }) => {
    await blockExternalRequests(page);
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);
  });

  // ── Navigation ─────────────────────────────────────────────────────────────
  test('sticky topbar / header is visible', async ({ page }) => {
    await expect(page.locator('header.topbar')).toBeVisible();
  });

  test('brand name is present in the topbar', async ({ page }) => {
    await expect(page.locator('.brand strong')).toContainText('US East Coast Itinerary');
  });

  test('days navigation menu button is present', async ({ page }) => {
    await expect(page.locator('#daysMenuButton')).toBeVisible();
  });

  test('theme toggle button is present', async ({ page }) => {
    await expect(page.locator('#themeToggle')).toBeVisible();
  });

  // ── Hero section ───────────────────────────────────────────────────────────
  test('hero h1 contains trip names', async ({ page }) => {
    await expect(page.locator('h1').first()).toContainText('US East Coast');
  });

  test('trip-status countdown is populated (not placeholder)', async ({ page }) => {
    const countdown = page.locator('#tripCountdownTop');
    await expect(countdown).not.toHaveText('--d --h');
  });

  test('New York live clock is populated (not placeholder)', async ({ page }) => {
    const clock = page.locator('#nyClockTop');
    await expect(clock).not.toHaveText('--:--:--');
  });

  test('Ireland live clock is populated (not placeholder)', async ({ page }) => {
    await expect(page.locator('#ieClockTop')).not.toHaveText('--:--:--');
  });

  test('India live clock is populated (not placeholder)', async ({ page }) => {
    await expect(page.locator('#inClockTop')).not.toHaveText('--:--:--');
  });

  // ── Day cards ──────────────────────────────────────────────────────────────
  test('all 10 day cards are present', async ({ page }) => {
    const cards = page.locator('.day-section');
    await expect(cards).toHaveCount(10);
  });

  test('Day 1 card has correct heading', async ({ page }) => {
    await expect(page.locator('#day1 h3')).toContainText('Arrival in NYC');
  });

  test('Day 4 birthday card is labelled correctly', async ({ page }) => {
    await expect(page.locator('#day4 h3')).toContainText('Birthday');
  });

  test('expand-all button opens every day card', async ({ page }) => {
    // Close all first to start from a known state
    await page.locator('#collapseAll').click();
    await page.waitForTimeout(200);
    await page.locator('#expandAll').click();
    await page.waitForTimeout(200);
    // All <details> should now be open
    const closedCards = await page.locator('.day-section:not([open])').count();
    expect(closedCards).toBe(0);
  });

  test('collapse-all button closes every day card', async ({ page }) => {
    await page.locator('#expandAll').click();
    await page.waitForTimeout(200);
    await page.locator('#collapseAll').click();
    await page.waitForTimeout(200);
    const openCards = await page.locator('.day-section[open]').count();
    expect(openCards).toBe(0);
  });

  // ── Theme toggle ───────────────────────────────────────────────────────────
  test('theme toggle adds dark class to body', async ({ page }) => {
    await page.locator('#themeToggle').click();
    await expect(page.locator('body')).toHaveClass(/dark/);
  });

  test('theme toggle removes dark class on second click', async ({ page }) => {
    await page.locator('#themeToggle').click();
    await page.locator('#themeToggle').click();
    const cls = await page.locator('body').getAttribute('class');
    expect(cls ?? '').not.toMatch(/\bdark\b/);
  });

  // ── FAB navigation bar ────────────────────────────────────────────────────
  test('FAB navigation bar is visible', async ({ page }) => {
    await expect(page.locator('.fab-container')).toBeVisible();
  });

  test('FAB itinerary link is present', async ({ page }) => {
    await expect(page.locator('#fabDays')).toBeVisible();
  });

  test('FAB packing link is present', async ({ page }) => {
    await expect(page.locator('#fabPacking')).toBeVisible();
  });

  // ── Sections ───────────────────────────────────────────────────────────────
  for (const sectionId of ['overview', 'arrival', 'connectivity', 'itinerary', 'packing', 'budget']) {
    test(`section #${sectionId} exists and is reachable`, async ({ page }) => {
      const section = page.locator(`#${sectionId}`);
      await expect(section).toBeAttached();
      await section.scrollIntoViewIfNeeded();
    });
  }

  // ── Per-section screenshots
  for (const sectionId of ['overview', 'arrival', 'connectivity', 'itinerary', 'packing', 'budget']) {
    test(`screenshot — section #${sectionId}`, async ({ page }, testInfo) => {
      await page.locator(`#${sectionId}`).scrollIntoViewIfNeeded();
      await page.waitForTimeout(200);
      const screenshotPath = path.join(
        SCREENSHOTS_DIR,
        `itinerary-section-${sectionId}-${viewportLabel(testInfo)}.png`
      );
      await page.screenshot({ path: screenshotPath });
      expect(fs.existsSync(screenshotPath)).toBe(true);
    });
  }

  // ── CSS applied check ──────────────────────────────────────────────────────
  test('external CSS is applied (accent colour is not browser default)', async ({ page }) => {
    // The :root --accent variable sets #2563eb; verify the topbar background
    // is not simply transparent (i.e., CSS was loaded and applied)
    const bg = await page.evaluate(() =>
      getComputedStyle(document.querySelector('.topbar')).backgroundColor
    );
    // Any non-empty, non-"rgba(0,0,0,0)" value means CSS is applied
    expect(bg).toBeTruthy();
    expect(bg).not.toBe('rgba(0, 0, 0, 0)');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Travel-map page smoke tests
// ─────────────────────────────────────────────────────────────────────────────
test.describe('travel-map — structural checks', () => {
  const URL = '/titos_travel_map_progress_with_cities.html';

  test.beforeEach(async ({ page }) => {
    await blockExternalRequests(page);
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
  });

  test('page body is non-empty', async ({ page }) => {
    await expect(page.locator('body')).not.toBeEmpty();
  });

  test('has correct page title', async ({ page }) => {
    await expect(page).toHaveTitle("Tito's Travel Map");
  });

  const readProgressStats = (page) => page.evaluate(() =>
    ['progressCountries', 'progressPercent', 'progressCities', 'progressContinents']
      .map((id) => document.getElementById(id).textContent)
  );

  test('progress stats count up to their final values', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    const finalStats = await readProgressStats(page);

    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => {
        const el = document.getElementById('progressCountries');
        window.__countryCounts = [el.textContent];
        new MutationObserver(() => window.__countryCounts.push(el.textContent))
          .observe(el, { childList: true, characterData: true, subtree: true });
      });
    });
    await page.reload({ waitUntil: 'domcontentloaded' });

    await expect.poll(() => readProgressStats(page), { timeout: 10_000 }).toEqual(finalStats);
    const seen = await page.evaluate(() => window.__countryCounts);
    expect(seen[0]).toBe('0');
    expect(new Set(seen).size).toBeGreaterThan(2);
  });

  test('reduced motion: stats are final at once and nothing animates', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    const atLoad = await readProgressStats(page);
    expect(atLoad[0]).not.toBe('0');
    const running = await page.evaluate(() =>
      document.getAnimations().filter((animation) => animation.playState === 'running').length
    );
    expect(running).toBe(0);
    await page.waitForTimeout(2500);
    expect(await readProgressStats(page)).toEqual(atLoad);
  });

  test('sections below the fold fade in when scrolled into view', async ({ page }) => {
    const sections = page.locator('.reveal-on-scroll');
    expect(await sections.count()).toBeGreaterThan(0);
    const section = sections.last();
    expect(await section.evaluate((el) => getComputedStyle(el).opacity)).toBe('0');
    await section.scrollIntoViewIfNeeded();
    await expect(section).toHaveClass(/\bis-revealed\b/);
    await expect.poll(() => section.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  });

  test('country details pane shows public transport info', async ({ page }, testInfo) => {
    await page.locator('#countrySearch').fill('Japan');
    await page.locator('#countrySearchForm').evaluate((form) => form.requestSubmit());
    const box = page.locator('#countryDialog #dialogTransport');
    await expect(page.locator('#countryDialog')).toBeVisible();
    await expect(page.locator('#dialogCountry')).toHaveText('Japan');
    await expect(box).toContainText('Public transport');
    await expect(box).toContainText('Shinkansen');
    expect(await box.locator('.mode-chip').count()).toBeGreaterThan(0);
    await expect(box.locator('a[href="public-transport.html"]')).toBeVisible();

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await box.scrollIntoViewIfNeeded();
    const screenshotPath = path.join(
      SCREENSHOTS_DIR,
      `travel-map-transport-${viewportLabel(testInfo)}.png`
    );
    await page.screenshot({ path: screenshotPath });
    expect(fs.existsSync(screenshotPath)).toBe(true);
  });

  test('theme toggle switches dark mode off and on', async ({ page }) => {
    const body = page.locator('body');
    await expect(body).toHaveClass(/\bdark\b/);
    await page.locator('#darkModeToggle').click();
    await expect(body).not.toHaveClass(/\bdark\b/);
    await page.locator('#darkModeToggle').click();
    await expect(body).toHaveClass(/\bdark\b/);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Public-transport guide smoke tests
// ─────────────────────────────────────────────────────────────────────────────
test.describe('public-transport — structural checks', () => {
  const URL = '/public-transport.html';

  test.beforeEach(async ({ page }) => {
    await blockExternalRequests(page);
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
  });

  test('renders a card for every country', async ({ page }) => {
    const cards = page.locator('.country-card');
    expect(await cards.count()).toBeGreaterThanOrEqual(195);
    const count = await cards.count();
    await expect(page.locator('#resultCount')).toHaveText(`${count} of ${count} countries`);
  });

  test('search narrows the list to matching countries', async ({ page }) => {
    await page.locator('#countrySearch').fill('japan');
    await expect(page.locator('.country-card')).toHaveCount(1);
    await expect(page.locator('.country-card .country-name')).toHaveText('Japan');
  });

  test('region and transport filters combine', async ({ page }) => {
    await page.locator('#regionFilter').selectOption('South America');
    await page.locator('#modeFilter').selectOption('cable');
    const names = await page.locator('.country-card .country-name').allTextContents();
    expect(names).toEqual(expect.arrayContaining(['Bolivia', 'Colombia']));
    const regions = await page.locator('.country-card .region-tag').allTextContents();
    expect(new Set(regions)).toEqual(new Set(['South America']));
  });

  test('shows an empty state when nothing matches', async ({ page }) => {
    await page.locator('#countrySearch').fill('zzzz');
    await expect(page.locator('.country-card')).toHaveCount(0);
    await expect(page.locator('#emptyState')).toBeVisible();
  });

  test('home page links to the guide', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.locator('a[href="public-transport.html"]').click();
    await expect(page).toHaveTitle('Public Transport Guide');
  });

  test('screenshot — filtered guide', async ({ page }, testInfo) => {
    await page.locator('#countrySearch').fill('rail');
    await page.locator('#regionFilter').selectOption('Europe');
    const screenshotPath = path.join(
      SCREENSHOTS_DIR,
      `public-transport-filtered-${viewportLabel(testInfo)}.png`
    );
    await page.screenshot({ path: screenshotPath });
    expect(fs.existsSync(screenshotPath)).toBe(true);
  });
});
