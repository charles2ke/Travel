'use strict';

/** iCalendar (RFC 5545) export. Timed events are written in UTC so no VTIMEZONE is needed. */

const { addDays, legTimes, zonedToUtc } = require('./trip-model');

const escapeText = (value) => String(value)
  .replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Fold to 75 octets per line without splitting a multi-byte character. */
function fold(line) {
  const out = [];
  let current = '';
  let bytes = 0;
  for (const char of line) {
    const size = Buffer.byteLength(char);
    if (bytes + size > 75) {
      out.push(current);
      current = ' ';
      bytes = 1;
    }
    current += char;
    bytes += size;
  }
  return [...out, current].join('\r\n');
}

const utc = (date) => date.toISOString().replace(/[-:]|\.\d{3}/g, '');
const dateValue = (date) => date.replace(/-/g, '');

function event({ uid, stamp, summary, start, end, date, endDate, location, description }) {
  return [
    'BEGIN:VEVENT',
    `UID:${uid}@travel`,
    `DTSTAMP:${stamp}`,
    ...(date
      ? [`DTSTART;VALUE=DATE:${dateValue(date)}`, `DTEND;VALUE=DATE:${dateValue(endDate || addDays(date, 1))}`, 'TRANSP:TRANSPARENT']
      : [`DTSTART:${utc(start)}`, ...(end ? [`DTEND:${utc(end)}`] : [])]),
    `SUMMARY:${escapeText(summary)}`,
    ...(location ? [`LOCATION:${escapeText(location)}`] : []),
    ...(description ? [`DESCRIPTION:${escapeText(description)}`] : []),
    'END:VEVENT',
  ];
}

function dayEvents(trip, id, day, index, includeOngoing = false) {
  const stamp = `${dateValue(trip.startDate)}T000000Z`;
  const uid = `${id}-day-${index + 1}`;
  const zone = day.timezone || trip.timezone;
  const stops = day.stops || [];
  const replacesBooking = (leg, booking, legDate) =>
    leg.booking === booking.id
    && (
      (leg.depart && legDate === booking.date)
      || (!booking.time && leg.arrive && legDate === booking.date)
    );
  const events = [event({
    uid, stamp, date: day.date,
    summary: `Day ${index + 1}: ${day.title}`,
    location: day.city,
    description: [day.note, ...stops.map((s, i) => `${i + 1}. ${s.time ? `${s.time} ` : ''}${s.name}`)].filter(Boolean).join('\n'),
  })];

  stops.forEach((stop, i) => {
    if (!stop.time) return;
    const start = zonedToUtc(day.date, stop.time, stop.timezone === undefined ? zone : stop.timezone);
    const end = stop.durationMinutes ? new Date(start.getTime() + stop.durationMinutes * 60_000) : null;
    events.push(event({ uid: `${uid}-stop-${i + 1}`, stamp, start, end, summary: stop.name, location: stop.location, description: stop.note }));
  });

  trip.days.forEach((sourceDay, sourceIndex) => {
    (sourceDay.legs || []).forEach((leg, legIndex) => {
      // Arrival-only legs go on the arrival day; outside the trip they stay with the source day.
      const exportDate = !leg.depart && trip.days.some((d) => d.date === leg.arriveDate) ? leg.arriveDate : sourceDay.date;
      if (exportDate !== day.date) return;

      const { start, end } = legTimes(trip, sourceDay, leg);
      if (!start && !end) return;
      const booking = (trip.bookings || []).find((b) => replacesBooking(leg, b, sourceDay.date));
      const legUid = sourceDay.date === day.date
        ? `${uid}-leg-${legIndex + 1}`
        : `${uid}-leg-${sourceIndex + 1}-${legIndex + 1}`;
      events.push(event({
        uid: legUid, stamp,
        start: start || end,
        end: start ? end : null,
        summary: `${start ? '' : 'Arrive: '}${leg.mode[0].toUpperCase()}${leg.mode.slice(1)} ${leg.from} → ${leg.to}`,
        location: start ? leg.from : leg.to,
        description: [
          leg.note,
          booking && `Booking: ${booking.title}`,
          booking && `Booking date: ${booking.date}${booking.time ? ` ${booking.time}` : ''}`,
          booking?.endDate && `Booking end date: ${booking.endDate}`,
          booking?.location && `Booking location: ${booking.location}`,
          booking?.note,
        ].filter(Boolean).join('\n'),
      }));
    });
  });

  // Bookings already shown as a timed transport leg are not repeated. A booking with its
  // own time is only repeated by a leg that has the departure, not just the arrival.
  const legs = trip.days.flatMap((d) => (d.legs || []).map((leg) => ({ leg, date: d.date })));
  const shownAsLeg = (b) => legs.some(({ leg, date }) => replacesBooking(leg, b, date));
  const bookings = (trip.bookings || []).filter((b) => !shownAsLeg(b));
  // A day calendar also needs the all-day bookings that started earlier and still cover it.
  // The trip calendar already has them from their start day.
  const ongoing = (b) => includeOngoing && !b.time && b.date < day.date && day.date < b.endDate;
  bookings.filter((b) => b.date === day.date || ongoing(b)).forEach((booking) => {
    events.push(event({
      // The underscore is outside the allowed booking-id alphabet, separating starts
      // whose IDs end in "-end" from the existing checkout UID namespace.
      uid: `${id}-booking-${booking.id}${booking.id.endsWith('-end') ? '_start' : ''}`, stamp,
      ...(booking.time ? { start: zonedToUtc(booking.date, booking.time, zone) } : { date: booking.date, endDate: booking.endDate }),
      summary: booking.title, location: booking.location, description: booking.note,
    }));
  });
  // A timed event has no room for the end date, so it gets an all-day event of its own, on
  // that day. So does a booking whose start is shown as a leg. An end date after the trip
  // stays with the start so that it is not lost.
  (trip.bookings || []).filter((b) => b.endDate && (b.time || shownAsLeg(b)) && day.date === (b.endDate > trip.endDate ? b.date : b.endDate)).forEach((booking) => {
    events.push(event({
      uid: `${id}-booking-${booking.id}-end`, stamp, date: booking.endDate,
      summary: `${booking.type === 'hotel' ? 'Check-out' : 'Ends'}: ${booking.title}`, location: booking.location,
    }));
  });
  return events.flat();
}

function calendar(name, events) {
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tito Travel//Trip library//EN', 'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${escapeText(name)}`, ...events, 'END:VCALENDAR',
  ].map(fold).join('\r\n') + '\r\n';
}

const dayCalendar = (trip, id, index) =>
  calendar(`${trip.title} – day ${index + 1}`, dayEvents(trip, id, trip.days[index], index, true));

const tripCalendar = (trip, id) =>
  calendar(trip.title, trip.days.flatMap((day, i) => dayEvents(trip, id, day, i)));

module.exports = { dayCalendar, tripCalendar, fold, escapeText };
