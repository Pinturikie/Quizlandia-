// Quizlandia — საერთო ვიქტორინის ძრავა. თითო ვიქტორინა აღწერს საკუთარ მონაცემებს და ველებს (QUIZ ობიექტი).
(function(){
const Q=window.QUIZ,R=Q.records,GEO=Q.geo||{},F=Q.fields,YK=Q.yearKey||'y',MIN=Q.minYear,MAX=Q.maxYear;
const app=document.getElementById('app');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fh=s=>GEO[s]?`${esc(s)}<small class="ka">${esc(GEO[s])}</small>`:esc(s);
const fs=s=>GEO[s]?`${esc(s)} (${esc(GEO[s])})`:esc(s);
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pick3=(pool,c)=>shuffle(pool.filter(x=>x!==c)).slice(0,3);
const hue=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))%360;return h};
const POOL={};F.forEach(f=>{if(f.k!==YK)POOL[f.k]=[...new Set(R.map(r=>r[f.k]))]});
function yearOpts(y){
  const s=new Set([y]);
  while(s.size<4){const o=y+(Math.floor(Math.random()*8)+1)*(Math.random()<.5?-1:1);if(o>=MIN&&o<=MAX)s.add(o)}
  return [...s].sort((a,b)=>a-b);
}
function recYearOpts(y){
  const ys=[...new Set(R.map(r=>r[YK]))].filter(x=>x!==y).sort((m,n)=>Math.abs(m-y)-Math.abs(n-y)).slice(0,6);
  return [y,...shuffle(ys).slice(0,3)].sort((m,n)=>m-n);
}
const yOpts=y=>Q.yearsFromRecords?recYearOpts(y):yearOpts(y);
// არასწორი პასუხები. tagKey-ის შემთხვევაში გამოირიცხება ჩანაწერები, რომლებსაც სწორ პასუხთან საერთო თემა აქვთ (ისინიც სწორი იქნებოდა).
function wrong3(r,k){
  const T=Q.tagKey;if(!T)return pick3(POOL[k],r[k]);
  const near=new Set(R.filter(x=>x[T].some(t=>r[T].includes(t))).map(x=>x[k]));
  return pick3(POOL[k].filter(v=>!near.has(v)),r[k]);
}
// რეჟიმები: თუ ვიქტორინას საკუთარი modes არ აქვს, გამოიყენება „აურიე“ და „მხოლოდ წელი“.
const MODES=Q.modes||[
  {id:'mix',label:'🎲 აურიე ('+F.map(f=>f.label).join(', ')+')',keys:F.map(f=>f.k)},
  {id:'year',label:'📅 მხოლოდ წელი',keys:[YK]}
];
window.__quiz={wrong3,POOL,yearOpts:yOpts,pick3,shuffle};
let S={mode:MODES[0].id,len:10},G;

function home(){
  const tb=(v,l)=>`<button data-v="${v}" aria-pressed="${S.mode===v}">${l}</button>`;
  app.innerHTML=`
  <a class="back" href="../">← Quizlandia</a>
  <span class="star">${Q.icon}</span>
  <h1 style="text-align:center">${esc(Q.title)}</h1>
  <p class="sub" style="text-align:center">${esc(Q.subtitle)}</p>
  <div class="card">
    <p class="lbl">რეჟიმი</p>
    <div class="seg" id="t">${MODES.map(m=>tb(m.id,esc(m.label))).join('')}</div>
    <p class="lbl">კითხვების რაოდენობა</p>
    <div class="seg" id="l">
      <button data-v="10" aria-pressed="${S.len===10}">10</button>
      <button data-v="20" aria-pressed="${S.len===20}">20</button>
      <button data-v="${R.length}" aria-pressed="${S.len===R.length}">ყველა (${R.length})</button>
    </div>
    <button class="btn" id="go">დაწყება</button>
  </div>
  <p class="note">${esc(Q.note)}</p>`;
  app.querySelectorAll('#t button').forEach(b=>b.onclick=()=>{S.mode=b.dataset.v;home()});
  app.querySelectorAll('#l button').forEach(b=>b.onclick=()=>{S.len=+b.dataset.v;home()});
  document.getElementById('go').onclick=start;
}

function start(){
  const ks=MODES.find(m=>m.id===S.mode).keys;
  G={qs:shuffle(R).slice(0,S.len).map(r=>({r,k:ks[Math.floor(Math.random()*ks.length)]})),i:0,score:0,streak:0,best:0,ok:0,miss:[],done:false};
  ask();
}

const imgTag=r=>r.img?`<img class="pic" src="${esc(r.img)}" alt="" onerror="this.remove()">`:'';

