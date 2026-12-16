import assert from 'node:assert/strict';
import {createGameTiming, MAX_STEPS, STEP_SECONDS} from './game-timing.js';

for (const hz of [10, 15, 20, 30, 45, 50, 60, 75, 90, 120, 144, 165]) {
  for (const target of [45, 60]) {
    const timing = createGameTiming();
    let draws = 0, seconds = 0, arrivals = 0;
    for (let i = 0; i <= hz * 10; ++i) {
      const ms = Math.round(i * 10000 / hz) / 10;
      timing.advance(ms, dt => {
        assert.equal(dt, STEP_SECONDS);
        seconds += dt;
        if (seconds >= (arrivals + 1) * 1.2) arrivals++;
      });
      if (timing.shouldRender(ms, target)) draws++;
    }
    assert.equal(timing.snapshot().ticks, 600);
    assert(Math.abs(seconds - 10) < 1e-9);
    assert.equal(arrivals, 8);
    assert.equal(timing.snapshot().skippedMs, 0);
    assert(Math.abs(draws - (1 + 10 * Math.min(hz, target))) <= 1, JSON.stringify({hz, target, draws}));
  }
}
const t = createGameTiming();
const noop = () => {};
assert.equal(t.advance(0, noop), 0);
assert.equal(t.advance(100, noop), 6);
assert.equal(t.advance(100, noop), 0);
assert.equal(t.advance(10100, noop), MAX_STEPS);
assert.equal(t.snapshot().skippedMs, 9750);
assert.equal(t.advance(10101, noop), 0);
t.reset();
assert.equal(t.advance(120000, noop), 0);
assert.equal(t.advance(120017, noop), 1);
assert(t.shouldRender(120017, 60));
assert(!t.shouldRender(120018, 60));
assert(t.shouldRender(120018, 45));
t.resetSimulation();
assert.equal(t.advance(240000, noop), 0);
assert.equal(t.advance(240016, noop), 0);
assert.equal(t.advance(240017, noop), 1);
console.log('game-timing-smoke PASS');
