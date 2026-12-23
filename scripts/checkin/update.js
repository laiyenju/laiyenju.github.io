// One check-in → the new location.json, if it says anything new (run by .github/workflows/checkin.yml, README 3.5).
// Usage: PLACE=home LABEL="" node scripts/checkin/update.js last.json > location.json
// Prints nothing when there is nothing to publish: the file stays as it is.
// The file is public, so it says only what the calendar does not already say about today, and never a time or a position:
//   {}                                              a usual day: weekdays the office, weekends and HOLIDAYS home
//   { "day": "2026-12-23", "place": "home" }        a weekday at home (or "office": a weekend at the office)
//   { "day": "2026-12-23", "label": "at a café" }   words of an out check-in, shown for the rest of that day
// Arriving at the office on a usual weekday therefore publishes nothing: the push itself would tell when.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');

// left_home and left_office say where Yen is not: nothing to publish. Still accepted, so an old Shortcut does not fail.
const PLACES = ['home', 'office', 'out', 'left_home', 'left_office'];
const MORNING = [9, 12]; // a weekday home check-in between these hours is a day at home; later it is only coming home early
const place = String(process.env.PLACE || '').trim();
if (!PLACES.includes(place)) { console.error(`place must be one of: ${PLACES.join(', ')}`); process.exit(1); }

let last = {};
try { last = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) || {}; } catch (e) {}

const scenes = fs.readFileSync(path.join(__dirname, '../../assets/js/scenes.js'), 'utf8');
const HOLIDAYS = vm.runInNewContext('(' + scenes.match(/const HOLIDAYS = (\{[^}]*\});/)[1] + ')');
const now = new Date((Date.parse(process.env.NOW || '') || Date.now()) + 8 * 3600e3); // Taipei, UTC+8 (NOW: for tests)
const day = now.toISOString().slice(0, 10), hour = now.getUTCHours();
const rest = [0, 6].includes(now.getUTCDay()) || !!HOLIDAYS[day.slice(5)];
const usual = rest ? 'home' : 'office';

const known = last.day === day ? last : {};
let today = known.place || usual, label = known.label;
if (place === 'office') today = 'office';
if (place === 'home' && !rest && hour >= MORNING[0] && hour < MORNING[1]) today = 'home';
if (place === 'out') label = String(process.env.LABEL || '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'out somewhere in the city';

const news = { ...(today !== usual && { place: today }), ...(label && { label }) };
const next = JSON.stringify(Object.keys(news).length ? { day, ...news } : {}, null, 2);
// an older file for another day says nothing about today, so it can stay; one with check-in times (the format before this) can not
const before = 'at' in last ? null : JSON.stringify(known, null, 2);
if (next !== before) process.stdout.write(next + '\n');
