import { Catalogue, Queue, Stack } from "./dsa.js";
import { categories, itemId, sample } from "./data.js";

export class Problem extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function check(ok, message, code) {
  if (!ok) throw new Problem(message, code);
}
function clean(value, label, min, max) {
  check(typeof value === "string", label + " is required.");
  const text = value.trim().replace(/\s+/g, " ");
  check(text.length >= min && text.length <= max, label + " must be " + min + "–" + max + " characters.");
  return text;
}
function fields(body) {
  const { type, date, category } = body;
  check(type === "Lost" || type === "Found", "Choose lost or found.");
  check(categories.includes(category), "Choose a category.");
  check(typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date &&
    date >= "1900-01-01" && date <= new Date(Date.now() + 19800000).toISOString().slice(0, 10),
    "Enter a valid date up to today (India time).");
  return { type, category, date, name: clean(body.name, "Name", 2, 65),
    location: clean(body.location, "Location", 2, 70),
    description: clean(body.description, "Description", 3, 300) };
}

// This class owns all state transitions. Only snapshot() is saved to the database.
export class Board {
  queue = new Queue();
  deleted = new Stack();
  constructor(state) {
    this.catalogue = new Catalogue(state?.items ?? sample());
    this.nextItem = state?.nextItem ?? 61;
    this.nextClaim = state?.nextClaim ?? 1;
    this.history = state?.history ?? [];
    for (const entry of state?.pending ?? []) this.queue.enqueue(entry);
    const deleted = state?.deleted ?? [];
    for (let i = deleted.length - 1; i >= 0; i--) this.deleted.push(deleted[i]);
  }
  snapshot() {
    return { items: [...this.catalogue.records], nextItem: this.nextItem, nextClaim: this.nextClaim,
      pending: [...this.queue], history: this.history, deleted: [...this.deleted] };
  }
  canManage(item, actor) {
    return actor.reviewer || Boolean(actor.owner && item?.owner === actor.owner);
  }
  // Explicit allowlist: never serialize claim evidence or owner tokens to public visitors.
  view(actor) {
    const items = [];
    for (const entry of this.catalogue.records) {
      const { id, name, category, location, description, date, type, status } = entry;
      items.push({ id, name, category, location, description, date, type, status,
        editable: status === "Open" && this.canManage(entry, actor) });
    }
    const view = { items, undo: Boolean(this.deleted.peek() && this.canManage(this.deleted.peek(), actor)),
      reviewer: actor.reviewer, own: [] };
    for (const source of [this.queue, this.history]) {
      for (const claim of source) {
        const { id, itemId, status } = claim;
        if (claim.owner === actor.owner) view.own.push({ id, itemId, status });
      }
    }
    if (actor.reviewer) {
      const publicPart = ({ owner, ...rest }) => rest;
      view.pending = [...this.queue].map(publicPart);
      view.history = this.history.map(publicPart);
    }
    return view;
  }
  apply(body, actor) {
    const { action, id } = body;
    const catalogue = this.catalogue;
    check(actor.owner, "Reload to start a session.", 401);
    if (action === "add") {
      check(catalogue.records.size + this.deleted.size < 1000, "The demo board is full.");
      const item = { ...fields(body), id: itemId(this.nextItem++), status: "Open", owner: actor.owner };
      catalogue.add(item);
      return item.id;
    }
    if (action === "undo") {
      const last = this.deleted.peek();
      check(last, "There is no deletion to undo.", 409);
      check(this.canManage(last, actor), "Only the author or reviewer can undo the last deletion.", 403);
      catalogue.add(this.deleted.pop());
      return last.id;
    }
    if (action === "review") {
      check(actor.reviewer, "Reviewer access required.", 403);
      const head = this.queue.peek();
      check(head && head.id === id, "Review the first pending claim.", 409);
      check(body.verified === true, "Confirm you checked the evidence.");
      check(["Approved", "Rejected"].includes(body.decision), "Choose an outcome.");
      const item = catalogue.byId.get(head.itemId);
      check(item && item.status === "Open", "Item unavailable.", 409);
      const claim = this.queue.dequeue();
      claim.status = body.decision;
      this.history.push(claim);
      if (claim.status === "Approved") {
        catalogue.edit(item.id, { status: "Returned" });
        // The other requests for this item are no longer actionable.
        // Retain the relative order of all unrelated requests.
        const remaining = this.queue.size;
        for (let i = 0; i < remaining; i++) {
          const other = this.queue.dequeue();
          if (other.itemId === item.id) {
            other.status = "Rejected";
            other.reason = "Item already returned";
            this.history.push(other);
          } else this.queue.enqueue(other);
        }
      }
      return item.id;
    }
    check(typeof id === "string", "Item ID required.");
    const item = catalogue.byId.get(id);
    check(item, "No such item.", 404);
    check(item.status === "Open", "Returned items are closed.", 409);
    if (action === "claim") {
      check(item.type === "Found", "Only found items accept claims.");
      check(this.queue.size + this.history.length < 1000, "The demo claim limit has been reached.");
      const alias = clean(body.alias, "Demo alias", 2, 32);
      const evidence = clean(body.evidence, "Private evidence", 10, 300);
      for (const claim of this.queue) {
        check(claim.itemId !== id || claim.owner !== actor.owner, "You already have a pending claim.", 409);
      }
      const claimId = "Q-" + this.nextClaim++;
      this.queue.enqueue({ id: claimId, itemId: id, itemName: item.name, alias, evidence,
        owner: actor.owner, status: "Pending" });
      return claimId;
    }
    check(action === "edit" || action === "delete", "Unknown action.");
    check(this.canManage(item, actor), "This report belongs to another author.", 403);
    for (const claim of this.queue) {
      check(claim.itemId !== id, "Finish pending reviews before changing this report.", 409);
    }
    if (action === "edit") catalogue.edit(id, fields(body));
    else this.deleted.push(catalogue.remove(id));
    return id;
  }
}
