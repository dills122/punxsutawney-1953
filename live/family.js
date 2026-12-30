// Two families with a last name: the Moores, who have the coal company, and the Steeles, who drive in from Plumville.
// The last names and the company are real. The first names, the ages and everything they do here are made up.
// The Moores live up the hill and walk: their days are in today.js, with everybody else's. The Steeles come by car: when, and what they do, is in callers.js.
// To rename somebody change WHO, and nothing else.
// This file asks for no other, so that every other may ask for it.
export const MOORE = 'Moore', STEELE = 'Steele'
/** first names. boss: runs the company. books: his wife. candy: their girl. coal: his brother, on the truck. farmer, ma: the parents of the twelve. son, bride: the oldest of them, and his wife */
export const WHO = { boss: 'Mack', books: 'Nell', candy: 'Sally', coal: 'Stubby', farmer: 'Ward', ma: 'Opal', son: 'Russ', bride: 'Millie' }
/** the twelve, oldest first: name, age, and whether it is a girl */
export const TWELVE = [[WHO.son, 24], ['Vera', 22, 1], ['Clint', 20], ['Ned', 19], ['Lois', 17, 1], ['Dale', 15], ['Peg', 13, 1], ['Wes', 11], ['Nan', 10, 1], ['Hub', 8], ['Trudy', 6, 1], ['Skip', 5]]
const last = { boss: MOORE, books: MOORE, candy: MOORE, coal: MOORE, farmer: STEELE, ma: STEELE, son: STEELE, bride: STEELE }
export const FULL = Object.fromEntries(Object.entries(WHO).map(([k, n]) => [k, `${n} ${last[k]}`]))
export const JOBS = { boss: 'Everett Moore Coal', books: 'keeps the coal company’s books', candy: `${WHO.boss} and ${WHO.books}’s girl, seventeen`, coal: 'drives the coal truck', farmer: 'farms near Plumville', ma: 'mother of twelve', son: 'the oldest of the twelve', bride: `${WHO.son}’s wife` }
/** those who come by car */
export const CALLERS = new Set(['farmer', 'ma', 'son', 'bride'])
