// Simulation and presentation share a monotonic time source but have separate budgets.
// Account for ordinary slow frames. Discard long suspensions rather than fast-forwarding a shift.
export const STEP_SECONDS = 1 / 60;
export const MAX_STEPS = 15;
const STEP_MS = STEP_SECONDS * 1000;
const CLOCK_EPSILON_MS = 1e-6;
const FRAME_TOLERANCE_MS = 0.5;

export function createGameTiming() {
  let previous = null;
  let remainder = 0;
  let due = null;
  let lastTarget = null;
  let ticks = 0;
  let skippedMs = 0;

  function resetSimulation() {
    previous = null;
    remainder = 0;
  }

  function reset() {
    resetSimulation();
    due = null;
  }

  function advance(now, step) {
    if (previous === null || now < previous) {
      previous = now;
      remainder = 0;
      return 0;
    }
    const elapsed = now - previous;
    previous = now;
    const accepted = Math.min(elapsed, MAX_STEPS * STEP_MS);
    skippedMs += elapsed - accepted;
    remainder += accepted;
    let count = 0;
    while (count < MAX_STEPS && remainder + CLOCK_EPSILON_MS >= STEP_MS) {
      remainder = Math.max(0, remainder - STEP_MS);
      ++count;
      ++ticks;
      step(STEP_SECONDS);
    }
    return count;
  }

  function shouldRender(now, targetFps) {
    const period = 1000 / targetFps;
    if (lastTarget !== targetFps) {
      lastTarget = targetFps;
      due = null;
    }
    if (due !== null && now + FRAME_TOLERANCE_MS < due) return false;
    // Keep the original deadline across fractional vsync timestamps. Never repay a missed frame.
    due = (due === null || now - due >= period ? now : due) + period;
    return true;
  }

  return {advance, shouldRender, reset, resetSimulation,
    snapshot: () => ({ticks, skippedMs, remainderMs: remainder, stepSeconds: STEP_SECONDS})};
}
