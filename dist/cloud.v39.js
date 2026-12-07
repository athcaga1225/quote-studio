(()=>{
 const owner='athcaga357@gmail.com',queueKey='quote-studio-cloud-pending-v1',button=document.getElementById('cloudLogin'),status=document.getElementById('cloudStatus'),importButton=document.getElementById('cloudImport');let pending={},user=null,db=null,api=null,flushing=false,stop=null,revision=0,cloudIds=new Set();
 try{pending=JSON.parse(localStorage.getItem(queueKey)||'{}')||{}}catch{}
 const legacy=window.getReceivables().map(r=>({...r}));
 function stash(){localStorage.setItem(queueKey,JSON.stringify(pending))}
 function error(e){console.error('Cloud sync:',e);status.textContent=['auth/configuration-not-found','auth/operation-not-allowed'].includes(e.code)?'請先在 Firebase 啟用 Google 登入':e.code==='auth/unauthorized-domain'?'請將 athcaga1225.github.io 加入 Firebase 授權網域':e.code==='permission-denied'?'尚未取得資料權限，請發布 Firestore 安全規則':'同步失敗，紀錄保留在本機，稍後重試';if(e.code?.startsWith('auth/'))toast(status.textContent)}
 async function flush(){if(!user||!db||flushing)return;flushing=true;let failed=false;const uid=user.uid;
  try{for(const [id,value]of Object.entries({...pending})){if(user?.uid!==uid)break;await api.setDoc(api.doc(db,'owners',uid,'receivables',id),value);if(JSON.stringify(pending[id])===JSON.stringify(value)){delete pending[id];stash()}}status.textContent=Object.keys(pending).length?'尚有紀錄等待同步':'已同步至個人雲端'}catch(e){failed=true;error(e)}finally{flushing=false;if(!failed&&user&&Object.keys(pending).length)setTimeout(flush,0)}
 }
 window.receivableCloud={enqueue(rows){try{for(const row of rows)pending[row.id]=row;stash();status.textContent=user?'同步中…':'尚未登入，紀錄暫存本機';void flush()}catch(e){error(e)}}};
 addEventListener('online',()=>void flush());
 importButton.onclick=()=>{window.receivableCloud.enqueue(legacy.filter(r=>!cloudIds.has(r.id)));importButton.hidden=true};
 async function start(){
  const root='https://www.gstatic.com/firebasejs/11.10.0/';
  const [app,authSdk,store]=await Promise.all([import(root+'firebase-app.js'),import(root+'firebase-auth.js'),import(root+'firebase-firestore.js')]);api=store;
  const instance=app.initializeApp({apiKey:'AIzaSyDhw_wN9TL-m1KkemFcJHRr6S5rMOIx8GA',authDomain:'quote-studio-e5764.firebaseapp.com',projectId:'quote-studio-e5764',storageBucket:'quote-studio-e5764.firebasestorage.app',messagingSenderId:'402318849742',appId:'1:402318849742:web:02ac986276e0bc911e429f'});
  const auth=authSdk.getAuth(instance);db=store.getFirestore(instance);
  button.disabled=false;button.onclick=async()=>{try{if(auth.currentUser){await authSdk.signOut(auth);return}const provider=new authSdk.GoogleAuthProvider();provider.setCustomParameters({login_hint:owner,prompt:'select_account'});await authSdk.signInWithPopup(auth,provider)}catch(e){if(e.code!=='auth/popup-closed-by-user')error(e)}};
  authSdk.onAuthStateChanged(auth,async current=>{const ticket=++revision;stop?.();stop=null;user=null;importButton.hidden=true;
   if(!current){button.textContent='Google 登入';status.textContent='尚未登入，紀錄暫存本機';return}
   if(current.email?.toLowerCase()!==owner||!current.emailVerified){status.textContent='僅限指定的 Google 帳號使用';await authSdk.signOut(auth);return}
   user=current;button.textContent='登出';status.textContent='連接個人雲端…';
   stop=store.onSnapshot(store.collection(db,'owners',current.uid,'receivables'),snapshot=>{if(ticket!==revision)return;const cloud=snapshot.docs.map(d=>d.data());cloudIds=new Set(cloud.map(r=>r.id));const merged=new Map(cloud.map(r=>[r.id,r]));for(const r of Object.values(pending))merged.set(r.id,r);window.applyCloudReceivables([...merged.values()]);importButton.hidden=!legacy.some(r=>!merged.has(r.id));status.textContent=Object.keys(pending).length?'同步中…':'已同步至個人雲端';void flush()},error);
   void flush();
  });
 }
 button.disabled=true;start().catch(e=>{error(e);status.textContent='雲端服務暫時無法載入，紀錄保留在本機'});
})();
