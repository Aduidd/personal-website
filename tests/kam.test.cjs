// Run with node --test tests/kam.test.cjs (no install required).
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {items,buildings,plan,fresh,convert,valid}=require('../kam/planner.js');
const run=(targets,opts={})=>plan({...fresh(),targets,...opts});
const row=(res,id)=>res.rows.find(r=>r.house===id);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9, a+' != '+b);

test('all goods, equipment and buildings have consistent rates and inputs',()=>{
  assert.equal(Object.keys(items).length,37);
  assert.equal(Object.keys(buildings).length,21);
  const all=Object.keys(items).map(id=>[id,1]);
  const combined=run(all);
  assert.equal(combined.rows.length,21);
  for (const res of [combined,...all.map(item=>run([item]))]) {
    assert.equal(res.total,Object.values(res.workers).reduce((a,b)=>a+b,0));
    for (const r of res.rows) {
      assert.ok(r.load>0&&r.load<=1+1e-10);
      assert.equal(r.count,Math.ceil(r.exact-1e-10));
      assert.ok(Object.hasOwn(buildings,r.house));
    }
    for(const [id,item] of Object.entries(items)) {
      if (!item.house) continue;
      const input=res.rows.reduce((sum,r)=>sum+(r.inputs[id]||0),0);
      const kits=Object.entries(res.goals).reduce((sum,[k,n])=>sum+(!items[k].house&&items[k].inputs[id]?n:0),0);
      near(res.output[id]||0,(res.goals[id]||0)+input+kits+(res.extra[id]||0));
    }
  }
});

test('4 bread consumes 2 flour and 2 grain, no rounding of intermediates',()=>{
  const r=run([['bread',4]]);
  assert.deepEqual(r.demand,{bread:4,flour:2,grain:2});
  assert.deepEqual([r.total,r.wood,r.stone],[6,24,18]);
  const plus=run([['bread',4],['flour',2],['grain',1]]);
  assert.deepEqual(plus.demand,{bread:4,flour:4,grain:5});
});
test('swine farm co-products share grain, accounting for surplus both ways',()=>{
  for(const [sausage,armor,grain,extra] of [[3,2,4,{}],[3,4,8,{pig:1}],[6,2,8,{hide:1}],[0,2,4,{pig:1}]]) {
    const r=run([['sausage',sausage],['leatherArmor',armor]]);
    near(r.demand.grain,grain);
    assert.deepEqual(r.extra,extra);
    assert.equal(row(r,'swine').count,Math.ceil(grain/4/(84/180)));
    assert.equal(row(r,'swine').inputs.grain,grain);
  }
});
test('shared workshops pool time and round once',()=>{
  const r=run([['bow',.5],['axe',.5],['lance',.5],['woodenShield',.5],['leatherArmor',1]]);
  assert.equal(row(r,'woodshop').count,1);
  assert.equal(row(r,'armory').count,1);
  assert.equal(r.demand.timber,3.5);
  assert.equal(r.demand.log,1.75);
});
test('knight equipment includes coal for both smelting and forging',()=>{
  const r=run([['knight',1]]);
  assert.equal(r.demand.coal,6);
  assert.equal(r.demand.ironOre,3);
  assert.equal(r.demand.grain,4);
  assert.deepEqual([r.total,r.wood,r.stone],[19,72,53]);
  assert.equal(run([['gold',2]]).demand.coal,1);
});
test('time and building conversions preserve capacity at rate boundaries',()=>{
  for(const [id,item] of Object.entries(items)) {
    if(!item.house) continue;
    for (const efficiency of [10,37,80,100]) {
      const initial={...fresh(),unit:'building',efficiency,targets:[[id,2]]};
      for(const s of [initial,convert(initial,'min'),convert(initial,'hour'),convert(convert(initial,'hour'),'building')]) {
        const r=plan(s);
        assert.equal(row(r,item.house).count,2);
        near(r.output[id],2*item.rate*efficiency/100);
      }
    }
  }
  assert.equal(run([['bread',2.8]],{efficiency:50}).total,8);
});
test('owned buildings only reduce additional building costs',()=>{
  const r=run([['bread',4]],{owned:{mill:8,farm:1,swine:3}});
  assert.deepEqual([r.total,r.build,r.wood,r.stone],[6,3,12,9]);
  assert.equal(r.workers['面包师'],4);
});
test('invalid shares are rejected, empty plans supported',()=>{
  assert.equal(run([]).total,0);
  for(const targets of [[['axe',-1]],[['bread',Infinity]],[['__proto__',1]],[['mill',2]],[['fish',1],['fish',2]]]) {
    assert.equal(valid({...fresh(),targets}),false);
  }
  assert.equal(valid({...fresh(),owned:{mill:'1'}}),false);
  assert.equal(valid({...fresh(2),unit:'building'}),false);
});
