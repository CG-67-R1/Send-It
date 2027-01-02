#!/usr/bin/env node
/**
 * Regression lock for Track Walk session isolation and web photo persistence.
 * Run from repo root: node scripts/test-track-walk-fixes.mjs
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const trees = ['app', 'android-app'];
let failed = 0;

function read(rel) {
  return readFileSync(join(root, rel), 'utf8');
}

function assert(cond, message) {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${message}`);
  } else {
    console.log(`OK   ${message}`);
  }
}

for (const tree of trees) {
  const screen = read(`${tree}/src/screens/TrackWalkScreen.tsx`);
  const photos = read(`${tree}/src/storage/trackWalkPhotos.ts`);

  assert(
    /if \(trackId && trackId !== track\.id\) \{\s*setEntries\(\[\]\);/.test(screen),
    `${tree}: switching Track Walk circuits clears in-progress entries`
  );
  assert(
    screen.includes('photoUris.length !== draftPhotos.length'),
    `${tree}: saving a corner note refuses a partial photo persist`
  );
  assert(
    photos.includes("Platform.OS !== 'web'") && photos.includes('persistWebPhoto'),
    `${tree}: web Track Walk photos persist without a document directory`
  );
  assert(
    !/if \(!dir \|\| sourceUris\.length === 0\) return \[\];/.test(photos),
    `${tree}: missing documentDirectory no longer drops photos as an empty list`
  );
}

if (failed) {
  console.error(`\n${failed} check(s) failed`);
  process.exit(1);
}
console.log('\nAll Track Walk regression checks passed');
