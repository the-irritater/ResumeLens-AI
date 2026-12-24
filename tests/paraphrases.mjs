import {relatedEvidence} from '../web/evidence.mjs'
const cases=[
 ['Data cleaning','Fixed missing values across four monthly exports.'],
 ['Data validation','Flagged discrepancies after comparing totals with the ledger.'],
 ['Data visualization','Designed charts to explain trends in monthly sales.'],
 ['Customer segmentation','Grouped customers according to order frequency.'],
 ['Forecasting','Predicted next quarter sales using historical orders.'],
 ['A/B testing','Assigned visitors randomly to two treatment groups.'],
 ['Churn prediction','Identified subscribers likely to cancel their plans.'],
 ['ETL','Moved raw events into a reporting database each night.'],
 ['Feature engineering','Created rolling averages as predictors of demand.'],
 ['E-commerce metrics','Calculated average order value across online stores.'],
 ['Hypothesis testing','Examined differences in group means with ANOVA.'],
 ['NLP','Measured sentiment across product reviews.'],
 [null,'Scheduled weekly meetings and prepared slides.'],
 [null,'Planning to estimate customer attrition risk.'],
 [null,'I attended a talk about word embeddings.'],
 [null,'No experience with pipelines to transform files.'],
 [null,'Created sales invoices for regional managers.'],
 [null,'Responsible for assigning groups to training rooms.'],
 [null,'I did not calculate conversion rates or order value.'],
 [null,'Organized an annual data science competition.'],
 [null,'Reviewed the monthly sales figures with my manager.'],
 [null,'Uploaded files into the shared folder.'],
 [null,'Recruited staff for a customer support team.'],
 [null,'Completed a course on text embeddings.']
]
let tp=0,fp=0,fn=0,tn=0
const skills=cases.slice(0,12).map(([name])=>({name}))
for(const [expected,line] of cases){
 const output=relatedEvidence(line,skills)[0]?.name??null
 if(output===expected){if(output)tp++;else tn++}
 else {if(output)fp++;if(expected)fn++;console.log({expected,line,output})}
}
console.log({tp,fp,fn,tn})
