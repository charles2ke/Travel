/** Unit tests for the browser code behind search, trip pages and the weekend planner. */

'use strict';

const { searchEntries, searchSnippet, initSiteSearch } = require('../assets/js/search.js');
const { bindBookingReferences, shareTrip } = require('../assets/js/trip.js');
const { buildPrompt } = require('../assets/js/weekend.js');
const { REGIONS, REGION_LAST_VERIFIED, freshnessText } = require('../assets/js/transport.js');

const ENTRIES = [
  { type: 'Trip', title: 'Day 4', text: 'Penn Station to Washington', url: 'a' },
  { type: 'Map', title: 'Kraków', text: 'Visited city in Poland', url: 'b' },
  { type: 'Map', title: 'Washington', text: 'Visited city', url: 'c' },
];

describe('search', () => {
  test('ranks title matches first and filters by type', () => {
    expect(searchEntries(ENTRIES, 'washington').map((e) => e.url)).toEqual(['c', 'a']);
    expect(searchEntries(ENTRIES, 'washington', 'Trip').map((e) => e.url)).toEqual(['a']);
  });

  test('ignores accents, needs every word, and returns nothing for a blank query', () => {
    expect(searchEntries(ENTRIES, 'krakow poland').map((e) => e.url)).toEqual(['b']);
    expect(searchEntries(ENTRIES, 'krakow penn')).toEqual([]);
    expect(searchEntries(ENTRIES, '  ')).toEqual([]);
  });

  test('extracts surround the match', () => {
    expect(searchSnippet(`${'x '.repeat(100)}station ${'y '.repeat(100)}`, 'station')).toMatch(/^….*station.*…$/);
  });

  test('renders results as text, never as markup', async () => {
    document.body.innerHTML = `<form><input id="siteSearch"><select id="siteSearchType"><option value="All"></option></select></form>
      <p id="siteSearchStatus"></p><ul id="siteSearchResults"></ul>`;
    await initSiteSearch(async () => [{ type: 'Trip', title: '<img src=x>', text: 'rome', url: 'r.html' }]);
    const input = document.getElementById('siteSearch');
    input.value = 'rome';
    input.dispatchEvent(new Event('input'));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(document.querySelector('#siteSearchResults a').getAttribute('href')).toBe('r.html');
    expect(document.querySelector('#siteSearchResults img')).toBeNull();
    expect(document.getElementById('siteSearchStatus').textContent).toBe('1 match');
  });
});

