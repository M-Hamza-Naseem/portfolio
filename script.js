const $ = selector => document.querySelector(selector)
const root = document.documentElement
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const menu = $('#menu'), dots = $('#dots')
if ($("#coursework")) {
  menu.querySelector('[href="#about"]').insertAdjacentHTML("beforebegin", '<a href="#coursework">Coursework <small>03</small></a>')
  for (const [id, number] of [["about", "04"], ["contact", "05"]]) {
    menu.querySelector('[href="#' + id + '"] small').textContent = number
    const label = $("#" + id + " .label").lastChild
    label.textContent = label.textContent.replace(/\d+/, number)
  }
}
const links = [...menu.querySelectorAll('a')]
function focusRow(index) {
  $('.lens').style.transform = 'translateY(' + index*54 + 'px)'
  links.forEach((link,i)=>link.classList.toggle('active', i===index))
}
function toggle(open) {
  menu.inert = !open
  dots.setAttribute('aria-expanded',open)
  if(open) focusRow(links.findLastIndex(link=>$(link.hash).getBoundingClientRect().top < innerHeight/2))
}
dots.onclick = ()=>toggle(menu.inert)
links.forEach((link,i)=>{
  link.onpointerenter = link.onfocus = ()=>focusRow(i)
  link.onclick = ()=>toggle(false)
})
for(const event of ['pointerdown','focusin']) document.addEventListener(event,e=>{
  if(!menu.contains(e.target) && !dots.contains(e.target)) toggle(false)
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && !menu.inert){toggle(false); dots.focus()}
})
const observer = new IntersectionObserver(entries=>{
  for(const entry of entries) entry.target.classList.toggle('hidden',!entry.isIntersecting)
},{rootMargin:'-4% 0px'})
if(!reduced) document.querySelectorAll('.reveal').forEach(el=>{
  el.classList.add('hidden')
  observer.observe(el)
})

// Draw cross sections perpendicular to the trefoil's tangent, back to front.
const canvas = $('canvas'), ctx = canvas.getContext('2d')
const {sin,cos,hypot,PI} = Math
const path = t=>[sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-sin(3*t)]
const rings = Array.from({length:330},(_,i)=>{
  const t = i*2*PI/330, center = path(t)
  const [x,y,z] = path(t+.0001).map((n,j)=>n-center[j])
  const d = hypot(x,y), length = hypot(d,z)
  return {center,u:[y/d,-x/d,0],v:[x*z/d/length,y*z/d/length,-d/length]}
})
let angle=.38, paused=reduced, last=0
function draw(){
  const size = canvas.width
  ctx.setTransform(size/7.9,0,0,size/7.9,size/2,size/2)
  ctx.clearRect(-5,-5,10,10)
  const style = getComputedStyle(root)
  ctx.strokeStyle=style.getPropertyValue('--ink')
  ctx.fillStyle=style.getPropertyValue('--paper')
  ctx.lineWidth=.011
  const rotate=([x,y,z])=>{
    const a=x*cos(angle)-y*sin(angle), b=x*sin(angle)+y*cos(angle)
    return [a,b*cos(.47)-z*sin(.47),b*sin(.47)+z*cos(.47)]
  }
  const projected=rings.map(({center,u,v})=>({p:rotate(center),u:rotate(u),v:rotate(v)}))
  projected.sort((a,b)=>a.p[2]-b.p[2])
  for(const {p,u,v} of projected){
    ctx.beginPath()
    for(let j=0;j<64;j++){
      const a=.72*cos(j*PI/32), b=.72*sin(j*PI/32)
      ctx.lineTo(p[0]+a*u[0]+b*v[0],p[1]+a*u[1]+b*v[1])
    }
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }
}
new ResizeObserver(()=>{
  canvas.width=canvas.height=Math.round(canvas.clientWidth*Math.min(2,devicePixelRatio))
  draw()
}).observe(canvas)
function frame(time){
  if(paused) return
  if(time-last>40){
    angle+=Math.min(time-last,60)*.000075
    last=time
    if(canvas.getBoundingClientRect().bottom>0) draw()
  }
  requestAnimationFrame(frame)
}
function playback(){
  $('#pause').textContent=paused?'▶':'Ⅱ'
  $('#pause').setAttribute('aria-label',paused?'Play rotation':'Pause rotation')
  if(!paused) requestAnimationFrame(frame)
}
$('#pause').onclick=()=>{paused=!paused; playback()}
playback()

const swatches=document.querySelectorAll('button[data-mode]')
function theme(mode){
  root.dataset.mode=mode
  swatches.forEach(el=>el.setAttribute('aria-pressed',el.dataset.mode===mode))
  try{localStorage.setItem('appearance',mode)}catch{}
  draw()
}
let initial='light'
try{initial=localStorage.getItem('appearance')||initial}catch{}
theme(initial)
swatches.forEach(el=>el.onclick=()=>{
  const mode=el.dataset.mode
  if(mode===root.dataset.mode) return
  if(reduced || !document.startViewTransition) return theme(mode)
  const rect=el.getBoundingClientRect(), x=rect.left+rect.width/2, y=rect.top+rect.height/2
  const radius=hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))
  const transition=document.startViewTransition(()=>theme(mode))
  transition.ready.then(()=>{
    root.animate({clipPath:[0,radius].map(r=>'circle('+r+'px at '+x+'px '+y+'px)')},
      {duration:650,easing:'ease-in-out',pseudoElement:'::view-transition-new(root)'})
  }).catch(()=>{})
})

// Keep the featured project available even when GitHub is offline.
async function loadRepositories(){
  const profile = $('.github').pathname
  const response = await fetch('https://api.github.com/users'+profile+'/repos?sort=updated&per_page=12')
  if(!response.ok) return
  const repos = await response.json()
  const list = $('#repositories')
  for(const repo of repos.filter(item=>!item.fork && item.language !== 'Assembly' && !/assembly|nasm/i.test(item.name)).slice(0,3)){
    const link = document.createElement('a')
    link.href = 'https://github.com'+profile+'/'+encodeURIComponent(repo.name)
    link.textContent = repo.name+' ↗'
    list.append(link)
    list.hidden = false
  }
}
loadRepositories().catch(()=>{})

// Add one deployment per entry. Use full HTTPS URLs. Source links are optional.
const deployments = [
  { title: '', description: '', live: '', source: '' },
  { title: '', description: '', live: '', source: '' },
  { title: '', description: '', live: '', source: '' }
]
deployments.forEach((project,index)=>{
  const card = document.createElement('article')
  const number = document.createElement('small')
  number.textContent = 'Project / 0'+(index+1)
  const title = document.createElement('h3')
  title.textContent = project.title || 'Coming soon'
  card.append(number,title)
  if(project.description){
    const summary = document.createElement('p')
    summary.textContent = project.description
    card.append(summary)
  }
  const actions = document.createElement('div')
  actions.className = 'actions'
  for(const [label,url] of [['Live demo',project.live],['Source code',project.source]]){
    if(!url.startsWith('https://')) continue
    const link = document.createElement('a')
    link.href = url
    link.textContent = label+' ↗'
    actions.append(link)
  }
  card.append(actions)
  $('.projects').append(card)
})
