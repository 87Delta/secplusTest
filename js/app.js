(()=>{
const Q=window.QUESTIONS,D=window.DOMAINS,$=s=>document.querySelector(s),app=$('#app'),by={};Q.forEach(q=>by[q.id]=q);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
let S;try{S=JSON.parse(localStorage.getItem('secplus-v1'))}catch(e){}
S=S||{};S.ans=S.ans||{};S.hist=S.hist||{};S.pf=S.pf||{size:10,rand:false,com:true,unans:false};
const save=()=>{try{localStorage.setItem('secplus-v1',JSON.stringify(S))}catch(e){}};
const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const same=(a,b)=>a.length==b.length&&a.every(x=>b.includes(x));
const pct=(a,b)=>b?Math.round(100*a/b):0,scaled=(c,n)=>Math.round(100+800*c/n);
const fmt=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const pick=(cur,l,chk,type)=>type=='radio'?[l]:chk?[...cur,l]:cur.filter(x=>x!=l);
let tm=null,H=null,P=null,R=null,LAST=null,armed={};
const LIM={q10:15,q30:35,q50:60,sim:90};

/* ---------- shared question card ---------- */
const cmts=q=>q.c.length?`<div class="cm"><h4>Discussion</h4>${q.c.map(([v,t])=>`<p>${v?`<b>${v}</b> `:''}${esc(t)}</p>`).join('')}</div>`:'';
const altNote=q=>q.alt?`<div class="alt">The comments suggest the answer is <b>${q.alt}</b>, not ${q.a.join(' and ')}.</div>`:'';
function card(q,n,o){
  const sel=o.sel||[];
  const opts=q.o.map(([l,t])=>{let c='opt';if(sel.includes(l))c+=' on';if(o.reveal){if(q.a.includes(l))c+=' right';else if(sel.includes(l))c+=' wrong'}
    return `<label class="${c}"><input type="${q.m?'checkbox':'radio'}" name="q${q.id}" data-q="${q.id}" value="${l}" ${sel.includes(l)?'checked':''} ${o.lock?'disabled':''}><b>${l}</b><span>${esc(t)}</span></label>`}).join('');
  let fb='';
  if(o.reveal){const ok=same(sel,q.a);fb=`<div class="fb ${ok?'ok':'bad'}">${sel.length?(ok?'Correct.':'Incorrect.'):'Not answered.'} Answer: <b>${q.a.join(', ')}</b></div>`+altNote(q)+(o.com?cmts(q):'')}
  return `<article class="card" id="c${q.id}"><div class="qh"><span>Question ${n}</span><span class="dm">${D[q.d]}</span></div><p class="qt">${esc(q.q)}</p>${q.m?`<p class="hint">Select ${q.a.length}.</p>`:''}<div class="opts">${opts}</div>${o.foot||''}${fb}</article>`}

/* ---------- events ---------- */
const ACT={};
app.addEventListener('change',e=>{const t=e.target;if(t.dataset.q&&H)H(+t.dataset.q,t.value,t.checked,t.type)});
app.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&ACT[b.dataset.a])ACT[b.dataset.a](b.dataset.v,b)});
const routes={'':home,practice,quiz,sim};
function route(){clearInterval(tm);H=null;const h=location.hash.replace(/^#\/?/,'').split('/')[0];(routes[h]||home)();scrollTo(0,0);
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('cur',a.getAttribute('href')=='#/'+h))}
addEventListener('hashchange',route);

/* ---------- home ---------- */
function home(){
  const a=Object.values(S.ans),ok=a.filter(x=>x.ok).length,hs=Object.values(S.hist).flat();
  const last=hs.sort((x,y)=>y.t-x.t)[0];
  app.innerHTML=`<h1>CompTIA Security+ SY0-701</h1><p class="sub">${Q.length} exam-style questions with community discussion. Pick a way to study.</p>
  <div class="tiles">
   <a class="tile" href="#/practice"><b>Practice mode</b><span>No timer. Choose how many questions to see, shuffle them, and read the comments after you answer.</span><i>?</i></a>
   <a class="tile" href="#/quiz"><b>Short quizzes</b><span>10, 30 or 50 random questions against the clock, with a domain breakdown and score trend.</span><i>10</i></a>
   <a class="tile" href="#/sim"><b>Simulated test</b><span>90 random questions in 90 minutes. Skip and come back, but answer everything before you submit.</span><i>90</i></a></div>
  <div class="stats"><div class="stat"><b>${a.length}</b>practice questions answered</div><div class="stat"><b>${pct(ok,a.length)}%</b>practice accuracy</div><div class="stat"><b>${hs.length}</b>timed attempts</div>${last?`<div class="stat"><b>${last.score}</b>latest scaled score</div>`:''}</div>
  <p><button class="btn ghost sm" data-a="wipe">${armed.wipe?'Click again to erase everything':'Reset all saved progress'}</button></p>`}
