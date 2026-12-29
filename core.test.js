import { test } from "node:test";
import assert from "node:assert/strict";
import { LinkedList, Stack, Queue, HashTable, Catalogue, linearSearch, linearId, bubbleSort, insertionSort, compareBy } from "./dsa.js";
import { sample } from "./data.js";
import { Board } from "./board.js";
import { benchmark } from "./bench.js";

const a = {owner:"a",reviewer:false}, b = {owner:"b",reviewer:false}, admin = {owner:"r",reviewer:true};
const claim = (id, alias = "Demo") => ({action:"claim",id,alias,evidence:"Blue stitch on the lining."});
const decide = (id, decision) => ({action:"review",id,decision,verified:true});
const item = { ...sample(1)[0], action:"add" };

test("Linked list handles head, middle, tail, missing and last deletion", () => {
  const list = new LinkedList();
  for (const id of [1,2,3,4]) list.append({id});
  for (const id of [2,1,4,3]) assert.equal(list.remove(id).id, id);
  assert.equal(list.remove(1), null);
  assert.deepEqual([list.size,list.head,list.tail],[0,null,null]);
  list.append({id:5}); assert.equal(list.tail,list.head);
});
test("A single bucket retains distinct keys, upserts and misses", () => {
  const table = new HashTable(1);
  table.set("A",1); table.set("B",2); table.set("A",3);
  assert.equal(table.get("A"),3); assert.equal(table.get("B"),2);
  table.delete("A"); assert.equal(table.get("A"),null);
  assert.equal(table.get("B"),2); assert.equal(table.delete("Z"),false);
});
test("Empty FIFO/LIFO operations and queue reuse", () => {
  const q = new Queue(), s = new Stack();
  assert.equal(q.dequeue(),null); assert.equal(s.pop(),null);
  for (const n of [1,2]) { q.enqueue(n); s.push(n); }
  assert.deepEqual([q.dequeue(),q.dequeue(),s.pop(),s.pop()],[1,2,2,1]);
  assert.equal(q.rear,null); q.enqueue(3); assert.equal(q.peek(),3);
});
test("60 reports, duplicate names, partial category and absent keys", () => {
  const cat = new Catalogue(sample());
  assert.equal(cat.records.size,60);
  const names = linearSearch(cat.records,"name"," NAVY   BACKPACK ");
  assert.deepEqual(names.slice(0,2).map(x => x.id),["CF-0001","CF-0009"]);
  assert.equal(linearSearch(cat.records,"category","ECTRON").length,
    sample().filter(i => i.category === "Electronics").length);
  assert.equal(linearSearch(cat.records,"name","zeppelin").length,0);
  assert.equal(cat.byId.get("CF-9999"),null);
  assert.equal(linearId(cat.records,"CF-9999"),null);
});
test("Category index returns explained candidates and no-match case", () => {
  const c = new Catalogue(sample());
  const first = c.matches(c.byId.get("CF-0001"))[0];
  assert.equal(first.item.id,"CF-0009");
  assert.deepEqual(first.reasons,["Same name","Same location","Within 3 days"]);
  assert.deepEqual(c.matches(c.byId.get("CF-0013")),[]);
  assert.deepEqual(c.matches(c.byId.get("CF-0009")),[]);
});
test("Matching requires a clue and allows the inclusive three-day boundary", () => {
  const [lost] = sample(1);
  const found = {...lost,id:"B",type:"Found",name:"Satchel",location:"Gate",date:"2026-12-20"};
  const c = new Catalogue([lost,found]);
  assert.equal(c.matches(lost).length,0);
  c.edit("B",{date:"2026-12-21"});
  assert.deepEqual(c.matches(lost)[0].reasons,["Within 3 days"]);
  c.edit("B",{date:"2026-12-15",name:"Red backpack"});
  assert.deepEqual(c.matches(lost)[0].reasons,["Shared word: backpack"]);
});
test("Both stable sorts agree with a test-only oracle on names, dates and ties", () => {
  for (const n of [0,1,2,50,100,500]) for (const key of ["date","name"]) for (const desc of [true,false]) {
    const input = sample(n), cmp = compareBy(key,desc);
    const expected = input.slice().sort(cmp);
    for (const algorithm of [bubbleSort,insertionSort]) assert.deepEqual(algorithm(input.slice(),cmp),expected);
  }
});
test("Sorted input takes n minus one comparisons in both algorithms", () => {
  for (const algorithm of [bubbleSort,insertionSort]) {
    const stats = {comparisons:0};
    algorithm([1,2,3,4],(x,y) => x-y,stats);
    assert.equal(stats.comparisons,3);
  }
});
test("Search and sort comparisons pass at all requested sizes", () => {
  for (const n of [50,100,500]) {
    const {equal,rows} = benchmark(n);
    assert.equal(equal,true); assert.equal(rows[0].comparisons,n);
    assert.ok(rows.every(r => r.us >= 0 && r.comparisons > 0));
  }
});
test("Editing a found report moves it between category indexes", () => {
  const x = new Board();
  const id = x.apply({...item,type:"Found"},a);
  x.apply({...item,id,action:"edit",type:"Found",category:"Other"},a);
  assert.equal(x.catalogue.byCategory.get("other").head.value.id,id);
  assert.ok(![...x.catalogue.byCategory.get("bags")].some(it => it.id === id));
  x.apply({...item,id,action:"edit",type:"Lost",category:"Other"},a);
  assert.equal(x.catalogue.byCategory.get("other"),null);
});
test("Two deletions survive reload and restore in reverse order with indexes", () => {
  let x = new Board();
  assert.throws(() => x.apply({action:"undo"},admin),/no deletion/);
  for (const id of ["CF-0009","CF-0002"]) x.apply({action:"delete",id},admin);
  assert.equal(x.catalogue.byId.get("CF-0009"),null);
  x = new Board(JSON.parse(JSON.stringify(x.snapshot())));
  assert.equal(x.apply({action:"undo"},admin),"CF-0002");
  assert.equal(x.apply({action:"undo"},admin),"CF-0009");
  assert.equal(x.catalogue.matches(x.catalogue.byId.get("CF-0001"))[0].item.id,"CF-0009");
});
test("Ownership, pending claims and reviewer checks prevent unauthorized mutations", () => {
  const x = new Board();
  const id = x.apply({...item,type:"Found"},a);
  assert.throws(() => x.apply({action:"delete",id},b),/another author/);
  x.apply(claim(id),b);
  assert.throws(() => x.apply({action:"delete",id},a),/pending reviews/);
  assert.throws(() => x.apply(claim(id),b),/already have/);
  assert.throws(() => x.apply(decide("Q-1","Approved"),a),/Reviewer/);
  assert.throws(() => x.apply({...decide("Q-1","Approved"),verified:false},admin),/checked/);
  assert.throws(() => x.apply(claim("CF-0001"),b),/Only found/);
});
test("FIFO rejects queue jumps, handles rejection, approval and competing claims", () => {
  const x = new Board();
  const id = "CF-0009";
  for (const [target,owner] of [["CF-0002",b],[id,a],["CF-0003",a],[id,b]]) x.apply(claim(target),owner);
  assert.throws(() => x.apply(decide("Q-2","Approved"),admin),/first pending/);
  x.apply(decide("Q-1","Rejected"),admin);
  assert.equal(x.catalogue.byId.get("CF-0002").status,"Open");
  x.apply(decide("Q-2","Approved"),admin);
  assert.equal(x.catalogue.byId.get(id).status,"Returned");
  assert.equal(x.queue.peek().id,"Q-3");
  assert.equal(x.queue.size,1);
  assert.deepEqual(x.history.map(c => c.status),["Rejected","Approved","Rejected"]);
  assert.ok(!x.catalogue.matches(x.catalogue.byId.get("CF-0001")).some(m => m.item.id === id));
  assert.throws(() => x.apply(claim(id),b),/closed/);
});
test("Invalid dates, blank names and spoofed status cannot enter the board", () => {
  const x = new Board();
  for (const date of ["2026-02-30","2100-01-01","oops"]) assert.throws(() => x.apply({...item,date},a),/valid date/);
  assert.throws(() => x.apply({...item,name:"  "},a),/Name/);
  const id = x.apply({...item,status:"Returned",owner:"b"},a);
  assert.equal(x.catalogue.byId.get(id).status,"Open");
  assert.equal(x.catalogue.byId.get(id).owner,"a");
});
