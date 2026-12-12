import { readFile } from "node:fs/promises";
import { evaluate } from "./train.mjs";
import { replay } from "./sim.mjs";

const model = JSON.parse(await readFile(new URL("./model.json", import.meta.url), "utf8"));
const seeds = Array.from({length: 1000}, (_, i) => 9001 + i);
const failed = seeds.flatMap((seed) => {
  const result = replay(seed, model.trained);
  const s = (result.frames ?? result).at(-1);
  return s.status === "landed" ? [] : [{seed, status:s.status,tick:s.tick,x:s.x,vy:s.vy}];
});
console.log(JSON.stringify({
  suite: "additional fixed seeds; used only after weights were frozen",
  range: [9001,10000], initial: evaluate(model.initial,seeds), trained: evaluate(model.trained,seeds), failed
}, null, 2));
