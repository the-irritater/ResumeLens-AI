// Page memory only. Never capture the inputs, draft or skill names here.
function startDashboard(){
 const pane=$('dashboard'),notice=$('historyNote'),save=$('saveScore')
 let rows=[],timer,last=Date.now()
 const limit=15*60*1000
 const percent=row=>Math.round(row.matched*100/row.total)
 function render(){
  const list=$('savedRows')
  list.replaceChildren()
  $('clearScores').hidden=!rows.length
  $('stats').textContent=rows.length?
   'Latest '+percent(rows[0])+'%  ·  Best '+Math.max(...rows.map(percent))+'%  ·  Saved '+rows.length:
   'No scores saved yet'
  if(!rows.length)part(list,'p','Compare your skills, then choose “Save score in tab” to keep a result here.')
  for(const row of rows){
   const item=part(list,'div','','historyRow')
   part(item,'strong',percent(row)+'%')
   part(item,'span',row.matched+' / '+row.total)
   part(item,'small',new Date(row.time).toLocaleTimeString())
   const remove=part(item,'button','Delete','link')
   remove.onclick=()=>{
    rows=rows.filter(x=>x!==row)
    render()
    notice.textContent='Score removed.'
   }
  }
 }
 function clearScores(){rows=[];notice.textContent='';render()}
 function wipe(){
  pane.close()
  $('reset').click()
  $('file').value=''
  for(const id of ['tip','score','total'])$(id).textContent=''
 }
 function expire(){
  clearTimeout(timer)
  wipe()
  $('status').textContent='Review and history cleared after 15 minutes of inactivity.'
  last=Date.now()
 }
 function activity(){
  if(Date.now()-last>=limit)expire()
  last=Date.now()
  clearTimeout(timer)
  timer=setTimeout(expire,limit)
 }
 for(const event of ['pointerdown','keydown','input','wheel','touchmove'])window.addEventListener(event,activity,{capture:true,passive:true})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-last>=limit)expire()})
 window.addEventListener('pagehide',()=>{clearTimeout(timer);wipe()})
 window.addEventListener('pageshow',event=>{if(event.persisted)wipe();activity()})
 $('openHistory').onclick=()=>{notice.textContent='';pane.showModal()}
 $('closeHistory').onclick=()=>pane.close()
 $('reset').addEventListener('click',()=>{
  clearScores()
  for(const id of ['tip','score','total'])$(id).textContent=''
 })
 $('clearScores').onclick=()=>{clearScores();notice.textContent='History cleared. Your current review is unchanged.'}
 save.onclick=()=>{
  if(!currentScore||report.hidden)return
  rows=rememberScore(rows,currentScore,Date.now())
  render()
  notice.textContent='Score saved in this tab only.'
  pane.showModal()
 }
 render()
 activity()
}
startDashboard()
