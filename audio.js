'use strict';
/* هداية — مشغل التلاوة */
const ACACHE='hidaya-audio';
const AYCOUNT=[7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
const AYOFF=(()=>{const o=[0];for(let i=0;i<114;i++)o.push(o[i]+AYCOUNT[i]);return o})();
const RECITERS=[
 {id:'alafasy',n:'مشاري العفاسي',srv:'https://cdn.mp3quran.net/audio/mishary-alafasy/r1/',ay:'ar.alafasy'},
 {id:'luhaidan',n:'محمد اللحيدان',srv:'https://cdn.mp3quran.net/audio/muhammad-luhaidan/r1/',ay:null},
 {id:'islamsobhi',n:'إسلام صبحي',srv:'https://cdn.mp3quran.net/audio/islam-sobhi/r1/',ay:null,miss:[37,39,40,45,65]},
 {id:'husary',n:'محمود خليل الحصري',srv:'https://cdn.mp3quran.net/audio/mahmoud-husary/r5/',ay:'ar.husary'},
 {id:'minshawi',n:'محمد صديق المنشاوي',srv:'https://cdn.mp3quran.net/audio/muhammad-minshawi/r1/',ay:'ar.minshawi'},
 {id:'abdulbasit',n:'عبد الباسط عبد الصمد',srv:'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3/',ay:null},
 {id:'muaiqly',n:'ماهر المعيقلي',srv:'https://cdn.mp3quran.net/audio/maher-muaiqly/r1/',ay:'ar.mahermuaiqly'},
 {id:'sudais',n:'عبد الرحمن السديس',srv:'https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/',ay:null},
 {id:'shuraym',n:'سعود الشريم',srv:'https://cdn.mp3quran.net/audio/saud-shuraim/r1/',ay:null},
 {id:'ajamy',n:'أحمد بن علي العجمي',srv:'https://cdn.mp3quran.net/audio/ahmad-ajmi/r1/',ay:'ar.ahmedajamy'},
 {id:'rifai',n:'هاني الرفاعي',srv:'https://cdn.mp3quran.net/audio/hani-rifai/r1/',ay:null},
 {id:'shaatree',n:'أبو بكر الشاطري',srv:'https://cdn.mp3quran.net/audio/abubakr-shatri/r1/',ay:'ar.shaatree'},
 {id:'hudhaify',n:'علي الحذيفي',srv:'https://cdn.mp3quran.net/audio/ali-hudhaifi/r3/',ay:'ar.hudhaify'},
 {id:'qatami',n:'ناصر القطامي',srv:'https://cdn.mp3quran.net/audio/nasser-qatami/r1/',ay:null},
 {id:'yasser',n:'ياسر الدوسري',srv:'https://cdn.mp3quran.net/audio/yasser-dosari/r1/',ay:null},
 {id:'jibreel',n:'محمد جبريل',srv:'https://cdn.mp3quran.net/audio/muhammad-jibreel/r1/',ay:'ar.muhammadjibreel'},
 {id:'ayyoub',n:'محمد أيوب',srv:'https://cdn.mp3quran.net/audio/muhammad-ayyub/r1/',ay:'ar.muhammadayyoub'},
 {id:'ibrahim',n:'إبراهيم الدوسري',srv:'https://cdn.mp3quran.net/audio/ibrahim-dosari/r2/',ay:null}
];
const Audio2={
  el:null,cur:null,
  reciter(){const id=LS.get('reciter','alafasy');return RECITERS.find(r=>r.id===id)||RECITERS[0]},
  surahUrl(r,n){return r.srv+String(n).padStart(3,'0')+'.mp3'},
  ayahUrl(r,s,a){if(!r.ay)return null;return 'https://cdn.islamic.network/quran/audio/128/'+r.ay+'/'+(AYOFF[s-1]+a)+'.mp3'},
  hasSurah(r,n){return !(r.miss&&r.miss.includes(n))},
  ensure(){
    if(this.el)return;
    this.el=new Audio();this.el.preload='auto';
    this.el.addEventListener('ended',()=>{this.cur=null;renderPlayer()});
    this.el.addEventListener('error',()=>{if(!this.cur)return;const c=this.cur;this.cur=null;renderPlayer('تعذّر التشغيل — تأكدي من الإنترنت');setTimeout(()=>renderPlayer(),2500)});
    this.el.addEventListener('play',()=>renderPlayer());
    this.el.addEventListener('pause',()=>renderPlayer());
  },
  playSurah(n){
    const r=this.reciter();
    if(!this.hasSurah(r,n)){renderPlayer('هذي السورة غير متوفرة بصوت '+r.n);setTimeout(()=>renderPlayer(),2500);return}
    this.ensure();this.cur={kind:'surah',s:n};
    this.el.src=this.surahUrl(r,n);this.el.play().catch(()=>{});
    renderPlayer();
  },
  playAyah(s,a){
    const r=this.reciter();const u=this.ayahUrl(r,s,a);if(!u)return;
    this.ensure();this.cur={kind:'ayah',s:s,a:a};
    this.el.src=u;this.el.play().catch(()=>{});
    renderPlayer();
  },
  toggle(){
    if(!this.el||!this.cur)return;
    if(this.el.paused)this.el.play().catch(()=>{});else this.el.pause();
  },
  stop(){if(this.el){this.el.pause();this.el.removeAttribute('src');this.el.load()}this.cur=null;renderPlayer()},
  playing(){return this.el&&this.cur&&!this.el.paused}
};
function renderPlayer(msg){
  let bar=document.getElementById('pbar');
  if(!Audio2.cur&&!msg){if(bar)bar.remove();document.body.classList.remove('has-pb');return}
  if(!bar){bar=document.createElement('div');bar.id='pbar';document.body.appendChild(bar)}
  document.body.classList.add('has-pb');
  const c=Audio2.cur;const r=Audio2.reciter();
  const what=c?(c.kind==='surah'?('سورة '+Q[c.s-1].a):(Q[c.s-1].a+' - آية '+ar(c.a))):'';
  bar.innerHTML=(msg?`<span class="pmsg">${msg}</span>`:
    `<button id="ppt" class="ppb">${Audio2.playing()?'⏸':'▶'}</button>
     <div class="pinfo"><b>${what}</b><small>${r.n}</small></div>
     <button id="px" class="ppx">✕</button>`);
  const t=document.getElementById('ppt');if(t)t.onclick=()=>Audio2.toggle();
  const x=document.getElementById('px');if(x)x.onclick=()=>Audio2.stop();
}

/* التنزيل بدون نت */
Audio2.dlState={};
Audio2.cachedUrl=async function(url){
  try{const c=await caches.open(ACACHE);return !!(await c.match(url,{ignoreSearch:true}))}catch(e){return false}
};
Audio2.surahCached=function(n){return this.cachedUrl(this.surahUrl(this.reciter(),n))};
Audio2.sizeOf=async function(n){
  try{const r=await fetch(this.surahUrl(this.reciter(),n),{method:'HEAD'});const l=+r.headers.get('content-length');return l||null}catch(e){return null}
};
Audio2.downloadSurah=async function(n,onprog){
  const url=this.surahUrl(this.reciter(),n);
  if(this.dlState[n]==='dl')return null;
  this.dlState[n]='dl';
  try{
    const res=await fetch(url);
    if(!res.ok)throw new Error('http'+res.status);
    const total=+res.headers.get('content-length')||0;
    const rd=res.body.getReader();const chunks=[];let got=0;
    for(;;){const d=await rd.read();if(d.done)break;chunks.push(d.value);got+=d.value.length;if(onprog)onprog(got,total)}
    const blob=new Blob(chunks,{type:'audio/mpeg'});
    const c=await caches.open(ACACHE);
    await c.put(url,new Response(blob,{headers:{'Content-Type':'audio/mpeg'}}));
    const dls=LS.get('dls',{});dls[url]=blob.size;LS.set('dls',dls);
    this.dlState[n]='ok';
    return blob.size;
  }catch(e){this.dlState[n]=null;throw e}
};
Audio2.deleteSurah=async function(n){
  const url=this.surahUrl(this.reciter(),n);
  try{const c=await caches.open(ACACHE);await c.delete(url,{ignoreSearch:true})}catch(e){}
  const dls=LS.get('dls',{});delete dls[url];LS.set('dls',dls);
};
Audio2.listDownloads=async function(){
  const dls=LS.get('dls',{});
  let live=[];
  try{const c=await caches.open(ACACHE);live=(await c.keys()).map(k=>k.url)}catch(e){}
  const out=[];
  for(const url of Object.keys(dls)){
    if(!live.includes(url))continue;
    const r=RECITERS.find(x=>url.startsWith(x.srv));
    const m=url.match(/(\d{3})\.mp3$/);
    out.push({url:url,size:dls[url],reciter:r?r.n:'',n:m?+m[1]:0});
  }
  out.sort((a,b)=>a.n-b.n);
  return out;
};
