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
for (const file of ['config','state','match','engine']) vm.runInContext(fs.readFileSync(`js/${file}.js`,'utf8'),context);
const s = context.AppState, e = context.AppEngine, M = context.LFMatch;
const pad = n => String(n).padStart(2, '0');
const day = n => { const x = new Date(Date.now() - n * 86400000); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; };
const as = who => assert.ok(e.switchStudent('anon-' + who).ok);
const lostInput = {type:'lost',title:'Blue steel water bottle',category:'Water Bottle',colour:'Blue',where:'Near the swings',zone:'Playground',when:day(2),summary:'Green frog sticker on the lid',tags:'steel, stickers'};
const foundInput = {type:'found',title:'Blue bottle',category:'Water Bottle',colour:'Blue',where:'Basketball court',zone:'Playground',when:day(0),summary:'Found it near the court, still here'};
let lostId, foundId, claimId, threadId;
(async()=>{
// ---------- items ----------
check('seed has five listings and no returned items',()=>{assert.equal(e.list().length,5);assert.equal(s.getState().schemaVersion,2);assert.equal(e.getMetrics().returned,0);});
check('required fields and future dates are rejected',()=>{as('aarav');assert.equal(e.create({type:'lost'}).ok,false);assert.equal(e.create({...lostInput,when:day(-3)}).ok,false);assert.equal(e.create({...lostInput,title:'x'}).ok,false);assert.equal(e.create({...lostInput,category:'Nope'}).ok,false);});
check('posting a lost item works and masks long digit runs',()=>{const r=e.create({...lostInput,summary:'Roll number 123456789 written inside'});assert.ok(r.ok);assert.ok(r.data.summary.includes('***'));assert.ok(!r.data.summary.includes('123456789'));assert.ok(e.remove(r.data.id).ok);});
check('contact details in a post are refused',()=>{assert.equal(e.create({...lostInput,summary:'WhatsApp me please'}).ok,false);assert.equal(e.create({...lostInput,summary:'mail me at a@b.com ok'}).ok,false);});
check('only the poster can edit or delete',()=>{const r=e.create(lostInput);assert.ok(r.ok);lostId=r.data.id;as('meera');assert.equal(e.update(lostId,{title:'Hacked title'}).ok,false);assert.equal(e.remove(lostId).ok,false);as('aarav');assert.ok(e.update(lostId,{title:'Blue steel water bottle'}).ok);});
check('post rate limit is 5 per hour',()=>{as('tara');let n=0;for(let i=0;i<6;i++){if(e.create({...lostInput,title:'Spare item '+i,category:'Stationery',colour:'Red',zone:'Library',where:'Library shelf'}).ok)n++;}assert.equal(n,5);});
check('filters: lost/found, category, search combine',()=>{assert.ok(e.list({type:'found'}).every(r=>r.type==='found'));assert.ok(e.list({category:'Keys'}).every(r=>r.category==='Keys'));assert.equal(e.list({type:'found',category:'Calculator'}).length,1);assert.equal(e.list({search:'hoodie'}).length,1);assert.equal(e.list({search:'HOODIE',type:'lost'}).length,0);});
check('photo must be a compressed jpeg data URL',()=>{as('ishaan');assert.equal(e.create({...lostInput,title:'Photo test',photo:'javascript:alert(1)'}).ok,false);assert.equal(e.create({...lostInput,title:'Photo test',photo:'data:image/jpeg;base64,'+'A'.repeat(200000)}).ok,false);});
// ---------- matching ----------
check('match scores: demo pair 98, non-match 25, colour conflict 55',()=>{const A={...lostInput,tags:['steel','stickers'],when:'2026-12-03'};const B={...foundInput,tags:[],when:'2026-12-05'};assert.equal(M.score(A,B).score,98);assert.equal(M.score(A,{...B,category:'Stationery',title:'Blue geometry box',where:'Library',zone:'Library',when:'2026-12-04'}).score,25);assert.equal(M.score(A,{...B,colour:'Red',when:'2026-12-03'}).score,55);assert.equal(M.score(A,{...A}).score,0);});
check('matching posts notify the other student and show reasons',()=>{as('meera');const r=e.create(foundInput);assert.ok(r.ok);foundId=r.data.id;assert.equal(r.matches.length,1);assert.ok(r.matches[0].pct>=60&&r.matches[0].pct<=99);assert.ok(r.matches[0].reasons.length>=3);as('aarav');assert.equal(e.unreadCount(),1);assert.equal(e.findMatches(lostId).length,1);});
check('offline categoriser suggests category, colour and zone',()=>{const sg=e.suggest('blue steel flask near the swings');assert.equal(sg.category,'Water Bottle');assert.equal(sg.colour,'Blue');assert.equal(sg.zone,'Playground');});
// ---------- contact guard ----------
check('guard blocks phones, emails, links, handles, app names',()=>{for(const t of ['call 9876543210','98 76 54 32 10','mail a@b.com','a at gmail dot com','www.x.com','@someone','whatsapp me','nine eight seven six five four'])assert.equal(M.guard(t).ok,false,t);for(const t of ['Can we meet at the school office?','Class 9, row 3 at 11:30 on 2026-12-05'])assert.equal(M.guard(t).ok,true,t);});
// ---------- claim flow ----------
check('claim: finder asks, owner answers, finder approves, chat opens',()=>{as('aarav');assert.equal(e.startClaim(lostId).ok,false);const c=e.startClaim(foundId);assert.ok(c.ok);claimId=c.data.id;assert.equal(c.data.finderToken,'anon-meera');assert.equal(c.data.ownerToken,'anon-aarav');assert.equal(e.startClaim(foundId).ok,false);assert.equal(e.askQuestion(claimId,'What sticker is on the lid?').ok,false);as('meera');assert.equal(e.askQuestion(claimId,'ok').ok,false);assert.ok(e.askQuestion(claimId,'What sticker is on the lid?').ok);assert.equal(e.decideClaim(claimId,'approve').ok,false);as('aarav');assert.equal(e.answerQuestion(claimId,'call 9876543210').ok,false);assert.ok(e.answerQuestion(claimId,'A green frog').ok);assert.equal(e.decideClaim(claimId,'approve').ok,false);as('meera');const d=e.decideClaim(claimId,'approve');assert.ok(d.ok);threadId=d.thread.id;assert.equal(e.getById(foundId).status,'in_conversation');});
check('claim answers and chat are private to the two parties',()=>{as('kabir');assert.equal(e.claimsForItem(foundId).length,0);assert.equal(e.listMessages(threadId).length,0);assert.equal(e.sendMessage(threadId,'hello').ok,false);assert.equal(e.getThread(threadId),null);});
check('no chat without an approved claim; rejected claims can retry once',()=>{as('kabir');const c=e.startClaim(foundId);assert.ok(c.ok);assert.equal(e.getThreadForClaim(c.data.id),null);as('meera');assert.ok(e.askQuestion(c.data.id,'What is on the key ring?').ok);as('kabir');assert.ok(e.answerQuestion(c.data.id,'not sure').ok);as('meera');assert.ok(e.decideClaim(c.data.id,'reject','I am not sure').ok);as('kabir');assert.equal(e.getThreadForClaim(c.data.id),null);});
check('chat guard, rate limit and message persistence',()=>{as('aarav');assert.equal(e.sendMessage(threadId,'my phone is 9876543210').ok,false);assert.equal(e.sendMessage(threadId,'x'.repeat(501)).ok,false);assert.ok(e.sendMessage(threadId,'Can we meet at the school office?').ok);assert.equal(e.sendMessage(threadId,'again').ok,false);s.loadState();assert.equal(e.listMessages(threadId).length,1);});
// ---------- return ----------
check('mark returned: leaves board, closes chat, awards points, badge',()=>{as('kabir');assert.equal(e.markReturned(foundId).ok,false);as('meera');const before=e.getPoints('anon-meera');const r=e.markReturned(foundId);assert.ok(r.ok);assert.equal(e.getById(foundId).status,'returned');assert.ok(!e.list().some(i=>i.id===foundId));assert.equal(r.points,25);assert.equal(e.getPoints('anon-meera'),before+25);assert.ok(e.getBadges('anon-meera').some(b=>b.label==='First Return'));assert.equal(e.sendMessage(threadId,'hello').ok,false);assert.equal(e.getLeaderboard()[0].nickname,'Meera');});
check('reopen within 24h reverses points; no double award',()=>{const before=e.getPoints('anon-meera');assert.ok(e.reopen(foundId).ok);assert.equal(e.getPoints('anon-meera'),before-25);assert.equal(e.getById(foundId).status,'in_conversation');assert.ok(e.markReturned(foundId).ok);assert.equal(e.getPoints('anon-meera'),before);});
check('reports hide an item after two different students report it',()=>{as('tara');const k=e.list({type:'found',category:'Keys'})[0];assert.ok(e.reportItem(k.id,'Not a real item').ok);assert.ok(e.list({category:'Keys'}).some(i=>i.id===k.id));as('ishaan');assert.ok(e.reportItem(k.id,'Other').hidden);assert.ok(!e.list({category:'Keys'}).some(i=>i.id===k.id));});
// ---------- direct messages (OLX-style chats) ----------
check('chat: start, reuse, own-item and returned-item rules',()=>{as('ishaan');const k=e.list({type:'found',category:'Calculator'})[0];assert.equal(e.startChat(e.list({search:'notebook'})[0].id).ok,false);as('tara');const c1=e.startChat(k.id);assert.ok(c1.ok);assert.equal(c1.existing,false);const c2=e.startChat(k.id);assert.ok(c2.existing);assert.equal(c2.data.id,c1.data.id);assert.equal(e.chatStatus(k.id).reason,'existing');as('kabir');assert.equal(e.startChat(k.id).ok,false);assert.equal(e.chatsForItem(k.id).length,1);});
check('chat: messages, guard, unread, privacy',()=>{as('tara');const k=e.list({type:'found',category:'Calculator'})[0];const t=e.chatsForItem(k.id)[0]?e.chatsForItem(k.id)[0].thread:e.startChat(k.id).data;as('tara');assert.equal(e.sendMessage(t.id,'call me 9876543210').ok,false);assert.ok(e.sendMessage(t.id,'Hi! I think this is my calculator.').ok);as('kabir');assert.equal(e.unreadChats(),1);const inbox=e.listChats();assert.equal(inbox[0].otherName,'Tara');assert.equal(inbox[0].unread,1);assert.ok(!JSON.stringify(inbox.map(x=>({n:x.otherName,l:x.last&&x.last.text}))).includes('anon-'));e.markThreadSeen(t.id);assert.equal(e.unreadChats(),0);as('ishaan');assert.equal(e.listChats().length,0);assert.equal(e.sendMessage(t.id,'hello').ok,false);assert.equal(e.listMessages(t.id).length,0);});
check('chat: return by poster awards points to the other chatter and closes chat',()=>{as('kabir');const k=e.list({type:'found',category:'Calculator'})[0];const before=e.getPoints('anon-kabir');const r=e.markReturned(k.id);assert.ok(r.ok);assert.equal(e.getById(k.id).status,'returned');assert.equal(e.getPoints('anon-kabir'),before+25);const th=e.chatsForItem(k.id);assert.equal(th[0].thread.status,'closed');assert.equal(e.sendMessage(th[0].thread.id,'thanks').ok,false);assert.equal(e.chatStatus(k.id).ok,false);});
// ---------- state, privacy, export ----------
check('new state keys survive reload (rule W1)',()=>{s.loadState();const st=s.getState();assert.ok(st.claims.length>=2&&st.threads.length>=2&&st.messages.length>=2&&st.ledger.length>5&&st.notifications.length>0&&st.reports.length>=2&&st.personas.length===6);});
check('v1 data migrates to v2',()=>{storage.set(context.APP_CONFIG.storageKey,JSON.stringify({schemaVersion:1,records:[{id:'old-1',title:'Old record',category:'Category A',status:'Done',score:90,latencyMs:12,throughput:3,owner:'Team',summary:'old',tags:['a'],createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()},{bad:true}]}));const st=s.loadState();assert.equal(st.schemaVersion,2);assert.equal(st.records.length,1);assert.equal(st.records[0].type,'lost');assert.equal(st.records[0].status,'open');assert.ok(Array.isArray(st.claims)&&st.personas.length>=6);});
check('exports contain public item details only',()=>{s.resetDemoData();const j=e.exportReport('json').content;assert.ok(!/anon-|answer|question|messages|claims/i.test(j));assert.equal(JSON.parse(j).items.length,5);assert.equal(e.exportReport('csv').content.split('\n').length,6);as('aarav');const r=e.create({...lostInput,title:'=1+1 formula'});assert.ok(r.ok);assert.ok(e.exportReport('csv').content.includes('"\'=1+1 formula"'));});
check('corrupt storage recovers the seed',()=>{storage.set(context.APP_CONFIG.storageKey,'{invalid');assert.equal(s.loadState().records.length,5);});
check('snapshot isolation and unsubscribe',()=>{let n=0;const off=s.subscribe(()=>n++);const snap=s.getState();snap.records=[];assert.equal(s.getState().records.length,5);s.setState({theme:'light'});off();s.setState({theme:'dark'});assert.equal(n,1);});
check('denied storage keeps memory working',()=>{context.localStorage.setItem=()=>{throw Error('denied');};as('aarav');assert.ok(e.create({...lostInput,title:'Memory only item'}).ok);});
s.resetDemoData();
// ---------- local helper ----------
const a=await e.askAI('how do I claim an item?');const b=await e.askAI('how do I claim an item?');
check('local helper is deterministic and saves chat',()=>{assert.equal(a.reply,b.reply);assert.equal(a.source,'local');assert.ok(/question/i.test(a.reply));assert.equal(s.getState().chatHistory.at(-1).text,b.reply);});
check('match finder returns matches with reasons',()=>{s.resetDemoData();as('aarav');const l=e.create(lostInput);as('meera');e.create(foundInput);as('aarav');const r=e.runAnalyzer(l.data.id,'fast');assert.ok(r.ok);assert.equal(r.data.passed,1);assert.equal(e.runAnalyzer('missing','fast').ok,false);});
s.setState({settings:{...s.getState().settings,aiProvider:'groq',supabaseUrl:'https://example.supabase.co',supabaseAnonKey:'public-test-key'}});
for(const provider of ['groq','gemini']) {
context.fetch=async(url,req)=>{assert.equal(url,'https://example.supabase.co/functions/v1/ai-proxy');assert.equal(JSON.parse(req.body).provider,provider);return {ok:true,json:async()=>({reply:'mock reply',source:provider})};};
const r=await e.askAI('summary',provider);check(`${provider} client protocol (mock)`,()=>{assert.equal(r.source,provider);assert.equal(r.fallbackUsed,false);});
}
for(const [label,fetcher] of [['network',async()=>{throw Error('offline');}],['HTTP 429',async()=>({ok:false})],['invalid JSON',async()=>({ok:true,json:async()=>{throw Error('bad JSON');}})],['empty reply',async()=>({ok:true,json:async()=>({reply:''})})]]){context.fetch=fetcher;const r=await e.askAI('summary');check(`AI fallback on ${label}`,()=>assert.equal(r.source,'local'));}
s.setState({settings:{...s.getState().settings,supabaseUrl:'',supabaseAnonKey:''}});
// ---------- optional cloud proxy (unchanged, still text-only) ----------
let handler;let upstream='success';let captured;let budget='allow';let upstreamCalls=0;
const edgeEnv={GROQ_API_KEY:'mock',GROQ_MODEL:'test-model',GEMINI_API_KEY:'mock',GEMINI_MODEL:'test-model',AI_ENABLED:'true',AI_PUBLIC_KEY:'public-test-key',SUPABASE_URL:'https://test.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'server-test-key'};
const edge=vm.createContext({Request,Response,TextDecoder,AbortController,setTimeout,clearTimeout,console,Deno:{env:{get:k=>edgeEnv[k]},serve:fn=>handler=fn},fetch:async(url,req)=>{if(url.includes('/rpc/')){if(budget==='fail')throw Error('unavailable');return Response.json(budget==='allow');}upstreamCalls++;captured={url,req};if(upstream==='fail')return new Response('{}',{status:503});return Response.json(url.includes('groq')?{choices:[{message:{content:'groq reply'}}]}:{candidates:[{content:{parts:[{text:'gemini reply'}]}}]});}});
vm.runInContext(stripTypeScriptTypes(fs.readFileSync('supabase/functions/ai-proxy/index.ts','utf8')),edge);
let ip=0;const request=(body,method='POST',key=String(++ip))=>handler(new Request('https://test.local',{method,headers:{'x-forwarded-for':key,apikey:'public-test-key'},...(method==='POST'?{body:JSON.stringify(body)}:{})}));
for(const body of [null,[],{}, {prompt:'x',provider:'unknown'},{prompt:'x'.repeat(1501)}]){const r=await request(body);check('proxy rejects malformed payload '+JSON.stringify(body).slice(0,30),()=>assert.equal(r.status,400));}
assert.equal((await request(null,'OPTIONS')).headers.get('access-control-allow-origin'),'*');check('proxy CORS preflight',()=>{});
assert.equal((await request(null,'GET')).status,405);
for(const provider of ['groq','gemini']){const r=await request({prompt:'hello',provider,context:{openLost:2}});const data=await r.json();check(`${provider} edge request and response (mock)`,()=>{assert.equal(data.source,provider);assert.equal(r.status,200);assert.ok(captured.req.headers[provider==='groq'?'Authorization':'x-goog-api-key']);});}
upstream='fail';assert.equal((await request({prompt:'hello'})).status,502);check('upstream failure is 502',()=>{});
for(let i=0;i<20;i++)await request({prompt:'hello'},'POST','rate-test');assert.equal((await request({prompt:'hello'},'POST','rate-test')).status,429);check('proxy rate cap',()=>{});
upstream='success';
const huge=await request({prompt:'hello',context:'x'.repeat(17000)});check('proxy caps body bytes',()=>assert.equal(huge.status,400));
const before=upstreamCalls;edgeEnv.AI_ENABLED='false';let gate=await request({prompt:'hello'});check('cloud disabled by default gate',()=>assert.equal(gate.status,503));edgeEnv.AI_ENABLED='true';
budget='deny';gate=await request({prompt:'hello'});check('persistent budget denial blocks provider',()=>assert.equal(gate.status,429));budget='fail';gate=await request({prompt:'hello'});check('persistent budget failure blocks provider',()=>{assert.equal(gate.status,503);assert.equal(upstreamCalls,before);});budget='allow';
const unauthorized=await handler(new Request('https://test.local',{method:'POST',body:JSON.stringify({prompt:'hello'})}));check('proxy rejects missing project key',()=>assert.equal(unauthorized.status,401));
// ---------- static page checks ----------
const html=fs.readFileSync('index.html','utf8'), ui=fs.readFileSync('js/ui.js','utf8');
check('every static data-action has a delegated handler',()=>{for(const [,action] of html.matchAll(/data-action="([^"]+)"/g))assert.ok(ui.includes(`case '${action}':`),action);});
check('every static lf action has a handler in lf-ui.js',()=>{const lf=fs.readFileSync('js/lf-ui.js','utf8');for(const [,action] of html.matchAll(/data-lf-action="([^"]+)"/g))assert.ok(lf.includes(`case '${action}':`),action);});
check('all local src/href resources exist and remain relative',()=>{for(const [,url] of html.matchAll(/(?:src|href)="([^"]+)"/g)){assert.ok(!url.startsWith('/'),url);if(url.startsWith('./'))assert.ok(fs.existsSync(url),url);}});
check('frontend scripts parse',()=>{for(const name of ['config','state','match','engine','photo','lf-ui','ui'])new vm.Script(fs.readFileSync(`js/${name}.js`,'utf8'));});
check('script order: config, state, match, engine, photo, lf-ui, ui',()=>{let last=-1;for(const name of ['config','state','match','engine','photo','lf-ui','ui']){const pos=html.indexOf(`<script defer src="./js/${name}.js">`);assert.ok(pos>last,name);last=pos;}for(const file of ['index.html','styles.css','js/config.js','js/state.js','js/match.js','js/engine.js','js/photo.js','js/lf-ui.js','js/ui.js'])assert.ok(!/[A-Z]:[\\/]/.test(fs.readFileSync(file,'utf8')),file);});
check('no phone or email input exists and no innerHTML is used with data',()=>{assert.ok(!/type="(tel|email)"/.test(html));for(const f of ['js/lf-ui.js','js/ui.js'])assert.ok(!/\.innerHTML\s*=|insertAdjacentHTML|outerHTML\s*=|eval\(|new Function/.test(fs.readFileSync(f,'utf8')),f);});
check('no leftover boilerplate text',()=>{for(const word of ['ProjectName','Feature 1','Feature 2','Feature 3','Pipeline','Simulate Live Event','Sandbox'])assert.ok(!html.includes(word),word);});
const mp4=fs.readFileSync('assets/videos/hero.mp4');
check('hero video exists and correct HTML5 video element',()=>{assert.ok(mp4.length>1000000);assert.ok(html.includes('./assets/videos/hero.mp4'));assert.ok(html.includes('<video id="heroBackdropImg"'));});
const server=require('./preview.cjs').createServer();
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
try {
  const base='http://127.0.0.1:'+server.address().port;
  for(const prefix of ['/','/project/']){
    for(const asset of ['','styles.css','js/config.js','js/state.js','js/match.js','js/engine.js','js/photo.js','js/lf-ui.js','js/ui.js','assets/images/modular-card.png','assets/videos/hero.mp4']){
      const response=await fetch(base+prefix+asset);assert.equal(response.status,200,prefix+asset);await response.arrayBuffer();
    }
    check('HTTP resources served under '+prefix,()=>{});
  }
} finally {await new Promise(resolve=>server.close(resolve));}
console.log(`\n${checks} checks passed. Browser layout and live provider verification are separate gates.`);
})().catch(err=>{console.error(err);process.exitCode=1;});
