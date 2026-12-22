/**
 * Lock AU calendar cache selection: a newer git cache must win over the
 * deployed file, and a wiped remote payload must not replace a good local cache.
 */
import http from 'http';
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const LOCAL_CACHE = JSON.parse(
  readFileSync(join(__dirname, '..', 'data', 'au-road-race-events.json'), 'utf8')
);

function assert(cond, message) {
  if (!cond) throw new Error(message);
}

function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(server.address().port));
  });
}

function close(server) {
  return new Promise((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
}

function remotePayload(updatedAt, events) {
  return {
    updatedAt,
    sourceCount: 26,
    eventCount: events.length,
    errors: [],
    events,
  };
}

function fillerEvents(count, prefix) {
  return Array.from({ length: count }, (_, i) => ({
    name: `${prefix} ${i + 1}`,
    start_date: '2027-03-01',
    end_date: '2027-03-01',
    state: 'SA',
    venue: 'Mac Park',
    organiser: 'Test',
    source_id: 'test',
    source_url: 'https://example.test/calendar',
    entry_url: 'https://example.test/calendar',
    discipline: 'road_race',
    notes: null,
    confidence: 'high',
  }));
}

async function withRemote(handler, fn) {
  const server = http.createServer(handler);
  const port = await listen(server);
  const previous = process.env.AU_EVENTS_CACHE_URL;
  process.env.AU_EVENTS_CACHE_URL = `http://127.0.0.1:${port}/au-road-race-events.json`;
  try {
    await fn();
  } finally {
    if (previous == null) delete process.env.AU_EVENTS_CACHE_URL;
    else process.env.AU_EVENTS_CACHE_URL = previous;
    await close(server);
  }
}

async function loadCalendar() {
  const { getCalendarEvents } = await import(`../calendar.js?test=${Date.now()}-${Math.random()}`);
  return getCalendarEvents(true, 'au');
}

const marker = {
  name: 'Remote Cache Marker Round',
  start_date: '2027-03-20',
  end_date: '2027-03-21',
  state: 'VIC',
  venue: 'Phillip Island',
  organiser: 'Test',
  source_id: 'test',
  source_url: 'https://example.test/calendar',
  entry_url: 'https://example.test/calendar',
  discipline: 'road_race',
  notes: null,
  confidence: 'high',
};

await withRemote(
  (_req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify(
        remotePayload('2099-01-01T00:00:00.000Z', [...fillerEvents(10, 'Remote filler'), marker])
      )
    );
  },
  async () => {
    const events = await loadCalendar();
    assert(
      events.some((ev) => ev.title === marker.name && ev.startDate === marker.start_date),
      'newer remote cache should replace the deployed AU events file'
    );
  }
);

await withRemote(
  (_req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(remotePayload('2099-01-01T00:00:00.000Z', [])));
  },
  async () => {
    const events = await loadCalendar();
    const localTitle = LOCAL_CACHE.events.find((ev) => ev.start_date >= '2026-12-22')?.name;
    assert(localTitle, 'local cache should still contain an upcoming event for the fallback check');
    assert(
      events.some((ev) => ev.title === localTitle),
      'empty remote cache must not wipe the deployed AU events file'
    );
    assert(
      !events.some((ev) => ev.title === marker.name),
      'empty remote cache must not leak a previous remote marker'
    );
  }
);

await withRemote(
  (_req, res) => {
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('nope');
  },
  async () => {
    const events = await loadCalendar();
    const localTitle = LOCAL_CACHE.events.find((ev) => ev.start_date >= '2026-12-22')?.name;
    assert(
      events.some((ev) => ev.title === localTitle),
      'failed remote fetch must fall back to the deployed AU events file'
    );
  }
);

process.env.AU_EVENTS_CACHE_URL = 'off';
{
  const events = await loadCalendar();
  const localTitle = LOCAL_CACHE.events.find((ev) => ev.start_date >= '2026-12-22')?.name;
  assert(
    events.some((ev) => ev.title === localTitle),
    'AU_EVENTS_CACHE_URL=off should keep serving the local cache file'
  );
}

console.log('AU calendar cache load tests passed');
