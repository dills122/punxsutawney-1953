// Opens a painting the way visitors do, and says what they saw and when. Run it in the folder of the page:
//
//   node kit/page/opening/try.mjs            all of them
//   node kit/page/opening/try.mjs slow calm  only these
//
// PAGE=?at=18:30 opens a certain moment, SHOTS=folder keeps a picture of every case, SOFTWARE=1 draws without a graphics card.
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { browser, serve } from './browser.mjs'
import { settings } from './prepare.mjs'

const stills = path => /\/stills\//.test(path)
/** what a case does and what has to be true of it. fail: what the server answers instead of a file */
const CASES = {
  first: { say: 'first visit, 25 Mbit', line: 25, painted: true },
  slow: { say: 'first visit, 5 Mbit', line: 5, painted: true, words: true },
  phone: { say: 'a phone, 25 Mbit', line: 25, width: 390, height: 844, touch: true, painted: true },
  weak: { say: 'a computer six times slower', line: 25, cpu: 6 },
  calm: { say: 'asked for less motion', line: 25, calm: true, painted: false },
  again: { say: 'the next visit, when the browser has to ask about every file again', line: 25, again: true, painted: false },
  brushless: { say: 'the brush does not start', line: 25, painted: false, fail: path => /painter\.js$/.test(path) ? 404 : 0 },
  picture: { say: 'the finished pictures are missing', fail: path => stills(path) ? 404 : 0 },
  missing: { say: 'a file the painting needs is missing', fail: (path, config) => config.try.needs.test(path) ? 404 : 0, still: true },
  dropped: { say: 'every file fails once', once: true, painted: true },
  nothing: { say: 'no graphics at all', flags: ['--disable-gpu', '--disable-software-rasterizer'], painted: false, still: true },
  lost: { say: 'the graphics card gives up again and again', lose: true, still: true }
}
const STORY = `(() => { const story = {}; for (const mark of performance.getEntriesByType('mark')) if (mark.name.startsWith('opening:')) Object.assign(story, { [mark.name.slice(8)]: Math.round(mark.startTime) }, mark.detail); return story })()`

