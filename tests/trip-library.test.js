/**
 * Unit tests for the trip library: data validation, calculations, calendar
 * export, site build, README generation and content checks.
 *
 * @jest-environment node
 */

'use strict';

const fs   = require('fs');
const os   = require('os');
const path = require('path');

const ROOT    = path.join(__dirname, '..');
const SCRIPTS = path.join(ROOT, '.github', 'scripts');

const { build, renderTripPage } = require(path.join(SCRIPTS, 'build-site.js'));
const { extractPages, generateReadme } = require(path.join(SCRIPTS, 'update-readme.js'));
const links = require(path.join(SCRIPTS, 'check-links.js'));
const model = require(path.join(SCRIPTS, 'lib', 'trip-model.js'));
const ics   = require(path.join(SCRIPTS, 'lib', 'trip-ics.js'));

const template = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'trips', '_template.json'), 'utf-8'));
const unfold   = (text) => text.replace(/\r\n /g, '');

/** Copy the site's sources to a temporary folder so builds never touch the repository. */
function copySite() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'travel-'));
  fs.readdirSync(ROOT)
    .filter((name) => /\.(html|json|webmanifest|js)$/.test(name) || ['assets', 'data', 'skills'].includes(name))
    .forEach((name) => fs.cpSync(path.join(ROOT, name), path.join(dir, name), { recursive: true }));
  return dir;
}

