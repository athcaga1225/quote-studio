(()=>{
 const stage=document.getElementById('previewStage'),wrapper=document.getElementById('a4Wrapper'),source=document.getElementById('paper'),status=document.getElementById('previewState'),loading=document.getElementById('previewLoading'),retryButton=document.getElementById('retryPreview');
 let frame=document.getElementById('pageFrame'),zoom='fit',index=0,total=1,version=1,displayedVersion=0,debounceTimer,activeRef=null,job=null,sequence=0,lastDocumentKey='';
 const post=(target,data)=>target.contentWindow?.postMessage({quotePreview:true,...data},location.origin);
 const send=data=>{if(displayedVersion)post(frame,data)};
 function fit(){const s=zoom==='actual'?1:Math.max(.01,Math.min((stage.clientWidth-32)/794,(stage.clientHeight-32)/1123));frame.style.transform=`scale(${s})`;wrapper.style.width=794*s+'px';wrapper.style.height=1123*s+'px';stage.classList.toggle('is-actual',zoom==='actual');stage.setAttribute('aria-label',zoom==='actual'?'A4 頁面預覽，可按住拖曳或使用方向鍵捲動':'A4 頁面預覽')}
 new ResizeObserver(fit).observe(stage);
 function setZoom(value){stopPan();zoom=value;document.getElementById('fitPage').setAttribute('aria-pressed',value==='fit');document.getElementById('actualSize').setAttribute('aria-pressed',value==='actual');stage.scrollTop=stage.scrollLeft=0;fit()}
 // A transparent surface receives pointer events above the iframe at actual size.
 const panSurface=document.createElement('div');panSurface.className='preview-pan-surface';panSurface.setAttribute('aria-hidden','true');panSurface.title='按住拖曳以移動預覽';wrapper.appendChild(panSurface);
 let pan=null;
 function stopPan(){if(!pan)return;const id=pan.id;pan=null;stage.classList.remove('is-panning');if(stage.hasPointerCapture(id))stage.releasePointerCapture(id)}
 stage.addEventListener('pointerdown',e=>{
  if(zoom!=='actual'||e.button!==0||!e.isPrimary)return;
  pan={id:e.pointerId,x:e.clientX,y:e.clientY,left:stage.scrollLeft,top:stage.scrollTop};stage.setPointerCapture(e.pointerId);stage.classList.add('is-panning');e.preventDefault();stage.focus({preventScroll:true});
 });
 stage.addEventListener('pointermove',e=>{if(!pan||e.pointerId!==pan.id)return;stage.scrollLeft=pan.left+pan.x-e.clientX;stage.scrollTop=pan.top+pan.y-e.clientY;e.preventDefault()},{passive:false});
 stage.addEventListener('pointerup',stopPan);stage.addEventListener('pointercancel',stopPan);stage.addEventListener('lostpointercapture',stopPan);addEventListener('blur',stopPan);addEventListener('keydown',e=>{if(e.key==='Escape')stopPan()});
 document.getElementById('fitPage').onclick=()=>setZoom('fit');document.getElementById('actualSize').onclick=()=>setZoom('actual');
 function controls(){document.getElementById('pageCount').textContent=`${index+1} / ${total}`;document.querySelector('.pagination').hidden=total<=1;document.getElementById('previousPage').disabled=index===0;document.getElementById('nextPage').disabled=index>=total-1}
 document.getElementById('previousPage').onclick=()=>send({type:'select',index:index-1});document.getElementById('nextPage').onclick=()=>send({type:'select',index:index+1});
 function paperCss(){
  const sheet=Array.from(document.styleSheets).find(s=>s.href?.includes('style.v22.css'));
  const keep=selector=>/^(?:\.paper\b|\.doc-|\.quote-table\b|\.totals\b|\.total-line\b|\.grand\b|#paper\b|\.brand-separator\b)/.test(selector.trim());
  let css='*{box-sizing:border-box}body{margin:0;color:#203535;font-family:"Noto Sans CJK TC","PingFang TC","Microsoft JhengHei",Arial,sans-serif;font-size:16px}';
  function add(rules){for(const rule of rules){if(rule.type===CSSRule.PAGE_RULE)css+=rule.cssText;else if(rule.type===CSSRule.STYLE_RULE){const selectors=rule.selectorText.split(',').filter(keep);if(selectors.length)css+=selectors.join(',')+'{'+rule.style.cssText+'}'}else if(rule.type===CSSRule.MEDIA_RULE&&rule.conditionText==='print')add(rule.cssRules)}}
  add(sheet.cssRules);return css+'@page{size:210mm 297mm}';
 }
 const css=paperCss();
 function markedSource(){
  const clone=source.cloneNode(true),table=clone.querySelector('table'),cols=document.createElement('colgroup');[19,34,10,20,17].forEach(width=>{const col=document.createElement('col');col.style.width=width+'%';cols.appendChild(col)});table.prepend(cols);
  const mark=(el,ref)=>{if(el)el.dataset.quoteRef=ref};mark(clone.querySelector('h3'),'title');mark(clone.querySelector('.doc-date'),'date');const info=clone.querySelector('.doc-info');['customer','phone','contact','mobile','email','address'].forEach((k,n)=>mark(info.children[n],k));const footer=clone.querySelector('.doc-footer .doc-info');['sender','senderMobile','senderEmail','date'].forEach((k,n)=>mark(footer.children[n],k));mark(clone.querySelector('.doc-notes'),'notes');clone.querySelectorAll('tbody tr').forEach((row,n)=>{['group','content','qty','size','price'].forEach((k,c)=>mark(row.children[c],`item-${n}-${k}`));if(state.items[n]?.group)mark(row.children[0],'group-'+state.items[n].groupId)});return clone.outerHTML;
 }
 function toolbar(){document.getElementById('currentTitle').textContent=document.querySelector('[data-field="title"]')?.value||'報價單'}
 function documentKey(){return source.innerHTML+'|'+state.items.map(i=>i.groupId).join(',')}
 function disposeJob(){if(job){clearTimeout(job.watchdog);job.frame.remove();job=null}}
 function recover(failed){
  if(job!==failed)return;const attempt=failed.attempt;disposeJob();
  if(attempt===0){status.textContent='正在重試…';launch(1)}else{status.textContent='預覽更新失敗';retryButton.hidden=false;if(!displayedVersion){loading.hidden=false;loading.textContent='預覽暫時無法完成，請按「重試預覽」。'}}
 }
 function launch(attempt=0){
  clearTimeout(debounceTimer);disposeJob();toolbar();status.textContent=attempt?'正在重試…':'更新中…';retryButton.hidden=true;
  const candidate=document.createElement('iframe');candidate.className='a4-page';candidate.title='報價預覽處理中';candidate.tabIndex=-1;candidate.setAttribute('aria-hidden','true');candidate.style.position='fixed';candidate.style.left='-10000px';candidate.style.top='-10000px';candidate.style.visibility='hidden';
  const current={frame:candidate,version,html:markedSource(),attempt,started:false,watchdog:null};job=current;
  current.watchdog=setTimeout(()=>recover(current),12000);
  candidate.addEventListener('load',()=>begin(current));candidate.src='preview.v22.html?render='+ ++sequence;wrapper.appendChild(candidate);
 }
 function begin(current){if(job!==current||current.started||current.version!==version)return;current.started=true;post(current.frame,{type:'render',html:current.html,css,revision:current.version,index})}
 function changed(){
  toolbar();const key=documentKey();if(key===lastDocumentKey)return;lastDocumentKey=key;version++;disposeJob();status.textContent='更新中…';retryButton.hidden=true;clearTimeout(debounceTimer);debounceTimer=setTimeout(()=>launch(),180);
 }
 new MutationObserver(changed).observe(source,{childList:true,subtree:true});
 addEventListener('message',e=>{
  if(e.origin!==location.origin||!e.data?.quotePreview)return;const m=e.data;
  if(handlePdfMessage(e,m))return;
  if(job&&e.source===job.frame.contentWindow){
   const current=job;if(m.type==='ready'){begin(current);return}
   if(m.type==='error'){recover(current);return}
   if(m.type==='rendered'&&m.revision===version&&m.revision===current.version){
    clearTimeout(current.watchdog);const old=frame;frame=current.frame;frame.id='pageFrame';frame.title='A4 報價單';frame.removeAttribute('aria-hidden');frame.removeAttribute('tabindex');old.remove();['position','left','top','visibility'].forEach(property=>frame.style.removeProperty(property));job=null;displayedVersion=m.revision;total=Math.max(1,m.total);index=Math.min(index,total-1);wrapper.style.visibility='visible';loading.hidden=true;status.textContent='';retryButton.hidden=true;stage.dataset.previewRevision=String(displayedVersion);controls();fit();send({type:'select',index});if(activeRef)send({type:'focus',ref:activeRef});
   }
   return;
  }
  if(e.source===frame.contentWindow&&m.type==='page'&&m.revision===displayedVersion){index=m.index;total=Math.max(1,m.total);controls()}
 });
 document.querySelector('.form-panel').addEventListener('focusin',e=>{const el=e.target;activeRef=el.dataset.groupName?'group-'+el.dataset.groupName:el.dataset.field||(el.id==='notes'?'notes':el.dataset.prop?`item-${el.closest('.item').dataset.index}-${el.dataset.prop}`:null);send({type:'focus',ref:activeRef})});
 document.querySelector('.form-panel').addEventListener('focusout',()=>{activeRef=null;send({type:'focus',ref:null})});
  const pdfButton=document.getElementById('exportTop');let pdfJob=null,pdfBusy=false;
 function handlePdfMessage(e,m){
  if(!pdfJob||e.source!==pdfJob.frame.contentWindow)return false;const task=pdfJob;
  if(m.type==='ready'){startPdf(task);return true}
  if(m.type==='pdf'){clearTimeout(task.timer);task.frame.remove();pdfJob=null;task.resolve(m.data);return true}
  if(m.type==='error'){clearTimeout(task.timer);task.frame.remove();pdfJob=null;task.reject(new Error(m.message||'PDF generation failed'));return true}
  return true;
 }
 function startPdf(task){if(pdfJob!==task||task.started)return;task.started=true;post(task.frame,{type:'render',html:task.html,css,revision:version,index:0,exportPdf:true,title:state.title})}
 function createPdf(){return new Promise((resolve,reject)=>{
  const iframe=document.createElement('iframe');iframe.className='a4-page';iframe.title='PDF 產生中';iframe.setAttribute('aria-hidden','true');Object.assign(iframe.style,{position:'fixed',left:'-10000px',top:'-10000px',visibility:'hidden'});
  const task={frame:iframe,html:markedSource(),resolve,reject,started:false,timer:null};pdfJob=task;task.timer=setTimeout(()=>{if(pdfJob===task){iframe.remove();pdfJob=null;reject(new Error('PDF generation timed out'))}},60000);iframe.addEventListener('load',()=>startPdf(task));iframe.src='preview.v22.html?pdf='+ ++sequence;wrapper.appendChild(iframe);
 })}
 window.saveQuotePDF=async()=>{
  if(pdfBusy)return;pdfBusy=true;const label=pdfButton.textContent;pdfButton.disabled=true;pdfButton.textContent='產生 PDF…';
  const title=(state.title||'報價單').replace(/[\\/<>:"|?*]/g,'_').slice(0,120),name=title+'_'+(state.date||new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()))+'.pdf';
  try{
   let handle=null;
   if(typeof window.showSaveFilePicker==='function'){
    try{handle=await window.showSaveFilePicker({suggestedName:name,types:[{description:'PDF 文件',accept:{'application/pdf':['.pdf']}}]})}catch(error){if(error.name==='AbortError')return;if(error.name!=='SecurityError')throw error}
   }
   const data=await createPdf(),blob=new Blob([data],{type:'application/pdf'});
   if(handle){const writer=await handle.createWritable();await writer.write(blob);await writer.close();toast('PDF 已另存新檔')}
   else{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);toast('PDF 已下載')}
  }catch(error){console.error('PDF export:',error);toast('PDF 產生失敗，請再試一次。')}
  finally{pdfBusy=false;pdfButton.disabled=false;pdfButton.textContent=label}
 };

 retryButton.onclick=()=>launch();lastDocumentKey=documentKey();toolbar();fit();launch();
})();
