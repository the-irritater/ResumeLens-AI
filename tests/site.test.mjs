import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,cpSync,symlinkSync,readFileSync,rmSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'

test('Render publishes only the main checker and keeps login optional',()=>{
 const cwd=mkdtempSync(join(tmpdir(),'rl-site-'))
 try{
  cpSync(resolve('web'),join(cwd,'web'),{recursive:true})
  cpSync(resolve('build.mjs'),join(cwd,'build.mjs'))
  symlinkSync(resolve('node_modules'),join(cwd,'node_modules'),'junction')
  const home='https://resumelens-ai-gj03.onrender.com/'
  const read=name=>readFileSync(join(cwd,'dist',name),'utf8')
  const build=env=>{
   execFileSync(process.execPath,['build.mjs'],{cwd,env:{RENDER:'true',...env}})
   return read('index.html').split('<script>')[0]
  }
  const accounts={RL_ACCOUNTS:'enabled',RL_PUBLISHABLE_KEY:'sb_publishable_example_not_a_real_key',
   RL_SUPABASE_URL:'https://abcdefghijklmnopqrst.supabase.co'}
  for(const env of [{},accounts]){
   const page=build(env)
   assert.match(page,/<title>Free Resume Checker[^<]*ResumeLens AI<\/title>/)
   assert.match(page,/<meta name="description" content="Compare your resume/)
   assert.doesNotMatch(page,/noindex|__SITE_HEAD__|accounts-only|__GOOGLE_BUTTON__/)
   assert.equal(page.match(/rel="canonical"/g)?.length,1)
   assert.ok(page.includes('rel="canonical" href="'+home+'"'))
   assert.ok(page.includes('property="og:url" content="'+home+'"'))
   assert.ok(page.includes('@the-irritater'))
   assert.equal(page.includes('To keep scores across visits, sign in'),!!env.RL_ACCOUNTS)
   const graph=JSON.parse(page.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])['@graph']
   assert.deepEqual(graph.map(x=>x.url),[home,home])
   assert.equal(graph[1].isAccessibleForFree,true)
   assert.equal(read('robots.txt'),'User-agent: *\nAllow: /\nSitemap: '+home+'sitemap.xml\n')
   assert.deepEqual(read('sitemap.xml').match(/<loc>.*?<\/loc>/g),['<loc>'+home+'</loc>'])
   assert.equal(readFileSync(join(cwd,'dist/resumelens.png')).readUInt32BE(16),512)
  }
  const preview=build({...accounts,IS_PULL_REQUEST:'true',RENDER_EXTERNAL_URL:'https://sample-pr-1.onrender.com'})
  assert.match(preview,/<meta name="robots" content="noindex, nofollow">/)
  assert.doesNotMatch(preview,/rel="canonical"|application\/ld\+json/)
  assert.doesNotMatch(read('robots.txt'),/Sitemap:/)
  assert.equal(existsSync(join(cwd,'dist/sitemap.xml')),false)
 }finally{rmSync(cwd,{recursive:true,force:true})}
})
