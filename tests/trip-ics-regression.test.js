/** @jest-environment node */
'use strict';

const assert = require('node:assert/strict');
const ics = require('../.github/scripts/lib/trip-ics');
const template = require('../data/trips/_template.json');

const trip = () => structuredClone(template);
const events = (calendar) => calendar.replace(/\r\n /g, '').match(/BEGIN:VEVENT\r\n[\s\S]*?END:VEVENT/g);

test('a linked departure preserves public booking details without exporting references', () => {
  const data = trip();
  const booking = data.bookings[0];
  Object.assign(booking, {
    title: 'Flight, special', time: '13:00', endDate: '2027-03-06',
    location: 'Terminal; 1', note: 'Gate\nA', reference: 'DO-NOT-EXPORT',
  });
  data.days[0].legs[0].note = 'Leg note';
  for (const calendar of [ics.tripCalendar(data, 'x'), ics.dayCalendar(data, 'x', 0)]) {
    const all = events(calendar);
    const leg = all.find((item) => item.includes('UID:x-day-1-leg-1@travel'));
    assert.match(leg, /LOCATION:Dublin Airport/);
    assert.match(leg, /DESCRIPTION:Leg note\\nBooking: Flight\\, special\\nBooking date: 2027-03-05 13:00\\nBooking end date: 2027-03-06\\nBooking location: Terminal\\; 1\\nGate\\nA/);
    assert.ok(!calendar.includes('DO-NOT-EXPORT'));
    assert.ok(!all.some((item) => item.includes('UID:x-booking-flight-out@travel')));
  }
});

test('arrival-only legs replace untimed bookings, but not timed bookings', () => {
  const data = trip();
  delete data.days[0].legs[0].depart;
  data.bookings[0].location = 'Arrival terminal';
  let all = events(ics.tripCalendar(data, 'x'));
  let leg = all.find((item) => item.includes('UID:x-day-1-leg-1@travel'));
  assert.match(leg, /Booking location: Arrival terminal/);
  assert.ok(!all.some((item) => item.includes('UID:x-booking-flight-out@travel')));

  data.bookings[0].time = '14:00';
  all = events(ics.tripCalendar(data, 'x'));
  leg = all.find((item) => item.includes('UID:x-day-1-leg-1@travel'));
  assert.ok(!leg.includes('Booking location:'));
  assert.ok(all.some((item) => item.includes('UID:x-booking-flight-out@travel')));
});

test('arrival-only overnight legs are assigned to the arrival day calendar', () => {
  const data = trip();
  data.days.push({
    date: '2027-03-06',
    title: 'Arrival',
    timezone: 'Europe/Dublin',
    legs: [],
  });
  data.endDate = '2027-03-06';
  data.days[0].legs = [{
    mode: 'train',
    from: 'Dublin',
    to: 'Belfast',
    arrive: '08:00',
    arriveDate: '2027-03-06',
  }];
  data.bookings = [];

  const departure = events(ics.dayCalendar(data, 'x', 0));
  const arrival = events(ics.dayCalendar(data, 'x', 1));
  assert.ok(!departure.some((item) => item.includes('UID:x-day-1-leg-1@travel')));
  assert.ok(arrival.some((item) => item.includes('UID:x-day-2-leg-1-1@travel')));

  const tripExport = events(ics.tripCalendar(data, 'x'));
  assert.equal(tripExport.filter((item) => item.includes('UID:x-day-2-leg-1-1@travel')).length, 1);
});

test('a timed booking remains when a same-ID leg departs on another day', () => {
  const data = trip();
  data.days.push({
    date: '2027-03-06',
    title: 'Return',
    timezone: 'Europe/Dublin',
    legs: [{
      mode: 'flight',
      from: 'Dublin',
      to: 'London',
      depart: '14:00',
      booking: 'flight-out',
    }],
  });
  data.endDate = '2027-03-06';
  data.days[0].legs = [{
    mode: 'flight',
    from: 'Dublin',
    to: 'London',
    arrive: '14:00',
    arriveDate: '2027-03-05',
    booking: 'flight-out',
  }];
  data.bookings[0].time = '14:00';

  const all = events(ics.tripCalendar(data, 'x'));
  assert.ok(all.some((item) => item.includes('UID:x-booking-flight-out@travel')));
});

