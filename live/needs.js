// Which files the painting is made of, in the order they matter. Used by start.js, which asks whether they are here from an earlier visit, and by main.js, which fetches them
import { fileOf } from './season.js'
/** the pictures of a view that its first look is put together from. name: such as winter-view */
export const pictures = (name) => ['color-dark.png', 'color-day.png', ...[0, 1, 2, 3, 4, 5].map((k) => `${name}/s${k}.webp`), ...[...'kslwdn'].map((k) => `${name}/1-0-0${k}.webp`)]
/** time: a season. lists: small files with names and places; numbers: long ones that travel squeezed; people: what the picture can open without; near: the finely made cars, for leaning in */
export function needs(time, name = time + '-view') {
  const own = (f) => fileOf(time, f)
  return { plate: name + '/plate.json', place: own('place.json'), lists: ['routes.json', 'ways.json', 'kerbs.json', 'light.json', 'cars-far.json', 'people.json', 'sky.json', ...time === 'winter' || time === 'summer' ? ['stands.json'] : []], pictures: pictures(name), numbers: ['sky.bin', own('shapes.bin')],
    people: ['cars-far.bin', 'people.bin', ...['a', 'b', 's0', 's1', 's2', 's3', 's4', 's5'].map((k) => own(`light-${k}.bin`))], near: ['cars.json', 'cars.bin.gz'] }
}
/** the names of all of them, as they are fetched */
export const names = (n) => ({ first: [n.plate, n.place, ...n.lists, ...n.pictures, ...n.numbers.map((f) => f + '.gz')], then: n.people.map((f) => f + '.gz'), near: n.near })