describe('trip page', () => {
  test('booking references are saved in the browser and restored', () => {
    const html = '<input class="booking-ref" data-booking="hotel">';
    document.body.innerHTML = html;
    bindBookingReferences();
    const input = document.querySelector('input');
    input.value = 'ABC';
    input.dispatchEvent(new Event('input'));
    document.body.innerHTML = html;
    bindBookingReferences();
    expect(document.querySelector('input').value).toBe('ABC');
  });

  test('bookings use independent keys and do not overwrite each other', () => {
    document.body.innerHTML = '<input class="booking-ref" data-booking="hotel"><input class="booking-ref" data-booking="flight">';
    const values = new Map();
    const storage = {
      getItem: jest.fn((key) => values.has(key) ? values.get(key) : null),
      setItem: jest.fn((key, value) => values.set(key, value)),
      removeItem: jest.fn((key) => values.delete(key)),
    };
    bindBookingReferences(document, storage);
    const [hotel, flight] = document.querySelectorAll('input');
    hotel.value = 'HOTEL-REF';
    hotel.dispatchEvent(new Event('input'));
    flight.value = 'FLIGHT-REF';
    flight.dispatchEvent(new Event('input'));

    expect(values.get('trip-refs::hotel')).toBe('HOTEL-REF');
    expect(values.get('trip-refs::flight')).toBe('FLIGHT-REF');
  });

  test('legacy trip-level booking references remain a migration fallback', () => {
    const values = new Map([
      ['trip-refs::hotel', null],
      ['trip-refs:', JSON.stringify({ hotel: 'LEGACY-HOTEL', flight: 'LEGACY-FLIGHT' })],
    ]);
    const storage = {
      getItem: jest.fn((key) => values.has(key) ? values.get(key) : null),
      setItem: jest.fn((key, value) => values.set(key, value)),
      removeItem: jest.fn((key) => values.delete(key)),
    };
    document.body.innerHTML = '<input class="booking-ref" data-booking="hotel"><input class="booking-ref" data-booking="flight">';
    bindBookingReferences(document, storage);
    const [hotel, flight] = document.querySelectorAll('input');
    expect(hotel.value).toBe('LEGACY-HOTEL');
    expect(flight.value).toBe('LEGACY-FLIGHT');
  });

  test('clearing legacy bookings in two tabs uses tombstones without rewriting the shared fallback', () => {
    const values = new Map([
      ['trip-refs:', JSON.stringify({ hotel: 'LEGACY-HOTEL', flight: 'LEGACY-FLIGHT' })],
    ]);
    const storage = {
      getItem: jest.fn((key) => values.has(key) ? values.get(key) : null),
      setItem: jest.fn((key, value) => values.set(key, value)),
      removeItem: jest.fn((key) => values.delete(key)),
    };

    document.body.innerHTML = '<input class="booking-ref" data-booking="hotel">';
    bindBookingReferences(document, storage);
    document.querySelector('input').value = '';
    document.querySelector('input').dispatchEvent(new Event('input'));

    document.body.innerHTML = '<input class="booking-ref" data-booking="flight">';
    bindBookingReferences(document, storage);
    document.querySelector('input').value = '';
    document.querySelector('input').dispatchEvent(new Event('input'));

    expect(values.get('trip-refs::hotel')).toBe('');
    expect(values.get('trip-refs::flight')).toBe('');
    expect(JSON.parse(values.get('trip-refs:'))).toEqual({ hotel: 'LEGACY-HOTEL', flight: 'LEGACY-FLIGHT' });

    document.body.innerHTML = '<input class="booking-ref" data-booking="hotel"><input class="booking-ref" data-booking="flight">';
    bindBookingReferences(document, storage);
    const [hotel, flight] = document.querySelectorAll('input');
    expect(hotel.value).toBe('');
    expect(flight.value).toBe('');
  });

  test('blocked storage does not stop the page', () => {
    const blocked = jest.spyOn(window, 'localStorage', 'get').mockImplementation(() => { throw new Error('SecurityError'); });
    document.body.innerHTML = '<input class="booking-ref" data-booking="hotel">';
    expect(() => bindBookingReferences()).not.toThrow();
    expect(document.querySelector('[role="status"]').textContent).toMatch(/storage is unavailable or full/);
    expect(() => document.querySelector('input').dispatchEvent(new Event('input'))).not.toThrow();
    blocked.mockRestore();
  });

  test('full storage warns that a reference may not persist', () => {
    document.body.innerHTML = `<section id="bookings"><div class="table-wrap"><table><tbody>
      <tr><td><input class="booking-ref" data-booking="hotel"></td></tr>
      <tr><td><input class="booking-ref" data-booking="flight"></td></tr>
    </tbody></table></div></section>`;
    const storage = {
      getItem: jest.fn(() => null),
      setItem: jest.fn(() => { throw new Error('QuotaExceededError'); }),
    };
    bindBookingReferences(document, storage);
    const inputs = document.querySelectorAll('input');
    inputs[1].value = 'ABC';
    expect(() => inputs[1].dispatchEvent(new Event('input'))).not.toThrow();
    inputs[0].dispatchEvent(new Event('input'));
    const warning = document.querySelector('[role="status"]');
    const table = document.querySelector('#bookings table');
    expect(warning.textContent).toMatch(/may not be saved for your next visit/);
    expect(warning.parentElement).toBe(table.parentElement);
    expect(warning.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.querySelectorAll('[role="status"]')).toHaveLength(1);
  });

  test('sharing falls back to copying, then to showing the link', async () => {
    const status = document.createElement('p');
    const writeText = jest.fn().mockResolvedValue();
    await shareTrip(status, { clipboard: { writeText } });
    expect(writeText).toHaveBeenCalledWith(window.location.href);
    expect(status.textContent).toBe('Link copied.');
    await shareTrip(status, { clipboard: { writeText: async () => { throw new Error('denied'); } } });
    expect(status.textContent).toContain(window.location.href);
  });
});

test('the weekend prompt marks blank details as pending', () => {
  expect(buildPrompt('SKILL', [['Destination', 'Porto'], ['Hotel', ' ']]))
    .toMatch(/- Destination: Porto\n- Hotel: pending\n\nSKILL$/);
});

test('every transport region has a verification entry', () => {
  expect(Object.keys(REGION_LAST_VERIFIED).sort()).toEqual([...REGIONS].sort());
  expect(freshnessText('Asia', { Asia: '2026-12-01' })).toBe('Last verified — Asia: 2026-12-01');
  expect(freshnessText('Asia', { Asia: null })).toContain('not yet verified');
});