function ask(){
  const {r,k}=G.qs[G.i];
  const ans=r[k];
  const opts=k===YK?yOpts(r[YK]):shuffle([ans,...wrong3(r,k)]);
  G.cur={ans,opts,k};G.done=false;
  const rows=F.map(f=>f.k===k
    ?`<div class="row hid" id="hid"><span class="rl">${f.icon} ${esc(f.label)}</span><span class="rv" id="hv">❓</span></div>`
    :`<div class="row"><span class="rl">${f.icon} ${esc(f.label)}</span><span class="rv ${f.k===Q.primary?'film':''}">${fh(r[f.k])}</span></div>`).join('');
  const field=F.find(f=>f.k===k);
  app.innerHTML=`
  <div class="top"><span>კითხვა <b>${G.i+1}</b> / ${G.qs.length}</span><span>ქულა <b>${G.score}</b> · სერია <b>${G.streak}</b></span></div>
  <div class="bar"><i style="width:${G.i/G.qs.length*100}%"></i></div>
  <div class="ticket" style="--h:${hue(r[Q.hueKey])}"><div id="pic">${k===Q.primary?'':imgTag(r)}</div>${rows}</div>
  <div class="card">
    <p class="q" style="margin-top:0">${esc(field.ask)}</p>
    <div class="opts ${k===YK?'two':''}" id="o">${opts.map((o,i)=>`<button data-i="${i}">${fh(o)}</button>`).join('')}</div>
    <div id="out"></div>
  </div>`;
  document.querySelectorAll('#o button').forEach(b=>b.onclick=()=>answer(b));
}

function answer(btn){
  if(G.done)return;G.done=true;
  const {r,k}=G.qs[G.i],q=G.cur;
  const chosen=q.opts[+btn.dataset.i],right=String(chosen)===String(q.ans);
  document.querySelectorAll('#o button').forEach(b=>{b.disabled=true;if(String(q.opts[+b.dataset.i])===String(q.ans))b.classList.add('ok');else if(b===btn)b.classList.add('bad')});
  document.getElementById('hid').classList.add(right?'ok':'bad');
  document.getElementById('hv').innerHTML=fh(q.ans);
  if(k===Q.primary)document.getElementById('pic').innerHTML=imgTag(r);
  if(right){G.score+=10;G.ok++;G.streak++;G.best=Math.max(G.best,G.streak)}else{G.streak=0;G.miss.push({r,k,chosen,ans:q.ans})}
  const last=G.i===G.qs.length-1;
  document.getElementById('out').innerHTML=`
  <div class="res ${right?'ok':'bad'}">
    <div class="v">${right?'🎯 სწორია! +10':'✗ არასწორია'}</div>
    <p>სწორი პასუხი: <b style="color:var(--ink)">${fs(q.ans)}</b></p>
    <p>${Q.reveal(r,fs,esc)}</p>
  </div>
  <button class="btn" id="nx" style="margin-top:14px">${last?'შედეგის ნახვა':'შემდეგი →'}</button>`;
  const nx=document.getElementById('nx');
  nx.onclick=()=>{G.i++;last?finish():ask()};
  nx.focus();
}

function finish(){
  const n=G.qs.length,pct=Math.round(G.ok/n*100);
  const V=Q.verdicts||['ბრწყინვალე! 🏆','კარგი შედეგია!','კიდევ ერთხელ სცადე 💪'];
  const verdict=pct>=80?V[0]:pct>=50?V[1]:V[2];
  const lab=k=>F.find(f=>f.k===k).label;
  app.innerHTML=`
  <span class="star">${Q.icon}</span>
  <h1 style="text-align:center">შედეგი</h1>
  <div class="card">
    <div class="score">${G.score}<span style="font-size:1.2rem;color:var(--mute)"> / ${n*10}</span></div>
    <p class="sub" style="text-align:center;margin-bottom:0">${verdict}<br>სწორია ${G.ok} / ${n} (${pct}%) · საუკეთესო სერია: ${G.best}</p>
  </div>
  ${G.miss.length?`<div class="card"><p class="lbl">შეცდომები</p><ul class="miss">${G.miss.map(m=>`<li>${fs(m.r[Q.primary])}${m.r[YK]===undefined?'':` (${esc(m.r[YK])})`}<small>${esc(lab(m.k))}: სწორია „${fs(m.ans)}“ · შენი პასუხი: „${fs(m.chosen)}“</small></li>`).join('')}</ul></div>`:''}
  <button class="btn" id="again">თავიდან</button>
  <button class="btn ghost" id="menu">მენიუ</button>
  <p style="text-align:center;margin-top:14px"><a class="back" href="../">← ყველა ვიქტორინა</a></p>`;
  document.getElementById('again').onclick=start;
  document.getElementById('menu').onclick=home;
}
home();
})();
