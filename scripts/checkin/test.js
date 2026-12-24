// Checks what a check-in publishes (update.js): node scripts/checkin/test.js
'use strict';
const { execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const assert = require('assert');

const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'checkin-')), 'last.json');
// one check-in after `last`, at a Taipei time → the published file, or null when nothing changes
function checkIn(last, taipei, PLACE, LABEL = '') {
  fs.writeFileSync(file, JSON.stringify(last));
  const out = execFileSync('node', [path.join(__dirname, 'update.js'), file], { env: { ...process.env, PLACE, LABEL, NOW: taipei + ':00+08:00' } }).toString();
  assert(!/\d\d:\d\d/.test(out), 'a time is published: ' + out);
  return out ? JSON.parse(out) : null;
}
const WED = '2026-12-23', SAT = '2026-12-26', HOLIDAY = '2026-12-25'; // a Friday
const home = { day: WED, place: 'home' }, office = { day: SAT, place: 'office' }, cafe = { day: WED, label: 'at a café' };

for (const [what, got, want] of [
  ['a usual weekday at the office publishes nothing', checkIn({}, WED + 'T09:03', 'office'), null],
  ['leaving publishes nothing', checkIn({}, WED + 'T18:40', 'left_office'), null],
  ['a weekday at home, in the morning', checkIn({}, WED + 'T10:30', 'home'), home],
  ['a day off, said early', checkIn({}, WED + 'T07:10', 'home'), home],
  ['a day off, said in the afternoon', checkIn({}, WED + 'T15:00', 'home'), home],
  ['a day off, said in the evening', checkIn({}, WED + 'T21:30', 'home'), home],
  ['the same again publishes nothing', checkIn(home, WED + 'T11:00', 'home'), null],
  ['then the office after all', checkIn(home, WED + 'T14:00', 'office'), {}],
  ['a weekend at home publishes nothing', checkIn({}, SAT + 'T10:30', 'home'), null],
  ['a weekend at the office', checkIn({}, SAT + 'T10:00', 'office'), office],
  ['home later on that weekend: still an office day', checkIn(office, SAT + 'T16:00', 'home'), null],
  ['a holiday at the office', checkIn({}, HOLIDAY + 'T10:00', 'office'), { day: HOLIDAY, place: 'office' }],
  ['out, with words', checkIn({}, WED + 'T15:00', 'out', ' at a <café> '), { day: WED, label: 'at a café' }],
  ['out, without words', checkIn({}, WED + 'T15:00', 'out'), { day: WED, label: 'out somewhere in the city' }],
  ['the words stay for the day', checkIn(cafe, WED + 'T19:20', 'office'), null],
  ['a day off, with a while at a café', checkIn(cafe, WED + 'T19:20', 'home'), { ...home, label: 'at a café' }],
  ['yesterday says nothing about today', checkIn(cafe, '2026-12-24T09:00', 'office'), null],
  ['the old format, with times, is replaced', checkIn({ place: 'left_office', label: 'on the way home', at: '2026-12-21T10:40:00Z', homes: [] }, WED + 'T09:03', 'office'), {}],
]) assert.deepStrictEqual(got, want, what);
console.log('Check-ins publish the right things, and no times.');
