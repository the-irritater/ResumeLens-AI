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
  const run=(key,extra={})=>execFileSync(process.execPath,['build.mjs'],{cwd,stdio:'pipe',env:{
    RL_SUPABASE_URL:'https://abcdefghijklmnopqrst.supabase.co',
    RL_ACCOUNTS:'enabled',RL_PUBLISHABLE_KEY:key,...extra
  }})
  assert.throws(()=>run('sb_secret_example_not_a_real_key'),/publishable key only/)
  const valid='sb_publishable_example_not_a_real_key'
  assert.throws(()=>run(''),/RL_PUBLISHABLE_KEY is missing/)
  assert.throws(()=>run(valid,{RL_SUPABASE_URL:''}),/RL_SUPABASE_URL is missing/)
  for(const suffix of ['/auth/v1/callback','?extra=1','.invalid']){
   assert.throws(()=>run(valid,{RL_SUPABASE_URL:'https://abcdefghijklmnopqrst.supabase.co'+suffix}),/RL_SUPABASE_URL must/)
  }
  assert.throws(()=>run('sb_secret_privateExample'),e=>e.message.includes('RL_PUBLISHABLE_KEY')&&!e.message.includes('privateExample'))
  run('  "'+valid+'"  ',{RL_SUPABASE_URL:' https://abcdefghijklmnopqrst.supabase.co/\n'})
  const html=readFileSync(join(cwd,'dist/index.html'),'utf8')
  const source=html.split('<script>')[1].split('</script>')[0]
  new Script(source)
  assert.ok(html.includes("script-src 'sha256-"+createHash('sha256').update(source).digest('base64')+"'"))
  const markup=html.split('<script>')[0]
  const homepage=markup.replace(/<dialog\b[\s\S]*?<\/dialog>/g,'')
  assert.match(homepage,/100% free · Unlimited checks/)
  assert.match(homepage,/Is everything free\?<\/summary>[^<]*without signing up/)
  assert.ok(homepage.indexOf('id="guestStart"')<homepage.indexOf('id="homeLogin"'))
  assert.match(homepage,/id="homeLogin" hidden><img [^>]*alt="Sign in with Google"/)
  assert.match(homepage,/id="guestStart"[^>]*>Continue as Guest/)
  assert.match(homepage,/id="homeLogout" hidden/)
  assert.match(homepage,/id="profileToggle" aria-expanded="false" aria-controls="accountMenu"/)
  assert.match(homepage,/id="accountMenu"[^>]+hidden>/)
  const header=homepage.split('<header>')[1].split('</header>')[0]
  assert.equal(header.match(/>Dashboard</g)?.length,1)
  assert.doesNotMatch(header,/id="openHistory"/)
  assert.match(header,/id="accountMenu"[\s\S]*id="menuHistory" aria-haspopup="dialog"/)
  assert.match(homepage,/id="viewProfile"[^>]+hidden>/)
  assert.match(markup,/id="signOutDialog"/)
  assert.match(markup,/id="cancelLogout" autofocus/)
  assert.equal(html.split('data:image/png;base64,iVBOR').length-1,3)
  const ids=Array.from(markup.matchAll(/\bid="([^"]+)"/g),match=>match[1])
  assert.equal(ids.length,new Set(ids).size)
  for(const [,id] of source.matchAll(/\bui\('([a-zA-Z]+)'\)/g))assert.ok(ids.includes(id),id)
  assert.ok(source.includes("client.auth.signOut({scope:'local'})"))
  assert.ok(!html.includes('__GOOGLE_BUTTON__'))
  assert.ok(source.includes('signInWithOAuth'))
  assert.ok(source.includes('function accountStorage('))
  assert.ok(html.includes('connect-src blob: https://abcdefghijklmnopqrst.supabase.co'))
  assert.ok(source.includes('"origin":"https://resumelens-ai-gj03.onrender.com"'))
  const buildPreview=url=>run('sb_publishable_example_not_a_real_key',{IS_PULL_REQUEST:'true',RENDER_EXTERNAL_URL:url})
  for(const url of ['https://resumelens-ai-gj03.onrender.com','https://demo.onrender.com.invalid','https://example.com','https://demo.onrender.com/path',''])assert.throws(()=>buildPreview(url),/separate Render preview origin/)
  buildPreview('https://sample-pr-1.onrender.com')
  assert.ok(readFileSync(join(cwd,'dist/index.html'),'utf8').includes('"origin":"https://sample-pr-1.onrender.com"'))
 } finally {rmSync(cwd,{recursive:true,force:true})}
})
