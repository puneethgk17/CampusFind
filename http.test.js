import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { start } from "./server.js";
import { sample } from "./data.js";

async function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(),"cf-test-"));
  const secret = randomBytes(32).toString("hex");
  let server, url;
  async function open() {
    server = start({port:0,database:join(dir,"test.sqlite"),secret});
    await once(server,"listening");
    url = "http://127.0.0.1:" + server.address().port;
  }
  async function close() { const closed = once(server,"close"); server.close(); await closed; }
  t.after(async () => { await close(); rmSync(dir,{recursive:true,force:true}); });
  await open();
  const call = async (cookie, body, key) => {
    const headers = { "Content-Type":"application/json", "X-CampusFind":"1" };
    if (cookie) headers.cookie = cookie;
    if (key) headers.Authorization = "Bearer " + key;
    const res = await fetch(url + "/api/board", {headers,method:body ? "POST" : "GET",body:body ? JSON.stringify(body) : undefined});
    return { status:res.status, data:await res.json(),cookie:res.headers.get("set-cookie")?.split(";")[0] };
  };
  return { url,call,secret, restart:async () => { await close(); await open(); } };
}

test("Private evidence, authorization failures and claimant-only status over HTTP", async t => {
  const {call,secret,url} = await fixture(t);
  const user = await call(), stranger = await call();
  const report = await call(user.cookie,{action:"claim",id:"CF-0002",alias:"TestRaven",evidence:"Indigo paper inside",revision:0});
  assert.equal(report.data.own[0].status,"Pending");
  const outsider = await call(stranger.cookie);
  assert.deepEqual(outsider.data.own,[]);
  for (const response of [report,outsider]) assert.doesNotMatch(JSON.stringify(response.data),/Indigo|TestRaven|owner|history|pending/);
  assert.equal((await call(null,null,"invalid")).status,403);
  const reviewer = await call(stranger.cookie,null,secret);
  assert.equal(reviewer.data.pending[0].evidence,"Indigo paper inside");
  const decision = {action:"review",id:"Q-1",decision:"Approved",verified:true,revision:1};
  assert.equal((await call(user.cookie,decision)).status,403);
  assert.equal((await call(stranger.cookie,decision,secret)).status,200);
  assert.equal((await call(user.cookie)).data.own[0].status,"Approved");
  for (const path of ["/src/api.js","/server.js","/.data/board.sqlite","/.git/config","/.env"])
    assert.equal((await fetch(url + path)).status,404);
});
test("Simultaneous writers cannot silently overwrite a snapshot", async t => {
  const {call,restart} = await fixture(t);
  const {cookie} = await call();
  const payload = {...sample(1)[0],action:"add",revision:0};
  const pair = await Promise.all([call(cookie,payload),call(cookie,payload)]);
  assert.deepEqual(pair.map(r => r.status).sort(),[200,409]);
  await restart();
  const result = await call(cookie);
  assert.equal(result.data.items.length,61);
  assert.equal(result.data.items[60].editable,true);
  assert.equal(result.data.revision,1);
});
test("Malformed requests, missing cookies and unsupported actions fail safely", async t => {
  const {url,call} = await fixture(t);
  const {cookie} = await call();
  assert.equal((await call(null, {action:"undo",revision:0})).status,401);
  const post = (body,headers={}) => fetch(url + "/api/board",{method:"POST",headers:{cookie,...headers},body});
  assert.equal((await post("{}")).status,415);
  assert.equal((await post("bad",{"content-type":"application/json","x-campusfind":"1"})).status,400);
  assert.equal((await call(cookie,{action:"bogus",id:"CF-0001",revision:0})).status,400);
  assert.equal((await call(cookie)).data.revision,0);
});
