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
