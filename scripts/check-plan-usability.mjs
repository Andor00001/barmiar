import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync('index.html','utf8');
assert.match(html, /id="plan" role="region" aria-label="Ár-összehasonlítás eredménye" aria-live="polite" tabindex="-1"/);
const js=html.split('<script>').find(x=>x.startsWith('\n(function(){')).split('</script>')[0];
new vm.Script(js);
const picked=(start,end)=>js.slice(js.indexOf(start),js.indexOf(end,js.indexOf(start)));
const go=picked('function doBuild()','function bump()');
let got={};
const mock={value:'',getClientRects:()=>[1],focus:()=>{got.focus=true;},scrollIntoView:opts=>{got.behavior=opts.behavior;}};
vm.runInNewContext(go+';doBuild();',{$:()=>mock,S:{items:[1],custom:[],way:'tobb',ready:true},loadProducts:()=>{},gate:()=>'ok',location:{hash:''},render:()=>{},setTimeout:f=>f(),window:{matchMedia:()=>({matches:true})}});
assert.deepEqual(got,{focus:true,behavior:'auto'});
function evaluate({missing=[],custom=[],fees=0,stops=0}={}){
 const P={missing,fees,stops,paid:4900,goods:4900-fees,k:1,packs:[{rows:[{}],ch:{k:'bolt',id:'s',s:{n:'Teszt'}}}]};
 const plan={avg:5300,max:5600,best:[null,P],rec:P,out:[]};
 const out={innerHTML:'',classList:{add(){},remove(){}},addEventListener(){}};
 const show=picked('function offerLabel(','function planText(');
 const names={1:{n:'Tej'}};
 const sandbox={S:{items:[1],custom,list:'best',budget:5000},shown:()=>P,advised:()=>P,gate:()=>'ok',PB:plan,PW:null,PLAN:plan,PALT:null,PROD:{},$:()=>out,esc:String,ft:n=>n+' Ft',packsHTML:()=>'<p>TESZT TÉTELEK</p>',hasWish:()=>false,quotaNote:()=>'',C:names,lastPaid:'4900:1'};
 vm.runInNewContext(show+';renderPlan();',sandbox);return out.innerHTML;
}
const paid=evaluate({fees:400,stops:300});
assert(paid.indexOf('Becsült fizetendő')>=0&&paid.indexOf('Becsült fizetendő')<paid.indexOf('Megtakarítás az átlaghoz képest'));
assert.match(paid,/Tartalmazza a becsült kiszállítást/);assert.match(paid,/plusz megállók becsült értéke külön: 300 Ft/);
for(const data of [{missing:[{pid:1}]},{custom:['X']},{missing:[{pid:1}],custom:['X']}]){
 const part=evaluate(data); const n=(data.missing?.length??0)+(data.custom?.length??0);
 assert.match(part,/Beárazott tételek részösszege/);
 assert(part.includes('Nincs teljes végösszeg: '+n+' cetlitételhez nincs ár.'));
 assert.doesNotMatch(part,/Megtakarítás az átlaghoz képest|Ugyanez átlagos árakon|keretedből marad/);
}
assert.match(html,/@media \(max-width:700px\)\{\.np-new\{min-height:44px\}/);
console.log('PASS: focused result and reduced motion; complete and partial plans, fees and stops, 3 missing-data scenarios and 44px main controls.');
