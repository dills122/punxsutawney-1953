// Which spots on the ground can be seen from our window, past walls, awnings and the edge of the picture.   node seen.mjs   → data/seen.json, for routes.mjs
import { open } from './chrome.mjs'; import { serve } from './serve.mjs'; import { writeFileSync } from 'node:fs'
const s = await serve(), p = await open(s.url + '/?still=1&season=autumn&w=2560&h=1440&fine=5', { width: 800, height: 450, ready: 'window.ready', wait: 40000 })
try {
  const r = JSON.parse(await p.run(`(async()=>{const st=api.stage;for(let i=0;i<300;i++){api.draw(1022,{},false,false,12.7);if(!st.missing)break;await new Promise(r=>setTimeout(r,40))}
const w=st.A.width,h=st.A.height,Z=new Float32Array(2*w*h);api.gl.readRenderTargetPixels(st.A,0,0,w,h,Z,undefined,1);const e=st.P.eye,M=st.P.turn,away=(q)=>-q.reduce((a,v,i)=>a+M[i][2]*(v-e[i]),0)
const out={x0:-78,y0:-78,nx:112,ny:92,seen:''};for(let j=0;j<out.ny;j++)for(let i=0;i<out.nx;i++){let n=0;for(const z of [.6,1.1,1.6]){const q=[out.x0+i+.5,out.y0+j+.5,z],[a,b]=st.whereabouts(q);if(b>.012&&a>.01&&a<1.767&&Z[2*(Math.floor(b*h)*w+Math.floor(a*9/16*w))]>away(q)-.6)n++}out.seen+=n}return JSON.stringify(out)})()`))
  writeFileSync(new URL('data/seen.json', import.meta.url), JSON.stringify(r)); console.log((r.seen.replace(/0/g, '').length / r.seen.length * 100).toFixed(0) + '% of the ground can be seen'); for (const x of p.problems) console.log('problem', x.slice(0, 600))
} finally { await p.close(); s.close() }
