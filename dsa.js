// One node type is enough for reports, deletion history and the claim queue.
class Node {
  constructor(value, next = null) {
    this.value = value;
    this.next = next;
  }
}

export class LinkedList {
  head = null;
  tail = null;
  size = 0;

  append(value) {
    const node = new Node(value);
    if (this.tail) this.tail.next = node;
    else this.head = node;
    this.tail = node;
    this.size++;
  }

  remove(id) {
    let previous = null;
    for (let node = this.head; node; node = node.next) {
      if (node.value.id === id) {
        if (previous) previous.next = node.next;
        else this.head = node.next;
        if (node === this.tail) this.tail = previous;
        this.size--;
        return node.value;
      }
      previous = node;
    }
    return null;
  }

  *[Symbol.iterator]() {
    for (let node = this.head; node; node = node.next) yield node.value;
  }
}

export class Stack {
  top = null;
  size = 0;
  push(value) {
    this.top = new Node(value, this.top);
    this.size++;
  }
  peek() { return this.top?.value ?? null; }
  pop() {
    if (!this.top) return null;
    const value = this.top.value;
    this.top = this.top.next;
    this.size--;
    return value;
  }
  *[Symbol.iterator]() {
    for (let n = this.top; n; n = n.next) yield n.value;
  }
}

export class Queue {
  front = null;
  rear = null;
  size = 0;
  enqueue(value) {
    const node = new Node(value);
    if (this.rear) this.rear.next = node;
    else this.front = node;
    this.rear = node;
    this.size++;
  }
  peek() { return this.front?.value ?? null; }
  dequeue() {
    if (!this.front) return null;
    const value = this.front.value;
    this.front = this.front.next;
    if (!this.front) this.rear = null;
    this.size--;
    return value;
  }
  *[Symbol.iterator]() {
    for (let n = this.front; n; n = n.next) yield n.value;
  }
}

// Separate chaining. The caller sizes the buckets from the snapshot length.
export class HashTable {
  constructor(capacity = 17) {
    if (!Number.isInteger(capacity) || capacity < 1) throw new RangeError("Invalid capacity");
    this.buckets = new Array(capacity).fill(null);
  }
  index(key) {
    let hash = 0;
    for (const c of key) hash = (31 * hash + c.codePointAt(0)) % this.buckets.length;
    return hash;
  }
  set(key, value) {
    const i = this.index(key);
    for (let n = this.buckets[i]; n; n = n.next) {
      if (n.value.key === key) {
        n.value.data = value;
        return;
      }
    }
    this.buckets[i] = new Node({ key, data: value }, this.buckets[i]);
  }
  get(key, stats) {
    for (let n = this.buckets[this.index(key)]; n; n = n.next) {
      if (stats) stats.comparisons++;
      if (n.value.key === key) return n.value.data;
    }
    return null;
  }
  delete(key) {
    const i = this.index(key);
    let prev = null;
    for (let n = this.buckets[i]; n; n = n.next) {
      if (n.value.key === key) {
        if (prev) prev.next = n.next;
        else this.buckets[i] = n.next;
        return true;
      }
      prev = n;
    }
    return false;
  }
}

export const normal = s => s.trim().toLowerCase().replace(/\s+/g, " ");

export function linearSearch(records, field, query, stats) {
  const result = [], key = normal(query);
  for (const item of records) {
    if (stats) stats.comparisons++;
    if (normal(item[field]).includes(key)) result.push(item);
  }
  return result;
}

// Benchmark the same exact-ID operation with and without an index.
export function linearId(records, key, stats) {
  for (const item of records) {
    if (stats) stats.comparisons++;
    if (item.id === key) return item;
  }
  return null;
}

export function compareBy(field, descending = false) {
  return (a, b) => {
    const x = normal(a[field]), y = normal(b[field]);
    const order = x < y ? -1 : x > y ? 1 : 0;
    return descending ? -order : order;
  };
}

// Both sorts mutate an array of references. Equal keys keep their input order.
export function bubbleSort(a, compare, stats) {
  for (let end = a.length - 1; end > 0; end--) {
    let changed = false;
    for (let j = 0; j < end; j++) {
      if (stats) stats.comparisons++;
      if (compare(a[j], a[j + 1]) > 0) {
        const old = a[j];
        a[j] = a[j + 1];
        a[j + 1] = old;
        changed = true;
      }
    }
    if (!changed) break;
  }
  return a;
}

export function insertionSort(a, compare, stats) {
  for (let i = 1; i < a.length; i++) {
    let j = i - 1;
    const current = a[i];
    while (j >= 0) {
      if (stats) stats.comparisons++;
      if (compare(a[j], current) <= 0) break;
      a[j + 1] = a[j];
      j--;
    }
    a[j + 1] = current;
  }
  return a;
}

export class Catalogue {
  records = new LinkedList();
  byCategory = new HashTable();

  constructor(items = []) {
    this.byId = new HashTable(2 * items.length + 17);
    for (const item of items) this.add(item);
  }
  indexFound(item) {
    if (item.type !== "Found" || item.status !== "Open") return;
    const key = normal(item.category);
    let group = this.byCategory.get(key);
    if (!group) {
      group = new LinkedList();
      this.byCategory.set(key, group);
    }
    group.append(item);
  }
  unindexFound(item) {
    const key = normal(item.category), group = this.byCategory.get(key);
    if (!group || item.type !== "Found") return;
    group.remove(item.id);
    if (!group.size) this.byCategory.delete(key);
  }
  add(item) {
    if (this.byId.get(item.id)) throw new Error("Duplicate item ID");
    this.records.append(item);
    this.byId.set(item.id, item);
    this.indexFound(item);
  }
  edit(id, changes) {
    const item = this.byId.get(id);
    if (!item) return null;
    this.unindexFound(item);
    Object.assign(item, changes, { id });
    this.indexFound(item);
    return item;
  }
  remove(id) {
    const item = this.records.remove(id);
    if (item) {
      this.unindexFound(item);
      this.byId.delete(id);
    }
    return item;
  }
  matches(lost) {
    const result = [];
    if (!lost || lost.type !== "Lost" || lost.status !== "Open") return result;
    const candidates = this.byCategory.get(normal(lost.category));
    if (!candidates) return result;
    const words = normal(lost.name).split(/[^a-z0-9]+/);
    for (const item of candidates) {
      const reasons = [];
      const name = normal(item.name);
      if (name === normal(lost.name)) reasons.push("Same name");
      else {
        const other = name.split(/[^a-z0-9]+/);
        for (const word of words) {
          if (word.length >= 3 && other.includes(word)) {
            reasons.push("Shared word: " + word);
            break;
          }
        }
      }
      if (normal(item.location) === normal(lost.location)) reasons.push("Same location");
      const days = Math.abs(Date.parse(item.date) - Date.parse(lost.date)) / 86400000;
      if (days <= 3) reasons.push(days === 0 ? "Same day" : "Within 3 days");
      if (reasons.length) result.push({ item, reasons });
    }
    return insertionSort(result, (a, b) => b.reasons.length - a.reasons.length);
  }
}
