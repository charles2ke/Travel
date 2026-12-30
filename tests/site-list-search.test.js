/** @jest-environment node */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = globalThis.test || require('node:test');
const { buildSearchIndex, computeStats, readMapData, renderTripPage } = require('../.github/scripts/build-site');

const root = path.join(__dirname, '..');

test('stop list contains only numbered stops, with hints inside the destination item', () => {
  const trip = JSON.parse(fs.readFileSync(path.join(root, 'data/trips/_template.json'), 'utf8'));
  trip.days = [trip.days[0]];
  trip.days[0].stops = [
    { name: 'First', coords: [0, 0] },
    { name: 'Second', coords: [0, 0.01] },
    { name: 'Third', coords: [0, 0.01], travel: 'Bus & tram' },
    { name: 'Fourth', coords: [0, 0.01] },
  ];
  const html = renderTripPage({ id: 'test', trip }, 'https://example.com/');
  const list = html.match(/<ol class="stops" role="list">([\s\S]*?)<\/ol>/)[1];
  const items = [...list.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((match) => match[1]);
  assert.equal(items.length, 4);
  items.forEach((item, index) => {
    assert.match(item, new RegExp(`<span class="stop-number">${index + 1}</span>`));
    assert.match(item, new RegExp(trip.days[0].stops[index].name));
  });
  assert.doesNotMatch(items[0], /travel-hint/);
  assert.match(items[1], /travel-hint.*about .* min by foot/);
  assert.match(items[2], /travel-hint.*Bus &amp; tram/);
  assert.doesNotMatch(items[3], /travel-hint/);
});

test('only suggests complete routes and shows escaped stop locations', () => {
  const trip = JSON.parse(fs.readFileSync(path.join(root, 'data/trips/_template.json'), 'utf8'));
  trip.days = [trip.days[0]];
  trip.days[0].stops = [0, 0.03, 0.01, 0.04].map((lon) => ({ name: String(lon), coords: [0, lon] }));
  const render = () => renderTripPage({ id: 'test', trip }, 'https://example.com/');
  assert.match(render(), /Shorter order:/);
  trip.days[0].stops.splice(2, 0, { name: 'Meeting', location: '123 <Example> Street & Lisbon', time: '12:00' });
  const html = render();
  assert.doesNotMatch(html, /Shorter order:/);
  assert.match(html, /<span class="muted">123 &lt;Example&gt; Street &amp; Lisbon<\/span>/);
  assert.match(html, /Open partial route/);
});

test('trip days menu declares its controlled panel and initial collapsed state', () => {
  const trip = JSON.parse(fs.readFileSync(path.join(root, 'data/trips/_template.json'), 'utf8'));
  trip.days = [trip.days[0]];
  const html = renderTripPage({ id: 'test', trip }, 'https://example.com/');
  assert.match(html, /<button[^>]*id="daysMenuButton"[^>]*aria-controls="daysMenuPanel"[^>]*aria-expanded="false"/);
});

test('map search indexes only cities shown in the linked country dialog', () => {
  const map = readMapData(root);
  const entries = buildSearchIndex({
    trips: [], map, transport: { TRANSPORT_DATA: [] }, itinerary: '<main></main>',
  });
  const france = entries.find((entry) => entry.type === 'Map' && entry.title === 'France');
  assert.ok(france.text.includes(map.popularCities.France[4]));
  assert.ok(!france.text.includes(map.popularCities.France[5]));
  assert.equal(france.url, 'titos_travel_map_progress_with_cities.html?country=France');

  const city = 'Beyond Five';
  const synthetic = buildSearchIndex({
    trips: [],
    map: {
      visitedCities: { 'Test Country': ['Five', city, 'Unlisted'], 'No Dialog': ['Hidden'] },
      countryInfo: { 'Test Country': { summary: 'A destination' }, Empty: {} },
      popularCities: { 'Test Country': ['One', 'Two', 'Three', 'Four', 'Five', city] },
    },
    transport: { TRANSPORT_DATA: [] },
    itinerary: '<main></main>',
  });
  const country = synthetic.find((entry) => entry.title === 'Test Country');
  assert.ok(country.text.includes('Five'));
  assert.ok(!country.text.includes(city));
  assert.equal(synthetic.find((entry) => entry.title === 'Five').url,
    'titos_travel_map_progress_with_cities.html?country=Test%20Country');
  assert.deepEqual(synthetic.filter((entry) => [city, 'Unlisted', 'Hidden'].includes(entry.title)), []);
  assert.ok(synthetic.find((entry) => entry.title === 'Empty'));
});

test('trip search indexes booking details without indexing personal references', () => {
  const entries = buildSearchIndex({
    trips: [{
      id: 'test',
      trip: {
        title: 'Test trip', summary: '', cities: [], countries: [], days: [],
        bookings: [{
          title: 'Harbour hotel', type: 'hotel', date: '2027-03-05', time: '15:00',
          endDate: '2027-03-07', location: 'Pier 12', note: 'Late check-in', reference: 'PRIVATE-123',
        }],
      },
    }],
    map: { visitedCities: {}, countryInfo: {}, popularCities: {} },
    transport: {
      TRANSPORT_DATA: [{ name: 'Ireland', modes: [], highlights: [], tip: '' }],
      MODES: {},
    },
    itinerary: '<main></main>',
  });
  const trip = entries.find((entry) => entry.title === 'Test trip');
  ['Harbour hotel', 'Late check-in', 'Pier 12']
    .forEach((detail) => assert.ok(trip.text.includes(detail)));
  assert.ok(!trip.text.includes('PRIVATE-123'));
  assert.equal(entries.find((entry) => entry.type === 'Transport').url, 'public-transport.html?country=Ireland');
});

test('statistics group trip days by their calendar years', () => {
  const stats = computeStats({ visited: {}, visitedCities: {} }, [{
    trip: {
      cities: ['Lisbon', 'Dublin'], countries: ['Portugal', 'Ireland'],
      days: [{ date: '2026-12-31' }, { date: '2027-01-01' }],
    },
  }]);

  assert.deepEqual(stats.years.map(({ year, trips, days, countries, cities }) => ({
    year, trips, days, countries, cities,
  })), [
    { year: '2027', trips: 1, days: 1, countries: 2, cities: 2 },
    { year: '2026', trips: 1, days: 1, countries: 2, cities: 2 },
  ]);
});