ACT.wipe=()=>{if(!armed.wipe){armed.wipe=1;return home()}armed={};S.ans={};S.hist={};save();home()};

/* ---------- practice ---------- */
function startP(){const f=S.pf;let ids=Q.filter(q=>!f.unans||!S.ans[q.id]).map(q=>q.id);if(f.rand)ids=shuf(ids);P={ids,page:0,tmp:{}}}
function practice(){if(!P)startP();drawP()}
const stat=()=>{const a=Object.values(S.ans);return `${a.length} of ${Q.length} answered · ${pct(a.filter(x=>x.ok).length,a.length)}% correct`};
function pcard(q,n){const a=S.ans[q.id];
  return a?card(q,n,{sel:a.s,reveal:1,lock:1,com:S.pf.com}):card(q,n,{sel:P.tmp[q.id],foot:`<div class="foot"><button class="btn sm" data-a="sub" data-v="${q.id}" data-n="${n}">Submit answer</button><span class="msg"></span></div>`})}
function drawP(){
  const f=S.pf,pages=Math.max(1,Math.ceil(P.ids.length/f.size));P.page=Math.min(P.page,pages-1);
  const sl=P.ids.slice(P.page*f.size,(P.page+1)*f.size);
  app.innerHTML=`<h1>Practice mode</h1><p class="sub">No timer. Submit an answer to see whether you got it right.</p>
  <section class="panel"><div class="row"><span>Questions per page</span><div class="seg">${[10,30,50,100].map(s=>`<button data-a="size" data-v="${s}" class="${f.size==s?'on':''}">${s}</button>`).join('')}</div></div>
  <div class="row chk"><label><input type="checkbox" data-o="rand" ${f.rand?'checked':''}> Randomize order</label><label><input type="checkbox" data-o="com" ${f.com?'checked':''}> Show comments after answering</label><label><input type="checkbox" data-o="unans" ${f.unans?'checked':''}> Only unanswered</label></div>
  <div class="row"><button class="btn sm" data-a="reshuf">Reshuffle &amp; restart</button><button class="btn ghost sm" data-a="clr">${armed.clr?'Click again to confirm':'Clear answered questions'}</button><span class="muted" id="st">${stat()}</span></div></section>
  ${sl.length?sl.map((id,i)=>pcard(by[id],P.page*f.size+i+1)).join(''):'<p class="empty">No questions to show. Clear answered questions or turn off "Only unanswered".</p>'}
  <div class="pager"><button class="btn ghost" data-a="pg" data-v="-1" ${P.page?'':'disabled'}>Previous</button><span>Page ${P.page+1} of ${pages}</span><button class="btn" data-a="pg" data-v="1" ${P.page<pages-1?'':'disabled'}>Next</button></div>`;
  H=(id,l,c,t)=>{P.tmp[id]=pick(P.tmp[id]||[],l,c,t);document.querySelectorAll(`#c${id} .opt`).forEach(o=>o.classList.toggle('on',o.querySelector('input').checked))}}
app.addEventListener('change',e=>{const o=e.target.dataset.o;if(!o)return;S.pf[o]=e.target.checked;save();if(o!='com')startP();drawP()});
ACT.size=v=>{S.pf.size=+v;save();P.page=0;drawP()};
ACT.pg=v=>{P.page+=+v;drawP();scrollTo(0,0)};
ACT.reshuf=()=>{startP();drawP()};
ACT.clr=()=>{if(!armed.clr){armed.clr=1;return drawP()}armed={};S.ans={};P.tmp={};save();startP();drawP()};
ACT.sub=(id,b)=>{const q=by[id],sel=P.tmp[id]||[],need=q.m?q.a.length:1;
  if(sel.length!=need){b.nextElementSibling.textContent=`Select ${need} answer${need>1?'s':''} first.`;return}
  S.ans[id]={s:sel,ok:same(sel,q.a)};save();$('#c'+id).outerHTML=pcard(q,+b.dataset.n);$('#st').textContent=stat()};

/* ---------- quiz & sim setup ---------- */
const best=k=>{const h=S.hist[k]||[];return h.length?`Last ${h[h.length-1].score} · Best ${Math.max(...h.map(x=>x.score))}`:'No attempts yet'};
function quiz(){
  if(R&&R.kind=='quiz'&&!R.done)return drawRun();
  app.innerHTML=`<h1>Short quizzes</h1><p class="sub">Fresh random questions every time. Comments stay hidden until you review.</p><div class="tiles">`+
  [10,30,50].map(n=>`<a class="tile" href="#/quiz" data-a="startq" data-v="${n}"><b>${n} questions</b><span>${LIM['q'+n]} minutes · ${best('q'+n)}</span><i>${n}</i></a>`).join('')+`</div>`}
