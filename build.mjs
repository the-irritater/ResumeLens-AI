import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
const txt=f=>read(f,'utf8')
const pdf='node_modules/pdfjs-dist/'
const blob=f=>"URL.createObjectURL(new Blob([Uint8Array.from(atob('"+read(pdf+'build/'+f+'.min.mjs').toString('base64')+"'),c=>c.charCodeAt(0))],{type:'text/javascript'}))"
const url=process.env.RL_SUPABASE_URL,key=process.env.RL_PUBLISHABLE_KEY
const production='https://resumelens-ai-gj03.onrender.com'
const preview=process.env.IS_PULL_REQUEST==='true'
const origin=preview?process.env.RENDER_EXTERNAL_URL:production
if(preview&&(!/^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(origin||'')||origin===production))throw Error('Expected a separate Render preview origin')
const enabled=process.env.RL_ACCOUNTS==='enabled'
if(enabled&&(!/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url||'')||!/^sb_publishable_[a-zA-Z0-9_-]{20,}$/.test(key||'')))throw Error('Expected HTTPS Supabase project URL and a publishable key only')
const config=enabled?{url,key,origin}:null
const modules=['matcher.mjs','evidence.mjs','review.mjs','history.mjs','app.js',...(enabled?['storage.mjs','accounts.js']:['dashboard.js'])]
const parts=[txt('node_modules/fflate/umd/index.js')]
if(enabled)parts.push(txt('node_modules/@supabase/supabase-js/dist/umd/supabase.js'))
parts.push('const pdfSource='+blob('pdf')+',workerSource='+blob('pdf.worker'))
for(const file of modules)parts.push(txt('web/'+file).replaceAll('export function','function'))
if(enabled)parts.push('startDashboard('+JSON.stringify(config)+')')
const source=('\n'+parts.join(enabled?'\n;\n':';\n')+'\n').replace(/\r\n?/g,'\n')
if(/<\/script/i.test(source))throw Error('Unexpected script boundary')
const hash=createHash('sha256').update(source).digest('base64')
const licences=[txt(pdf+'LICENSE'),txt('node_modules/fflate/LICENSE'),...(enabled?[txt('node_modules/@supabase/supabase-js/LICENSE')]:[])].join('\n')
mkdirSync('dist',{recursive:true})
write('dist/index.html',txt(enabled?'web/accounts.html':'web/page.html').replace('__APP_HASH__',"'sha256-"+hash+"'").replace('__DB_URL__',enabled?url:'').replace('<!--scripts-->',()=>'<script>'+source+'</script>\n<!--'+licences.replaceAll('--','- -')+'-->'))
