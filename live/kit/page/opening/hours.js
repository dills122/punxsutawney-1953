// A painting keeps eight finished pictures of each kind of day. These are their hours, and which one is closest.

/** The hours of a day with this sunrise and sunset, in hours of that day. */
export function hoursOf({ rise, set }) {
  const noon = (rise + set) / 2
  return {
    late: 3, dawn: rise + 0.1, morning: (rise + noon) / 2, noon,
    afternoon: (noon + set) / 2, golden: set - 0.7, dusk: set + 0.35, night: 22
  }
}

/** The name of the closest one. The day is a circle: shortly after midnight is close to ten in the evening. */
export function closest(hour, day) {
  const apart = h => {
    const d = Math.abs(h - hour) % 24
    return Math.min(d, 24 - d)
  }
  return Object.entries(hoursOf(day)).reduce((best, next) => apart(next[1]) < apart(best[1]) ? next : best)[0]
}
