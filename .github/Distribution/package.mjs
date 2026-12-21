import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { chmodSync, constants, copyFileSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { codeRoot, kitFiles } from './files.mjs'

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const manifest = JSON.parse(readFileSync(new URL('assets.json', import.meta.url)))
const sha = file => createHash('sha256').update(readFileSync(file)).digest('hex')

function run(command, args, cwd = root, extra = {}) {
  return execFileSync(command, args, {
    cwd, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, env: { ...process.env, ...extra }
  })
}

export function sources(base, files, stage) {
  assert.equal(files.length, new Set(files).size)
  for (const name of files) {
    assert.ok(!name.split('/').some(x => !x || x.startsWith('.')) && !/[\\\r\n]/.test(name), name)
    const input = join(base, name)
    const attrs = lstatSync(input)
    assert.ok(attrs.isFile() && attrs.size > 0 && realpathSync(input) === join(realpathSync(base), name), name)
    if (!/\.(wasm|ttf)$/.test(name)) {
      const text = readFileSync(input, 'utf8')
      assert.ok(!/-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:^|\s)\/Users\/[^/\s]+\//m.test(text), 'Private data in ' + name)
    }
    const dest = join(stage, name)
    mkdirSync(dirname(dest), {recursive: true})
    copyFileSync(input, dest, constants.COPYFILE_EXCL)
    chmodSync(dest, 0o644)
  }
}

function list(base) {
  return readdirSync(base, {recursive:true}).filter(file => {
    const s = lstatSync(join(base, file))
    assert.ok(s.isDirectory() || (s.isFile() && s.size > 0), file)
    return s.isFile()
  }).sort()
}

function archive(stage, output, name) {
  assert.ok(manifest.includes(name), name)
  const file = join(output, name)
  const top = basename(stage)
  const zip = name.endsWith('.zip')
  const opts = {COPYFILE_DISABLE:'1'}
  const children = list(stage)
  assert.ok(children.length)
  if (zip) run('zip', ['-qXr', file, top], dirname(stage), opts)
  else run('tar', ['-czf', file, top], dirname(stage), opts)
  const names = (zip ? run('unzip', ['-Z1', file]) : run('tar', ['-tzf', file]))
    .trimEnd().split('\n').filter(n => !n.endsWith('/')).sort()
  assert.deepEqual(names, children.map(n => top + '/' + n))
  console.log(name, children.length + ' files', sha(file))
}

// 轻量 SDK 不附带演示站、临时宿主或回归报告。仅在分发副本中标明同版源码位置。
export function sdkReadme(name, body) {
  return body.replace(/\[([^\]\n]*)\]\((\.{1,2}\/[^()\n]+)\)/g, (link, title, href) => {
    const target = join(dirname(name), href.split('#')[0]).replace(/\/$/, '')
    assert.ok(!target.startsWith('../') && !target.includes('\\'), target)
    if (kitFiles.includes(target)) return link
    const source = join(root, target)
    assert.equal(realpathSync(source), source)
    return title + '（见同标签源码 `' + target + '`）'
  })
}

function sdk(product, dir, out) {
  const stage = join(dir, product)
  const files = kitFiles
  sources(root, files, stage)
  for (const name of files.filter(name => name.endsWith('.md'))) {
    const path = join(stage, name)
    writeFileSync(path, sdkReadme(name, readFileSync(path, 'utf8')))
  }
  const receipt = JSON.parse(readFileSync(join(stage, codeRoot, 'jobsim-kits.json')))
  assert.equal(receipt.schema, 'jobsim-kits-v1')
  assert.equal(sha(join(stage, codeRoot, 'Web/JobsIMHostChat.js')), receipt.webSHA256)
  writeFileSync(join(stage, 'Usage.txt'), [
    '从 README.md 了解宿主接入约定，代码/项目代码/Web/ 下是完整的浏览器模块。',
    'iOS、Android、Flutter、React Native 和 HarmonyOS 提供宿主开发源码，需要平台工具链和宿主身份校验。',
    '原生客户端、完整站点与独立测试宿主请查看同一标签下的 JobsIMKits 源码。',
  ].join('\n')+'\n')
  archive(stage, out, product + '-SDK.tar.gz')
}

export function build(product, destination) {
  assert.equal(product, 'JobsIMKits')
  const output = resolve(destination)
  const dir = mkdtempSync(join(tmpdir(), 'jobsim-pack-'))
  try {
    mkdirSync(output, {recursive:true})
    assert.equal(readdirSync(output).length, 0, 'Use an empty output directory')
    const ready = join(dir, 'complete')
    mkdirSync(ready)
    sdk(product, dir, ready)
    const expected = manifest.filter(n => n.startsWith(product + '-')).sort()
    assert.deepEqual(list(ready), expected)
    for (const file of expected) copyFileSync(join(ready,file), join(output,file), constants.COPYFILE_EXCL)
  } finally {
    rmSync(dir, {recursive:true, force:true})
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  assert.equal(process.argv.length, 4)
  build(process.argv[2], process.argv[3])
}
