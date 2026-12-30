'use strict';

/**
 * Trip content model: validation plus the pure calculations (time zones,
 * distances, stop order, expense splitting) used to generate trip pages.
 * The format is documented in data/trips/README.md.
 */

const LEG_MODES = {
  flight: '✈️', train: '🚆', metro: '🚇', tram: '🚊', bus: '🚌',
  ferry: '⛴️', taxi: '🚕', car: '🚗', walk: '🚶',
};
const BOOKING_TYPES = {
  flight: '✈️', train: '🚆', bus: '🚌', ferry: '⛴️', car: '🚗',
  hotel: '🏨', restaurant: '🍽️', activity: '🎟️',
};

const DAY_MS = 86_400_000;
const CLUSTER_KM = 50;
const WALK_LIMIT_KM = 2.5;
const DETOUR = 1.3;
const MAX_REORDER = 7;

// ── validation ────────────────────────────────────────────────────────────────

function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
}

function isTime(value) {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function isHttpUrl(value) {
  if (typeof value !== 'string') return false;
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

function isTimezone(value) {
  if (typeof value !== 'string' || !value) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

function zonedLocalTimeProblem(date, time, timeZone) {
  if (!isDate(date) || !isTime(time) || !isTimezone(timeZone)) return null;
  try {
    zonedToUtc(date, time, timeZone);
    return null;
  } catch (error) {
    return error.message.startsWith('Ambiguous local time')
      ? 'is an ambiguous local time (DST fallback)'
      : 'is a nonexistent local time (DST gap)';
  }
}

function isAmount(value) {
  return Number.isFinite(value) && value >= 0;
}

function addDays(date, days) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Return a list of human-readable problems; an empty list means valid. */
function validateTrip(trip, id) {
  const errors = [];
  const check = (ok, message) => { if (!ok) errors.push(message); };
  const text = (value) => typeof value === 'string' && value.trim() !== '';
  const list = (value, name) => {
    if (value === undefined) return [];
    if (Array.isArray(value) && value.every((v) => v !== null && v !== undefined)) return value;
    errors.push(`${name} must be a list`);
    return [];
  };

  check(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id), 'file name must use lowercase letters, digits and hyphens');
  if (!trip || typeof trip !== 'object' || Array.isArray(trip)) return [...errors, 'trip must be an object'];

  ['title', 'icon', 'summary'].forEach((key) => check(text(trip[key]), `${key} is required`));
  check(isDate(trip.startDate), 'startDate must be a real YYYY-MM-DD date');
  check(isDate(trip.endDate), 'endDate must be a real YYYY-MM-DD date');
  check(isTimezone(trip.timezone), 'timezone must be an IANA name such as Europe/Dublin');
  check(trip.lastVerified === undefined || trip.lastVerified === null || isDate(trip.lastVerified),
    'lastVerified must be null or a YYYY-MM-DD date');
  ['travellers', 'cities', 'countries'].forEach((key) => {
    const values = list(trip[key], key);
    check(values.length > 0 && values.every(text), `${key} must list at least one name`);
    if (key === 'travellers') {
      const names = values.filter(text);
      check(new Set(names).size === names.length, 'travellers must not contain duplicate names');
    }
  });
  if (trip.guide !== undefined) {
    check(text(trip.guide?.label) && /^[\w-]+\.html$/.test(trip.guide?.url), 'guide needs a label and a page in the site root');
  }

  const days = list(trip.days, 'days');
  const bookings = list(trip.bookings, 'bookings');
  const bookingIds = new Set();
  bookings.forEach((booking, i) => {
    const at = `bookings[${i}]`;
    check(text(booking.id) && /^[a-z0-9-]+$/.test(booking.id), `${at}.id must use lowercase letters, digits and hyphens`);
    check(!bookingIds.has(booking.id), `${at}.id "${booking.id}" is used twice`);
    bookingIds.add(booking.id);
    check(Object.hasOwn(BOOKING_TYPES, booking.type), `${at}.type must be one of ${Object.keys(BOOKING_TYPES).join(', ')}`);
    check(text(booking.title), `${at}.title is required`);
    check(isDate(booking.date), `${at}.date must be a YYYY-MM-DD date`);
    check(!isDate(booking.date) || (booking.date >= trip.startDate && booking.date <= trip.endDate),
      `${at}.date must fall within the trip`);
    check(booking.time === undefined || isTime(booking.time), `${at}.time must be HH:MM`);
    const bookingDay = isDate(booking.date) ? days.find((day) => day.date === booking.date) : null;
    const bookingZone = bookingDay?.timezone || trip.timezone;
    const bookingTimeProblem = booking.time === undefined ? null
      : zonedLocalTimeProblem(booking.date, booking.time, bookingZone);
    check(!bookingTimeProblem, `${at}.time ${bookingTimeProblem} in ${bookingZone}`);
    check(booking.reference === undefined || text(booking.reference), `${at}.reference must be text`);
    check(booking.endDate === undefined || (isDate(booking.endDate) && booking.endDate > booking.date),
      `${at}.endDate must be a date after ${at}.date`);
  });

  const checkPhotos = (photos, at) => list(photos, at).forEach((photo, i) => {
    check(text(photo.label) && isHttpUrl(photo.url), `${at}[${i}] needs a label and an http(s) url`);
  });
  checkPhotos(trip.photos, 'photos');

  check(days.length > 0, 'days must contain at least one day');
  days.forEach((day, i) => {
    const at = `days[${i}]`;
    check(text(day.title), `${at}.title is required`);
    check(text(day.city), `${at}.city is required`);
    const zone = day.timezone || trip.timezone;
    if (isDate(trip.startDate)) {
      check(day.date === addDays(trip.startDate, i), `${at}.date must be ${addDays(trip.startDate, i)} (days run in order from startDate)`);
    }
    check(day.timezone === undefined || isTimezone(day.timezone), `${at}.timezone is not a known IANA name`);
    checkPhotos(day.photos, `${at}.photos`);
    list(day.stops, `${at}.stops`).forEach((stop, j) => {
      const where = `${at}.stops[${j}]`;
      const stopZone = stop.timezone === undefined ? zone : stop.timezone;
      check(text(stop.name), `${where}.name is required`);
      check(stop.timezone === undefined || isTimezone(stop.timezone), `${where}.timezone is not a known IANA name`);
      check(stop.time === undefined || isTime(stop.time), `${where}.time must be HH:MM`);
      const stopTimeProblem = stop.time === undefined ? null
        : zonedLocalTimeProblem(day.date, stop.time, stopZone);
      check(!stopTimeProblem, `${where}.time ${stopTimeProblem} in ${stopZone}`);
      check(stop.durationMinutes === undefined || (Number.isInteger(stop.durationMinutes) && stop.durationMinutes > 0),
        `${where}.durationMinutes must be a positive whole number`);
      check(stop.link === undefined || isHttpUrl(stop.link), `${where}.link must be an http(s) url`);
      check(stop.coords === undefined || (Array.isArray(stop.coords) && stop.coords.length === 2
        && stop.coords.every(Number.isFinite)
        && Math.abs(stop.coords[0]) <= 90 && Math.abs(stop.coords[1]) <= 180),
      `${where}.coords must be [latitude, longitude]`);
    });
    list(day.legs, `${at}.legs`).forEach((leg, j) => {
      const where = `${at}.legs[${j}]`;
      check(Object.hasOwn(LEG_MODES, leg.mode), `${where}.mode must be one of ${Object.keys(LEG_MODES).join(', ')}`);
      check(text(leg.from) && text(leg.to), `${where} needs from and to`);
      check(leg.depart === undefined || isTime(leg.depart), `${where}.depart must be HH:MM`);
      check(leg.arrive === undefined || isTime(leg.arrive), `${where}.arrive must be HH:MM`);
      const departTimeProblem = leg.depart === undefined ? null
        : zonedLocalTimeProblem(day.date, leg.depart, leg.departTimezone || zone);
      const arriveTimeProblem = leg.arrive === undefined ? null
        : zonedLocalTimeProblem(leg.arriveDate || day.date, leg.arrive, leg.arriveTimezone || zone);
      check(!departTimeProblem, `${where}.depart ${departTimeProblem}`);
      check(!arriveTimeProblem, `${where}.arrive ${arriveTimeProblem}`);
      check(leg.arriveDate === undefined || isDate(leg.arriveDate), `${where}.arriveDate must be a YYYY-MM-DD date`);
      ['departTimezone', 'arriveTimezone'].forEach((key) =>
        check(leg[key] === undefined || isTimezone(leg[key]), `${where}.${key} is not a known IANA name`));
      check(leg.booking === undefined || bookingIds.has(leg.booking), `${where}.booking "${leg.booking}" is not in bookings`);
    });
  });
  if (days.length > 0 && isDate(trip.startDate)) {
    check(trip.endDate === addDays(trip.startDate, days.length - 1), 'endDate must be the date of the last day');
  }

  if (trip.budget !== undefined) {
    const budget = trip.budget || {};
    check(/^[A-Z]{3}$/.test(budget.currency), 'budget.currency must be a 3-letter code such as EUR');
    list(budget.estimates, 'budget.estimates').forEach((item, i) => {
      check(text(item.category) && isAmount(item.low) && isAmount(item.high) && item.low <= item.high,
        `budget.estimates[${i}] needs a category and low <= high amounts`);
    });
    const people = new Set(Array.isArray(trip.travellers) ? trip.travellers : []);
    list(budget.expenses, 'budget.expenses').forEach((item, i) => {
      const where = `budget.expenses[${i}]`;
      check(text(item.description) && isAmount(item.amount), `${where} needs a description and an amount`);
      check(people.has(item.paidBy), `${where}.paidBy must be one of the travellers`);
      const split = item.splitBetween;
      check(split === undefined || (Array.isArray(split) && split.length > 0
        && new Set(split).size === split.length && split.every((name) => people.has(name))),
      `${where}.splitBetween must list travellers once each`);
    });
  }

  if (errors.length === 0) {
    days.forEach((day, i) => (day.legs || []).forEach((leg, j) => {
      const { start, end } = legTimes(trip, day, leg);
      check(!start || !end || end > start, `days[${i}].legs[${j}] arrives before it departs (set arriveDate for overnight journeys)`);
    }));
  }
  return errors;
}

// ── time ──────────────────────────────────────────────────────────────────────

function timeZoneFormatter(timeZone) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric',
  });
}

