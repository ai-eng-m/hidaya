'use strict';
const $=s=>document.querySelector(s);
const LS={get:(k,d)=>{try{const v=localStorage.getItem('hd_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>localStorage.setItem('hd_'+k,JSON.stringify(v))};
let Q=null, NORM=null;
const AR=['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
const ar=n=>String(n).replace(/\d/g,d=>AR[d]);
const fmtMB=b=>b>=1048576?ar(Math.round(b/1048576))+' ميغا':ar(Math.round(b/1024))+' كيلو';
const norm=s=>s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي');
const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const CITIES={'غزة':[31.5017,34.4668,'Asia/Gaza',5],'القدس':[31.7683,35.2137,'Asia/Jerusalem',5],'رام الله':[31.9038,35.2034,'Asia/Hebron',5],'الخليل':[31.5326,35.0998,'Asia/Hebron',5],'نابلس':[32.2211,35.2544,'Asia/Hebron',5],'عمّان':[31.9454,35.9284,'Asia/Amman',23],'القاهرة':[30.0444,31.2357,'Africa/Cairo',5],'مكة':[21.3891,39.8579,'Asia/Riyadh',4],'المدينة':[24.5247,39.5692,'Asia/Riyadh',4],'إسطنبول':[41.0082,28.9784,'Europe/Istanbul',13],'بيروت':[33.8938,35.5018,'Asia/Beirut',5],'دمشق':[33.5138,36.2765,'Asia/Damascus',5]};

function applyPrefs(){
  document.documentElement.dataset.theme=LS.get('theme','light');
  document.documentElement.style.setProperty('--fs',LS.get('fs',26)+'px');
}
$('#theme').onclick=()=>{LS.set('theme',LS.get('theme','light')==='dark'?'light':'dark');applyPrefs()};
$('#back').onclick=()=>history.back();

async function load(){
  if(Q)return;
  const parts=await Promise.all(Array.from({length:13},(_, i)=>fetch('q'+(i+1)+'.json').then(r=>r.json())));Q=[].concat(...parts);
}
function ensureNorm(){
  if(NORM)return;NORM=[];
  Q.forEach(s=>s.v.forEach((v,i)=>NORM.push([s.n,i+1,norm(v[0])])));
}
function setTitle(t,back){$('#title').textContent=t;$('#back').hidden=!back}
function setTab(t){document.querySelectorAll('#tabs a').forEach(a=>a.classList.toggle('on',a.dataset.t===t))}
const view=$('#view');

function bookmarks(){return LS.get('bm',[])}
const isBm=(s,a)=>bookmarks().some(b=>b[0]===s&&b[1]===a);

/* routes */
async function route(){
  await load();
  const h=location.hash.replace(/^#/,'')||'/';
  const p=h.split('/').filter(Boolean);
  window.scrollTo(0,0);
  if(obs){obs.disconnect();obs=null}
  if(!p.length)return home();
  if(p[0]==='index')return index(p[1]||'surah');
  if(p[0]==='read')return read(+p[1],+p[2]||0);
  if(p[0]==='search')return search();
  if(p[0]==='bookmarks')return bmView();
  if(p[0]==='prayer')return p[1]==='month'?pmonth(+p[2]||0):prayer();
  if(p[0]==='azkar')return azkar(p[1]||'morning');
  if(p[0]==='settings')return settings();
  home();
}
window.addEventListener('hashchange',route);

function home(){
  setTab('home');setTitle('هداية',false);
  const last=LS.get('last',null);
  let h='';
  if(last){
    const s=Q[last[0]-1];
    h+=`<div class="card hero"><h2>كمّل من وين وقفت</h2><p>سورة ${s.a} - آية ${ar(last[1])}</p><a class="btn" href="#/read/${last[0]}/${last[1]}">تابع القراءة</a></div>`;
  }else{
    h+=`<div class="card hero"><h2>بسم الله الرحمن الرحيم</h2><p>ابدأ القراءة، وهداية بتحفظلك وين وقفت تلقائياً.</p><a class="btn" href="#/read/1">ابدأ من الفاتحة</a></div>`;
  }
  const hr=new Date().getHours();
  h+=`<div class="greet">${hr>=5&&hr<12?'صباح الخير':hr<18?'نهارك سعيد':'مساء الخير'} يا تسنيم 🤍</div>`;
  const doy=Math.floor((Date.now()-new Date(new Date().getFullYear(),0,0).getTime())/864e5);
  const ds=doy%114+1,da=(doy*7)%Q[ds-1].v.length+1;
  h+=`<a class="card votd" href="#/read/${ds}/${da}"><b>آية اليوم</b><p class="quran" style="font-size:calc(var(--fs)*.8)">${esc(Q[ds-1].v[da-1][0])} ﴿${ar(da)}﴾</p><small>${Q[ds-1].a} · الآية ${ar(da)}</small></a>`;
  h+=`<div class="card" id="nextp"><b>الصلاة القادمة</b><div id="nextv" class="empty" style="padding:8px 0">...</div></div>`;
  h+=`<div class="card"><a class="btn" href="#/azkar" style="width:100%;text-align:center">🌿 أذكار وأدعية</a></div>`;
  h+=`<div class="card"><a class="btn sec" href="#/index">فهرس السور</a> <a class="btn sec" href="#/search">بحث</a></div>`;
  view.innerHTML=h;
  getTimes().then(t=>{if(!t||!$('#nextv'))return;const n=nextPrayer(t);$('#nextv').innerHTML=n?`<span style="font-size:20px;color:var(--pri)">${n[0]} - ${n[1]}</span>`:'';}).catch(()=>{if($('#nextv'))$('#nextv').textContent='غير متاح بدون إنترنت'});
}

function index(mode){
  setTab('index');setTitle('الفهرس',false);
  let h=`<div class="tabsw"><button class="${mode==='surah'?'on':''}" onclick="location.hash='#/index/surah'">السور</button><button class="${mode==='juz'?'on':''}" onclick="location.hash='#/index/juz'">الأجزاء</button></div><div class="card list">`;
  if(mode==='juz'){
    const seen={};
    Q.forEach(s=>s.v.forEach((v,i)=>{if(!seen[v[1]]){seen[v[1]]=[s.n,i+1]}}));
    for(let j=1;j<=30;j++){const [sn,an]=seen[j];h+=`<a href="#/read/${sn}/${an}"><span class="num">${ar(j)}</span><span class="nm">الجزء ${ar(j)}</span><small>${Q[sn-1].a}</small></a>`}
  }else{
    Q.forEach(s=>{h+=`<a href="#/read/${s.n}"><span class="num">${ar(s.n)}</span><span class="nm">${s.a}</span><small>${s.t==='Meccan'?'مكية':'مدنية'} - ${ar(s.v.length)} آية</small></a>`});
  }
  view.innerHTML=h+'</div>';
}

let obs=null;
function read(n,focus){
  if(!Q[n-1])return home();
  setTab('index');
  const s=Q[n-1];setTitle('سورة '+s.a,true);
  const last=LS.get('last',null);
  const rc=Audio2.reciter();
  let h=`<div class="abar"><button class="abig" id="alb">▶ استمع للسورة</button><button class="arec" id="alr">${esc(rc.n)} ⚙</button></div><div id="dlrow"></div><div class="sname">سورة ${s.a}<small>${s.t==='Meccan'?'مكية':'مدنية'} - ${ar(s.v.length)} آية</small></div>`;
  if(n!==1&&n!==9)h+=`<div class="bsm">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>`;
  h+='<div class="quran" id="q">';
  let pg=0;
  s.v.forEach((v,i)=>{
    const a=i+1;
    h+=`<span class="ay${isBm(n,a)?' bm':''}${last&&last[0]===n&&last[1]===a?' mk':''}" data-a="${a}">${esc(v[0])}<span class="no">${ar(a)}</span></span> `;
  });
  h+='</div>';
  const nx=Q[n],pv=Q[n-2];
  h+=`<div style="display:flex;gap:8px;margin-top:16px">${pv?`<a class="btn sec" style="flex:1;text-align:center" href="#/read/${n-1}">‹ ${pv.a}</a>`:''}${nx?`<a class="btn" style="flex:1;text-align:center" href="#/read/${n+1}">${nx.a} ›</a>`:''}</div>`;
  view.innerHTML=h;
  const q=$('#q');
  q.onclick=e=>{const el=e.target.closest('.ay');if(el)sheet(n,+el.dataset.a)};
  $('#alb').onclick=()=>Audio2.playSurah(n);
  $('#alr').onclick=()=>location.hash='#/settings';
  renderDlRow(n);
  if(focus){const el=q.querySelector(`[data-a="${focus}"]`);if(el)setTimeout(()=>el.scrollIntoView({block:'center'}),50)}
  // auto-save: topmost visible ayah
  let t=null;
  const save=()=>{
    const els=q.querySelectorAll('.ay');let best=null;
    for(const el of els){const r=el.getBoundingClientRect();if(r.bottom>70){best=el;break}}
    if(best){const a=+best.dataset.a;if(window.scrollY>40||a>1||LS.get('last',null)){LS.set('last',[n,a])}}
  };
  const onScroll=()=>{clearTimeout(t);t=setTimeout(save,400)};
  window.addEventListener('scroll',onScroll,{passive:true});
  obs={disconnect(){window.removeEventListener('scroll',onScroll);clearTimeout(t)}};
  if(!focus&&!(last&&last[0]===n))LS.set('last',[n,1]);
}

function sheet(n,a){
  const s=Q[n-1],bm=isBm(n,a);
  const el=$('#sheet');
  const rc2=Audio2.reciter();
  el.innerHTML=`<div><p>${s.a} - آية ${ar(a)}</p>${rc2.ay?`<button class="btn" id="sa">▶ استمع للآية (${esc(rc2.n)})</button>`:''}<button class="btn" id="sb">${bm?'إزالة العلامة':'إضافة علامة ★'}</button><button class="btn sec" id="sl">وقفت هنا</button><button class="btn sec" id="sc">نسخ الآية</button></div>`;
  el.hidden=false;
  el.onclick=e=>{if(e.target===el)el.hidden=true};
  const sa=$('#sa');if(sa)sa.onclick=()=>{el.hidden=true;Audio2.playAyah(n,a)};
  $('#sb').onclick=()=>{let b=bookmarks();if(bm)b=b.filter(x=>!(x[0]===n&&x[1]===a));else b.unshift([n,a,Date.now()]);LS.set('bm',b);el.hidden=true;const sp=document.querySelector(`#q [data-a="${a}"]`);if(sp)sp.classList.toggle('bm',!bm)};
  $('#sl').onclick=()=>{LS.set('last',[n,a]);el.hidden=true;document.querySelectorAll('#q .mk').forEach(x=>x.classList.remove('mk'));const sp=document.querySelector(`#q [data-a="${a}"]`);if(sp)sp.classList.add('mk')};
  $('#sc').onclick=()=>{const t=Q[n-1].v[a-1][0]+' ﴿'+ar(a)+'﴾ ['+s.a+']';(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).catch(()=>{});el.hidden=true};
}

function bmView(){
  setTab('bookmarks');setTitle('العلامات',false);
  const b=bookmarks();
  if(!b.length){view.innerHTML='<div class="empty">ما في علامات بعد.<br>اضغط على أي آية أثناء القراءة لإضافة علامة.</div>';return}
  view.innerHTML=b.map(x=>`<a class="card res" style="display:block;text-decoration:none;color:inherit" href="#/read/${x[0]}/${x[1]}"><small>${Q[x[0]-1].a} - آية ${ar(x[1])}</small>${esc(Q[x[0]-1].v[x[1]-1][0])}</a>`).join('');
}

function search(){
  setTab('search');setTitle('بحث',false);
  view.innerHTML='<input type="search" id="qs" placeholder="ابحث في القرآن (بدون تشكيل)" autocomplete="off"><div id="rs"></div>';
  const inp=$('#qs');
  inp.oninput=()=>{
    const t=norm(inp.value.trim());const rs=$('#rs');
    if(t.length<2){rs.innerHTML='';return}
    ensureNorm();
    const out=[];
    for(const r of NORM){if(r[2].includes(t)){out.push(r);if(out.length>=60)break}}
    if(!out.length){rs.innerHTML='<div class="empty">لا نتائج</div>';return}
    rs.innerHTML=out.map(r=>`<a class="card res" style="display:block;text-decoration:none;color:inherit" href="#/read/${r[0]}/${r[1]}"><small>${Q[r[0]-1].a} - آية ${ar(r[1])}</small>${esc(Q[r[0]-1].v[r[1]-1][0])}</a>`).join('')+(out.length>=60?'<div class="empty">أول ٦٠ نتيجة. دقّق البحث أكتر.</div>':'');
  };
}

/* prayer times */
const PN={Fajr:'الفجر',Sunrise:'الشروق',Dhuhr:'الظهر',Asr:'العصر',Maghrib:'المغرب',Isha:'العشاء'};
async function getTimes(){
  const city=LS.get('city','غزة');const c=CITIES[city]||CITIES['غزة'];
  const d=new Date();const key=`v2|${city}|${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
  const cache=LS.get('pt',null);
  if(cache&&cache.key===key)return cache.t;
  try{
    const r=await fetch(`https://api.aladhan.com/v1/timings/${d.getDate()}-${d.getMonth()+1}-${d.getFullYear()}?latitude=${c[0]}&longitude=${c[1]}&method=${c[3]}&timezonestring=${c[2]}`);
    const j=await r.json();const t={};
    Object.keys(PN).forEach(k=>t[k]=j.data.timings[k].slice(0,5));
    LS.set('pt',{key,t});return t;
  }catch(e){return cache?cache.t:null}
}
function nextPrayer(t){
  const now=new Date();const m=now.getHours()*60+now.getMinutes();
  for(const k of ['Fajr','Dhuhr','Asr','Maghrib','Isha']){const [h,mi]=t[k].split(':');if(+h*60+ +mi>m)return[PN[k],t[k],k]}
  return[PN.Fajr+' (غداً)',t.Fajr,'Fajr'];
}
async function prayer(){
  setTab('prayer');setTitle('مواقيت الصلاة',false);
  const city=LS.get('city','غزة');
  view.innerHTML=`<div class="tabsw"><button class="on">اليوم</button><button onclick="location.hash='#/prayer/month'">الشهر (رزنامة)</button></div><select id="city">${Object.keys(CITIES).map(c=>`<option ${c===city?'selected':''}>${c}</option>`).join('')}</select><div id="pl" class="card"><div class="empty">...</div></div>`;
  $('#city').onchange=e=>{LS.set('city',e.target.value);prayer()};
  const t=await getTimes();
  if(!$('#pl'))return;
  if(!t){$('#pl').innerHTML='<div class="empty">تحتاج إنترنت لتحميل المواقيت أول مرة</div>';return}
  const n=nextPrayer(t)[2];
  $('#pl').innerHTML=Object.keys(PN).map(k=>`<div class="pt${k===n?' next':''}"><span>${PN[k]}</span><span>${ar(t[k])}</span></div>`).join('');
}


const MN=['كانون الثاني','شباط','آذار','نيسان','أيار','حزيران','تموز','آب','أيلول','تشرين الأول','تشرين الثاني','كانون الأول'];
const WD=['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
async function getMonth(y,m){
  const city=LS.get('city','غزة');const c=CITIES[city]||CITIES['غزة'];
  const key=`m|${city}|${y}-${m}`;const all=LS.get('pm',{});
  if(all[key])return all[key];
  const r=await fetch(`https://api.aladhan.com/v1/calendar/${y}/${m}?latitude=${c[0]}&longitude=${c[1]}&method=${c[3]}&timezonestring=${c[2]}`);
  const j=await r.json();
  const rows=j.data.map(d=>[d.timings.Fajr,d.timings.Sunrise,d.timings.Dhuhr,d.timings.Asr,d.timings.Maghrib,d.timings.Isha].map(x=>x.slice(0,5)));
  const keys=Object.keys(all);if(keys.length>8)delete all[keys[0]];
  all[key]=rows;LS.set('pm',all);return rows;
}
async function pmonth(off){
  setTab('prayer');setTitle('رزنامة الصلاة',false);
  const city=LS.get('city','غزة');
  const now=new Date();const dt=new Date(now.getFullYear(),now.getMonth()+off,1);
  const y=dt.getFullYear(),m=dt.getMonth()+1;
  view.innerHTML=`<div class="tabsw"><button onclick="location.hash='#/prayer'">اليوم</button><button class="on">الشهر (رزنامة)</button></div>
  <div class="mhead"><button class="mnav" onclick="location.hash='#/prayer/month/${off-1}'">›</button><div><b>${MN[m-1]} ${ar(y)}</b><small>${city}</small></div><button class="mnav" onclick="location.hash='#/prayer/month/${off+1}'">‹</button></div>
  <div class="card mcard" id="mc"><div class="empty">...</div></div>`;
  try{
    const rows=await getMonth(y,m);if(!$('#mc'))return;
    const today=off===0?now.getDate():0;
    let h='<table class="mt"><thead><tr><th>اليوم</th><th>الفجر</th><th>الشروق</th><th>الظهر</th><th>العصر</th><th>المغرب</th><th>العشاء</th></tr></thead><tbody>';
    rows.forEach((r,i)=>{const d=i+1;const wd=new Date(y,m-1,d).getDay();h+=`<tr class="${d===today?'td':''}${wd===5?' fr':''}"><td><b>${ar(d)}</b><small>${WD[wd]}</small></td>${r.map(x=>`<td>${ar(x)}</td>`).join('')}</tr>`});
    $('#mc').innerHTML=h+'</tbody></table>';
    if(today){const el=document.querySelector('.mt .td');if(el)setTimeout(()=>el.scrollIntoView({block:'center'}),80)}
  }catch(e){if($('#mc'))$('#mc').innerHTML='<div class="empty">تحتاج إنترنت لتحميل رزنامة هذا الشهر أول مرة</div>'}
}

function settings(){
  setTab('settings');setTitle('إعدادات',false);
  view.innerHTML=`<div class="card"><b>حجم الخط</b><input type="range" id="fs" min="20" max="42" value="${LS.get('fs',26)}" style="width:100%"><div class="quran" style="line-height:2">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div></div>
  <div class="card"><b>المظهر</b><div class="tabsw" style="margin-top:8px"><button id="tl" class="${LS.get('theme','light')==='light'?'on':''}">فاتح</button><button id="td" class="${LS.get('theme','light')==='dark'?'on':''}">ليلي</button><button id="ts" class="${LS.get('theme','light')==='sepia'?'on':''}">سيبيا</button></div></div>
  <div class="card"><b>صوت التلاوة</b><select id="rcsel" style="width:100%;margin-top:8px">${RECITERS.map(r=>`<option value="${r.id}" ${Audio2.reciter().id===r.id?'selected':''}>${r.n}</option>`).join('')}</select><p style="color:var(--mut);font-size:13px">بعض الأصوات متوفرة للسورة كاملة فقط (بدون آية-آية)</p></div>
  
  <div class="card"><b>السور المنزّلة (بدون نت)</b><div id="dllist" style="margin-top:8px"><div class="empty">...</div></div></div>
  <div class="card"><b>عن هداية</b><p style="color:var(--mut)">مجاني بالكامل، بدون حسابات. القراءة والعلامات محفوظة على جهازك فقط، والمصحف يعمل بدون إنترنت.</p></div>`;
  $('#fs').oninput=e=>{LS.set('fs',+e.target.value);applyPrefs()};
  $('#tl').onclick=()=>{LS.set('theme','light');applyPrefs();settings()};
  $('#td').onclick=()=>{LS.set('theme','dark');applyPrefs();settings()};
  $('#ts').onclick=()=>{LS.set('theme','sepia');applyPrefs();settings()};
  $('#rcsel').onchange=e=>{LS.set('reciter',e.target.value)};
  renderDlList();
}

function dedication(){
  const d=document.createElement('div');d.id='ded';
  d.innerHTML=`<div class="box"><div class="orn">✦ ❁ ✦</div><div class="nm">هداية</div><div class="ln"></div><h2>هذا التطبيق إهداء إلى أمي الغالية<span class="mom">تسنيم سعيد قاعود <small>( إم محمد )</small></span></h2><p>اللهم امنحها الصحة والعافية،<br>وأطل في عمرها على طاعتك،<br>واجعل القرآن ربيع قلبها</p></div>`;
  document.body.appendChild(d);
  const close=()=>{d.style.transition='opacity .7s';d.style.opacity=0;setTimeout(()=>d.remove(),700)};
  setTimeout(close,6500);d.onclick=close;
}
applyPrefs();
dedication();
route();
if('serviceWorker' in navigator){const had=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!window.__r){window.__r=1;location.reload()}});navigator.serviceWorker.register('sw.js').then(r=>r.update()).catch(()=>{})}

/* الأذكار */
function azkar(cat){
  setTab('azkar');setTitle('أذكار وأدعية',false);
  let h='<div class="tabsw" style="flex-wrap:wrap">';
  for(const g of AZKAR)h+=`<button class="${cat===g.id?'on':''}" onclick="location.hash='#/azkar/${g.id}'">${g.t}</button>`;
  h+='</div><div id="azl"></div>';
  view.innerHTML=h;azl(cat);
}
function azl(cat){
  const g=AZKAR.find(x=>x.id===cat)||AZKAR[0];
  $('#azl').innerHTML=g.items.map((it,i)=>`<div class="card"><b>${it.t}</b><p class="quran" style="font-size:calc(var(--fs)*.75);line-height:2;margin:8px 0">${it.d}</p>${it.c>1?`<button class="btn sec azb" data-i="${i}">التكرار: <span id="azc${i}">${ar(it.c)}</span></button>`:''}</div>`).join('');
  document.querySelectorAll('.azb').forEach(b=>b.onclick=()=>{
    const sp=$('#azc'+b.dataset.i);
    let n=parseInt(sp.textContent.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)))||0;
    n--;
    if(n<=0){sp.textContent='تم ✓';b.disabled=true}else sp.textContent=ar(n);
  });
}

/* تنزيل السور */
function renderDlRow(n){
  const row=$('#dlrow');if(!row)return;
  const draw=(cached,size,prog)=>{
    if(prog!=null){row.innerHTML=`<button class="dlb" disabled>⏳ جاري التنزيل... ${ar(prog)}٪</button>`;return}
    if(cached){row.innerHTML=`<button class="dlb done" id="dlb">✓ منزّلة — تشتغل بدون نت${size?' ('+fmtMB(size)+')':''}</button>`;
      $('#dlb').onclick=async()=>{row.innerHTML='<button class="dlb" disabled>⏳ ...</button>';await Audio2.deleteSurah(n);renderDlRow(n)};return}
    row.innerHTML=`<button class="dlb" id="dlb">⬇ نزّلها لتشتغل بدون نت<span id="dlsz"></span></button>`;
    $('#dlb').onclick=async()=>{
      try{await Audio2.downloadSurah(n,(g,t)=>{const el=$('#dlrow .dlb');if(el)el.textContent='⏳ جاري التنزيل... '+(t?ar(Math.round(g*100/t)):'')+'٪'});renderDlRow(n)}
      catch(e){row.innerHTML='<button class="dlb" id="dlb">تعذّر التنزيل — جرّبي مرة ثانية</button>';$('#dlb').onclick=()=>renderDlRow(n)}
    };
    Audio2.sizeOf(n).then(sz=>{const el=$('#dlsz');if(el&&sz)el.textContent=' ('+fmtMB(sz)+')'});
  };
  Audio2.surahCached(n).then(async c=>{
    let size=null;
    if(c){const dls=LS.get('dls',{});size=dls[Audio2.surahUrl(Audio2.reciter(),n)]||null}
    draw(c,size);
  });
}

async function renderDlList(){
  const el=$('#dllist');if(!el)return;
  const list=await Audio2.listDownloads();
  if(!list.length){el.innerHTML='<div class="empty" style="padding:6px 0">ما في سور منزّلة بعد.<br>افتحي أي سورة واضغطي "نزّلها لتشتغل بدون نت".</div>';return}
  let total=0;
  let h=list.map(d=>{total+=d.size;return `<div class="dlrow"><span>سورة ${Q[d.n-1]?Q[d.n-1].a:d.n} <small>(${esc(d.reciter)})</small></span><span class="dls">${fmtMB(d.size)}</span><button class="dld" data-u="${d.url}">حذف</button></div>`}).join('');
  h+=`<div class="dlrow" style="border-top:1px solid var(--bd);padding-top:8px"><b>المجموع</b><b>${fmtMB(total)}</b></div>`;
  el.innerHTML=h;
  el.querySelectorAll('.dld').forEach(b=>b.onclick=async()=>{
    const u=b.dataset.u;const m=u.match(/(\d{3})\.mp3$/);
    const r=RECITERS.find(x=>u.startsWith(x.srv));
    try{const c=await caches.open('hidaya-audio');await c.delete(u,{ignoreSearch:true})}catch(e){}
    const dls=LS.get('dls',{});delete dls[u];LS.set('dls',dls);
    renderDlList();
  });
}
