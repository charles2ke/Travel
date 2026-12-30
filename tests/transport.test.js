/**
 * Unit tests for the Public Transport Guide (public-transport.html + assets/js/transport.js).
 */

'use strict';

const fs   = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const HTML = path.join(ROOT, 'public-transport.html');
const MAP  = path.join(ROOT, 'titos_travel_map_progress_with_cities.html');

const {
  MODES,
  REGIONS,
  TRANSPORT_DATA,
  normalise,
  filterCountries,
  mapsLink,
  renderCard,
  getTransportInfo,
  renderTransportSummary,
  initTransportPage,
} = require('../assets/js/transport.js');

/** Read the countryInfo object embedded in Tito's Travel Map */
function mapCountries() {
  const html = fs.readFileSync(MAP, 'utf-8');
  const start = html.indexOf('{', html.indexOf('const countryInfo ='));
  let depth = 0;
  let end = start;
  for (; end < html.length; end++) {
    if (html[end] === '{') depth++;
    else if (html[end] === '}' && --depth === 0) break;
  }
  return JSON.parse(html.slice(start, end + 1));
}

describe('transport data', () => {
  test('covers every country on Tito\'s Travel Map with the same region', () => {
    const countries = mapCountries();
    const byName = new Map(TRANSPORT_DATA.map((c) => [c.name, c]));
    const missing = [];
    Object.entries(countries).forEach(([name, info]) => {
      if (name === 'Antarctica') return;
      const entry = byName.get(name);
      if (!entry) missing.push(name);
      else expect(entry.region).toBe(info.continent);
    });
    expect(missing).toEqual([]);
  });

  test('includes countries not on the map (e.g. Russia and the microstates)', () => {
    const names = TRANSPORT_DATA.map((c) => c.name);
    ['Andorra', 'Liechtenstein', 'Monaco', 'Russia', 'San Marino', 'Vatican City'].forEach((n) =>
      expect(names).toContain(n)
    );
  });

  test('marks Ivory Coast passenger rail to Ouagadougou as suspended', () => {
    const ivoryCoast = TRANSPORT_DATA.find((c) => c.name === 'Ivory Coast');
    expect(ivoryCoast.modes).not.toContain('rail');
    expect(ivoryCoast.highlights).toMatch(/Sitarail passenger service to Ouagadougou is suspended/i);
  });

  test('does not recommend discontinued Careem ride-hailing in Pakistan', () => {
    const pakistan = TRANSPORT_DATA.find((c) => c.name === 'Pakistan');
    expect(pakistan.tip).not.toMatch(/Careem/i);
    expect(pakistan.tip).toMatch(/inDrive/i);
  });

  test('has no duplicate countries', () => {
    const names = TRANSPORT_DATA.map((c) => c.name);
    expect(new Set(names).size).toBe(names.length);
  });

  test('every entry has a valid region, known modes, highlights and a tip', () => {
    TRANSPORT_DATA.forEach((c) => {
      expect(REGIONS).toContain(c.region);
      expect(c.modes.length).toBeGreaterThan(0);
      c.modes.forEach((m) => expect(MODES).toHaveProperty(m));
      expect(c.highlights.length).toBeGreaterThan(10);
      expect(c.tip.length).toBeGreaterThan(10);
    });
  });
});

