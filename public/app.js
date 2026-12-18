const $=s=>document.querySelector(s), dialog=$('dialog')
const colors=['#225c4c','#285981','#8563a4','#b06043','#996716','#353637']
// IDs 0–4 are stored in the original family records.
const artNames=['Лиса','Кит','Кот','Горы','Без рисунка','Панда','Ёж','Тупик','Кролик','Динозавр','Медведь','Корги','Малиновка','Выдра','Ракета','Сатурн','Воздушный шар','Велосипед','Парусник','Маяк','Поезд','Тоскана','Журавли']
const artFiles=[1,0,5,6,null,10,11,9,4,8,7,13,17,12,16,18,19,14,15,22,23,20,21]
const wide=i=>i===3||i>=18
const shapes=['Сетка','Круги','Звёзды'], icons=['grid-3x3','circle','star']
const months='Январь Февраль Март Апрель Май Июнь Июль Август Сентябрь Октябрь Ноябрь Декабрь'.split(' ')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=(i,size=17)=>`<i aria-hidden="true" style="--icon:url(/icons/${i}.svg);--size:${size}px"></i>`
function art(p){
 const i=p.art
 if(i===4)return ''
 const src=i<2?(i?'/generated.png':'/generated-1.png'):'/art/'+artFiles[i]+'.webp'
 return `<img alt="" class="${wide(i)?'wide':i<2?'original':'compact'}" src="${src}">`
}
const btn=(a,t,c='',label='',extra='')=>`<button type="button" class="${c}" data-action="${a}" ${label?'aria-label="'+esc(label)+'" title="'+esc(label)+'"':''} ${extra}>${t}</button>`
const opt=(a,t,on,c='')=>btn(a,t,c+(on?' selected':''),'','aria-pressed="'+on+'"')
const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
function plus(d,n){let next=new Date(d);next.setDate(next.getDate()+n);return next}
function period(p){
 const d=p.start?new Date(p.start+'T12:00:00'):new Date()
 if(!p.days)d.setDate(1)
 else if(!p.start&&[7,14].includes(p.days))d.setDate(d.getDate()-(d.getDay()+6)%7)
 const m=d.getMonth(), y=d.getFullYear(), count=p.days||new Date(y,m+1,0).getDate()
 const dates=Array.from({length:count},(_,i)=>plus(d,i))
 const title=p.days?new Intl.DateTimeFormat('ru',{day:'numeric',month:'long',year:'numeric'}).formatRange(d,dates.at(-1)).replace(/\s*г\./g,''):months[m]+' '+y
 return {d,title,dates}
}
function profile(name,art=0,rows=Array(6).fill('')){
 return {id:crypto.randomUUID(),name,art,color:art,days:0,start:'',shape:0,rows}
}
let family,rev,current,queue=Promise.resolve(),blocked=false,demo=false
const active=()=>family.find(p=>p.id===current)||family[0]
// Match the table's line-height and available space in a 1000-unit A4 canvas.
const measure=document.createElement('canvas').getContext('2d')
function rowSize(text,width,count){
 const h=416/count-3
 const w=(9.1*width-14)*.86
 for(let size=14.7;size>=8;size-=.3){
  measure.font=size+'px Inter, sans-serif'
  let line='',lines=1
  for(const word of text.split(/\s+/)){
   const next=line?line+' '+word:word
   if(measure.measureText(next).width<=w){line=next;continue}
   if(line)lines++
   line=''
   for(const ch of word){
    if(measure.measureText(line+ch).width>w){lines++;line=''}
    line+=ch
   }
  }
  if(lines*size*1.16<=h)return size/10
 }
 return .8
}
function sheet(p){
 const {title,dates}=period(p)
 const weekend=d=>[0,6].includes(d.getDay())
 const rowCount=Math.max(6,p.rows.length)
 const cells=dates.map(()=>'<td>'+(p.shape===1?'<b></b>':p.shape===2?icon('star'):'')+'</td>').join('')
 const width=Math.max(dates.length<=7?29:dates.length<=14?25:19, p.rows.some(s=>s.length>26)?28:0)
 return `<article style="--accent:${colors[p.color]};--cols:${dates.length};--rows:${rowCount};--label:${width}%">
 <section><div><h1>${esc(p.name)}</h1>${title}</div>${art(p)}</section>
 <table><colgroup><col style="width:var(--label)">${dates.map(d=>'<col class="'+(weekend(d)?'weekend ':'')+(d.getDay()===1?'monday':'')+'">').join('')}</colgroup>
 <thead><tr><th>Привычки</th>${dates.map(d=>`<th class="${weekend(d)?'off':''}"><small>${['вс','пн','вт','ср','чт','пт','сб'][d.getDay()]}</small>${d.getDate()}</th>`).join('')}</tr></thead>
 <tbody class="s${p.shape}">${Array.from({length:rowCount},(_,i)=>`<tr><th style="font-size:${rowSize(p.rows[i]||'',width,rowCount)}cqw">${esc(p.rows[i]||'')}</th>${cells}</tr>`).join('')}</tbody></table></article>`
}
function render(){
 const p=active()
 document.documentElement.style.setProperty('--accent',colors[p.color])
 $('#app').innerHTML=`<header><strong>${icon('flower',28)} habits</strong>
 ${btn('all',icon('users')+'<span>Печать всех · '+family.length+'</span>','','Печать всех · '+family.length)}
 ${btn('one',icon('printer')+'<span>Печать · '+esc(p.name)+'</span>','primary','Печать · '+p.name)}</header>
 <aside><div class="block"><h2>Для кого ${btn('edit',icon('pen-line',15),'plain','Изменить профиль')}</h2>
 <div class="people">${family.map((v,i)=>opt('person:'+i,'<span>'+(art(v)||esc(v.name[0]))+'</span><em>'+esc(v.name)+'</em>',p.id===v.id)).join('')}
 ${btn('new',icon('plus',18),'add','Добавить человека')}</div>
 ${demo?btn('first','Примеры · Создать свою семью','demo'):''}</div>
 <div class="block"><h2>Период</h2><div class="segments">${[7,14,30,0].map((n,i)=>opt('days:'+n,['Неделя','2 недели','30 дней','Месяц'][i],p.days===n)).join('')}</div>
 <div class="date">${btn('prev',icon('chevron-left'),'plain','Назад')}${btn('date',esc(shortDate(p)),'plain','Выбрать дату')}${btn('next',icon('chevron-right'),'plain','Вперёд')}</div>
 <div class="rangeLinks">${btn('range',icon('calendar',15)+'От и до','plain')}${p.days?btn('fromNow','С сегодняшнего дня','plain'):''}</div></div>
 <div class="block"><h2>Макет</h2><div class="layouts">${shapes.map((s,i)=>opt('shape:'+i,icon(icons[i],20)+s,p.shape===i)).join('')}</div>
 <h2>Цвет</h2><div class="colors">${colors.map((c,i)=>btn('color:'+i,i===p.color?icon('check'):'','swatch',['Зелёный','Синий','Сиреневый','Терракота','Охра','Графит'][i],'style="--c:'+c+'" aria-pressed="'+(i===p.color)+'"')).join('')}</div></div>
 ${[['rows','list','Привычки',p.rows.length],['art','image','Рисунок',artNames[p.art]]].map(([a,i,t,s])=>btn(a,icon(i)+t+'<small>'+s+'</small>'+icon('chevron-right'),'disclose')).join('')}
 </aside>
 <div class="stage"><div class="toolbar">Предпросмотр <span>${icon('file',16)} A4 · Альбомная</span>${btn('zoom',icon('maximize'),'plain','Развернуть лист')}</div>
 <div class="paper">${sheet(p)}</div></div>`
}
function save(){
 render()
 if(demo)return
 localStorage.setItem('person',active().id)
 const profiles=structuredClone(family)
 queue=queue.then(async()=>{
  if(blocked)return
  try{
   const r=await fetch('/api/family',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({profiles,rev})})
   if(!r.ok)throw Error(r.status)
   rev=(await r.json()).rev
  }catch(e){
   blocked=true
   $('#status').innerHTML=(e.message==='409'?'Семью изменили на другом устройстве. ':'Ошибка сохранения. ')+'Изменения не сохранены. '+btn('refresh','Загрузить с сервера')
  }
 })
}
function modal(title,body,action,accept='Сохранить'){
 dialog.innerHTML=`<form><h2>${title}${btn('close',icon('x'),'plain','Закрыть')}</h2>${body}
 <footer>${btn('close','Отмена')}<button class="primary">${accept}</button></footer></form>`
 dialog.querySelector('form').onsubmit=e=>{e.preventDefault();if(action(new FormData(e.target))!==false)dialog.close()}
 dialog.showModal()
 const selected=dialog.querySelector('.artpicker input:checked')
 if(selected)selected.parentElement.scrollIntoView({block:'nearest'})
}
function chooseArt(p){
 const tile=i=>`<label class="${wide(i)?'panorama':''}"><input type="radio" name="art" value="${i}" ${p.art===i?'checked':''}>${art({art:i})||icon('x',26)}${artNames[i]}</label>`
 return '<div class="artpicker">'+[4,0,1,2,5,6,7,8,9,10,11,12,13,14,15,16,17,3,18,19,20,21,22].map(tile).join('')+'</div>'
}
function shortDate(p){
 const {d,dates,title}=period(p)
 const end=dates.at(-1)
 if(!p.days||d.getMonth()===end.getMonth())return title
 const fmt=v=>v.toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit',year:'2-digit'})
 return fmt(d)+' – '+fmt(end)
}
function dayLabel(n){
 const form=new Intl.PluralRules('ru').select(n)
 return n+' '+({one:'день',few:'дня',many:'дней'}[form]||'дней')
}
function rangePicker(p){
 const {d,dates}=period(p)
 const first=p.days?d:new Date()
 const last=p.days?dates.at(-1):new Date(first.getFullYear(),first.getMonth()+1,0)
 const field=(name,title,date)=>`<label>${title}<input type="date" name="${name}" required min="2000-01-01" max="2099-12-31" value="${iso(date)}"></label>`
 modal('От и до','<div class="rangeFields">'+field('start','С',first)+field('end','По',last)+'</div>'+
 btn('setToday','Начать сегодня','more')+'<p id="count" aria-live="polite"></p>',()=>{
  const days=check()
  if(!days)return false
  p.start=start.value;p.days=days;save()
 },'Применить')
 const start=dialog.querySelector('[name=start]'),end=dialog.querySelector('[name=end]')
 function check(){
  // Date inputs use UTC midnight, so a change of daylight saving time costs no day.
  const n=1+(end.valueAsNumber-start.valueAsNumber)/86400000
  const error=!Number.isFinite(n)?'Выберите обе даты':n<1?'Конец периода раньше начала':n>30?dayLabel(n)+' — максимум 30 дней.':''
  $('#count').textContent=error||dayLabel(n)+' · обе даты включены'
  $('#count').classList.toggle('error',!!error)
  dialog.querySelector('footer .primary').disabled=!!error
  return error?0:n
 }
 start.oninput=end.oninput=check
 dialog.querySelector('[data-action=setToday]').onclick=()=>{start.value=iso(new Date());check()}
 check()
}
function person(a){
 const editing=a==='edit', p=editing?active():demo?{...active(),name:'',rows:Array(6).fill('')}:profile('',family.length%4)
 if(!editing&&family.length>=24)return alert('Можно добавить до 24 человек')
 modal(editing?'Профиль':'Добавить человека',
 (demo?'<p>Сейчас показаны примеры. При сохранении останется только ваш профиль.</p>':'')+
 '<label>Имя<input required name="name" maxlength="24" autofocus value="'+esc(p.name)+'"></label>'+chooseArt(p)+
 (editing&&family.length>1&&!demo?btn('remove','Удалить профиль','danger'):''),
 data=>{
  const name=data.get('name').trim()
  if(!name)return false
  p.name=name;p.art=Number(data.get('art'))
  if(demo){family=[p];demo=false}else if(!editing)family.push(p)
  current=p.id;save()
 })
}
function editRows(){
 const p=active(),rows=p.rows.slice()
 modal('Привычки · '+esc(p.name),(demo?'<p>Это пример. При сохранении останется только профиль «'+esc(p.name)+'».</p>':'')+'<div id="rows"></div>'+btn('more',icon('plus')+'Добавить строку','more')+'<p>Пустые строки можно заполнить от руки. На листе от 6 до 12 строк.</p>',()=>{
  p.rows=rows.map(s=>s.trim())
  if(demo){family=[p];demo=false}
  save()
 })
 function list(){
  $('#rows').innerHTML=rows.map((v,i)=>`<div><input aria-label="Привычка ${i+1}" placeholder="Привычка ${i+1}" maxlength="48" value="${esc(v)}">${[['up','arrow-up','Выше'],['down','arrow-down','Ниже'],['del','trash-2','Удалить']].map(([a,ic,t],j)=>btn(a+':'+i,icon(ic,16),'plain',t,[!i,i===rows.length-1,rows.length===1][j]?'disabled':'')).join('')}</div>`).join('')
  dialog.querySelector('.more').disabled=rows.length===12
  dialog.querySelectorAll('input').forEach((el,i)=>el.oninput=()=>rows[i]=el.value)
 }
 list()
 dialog.querySelector('form').onclick=e=>{
  const [a,k]=e.target.closest('button')?.dataset.action?.split(':')||[]
  const i=Number(k)
  if(a==='more')rows.push('')
  else if(a==='del')rows.splice(i,1)
  else if(a==='up'||a==='down'){const j=i+(a==='up'?-1:1);[rows[i],rows[j]]=[rows[j],rows[i]]}
  else return
  list()
  if(a==='more')$('#rows div:last-child input').focus()
 }
}
async function printPages(list){
 $('#print').innerHTML=list.map(sheet).join('')
 await Promise.all([...$('#print').querySelectorAll('img')].map(img=>img.decode().catch(()=>{})))
 await document.fonts.ready
 window.print()
}
window.onafterprint=()=>$('#print').replaceChildren()
window.addEventListener('beforeprint',()=>{if(family&&!$('#print').children.length)$('#print').innerHTML=sheet(active())})
document.onclick=e=>{
 const [a,k]=e.target.closest('button')?.dataset.action?.split(':')||[]
 const p=active(),{d}=period(p)
 if(a==='refresh')return location.reload()
 if(a==='close')return dialog.close()
 if(a==='zoom')return $('#app').classList.toggle('zoom')
 if(a==='person'){current=family[k].id;localStorage.setItem('person',current);return render()}
 if(a==='one')return printPages([p])
 if(a==='all')return modal('Печать для семьи',family.map((v,i)=>`<label class="batch"><input type="checkbox" name="person" value="${i}" checked>${esc(v.name)}<small>${period(v).title}</small></label>`).join('')+'<label class="batch"><input type="checkbox" name="sync">Всем на период выбранного листа</label>',data=>{
  const pages=data.getAll('person').map(i=>data.has('sync')?{...family[i],days:p.days,start:p.start}:family[i])
  if(!pages.length){alert('Выберите хотя бы один лист');return false}
  setTimeout(()=>printPages(pages),50)
 },'Печать')
 if(['first','new','edit'].includes(a))return person(a)
 if(a==='remove'&&family.length>1){
  if(confirm('Удалить профиль и привычки участника «'+p.name+'»?')){family=family.filter(v=>v!==p);current=family[0].id;dialog.close();save()}
  return
 }
 if(a==='rows')return editRows()
 if(a==='art')return modal('Рисунок',chooseArt(p),data=>{p.art=Number(data.get('art'));save()})
 if(a==='range'||(a==='date'&&![0,7,14,30].includes(p.days)))return rangePicker(p)
 if(a==='fromNow'){p.start=iso(new Date());return save()}
 if(a==='date')return modal(p.days?'Дата начала':'Месяц',`<input aria-label="Дата" required type="${p.days?'date':'month'}" name="date" min="2000-01${p.days?'-01':''}" max="2099-12${p.days?'-31':''}" value="${iso(d).slice(0,p.days?10:7)}">`+btn('today',p.days?'Начать сегодня':'Текущий месяц','more'),data=>{p.start=data.get('date')+(p.days?'':'-01');save()})
 if(a==='today'){dialog.close();p.start=p.days?iso(new Date()):''}
 else if(a==='prev'||a==='next'){let dir=a==='prev'?-1:1;p.start=iso(p.days?plus(d,dir*p.days):new Date(d.getFullYear(),d.getMonth()+dir,1))}
 else if(a==='days'){if(p.days===Number(k))return
  p.days=Number(k)
  if(p.days===30)p.start=iso(new Date())
  if(!p.days)p.start=iso(new Date(d.getFullYear(),d.getMonth(),1))}
 else if(a==='color'||a==='shape')p[a]=Number(k)
 else return
 save()
}
document.onkeydown=e=>{if(e.key==='Escape')$('#app').classList.remove('zoom')}
async function init(){
 const data=await (await fetch('/api/family')).json()
 rev=data.rev;family=data.profiles;current=localStorage.getItem('person')
 if(!family.length){
  demo=true
  family=[profile('Аня',0,['Зарядка','Читать 20 минут','Фортепиано','Прогулка','Английский','Убрать комнату']),{...profile('Лев',1,['Сделать зарядку','Читать 15 минут','Погулять','Играть на гитаре','Убрать игрушки','Собрать рюкзак']),days:14,shape:1},profile('Мама',2),profile('Папа',3)]
 }
 render()
}

init().catch(()=>$('#app').textContent='Не удалось открыть профили. Обновите страницу.')
document.fonts.onloadingdone=()=>{if(family)render()}
