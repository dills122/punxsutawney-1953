// What a builder runs, in the folder of the page (where opening.config.mjs is):
//
//   node kit/page/opening/prepare.mjs            pack the files, list them, write the page's preload lines, check
//   node kit/page/opening/prepare.mjs pictures   draw all finished pictures again, or only those named after it
//   node kit/page/opening/prepare.mjs compare    draw some again and say how far the kept ones are from them
//   node kit/page/opening/prepare.mjs check      change nothing, say what is out of date
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, posix, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { gunzipSync, gzipSync } from 'node:zlib'
import { pack, unpack } from './shapes.js'

const CROWD = 30 // a folder with more files than this has one fingerprint for all of them
const WIDTH = 1600
const PRELOAD = /(<!-- opening: preload[^>]*-->\n)[\s\S]*?(<!-- \/opening -->)/

/** the settings of a painting, with what it leaves out filled in */
export async function settings(root = '.') {
  const at = resolve(root)
  const file = join(at, 'opening.config.mjs')
  if (!existsSync(file)) throw Error('There is no opening.config.mjs in ' + at)
  const own = (await import(pathToFileURL(file))).default
  return { root: at, data: 'data', page: 'index.html', scripts: ['start.js', 'main.js'], squeeze: null, shapes: [], leave: null, ...own }
}

const walk = (dir, under = '') => readdirSync(join(dir, under), { withFileTypes: true }).filter(item => !item.name.startsWith('.'))
  .flatMap(item => item.isDirectory() ? walk(dir, under + item.name + '/') : [under + item.name]).sort()
const print = data => createHash('sha256').update(data).digest('hex').slice(0, 10)

/** every data file with its fingerprint, as the page reads it */
export function list(config) {
  const dir = join(config.root, config.data)
  const names = walk(dir).filter(name => !(config.leave?.test(name)) && !['files.js', 'stills/tones.json'].includes(name))
  const files = {}, folders = {}, groups = Map.groupBy(names, name => name.slice(0, name.indexOf('/') + 1))
  for (const [folder, all] of groups) {
    if (folder && all.length > CROWD) folders[folder] = print(all.map(name => name + ' ' + print(readFileSync(join(dir, name)))).join('\n'))
    else for (const name of all) files[name] = print(readFileSync(join(dir, name)))
  }
  const tones = existsSync(join(dir, 'stills/tones.json')) ? JSON.parse(readFileSync(join(dir, 'stills/tones.json'), 'utf8')) : {}
  return '// Made by kit/page/opening/prepare.mjs. Run that again after changing anything in this folder\nexport default ' + JSON.stringify({ files, folders, tones }) + '\n'
}

/** squeeze the long lists of numbers. Files that have not changed keep their bytes, whichever version of zlib wrote them */
function squeeze(config) {
  const dir = join(config.root, config.data)
  for (const folder of config.shapes) {
    // the two lists from Blender stay in the workshop. Without them there is nothing to do
    const [v, i] = ['v', 'i'].map(k => join(dir, folder, `shade-${k}.bin`))
    if (!existsSync(v) || !existsSync(i)) continue
    const points = new Float32Array(new Uint8Array(readFileSync(v)).buffer), corners = new Uint32Array(new Uint8Array(readFileSync(i)).buffer)
    const packed = pack(points, corners), back = unpack(packed.buffer)
    if (back.i.length !== corners.length || corners.some((p, k) => [0, 1, 2].some(c => !Object.is(points[p * 3 + c], back.v[back.i[k] * 3 + c])))) throw Error(folder + 'shapes.bin does not come back the same')
    writeFileSync(join(dir, folder, 'shapes.bin'), packed)
  }
  let n = 0
  for (const name of walk(dir)) {
    if (!config.squeeze?.test(name) || config.leave?.test(name)) continue
    const plain = readFileSync(join(dir, name))
    if (same(join(dir, name + '.gz'), plain)) continue
    writeFileSync(join(dir, name + '.gz'), gzipSync(plain, { level: 9 }))
    n++
  }
  return n
}
const same = (file, plain) => existsSync(file) && gunzipSync(readFileSync(file)).equals(plain)

