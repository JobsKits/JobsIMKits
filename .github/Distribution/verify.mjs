import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chromium } from 'playwright-core'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { codeRoot } from './files.mjs'
import { root } from './package.mjs'

const temp = mkdtempSync(join(tmpdir(), 'jobsim-check-'))
const [part, archive] = process.argv.slice(2)
function run(cmd, args, cwd = root, env = {}) {
  return execFileSync(cmd, args, {cwd, env:{...process.env, ...env}, stdio:'inherit'})
}

async function kits(dir) {
  run(process.execPath, ['--test','RN/session.test.mjs'], dir)
  run(process.execPath, ['--experimental-transform-types','--test','HarmonyOS/ArkTS/tests/ChatSession.test.mjs'], dir)
  const browser = await chromium.launch(process.env.CHROME_BIN ? {executablePath:process.env.CHROME_BIN} : {channel:'chrome'})
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(8000)
    const errors = []
    page.on('pageerror', err => errors.push(err.message))
    // Only the three files extracted from this archive can serve requests.
    const origin = 'https://example.invalid/'
    await page.route('**/*', route => {
      const url = route.request().url()
      if (url === origin) return route.fulfill({contentType:'text/html',body:'<!doctype html><main></main>'})
      const file = url.slice(origin.length)
      if (!url.startsWith(origin) || !['JobsIMHostChat.js','DirectChat.js','ChatRoom.js'].includes(file)) return route.abort()
      return route.fulfill({path:join(dir,'Web',file),contentType:'text/javascript'})
    })
    await page.goto(origin)
    for (const [entry, kind] of [['DirectChat','direct'], ['ChatRoom','group']]) {
      await page.evaluate(async ({entry,kind}) => {
        const chat = await import('/'+entry+'.js')
        const root = document.querySelector('main')
        const messages = Array.from({length:100}, (_,i) => ({id:String(i), text:kind+'-'+i, own:false}))
        window.chatTest = chat.mountPanel(root, {textOnly:true, resolveTarget:async () => ({
          kind, conversationId:'fixture-'+kind, title:kind, listMessages:async()=>messages,
          sendText:async ({text,clientId})=>{
            if (!clientId) throw new Error('Missing client id')
            const result = {id:'reply',text,clientId,own:true}
            messages.push(result)
            window.sent = text
            return result
          }
        })})
      }, {entry, kind})
      await page.getByText(kind+'-99',{exact:true}).waitFor()
      await page.locator('textarea').fill('send-'+kind)
      await page.locator('button[type=submit]').click()
      await page.waitForFunction(value => window.sent===value, 'send-'+kind)
      await page.getByText('send-'+kind,{exact:true}).waitFor()
      await page.evaluate(()=>window.chatTest.dispose())
      assert.equal(await page.locator('main > *').count(),0)
    }
    assert.deepEqual(errors,[])
    console.log('Web SDK open, 100-message history, send and dispose passed on both targets')
  } finally { await browser.close() }
}


try {
  assert.equal(part, 'JobsIMKits')
  run('tar',['-xzf',resolve(archive),'-C',temp])
  await kits(join(temp,part,codeRoot))
} finally {
  rmSync(temp, {recursive:true,force:true})
}
