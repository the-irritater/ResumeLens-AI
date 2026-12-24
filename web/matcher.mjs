const catalogue = `SQL|structured query language
Python|python3
R
Excel|MS Excel|Microsoft Excel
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
function detect(s,cv=false){
 const hits=new Map()
 for(const [name,...alt] of catalogue){
 const re=new RegExp('(?<![\\w+#])(?:'+[name,...alt].map(escape).join('|')+')(?![\\w+#])',['R','C','Go'].includes(name)?'g':'gi')
 for(const m of s.matchAll(re)){
 const start=m.index,end=start+m[0].length,left=s.slice(Math.max(0,start-150),start).split(/[;.!?\n]|\b(?:but|however)\b/i).pop(),right=s.slice(end,end+90)
 if((name==='Go'&&/^\s+(to|for|ahead)\b/i.test(right))||(name==='R'&&/^\s*&\s*D\b/i.test(right))||(name==='Looker'&&/^ studio\b/i.test(right)))continue
 if(/^(?:\s+is)?\s+(?:not required|not needed|is optional only for other roles)/i.test(right))continue
 if(cv&&(/\b(?:intend(?:ing)? to|aim to|going to learn|attended (?:a |an )?(?:talk|webinar|seminar)|recruited|recruiting for|hired for|hoping to)(?:[ -]+\w+){0,6}\s*$/i.test(left)||/^\s+(?:engineers?|developers?|analysts?)\s+as (?:a |an )?recruiter\b/i.test(right)))continue
 if(cv&&(/\b(never|not(?! only)|no|without|unfamiliar|planning|learn|learning|wishlist|interested in|want to study|hiring|recruiting|yet to|lack of)(?:[ -]+\w+){0,6}\s*$/i.test(left.replace(/(?:machine|deep) learning/ig,'ML'))||/^\s+(?:is on my wishlist|is not|training starts|course starts)/i.test(right)))continue
 hits.set(name,s.slice(Math.max(0,start-48),end+45).replace(/\s+/g,' '));break
 }}
 return hits
}
export function compare(cv,jd){
 const resume=detect(norm(cv),true),job=detect(norm(jd))
 const yes=[],no=[]
 for(const [name,example] of job) (resume.has(name)?yes:no).push({name,example:resume.get(name)||example})
 return {yes,no,score:job.size?Math.round(100*yes.length/job.size):null}
}
