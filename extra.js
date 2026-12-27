/* 天象行事曆、月年運勢、個人行運、星盤圖、日記、分享圖卡、設定 */
/* ---- 天象 ---- */
function phaseMoment(a,b,deg){const off=t=>((Astro.sky(new Date(t)).phase-deg+540)%360)-180;while(b-a>60e3){const m=(a+b)/2;off(m)<0?a=m:b=m}return b}
function eclipseAt(t,deg){
  const beta=Math.abs(Astro.moonLat(new Date(t)));
  if(deg===0&&beta<1.55)return '日食';
  if(deg===180&&beta<1.58)return beta<1.02?'月食':'半影月食';
  return '';
}
const evCache={};
function skyEvents(start,n){
  const key=start+':'+n;if(evCache[key])return evCache[key];
  const out=[];let t=Date.parse(start+'T00:00:00+08:00'), a=Astro.sky(new Date(t));
  for(let i=0;i<n;i++,t+=86400e3){
    const ds=addDays(start,i), b=Astro.sky(new Date(t+86400e3));
    for(const [deg,name] of [[0,'新月'],[180,'滿月']]){
      if((deg-a.phase+360)%360<(b.phase-a.phase+360)%360){
        const x=phaseMoment(t,t+86400e3,deg), ec=eclipseAt(x,deg), sg=Astro.sky(new Date(x)).Moon.sign;
        out.push({ds,type:ec?'食':'月相',title:`${ec?ec+'・':''}${name} ${hm(x)}（${sn(sg)}）`,sign:sg,info:MOONEV[ec?(deg===0?'日食':'月食'):name]});
      }
    }
    for(const p of ['Sun','Mercury','Venus','Mars','Jupiter','Saturn']){
      if(a[p].sign!==b[p].sign)out.push({ds,type:'換座',title:`${PNAME[p]}進入${sn(b[p].sign)}`,sign:b[p].sign,info:INGRESS[p]});
      if(a[p].retro!==b[p].retro)out.push({ds,type:'逆行',title:`${PNAME[p]}${b[p].retro?'開始逆行':'恢復順行'}`,sign:b[p].sign,info:b[p].retro?[`${PNAME[p]}逆行：${RETRO[p][0]}`,RETRO[p][1]]:[`${PNAME[p]}${DIRECT}`,'']});
    }
    a=b;
  }
  return evCache[key]=out;
}
let evFilter='全部', evPast=false;
function eventsView(){
  const y=date.slice(0,4), cur=y===today().slice(0,4), roll=cur&&!evPast;
  const all=roll?skyEvents(today(),365):skyEvents(y+'-01-01',y%4?365:366);
  const list=all.filter(e=>evFilter==='全部'||e.type===evFilter);
  const past=cur?`<div class="chips"><button data-past>${evPast?'回到今天以後':'查看今年整年（含已過）'}</button></div>`:'';
  let month='', html='';
  for(const e of list){const m=e.ds.slice(0,7);if(m!==month){month=m;html+=`<h3 class="mon" >${roll?m.slice(0,4)+' 年 ':''}${+m.slice(5)} 月</h3>`}
    const h=houseOf(e.sign,sign), [what,care]=e.info;
    html+=`<details class="evx${e.ds<today()?' past':''}"><summary><b>${md(e.ds)} ${wd(e.ds)}</b>　${e.title}<small class="sub">　你的第${h}宮</small></summary><p>${what}</p><p><b>對${sn(sign)}：</b>影響第${h}宮「${HOUSE[h-1]}」。</p><p><b>注意：</b>${care?care+' ':''}${HOUSECARE[h-1]}</p></details>`}
  return `<section class="card"><h2>${roll?'未來一年':y+' 年'}重要天象</h2><div class="chips">${['全部','逆行','食','月相','換座'].map(f=>`<button data-f="${f}" class="${f===evFilter?'on':''}">${f==='食'?'日月食':f}</button>`).join('')}</div><p class="sub">點任一項看白話說明與注意事項。「第幾宮」依上方所選星座計算。</p>${past}${html||'<p>這段期間沒有符合的天象。</p>'}
  <p class="sub">說明屬占星傳統，沒有科學根據。時間為台灣時間。日月食由月亮黃緯推估，代表全球某處可能看得到，不代表台灣可見。</p></section>`;
}
/* ---- 月／年 ---- */
let span='month';
const dayCache={};
function dayScores(ds,s){return dayCache[ds+s]??=(()=>{const g=segments(ds);return Object.fromEntries(Object.keys(WEIGHT).map(k=>[k,fullDay(g,s,k).score]))})()}
const avg=a=>Math.round(a.reduce((x,y)=>x+y,0)/a.length);
const daysIn=(y,m)=>new Date(Date.UTC(y,m,0)).getUTCDate();
function domainBars(list){return [['all','整體'],['love','愛情'],['work','工作'],['money','財運']].map(([k,n])=>{const v=avg(list.map(x=>x[k]));return `<div class="bar d-${k}"><span>${n}</span><div><i style="width:${v}%"></i></div><b>${v}</b></div>`}).join('')}
function evList(ev){return ev.length?`<ul>${ev.map(e=>`<li><b>${md(e.ds)} ${e.title}</b><span>你的第${houseOf(e.sign,sign)}宮「${HOUSE[houseOf(e.sign,sign)-1]}」：${ACT[houseOf(e.sign,sign)-1]}。</span></li>`).join('')}</ul>`:'<p>沒有重大天象。</p>'}
const TREND=['這段期間阻力偏多，以守成、修正為主。','整體平穩，按計畫累積即可。','順勢的期間，重要的事可以安排進來。'];
function longView(){
  const y=+date.slice(0,4), m=+date.slice(5,7), s=sign;
  const head=`<div class="chips top"><button data-span="month" class="${span==='month'?'on':''}">每月運勢</button><button data-span="year" class="${span==='year'?'on':''}">年度運勢</button></div>`;
  if(span==='month'){
    const n=daysIn(y,m), days=Array.from({length:n},(_,i)=>{const ds=`${y}-${pad(m)}-${pad(i+1)}`;return{ds,...dayScores(ds,s)}});
    const rank=[...days].sort((a,b)=>b.all-a.all), all=avg(days.map(d=>d.all));
    const blank=new Date(Date.UTC(y,m-1,1)).getUTCDay();
    const cal=[...'日一二三四五六'].map(x=>`<em>${x}</em>`).join('')+'<span></span>'.repeat(blank)+days.map((d,i)=>`<button data-d="${d.ds}" class="t${tierOf(d.all)}">${i+1}<small>${d.all}</small></button>`).join('');
    const sunH=houseOf(skyOf(`${y}-${pad(m)}-15`).Sun.sign,s);
    return head+`<section class="card hero"><h2>${y} 年 ${m} 月</h2><p>${TREND[tierOf(all)]}本月中旬太陽在你的第${sunH}宮，主題是「${HOUSE[sunH-1]}」：${PL.Sun.t[sunH-1]}</p>${domainBars(days)}<div class="chips"><button data-jump="sec-cal">看月曆</button><button data-jump="sec-ev">本月天象</button></div></section>
    <section class="card" id="sec-cal"><h3>整體分數月曆</h3><div class="cal">${cal}</div><p class="sub">點日期看當天分析。最順：${rank.slice(0,3).map(d=>md(d.ds)).join('、')}；留意：${rank.slice(-3).map(d=>md(d.ds)).join('、')}</p></section>
    <section class="card" id="sec-ev"><h3>本月天象</h3>${evList(skyEvents(`${y}-${pad(m)}-01`,n))}</section>${outerCards()}${SOURCES}`;
  }
  const months=Array.from({length:12},(_,i)=>Array.from({length:daysIn(y,i+1)},(_,d)=>dayScores(`${y}-${pad(i+1)}-${pad(d+1)}`,s)));
  const mv=months.map(x=>avg(x.map(d=>d.all))), best=mv.indexOf(Math.max(...mv)), worst=mv.indexOf(Math.min(...mv));
  const mid=skyOf(`${y}-07-01`);
  return head+`<section class="card hero"><h2>${y} 年度運勢</h2><p>相對最順的是 ${best+1} 月，最需要放慢的是 ${worst+1} 月。</p>${domainBars(months.flat())}<div class="chips"><button data-jump="sec-trend">逐月走勢</button><button data-jump="sec-turn">重要轉折</button></div></section>
  <section class="card" id="sec-trend"><h3>逐月走勢</h3><div class="trend year">${mv.map((v,i)=>`<button data-m="${i+1}"><b>${v}</b><span style="height:${Math.max(4,(v-40)*2)}px"></span><small>${i+1}月</small></button>`).join('')}</div><p class="sub">長條放大顯示 40 分以上的差距。點月份看詳情。</p></section>
  <section class="card"><h3>年度主軸（年中位置）</h3><ul>${pl(mid,s,'Jupiter')}${pl(mid,s,'Saturn')}</ul></section>
  <section class="card" id="sec-turn"><h3>年度重要轉折</h3>${evList(skyEvents(y+'-01-01',y%4?365:366).filter(e=>e.type==='食'||e.type==='逆行'||/木星進入|土星進入/.test(e.title)))}</section>${outerCards()}${SOURCES}`;
}
/* 外行星：目前重點與當年重要日子（台灣中午逐日比對） */
const outerCache={};
function outerEvents(y){
  if(outerCache[y])return outerCache[y];
  const out=[]; let prev=Astro.outer(new Date(Date.UTC(y,0,1,4)-864e5));
  for(let t=Date.UTC(y,0,1,4);t<Date.UTC(y+1,0,1,4);t+=864e5){const o=Astro.outer(new Date(t));
    for(const p of Astro.OUTER){
      if(o[p].retro!==prev[p].retro)out.push({ds:iso(new Date(t)),title:`${OUTNAME[p]}${o[p].retro?'開始逆行':'恢復順行'}`});
      if(o[p].sign!==prev[p].sign)out.push({ds:iso(new Date(t)),title:`${OUTNAME[p]}進入${sn(o[p].sign)}`});
    }
    prev=o}
  return outerCache[y]=out;
}
function outerCards(){
  const y=+date.slice(0,4), now=Astro.outer(new Date(date+'T04:00:00Z')), ev=outerEvents(y);
  return `<section class="card"><h3>長期重點（天王・海王・冥王）</h3><p class="sub">${md(date)} 的位置，以${sn(sign)}起算宮位。影響以「年」計，不列入每日分數。</p><ul>${Astro.OUTER.map(p=>{const h=houseOf(now[p].sign,sign);return `<li><b>${OUTNAME[p]}在${sn(now[p].sign)}${now[p].retro?'（逆行）':''} → 第${h}宮「${HOUSE[h-1]}」</b><span>${OUTTHEME[p]}：${TRANSOUT[p][h-1]}</span></li>`}).join('')}</ul></section>
  <section class="card"><h3>${y} 年重要日子</h3>${ev.length?`<ul>${ev.map(e=>`<li><b>${md(e.ds)} ${e.title}</b></li>`).join('')}</ul>`:'<p>今年這三顆星沒有換座或逆行轉換。</p>'}<p class="sub">逆行期間傳統建議多檢查、先整理。日期可能與其他來源差 1～2 天。</p></section>`;
}
function natalOuter(chart){
  const o=Astro.outer(chart.utc);
  return `<section class="card"><h3>外行星（世代行星）</h3><ul>${Astro.OUTER.map(p=>{const h=houseOf(o[p].sign,chart.r.rise), edge=o[p].deg<.1||o[p].deg>29.9;
    return `<li><b>${OUTNAME[p]}在${sn(o[p].sign)} ${Math.floor(o[p].deg)}° → 第${h}宮「${HOUSE[h-1]}」</b><span>${NATALOUT[p][h-1]}</span><span class="sub">世代特性：同一段時間出生的人多半相同，傾向在「${SIGNKEY[o[p].sign]}」上${p==='Uranus'?'求變':p==='Neptune'?'寄託理想':'經歷深層改造'}。${edge?'很接近星座交界，可能有誤差。':''}</span></li>`}).join('')}</ul><p class="sub">個人差異主要看宮位，宮位需要準確的出生時間與地點。占星傳統說法，沒有科學根據。</p></section>`;
}
/* ---- 個人行運與星盤 ---- */
const ANG=[[0,'合相',0],[60,'六分相',1],[90,'四分相',-1],[120,'三分相',1],[180,'對分相',-1]];
const ORB={Sun:2,Moon:6,Mercury:2,Venus:2,Mars:2,Jupiter:1.5,Saturn:1.5};
const TTHEME={Sun:'注意力與活力',Moon:'情緒與當下感受',Mercury:'思考與溝通',Venus:'人緣與喜好',Mars:'行動與火氣',Jupiter:'機會與擴張',Saturn:'責任與限制'};
const NTHEME={Sun:'自我與目標',Moon:'情緒與安全感',Mercury:'表達方式',Venus:'感情與價值觀',Mars:'行動模式',Jupiter:'成長方向',Saturn:'壓力課題',Asc:'外在形象與身體狀態'};
const npName=p=>p==='Asc'?'上升點':PNAME[p];
const GLYPH={Sun:'☉',Moon:'☽',Mercury:'☿',Venus:'♀',Mars:'♂',Jupiter:'♃',Saturn:'♄'};
function natalChart(){
  const r=calc(birth), c=birth.city==='其他', utc=c?Date.parse(birth.date+'T'+birth.time+':00Z')-birth.tz*3600e3:taipeiUTC(birth.date,birth.time);
  const sky=Astro.sky(new Date(utc));
  return {r,sky,utc:new Date(utc),pts:{...Object.fromEntries(Astro.BODIES.map(p=>[p,sky[p].lon])),Asc:r.asc}};
}
function transits(chart,sky){
  const out=[];
  for(const t of Astro.BODIES)for(const [n,lon] of Object.entries(chart.pts)){
    const sep=Math.abs((sky[t].lon-lon+540)%360-180);
    for(const [a,name,tone] of ANG){const o=Math.abs(sep-a);if(o<=ORB[t]){
      let v=tone; if(a===0)v=(t==='Venus'||t==='Jupiter')?1:(t==='Mars'||t==='Saturn')?-1:0;
      out.push({t,n,name,o,v,w:1-o/(ORB[t]+1)})}}
  }
  return out.sort((a,b)=>a.o-b.o);
}
function wheel(chart){
  const asc=chart.r.asc, P=(lon,rad)=>{const a=(180+lon-asc)*Math.PI/180;return [170+rad*Math.cos(a),170-rad*Math.sin(a)]};
  const line=(a,b,cls)=>`<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" class="${cls}"/>`;
  const text=(p,t,cls)=>`<text x="${p[0].toFixed(1)}" y="${p[1].toFixed(1)}" class="${cls}">${t}</text>`;
  let g='<circle cx="170" cy="170" r="165"/><circle cx="170" cy="170" r="135"/><circle cx="170" cy="170" r="78"/>';
  for(let i=0;i<12;i++){g+=line(P(i*30,135),P(i*30,165),'ring')+text(P(i*30+15,150),SIGNS[i][1]+'\uFE0E','sg');
    g+=text(P((chart.r.rise*30+i*30+15),90),i+1,'hs')}
  const ks=Astro.BODIES.map(p=>[p,chart.pts[p]]).sort((a,b)=>a[1]-b[1]);let last=-99,lane=0;
  for(const [p,lon] of ks){lane=lon-last<11?lane+1:0;last=lon;const rad=120-(lane%3)*14;g+=line(P(lon,135),P(lon,129),'ring')+text(P(lon,rad),GLYPH[p]+'\uFE0E','pt')}
  for(let i=0;i<ks.length;i++)for(let j=i+1;j<ks.length;j++){const sep=Math.abs((ks[i][1]-ks[j][1]+540)%360-180);
    for(const [a,,tone] of ANG)if(a&&Math.abs(sep-a)<=6)g+=line(P(ks[i][1],78),P(ks[j][1],78),tone>0?'soft':'hard')}
  g+=line(P(asc,165),P(asc+180,165),'axis')+text([22,158],'升','hs')+text([318,158],'降','hs');
  return `<svg class="wheel" viewBox="0 0 340 340" role="img" aria-label="個人星盤圓形圖">${g}</svg>`;
}
function natalView(){
  if(!birth)return `<p class="warn">輸入出生資料後，可看流年宮、星盤圖與個人行運。</p>`+riseView();
  if(precOf(birth)!=='exact')return riseView();
  const chart=natalChart(), sky=skyOf(date), tr=transits(chart,sky);
  const sc=Math.max(30,Math.min(98,Math.round(63+tr.reduce((t,x)=>t+x.v*x.w*(x.t==='Moon'?3:6),0))));
  const tone=v=>v>0?'順勢，可主動運用。':v<0?'有張力，放慢並多確認。':'能量集中，留意它帶出的主題。';
  return `<section class="card hero"><h3>${md(date)} 個人行運<span class="stars">${stars(sc)}</span><em>${sc}</em></h3>
  ${tr.length?`<ul>${tr.map(x=>`<li><b class="${x.v>0?'good':x.v<0?'bad':''}">行運${PNAME[x.t]} ${x.name} 本命${npName(x.n)}</b><span>${TTHEME[x.t]}碰上你的${NTHEME[x.n]}：${tone(x.v)}<small class="sub">（差 ${x.o.toFixed(1)}°）</small></span></li>`).join('')}</ul>`:'<p>今天沒有明顯的行運相位，照平常步調即可。</p>'}
  <p class="sub">取當天台灣中午，比對出生時 7 顆行星與上升點；行運分數不含天王、海王、冥王星。分數＝63＋各相位（越精準影響越大），為本 App 自訂。<br><b>這是「個人行運分數」（基準 63），和「每日」分數（基準 56）是兩套算法，不能直接相比。</b></p></section>
  ${profectionCard(birth,chart.r.rise)}
  <section class="card"><h3>你的星盤</h3>${wheel(chart)}<p class="sub">外圈星座、內圈數字是宮位；綠線為和諧相位，紅線為緊張相位。</p>
  <table><tr><th>行星</th><th>星座度數</th><th>宮</th></tr>${Astro.BODIES.map(p=>`<tr><td>${GLYPH[p]}\uFE0E ${PNAME[p]}</td><td>${sn(chart.sky[p].sign)} ${Math.floor(chart.sky[p].deg)}°</td><td>${houseOf(chart.sky[p].sign,chart.r.rise)}</td></tr>`).join('')}</table></section>`+natalOuter(chart)+riseView();
}
/* ---- 星座小學堂 ---- */
const HELP=`<ol class="help"><li>點上方的圖示選你的星座。</li><li>「每日」看今日三重點；也有每週、月／年。</li><li>看不懂的詞，到「小學堂」查。</li><li>「個人星盤」需要出生資料，可以不填；預設不會儲存。填西元國曆生日，可看今年的「流年宮」。</li><li>加到手機主畫面：iPhone 用 Safari 按「分享」→「加入主畫面」；Android 用 Chrome 按「⋮」→「加到主畫面」或「安裝應用程式」。</li></ol>`;
/* 第一次開啟才顯示，按「知道了」後不再出現 */
let helpDone=!!store.get('seenHelp');
const firstHelp=()=>helpDone?'':`<section class="card" id="firsthelp"><h3>第一次使用？</h3>${HELP}<button id="helpok">知道了</button></section>`;
/* 12 宮對照表：第 1 宮＝所選星座，依序往後數；附現在的行星位置 */
function houseRows(s){
  const sky=Astro.sky(new Date()), names={Sun:'太陽',Moon:'月亮',Mercury:'水星',Venus:'金星',Mars:'火星',Jupiter:'木星',Saturn:'土星'};
  return HOUSE.map((h,i)=>{const z=(s+i)%12, here=Object.keys(names).filter(p=>sky[p].sign===z).map(p=>names[p]);
    return `<tr${here.includes('月亮')?' class="moon"':''}><td>${i+1}</td><td>${sn(z)}</td><td>${h}</td><td>${here.join('、')}</td></tr>`}).join('');
}
const houseCard=()=>`<details class="card learn" open><summary>我的 12 宮對照表</summary><p class="sub">你的星座是第 1 宮，往後依序數。查法：看行星在哪個星座，就找那一列的宮位。</p>
  <label>我的星座 <select id="hsign">${SIGNS.map((x,i)=>`<option value="${i}" ${i===sign?'selected':''}>${x[0]}</option>`).join('')}</select></label>
  <table class="htable"><thead><tr><th>宮</th><th>星座</th><th>生活領域</th><th>現在有</th></tr></thead><tbody id="hrows">${houseRows(sign)}</tbody></table>
  <p class="sub">黃底是月亮目前所在的宮。「第 1 宮像牡羊、第 3 宮像雙子」這類說法是指性質相近，和你的個人宮位配置是兩回事。</p></details>`;