function sim(){
  if(R&&R.kind=='sim'&&!R.done)return drawRun();
  app.innerHTML=`<h1>Simulated test</h1><p class="sub">${Math.min(90,Q.length)} random questions, 90 minutes. Comments are off. You can skip and return, but every question needs an answer before you can submit.</p><p>${best('sim')}</p><p><button class="btn" data-a="starts">Start the test</button></p>`}
ACT.startq=v=>startRun('quiz',+v);ACT.starts=()=>startRun('sim',Math.min(90,Q.length));
function startRun(kind,n){const key=kind=='sim'?'sim':'q'+n;
  R={kind,key,ids:shuf(Q.map(q=>q.id)).slice(0,n),ans:{},skip:{},i:0,t0:Date.now(),end:Date.now()+LIM[key]*6e4,done:false};drawRun()}

/* ---------- running a timed attempt ---------- */
const isAns=id=>R.ans[id]&&R.ans[id].length==by[id].a.length;
function drawRun(){
  const q=by[R.ids[R.i]],n=R.ids.length,done=R.ids.filter(isAns).length,sim=R.kind=='sim',left=n-done;
  app.innerHTML=`<div class="bar"><div><b id="tm"></b><small>${sim?'Simulated test':'Quiz of '+n}</small></div><div>${done} / ${n} answered</div><button class="btn sm" data-a="fin" ${sim&&left?'disabled':''}>${sim?'Submit test':'Finish quiz'}</button></div>
  <p class="muted">${sim?(left?`Answer ${left} more question${left>1?'s':''} to unlock submit.`:'All answered. You can submit.'):(left?`${left} unanswered will count as incorrect.`:'')}</p>
  ${card(q,R.i+1,{sel:R.ans[q.id]})}
  <div class="nav"><button class="btn ghost" data-a="go" data-v="${R.i-1}" ${R.i?'':'disabled'}>Previous</button>${sim?`<button class="btn ghost" data-a="skip">Skip for now</button>`:''}<button class="btn" data-a="go" data-v="${R.i+1}" ${R.i<n-1?'':'disabled'}>Next</button></div>
  <div class="pal">${R.ids.map((id,i)=>`<button data-a="go" data-v="${i}" aria-label="Question ${i+1}" class="${i==R.i?'cur ':''}${isAns(id)?'done':R.skip[id]?'skip':''}">${i+1}</button>`).join('')}</div>`;
  H=(id,l,c,t)=>{const a=pick(R.ans[id]||[],l,c,t);if(a.length)R.ans[id]=a;else delete R.ans[id];delete R.skip[id];drawRun()};
  clearInterval(tm);const upd=()=>{const s=Math.max(0,Math.round((R.end-Date.now())/1e3)),e=$('#tm');if(e){e.textContent=fmt(s);e.classList.toggle('low',s<300)}if(s<=0){clearInterval(tm);finish(true)}};upd();tm=setInterval(upd,1e3)}
ACT.go=v=>{R.i=Math.max(0,Math.min(R.ids.length-1,+v));drawRun();scrollTo(0,0)};
ACT.skip=()=>{const n=R.ids.length;R.skip[R.ids[R.i]]=1;for(let k=1;k<n;k++){const j=(R.i+k)%n;if(!isAns(R.ids[j])){R.i=j;break}}drawRun();scrollTo(0,0)};
ACT.fin=()=>finish(false);

/* ---------- results ---------- */
function finish(auto){
  if(!R||R.done)return;clearInterval(tm);R.done=true;
  const dom={};let c=0;
  R.ids.forEach(id=>{const q=by[id],ok=R.ans[id]&&same(R.ans[id],q.a);dom[q.d]=dom[q.d]||{c:0,t:0};dom[q.d].t++;if(ok){c++;dom[q.d].c++}});
  const n=R.ids.length,secs=Math.min(Math.round((Date.now()-R.t0)/1e3),LIM[R.key]*60),h=S.hist[R.key]=S.hist[R.key]||[],prev=h[h.length-1]||null;
  const entry={t:Date.now(),c,n,score:scaled(c,n),secs};h.push(entry);save();
  LAST={...R,entry,prev,dom,auto,unans:R.ids.filter(id=>!R.ans[id]).length};
  location.hash=R.kind=='sim'?'#/sim':'#/quiz';drawRes()}
