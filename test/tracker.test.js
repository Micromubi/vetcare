import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze, growthBand, ageLabel } from '../src/core/analysis.js';
import { today, addDays, daysBetween, validDay } from '../src/core/dates.js';
import { mergeBackup } from '../src/core/backup.js';
import { load, save } from '../src/core/storage.js';

const animal = { id:'one', name:'Bingo', species:'dog', birthDate:'2025-10-01' };
const empty = { version:1, animals:[], logs:[], events:[] };
const log = { id:'weight', animalId:'one', date:'2026-11-01', metrics:{ weight:18 } };
const event = { id:'visit', animalId:'one', date:'2026-10-10', type:'vet-visit', title:'Follow up', nextDue:'2026-10-12' };
const backup = { version:1, animals:[animal], logs:[log], events:[event] };
const analyzeOn = overrides => analyze({ animal, today:'2026-11-02', logs:[log], events:[], ...overrides });

test('restore merges records without replacing newer device data', () => {
  const original = { ...empty, animals:[{ ...animal,name:'Updated' }] };
  const json = JSON.stringify(backup);
  const next = mergeBackup(original, json, ['dog']);
  assert.equal(next.animals[0].name, 'Updated');
  assert.deepEqual(next.logs, [log]);
  assert.deepEqual(next.events, [event]);
  assert.deepEqual(mergeBackup(next,json), next);
  assert.equal(original.logs.length, 0);
});

test('invalid backups are rejected before any records can change', () => {
  const bad = [
    {version:2}, {logs:{}}, {animals:[animal,animal]}, {animals:[{...animal,name:{}}]},
    {animals:[{...animal,photo:'https://example.org/image.png'}]},
    {logs:[{...log,animalId:'missing'}]}, {logs:[{...log,date:'2026-02-29'}]},
    {logs:[{...log,metrics:{weight:'18'}}]}, {logs:[{...log,metrics:{activity:10}}]},
    {events:[{...event,nextDue:'no'}]}, {events:[{...event,type:'unknown'}]},
  ];
  for (const patch of bad) assert.throws(() => mergeBackup(empty, JSON.stringify({...backup,...patch})));
  assert.throws(() => mergeBackup(empty, JSON.stringify(backup), ['goat']));
  assert.equal(empty.animals.length, 0);
});

test('day boundaries use local time and calendar arithmetic', () => {
  const date = new Date('2026-12-31T23:30:00Z');
  date.getTimezoneOffset = () => -60;
  assert.equal(today(date), '2027-01-01');
  assert.equal(addDays('2024-02-28', 2), '2024-03-01');
  assert.equal(daysBetween('2024-03-09','2024-03-11'), 2);
  assert(!validDay('2024-11-31'));
  assert.equal(ageLabel(730),'2 yrs');
});

test('newer completed records supersede reminders, future records do not', () => {
  const changed = { ...event, id:'new', title:' follow UP ', nextDue:'2026-11-05' };
  const future = { ...event, id:'later', date:'2027-02-12', nextDue:null };
  const result = analyzeOn({events:[event,changed,future]});
  assert.equal(result.due.length, 1);
  assert.equal(result.due[0].inDays, 3);
  assert.equal(result.status,'ok');
  assert.equal(analyzeOn({events:[event,future]}).alerts[0].id, 'due-visit');
});

test('measurements and alerts stay with the animal and date selected', () => {
  const logs = [log,{...log, animalId:'two',metrics:{weight:200}},
    {...log, date:'2026-11-03',metrics:{weight:90}}, {...log, date:'2026-11-02', metrics:{activity:0}}];
  const result = analyzeOn({logs});
  assert.equal(result.lastWeight.v, 18);
  assert.equal(result.logCount, 2);
  assert.equal(result.status,'soon');
  assert.equal(analyzeOn({logs, today:'2026-11-10'}).status,'ok');
});

test('growth interpolation and adult range use the requested units', () => {
  const breed = { growth:{ageUnit:'weeks', points:[{age:2,min:1,max:3},{age:4,min:3,max:5}]}, adultWeightKg:{female:[6,8]} };
  assert.deepEqual(growthBand(breed,21), {min:2,max:4});
  assert.deepEqual(growthBand(breed,80,'female'), {min:6,max:8});
  assert.equal(growthBand(breed,null),null);
});

test('a full storage quota does not mask unsaved data with an older copy', () => {
  globalThis.window = { localStorage:{ getItem: () => '"old"', setItem: () => { throw new Error('quota'); } } };
  try {
    assert.equal(load('data'), 'old');
    assert.equal(save('data','new'),false);
    assert.equal(load('data'),'new');
  } finally { delete globalThis.window; }
});
