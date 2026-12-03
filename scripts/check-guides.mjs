import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const paths=["utmutatok/","utmutatok/boltban-vagy-hazhoz/","utmutatok/megeri-masodik-bolt/","utmutatok/egysegartol-a-penztarig/","utmutatok/arforrasok-es-frissesseg/"];
const studies=["utmutatok/ot-teteles-reggeli-kosar-2026-12-03/","utmutatok/tej-tejfol-artrend-2026-november/"];
const root='https://barmiar.hu/';
const text=(name)=>readFile(name,'utf8');
const [home,map,up]=await Promise.all(['index.html','sitemap.xml','scripts/update.mjs'].map(text));
assert(home.includes('href="utmutatok/"')); assert(home.includes('id="v-terv"'));
assert(home.indexOf('id="list-title"') < home.indexOf('Bevásárlási útmutatók'));
for(const [i,path] of [...paths,...studies].entries()){
 const html=await text(path+'index.html');
 assert.equal((html.match(/<h1(?:\s|>)/g)||[]).length,1);
 assert(html.includes('rel="canonical" href="'+root+path+'"'));
 assert(!html.includes('noindex') && html.includes('href="/#terv"'));
 assert.equal(map.split('<loc>'+root+path+'</loc>').length,2);
 assert(up.includes(JSON.stringify(path)));
 const types=[...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)].map(x=>JSON.parse(x[1])['@type']);
 assert.deepEqual(types,studies.includes(path)?['Article']:i?['BreadcrumbList','Article']:['BreadcrumbList']);
 if(studies.includes(path)){assert(html.includes('href="adatok.csv"'));assert((await text(path+'adatok.csv')).length>300);} else if(i)assert(html.includes('Kapcsolódó útmutatók'));
}
const hub=await text(paths[0]+'index.html');
for(const path of [...paths.slice(1),...studies])assert(hub.includes('href="/'+path+'"'));
assert(up.includes('...editorialUrls.map') && up.includes('utmutatok/): bolti'));
assert(up.includes('rows.filter(r => r.e.u === best.e.u)') && !up.includes('JSON.stringify(ld2)'));
console.log('PASS: 7 routes, one H1, canonicals, internal links, static + regenerated sitemap, structured data and unchanged home entry placement.');
