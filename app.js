const MIN=1980,MAX=2025;
const FIELDS=[['f','ფილმი','🎬'],['d','რეჟისორი','🎥'],['a','საუკეთესო მსახიობი','🎭'],['y','წელი','📅']];
const ASK={y:'რომელი წლის გამარჯვებულია?',f:'რომელი ფილმია?',d:'ვინ არის ამ ფილმის რეჟისორი?',a:'ვინ იყო ამ წლის საუკეთესო მსახიობი?'};
const POOL={f:[...new Set(R.map(r=>r.f))],d:[...new Set(R.map(r=>r.d))],a:[...new Set(R.map(r=>r.a))]};
const app=document.getElementById('app');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fh=s=>GEO[s]?`${esc(s)}<small class="ka">${esc(GEO[s])}</small>`:esc(s);
const fs=s=>GEO[s]?`${esc(s)} (${esc(GEO[s])})`:esc(s);
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pick3=(pool,c)=>shuffle(pool.filter(x=>x!==c)).slice(0,3);
const hue=s=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))%360;return h};
function yearOpts(y){
  const s=new Set([y]);
  while(s.size<4){const o=y+(Math.floor(Math.random()*8)+1)*(Math.random()<.5?-1:1);if(o>=MIN&&o<=MAX)s.add(o)}
  return [...s].sort((a,b)=>a-b);
}
const valHtml=(r,k)=>k==='f'?fh(r.f):esc(r[k]);
let S={mode:'mix',len:10},G;

function home(){
  const tb=(v,l)=>`<button data-v="${v}" aria-pressed="${S.mode===v}">${l}</button>`;
  app.innerHTML=`
  <span class="star">★</span>
  <h1 style="text-align:center">ოსკარის ვიქტორინა</h1>
  <p class="sub" style="text-align:center">ერთ ბარათზე ჩანს საუკეთესო ფილმი, მისი რეჟისორი, წლის საუკეთესო მსახიობი და წელი (${MIN}–${MAX}). ერთი ველი დამალულია, შენ უნდა გამოიცნო.</p>
  <div class="card">
    <p class="lbl">რეჟიმი</p>
    <div class="seg" id="t">${tb('mix','🎲 აურიე (წელი, ფილმი, რეჟისორი, მსახიობი)')}${tb('year','📅 მხოლოდ წელი')}</div>
    <p class="lbl">კითხვების რაოდენობა</p>
    <div class="seg" id="l">
      <button data-v="10" aria-pressed="${S.len===10}">10</button>
      <button data-v="20" aria-pressed="${S.len===20}">20</button>
      <button data-v="${R.length}" aria-pressed="${S.len===R.length}">ყველა (${R.length})</button>
    </div>
    <button class="btn" id="go">დაწყება</button>
  </div>
  <p class="note">წელი ნიშნავს ფილმის წელს, როგორც შენს სიაში (ცერემონია, როგორც წესი, მომდევნო წელს იმართება). მსახიობი იმავე წელზეა გადაყვანილი. რეჟისორი არის ბარათზე ნაჩვენები ფილმის რეჟისორი.</p>`;
  app.querySelectorAll('#t button').forEach(b=>b.onclick=()=>{S.mode=b.dataset.v;home()});
  app.querySelectorAll('#l button').forEach(b=>b.onclick=()=>{S.len=+b.dataset.v;home()});
  document.getElementById('go').onclick=start;
}

function start(){
  const keys=['y','f','d','a'];
  G={qs:shuffle(R).slice(0,S.len).map(r=>({r,k:S.mode==='year'?'y':keys[Math.floor(Math.random()*4)]})),i:0,score:0,streak:0,best:0,ok:0,miss:[],done:false};
  ask();
}

