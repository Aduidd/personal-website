'use strict';

// Mean output per game minute from KM_ResWares.pas (2cafe55).
// Building data: name, worker, timber, stone. Costs from houses.dat (r16397).
const buildings = {
  farm: ['农场','农夫',4,3],
  mill: ['磨坊','面包师',4,3],
  bakery: ['面包房','面包师',4,3],
  vineyard: ['酿酒屋','农夫',4,3],
  fishery: ['渔屋','渔夫',4,3],
  swine: ['养猪场','饲养员',4,3],
  butcher: ['香肠铺','屠夫',4,3],
  tannery: ['制革坊','屠夫',4,3],
  stable: ['马厩','饲养员',6,5],
  cutter: ['伐木场','伐木工',3,2],
  sawmill: ['锯木屋','木匠',4,3],
  quarry: ['采石场','石匠',3,2],
  coalmine: ['采煤场','矿工',3,2],
  ironmine: ['采铁场','矿工',3,2],
  goldmine: ['采金场','矿工',3,2],
  mint: ['炼金室','炼金师',4,3],
  foundry: ['炼铁坊','炼金师',4,3],
  woodshop: ['木制武器铺','木匠',4,3],
  armory: ['皮甲工坊','木匠',4,3],
  weaponsmith: ['铁制武器铺','铁匠',4,3],
  armorsmith: ['铁制防具铺','铁匠',4,3]
};

// Recipe inputs here are per single output, including half-batches.
function ware(name, house, rate, inputs = {}) {
  return {name, house, rate, inputs};
}
function kit(name, ...items) {
  return {name: name + '装备', inputs: Object.fromEntries(items.map(id => [id, 1]))};
}
const metal = {iron:1, coal:1};
const items = {
  bread: ware('面包','bakery',336/120,{flour:1/2}),
  sausage: ware('香肠','butcher',510/120,{pig:1/3}),
  wine: ware('葡萄酒','vineyard',120/120),
  fish: ware('鱼','fishery',122/120),
  grain: ware('小麦','farm',138/120),
  flour: ware('面粉','mill',162/120,{grain:1}),
  pig: ware('生猪','swine',84/180,{grain:4}),
  hide: ware('猪皮','swine',84/180,{grain:4}),
  leather: ware('皮革','tannery',324/120,{hide:1/2}),
  horse: ware('马匹','stable',69/120,{grain:4}),
  timber: ware('木板','sawmill',390/120,{log:1/2}),
  stone: ware('石块','quarry',414/120),
  log: ware('原木','cutter',88/120),
  coal: ware('煤','coalmine',155/120),
  ironOre: ware('铁矿石','ironmine',160/120),
  goldOre: ware('金矿石','goldmine',160/120),
  iron: ware('铁锭','foundry',218/120,{ironOre:1, coal:1}),
  gold: ware('金币箱','mint',330/120,{goldOre:1/2, coal:1/2}),
  axe: ware('斧头','woodshop',200/120,{timber:2}),
  lance: ware('长矛','woodshop',200/120,{timber:2}),
  bow: ware('长弓','woodshop',200/120,{timber:2}),
  woodenShield: ware('木盾','armory',180/120,{timber:1}),
  leatherArmor: ware('皮甲','armory',180/120,{leather:1}),
  sword: ware('铁剑','weaponsmith',195/120,metal),
  pike: ware('长枪','weaponsmith',195/120,metal),
  crossbow: ware('铁弩','weaponsmith',195/120,metal),
  ironShield: ware('铁盾','armorsmith',155/120,metal),
  ironArmor: ware('铁甲','armorsmith',155/120,metal),
  militia: kit('民兵','axe'),
  axeman: kit('斧战士','woodenShield','leatherArmor','axe'),
  swordsman: kit('剑士','ironShield','ironArmor','sword'),
  archer: kit('弓箭手','leatherArmor','bow'),
  crossbowman: kit('弩手','ironArmor','crossbow'),
  lancer: kit('长矛兵','leatherArmor','lance'),
  pikeman: kit('长枪兵','ironArmor','pike'),
  scout: kit('侦察兵','woodenShield','leatherArmor','axe','horse'),
  knight: kit('骑士','ironShield','ironArmor','sword','horse')
};