test('arrival-only legs arriving after the trip stay with their source day', () => {
  const data = trip();
  const [leg] = data.days[0].legs;
  delete leg.depart;
  leg.arriveDate = '2027-03-08';
  for (const calendar of [ics.tripCalendar(data, 'x'), ics.dayCalendar(data, 'x', 0)]) {
    const matches = events(calendar).filter((item) => item.includes('UID:x-day-1-leg-1@travel'));
    assert.equal(matches.length, 1);
    assert.match(matches[0], /DTSTART:20270308T/);
    assert.match(matches[0], /Booking: /);
  }
});

test('bookings shown as legs still get an end event', () => {
  for (const time of ['13:00', undefined]) {
    const data = trip();
    Object.assign(data.bookings[0], { type: 'car', title: 'Car', time, endDate: '2027-03-06' });
    for (const calendar of [ics.tripCalendar(data, 'x'), ics.dayCalendar(data, 'x', 1)]) {
      const ends = events(calendar).filter((item) => item.includes('UID:x-booking-flight-out-end@travel'));
      assert.equal(ends.length, 1);
      assert.match(ends[0], /DTSTART;VALUE=DATE:20270306[\s\S]*SUMMARY:Ends: Car/);
    }
    assert.ok(!ics.tripCalendar(data, 'x').includes('UID:x-booking-flight-out@travel'));
  }
});

test('day calendars include ongoing all-day bookings without duplicating them in the trip calendar', () => {
  const data = trip();
  data.days.forEach((day) => { day.legs = []; });
  data.bookings = [{ id: 'hotel', type: 'hotel', title: 'Hotel', date: '2027-03-05', endDate: '2027-03-07' }];
  const stays = (calendar) => events(calendar).filter((item) => item.includes('UID:x-booking-hotel@travel'));
  for (const index of [0, 1]) {
    const matches = stays(ics.dayCalendar(data, 'x', index));
    assert.equal(matches.length, 1);
    assert.match(matches[0], /DTSTART;VALUE=DATE:20270305\r\nDTEND;VALUE=DATE:20270307/);
  }
  assert.equal(stays(ics.tripCalendar(data, 'x')).length, 1);

  data.bookings[0].endDate = '2027-03-06';
  assert.equal(stays(ics.dayCalendar(data, 'x', 1)).length, 0);
});

test('booking IDs ending in -end cannot collide with checkout UIDs', () => {
  const data = trip();
  data.days.forEach((day) => { day.legs = []; });
  data.bookings = [
    { id: 'hotel', type: 'hotel', title: 'Hotel', date: '2027-03-05', time: '15:00', endDate: '2027-03-06' },
    { id: 'hotel-end', type: 'hotel', title: 'Annex', date: '2027-03-06', time: '15:00', endDate: '2027-03-07' },
    { id: 'hotel-end-end', type: 'activity', title: 'Tour', date: '2027-03-06' },
  ];
  const all = events(ics.tripCalendar(data, 'x'));
  const uids = all.map((item) => item.match(/^UID:(.*)$/m)[1].trim());
  assert.equal(new Set(uids).size, uids.length);
  assert.ok(uids.includes('x-booking-hotel-end@travel'));
  assert.ok(uids.includes('x-booking-hotel-end_start@travel'));
  assert.ok(uids.includes('x-booking-hotel-end-end@travel'));
  assert.ok(uids.includes('x-booking-hotel-end-end_start@travel'));
  assert.ok(ics.dayCalendar(data, 'x', 1).includes('UID:x-booking-hotel-end_start@travel'));
});
