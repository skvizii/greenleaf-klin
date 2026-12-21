'use strict'
const $=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)]
const shop=$('#shop'), view=$('#view'), chat=$('#chat'), content=$('.content'), grid=$('.grid')
const make=(tag,label,cls)=>{
 const n=document.createElement(tag)
 if(label)n.textContent=label
 if(cls)n.className=cls
 return n
}
const img=(file,alt)=>{const n=make('img');n.src='./m/'+file;n.alt=alt;return n}
const btn=(label,fn,cls='pill')=>{const b=make('button',label,cls);b.onclick=fn;return b}
const talk=()=>chat.showModal()
chat.append(...all('#channels a').map(a=>a.cloneNode(true)))
function show(title,...nodes){
 $('#title').textContent=title
 content.replaceChildren(...nodes)
 if(!view.open)view.showModal()
 view.scrollTop=0
 $('#view [data-close]').focus({preventScroll:true})
}
for(const d of all('dialog')){
 d.querySelector('[data-close]').onclick=()=>d.close()
 d.addEventListener('click',e=>{
 const r=d.getBoundingClientRect()
 if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close()
 })
}
view.onclose=()=>content.replaceChildren()
all('[data-chat]').forEach(x=>x.onclick=talk)
const menu=$('nav'),burger=$('.burger')
const adapt=()=>document.body.classList.toggle('large',parseFloat(getComputedStyle(document.documentElement).fontSize)>21)
adapt()
new ResizeObserver(adapt).observe(document.documentElement)
function toggle(on){menu.classList.toggle('open',on);burger.setAttribute('aria-expanded',String(on))}
burger.onclick=()=>toggle(!menu.classList.contains('open'))
document.addEventListener('click',e=>{if(!burger.contains(e.target))toggle(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.classList.contains('open')){toggle(false);burger.focus()}})
const scenes=all('.scene'),rail=$('.rail')
const motion=matchMedia('(prefers-reduced-motion: reduce)')
// The muted clip is separate from the full movie opened by the visitor.
const clip=$('.film video'), previewToggle=$('.preview-toggle')
let inView=false, pausedByUser=false, unavailable=false
function syncPreview(){
 const reduce=motion.matches || navigator.connection?.saveData
 previewToggle.hidden=unavailable || reduce || !clip.classList.contains('ready')
 if(unavailable)clip.classList.remove('ready')
 if(!inView || document.hidden || $('dialog[open]') || pausedByUser || reduce || unavailable){
  clip.pause()
  return
 }
 if(!clip.src)clip.src='./preview.mp4'
 clip.muted=true
 clip.play().catch(()=>{})
}
clip.onplaying=()=>{
 clip.classList.add('ready')
 previewToggle.hidden=false
}
clip.onerror=()=>{unavailable=true;syncPreview()}
previewToggle.onclick=()=>{
 pausedByUser=!pausedByUser
 previewToggle.classList.toggle('paused',pausedByUser)
 previewToggle.setAttribute('aria-label',pausedByUser?'Возобновить превью':'Приостановить превью')
 syncPreview()
}
new IntersectionObserver(([entry])=>{
 inView=entry.intersectionRatio>=0.25
 syncPreview()
},{threshold:0.25}).observe(clip)
const dialogObserver=new MutationObserver(syncPreview)
for(const dialog of all('dialog'))dialogObserver.observe(dialog,{attributeFilter:['open']})
motion.addEventListener('change',syncPreview)
document.addEventListener('visibilitychange',syncPreview)
const tip=$('.product-tip')
const hero=$('.hero')
function hideTip(){tip.hidden=true}
function preview(b){
 const item=products[Number(b.dataset.id)]
 tip.firstElementChild.textContent=item[2]
 tip.lastElementChild.textContent=Number(item[4]).toLocaleString('ru-RU')+' ₽'
 tip.hidden=false
 const box=hero.getBoundingClientRect(),r=b.getBoundingClientRect()
 const x=r.left-box.left+r.width/2-tip.offsetWidth/2
 const below=r.bottom-box.top+12,above=r.top-box.top-tip.offsetHeight-12
 const y=above>8?above:below
 tip.style.left=Math.max(10,Math.min(x,box.width-tip.offsetWidth-10))+'px'
 tip.style.top=Math.max(8,Math.min(y,box.height-tip.offsetHeight-8))+'px'
}
all('.bottle').forEach(b=>{
 const item=products[Number(b.dataset.id)]
 b.setAttribute('aria-label',item[2]+', '+item[4]+' ₽. Открыть карточку')
 b.onpointerenter=e=>{if(e.pointerType!=='touch')preview(b)}
 b.onpointerleave=b.onblur=b.onpointerdown=hideTip
 b.onfocus=()=>{if(b.matches(':focus-visible'))preview(b)}
})
window.addEventListener('resize',hideTip)
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideTip()})
document.addEventListener('click',hideTip)
let scene=0,transition
function settle(){
 transition?.progress(1).kill()
 transition=null
}
motion.addEventListener('change',settle)
function cycle(delta){
 settle()
 hideTip()
 const previous=scenes[scene]
 scene=(scene+delta+scenes.length)%scenes.length
 const current=scenes[scene]
 $('.pager span').textContent='0'+(scene+1)+' / 03'
 previous.inert=true
 function swap(){
  previous.hidden=true
  previous.style.removeProperty('opacity')
  current.hidden=false
  current.inert=false
 }
 if(motion.matches||!window.gsap){swap();return}
 const bottles=current.querySelectorAll('.bottle')
 transition=gsap.timeline()
   .to(previous,{opacity:0,duration:.14,ease:'sine.in'})
   .call(swap)
   .fromTo(bottles,{opacity:0,marginTop:-3},{opacity:1,marginTop:0,duration:.32,stagger:.042,ease:'power2.out',clearProps:'opacity,marginTop'})
}
for(const [i,d] of ['.prev','.next'].entries()){
 const delta=i?1:-1
 $('.pager '+d).onclick=()=>cycle(delta)
 $('#catalog '+d).onclick=()=>{
 const edge=rail.scrollWidth-rail.clientWidth
 const step=rail.children[1].offsetLeft-rail.children[0].offsetLeft
 rail.scrollTo({left:i&&rail.scrollLeft>=edge-6?0:!i&&rail.scrollLeft<6?edge:rail.scrollLeft+step*delta,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 }
}
const [category,group]=all('select'),input=$('input'),more=$('.more')
const norm=s=>s.toLowerCase().replaceAll('ё','е').trim()
let matches,offset
function append(){
 for(const p of matches.slice(offset,offset+16)){
 const b=btn('',()=>product(p),'')
 const pic=img(p[6],'');pic.loading='lazy'
 b.append(pic,make('span',p[2]),make('small',p[4]+' ₽ · '+p[3]))
 grid.append(b)
 }
 offset+=16;more.hidden=offset>=matches.length
}
function search(){
 const words=norm(input.value).split(/\s+/)
 matches=products.filter(p=>(category.value==='-1'||p[0]===+category.value)&&(!group.value||group.value===p[1])&&words.every(w=>norm([p[1],p[2],p[8],p[7].slice(0,55)].join(' ')).includes(w)))
 grid.replaceChildren();offset=0
 $('.results').textContent=matches.length?'Найдено товаров — '+matches.length:'Ничего не найдено. Измените запрос или выберите другую категорию.'
 append()
}
function regroup(){
 group.replaceChildren(new Option('Все разделы',''))
 for(const s of new Set(products.filter(p=>p[0]===+category.value).map(p=>p[1])))group.add(new Option(s,s))
 group.hidden=category.value==='-1'
 search()
}
category.onchange=regroup;group.onchange=input.oninput=search;more.onclick=()=>{const n=offset;append();grid.children[n]?.focus()}
all('[data-cat]').forEach(b=>b.onclick=()=>{
 category.value=b.dataset.cat;input.value='';regroup();shop.showModal();shop.scrollTop=0
 if(b.matches('.search'))input.focus()
})
const disclosure=(title,text,photos=[])=>{
 const d=make('details'),strip=make('div','','photos')
 d.append(make('summary',title))
 for(const f of photos)strip.append(img(f,title))
 if(photos.length)d.append(strip)
 d.append(make('p',text))
 return d
}
function productVideo(url){
 const wrap=make('div','','demo')
 const open=btn('Смотреть видео из каталога',()=>{
  const player=make('video')
  player.controls=true;player.controlsList='nodownload';player.playsInline=true
  const msg=make('small','Загрузка видео…')
  player.onplaying=()=>msg.remove()
  player.onerror=()=>{msg.textContent='Не удалось открыть ролик. Проверьте подключение или откройте исходный каталог.';player.remove()}
  player.src=url
  wrap.replaceChildren(player,msg)
  player.play().catch(()=>{if(player.error)player.onerror();else msg.textContent='Нажмите кнопку воспроизведения.'})
 },'textlink')
 wrap.append(open)
 return wrap
}
function product(p){
 const cost=make('div')
 cost.append(make('b','Розничная цена — '+p[4]+' ₽'),make('p','Для партнёра — '+p[5].replace(/^([\d ,]+?)(?= *\/|$)/,'$1 ₽')+' · '+p[3]))
 show(p[2],img(p[6],p[2]),make('p',[p[1],p[8]].filter(Boolean).join(' · ')),cost,...(p[9]?[productVideo(p[9])]:[]),btn('Уточнить у Виталия',talk),disclosure('Описание из каталога Greenleaf',p[7]))
}
all('[data-id]').forEach(b=>b.onclick=()=>product(products[+b.dataset.id]))
const names=['Фиолетовый','Кремовый','Здоровье']
const short=['Косметика на основе бифидодрожжей','Косметика «Морское цветение»','Стакан Kardli']
function kit(i){
 const [items,photos]=kits[i],strip=make('div','','photos')
 photos.forEach((f,j)=>strip.append(img(f,[short[i],i===2?'Зубная щётка':'Зубная паста','Прокладки','Салфетки','Гель для стирки','Средство для мытья посуды'][j])))
 show(names[i]+' · 275 PV',strip,make('p','Состав и описания из материалов Greenleaf. Производитель указывает свойства товаров в исходных описаниях.'),...items.map(([t,d,pics],j)=>disclosure([short[i],(i===1?'Дневные':'Ночные')+' гигиенические прокладки',t,t,t,t][j],t+'\n\n'+d,pics)),make('br'),btn('Сравнить наборы',compare,'pill light'),btn('Написать Виталию',talk))
}
function compare(){
 const cards=make('div','','sets')
 names.forEach((n,i)=>{
 const b=btn('',()=>kit(i),'')
 b.append(img('p'+(45+i)+'.png',''),make('b',n),make('span',short[i]),make('span',i===2?'Зубная щётка':'Зубная паста'),make('span',i===1?'Дневные прокладки':'Ночные прокладки'),make('span','Подробнее →'))
 cards.append(b)
 })
 show('Сравнение наборов',make('p','Во всех трёх наборах есть бамбуковые салфетки, гель для стирки и средство для мытья посуды. Объём каждого набора — 275 PV.'),cards)
}
all('[data-kit]').forEach(b=>b.onclick=()=>kit(+b.dataset.kit))
$('[data-compare]').onclick=compare
all('[data-video]').forEach(b=>b.onclick=()=>{
 const i=+b.dataset.video,v=make('video')
 v.controls=true;v.playsInline=true;v.src='./m/'+['p5.mp4','p8.mp4','p10.webm','p2.webm','p4.webm','p12.webm'][i]
 const link=make('a','Открыть файл видео ↗','textlink')
 link.href=v.src;link.target='_blank';link.rel='noopener'
 v.onerror=()=>link.textContent='Не удалось воспроизвести видео. Открыть файл ↗'
 show(all('.film + details button')[i].textContent,v,link)
 v.play().catch(()=>{})
})
const slideNames=['Пакет «Платина»','Система вознаграждений','О компании','Руководитель компании','Команда','Международные встречи','Производство','История Greenleaf','Сотрудничество','Структура компании','Направления','Косметика','Товары для семьи','Личный уход','Детская линейка','Здоровье и дом','Сертификаты','Документы','Фабрика','Мероприятия','Выступления','Фотогалерея','Партнёры','Встречи','Конференции','События','Завершение презентации']
$('[data-slides]').onclick=()=>openSlides(0)
all('[data-photo]').forEach(b=>b.onclick=()=>openSlides(Number(b.dataset.photo)))
function openSlides(first){
 let n=0
 const frame=make('div','','slide'),bar=make('div','','slidebar'),list=make('div','','thumbs'),count=make('span'),zoom=btn('Увеличить',toggleZoom,'textlink')
 const file=i=>'p'+(18+i)+(i<2?'.png':'.jpg')
 function toggleZoom(){zoom.textContent=frame.classList.toggle('zoom')?'Уменьшить':'Увеличить'}
 function set(i){
 n=(i+27)%27
 const pic=img(file(n),'Слайд '+(n+1)+' · '+slideNames[n])
 pic.onclick=toggleZoom;frame.replaceChildren(pic);frame.classList.remove('zoom');zoom.textContent='Увеличить'
 frame.scrollTo(0,0);count.textContent=(n+1)+' / 27'
 list.querySelector('[aria-current]')?.removeAttribute('aria-current')
 const thumb=list.children[n];thumb.setAttribute('aria-current','true')
 list.scrollLeft=thumb.offsetLeft-list.offsetLeft-list.clientWidth/2+44
 }
 slideNames.forEach((s,i)=>{const b=btn('',()=>set(i),'');b.append(img(file(i),'Слайд '+(i+1)));list.append(b)})
 count.setAttribute('aria-live','polite')
 bar.append(btn('←',()=>set(n-1),'circle'),count,btn('→',()=>set(n+1),'circle'),zoom)
 bar.firstChild.setAttribute('aria-label','Предыдущий слайд');bar.children[2].setAttribute('aria-label','Следующий слайд')
 content.onkeydown=e=>{if(!list.isConnected)return;if(e.key==='ArrowRight')set(n+1);if(e.key==='ArrowLeft')set(n-1)}
 show('Презентация Greenleaf',frame,bar,list)
 set(first);bar.children[2].focus({preventScroll:true})
}
