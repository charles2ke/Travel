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
