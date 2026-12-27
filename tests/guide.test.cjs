const {test}=require('node:test');
const assert=require('node:assert/strict');
const {valid,plan}=require('../kam/planner.js');
const {examples,examplePlan,estimateSerfs}=require('../kam/guide-plans.js');

function output(topic,i) {
  const state=examplePlan(topic,i);
  assert.ok(valid(state));
  const r=plan(state);
  const counts=Object.fromEntries(r.rows.map(row=>[row.house,row.count]));
  return {...r,counts};
}
test('opening tiers include the school and inn, and count the store only in the final town',()=>{
  assert.deepEqual(examples.start.map((_,i)=>output('start',i).total+(i===3?3:2)),[9,12,15,19]);
  const opening=output('start',0);
  assert.equal(opening.wood+12,37);
  assert.equal(opening.stone+10,28);
  assert.deepEqual(output('start',3).counts,{
    farm:3,mill:1,bakery:1,butcher:1,swine:1,quarry:2,cutter:3,sawmill:1,
    goldmine:1,coalmine:1,mint:1
  });
  assert.equal(estimateSerfs(19,12),25);
  assert.equal(estimateSerfs(19,12)+12+output('start',3).total,53);
});
test('timber and grain recommendations reproduce their advertised building counts',()=>{
  assert.deepEqual(examples.timber.map((_,i)=>output('timber',i).counts),[
    {cutter:2,sawmill:1},{cutter:3,sawmill:1},{cutter:5,sawmill:2}
  ]);
  assert.deepEqual(examples.grain.map((_,i)=>output('grain',i).counts),[
    {farm:3,mill:1,bakery:1,swine:1,tannery:1,butcher:1},
    {farm:6,mill:1,bakery:1,swine:3,tannery:1,butcher:1},
    {farm:7,mill:2,bakery:1,swine:4,tannery:1,butcher:1}
  ]);
});
test('food plans cover the classic civilian demand estimate including a 20% buffer',()=>{
  [30,60,90,120].forEach((pop,i)=>{
    const {output:goods,counts,total}=output('food',i);
    assert.ok(goods.bread*.4+(goods.sausage||0)*.6>=pop/40*1.2);
    assert.equal(counts.farm,[1,3,5,6][i]);
    assert.equal(total+Math.ceil(pop/80),[4,8,12,15][i]);
  });
});