describe('adding one data file', () => {
  let dir;
  const read = (file) => fs.readFileSync(path.join(dir, file), 'utf-8');

  beforeAll(() => {
    dir = copySite();
    const trip = template();
    trip.title = 'Lisbon <Test> & more';
    fs.writeFileSync(path.join(dir, 'data', 'trips', 'lisbon-2027.json'), JSON.stringify(trip));
    build(dir);
  });
  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

  test('creates the trip page with escaped text, bookings, costs and map', () => {
    const html = read('trips/lisbon-2027.html');
    expect(html).toContain('Lisbon &lt;Test&gt; &amp; more');
    expect(html).not.toContain('<Test>');
    expect(html).toContain('Belém Tower');
    expect(html).toContain('data-booking="flight-out"');
    expect(html).toMatch(/Sam[^<]*Alex[^<]*30/);
    expect(html).toContain('property="og:title"');
  });

  test('adds it to the home page, search, sitemap and offline cache', () => {
    expect(read('index.html')).toContain('href="trips/lisbon-2027.html"');
    expect(JSON.parse(read('search-index.json')).some((e) => e.url.startsWith('trips/lisbon-2027.html'))).toBe(true);
    expect(read('sitemap.xml')).toContain('/trips/lisbon-2027.html</loc>');
    const manifest = read('sw-manifest.js');
    ['trips/lisbon-2027.html', 'calendars/lisbon-2027/trip.ics', 'calendars/lisbon-2027/day-1.ics']
      .forEach((file) => expect(manifest).toContain(`"${file}"`));
  });

  test('explains how cross-year trips are counted in the statistics table', () => {
    expect(read('travel-stats.html')).toContain(
      "Trips are counted in each year with at least one trip day; days are counted only in their calendar year. Cities and countries represent each participating trip's full itinerary.",
    );
  });

  test('every cached file exists and internal links work', () => {
    const files = [...read('sw-manifest.js').matchAll(/^ {2}"(.+)",?$/gm)].map((m) => m[1]);
    expect(files.length).toBeGreaterThan(20);
    expect(files.filter((file) => !fs.existsSync(path.join(dir, file)))).toEqual([]);
    expect(links.checkInternal(dir)).toEqual([]);
  });

  test('the template is not published', () => {
    expect(fs.existsSync(path.join(dir, 'trips', '_template.html'))).toBe(false);
  });

  test('search covers stop locations, travel notes and the cities the map shows', () => {
    const entries = JSON.parse(read('search-index.json'));
    expect(entries.find((e) => e.url === 'trips/us-east-coast-2026.html#day-3').text).toContain('Statue City Cruises');
    const spain = entries.find((e) => e.type === 'Map' && e.title === 'Spain').text;
    expect(spain).toContain('Alicante');
    expect(spain).not.toContain('Granada');
  });

  test('labels partial routes and shows booking locations', () => {
    const trip = template();
    trip.bookings[0].location = 'Terminal <1>';
    const page = () => renderTripPage({ id: 'x', trip }, 'https://example.com/');
    expect(page()).toContain('Terminal &lt;1&gt;');
    trip.days[0].stops = [0, 0.01].map((lon) => ({ name: String(lon), coords: [0, lon] }));
    expect(page()).toContain('>Open route in Google Maps');
    trip.days[0].stops.push({ name: 'Unmapped', location: 'Somewhere' });
    expect(page()).toContain('>Open partial route (not every stop) in Google Maps');
  });

  test('invalid data stops the build and leaves the site untouched', () => {
    const before = read('index.html');
    const bad = path.join(dir, 'data', 'trips', 'bad.json');
    fs.writeFileSync(bad, JSON.stringify({ ...template(), endDate: '2027-02-30' }));
    expect(() => build(dir)).toThrow(/endDate/);
    fs.rmSync(bad);
    expect(read('index.html')).toBe(before);
  });

  test('reads the skill and itinerary before writing generated outputs', () => {
    const indexPath = path.join(dir, 'index.html');
    const originalIndex = read('index.html');
    const sentinelIndex = originalIndex.replace(
      /(<!-- trips:start[^>]*-->)[\s\S]*?([ \t]*<!-- trips:end -->)/,
      '$1\n<!-- pre-read sentinel -->\n$2',
    );
    const outputFiles = [
      'index.html', 'travel-stats.html', 'weekend-from-dublin.html',
      'search-index.json', 'sitemap.xml', 'sw-manifest.js',
      ...[...read('sw-manifest.js').matchAll(/^ {2}"((?:trips|calendars)\/[^"]+)"/gm)].map((match) => match[1]),
    ];
    const sources = [
      'skills/Build My Complete Schengen Weekend City-Break Itinerary',
      'us-east-coast-itinerary-day6-rebalanced-museum.html',
    ];

    sources.forEach((source) => {
      const sourcePath = path.join(dir, source);
      const originalSource = read(source);
      fs.writeFileSync(indexPath, sentinelIndex);
      fs.rmSync(sourcePath);
      const before = outputFiles.map((file) => read(file));
      try {
        expect(() => build(dir)).toThrow();
        expect(outputFiles.map((file) => read(file))).toEqual(before);
      } finally {
        fs.writeFileSync(sourcePath, originalSource);
        fs.writeFileSync(indexPath, originalIndex);
      }
    });
  });

  test('building again changes nothing, and removing the file removes the trip', () => {
    const outputs = ['index.html', 'sw-manifest.js', 'search-index.json'];
    const before = outputs.map(read);
    build(dir);
    expect(outputs.map(read)).toEqual(before);

    fs.rmSync(path.join(dir, 'data', 'trips', 'lisbon-2027.json'));
    build(dir);
    expect(fs.existsSync(path.join(dir, 'trips', 'lisbon-2027.html'))).toBe(false);
    expect(read('index.html')).not.toContain('lisbon-2027');
  });

  test('keeps the deployed folders when no trips are left', () => {
    fs.readdirSync(path.join(dir, 'data', 'trips')).forEach((file) => fs.rmSync(path.join(dir, 'data', 'trips', file)));
    build(dir);
    expect(fs.readdirSync(path.join(dir, 'trips'))).toEqual([]);
    expect(fs.readdirSync(path.join(dir, 'calendars'))).toEqual([]);
  });
});

