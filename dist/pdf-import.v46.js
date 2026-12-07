(()=>{
 const open=document.getElementById('importPdf'),file=document.getElementById('importPdfFile'),form=document.getElementById('importPdfForm'),message=document.getElementById('importPdfMessage');let id=null,busy=false;
 const fields={title:document.getElementById('importTitle'),customer:document.getElementById('importCustomer'),date:document.getElementById('importDate'),total:document.getElementById('importTotal')};
 const normalize=s=>String(s||'').replace(/\s/g,'').replace(/報價單$/,'');
 function duplicate(entry){return window.getReceivables().some(r=>r.id===entry.id||(normalize(r.title)===normalize(entry.title)&&normalize(r.customer)===normalize(entry.customer)&&r.date===entry.date&&r.total===entry.total))}
 open.onclick=()=>file.click();document.getElementById('cancelPdfImport').onclick=()=>{form.hidden=true;id=null;file.value=''};
 file.onchange=async()=>{
  const selected=file.files[0];if(!selected||busy)return;if(selected.size>32*1024*1024){toast('請選擇 32MB 以下的 PDF');file.value='';return}
  busy=true;open.disabled=true;form.hidden=true;message.textContent='正在讀取 PDF…';let task;
  try{
   const data=await selected.arrayBuffer(),hash=await crypto.subtle.digest('SHA-256',data);id='pdf-'+Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
   if(window.getReceivables().some(r=>r.id===id)){message.textContent='這份 PDF 已匯入，不會重複新增。';return}
   for(const el of Object.values(fields))el.value='';fields.title.value=selected.name.replace(/\.pdf$/i,'').replace(/[_-]\d{4}-\d{2}-\d{2}$/,'');
   const lib=await import('./vendor/pdf-import-lib.v46.mjs');lib.GlobalWorkerOptions.workerSrc=new URL('vendor/pdf-import-worker.v46.mjs',location.href).href;
   task=lib.getDocument({data:new Uint8Array(data),isEvalSupported:false});const pdf=await task.promise;if(pdf.numPages>50)throw new Error('PDF 超過 50 頁，請手動確認欄位');const lines=[];
   for(let n=1;n<=pdf.numPages;n++){const page=await pdf.getPage(n),text=await page.getTextContent(),rows=[];for(const item of text.items){if(!item.str)continue;let row=rows.find(r=>Math.abs(r.y-item.transform[5])<3);if(!row){row={y:item.transform[5],items:[]};rows.push(row)}row.items.push(item)}rows.sort((a,b)=>b.y-a.y);for(const row of rows)lines.push(row.items.sort((a,b)=>a.transform[4]-b.transform[4]).map(i=>i.str).join(''))}
   const text=lines.join('\n'),title=lines.slice(0,12).find(l=>l.replace(/\s/g,'').includes('報價單')&&!l.replace(/\s/g,'').startsWith('報價日期'));if(title)fields.title.value=title.replace(/報\s*價\s*日\s*期.*$/,'').replace(/(?<=[\u3400-\u9fff])\s+(?=[\u3400-\u9fff\d])/g,'').replace(/(?<=\d)\s+(?=[\u3400-\u9fff])/g,'').trim();
   const customer=text.match(/客戶名稱\s*[：:]\s*([^\n]*?)(?=電話\s*[：:]|$)/m);if(customer)fields.customer.value=customer[1].trim();
   const date=text.match(/(20\d{2})\s*[\/．.\-]\s*(\d{1,2})\s*[\/．.\-]\s*(\d{1,2})/);if(date)fields.date.value=`${date[1]}-${date[2].padStart(2,'0')}-${date[3].padStart(2,'0')}`;
   const total=text.match(/(?:報價總額|報價總值|總金額|合計)\s*(?:NT\$|新臺幣)?\s*([\d,]+(?:\.\d+)?)/);if(total)fields.total.value=total[1].replaceAll(',','');
   message.textContent=lines.length?'已辨識，請核對四個欄位，尤其是總額，再確認匯入。':'這份 PDF 沒有可辨識的文字，請手動填寫欄位。';form.hidden=false;
  }catch(error){console.error('PDF import:',error);message.textContent='無法完整辨識 PDF，請手動核對並填寫欄位；不會自動新增。';form.hidden=false}
  finally{if(task)await task.destroy().catch(()=>{});busy=false;open.disabled=false;file.value=''}
 };
 form.onsubmit=e=>{e.preventDefault();if(!id||busy||!form.reportValidity())return;const total=Number(fields.total.value),entry={id,title:fields.title.value.trim(),customer:fields.customer.value.trim(),date:fields.date.value,total,paid:false};if(!entry.title||!Number.isFinite(total)||total<0)return;if(duplicate(entry)){message.textContent='清單已有相同報價，未重複匯入。';return}if(window.importReceivable(entry)){form.hidden=true;id=null;message.textContent='已加入未收款清單。登入時會同步至個人雲端。';toast('PDF 報價紀錄已匯入')}};
})();
