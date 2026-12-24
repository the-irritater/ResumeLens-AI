const $=id=>document.getElementById(id),cv=$('cv'),jd=$('jd'),statusEl=$('status'),report=$('report')
const examples=['','Use SQL, Excel and Power BI to build dashboards. Experience with Python, data cleaning and Tableau is useful.','Design dashboards with Power BI, DAX, Power Query and SQL Server. Test data quality using SQL.','Analyze data using Python, pandas, NumPy and scikit-learn. Apply regression and classification. Familiarity with Git preferred.']
let revision=0
for(let i=0;i<25;i++){
 const line=document.createElementNS('http://www.w3.org/2000/svg','path')
 line.setAttribute('d',`M-10 ${43+i*7} C160 ${80+i*2} 110 ${370-i*5} 500 320 M1450 ${190-i*7} C1250 ${300-i*10} 1280 ${-40+i*8} 980 295`)
 line.setAttribute('fill','none')
 line.setAttribute('stroke','#61bbaa')
 line.setAttribute('opacity','.21')
 $('waves').append(line)
}
function textMode(show){
 cv.hidden=!show
 $('drop').hidden=show
 $('toggle').textContent=show?'Choose file':'Paste text'
 $('cvcount').textContent=show?cv.value.length.toLocaleString()+' characters':'PDF, DOCX or TXT'
}
$('toggle').onclick=()=>{if(cv.hidden){textMode(true);cv.focus()}else $('file').click()}
$('clearJD').onclick=()=>{jd.value='';jd.oninput();jd.focus()}
$('drop').onclick=e=>{if(e.target!==$('pick'))$('file').click()}
$('drop').ondragover=e=>{e.preventDefault();$('drop').classList.add('over')}
$('drop').ondragleave=()=>$('drop').classList.remove('over')
$('drop').ondrop=e=>{e.preventDefault();$('drop').ondragleave();readFile(e.dataTransfer.files[0])}

function update(){
 report.hidden=true;statusEl.textContent='';$('arc').style.strokeDashoffset=100
 textMode(!cv.hidden || !!cv.value)
 for(const el of [jd])$(el.id+'count').textContent=el.value.length.toLocaleString()+' characters'
 $('run').disabled=false
}
function display(id,title,items){
 const root=$(id),h=document.createElement('h3');root.replaceChildren(h);h.textContent=title+' ('+items.length+')'
 for(const item of items){const box=document.createElement('details'),s=document.createElement('summary');s.textContent=item.name;box.append(s,document.createTextNode(item.example));root.append(box)}
}
cv.oninput=()=>{revision++;update()};jd.oninput=()=>{$('role').selectedIndex=0;update()}
$('role').onchange=()=>{if($('role').selectedIndex)jd.value=examples[$('role').selectedIndex];update()}
$('demo').onclick=()=>{if((cv.value||jd.value)&&!confirm('Replace both entries with a fictional example?'))return
revision++;cv.value='Statistics graduate. Built sales dashboards in Power BI using SQL and Excel. Used Python for data cleaning and sales forecasting.';jd.value=examples[1];$('role').selectedIndex=1;update()}
$('reset').onclick=()=>{revision++;cv.value=jd.value='';textMode(false);$('role').selectedIndex=0;update();$('found').replaceChildren();$('missing').replaceChildren();$('pick').focus()}
$('run').onclick=()=>{
 update();if(!cv.value.trim()||!jd.value.trim()){statusEl.textContent='Enter a resume and job description first.';return}
 if(Math.max(cv.value.length,jd.value.length)>100000){statusEl.textContent='Please shorten each input to 100,000 characters.';return}
 const {score,yes,no}=compare(cv.value,jd.value)
 if(score===null){statusEl.textContent='No supported skills found in the job description. Include the technical requirements.';return}
 $('score').textContent=score+'%'
 $('total').textContent=yes.length+' of '+(yes.length+no.length)+' detected skills matched'
 $('tip').textContent=no.length?'Review '+no.slice(0,3).map(x=>x.name).join(', ')+'. If relevant, describe where you used each skill and the result.':'All detected terms appear in your CV. Check experience requirements and project evidence separately.'
 display('found','Evidence in CV',yes);display('missing','Review in job post',no)
 report.hidden=false;report.getBoundingClientRect();$('arc').style.strokeDashoffset=100-score;report.scrollIntoView({block:'start'})
}
$('print').onclick=()=>window.print()
$('pick').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';readFile(file)
}
async function readFile(file){
 if(!file)return
 const rev=++revision;update();$('run').disabled=true;statusEl.textContent='Reading on this device…'
 try{
 if(file.size>5*1024**2)throw Error()
 const data=new Uint8Array(await file.arrayBuffer());let value=''
 if(/\.pdf$/i.test(file.name)){
 const pdf=await import(pdfSource)
 pdf.GlobalWorkerOptions.workerSrc=workerSource
 const task=pdf.getDocument({data,isEvalSupported:false,disableFontFace:true,enableXfa:false})
 try{const doc=await task.promise;if(doc.numPages>15)throw Error()
 for(let i=1;i<=doc.numPages;i++){const page=await doc.getPage(i);value+=(await page.getTextContent()).items.map(x=>x.str+(x.hasEOL?'\n':' ')).join('')+'\n'}}finally{await task.destroy()}
 }else if(/\.docx$/i.test(file.name)){
 const xml=fflate.unzipSync(data,{filter:f=>f.name==='word/document.xml'&&f.originalSize<5000000})['word/document.xml']
 if(!xml)throw Error()
 const root=new DOMParser().parseFromString(fflate.strFromU8(xml),'application/xml')
 value=Array.from(root.getElementsByTagNameNS('*','p'),p=>p.textContent).join('\n')
 }else if(/\.txt$/i.test(file.name))value=new TextDecoder().decode(data)
 if(!value.trim()||value.length>100000)throw Error()
 if(rev===revision){cv.value=value.trim();update()}
 }catch{if(rev===revision)statusEl.textContent='Could not read this file. Paste text or choose a text-based PDF (up to 15 pages), DOCX or TXT under 5 MB.'}finally{if(rev===revision)$('run').disabled=false}
}
update()
