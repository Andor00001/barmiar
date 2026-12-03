import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { test } from 'node:test';
const html = process.env.BARMIAR_INLINE_TEST ? Buffer.from(process.env.BARMIAR_INLINE_TEST, 'base64').toString('utf8') : readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const app = html.match(/<script>\s*\(function\(\)\{[\s\S]*?<\/script>/)?.[0].slice(8,-9);
assert.ok(app,'A kosárkód betölthető');
const ctx = createContext({ module:{ exports:{} } });
runInContext(app,ctx);
const {setData,setProducts,parseText,quote,compute,setDel} = ctx.module.exports;
const chainIds = ['lidl','auchan','kifli'];
const regular = 'Coca-Cola colaízű szénsavas üdítőital 1,75 l';
const prices = {
  1: {n:'Tej',u:'l',r:1,k:['tej']},46:{n:'Fehér kenyér',u:'kg',r:.5,k:['kenyer']},5:{n:'Tejföl',u:'kg',r:.33,k:['tejfol']},
  24:{n:'Párizsi',u:'kg',r:.2,k:['parizsi']},94:{n:'Zsemle',u:'db',r:1,k:['zsemle']},9005:{n:'Szénsavas üdítő',u:'l',r:1.5,k:['kola','cola'],x:'2026-12-03'}
};
setData({cats:Object.entries(prices).map(([id,c])=>({id:Number(id),o:{},...c}))});
setProducts({chains:chainIds,p:[
  ['Érvényes csomag',1,.9,[360,0,0],0],
  [regular,9005,1.75,[0,759,799],0],
  ['Coca-Cola Zero colaízű szénsavas üdítőital 1,75 l',9005,1.75,[100,99,98],0],
  ['Coca-Cola Cherry Coke colaízű szénsavas üdítőital 1,75 l',9005,1.75,[90,89,88],0],
  ['Coca-Cola colaízű szénsavas üdítőital 2 l',9005,2,[0,199,198],0],
  ['Coca-Cola colaízű szénsavas üdítőital 2 x 1,75 l',9005,3.5,[0,299,298],0],
]});
test('Az egyliteres kéréshez nem elég egy 0,9 literes csomag',()=>{
  const milk = parseText('1 l tej').items[0];
  const result = quote('lidl',milk,false,false,'bolt');
  assert.equal(result.e.packs,2);
  assert.equal(result.sum,720);
});
test('A Hat tételes mintacetlin Eredeti Coca-Cola és pontosan 1,75 l kell',()=>{
  const sample=parseText('1 l tej, kenyér, tejföl, párizsi, zsemle, Coca-Cola eredeti 1,75 l');
  assert.equal(sample.items.length,6);
  assert.equal(sample.custom.length,0);
  const it = sample.items.find(x=>x.pid===9005);
  assert.ok(it);
  assert.equal(it.w, 'Coca-Cola eredeti 1,75 l');
  assert.equal(quote('auchan',it,false,true,'online').e.n,regular);
  assert.equal(quote('auchan',it,false,true,'online').sum,759);
  assert.equal(quote('kifli',it,false,true,'online').sum,799);
  assert.equal(quote('lidl',it,false,true,'bolt'),null);
});
test('A webáruházi Auchan-kólaár nem kerül a fizikai bolti kosárba',()=>{
  const it=parseText('Coca-Cola Original 1750 ml').items[0];
  assert.ok(it);
  assert.equal(quote('auchan',it,false,true,'bolt'),null);
  assert.equal(compute([it],'bolt',['auchan'],0,false,true).rec,null);
  assert.equal(compute([it],'online',['auchan'],0,false,true).rec.paid,759+1290);
});
test('Pontos márka nélkül a kívánságlista nem ad látszólag pontos árat',()=>{
  assert.equal(quote('lidl',{pid:1,q:1,w:'Nincs Ilyen Márka'},false,true,'bolt'),null);
});
test('Az online részösszeg kizárja a minimumot nem teljesítő Kiflit',()=>{
  setDel({kifli:{min:12000}});
  const it=parseText('Coca-Cola eredeti 1,75 l').items[0];
  const result=compute([it],'online',['kifli'],0,false,true);
  assert.equal(result.rec,null);
  assert.equal(result.out[0].sub,799);
  assert.equal(result.out[0].min,12000);
});

test('A megadott darabszám a pontos Coca-Cola palackot szorozza, nem ajánl multipakkot',()=>{
  for(const s of ['2 db Coca-Cola eredeti 1,75 l','2× Coca-Cola Original 1750 ml','Coca-Cola eredeti 1,75 l 2 db']){
    const parsed=parseText(s);
    assert.equal(parsed.items.length,1,s);
    assert.equal(parsed.custom.length,0,s);
    const it=parsed.items[0];
    assert.equal(it.w,'Coca-Cola eredeti 1,75 l',s);
    assert.equal(quote('kifli',it,false,true,'online').e.n,regular,s);
    assert.equal(quote('kifli',it,false,true,'online').e.packs,2,s);
    assert.equal(quote('kifli',it,false,true,'online').sum,1598,s);
    assert.equal(quote('auchan',it,false,true,'bolt'),null,s);
  }
  assert.equal(quote('kifli',parseText('1 Coca-Cola eredeti 1,75 l').items[0],false,true,'online').sum,799);
});
