import {readFileSync} from 'node:fs'
import {compare} from '../web/matcher.mjs'
const rows=JSON.parse(readFileSync(new URL('./examples.json',import.meta.url)))
let correct=0,unsupported=0
for(const {keyword,text,expected} of rows){
const {score}=compare(text,keyword)
if(score===null){unsupported++;console.log('outside dictionary',keyword);continue}
if(Number(score===100)===Number(expected))correct++
else console.log('review',keyword,text)
}
console.log({correct,unsupported,total:rows.length})
