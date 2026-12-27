'use strict';

const source='https://github.com/reyandme/kam_remake/blob/2cafe5536212e6089008e66d38c357acf01e7ddf/src/';
const calculator=location.protocol==='file:'?'index.html':'./';
$('.sections a').href=calculator;
for (const link of $$('[data-code]')) link.href=source+link.dataset.code;
for (const link of $$('article a[href^="https:"]')) {
  link.target='_blank';
  link.rel='noopener noreferrer';
  link.insertAdjacentHTML('beforeend',icon('external'));
}
for (const el of $$('[data-art]')) {
  el.insertAdjacentHTML('afterbegin',art(el.dataset.art,el.closest('.directory')?42:32));
}

// Examples are share links: opening a guide or preview never writes the saved plan.
function bindExamples(box) {
  const key=box.dataset.examples;
  const options=examples[key];
  const unit=key==='timber'?'伐木场与锯木屋数量比':key==='food'?'平民人数':key==='grain'?'农场数量':'开局规模';
  box.innerHTML='<div class="switches" role="group" aria-label="'+unit+'">'+
    options.map(([name],i)=>'<button data-choice="'+i+'">'+name+'</button>').join('')+
    '</div><div class="preview" aria-live="polite"></div>';
  const buttons=[...box.querySelectorAll('button')];
  function draw(index) {
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===index));
    const s=examplePlan(key,index);
    const r=plan(s);
    const extras=key==='start'?'另建学校与餐厅各 1 座，仓库沿用开局已有的 1 座。':
      key==='food'?'清单只统计生产建筑，餐厅另计。':'';
    const amounts=s.targets.map(([id,n])=>items[id].name+' '+Number(n.toFixed(4))).join('　');
    const grain=key==='grain'?'　消耗小麦 '+Number(r.demand.grain.toFixed(3)):'';
    box.querySelector('.preview').innerHTML=`
      <div class="build-list">${r.rows.map(row=>`<span>${art(row.house,34)}${row.name}<b>× ${row.count}</b></span>`).join('')}</div>
      <p class="yield"><b>每分钟</b>　${amounts}${grain}</p>
      <p>${options[index][2]}</p>
      <div class="try-plan">
        <span>生产建筑 ${r.total} 座 · 常驻工人 ${r.total} 人${extras?'<small>'+extras+'</small>':''}</span>
        <a class="solid" href="${calculator}${shareHash(s)}">带入计算器${icon('arrow')}</a>
      </div>`;
  }
  buttons.forEach((b,i)=>b.onclick=()=>draw(i));
  draw(key==='start'?0:1);
}
$$('[data-examples]').forEach(bindExamples);

const rounded=n=>Number(n.toFixed(3));
$('#grainRates').innerHTML=['grain','flour','bread','pig','leather','sausage'].map(id=>{
  const {house,inputs,name,rate}=items[id];
  const input=Object.entries(inputs).map(([k,n])=>rounded(n*rate)+' '+items[k].name).join('、');
  const output=id==='pig'?'生猪和猪皮各 '+rounded(rate):rounded(rate)+' '+name;
  return '<tr><th>'+buildings[house][0]+'</th><td>'+(input||'—')+'</td><td>'+output+'</td></tr>';
}).join('');

$('.staff-tool').oninput=()=>{
  const houses=$('#houses'),builders=$('#builders');
  const validCount=input=>input.value!==''&&input.validity.valid;
  $('#serfs').value=validCount(houses)&&validCount(builders)?
    estimateSerfs(houses.valueAsNumber,builders.valueAsNumber)+' 人':'请填整数';
};

const streets=[
  [['cutter','伐木场 ×3'],['quarry','采石场 ×2'],['farm','农场 ×3'],['swine','养猪场']],
  [['sawmill','锯木屋'],['village','仓库'],['mill','磨坊'],['butcher','香肠铺']],
  [['mint','炼金区 ×3'],['scroll','学校'],['bread','餐厅'],['bakery','面包房']]
];
$('#town').innerHTML=streets.map(row=>'<div class="street">'+row.map(([tile,name])=>
  '<span>'+art(tile,43)+name+'</span>').join('')+'</div>').join('');
