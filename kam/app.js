'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const symbols={
  book:'M12 6c-3-2-6-2-10-1v14q5-2 10 1 5-3 10-1V5q-6-2-10 1v14',
  share:'M8 11 16 6M8 13l8 5M8 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0M22 5a3 3 0 1 0-6 0 3 3 0 1 0 6 0M22 19a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
  reset:'M4 5v6h6M4 11a8.5 8.5 0 1 1 2 7',
  target:'M21 12a9 9 0 1 0-9 9 9 9 0 0 0 9-9M17 12a5 5 0 1 0-5 5 5 5 0 0 0 5-5M12 11v2m1-1h-2',
  info:'M22 12a10 10 0 1 0-10 10 10 10 0 0 0 10-10M12 11v5M12 7v.5',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',close:'m6 6 12 12M6 18 18 6',
  bookmark:'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4zM9 7h6',
  list:'M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5',
  flow:'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  sliders:'M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z',
  external:'M14 4h6v6m0-6-10 10M10 5H4v15h15v-6',
  down:'m6 9 6 6 6-6', right:'m9 6 6 6-6 6',
  search:'M17 10a7 7 0 1 0-7 7 7 7 0 0 0 7-7m-2 5 6 6',
  check:'m4 12 5 5L20 6'
};
function icon(key) {
  return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+symbols[key]+'"/></svg>';
}
$$('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));

// Sprite coordinates in source pixels. Keep item and building symbols aligned
// with the families in planner.js, with a little breathing room at each edge.
const sprites={};
function register(file,size,keys,xs,ys) {
  const cols=xs.length-1;
  keys.forEach((key,i)=>{
    const x=i%cols,y=Math.floor(i/cols);
    sprites[key]=[file,size,xs[x],ys[y],xs[x+1]-xs[x],ys[y+1]-ys[y]];
  });
}
const wares=Object.keys(items).filter(id=>items[id].house);
const kits=Object.keys(items).filter(id=>!items[id].house);
register('wares',1254,[...Object.keys(buildings),...wares],
  [10,191,368,541,719,889,1069,1245],[10,197,385,585,761,913,1071,1244]);
sprites.mill=['wares',1254,205,10,158,185];
sprites.vineyard=['wares',1254,547,10,170,185];
sprites.sausage=['wares',1254,190,605,172,148];
sprites.grain=['wares',1254,725,590,162,171];
sprites.horse=['wares',1254,368,762,167,151];
sprites.axe=['wares',1254,717,915,168,157];
register('people',1254,['农夫','面包师','伐木工','木匠','饲养员','屠夫','石匠','矿工','铁匠','渔夫','炼金师','staff','village','scroll','scale',...kits],
  [0,250,500,750,1000,1254],[0,250,500,750,1000,1254]);
function art(key,px=32) {
  const [file,size,x,y,w,h]=sprites[key];
  const k=px/Math.max(w,h);
  return `<span class="art" aria-hidden="true" style="width:${px}px;height:${px}px"><i style="width:${Math.floor(k*w)}px;height:${Math.floor(k*h)}px;background-image:url(${file}.webp);background-size:${size*k}px;background-position:-${x*k}px -${y*k}px"></i></span>`;
}

const storageKey='kam-workshop-v1';
let state=fresh(), result, view='list', selected=null, toastTimer;
const expanded=new Set();
const fmt=n=> n>0 && n<0.001 ? '<0.001' : Number(n.toFixed(3)).toString();
const label=()=>state.unit==='hour'?'每小时':'每分钟';
const amount=n=>fmt(n*(state.unit==='hour'?60:1));
const byHouse=h=>result.rows.find(r=>r.house===h);
function notice(text) {
  $('#toast').textContent=text;
  $('#toast').hidden=false;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('#toast').hidden=true,2800);
}
function loadPlan() {
  const hash=location.hash;
  try {
    const raw=hash.startsWith('#p=')?decodeURIComponent(hash.slice(3)):localStorage.getItem(storageKey);
    if(raw) {
      const data=JSON.parse(raw);
      if(valid(data)) state=data;
      else throw Error();
    }
  } catch {
    if(hash) notice('分享内容无效，已保留当前方案');
  }
}
function storePlan() {
  try {
    localStorage.setItem(storageKey,JSON.stringify(state));
    if(location.hash) history.replaceState(null,'',location.pathname+location.search);
  } catch {} // Offline file or disabled storage
}
function show(title,html) {
  $('#modalTitle').textContent=title;
  $('#body').innerHTML=html;
  $('#modal').showModal();
  $('#modal').scrollTop=0;
}
function closeDialog() { $('#modal').close(); }
$('#close').onclick=closeDialog;
$('#modal').onclick=e=>{
  if (e.target!==$('#modal')) return;
  const r=e.target.getBoundingClientRect();
  if (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) closeDialog();
};

