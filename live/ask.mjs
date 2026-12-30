// Asks the live painting something and prints the answer.   node ask.mjs "expression using api"   (SEASON, HOUR in the environment)
import { open } from './chrome.mjs'; import { serve } from './serve.mjs'
const s = await serve(), p = await open(`${s.url}/${process.env.PAGE ?? ''}?still=1&season=${process.env.SEASON ?? 'autumn'}&sky=${process.env.SKY ?? ''}&w=640&h=360&fine=1`, { width: 800, height: 450, ready: 'window.ready', wait: 40000 })
try { console.log(JSON.stringify(await p.run(`(async()=>{${process.argv[2]}})()`), null, 0)); for (const x of p.problems) console.log('problem:', x.slice(0, 900)) } finally { await p.close(); s.close() }
