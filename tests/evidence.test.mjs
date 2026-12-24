import test from 'node:test'
import assert from 'node:assert/strict'
import {compare} from '../web/matcher.mjs'
import {relatedEvidence} from '../web/evidence.mjs'
const line='Removed duplicate records and fixed missing values'
for(const [text,jd,count] of [
 [line,'Data cleaning',1], [line,'SQL',0], ['Data cleaning. '+line,'Data cleaning',0],
 ['No experience. Never '+line,'Data cleaning',0],
 ['Planning to learn how to remove duplicate records','Data cleaning',0],
 [line+'. '+line,'Data cleaning',1],
 ['Built tables in SQL','Tableau',0],
 ['Calculated average order value and conversion rates','E-commerce metrics',1]
])test(text+' / '+jd,()=>{
 const {no,score}=compare(text,jd)
 const result=relatedEvidence(text,no)
 assert.equal(result.length,count)
 if(count){assert.equal(score,0);assert.ok(text.includes(result[0].line))}
})
