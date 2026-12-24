import test from 'node:test'
import assert from 'node:assert/strict'
import {review,draftResume} from '../web/review.mjs'
import {compare} from '../web/matcher.mjs'
import {relatedEvidence} from '../web/evidence.mjs'
for(const [cv,jd,m,state] of [
 ['Intern','0–2 years of experience',null,'Zero minimum'],
 ['Intern','3+ years of experience',5,'Below minimum'],
 ['3 years of experience','2 years of relevant experience',null,'Minimum covered'],
 ['Intern','6 months of experience',6,'Minimum covered'],
 ['Intern','1.5 years experience',17,'Below minimum'],
 ['Intern','Freshers welcome',null,'Freshers welcome'],
 ['2023-2026','2 years experience',null,'Check manually'],
 ['Intern','3 years preferred',0,'Check manually'],
 ['Intern','Salary 12 lakh',4,'Check manually'],
 ['Intern','0-2 years of experience',48,'Check upper limit']
])test(jd,()=>assert.equal(review(cv,jd,[],[],m).experience.state,state))
for(const [cv,jd,state] of [
 ['M.Sc. Statistics','Bachelor’s degree in Statistics','Level supported'],
 ['B.Sc Statistics','Master’s degree in Statistics','Check manually'],
 ['Pursuing MSc Statistics','MSc in Statistics','Check manually'],
 ['BTech in Engineering','Degree in Economics','Check manually'],
 ['MSc Statistics','Bachelor of Computer Science','Check manually'],
 ['B.Com','MBA preferred','Preference'],
 ['B.E.','B.Tech or B.E.','Level supported'],
 ['BSc in Statistics','BSc or MSc Statistics','Level supported'],
 ['No degree','Must be proficient in SQL','Check manually']
])test(cv+' vs '+jd,()=>assert.equal(review(cv,jd,[],[]).degree.state,state))
test('retain known facts and omit absent skill',()=>{
 const draft=draftResume('I built reports using Excel for 50 stores.','Excel and SQL',compare,relatedEvidence)
 assert.ok(draft.includes('Built reports using Excel for 50 stores.'))
 assert.ok(!draft.includes('SQL'))
})
test('groups cover every skill once',()=>{
 const {yes,no}=compare('DAX','DAX SQL Tableau regression Docker')
 assert.equal(review('DAX','',yes,no).groups.reduce((n,g)=>n+g.gap.length+g.hit.length,0),5)
})
test('Fresher to two years accepts zero through 24 months',()=>{
 const jd='Experience: Fresher to 2 Years'
 for(const months of [0,6,24]) assert.equal(review('',jd,[],[],months).experience.state,'Minimum covered')
 assert.equal(review('',jd,[],[],25).experience.state,'Check upper limit')
})
test('Separate MySQL and advanced Excel from SQL and spreadsheet basics',()=>{
 const r=compare('SQL, Microsoft Excel','SQL and MySQL. Advanced Excel')
 assert.deepEqual(r.no.map(x=>x.name).sort(),['Advanced Excel','MySQL'])
})
test('Combined skills and either BI tool',()=>{
 const r=compare('Tableau. Data cleaning. Data visualization','Power BI / Tableau. Data Cleaning and Visualization')
 assert.equal(r.yes.length,3)
 assert.equal(r.no.length,0)
})
test('Evidence preserves the sentence around a line break',()=>{
 const line='Used SQL and Python to analyze retail sales and statistical methods to evaluate e-commerce conversions.'
 assert.equal(compare('Built a model. Used\n'+line.slice(5)+' Other projects.','SQL').yes[0].example,line)
})