function zonedParts(instant, formatter) {
  return Object.fromEntries(formatter.formatToParts(instant).map((p) => [p.type, Number(p.value)]));
}

function zoneOffset(instant, formatter) {
  const parts = zonedParts(instant, formatter);
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) - instant;
}

/** Convert a wall-clock date and time in an IANA zone to a UTC Date. */
function zonedToUtc(date, time, timeZone) {
  const wall = Date.parse(`${date}T${time}:00Z`);
  if (Number.isNaN(wall)) throw new RangeError('Invalid wall-clock date or time');
  const formatter = timeZoneFormatter(timeZone);
  const wanted = {
    year: Number(date.slice(0, 4)),
    month: Number(date.slice(5, 7)),
    day: Number(date.slice(8, 10)),
    hour: Number(time.slice(0, 2)),
    minute: Number(time.slice(3, 5)),
  };
  const offsets = new Set([-2, 0, 2].map((days) =>
    zoneOffset(new Date(wall + days * DAY_MS), formatter)));
  const matches = [...offsets]
    .map((offset) => new Date(wall - offset))
    .filter((instant) => {
      const parts = zonedParts(instant, formatter);
      return Object.keys(wanted).every((key) => parts[key] === wanted[key]);
    });

  if (matches.length === 0) {
    throw new RangeError(`Nonexistent local time ${date} ${time} in ${timeZone} (DST gap)`);
  }
  if (matches.length > 1) {
    throw new RangeError(`Ambiguous local time ${date} ${time} in ${timeZone} (DST fallback)`);
  }
  return matches[0];
}

