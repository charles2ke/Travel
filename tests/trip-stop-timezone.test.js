/** @jest-environment node */
'use strict';

const assert = require('node:assert/strict');
const model = require('../.github/scripts/lib/trip-model');
const ics = require('../.github/scripts/lib/trip-ics');
const template = require('../data/trips/_template.json');

const trip = () => structuredClone(template);
const events = (calendar) => calendar.replace(/\r\n /g, '').match(/BEGIN:VEVENT\r\n[\s\S]*?END:VEVENT/g);
const byUid = (calendar, uid) => events(calendar).find((event) => event.includes(`UID:${uid}@travel`));

test('stop timezones override day and trip zones in both calendars only for that stop', () => {
  const data = trip();
  const day = data.days[0];
  day.timezone = 'America/New_York';
  day.stops = [
    { name: 'Tokyo', time: '10:00', timezone: 'Asia/Tokyo', durationMinutes: 90 },
    { name: 'Day zone', time: '10:00' },
  ];
  data.days[1].stops = [{ name: 'Trip zone', time: '10:00' }];
  data.bookings.push({ id: 'tour', type: 'activity', title: 'Tour', date: day.date, time: '10:00' });
  assert.deepEqual(model.validateTrip(data, 'x'), []);

  for (const calendar of [ics.dayCalendar(data, 'x', 0), ics.tripCalendar(data, 'x')]) {
    assert.match(byUid(calendar, 'x-day-1-stop-1'), /DTSTART:20270305T010000Z\r\nDTEND:20270305T023000Z/);
    assert.match(byUid(calendar, 'x-day-1-stop-2'), /DTSTART:20270305T150000Z/);
    assert.match(byUid(calendar, 'x-booking-tour'), /DTSTART:20270305T150000Z/);
    assert.match(byUid(calendar, 'x-day-1-leg-1'), /DTSTART:20270305T140000Z/);
  }
  assert.match(byUid(ics.dayCalendar(data, 'x', 1), 'x-day-2-stop-1'), /DTSTART:20270306T100000Z/);
  assert.match(byUid(ics.tripCalendar(data, 'x'), 'x-day-2-stop-1'), /DTSTART:20270306T100000Z/);
});

test('stop timezone determines whether a local time is in a DST gap', () => {
  const data = trip();
  data.startDate = data.endDate = '2026-03-08';
  data.timezone = 'UTC';
  data.days = [{ date: data.startDate, city: 'New York', title: 'Day', timezone: 'America/New_York',
    stops: [{ name: 'Stop', time: '02:30', timezone: 'UTC' }] }];
  data.bookings = [];
  assert.deepEqual(model.validateTrip(data, 'x'), []);
  assert.match(byUid(ics.tripCalendar(data, 'x'), 'x-day-1-stop-1'), /DTSTART:20260308T023000Z/);

  delete data.days[0].stops[0].timezone;
  assert.match(model.validateTrip(data, 'x').join('\n'), /stops\[0\]\.time.*DST gap.*America\/New_York/);
  data.days[0].timezone = 'UTC';
  data.days[0].stops[0].timezone = 'America/New_York';
  assert.match(model.validateTrip(data, 'x').join('\n'), /stops\[0\]\.time.*DST gap.*America\/New_York/);
});

test('ambiguous fallback times are rejected for stops, bookings and transport legs', () => {
  const data = trip();
  data.startDate = '2026-11-01';
  data.endDate = '2026-11-02';
  data.days[0].date = data.startDate;
  data.days[0].timezone = 'America/New_York';
  data.days[0].stops = [{ name: 'Stop', time: '01:30' }];
  data.days[0].legs[0].depart = '01:30';
  data.days[0].legs[0].departTimezone = 'America/New_York';
  data.days[0].legs[0].arrive = '01:30';
  data.days[0].legs[0].arriveTimezone = 'America/New_York';
  data.bookings[0].date = data.startDate;
  data.bookings[0].time = '01:30';
  data.bookings[1].date = data.startDate;
  data.days[1].date = data.endDate;

  const errors = model.validateTrip(data, 'x').join('\n');
  assert.match(errors, /stops\[0\]\.time is an ambiguous local time \(DST fallback\)/);
  assert.match(errors, /bookings\[0\]\.time is an ambiguous local time \(DST fallback\)/);
  assert.match(errors, /legs\[0\]\.depart is an ambiguous local time \(DST fallback\)/);
  assert.match(errors, /legs\[0\]\.arrive is an ambiguous local time \(DST fallback\)/);
});

test('rejects ambiguous half-hour fallback times', () => {
  assert.throws(
    () => model.zonedToUtc('2026-04-05', '01:45', 'Australia/Lord_Howe'),
    /Ambiguous local time.*DST fallback/,
  );
});

test('invalid stop timezone is rejected even when the stop has no time', () => {
  for (const timezone of ['Mars/Base', '', null, 123]) {
    const data = trip();
    data.days[0].stops = [{ name: 'Stop', timezone }];
    assert.match(model.validateTrip(data, 'x').join('\n'), /days\[0\]\.stops\[0\]\.timezone.*IANA/);
  }
});
