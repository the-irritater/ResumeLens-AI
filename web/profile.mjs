// Display fields only. Account access is checked separately by Supabase.
export function profileDetails(account){
 const label=value=>typeof value==='string'?value.trim().replace(/\s+/gu,' '):''
 const metadata=account.user_metadata
 const email=label(account.email)
 const name=label(metadata?.full_name)||label(metadata?.name)||email.split('@')[0]||'Google account'
 const parts=name.split(' ')
 const words=parts.length>1?[parts[0],parts.at(-1)]:parts
 const segments=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null
 const initials=words.map(word=>{
  const first=segments?segments.segment(word).containing(0).segment:Array.from(word)[0]
  return first.toUpperCase()
 }).join('')
 return {name,email,initials}
}

// A disclosure with native buttons keeps Tab and Shift+Tab working on every screen.
export function setupProfileMenu(ui){
 const box=ui('accountBox'),toggle=ui('profileToggle'),menu=ui('accountMenu')
 const dialog=ui('profileDialog')
 function close(restore=false){
  if(menu.hidden)return
  menu.hidden=true
  toggle.setAttribute('aria-expanded','false')
  if(restore)toggle.focus({preventScroll:true})
 }
 function open(){
  menu.hidden=false
  toggle.setAttribute('aria-expanded','true')
 }
 toggle.onclick=()=>menu.hidden?open():close(true)
 box.addEventListener('keydown',event=>{
  const key=event.key
  if(key==='Escape'&&!menu.hidden){event.preventDefault();close(true);return}
  if(!['ArrowDown','ArrowUp','Home','End'].includes(key))return
  if(menu.hidden&&(key==='Home'||key==='End'))return
  event.preventDefault()
  open()
  const buttons=Array.from(menu.querySelectorAll('button:not([hidden]):not(:disabled)'))
  const index=buttons.indexOf(document.activeElement)
  const last=buttons.length-1
  if(key==='Home')buttons[0].focus()
  else if(key==='End')buttons[last].focus()
  else if(key==='ArrowDown')buttons[index===last?0:index+1].focus()
  else buttons[index<=0?last:index-1].focus()
 })
 function outside(event){if(!box.contains(event.target))close()}
 document.addEventListener('pointerdown',outside)
 document.addEventListener('focusin',outside)
 window.addEventListener('blur',()=>close())
 ui('viewProfile').onclick=()=>{
  if(ui('viewProfile').hidden)return
  close(true)
  dialog.showModal()
 }
 ui('closeProfile').onclick=()=>dialog.close()
 function setAccount(account){
  const details=account?profileDetails(account):null
  ui('guestAvatar').hidden=!!account
  ui('accountInitials').hidden=!account
  ui('accountInitials').textContent=ui('profileInitials').textContent=details?.initials??''
  ui('menuName').textContent=details?.name??'Guest session'
  ui('menuHint').textContent=account?'Signed in with Google':'Scores stay in this tab.'
  ui('profileName').textContent=details?.name??''
  ui('profileEmail').textContent=details?.email??''
  ui('viewProfile').hidden=ui('homeLogout').hidden=!account
  ui('menuHistoryLabel').textContent=account?'My Dashboard':'Dashboard'
  if(!account){close();dialog.close()}
 }
 return {close,setAccount}
}