/** UTC start and end of a transport leg; either may be null when unknown. */
function legTimes(trip, day, leg) {
  const zone = day.timezone || trip.timezone;
  return {
    start: leg.depart ? zonedToUtc(day.date, leg.depart, leg.departTimezone || zone) : null,
    end: leg.arrive ? zonedToUtc(leg.arriveDate || day.date, leg.arrive, leg.arriveTimezone || zone) : null,
  };
}

// ── distance and stop order ───────────────────────────────────────────────────

function distanceKm([lat1, lon1], [lat2, lon2]) {
  const rad = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * rad) / 2) ** 2
    + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
  return 12_742 * Math.asin(Math.sqrt(a));
}

/** Rough distance and time between two stops, or null when unknown or intercity. */
function travelHint(from, to) {
  if (!from.coords || !to.coords) return null;
  const direct = distanceKm(from.coords, to.coords);
  if (direct > CLUSTER_KM) return null;
  const km = direct * DETOUR;
  const walk = km <= WALK_LIMIT_KM;
  const minutes = walk ? (km / 4.5) * 60 : 5 + (km / 20) * 60;
  return { km, minutes: Math.max(1, Math.round(minutes)), mode: walk ? 'walk' : 'transit or taxi' };
}

/** Group mapped stops so that intercity days get one map per city. */
function clusterStops(stops) {
  const clusters = [];
  stops.forEach((stop, index) => {
    if (!stop.coords) return;
    const current = clusters.at(-1);
    // A travel note on the next stop describes the transfer from this one.
    const entry = { stop, number: index + 1, startsTransfer: Boolean(stops[index + 1]?.travel) };
    if (current && distanceKm(current.at(-1).stop.coords, stop.coords) <= CLUSTER_KM) current.push(entry);
    else clusters.push([entry]);
  });
  return clusters;
}

