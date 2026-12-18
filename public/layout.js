// Measure in a 1000-unit A4 landscape layout. 12 units print at 10.1 pt.
const fonts=['Inter','Lora','Nunito','Manrope']
const fontOf=p=>fonts.includes(p.font)?p.font:'Inter'
const fontsReady=Promise.allSettled(fonts.flatMap(font=>[400,600].map(weight=>
 document.fonts.load(weight+' 16px '+font,'AЯ'))))
const measure=document.createElement('canvas').getContext('2d')
function wrapLabel(label,font,size,available){
 // Bound explicit line breaks so a single pasted label fits on a sheet.
 const parts=label.trim().split(/\n+/)
 if(parts.length>1){
  const blocks=[...parts.slice(0,7),parts.slice(7).join(' ')].filter(Boolean)
  return blocks.flatMap(block=>wrapLabel(block,font,size,available))
 }
 measure.font=size+'px '+font+', sans-serif'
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
 const available=9.108*width-14,font=fontOf(p)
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
