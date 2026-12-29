export const categories = ["Bags", "Electronics", "Keys", "Bottles", "Books", "Cards", "Clothing", "Accessories", "Other"];
// Public classroom data only. The first twelve entries give predictable walkthroughs.
const examples = [
  ["Navy backpack", "Bags", "Central Library", "Lost", "Two zipped pockets and a small loop on top."],
  ["Wireless earbuds", "Electronics", "Engineering Block", "Found", "White earbuds in a rounded charging case."],
  ["Room keys", "Keys", "Main Canteen", "Found", "Two brass keys on a ring with a blue tag."],
  ["Green water bottle", "Bottles", "Sports Complex", "Lost", "A tall metal bottle with a screw cap."],
  ["Calculus notebook", "Books", "Lecture Hall 2", "Found", "Orange notebook with ruled pages."],
  ["Student ID card", "Cards", "Bus Bay", "Lost", "A campus card in a holder with a blue lanyard."],
  ["Grey headphones", "Electronics", "Auditorium", "Lost", "Padded over-ear headphones."],
  ["Brown wallet", "Accessories", "Hostel A", "Found", "A small folded wallet with a snap button."],
  ["Navy backpack", "Bags", "Central Library", "Found", "A dark blue bag with two compartments."],
  ["Folded umbrella", "Accessories", "Library Steps", "Lost", "Compact purple umbrella with a curved handle."],
  ["Green water bottle", "Bottles", "Sports Complex", "Found", "Matte green flask near the benches."],
  ["Blue hoodie", "Clothing", "Design Studio", "Found", "Pullover with white cords and a pouch pocket."]
];

export const itemId = number => "CF-" + String(number).padStart(4, "0");

export function sample(count = 60) {
  const items = [];
  let state = 2026;
  const random = max => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 4294967296) * max);
  };
  const locations = ["Main Gate", "North Lawn", "Physics Lab", "Seminar Hall", "Hostel B",
    "Computer Lab", "Food Court", "Reading Room", "Workshop", "Bus Bay"];
  for (let i = 0; i < count; i++) {
    const fixed = i < examples.length;
    const [name, category, place, kind, description] = examples[fixed ? i : random(examples.length)];
    const location = fixed ? place : locations[random(locations.length)];
    const type = fixed ? kind : (i % 2 ? "Lost" : "Found");
    const offset = fixed ? Math.floor(i / 4) : 3 + random(46);
    const date = new Date(Date.UTC(2026, 11, 24 - offset)).toISOString().slice(0, 10);
    items.push({ id: itemId(i + 1), name, category, location, type, date,
      status: "Open", description });
  }
  if (count >= 13) {
    // A deliberately unmatched category.
    Object.assign(items[12], { name: "Drafting compass", category: "Other",
      type: "Lost", description: "Metal drawing compass in a small box." });
  }
  return items;
}
