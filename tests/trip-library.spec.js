// @ts-check
'use strict';

/** Playwright tests for generated pages, search, deep links, printing and offline use. */

const { test, expect } = require('@playwright/test');
const path = require('path');

const TRIP = '/trips/us-east-coast-2026.html';
const GUIDE = '/us-east-coast-itinerary-day6-rebalanced-museum.html';
const SCREENSHOTS_DIR = path.join(__dirname, '..', 'screenshots');

test.beforeEach(async ({ context }) => {
  await context.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
});

for (const [url, title] of [
  ['/', 'Tito Travel Pages'],
  [TRIP, 'US East Coast 2026 — Trip plan'],
  ['/travel-stats.html', 'Travel Statistics'],
  ['/weekend-from-dublin.html', 'Weekend from Dublin'],
]) {
  test(`${url} has landmarks and fits the screen`, async ({ page }) => {
    await page.goto(url);
    await expect(page).toHaveTitle(title);
    await expect(page.getByRole('main')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
}

test('trip page shows days, legs, maps, bookings and calendar links', async ({ page, request }) => {
  await page.goto(TRIP);
  await expect(page.locator('.trip-day')).toHaveCount(10);
  await expect(page.locator('#day-4')).toContainText('departs 15:00');
  await expect(page.locator('#day-4 .day-map')).toHaveCount(2);
  await page.locator('.booking-ref').first().fill('TEST-REF');
  await page.reload();
  await expect(page.locator('.booking-ref').first()).toHaveValue('TEST-REF');

  const hrefs = await page.locator('a[href$=".ics"]').evaluateAll((links) => links.map((a) => a.href));
  expect(hrefs).toHaveLength(11);
  for (const href of hrefs) {
    const response = await request.get(href);
    expect(response.headers()['content-type']).toContain('text/calendar');
    expect(await response.text()).toMatch(/^BEGIN:VCALENDAR\r\n/);
  }
});

test('one search box covers the trip, map and transport guide', async ({ page }, testInfo) => {
  const results = page.locator('#siteSearchResults a');
  await page.goto('/');
  await page.locator('#siteSearch').fill('penn station');
  await expect(results.first()).toContainText('Penn Station');
  const viewport = testInfo.project.name.toLowerCase().replace(/\s+/g, '-');
  await page.screenshot({ path: path.join(SCREENSHOTS_DIR, `home-search-${viewport}.png`) });

  await page.locator('#siteSearch').fill('japan');
  await page.locator('#siteSearchType').selectOption('Transport');
  await expect(results).toHaveCount(1);
  await results.first().click();
  await expect(page.locator('.country-card .country-name')).toHaveText('Japan');

  await page.goto('/');
  await page.locator('#siteSearch').fill('poland');
  await page.locator('#siteSearchType').selectOption('Map');
  await expect(results.first()).toContainText('Poland');
  await results.first().click();
  await expect(page.locator('#dialogCountry')).toHaveText('Poland');
});

test('links to a collapsed itinerary day open it', async ({ page }) => {
  await page.goto(`${GUIDE}#day4`);
  await expect(page.locator('#day4')).toHaveAttribute('open', '');
  await page.evaluate(() => { window.location.hash = 'day7'; });
  await expect(page.locator('#day7')).toHaveAttribute('open', '');
});

test('weekend planner puts the details in the prompt', async ({ page }) => {
  await page.goto('/weekend-from-dublin.html');
  await page.getByLabel('Destination').fill('Porto');
  await expect(page.locator('#weekendPrompt')).toHaveValue(/- Destination: Porto\n[\s\S]*- Hotel price: pending/);
});

for (const url of [TRIP, GUIDE]) {
  test(`${url} prints every day without screen controls`, async ({ page }) => {
    await page.goto(url);
    if (url === GUIDE) await page.locator('#collapseAll').click();
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.topbar')).toBeHidden();
    if (url === TRIP) {
      await expect(page.locator('.booking-ref').first()).toBeVisible();
      await expect(page.locator('#printTrip')).toBeHidden();
    } else {
      await expect(page.locator('.day-section:not([open])')).toHaveCount(0);
      await expect(page.locator('#day7')).toContainText('Harvard');
      await expect(page.locator('#day6 .hotel-box')).toBeVisible();
      await expect(page.locator('#day6 .hotel-box')).toContainText('Windsor Inn Hotel');
      await expect(page.locator('#day6 .weather-box:not(.hotel-box)').first()).toBeHidden();
    }
    expect((await page.pdf({ format: 'A4' })).length).toBeGreaterThan(20_000);
  });
}

test.describe('offline', () => {
  test.use({ serviceWorkers: 'allow' });

  test('the whole site works offline after the first visit', async ({ page, context }) => {
    await page.goto('/');
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) {
        await new Promise((resolve) => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }));
      }
    });
    await context.setOffline(true);

    await page.goto(TRIP);
    await expect(page.locator('.trip-day')).toHaveCount(10);
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('.stop')).display)).toBe('flex');
    await page.goto(GUIDE);
    await expect(page.locator('.day-section')).toHaveCount(10);
    await page.goto('/public-transport.html?q=Japan');
    await expect(page.locator('.country-card .country-name')).toHaveText('Japan');
    await page.goto('/');
    await page.locator('#siteSearch').fill('harvard');
    await expect(page.locator('#siteSearchResults a').first()).toBeVisible();
    expect(await page.evaluate(async () => (await fetch('calendars/us-east-coast-2026/trip.ics')).ok)).toBe(true);
  });
});
