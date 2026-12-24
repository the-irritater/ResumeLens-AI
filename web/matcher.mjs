const catalogue = `SQL|structured query language
Python|python3
R
Excel|MS Excel|Microsoft Excel
Advanced Excel|advanced MS Excel|advanced Microsoft Excel
Analytical skills|analytical thinking
Problem-solving|problem solving
Power BI|PowerBI|Power-BI
Tableau
Looker Studio
Looker
Power Query
DAX
Google Sheets
Google Analytics|GA4
Google Ads
Meta Ads
BigQuery
PostgreSQL|Postgres
MySQL
SQL Server
SQLite
Snowflake
AWS|Amazon Web Services
Azure
GCP|Google Cloud
Spark|PySpark
Hadoop
dbt
Airflow
ETL
Data cleaning|data cleansing
Data validation
Data visualization|data visualisation
Data quality
Data modeling|data modelling
Dashboards|dashboard
KPI|KPIs
A/B testing|A/B test|split testing
Hypothesis testing
Regression
Classification
Forecasting|time series forecasting
Statistics|statistical analysis
Machine learning|ML
Deep learning
NLP|natural language processing
pandas
NumPy
SciPy
Seaborn
Matplotlib
scikit-learn|sklearn|scikit learn
TensorFlow
PyTorch
XGBoost
SAS
SPSS
PowerPoint
VBA
Java
JavaScript|JS
C++
C#
React|ReactJS
Docker
Kubernetes|k8s
C
Go|Golang
Git
Selenium
UAT|user acceptance testing
Jira
CRM
Salesforce
SAP
ROAS
CAC
LTV
RTO
SEO
Financial analysis
Market research
Customer segmentation
Churn prediction
Feature engineering
Time series
E-commerce metrics|ecommerce metrics|e-commerce KPIs
AOV|average order value`.split('\n').map(line=>line.split('|'))
const norm=s=>s.normalize('NFKC').replace(/[–—‐‑]/g,'-').replace(/[ \t]+/g,' ').trim()
const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
function passage(text,start,end){
 const prefix=text.slice(Math.max(0,start-420),start).split(/\n\s*(?:Summary|Education|Technical Skills|Experience|Skills|Projects)\s*\n|\n(?=\s*[A-Z][^:\n]{2,65}:)|\n{2,}/i).pop()
 const suffix=text.slice(end,end+420)
 const boundary=/(?:[.!?](?=\s|$)|[•●▪]|\n(?=\s*(?:[A-Z][a-z]+(?: [^:\n]{1,65}:|\s+[A-Z][a-z]+\s*\n)|[-*] )))/g
 const begin=[...prefix.matchAll(boundary)].filter(x=>!/(?:[BM]\.(?:Sc|Tech|Com)|Ph\.D)\.$/i.test(prefix.slice(0,x.index+1))).at(-1)
 const finish=boundary.exec(suffix)
 const left=begin?prefix.slice(begin.index+1):start>420?'… '+prefix.replace(/^\S*\s*/,''):prefix
 const right=finish?suffix.slice(0,finish.index+Number(/[.!?]/.test(finish[0]))):text.length-end>420?suffix.replace(/\s+\S*$/,'')+' …':suffix
 return (left+text.slice(start,end)+right).replace(/\S+@\S+/g,'[email]').replace(/(?:\+?\d[ ()-]*){10,15}/g,'[phone] ').replace(/\s+/g,' ').trim()
}
function detect(s,cv=false){
 const hits=new Map()
 for(const [name,...alt] of catalogue){
 const re=new RegExp('(?<![\\w+#])(?:'+[name,...alt].map(escape).join('|')+')(?![\\w+#])',['R','C','Go'].includes(name)?'g':'gi')
 let count=0
 for(const m of s.matchAll(re)){
 const start=m.index,end=start+m[0].length,left=s.slice(Math.max(0,start-150),start).split(/[;.!?\n]|\b(?:but|however)\b/i).pop(),right=s.slice(end,end+90)
 if((name==='Go'&&/^\s+(to|for|ahead)\b/i.test(right))||(name==='R'&&/^\s*&\s*D\b/i.test(right))||(name==='Looker'&&/^ studio\b/i.test(right)))continue
 if(/^(?:\s+is)?\s+(?:not required|not needed|is optional only for other roles)/i.test(right))continue
 if(cv&&(/\b(?:intend(?:ing)? to|aim to|going to learn|attended (?:a |an )?(?:talk|webinar|seminar)|recruited|recruiting for|hired for|hoping to)(?:[ -]+\w+){0,6}\s*$/i.test(left)||/^\s+(?:engineers?|developers?|analysts?)\s+as (?:a |an )?recruiter\b/i.test(right)))continue
 if(cv&&(/\b(never|not(?! only)|no|without|unfamiliar|planning|learn|learning|wishlist|interested in|want to study|hiring|recruiting|yet to|lack of)(?:[ -]+\w+){0,6}\s*$/i.test(left.replace(/(?:machine|deep) learning/ig,'ML'))||/^\s+(?:is on my wishlist|is not|training starts|course starts)/i.test(right)))continue
 const excerpt=passage(s,start,end)
 if(!hits.has(name))hits.set(name,excerpt)
 if(!cv||/^(?:built|used|analy[sz]ed|improved|developed|created|managed|designed|automated|implemented|performed|cleaned|processed|delivered|led|calculated)\b/i.test(excerpt)){
  hits.set(name,excerpt);break
 }
 if(++count>=12)break
 }}
 return hits
}
export function compare(cv,jd){
 const text=norm(jd).replace(/\[([^\]\n]{1,100})\]\(https?:\/\/[^)\n]+\)/gi,'$1').replace(/\*\*/g,'')
 const resume=detect(norm(cv),true),job=detect(text)
 if(job.has('Advanced Excel'))job.delete('Excel')
 const combined=text.match(/\bdata cleaning\s+(?:and|&)\s+visuali[sz]ation\b/i)
 if(combined&&!job.has('Data visualization'))job.set('Data visualization',combined[0])
 const soft=text.match(/\banalytical\s+(?:and|&)\s+problem[ -]solving skills\b/i)
 if(soft&&!job.has('Analytical skills'))job.set('Analytical skills',soft[0])
 if(job.has('Power BI')&&job.has('Tableau')&&/\b(?:power ?bi\s*(?:\/|or)\s*tableau|tableau\s*(?:\/|or)\s*power ?bi)\b/i.test(text)){
  const evidence=job.get('Power BI')
  job.delete('Power BI');job.delete('Tableau')
  const choice=resume.has('Power BI')?'Power BI':resume.has('Tableau')?'Tableau':'Power BI or Tableau'
  job.set(choice,evidence)
 }
 const yes=[],no=[]
 for(const [name,example] of job) (resume.has(name)?yes:no).push({name,example:resume.get(name)||example})
 return {yes,no,score:job.size?Math.round(100*yes.length/job.size):null}
}