function ask(){
  const {r,k}=G.qs[G.i];
  const ans=k==='y'?r.y:r[k];
  const opts=k==='y'?yearOpts(r.y):shuffle([ans,...pick3(POOL[k],ans)]);
  G.cur={ans,opts,k};G.done=false;
  const rows=FIELDS.map(([key,label,icon])=>key===k
    ?`<div class="row hid" id="hid"><span class="rl">${icon} ${label}</span><span class="rv" id="hv">❓</span></div>`
    :`<div class="row"><span class="rl">${icon} ${label}</span><span class="rv ${key==='f'?'film':''}">${valHtml(r,key)}</span></div>`).join('');
  app.innerHTML=`
  <div class="top"><span>კითხვა <b>${G.i+1}</b> / ${G.qs.length}</span><span>ქულა <b>${G.score}</b> · სერია <b>${G.streak}</b></span></div>
  <div class="bar"><i style="width:${G.i/G.qs.length*100}%"></i></div>
  <div class="ticket" style="--h:${hue(r.f)}">${rows}</div>
  <div class="card">
    <p class="q" style="margin-top:0">${esc(ASK[k])}</p>
    <div class="opts ${k==='y'?'two':''}" id="o">${opts.map((o,i)=>`<button data-i="${i}">${k==='f'?fh(o):esc(o)}</button>`).join('')}</div>
    <div id="out"></div>
  </div>`;
  document.querySelectorAll('#o button').forEach(b=>b.onclick=()=>answer(b));
}

function answer(btn){
  if(G.done)return;G.done=true;
  const {r,k}=G.qs[G.i],q=G.cur;
  const chosen=q.opts[+btn.dataset.i],right=String(chosen)===String(q.ans);
  document.querySelectorAll('#o button').forEach(b=>{b.disabled=true;if(String(q.opts[+b.dataset.i])===String(q.ans))b.classList.add('ok');else if(b===btn)b.classList.add('bad')});
  const hid=document.getElementById('hid');
  hid.classList.add(right?'ok':'bad');
  document.getElementById('hv').innerHTML=k==='f'?fh(r.f):esc(q.ans);
  if(right){G.score+=10;G.ok++;G.streak++;G.best=Math.max(G.best,G.streak)}else{G.streak=0;G.miss.push({r,k,chosen,ans:q.ans})}
  const last=G.i===G.qs.length-1;
  document.getElementById('out').innerHTML=`
  <div class="res ${right?'ok':'bad'}">
    <div class="v">${right?'🎯 სწორია! +10':'✗ არასწორია'}</div>
    <p>სწორი პასუხი: <b style="color:var(--ink)">${k==='f'?fs(q.ans):esc(q.ans)}</b></p>
    <p>${r.a} მსახიობმა ოსკარი მიიღო ფილმისთვის: ${fs(r.af)}</p>
  </div>
  <button class="btn" id="nx" style="margin-top:14px">${last?'შედეგის ნახვა':'შემდეგი →'}</button>`;
  document.getElementById('out').querySelector('p:last-child').innerHTML=`🎭 ${esc(r.a)} ოსკარი მიიღო ფილმისთვის: ${fs(r.af)}`;
  const nx=document.getElementById('nx');
  nx.onclick=()=>{G.i++;last?finish():ask()};
  nx.focus();
}

function finish(){
  const n=G.qs.length,pct=Math.round(G.ok/n*100);
  const verdict=pct>=80?'ნამდვილი კინომანი! 🎬':pct>=50?'კარგი შედეგია!':'კიდევ ერთი სეანსი გჭირდება 🍿';
  const lab=k=>FIELDS.find(f=>f[0]===k)[1];
  app.innerHTML=`
  <span class="star">★</span>
  <h1 style="text-align:center">შედეგი</h1>
  <div class="card">
    <div class="score">${G.score}<span style="font-size:1.2rem;color:var(--mute)"> / ${n*10}</span></div>
    <p class="sub" style="text-align:center;margin-bottom:0">${verdict}<br>სწორია ${G.ok} / ${n} (${pct}%) · საუკეთესო სერია: ${G.best}</p>
  </div>
  ${G.miss.length?`<div class="card"><p class="lbl">შეცდომები</p><ul class="miss">${G.miss.map(m=>`<li>${m.r.y} — ${fs(m.r.f)}<small>${lab(m.k)}: სწორია „${fs(m.ans)}“ · შენი პასუხი: „${fs(m.chosen)}“</small></li>`).join('')}</ul></div>`:''}
  <button class="btn" id="again">თავიდან</button>
  <button class="btn ghost" id="menu">მენიუ</button>`;
  document.getElementById('again').onclick=start;
  document.getElementById('menu').onclick=home;
}
home();