describe('trip validation', () => {
  test('the template is valid', () => {
    expect(model.validateTrip(template(), 'lisbon-2027')).toEqual([]);
  });

  test.each([
    ['unsafe link', (t) => { t.days[0].stops[0].link = 'ftp://example.com/x'; }, /link/],
    ['unknown time zone', (t) => { t.timezone = 'Mars/Base'; }, /timezone/],
    ['dates out of order', (t) => { t.days.reverse(); }, /days\[0\]\.date/],
    ['unknown booking', (t) => { t.days[0].legs[0].booking = 'nope'; }, /not in bookings/],
    ['payer not travelling', (t) => { t.budget.expenses[0].paidBy = 'Zoe'; }, /paidBy/],
    ['arrival before departure', (t) => { t.days[0].legs[0].arrive = '09:00'; }, /arrives before it departs/],
    ['missing booking id', (t) => { delete t.bookings[0].id; }, /bookings\[0\]\.id/],
  ])('reports %s', (_name, change, message) => {
    const trip = template();
    change(trip);
    expect(model.validateTrip(trip, 'lisbon-2027').join('\n')).toMatch(message);
  });

  test('rejects file names that are unsafe in a URL', () => {
    expect(model.validateTrip(template(), '../x')).not.toEqual([]);
  });

  test('rejects exact duplicate traveller names but allows distinct strings', () => {
    const trip = template();
    trip.travellers = ['Alex', 'Alex'];
    expect(model.validateTrip(trip, 'lisbon-2027').join('\n')).toMatch(/travellers must not contain duplicate names/);
    trip.budget = undefined;
    trip.travellers = ['Alex', ' alex ', 'alex'];
    expect(model.validateTrip(trip, 'lisbon-2027')).toEqual([]);
  });
});

describe('calculations', () => {
  test('wall-clock times convert to UTC in summer and winter', () => {
    expect(model.zonedToUtc('2026-05-23', '15:49', 'America/New_York').toISOString()).toBe('2026-05-23T19:49:00.000Z');
    expect(model.zonedToUtc('2026-12-23', '15:49', 'America/New_York').toISOString()).toBe('2026-12-23T20:49:00.000Z');
  });

  test('rejects nonexistent wall-clock times in daylight-saving gaps', () => {
    expect(() => model.zonedToUtc('2026-03-08', '02:30', 'America/New_York'))
      .toThrow(/Nonexistent local time.*DST gap/);
    const trip = template();
    trip.days[0].timezone = 'America/New_York';
    trip.startDate = '2026-03-08';
    trip.endDate = '2026-03-09';
    trip.days[0].date = '2026-03-08';
    trip.days[1].date = '2026-03-09';
    trip.bookings[0].date = '2026-03-08';
    trip.bookings[0].time = '02:30';
    expect(model.validateTrip(trip, 'lisbon-2027').join('\n')).toMatch(/DST gap/);
  });

  test('distance is close to a known value', () => {
    const km = model.distanceKm([53.3498, -6.2603], [51.5074, -0.1278]); // Dublin to London
    expect(km).toBeGreaterThan(455);
    expect(km).toBeLessThan(470);
  });

  test('suggests a shorter order but keeps timed stops in place', () => {
    const stops = [0, 0.03, 0.01, 0.04].map((lon) => ({ name: String(lon), coords: [0, lon] }));
    const suggest = () => model.suggestOrder(model.clusterStops(stops)[0]);
    expect(suggest().order.map((e) => e.number)).toEqual([1, 3, 2, 4]);
    stops[1].time = '12:00';
    expect(suggest()).toBeNull();
  });

  test('keeps both ends of a noted transfer in place', () => {
    const stops = [0, 0.03, 0.01, 0.04, 0.02, 0.05].map((lon) => ({ name: String(lon), coords: [0, lon] }));
    stops[2].travel = 'Ferry';
    const order = model.suggestOrder(model.clusterStops(stops)[0])?.order.map((e) => e.number);
    if (order) expect(order.indexOf(3)).toBe(order.indexOf(2) + 1);
    expect(order?.[1] ?? 2).toBe(2);
  });

  test('expense shares settle exactly, including odd cents', () => {
    expect(model.settleExpenses(['A', 'B', 'C'], [{ amount: 100, paidBy: 'A' }]))
      .toEqual([{ from: 'B', to: 'A', amount: 33.33 }, { from: 'C', to: 'A', amount: 33.33 }]);
    expect(model.settleExpenses(['A', 'B'], [{ amount: 10, paidBy: 'A' }, { amount: 10, paidBy: 'B' }])).toEqual([]);
    expect(model.settleExpenses(['A', 'B'], [{ amount: 1.005, paidBy: 'A' }]))
      .toEqual([{ from: 'B', to: 'A', amount: 0.5 }]);
  });

  test('currency totals and settlements use resolved minor-unit precision', () => {
    expect(model.currencyMinorDigits('JPY')).toBe(0);
    expect(model.currencyMinorDigits('KWD')).toBe(3);
    expect(model.amountToMinorUnits(0.1, 'EUR') + model.amountToMinorUnits(0.2, 'EUR')).toBe(30);
    expect(model.amountToMinorUnits(10.075, 'EUR')).toBe(1008);
    expect(model.amountToMinorUnits(10.075, 'JPY')).toBe(10);
    expect(model.amountToMinorUnits(1.005, 'KWD')).toBe(1005);
    expect(model.settleExpenses(['A', 'B'], [{ amount: 101, paidBy: 'A' }], 'JPY'))
      .toEqual([{ from: 'B', to: 'A', amount: 50 }]);
    expect(model.settleExpenses(['A', 'B'], [{ amount: 1.005, paidBy: 'A' }], 'KWD'))
      .toEqual([{ from: 'B', to: 'A', amount: 0.502 }]);
    const trip = template();
    trip.budget.expenses = [
      { description: 'One', amount: 0.1, paidBy: 'Alex' },
      { description: 'Two', amount: 0.2, paidBy: 'Alex' },
    ];
    const page = renderTripPage({ id: 'currency-test', trip }, 'https://example.com/');
    expect(page).toContain('<strong>€0.30</strong>');
    trip.budget.currency = 'JPY';
    trip.budget.expenses = [{ description: 'Fare', amount: 101, paidBy: 'Alex' }];
    expect(renderTripPage({ id: 'currency-test', trip }, 'https://example.com/')).toContain('JP¥101');
    trip.budget.currency = 'KWD';
    trip.budget.expenses = [{ description: 'Fee', amount: 1.005, paidBy: 'Alex' }];
    expect(renderTripPage({ id: 'currency-test', trip }, 'https://example.com/')).toContain('1.005');
  });
});

