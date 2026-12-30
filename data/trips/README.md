# Trip data

Each `*.json` file here is one trip. To add a trip:

1. Copy `_template.json` to `<trip-id>.json`. The file name becomes the address:
   `lisbon-2027.json` is published at `trips/lisbon-2027.html`.
2. Fill it in and run `npm run serve`, which rebuilds the site and opens it at
   http://localhost:1985.
3. Commit the data file. CI, deployment and the README job rebuild everything
   else, so committing the generated files is optional.

The build creates the trip page, home page card, calendar files, search entries,
sitemap entry and offline cache entry. It stops with a list of problems if the
data is invalid. Files starting with `_` are ignored.

> **This repository and site are public.** Do not put booking references,
> ticket numbers, home addresses or other private details in these files. Type
> references into the Bookings table on the trip page instead: they stay in that
> browser and appear on the printout.

## Trip

| Field | Required | Notes |
|---|---|---|
| `title`, `icon`, `summary` | yes | Shown on the home page; title and summary also appear in link previews |
| `startDate`, `endDate` | yes | `YYYY-MM-DD` |
| `timezone` | yes | IANA name, e.g. `Europe/Lisbon`; used for the calendar export |
| `travellers`, `cities`, `countries` | yes | Lists of names; traveller names must be unique |
| `days` | yes | One entry per date, in order |
| `bookings`, `budget`, `photos` | no | See below |
| `guide` | no | `label` and `url` of a hand-built page in the site root |
| `lastVerified` | no | Date someone last checked the details, or `null` |

## Day

`date`, `title` and `city` are required. Optional: `note`, `timezone` (when it
differs from the trip), `stops`, `legs` and `photos`.

**Stops** need a `name`. Optional:

- `location`: Google Maps search text, also used in the calendar
- `coords`: `[latitude, longitude]`; needed for the sketch map, travel times and
  stop-order suggestion
- `time` (`HH:MM`, 24-hour) and `durationMinutes`; only timed stops become timed
  calendar events
- `timezone`: IANA name for the stop's local time, overriding the day and trip
  timezones for validation and calendar export. Without it, the day timezone
  applies, or the trip timezone if the day has none. Local times in daylight-saving
  gaps are invalid, as are times repeated during the autumn clock change: an
  `HH:MM` value and timezone must identify exactly one instant. The data format
  has no field to choose between the two occurrences.
- `travel`: replaces the estimated travel time from the previous stop
- `note` and `link`

**Legs** need `mode` (`flight`, `train`, `metro`, `tram`, `bus`, `ferry`, `taxi`,
`car` or `walk`), `from` and `to`. Optional: `depart`, `arrive`, `arriveDate` (for
overnight journeys), `departTimezone`, `arriveTimezone`, `booking` (a booking `id`)
and `note`. Leave a time out if you do not know it.

Timed bookings use the trip timezone (or the matching day's timezone when one is
set). Like stop and leg times, booking times must not fall in a daylight-saving
gap or repeated autumn hour.

## Bookings, budget and photos

- **Bookings** need `id`, `type` (`flight`, `train`, `bus`, `ferry`, `car`, `hotel`,
  `restaurant` or `activity`), `title` and `date`. Optional: `time`, `endDate`
  (check-out), `location`, `note` and `reference` (public, so only for codes that
  give no access to the booking).
- **Budget** has a `currency` code, `estimates` (`category`, `low`, `high`) and
  `expenses` (`description`, `amount`, `paidBy` and optional `splitBetween`,
  which defaults to everyone). The page works out who owes what.
- **Photos**, on a trip or a day, are links with a `label` and `url`.
