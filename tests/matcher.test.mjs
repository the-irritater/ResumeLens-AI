import test from 'node:test'
import assert from 'node:assert/strict'
import {compare} from '../web/matcher.mjs'
for(const [skill,text,n] of [
 ['Excel','Excellent results',0],['Java','JavaScript',0],['SQL','NoSQL',0],['R','R&D',0],
 ['Python','No experience with Python',0],['Power BI','Used PowerBI',100],
 ['RTO','Go to college',0],['data validation','Data visualization',0],
 ['C++','Developed C++',100],['C#','C++',0],['SQL and Excel','Excel',50],
 ['scikit-learn','sklearn',100],['SQL','SQL, SQL',100],['SAS','I want to study SAS',0],
 ['Python','Planning to learn Python',0],['React','ReactJS',100],['Excel','No Excel. Used Excel later.',100],
 ['SQL SQL','SQL',100],['Power BI','power-bi',100],['None specified','SQL',null]
]) test(skill+' / '+text,()=>assert.equal(compare(text,skill).score,n))
