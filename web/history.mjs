export function scorePayload(matched,total){
 if(!Number.isInteger(matched)||!Number.isInteger(total)||total<1||total>500||matched<0||matched>total)throw Error('Invalid score')
 return {matched,total}
}
export function rememberScore(rows,counts,now){
 return [{...scorePayload(counts.matched,counts.total),time:now},...rows.slice(0,49)]
}