describe('calendar export', () => {
  const trip = template();
  trip.days[0].stops[0].name = 'Dinner, drinks; fado 🎶 in a small restaurant in the old Alfama district';

  test('uses UTC times, locations and all-day dates with an exclusive end', () => {
    const text = unfold(ics.tripCalendar(trip, 'lisbon-2027'));
    expect(text).toContain('DTSTART;VALUE=DATE:20270305\r\nDTEND;VALUE=DATE:20270306');
    expect(text).toContain('DTSTART:20270305T193000Z\r\nDTEND:20270305T210000Z');
    expect(text).toContain('LOCATION:Alfama Lisbon');
    expect(text).toContain('Dinner\\, drinks\\; fado');
    expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(text.match(/END:VEVENT/g).length);
  });

  test('uses CRLF, at most 75 bytes a line, and unique ids', () => {
    const raw = ics.tripCalendar(trip, 'lisbon-2027');
    expect(raw.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
    raw.split('\r\n').forEach((line) => expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75));
    const ids = unfold(raw).match(/^UID:.*$/gm);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('overnight flights end on the next day', () => {
    const night = template();
    Object.assign(night.days[0].legs[0], {
      depart: '22:05', departTimezone: 'America/New_York', arrive: '09:40', arriveDate: '2027-03-06',
    });
    expect(unfold(ics.dayCalendar(night, 'x', 0))).toContain('DTSTART:20270306T030500Z\r\nDTEND:20270306T094000Z');
  });

  test('a leg with only an arrival does not replace a timed booking', () => {
    const late = template();
    const [leg] = late.days[0].legs;
    delete leg.depart;
    late.bookings.find((b) => b.id === leg.booking).time = '14:00';
    expect(ics.tripCalendar(late, 'x')).toContain(`UID:x-booking-${leg.booking}@travel`);
  });

  test('a timed stay keeps its check-out date', () => {
    const stay = template();
    stay.bookings = [{ id: 'hotel', type: 'hotel', title: 'Hotel', date: '2027-03-05', endDate: '2027-03-07', time: '15:00' }];
    stay.days.forEach((day) => delete day.legs);
    expect(unfold(ics.tripCalendar(stay, 'x'))).toMatch(/UID:x-booking-hotel-end@travel[\s\S]*?DTSTART;VALUE=DATE:20270307\r\n[\s\S]*?SUMMARY:Check-out: Hotel/);

    Object.assign(stay.bookings[0], { date: stay.days[0].date, endDate: stay.days[1].date });
    expect(ics.dayCalendar(stay, 'x', 0)).not.toContain('booking-hotel-end');
    expect(ics.dayCalendar(stay, 'x', 1)).toContain('UID:x-booking-hotel-end@travel');
  });

  test('a day calendar holds only that day', () => {
    expect(ics.dayCalendar(trip, 'lisbon-2027', 1)).not.toContain('20270305T193000Z');
  });
});

describe('README page list', () => {
  test('uses card titles and descriptions, not markup', () => {
    const pages = extractPages(`<a href="skip.html">Skip</a>
      <a href="a.html" class="card"><div class="card-header"><span>🗽</span></div>
      <h2 class="card-title">Tito&#39;s <em>Map</em></h2><p class="card-description">Food &amp; fun.</p></a>`);
    expect(pages).toEqual([{ href: 'a.html', title: "Tito's Map", description: 'Food & fun.' }]);
  });

  test('lists every home page card as a clean Markdown link', () => {
    const lines = generateReadme().split('## Pages')[1].split('\n## ')[0].trim().split('\n');
    const cards = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf-8').match(/class="card"/g).length;
    expect(lines).toHaveLength(cards);
    lines.forEach((line) => expect(line).toMatch(/^- \[[^<>]+\]\([^)]+\) — [^<>]+$/));
  });
});

describe('content checks', () => {
  test('finds missing files and sections', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'links-'));
    fs.writeFileSync(path.join(dir, 'a.html'), '<p id="ok"></p><a href="#ok">1</a><a href="#no">2</a><a href="gone.html">3</a>');
    expect(links.checkInternal(dir)).toEqual(['a.html: #no (no such section)', 'a.html: gone.html (file not found)']);
    fs.rmSync(dir, { recursive: true });
  });

  test.each([[200, 'ok'], [404, 'broken'], [410, 'broken'], [403, 'unverified'], [500, 'unverified']])(
    'HTTP %i is %s', async (status, state) => {
      expect((await links.checkUrl('https://x.test/', async () => new Response(null, { status }))).state).toBe(state);
    });

  test('ignores links in comments and script bodies', () => {
    const html = '<!-- <a href="a"> --!><script src="s.js">"<a href=\'b\'>"; x = `<a href="c">`</script\t\n bar><a href="d">';
    expect(links.extractLinks(html)).toEqual(['s.js', 'd']);
  });

  test('unknown hosts are broken but timeouts are only unverified', async () => {
    const failing = (error) => async () => { throw error; };
    const unknown = Object.assign(new TypeError('failed'), { cause: { code: 'ENOTFOUND' } });
    expect((await links.checkUrl('https://x.test/', failing(unknown))).state).toBe('broken');
    expect((await links.checkUrl('https://x.test/', failing(new DOMException('slow', 'TimeoutError')))).state).toBe('unverified');
  });

  test('flags missing, old and future verification dates', () => {
    const result = links.checkFreshness([
      { name: 'new', date: '2026-12-01' }, { name: 'none', date: null },
      { name: 'old', date: '2026-01-01' }, { name: 'future', date: '2027-01-02' },
    ], new Date('2026-12-29T00:00:00Z'));
    expect(result.map((line) => line.split(':')[0])).toEqual(['none', 'old', 'future']);
  });

  test.each(['not-a-date', '2026-02-31', '2026-2-03'])(
    'flags invalid verification date %s', (date) => {
      expect(links.checkFreshness([{ name: 'entry', date }], new Date('2026-12-29T00:00:00Z')))
        .toEqual([`entry: invalid last verified date ${date}`]);
    });
});
