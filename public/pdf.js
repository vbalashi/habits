// One 300 dpi JPEG per landscape A4 page. Keep only the compressed pages
// between renders, so a large family needs just one full-size canvas.
function pdfFile(images,w,h){
 const parts=[],offsets=[]
 let length=0
 function append(data){
  parts.push(data)
  length+=typeof data==='string'?data.length:data.size
 }
 function object(id,body,stream){
  offsets[id]=length
  append(id+' 0 obj\n'+body)
  if(stream){
   append('\nstream\n')
   append(stream)
   append('\nendstream')
  }
  append('\nendobj\n')
 }
 append('%PDF-1.4\n')
 object(1,'<< /Type /Catalog /Pages 2 0 R >>')
 const kids=images.map((_,i)=>(4+2*i)+' 0 R').join(' ')
 object(2,`<< /Type /Pages /Count ${images.length} /Kids [${kids}] >>`)
 const draw='q 841.89 0 0 595.276 0 0 cm /Sheet Do Q'
 object(3,`<< /Length ${draw.length} >>`,draw)
 images.forEach((image,i)=>{
  const id=4+2*i
  object(id,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 841.89 595.276] /Resources << /XObject << /Sheet ${id+1} 0 R >> >> /Contents 3 0 R >>`)
  object(id+1,`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.size} >>`,image)
 })
 const start=length
 append(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`)
 for(const offset of offsets.slice(1))append(String(offset).padStart(10,'0')+' 00000 n \n')
 append(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`)
 return new Blob(parts,{type:'application/pdf'})
}

// Use the same 1000-unit design coordinates as paginate and the CSS sheet.
async function paintSheet(ctx,p){
 const {title,dates,weekdays,weekend,width,months,weeks}=layout(p)
 const accent=colors[p.color],ink='#222828',muted='#626d6d'
 const left=44.6,right=955.4,start=left+(right-left)*width/100
 const top=180,body=230,bottom=646.6
 const dx=(right-start)/dates.length
 const notes=withNotes(p)
 ctx.fillStyle='white'
 ctx.fillRect(0,0,1000,708)
 function line(x,y,x2,y2,color,weight){
  ctx.strokeStyle=color
  ctx.lineWidth=weight
  ctx.beginPath()
  ctx.moveTo(x,y)
  ctx.lineTo(x2,y2)
  ctx.stroke()
 }
 function text(value,x,y,size,color,weight=400,align='left',max=900,font=fontOf(p)){
  ctx.font=weight+' '+size+'px "'+font+'", sans-serif'
  ctx.textAlign=align
  ctx.textBaseline='middle'
  ctx.fillStyle=color
  ctx.fillText(value,x,y,max)
 }
 const header=document.createElement('div')
 header.innerHTML=art(p)
 const img=header.querySelector('img')
 let available=right-left
 if(img){
  await img.decode()
  const [w,h]=wide(p.art)?[370,150]:p.art<2?[160,160]:[240,130]
  available-=w+10
  const scale=Math[p.art<2?'max':'min'](w/img.naturalWidth,h/img.naturalHeight)
  const iw=img.naturalWidth*scale,ih=img.naturalHeight*scale
  ctx.save()
  ctx.beginPath()
  ctx.rect(right-w,(160-h)/2,w,h)
  ctx.clip()
  ctx.drawImage(img,right-(w+iw)/2,(160-ih)/2,iw,ih)
  ctx.restore()
 }
 text(p.name,left,64,titleSize(p),accent,titleWeight(p),'left',available,titleFont(p))
 text(title,left,101,18,ink,400,'left',available)
 for(const m of months){
  const x=start+m.start*dx
  text(m.label,x+dx*m.count/2,170,12,accent,600,'center',m.count*dx-2,'Inter')
  if(m.start)line(x,162,x,bottom,'#98ada6',1)
 }
 const headerShift=weeks.length?0:7
 if(weeks.length)text(t('нед.'),left,top+8,9,'#818b88',400,'left',100,'Inter')
 text(t('Привычки'),left,top+32-headerShift,14,muted,500)
 const star=new Path2D(starPath)
 dates.forEach((date,i)=>{
  const x=start+i*dx,mid=x+dx/2,day=date.getDay(),off=weekend(date)
  if(off){
   ctx.fillStyle=accent+'14'
   ctx.fillRect(x,top,dx,bottom-top)
  }
  if(!i||day===1)line(x,top,x,bottom,'#98ada6',1)
  else if(!p.shape)line(x,top,x,bottom,'#bbc8c3',.85)
  const week=weeks.find(w=>w.start===i)
  if(week)text(String(week.number),mid,top+8,9,'#818b88',400,'center',dx,'Inter')
  text(weekdays[day],mid,top+22-headerShift,11,off?accent:muted,400,'center')
  text(String(date.getDate()),mid,top+38-headerShift,13,off?accent:ink,600,'center')
  if(!p.shape)return
  for(const row of p.printedRows){
   const size=Math.min(dx*.76,25,230*row.height/416.6)
   const y=row.y+(notes?60*row.height/416.6-2.2:(row.height-size)/2)
   ctx.save()
   ctx.translate(mid-size/2,y)
   ctx.scale(size/24,size/24)
   ctx.strokeStyle='#9ca9a5'
   ctx.lineWidth=.85
   ctx.lineJoin='round'
   if(p.shape===2)ctx.stroke(star)
   else{
    ctx.beginPath()
    ctx.arc(12,12,9.5,0,Math.PI*2)
    ctx.stroke()
   }
   ctx.restore()
  }
 })
 for(const {lines,y,height,size} of p.printedRows){
  if(y>body)line(left,y,right,y,'#b7c5c0',.95)
  lines.forEach((s,i)=>text(s,left,y+height/2+(i-(lines.length-1)/2)*size*1.2,size,ink,400,'left',start-left-9,habitFont(p)))
 }
 for(const y of [top,body,bottom])line(left,y,right,y,accent,y===body?1.2:1.4)
}

async function downloadPDF(list){
 const pages=structuredClone(list).flatMap(paginate)
 const canvas=document.createElement('canvas')
 const busy=document.createElement('dialog')
 busy.textContent=t('Готовим PDF…')
 busy.oncancel=e=>e.preventDefault()
 document.body.append(busy)
 busy.showModal()
 try{
  canvas.width=3508
  canvas.height=2480
  const ctx=canvas.getContext('2d',{alpha:false})
  ctx.scale(canvas.width/1000,canvas.width/1000)
  const images=[]
  for(const p of pages){
   await paintSheet(ctx,p)
   const image=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.96))
   if(image?.type!=='image/jpeg')throw Error('JPEG encoding failed')
   images.push(image)
  }
  const link=document.createElement('a')
  link.download='Habits - '+(list.length===1?pages[0].name:t('Семья'))+'.pdf'
  link.href=URL.createObjectURL(pdfFile(images,canvas.width,canvas.height))
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
 }catch(error){
  console.error(error)
  alert(t('Не удалось создать PDF. Попробуйте ещё раз.'))
 }finally{
  canvas.width=canvas.height=0
  busy.close()
  busy.remove()
 }
}
