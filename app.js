const $=s=>document.querySelector(s),app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const today=()=>new Date().toLocaleDateString('en-CA');
// name: fields. #=number, @=date, ^=month, %=progress 0-100
const M={
'Annual Goals Tracker':'Goal,Category,Deadline@,Progress%',
'Income Streams Overview':'Stream,Type,Status,Monthly target#',
'Monthly Income Projection':'Month^,Stream,Projected#,Actual#',
'Monthly Action Plan':'Action,Month^,Goal',
'Weekly Execution Plan':'Priority,Week of@,Outcome',
'Daily Execution Tracker':'Task,Date@',
'Performance Dashboard':'',
'Finances':'Item,Date@,Income#,Expense#',
'Career':'Application or skill,Next step,Date@',
'Studies':'Course or assignment,Due@,Progress%',
'Side Hustle':'Project,Next step,Progress%',
'Travel':'Destination,Date@,Budget#',
'Health & Wellness':'Habit or workout,Date@,Notes',
'Beauty':'Routine or product,Date@,Notes',
'Personal Growth':'Book or lesson,Takeaway,Progress%',
'Reset Week':'Week of@,Wins,Lessons,Next week focus',
'Calendar':'Event,Date@'};
let sb,uid,S={},sel=today(),cal=new Date(),edit=null,status='';
const key=()=>'gos-'+uid;
const list=s=>Object.entries(S).filter(([,v])=>v.s==s&&!v.x).map(([id,v])=>({id,...v}));
const cache=()=>{try{localStorage.setItem(key(),JSON.stringify(S))}catch(e){}};
function put(id,v){S[id]={...v,t:Date.now()};cache();render();sync()}
let busy,again;
async function sync(){if(busy){again=1;return}busy=1;const me=uid;
 try{let all=[],n=0,r;do{r=await sb.from('items').select('id,doc').order('id').range(n,n+999);if(r.error)throw r.error;all.push(...r.data);n+=1000}while(r.data.length==1000);
  if(me!=uid)return;const remote={};
  all.forEach(({id,doc})=>{remote[id]=doc.t;if(!S[id]||doc.t>S[id].t)S[id]=doc});
  const up=Object.entries(S).filter(([id,v])=>!(remote[id]>=v.t)).map(([id,doc])=>({user_id:me,id,doc}));
  if(up.length){const {error}=await sb.from('items').upsert(up);if(error)throw error}
  status='Synced';cache()}catch(e){status='Saved on this device, not yet synced'}
 finally{busy=0}
 if(!document.activeElement?.matches('input,textarea'))render();else if($('#st'))$('#st').textContent=status;
 if(again){again=0;sync()}}
function fields(s){return M[s].split(',').map(f=>{const c=f.slice(-1),type={'#':'number','@':'date','^':'month','%':'number'}[c];return{n:type?f.slice(0,-1):f,type:type||'text',p:c=='%'}})}
function entries(s,rows){const e=S[edit]?.s==s?S[edit].d:{};
 return `<form id="add" data-s="${s}">${fields(s).map((f,i)=>`<label>${f.n}${f.p?' (0–100)':''}<input name="${f.n}" type="${f.type}" ${f.p?'min="0" max="100"':''} ${f.type=='number'?'step="any"':''} ${i?'':'required'} value="${esc(e[f.n]??(f.type=='date'?sel:''))}"></label>`).join('')}<button>${edit?'Save changes':'Add entry'}</button></form>`+
 (rows.map(r=>`<div class="r ${r.done?'done':''}"><input type="checkbox" aria-label="Done" data-done="${r.id}" ${r.done?'checked':''}><div>${fields(s).filter(f=>r.d[f.n]).map((f,i)=>i?`<br><small>${f.n}: ${esc(r.d[f.n])}</small>${f.p?`<progress max="100" value="${+r.d[f.n]}"></progress>`:''}`:`<b>${esc(r.d[f.n])}</b>`).join('')}</div><button class="o" data-edit="${r.id}">Edit</button><button class="o" data-del="${r.id}">✕</button></div>`).join('')||'<p>Nothing here yet. Add your first entry above.</p>')}
const sum=(s,f)=>list(s).reduce((a,r)=>a+(+r.d[f]||0),0);
function dash(){const bar=(n,v)=>`<p><b>${n}</b> ${v}%<progress max="100" value="${v}"></progress></p>`,pct=(a,b)=>b?Math.round(a/b*100):0;
 const g=list('Annual Goals Tracker'),done=s=>{const l=list(s);return pct(l.filter(r=>r.done).length,l.length)};
 return bar('Annual goals',pct(g.reduce((a,r)=>a+(r.done?100:+r.d.Progress||0),0),g.length*100))+['Monthly Action Plan','Weekly Execution Plan','Daily Execution Tracker'].map(s=>bar(s,done(s))).join('')+
 `<h2>Money</h2><p>Projected income: ${sum('Monthly Income Projection','Projected').toLocaleString()}<br>Actual income: ${sum('Monthly Income Projection','Actual').toLocaleString()}<br>Finance balance: ${(sum('Finances','Income')-sum('Finances','Expense')).toLocaleString()}</p>`}
