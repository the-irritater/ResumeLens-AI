import {readFileSync as read,writeFileSync as write,mkdirSync,copyFileSync,rmSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {production,siteHead,robots,sitemap} from './web/site.mjs'
const txt=f=>read(f,'utf8')
const pdf='node_modules/pdfjs-dist/'
const blob=f=>"URL.createObjectURL(new Blob([Uint8Array.from(atob('"+read(pdf+'build/'+f+'.min.mjs').toString('base64')+"'),c=>c.charCodeAt(0))],{type:'text/javascript'}))"
function setting(name){
 const value=(process.env[name]??'').trim()
 return /^(['"]).*\1$/.test(value)?value.slice(1,-1).trim():value
}
const url=setting('RL_SUPABASE_URL').replace(/\/$/,'')
const key=setting('RL_PUBLISHABLE_KEY')
const preview=process.env.IS_PULL_REQUEST==='true'
const origin=preview?process.env.RENDER_EXTERNAL_URL:production
if(preview&&(!/^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(origin||'')||origin===production))throw Error('Expected a separate Render preview origin')
const enabled=process.env.RL_ACCOUNTS==='enabled'
// Render serves the latest UI with or without optional Google sign-in.
// Keep the standalone offline demo reproducible for local builds and CI.
const hosted=enabled||preview||process.env.RENDER==='true'
if(enabled){
 if(!url)throw Error('RL_SUPABASE_URL is missing in this build environment')
 if(!/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url))throw Error('RL_SUPABASE_URL must be the HTTPS project origin without a path')
 if(!key)throw Error('RL_PUBLISHABLE_KEY is missing in this build environment')
 if(!/^sb_publishable_[a-zA-Z0-9_-]{20,}$/.test(key))throw Error('RL_PUBLISHABLE_KEY must be a publishable key only (sb_publishable_)')
}
const config=enabled?{url,key,origin}:null
const modules=['matcher.mjs','evidence.mjs','review.mjs','history.mjs','app.js',...(hosted?['storage.mjs','profile.mjs','accounts.js']:['dashboard.js'])]
const parts=[txt('node_modules/fflate/umd/index.js')]
if(enabled)parts.push(txt('node_modules/@supabase/supabase-js/dist/umd/supabase.js'))
parts.push('const pdfSource='+blob('pdf')+',workerSource='+blob('pdf.worker'))
for(const file of modules)parts.push(txt('web/'+file).replaceAll('export function','function'))
if(hosted)parts.push('startDashboard('+JSON.stringify(config)+')')
const source=('\n'+parts.join(enabled?'\n;\n':';\n')+'\n').replace(/\r\n?/g,'\n')
if(/<\/script/i.test(source))throw Error('Unexpected script boundary')
const hash=createHash('sha256').update(source).digest('base64')
const licences=[txt(pdf+'LICENSE'),txt('node_modules/fflate/LICENSE'),...(enabled?[txt('node_modules/@supabase/supabase-js/LICENSE')]:[])].join('\n')
mkdirSync('dist',{recursive:true})
// Official Android + Web light button, served inline to keep the checker self-contained.
// https://developers.google.com/identity/branding-guidelines
let page
if(hosted){
 page=txt('web/accounts.html').replace('__SITE_HEAD__',siteHead(preview))
  .replaceAll('__GOOGLE_BUTTON__',read('web/google-sign-in.png').toString('base64'))
  .replaceAll(/<!--accounts-only-->([\s\S]*?)<!--end-accounts-->/g,enabled?'$1':'')
 copyFileSync('web/resumelens.png','dist/resumelens.png')
 write('dist/robots.txt',robots(preview))
 if(!preview)write('dist/sitemap.xml',sitemap)
 else rmSync('dist/sitemap.xml',{force:true})
}else{
 page=txt('web/page.html')
 for(const file of ['robots.txt','sitemap.xml','resumelens.png'])rmSync('dist/'+file,{force:true})
}
write('dist/index.html',page.replace('__APP_HASH__',"'sha256-"+hash+"'").replace('__DB_URL__',enabled?url:'').replace('<!--scripts-->',()=>'<script>'+source+'</script>\n<!--'+licences.replaceAll('--','- -')+'-->'))
