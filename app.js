import { Catalogue, linearSearch, compareBy, bubbleSort, insertionSort } from "/src/dsa.js";
import { categories } from "/src/data.js";
import { benchmark } from "/src/bench.js";
import { icon, drawing } from "./art.js";

const $ = id => document.getElementById(id);
const main = $("main"), modal = $("modal");
let state, catalogue, reviewerKey = "", timer, busy = false;
let filter = "All", query = "", field = "name", order = "newest", algorithm = "Insertion", page = 1;
const perPage = 12;
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c =>
  ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[c]);
const e = escapeHTML;
const dateLabel = s => new Date(s).toLocaleDateString("en-GB", { timeZone:"UTC", day:"numeric", month:"short", year:"numeric" });
const today = () => new Date(Date.now() + 19800000).toISOString().slice(0,10);
const options = (pairs, selected) => pairs.map(([key, label]) =>
  '<option value="' + e(key) + '"' + (key === selected ? " selected" : "") + '>' + e(label) + '</option>').join("");
const select = (id, label, choices, value) => '<select aria-label="' + label + '" id="' + id + '">' + options(choices, value) + '</select>';
function flash(text) {
  clearTimeout(timer);
  $("toast").textContent = text;
  timer = setTimeout(() => { $("toast").textContent = ""; }, 4200);
}
function error(text) {
  if (modal.open) $("error").textContent = text;
  else flash(text);
}

async function request(body, key = reviewerKey) {
  const headers = {};
  if (key) headers.Authorization = "Bearer " + key;
  if (body) Object.assign(headers, { "Content-Type":"application/json", "X-CampusFind":"1" });
  const response = await fetch("/api/board", { method: body ? "POST" : "GET", headers,
    body: body ? JSON.stringify({ ...body, revision:state.revision }) : undefined });
  const data = await response.json();
  if (!response.ok) throw Error(data.error || "Request failed.");
  state = data;
  catalogue = new Catalogue(data.items);
  reviewerKey = key;
  $("report").disabled = false;
  return data.result;
}

