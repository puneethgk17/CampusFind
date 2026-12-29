import { readFileSync } from "node:fs";
export const read = path => readFileSync(new URL("./" + path.split("/").pop(), import.meta.url), "utf8");
export function collect() {
  const assets = {
    "/": ["text/html", read("web/index.html")],
    "/style.css": ["text/css", read("web/style.css")]
  };
  for (const file of ["web/app.js", "web/art.js", "src/dsa.js", "src/data.js", "src/bench.js"]) {
    assets["/" + file] = ["text/javascript", read(file)];
  }
  return assets;
}
