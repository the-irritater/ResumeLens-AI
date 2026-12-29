export function accountStorage(tab){
 const ram=new Map()
 return {
  getItem:key=>key.endsWith('-code-verifier')?tab.getItem(key):ram.get(key)??null,
  setItem(key,value){if(key.endsWith('-code-verifier'))tab.setItem(key,value);else ram.set(key,value)},
  removeItem(key){ram.delete(key);if(key.endsWith('-code-verifier'))tab.removeItem(key)},
  clear(){ram.clear()}
 }
}
