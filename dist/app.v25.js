const template={title:'嬌聯雙11報價單',date:'2026-11-09',customer:'悅鳴數位廣告有限公司',contact:'毛毛',phone:'',mobile:'',address:'',email:'',sender:'',senderMobile:'',senderEmail:'',notes:'',mode:'line',items:[['第1次直播','板1,2,3,4,7（板8共用設計）',5,'A3+A2*1',10000],['','板5,板6（換產品,顏色,文字）',2,'A3',2000],['','預告視覺',1,'1：1',2000],['','預告視覺resize',1,'9：16',750],['第2次直播','蘇菲板1–板2＋resize*2',3,'A3+A2*1',5500],['','預告視覺圖（蘇菲換顏色,人物）',2,'1：1',1500],['','預告視覺resize',1,'9：16',750]].map(([group,content,qty,size,price])=>({group,content,qty,size,price}))};
const key='yueming-quote-v1';let state=structuredClone(template);try{let saved=JSON.parse(localStorage.getItem(key));if(saved&&Array.isArray(saved.items)&&saved.items.every(x=>typeof x==='object'&&x))state={...state,...saved}}catch(e){}const $=id=>document.getElementById(id);const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const money=n=>Math.round(n).toLocaleString('en-US');const numeric=v=>Math.max(0,Number(v)||0);const amount=i=>Math.round(numeric(i.price)*(state.mode==='unit'?numeric(i.qty):1));
function fields(id,spec){$(id).innerHTML=spec.map(([k,l,t,full])=>`<label class="${full?'full':''}">${l}<input data-field="${k}" type="${t||'text'}" value="${esc(state[k])}" ${k==='title'?'maxlength="100"':''}></label>`).join('')}
function init(){normalizeGroups();if(!hasCollapsePreference){state.groups.slice(1).forEach(g=>collapsedGroups.add(g.id));hasCollapsePreference=true;persistCollapse()}try{localStorage.setItem(key,JSON.stringify(state))}catch{}fields('basicFields',[['title','報價單名稱','text',true],['date','報價日期','date']]);fields('customerFields',[['customer','客戶名稱'],['contact','聯絡人'],['phone','電話','tel'],['mobile','行動電話','tel'],['email','電子郵件','email',true],['address','公司地址','text',true]]);fields('senderFields',[['sender','報價方聯絡人'],['senderMobile','行動電話','tel'],['senderEmail','電子郵件','email',true]]);$('notes').value=state.notes;$('mode').value=state.mode;renderItems();preview()}
let groupSequence=0;
const collapseKey=key+'-group-collapse';
let collapsedGroups=new Set(),hasCollapsePreference=false;
try{const raw=localStorage.getItem(collapseKey);if(raw){const values=JSON.parse(raw);if(Array.isArray(values)){collapsedGroups=new Set(values);hasCollapsePreference=true}}}catch{}
function persistCollapse(){try{localStorage.setItem(collapseKey,JSON.stringify([...collapsedGroups]))}catch{}}
function newGroup(name=''){return {id:'group-'+Date.now().toString(36)+'-'+groupSequence++,name}}
function normalizeGroups(){
 if(!Array.isArray(state.groups)||!state.groups.length){
  state.groups=[];let current;
  state.items.forEach(i=>{if(i.group||!current){current=newGroup(i.group||'');state.groups.push(current)}i.groupId=current.id});
 }
 state.items.forEach(i=>{if(!state.groups.some(g=>g.id===i.groupId)){const g=newGroup(i.group||'');state.groups.push(g);i.groupId=g.id}});
 state.items=state.groups.flatMap(g=>state.items.filter(i=>i.groupId===g.id));
 syncGroupLabels();
}
function syncGroupLabels(){state.groups.forEach(g=>state.items.filter(i=>i.groupId===g.id).forEach((i,n)=>i.group=n===0?g.name:''))}
let menu=null,menuAnchor=null,toastTimer=null,undoAction=null,draggedItem=null;
function groupEntries(id){return state.items.filter(i=>i.groupId===id)}
function grow(el){el.style.height='auto';el.style.height=Math.max(36,el.scrollHeight+2)+'px'}
function focusItem(item,prop='content'){
 if(collapsedGroups.has(item.groupId)){collapsedGroups.delete(item.groupId);persistCollapse();renderItems()}
 const index=state.items.indexOf(item),el=$('items').querySelector(`[data-index="${index}"] [data-prop="${prop}"]`);el?.focus();
}
function updateItemSummaries(){
 $('itemsSummary').textContent=`共 ${state.groups.length} 組 · 合計 ${money(state.items.reduce((sum,i)=>sum+amount(i),0))} 元`;
 $('items').querySelectorAll('.quote-group').forEach(el=>{
  const g=state.groups.find(g=>g.id===el.dataset.groupId);if(!g)return;
  const name=el.querySelector('.group-name');if(name)name.textContent=g.name||'未命名群組';
  const rows=groupEntries(g.id);el.querySelector('.group-meta').textContent=`${rows.length} 筆 · 小計 ${money(rows.reduce((sum,i)=>sum+amount(i),0))} 元`;
 });
}
function renderItem(i,n){return `<div class="item row-grid" data-index="${n}" role="group" aria-label="第${n+1}筆報價項目">
 <button type="button" class="row-handle" data-drag="${n}" draggable="false" tabindex="-1" aria-label="拖曳排序第${n+1}筆項目" title="拖曳以排序或移至其他群組">⠿</button>
 <div class="row-cell cell-content"><textarea class="row-field" data-prop="content" rows="1" aria-label="第${n+1}筆內容" placeholder="輸入內容">${esc(i.content)}</textarea></div>
 <div class="row-cell cell-qty" data-label="數量"><input class="row-field" data-prop="qty" type="number" min="0" step="any" aria-label="第${n+1}筆數量" value="${numeric(i.qty)}"></div>
 <div class="row-cell cell-size" data-label="尺寸"><input class="row-field" data-prop="size" aria-label="第${n+1}筆尺寸" placeholder="尺寸" value="${esc(i.size)}"></div>
 <div class="row-cell cell-price" data-label="${state.mode==='unit'?'單價':'金額'}"><input class="row-field" data-prop="price" inputmode="decimal" aria-label="第${n+1}筆金額" value="${money(numeric(i.price))}"></div>
 <button type="button" class="row-more" data-item-menu="${n}" tabindex="-1" aria-label="第${n+1}筆項目選單" aria-haspopup="menu">⋯</button></div>`}