function goalRows() {
  const building=state.unit==='building';
  $$('#units button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.unit===state.unit));
  $('#unitNote').hidden=!building;
  $('#unitNote').textContent='输入满负荷运作的建筑数。选择产物可指定工坊的生产任务。';
  $('#goals').innerHTML=state.targets.map(([id,n],i)=>{
    const item=items[id];
    const title=building?buildings[item.house][0]:item.name;
    return `<div class="goal" data-row="${i}">
      <button class="pick" aria-label="更换${title}">${art(building?item.house:id,36)}<span>${title}${building?'<small>'+item.name+'</small>':''}</span>${icon('down')}</button>
      <div class="stepper">
        <button data-step="-1" aria-label="减少${title}">${icon('minus')}</button>
        <input type="number" min="0" max="1000000000" step="any" inputmode="decimal" aria-label="${title}目标" value="${Number(n.toPrecision(7))}">
        <button data-step="1" aria-label="增加${title}">${icon('plus')}</button>
      </div>
      <button class="remove" aria-label="移除${title}">${icon('close')}</button>
    </div>`;
  }).join('')||'<p class="note">添加物资或装备，开始计算。</p>';
  $('#eff').value=state.efficiency;
}
function update({goals=true,save=true}={}) {
  if(goals) goalRows();
  $('#percent').textContent=state.efficiency+'%';
  $('#eff').style.setProperty('--fill',(state.efficiency-10)/.9+'%');
  result=plan(state);
  if(save) storePlan();
  renderReport();
}
$('#units').onclick=e=>{
  const unit=e.target.closest('[data-unit]')?.dataset.unit;
  if(!unit || unit===state.unit) return;
  const next=convert(state,unit);
  if(next===state) return notice(state.targets.some(([id])=>!items[id].house)?
    '装备涉及多种建筑，请先移除装备套装':'换算后的数量过大，请降低目标');
  state=next;
  update();
};
$('#goals').onclick=e=>{
  const button=e.target.closest('button');
  if(!button) return;
  const i=Number(button.closest('.goal').dataset.row);
  if(button.matches('.pick')) return picker(i);
  if(button.matches('.remove')) {
    state.targets.splice(i,1);
    return update();
  }
  const target=state.targets[i];
  target[1]=Math.min(1e9,Math.max(0,Number((target[1]+Number(button.dataset.step)).toPrecision(14))));
  button.closest('.goal').querySelector('input').value=target[1];
  update({goals:false});
};
$('#goals').oninput=e=>{
  const n=e.target.valueAsNumber;
  state.targets[Number(e.target.closest('.goal').dataset.row)][1]=Number.isFinite(n)?Math.max(0,Math.min(1e9,n)):0;
  update({goals:false});
};
$('#goals').addEventListener('focusout',e=>{
  if(e.target.matches('input')) e.target.value=state.targets[Number(e.target.closest('.goal').dataset.row)]?.[1]??'';
});
$('#eff').oninput=e=>{
  state.efficiency=Number(e.target.value);
  update({goals:false});
};

function picker(index=-1) {
  const building=state.unit==='building';
  const groups=[['食物与农牧',wares.slice(0,10)],['建材与矿冶',wares.slice(10,18)],['武器与防具',wares.slice(18)]];
  if(!building) groups.push(['兵种装备 · 按套计算',kits]);
  show(index<0?'添加目标':'更换目标',`<label class="search">${icon('search')}<input id="search" type="search" aria-label="搜索目标" placeholder="搜索物资、建筑或工种"></label><div id="options"></div>`);
  function filter() {
    const query=$('#search').value.trim().toLowerCase();
    $('#options').innerHTML=groups.map(([title,ids])=>{
      const opts=ids.filter(id=>[id,items[id].name,...(buildings[items[id].house]||[]).slice(0,2)].join(' ').toLowerCase().includes(query));
      if(!opts.length) return '';
      return '<h3>'+title+'</h3><div class="choices">'+opts.map(id=>{
        const taken=state.targets.some(([key])=>key===id);
        const {house,name}=items[id];
        return `<button data-item="${id}" ${taken?'disabled':''}>${art(building?house:id,32)}<span>${building?buildings[house][0]:name}
          <small>${taken?'已添加':building?name:house?buildings[house][0]:'每套装备'}</small></span></button>`;
      }).join('')+'</div>';
    }).join('')||'<p class="note">没有匹配的目标</p>';
  }
  $('#options').onclick=e=>{
    const id=e.target.closest('[data-item]')?.dataset.item;
    if(!id) return;
    if(index<0) state.targets.push([id,state.unit==='hour'?60:1]);
    else state.targets[index][0]=id;
    closeDialog();
    update();
  };
  $('#search').oninput=filter;
  filter();
  if(matchMedia('(min-width:700px)').matches) $('#search').focus();
}
$('#add').onclick=()=>picker();
$('#presets').innerHTML=presets.map((p,i)=>`<button data-preset="${i}">${art(p.icon,29)}${p.name}${icon('right')}</button>`).join('');
let previous=null;
function replacePlan(next,message) {
  previous=state;
  state=next;
  selected=null;
  expanded.clear();
  update();
  notice(message);
  $('#toast').insertAdjacentHTML('beforeend','<button id="undo">撤销</button>');
  $('#undo').onclick=()=>{state=previous;update();$('#toast').hidden=true;};
}
$('#presets').onclick=e=>{
  const key=e.target.closest('button')?.dataset.preset;
  if(key==null) return;
  const next=fresh(Number(key));
  next.owned={...state.owned};
  next.efficiency=state.efficiency;
  replacePlan(state.unit==='hour'?convert(next,'hour'):next,'已载入'+presets[key].name);
};
$('#reset').onclick=()=>replacePlan(fresh(),'已恢复默认方案');

function flowText(flows, calc=amount) {
  return Object.entries(flows).map(([id,n])=>items[id].name+' × '+calc(n)).join('、');
}
function details(r) {
  const rates=Object.keys(r.outputs).map(id=>items[id].name+' '+amount(items[id].rate*state.efficiency/100)).join(' / ');
  return `<div class="detail">
    <div><b>${label()}投入</b>　${flowText(r.inputs)||'直接采集或种植'}</div>
    <div><b>单座${label()}产能</b>　${rates}</div>
    <div><b>理论需求</b>　${fmt(r.exact)} 座，向上取整为 ${r.count} 座</div>
    <div><b>常驻工人</b>　${r.worker} × ${r.count}</div>
    <div><b>已有 ${r.owned} 座，补建 ${r.need} 座</b>　木板 × ${r.wood*r.need}，石块 × ${r.stone*r.need}</div>
  </div>`;
}
function listView() {
  return `<div class="head grid"><span>建筑</span><span>产出 / ${state.unit==='hour'?'小时':'分钟'}</span><span>工种</span><span>负荷</span><span>所需建筑</span></div>`+
    result.rows.map(r=>{
      const open=expanded.has(r.house);
      const pct=Math.min(100,Math.round(r.load*100));
      return `<div class="entry">
        <button class="grid row" data-house="${r.house}" aria-expanded="${open}">
          <span class="house">${art(r.house,42)}<strong>${r.name}</strong></span>
          <span class="outputs">${Object.entries(r.outputs).map(([id,n])=>`<span>${art(id,22)}${items[id].name} <b>× ${amount(n)}</b></span>`).join('')}</span>
          <span class="job">${r.worker}</span>
          <span class="load"><span class="track"><i style="width:${pct}%"></i></span>${pct}%</span>
          <span class="count"><span>${r.count}<small> 座</small>${result.build!==result.total?'<em>补建 '+r.need+'</em>':''}</span>${icon('down')}</span>
        </button>${open?details(r):''}
      </div>`;
    }).join('');
}

// Lay out one node per building type. Shared materials and co-products
// connect to multiple outputs without duplicating the supplying building.
function flowView() {
  const nodes=new Map(result.rows.map(r=>[r.house,{...r,id:r.house}]));
  for (const [id,n] of Object.entries(result.goals)) {
    if(items[id].house||!n) continue;
    const inputs=Object.fromEntries(Object.keys(items[id].inputs).map(k=>[k,n]));
    nodes.set(id,{id,name:items[id].name,inputs,outputs:{[id]:n}});
  }
  const columns=[];
  function depth(node) {
    if(node.col!==undefined) return node.col;
    node.col=Math.max(0,...Object.keys(node.inputs).map(k=>1+depth(nodes.get(items[k].house))));
    (columns[node.col]??=[]).push(node);
    return node.col;
  }
  nodes.forEach(depth);
  const width=160,gap=48;
  const h=n=>54+22*Object.keys(n.outputs).length;
  const height=Math.max(...columns.map(c=>c.reduce((sum,n)=>sum+h(n)+18,0)));
  const fullWidth=columns.length*(width+gap)-gap;
  columns.forEach((col,i)=>{
    const step=(height-col.reduce((s,n)=>s+h(n),0))/col.length;
    let y=step/2;
    for(const n of col) {
      n.x=i*(width+gap);
      n.y=y;
      y+=h(n)+step;
    }
  });
  if(!nodes.has(selected)) selected=null;
  let paths='',html='';
  const connected=new Set([selected]);
  nodes.forEach(n=>{
    const inputs=Object.keys(n.inputs);
    inputs.forEach((k,i)=>{
      const src=nodes.get(items[k].house), x=src.x+width, y=src.y+48+22*Object.keys(src.outputs).indexOf(k);
      const end=n.y+h(n)*(i+1)/(inputs.length+1);
      const active=src.id===selected||n.id===selected;
      if(active) {connected.add(src.id);connected.add(n.id);}
      // Cross intermediate columns only in the open lanes between cards.
      let d='M'+x+' '+y, lastX=x, lastY=y;
      function bend(tx,ty) {
        const midpoint=(tx+lastX)/2;
        d+=` C${midpoint} ${lastY},${midpoint} ${ty},${tx} ${ty}`;
        lastX=tx;
        lastY=ty;
      }
      for(let j=src.col+1;j<n.col;j++) {
        const col=columns[j];
        const aim=y+(end-y)*(j-src.col)/(n.col-src.col);
        const lanes=[1,height-1,...col.slice(1).map((next,k)=>(next.y+col[k].y+h(col[k]))/2)];
        const lane=lanes.sort((a,b)=>Math.abs(a-aim)-Math.abs(b-aim))[0];
        bend(col[0].x,lane);
        lastX+=width;
        d+=' H'+lastX;
      }
      bend(n.x-5,end);
      paths+=`<path d="${d}" class="${active?'lit':selected?'dim':''}" marker-end="url(#arrow)"/>`;
    });
  });
  nodes.forEach(n=>{
    const title=n.name+(n.count?' × '+n.count:'');
    html+=`<button style="left:${n.x}px;top:${n.y}px;width:${width}px;height:${h(n)}px"
      class="node ${selected&&!connected.has(n.id)?'dim':''}" data-node="${n.id}" aria-pressed="${n.id===selected}">
      <strong>${art(n.id,27)}${title}</strong>${Object.entries(n.outputs).map(([k,v])=>'<span>'+items[k].name+' × '+amount(v)+'</span>').join('')}</button>`;
  });
  const focus=nodes.get(selected);
  return `<div class="diagram"><div class="canvas" style="width:${fullWidth}px;height:${height}px">
    <svg width="${fullWidth}" height="${height}" aria-hidden="true"><defs><marker id="arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="#679581"/></marker></defs>${paths}</svg>
    ${html}</div></div><div class="flow-desc">${focus?
      '<b>'+focus.name+'</b>　'+label()+'投入　'+(flowText(focus.inputs)||'无')+'　→　'+flowText(focus.outputs):
      '从左向右查看物资流向，点击建筑查看'+label()+'的投入与产出。'}</div>`;
}
function renderReport() {
  const {total,build,wood,stone,extra,rows}=result;
  const owned=total>build;
  const stats=[['village',owned?'待建建筑':'所需建筑',build,'座'],['staff','生产工人',total,'人'],['timber','所需木板',wood,'块'],['stone','所需石块',stone,'块']];
  $('#totals').innerHTML=stats.map(([id,title,n,unit])=>`<div>${art(id,46)}<span>${title}<strong>${n}<small>${unit}</small></strong></span></div>`).join('');
  $('#export').disabled=!rows.length;
  $$('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view));
  const scroll=$('.diagram')?.scrollLeft||0;
  const notes=[];
  if(owned) notes.push('共需 '+total+' 座，可用现有建筑 '+(total-build)+' 座，建材仅计补建部分。');
  if(Object.keys(extra).length) notes.push('养猪场'+label()+'额外产出 '+flowText(extra)+'，可用于其他生产目标。');
  if(Object.keys(result.goals).some(id=>!items[id].house)) notes.push('装备按套计算，不计新兵训练和军营。');
  $('#report').innerHTML=rows.length?
    (view==='list'?listView():flowView())+notes.map(t=>'<div class="remark">'+icon('info')+t+'</div>').join(''):
    '<div class="empty">'+art('scroll',52)+'<p>添加目标并输入大于 0 的数量，即可查看结果。</p></div>';
  if($('.diagram')) $('.diagram').scrollLeft=scroll;
  $('#tip').textContent=view==='list'?'点击建筑行查看配方与建材':'产量单位为'+label();
}
$$('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;renderReport();});
$('#report').onclick=e=>{
  const btn=e.target.closest('button');
  if(!btn) return;
  const {house,node}=btn.dataset;
  if(house) expanded.has(house)?expanded.delete(house):expanded.add(house);
  if(node) selected=selected===node?null:node;
  renderReport();
  $(house?'[data-house="'+house+'"]':'[data-node="'+node+'"]').focus({preventScroll:true});
};

$('#inventory').onclick=()=>{
  const ids=[...new Set([...result.rows.map(r=>r.house),...Object.keys(buildings)])];
  show('已有建筑',`<p class="note">填入现有数量。工人按全部所需建筑计算，建材只计还要补建的部分。</p>
    <form id="inventoryForm"><div class="owned">${ids.map(h=>`<label>${art(h)}<span>${buildings[h][0]}<small>需要 ${byHouse(h)?.count||0} 座</small></span>
      <input type="number" name="${h}" value="${state.owned[h]||0}" min="0" max="999999" step="1" inputmode="numeric"></label>`).join('')}</div>
      <div class="actions"><button type="button" id="clear">全部清零</button><button class="solid">应用数量</button></div></form>`);
  $('#clear').onclick=()=>$$('.owned input').forEach(el=>el.value=0);
  $('#inventoryForm').onsubmit=e=>{
    e.preventDefault();
    state.owned={};
    $$('.owned input').forEach(el=>{if(el.valueAsNumber>0)state.owned[el.name]=el.valueAsNumber;});
    closeDialog();
    update();
  };
};
$('#share').onclick=async()=>{
  const url=location.href.split('#')[0]+'#p='+encodeURIComponent(JSON.stringify(state));
  try {
    await navigator.clipboard.writeText(url);
    notice('已复制方案链接');
  } catch {
    show('分享方案','<p class="note">复制以下链接，可在相同网站打开当前方案。</p><input aria-label="方案链接" id="link" readonly>');
    $('#link').value=url;
    $('#link').select();
  }
};
$('#export').onclick=()=>{
  const lines=[['建筑','所需座数','已有','补建','工种','所需工人','负荷','木板','石块',label()+'投入',label()+'产出']];
  for (const r of result.rows) lines.push([r.name,r.count,r.owned,r.need,r.worker,r.count,(r.load*100).toFixed(1)+'%',r.need*r.wood,r.need*r.stone,flowText(r.inputs),flowText(r.outputs)]);
  lines.push(['合计',result.total,'',result.build,'',result.total,'',result.wood,result.stone],[],
    ['生产效率',state.efficiency+'%'],['目标',label()+'净产量'],...Object.entries(result.goals).map(([id,n])=>[items[id].name,amount(n)]));
  const csv=lines.map(line=>line.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
  link.download='KaM-建筑清单.csv';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
function help() {
  show('计算说明',`<article>
    <h3>怎样设定目标</h3>
    <p>产量指扣除其他生产消耗后还想留下的数量，时间按游戏内时间计算。切换分钟和小时会自动换算。按建筑数时，数量代表专门生产所选物资的满产建筑，允许小数。兵种装备只支持按产量计算。</p>
    <h3>为什么要这么多建筑</h3>
    <p>先合并同一种物资的需求，再用需求除以单座平均产速与生产效率的乘积。同一工坊生产多种物资时，先累加占用时间，最后向上取整。负荷表示这些建筑需要投入的平均工作量。</p>
    <p>例如每分钟要 4 个面包，就需要 2 份面粉和 2 份小麦。养猪场每消耗 4 份小麦，同时产出 1 头生猪和 1 张猪皮，两条链只按需求较多的一边计算。</p>
    <h3>生产效率与实际偏差</h3>
    <p>100% 代表游戏源码中测试地图的平均产速。若运输不畅或耕地不足，可调低效率，给所有建筑留出余量。结果估算稳定生产阶段，未模拟开工等待、资源枯竭、消耗口粮和市场交易。</p>
    <h3>建筑、工人和建材</h3>
    <p>每座生产建筑按 1 名常驻工人计。建材来自 r16397 的 houses.dat，仅统计新增生产建筑，不含道路、田地、前置建筑、仓库、学校、军营、运输农奴和建造劳工。</p>
    <h3>数据与保存</h3>
    <p>产速与配方参照 KaM Remake 的 <a href="https://github.com/reyandme/kam_remake/blob/2cafe5536212e6089008e66d38c357acf01e7ddf/src/res/KM_ResWares.pas#L85-L93" target="_blank" rel="noopener">物资表</a>、<a href="https://github.com/reyandme/kam_remake/blob/2cafe5536212e6089008e66d38c357acf01e7ddf/src/units/KM_UnitWorkPlan.pas" target="_blank" rel="noopener">工作流程</a>和<a href="https://github.com/reyandme/kam_remake/blob/2cafe5536212e6089008e66d38c357acf01e7ddf/src/res/KM_ResUnits.pas#L167-L178" target="_blank" rel="noopener">装备表</a>。本工具由社区独立制作，使用原创示意图。修改自动保存在本机浏览器，分享链接包含当前方案。</p>
  </article>`);
}
$('#help').onclick=help;
$('[data-hint]').onclick=()=>show('生产效率','<p>100% 是源码记录的单座平均产速。如果实际产量约为平均值的八成，请设为 80%。按建筑数计算时，目标建筑数保持不变，产量随效率变化。</p>');
window.addEventListener('hashchange',()=>{loadPlan();update({save:false});});
loadPlan();
update({save:false});