/** open the painting once, in one of the ways above. Returns the story and what is wrong with it */
export async function visit(config, name, { shots } = {}) {
  const it = CASES[name], failed = new Set()
  const state = {
    // a painting's first files only: each must be asked for again after it failed
    fail: path => it.fail?.(path, config) || (it.once && path.startsWith('/' + config.data + '/') && !path.endsWith('.js') && !failed.has(path) ? (failed.add(path), 503) : 0)
  }
  const site = await serve(config.root, state)
  const software = process.env.SOFTWARE ? ['--disable-gpu', '--enable-unsafe-swiftshader'] : []
  const page = await browser({ width: it.width, height: it.height, touch: it.touch, mbit: it.line, cpu: it.cpu, calm: it.calm, patience: 20000, flags: [...software, ...it.flags ?? []] })
  const wrong = [], must = (fine, words) => { if (!fine) wrong.push(words) }
  const at = new URL(process.env.PAGE ?? config.try?.page ?? '', site.url).href
  const stage = name => `document.body.dataset.opening === '${name}'`
  try {
    await page.go(at)
    if (it.again) {
      must(await page.until(`performance.getEntriesByName('opening:remembered').length`, 120000), 'nothing was kept for the next visit')
      state.sent = 0
      state.asked.length = 0
      // ten minutes later: whatever is not on the painting's own shelf is asked for again
      await page.send('Network.setCacheDisabled', { cacheDisabled: true }) // emptying it makes Chrome hang now and then
      await page.go(at)
    }
    if (it.words) {
      must(await page.until(`performance.now() > 3000`) && await page.run(`document.querySelector('.po-words.po-quiet') !== null`), 'it talks before anybody has waited')
    }
    if (it.lose) {
      // the page opens again after each loss; in the end it has to stay with the picture
      for (let n = 0; n < 8 && !await page.run(stage('still')).catch(() => false); n++) {
        if (!await page.until(`${stage('living')} || ${stage('still')}`, 60000)) break
        await page.run(`document.querySelector('canvas.po-living').getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext()`)
        await page.until(`!(${stage('living')})`, 15000)
      }
    }
    const end = it.still ? 'still' : 'living'
    must(await page.until(stage(end), 120000), `it never came to ${end}`)
    if (end === 'living') must(await page.until(`performance.getEntriesByName('opening:people').length`, 120000), 'nobody came')
    await new Promise(done => setTimeout(done, 2300))
    const story = await page.run(STORY)
    const seen = await page.run(`({
      pictures: [...document.querySelectorAll('.po-picture')].map(e => e.tagName === 'IMG' && e.classList.contains('po-here')),
      living: +getComputedStyle(document.querySelector('canvas.po-living')).opacity,
      words: document.querySelector('.po-words')?.textContent, quiet: document.querySelector('.po-words')?.classList.contains('po-quiet'),
      controls: document.querySelector('.lp-bar') ? getComputedStyle(document.querySelector('.lp-bar')).visibility : null,
      wide: document.documentElement.scrollWidth > innerWidth })`)
    // a browser without a graphics card does not paint
    const strong = await page.run(`!!document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })`)
    if (it.painted !== undefined && story.asked && (strong || !it.painted)) must((story.style === 'painted') === it.painted, it.painted ? 'it was not painted in' : 'it was painted in, and should not have been')
    if (it.again) {
      must(story.again, 'the files of the last visit were not used')
      must(!state.asked.some(path => path.startsWith('/' + config.data + '/') && stills(path)), 'the finished picture was fetched again')
    }
    if (it.still) {
      must(seen.pictures.some(Boolean), 'there is no picture on the wall')
      must(seen.words && !seen.quiet, 'nothing says why it is still')
      must(seen.controls !== 'visible', 'the controls show, and there is nothing to control')
    } else {
      if (name !== 'picture') must(story.picture, 'the finished picture never showed')
      must(seen.living === 1 && !seen.pictures.length, 'the finished picture did not make room')
      must(seen.quiet !== false, 'there are still words on it: ' + seen.words)
      must(seen.controls !== 'hidden', 'the controls did not come')
      if (!it.fail && !it.once) must(!page.problems.size, 'problems: ' + [...page.problems].join(' | ').slice(0, 300))
    }
    must(!seen.wide, 'the page scrolls sideways')
    if (shots) {
      mkdirSync(shots, { recursive: true })
      await page.shot(join(shots, name + '.png'))
    }
    return { name, story, sent: state.sent, wrong, words: seen.quiet ? '' : seen.words }
  } catch (error) {
    return { name, story: {}, sent: state.sent, wrong: [...wrong, String(error.message ?? error)] }
  } finally {
    await page.close()
    site.close()
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const config = await settings(), wanted = process.argv.slice(2)
  for (const name of wanted) if (!CASES[name]) throw Error(`There is no case ${name}. Choose from ${Object.keys(CASES).join(', ')}`)
  const seconds = ms => ms === undefined ? '    –' : (ms / 1000).toFixed(2).padStart(5)
  console.log('picture  living  people   MB   (seconds after the page was asked for)')
  for (const name of wanted.length ? wanted : Object.keys(CASES)) {
    const { story, sent, wrong, words } = await visit(config, name, { shots: process.env.SHOTS })
    console.log(`${seconds(story.picture)}   ${seconds(story.living)}   ${seconds(story.people)}  ${(sent / 1e6).toFixed(1).padStart(4)}   ${wrong.length ? 'WRONG' : 'fine '}  ${CASES[name].say}${story.style ? ` (${story.style}${story.hitches?.length ? ', hitches ' + story.hitches.join(' ') : ''})` : ''}${words ? ` “${words}”` : ''}`)
    for (const line of wrong) console.log('         ' + line)
    if (wrong.length) process.exitCode = 1
  }
}
