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
function calc(b){
  const custom=b.city==='其他';
  const [lat,lon]=custom?[+b.lat,+b.lon]:CITIES[b.city];
  const utc=custom?Date.parse(b.date+'T'+b.time+':00Z')-b.tz*3600e3:taipeiUTC(b.date,b.time);
  const asc=ascendant(utc,lat,lon), sky=Astro.sky(new Date(utc));
  return {asc,rise:Math.floor(asc/30),desc:(Math.floor(asc/30)+6)%12,sun:sky.Sun.sign,moon:sky.Moon.sign};
}
/* 年、月、日三個選單（手機內建日期選擇器有時選不到「日」） */
const opts=(list,unit,cur)=>`<option value="">${unit}</option>`+list.map(n=>`<option value="${n}" ${n===cur?'selected':''}>${n} ${unit}</option>`).join('');
const range=(a,b)=>Array.from({length:Math.abs(b-a)+1},(_,i)=>a<b?a+i:a-i);
const ymdDays=(y,m)=>new Date(Date.UTC(y||2000,m||1,0)).getUTCDate();
function ymdFields(date){
  const [y,m,d]=date?date.split('-').map(Number):[];
  return `<fieldset class="ymd"><legend>出生日期（國曆）</legend>
  <select name="y" aria-label="出生年" required>${opts(range(new Date().getFullYear(),1900),'年',y)}</select>
  <select name="m" aria-label="出生月" required>${opts(range(1,12),'月',m)}</select>
  <select name="d" aria-label="出生日" required>${opts(range(1,ymdDays(y,m)),'日',d)}</select></fieldset>`;
}
function riseView(){
  const b=birth||{date:'',time:'',city:'',lat:'',lon:'',tz:8};
  let out='';
  if(birth){
    const r=calc(birth), deg=r.asc%30, edge=deg<2||deg>28;
    const card=(t,i,text,extra)=>`<section class="card"><p class="sub">${t}</p><h2>${SIGNS[i][1]}\uFE0E ${sn(i)}${extra||''}</h2><p>${text}</p><button data-use="${i}">用${sn(i)}看運勢</button></section>`;
    out=(edge?'<p class="warn">上升點很接近星座交界，出生時間差幾分鐘就可能換座，請確認時間是否準確。</p>':'')
    +card('上升星座（第 1 宮起點）',r.rise,RISE[r.rise]+`。行事風格偏向${SIGNS[r.rise][6]}。`,` <small class="sub">${Math.floor(deg)}°${pad(Math.floor(deg%1*60))}′</small>`)
    +card('下降星座（第 7 宮・伴侶與合作）',r.desc,DESC[r.desc]+'。')
    +card('月亮星座（內在情緒）',r.moon,`情緒上${MOONSIGN[r.moon][0]}。充電方式：${MOONSIGN[r.moon][1]}。`)
    +`<section class="card"><p class="sub">同一出生時刻</p><p>太陽星座（核心自我）：<b>${sn(r.sun)}</b></p><p class="sub">用上升星座看每日、每週運勢時，宮位即以上升星座起算（整宮制），比用太陽星座更貼近個人。性格描述屬占星傳統說法，沒有科學根據。</p></section>`;
  }
  return `<form class="card" id="birth" autocomplete="off">${ymdFields(b.date)}
  <label>出生時間（24 小時制）<input type="time" name="time" required value="${b.time}"></label>
  <label>出生地<select name="city" required><option value="" ${b.city?'':'selected'}>請選擇</option>${[...Object.keys(CITIES),'其他'].map(c=>`<option ${c===b.city?'selected':''}>${c}</option>`).join('')}</select></label>
  <div id="custom" ${b.city==='其他'?'':'hidden'}><label>緯度（北正南負）<input type="number" name="lat" step="0.01" min="-66" max="66" value="${b.lat}"></label><label>經度（東正西負）<input type="number" name="lon" step="0.01" min="-180" max="180" value="${b.lon}"></label><label>當時的 UTC 時差（含日光節約）<input type="number" name="tz" step="0.25" min="-12" max="14" value="${b.tz}"></label></div>
  <label class="keep"><input type="checkbox" name="keep" ${b.keep?'checked':''}> 記住出生資料（存在這支裝置）</label>
  <p class="sub" id="keepnote" role="status">${b.keep?'已記住在這支裝置。':''}</p>
  <button type="submit">計算</button> <button type="button" id="clear">清除資料</button>
  <p class="sub">資料不會上傳。不勾「記住」就不儲存，關閉或重新整理 App 後消失。無痕視窗關閉後一定清除；iPhone 主畫面圖示和 Safari 的資料分開存放。不知道出生時間就無法算出上升星座（約每 2 小時換一座）。</p></form>${out}`;
}
function bindRise(){
  const f=$('#birth');
  f.city.onchange=()=>{const c=f.city.value==='其他';$('#custom').hidden=!c;['lat','lon','tz'].forEach(n=>f[n].required=c)};f.city.onchange();
  f.onsubmit=e=>{e.preventDefault();const {y,m,d,...rest}=Object.fromEntries(new FormData(f));
    birth={...rest,date:`${y}-${pad(m)}-${pad(d)}`};birth.keep?store.set('birth',JSON.stringify(birth)):store.del('birth');render()};
  f.y.onchange=f.m.onchange=()=>{const max=ymdDays(+f.y.value,+f.m.value),cur=+f.d.value;f.d.innerHTML=opts(range(1,max),'日',cur>max?0:cur)};
  const note=t=>$('#keepnote').textContent=t;
  f.keep.onchange=()=>{if(!f.keep.checked){store.del('birth');if(birth)delete birth.keep;note('已取消記住，裝置上的出生資料已刪除。');return}
    /* 勾選當下就儲存，不必再按「計算」 */
    if(!f.checkValidity()){note('資料填完整後按「計算」就會記住。');return}
    f.requestSubmit();$('#keepnote').textContent='已記住在這支裝置。'};
  $('#clear').onclick=()=>{birth=null;store.del('birth');render()};
  document.querySelectorAll('[data-use]').forEach(b=>b.onclick=()=>{sign=+b.dataset.use;store.set('sign',sign);tab='day';showSigns=true;render();scrollTo(0,0)});
}
