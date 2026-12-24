// Small supervised nearest-neighbour model. Each row is synthetic training data.
// The last column is a review prompt, never an assertion about a candidate.
const training = [
 ['Data cleaning','removed duplicate records and fixed missing values','standardized inconsistent dates and corrected invalid entries','deduplicated rows and imputed null fields','Which issues did you fix and how did you check the cleaned dataset?'],
 ['Data validation','checked source records against business rules','verified totals against source data and flagged discrepancies','tested records for invalid ranges and missing fields','What rule did you check and how did you handle failures?'],
 ['Data visualization','created charts showing sales trends','plotted graphs to compare regional performance','visualized trends with plots and charts','Which chart helped your audience make a decision?'],
 ['Customer segmentation','grouped customers by purchase frequency','clustered buyers based on spending patterns','divided shoppers into groups by recency and spend','How did you define the groups and use them?'],
 ['Forecasting','predicted future sales from historical trends','estimated next month demand using past orders','projected weekly revenue using historical sales','What was the forecast horizon and how did you measure error?'],
 ['A/B testing','randomly assigned visitors to control and treatment groups','compared conversion rates between two randomized variants','ran randomized experiments on checkout pages','How were users assigned and what metric did you compare?'],
 ['Churn prediction','predicted which subscribers would cancel','estimated customer attrition risk','modeled likelihood of customers leaving','What counted as churn and how did you evaluate the predictions?'],
 ['ETL','extracted records transformed and loaded into warehouse','built pipelines to transform files and load tables','ingested raw files cleaned and loaded data','Which sources and destinations did the pipeline connect?'],
 ['Feature engineering','created lagged predictors and rolling averages','derived new variables from transaction history','built features from timestamps and purchase frequency','Which input did you derive and why did it help?'],
 ['E-commerce metrics','calculated average order value and conversion rates','analyzed cart abandonment and repeat purchase rate','tracked checkout conversion and revenue per order','Which shopping metric did you calculate and what was its denominator?'],
 ['Hypothesis testing','evaluated statistical significance using p values','tested differences between means with a t test','compared group means using ANOVA','What was the null hypothesis and what did the result support?'],
 ['NLP','classified sentiment in customer reviews','tokenized text and classified documents','analyzed text using word embeddings','How did you prepare the text and evaluate the result?']
]
const ignore=new Set('a an the of and or for from on with to in into using by as at my our i based data'.split(' '))
function tokens(line){
 return [...new Set((line.toLowerCase().match(/[a-z]+/g)||[]).filter(w=>!ignore.has(w)).map(w=>w.length>4?w.replace(/ies$/,'y').replace(/s$/,''):w))]
}
const samples=training.flatMap(([name,a,b,c,prompt])=>[a,b,c].map(line=>({name,prompt,terms:tokens(line)})))
const df=new Map()
for(const {terms} of samples)for(const t of terms)df.set(t,(df.get(t)||0)+1)
const weight=t=>(1+Math.log((samples.length+1)/(1+(df.get(t)||0))))**2
const lengthOf=terms=>Math.sqrt(terms.reduce((s,t)=>s+weight(t),0))
for(const s of samples)s.length=lengthOf(s.terms)

export function relatedEvidence(text,missing){
 const wanted=new Set(missing.map(item=>item.name))
 const best=new Map()
 if(!training.some(([name])=>wanted.has(name)))return []
 for(const raw of text.split(/[.!?;•\n]+/)){
  const line=raw.trim()
  if(line.length<12||line.length>450||/\b(no|not|never|without|want|plan|planning|intend|interested|recruiter|hiring|attended|course|coursework|webinar|seminar|learn|aspire|would like|will|job description|responsible for hiring)\b/i.test(line))continue
  const words=tokens(line),known=words.filter(w=>df.has(w))
  if(known.length<2)continue
  const norm=lengthOf(known)
  const scores=new Map()
  for(const s of samples){
   const shared=s.terms.filter(w=>known.includes(w))
   if(shared.length<2)continue
   const similarity=shared.reduce((v,w)=>v+weight(w),0)/(norm*s.length)
   if(similarity>(scores.get(s.name)?.similarity||0))scores.set(s.name,{name:s.name,prompt:s.prompt,similarity})
  }
  const [first,second]=[...scores.values()].sort((a,b)=>b.similarity-a.similarity)
  if(!first||!wanted.has(first.name)||first.similarity<.54||first.similarity-(second?.similarity||0)<.09)continue
  if(first.similarity>(best.get(first.name)?.similarity||0))best.set(first.name,{...first,line})
 }
 return [...best.values()].sort((a,b)=>b.similarity-a.similarity)
}
