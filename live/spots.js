// Where things are on the street: curbs, crossings, doors, and the regulars' own places. x runs east along Mahoning, y north along Findley, in metres from the middle of the crossing.
export const CURB = { w: -6.7, e: 4.9, s: -7, n: 7.5, round: 2.6, high: .15 }
const ease = (k) => (k = Math.max(0, Math.min(1, k)), k * k * (3 - 2 * k))
/** how far in from the curb of the four corners a place is (below 0: out in the street), and which way is further in */
export function curbside(x, y) { const X = x < -.9 ? -1 : 1, Y = y < .2 ? -1 : 1, u = X < 0 ? CURB.w - x : x - CURB.e, v = Y < 0 ? CURB.s - y : y - CURB.n, r = CURB.round; if (u < r && v < r) { const a = r - u, b = r - v, l = Math.hypot(a, b) || 1; return [r - l, X * a / l, Y * b / l] } return u < v ? [u, X, 0] : [v, 0, Y] }
/** how high the ground is: the road at 0, sidewalks a step up */
export function height(x, y) { const u = x < -.9 ? CURB.w - x : x - CURB.e, v = y < .2 ? CURB.s - y : y - CURB.n, r = CURB.round, d = u < r && v < r ? r - Math.hypot(r - u, r - v) : Math.min(u, v); return CURB.high * ease((d + .16) / .26) }
/** how high the hill south of town is, and where Findley Street swings as it climbs: the same sums as in land.py */
export const bend = (y) => .00075 * Math.max(0, -y - 165) ** 2
export function hill(x, y) { const d = Math.hypot(x, y); let k = Math.min(1, Math.max(0, (d - 150) / 420)); k = k * k * (3 - 2 * k); const a = Math.atan2(y, x); return Math.max(0, k * (62 + 26 * Math.sin(a * 3 + 1) + 14 * Math.sin(a * 7 + d / 170) + 6 * Math.sin(a * 17 + 2) + d * .03) - .1) }

// the marked crossings: from, to, and the street that is crossed
export const CROSS = [[[-7.9, -7.2], [-7.9, 7.7], 'mahoning'], [[6, -7.2], [6, 7.7], 'mahoning'], [[-6.9, -8.5], [5.1, -8.5], 'findley'], [[-6.9, 9], [5.1, 9], 'findley']]
// places people come from and go to. The four sides lie outside the picture or behind the shoe store; the two alleys are hidden by the buildings before them
export const PLACES = {
  west: [-66, -9.2], east: [31.4, -9.2], northeast: [31.4, 9.4], northwest: [-15.4, 9.4], northW: [-8.6, 13.6], northE: [6.7, 13.6], alleyW: [-13.6, -53.4], alleyE: [11.6, -59.2], hill: [-8.2, -77], hillE: [6.3, -77],
  murphyA: [-24.8, -11.6], murphyB: [-18.6, -11.6], murphyC: [-12.5, -11.6], mccroryA: [-31.5, -11.6], mccroryB: [-38.4, -11.6], feicht: [-46.6, -11.6], mens: [13.1, -11.7], variety: [22.4, -11.5], grocer: [30.6, -11.5], shoes: [-11.2, 13.6], cafe: [8.4, -46], tailor: [8.4, -54.2], bakery: [-10.6, -59.4], cobbler: [-10.6, -66] }
/** a step inside, behind the glass */
/** the parking meters along the curb */
export const METERS = [[18, -11.6, -7.45, -1, 0], [18, -11.6, 7.95, -1, 0], [7, 12, -7.45, 1, 0], [7, -7.15, 13.4, 0, 1], [7, -7.15, -13.5, 0, -1], [7, 5.35, -13.5, 0, -1]].flatMap(([n, x, y, a, b]) => Array.from({ length: n }, (_, i) => [x + 6.1 * i * a, y + 6.1 * i * b]))
export const INSIDE = { murphyA: [-24.8, -13.4], murphyB: [-18.6, -13.4], murphyC: [-12.5, -13.4], mccroryA: [-31.5, -13.4], mccroryB: [-38.4, -13.4], feicht: [-46.6, -13.4], mens: [13.1, -13.7], variety: [22.4, -13.2], grocer: [30.6, -13.2], shoes: [-12.8, 13.7], cafe: [10.1, -46], tailor: [10.1, -54.2], bakery: [-12.2, -59.4], cobbler: [-12.2, -66] }
/** ways that go on past the edge of the map, until nobody can see them */
export const ON = { west: [[-72, -9.2]], east: [[46, -9.2]], northeast: [[40, 9.4]], northwest: [[-24, 9.4]], northW: [[-8.5, 18], [-8.5, 27]], northE: [[6.7, 18], [6.7, 27]], alleyW: [[-22, -53.4]], alleyE: [[20, -59.2]], hill: [[-7.7, -100], [-7.2, -138]], hillE: [[5.6, -100], [5.2, -138]] }

