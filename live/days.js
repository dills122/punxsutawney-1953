// The days on which more goes on than usual, each with people of its own: Groundhog Day (hog.js), New Year's Eve (newyear.js), a thunderstorm (shelter.js). To the rest of the street they are one crowd.
export class Days {
  constructor(list) { this.list = list; this.walk = []; this.men = []; this.show = null }
  at(t, now, rate) { for (const d of this.list) d.at(t, now, rate); this.walk = this.list.flatMap((d) => d.walk); this.men = this.list.flatMap((d) => d.men); this.show = this.list.find((d) => d.show)?.show ?? null }
  crossing(street, t) { return this.list.flatMap((d) => d.crossing(street, t)) }
  stands(p, ...rest) { (p.g.party ?? this.list[0]).stands(p, ...rest) }
  draw(B, stage, t, audience) { for (const d of this.list) d.draw(B, stage, t, audience) }
  things(all, t, B) { return this.list.flatMap((d) => d.things(all, t, B)) }
}
