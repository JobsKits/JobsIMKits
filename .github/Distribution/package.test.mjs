import assert from 'node:assert/strict'
import test from 'node:test'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { build, sources, sdkReadme, root } from './package.mjs'
import { kitFiles } from './files.mjs'

function scratch(t) {
  const dir = mkdtempSync(join(tmpdir(),'jobsim-contract-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  return dir
}

test('the SDK allowlist excludes local tools, credentials and test hosts', () => {
  const files = kitFiles
  for (const name of ['index.tsx','session.ts','session.test.mjs','README.md','package.json']) {
    assert.ok(files.includes('代码/项目代码/RN/' + name))
  }
  assert.ok(files.includes('代码/项目代码/jobsim-kits.json'))
  assert.ok(files.every(name => ['LICENSE', 'README.md'].includes(name) || name.startsWith('代码/项目代码/')))
  assert.ok(files.includes('代码/项目代码/Web/DirectChat.js'))
  assert.ok(files.includes('代码/项目代码/Web/ChatRoom.js'))
  for (const file of files) assert.doesNotMatch(file,/node_modules|\.pem$|\.key$|\.env|Pods\/|SmokeHost|项目相关报告/)
})

test('copy only selected files, reject missing, empty, linked, private or escaping inputs', t => {
  const dir = scratch(t)
  const out = join(dir,'out')
  writeFileSync(join(dir,'public.txt'),'fixture')
  writeFileSync(join(dir,'secret.key'),'local')
  writeFileSync(join(dir,'empty'),'')
  writeFileSync(join(dir,'bad.txt'),'-----BEGIN PRIVATE KEY-----')
  symlinkSync('public.txt',join(dir,'link'))
  mkdirSync(join(dir,'folder'))
  symlinkSync('folder',join(dir,'alias'))
  writeFileSync(join(dir,'folder/data'),'fixture')
  for (const name of ['missing','empty','link','alias/data','bad.txt','../public.txt','/absolute','.env']) {
    assert.throws(()=>sources(dir,[name],out))
  }
  sources(dir,['public.txt'],out)
  assert.deepEqual(readdirSync(out),['public.txt'])
  assert.equal(readFileSync(join(out,'public.txt'),'utf8'),'fixture')
  assert.throws(()=>build('JobsIMKits',out),/empty output/)
})

test('SDK docs keep local paths and identify source-only content', () => {
  const link = '[Web](./代码/项目代码/Web/DirectChat.js)'
  assert.equal(sdkReadme('README.md', link), link)
  const label = sdkReadme('README.md', '[官网](./官网/index.html)')
  assert.match(label, /同标签源码/)
  assert.doesNotMatch(label, /\]\(/)
  assert.throws(() => sdkReadme('README.md', '[missing](./missing)'))
  assert.throws(() => sdkReadme('README.md', '[outside](../README.md)'))
})

test('every supported platform and binding ships a real source example in the repository', () => {
  const examples = {
    Android: ['Java/JavaChat.java', 'Kotlin/KotlinChat.kt'],
    Flutter: ['lib/main.dart'],
    HarmonyOS: ['ArkTS/PortableChat.ets', 'Cangjie/portable_chat.cj'],
    RN: ['App.tsx'],
    Web: ['index.html'],
    iOS: ['Swift/SmokeHost/main.swift', 'ObjectiveC/SmokeHost/main.m']
  }
  const platforms = new Set(kitFiles.filter(f => f.startsWith('代码/项目代码/') && f.split('/').length > 3)
    .map(f => f.split('/')[2]))
  assert.deepEqual([...platforms].sort(), Object.keys(examples).sort())
  const folder = join(root, '代码/接入示例')
  const index = readFileSync(join(folder, 'README.md'), 'utf8')
  for (const [platform, entries] of Object.entries(examples)) {
    for (const entry of entries) {
      const source = readFileSync(join(folder, platform, entry), 'utf8')
      assert.match(source, /jobsim/i)
      assert.ok(index.includes('./' + platform + '/' + entry), entry)
    }
  }
})