// the parking places that can be seen from the window (numbers from kerb.py), and where whoever parks there may be going
const WEST = 'murphyA murphyB murphyC mccroryA mccroryB feicht west'.split(' '), EAST = 'mens variety grocer east'.split(' ')
export const BERTHS = { ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [i, WEST])), 17: ['shoes', 'northwest'], 18: ['shoes', 'northwest'], 33: EAST, 34: EAST, 36: ['shoes', 'northW', 'northwest'], ...Object.fromEntries([42, 43, 44, 45, 46, 47, 48, 49].map((i) => [i, ['bakery', 'cobbler', 'murphyA', 'murphyB', 'murphyC', 'mccroryA', 'feicht', 'hill', 'west']])), ...Object.fromEntries([50, 51, 52, 53, 54, 55].map((i) => [i, ['cafe', 'tailor', 'mens', 'variety', 'grocer', 'hillE', 'east']])) }

// where the coal truck stands, and the lid in the sidewalk that the coal goes down
export const COAL = { x: 12.6, y: -5.42, lid: [10.2, -8.75] }
// the newsboy's corner: papers on a crate, and Eddie behind it
export const NEWS = { crate: { x: -11.92, y: -8.3, d: .95 }, boy: { x: -11.2, y: -8.2, d: 1 }, buyer: { x: -10.45, y: -8.9, d: 2.4 } }
// The near corner: a bench that looks out over the street, a coin rack with the town paper, and pigeons. front: where one stands before sitting down. seats: along the bench, 0 toward the crossing
export const BENCH = { x: 11.3, y: 8.46, front: 7.96, seats: [10.68, 11.3, 11.92] }, RACK = { x: 13.3, y: 8.3 }, PIGEONS = { x: 9.1, y: 8.8, rx: .8, ry: .42 }
/** where the ways to and from the bench end: beside it, at either end */
export const ENDS = { benchW: [9.85, 8.02], benchE: [12.75, 8.02] }
export const SITS = 'northE>benchW benchW>northE hill>benchW benchW>hill west>benchW benchW>west mens>benchW benchW>mens murphyC>benchW benchW>murphyC northeast>benchE benchE>northeast'.split(' ')

// The regulars' ways, by name. stand: where Eddie steps behind his crate. buy: where one stops for a paper
export const WAYS = `northW>stand stand>alleyW alleyW>stand alleyE>buy buy>west west>alleyE alleyE>west east>murphyC murphyC>feicht feicht>murphyC murphyC>northE
northeast>post post>west post>northeast west>northeast northeast>west east>west west>east
east>door1 door1>door2 door2>door3 door3>door4 door4>door5 door5>door6 door6>west
east>grocer grocer>variety variety>mens mens>murphyC murphyC>mccroryA mccroryA>feicht feicht>west west>shoes shoes>east west>feicht
alleyE>cafe cafe>gus gus>cafe cafe>alleyE hillE>cafe cafe>east alleyE>bakery bakery>northW
hill>grocer grocer>joe joe>grocer grocer>hill alleyW>grocer northW>grocer grocer>northW
east>shoes shoes>frank frank>shoes shoes>cafe cafe>shoes northE>mens mens>tom tom>mens mens>feicht feicht>mens mens>northE
northeast>feicht feicht>northeast northW>tailor tailor>northW tailor>mens mens>tailor hill>cobbler cobbler>hill cobbler>carl carl>cobbler cobbler>murphyA murphyA>cobbler
northwest>murphyB murphyB>northwest murphyB>look look>murphyB hill>northW northW>hill hillE>grocer grocer>hillE hillE>murphyC murphyC>hillE feicht>hillE
alleyW>hillE hillE>alleyW northeast>alleyW alleyW>feicht northE>alleyW alleyW>northE northE>west west>northE northeast>murphyB murphyB>feicht feicht>northE
hillE>east east>hillE hillE>west west>hillE hillE>feicht east>chute chute>east`.split(/\s+/)
/** places to stand about, out on the street. way: where a walk there ends. at: where they then stand, and which way they face */
export const SPOTS = {
  stand: { way: [-11.5, -9.3], at: NEWS.boy }, buy: { way: [-10.2, -9.1], at: NEWS.buyer },
  post: { way: [7.1, -10.1], at: { x: 7.2, y: -10.45, d: 2.1 } }, tom: { way: [11.7, -10.2], at: { x: 11.5, y: -10.05, d: 1.3 } }, look: { way: [-20.4, -8.9], at: { x: -20.5, y: -8.55, d: -1.35 } },
  chute: { way: [8.7, -9.3], at: { x: 8.3, y: -8.2, d: .35 } }, // past the tail of the truck, to see a load go down
  gus: { way: [7, -44.9], at: { x: 6.75, y: -44.7, d: 2.4 } }, joe: { way: [28.2, -10], at: { x: 28.1, y: -10.45, d: -1.5 } }, frank: { way: [-10, 12.8], at: { x: -9.7, y: 12.7, d: .4 } }, carl: { way: [-9.2, -64.6], at: { x: -9.05, y: -64.4, d: .5 } },
  ...Object.fromEntries([[13.1, -11.1], [-12.5, -11], [-18.6, -11], [-24.8, -11], [-31.5, -11], [-38.4, -11]].map(([x, y], i) => ['door' + (i + 1), { way: [x + .1, y + .1], at: { x, y: y - .18, d: -1.57 } }])) }
/** where Joe sets out his crates, in front of the grocery */
export const CRATES = [[27.45, -11.05], [28.1, -11.1], [28.75, -11.05]]
export const REG = Object.fromEntries(Object.entries(SPOTS).map(([k, s]) => [k, s.way]))
