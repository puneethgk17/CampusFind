import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { pathToFileURL } from "node:url";
import { randomBytes } from "node:crypto";
import { handle } from "./api.js";
import { selectBoard, insertBoard, updateBoard } from "./storage.js";
import { read, collect } from "./assets.js";

export function start({ database, secret, host = "127.0.0.1", port = 3000 }) {
  if (database !== ":memory:") mkdirSync(dirname(database), { recursive: true });
  const sql = new DatabaseSync(database);
  sql.exec(read("0000_board.sql"));
  const db = {
    read: () => sql.prepare(selectBoard).get(),
    write: (rev, payload) => (rev === 0 ? sql.prepare(insertBoard).run(payload)
      : sql.prepare(updateBoard).run(payload, rev)).changes === 1
  };
  const assets = collect();
  const server = createServer(async (req, res) => {
    try {
      const parts = [];
      let length = 0;
      for await (const chunk of req) {
        length += chunk.length;
        if (length > 8192) { res.writeHead(413); res.end(); return; }
        parts.push(chunk);
      }
      const method = req.method;
      const protocol = host === "127.0.0.1" ? "http" : "https";
      const incoming = new Request(protocol + "://campus.local" + req.url, {
        method, headers: req.headers, body: ["GET", "HEAD"].includes(method) ? undefined : Buffer.concat(parts)
      });
      const response = await handle(incoming, db, secret, assets);
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch {
      if (!res.headersSent) res.writeHead(400);
      res.end();
    }
  });
  server.on("close", () => sql.close());
  return server.listen(port, host);
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const host = process.env.HOST || "127.0.0.1";
  const port = Number(process.env.PORT || 3000);
  const database = process.env.DB_PATH || ".data/board.sqlite";
  let secret = process.env.REVIEW_KEY;
  if (!secret && host === "127.0.0.1") {
    secret = randomBytes(24).toString("hex");
    console.log("Temporary local reviewer key (keep private):", secret);
  }
  if (!secret || secret.length < 24) throw Error("Set REVIEW_KEY to a private random value of at least 24 characters.");
  start({ database, secret, host, port }).on("listening", () => {
    console.log(host === "127.0.0.1" ? "CampusFind  http://127.0.0.1:" + port : "CampusFind listening on port " + port);
  });
}