function roads(type) {
  const ring=type==='ring';
  $('#town').classList.toggle('ring',ring);
  $$('[data-layout]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.layout===type));
  $('#roadNote').textContent=(ring?'两侧各有通路，仓库与餐厅前铺双排路。':'所有南北运输都挤在中间一条路，仓库附近容易排队。')+
    '图中 19 座建筑按区域排列，炼金区含采金场、采煤场和炼金室各 1 座。位置随矿脉调整。';
}
$$('[data-layout]').forEach(b=>b.onclick=()=>roads(b.dataset.layout));
roads('ring');

const chapters=$$('.chapters a');
const chapterNames=chapters.map(a=>a.textContent);
const articles=$$('[data-page]');
function navigate(scroll) {
  const [hash,option,workers]=location.hash.split('/');
  const index=Math.max(0,chapters.findIndex(a=>a.hash===hash));
  const resources=articles[index].dataset.page==='links';
  document.body.dataset.topic=articles[index].dataset.page;
  if(option && chapters[index].hash===hash) {
    if(hash==='#roads' && ['tree','ring'].includes(option)) roads(option);
    else if(hash==='#staff' && /^[1-9]\d{0,2}$/.test(option) && /^\d{1,3}$/.test(workers)) {
      $('#houses').value=option;
      $('#builders').value=workers;
      $('.staff-tool').oninput();
    } else if(/^[1-4]$/.test(option)) {
      articles[index].querySelectorAll('[data-choice]')[Number(option)-1]?.click();
    }
  }
  chapters.forEach((a,i)=>{
    if(i===index) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  articles.forEach((section,i)=>section.hidden=i!==index);
  const nav=$$('.sections a');
  nav[resources?2:1].setAttribute('aria-current','page');
  nav[resources?1:2].removeAttribute('aria-current');
  $('h1').textContent=resources?'相关网站与汉化':'城镇建设攻略';
  $('#subtitle').textContent=resources?'查找原版游戏、重制版下载、简体中文汉化与社区资料。':
    '从第一座学校到整座城镇，按发展阶段安排生产与运输。';
  document.title=chapterNames[index]+' · 骑士与商人重制版 | KaM 工坊';
  const prev=chapters[index-1],next=chapters[index+1];
  $('.page-turn').innerHTML=(prev?'<a href="'+prev.hash+'">'+icon('arrow')+prev.textContent+'</a>':'<span></span>')+
    (next?'<a href="'+next.hash+'">'+next.textContent+icon('arrow')+'</a>':'<a href="'+calculator+'">返回计算器'+icon('arrow')+'</a>');
  if(scroll) {
    window.scrollTo(0,0);
    articles[index].tabIndex=-1;
    articles[index].focus({preventScroll:true});
  }
}
window.addEventListener('hashchange',()=>navigate(true));
navigate(false);

let hideToast;
$('#copyPage').onclick=async()=>{
  const topic=document.body.dataset.topic;
  const choice=$('.guide article:not([hidden]) [data-choice][aria-pressed=true]');
  let hash=topic;
  if(choice) hash+='/'+(Number(choice.dataset.choice)+1);
  if(topic==='roads') hash+='/'+$('[data-layout][aria-pressed=true]').dataset.layout;
  if(topic==='staff' && $('#serfs').value!=='请填整数') hash+='/'+$('#houses').valueAsNumber+'/'+$('#builders').valueAsNumber;
  const url=location.href.split('#')[0]+'#'+hash;
  try {
    await navigator.clipboard.writeText(url);
    $('#toast').textContent='已复制本页链接';
    $('#toast').hidden=false;
    clearTimeout(hideToast);
    hideToast=setTimeout(()=>$('#toast').hidden=true,2000);
  } catch {
    window.prompt('复制本页链接',url);
  }
};
