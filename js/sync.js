/**
 * ReturnIt - optional Supabase sync for board posts (records) only.
 * Plain REST, no SDK. Off unless APP_CONFIG.supabase.sync is true and supabase/records.sql was run.
 * Offline or a missing table is harmless: the app keeps working from localStorage.
 * shortcut: no auth, last-write-wins by updatedAt, newest 500 posts; upgrade with Supabase Auth + RLS.
 */
(function (g) {
  'use strict';
  var C = g.APP_CONFIG && g.APP_CONFIG.supabase, S = g.AppState;
  if (!C || !C.sync || !S || !g.fetch) return;
  var url = C.url + '/rest/v1/records', H = { apikey: C.anonKey, 'Content-Type': 'application/json' };
  var sent = {}, timer = null; // id -> JSON last synced, or 'x' for a synced delete

  function push() {
    var live = {}, rows = [];
    S.getState().records.forEach(function (r) {
      live[r.id] = 1;
      var j = JSON.stringify(r);
      if (sent[r.id] !== j) { rows.push({ id: r.id, data: r, updated_at: r.updatedAt }); sent[r.id] = j; }
    });
    Object.keys(sent).forEach(function (id) { // gone locally: tell other devices
      if (!live[id] && sent[id] !== 'x') { rows.push({ id: id, data: { deleted: true }, updated_at: new Date().toISOString() }); sent[id] = 'x'; }
    });
    if (!rows.length) return Promise.resolve();
    function retry() { rows.forEach(function (r) { if (r.data.deleted) sent[r.id] = 'retry'; else delete sent[r.id]; }); }
    return g.fetch(url, { method: 'POST', headers: Object.assign({ Prefer: 'resolution=merge-duplicates' }, H), body: JSON.stringify(rows) })
      .then(function (res) { if (!res.ok) retry(); }, retry);
  }

  function pull() {
    return g.fetch(url + '?select=id,data&order=updated_at.desc&limit=500', { headers: H })
      .then(function (res) { return res.ok ? res.json() : []; })
      .then(function (rows) {
        var next = S.getState().records, mine = {}, took = {};
        next.forEach(function (r) { mine[r.id] = r; });
        rows.forEach(function (row) {
          var d = row.data, l = mine[row.id];
          if (!d) return;
          if (d.deleted) { if (l) next = next.filter(function (r) { return r.id !== row.id; }); sent[row.id] = 'x'; return; }
          if (!l && sent[row.id]) return; // deleted here, tombstone not pushed yet
          if (!l || (d.updatedAt || '') > (l.updatedAt || '')) {
            next = next.filter(function (r) { return r.id !== row.id; }).concat(d);
            took[row.id] = 1;
          }
        });
        if (!Object.keys(took).length && next.length === S.getState().records.length) return;
        S.setState({ records: next });
        S.getState().records.forEach(function (r) { if (took[r.id]) sent[r.id] = JSON.stringify(r); }); // no echo push
      })
      .catch(function () {});
  }

  function sync() { return pull().then(push); }
  S.subscribe(function () { clearTimeout(timer); timer = setTimeout(push, 800); });
  g.addEventListener && g.addEventListener('focus', sync);
  setInterval(function () { if (!g.document || !g.document.hidden) sync(); }, 8000);
  g.ReturnItSync = { sync: sync, push: push, pull: pull };
  sync();
})(window);
