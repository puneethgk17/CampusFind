// A small set of original, reusable item symbols. They are category cues, not evidence.
const paths = {
  pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
  date: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v5m10-5v5M3 11h18"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  undo: '<path d="m9 4-6 6 6 6M4 10h11a6 6 0 0 1 0 12h-3"/>',
  refresh: '<path d="M21 9a9 9 0 0 0-16-3L3 9m0-6v6h6m-6 6a9 9 0 0 0 16 3l2-3m0 6v-6h-6"/>',
  lock: '<rect x="4" y="10" width="16" height="12" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v2"/>'
};
export const icon = key => '<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none">' + paths[key] + '</svg>';

const art = {
  bag: '<path d="M50 25V13Q60 4 70 13V25" fill="none" stroke-width="5"/><rect x="22" y="51" width="76" height="35" rx="10" fill="#2f5075"/><path d="M31 82V44C31 5 89 5 89 44v38q0 12-11 12H42q-11 0-11-12Z" fill="#345989"/><path d="M37 49Q38 26 57 26Q77 26 80 48V85" stroke="#87aada" fill="none"/><rect x="38" y="54" width="43" height="32" rx="8" fill="#5076a4"/><path d="M39 64h41m-8 0v6"/><rect x="52" y="34" width="14" height="10" rx="2" fill="#f0b872"/>',
  buds: '<g transform="rotate(-9 60 50)"><rect x="19" y="12" width="82" height="57" rx="24" fill="#b4c4cb"/><rect x="25" y="18" width="70" height="41" rx="20" fill="#e2ebf0"/><path d="M48 68V36c0-15-22-13-21 0q0 11 12 10v22Zm24 0V36c0-15 22-13 21 0q0 11-12 10v22Z" fill="#fff"/><path d="M36 33v5m48-5v5" stroke-width="5"/><path d="M16 53Q16 47 22 47h76q6 0 6 6v11q0 28-28 28H44Q16 92 16 64Z" fill="#fff"/><path d="M24 73q5 13 19 13h32" fill="none" stroke="#c7d3dd" stroke-width="4"/><circle cx="60" cy="64" r="2" fill="#069981" stroke="none"/></g>',
  keys: '<g transform="rotate(30 62 48)"><path d="M70 39h13v29h-5v8h6v9H70Z" fill="#ebae4a"/><circle cx="76" cy="35" r="13" fill="#efc275"/><rect x="30" y="17" width="31" height="45" rx="6" fill="#609fc5"/><path d="M37 49h16" stroke="#cbeafa"/><path d="M52 49h14v45H52V83h6v-8h-6Z" fill="#ffd376"/><circle cx="59" cy="43" r="16" fill="#ffd376"/><circle cx="59" cy="39" r="6" fill="#ffefd2"/><path d="M47 25c-1-30 37-22 30 6M61 39Q46 38 47 25" stroke-width="4" fill="none"/></g>',
  bottle: '<g transform="rotate(13 60 54)"><path d="M67 15C93 0 93 37 76 36" fill="none" stroke-width="5"/><path d="M47 19h26v7q0 4 5 7l3 6v46q0 9-9 9H48q-9 0-9-9V39l3-6q5-3 5-7Z" fill="#5aaf91"/><rect x="44" y="9" width="32" height="15" rx="4" fill="#276051"/><path d="M40 43h40v33H40Z" fill="#a7d7b0"/><path d="M48 36v43" stroke="#def4d2" stroke-width="4"/><path d="M53 58q9 1 12-8 7 14-4 18Z" fill="#277461"/></g>',
  book: '<g transform="rotate(13 60 53)"><rect x="29" y="15" width="66" height="79" rx="6" fill="#fff9eb"/><rect x="26" y="9" width="65" height="78" rx="5" fill="#ed9655"/><path d="M38 10v77M82 11v75"/><rect x="46" y="27" width="28" height="21" rx="2" fill="#fff6d9"/><path d="M52 34h16m-16 7h10"/></g>',
  card: '<g transform="rotate(-12 60 50)"><path d="m48 2 8 33h8L72 2" fill="#4174b6"/><rect x="18" y="33" width="84" height="58" rx="6" fill="#fff"/><path d="M18 49h84V39q0-6-6-6H24q-6 0-6 6Z" fill="#659cc9"/><rect x="54" y="26" width="12" height="13" rx="3" fill="#dfebf7"/><circle cx="40" cy="63" r="7" fill="#f8c491"/><path d="M29 81q10-22 22 0Z" fill="#6297c9"/><path d="M61 61h28m-28 8h19m-19 8h23"/></g>',
  phones: '<path d="M20 62V48a40 40 0 0 1 80 0v14H90V48a30 30 0 0 0-60 0v14Z" fill="#8794aa"/><g fill="#57677e"><rect x="14" y="53" width="27" height="34" rx="13"/><rect x="79" y="53" width="27" height="34" rx="13"/></g><g fill="#afbfd4"><rect x="29" y="48" width="15" height="44" rx="7"/><rect x="76" y="48" width="15" height="44" rx="7"/></g>',
  wallet: '<g transform="rotate(-12 60 53)"><rect x="17" y="22" width="79" height="59" rx="9" fill="#90542d"/><rect x="23" y="28" width="70" height="44" rx="5" fill="#f9ebd9"/><rect x="17" y="34" width="85" height="54" rx="8" fill="#ca8255"/><rect x="24" y="41" width="71" height="40" rx="5" fill="none" stroke="#f2b582" stroke-dasharray="4 5"/><rect x="69" y="51" width="38" height="20" rx="6" fill="#a65932"/><circle cx="80" cy="61" r="4" fill="#ffcd76"/></g>',
  umbrella: '<g transform="rotate(26 60 50)"><path d="M61 58v26q0 17-15 7" fill="none" stroke-width="6"/><path d="M60 7 44 73l17-6 15 6Z" fill="#ab88cf"/><path d="m61 15 1 47M46 56h26" fill="none"/></g>',
  hoodie: '<path d="M42 31C23 0 97 0 78 31L99 43l13 40-17 4-13-25v32H38V62L25 87 8 83l13-40Z" fill="#6894cd"/><path d="M42 31 60 42 78 31M55 41v17m10-17v17M49 67h22l6 15H43Z" fill="#91b8e0"/>',
  other: '<path d="M60 16 16 39v39l44 19 44-19V39Z" fill="#e8b976"/><path d="M16 39 60 59 104 39M60 59v38M39 27l44 21v16" fill="none"/>'
};
export function drawing(item) {
  const name = item.name.toLowerCase();
  const categoryArt = { Bags:"bag", Keys:"keys", Books:"book", Bottles:"bottle", Cards:"card", Clothing:"hoodie" };
  const type = name.includes("headphone") ? "phones" : name.includes("earbud") ? "buds" :
    name.includes("wallet") ? "wallet" : name.includes("umbrella") ? "umbrella" : categoryArt[item.category] || "other";
  return '<div class="art ' + type + '"><svg viewBox="0 0 120 108" aria-hidden="true"><ellipse fill="#253957" opacity=".1" cx="60" cy="96" rx="36" ry="5"/><g stroke="#243b50" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round">' + art[type] + '</g></svg></div>';
}
