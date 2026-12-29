import { Board, Problem } from "./board.js";

function json(data, status = 200, extra = {}) {
  return Response.json(data, { status, headers: {
    "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...extra
  } });
}

function authorized(request, secret) {
  const key = request.headers.get("authorization");
  if (!key) return false;
  if (!secret || secret.length < 24 || key !== "Bearer " + secret) {
    throw new Problem("Reviewer key not accepted.", 403);
  }
  return true;
}

export async function handle(request, db, secret, assets) {
  try {
    const url = new URL(request.url);
    if (url.pathname !== "/api/board") {
      if (!Object.hasOwn(assets, url.pathname)) return json({ error: "Not found" }, 404);
      const [type, content] = assets[url.pathname];
      return new Response(content, { headers: {
        "Content-Type": type + "; charset=utf-8",
        "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer",
        "Content-Security-Policy": "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'"
      } });
    }
    if (!["GET", "POST"].includes(request.method)) return json({ error: "Method not allowed" }, 405);
    const secure = url.protocol === "https:";
    const cookie = (request.headers.get("cookie") || "").match(/(?:^|;\s*)cf_owner=([a-f0-9-]{36})(?:;|$)/);
    const owner = cookie?.[1] ?? crypto.randomUUID();
    const actor = { owner, reviewer: authorized(request, secret) };
    const extra = cookie ? {} : { "Set-Cookie": "cf_owner=" + owner +
      "; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800" + (secure ? "; Secure" : "") };
    const row = await db.read();
    const revision = row?.revision ?? 0;
    const board = new Board(row ? JSON.parse(row.payload) : undefined);
    if (request.method === "GET") return json({ ...board.view(actor), revision }, 200, extra);
    if (!cookie) throw new Problem("Refresh the board and enable cookies.", 401);
    if (request.headers.get("content-type")?.split(";")[0] !== "application/json" ||
        request.headers.get("x-campusfind") !== "1") throw new Problem("Invalid request.", 415);
    if (Number(request.headers.get("content-length")) > 8192) throw new Problem("Request too large.", 413);
    const raw = await request.text();
    if (raw.length > 8192) throw new Problem("Request too large.", 413);
    let body;
    try { body = JSON.parse(raw); } catch { throw new Problem("Invalid JSON."); }
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Problem("Expected an object.");
    const conflict = "Board changed. Refresh and try again.";
    if (body.revision !== revision) throw new Problem(conflict, 409);
    const result = board.apply(body, actor);
    const payload = JSON.stringify(board.snapshot());
    if (new TextEncoder().encode(payload).length > 1750000) throw new Problem("Demo storage full.", 409);
    if (!await db.write(revision, payload)) throw new Problem(conflict, 409);
    return json({ ...board.view(actor), revision: revision + 1, result });
  } catch (err) {
    if (err instanceof Problem) return json({ error: err.message }, err.status);
    return json({ error: "Could not access the board. Please retry." }, 500);
  }
}
