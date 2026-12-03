// Preserve the existing table column widths and repeated print header on continuation pages.
class QuoteTableHeaders extends Paged.Handler {
 layout(rendered){
  const original=this.chunker.source?.querySelector('table');if(!original)return;
  rendered.querySelectorAll('table').forEach(table=>{
   if(!table.querySelector('colgroup')&&original.querySelector('colgroup'))table.prepend(original.querySelector('colgroup').cloneNode(true));
   if(!table.tHead&&original.tHead){const header=original.tHead.cloneNode(true);const group=table.querySelector('colgroup');if(group)group.after(header);else table.prepend(header);}
  });
 }
}
Paged.registerHandlers(QuoteTableHeaders);
function loadScript(src){return new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=src;script.onload=resolve;script.onerror=reject;document.head.appendChild(script)})}
async function loadPdfTools(){await Promise.all([loadScript('vendor/pdf-lib.min.js'),loadScript('vendor/fontkit.min.js')]);await loadScript('vendor/font-subset.v36.js');await loadScript('pdf-export.v36.js')}
const host=document.getElementById('pages');let pages=[],current=0,revision=0,rendering=false,hasRendered=false,focusRef=null;
const tell=data=>parent.postMessage({quotePreview:true,revision,...data},location.origin);
function selectPage(index){if(!hasRendered)return;current=Math.max(0,Math.min(index,pages.length-1));pages.forEach((p,n)=>p.classList.toggle('current-page',n===current));tell({type:'page',index:current,total:pages.length})}
function highlight(ref){focusRef=ref;if(!hasRendered)return;host.querySelectorAll('.preview-highlight').forEach(el=>el.classList.remove('preview-highlight'));if(ref){const targets=Array.from(host.querySelectorAll('[data-quote-ref]')).filter(el=>el.dataset.quoteRef===ref);targets.forEach(el=>el.classList.add('preview-highlight'));if(targets[0]){const index=pages.indexOf(targets[0].closest('.pagedjs_page'));if(index>=0)selectPage(index)}}}
async function render(job){
 if(rendering||hasRendered)return;rendering=true;revision=job.revision;current=job.index||0;let cssUrl;
 try{
  cssUrl=URL.createObjectURL(new Blob([job.css],{type:'text/css'}));const previewer=new Paged.Previewer();await previewer.preview(job.html,[cssUrl],host);pages=Array.from(host.querySelectorAll('.pagedjs_page'));if(!pages.length)throw new Error('No preview pages');pages.forEach(quoteTableRules.draw);if(job.exportPdf){await loadPdfTools();const data=await exportQuotePages(pages,job.title);parent.postMessage({quotePreview:true,type:'pdf',revision,data:data.buffer},location.origin,[data.buffer]);return}host.dataset.ready='true';hasRendered=true;selectPage(current);highlight(focusRef);tell({type:'rendered',index:current,total:pages.length});
 }catch(error){tell({type:'error',message:error.message})}finally{rendering=false;if(cssUrl)URL.revokeObjectURL(cssUrl)}
}
addEventListener('message',e=>{if(e.source!==parent||e.origin!==location.origin||!e.data?.quotePreview)return;const m=e.data;if(m.type==='render')render(m);if(m.type==='select')selectPage(m.index);if(m.type==='focus')highlight(m.ref)});tell({type:'ready'});
