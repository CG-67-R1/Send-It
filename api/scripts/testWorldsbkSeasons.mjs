/**
 * WorldSBK season fetch: current year plus next year, so Events still lists
 * rounds after the static current-year calendar has finished.
 *
 * Usage: node api/scripts/testWorldsbkSeasons.mjs
 * Exit 0 on pass, 1 on fail.
 */
import { getCalendarEvents, worldsbkSeasonsToFetch } from '../calendar.js';

let failed = 0;

function assert(label, cond) {
  if (cond) {
    console.log(`OK   ${label}`);
    return;
  }
  failed += 1;
  console.error(`FAIL ${label}`);
}

function upcomingWorldsbk(events, today) {
  return (events || []).filter((event) => {
    if (event.series !== 'worldsbk') return false;
    const end = event.endDate || event.startDate;
    return Boolean(end && end >= today);
  });
}

const december2026 = new Date('2026-12-21T12:00:00Z');
const seasons = worldsbkSeasonsToFetch(december2026);
assert(
  'December 2026 fetches 2026 and 2027 WorldSBK seasons',
  seasons.length === 2 && seasons[0] === '2026' && seasons[1] === '2027'
);

const today = new Date().toISOString().slice(0, 10);
const auEvents = await getCalendarEvents(true);
const auUpcoming = upcomingWorldsbk(auEvents, today);
assert(
  `AU calendar lists upcoming WorldSBK rounds after the 2026 season (found ${auUpcoming.length})`,
  auUpcoming.length > 0
);
assert(
  'AU calendar includes the 2027 Phillip Island WorldSBK round',
  auUpcoming.some((event) => event.startDate === '2027-02-20')
);

const ukEvents = await getCalendarEvents(true, 'uk');
const ukUpcoming = upcomingWorldsbk(ukEvents, today);
assert(
  `UK calendar lists upcoming WorldSBK rounds (found ${ukUpcoming.length})`,
  ukUpcoming.length > 0
);
assert(
  'UK calendar includes the 2027 Phillip Island WorldSBK round from the live next-season fetch',
  ukUpcoming.some((event) => event.startDate === '2027-02-20')
);
assert(
  'UK calendar keeps the curated 2027 Donington WorldSBK round',
  ukUpcoming.some((event) => event.startDate === '2027-07-09')
);

if (failed) {
  console.error(`\n${failed} check(s) failed`);
  process.exit(1);
}
console.log('\nAll WorldSBK season checks passed');
