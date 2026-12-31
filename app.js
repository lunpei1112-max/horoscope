const $=s=>document.querySelector(s);
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getUTCFullYear()}-${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())}`;
const today=()=>iso(new Date(Date.now()+8*3600e3));
const skyOf=s=>Astro.sky(new Date(s+'T04:00:00Z')); // 台灣中午
const houseOf=(ps,sign)=>(ps-sign+12)%12+1;
let showSigns=false, sign=+(store.get('mine')||store.get('sign')||0), date=today(), tab=new Date(Date.now()+8*3600e3).getUTCDay()===0?'week':'day';

/* 整宮相位：只看星座間隔（希臘占星做法）；隔 1 或 5 座不成相位 */
const ASPECT={0:['合相',.6],2:['六分相',.8],3:['四分相',-.9],4:['三分相',1],6:['對分相',-.7]};
const dist=(a,b)=>Math.min((b-a+12)%12,(a-b+12)%12);
function aspect(lon,s){const a=ASPECT[dist(s,Math.floor(lon/30))];return a?{n:a[0],v:a[1]}:null}
const WEIGHT={ // 領域: 行星權重、重點宮位
 all:{p:{Sun:1,Moon:1.4,Mercury:.6,Venus:.8,Mars:.8,Jupiter:.8,Saturn:.7},h:[1,5,9,10,11]},
 love:{p:{Moon:1.4,Venus:1.6,Mars:.7,Sun:.4},h:[5,7,11,1]},
 work:{p:{Sun:1,Mercury:1,Mars:1,Saturn:.8,Moon:.8},h:[10,6,3,11]},
 money:{p:{Jupiter:1.3,Venus:1,Moon:1,Saturn:.8,Mercury:.6},h:[2,8,10,11]}};
/* 傳統吉凶星：金、木為吉，火、土為凶 */
const NATURE={Sun:0,Moon:0,Mercury:0,Venus:.35,Mars:-.35,Jupiter:.4,Saturn:-.3};
const BASE=56;
function detail(sky,s,key){
  const w=WEIGHT[key], k=42/Object.values(w.p).reduce((a,b)=>a+b,0);
  const rows=Object.entries(w.p).map(([p,wt])=>{
    const a=aspect(sky[p].lon,s), h=houseOf(sky[p].sign,s), why=[];
    let v=a?a.v:-.05; why.push(a?a.n:'不成相位');
    if(a&&dist(s,sky[p].sign)===0&&NATURE[p]){v+=NATURE[p];why.push(NATURE[p]>0?'吉星合相':'凶星合相')}
    if(w.h.includes(h)){v+=.3+NATURE[p]*.5;why.push(`落重點第${h}宮`)}
    if(sky[p].retro){v-=.2;why.push('逆行')}
    return {p,why:why.join('＋'),pts:Math.round(v*wt*k)};
  });
  const raw=rows.reduce((t,r)=>t+r.pts,BASE);
  return {rows,raw,score:Math.max(30,Math.min(98,raw))};
}
const score=(sky,s,key)=>detail(sky,s,key).score;
const signed=n=>n>0?'+'+n:String(n);
function basisTable(sky,d){
  return `<details class="why"><summary>為什麼是 ${d.score} 分</summary><table><tr><th>行星</th><th>依據</th><th>加減</th></tr><tr><td>基準</td><td>本 App 設定</td><td>${BASE}</td></tr>${d.rows.map(r=>`<tr><td>${PNAME[r.p]}<small>${sn(sky[r.p].sign)}</small></td><td>${r.why}</td><td class="${r.pts>0?'good':r.pts<0?'bad':''}">${signed(r.pts)}</td></tr>`).join('')}<tr><td>合計</td><td>${d.raw===d.score?'':'超出範圍，限制在 30–98'}</td><td><b>${d.score}</b></td></tr></table></details>`;
}
const stars=n=>{const k=n>=85?5:n>=73?4:n>=60?3:n>=48?2:1;return '★'.repeat(k)+'<i>'+'★'.repeat(5-k)+'</i>'};
const level=n=>n>=85?'很順':n>=73?'順':n>=60?'不錯':n>=48?'普通':'保守些';
const TERMS=`<details class="card" id="terms"><summary>看不懂的詞？白話說明</summary><dl class="terms">${[['分數','30～98。85 以上很順、73 以上順、60 以上不錯、48 以上普通，再低就保守些。'],['宮位','把生活分成 12 個領域，例如第 2 宮管金錢、第 7 宮管伴侶。'],['相位','兩顆星之間的角度。'],['合相','兩星靠在一起，力量放大。'],['六分相／三分相','相隔 60°／120°，傳統視為順利。'],['四分相／對分相','相隔 90°／180°，傳統視為有壓力、需要調整。'],['逆行','從地球看行星像在倒退，傳統建議多檢查、先整理。'],['月相','新月到滿月再到殘月的週期。'],['好時段','本 App 自訂：月亮與其他行星成順相位的前後 2 小時。'],['貴人星座','本 App 自訂：當天分數高、又和你成順相位的星座。']].map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl><p class="sub">12 宮位、行星與星座的完整說明在「小學堂」分頁。</p></details>`;
function phaseName(p){return ['新月','眉月','上弦月','盈凸月','滿月','虧凸月','下弦月','殘月'][Math.floor((p+22.5)/45)%8]}
function phaseTip(p){return p<45||p>=337?'適合立新目標，先從小步開始。':p<135?'能量漸增，遇到卡關要做調整。':p<225?'事情見分曉、情緒放大，先看清再回應。':'適合收成、分享與清理，不宜貪多。'}
function hash(str){let h=2166136261;for(const c of str){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
const COLORS={火:[['朱紅','#d9442f'],['橘金','#e98a1f'],['珊瑚','#ef7b6b']],土:[['苔綠','#6f8f4a'],['駝色','#b89468'],['陶土','#a9603f']],風:[['天藍','#5aa9e6'],['鵝黃','#f2d14b'],['淺紫','#a99bd9']],水:[['海軍藍','#2f4b8f'],['湖水綠','#3fa6a0'],['珍珠白','#eeeae0']]};
const PNUM={Sun:[1,4],Moon:[2,7],Mercury:[5],Venus:[6],Mars:[9],Jupiter:[3],Saturn:[8]};
const DAYRULER=['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn'];
const PNAME={Sun:'太陽',Moon:'月亮',Mercury:'水星',Venus:'金星',Mars:'火星',Jupiter:'木星',Saturn:'土星'};
function lucky(sky,s){
  const h=hash(date+s), el=SIGNS[sky.Moon.sign][3];
  const c=COLORS[el][h%COLORS[el].length];
  const day=DAYRULER[new Date(date+'T00:00:00Z').getUTCDay()];
  const nums=[PNUM[day][h%PNUM[day].length], (h>>>5)%40+10];
  return {c,nums,why:`顏色取自月亮今日所在的${el}象，數字取自當日主星${PNAME[day]}`};
}
const sn=i=>SIGNS[i][0];
const link=(u,t)=>`<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const SOURCES=`<details class="card"><summary>推算依據與限制</summary>
<ul><li><b>天文計算（可驗證）</b><span>行星黃經用 ${link('https://ssd.jpl.nasa.gov/planets/approx_pos.html','NASA JPL 近似軌道公式')}；月亮用簡化月球攝動公式。每日依台灣時間計算，月亮換座日分兩段。</span></li>
<li><b>占星傳統（文化規則，非科學）</b><span>整宮相位與不成相位：${link('https://www.wellbeing.com.au/?p=50665','相位說明')}；吉星與凶星：${link('https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Ptolemy/Tetrabiblos/1B*.html','托勒密《四書》')}；宮位意義起源：${link('https://library.keplercollege.org/wp-content/uploads/2022/01/the-planetary-joys.pdf','Brennan 論文')}（本 App 採現代常見說法，與古典不完全相同）。</span></li>
<li><b>本 App 自訂</b><span>分數權重、解讀文字、以所選星座當第 1 宮的做法（可用太陽或上升星座）、幸運色與數字。</span></li></ul>
<p class="sub">目前沒有科學證據顯示星象能預測個人運勢。</p></details>`;
function pl(sky,s,p){const h=houseOf(sky[p].sign,s);return `<li><b>${PL[p].name}在${sn(sky[p].sign)}${sky[p].retro?'（逆行）':''} → 第${h}宮</b><span>${PL[p].span}：${PL[p].t[h-1]}</span></li>`}
function retroNote(sky){
  const tips={Mercury:'水星逆行：合約、訊息、行程多確認一次，適合修訂舊案。',Venus:'金星逆行：舊情與舊喜好回訪，感情與大額消費先別急著定案。',Mars:'火星逆行：推進阻力大，先修正方法再加力。',Jupiter:'木星逆行：擴張放慢，回頭打穩基礎。',Saturn:'土星逆行：重新檢視未完成的責任。'};
  return Object.keys(tips).filter(p=>sky[p].retro).map(p=>`<p class="warn">${tips[p]}</p>`).join('');
}
function dayView(){
  const segs=segments(date), si=currentSeg(segs), sky=segs[si].sky, s=sign, mh=houseOf(sky.Moon.sign,s), P=plan(date,sky,s);
  const keys=[['all','整體',0],['love','愛情',1],['work','工作',2],['money','財運',3]];
  const extra={love:['Venus'],work:['Mercury','Mars'],money:['Jupiter','Venus'],all:['Sun']};
  const L=lucky(sky,s);
  const cards=keys.map(([k,n,i])=>{const d=detail(sky,s,k), sc=d.score;
    return `<section class="card d-${k}"><h3><u></u>${n}<span class="stars">${stars(sc)}</span><em>${sc}</em></h3><p class="lv">${level(sc)}</p><p>${P.text[i]}</p><details class="why"><summary>星象依據</summary><p class="sub">月亮在${sn(sky.Moon.sign)}＝第${mh}宮（${HOUSE[mh-1]}）</p><ul>${extra[k].map(p=>pl(sky,s,p)).join('')}</ul></details>${basisTable(sky,d)}</section>`}).join('');
  const asp=Astro.BODIES.map(p=>{const a=aspect(sky[p].lon,s);return `<tr><td>${PNAME[p]}</td><td>${sn(sky[p].sign).slice(0,-1)} ${Math.floor(sky[p].deg)}°${sky[p].retro?' ℞':''}</td><td>${houseOf(sky[p].sign,s)}宮</td><td class="${a?(a.v>0?'good':'bad'):''}">${a?a.n:'—'}</td></tr>`}).join('');
  let trend='';
  for(let i=-3;i<=3;i++){const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+i);const ds=iso(d),sc=fullDay(segments(ds),s,'all').score;
    trend+=`<button data-d="${ds}" class="${i?'':'on'}"><span style="height:${sc*.7}px"></span><b>${sc}</b><small>${d.getUTCMonth()+1}/${d.getUTCDate()}</small></button>`}
  const times=segs.map((g,i)=>`${hm(g.a)}–${i===segs.length-1?'24:00':hm(g.b)}`);
  const swap=segs.length<2?'':`<p class="warn">月亮 ${hm(segs[1].a)} 從${sn(segs[0].sky.Moon.sign)}進入${sn(segs[1].sky.Moon.sign)}（時間誤差約 10 分鐘），今天分兩段看：</p><div class="segs">${segs.map((g,i)=>`<button data-seg="${i}" class="${i===si?'on':''}">${times[i]}<small>月亮在${sn(g.sky.Moon.sign)}・整體 ${score(g.sky,s,'all')}</small></button>`).join('')}</div>`;
  const [bn,bs]=keys.slice(1).map(([k,n])=>[n,score(sky,s,k)]).sort((x,y)=>y[1]-x[1])[0];
  return `${swap}<section class="card hero"><p class="remind">${P.remind}</p><div class="chips"><button data-jump="terms">看不懂的詞？</button></div>
  <h3>今日三重點</h3><ol class="top3">
  <li><small>最順的領域</small><b>${bn}　${bs} 分（${level(bs)}）</b></li>
  <li><small class="good">可以做</small><b>${P.dos[0]}</b></li>
  <li><small class="bad">要避免</small><b>${P.donts[0]}</b></li></ol>
  <p><b>好時段</b>　${P.good||'今天沒有明顯好時段'}${P.care?`<br><b>留意時段</b>　${P.care}`:''}</p>
  <p><b>貴人星座</b>　${P.helpers.map(sn).join('、')}</p>
  <div class="lucky"><span><i style="background:${L.c[1]}"></i>幸運色 ${L.c[0]}</span><span>幸運數字 <b>${L.nums.join('、')}</b></span></div>
  ${P.dos.length>1||P.donts.length>1?`<details class="why"><summary>更多行動建議</summary><ul>${P.dos.slice(1).map(x=>`<li>可以做：${x}</li>`).join('')}${P.donts.slice(1).map(x=>`<li>要避免：${x}</li>`).join('')}</ul></details>`:''}
  <details class="why"><summary>這些是怎麼算的</summary><p class="sub">月亮在${sn(sky.Moon.sign)}，走到你的第${mh}宮「${HOUSE[mh-1]}」；日月夾角 ${Math.round(sky.phase)}°（${phaseName(sky.phase)}）：${phaseTip(sky.phase)}</p>
  <p class="sub">${P.hits.length?P.hits.map(h=>`${hm(h.t)} 月亮與${PNAME[h.p]}${h.name}`).join('；'):'今天月亮沒有與其他行星成準確相位'}。整天判定：${['偏順','平穩','偏緊'][P.st]}。</p>
  <p class="sub">本 App 自訂：時段取相位前後 2 小時；貴人星座取與本座成六分或三分相中，當天整體分數最高的兩個。</p>
  <p class="sub">幸運色與數字屬趣味項目，沒有占星典籍推算依據。${L.why}。</p></details></section>
  ${retroNote(sky)}${cards}
  <section class="card"><h3>前後三天走勢</h3><p class="sub">整體分數；換座日依兩段時間長短加權。</p><div class="trend">${trend}</div></section>
  <details class="card"><summary>深入：長期行運與推算依據</summary><ul>${['Jupiter','Saturn'].map(p=>pl(sky,s,p)).join('')}</ul>
  <table><tr><th>行星</th><th>位置</th><th>太陽宮</th><th>相位</th></tr>${asp}</table>
  </details>
  ${TERMS}
  ${SOURCES}`;
}
/* 月亮換座：以台灣時間 00:00–24:00 切段，找到換座的分鐘 */
const hm=t=>{const d=new Date(t+8*3600e3);return pad(d.getUTCHours())+':'+pad(d.getUTCMinutes())};
/* v1.4：當天月亮與其他行星的度數相位（台灣時間），用來定順緊與時段 */
const DEG={0:'合相',60:'六分相',90:'四分相',120:'三分相',180:'對分相',240:'三分相',270:'四分相',300:'六分相'};
const hitCache={};
function moonHits(ds){
  if(hitCache[ds])return hitCache[ds];
  const t0=Date.parse(ds+'T00:00:00+08:00'), out=[], gap=(q,p,a)=>((q.Moon.lon-q[p].lon-a)%360+540)%360-180;
  let prev=Astro.sky(new Date(t0));
  for(let t=t0+18e5;t<=t0+86400e3;t+=18e5){
    const cur=Astro.sky(new Date(t));
    for(const p of Astro.BODIES){ if(p==='Moon')continue;
      for(const a in DEG){const x=gap(prev,p,+a), y=gap(cur,p,+a);
        if(x<0&&y>=0&&y<10){const at=t-18e5+18e5*(-x)/(y-x);
          const v=+a%180===0&&+a===0?(NATURE[p]>0?1:NATURE[p]<0?-1:0):(+a===90||+a===180||+a===270)?-1:1;
          out.push({p,name:DEG[a],t:at,v});}}}
    prev=cur;
  }
  return hitCache[ds]=out.sort((m,n)=>m.t-n.t);
}
function plan(ds,sky,s){
  const hits=moonHits(ds), sum=hits.reduce((t,h)=>t+h.v,0), st=sum>0?0:sum<0?2:1;
  const D=DAY[houseOf(sky.Moon.sign,s)-1], t0=Date.parse(ds+'T00:00:00+08:00');
  const span=list=>{const r=[];for(const h of list){const a=Math.max(t0,h.t-72e5),b=Math.min(t0+86400e3,h.t+72e5),l=r[r.length-1];if(l&&a<=l[1])l[1]=b;else r.push([a,b])}
    return r.map(([a,b])=>`${hm(a)}–${b>=t0+86400e3?'24:00':hm(b)}`).join('、')};
  const up=hits.find(h=>h.v>0), down=hits.find(h=>h.v<0);
  const helpers=SIGNS.map((x,i)=>i).filter(i=>[2,4].includes(dist(s,i))).map(i=>[i,fullDay(segments(ds),i,'all').score]).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>x[0]);
  return {st,D,hits,
    text:[['all','Sun'],['love','Venus'],['work','Mars'],['money','Mercury']].map(([k,p],i)=>{const h=hits.find(x=>x.v);return D[i][st]+BG[k][houseOf(sky[p].sign,s)-1]+(h?HIT[h.p][h.v>0?0:1][i]:'')}), remind:D[4][st],
    dos:[D[5][st===2?1:0],up?PDO[up.p]:SUNDO[houseOf(sky.Sun.sign,s)-1]],
    donts:[D[5][2],down?PNO[down.p]:sky.phase>=135&&sky.phase<225?'情緒高點時定案':null].filter(Boolean),
    good:span(hits.filter(h=>h.v>0)), care:span(hits.filter(h=>h.v<0)), helpers};
}
function segments(ds){
  const t0=Date.parse(ds+'T00:00:00+08:00'), t1=t0+86400e3, moonAt=t=>Astro.sky(new Date(t)).Moon.sign;
  const first=moonAt(t0), seg=(a,b)=>({a,b,w:(b-a)/86400e3,sky:Astro.sky(new Date((a+b)/2))});
  if(moonAt(t1-1)===first)return [seg(t0,t1)];
  let lo=t0,hi=t1;while(hi-lo>60e3){const m=(lo+hi)/2;moonAt(m)===first?lo=m:hi=m}
  return [seg(t0,hi),seg(hi,t1)];
}
/* 全日分數：各段依時間長短加權 */
function fullDay(segs,s,key){
  const parts=segs.map(g=>({w:g.w,d:detail(g.sky,s,key)}));
  const rows=parts[0].d.rows.map((r,i)=>({p:r.p,pts:Math.round(parts.reduce((t,x)=>t+x.d.rows[i].pts*x.w,0))}));
  const raw=rows.reduce((t,r)=>t+r.pts,BASE);
  return {rows,raw,score:Math.max(30,Math.min(98,raw))};
}
let pick=null; // 換座日手動選的時段
function currentSeg(segs){
  if(segs.length<2)return 0;
  if(pick&&pick.date===date)return pick.i;
  if(date===today())return Date.now()<segs[0].b?0:1;
  return segs[0].w>=segs[1].w?0:1;
}
/* 配對 */
const REL={0:['合相（同星座）','默契快，缺點也會互相放大。','刻意分工，避免兩人卡在同一個盲點。'],
1:['不成相位（相鄰星座）','傳統上彼此「看不見」，節奏與價值差異明顯。','別假設對方懂，把需求講白。'],
2:['六分相（隔兩座）','和諧相位：聊得來、容易互相助攻。','太順易平淡，定期一起嘗試新事。'],
3:['四分相（隔三座）','緊張相位：張力大，常為做法較勁。','先約定衝突規則，把競爭轉向共同目標。'],
4:['三分相（隔四座，同元素）','和諧相位：底層邏輯一致，容易理解彼此。','一起補足兩人都缺的特質。'],
5:['不成相位（隔五座）','像使用不同語言，需要持續調整。','把差異寫成具體約定，少靠猜。'],
6:['對分相（對宮）','緊張但互補，能照見自己的另一面。','輪流主導，不必爭到完全一致。']};
const ELPAIR={火火:'熱度高、行動快，要有人負責踩煞車。',土土:'穩定可靠，留意生活過於固定。',風風:'話題不斷，情感落實要加把勁。',水水:'心靈相通，情緒容易互相傳染。',火土:'一個衝一個穩，步調要協商。',火風:'風助火勢，點子與行動相得益彰。',火水:'熱情與敏感碰撞，語氣是關鍵。',土風:'務實對上理念，用實例溝通。',土水:'水潤土地，照顧與承諾感佳。',風水:'理性對上感受，先回應心情再講道理。'};
let other=+(store.get('other')??6);
function matchView(){
  const a=sign,b=other,d=dist(a,b),R=REL[d];
  const ea=SIGNS[a][3],eb=SIGNS[b][3],ep=ELPAIR[ea+eb]||ELPAIR[eb+ea];
  const same=SIGNS[a][4]===SIGNS[b][4], v=ASPECT[d]?ASPECT[d][1]:-.3, sc=Math.round(65+v*22);
  return `<section class="card"><label>對方星座 <select id="other">${SIGNS.map((x,i)=>`<option value="${i}" ${i===b?'selected':''}>${x[0]}</option>`).join('')}</select></label>
  <h2>${sn(a)} × ${sn(b)}</h2><div class="bar"><span>契合度</span><div><i style="width:${sc}%"></i></div><b>${sc}</b></div>
  <p class="sub">依據：兩星座間隔 ${d} 座＝${R[0]}。分數＝65＋相位值(${v})×22，是本 App 自訂換算。只看太陽星座，不含完整星盤。</p></section>
  <section class="card"><h3>相位關係</h3><p>${R[1]}</p><h3>元素互動（${ea}＋${eb}）</h3><p>${ep}</p><h3>行動模式（${SIGNS[a][4]}＋${SIGNS[b][4]}）</h3><p>${same?'做事態度相似，也容易互不相讓。':'擅長的階段不同，可以接力。'}</p><h3>相處建議</h3><p>${R[2]}</p>
  <p class="sub">你的優勢：${SIGNS[a][6]}；需留意：${SIGNS[a][7]}。<br>對方優勢：${SIGNS[b][6]}；需留意：${SIGNS[b][7]}。</p></section>${SOURCES}`;
}
function render(){
  const x=SIGNS[sign];
  document.querySelectorAll('#signs button').forEach((b,i)=>b.classList.toggle('on',i===sign));
  $('#title').innerHTML=`${x[1]} ${x[0]} <small>${x[2]}・${x[3]}象・${x[4]}・守護星 ${x[5]}</small>`;
  const noSign=['natal','set','learn'].includes(tab), mine=store.get('mine');
  $('#datebar').hidden=['match','set','learn'].includes(tab);
  $('#date').value=date;
  document.body.dataset.el={火:'fire',土:'earth',風:'air',水:'water'}[x[3]];
  const chosen=!!mine||store.get('sign')!==null;
  $('#title').hidden=noSign; $('#signs').hidden=noSign||(chosen&&!showSigns);
  $('#swap').hidden=noSign||!chosen; $('#swap').textContent=showSigns?'收合':'換星座';
  $('#share').hidden=!['day','week'].includes(tab);
  $('#prev').setAttribute('aria-label','往前');$('#next').setAttribute('aria-label','往後');
  document.querySelectorAll('nav button,#gear').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
  const views={day:dayView,week:weekView,long:longView,events:eventsView,match:matchView,natal:natalView,diary:diaryView,learn:learnView,set:settingsView};
  $('#view').innerHTML=(tab==='day'?firstHelp():'')+views[tab]();
  if($('#hsign'))$('#hsign').onchange=e=>{sign=+e.target.value;store.set('sign',sign);$('#hrows').innerHTML=houseRows(sign)};
  if($('#helpok'))$('#helpok').onclick=()=>{helpDone=true;store.set('seenHelp','1');render()};
  if(tab==='natal')bindRise();
  bindExtra();
  if(tab==='match')$('#other').onchange=e=>{other=+e.target.value;store.set('other',other);render()};
  document.querySelectorAll('.segs button').forEach(b=>b.onclick=()=>{pick={date,i:+b.dataset.seg};render()});
  document.querySelectorAll('.trend button').forEach(b=>b.onclick=()=>{date=b.dataset.d;render()});
}
function shift(n){const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);setDate(iso(d))}
function setDate(v){if(v>='1900-01-01'&&v<='2050-12-31'){date=v}render()}
$('#signs').innerHTML=SIGNS.map(x=>`<button class="e-${{火:'fire',土:'earth',風:'air',水:'water'}[x[3]]}"><b>${x[1]}\uFE0E</b>${x[0].slice(0,-1)}</button>`).join('');
document.querySelectorAll('#signs button').forEach((b,i)=>b.onclick=()=>{sign=i;store.set('sign',i);showSigns=false;render()});
document.querySelectorAll('nav button,#gear').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render()});
function step(n){
  if(tab==='long'||tab==='events'){const y=+date.slice(0,4),m=+date.slice(5,7)-1;
    const d=tab==='events'||span==='year'?Date.UTC(y+n,m,1):Date.UTC(y,m+n,1);setDate(iso(new Date(d)))}
  else shift(tab==='week'?7*n:n);
}
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);
$('#share').onclick=share;$('#link').onclick=shareLink;$('#swap').onclick=()=>{showSigns=!showSigns;render()};
$('#today').onclick=()=>setDate(today());
$('#date').onchange=e=>setDate(e.target.value);
let lastToday=today();
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&today()!==lastToday){if(date===lastToday)date=today();lastToday=today();render()}});
const isNewUser=!['seenHelp','sign','mine','diary','horo-seen'].some(k=>store.get(k)!==null);
applyPrefs();
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
/* 更新提示：版本只記在使用者自己的裝置，不上傳任何資料 */
(function(){
var CUR="v1.20",NOTES=["新增「👋 這個 App 我有在用」打招呼按鈕","「匿名意見回饋」改成明顯的按鈕（在「ⓘ 關於」最下方的完整說明裡）"],KEY="horo-seen";
function box(title,lines,label,fn){
  var old=document.getElementById('upd-box');if(old)old.remove();
  var d=document.createElement('div');d.id='upd-box';d.setAttribute('role','status');
  d.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:9999;max-width:520px;margin:auto;max-height:65vh;overflow:auto;background:#fff;color:#1b1b2f;border:2px solid #f0a500;border-radius:14px;padding:14px 16px;box-shadow:0 8px 30px rgba(0,0,0,.45);font:15px/1.6 system-ui,sans-serif;text-align:left';
  var h=document.createElement('div');h.textContent=title;h.style.cssText='font-weight:700;margin-bottom:4px';d.appendChild(h);
  lines.forEach(function(t){var p=document.createElement('div');p.textContent=t;d.appendChild(p)});
  var b=document.createElement('button');b.type='button';b.textContent=label;
  b.style.cssText='margin-top:10px;width:100%;padding:10px;border:0;border-radius:10px;background:#1b1b2f;color:#fff;font:700 15px system-ui,sans-serif;cursor:pointer';
  b.onclick=function(){d.remove();fn()};d.appendChild(b);document.body.appendChild(d);
}
function seen(){try{return localStorage.getItem(KEY)}catch(e){return null}}
if(isNewUser){try{localStorage.setItem(KEY,CUR)}catch(e){}}
else if(seen()!==CUR)box('🆕 已更新到 '+CUR,NOTES.map(function(t){return '・'+t}),'知道了',function(){try{localStorage.setItem(KEY,CUR)}catch(e){}});
function num(x){return x.split('.').map(Number)}
function newer(a,b){a=num(a);b=num(b);for(var i=0;i<Math.max(a.length,b.length);i++){var d=(a[i]||0)-(b[i]||0);if(d)return d>0}return false}
function check(){
  if(location.protocol==='file:')return;
  fetch(location.pathname+'?upd='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.text():''}).then(function(t){
    var m=t.match(/class="ver">v([\d.]+)</);
    if(m&&newer(m[1],CUR.slice(1)))box('有新版 v'+m[1],['目前開著的是 '+CUR+'，日記與設定會保留。'],'點此更新',function(){location.replace(location.pathname+'?v='+m[1]+location.hash)});
  }).catch(function(){});
}
check();
document.addEventListener('visibilitychange',function(){if(!document.hidden)check()});
})();
/* v1.18 意見回饋：把目前版本號帶進表單，不帶任何個人資料 */
$('#feedback').href+='?usp=pp_url&entry.1541192796='+encodeURIComponent($('.ver').textContent);
/* v1.19 歡迎頁：第一次打開顯示一次，之後由「ⓘ 關於」開啟 */
(function(){
  var d=$('#intro'),K='horo-intro';if(!d.showModal)return;
  $('#intro-fb').href=$('#feedback').href;
  function mark(){try{localStorage.setItem(K,'1')}catch(e){}}
  d.addEventListener('close',mark);d.addEventListener('cancel',mark);
  $('#aboutbtn').onclick=function(){d.showModal();d.scrollTop=0};
  $('#intro-ok').onclick=function(){mark();d.close()};
  $('#intro-more').onclick=function(e){e.preventDefault();mark();d.close();var a=$('#about');a.open=true;a.scrollIntoView({behavior:'smooth'})};
  var s=null;try{s=localStorage.getItem(K)}catch(e){}
  if(!s)d.showModal();
})();
/* v1.20 打招呼：開啟同一份匿名表單，招呼語先填好，由使用者自己按「提交」 */
document.querySelectorAll('a.hi').forEach(function(a){a.href=$('#feedback').href+'&entry.2144271574='+encodeURIComponent('👋 這個 App 我有在用')});
