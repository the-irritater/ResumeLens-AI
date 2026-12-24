import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
const txt=f=>read(f,'utf8')
const pdf='node_modules/pdfjs-dist/'
const blob=f=>"URL.createObjectURL(new Blob([Uint8Array.from(atob('"+read(pdf+'build/'+f+'.min.mjs').toString('base64')+"'),c=>c.charCodeAt(0))],{type:'text/javascript'}))"
const source=[txt('node_modules/fflate/umd/index.js'), 'const pdfSource='+blob('pdf')+',workerSource='+blob('pdf.worker'),txt('web/matcher.mjs').replace('export function','function'),txt('web/evidence.mjs').replace('export function','function'),txt('web/review.mjs').replaceAll('export function','function'),txt('web/history.mjs').replaceAll('export function','function'),txt('web/app.js'),txt('web/dashboard.js')].join(';\n')
const licences=[txt(pdf+'LICENSE'),txt('node_modules/fflate/LICENSE')].join('\n')
mkdirSync('dist',{recursive:true})
const script=('\n'+source+'\n').replace(/\r\n?/g,'\n')
const hash=createHash('sha256').update(script).digest('base64')
write('dist/index.html',txt('web/page.html').replace('__APP_HASH__',"'sha256-"+hash+"'").replace('<!--scripts-->',()=>'<script>'+script+'</script>\n<!--'+licences.replaceAll('--','- -')+'-->'))
