/* 上升／下降星座：恆星時＋黃赤交角公式；台灣時區含歷年日光節約時間 */
const CITIES={'基隆市':[25.13,121.74],'台北市':[25.04,121.56],'新北市':[25.01,121.46],'桃園市':[24.99,121.30],'新竹市':[24.80,120.97],'新竹縣':[24.84,121.02],'苗栗縣':[24.56,120.82],'台中市':[24.15,120.67],'彰化縣':[24.08,120.54],'南投縣':[23.91,120.68],'雲林縣':[23.71,120.43],'嘉義市':[23.48,120.45],'嘉義縣':[23.45,120.26],'台南市':[23.00,120.21],'高雄市':[22.63,120.30],'屏東縣':[22.67,120.49],'宜蘭縣':[24.75,121.75],'花蓮縣':[23.98,121.60],'台東縣':[22.76,121.14],'澎湖縣':[23.57,119.58],'金門縣':[24.43,118.32],'連江縣':[26.16,119.95]};
function ascendant(utc,lat,lon){
  const R=Math.PI/180, d=utc/86400000+2440587.5-2451545, T=d/36525;
  const lst=(280.46061837+360.98564736629*d+0.000387933*T*T+lon)*R, e=(23.439291-0.0130042*T)*R;
  const a=Math.atan2(Math.cos(lst),-(Math.sin(lst)*Math.cos(e)+Math.tan(lat*R)*Math.sin(e)))/R;
  return (a+360)%360;
}
/* 台灣當地時間 → UTC（用系統時區資料處理日光節約） */
function taipeiUTC(date,time){
  const wall=Date.parse(date+'T'+time+':00Z');
  const f=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Taipei',hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'});
  const offset=t=>{const p={};f.formatToParts(new Date(t)).forEach(x=>p[x.type]=+x.value);return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-t};
  let u=wall-offset(wall-8*3600e3);return wall-offset(u);
}
const RISE=['給人直接、有衝勁的第一印象','給人沉穩、可靠的第一印象','給人機靈、健談的第一印象','給人溫和、念舊的第一印象','給人大方、有存在感的第一印象','給人細心、有條理的第一印象','給人有禮、好相處的第一印象','給人深沉、有洞察力的第一印象','給人開朗、率真的第一印象','給人穩重、有企圖心的第一印象','給人獨特、有主見的第一印象','給人柔和、富想像的第一印象'];
const DESC=['被果斷、有行動力的人吸引','重視穩定、實際付出的伴侶','喜歡能聊天、腦筋靈活的對象','需要懂照顧、有情感安全感的關係','欣賞熱情、自信又大方的人','看重細心、能分擔日常的伴侶','追求平等、講理的合作關係','期待專注而深度的連結','喜歡樂觀、能一起探索的對象','傾向認真、能長期規劃的關係','需要保有空間、像朋友的伴侶','容易被溫柔、有同理心的人打動'];
/* 月亮星座：情緒需求、充電方式 */
const MOONSIGN=[['需要行動和即時回應','動一動、直接把話說開'],['需要安穩和可預期','好好吃飯、接觸喜歡的質感事物'],['需要交流和新鮮資訊','聊天、閱讀、換個話題'],['需要歸屬感和被照顧','待在熟悉的地方、和親近的人相處'],['需要被看見和肯定','做創作、玩樂、得到真心讚美'],['需要秩序和幫得上忙','整理環境、完成一件具體小事'],['需要和諧與陪伴','和人好好商量、欣賞美的事物'],['需要深度信任和隱私','獨處沉澱、和信得過的人深談'],['需要自由和意義感','出門走走、學新東西'],['需要掌控感和實際成果','訂計畫、一步步完成'],['需要空間和獨立思考','和同好交流、做自己的實驗'],['需要情感共鳴和想像空間','音樂、休息、安靜獨處']];
/* 出生資料預設只留在記憶體；勾選「記住」才寫入裝置。沒有勾選紀錄的舊資料一律刪除。 */
let birth;try{birth=JSON.parse(store.get('birth'))}catch(e){}
if(!birth?.keep){birth=null;store.del('birth')}
const utcOf=b=>b.city==='其他'?Date.parse(b.date+'T'+b.time+':00Z')-b.tz*3600e3:taipeiUTC(b.date,b.time);
const calcSky=b=>Astro.sky(new Date(utcOf(b)));
function calc(b){
  const custom=b.city==='其他';
  const [lat,lon]=custom?[+b.lat,+b.lon]:CITIES[b.city];
  const utc=utcOf(b);
  const asc=ascendant(utc,lat,lon), sky=Astro.sky(new Date(utc));
  return {asc,rise:Math.floor(asc/30),desc:(Math.floor(asc/30)+6)%12,sun:sky.Sun.sign,moon:sky.Moon.sign};
}
/* ---- v1.17 出生時間精確度：exact 知道幾點幾分／shichen 只知道時辰／unknown 完全不知道。舊資料沒有這欄＝exact ---- */
const SHICHEN=[['z0','子時・過了午夜（00:00–01:00，日期填午夜後的那天）',0,1],['chou','丑時（01:00–03:00）',1,3],['yin','寅時（03:00–05:00）',3,5],['mao','卯時（05:00–07:00）',5,7],['chen','辰時（07:00–09:00）',7,9],['si','巳時（09:00–11:00）',9,11],['wu','午時（11:00–13:00）',11,13],['wei','未時（13:00–15:00）',13,15],['shen','申時（15:00–17:00）',15,17],['you','酉時（17:00–19:00）',17,19],['xu','戌時（19:00–21:00）',19,21],['hai','亥時（21:00–23:00）',21,23],['z23','子時・晚上 11 點多（23:00–24:00，日期填當天晚上那天）',23,24]];
const SRC={doc:'有文件（出生證明等）',family:'聽家人說',memory:'自己大概記得'};
const precOf=b=>b.prec||'exact';
/* 在可能的時間範圍內每分鐘取一點，列出各行星與上升可能落在哪些星座 */
function possible(b){
  const unk=precOf(b)==='unknown', sc=SHICHEN.find(x=>x[0]===b.sc);
  const from=unk?0:sc[2]*60, to=unk?1440:sc[3]*60;
  const c=b.city?b:{...b,city:'台北市'}, custom=c.city==='其他';
  const [lat,lon]=unk?[0,0]:custom?[+c.lat,+c.lon]:CITIES[c.city];
  const signs={}, rise=[];
  for(let m=from;m<to;m++){
    const time=pad(Math.floor(m/60))+':'+pad(m%60), utc=utcOf({...c,time});
    if(!unk){const z=Math.floor(ascendant(utc,lat,lon)/30);if(!rise.some(x=>x.z===z))rise.push({z,at:time})}
    const d=new Date(utc), all={...Astro.sky(d),...Astro.outer(d)};
    for(const p of [...Astro.BODIES,...Astro.OUTER]){const s=signs[p]||(signs[p]=[]);if(!s.includes(all[p].sign))s.push(all[p].sign)}
  }
  return {signs,rise,label:unk?'':sc[1].replace(/，日期填[^）]*/,'')};
}
const orSigns=list=>list.map(sn).join(' 或 ');
function partialResult(b){
  const r=possible(b), unk=precOf(b)==='unknown', moon=r.signs.Moon;
  const names={...PNAME,...OUTNAME};
  return `<p class="warn">${unk?'出生時間不確定':'只知道出生時辰'}：以下只列出目前資料能支持的內容，不推算天頂、12 宮位、流年宮與個人行運。${unk&&!b.city?'星座換日以台灣時間計算。':''}查得到準確時間的話，回來填上就能看完整結果。</p>`
  +(unk?'':`<section class="card"><p class="sub">上升星座的可能範圍・${r.label}</p><h2>${orSigns(r.rise.map(x=>x.z))}</h2><ul>${r.rise.map((x,i)=>`<li><b>${sn(x.z)}${r.rise.length>1?`（${i?'約 '+x.at+' 起':'約 '+r.rise[1].at+' 之前'}）`:''}</b><span>${RISE[x.z]}。</span><button data-use="${x.z}">用${sn(x.z)}看運勢</button></li>`).join('')}</ul><p class="sub">這裡不替您猜是哪一個。性格描述屬占星傳統說法，沒有科學根據。</p></section>`)
  +`<section class="card"><p class="sub">月亮星座（內在情緒）</p><h2>${orSigns(moon)}</h2>${moon.length>1?'<p class="sub">月亮在這段時間換座，兩個都列出。</p>':''}<ul>${moon.map(z=>`<li><b>${sn(z)}</b><span>情緒上${MOONSIGN[z][0]}。充電方式：${MOONSIGN[z][1]}。</span></li>`).join('')}</ul></section>`
  +`<section class="card"><h3>行星星座</h3><table><tr><th>行星</th><th>星座</th></tr>${Object.entries(r.signs).map(([p,z])=>`<tr><td>${names[p]}</td><td>${orSigns(z)}</td></tr>`).join('')}</table><p class="sub">顯示兩個星座的，表示在這段時間內換座。</p></section>`;
}
function srcNote(b){
  if(precOf(b)==='unknown')return '';
  if(!b.src)return '<p class="sub">時間來源：未填。可在下方補選。</p>';
  return `<p class="sub">時間來源：<b>${SRC[b.src]}</b>${b.src==='doc'||precOf(b)!=='exact'?'':'，上升與宮位僅供參考'}。</p>`;
}
/* 年、月、日三個選單（手機內建日期選擇器有時選不到「日」） */
const opts=(list,unit,cur)=>`<option value="">${unit}</option>`+list.map(n=>`<option value="${n}" ${n===cur?'selected':''}>${n} ${unit}</option>`).join('');
const range=(a,b)=>Array.from({length:Math.abs(b-a)+1},(_,i)=>a<b?a+i:a-i);
const ymdDays=(y,m)=>new Date(Date.UTC(y||2000,m||1,0)).getUTCDate();
function ymdFields(date){
  const [y,m,d]=date?date.split('-').map(Number):[];
  return `<fieldset class="ymd"><legend>出生日期（西元・國曆生日，非農曆）</legend>
  <select name="y" aria-label="出生年" required>${opts(range(new Date().getFullYear(),1900),'年',y)}</select>
  <select name="m" aria-label="出生月" required>${opts(range(1,12),'月',m)}</select>
  <select name="d" aria-label="出生日" required>${opts(range(1,ymdDays(y,m)),'日',d)}</select></fieldset>`;
}
function riseView(){
  const b=birth||{date:'',time:'',city:'',lat:'',lon:'',tz:8};
  let out='';
  if(birth&&precOf(birth)!=='exact')out=srcNote(birth)+partialResult(birth);
  else if(birth){
    const r=calc(birth), deg=r.asc%30, edge=deg<2||deg>28;
    const card=(t,i,text,extra)=>`<section class="card"><p class="sub">${t}</p><h2>${SIGNS[i][1]}\uFE0E ${sn(i)}${extra||''}</h2><p>${text}</p><button data-use="${i}">用${sn(i)}看運勢</button></section>`;
    out=(edge?'<p class="warn">上升點很接近星座交界，出生時間差幾分鐘就可能換座，請確認時間是否準確。</p>':'')
    +srcNote(birth)+card('上升星座（第 1 宮起點）',r.rise,RISE[r.rise]+`。行事風格偏向${SIGNS[r.rise][6]}。`,` <small class="sub">${Math.floor(deg)}°${pad(Math.floor(deg%1*60))}′</small>`)
    +card('下降星座（第 7 宮・伴侶與合作）',r.desc,DESC[r.desc]+'。')
    +card('月亮星座（內在情緒）',r.moon,`情緒上${MOONSIGN[r.moon][0]}。充電方式：${MOONSIGN[r.moon][1]}。`)
    +`<section class="card"><p class="sub">同一出生時刻</p><p>太陽星座（核心自我）：<b>${sn(r.sun)}</b></p><p class="sub">用上升星座看每日、每週運勢時，宮位即以上升星座起算（整宮制），比用太陽星座更貼近個人。性格描述屬占星傳統說法，沒有科學根據。</p></section>`;
  }
  return `<form class="card" id="birth" autocomplete="off">${ymdFields(b.date)}
  <label>出生時間知道多少？<select name="prec">${[['exact','知道幾點幾分'],['shichen','只知道時辰'],['unknown','時間不確定']].map(([v,t])=>`<option value="${v}" ${precOf(b)===v?'selected':''}>${t}</option>`).join('')}</select></label>
  <div id="p-exact"><label>出生時間（24 小時制）<input type="time" name="time" required value="${b.time||''}"></label></div>
  <div id="p-shichen"><label>出生時辰<select name="sc" required><option value="">請選擇</option>${SHICHEN.map(([v,t])=>`<option value="${v}" ${b.sc===v?'selected':''}>${t}</option>`).join('')}</select></label></div>
  <div id="p-src"><label>這個時間的來源<select name="src"><option value="">未填</option>${Object.entries(SRC).map(([v,t])=>`<option value="${v}" ${b.src===v?'selected':''}>${t}</option>`).join('')}</select></label></div>
  <p class="sub">請優先查出生證明；沒有的話問家人，或向戶政事務所詢問是否查得到紀錄。不確定就照實選，不要猜一個時間。</p>
  <label>出生地<select name="city" ${precOf(b)==='unknown'?'':'required'}><option value="" ${b.city?'':'selected'}>請選擇</option>${[...Object.keys(CITIES),'其他'].map(c=>`<option ${c===b.city?'selected':''}>${c}</option>`).join('')}</select></label>
  <div id="custom" ${b.city==='其他'?'':'hidden'}><label>緯度（北正南負）<input type="number" name="lat" step="0.01" min="-66" max="66" value="${b.lat}"></label><label>經度（東正西負）<input type="number" name="lon" step="0.01" min="-180" max="180" value="${b.lon}"></label><label>當時的 UTC 時差（含日光節約）<input type="number" name="tz" step="0.25" min="-12" max="14" value="${b.tz}"></label></div>
  <label class="keep"><input type="checkbox" name="keep" ${b.keep?'checked':''}> 記住出生資料（存在這支裝置）</label>
  <p class="sub" id="keepnote" role="status">${b.keep?'已記住在這支裝置。':''}</p>
  <button type="submit">計算</button> <button type="button" id="clear">清除資料</button>
  <p class="sub">資料不會上傳。不勾「記住」就不儲存，關閉或重新整理 App 後消失。無痕視窗關閉後一定清除；iPhone 主畫面圖示和 Safari 的資料分開存放。上升星座約每 2 小時換一座，時間不確定就不推算。</p></form>${out}`;
}
/* ---- v1.15 流年宮：實歲一年走一宮（整宮制，從上升星座起算）。文字為本 App 原創 ---- */
const LORD=['Mars','Venus','Mercury','Moon','Sun','Mercury','Venus','Mars','Jupiter','Saturn','Saturn','Jupiter']; // 傳統守護星
const PACT={Sun:'目標與存在感',Moon:'情緒與需要',Mercury:'想法與溝通',Venus:'人緣與喜好',Mars:'行動與衝勁',Jupiter:'機會與擴張',Saturn:'責任與考驗'};
const STYLE=['直接、說做就做','穩紮穩打、重實際','靈活多問、邊聊邊學','體貼、顧感受','熱情、自信大方','細心、講步驟','講公平、重合作','深入專注、不輕易說破','樂觀開闊、看得遠','自律、有計畫','獨立、照自己的想法','柔軟、順著直覺'];
const MNEMO=['低頭猛衝，說做就做','大牛慢走，步步踏實','眼快嘴快，邊聊邊學','硬殼在外，軟心在內','王者登場，熱情大方','拿起清單，逐項打勾','兩邊秤過，公平決定','靜靜潛伏，不露底牌','拉弓望遠，樂觀闖蕩','山羊爬坡，一階一階','倒水分享，另闢新路','順水悠游，跟著感覺']; // 星座形象記法（前四後四）
/* [今年主題, 提醒, 亮不亮相, 生活例子] */
const YEAR=[
['重新認識自己，適合換個做法、重新出發。','別什麼都只靠自己硬扛。','台前','換髮型、開始晨走，別人看得出你不一樣。'],
['收入、花費和「什麼值得」是今年的功課。','大筆支出多想一天。','日常','月底對帳，決定錢要花在哪。'],
['溝通、學習、短程往來變多。','訊息和文件送出前再看一次。','日常','上短期課、和手足鄰居多走動。'],
['重心回到家、住處和內心的安穩。','家人的事先聽完再表態。','後台','整修房子、陪家人吃飯。'],
['興趣、戀愛、創作和玩樂受到鼓勵。','玩樂和投機要有上限。','日常','重拾嗜好、安排約會。'],
['日常工作、作息和身體照顧需要整頓。','別硬撐，累了就排休息。','日常','固定運動、整理工作流程。'],
['兩個人的事變重要：感情、合夥、簽約。','別為了配合對方，忘了自己要什麼。','台前','把條件坐下來談清楚。'],
['共同的錢、深層信任和重要轉變浮上檯面。','條款看清楚，不替人作保。','後台','整理保險、貸款與分帳。'],
['進修、遠行、考照，眼界打開。','別只顧遠方，忘了眼前的事。','日常','報名考試、規劃一趟長途旅行。'],
['事業與名聲受注目，成果被看見。','位置越高，用詞越要謹慎。','台前','上台報告、爭取升遷。'],
['朋友、社群和長期願望是焦點。','團體意見多，先想清楚自己的立場。','日常','參加聚會、找同好組隊。'],
['沉澱、休息、收尾，為下一輪做準備。','別默默扛太多，需要時開口。','後台','下班回家關上門，整理一天。']];
const STAGE={台前:'這裡是台前，可以大方去做。',日常:'融在日常裡做，一次一小步。',後台:'這裡是後台，風格再張揚也收著演。'};
function profection(b,rise,ds){
  const [by,bm,bd]=b.date.split('-').map(Number), bday=a=>iso(new Date(Date.UTC(by+a,bm-1,bd)));
  let age=+ds.slice(0,4)-by; if(ds<bday(age))age--;
  if(age<0)return null;
  const house=age%12, z=(rise+house)%12, next=new Date(bday(age+1)+'T00:00:00Z'); next.setUTCDate(next.getUTCDate()-1);
  return {age,house,z,lord:LORD[z],from:bday(age),to:iso(next)};
}
function lordPath(p){
  const out=[]; let d=new Date(p.from+'T00:00:00Z');
  for(;iso(d)<=p.to;d.setUTCDate(d.getUTCDate()+1)){
    const ds=iso(d), s=skyOf(ds)[p.lord], last=out[out.length-1];
    if(last&&last.sign===s.sign&&last.retro===s.retro)last.to=ds; else out.push({from:ds,to:ds,sign:s.sign,retro:s.retro});
  }
  return out;
}
const ymd=s=>s.replace(/-/g,'/');
const actorTable=(p,s,h)=>`<table class="htable"><tr><th>角色</th><th>問什麼</th><th>答案</th></tr><tr><td>演員（行星）</td><td>誰在動？</td><td>${PNAME[p]}：${PACT[p]}</td></tr><tr><td>風格（星座）</td><td>怎麼演？</td><td>${sn(s)}：${STYLE[s]}</td></tr><tr><td>場景（宮位）</td><td>在哪演？</td><td>第 ${h+1} 宮：${HOUSE[h]}（${YEAR[h][2]}）</td></tr></table>`;
const combine=(p,s,h,retro)=>`把「${PACT[p]}」用「${STYLE[s]}」的方式，放在「${HOUSE[h]}」上。${STAGE[YEAR[h][2]]}${retro?'目前逆行：先回頭整理，不急著推進。':''}`;
function profectionCard(b,rise){
  const p=profection(b,rise,date); if(!p)return '';
  const y=YEAR[p.house], natal=calcSky(b)[p.lord], houseAt=s=>(s-rise+12)%12;
  const path=p.lord==='Moon'?'<p class="sub">今年的年主星是月亮，約 2.5 天換一個星座，請看「每日」。</p>'
    :`<details class="why"><summary>年主星 ${PNAME[p.lord]} 今年走到哪</summary><table class="htable"><tr><th>期間</th><th>位置</th><th>主場</th></tr>${lordPath(p).map(x=>`<tr${date>=x.from&&date<=x.to?' class="moon"':''}><td>${ymd(x.from)}～<br>${ymd(x.to)}</td><td>${sn(x.sign)}${x.retro?'（逆行）':''}</td><td>第${houseAt(x.sign)+1}宮 ${HOUSE[houseAt(x.sign)]}</td></tr>`).join('')}</table></details>`;
  const now=skyOf(date), lp=now[p.lord], lh=houseAt(lp.sign);
  const q=p.lord==='Mars'?'Jupiter':'Mars', qs=now[q], qh=houseAt(qs.sign);
  return `<section class="card" id="profection"><p class="sub">流年宮・${p.age} 歲（實歲）・${ymd(p.from)}～${ymd(p.to)}</p>
  <h2>第 ${p.house+1} 宮：${HOUSE[p.house]}</h2><p>${y[0]}</p><p class="sub">提醒：${y[1]}</p>
  <details class="why"><summary>怎麼算的</summary><p class="sub">${p.age} ÷ 12 餘 ${p.age%12}，從第 1 宮往後數 ${p.age%12} 格，到第 ${p.house+1} 宮。上升${sn(rise)}，這一宮是${sn(p.z)}，它的傳統守護星 ${PNAME[p.lord]} 就是今年的「年主星」。以實歲計算，每年國曆生日換宮，不用虛歲。</p></details>
  <p><b>年主星的底子</b><br>出生時 ${PNAME[p.lord]} 在${sn(natal.sign)}（第 ${houseAt(natal.sign)+1} 宮）：今年的事常和「${HOUSE[houseAt(natal.sign)]}」牽在一起。</p>
  ${path}
  <h3>拆開來看（${md(date)} 的年主星）</h3>${actorTable(p.lord,lp.sign,lh)}<p><b>合起來：</b>${combine(p.lord,lp.sign,lh,lp.retro)}</p>
  <h3>換你推推看</h3><p>${PNAME[q]}在${sn(qs.sign)}、第 ${qh+1} 宮，會是什麼情況？</p>
  <details class="why"><summary>點開看參考答案</summary>${actorTable(q,qs.sign,qh)}<p>${combine(q,qs.sign,qh,qs.retro)}</p><p class="sub">口訣：演員決定做什麼，風格決定怎麼做，場景決定在哪做。</p></details>
  <details class="why"><summary>行星對照表（演員）</summary><table class="htable"><tr><th>行星</th><th>帶來什麼</th></tr>${Astro.BODIES.map(k=>`<tr><td>${PNAME[k]}</td><td>${PACT[k]}</td></tr>`).join('')}</table></details>
  <details class="why"><summary>星座對照表（風格）</summary><table class="htable"><tr><th>星座</th><th>怎麼做與形象記法</th></tr>${STYLE.map((t,i)=>`<tr><td>${sn(i)}</td><td>${t}<small class="sub"><br>${MNEMO[i]}</small></td></tr>`).join('')}</table></details>
  <details class="why"><summary>宮位對照表（場景）</summary><table class="htable"><tr><th>宮</th><th>主題與生活例子</th><th>亮不亮相</th></tr>${YEAR.map((t,i)=>`<tr><td>${i+1}</td><td><b>${HOUSE[i]}</b><small class="sub"><br>${t[3]}</small></td><td>${t[2]}</td></tr>`).join('')}</table><p class="sub">記法：第 12 宮是最後一宮，收工回後台。「亮不亮相」是本 App 幫助記憶的比喻。</p></details>
  <p class="sub">流年宮屬占星傳統，沒有科學根據，僅供參考與自我反思，不是事件預言。想看別的年份，改上方日期即可。</p></section>`;
}
function bindRise(){
  const f=$('#birth');
  const sync=()=>{const p=f.prec.value,c=f.city.value==='其他';
    $('#p-exact').hidden=p!=='exact';f.time.disabled=p!=='exact';
    $('#p-shichen').hidden=p!=='shichen';f.sc.disabled=p!=='shichen';
    $('#p-src').hidden=p==='unknown';f.src.disabled=p==='unknown';
    f.city.required=p!=='unknown';$('#custom').hidden=!c;f.tz.required=c;f.lat.required=f.lon.required=c&&p!=='unknown'};
  f.city.onchange=f.prec.onchange=sync;sync();
  f.onsubmit=e=>{e.preventDefault();const {y,m,d,...rest}=Object.fromEntries(new FormData(f));
    /* 換填法時，先前填過的時間／時辰／來源保留 */
    birth={time:birth?.time,sc:birth?.sc,src:birth?.src,...rest,date:`${y}-${pad(m)}-${pad(d)}`};birth.keep?store.set('birth',JSON.stringify(birth)):store.del('birth');render()};
  f.y.onchange=f.m.onchange=()=>{const max=ymdDays(+f.y.value,+f.m.value),cur=+f.d.value;f.d.innerHTML=opts(range(1,max),'日',cur>max?0:cur)};
  const note=t=>$('#keepnote').textContent=t;
  f.keep.onchange=()=>{if(!f.keep.checked){store.del('birth');if(birth)delete birth.keep;note('已取消記住，裝置上的出生資料已刪除。');return}
    /* 勾選當下就儲存，不必再按「計算」 */
    if(!f.checkValidity()){note('資料填完整後按「計算」就會記住。');return}
    f.requestSubmit();$('#keepnote').textContent='已記住在這支裝置。'};
  $('#clear').onclick=()=>{birth=null;store.del('birth');render()};
  document.querySelectorAll('[data-use]').forEach(b=>b.onclick=()=>{sign=+b.dataset.use;store.set('sign',sign);tab='day';showSigns=true;render();scrollTo(0,0)});
}
