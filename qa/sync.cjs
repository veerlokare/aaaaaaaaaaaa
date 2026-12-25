// Run: node qa/sync.cjs  (mock Supabase; no network)
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const db = new Map(), store = new Map(), ctx = vm.createContext({ console, setTimeout, clearTimeout, setInterval: () => 0 });
ctx.window = ctx;
ctx.localStorage = { getItem: k => store.get(k), setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) };
ctx.fetch = async (u, o = {}) => {
  if (o.method === 'POST') { JSON.parse(o.body).forEach(r => db.set(r.id, r)); return { ok: true }; }
  return { ok: true, json: async () => [...db.values()] };
};
for (const f of ['config', 'state']) vm.runInContext(fs.readFileSync(`js/${f}.js`, 'utf8'), ctx);
ctx.APP_CONFIG.supabase.sync = true;
vm.runInContext(fs.readFileSync('js/sync.js', 'utf8'), ctx);
(async () => {
  const S = ctx.AppState, Y = ctx.ReturnItSync;
  await Y.sync();
  assert.equal(db.size, S.getState().records.length, 'local posts are uploaded');
  const id = S.getState().records[0].id, row = db.get(id).data;
  db.set(id, { id, data: { ...row, title: 'Edited elsewhere', updatedAt: '2099-01-01T00:00:00.000Z' } });
  await Y.pull();
  assert.equal(S.getState().records.find(r => r.id === id).title, 'Edited elsewhere', 'newer remote wins');
  S.setState(p => ({ records: p.records.filter(r => r.id !== id) }));
  await Y.sync();
  assert.equal(db.get(id).data.deleted, true, 'delete becomes a tombstone');
  assert.ok(!S.getState().records.some(r => r.id === id), 'deleted post is not resurrected');
  db.set('remote1', { id: 'remote1', data: { ...row, id: 'remote1', title: 'From another phone' } });
  await Y.pull();
  assert.ok(S.getState().records.some(r => r.id === 'remote1'), 'new remote post appears');
  console.log('PASS sync (4 checks)');
})().catch(e => { console.error(e); process.exit(1); });