describe('filterCountries', () => {
  test('returns everything with no filters', () => {
    expect(filterCountries(TRANSPORT_DATA)).toHaveLength(TRANSPORT_DATA.length);
  });

  test('filters by region', () => {
    const result = filterCountries(TRANSPORT_DATA, { region: 'Oceania' });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((c) => c.region === 'Oceania')).toBe(true);
  });

  test('filters by mode', () => {
    const result = filterCountries(TRANSPORT_DATA, { mode: 'cable' });
    expect(result.map((c) => c.name)).toEqual(expect.arrayContaining(['Bolivia', 'Colombia']));
    expect(result.every((c) => c.modes.includes('cable'))).toBe(true);
  });

  test('includes Mauritania and Peru in the trains filter', () => {
    const names = filterCountries(TRANSPORT_DATA, { mode: 'rail' }).map((c) => c.name);
    expect(names).toEqual(expect.arrayContaining(['Mauritania', 'Peru']));
  });

  test('describes Nauru bus availability and Seychelles visitor cards', () => {
    const nauru = TRANSPORT_DATA.find((c) => c.name === 'Nauru');
    expect(nauru.modes).toContain('bus');
    expect(nauru.highlights).toMatch(/limited bus service/i);
    expect(nauru.tip).toMatch(/check bus availability/i);
    const seychelles = TRANSPORT_DATA.find((c) => c.name === 'Seychelles');
    expect(seychelles.tip).toMatch(/visitor travel card before boarding/i);
    expect(seychelles.tip).toMatch(/tap it on the bus reader/i);
  });

  test('searches country names case- and accent-insensitively', () => {
    expect(filterCountries(TRANSPORT_DATA, { query: 'JAPAN' }).map((c) => c.name)).toEqual(['Japan']);
    expect(filterCountries(TRANSPORT_DATA, { query: 'sao tome' }).map((c) => c.name))
      .toEqual(['Sao Tome and Principe']);
  });

  test('searches the highlights text', () => {
    expect(filterCountries(TRANSPORT_DATA, { query: 'shinkansen' }).map((c) => c.name)).toEqual(['Japan']);
  });

  test('searches mode keys and displayed labels', () => {
    const names = filterCountries(TRANSPORT_DATA, { query: 'metro' }).map((c) => c.name);
    expect(names).toEqual(expect.arrayContaining(['Japan', 'South Korea']));
    Object.entries(MODES).forEach(([key, { label }]) => {
      const entry = { name: 'Example', region: 'Europe', modes: [key], highlights: 'Example' };
      expect(filterCountries([entry], { query: key })).toEqual([entry]);
      expect(filterCountries([entry], { query: label })).toEqual([entry]);
    });
  });

  test('combines filters', () => {
    expect(filterCountries(TRANSPORT_DATA, { query: 'japan', region: 'Europe' })).toHaveLength(0);
  });

  test('matches an exact country rather than name or highlight substrings', () => {
    expect(filterCountries(TRANSPORT_DATA, { country: 'congo' }).map((c) => c.name)).toEqual(['Congo']);
    expect(filterCountries(TRANSPORT_DATA, { country: 'missing' })).toEqual([]);
    expect(filterCountries(TRANSPORT_DATA, { country: '' })).toEqual([]);
  });

  test('normalise strips accents and case', () => {
    expect(normalise('  Côte ÉTÉ ')).toBe('cote ete');
  });
});

describe('rendering', () => {
  test('mapsLink encodes the country name', () => {
    expect(mapsLink('Saint Kitts and Nevis')).toBe(
      'https://www.google.com/maps/search/?api=1&query=public%20transport%20Saint%20Kitts%20and%20Nevis'
    );
  });

  test('renderCard renders text safely (no HTML injection)', () => {
    const card = renderCard({
      name: '<img src=x onerror=alert(1)>',
      region: 'Europe',
      modes: ['metro'],
      highlights: '<b>bold</b>',
      tip: '<script>x</script>',
    });
    expect(card.querySelector('img')).toBeNull();
    expect(card.querySelector('b')).toBeNull();
    expect(card.querySelector('script')).toBeNull();
    expect(card.querySelector('.country-name').textContent).toBe('<img src=x onerror=alert(1)>');
    const link = card.querySelector('a.country-link');
    expect(link.rel).toBe('noopener noreferrer');
  });

  test('initTransportPage renders all countries and reacts to filters', () => {
    const html = fs.readFileSync(HTML, 'utf-8');
    document.body.innerHTML = html.slice(html.indexOf('<body>') + 6, html.indexOf('<script'));
    initTransportPage(document);

    const cards = () => document.querySelectorAll('.country-card');
    expect(cards()).toHaveLength(TRANSPORT_DATA.length);
    expect(document.getElementById('resultCount').textContent)
      .toBe(`${TRANSPORT_DATA.length} of ${TRANSPORT_DATA.length} countries`);

    const search = document.getElementById('countrySearch');
    search.value = 'kenya';
    search.dispatchEvent(new Event('input'));
    expect(cards()).toHaveLength(1);
    expect(cards()[0].dataset.country).toBe('Kenya');

    search.value = 'zzzz';
    search.dispatchEvent(new Event('input'));
    expect(cards()).toHaveLength(0);
    expect(document.getElementById('emptyState').hidden).toBe(false);
  });
});

