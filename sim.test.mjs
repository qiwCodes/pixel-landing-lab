import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {
  createWorld, randomWeights, simulate, step, replay, GROUND, RUNWAY, MAX_TICKS,
  SOFT_LIMIT, WEIGHT_COUNT, W
} from "./sim.mjs";
import {
  evolve, evaluate, benchmark, TRAIN_SEEDS, HOLDOUT_SEEDS, POPULATION, GENERATIONS
} from "./train.mjs";

const load = name => JSON.parse(readFileSync(new URL(name, import.meta.url),"utf8"));
const model = load("model.json");
const results = load("results.json");

test("a reset exactly reproduces a board, with no dependence on policy", () => {
  const start = Object.freeze(createWorld(model.demoSeed));
  assert.deepEqual(createWorld(model.demoSeed), start);
  assert.notDeepEqual(createWorld(model.demoSeed + 1), start);
  assert.deepEqual(replay(model.demoSeed, model.initial)[0], start);
  assert.deepEqual(replay(model.demoSeed, model.trained)[0], start);
  assert.throws(() => createWorld(-1));
  assert.throws(() => createWorld(1.5));
  assert.throws(() => step(start, NaN));
  assert.throws(() => step(start, model.initial.slice(1)));
  assert.throws(() => simulate(1,[...model.trained.slice(1), Infinity]));
});

test("manual and learned actions share one immutable arcade step", () => {
  const start = Object.freeze(createWorld(70));
  const raised = step(start, 1), released = step(start, -1);
  assert.ok(raised.y < released.y);
  assert.deepEqual(step(start,99),raised);
  assert.deepEqual(step(start,-99),released);
  assert.deepEqual(step(start,Array(WEIGHT_COUNT).fill(0)),step(start,0));
  const ai = step(start,model.trained);
  assert.ok(ai.action >= -1 && ai.action <= 1);
  assert.deepEqual(ai,step(start,ai.action));
  assert.equal(start.tick,0);
});

test("only a soft touchdown on the strip counts; check contact within a tick", () => {
  const touch = (contactX, speed) => {
    const halfStep = {...createWorld(23), x:contactX-2, vx:4,
      y:GROUND-speed/2, vy:(speed-.048)/.988, gust:0};
    return step(halfStep,0);
  };
  assert.equal(touch(RUNWAY.x, 1).status,"landed");
  assert.equal(touch(RUNWAY.end, 1).status,"landed");
  assert.equal(touch(RUNWAY.x-.01, 1).status,"crashed");
  assert.equal(touch(RUNWAY.end+.01, 1).status,"crashed");
  assert.equal(touch(700,SOFT_LIMIT-.0001).status,"landed");
  assert.equal(touch(700,SOFT_LIMIT+.0001).status,"crashed");
  for (const state of [touch(700,1),touch(700,2),
      step({...createWorld(0),tick:MAX_TICKS-1},1),
      step({...createWorld(0),x:W-1},1)]) {
    if (state.y < GROUND) assert.equal(state.status,"missed");
    assert.strictEqual(step(state,-1),state);
  }
});

test("held-out replay, live controls and fast CPU evaluator agree tick for tick", () => {
  for (const {seed,initial,trained} of results.pairs) {
    for (const [weights,expected] of [[model.initial,initial],[model.trained,trained]]) {
      let s = createWorld(seed);
      const states = replay(seed,weights);
      assert.ok(states.length<=MAX_TICKS+1);
      for (let tick=1; tick<states.length; ++tick) {
        assert.equal(s.status,"flying");
        s = step(s,weights);
        assert.deepEqual(s,states[tick]);
        assert.equal(s.tick,tick);
      }
      assert.equal(s.status,expected);
      assert.deepEqual(s,simulate(seed,weights));
      assert.ok(Object.values(s).every(v=>typeof v!=="number" || Number.isFinite(v)));
      if (s.status === "landed") {
        assert.equal(s.y,GROUND);
        assert.ok(s.vy <= SOFT_LIMIT && s.x >= RUNWAY.x && s.x <= RUNWAY.end);
      }
    }
  }
});

test("training and evaluation splits are disjoint, all reported outcomes recompute", () => {
  assert.equal(new Set([...TRAIN_SEEDS,...HOLDOUT_SEEDS]).size,132);
  assert.deepEqual(results.train.seeds, TRAIN_SEEDS);
  assert.deepEqual(results.holdout.seeds, HOLDOUT_SEEDS);
  assert.deepEqual(benchmark(model),results);
  for (const split of [results.train, results.holdout]) {
    for (const policy of [split.initial,split.trained]) {
      assert.equal(policy.landed + policy.crashed + policy.missed, policy.total);
      assert.equal(policy.rate,policy.landed / policy.total);
    }
  }
  assert.equal(model.demoSeed, results.demoSeed);
  assert.deepEqual(model.demoSeeds, results.demoSeeds);
  assert.ok(model.demoSeeds.every(s => HOLDOUT_SEEDS.includes(s)));
  assert.equal(simulate(model.demoSeed,model.initial).status,"crashed");
  assert.equal(simulate(model.demoSeed,model.trained).status,"landed");
  assert.ok(results.holdout.trained.landed>results.holdout.initial.landed);
});

test("baseline is the strongest of 48 random starts, not a handpicked failure", () => {
  assert.equal(model.population,POPULATION);
  assert.equal(model.initialPopulation.length,POPULATION);
  assert.equal(new Set(model.initialPopulation.map(w=>JSON.stringify(w))).size,POPULATION);
  const best = Math.max(...model.initialPopulation.map(w=>evaluate(w,TRAIN_SEEDS).fitness));
  assert.equal(evaluate(model.initial,TRAIN_SEEDS).fitness,best);
  assert.deepEqual(model.initial,model.generations[0].weights);
  assert.deepEqual(model.trained,model.generations.at(-1).weights);
  assert.deepEqual(model.trained,model.finalPopulation[0]);
  assert.deepEqual(randomWeights(100),randomWeights(100));
  assert.equal(model.generations.length, GENERATIONS+1);
  let previous = -1;
  model.generations.forEach((g,index)=>{
    assert.equal(g.generation,index);
    assert.equal(g.weights.length,WEIGHT_COUNT);
    assert.equal(evaluate(g.weights,TRAIN_SEEDS).landed,g.landed);
    assert.ok(g.landed>=previous);
    previous = g.landed;
  });
});

test("full seeded CPU retraining reproduces the checked-in champions without holdout input", () => {
  const fresh = evolve();
  assert.deepEqual(fresh.initialPopulation,model.initialPopulation);
  assert.deepEqual(fresh.finalPopulation,model.finalPopulation);
  assert.deepEqual(fresh.generations.map(g=>g.weights),model.generations.map(g=>g.weights));
});
