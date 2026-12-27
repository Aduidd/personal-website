'use strict';

// Targets are net output. The calculator derives every production building
// from the same recipes used for custom plans.
const examples = {
  start: [
    ['9 座起步', {timber:2.93,stone:3.45,bread:2.3}, '初始仓库另计。含学校和餐厅共需 37 块木板、28 块石块。'],
    ['12 座产金', {timber:2.93,stone:3.45,bread:2.3,gold:2.58}, '在起步配置上各加 1 座采金场、采煤场和炼金室，供学校持续训练。'],
    ['15 座扩张', {timber:3.25,stone:6.9,bread:2.7,gold:2.58,grain:0.95}, '再添 1 座采石场、1 座伐木场和 1 座农场，每分钟留出 0.95 份小麦。'],
    ['19 座城镇', {timber:3.25,stone:6.9,gold:2.58,bread:2.7,sausage:1.4}, '这档计入初始仓库。再加 1 座农场、1 座养猪场和 1 座香肠铺。配 25 名农奴和 12 名劳工，共 53 名平民。']
  ],
  timber: [
    ['开局 2∶1', {timber:2.93}, '两座伐木场每分钟约供 1.47 根原木，锯木屋负荷约 90%。'],
    ['满产 3∶1', {timber:3.25}, '锯木屋每分钟需 1.625 根原木。每座伐木场平均供应 0.733 根，理论上要 2.22 座，向上取整为 3 座。'],
    ['扩建 5∶2', {timber:6.5}, '两座锯木屋共用 5 座伐木场。继续扩建时，3 座锯木屋配 7 座伐木场，4 座配 9 座。']
  ],
  grain: [
    ['3 座起步', {bread:2.7,sausage:1.4,leather:14/15}, '一座养猪场的产量能让制革坊和香肠铺各开工约三分之一。'],
    ['6 座均衡', {bread:2.7,sausage:4.1625,leather:2.7}, '优先给磨坊 1.35 份小麦，余下 5.55 份喂猪。面包房约 96% 负荷，制革坊 100%，香肠铺约 98%。'],
    ['7 座满产', {bread:2.8,sausage:4.25,leather:2.7}, '三种成品同时满产时，磨坊和养猪场都要多建一座。实战中先看成品库存是否够用。']
  ],
  food: [
    ['30 人', {bread:2.3}, '餐厅 1 座。开局靠库存和面包过渡，有鱼可补 1 座渔屋。'],
    ['60 人', {bread:2.7,sausage:1.4}, '餐厅 1 座。养猪场还会产出猪皮，暂时不做皮甲就先送入仓库。'],
    ['90 人', {bread:2.7,sausage:2.7}, '餐厅 2 座。面包和香肠接近一比一，第二座餐厅放到远端工区。'],
    ['120 人', {bread:5.4,sausage:2.8}, '餐厅 2 座。两条面包线共用小麦，观察餐厅库存，养马时另留饲料。']
  ]
};

function examplePlan(topic,index) {
  const [,targets]=examples[topic][index];
  return {unit:'min',efficiency:100,targets:Object.entries(targets),owned:{}};
}
function estimateSerfs(houses,builders) {
  return Math.round(houses+builders/2);
}
if(typeof module!=='undefined') module.exports={examples,examplePlan,estimateSerfs};
