// Mark only staged HTML. Never stamp a source checkout.
import { readFileSync, writeFileSync } from 'node:fs'

const files = process.argv.slice(2)
const sha = process.env.GITHUB_SHA
if (!files.length || !/^[a-f0-9]{40}$/.test(sha)) throw Error('Expected GITHUB_SHA and staged HTML files')
for (const file of files) {
  const html = readFileSync(file, 'utf8')
  if (!/<title\b/i.test(html) || html.includes('name="painting-revision"'))
    throw Error('Expected one unstamped painting in ' + file)
  writeFileSync(file, html.replace(/<title\b/i, '<meta name="painting-revision" content="' + sha + '">\n$&'))
}
