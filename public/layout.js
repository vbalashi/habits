// Measure in a 1000-unit A4 landscape layout. 12 units print at 10.1 pt.
const fonts=['Inter','Lora','Nunito','Manrope',
 'Prata','Brygada 1918','Playfair Display','Neucha','Yeseva One','Poiret One','Great Vibes','Marck Script','Unbounded','Viaoda Libre']
// Decorative faces are reserved for the name. Use the paired text face
// for dates and as the default for habit labels.
const pairs={'Yeseva One':'Lora','Poiret One':'Manrope','Great Vibes':'Lora',
 'Marck Script':'Nunito',Unbounded:'Inter','Viaoda Libre':'Lora'}
const titleFont=p=>fonts.includes(p.font)?p.font:'Inter'
const fontOf=p=>pairs[titleFont(p)]||titleFont(p)
const habitFont=p=>fonts.includes(p.habitFont)?p.habitFont:fontOf(p)
const titleWeight=p=>['Inter','Lora','Manrope','Nunito','Playfair Display','Brygada 1918'].includes(titleFont(p))?600:400
function titleSize(p){
 const size=['Great Vibes','Marck Script','Poiret One','Viaoda Libre'].includes(p.font)?42:33.8
 measure.font=titleWeight(p)+' '+size+'px "'+titleFont(p)+'"'
 const available=wide(p.art)?520:p.art===4?880:650
 return Math.min(size,size*available/measure.measureText(p.name).width)
}
const fontsReady=Promise.allSettled(fonts.flatMap(font=>[400,600].map(weight=>
 document.fonts.load(weight+' 16px "'+font+'"','AЯ'))))
const measure=document.createElement('canvas').getContext('2d')
function wrapLabel(label,font,size,available){
 // Bound explicit line breaks so a single pasted label fits on a sheet.
 const parts=label.trim().split(/\n+/)
 if(parts.length>1){
  const blocks=[...parts.slice(0,7),parts.slice(7).join(' ')].filter(Boolean)
  return blocks.flatMap(block=>wrapLabel(block,font,size,available))
 }
 measure.font=size+'px "'+font+'", sans-serif'
 const lines=[]
 let current=''
 for(const word of label.trim().split(/\s+/)){
  if(current&&measure.measureText(current+' '+word).width>available){
   lines.push(current)
   current=''
  }
  if(current)current+=' '
  if(measure.measureText(word).width<=available){current+=word;continue}
  for(const ch of word){
   if(measure.measureText(current+ch).width>available){lines.push(current);current=''}
   current+=ch
  }
 }
 return [...lines,current]
}
function paginate(p){
 const count=period(p).dates.length
 const width=Math.max(count<=7?29:count<=14?25:19,p.rows.some(s=>s.length>26)?28:0)
 const available=9.108*width-14,font=habitFont(p)
 const groups=[[]],total=416.6,minRow=total/12
 let remaining=total
 for(const label of p.rows){
  const lines=wrapLabel(label,font,12,available)
  const height=Math.max(minRow,lines.length*12*1.2+4)
  if(height>remaining+.001){
   groups.push([])
   remaining=total
  }
  groups.at(-1).push({label,height,lines,size:12})
  remaining-=height
 }
 return groups.map((rows,index)=>{
  let spare=total-rows.reduce((sum,row)=>sum+row.height,0)
  while(rows.length<6&&spare>=minRow-.001){
   rows.push({padding:true,label:'',height:minRow,lines:[''],size:12})
   spare-=minRow
  }
  let y=230
  for(const row of rows){
   row.height+=spare/rows.length
   row.y=y
   y+=row.height
   for(let n=147;n>120;n-=3){
    const lines=wrapLabel(row.label,font,n/10,available)
    if(lines.length*n/10*1.2+4<=row.height){
     row.lines=lines
     row.size=n/10
     break
    }
   }
  }
  return {...p,width,printedRows:rows,folio:groups.length>1?' · '+(index+1)+'/'+groups.length:''}
 })
}

// Use opaque tints so the table border never shows through a badge.
function weekPalette(p){
 const channels=colors[p.color].slice(1).match(/../g).map(hex=>parseInt(hex,16))
 const mix=(weight,base)=>'rgb('+channels.map(c=>Math.round(c*weight+base*(1-weight))).join(',')+')'
 return {background:mix(.16,255),text:mix(.80,0)}
}
// ISO weeks start on Monday and belong to the year of their Thursday.
function weekNumber(date){
 const thursday=new Date(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate()))
 thursday.setUTCDate(thursday.getUTCDate()+3-(thursday.getUTCDay()+6)%7)
 return 1+Math.floor((thursday-Date.UTC(thursday.getUTCFullYear(),0,1))/604800000)
}
function calendarBands(dates,width,showWeeks){
 const dx=910.8*(1-width/100)/dates.length
 const months=[]
 const weeks=[]
 dates.forEach((date,i)=>{
  if(!i||date.getDate()===1)months.push({date,start:i,count:0})
  months.at(-1).count++
  if(showWeeks&&date.getDay()===1)weeks.push({start:i,number:weekNumber(date)})
 })
 for(const group of months){
  const space=dx*group.count
  const month=space<29?'2-digit':space<95?'short':'long'
  group.label=group.date.toLocaleDateString(language,{month}).replace(/\.$/,'')
 }
 return {months,weeks}
}
