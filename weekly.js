/* 每週運勢：以本週實際天象事件與每日分數組成，文字為本 App 原創 */
const ACT=['先顧好自己的步調','整理收支與手上資源','把話說清楚、把資料讀完','安頓家裡與內心','留時間給喜歡的人和事','清掉待辦、調整作息','和重要的人對齊期待','處理分帳、保險或心結','學點新東西、把眼光放遠','交出看得見的成果','和夥伴交流、盤點願景','收尾、休息、不急著開局'];
const TIER={
 all:[['這週阻力偏多，少開新戰線，守住重要的事就算贏。','節奏容易被打亂，行程請留緩衝。'],['整體平穩，成果來自按部就班。','有順有卡，先後次序排對就不費力。'],['順風的一週，想推的事可以出手。','外在條件有利，主動一點更有收穫。']],
 love:[['感情上容易各說各話，先聽完再回應。','不宜用冷戰或試探換答案。'],['感情溫度持平，小而固定的關心最有用。','沒有大起伏，適合慢慢累積默契。'],['互動氣氛佳，邀約與表達的成功率看好。','關係容易升溫，把心意說出口。']],
 work:[['工作上變數多，重要交付提早做、多留備份。','溝通成本偏高，結論請寫下來。'],['工作按進度走即可，適合補齊細節。','表現穩定，一次專心一件事。'],['執行力有支撐，可爭取任務或提出方案。','合作順手，卡住的案子有機會推動。']],
 money:[['守成為上，大額支出與借貸先緩。','容易有預算外開銷，付款前再核對。'],['收支持平，照預算走最安心。','適合盤點固定支出，不必急著變動。'],['資源流動較順，適合談條件、收款項。','財務感受寬鬆，仍要先設上限。']]};
