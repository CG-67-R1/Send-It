/**
 * Guard: after a season ends, Events must still list the next published
 * MotoGP and WorldSBK rounds from the curated static calendars.
 */
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { getCalendarEvents } from '../calendar.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FALLBACK = join(__dirname, '..', 'data', 'calendar-static.json');
const AU_PACK = join(__dirname, '..', '..', 'packs', 'regions', 'au', 'calendar', 'static.json');

function fail(message) {
  console.error(`FAIL ${message}`);
  process.exitCode = 1;
}

function pass(message) {
  console.log(`OK   ${message}`);
}

function load(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function seasonRounds(list, year) {
  return (list || []).filter((ev) => String(ev.startDate || '').startsWith(String(year)));
}

function assertSeason(label, list, year, expected) {
  const rounds = seasonRounds(list, year);
  if (rounds.length !== expected) {
    fail(`${label} ${year} count ${rounds.length}, expected ${expected}`);
    return;
  }
  const starts = rounds.map((ev) => ev.startDate);
  const sorted = [...starts].sort();
  if (starts.join() !== sorted.join()) {
    fail(`${label} ${year} rounds are not in date order`);
    return;
  }
  pass(`${label} ${year}: ${rounds.length} rounds`);
}

const fallback = load(FALLBACK);
const auPack = load(AU_PACK);

assertSeason('fallback MotoGP', fallback.motogp, 2026, 22);
assertSeason('fallback MotoGP', fallback.motogp, 2027, 22);
assertSeason('fallback WorldSBK', fallback.worldsbk, 2026, 12);
assertSeason('fallback WorldSBK', fallback.worldsbk, 2027, 12);
assertSeason('AU pack MotoGP', auPack.motogp, 2027, 22);
assertSeason('AU pack WorldSBK', auPack.worldsbk, 2027, 12);

const adelaide = seasonRounds(auPack.motogp, 2027).find((ev) => ev.title === 'Australian GP');
if (!adelaide || adelaide.venue !== 'Adelaide Street Circuit' || adelaide.startDate !== '2027-11-12') {
  fail('AU pack 2027 Australian GP is not the Adelaide Street Circuit weekend');
} else {
  pass('AU pack 2027 Australian GP is Adelaide 12–14 Nov');
}

const phillipIsland = seasonRounds(auPack.worldsbk, 2027).find((ev) => ev.title === 'Australian Round');
if (!phillipIsland || phillipIsland.startDate !== '2027-02-19') {
  fail('AU pack 2027 WorldSBK Australian Round is not 19–21 Feb at Phillip Island');
} else {
  pass('AU pack 2027 WorldSBK Australian Round is Phillip Island 19–21 Feb');
}

const auEvents = await getCalendarEvents(true);
const ukEvents = await getCalendarEvents(true, 'uk');

function seasonEvents(events, series, year) {
  return events.filter(
    (ev) => ev.series === series && String(ev.startDate || '').startsWith(String(year))
  );
}

const auMoto = seasonEvents(auEvents, 'motogp', 2027);
const auSbk = seasonEvents(auEvents, 'worldsbk', 2027);
const ukMoto = seasonEvents(ukEvents, 'motogp', 2027);
const ukSbk = seasonEvents(ukEvents, 'worldsbk', 2027);

if (auMoto.length < 22) fail(`AU /calendar 2027 MotoGP ${auMoto.length}, expected at least 22`);
else pass(`AU /calendar 2027 MotoGP ${auMoto.length}`);

if (auSbk.length < 12) fail(`AU /calendar 2027 WorldSBK ${auSbk.length}, expected at least 12`);
else pass(`AU /calendar 2027 WorldSBK ${auSbk.length}`);

if (ukMoto.length < 22) fail(`UK /calendar 2027 MotoGP ${ukMoto.length}, expected at least 22`);
else pass(`UK /calendar 2027 MotoGP ${ukMoto.length}`);

if (ukSbk.length < 12) fail(`UK /calendar 2027 WorldSBK ${ukSbk.length}, expected at least 12`);
else pass(`UK /calendar 2027 WorldSBK ${ukSbk.length}`);

if (!auMoto.some((ev) => ev.title === 'Australian GP' && ev.venue === 'Adelaide Street Circuit')) {
  fail('AU /calendar is missing the 2027 Australian GP at Adelaide');
} else {
  pass('AU /calendar includes 2027 Australian GP at Adelaide');
}

if (process.exitCode) {
  console.error('calendar season checks failed');
  process.exit(1);
}
console.log('calendar season checks passed');
