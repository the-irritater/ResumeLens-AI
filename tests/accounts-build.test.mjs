import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,cpSync,symlinkSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {Script} from 'node:vm'
import {createHash} from 'node:crypto'

test('opt-in bundle builds with a public key only and a matching script policy',()=>{
 const cwd=mkdtempSync(join(tmpdir(),'rl-build-'))
 try {
  for(const name of ['web','build.mjs'])cpSync(resolve(name),join(cwd,name),{recursive:true})
  symlinkSync(resolve('node_modules'),join(cwd,'node_modules'),'junction')
  const run=key=>execFileSync(process.execPath,['build.mjs'],{cwd,stdio:'pipe',env:{
    RL_SUPABASE_URL:'https://abcdefghijklmnopqrst.supabase.co',
    RL_ACCOUNTS:'enabled',RL_PUBLISHABLE_KEY:key
  }})
  assert.throws(()=>run('sb_secret_example_not_a_real_key'),/publishable key only/)
  run('sb_publishable_example_not_a_real_key')
  const html=readFileSync(join(cwd,'dist/index.html'),'utf8')
  const source=html.split('<script>')[1].split('</script>')[0]
  new Script(source)
  assert.ok(html.includes("script-src 'sha256-"+createHash('sha256').update(source).digest('base64')+"'"))
  assert.ok(source.includes('signInWithOAuth'))
  assert.ok(source.includes('function accountStorage('))
  assert.ok(html.includes('connect-src blob: https://abcdefghijklmnopqrst.supabase.co'))
 } finally {rmSync(cwd,{recursive:true,force:true})}
})
