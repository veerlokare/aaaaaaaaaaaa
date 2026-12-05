// Run with an already-installed Node 24+: node qa/regression.cjs
// QA only; no dependencies, package manager or application build step.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {stripTypeScriptTypes} = require('node:module');
let checks = 0;
function check(name, fn) { fn(); checks++; console.log('PASS', name); }
const storage = new Map();
const context = vm.createContext({console, Blob, AbortController, setTimeout, clearTimeout});
context.window = context;
context.localStorage = {getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
for (const file of ['config','state','engine']) vm.runInContext(fs.readFileSync(`js/${file}.js`,'utf8'),context);
const s = context.AppState, e = context.AppEngine;
(async()=>{
check('seed metrics and chart totals',()=>{ const m=e.getMetrics(); assert.equal(m.totalRecords,6);assert.equal(m.avgScore,92.1);assert.equal(m.avgLatencyMs,36);assert.equal(m.totalThroughput,1760);assert.equal(e.getChartData().statusDistribution.values.reduce((a,b)=>a+b,0),6); });
check('snapshot isolation and unsubscribe',()=>{let n=0;const off=s.subscribe(()=>n++);const snap=s.getState();snap.records=[];assert.equal(s.getState().records.length,6);s.setState({theme:'light'});off();s.setState({theme:'dark'});assert.equal(n,1);});
check('invalid CRUD rejected',()=>{assert.equal(e.create({title:'x'}).ok,false);assert.equal(e.create({title:'Valid',score:101}).ok,false);assert.equal(e.update('missing',{}).ok,false);assert.equal(e.remove('missing').ok,false);});
check('duplicate IDs do not overwrite existing data',()=>{assert.equal(e.create({id:'rec-101',title:'Replacement'}).ok,false);assert.equal(e.getById('rec-101').title,'Sample Item Alpha');});
check('CRUD persists through reload',()=>{assert.ok(e.create({id:'qa-test',title:'QA Record',score:80,latencyMs:8,tags:'one,two'}).ok);assert.ok(e.update('qa-test',{title:'QA Updated',status:'Done'}).ok);s.loadState();assert.equal(e.getById('qa-test').title,'QA Updated');assert.ok(e.remove('qa-test').ok);s.loadState();assert.equal(e.getById('qa-test'),null);});
check('search, filter and numeric sorting',()=>{assert.equal(e.search('demo').length,2);assert.equal(e.filter({status:'Completed'}).length,2);assert.equal(e.sort(s.getState().records,'score','desc')[0].id,'rec-103');});
check('JSON/CSV exports reflect state',()=>{assert.equal(JSON.parse(e.exportReport('json').content).records.length,6);assert.equal(e.exportReport('csv').content.split('\n').length,7);assert.ok(e.exportReport('json').blob instanceof Blob);});
check('CSV neutralizes formula cells',()=>{e.create({id:'csv-test',title:'=1+1'});assert.ok(e.exportReport('csv').content.includes('"\'=1+1"'));e.remove('csv-test');});
check('sandbox and analyzer validate input and persist deterministic results',()=>{assert.equal(e.runSandbox('').ok,false);assert.equal(e.runAnalyzer('').ok,false);const a=e.runAnalyzer('qa target','deep');assert.equal(a.data.score,e.runAnalyzer('qa target','deep').data.score);assert.equal(e.runSandbox('qa prompt','deep').output.mode,'deep');s.loadState();assert.equal(s.getState().sandbox.input,'qa prompt');});
const a=await e.askAI('status breakdown');const b=await e.askAI('status breakdown');
check('local AI is deterministic and saves chat',()=>{assert.equal(a.reply,b.reply);assert.equal(a.source,'local');assert.equal(s.getState().chatHistory.at(-1).text,b.reply);});
s.setState({settings:{...s.getState().settings,aiProvider:'groq',supabaseUrl:'https://example.supabase.co',supabaseAnonKey:'public-test-key'}});
for(const provider of ['groq','gemini']) {
context.fetch=async(url,req)=>{assert.equal(url,'https://example.supabase.co/functions/v1/ai-proxy');assert.equal(JSON.parse(req.body).provider,provider);return {ok:true,json:async()=>({reply:'mock reply',source:provider})};};
const r=await e.askAI('summary',provider);check(`${provider} client protocol (mock)`,()=>{assert.equal(r.source,provider);assert.equal(r.fallbackUsed,false);});
}
for(const [label,fetcher] of [['network',async()=>{throw Error('offline');}],['HTTP 429',async()=>({ok:false})],['invalid JSON',async()=>({ok:true,json:async()=>{throw Error('bad JSON');}})],['empty reply',async()=>({ok:true,json:async()=>({reply:''})})]]){context.fetch=fetcher;const r=await e.askAI('summary');check(`AI fallback on ${label}`,()=>assert.equal(r.source,'local'));}
context.APP_CONFIG.ai.timeout=15;
context.fetch=async(url,{signal})=>({ok:true,json:()=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('aborted'))))});
const timed=await e.askAI('summary');check('timeout covers response body parsing',()=>assert.equal(timed.source,'local'));
check('empty state, null selection and empty history persist',()=>{s.setState({records:[],selectedRecordId:null,chatHistory:[]});s.loadState();assert.equal(s.getState().selectedRecordId,null);assert.equal(s.getState().chatHistory.length,0);assert.equal(e.getMetrics().totalRecords,0);assert.equal(e.getChartData().recordScores.scores.length,0);});
check('public state alias updates on direct save and load',()=>{s.saveState({...s.getState(),theme:'light'});assert.equal(context.APP_STATE.theme,'light');s.loadState();assert.equal(context.APP_STATE.theme,'light');});
check('corrupt storage recovers seed',()=>{storage.set(context.APP_CONFIG.storageKey,'{invalid');assert.equal(s.loadState().records.length,6);});
check('denied storage keeps memory CRUD working',()=>{context.localStorage.setItem=()=>{throw Error('denied');};assert.ok(e.create({title:'Memory only'}).ok);assert.equal(e.getMetrics().totalRecords,7);});
let handler;let upstream='success';let captured;let budget='allow';let upstreamCalls=0;
const edgeEnv={GROQ_API_KEY:'mock',GROQ_MODEL:'test-model',GEMINI_API_KEY:'mock',GEMINI_MODEL:'test-model',AI_ENABLED:'true',AI_PUBLIC_KEY:'public-test-key',SUPABASE_URL:'https://test.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'server-test-key'};
const edge=vm.createContext({Request,Response,TextDecoder,AbortController,setTimeout,clearTimeout,console,Deno:{env:{get:k=>edgeEnv[k]},serve:fn=>handler=fn},fetch:async(url,req)=>{if(url.includes('/rpc/')){if(budget==='fail')throw Error('unavailable');return Response.json(budget==='allow');}upstreamCalls++;captured={url,req};if(upstream==='fail')return new Response('{}',{status:503});return Response.json(url.includes('groq')?{choices:[{message:{content:'groq reply'}}]}:{candidates:[{content:{parts:[{text:'gemini reply'}]}}]});}});
vm.runInContext(stripTypeScriptTypes(fs.readFileSync('supabase/functions/ai-proxy/index.ts','utf8')),edge);
let ip=0;const request=(body,method='POST',key=String(++ip))=>handler(new Request('https://test.local',{method,headers:{'x-forwarded-for':key,apikey:'public-test-key'},...(method==='POST'?{body:JSON.stringify(body)}:{})}));
for(const body of [null,[],{}, {prompt:'x',provider:'unknown'},{prompt:'x'.repeat(1501)}]){const r=await request(body);check('proxy rejects malformed payload '+JSON.stringify(body).slice(0,30),()=>assert.equal(r.status,400));}
check('proxy CORS preflight',()=>{});assert.equal((await request(null,'OPTIONS')).headers.get('access-control-allow-origin'),'*');
assert.equal((await request(null,'GET')).status,405);
for(const provider of ['groq','gemini']){const r=await request({prompt:'hello',provider,context:{totalRecords:6}});const data=await r.json();check(`${provider} edge request and response (mock)`,()=>{assert.equal(data.source,provider);assert.equal(r.status,200);assert.ok(captured.req.headers[provider==='groq'?'Authorization':'x-goog-api-key']);});}
upstream='fail';check('upstream failure is 502',()=>{});assert.equal((await request({prompt:'hello'})).status,502);
for(let i=0;i<20;i++)await request({prompt:'hello'},'POST','rate-test');assert.equal((await request({prompt:'hello'},'POST','rate-test')).status,429);check('proxy rate cap',()=>{});
const html=fs.readFileSync('index.html','utf8'), ui=fs.readFileSync('js/ui.js','utf8');
check('every static data-action has a delegated handler',()=>{for(const [,action] of html.matchAll(/data-action="([^"]+)"/g))assert.ok(ui.includes(`case '${action}':`),action);});
check('all local src/href resources exist and remain relative',()=>{for(const [,url] of html.matchAll(/(?:src|href)="([^"]+)"/g)){assert.ok(!url.startsWith('/'),url);if(url.startsWith('./'))assert.ok(fs.existsSync(url),url);}});
check('frontend scripts parse',()=>{for(const name of ['config','state','engine','ui'])new vm.Script(fs.readFileSync(`js/${name}.js`,'utf8'));});
// Exercise the real delegated callbacks against minimal DOM doubles. Layout still requires a browser.
const events={};const nodes={demoInput:{value:'Unsaved sandbox draft'},analyzerInput:{value:'Unsaved analyzer draft'},'ai-mascot-widget':{style:{},getBoundingClientRect:()=>({width:280,height:92})}};
context.document={readyState:'loading',getElementById:id=>nodes[id]||null,querySelectorAll:()=>[],addEventListener:(type,fn)=>events[type]=fn};
context.addEventListener=()=>{};context.requestAnimationFrame=()=>{};
vm.runInContext(ui.replace('global.AppUI = {','global.__qaBind = bindEvents; global.__qaPosition = updateMascotPosition; global.AppUI = {'),context);
context.__qaBind();
check('sandbox click keeps unsaved input',()=>{events.click({target:{closest:selector=>selector==='[data-sandbox-mode]'?{getAttribute:()=> 'deep'}:null}});assert.equal(s.getState().sandbox.input,'Unsaved sandbox draft');assert.equal(s.getState().sandbox.mode,'deep');});
check('analyzer click keeps unsaved input',()=>{events.click({target:{closest:selector=>selector==='[data-analyzer-preset]'?{getAttribute:()=> 'deep'}:null}});assert.equal(s.getState().analyzer.query,'Unsaved analyzer draft');assert.equal(s.getState().analyzer.preset,'deep');});
check('mascot mobile docking uses viewport-safe transform',()=>{context.innerWidth=390;context.innerHeight=844;context.__qaPosition();assert.equal(nodes['ai-mascot-widget'].style.transform,'translate3d(92px, 734px, 0)');});
const mp4=fs.readFileSync('assets/videos/hero.mp4');
check('hero video exists and correct HTML5 video element',()=>{assert.ok(mp4.length>1000000);assert.ok(html.includes('./assets/videos/hero.mp4'));assert.ok(html.includes('<video id="heroBackdropImg"'));assert.ok(html.includes('autoplay muted loop playsinline'));});
check('root script order and no Windows runtime paths',()=>{let last=-1;for(const name of ['config','state','engine','ui']){const pos=html.indexOf(`<script defer src="./js/${name}.js">`);assert.ok(pos>last);last=pos;}for(const file of ['index.html','styles.css','js/config.js','js/state.js','js/engine.js','js/ui.js'])assert.ok(!/[A-Z]:[\\/]/.test(fs.readFileSync(file,'utf8')),file);});
s.setState({settings:{...s.getState().settings,supabaseUrl:'https://example.supabase.co',supabaseAnonKey:'sb_publishable_test'}});
context.fetch=async(url,req)=>{assert.equal(req.headers.apikey,'sb_publishable_test');assert.equal(req.headers.Authorization,undefined);return {ok:true,json:async()=>({reply:'mock',source:'groq'})};};
const pub=await e.askAI('summary','groq');check('publishable key uses apikey without JWT Bearer',()=>assert.equal(pub.source,'groq'));
for(const label of ['HTTP 500','missing provider credentials']){context.fetch=async()=>({ok:false,status:label==='HTTP 500'?500:502});const r=await e.askAI('summary','groq');check('local fallback on '+label,()=>assert.equal(r.source,'local'));}
context.fetch=(url,{signal})=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('request timeout'))));
const timeout=await e.askAI('summary','groq');check('request connection timeout falls back',()=>assert.equal(timeout.source,'local'));
s.setState({settings:{...s.getState().settings,supabaseUrl:'',supabaseAnonKey:''}});
for(const prompt of ['Dashboard summary','Record counts','Status distributions','Current metrics','Highest and lowest values','Recent activity','Available actions','Application navigation','Suggested next steps']){const one=await e.askAI(prompt,'groq'),two=await e.askAI(prompt,'groq');check('unconfigured deterministic response: '+prompt,()=>{assert.equal(one.source,'local');assert.equal(one.reply,two.reply);assert.ok(one.reply.length>30);});}
check('reset demo and chat clearing',()=>{s.resetDemoData();assert.equal(s.getState().records.length,6);e.clearChatHistory();assert.equal(s.getState().chatHistory.length,1);});
const invalid=await handler(new Request('https://test.local',{method:'POST',body:'{broken'}));check('proxy rejects invalid JSON',()=>assert.equal(invalid.status,400));
const huge=await request({prompt:'hello',context:'x'.repeat(17000)});check('proxy caps body bytes',()=>assert.equal(huge.status,400));
const before=upstreamCalls;edgeEnv.AI_ENABLED='false';let gate=await request({prompt:'hello'});check('cloud disabled by default gate',()=>assert.equal(gate.status,503));edgeEnv.AI_ENABLED='true';
budget='deny';gate=await request({prompt:'hello'});check('persistent budget denial blocks provider',()=>assert.equal(gate.status,429));budget='fail';gate=await request({prompt:'hello'});check('persistent budget failure blocks provider',()=>{assert.equal(gate.status,503);assert.equal(upstreamCalls,before);});budget='allow';
const savedKey=edgeEnv.GROQ_API_KEY;delete edgeEnv.GROQ_API_KEY;gate=await request({prompt:'hello'});check('missing server provider key safely returns 502',()=>{assert.equal(gate.status,502);assert.equal(upstreamCalls,before);});edgeEnv.GROQ_API_KEY=savedKey;
const unauthorized=await handler(new Request('https://test.local',{method:'POST',body:JSON.stringify({prompt:'hello'})}));check('proxy rejects missing project key',()=>assert.equal(unauthorized.status,401));
const server=require('./preview.cjs').createServer();
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
try {
  const base='http://127.0.0.1:'+server.address().port;
  for(const prefix of ['/','/project/']){
    for(const asset of ['','styles.css','js/config.js','js/state.js','js/engine.js','js/ui.js','assets/images/hero-landscape.gif','assets/images/modular-card.png']){
      const response=await fetch(base+prefix+asset);assert.equal(response.status,200,prefix+asset);await response.arrayBuffer();
    }
    check('HTTP resources served under '+prefix,()=>{});
  }
  assert.equal((await fetch(base+'/.qa-checkpoint/config')).status,404);
} finally {await new Promise(resolve=>server.close(resolve));}
console.log(`\n${checks} checks passed. Browser layout and live provider verification are separate gates.`);
})().catch(err=>{console.error(err);process.exitCode=1;});
