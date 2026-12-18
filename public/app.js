const $=s=>document.querySelector(s), dialog=$('dialog')
const colors=['#225c4c','#285981','#8563a4','#b06043','#996716','#353637']
// IDs 0–4 are stored in the original family records.
const artNames=['Лиса','Кит','Кот','Горы','Без рисунка','Панда','Ёж','Тупик','Кролик','Динозавр','Медведь','Корги','Малиновка','Выдра','Ракета','Сатурн','Воздушный шар','Велосипед','Парусник','Маяк','Поезд','Тоскана','Журавли']
const artFiles=[1,0,5,6,null,10,11,9,4,8,7,13,17,12,16,18,19,14,15,22,23,20,21]
const wide=i=>i===3||i>=18
const shapes=['Сетка','Круги','Звёзды'], icons=['grid-3x3','circle','star']

const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=(i,size=17)=>`<svg aria-hidden="true" width="${size}" height="${size}" class="icon"><use href="/icons.svg#${i}"/></svg>`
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
 const title=p.days?new Intl.DateTimeFormat(language,{day:'numeric',month:'long',year:'numeric'}).formatRange(d,dates.at(-1)).replace(/\s*г\./g,''):d.toLocaleDateString(language,{month:'long',year:'numeric'}).replace(/\s*г\./g,'')
 return {d,title,dates}
}
function profile(name,art=0,rows=Array(6).fill('')){
 return {id:crypto.randomUUID(),name,art,color:art,days:0,start:'',shape:0,rows}
}
let family,rev,current,queue=Promise.resolve(),blocked=false,demo=false
const active=()=>family.find(p=>p.id===current)||family[0]
const withWeeks=p=>p.showWeeks??true
const sheetSwitch=(key,label,on)=>btn(key,t(label)+'<i aria-hidden="true"></i>','sheetSwitch','','role="switch" aria-checked="'+on+'"')
const withNotes=p=>p.notes??(p.shape===2)
const starPath='M12 2 15 8.6 22.3 9.4 17 14.5 18.4 21.7 12 18.1 5.6 21.7 7 14.5 1.7 9.4 9 8.6Z'
function layout(p){
 const {title,dates}=period(p)
 const weekdays={ru:'вс пн вт ср чт пт сб',en:'Su Mo Tu We Th Fr Sa',nl:'zo ma di wo do vr za'}[language].split(' ')
 const weekend=d=>[0,6].includes(d.getDay())
 return {...calendarBands(dates,p.width,withWeeks(p)),title:title+p.folio,dates,weekdays,weekend,rowCount:p.printedRows.length,width:p.width}
}
function sheets(p){return paginate(p).map(sheet).join('')}
function sheet(p){
 const {title,dates,weekdays,weekend,rowCount,width,months,weeks}=layout(p)
 const badge=weekPalette(p)
 const weekLabel=value=>value?`<span class="week" title="${t('Неделя')} ${value}">${value}</span>`:''
 const mark=p.shape===1?'<circle cx="12" cy="12" r="9.5"/>':`<path d="${starPath}"/>`
 const cells=dates.map(()=>p.shape?`<td><svg aria-hidden="true" viewBox="0 0 24 24">${mark}</svg></td>`:'<td></td>').join('')
 return `<article style="font-family:'${fontOf(p)}',sans-serif;--accent:${colors[p.color]};--week-bg:${badge.background};--week-text:${badge.text};--cols:${dates.length};--rows:${rowCount};--label:${width}%">
 <section><div><h1 style="font-family:'${titleFont(p)}';font-size:${titleSize(p)/10}cqw;font-weight:${titleWeight(p)}">${esc(p.name)}</h1>${title}</div>${art(p)}</section>
 <div class="months">${months.map(m=>`<span style="grid-column:span ${m.count}">${m.label}</span>`).join('')}</div>
 <table><colgroup><col style="width:var(--label)">${dates.map(d=>'<col class="'+(weekend(d)?'weekend ':'')+(d.getDay()===1||d.getDate()===1?'monday':'')+'">').join('')}</colgroup>
 <thead><tr><th>${t('Привычки')}</th>${dates.map((d,i)=>`<th class="${weekend(d)?'off':''}">${weekLabel(weeks.find(w=>w.start===i)?.number||'')}<small>${weekdays[d.getDay()]}</small>${d.getDate()}</th>`).join('')}</tr></thead>
 <tbody style="font-family:'${habitFont(p)}',sans-serif" class="s${p.shape}${p.shape&&withNotes(p)?' notes':''}">${p.printedRows.map(row=>`<tr style="height:${row.height/10}cqw;--rows:${416.6/row.height}"><th style="font-size:${row.size/10}cqw">${row.lines.map(esc).join('<br>')}</th>${cells}</tr>`).join('')}</tbody></table></article>`
}
function scrollHints(){
 return ['up','down'].map(dir=>`<div class="edge ${dir}">${btn('scroll:'+dir,icon('chevron-down',18),'plain',t(dir==='up'?'Прокрутить вверх':'Прокрутить вниз'))}</div>`).join('')
}
function updateHints(){
 for(const area of document.querySelectorAll('aside,.previewScroll')){
  const frame=area.parentElement
  frame.classList.toggle('above',area.scrollTop>1)
  frame.classList.toggle('below',area.scrollHeight-area.clientHeight-area.scrollTop>1)
 }
}
const hintObserver=new ResizeObserver(updateHints)
function render(){
 hintObserver.disconnect()
 const today=new Date()
 document.documentElement.dataset.day=iso(today)
 const settingsTop=$('aside')?.scrollTop||0
 const previewTop=$('.previewScroll')?.scrollTop||0
 const p=active(),pages=paginate(p)
 document.documentElement.style.setProperty('--ink',colors[p.color])
 $('#app').innerHTML=`<header><strong>${icon('flower',28)} habits</strong>
 <div class="preferences">
 ${btn('theme',icon(themes[theme].icon,20),'plain',themeHint())}
 <output aria-live="polite"></output>
 <label class="language" title="${t('Язык')} · ${languages[language]}">${icon('globe',20)}
 <select name="language" aria-label="${t('Язык')}">${Object.entries(languages).map(([id,name])=>`<option value="${id}" lang="${id}" ${language===id?'selected':''}>${name}</option>`).join('')}</select></label>
 </div>
 ${btn('pdf','<span>'+t('Скачать PDF')+'</span><b>PDF</b>','download',t('Скачать PDF'))}
 ${btn('all',icon('users')+'<span>'+t('PDF для семьи')+'</span>','',t('PDF для семьи'))}
 ${btn('one',icon('printer')+'<span>'+t('Печать')+'<em> · '+esc(p.name)+'</em></span>','primary',t('Печать')+' · '+p.name)}</header>
 <div class="sidebar"><aside><div class="controls"><div class="block"><h2>${t('Для кого')} <span class="personActions">${btn('edit',icon('pen-line',15),'plain',t('Изменить профиль'))}${btn('new',icon('plus',18),'plain add',t('Добавить человека'))}</span></h2>
 <div class="people">${family.map((v,i)=>opt('person:'+i,'<span>'+(art(v)||esc(v.name[0]))+'</span><em>'+esc(v.name)+'</em>',p.id===v.id)).join('')}
 </div>
 ${demo?btn('first',t('Примеры · Создать свою семью'),'demo'):''}</div>
 <div class="block"><h2>${t('Период')}<small class="today">${t('Сегодня')} · ${today.toLocaleDateString(language,{day:'numeric',month:'long'})}<span ${withWeeks(p)?'':'hidden'}> · ${t('нед.')} ${weekNumber(today)}</span></small></h2><div class="segments">${[7,14,30,0].map((n,i)=>opt('days:'+n,[t('Неделя'),t('2 недели'),t('30 дней'),t('Месяц')][i],p.days===n)).join('')}</div>
 <div class="date">${btn('prev',icon('chevron-left'),'plain',t('Назад'))}${btn('date',esc(shortDate(p)),'plain',t('Выбрать дату'))}${btn('next',icon('chevron-right'),'plain',t('Вперёд'))}</div>
 <div class="rangeLinks">${btn('range',icon('calendar',15)+t('От и до'),'plain')}${p.days?btn('fromNow',t('С сегодняшнего дня'),'plain'):''}</div>
 ${sheetSwitch('showWeeks','Показывать номера недель',withWeeks(p))}</div>
 <div class="block"><h2>${t('Макет')}</h2><div class="layouts">${shapes.map(t).map((s,i)=>opt('shape:'+i,icon(icons[i],20)+s,p.shape===i)).join('')}</div>
 <div class="noteReveal" ${p.shape?'':'inert'}><div>${sheetSwitch('notes','Оставить место для заметок',withNotes(p))}</div></div>
 <div class="fontChoices">
 ${btn('fonts',t('Шрифт имени')+`<small style="font-family:'${titleFont(p)}'">${titleFont(p)}</small>`+icon('chevron-right'),'disclose fontChoice')}
 ${btn('habitFonts',t('Шрифт привычек')+`<small>${p.habitFont?'':t('Авто')+' · '}${habitFont(p)}</small>`+icon('chevron-right'),'disclose fontChoice')}
 </div>
 <h2>${t('Цвет')}</h2><div class="colors">${colors.map((c,i)=>btn('color:'+i,i===p.color?icon('check'):'','swatch',[t('Зелёный'),t('Синий'),t('Сиреневый'),t('Терракота'),t('Охра'),t('Графит')][i],'style="--c:'+c+'" aria-pressed="'+(i===p.color)+'"')).join('')}</div></div>
 ${[['rows','list',t('Привычки'),p.rows.length],['art','image',t('Рисунок'),t(artNames[p.art])]].map(([a,i,t,s])=>btn(a,icon(i)+t+'<small>'+s+'</small>'+icon('chevron-right'),'disclose')).join('')}
 </div></aside>${scrollHints()}</div>
 <div class="stage"><div class="toolbar">${pages.length>1?t('Страниц')+' · '+pages.length:t('Предпросмотр')} <span>${icon('file',16)} A4 · ${t('Альбомная')}</span>${btn('zoom',icon('maximize'),'plain',t('Развернуть лист'))}</div>
 <div class="previewFrame"><div class="previewScroll"><div class="paper">${pages.map(sheet).join('')}</div></div>${scrollHints()}</div></div>`
 $('aside').scrollTop=settingsTop
 $('.previewScroll').scrollTop=previewTop
 for(const area of document.querySelectorAll('aside,.previewScroll')){
  area.onscroll=updateHints
  hintObserver.observe(area)
  hintObserver.observe(area.firstElementChild)
 }
 updateHints()
}
// Keep the sidebar mounted so focus, scroll and running transitions survive.
function refreshLayout(p){
 document.querySelectorAll('.layouts button').forEach((button,i)=>{
  button.classList.toggle('selected',p.shape===i)
  button.setAttribute('aria-pressed',String(p.shape===i))
 })
 $('.noteReveal').inert=!p.shape
 $('[data-action=notes]').setAttribute('aria-checked',String(withNotes(p)))
 $('[data-action=showWeeks]').setAttribute('aria-checked',String(withWeeks(p)))
 $('.today span').hidden=!withWeeks(p)
 const pages=paginate(p)
 document.querySelectorAll('.paper table').forEach((table,i)=>{
  const fragment=document.createElement('template')
  fragment.innerHTML=sheet(pages[i])
  table.replaceWith(fragment.content.querySelector('table'))
 })
}
function save(refresh=render){
 refresh(active())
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
   $('#status').innerHTML=(e.message==='409'?t('Семью изменили на другом устройстве.')+' ':t('Ошибка сохранения.')+' ')+t('Изменения не сохранены.')+' '+btn('refresh',t('Загрузить с сервера'))
  }
 })
}
function modal(title,body,action,accept=t('Сохранить')){
 dialog.innerHTML=`<form><h2>${title}${btn('close',icon('x'),'plain',t('Закрыть'))}</h2>${body}
 <footer>${btn('close',t('Отмена'))}<button class="primary">${accept}</button></footer></form>`
 dialog.querySelector('form').onsubmit=e=>{e.preventDefault();if(action(new FormData(e.target))!==false)dialog.close()}
 dialog.showModal()
 const selected=dialog.querySelector('.artpicker input:checked')
 if(selected)selected.parentElement.scrollIntoView({block:'nearest'})
}
function chooseArt(p){
 const tile=i=>`<label class="${wide(i)?'panorama':''}"><input type="radio" name="art" value="${i}" ${p.art===i?'checked':''}>${art({art:i})||icon('x',26)}${t(artNames[i])}</label>`
 return '<div class="artpicker">'+[4,0,1,2,5,6,7,8,9,10,11,12,13,14,15,16,17,3,18,19,20,21,22].map(tile).join('')+'</div>'
}
function shortDate(p){
 const {d,dates,title}=period(p)
 const end=dates.at(-1)
 if(!p.days||d.getMonth()===end.getMonth())return title
 const fmt=v=>v.toLocaleDateString(language,{day:'2-digit',month:'2-digit',year:'2-digit'})
 return fmt(d)+' – '+fmt(end)
}
function dayLabel(n){
 if(language!=='ru')return n+' '+(language==='nl'?(n===1?'dag':'dagen'):(n===1?'day':'days'))
 const form=new Intl.PluralRules('ru').select(n)
 return n+' '+({one:'день',few:'дня',many:'дней'}[form]||'дней')
}
function rangePicker(p){
 const {d,dates}=period(p)
 const first=p.days?d:new Date()
 const last=p.days?dates.at(-1):new Date(first.getFullYear(),first.getMonth()+1,0)
 const field=(name,title,date)=>`<label>${title}<input type="date" name="${name}" required min="2000-01-01" max="2099-12-31" value="${iso(date)}"></label>`
 modal(t('От и до'),'<div class="rangeFields">'+field('start',t('С'),first)+field('end',t('По'),last)+'</div>'+
 btn('setToday',t('Начать сегодня'),'more')+'<p id="count" aria-live="polite"></p>',()=>{
  const days=check()
  if(!days)return false
  p.start=start.value;p.days=days;save()
 },t('Применить'))
 const start=dialog.querySelector('[name=start]'),end=dialog.querySelector('[name=end]')
 function check(){
  // Date inputs use UTC midnight, so a change of daylight saving time costs no day.
  const n=1+(end.valueAsNumber-start.valueAsNumber)/86400000
  const error=!Number.isFinite(n)?t('Выберите обе даты'):n<1?t('Конец периода раньше начала'):n>30?dayLabel(n)+' — '+t('максимум 30 дней.'):''
  $('#count').textContent=error||dayLabel(n)+' · '+t('обе даты включены')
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
 if(!editing&&family.length>=24)return alert(t('Можно добавить до 24 человек'))
 modal(editing?t('Профиль'):t('Добавить человека'),
 (demo?'<p>'+t('Сейчас показаны примеры. При сохранении останется только ваш профиль.')+'</p>':'')+
 '<label>'+t('Имя')+'<input required name="name" maxlength="24" autofocus value="'+esc(p.name)+'"></label>'+chooseArt(p)+
 (editing&&family.length>1&&!demo?btn('remove',t('Удалить профиль'),'danger'):''),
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
 modal(t('Привычки')+' · '+esc(p.name),(demo?'<p>'+t('Это пример. При сохранении останется только профиль «')+esc(p.name)+'».</p>':'')+'<p id="pageCount" aria-live="polite"></p><div id="rows"></div>'+btn('more',icon('plus')+t('Добавить строку'),'more')+'<p>'+t('До 24 привычек. На листе до 12 строк. Длинные названия переносятся и могут занять больше места.')+'</p>',()=>{
  p.rows=rows.map(s=>s.trim())
  if(demo){family=[p];demo=false}
  save()
 })
 function updateCount(){
  const pages=paginate({...p,rows})
  $('#pageCount').textContent=t('Страниц')+' · '+pages.length+'   /   '+t('Привычки')+' · '+rows.length+'/24'
  dialog.querySelectorAll('#rows div').forEach(el=>el.removeAttribute('data-break'))
  let index=0
  pages.forEach((page,i)=>{
   if(i)$('#rows').children[index].dataset.break=t('Страница')+' '+(i+1)
   index+=page.printedRows.filter(r=>!r.padding).length
  })
 }
 function list(){
  $('#rows').innerHTML=rows.map((v,i)=>`<div><textarea rows="1" aria-label="${t('Привычка')} ${i+1}" placeholder="${t('Привычка')} ${i+1}" maxlength="96">${esc(v)}</textarea>${[['up','arrow-up',t('Выше')],['down','arrow-down',t('Ниже')],['del','trash-2',t('Удалить')]].map(([a,ic,t],j)=>btn(a+':'+i,icon(ic,16),'plain',t,[!i,i===rows.length-1,rows.length===1][j]?'disabled':'')).join('')}</div>`).join('')
  dialog.querySelector('.more').disabled=rows.length===24
  dialog.querySelectorAll('textarea').forEach((el,i)=>{
   const fit=()=>{el.style.height='auto';el.style.height=(el.scrollHeight+2)+'px'}
   el.oninput=()=>{rows[i]=el.value;fit();updateCount()}
   fit()
  })
  updateCount()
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
  if(a==='more')$('#rows div:last-child textarea').focus()
 }
}
async function printCurrent(){
 $('#print').innerHTML=sheets(active())
 await Promise.all([...$('#print').querySelectorAll('img')].map(img=>img.decode().catch(()=>{})))
 await document.fonts.ready
 window.print()
}
window.onafterprint=()=>$('#print').replaceChildren()
window.addEventListener('beforeprint',()=>{if(family&&!$('#print').children.length)$('#print').innerHTML=sheets(active())})
function themeHint(){
 const current=themes[theme]
 return t('Тема')+' · '+t(current.label)+' → '+t(themes[current.next].label)
}
function cycleTheme(){
 theme=themes[theme].next
 localStorage.setItem('theme',theme)
 applyPreferences()
 const button=$('[data-action=theme]')
 button.innerHTML=icon(themes[theme].icon,20)
 button.title=themeHint()
 button.setAttribute('aria-label',button.title)
 const notice=$('.preferences output')
 notice.textContent=t(themes[theme].label)
 clearTimeout(themeTimer)
 themeTimer=setTimeout(()=>notice.textContent='',1200)
}
let themeTimer
function changeLanguage(value){
 language=value
 localStorage.setItem('language',language)
 applyPreferences()
 if(demo){
  const examples=demoProfiles()
  family.forEach((p,i)=>{p.name=examples[i].name;p.rows=examples[i].rows})
 }
 render()
 $('.language select').focus({preventScroll:true})
}
function familyDialog(p){
 const selected=data=>data.getAll('person').map(i=>data.has('sync')?{...family[i],days:p.days,start:p.start}:family[i])
 modal(t('PDF для семьи'),family.map((v,i)=>`<label class="batch"><input type="checkbox" name="person" value="${i}" checked>${esc(v.name)}<small>${period(v).title}</small></label>`).join('')+'<label class="batch"><input type="checkbox" name="sync">'+t('Всем на период выбранного листа')+'</label><p id="batchCount" aria-live="polite"></p>',data=>{
  const pages=selected(data)
  if(!pages.length){alert(t('Выберите хотя бы один лист'));return false}
  downloadPDF(pages)
 },t('Скачать PDF'))
 const form=dialog.querySelector('form')
 form.onchange=()=>{
  const count=selected(new FormData(form)).reduce((n,v)=>n+paginate(v).length,0)
  $('#batchCount').textContent=t('Страниц')+' · '+count
 }
 form.onchange()
}
document.onchange=e=>{
 if(e.target.matches('.language select'))return changeLanguage(e.target.value)
}
document.onclick=e=>{
 const [a,k]=e.target.closest('button')?.dataset.action?.split(':')||[]
 const p=active(),{d}=period(p)
 if(a==='fonts'||a==='habitFonts'){
  const habits=a==='habitFonts'
  const sample=habits?(p.rows.find(s=>s.trim())||t('Привычки')):p.name
  const tile=(font,caption,selected,action)=>opt(action,`<span style="font-family:'${font}';font-weight:${habits?400:titleWeight({font})}">${esc(sample)}</span><small>${caption}</small>`,selected)

  const tiles=fonts.map(font=>{
   if(habits)return tile(font,font,font===p.habitFont,'habitFont:'+font)
   const caption=!p.habitFont&&pairs[font]?font+' + '+pairs[font]:font
   return tile(font,caption,font===titleFont(p),'font:'+font)
  })
  if(habits)tiles.unshift(tile(fontOf(p),t('Авто')+' · '+fontOf(p),!p.habitFont,'habitFont:auto'))
  dialog.innerHTML=`<h2>${t(habits?'Шрифт привычек':'Шрифт имени')}${btn('close',icon('x'),'plain',t('Закрыть'))}</h2><div class="fontPicker ${habits?'habitSamples':''}">${tiles.join('')}</div>`
  dialog.showModal()
  dialog.querySelector('.selected').scrollIntoView({block:'nearest'})
  return
 }
 if(a==='scroll'){
  const area=e.target.closest('.edge').parentElement.firstElementChild
  area.scrollBy({top:(k==='up'?-1:1)*area.clientHeight*.75,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  return
 }
 if(a==='showWeeks'||a==='notes'||a==='shape'){
  p[a]=a==='shape'?Number(k):!(a==='showWeeks'?withWeeks(p):withNotes(p))
  return save(refreshLayout)
 }
 if(a==='theme')return cycleTheme()
 if(a==='refresh')return location.reload()
 if(a==='close')return dialog.close()
 if(a==='zoom')return $('#app').classList.toggle('zoom')
 if(a==='person'){current=family[k].id;localStorage.setItem('person',current);return render()}
 if(a==='pdf')return downloadPDF([p])
 if(a==='one')return printCurrent()
 if(a==='all')return familyDialog(p)
 if(['first','new','edit'].includes(a))return person(a)
 if(a==='remove'&&family.length>1){
  if(confirm(t('Удалить профиль и привычки участника «')+p.name+'»?')){family=family.filter(v=>v!==p);current=family[0].id;dialog.close();save()}
  return
 }
 if(a==='rows')return editRows()
 if(a==='art')return modal(t('Рисунок'),chooseArt(p),data=>{p.art=Number(data.get('art'));save()})
 if(a==='range'||(a==='date'&&![0,7,14,30].includes(p.days)))return rangePicker(p)
 if(a==='fromNow'){p.start=iso(new Date());return save()}
 if(a==='date')return modal(p.days?t('Дата начала'):t('Месяц'),`<input aria-label="${t('Дата')}" required type="${p.days?'date':'month'}" name="date" min="2000-01${p.days?'-01':''}" max="2099-12${p.days?'-31':''}" value="${iso(d).slice(0,p.days?10:7)}">`+btn('today',p.days?t('Начать сегодня'):t('Текущий месяц'),'more'),data=>{p.start=data.get('date')+(p.days?'':'-01');save()})
 if(a==='today'){dialog.close();p.start=p.days?iso(new Date()):''}
 else if(a==='prev'||a==='next'){let dir=a==='prev'?-1:1;p.start=iso(p.days?plus(d,dir*p.days):new Date(d.getFullYear(),d.getMonth()+dir,1))}
 else if(a==='days'){if(p.days===Number(k))return
  p.days=Number(k)
  if(p.days===30)p.start=iso(new Date())
  if(!p.days)p.start=iso(new Date(d.getFullYear(),d.getMonth(),1))}
 else if(a==='habitFont'){
  if(k==='auto')delete p.habitFont
  else p.habitFont=k
  dialog.close()
 }
 else if(a==='font'){p.font=k;dialog.close()}
 else if(a==='color')p.color=Number(k)
 else return
 save()
}
document.onkeydown=e=>{if(e.key==='Escape')$('#app').classList.remove('zoom')}
function demoProfiles(){
 return [profile(t('Аня'),0,[t('Зарядка'),t('Читать 20 минут'),t('Фортепиано'),t('Прогулка'),t('Английский'),t('Убрать комнату')]),{...profile(t('Лев'),1,[t('Сделать зарядку'),t('Читать 15 минут'),t('Погулять'),t('Играть на гитаре'),t('Убрать игрушки'),t('Собрать рюкзак')]),days:14,shape:1},profile(t('Мама'),2),profile(t('Папа'),3)]
}
async function init(){
 await fontsReady
 const data=await (await fetch('/api/family')).json()
 rev=data.rev;family=data.profiles;current=localStorage.getItem('person')
 if(!family.length){
  demo=true
  family=demoProfiles()
 }
 render()
}

init().catch(()=>$('#app').textContent=t('Не удалось открыть профили. Обновите страницу.'))
document.fonts.onloadingdone=()=>{if(family)render()}

// A tablet may stay open overnight or resume after several days.
function refreshDay(){
 if(family&&!document.hidden&&document.documentElement.dataset.day!==iso(new Date()))render()
}
document.addEventListener('visibilitychange',refreshDay)
setInterval(refreshDay,60000)