function renderItems(){
 if(document.activeElement?.closest('#items'))document.activeElement.blur();
 closeMenu();
 $('items').innerHTML=state.groups.map((g,groupIndex)=>{
  const rows=state.items.map((i,n)=>({i,n})).filter(x=>x.i.groupId===g.id),open=!collapsedGroups.has(g.id);
  return `<section class="quote-group" data-group-id="${esc(g.id)}"><div class="group-header">
  <button type="button" class="group-toggle" data-toggle-group="${esc(g.id)}" aria-label="${open?'收合':'展開'}${esc(g.name||'未命名群組')}" aria-expanded="${open}" aria-controls="body-${esc(g.id)}"><span class="group-chevron ${open?'is-open':''}" aria-hidden="true"></span></button>
  <div class="group-title-slot"><button type="button" class="group-rename" data-rename-group="${esc(g.id)}" aria-label="重新命名${esc(g.name||'未命名群組')}"><span class="group-name">${esc(g.name||'未命名群組')}</span><span class="rename-pencil" aria-hidden="true">✎</span></button></div>
  <span class="group-meta">${rows.length} 筆 · 小計 ${money(rows.reduce((sum,x)=>sum+amount(x.i),0))} 元</span>
  <div class="group-order" role="group" aria-label="調整群組順序">
  <button type="button" class="group-move" data-group-move="${esc(g.id)}" data-direction="-1" aria-label="上移${esc(g.name||'未命名群組')}" title="上移群組" ${groupIndex===0?'disabled':''}><svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false"><path d="M4 10L8 6L12 10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
  <button type="button" class="group-move" data-group-move="${esc(g.id)}" data-direction="1" aria-label="下移${esc(g.name||'未命名群組')}" title="下移群組" ${groupIndex===state.groups.length-1?'disabled':''}><svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false"><path d="M4 6L8 10L12 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
  <button type="button" class="group-delete" data-delete-group="${esc(g.id)}" aria-label="刪除${esc(g.name||'未命名群組')}群組" title="刪除群組"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false"><path d="M4 4L12 12M12 4L4 12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button></div>
  <div class="group-body" id="body-${esc(g.id)}" ${open?'':'hidden'}><div class="row-grid row-labels" aria-hidden="true"><span></span><span>內容</span><span>數量</span><span>尺寸</span><span>${state.mode==='unit'?'單價':'金額'}</span><span></span></div>
  <div class="group-rows">${rows.map(({i,n})=>renderItem(i,n)).join('')}</div><button type="button" class="group-add" data-add-to="${esc(g.id)}">＋ 新增項目</button></div></section>`;
 }).join('');updateItemSummaries();requestAnimationFrame(()=>$('items').querySelectorAll('textarea').forEach(grow));
}
function structureChanged(focus){normalizeGroups();renderItems();save();if(focus)focusItem(focus)}
function addItem(groupId){
 const g=state.groups.find(g=>g.id===groupId);if(!g)return;
 const item={groupId:g.id,group:'',content:'',qty:1,size:'',price:0};state.items.push(item);collapsedGroups.delete(g.id);persistCollapse();structureChanged(item);
}
function renameGroup(id){
 closeMenu();const g=state.groups.find(g=>g.id===id),card=Array.from($('items').querySelectorAll('.quote-group')).find(el=>el.dataset.groupId===id);if(!g||!card)return;
 const slot=card.querySelector('.group-title-slot'),originalButton=slot.firstElementChild,input=document.createElement('input');input.className='group-inline-name';input.dataset.groupName=id;input.value=g.name;input.placeholder='群組名稱';input.setAttribute('aria-label','群組名稱');slot.replaceChildren(input);let finished=false;
 const finish=(cancel,restoreFocus=false)=>{if(finished)return;finished=true;if(!cancel)g.name=input.value.trim();slot.replaceChildren(originalButton);originalButton.querySelector('.group-name').textContent=g.name||'未命名群組';originalButton.setAttribute('aria-label','重新命名'+(g.name||'未命名群組'));if(!cancel)save();if(restoreFocus)originalButton.focus()};
 input.addEventListener('blur',()=>finish(false));input.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();e.stopPropagation();finish(e.key==='Escape',true)}});input.focus();input.select();
}
function clearUndo(){clearTimeout(toastTimer);undoAction=null;$('toast').style.display='none'}
function showUndo(text,restore){
 clearUndo();undoAction=restore;const el=$('toast'),message=document.createElement('span'),button=document.createElement('button');message.textContent=text;button.type='button';button.textContent='復原';button.onclick=()=>{const action=undoAction;clearUndo();action?.()};el.replaceChildren(message,button);el.style.display='flex';toastTimer=setTimeout(clearUndo,5000);
}
function deleteItem(item){
 const index=state.items.indexOf(item);if(index<0)return;const group=state.groups.find(g=>g.id===item.groupId),groupIndex=state.groups.indexOf(group),offset=groupEntries(item.groupId).indexOf(item);
 state.items.splice(index,1);structureChanged();
 showUndo('已刪除「'+Array.from(item.content||'未填寫內容').slice(0,10).join('')+'」',()=>{
  if(!state.groups.some(g=>g.id===group.id))state.groups.splice(Math.min(groupIndex,state.groups.length),0,group);
  const siblings=groupEntries(group.id),next=siblings[offset];let at=next?state.items.indexOf(next):siblings.length?state.items.indexOf(siblings[siblings.length-1])+1:state.items.length;
  state.items.splice(at,0,item);structureChanged();
 });
}
function deleteGroup(id){
 const index=state.groups.findIndex(g=>g.id===id);if(index<0)return;const group=state.groups[index],items=groupEntries(id);state.groups.splice(index,1);state.items=state.items.filter(i=>i.groupId!==id);structureChanged();
 showUndo('已刪除「'+Array.from(group.name||'未命名群組').slice(0,10).join('')+'」',()=>{state.groups.splice(Math.min(index,state.groups.length),0,group);state.items.push(...items);structureChanged()});
}
function moveItem(item,groupId,target=null,after=false){
 const old=state.items.indexOf(item);if(old<0||target===item)return;state.items.splice(old,1);item.groupId=groupId;
 let at;if(target){at=state.items.indexOf(target)+(after?1:0)}else{const siblings=groupEntries(groupId);at=siblings.length?state.items.indexOf(siblings[siblings.length-1])+1:state.items.length}
 state.items.splice(Math.max(0,at),0,item);collapsedGroups.delete(groupId);persistCollapse();structureChanged();
}
function closeMenu(restoreFocus=false){menu?.remove();menu=null;if(restoreFocus&&menuAnchor?.isConnected)menuAnchor.focus();menuAnchor=null}
function positionMenu(){if(!menu||!menuAnchor)return;const r=menuAnchor.getBoundingClientRect();menu.style.left=Math.max(8,Math.min(innerWidth-menu.offsetWidth-8,r.right-menu.offsetWidth))+'px';menu.style.top=Math.max(8,Math.min(innerHeight-menu.offsetHeight-8,r.bottom+5))+'px'}
function menuButton(text,action,{danger=false,disabled=false}={}){const b=document.createElement('button');b.type='button';b.role='menuitem';b.textContent=text;b.disabled=disabled;if(danger)b.className='danger';b.onclick=()=>{closeMenu();action()};return b}
function openMenu(anchor,kind,keyValue){
 closeMenu();menuAnchor=anchor;menu=document.createElement('div');menu.className='editor-menu';menu.role='menu';menu.setAttribute('aria-label','項目操作');
 const divider=()=>{const line=document.createElement('div');line.className='menu-divider';line.role='separator';menu.appendChild(line)};
 {
  const item=state.items[Number(keyValue)];if(!item)return;
  menu.append(menuButton('複製這一筆',()=>{const clone=structuredClone(item);state.items.splice(state.items.indexOf(item)+1,0,clone);structureChanged(clone)}));
  const move=menuButton('移動到其他群組 ›',()=>{});move.disabled=state.groups.length<2;move.setAttribute('aria-haspopup','menu');move.onclick=()=>{
   menu.replaceChildren();const back=menuButton('返回項目選單',()=>openMenu(anchor,kind,keyValue));menu.append(back);divider();state.groups.filter(g=>g.id!==item.groupId).forEach(g=>menu.append(menuButton(g.name||'未命名群組',()=>moveItem(item,g.id))));positionMenu();menu.querySelector('button')?.focus();
  };menu.append(move);divider();menu.append(menuButton('刪除',()=>deleteItem(item),{danger:true}));
 }
 document.body.appendChild(menu);positionMenu();menu.querySelector('button:not(:disabled)')?.focus();
}
$('addGroup').onclick=()=>{const g=newGroup('');state.groups.push(g);collapsedGroups.delete(g.id);persistCollapse();structureChanged();renameGroup(g.id)};
$('items').addEventListener('click',e=>{
 const move=e.target.closest('[data-group-move]');if(move){if(!move.disabled)shiftGroup(move.dataset.groupMove,Number(move.dataset.direction));return}
 const toggle=e.target.closest('[data-toggle-group]');if(toggle){const id=toggle.dataset.toggleGroup;if(collapsedGroups.has(id))collapsedGroups.delete(id);else collapsedGroups.add(id);persistCollapse();renderItems();return}
 const rename=e.target.closest('[data-rename-group]');if(rename){renameGroup(rename.dataset.renameGroup);return}
 const add=e.target.closest('[data-add-to]');if(add){addItem(add.dataset.addTo);return}
 const group=e.target.closest('[data-delete-group]');if(group){deleteGroup(group.dataset.deleteGroup);return}
 const item=e.target.closest('[data-item-menu]');if(item)openMenu(item,'item',item.dataset.itemMenu);
});
$('items').addEventListener('focusin',e=>{if(e.target.dataset.prop==='price'){const i=state.items[Number(e.target.closest('.item').dataset.index)];e.target.value=String(numeric(i.price))}});
$('items').addEventListener('focusout',e=>{if(e.target.dataset.prop==='price'){const i=state.items[Number(e.target.closest('.item').dataset.index)];if(i)e.target.value=money(numeric(i.price))}});
$('items').addEventListener('keydown',e=>{
 const t=e.target,row=t.closest('.item');if(!row)return;const n=Number(row.dataset.index),item=state.items[n];
 if((e.key==='F10'&&e.shiftKey)||e.key==='ContextMenu'){e.preventDefault();openMenu(row.querySelector('[data-item-menu]'),'item',String(n));return}
 if(t.dataset.prop==='price'&&e.key==='Enter'){e.preventDefault();const siblings=groupEntries(item.groupId);if(siblings[siblings.length-1]===item)addItem(item.groupId);else focusItem(siblings[siblings.indexOf(item)+1]);}
 if(e.key==='Tab'&&!e.shiftKey&&t.dataset.prop==='price'&&state.items[n+1]){e.preventDefault();focusItem(state.items[n+1])}
 if(e.key==='Tab'&&e.shiftKey&&t.dataset.prop==='content'&&state.items[n-1]){e.preventDefault();focusItem(state.items[n-1],'price')}
});
$('items').addEventListener('contextmenu',e=>{const row=e.target.closest('.item');if(row){e.preventDefault();openMenu(row.querySelector('[data-item-menu]'),'item',row.dataset.index)}});
document.addEventListener('pointerdown',e=>{if(menu&&!menu.contains(e.target)&&!menuAnchor?.contains(e.target))closeMenu()});
document.addEventListener('keydown',e=>{if(!menu)return;if(e.key==='Escape'){e.preventDefault();closeMenu(true)}else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();const buttons=Array.from(menu.querySelectorAll('button:not(:disabled)'));let n=buttons.indexOf(document.activeElement);n=e.key==='Home'?0:e.key==='End'?buttons.length-1:(n+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length;buttons[n]?.focus()}});
let editorWidth=0;new ResizeObserver(entries=>{const width=entries[0].contentRect.width;if(width!==editorWidth){editorWidth=width;requestAnimationFrame(()=>$('items').querySelectorAll('textarea').forEach(grow))}}).observe(document.querySelector('.form-panel'));
document.querySelector('.form-panel').addEventListener('scroll',()=>positionMenu());addEventListener('resize',()=>closeMenu());
let pointerSort=null,dragGhost=null,sortFrame=null;
function clearDrag(){document.querySelectorAll('.is-dragging,.drag-target,.drop-before,.drop-after').forEach(el=>el.classList.remove('is-dragging','drag-target','drop-before','drop-after'))}
function dragTarget(x,y){const el=document.elementFromPoint(x,y),group=el?.closest('#items .quote-group');if(!group)return null;const row=el.closest('.item');return {groupId:group.dataset.groupId,group,row,item:row?state.items[Number(row.dataset.index)]:null,after:row?y>=row.getBoundingClientRect().top+row.getBoundingClientRect().height/2:false}}
function shiftGroup(id,direction){
 const from=state.groups.findIndex(g=>g.id===id),to=from+direction;
 if(from<0||![-1,1].includes(direction)||to<0||to>=state.groups.length)return;
 const [group]=state.groups.splice(from,1);state.groups.splice(to,0,group);structureChanged();
 const card=Array.from($('items').querySelectorAll('.quote-group')).find(el=>el.dataset.groupId===id);
 const next=card?.querySelector(`[data-direction="${direction}"]`);
 (next&&!next.disabled?next:card?.querySelector('.group-toggle'))?.focus({preventScroll:true});
}
function paintDrag(){
 if(!pointerSort||!draggedItem)return;document.querySelectorAll('.drag-target,.drop-before,.drop-after').forEach(el=>el.classList.remove('drag-target','drop-before','drop-after'));
 const target=dragTarget(pointerSort.x,pointerSort.y);target?.group.classList.add('drag-target');if(target?.row&&target.item!==draggedItem)target.row.classList.add(target.after?'drop-after':'drop-before');
 if(dragGhost){dragGhost.style.left=Math.min(innerWidth-180,pointerSort.x+12)+'px';dragGhost.style.top=pointerSort.y+12+'px'}
}
function scrollDuringDrag(){
 if(!pointerSort||!draggedItem)return;const panel=document.querySelector('.form-panel'),r=panel.getBoundingClientRect(),y=pointerSort.y;
 if(y<r.top+42)panel.scrollTop-=12;else if(y>r.bottom-42)panel.scrollTop+=12;paintDrag();sortFrame=requestAnimationFrame(scrollDuringDrag);
}
function endPointerSort(apply){
 if(!pointerSort)return;const current=pointerSort,item=draggedItem,target=apply&&item?dragTarget(current.x,current.y):null;
 if(current.handle.hasPointerCapture(current.id))current.handle.releasePointerCapture(current.id);
 pointerSort=null;draggedItem=null;cancelAnimationFrame(sortFrame);dragGhost?.remove();dragGhost=null;document.body.classList.remove('row-sorting');clearDrag();
 if(target&&item)moveItem(item,target.groupId,target.item,target.after);
}
$('items').addEventListener('pointerdown',e=>{
 const handle=e.target.closest('[data-drag]');if(!handle||e.button!==0)return;e.preventDefault();
 pointerSort={id:e.pointerId,handle,item:state.items[Number(handle.dataset.drag)],startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY};handle.setPointerCapture(e.pointerId);
});
document.addEventListener('pointermove',e=>{
 if(!pointerSort||e.pointerId!==pointerSort.id)return;pointerSort.x=e.clientX;pointerSort.y=e.clientY;
 if(!draggedItem&&Math.hypot(e.clientX-pointerSort.startX,e.clientY-pointerSort.startY)>5){draggedItem=pointerSort.item;closeMenu();pointerSort.handle.closest('.item').classList.add('is-dragging');document.body.classList.add('row-sorting');dragGhost=document.createElement('div');dragGhost.className='row-drag-ghost';dragGhost.textContent=draggedItem.content||'移動項目';document.body.appendChild(dragGhost);sortFrame=requestAnimationFrame(scrollDuringDrag)}
 if(draggedItem){e.preventDefault();paintDrag()}
},{passive:false});
document.addEventListener('pointerup',e=>{if(pointerSort&&e.pointerId===pointerSort.id){pointerSort.x=e.clientX;pointerSort.y=e.clientY;endPointerSort(true)}});
document.addEventListener('pointercancel',()=>endPointerSort(false));addEventListener('blur',()=>endPointerSort(false));
function info(label,value,wide=false){return `<div${wide?' class="info-wide"':''}><b>${label}：</b><span>${esc(value)}</span></div>`}
function preview(){const total=state.items.reduce((s,i)=>s+amount(i),0);$('editorTotal').textContent='NT$ '+money(total);document.title=(state.title||'報價單')+'｜報價工作室';$('paper').innerHTML=`<div class="doc-heading"><div><h3>${esc(state.title||'報價單')}</h3></div></div><div class="doc-info">${info('客戶名稱',state.customer)}${info('電話',state.phone)}${info('聯絡人',state.contact)}${info('行動電話',state.mobile)}${info('電子郵件',state.email,true)}${info('公司地址',state.address,true)}</div><table class="quote-table"><thead><tr><th>項目</th><th>內容</th><th>數量</th><th>尺寸</th><th>金額</th></tr></thead><tbody>${state.items.map(i=>`<tr><td>${esc(i.group)}</td><td>${esc(i.content)}</td><td>${numeric(i.qty)}</td><td>${esc(i.size)}</td><td class="amount"><span class="amount-value">${money(amount(i))}</span></td></tr>`).join('')}</tbody></table><div class="totals"><div class="total-line grand"><span>報價總額</span><span>${money(total)} <small>元</small></span></div></div><div class="doc-footer"><div class="doc-info">${info('聯絡人',state.sender)}${info('行動電話',state.senderMobile)}${info('電子郵件',state.senderEmail)}${info('報價日期',(state.date||'').replaceAll('-',' / '))}</div>${state.notes?`<div class="doc-notes"><strong>備註</strong>${esc(state.notes)}</div>`:''}</div>`}
function save(){syncGroupLabels();updateItemSummaries();delete state.tax;try{localStorage.setItem(key,JSON.stringify(state));$('saveState').textContent='已自動儲存'}catch(e){$('saveState').textContent='無法儲存，請先匯出 PDF'}preview()}
document.addEventListener('input',e=>{
 const t=e.target;
 if(t.dataset.field){state[t.dataset.field]=t.value;save()}
 if(t.dataset.prop){const i=state.items[Number(t.closest('.item').dataset.index)];if(!i)return;i[t.dataset.prop]=['qty','price'].includes(t.dataset.prop)?numeric(t.value.replaceAll(',','')):t.value;if(t.tagName==='TEXTAREA')grow(t);save()}
 if(t.id==='notes'){state.notes=t.value;save()}
});
$('mode').onchange=e=>{state.mode=e.target.value;renderItems();save()};;
function exportPdf(){save();if(window.saveQuotePDF)return window.saveQuotePDF();toast('PDF 功能準備中，請稍後再試。')};$('exportTop').onclick=exportPdf;function toast(t){clearUndo();const el=$('toast');el.textContent=t;el.style.display='block';toastTimer=setTimeout(()=>el.style.display='none',2500)}init();
