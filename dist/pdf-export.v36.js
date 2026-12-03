(()=>{
 const fontCache=new Map();
 async function bytes(url){if(!fontCache.has(url))fontCache.set(url,fetch(url).then(r=>{if(!r.ok)throw new Error('Font unavailable');return r.arrayBuffer()}));return fontCache.get(url)}
 function color(value){const n=value?.match(/[\d.]+/g)?.map(Number);if(!n||n.length<3||(n.length>3&&n[3]===0))return null;return {color:PDFLib.rgb(n[0]/255,n[1]/255,n[2]/255),opacity:n[3]??1}}
 async function exportPages(pages,title){
  const pdf=await PDFLib.PDFDocument.create();pdf.registerFontkit(fontkit);pdf.setTitle(title||'報價單');pdf.setCreator('報價工作室');
  const points=[...new Set(Array.from(pages.map(p=>p.textContent).join('')).map(c=>c.codePointAt(0)))];
  async function embed(url){const original=await bytes(url);let compact;try{compact=subsetQuoteFont(original,points)}catch(error){console.warn('Font subset failed; using full font',error);compact=original}return pdf.embedFont(compact,{subset:false})}
  const [regular,bold]=await Promise.all([embed('fonts/QuoteSans-Regular.ttf'),embed('fonts/QuoteSans-Bold.ttf')]);const sets=new Map([[regular,new Set(regular.getCharacterSet())],[bold,new Set(bold.getCharacterSet())]]);
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),metricCache=new Map();
  for(const element of pages){
   const box=element.getBoundingClientRect(),page=pdf.addPage([210/25.4*72,297/25.4*72]),sx=page.getWidth()/box.width,sy=page.getHeight()/box.height;
   const elements=[element,...element.querySelectorAll('*')].filter(el=>!el.closest('svg')&&!el.classList.contains('quote-grid-overlay')).map(el=>({el,style:getComputedStyle(el),box:el.getBoundingClientRect()})).filter(x=>x.box.width>0&&x.box.height>0&&x.style.display!=='none'&&x.style.visibility!=='hidden');
   for(const {style,box:r}of elements){const c=color(style.backgroundColor);if(c)page.drawRectangle({x:(r.left-box.left)*sx,y:page.getHeight()-(r.bottom-box.top)*sy,width:r.width*sx,height:r.height*sy,...c})}
   for(const {style,box:r}of elements){
    for(const side of ['Top','Right','Bottom','Left']){const width=parseFloat(style['border'+side+'Width']),c=color(style['border'+side+'Color']);if(!width||!c||['none','hidden'].includes(style['border'+side+'Style']))continue;
     const x1=side==='Right'?r.right-width/2:side==='Left'?r.left+width/2:r.left,x2=side==='Right'||side==='Left'?x1:r.right;
     const y1=side==='Top'?r.top+width/2:side==='Bottom'?r.bottom-width/2:r.top,y2=side==='Top'||side==='Bottom'?y1:r.bottom;
     page.drawLine({start:{x:(x1-box.left)*sx,y:page.getHeight()-(y1-box.top)*sy},end:{x:(x2-box.left)*sx,y:page.getHeight()-(y2-box.top)*sy},thickness:width*(side==='Top'||side==='Bottom'?sy:sx),...c});
    }
   }
   const walker=document.createTreeWalker(element,NodeFilter.SHOW_TEXT),range=document.createRange();let node;
   while(node=walker.nextNode()){
    if(!node.textContent||node.parentElement.closest('svg,.quote-grid-overlay'))continue;const style=getComputedStyle(node.parentElement);if(style.display==='none'||style.visibility==='hidden')continue;
    const c=color(style.color);if(!c)continue;const size=parseFloat(style.fontSize),font=Number(style.fontWeight)>=600?bold:regular,fontKey=`${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    if(!metricCache.has(fontKey)){ctx.font=fontKey;const m=ctx.measureText('Mg國');metricCache.set(fontKey,m.fontBoundingBoxAscent??size*.88)}const ascent=metricCache.get(fontKey);
    for(let offset=0;offset<node.textContent.length;){const point=node.textContent.codePointAt(offset),char=String.fromCodePoint(point),length=char.length;range.setStart(node,offset);range.setEnd(node,offset+length);offset+=length;if(/[\n\r\t]/.test(char))continue;const r=range.getBoundingClientRect();if(!r.width||!r.height||r.bottom<box.top||r.top>box.bottom)continue;if(sets.get(font).has(point)){page.drawText(char,{x:(r.left-box.left)*sx,y:page.getHeight()-(r.top-box.top+ascent)*sy,size:size*sy,font,...c})}else{const fallback=document.createElement('canvas');fallback.width=Math.ceil(r.width*3);fallback.height=Math.ceil(r.height*3);const paint=fallback.getContext('2d');paint.scale(3,3);paint.font=fontKey;paint.fillStyle=style.color;paint.fillText(char,0,ascent);const image=await pdf.embedPng(fallback.toDataURL());page.drawImage(image,{x:(r.left-box.left)*sx,y:page.getHeight()-(r.bottom-box.top)*sy,width:r.width*sx,height:r.height*sy})}
    }
   }
   for(const line of quoteTableRules.rules(element))page.drawLine({start:{x:line.x1*sx,y:page.getHeight()-line.y1*sy},end:{x:line.x2*sx,y:page.getHeight()-line.y2*sy},thickness:1*sy,color:PDFLib.rgb(216/255,224/255,218/255)});
  }
  return pdf.save();
 }
 window.exportQuotePages=exportPages;
})();
