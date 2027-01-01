// What kit/page/opening/prepare.mjs has to know about this painting.   node kit/page/opening/prepare.mjs   after anything in data/ or any import has changed
import { hours, KINDS } from './glimpse.js'
const DAYS = { spring: [3, 27], summer: [6, 11], autumn: [9, 17], winter: [11, 29] }, HOURS = Object.keys(hours(0)), split = (name) => { const at = name.lastIndexOf('-'); return [name.slice(0, at), name.slice(at + 1)] }
export default {
  // as they come from Blender, not in the repository: packed into shapes.bin
  leave: /(^|\/)shade-[vi]\.bin$/, shapes: ['', 'winter/'],
  squeeze: /^(winter\/)?(light-|shapes|cars|people|sky)[^/]*\.bin$/,
  pictures: {
    names: Object.keys(KINDS).flatMap((kind) => HOURS.map((hour) => `${kind}-${hour}`)),
    page: (name) => `?still=1&w=1920&h=1080&fine=5&season=${name.split('-')[0]}&sky=clear`,
    // the weather of its kind, but nothing that falls: it would stand still in the air
    draw: (name) => { const [kind, hour] = split(name), { w, next } = KINDS[kind], all = hours(Date.UTC(2026 + next, ...DAYS[kind.split('-')[0]]) / 36e5)[hour]
      return `(async()=>{const day=api.day,at=day.plain??=day.at;day.at=function(ms,h,w,...o){return at.call(this,ms,h,${JSON.stringify(w)},...o)};const go=()=>api.draw(5000,{},true,false,${all});for(let i=0;i<900;i++){go();if(i>3&&!api.stage.missing)break;await new Promise(r=>setTimeout(r,20))}go()})()` },
    compare: ['spring-noon', 'summer-2-golden', 'autumn-gray-dusk', 'winter-gray-2-night', 'winter-morning']
  },
  try: { page: '?date=2027-12-19&at=17.4', needs: /-view\/plate\.json$/ }
}
