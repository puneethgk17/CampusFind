import { Catalogue, linearId, compareBy, bubbleSort, insertionSort } from "./dsa.js";
import { sample } from "./data.js";

// Repeated calls make short lookups visible even on coarse browser clocks.
function measure(action, repetitions) {
  let answer;
  const stats = { comparisons: 0 };
  for (let i = 0; i < 3; i++) answer = action(stats);
  stats.comparisons = 0;
  const start = performance.now();
  for (let i = 0; i < repetitions; i++) answer = action(stats);
  return {
    us: (performance.now() - start) * 1000 / repetitions,
    comparisons: stats.comparisons / repetitions,
    answer, repetitions
  };
}

export function benchmark(n, field = "name") {
  const input = sample(n), cat = new Catalogue(input);
  const compare = compareBy(field), id = input[n - 1].id;
  const rows = [];
  const add = (algorithm, time, space, run) => {
    const { answer, ...metrics } = run;
    rows.push({ n, algorithm, ...metrics, time, space });
    return answer;
  };
  const a = add("Linear ID", "O(n)", "O(1)", measure(s => linearId(cat.records, id, s), 3000));
  const b = add("Hash ID", "O(1) avg, O(n) worst", "O(1)", measure(s => cat.byId.get(id, s), 3000));
  const runs = n === 500 ? 5 : 20;
  const c = add("Bubble", "O(n²) avg/worst", "O(1)", measure(s => bubbleSort(input.slice(), compare, s), runs));
  const d = add("Insertion", "O(n²) avg/worst", "O(1)", measure(s => insertionSort(input.slice(), compare, s), runs));
  if (a?.id !== id || b?.id !== id || c.length !== n || d.length !== n) throw Error("Wrong result size or lookup");
  for (let i = 0; i < n; i++) {
    if (c[i].id !== d[i].id || (i && compare(c[i - 1], c[i]) > 0)) throw Error("Order differs");
  }
  return { field, id, rows, equal: true };
}