function routeKm(entries) {
  return entries.slice(1).reduce((sum, e, i) => sum + distanceKm(entries[i].stop.coords, e.stop.coords), 0);
}

/**
 * Suggest a shorter order, keeping the first and last stops, timed stops and
 * both ends of a transfer with an explicit travel note in place. Returns null unless it saves
 * at least 15% of the distance.
 */
function suggestOrder(cluster) {
  const movable = cluster.map((_, i) => i).slice(1, -1)
    .filter((i) => !cluster[i].stop.time && !cluster[i].stop.travel && !cluster[i].startsTransfer);
  if (movable.length < 2 || movable.length > MAX_REORDER) return null;

  const current = routeKm(cluster);
  let best = null;
  let bestKm = current;
  const permute = (remaining, chosen) => {
    if (remaining.length === 0) {
      const order = [...cluster];
      movable.forEach((slot, i) => { order[slot] = cluster[chosen[i]]; });
      const km = routeKm(order);
      if (km < bestKm) { bestKm = km; best = order; }
      return;
    }
    remaining.forEach((item, i) => permute(remaining.toSpliced(i, 1), [...chosen, item]));
  };
  permute(movable, []);
  return best && bestKm <= current * 0.85 ? { order: best, savedKm: (current - bestKm) * DETOUR } : null;
}

// ── budget ────────────────────────────────────────────────────────────────────

function currencyMinorDigits(currency) {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits;
  } catch {
    return 2;
  }
}

/** Convert a decimal amount to integer minor units, rounding half up. */
function amountToMinorUnits(amount, currency = 'EUR') {
  let [mantissa, exponentText = '0'] = String(amount).toLowerCase().split('e');
  const exponent = Number(exponentText);
  const sign = mantissa.startsWith('-') ? -1 : 1;
  if (sign < 0) mantissa = mantissa.slice(1);
  const dot = mantissa.indexOf('.');
  const fraction = dot === -1 ? '' : mantissa.slice(dot + 1);
  const digitsText = (dot === -1 ? mantissa : mantissa.slice(0, dot) + fraction) || '0';
  let digits = BigInt(digitsText);
  const precision = currencyMinorDigits(currency);
  const scale = exponent - fraction.length + precision;
  let units;
  if (scale >= 0) {
    units = digits * (10n ** BigInt(scale));
  } else {
    const divisor = 10n ** BigInt(-scale);
    units = digits / divisor;
    if ((digits % divisor) * 2n >= divisor) units += 1n;
  }
  return sign * Number(units);
}

/** Work out who owes whom. Amounts use the currency's minor-unit precision. */
function settleExpenses(travellers, expenses = [], currency = 'EUR') {
  const balance = new Map(travellers.map((name) => [name, 0]));
  expenses.forEach(({ amount, paidBy, splitBetween = travellers }) => {
    const units = amountToMinorUnits(amount, currency);
    const share = Math.floor(units / splitBetween.length);
    const extra = units - share * splitBetween.length;
    balance.set(paidBy, balance.get(paidBy) + units);
    splitBetween.forEach((name, i) => balance.set(name, balance.get(name) - share - (i < extra ? 1 : 0)));
  });

  const owed = [...balance].filter(([, v]) => v > 0).map(([name, v]) => ({ name, left: v }));
  const owing = [...balance].filter(([, v]) => v < 0).map(([name, v]) => ({ name, left: -v }));
  const transfers = [];
  while (owed.length && owing.length) {
    const units = Math.min(owed[0].left, owing[0].left);
    transfers.push({ from: owing[0].name, to: owed[0].name, amount: units / (10 ** currencyMinorDigits(currency)) });
    owed[0].left -= units;
    owing[0].left -= units;
    if (owed[0].left === 0) owed.shift();
    if (owing[0].left === 0) owing.shift();
  }
  return transfers;
}

module.exports = {
  LEG_MODES, BOOKING_TYPES, addDays, validateTrip, zonedToUtc, legTimes,
  distanceKm, travelHint, clusterStops, suggestOrder, currencyMinorDigits, amountToMinorUnits, settleExpenses,
};
