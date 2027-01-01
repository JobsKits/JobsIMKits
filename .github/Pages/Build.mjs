import { lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const site = join(root, '.官网')
const output = resolve(process.argv[2])
// 从空目录开始，只有公开资源可以进入 Pages 制品。
mkdirSync(output)
const files = [
  'index.html',
  'kit.svg',
  'postcard.svg',
  'site.css',
  'site.js',
  'languages.js',
  'report-help.js',
]

for (const file of files) {
  const path = join(site, file)
  if (realpathSync(path) !== path || !lstatSync(path).isFile()) throw new Error('Invalid site file ' + file)
  const destination = join(output, file)
  mkdirSync(dirname(destination), { recursive: true })
  const data = readFileSync(path)
  if (!data.length) throw new Error('Empty site file ' + file)
  writeFileSync(destination, data, { flag: 'wx' })
}