function chart(h){h=h.slice(-12);const W=640,Ht=230,p=40,x=i=>h.length>1?p+i*(W-2*p)/(h.length-1):W/2,y=v=>Ht-34-(v-100)/800*(Ht-34-p);
  return `<svg viewBox="0 0 ${W} ${Ht}" class="chart" role="img" aria-label="Scaled score history"><line class="pass" x1="${p}" x2="${W-p}" y1="${y(750)}" y2="${y(750)}"/><text class="ax" x="${W-p}" y="${y(750)-5}" text-anchor="end">Passing 750</text>${[100,500,900].map(v=>`<text class="ax" x="2" y="${y(v)+4}">${v}</text>`).join('')}<polyline class="ln" points="${h.map((e,i)=>x(i)+','+y(e.score)).join(' ')}"/>${h.map((e,i)=>{const l=i==h.length-1;return `<circle cx="${x(i)}" cy="${y(e.score)}" r="${l?8:5}" class="${l?'now':'pt'}"/><text class="lb" x="${x(i)}" y="${y(e.score)-13}" text-anchor="middle">${e.score}</text><text class="ax" x="${x(i)}" y="${Ht-10}" text-anchor="middle">${l?'Now':new Date(e.t).toLocaleDateString(undefined,{month:'short',day:'numeric'})}</text>`}).join('')}</svg>`}
function drawRes(){
  if(!LAST)return;const L=LAST,e=L.entry,sim=L.kind=='sim',w=sim?'test':'quiz',pass=e.score>=750,h=S.hist[L.key],doms=Object.keys(D).filter(k=>L.dom[k]);
  const weak=doms.map(k=>[k,pct(L.dom[k].c,L.dom[k].t)]).sort((a,b)=>a[1]-b[1])[0];
  app.innerHTML=`<h1>${sim?'Test':'Quiz'} results</h1>${L.auto?'<p class="alt">Time ran out, so the attempt was submitted for you.</p>':''}
  <section class="panel score"><div><div class="big ${pass?'pass':'fail'}">${e.score}</div><div class="muted">Scaled score (100–900) · ${pass?'at or above the 750 pass mark':'below the 750 pass mark'}</div></div>
  <div><p><b>${e.c}</b> correct<br><b>${e.n-e.c}</b> incorrect${L.unans?` (${L.unans} unanswered)`:''}<br>${pct(e.c,e.n)}% · ${fmt(e.secs)} used of ${LIM[L.key]}:00</p>${L.prev?`<p>Previous score <b>${L.prev.score}</b> → now <b>${e.score}</b> (${e.score>=L.prev.score?'+':''}${e.score-L.prev.score})</p>`:''}</div></section>
  <h2>${L.prev?'Your scores on this '+(sim?'test':'quiz length'):'Score history'}</h2><div class="panel">${chart(h)}${h.length<2?`<p class="muted">Take another ${sim?'test':'quiz of '+e.n+' questions'} to see how you're trending.</p>`:''}</div>
  <h2>Understanding by domain</h2><div class="panel">${doms.map(k=>{const d=L.dom[k],p=pct(d.c,d.t);return `<div class="dom"><div><span>${D[k]}</span><span>${p}% · ${d.c}/${d.t}</span></div><div class="track"><div class="fill ${p<60?'lo':p>=80?'hi':''}" style="width:${p}%"></div></div></div>`}).join('')}${weak&&weak[1]<80?`<p class="muted">Weakest here: ${D[weak[0]]}. Practice mode is a good place to work on it.</p>`:''}
  <p class="muted">Domain labels are assigned by topic keywords, so treat them as a guide. The scaled score is a straight-line estimate; the real exam does not publish its exact scoring.</p></div>
  <div class="acts"><button class="btn" data-a="review" data-v="all">Review ${w}</button><button class="btn ghost" data-a="again">Start a new ${w}</button></div>`}
function drawReview(f){
  const L=LAST,wrong=L.ids.filter(id=>!(L.ans[id]&&same(L.ans[id],by[id].a)));
  const list=(f=='wrong'?wrong:L.ids);
  app.innerHTML=`<h1>Review ${L.kind=='sim'?'test':'quiz'}</h1><div class="acts"><button class="btn ghost sm" data-a="back">Back to results</button><div class="seg"><button data-a="review" data-v="all" class="${f!='wrong'?'on':''}">All (${L.ids.length})</button><button data-a="review" data-v="wrong" class="${f=='wrong'?'on':''}">Missed (${wrong.length})</button></div></div>`+
  (list.length?list.map(id=>card(by[id],L.ids.indexOf(id)+1,{sel:L.ans[id],reveal:1,lock:1,com:true})).join(''):'<p class="empty">Nothing missed. Nice work.</p>')}
ACT.review=v=>{drawReview(v);scrollTo(0,0)};
ACT.back=()=>{drawRes();scrollTo(0,0)};
ACT.again=()=>{const k=LAST.kind;R=null;LAST=null;k=='sim'?sim():quiz();scrollTo(0,0)};
function resume(){if(LAST&&R&&R.done){return drawRes()}}
const _q=quiz,_s=sim;
routes.quiz=()=>{if(LAST&&R&&R.done&&R.kind=='quiz')return drawRes();_q()};
routes.sim=()=>{if(LAST&&R&&R.done&&R.kind=='sim')return drawRes();_s()};
route();
})();
