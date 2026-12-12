import {writeFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {resolve} from "node:path";
import {simulate, stream, randomWeights, RUNWAY, SOFT_LIMIT, GROUND} from "./sim.mjs";

export const SEARCH_SEED = 20261212;
export const POPULATION = 48, GENERATIONS = 40;
export const TRAIN_SEEDS = Object.freeze(Array.from({length:32}, (_,i)=>1001+i));
export const HOLDOUT_SEEDS = Object.freeze(Array.from({length:100}, (_,i)=>7001+i));
const middle = (RUNWAY.x + RUNWAY.end) / 2;

export function evaluate(weights, seeds) {
  let landed = 0, crashed = 0, missed = 0, shaping = 0;
  for (const seed of seeds) {
    const s = simulate(seed, weights);
    if (s.status === "landed") landed++;
    else if (s.status === "crashed") crashed++;
    else missed++;
    // Rank by number landed first. Shaping only breaks ties: seek the strip's
    // interior, avoid hard impacts or leaving the board still airborne.
    const distance = Math.abs(s.x - middle)/220 + (GROUND - s.y)/150;
    const speed = Math.abs(s.vy - 0.65*SOFT_LIMIT) / 2;
    shaping += 1/(1 + distance + speed);
  }
  const total = seeds.length;
  return {landed, crashed, missed, total, rate: landed/total, fitness: landed + shaping/(total+1)};
}

export function evolve() {
  // Both search and selection are restricted to the same 32 training seeds.
  const rand = stream(SEARCH_SEED);
  const initialPopulation = Array.from({length: POPULATION},
    () => randomWeights(Math.floor(rand()*4294967296)));
  let pool = initialPopulation.slice();
  const generations = [];
  for (let generation=0; generation<=GENERATIONS; generation++) {
    const ranked = pool.map(weights => ({weights,...evaluate(weights,TRAIN_SEEDS)}))
      .sort((x,y) => y.fitness - x.fitness);
    const best = ranked[0];
    generations.push({generation,...best});
    if (generation === GENERATIONS) {
      return {population: POPULATION, searchSeed: SEARCH_SEED, architecture: [6,6,1],
        initial: generations[0].weights, trained: best.weights, generations,
        initialPopulation, finalPopulation: ranked.map(entry=>entry.weights)};
    }
    // Keep four elites. Generate children from the top quarter; blend
    // parents from the same layer ordering or mutate the leader directly.
    const elites = ranked.slice(0,4).map(entry=>entry.weights);
    const pick = () => ranked[Math.floor(rand()**2 * POPULATION/4)].weights;
    pool = elites.slice();
    while (pool.length < POPULATION) {
      const a = rand()<0.38 ? best.weights : pick(), b = pick();
      const mix = rand()<0.65 ? 0 : rand()*0.5;
      const amp = (rand()<0.13 ? 0.55 : 0.34*(1 - generation/GENERATIONS) + 0.036);
      pool.push(a.map((v,i) => {
        const noise = rand()<0.55 ? amp * (rand()+rand()+rand()-1.5) : 0;
        return Math.max(-4,Math.min(4, v+(b[i]-v)*mix + noise));
      }));
    }
  }
}

function summary(m, seeds) {
  const stats = w => {
    const {fitness, ...counts} = evaluate(w,seeds);
    return counts;
  };
  return {seeds, initial: stats(m.initial), trained: stats(m.trained)};
}

export function benchmark(m) {
  const train = summary(m,TRAIN_SEEDS);
  const holdout = summary(m,HOLDOUT_SEEDS);
  const pairs = HOLDOUT_SEEDS.map(seed=>({seed,initial:simulate(seed,m.initial).status,
                                         trained:simulate(seed,m.trained).status}));
  const demoSeed = pairs.find(p=>p.initial==="crashed" && p.trained==="landed")?.seed ?? HOLDOUT_SEEDS[0];
  const demoSeeds = [demoSeed,...HOLDOUT_SEEDS.filter(x=>x!==demoSeed)].slice(0,12);
  return {searchSeed:SEARCH_SEED,population:POPULATION,generations:GENERATIONS,
    baseline:"highest training fitness among generation 0 random candidates",
    selection:"training-only elitism; holdout not used for fitness or champion selection",
    demoChoice:"first held-out crash-to-landing pair, if any; illustration only",
    train,holdout,pairs,demoSeed,demoSeeds};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const model = evolve();
  const rollup = model.generations.filter(g=>g.generation%5===0).map(g=>g.landed);
  console.log("Training landings/32 every five generations:", rollup);
  if (!process.argv.includes("--train-only")) {
    const results = benchmark(model);
    model.demoSeed = results.demoSeed;
    model.demoSeeds = results.demoSeeds;
    writeFileSync(new URL("model.json",import.meta.url), JSON.stringify(model,null,2)+"\n");
    writeFileSync(new URL("results.json",import.meta.url), JSON.stringify(results,null,2)+"\n");
    console.log("Holdout:",results.holdout.initial,"->",results.holdout.trained,"demo seed",results.demoSeed);
  }
}
