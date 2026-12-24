// Conservative evidence checks. Missing evidence is not a hiring decision.
const levels=[
 ['Doctorate',/\b(?:ph\.?\s?d|doctorate|doctoral)\b/i],
 ['Master’s',/\b(?:masters?|post[ -]?graduate|m\.?\s?(?:sc|tech|com|ba|ca|s|a))\b/i],
 ['Bachelor’s',/\b(?:bachelors?|undergraduate|b\.?\s?(?:sc|tech|com|ba|ca|s|a))\b/i],
 ['Diploma',/\bdiploma\b/i]
]
const fields=['statistics','mathematics','computer science','data science','economics','engineering','finance','commerce','business administration','information technology']
const sentences=s=>s.split(/\n|;|[!?]|\.(?=\s+[A-Z][a-z]{2,}\b)/).map(x=>x.trim()).filter(Boolean)
const preference=s=>/\b(?:optional|preferred|preferably|nice to have|a plus|desirable|not required)\b/i.test(s)
function education(text,job){
 const lines=sentences(text.replace(/\b([bm])\.?\s?(sc|tech|com|ba|ca|s|a|e)\.(?=\s)/gi,'$1$2'))
 const choices=[]
 for(const [label,re] of levels){
  for(const line of lines){
   if(!(re.test(line)||(label==='Bachelor’s'&&/\bB\.?E\b/.test(line))||(label==='Master’s'&&/\bM\.?E\b/.test(line)))||/\b(?:master data|master of ceremonies|scrum master|master the|no degree)\b/i.test(line))continue
   if(!job&&/\b(?:pursuing|ongoing|expected|in progress|incomplete|currently studying|not completed|dropped out)\b/i.test(line))continue
   const subjects=fields.filter(f=>line.toLowerCase().includes(f))
   choices.push({label,line,subjects,rank:levels.findIndex(x=>x[0]===label)})
  }
 }
 return choices
}
function degreeCheck(cv,jd){
 const offered=education(cv,false)
 const requested=education(jd,true)
 const have=offered.map(x=>x.label).filter((x,i,a)=>a.indexOf(x)===i).join(', ')||'No completed level detected'
 if(!requested.length)return {state:'Check manually',note:have+'. No specific degree level detected in the job post.'}
 const mandatory=requested.filter(r=>!preference(r.line))
 const need=(mandatory.length?mandatory:requested).at(-1)
 const options=requested.filter(r=>r.line===need.line)
 const either=/\bor\b|\//i.test(need.line)
 const rank=either?Math.max(...options.map(x=>x.rank)):Math.min(...options.map(x=>x.rank))
 const matching=offered.filter(x=>x.rank<=rank)
 const field=need.subjects.length===0||matching.some(x=>x.subjects.some(y=>need.subjects.includes(y)))
 const state=!mandatory.length?'Preference':matching.length&&field?'Level supported':'Check manually'
 return {state,note:'CV: '+have+'. Job: '+need.line.slice(0,185)+(field?'':' • Confirm subject or equivalent qualification.')}
}
const duration=/\b(\d{1,2}(?:\.\d+)?)\s*(?:(?:[-–—]|to)\s*(\d{1,2}))?\s*\+?\s*(years?|yrs?|months?|mos?)\b/i
function experienceCheck(cv,jd,months){
 const lines=sentences(jd.replace(/\bfreshers?\s*(?:to|[-–—])\s*(?=\d)/gi,'0–'))
 const range=lines.find(l=>duration.test(l)&&!preference(l)&&!/(years? old|since inception|company history|established|founded|of age|years? ago|years? in business|years? of operation|our team has|internship duration|contract duration)/i.test(l)&&(/experience|worked|minimum|at least|relevant|\bexp\b|\+\s*years?|years? in|years? of|^\d/i.test(l)))
 if(!range){
  if(/freshers? (?:are )?(?:welcome|eligible|can apply)|no (?:prior )?experience (?:is )?required/i.test(jd))return {state:'Freshers welcome',note:'No previous experience required in the detected wording.'}
  return {state:'Check manually',note:'No clear minimum detected. Review experience and internship rules.'}
 }
 const [,lower,upper,unit]=range.match(duration)
 if(/up to|maximum|at most|less than|more than|under |or less/i.test(range))return {state:'Check manually',note:range.slice(0,185)}
 const factor=/^m/i.test(unit)?1:12
 const minimum=Number(lower)*factor
 const stated=sentences(cv).find(l=>/\b(?:years?|yrs?|months?)\s+(?:of )?(?:(?:relevant|work|professional|full.time|industry|total) )*experience\b/i.test(l)&&duration.test(l)&&!(/intern|course|academic|no experience|seeking|target/i.test(l)))
 let got=months
 if(got==null&&stated){
  const [,n,high,u]=stated.match(duration)
  if(!high)got=Number(n)*(/^m/i.test(u)?1:12)
 }
 const note='Job: '+range.slice(0,160)+' • '+(got==null?'Enter relevant months below to check.':got+' months '+(months==null?'estimated from CV.':'entered.'))
 const state=got==null?(minimum===0?'Zero minimum':'Check manually'):got<minimum?'Below minimum':upper&&got>Number(upper)*factor?'Check upper limit':'Minimum covered'
 return {state,note}
}
const categories=[
 ['Languages & libraries',/^(sql|javascript|python|java|r|c[+#]*|go|pandas|numpy|scipy|scikit-learn|tensorflow|pytorch|xgboost|matplotlib|seaborn|pyspark|sass?)$/i],
 ['Reporting & BI',/excel|power |tableau|looker|sheets|dashboard|visualization|kpi|dax|powerpoint/i],
 ['Analysis & modelling',/test|regression|forecast|learning|classification|statistics|series|prediction|segmentation|engineering|nlp|research|analysis|metrics/i],
 ['Other tools & skills',/.*/]
]
export function review(cv,jd,yes,no,months=null){
 jd=jd.replace(/\[([^\]\n]{1,100})\]\(https?:\/\/[^)\n]+\)/gi,'$1').replace(/\*\*/g,'')
 const groups=categories.map(([name])=>({name,hit:[],gap:[]}))
 for(const [items,key] of [[yes,'hit'],[no,'gap']])for(const x of items)groups[categories.findIndex(([,re])=>re.test(x.name))][key].push(x.name)
 return {groups:groups.filter(g=>g.hit.length+g.gap.length),degree:degreeCheck(cv,jd),experience:experienceCheck(cv,jd,months)}
}

// Rank supported statements, retain their facts and edit only conservative lead-ins.
export function draftResume(cv,jd,compare,related){
 const {yes,no}=compare(cv,jd)
 const highlights=related(cv,no)
 const selected=[]
 const lines=sentences(cv.replace(/\n\s*(?=[a-z])/g,' '))
 for(const raw of lines.slice(0,400)){
  const line=raw.replace(/^[•*–-]\s*/,'').trim()
  if(line.length<21||line.length>390||/@|https?:|\b(?:seeking|wanted|never|no experience|interested in|planning to|intend to)\b/i.test(line))continue
  if(!/^(?:I |Built|Created|Developed|Used|Applied|Grouped|Analysed|Analyzed|Automated|Designed|Implemented|Performed|Managed|Compared|Worked|Led|Improved|Responsible for|Collaborated|Conducted|Calculated|Cleaned|Trained|Prepared|Maintained|Assisted|Evaluated|Delivered|Processed|Generated|Optimized|Reduced|Increased|Collected|Identified|Coordinated|Supported|Visualized|Extracted)\b/i.test(line))continue
  const direct=compare(line,yes.map(x=>x.name).join(', ')).yes.length
  const indirect=highlights.some(x=>line.includes(x.line))
  if(!direct&&!indirect)continue
  const rewrite=polishLine(line).replace(/[.\s]+$/,'')+'.'
  selected.push({rewrite,weight:direct*2+Number(indirect)+Number(/\d/.test(line))})
 }
 const bullets=[...new Set(selected.sort((a,b)=>b.weight-a.weight).map(x=>x.rewrite))].slice(0,5)
 return [yes.length?'Relevant skills\n'+yes.slice(0,12).map(x=>x.name).join(' • '):'',bullets.length?'Selected experience and projects\n'+bullets.map(x=>'• '+x).join('\n'):''].filter(Boolean).join('\n\n')
}

function polishLine(line){
 return line.replace(/^(?:I was responsible for |Responsible for )building\b/i,'Built').replace(/^(?:I was responsible for |Responsible for )creating\b/i,'Created').replace(/^(?:I was responsible for |Responsible for )analy[sz]ing\b/i,'Analyzed').replace(/^I (built|created|worked|analyzed|developed|used|designed|managed|led|improved|automated)\b/i,(_,v)=>v[0].toUpperCase()+v.slice(1)).replace(/\bin order to\b/gi,'to')
}
export function polishResume(text){
 return text.split('\n').map(line=>line.replace(/^([•*– -]*)(.*)$/,(_,prefix,body)=>prefix+polishLine(body))).join('\n')
}
