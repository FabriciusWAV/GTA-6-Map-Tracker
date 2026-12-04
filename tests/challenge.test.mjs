import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './harness.mjs';

const { App } = load(['js/util.js', 'js/challenge.js']);
const C = App.Challenge;
const J = (x) => JSON.parse(JSON.stringify(x));          // vm arrays → plain arrays
const P = (s) => J(C.parse(s).map((r) => r.k + ': ' + r.label));

test('splits the challenge line from the place text', () => {
  const s = C.split('On a ramped building at the edge of the canal\n\nChallenge: Land the jump using a JoBuilt Rubble');
  assert.equal(s.text, 'On a ramped building at the edge of the canal');
  assert.equal(s.kind, 'challenge');
  assert.equal(s.line, 'Land the jump using a JoBuilt Rubble');
  assert.equal(C.split('Just a place').line, '');
});

test('vehicle, speed, distance, trick', () => {
  assert.deepEqual(P('Land the jump going over 75mph using a vehicle from the Pickups category'), ['vehicle: Any Pickup (Pickups class)', 'speed: Over 75 mph']);
  assert.deepEqual(P('Land a double blackflip using a Maibatsu Sanchez'), ['vehicle: Maibatsu Sanchez', 'trick: Double backflip']);
  assert.deepEqual(P('Land the jump with a distance over 150ft'), ['distance: Over 150 ft']);
  assert.deepEqual(P('Land the jump going over 40mpg using a yellow taxi'), ['vehicle: Yellow taxi', 'speed: Over 40 mph']);
  assert.deepEqual(P('Land the jump going over 70mph and land a backflip'), ['speed: Over 70 mph', 'trick: Backflip']);
  assert.deepEqual(P('Land the jump using a stolen Bravado Bison'), ['vehicle: Bravado Bison (stolen)']);
  assert.deepEqual(P('Land the jump using a personal vehicle'), ['vehicle: Your personal vehicle']);
});

test('where, wanted, partner, radio, extras, chain', () => {
  assert.deepEqual(P('Land a backflip over Thundergolf'), ['trick: Backflip', 'where: Over Thundergolf']);
  assert.deepEqual(P('Land the jump on Interstate 97'), ['where: On Interstate 97']);
  assert.deepEqual(P('Land the jump with a 2-star wanted level using a Maibatsu Sanchez'), ['vehicle: Maibatsu Sanchez', 'wanted: 2-star wanted level']);
  assert.deepEqual(P('Land the jump with your partner while listening to Back Country Radio'), ['partner: With your partner', 'radio: Radio: Back Country Radio']);
  assert.deepEqual(P('Land the jump using a law enforcement vehicle with the siren on'), ['vehicle: A police vehicle', 'extra: Siren on']);
  assert.deepEqual(P('Land the jump using a convertible with the roof down'), ['vehicle: Convertible', 'extra: Roof down']);
  assert.deepEqual(P('Land the jump over a train using a law enforcement vehicle'), ['vehicle: A police vehicle', 'where: Over a train']);
  assert.deepEqual(P('Chain both jumps from 7777 Ocean Beach to the Nolan Center while listening to Honey FM'),
    ['chain: Chain both jumps in one go', 'where: From 7777 Ocean Beach to the Nolan Center', 'radio: Radio: Honey FM']);
  assert.deepEqual(P('Land the jump over the lower rooftop with a 4-star wanted level'), ['where: Over the lower rooftop', 'wanted: 4-star wanted level']);
});

test('base jump par time', () => {
  assert.deepEqual(J(C.parse('0:35.000', 'par time')), [{ k: 'time', label: 'Beat the par time: 0:35' }]);
});
