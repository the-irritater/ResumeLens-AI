export function scorePayload(matched,total){
 if(!Number.isInteger(matched)||!Number.isInteger(total)||total<1||total>500||matched<0||matched>total)throw Error('Invalid score')
 return {matched,total}
}
export function accountStorage(tab){
 const ram=new Map()
 return {
  getItem:key=>key.endsWith('-code-verifier')?tab.getItem(key):ram.get(key)??null,
  setItem(key,value){if(key.endsWith('-code-verifier'))tab.setItem(key,value);else ram.set(key,value)},
  removeItem(key){ram.delete(key);if(key.endsWith('-code-verifier'))tab.removeItem(key)},
  clear(){ram.clear()}
 }
}
export function rememberScore(rows,counts,now){
 return [{...scorePayload(counts.matched,counts.total),time:now},...rows.slice(0,49)]
}
