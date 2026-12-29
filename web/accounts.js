async function startDashboard(config){
 const ui=id=>document.getElementById(id)
 const pane=ui('dashboard'),notice=ui('historyNote'),saveButton=ui('saveScore')
 let scores=[],user=null,client=null,active=true,pending=false,timer,loaded=false
 const fields='id,matched,total,saved_at'
 const authEnabled=config&&location.origin===config.origin
 const hero=document.querySelector('.hero')
 const homeLogin=document.createElement('button')
 homeLogin.type='button';homeLogin.textContent='Sign in with Google';homeLogin.className='link';homeLogin.hidden=true
 const homeLogout=document.createElement('button')
 homeLogout.type='button';homeLogout.textContent='Sign out';homeLogout.className='link';homeLogout.hidden=true
 const guest=document.createElement('a')
 guest.href='#checker';guest.textContent='Continue as Guest';guest.hidden=true
 const homeActions=document.createElement('p')
 homeActions.append(homeLogin,document.createTextNode(' '),homeLogout,document.createTextNode(' '),guest)
 hero.append(homeActions)
 let loginReady=false
 homeLogin.onclick=()=>{show();ui('login').click()}
 homeLogout.onclick=()=>ui('logout').click()
 const localNote='Guest scores stay in this tab until reload, Clear all or 15 minutes of inactivity.'
 const pct=s=>Math.round(s.matched*100/s.total)
 function render(){
  ui('clearScores').hidden=!!user||!scores.length
  ui('refreshHistory').hidden=!user
  ui('profile').textContent=user?'Signed in with Google':'Guest session'
  ui('login').hidden=!authEnabled||!!user
  ui('logout').hidden=!user
  homeLogin.hidden=!loginReady||!authEnabled||!!user
  homeLogout.hidden=!user
  guest.hidden=!!user
  ui('openHistory').textContent=user?'My Dashboard':'Dashboard'
  ui('privacyNote').textContent=user?'Save score sends only two counts to your account. The database adds your account ID, a record ID and the time. Refresh signs you out. Saved scores remain until deleted.':localNote+(authEnabled?' Sign in before entering a resume. Google and Supabase process account details.':' Google sign-in is not enabled on this build.')
  saveButton.textContent=user?'Save score to account':'Save score in tab'
  const box=ui('savedRows')
  box.replaceChildren()
  ui('stats').textContent=scores.length?'Latest '+pct(scores[0])+'%   ·   Best of last '+scores.length+': '+Math.max(...scores.map(pct))+'%':'No scores to show'
  if(!scores.length)part(box,'p','Compare a resume and choose Save score to start your history.')
  for(const row of scores){
   const item=part(box,'div','','historyRow')
   part(item,'strong',pct(row)+'%')
   part(item,'span',row.matched+' / '+row.total)
   part(item,'small',new Date(row.saved_at).toLocaleString())
   const remove=part(item,'button','Delete','link')
   remove.onclick=()=>removeOne(row)
  }
 }
 function show(){if(!pane.open)pane.showModal()}
 function flush(){
  active=false;user=null;scores=[];clearTimeout(timer)
  ui('reset').click();ui('tip').textContent=ui('total').textContent=ui('score').textContent=''
  ui('months').oninput=null
  notice.textContent=''
  pane.close();render()
 }
 let last=Date.now()
 function expire(){
  if(!active)return
  flush()
  location.replace('/')
 }
 function clock(){
  if(!active)return
  if(Date.now()-last>=900000)return expire()
  last=Date.now()
  clearTimeout(timer)
  timer=setTimeout(expire,900000)
 }
 for(const event of ['keydown','pointerdown','input','scroll'])window.addEventListener(event,clock,{passive:true})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-last>=900000)expire()})
 ui('clearScores').onclick=()=>{if(!user){scores=[];render();notice.textContent='Guest history cleared.'}}
 window.addEventListener('pagehide',flush)
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 clock()
 ui('openHistory').onclick=show
 ui('closeHistory').onclick=()=>pane.close()
 ui('reset').addEventListener('click',()=>{if(!user){scores=[];notice.textContent='';render()}})
 async function action(work){
  if(pending||!active)return
  pending=true;saveButton.disabled=true
  notice.textContent='Working…'
  try{await work()}catch{
   if(active)notice.textContent='Could not confirm the change. Check your connection and refresh history before retrying.'
  }finally{pending=false;saveButton.disabled=false}
 }
 async function load(){
  const {data,error}=await client.from('resume_scores').select(fields).order('saved_at',{ascending:false}).limit(50)
  if(error)throw error
  if(!active)return
  scores=data;render();notice.textContent='Showing up to 50 recent scores.'
 }
 ui('refreshHistory').onclick=()=>action(load)
 saveButton.onclick=()=>{
  if(!loaded||!currentScore||report.hidden||!active)return
  const row=scorePayload(currentScore.matched,currentScore.total)
  if(user&&!confirm('Save only the matched and total skill counts to this account?'))return
  show()
  action(async()=>{
   if(user){
    const {error}=await client.from('resume_scores').insert(row)
    if(error)throw error
    await load()
   }else{
    scores=[{...row,saved_at:new Date().toISOString()},...scores].slice(0,50)
    render()
   }
   if(active)notice.textContent=user?'Score saved to your account.':'Saved in this tab only.'
  })
 }
 function removeOne(row){
  if(user&&!confirm('Delete this score from history?'))return
  action(async()=>{
   if(user){
    const {error,data}=await client.from('resume_scores').delete().eq('id',row.id).select('id')
    if(error||data.length!==1)throw Error('Unconfirmed')
    await load()
   }else{scores=scores.filter(x=>x!==row);render()}
   if(active)notice.textContent='Score deleted.'
  })
 }
 render()
 if(!authEnabled){loaded=true;return}
 const params=new URLSearchParams(location.search)
 const callback=params.has('code')||params.has('error')
 if(callback||location.hash.includes('access_token='))history.replaceState(null,'','/')
 try{
  const tab=sessionStorage
  const flowKey='rl-sign-in'
  const pendingKey=tab.getItem(flowKey)
  if(pendingKey&&!/^rl-[a-f0-9-]{36}$/.test(pendingKey))throw Error()
  function cleanFlow(id){
   if(!id)return
   if(tab.getItem(flowKey)===id)tab.removeItem(flowKey)
   for(const name of Object.keys(tab)){
    if(name.startsWith(id+'-')&&name.endsWith('-code-verifier'))tab.removeItem(name)
   }
  }
  if(pendingKey&&!callback)cleanFlow(pendingKey)
  const key=callback&&pendingKey?pendingKey:'rl-'+crypto.randomUUID()
  const memory=accountStorage(tab)
  client=window.supabase.createClient(config.url,config.key,{auth:{
    flowType:'pkce',detectSessionInUrl:false,storage:memory,storageKey:key,
    persistSession:true,autoRefreshToken:false
  }})
  ui('login').onclick=()=>action(async()=>{
   if((cv.value||jd.value||scores.length)&&!confirm('Signing in clears this tab’s inputs and guest scores. Continue?')){notice.textContent='';return}
   tab.setItem(flowKey,key)
   const {data,error}=await client.auth.signInWithOAuth({provider:'google',options:{
    redirectTo:config.origin+'/',skipBrowserRedirect:true,queryParams:{prompt:'select_account'}
   }})
   if(error||new URL(data.url).origin!==config.url){cleanFlow(key);throw Error('Login unavailable')}
   if(active){flush();location.assign(data.url)}
  })
  ui('logout').onclick=async()=>{
   if(!confirm('Sign out and clear the current review?'))return
   flush()
   try{await Promise.race([client.auth.signOut({scope:'local'}),new Promise(resolve=>setTimeout(resolve,3000))])}
   finally{memory.clear();location.replace('/')}
  }
  if(callback){
   tab.removeItem(flowKey)
   if(!pendingKey||!params.get('code')||params.has('error')){cleanFlow(key);throw Error('Missing sign-in request')}
   const result=await client.auth.exchangeCodeForSession(params.get('code')).finally(()=>cleanFlow(key))
   if(result.error)throw result.error
   const {data,error}=await client.auth.getUser()
   if(error||data.user?.app_metadata?.provider!=='google')throw Error('Unable to confirm user')
   if(!active)return
   ui('reset').click()
   user=data.user.id;scores=[];ui('refreshHistory').hidden=false;render();show()
   await action(load)
  }
  loginReady=true;loaded=true;render()
 }catch{
  notice.textContent='Sign-in unavailable. No account history is shown. Reload to try again.'
  loginReady=false;homeLogin.hidden=true;ui('login').hidden=true;loaded=true;show()
 }
}