/** every script the page will run, found by following the imports, so that the browser can ask for all of them at once */
export function scripts(config) {
  const html = readFileSync(join(config.root, config.page), 'utf8')
  const map = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)?.[1] ?? '{}').imports ?? {}
  const all = new Set()
  const follow = file => {
    if (all.has(file)) return
    all.add(file)
    if (file === config.data + '/files.js') return // ours, and it may not be there yet
    const text = readFileSync(join(config.root, file), 'utf8')
    for (const [, from] of text.matchAll(/^\s*(?:import|export)[^'"\n]*(?:from\s*)?['"]([^'"\n]+)['"]/gm)) {
      const to = map[from] ?? from
      if (/^\.{0,2}\//.test(to)) follow(from in map ? posix.normalize(to) : posix.join(posix.dirname(file), to))
    }
    // a worker and what it needs
    for (const [, to] of text.matchAll(/new URL\(['"](\.[^'"]+\.js)['"],\s*import\.meta\.url\)/g)) follow(posix.join(posix.dirname(file), to))
  }
  config.scripts.forEach(follow)
  return [...all]
}
// What the first script needs goes ahead of the large ones: the brush begins half a second sooner, and the living painting is no later
const preload = config => {
  const soon = new Set(scripts({ ...config, scripts: config.scripts.slice(0, 1) }))
  return scripts(config).map(file => `<link rel="modulepreload" href="${file}"${soon.has(file) ? '' : ' fetchpriority="low"'}>`).join('\n') + '\n'
}

/** what is out of date, in words. Nothing if all is well */
export async function check(root = '.') {
  const config = await settings(root), problems = [], at = name => join(config.root, name)
  const html = readFileSync(at(config.page), 'utf8')
  const lines = html.match(PRELOAD)
  if (!lines) problems.push(config.page + ' has no place for the preload lines: <!-- opening: preload --> and <!-- /opening -->')
  else if (lines[0].replace(lines[1], '').replace(lines[2], '') !== preload(config)) problems.push('The preload lines in ' + config.page + ' do not name the scripts it runs')
  if (html.indexOf('importmap') > html.indexOf('modulepreload')) problems.push('The import map has to come before the preload lines')
  if (!/<body[^>]* data-opening="painting"/.test(html)) problems.push('<body> needs data-opening="painting", or the controls show before the painting')
  const file = at(config.data + '/files.js')
  if (!existsSync(file) || readFileSync(file, 'utf8') !== list(config)) problems.push(config.data + '/files.js is out of date')
  for (const name of walk(at(config.data))) {
    if (!config.squeeze?.test(name) || config.leave?.test(name)) continue
    if (!same(at(config.data + '/' + name + '.gz'), readFileSync(at(config.data + '/' + name)))) problems.push(name + '.gz is out of date')
  }
  const tones = existsSync(at(config.data + '/stills/tones.json')) ? JSON.parse(readFileSync(at(config.data + '/stills/tones.json'), 'utf8')) : {}
  for (const name of config.pictures.names) {
    if (!tones[name] || ['', '-s'].some(s => !existsSync(at(`${config.data}/stills/${name}${s}.webp`)))) problems.push('There is no finished picture ' + name)
  }
  return problems
}

/** draws finished pictures with the painting itself, and hands each to then(name, { large, small, tone, pixels }) */
async function draw(config, names, then) {
  const { browser, serve } = await import('./browser.mjs')
  const site = await serve(config.root), { pictures } = config
  const pages = [...Map.groupBy(names, pictures.page)]
  const work = async () => {
    while (pages.length) {
      const [address, mine] = pages.shift()
      const page = await browser({ width: 480, height: 270 })
      try {
        await page.go(new URL(address, site.url).href)
        const opened = await page.until(`window.failed || (${pictures.ready ?? 'window.ready'})`, 200000)
        if (!opened || await page.run('!!window.failed')) throw Error('The painting did not open: ' + [await page.run('window.failed'), ...page.problems].join(' '))
        for (const name of mine) {
          await page.run(pictures.draw(name))
          then(name, await page.run(`(() => {
            const from = document.querySelector('canvas.po-living, canvas')
            const shrink = (from, width) => {
              const to = Object.assign(document.createElement('canvas'), { width, height: Math.round(width * from.height / from.width) }), x = to.getContext('2d')
              x.imageSmoothingQuality = 'high'; x.drawImage(from, 0, 0, to.width, to.height); return to
            }
            const large = shrink(from, ${WIDTH}), small = shrink(large, 128), pixels = [...small.getContext('2d').getImageData(0, 0, small.width, small.height).data]
            const tone = '#' + [0, 1, 2].map(c => Math.round(pixels.reduce((sum, v, i) => i % 4 === c ? sum + v : sum, 0) * 4 / pixels.length).toString(16).padStart(2, '0')).join('')
            return { large: large.toDataURL('image/webp', .65), small: small.toDataURL('image/webp', .7), tone, pixels }
          })()`))
        }
      } finally { await page.close() }
    }
  }
  try { await Promise.all([work(), work()]) } finally { site.close() }
}

async function makePictures(config, names) {
  const dir = join(config.root, config.data, 'stills'), file = join(dir, 'tones.json')
  mkdirSync(dir, { recursive: true })
  const tones = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
  await draw(config, names, (name, { large, small, tone }) => {
    for (const [url, s] of [[large, ''], [small, '-s']]) writeFileSync(join(dir, name + s + '.webp'), Buffer.from(url.split(',')[1], 'base64'))
    tones[name] = tone
  })
  for (const name of Object.keys(tones)) if (!config.pictures.names.includes(name)) delete tones[name]
  writeFileSync(file, JSON.stringify(tones, Object.keys(tones).sort(), 1) + '\n')
}

/** how far the kept pictures are from what the painting draws now: the mean difference of a colour, out of 255 */
async function compare(config, names) {
  const { browser, serve } = await import('./browser.mjs')
  const now = {}
  await draw(config, names, (name, { pixels }) => { now[name] = pixels })
  const site = await serve(config.root), page = await browser({ width: 300, height: 200 })
  try {
    await page.go(site.url + config.data + '/files.js')
    const far = {}
    for (const name of names) {
      const kept = await page.run(`(async () => { const i = new Image(); i.src = '/${config.data}/stills/${name}-s.webp'; await i.decode(); const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }).getContext('2d'); c.drawImage(i, 0, 0); return [...c.getImageData(0, 0, i.width, i.height).data] })()`)
      far[name] = now[name].reduce((sum, v, i) => sum + Math.abs(v - kept[i]), 0) / now[name].length * 4 / 3
    }
    return far
  } finally {
    await page.close()
    site.close()
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [what = 'all', ...rest] = process.argv.slice(2)
  if (!['all', 'pictures', 'compare', 'check'].includes(what)) throw Error('Use prepare.mjs [pictures [names]] | compare [names] | check')
  const config = await settings()
  const unknown = rest.filter(name => !config.pictures.names.includes(name))
  if (unknown.length) throw Error('This painting has no picture ' + unknown.join(', '))
  if (what === 'compare') {
    const far = await compare(config, rest.length ? rest : config.pictures.compare ?? config.pictures.names)
    for (const [name, d] of Object.entries(far)) console.log(d.toFixed(1).padStart(6), name, d > 4 ? '  out of date' : '')
    if (Object.values(far).some(d => d > 4)) process.exitCode = 1
  }
  if (what === 'all' || what === 'pictures') {
    const n = squeeze(config), keep = () => writeFileSync(join(config.root, config.data, 'files.js'), list(config))
    keep()
    if (what === 'pictures') {
      // the painting needs its list to open, and the pictures it makes belong in that list
      await makePictures(config, rest.length ? rest : config.pictures.names)
      keep()
    }
    const page = join(config.root, config.page), html = readFileSync(page, 'utf8')
    writeFileSync(page, html.replace(PRELOAD, (_, a, b) => a + preload(config) + b))
    const size = statSync(join(config.root, config.data, 'files.js')).size
    console.log(`Squeezed ${n}, listed in ${config.data}/files.js (${(size / 1e3).toFixed(1)} KB), ${scripts(config).length} scripts to preload`)
  }
  const problems = await check()
  for (const problem of problems) console.error(problem)
  if (problems.length) process.exitCode = 1
  else console.log('Everything is current')
}
