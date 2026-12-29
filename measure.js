import { benchmark } from "./bench.js";
const results = [];
for (const field of ["name", "date"]) {
  for (const n of [50, 100, 500]) results.push(benchmark(n, field));
}
console.log(JSON.stringify({ runtime: process.version, date: new Date().toISOString(), results }, null, 2));
