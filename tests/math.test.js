import test from 'node:test';
import assert from 'node:assert/strict';
import { distance, angleTo, clamp, W, H } from '../src/utils/math.js';

// ---- distance ----

test('distance: same point returns 0', () => {
  assert.equal(distance(0, 0, 0, 0), 0);
});

test('distance: horizontal line', () => {
  assert.equal(distance(0, 0, 3, 0), 3);
});

test('distance: 3-4-5 triangle', () => {
  assert.equal(distance(0, 0, 3, 4), 5);
});

test('distance: negative coordinates', () => {
  assert.equal(distance(-3, -4, 0, 0), 5);
});

test('distance: symmetry (a→b equals b→a)', () => {
  assert.equal(distance(1, 2, 4, 6), distance(4, 6, 1, 2));
});

// ---- angleTo ----

test('angleTo: due east is 0', () => {
  assert.equal(angleTo(0, 0, 1, 0), 0);
});

test('angleTo: due south is PI/2', () => {
  assert.equal(angleTo(0, 0, 0, 1), Math.PI / 2);
});

test('angleTo: due west is PI', () => {
  assert.equal(angleTo(0, 0, -1, 0), Math.PI);
});

test('angleTo: due north is -PI/2', () => {
  assert.equal(angleTo(0, 0, 0, -1), -Math.PI / 2);
});

// ---- clamp ----

test('clamp: value within range unchanged', () => {
  assert.equal(clamp(5, 0, 10), 5);
});

test('clamp: value below min returns min', () => {
  assert.equal(clamp(-5, 0, 10), 0);
});

test('clamp: value above max returns max', () => {
  assert.equal(clamp(15, 0, 10), 10);
});

test('clamp: value equal to min', () => {
  assert.equal(clamp(0, 0, 10), 0);
});

test('clamp: value equal to max', () => {
  assert.equal(clamp(10, 0, 10), 10);
});

// ---- constants ----

test('W equals 480', () => {
  assert.equal(W, 480);
});

test('H equals 720', () => {
  assert.equal(H, 720);
});