/* 12 星座深入介紹：配對依相隔幾座自動整理 */
function pairRows(i){
  return [[[4,8],'三分相','默契較自然'],[[2,10],'六分相','合作互補'],[[3,9],'四分相','需多協調'],[[6],'對分相','吸引又拉扯'],[[0],'合相','懂彼此，也放大缺點'],[[1,5,7,11],'不成相位','差異大，要多解釋']]
    .map(([ds,n,t])=>`<tr><td>${ds.map(d=>sn((i+d)%12).replace('座','')).join('、')}</td><td>${n}</td><td>${t}</td></tr>`).join('');
}
function signBody(i){
  const x=SIGNS[i], d=DEEP[i], [from,to]=x[2].split('–');
  const part=(k,v)=>`<dt>${k}</dt><dd>${v}</dd>`;
  return `<p class="sub">${x[2]}・${x[3]}象・${x[4]}｜守護星 ${x[5]}</p><dl class="terms">${[['一句話',d.one],['個性',d.self],['感情',d.love],['工作',d.work],['金錢',d.money],['學習',d.study],['溝通',d.talk],['壓力與充電',d.rest],['優勢／盲點',d.pro],['相處小撇步',d.tip]].map(([k,v])=>part(k,v)).join('')}</dl>
  <h4>配對原理</h4><table class="htable"><tr><th>對象</th><th>關係</th><th>相處感覺</th></tr>${pairRows(i)}</table>
  <dl class="terms">${part('神話由來',d.myth)}${part('身體部位（傳統）',d.body+'。僅為文化知識，不是醫學判斷。')}${part('交界提醒',`出生日接近 ${from} 或 ${to}，請到「個人星盤」用出生時間比對。`)}</dl>`;
}
const deepCard=()=>`<details class="card learn" id="deep"><summary>12 星座深入介紹</summary><p class="sub">點星座名稱展開。內容屬占星傳統，同星座的人差異很大。</p>${SIGNS.map((x,i)=>`<details class="sg"><summary>${x[1]}\uFE0E ${x[0]}</summary>${signBody(i)}</details>`).join('')}</details>`;
const learnCard=([t,intro,list])=>`<details class="card learn"><summary>${t}</summary><p class="sub">${intro}</p><dl class="terms">${list.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></details>`;
function learnView(){
  return `<section class="card hero"><h2>星座小學堂</h2><p>口訣：<b>演員、風格、場景</b>，三樣一起看。</p><ul><li><b>行星＝演員</b>：誰在做事</li><li><b>星座＝風格</b>：怎麼做</li><li><b>宮位＝場景</b>：影響生活哪一塊</li></ul><p>例：天蠍座看「火星在牡羊」：火星（行動力）用牡羊的衝勁，站在第 6 宮（工作與健康）。白話：<b>做事有衝勁，但忌急躁、注意身體。</b></p><p class="sub">同一個天象，各星座的場景不同。點下面的標題展開。</p></section>`
  +`<details class="card learn"><summary>怎麼使用這個 App</summary>${HELP}</details>`
  +`<details class="card learn"><summary>流年宮：今年的主場</summary><p>像 12 個房間輪流當今年的主場。出生 0 歲在第 1 宮，每過一次國曆生日換下一間，12 年輪一圈。</p><ul><li>用<b>實歲</b>，不用虛歲。</li><li>生日填<b>西元國曆</b>，不是農曆。</li><li>主場那個星座的守護星，是今年的「年主星」。</li></ul><p class="sub">到「個人星盤」輸入出生資料，就能看到自己的流年宮和「自己推推看」練習。屬占星傳統，沒有科學根據。</p></details>`
  +['行星','12 宮位'].map(k=>learnCard(LEARN.find(x=>x[0].startsWith(k)))).join('')+houseCard()
  +LEARN.filter(x=>x[0].startsWith('12 星座')).map(learnCard).join('')+deepCard()
  +LEARN.filter(x=>!/^(行星|12 宮位|12 星座)/.test(x[0])).map(learnCard).join('');
}
/* ---- 日記 ---- */
const readDiary=()=>{try{return JSON.parse(store.get('diary'))||{}}catch(e){return{}}};
const star5=n=>n>=85?5:n>=73?4:n>=60?3:n>=48?2:1;
function diaryView(){
  const D=readDiary(), e=D[date]||{}, future=date>today();
  const list=Object.entries(D).sort((a,b)=>b[0].localeCompare(a[0]));
  const pairs=list.map(([,x])=>[star5(x.pred),x.rate]), n=pairs.length;
  let review='<p class="sub">記滿 10 天後顯示命中回顧。</p>';
  if(n>=10){
    const hit=Math.round(100*pairs.filter(([p,a])=>Math.abs(p-a)<=1).length/n);
    let c=0;for(const [p] of pairs)for(const [,a] of pairs)if(Math.abs(p-a)<=1)c++;
    const rand=Math.round(100*c/n/n);
    review=`<p>相差 1 顆星以內：<b>${hit}%</b><br>隨便配對也會有：<b>${rand}%</b></p><p class="sub">兩者接近代表預測和實際感受看不出關聯。${n<60?'目前天數還少，差距容易來自巧合。':''}</p>`;
  }
  return `<section class="card"><h3>${md(date)} 實際過得如何？</h3>${future?'<p class="sub">未來的日期還不能記錄。</p>':`<div class="chips">${[1,2,3,4,5].map(i=>`<button data-rate="${i}" class="${e.rate===i?'on':''}">${i}★</button>`).join('')}</div><textarea id="note" rows="3" placeholder="今天發生了什麼（選填）">${esc(e.note||'')}</textarea><button id="save">儲存</button>`}
  <p class="sub">建議睡前先評分再看當天運勢，比較不受影響。</p></section>
  <section class="card"><h3>命中回顧（${n} 天）</h3>${review}</section>
  <section class="card"><h3>紀錄</h3>${list.slice(0,60).map(([d,x])=>`<div class="ev"><b>${md(d)}</b><span>實際 ${x.rate}★・預測 ${star5(x.pred)}★（${sn(x.sign)}）<small class="sub"><br>${esc(x.note||'')}</small></span></div>`).join('')||'<p class="sub">還沒有紀錄。</p>'}
  <p><button id="export">匯出備份</button> <label class="file">匯入備份<input type="file" id="import" accept=".json,application/json" hidden></label></p><p class="sub">紀錄只存在這支裝置，清除瀏覽器資料會一起消失。</p></section>`;
}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let rating=0;
function save(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
/* ---- 分享圖卡 ---- */
function drawCard(){
  const c=document.createElement('canvas');c.width=1080;c.height=1350;const x=c.getContext('2d');
  const week=tab==='week', s=sign, font=(n,w='')=>x.font=`${w} ${n}px system-ui,"Noto Sans TC",sans-serif`;
  const bg=x.createLinearGradient(0,0,1080,1350);bg.addColorStop(0,'#7b2ff7');bg.addColorStop(.55,'#f107a3');bg.addColorStop(1,'#ff9a3c');x.fillStyle=bg;x.fillRect(0,0,1080,1350);x.fillStyle='#ffffff';x.fillRect(60,60,960,1230);
  const say=(t,y,n,col='#2b1b4d',w='')=>{font(n,w);x.fillStyle=col;x.fillText(t,110,y)};
  const wrap=(t,y)=>{font(40);x.fillStyle='#2b1b4d';let l='';for(const ch of t){if(x.measureText(l+ch).width>860&&!'。，、；：！？」'.includes(ch)){x.fillText(l,110,y);y+=62;l=''}l+=ch}x.fillText(l,110,y);return y+62};
  let scores,label,body,foot;
  if(week){const st=weekStart(date),W=weekData(st,s);label=`${md(st)}～${md(addDays(st,6))} 週運`;scores=W.dom;body=TIER.all[tierOf(W.dom.all.score)][0];foot=`最順 ${wd(W.best.ds)}・留意 ${wd(W.worst.ds)}`}
  else{const g=segments(date),sky=g[currentSeg(g)].sky,P=plan(date,sky,s);label=`${date.replace(/-/g,'/')} 運勢`;scores=Object.fromEntries(Object.keys(WEIGHT).map(k=>[k,{score:score(sky,s,k)}]));body=P.remind;foot=`做：${P.dos[0]}　避免：${P.donts[0]}`}
  say(`${SIGNS[s][1]}\uFE0E ${sn(s)}`,200,88,'#7b2ff7','bold');say(label,280,44,'#6d5a8c');
  [['all','整體'],['love','愛情'],['work','工作'],['money','財運']].forEach(([k,n],i)=>{const y=400+i*100,v=scores[k].score;say(n,y,48);const col=['#8b3cf7','#ec2f7b','#1677e8','#e8890c'][i];x.fillStyle='#eee8fa';x.fillRect(260,y-32,600,28);x.fillStyle=col;x.fillRect(260,y-32,v*6,28);font(48,'bold');x.fillText(v,890,y)});
  const y=wrap(body,860);wrap(foot,y+40);
  say('12星座情報局・僅供娛樂，無科學根據',1240,34,'#6d5a8c');
  return c;
}
function share(){
  drawCard().toBlob(async blob=>{
    const file=new File([blob],`horoscope-${date}.png`,{type:'image/png'});
    try{if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});return}}catch(e){if(e.name==='AbortError')return}
    save(blob,file.name);
  });
}
/* ---- 分享網址 ---- */
const APP_URL='https://lunpei1112-max.github.io/horoscope/';
async function shareLink(){
  if(navigator.share){try{await navigator.share({title:'12星座情報局',url:APP_URL});return}catch(e){if(e.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(APP_URL);$('#link').textContent='已複製網址';setTimeout(()=>$('#link').textContent='分享網址',2000)}
  catch(e){prompt('長按複製網址',APP_URL)}
}
/* ---- 設定 ---- */
function applyPrefs(){document.documentElement.dataset.theme=store.get('theme')||'color';document.documentElement.style.fontSize=(store.get('size')||16)+'px'}
function settingsView(){
  const mine=store.get('mine'), t=store.get('theme')||'color', z=+(store.get('size')||16);
  return `<section class="card"><h3>我的星座</h3><select id="mine"><option value="">不固定</option>${SIGNS.map((x,i)=>`<option value="${i}" ${mine===String(i)?'selected':''}>${x[0]}</option>`).join('')}</select><p class="sub">設定後，打開 App 直接看自己的星座，星座選單會收合。</p></section>
  <section class="card"><h3>外觀</h3><div class="chips">${[['color','繽紛','#7b2ff7','#f107a3'],['candy','糖果','#ff6fa5','#ffb3c7'],['ocean','海洋','#0461a8','#12b5b0'],['forest','森林','#1f6b45','#8ab82e'],['sunset','日落','#d9431e','#f7a21b'],['aurora','極光','#0b1026','#2ee6a8'],['dark','深色','#14142b','#38386a'],['light','淺色','#f6f4fb','#cbc8e0']].map(([v,n,a,b])=>`<button data-theme-set="${v}" class="${t===v?'on':''}"><i class="sw" style="background:linear-gradient(135deg,${a},${b})"></i>${n}</button>`).join('')}</div><h3>字體大小</h3><div class="chips">${[[16,'標準'],[18,'大'],[20,'特大']].map(([v,n])=>`<button data-size="${v}" class="${z===v?'on':''}">${n}</button>`).join('')}</div></section>`;
}
function bindExtra(){
  const on=(q,f)=>document.querySelectorAll('#view '+q).forEach(b=>b.onclick=()=>f(b.dataset,b));
  on('[data-past]',()=>{evPast=!evPast;render()});
  on('[data-jump]',d=>{const t=document.getElementById(d.jump);if(t){if(t.tagName==='DETAILS')t.open=true;t.scrollIntoView({behavior:'smooth'})}});
  on('[data-f]',d=>{evFilter=d.f;render()});
  on('[data-span]',d=>{span=d.span;render()});
  on('.cal button',d=>{date=d.d;tab='day';render();scrollTo(0,0)});
  on('[data-m]',d=>{date=date.slice(0,4)+'-'+pad(+d.m)+'-01';span='month';render();scrollTo(0,0)});
  on('[data-rate]',(d,b)=>{rating=+d.rate;document.querySelectorAll('[data-rate]').forEach(x=>x.classList.toggle('on',x===b))});
  on('[data-theme-set]',d=>{store.set('theme',d.themeSet);applyPrefs();render()});
  on('[data-size]',d=>{store.set('size',d.size);applyPrefs();render()});
  if($('#mine'))$('#mine').onchange=e=>{store.set('mine',e.target.value);if(e.target.value!==''){sign=+e.target.value;store.set('sign',sign)}showSigns=false;render()};
  if($('#save'))$('#save').onclick=()=>{const D=readDiary(),r=rating||D[date]?.rate;if(!r)return alert('請先點選 1～5 星');
    const old=D[date], s=old?old.sign:sign;D[date]={rate:r,note:$('#note').value.trim(),sign:s,pred:old?old.pred:dayScores(date,s).all};store.set('diary',JSON.stringify(D));rating=0;render()};
  if($('#export'))$('#export').onclick=()=>save(new Blob([JSON.stringify(readDiary())],{type:'application/json'}),'horoscope-diary.json');
  if($('#import'))$('#import').onchange=async e=>{try{const add=JSON.parse(await e.target.files[0].text()),D=readDiary();
    for(const [k,v] of Object.entries(add))if(/^\d{4}-\d\d-\d\d$/.test(k)&&v.rate>=1&&v.rate<=5&&SIGNS[v.sign])D[k]={rate:+v.rate,sign:+v.sign,pred:+v.pred||60,note:String(v.note||'')};
    store.set('diary',JSON.stringify(D));render()}catch(x){alert('這個檔案讀不出紀錄')}};
}
