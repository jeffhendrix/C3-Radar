// Run the actual browser map generator without contacting map services.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const page = fs.readFileSync(path.join(__dirname, '../src/services/web_page.h'), 'utf8');
const source = page.split('/*MAPGEN-BEGIN*/')[1].split('/*MAPGEN-END*/')[0];
function sandbox(fetch) {
  const context = {fetch, AbortController,
    setTimeout: (fn, ms) => setTimeout(fn, ms >= 10000 ? 5 : 0), clearTimeout};
  vm.createContext(context); vm.runInContext(source, context);
  return context;
}
function elements(query) {
  if (query.includes('"place"')) return [{type:'node',lat:0,lon:0,tags:{place:'town',name:'TEST'}}];
  if (query.includes('"aeroway"')) return [{type:'node',lat:0,lon:0,tags:{aeroway:'aerodrome',icao:'TEST'}}];
  return [{type:'way',tags:{highway:query.includes('trunk')?'trunk':'motorway'},
    geometry:[{lat:-0.1,lon:-0.1},{lat:0.1,lon:0.1}]}];
}
async function layerTest(mask, expected, excluded) {
  const queries=[];
  const c=sandbox(async (url, opts)=>{
    const q=decodeURIComponent(opts.body.slice(5)); queries.push(q);
    return {ok:true,json:async()=>({elements:elements(q)})};
  });
  const r=await c.buildMap(0,0,262144,()=>{},mask);
  assert.ok(r.blob.length>32);
  assert.equal(queries.length,expected);
  for(const word of excluded) assert.ok(queries.every(q=>!q.includes(word)),word+' must not be requested');
}
async function main(){
  // The selection in the reported screenshot: borders, motorways, towns, airfields.
  await layerTest(4|8|32|64,3,['coastline','water','waterway','trunk']);
  await layerTest(1,2,['waterway','boundary','highway','place','aeroway']);
  await layerTest(2,1,['coastline','natural','boundary','highway','place','aeroway']);
  await layerTest(4,1,['coastline','natural','waterway','highway','place','aeroway']);
  await layerTest(8,1,['coastline','natural','waterway','boundary','trunk','place','aeroway']);
  await layerTest(16,1,['coastline','natural','waterway','boundary','motorway','place','aeroway']);
  await layerTest(32,1,['coastline','natural','waterway','boundary','highway','aeroway']);
  await layerTest(64,1,['coastline','natural','waterway','boundary','highway','place']);
  let calls=0;
  const none=sandbox(async()=>{calls++;throw Error('must not fetch')});
  await assert.rejects(none.buildMap(0,0,262144,()=>{},0),/enable.*layer/i);
  assert.equal(calls,0);
  console.log('Map layer selection: passed');

  calls=0;
  const hang=sandbox((url,{signal})=>{calls++;return new Promise((resolve,reject)=>{
    signal.addEventListener('abort',()=>reject(Object.assign(Error('aborted'),{name:'AbortError'})));
  })});
  await assert.rejects(hang.osmQuery('node;out;'),/timed out/i);
  assert.equal(calls,3,'each fallback server should be attempted once');

  calls=0;
  const bodyHang=sandbox(async(url,{signal})=>{
    calls++;
    return {ok:true,json:calls===1?()=>new Promise((resolve,reject)=>{
      signal.addEventListener('abort',()=>reject(Error('aborted body')));
    }):async()=>({elements:[{id:123}]})};
  });
  const found=await bodyHang.osmQuery('node;out;');
  assert.equal(found[0].id,123);assert.equal(calls,2);

  calls=0;
  const partial=sandbox(async()=>{
    calls++;
    return {ok:true,json:async()=>calls===1?
      {remark:'runtime error: query timed out',elements:[{id:1}]}:
      {elements:[{id:2},{id:3}]}};
  });
  const complete=await partial.osmQuery('node;out;');
  assert.equal(calls,2,'partial results must trigger server fallback');
  assert.equal(complete[0].id,2);

  calls=0;
  const bad=sandbox(async()=>{calls++;return {ok:false,status:400}});
  await assert.rejects(bad.osmQuery('bad;'),/400/);assert.equal(calls,1);
  console.log('Map request/body timeouts, fallback and invalid queries: passed');
}
main().catch(e=>{console.error(e);process.exitCode=1});