const tierOf=n=>n>=73?2:n>=60?1:0;
const addDays=(ds,n)=>{const d=new Date(ds+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return iso(d)};
const md=ds=>`${+ds.slice(5,7)}/${+ds.slice(8)}`;
const WD='日一二三四五六', wd=ds=>'週'+WD[new Date(ds+'T00:00:00Z').getUTCDay()];
/* 週日 → 下週一；其他日子 → 本週一 */
function weekStart(ds){const w=new Date(ds+'T00:00:00Z').getUTCDay();return addDays(ds,w===0?1:1-w)}
function events(start,s){
  const out=[];
  for(let i=0;i<7;i++){
    const ds=addDays(start,i), t=Date.parse(ds+'T00:00:00+08:00');
    const a=Astro.sky(new Date(t)), b=Astro.sky(new Date(t+86400e3));
    for(const [deg,name,rank] of [[0,'新月',5],[90,'上弦月',2],[180,'滿月',5],[270,'下弦月',2]]){
      if((deg-a.phase+360)%360 < (b.phase-a.phase+360)%360){
        const k=Astro.sky(new Date(t+43200e3)), h=houseOf(k.Moon.sign,s);
        out.push({ds,rank,title:`${name}（月亮在${sn(k.Moon.sign)}）`,h,text:(deg===0?'適合為此設定新目標：':deg===180?'相關事情容易見分曉：':'適合檢查進度、做調整：')+ACT[h-1]+'。'});
      }
    }
    for(const p of ['Sun','Mercury','Venus','Mars','Jupiter','Saturn']){
      if(a[p].sign!==b[p].sign){const h=houseOf(b[p].sign,s);
        out.push({ds,rank:p==='Jupiter'||p==='Saturn'?6:4,title:`${PNAME[p]}進入${sn(b[p].sign)}`,h,text:`焦點轉到第${h}宮「${HOUSE[h-1]}」。${PL[p].t[h-1]}`})}
      if(a[p].retro!==b[p].retro){const h=houseOf(b[p].sign,s);
        out.push({ds,rank:4,title:`${PNAME[p]}${b[p].retro?'開始逆行':'恢復順行'}`,h,text:(b[p].retro?'相關事項宜回頭檢查、不急著定案：':'先前卡住的事可逐步推進：')+HOUSE[h-1]+'。'})}
    }
  }
  return out;
}
function weekData(start,s){
  const days=Array.from({length:7},(_,i)=>{const ds=addDays(start,i),sky=skyOf(ds),segs=segments(ds),long=segs.reduce((a,b)=>b.w>a.w?b:a);return{ds,sky,segs,h:houseOf(long.sky.Moon.sign,s),d:Object.fromEntries(Object.keys(WEIGHT).map(k=>[k,fullDay(segs,s,k)]))}});
  const dom={};
  for(const k in WEIGHT){
    const rows=Object.keys(WEIGHT[k].p).map(p=>({p,pts:Math.round(days.reduce((t,x)=>t+x.d[k].rows.find(r=>r.p===p).pts,0)/7)}));
    const raw=rows.reduce((t,r)=>t+r.pts,BASE);
    dom[k]={rows,raw,score:Math.max(30,Math.min(98,raw))};
  }
  const seg=[];for(const x of days)for(const g of x.segs){const h=houseOf(g.sky.Moon.sign,s),l=seg[seg.length-1];if(!l||l.h!==h)seg.push({h,from:x.ds,time:hm(g.a)})}
  const rank=[...days].sort((a,b)=>b.d.all.score-a.d.all.score);
  return {days,dom,seg,best:rank[0],worst:rank[6],ev:events(start,s)};
}
function weekView(){
  const s=sign, start=weekStart(date), W=weekData(start,s), end=addDays(start,6), sky=W.days[3].sky;
  const pick=(k,sc)=>{const a=TIER[k][tierOf(sc)];return a[hash(start+s+k)%a.length]};
  const main=[...W.ev].sort((a,b)=>b.rank-a.rank)[0];
  const sunH=houseOf(sky.Sun.sign,s);
  const lead=pick('all',W.dom.all.score)+(main?`本週關鍵在${wd(main.ds)}的「${main.title}」，牽動你的${HOUSE[main.h-1]}。`:`本週沒有重大天象轉換，主軸仍在${HOUSE[sunH-1]}。`);
  const rhythm=W.seg.map(g=>`<li><b>${wd(g.from)} ${g.time} 起</b><span>${ACT[g.h-1]}。<small class="sub">月亮在第${g.h}宮</small></span></li>`).join('');
  const domain=[['love','愛情'],['work','工作'],['money','財運']].map(([k,n])=>{
    const d=W.dom[k], top=[...d.rows].sort((a,b)=>Math.abs(b.pts)-Math.abs(a.pts))[0], h=houseOf(sky[top.p].sign,s);
    return `<section class="card d-${k}"><h3><u></u>${n}<span class="stars">${stars(d.score)}</span><em>${d.score}</em></h3><p>${pick(k,d.score)}</p>
    <p class="sub">影響最大：${PNAME[top.p]}在${sn(sky[top.p].sign)}（第${h}宮），週平均 ${signed(top.pts)}</p>${weekBasis(d)}</section>`}).join('');
  return `<section class="card hero"><p class="sub">${start.slice(0,4)} 年 ${md(start)}（一）～ ${md(end)}（日）</p>
  <h3><u></u>本週總運<span class="stars">${stars(W.dom.all.score)}</span><em>${W.dom.all.score}</em></h3><p>${lead}</p>
  <p><b class="good">最順</b> ${wd(W.best.ds)} ${md(W.best.ds)}：適合${ACT[W.best.h-1]}。<br><b class="bad">留意</b> ${wd(W.worst.ds)} ${md(W.worst.ds)}：放慢步調，重要決定多確認一次。</p>${weekBasis(W.dom.all)}</section>
  ${domain}
  <section class="card"><h3>一週節奏</h3><ul>${rhythm}</ul></section>
  <section class="card"><h3>本週天象</h3>${W.ev.length?`<ul>${W.ev.map(e=>`<li><b>${md(e.ds)} ${e.title}</b><span>${e.text}</span></li>`).join('')}</ul>`:'<p>本週沒有換座、逆順行轉換或主要月相。</p>'}</section>${SOURCES}`;
}
function weekBasis(d){
  return `<details class="why"><summary>為什麼是 ${d.score} 分</summary><table><tr><th>行星</th><th>七天平均加減</th></tr><tr><td>基準</td><td>${BASE}</td></tr>${d.rows.map(r=>`<tr><td>${PNAME[r.p]}</td><td class="${r.pts>0?'good':r.pts<0?'bad':''}">${signed(r.pts)}</td></tr>`).join('')}<tr><td>合計</td><td><b>${d.score}</b></td></tr></table><p class="sub">各日的相位依據可到「每日運勢」查看。</p></details>`;
}
