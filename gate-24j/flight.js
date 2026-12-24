const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const welcome=document.querySelector('#welcome'),card=document.querySelector('article')
const unwrap=document.querySelector('#unwrap')
let w,h,back,burst=0,frame
const random=Math.random
const snow=Array.from({length:105},()=>[random(),random(),random()])
function resize(){
 w=innerWidth;h=innerHeight
 const d=Math.min(devicePixelRatio,2)
 canvas.width=w*d;canvas.height=h*d
 ctx.scale(d,d)
 function pine(x,y,a,l,depth){
  ctx.save();ctx.translate(x,y);ctx.rotate(a)
  ctx.strokeStyle='#594635';ctx.lineWidth=depth+1
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(l,0);ctx.stroke()
  for(let i=0;i<l;i+=2){
   for(const side of [-1,1]){
    if(depth && i%18===0) pine(i,0,side*(.4+random()*.5),.46*(l-i)+9,depth-1)
    ctx.strokeStyle=['#06251e','#134838','#24604a','#0d382d','#37725c'][Math.floor(random()*5)]
    ctx.lineWidth=.6+random()
    ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i+10+random()*15,side*(4+random()*10));ctx.stroke()
   }
  }
  ctx.restore()
 }
 for(let i of [0,1]) for(let j of [0,1]){
  ctx.save();ctx.translate(w*i,h*j);ctx.scale(i?-1:1,j?-1:1)
  let size=Math.min(w*.33,h*.16,245)
  pine(-25,-15,.18,size,2);pine(-20,-10,1.45,size*1.3,2)
  for(let k=0;k<8;k++){
   let x=random()*size,y=random()*size
   if(k%2)x*=.24;else y*=.24
   let r=9+random()*18,light=ctx.createRadialGradient(x,y,0,x,y,r)
   light.addColorStop(0,'#fffada');light.addColorStop(.09,'#ffdb85');light.addColorStop(.2,'#ffac3755');light.addColorStop(1,'#ffad3300')
   ctx.fillStyle=light;ctx.fillRect(x-r,y-r,2*r,2*r)
  }
  ctx.restore()
 }
 back=document.createElement('canvas');back.width=canvas.width;back.height=canvas.height
 back.getContext('2d').drawImage(canvas,0,0)
 cancelAnimationFrame(frame);animate(performance.now())
}
function animate(t){
 ctx.clearRect(0,0,w,h);ctx.drawImage(back,0,0,w,h)
 for(let [x,y,z] of snow){
  ctx.fillStyle='rgba(255,251,219,'+(.12+.6*z)+')'
  ctx.beginPath();ctx.arc(w*x+12*Math.sin(t/2400+y*50),(h*y+t*(.008+.024*z))%h,.5+z*1.6,0,7);ctx.fill()
 }
 let age=(t-burst)/1000
 if(burst && age>=0 && age<1.2) for(let [x,y,z] of snow){
  ctx.fillStyle='rgba(255,218,122,'+(1-age/1.2)+')'
  ctx.fillRect(w/2+age*(x-.5)*600,h*.56-age*y*610+320*age*age,2+z*4,4)
 }
 if(!reduced.matches)frame=requestAnimationFrame(animate)
}
resize();addEventListener('resize',resize);reduced.addEventListener('change',resize)
unwrap.onclick=()=>{
 unwrap.disabled=true;welcome.classList.add('open');burst=performance.now()+360
 setTimeout(()=>{
  welcome.hidden=true;card.hidden=false;window.scrollTo(0,0)
  startFilm()
 },reduced.matches?0:1080)
}
document.querySelector('#again').onclick=()=>{
 card.hidden=true;welcome.hidden=false;welcome.classList.remove('open')
 unwrap.disabled=false;unwrap.focus({preventScroll:true});window.scrollTo(0,0)
}

// Motion is processed only on this device. Require repeated changes in direction.
const enable=document.querySelector('#enable'),hint=document.querySelector('#hint')
let allowed=!!window.DeviceMotionEvent && !DeviceMotionEvent.requestPermission
let previous,peak,timer
function stopMotion(){
 clearTimeout(timer)
 removeEventListener('devicemotion',motion)
 previous=peak=null
}
function motion(e){
 const a=e.accelerationIncludingGravity?.x!=null?e.accelerationIncludingGravity:e.acceleration
 if(!a || ![a.x,a.y,a.z].every(Number.isFinite))return
 clearTimeout(timer)
 if(!hint.textContent)hint.textContent='Or shake your phone to unwrap'
 const now=performance.now(),v=[a.x,a.y,a.z]
 if(previous && now-previous.time<250){
  const delta=v.map((n,i)=>n-previous.v[i])
  if(Math.hypot(...delta)>7){
   if(peak && now-peak.time<600 && now-peak.time>55 &&
      delta.reduce((sum,n,i)=>sum+n*peak.delta[i],0)<-28){
    unwrap.click()
    return
   }
   if(!peak || now-peak.time>55)peak={delta,time:now}
  }
 }
 previous={v,time:now}
}
function listen(){
 stopMotion()
 if(!allowed || document.hidden || unwrap.disabled)return
 hint.textContent=''
 addEventListener('devicemotion',motion)
 timer=setTimeout(()=>{stopMotion();hint.textContent=''},4000)
}
if(navigator.maxTouchPoints && window.DeviceMotionEvent){
 enable.hidden=allowed
 enable.onclick=async()=>{
  try{allowed=await DeviceMotionEvent.requestPermission()==='granted'}catch{allowed=false}
  enable.hidden=true
  if(allowed)listen()
  else hint.textContent='Motion unavailable. Tap the present instead.'
 }
 document.addEventListener('visibilitychange',listen)
 document.querySelector('#again').addEventListener('click',listen)
 unwrap.addEventListener('click',stopMotion)
 listen()
}
const movie=card.querySelector('video')
const ticket=document.querySelector('#ticket'),controls=document.querySelector('#controls')
const play=document.querySelector('#play')
const sound=document.querySelector('#sound')
function updateSound(){
 sound.textContent=movie.muted?'Unmute':'Mute'
}
sound.onclick=()=>{
 movie.muted=!movie.muted
 updateSound()
}
movie.onvolumechange=updateSound
function playFilm(){
 movie.play().catch(error=>{
  if(movie.hidden || error.name==='AbortError')return
  if(error.name==='NotAllowedError'){
   controls.classList.add('waiting')
   play.textContent=movie.muted?'Play film':'Play with sound'
  }else reveal()
 })
}
function reveal(){
 movie.pause();movie.hidden=true;controls.hidden=true;ticket.hidden=false
 card.classList.remove('screen')
 card.querySelector('h2').focus({preventScroll:true})
}
function startFilm(replay=false){
 card.classList.add('screen')
 movie.hidden=false;controls.hidden=false;ticket.hidden=true
 if(movie.error){reveal();return}
 movie.currentTime=0
 if(reduced.matches && !replay){
  reveal();return
 }
 playFilm()
 play.focus({preventScroll:true})
}
movie.onplaying=()=>{controls.classList.remove('waiting');play.textContent='Pause'}
movie.onpause=()=>play.textContent='Play film'
movie.onended=reveal
movie.onerror=()=>{if(!card.hidden)reveal();document.querySelector('#replay').hidden=true}
play.onclick=()=>movie.paused?playFilm():movie.pause()
document.querySelector('#skip').onclick=reveal
document.querySelector('#replay').onclick=()=>startFilm(true)
movie.lastElementChild.onerror=()=>{if(!movie.currentSrc)movie.onerror()}
