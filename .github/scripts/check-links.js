#!/usr/bin/env node
'use strict';

/**
 * check-links.js
 *
 * Finds broken links and out-of-date content:
 *   - internal links, files and #fragments (always; broken ones fail)
 *   - external links (404/410 and unknown hosts fail; sites that block
 *     automated requests or time out are reported as unverified warnings)
 *   - "last verified" dates that are missing or older than MAX_AGE_DAYS (warn)
 *
 * Run directly:  npm run check:links            (add -- --internal to stay offline)
 * Run via CI:    see .github/workflows/content-check.yml
 */

const fs   = require('fs');
const path = require('path');

const { loadTrips, plainText } = require('./build-site');

const ROOT = path.join(__dirname, '..', '..');
const MAX_AGE_DAYS = 180;
const CONCURRENCY = 6;
const TIMEOUT_MS = 20_000;

function htmlPages(root) {
  const inTrips = path.join(root, 'trips');
  return [
    ...fs.readdirSync(root).filter((f) => f.endsWith('.html')),
    ...(fs.existsSync(inTrips) ? fs.readdirSync(inTrips).filter((f) => f.endsWith('.html')).map((f) => `trips/${f}`) : []),
  ].sort();
}

/** Every href/src in the markup, ignoring script bodies, templates and preconnect hints. */
function extractLinks(html) {
  // One pass over comments, scripts and tags: only the tags (and a script's opening tag) are kept.
  const tokens = /<!--[\s\S]*?--!?>|(<script\b[^>]*>)[\s\S]*?<\/script\b[^>]*>|(<\w[^>]*>)/gi;
  return [...html.matchAll(tokens)].map((m) => m[1] || m[2]).filter(Boolean)
    .filter((tag) => !/\brel="(?:preconnect|canonical)"/.test(tag))
    .flatMap((tag) => [...tag.matchAll(/\s(?:href|src)="([^"]*)"/g)].map((m) => plainText(m[1])))
    .filter(Boolean);
}

/** Broken links between the site's own files. */
function checkInternal(root = ROOT) {
  const cache = new Map();
  const read = (file) => {
    if (!cache.has(file)) cache.set(file, fs.readFileSync(path.join(root, file), 'utf-8'));
    return cache.get(file);
  };
  return htmlPages(root).flatMap((page) => extractLinks(read(page)).flatMap((link) => {
    if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(link)) return [];
    const [, pathname, fragment] = link.match(/^([^?#]*)(?:\?[^#]*)?(?:#(.*))?$/);
    const target = pathname ? path.posix.join(path.posix.dirname(page), decodeURIComponent(pathname)) : page;
    const file = path.join(root, target);
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return [`${page}: ${link} (file not found)`];
    if (fragment && target.endsWith('.html') && !read(target).includes(`id="${fragment}"`)) return [`${page}: ${link} (no such section)`];
    return [];
  }));
}

/** External URLs worth checking, mapped to the pages that use them. */
function collectExternal(root = ROOT) {
  const urls = new Map();
  const add = (link, source) => {
    if (!/^(?:https?:)?\/\//.test(link)) return;
    const url = new URL(link, 'https://example.com');
    // Google Maps answers 200 to any search or route, so checking it proves nothing.
    if (/(^|\.)google\.[a-z.]+$/.test(url.hostname) && url.pathname.startsWith('/maps')) return;
    url.hash = '';
    urls.set(url.href, (urls.get(url.href) || new Set()).add(source));
  };
  htmlPages(root).forEach((page) => extractLinks(fs.readFileSync(path.join(root, page), 'utf-8')).forEach((link) => add(link, page)));
  const script = fs.readFileSync(path.join(root, 'assets', 'js', 'script.js'), 'utf-8');
  [...script.matchAll(/'(https:\/\/images\.[^']+)'/g)].forEach((m) => add(m[1], 'assets/js/script.js'));
  return urls;
}

/** Classify one URL as ok, broken or unverified. */
async function checkUrl(url, fetchImpl = fetch) {
  try {
    const response = await fetchImpl(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; travel-link-check)' },
    });
    await response.body?.cancel();
    if (response.ok) return { state: 'ok' };
    const broken = response.status === 404 || response.status === 410;
    return { state: broken ? 'broken' : 'unverified', detail: `HTTP ${response.status}` };
  } catch (error) {
    const code = error.cause?.code || error.name;
    return { state: code === 'ENOTFOUND' ? 'broken' : 'unverified', detail: code };
  }
}

async function checkExternal(urls, fetchImpl = fetch) {
  const queue = [...urls];
  const results = [];
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (queue.length) {
      const [url, sources] = queue.shift();
      results.push({ url, sources: [...sources], ...(await checkUrl(url, fetchImpl)) });
    }
  }));
  return results.sort((a, b) => a.url.localeCompare(b.url));
}

/** Content whose "last verified" date is missing or too old. */
function checkFreshness(entries, now = new Date()) {
  return entries.flatMap(({ name, date }) => {
    if (!date) return [`${name}: never verified`];
    const parsedDate = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? new Date(`${date}T00:00:00Z`)
      : null;
    if (!parsedDate || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
      return [`${name}: invalid last verified date ${date}`];
    }
    const age = Math.floor((now - parsedDate) / 86_400_000);
    if (age < 0) return [`${name}: last verified date ${date} is in the future`];
    return age > MAX_AGE_DAYS ? [`${name}: last verified ${age} days ago (${date})`] : [];
  });
}

function freshnessEntries(root = ROOT) {
  const { REGION_LAST_VERIFIED } = require(path.join(root, 'assets', 'js', 'transport.js'));
  return [
    ...Object.entries(REGION_LAST_VERIFIED).map(([region, date]) => ({ name: `Transport guide, ${region}`, date })),
    ...loadTrips(root).map(({ id, trip }) => ({ name: `Trip ${id}`, date: trip.lastVerified })),
  ];
}

async function main() {
  const inActions = Boolean(process.env.GITHUB_ACTIONS);
  const report = (level, message) => console.log(inActions ? `::${level}::${message}` : `${level.toUpperCase()}: ${message}`);
  let failures = 0;
  const fail = (message) => { failures += 1; report('error', message); };

  checkInternal().forEach(fail);
  checkFreshness(freshnessEntries()).forEach((message) => report('warning', message));

  if (!process.argv.includes('--internal')) {
    const results = await checkExternal(collectExternal());
    results.filter((r) => r.state !== 'ok').forEach((r) => {
      const message = `${r.url} — ${r.detail} (used in ${r.sources.join(', ')})`;
      if (r.state === 'broken') fail(message);
      else report('warning', `could not verify ${message}`);
    });
    console.log(`External links: ${results.filter((r) => r.state === 'ok').length} of ${results.length} confirmed working.`);
  }
  console.log(failures ? `${failures} broken link(s).` : 'No broken links found.');
  process.exitCode = failures ? 1 : 0;
}

module.exports = { extractLinks, checkInternal, collectExternal, checkUrl, checkExternal, checkFreshness, freshnessEntries };

if (require.main === module) main();