const presets = [
  {name:'城镇口粮', icon:'bread', targets:[['bread',6],['sausage',3],['wine',2]]},
  {name:'皮甲弓兵', icon:'bow', targets:[['archer',1],['sausage',1.5]]},
  {name:'重装骑士', icon:'knight', targets:[['knight',1]]}
];

function fresh(index = 0) {
  return {unit:'min', efficiency:100, targets:presets[index].targets.map(t=>[...t]), owned:{}};
}
function valid(s) {
  if (!s || !['min','hour','building'].includes(s.unit) ||
    !Number.isInteger(s.efficiency) || s.efficiency < 10 || s.efficiency > 100 ||
    !s.owned || typeof s.owned !== 'object' || Array.isArray(s.owned) ||
    !Object.entries(s.owned).every(([h,n])=>Object.hasOwn(buildings,h) && Number.isInteger(n) && n>=0 && n<=999999) ||
    !Array.isArray(s.targets) || s.targets.length>Object.keys(items).length) return false;
  return s.targets.every(t=>Array.isArray(t) && t.length===2 && Object.hasOwn(items,t[0]) &&
    typeof t[0]==='string' && (s.unit!=='building'||items[t[0]].house) && Number.isFinite(t[1]) &&
    t[1]>=0 && t[1]<=1e9) && new Set(s.targets.map(t=>t[0])).size===s.targets.length;
}

// All internal flows use game minutes. Building targets set dedicated output
// capacity, so changing efficiency does not change that target's building count.
function factor(id, unit, efficiency) {
  if (unit==='building') return items[id].rate * efficiency/100;
  return unit==='hour' ? 1/60 : 1;
}
function convert(s, unit) {
  const targets = s.targets.map(([id,n])=>[id,
    Number((n * factor(id,s.unit,s.efficiency) / factor(id,unit,s.efficiency)).toPrecision(14))]);
  const next = {...s, unit, targets};
  return valid(next) ? next : s;
}

function plan(s) {
  if (!valid(s)) throw Error('无效的生产目标');
  const demand={}, output={}, rows=new Map(), workers={}, extra={}, goals={};
  function add(id, amount) {
    if (!amount) return;
    demand[id]=(demand[id]||0)+amount;
    // 4 grain produces a pig AND a hide. Expand the joint recipe only once.
    if (items[id].house==='swine') return;
    for (const [ingredient,count] of Object.entries(items[id].inputs)) add(ingredient,count*amount);
  }
  for (const [id,quantity] of s.targets) {
    goals[id]=quantity*factor(id,s.unit,s.efficiency);
    add(id,goals[id]);
  }
  const batches=Math.max(demand.pig||0,demand.hide||0);
  add('grain',4*batches);
  Object.assign(output,demand);
  if (batches) {
    for (const id of ['pig','hide']) {
      output[id]=batches;
      const surplus=batches-(demand[id]||0);
      if (surplus>1e-10) extra[id]=surplus;
    }
  }
  for (const [id,amount] of Object.entries(output)) {
    const {house,rate,inputs}=items[id];
    if (!house) continue;
    if (!rows.has(house)) {
      const [name,worker,wood,stone]=buildings[house];
      rows.set(house,{house,name,worker,wood,stone,exact:0,inputs:{},outputs:{}});
    }
    const row=rows.get(house);
    row.outputs[id]=amount;
    if (id==='hide') continue;
    row.exact+=amount/(rate*s.efficiency/100);
    for (const [key,count] of Object.entries(inputs)) {
      row.inputs[key]=(row.inputs[key]||0)+amount*count;
    }
  }
  let total=0, build=0, wood=0, stone=0;
  for (const row of rows.values()) {
    // Pool work done in the same workshop before rounding.
    row.count=Math.max(1,Math.ceil(row.exact-1e-11));
    row.load=row.exact/row.count;
    row.owned=s.owned[row.house]||0;
    row.need=Math.max(row.count-row.owned,0);
    total+=row.count;
    build+=row.need;
    wood+=row.wood*row.need;
    stone+=row.stone*row.need;
    workers[row.worker]=(workers[row.worker]||0)+row.count;
  }
  return {rows:[...rows.values()],demand,output,workers,extra,goals,total,build,wood,stone};
}

if (typeof module!=='undefined') module.exports={items,buildings,plan,convert,fresh,valid};
