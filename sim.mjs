// Pixel Landing Lab: one-button arcade toy. Positions and speed are pixels and
// pixels per game tick. These rules do not model an aircraft or real controls.
export const W = 960, H = 540, FPS = 30, MAX_TICKS = 270, GROUND = 440;
export const RUNWAY = Object.freeze({ x: 570, end: 875 });
export const SOFT_LIMIT = 1.35;
export const INPUTS = 6, HIDDEN = 6;
export const WEIGHT_COUNT = (INPUTS + 1) * HIDDEN + HIDDEN + 1;
const center = (RUNWAY.x + RUNWAY.end) / 2;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));

function checkSeed(seed) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw new RangeError("Seed must be an unsigned 32-bit integer");
}

// Mulberry32; separate streams for the game board and the search.
export function stream(seed) {
  checkSeed(seed);
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let n = Math.imul(state ^ (state >>> 15), state | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomWeights(seed) {
  const rnd = stream(seed);
  return Array.from({length: WEIGHT_COUNT}, () => 1.6 * rnd() - 0.8);
}

const pitch = (vy) => clamp(vy * 0.105, -0.35, 0.46);
export function createWorld(seed) {
  const rnd = stream(seed);
  const x = 60 + 50 * rnd(), y = 95 + 145 * rnd();
  const drift = (rnd() - 0.5) * 0.5, vy = -0.6 + 2.2 * rnd();
  const wind = (rnd() - 0.5) * 0.5, vx = 3.5 + drift + wind, phase = 2*Math.PI*rnd();
  return {seed, tick: 0, x, y, vx, vy, tilt: pitch(vy), action: 0, status: "flying",
    wind, phase, gust: 0.029 * Math.sin(phase)};
}

function checkWeights(w) {
  if (!w || w.length !== WEIGHT_COUNT || typeof w.every !== "function" ||
      !w.every(Number.isFinite)) throw new TypeError("Expected 49 finite weights");
}

// A 6 → 6 → 1 network; all weights and biases come from evolution, never from
// the target outcome. No seed, future state, label or replay is an input.
function infer(s, w) {
  const a = (s.x - center) / 560, b = (GROUND - s.y) / 350, c = s.vy / 4;
  const d = (s.vx - 3.5) * 2, e = s.wind * 4, f = s.gust / 0.029;
  let z = w[WEIGHT_COUNT - 1];
  for (let i=0, j=0; i<HIDDEN; i++, j+=INPUTS+1) {
    z += w[42+i] * Math.tanh(w[j]*a + w[j+1]*b + w[j+2]*c +
                              w[j+3]*d + w[j+4]*e + w[j+5]*f + w[j+6]);
  }
  return Math.tanh(z);
}

// One ruleset for the live game, recording, training, and holdout checks.
// Only this internal function mutates a private state.
function advance(s, action) {
  const vy = clamp(s.vy * 0.988 + 0.048 + s.gust - 0.105 * action, -3.8, 5.2);
  const fraction = s.y + vy >= GROUND ? (GROUND - s.y) / vy : 1;
  s.x += s.vx * fraction;
  s.y = Math.max(34, s.y + vy);
  s.vy = s.y === 34 ? Math.max(0, vy) : vy;
  s.action = action;
  s.tilt = pitch(s.vy);
  s.tick++;
  if (s.y >= GROUND) {
    s.y = GROUND;
    const onStrip = s.x >= RUNWAY.x && s.x <= RUNWAY.end;
    s.status = onStrip && s.vy <= SOFT_LIMIT ? "landed" : "crashed";
  } else if (s.x >= W || s.tick >= MAX_TICKS) {
    s.status = "missed";
  }
  // The phase changes only the screen-space bounce. Horizontal drift is
  // included in vx, never added again by the renderer.
  s.gust = 0.029 * Math.sin(s.phase + s.tick * 0.060);
  return s;
}

export function step(world, weightsOrAction) {
  if (world.status !== "flying") return world;
  let action;
  if (typeof weightsOrAction === "number") {
    if (!Number.isFinite(weightsOrAction)) throw new TypeError("Expected a finite lift");
    action = clamp(weightsOrAction, -1, 1);
  } else {
    checkWeights(weightsOrAction);
    action = infer(world, weightsOrAction);
  }
  return advance({...world}, action);
}

export function replay(seed, weights) {
  checkWeights(weights);
  const s = createWorld(seed), frames = [{...s}];
  while (s.status === "flying") {
    advance(s, infer(s, weights));
    frames.push({...s});
  }
  return frames;
}

// Allocation-free inner loop, same actions and transitions as replay().
export function simulate(seed, weights) {
  checkWeights(weights);
  const s = createWorld(seed);
  while (s.status === "flying") advance(s, infer(s, weights));
  return s;
}