async function photos(){const box=$('#ph');if(!box)return;const l=list('Photo');if(!l.length)return;
 const {data}=await sb.storage.from('photos').createSignedUrls(l.map(r=>r.d.path),3600);
 if(data)box.innerHTML=data.map((u,i)=>`<div><img src="${esc(u.signedUrl)}" alt="Your photo"><button class="o" data-del="${l[i].id}">Remove</button></div>`).join('')}
function home(){const y=cal.getFullYear(),m=cal.getMonth(),ev=Object.values(S).filter(v=>!v.x).flatMap(v=>[v.d.Date,v.d.Due,v.d.Deadline]);
 let c='SMTWTFS'.split('').map(d=>`<b>${d}</b>`).join('')+'<i></i>'.repeat(new Date(y,m,1).getDay());
 for(let i=1;i<=new Date(y,m+1,0).getDate();i++){const d=new Date(y,m,i).toLocaleDateString('en-CA');c+=`<button class="o ${d==sel?'on':''} ${d==today()?'t':''}" data-day="${d}">${i}${ev.includes(d)?'•':''}</button>`}
 return `<h1>MY 2027<br>GrowthOS</h1><div class="g">${Object.keys(M).filter(k=>k!='Calendar').map(k=>`<a class="f" href="#${encodeURIComponent(k)}">${k}</a>`).join('')}</div>
 <h2><button class="o" data-month="-1">‹</button> ${cal.toLocaleDateString(undefined,{month:'long',year:'numeric'})} <button class="o" data-month="1">›</button></h2><div class="c">${c}</div>
 <h2>Events on ${sel}</h2>${entries('Calendar',list('Calendar').filter(r=>r.d.Date==sel))}
 <h2>Vision photos</h2><label>Upload a photo<input type="file" id="file" accept="image/*"></label><div class="ph" id="ph"></div>
 <p><button class="o" id="out">Log out</button></p>`}
function render(){if(!uid)return;const s=decodeURIComponent(location.hash.slice(1));
 app.innerHTML=(M[s]!=null&&s!='Calendar'?`<a href="#">Back to home</a><h1>${s}</h1>`+(s=='Performance Dashboard'?dash():entries(s,list(s))):home())+`<p id="st" role="status">${status}</p>`;photos()}
function login(msg=''){app.innerHTML=`<h1>MY 2027<br>GrowthOS</h1><form id="auth"><label>Email<input name="email" type="email" required></label><label>Password<input name="pw" type="password" minlength="8" required></label><button value="in">Log in</button><button class="o" value="up">Create account</button></form><p role="alert">${esc(msg)}</p>`}
app.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f));
 if(f.id=='auth'){const c={email:d.email,password:d.pw},r=e.submitter?.value=='up'?await sb.auth.signUp(c):await sb.auth.signInWithPassword(c);
  if(r.error)login(r.error.message);else if(!r.data.session)login('Check your email to confirm your account, then log in.');return}
 const id=edit||crypto.randomUUID();edit=null;put(id,{s:f.dataset.s,d,done:S[id]?.done})});
app.addEventListener('click',async e=>{const b=e.target.closest('button,input');if(!b)return;const a=b.dataset;
 if(a.done)put(a.done,{...S[a.done],done:b.checked});
 if(a.del&&confirm('Delete this?')){const v=S[a.del];if(v.s=='Photo')await sb.storage.from('photos').remove([v.d.path]);put(a.del,{...v,x:1})}
 if(a.edit){edit=a.edit;render();scrollTo(0,0)}
 if(a.day){sel=a.day;edit=null;render()}
 if(a.month){cal=new Date(cal.getFullYear(),cal.getMonth()+ +a.month,1);render()}
 if(b.id=='out'){await sync();if(status!='Synced'&&!confirm('Unsynced changes stay on this device. Log out?'))return;if(status=='Synced')localStorage.removeItem(key());await sb.auth.signOut()}});
app.addEventListener('change',async e=>{if(e.target.id!='file'||!e.target.files[0])return;
 try{const img=await createImageBitmap(e.target.files[0]),k=Math.min(1,1200/Math.max(img.width,img.height)),c=document.createElement('canvas');
 c.width=img.width*k;c.height=img.height*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);
 const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.8)),path=uid+'/'+crypto.randomUUID()+'.jpg';
 const {error}=await sb.storage.from('photos').upload(path,blob);if(error)throw error;put(crypto.randomUUID(),{s:'Photo',d:{path}})}
 catch(x){alert('Photo not uploaded. Check your connection and try a JPG or PNG.')}});
addEventListener('hashchange',()=>{edit=null;render();scrollTo(0,0)});
addEventListener('online',()=>uid&&sync());
document.addEventListener('visibilitychange',()=>!document.hidden&&uid&&sync());
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
if(!SUPABASE_URL||!SUPABASE_KEY)app.innerHTML='<h1>One step left</h1><p>Add your Supabase URL and key to config.js. See README.txt.</p>';
else{sb=supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
 sb.auth.onAuthStateChange((_,s)=>setTimeout(()=>{const n=s?.user.id;if(!n){uid=null;S={};login();return}if(n==uid)return;uid=n;
  try{S=JSON.parse(localStorage.getItem(key()))||{}}catch(e){S={}}render();sync()}))}
