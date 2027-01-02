/**
 * UK Events must keep dated BSB rounds after the previous season ends.
 * Usage: node scripts/testUkBsb2027.mjs
 */
import { getCalendarEvents } from '../calendar.js';

const EXPECTED_2027 = [
  ['Round 1 – Oulton Park', '2027-05-01', '2027-05-03'],
  ['Round 2 – Donington Park GP', '2027-05-21', '2027-05-23'],
  ['Round 3 – Knockhill', '2027-06-18', '2027-06-20'],
  ['Round 4 – Snetterton', '2027-07-02', '2027-07-04'],
  ['Round 5 – Brands Hatch GP', '2027-07-16', '2027-07-18'],
  ['Round 6 – Oulton Park', '2027-07-30', '2027-08-01'],
  ['Round 7 – Thruxton', '2027-08-06', '2027-08-08'],
  ['Round 8 – Cadwell Park', '2027-08-28', '2027-08-30'],
  ['Round 9 – TT Circuit Assen', '2027-09-17', '2027-09-19'],
  ['Round 10 – Donington Park GP', '2027-10-01', '2027-10-03'],
  ['Round 11 – Brands Hatch GP', '2027-10-15', '2027-10-17'],
];

const events = await getCalendarEvents(true, 'uk');
const bsb2027 = events.filter((e) => e.series === 'bsb' && String(e.startDate || '').startsWith('2027-'));
const bsb2026 = events.filter((e) => e.series === 'bsb' && String(e.startDate || '').startsWith('2026-'));

const failures = [];

if (bsb2026.length !== 11) {
  failures.push(`expected 11 dated 2026 BSB rounds, got ${bsb2026.length}`);
}
if (bsb2027.length !== EXPECTED_2027.length) {
  failures.push(`expected ${EXPECTED_2027.length} dated 2027 BSB rounds, got ${bsb2027.length}`);
}

for (const [title, startDate, endDate] of EXPECTED_2027) {
  const match = bsb2027.find((e) => e.title === title);
  if (!match) {
    failures.push(`missing 2027 BSB round: ${title}`);
    continue;
  }
  if (match.startDate !== startDate || match.endDate !== endDate) {
    failures.push(
      `${title}: expected ${startDate}–${endDate}, got ${match.startDate}–${match.endDate}`
    );
  }
}

if (failures.length) {
  console.error('UK BSB 2027 calendar check failed:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(`UK BSB 2027 calendar check passed (${bsb2027.length} rounds).`);