describe('country deep links', () => {
  const cards = () => [...document.querySelectorAll('.country-card')].map((card) => card.dataset.country);

  function openGuide(query) {
    window.history.replaceState({}, '', `/public-transport.html${query}`);
    const html = fs.readFileSync(HTML, 'utf-8');
    document.body.innerHTML = html.slice(html.indexOf('<body>') + 6, html.indexOf('<script'));
    initTransportPage(document);
  }

  afterEach(() => {
    window.history.replaceState({}, '', '/');
  });

  test('country takes precedence over q and matches only the named country', () => {
    openGuide('?q=Japan&country=congo');
    expect(document.getElementById('countrySearch').value).toBe('congo');
    expect(cards()).toEqual(['Congo']);
    expect(document.getElementById('resultCount').textContent).toBe(`1 of ${TRANSPORT_DATA.length} countries`);
    const region = document.getElementById('regionFilter');
    region.value = 'Asia';
    region.dispatchEvent(new Event('change'));
    expect(cards()).toEqual([]);
    region.value = 'Africa';
    region.dispatchEvent(new Event('change'));
    expect(cards()).toEqual(['Congo']);
    const mode = document.getElementById('modeFilter');
    mode.value = 'metro';
    mode.dispatchEvent(new Event('change'));
    expect(cards()).toEqual([]);
    mode.value = 'rail';
    mode.dispatchEvent(new Event('change'));
    expect(cards()).toEqual(['Congo']);
  });

  test('decodes country names and editing the search restores free-text behavior', () => {
    openGuide('?country=Democratic%20Republic%20of%20the%20Congo');
    expect(cards()).toEqual(['Democratic Republic of the Congo']);
    const search = document.getElementById('countrySearch');
    search.value = 'congo';
    search.dispatchEvent(new Event('input'));
    expect(cards()).toEqual(expect.arrayContaining(['Congo', 'Democratic Republic of the Congo']));
  });

  test('unknown and empty country parameters show no results', () => {
    for (const query of ['?country=unknown', '?country=&q=Japan']) {
      openGuide(query);
      expect(cards()).toEqual([]);
      expect(document.getElementById('emptyState').hidden).toBe(false);
    }
  });

  test('legacy q links retain free-text searches', () => {
    openGuide('?q=shinkansen');
    expect(cards()).toEqual(['Japan']);
    expect(document.getElementById('countrySearch').value).toBe('shinkansen');
  });
});

describe('details-pane summary (Tito\'s Travel Map)', () => {
  test('getTransportInfo finds countries by name', () => {
    expect(getTransportInfo('Japan').region).toBe('Asia');
    expect(getTransportInfo('Antarctica')).toBeUndefined();
  });

  test('renders modes, highlights, tip and links for a known country', () => {
    const box = document.createElement('div');
    renderTransportSummary(box, 'Japan');
    expect(box.querySelector('strong').textContent).toBe('Public transport');
    expect(box.querySelectorAll('.mode-chip')).toHaveLength(getTransportInfo('Japan').modes.length);
    expect(box.textContent).toContain('Shinkansen');
    expect(box.querySelector('.transport-tip').textContent).toMatch(/^Tip: /);
    const hrefs = [...box.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual([mapsLink('Japan'), 'public-transport.html']);
  });

  test('falls back gracefully for a destination without data', () => {
    const box = document.createElement('div');
    renderTransportSummary(box, 'Antarctica');
    expect(box.querySelectorAll('.mode-chip')).toHaveLength(0);
    expect(box.textContent).toContain('no public transport information');
    expect(box.querySelectorAll('a')).toHaveLength(1);
  });

  test('replaces previous content when called again', () => {
    const box = document.createElement('div');
    renderTransportSummary(box, 'Japan');
    renderTransportSummary(box, 'Kenya');
    expect(box.textContent).not.toContain('Shinkansen');
    expect(box.textContent).toContain('Matatu');
  });
});

describe('page wiring', () => {
  test('travel map loads transport.js and has a transport box in the country dialog', () => {
    const map = fs.readFileSync(MAP, 'utf-8');
    expect(map).toContain('<script src="assets/js/transport.js"></script>');
    expect(map).toMatch(/<dialog id="countryDialog">[\s\S]*id="dialogTransport"[\s\S]*<\/dialog>/);
    expect(map).toContain('renderCountryTransport(country);');
  });

  test('index.html links to the public transport guide', () => {
    const index = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf-8');
    expect(index).toContain('href="public-transport.html"');
  });

  test('public-transport.html loads the external script', () => {
    const html = fs.readFileSync(HTML, 'utf-8');
    expect(html).toContain('<script src="assets/js/transport.js"></script>');
  });
});