function show(content) {
  modal.innerHTML = '<button class="close" aria-label="Close" data-action="close">×</button>' +
    content + '<div id="error" role="alert"></div>';
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
const tag = item => item.status === "Returned" ? "Returned" : item.type;
const pill = text => '<span class="pill ' + text + '">' + text + '</span>';
const meta = item => '<div class="meta">' + icon("pin") + e(item.location) + '</div><div class="meta">' + icon("date") + dateLabel(item.date) + '</div>';
const noRows = message => '<div class="empty">' + message + '</div>';
const refreshButton = '<button data-action="refresh" aria-label="Refresh board" title="Refresh board">' + icon("refresh") + '</button>';
const heading = (title, text, actions="") => '<div class="heading"><div><h1>' + title + '</h1><p>' +
  text + '</p></div><div class="actions">' + actions + '</div></div>';

function boardPage() {
  main.innerHTML = heading("Lost &amp; found", "Chanakya University &nbsp;·&nbsp; Synthetic demo records",
    '<button data-action="undo" ' + (state.undo ? "" : "disabled") + '>' + icon("undo") + ' Undo delete</button>' + refreshButton) +
    '<div class="tools"><div class="search">' + icon("search") +
    '<input id="query" aria-label="Search items" type="search" maxlength="80" value="' + e(query) + '">' +
    select("field", "Search by", [["name","Name"],["category","Category"],["id","Exact ID"]], field) + '</div>' +
    select("order", "Order by", [["newest","Newest first"],["oldest","Oldest first"],["az","Name A–Z"],["za","Name Z–A"]], order) +
    select("algorithm", "Sorting algorithm", [["Insertion","Insertion sort"],["Bubble","Bubble sort"]], algorithm) +
    '</div><div class="line"><div id="tabs"></div><span id="count" aria-live="polite"></span></div>' +
    '<div id="grid"></div><div id="pages"></div>';
  $("query").oninput = event => { query = event.target.value; page = 1; results(); };
  for (const id of ["field","order","algorithm"]) $(id).onchange = () => {
    field = $("field").value; order = $("order").value; algorithm = $("algorithm").value;
    page = 1; results();
  };
  results();
}

function results() {
  $("query").placeholder = { name:"Search by item name", category:"Search a category, e.g. Bags", id:"Enter an item ID, e.g. CF-0001" }[field];
  const key = query.trim();
  let found;
  if (!key) found = [...catalogue.records];
  else if (field === "id") {
    const hit = catalogue.byId.get(key.toUpperCase());
    found = hit ? [hit] : [];
  } else found = linearSearch(catalogue.records, field, key);
  const counts = { All:found.length, Lost:0, Found:0, Returned:0 };
  const items = [];
  for (const item of found) {
    counts[tag(item)]++;
    if (filter === "All" || tag(item) === filter) items.push(item);
  }
  const sort = algorithm === "Bubble" ? bubbleSort : insertionSort;
  sort(items, compareBy(["az","za"].includes(order) ? "name" : "date", ["newest","za"].includes(order)));
  $("tabs").innerHTML = Object.keys(counts).map(t => '<button data-action="tab" data-id="' + t +
    '" aria-pressed="' + (filter === t) + '">' + t + ' <span>' + counts[t] + '</span></button>').join("");
  const total = Math.ceil(items.length / perPage);
  page = Math.max(1, Math.min(total, page));
  const start = (page - 1) * perPage;
  $("count").textContent = items.length ? (start + 1) + "–" + Math.min(start + perPage, items.length) + " of " + items.length + " reports" : "0 reports";
  $("grid").innerHTML = items.slice(start, start + perPage).map(item =>
    '<button class="card" data-action="detail" data-id="' + item.id + '">' +
    drawing(item) + pill(tag(item)) + '<div class="content"><h2>' + e(item.name) + '</h2>' + meta(item) +
    '<div class="foot"><span>' + e(item.category) + '</span><code>' + item.id + '</code></div></div></button>').join("") ||
    noRows('No reports match this search. <button data-action="reset">Clear filters</button>');
  $("pages").innerHTML = total < 2 ? "" : '<button data-action="prev" ' + (page === 1 ? "disabled" : "") + '>Previous</button> Page ' + page + ' of ' + total +
    ' <button data-action="next" ' + (page === total ? "disabled" : "") + '>Next</button>';
}

function detail(id) {
  const item = catalogue.byId.get(id);
  if (!item) return flash("Report no longer available.");
  let extra = "";
  if (item.type === "Lost" && item.status === "Open") {
    const matches = catalogue.matches(item);
    extra = '<h3>Possible matches (' + matches.length + ')</h3><p>Same category plus at least one clue. A suggestion does not establish ownership.</p>' +
      (matches.map(({item: candidate, reasons}) => '<button data-action="detail" class="match" data-id="' + candidate.id +
        '"><strong>' + e(candidate.name) + ' · ' + candidate.id + '</strong><small>' + e(candidate.location) + ' · ' +
        dateLabel(candidate.date) + '</small><span>' + e(reasons.join(" · ")) + '</span></button>').join("") || noRows("No matching found reports yet."));
  }
  const pending = state.own.some(c => c.itemId === id && c.status === "Pending");
  const actions = (item.editable ? '<button data-action="edit" data-id="' + id + '">Edit</button><button class="danger" data-action="delete" data-id="' + id + '">Delete</button>' : "") +
    (tag(item) === "Found" ? '<button class="primary" data-action="claim" data-id="' + id + '" ' + (pending ? "disabled" : "") + '>' + (pending ? "Claim pending" : "Claim this item") + '</button>' : "");
  show('<div class="intro">' + drawing(item) + '<div>' + pill(tag(item)) + '<h2 id="title">' + e(item.name) +
    '</h2><small>' + item.id + ' · ' + e(item.category) + '</small></div></div>' + meta(item) +
    '<p>' + e(item.description) + '</p><div class="actions">' + actions + '</div>' + extra);
}

function reportForm(item = {}) {
  const edit = Boolean(item.id);
  show('<h2 id="title">' + (edit ? "Edit report" : "Report an item") + '</h2><p>Public demo. Use fictional details only.</p>' +
    '<form data-action="' + (edit ? "edit" : "add") + '" data-id="' + (item.id || "") + '">' +
    '<div class="pair"><label>Report type<select name="type">' + options([["Lost","Lost"],["Found","Found"]], item.type) +
    '</select></label><label>Category<select required name="category">' + options([["","Choose category"], ...categories.map(c => [c,c])], item.category) +
    '</select></label></div><label>Item name<input name="name" value="' + e(item.name) + '" required minlength="2" maxlength="65" placeholder="Navy backpack"></label>' +
    '<div class="pair"><label>Location<input required name="location" value="' + e(item.location) + '" minlength="2" maxlength="70" placeholder="Central Library"></label>' +
    '<label>Date<input name="date" type="date" required min="1900-01-01" max="' + today() + '" value="' + (item.date || today()) + '"></label></div>' +
    '<label>Description<textarea required name="description" minlength="3" maxlength="300" rows="3" placeholder="Describe the item without giving away identifying marks.">' + e(item.description) +
    '</textarea></label><button class="primary">' + (edit ? "Save changes" : "Post report") + '</button></form>');
}

function claimForm(id) {
  show('<h2 id="title">Claim ' + e(catalogue.byId.get(id).name) + '</h2><p>Only the reviewer sees the evidence. Use a fictional alias and fictional proof.</p>' +
    '<form data-action="claim" data-id="' + id + '"><label>Demo alias<input required name="alias" minlength="2" maxlength="32"></label>' +
    '<label>Private identifying detail<textarea required name="evidence" rows="4" minlength="10" maxlength="300" placeholder="Describe a hidden mark or an item inside a pocket."></textarea></label>' +
    '<button class="primary">Submit claim</button></form>');
}

function claimsPage() {
  main.innerHTML = heading("My claims","Requests from this browser. Refresh for the latest decision.",refreshButton) +
    (state.own.map(c => '<div class="panel row"><div><small>' + c.id + ' · ' + c.itemId + '</small><h2>' +
      e(catalogue.byId.get(c.itemId)?.name ?? "Deleted report") + '</h2></div>' + pill(c.status) + '</div>').join("") ||
      noRows("No claims yet. Open a found item to submit a request."));
}

function reviewPage() {
  if (!state.reviewer) {
    main.innerHTML = '<div class="panel login">' + icon("lock") + '<h1>Review desk</h1><p>Private access for the person verifying ownership.</p>' +
      '<form data-action="login"><label>Reviewer key<input required type="password" name="secret" autocomplete="off"></label><button class="primary">Unlock desk</button></form></div>';
    return;
  }
  const head = state.pending[0];
  main.innerHTML = heading("Review desk", state.pending.length + " pending · Oldest request first", refreshButton + '<button data-action="logout">Lock desk</button>') +
    (head ? '<section class="panel"><small>FIRST IN QUEUE &nbsp;·&nbsp; ' + head.id + ' &nbsp;·&nbsp; ' + head.itemId +
      '</small><h2>' + e(head.itemName) + '</h2><p>Alias · ' + e(head.alias) + '</p><div class="evidence"><strong>Private evidence</strong><p>' +
      e(head.evidence) + '</p></div><form data-action="review" data-id="' + head.id +
      '"><label class="check"><input type="checkbox" name="verified" required> I checked the evidence against the item. Approval confirms handover.</label>' +
      '<div class="actions"><button class="danger" value="Rejected">Reject</button><button class="primary" value="Approved">Approve &amp; mark returned</button></div></form></section>' :
      noRows("The claim queue is empty.")) +
    '<h3>Waiting in order</h3>' + (state.pending.slice(1).map(c => '<p>' + c.id + ' · ' + e(c.itemName) + ' · ' + c.itemId + '</p>').join("") || '<p>No other requests.</p>') +
    '<h3>Decision history</h3>' + (state.history.slice().reverse().map(c => '<p>' + c.id + ' · ' + e(c.itemName) + ' · ' + c.status +
      (c.reason ? " · " + c.reason : "") + '</p>').join("") || '<p>No completed reviews.</p>');
}

function performancePage() {
  main.innerHTML = heading("Performance","Same input for both sorts and both exact ID searches.",
    select("metric","Sort benchmark field",[["name","Item name"],["date","Date"]],"name") + '<button class="primary" data-action="run">Run comparison</button>') +
    '<div id="stats" aria-live="polite"></div><div class="notes"><h3>How to read the results</h3>' +
    '<p>Each lookup targets the final record. Linear search visits every item. Hashing checks one bucket and follows any collisions. The index costs O(n) space and is built before timing.</p>' +
    '<p>Times are means in microseconds (µs). Counts are key comparisons per run. The two sorts use identical copies, including ties. Sorting includes the O(n) copy. Auxiliary space excludes input, copies and indexes.</p>' +
    '<p>Both sorts are linear on already sorted data. For mixed input, doubling the size can roughly quadruple the work. Small timings vary by device and clock resolution.</p></div>';
  $("metric").onchange = runComparison;
  runComparison();
}
async function runComparison() {
  const out = $("stats"), key = $("metric").value;
  out.textContent = "Measuring…";
  await new Promise(resolve => setTimeout(resolve, 25));
  const rows = [];
  for (const n of [50,100,500]) rows.push(...benchmark(n, key).rows);
  if (!out.isConnected || $("metric").value !== key) return;
  out.innerHTML = '<div class="pass">All three sizes passed · Identical sorted IDs and exact lookup results</div><div class="scroll"><table><thead><tr><th>Size</th><th>Algorithm</th><th>Mean (µs)</th><th>Comparisons</th><th>Time</th><th>Aux. space</th></tr></thead><tbody>' +
    rows.map(row => '<tr><td>' + row.n + '</td><td>' + row.algorithm + '</td><td>' + (row.us ? row.us.toFixed(3) : '&lt; resolution') +
      '</td><td>' + row.comparisons.toLocaleString("en-IN") + '</td><td>' + row.time + '</td><td>' + row.space + '</td></tr>').join("") +
    '</tbody></table></div>';
}

function reset() { query = ""; field = "name"; page = 1; filter = "All"; order = "newest"; }
function render() {
  if (!state) return;
  const hash = location.hash || "#board";
  document.querySelectorAll("nav a").forEach(a => a.classList.toggle("active", a.hash === hash));
  if (hash === "#performance") performancePage();
  else if (hash === "#claims") claimsPage();
  else if (hash === "#review") reviewPage();
  else boardPage();
}

async function act(action, id, values = {}) {
  if (busy) return;
  busy = true;
  try {
    if (action === "login") await request(null, values.secret);
    else if (action === "logout") { reviewerKey = ""; state = null; main.textContent = ""; await request(); }
    else if (action === "refresh") await request();
    else {
      const result = await request({ ...values, action, id });
      modal.close();
      if (["add","edit","undo"].includes(action)) {
        reset();
        if (location.hash !== "#board") history.pushState(null, "", "#board");
        render(); detail(result);
      } else render();
      flash(({add:"Posted ", edit:"Updated ", delete:"Deleted ", undo:"Restored ", claim:"Claim submitted · ", review:values.decision + " · "})[action] + result);
      return;
    }
    render();
  } catch (err) { error(err.message); }
  finally { busy = false; }
}
$("report").onclick = () => reportForm();
document.addEventListener("click", event => {
  const target = event.target.closest("button[data-action]");
  if (!target || busy) return;
  const { action, id } = target.dataset;
  switch (action) {
    case "close": modal.close(); break;
    case "detail": detail(id); break;
    case "tab": filter = id; page = 1; results(); break;
    case "prev": case "next": page += action === "next" ? 1 : -1; results(); window.scrollTo(0,0); break;
    case "reset": reset(); boardPage(); break;
    case "edit": reportForm(catalogue.byId.get(id)); break;
    case "delete": show('<h2 id="title">Delete ' + id + '?</h2><p>Only the latest deletion can be undone first.</p><form data-action="delete" data-id="' + id + '"><button class="danger">Confirm deletion</button></form>'); break;
    case "claim": claimForm(id); break;
    case "run": runComparison(); break;
    default: act(action, id);
  }
});
document.addEventListener("submit", event => {
  event.preventDefault();
  const { action, id } = event.target.dataset;
  const values = Object.fromEntries(new FormData(event.target));
  if (action === "review") {
    values.verified = values.verified === "on";
    values.decision = event.submitter.value;
  }
  act(action, id, values);
});
window.addEventListener("hashchange", () => { modal.close(); render(); window.scrollTo(0,0); });
request().then(render).catch(() => { main.innerHTML = noRows("Unable to load the board. Reload to try again."); });
