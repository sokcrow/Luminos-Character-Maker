/* Servidor de pruebas del duelo: una base de datos en memoria con la misma forma
   que usa el combate en línea. No conoce Firebase ni ninguna cuenta real.
   Vive en la página de afuera; el DM y el jugador la comparten desde sus ventanas. */
(function (global) {
  'use strict';
  // lag(quien) son los milisegundos de ida de la red simulada para esa pantalla.
  function create(initial = {}, { delay = 30, lag = () => 0 } = {}) {
    const copy = v => v === undefined || v === null ? null : JSON.parse(JSON.stringify(v));
    const parts = p => String(p || '').split('/').filter(Boolean);
    const empty = v => v === null || v === undefined || (typeof v === 'object' && !Object.keys(v).length);
    const resolve = v => {
      if (!v || typeof v !== 'object') return v;
      if (v['.sv'] === 'timestamp') return Date.now();
      if (Array.isArray(v)) return v.map(resolve);
      return Object.fromEntries(Object.entries(v).map(([k, c]) => [k, resolve(c)]).filter(([, c]) => !empty(c)));
    };
    let data = resolve(copy(initial)) || {}, timer = 0, serial = 0, epoca = 0;
    const listeners = new Set(), traffic = {};
    const get = p => parts(p).reduce((v, k) => v?.[k], data) ?? null;
    function put(p, value) {
      const keys = parts(p), next = resolve(copy(value));
      if (!keys.length) { data = next || {}; return; }
      let node = data;
      for (const k of keys.slice(0, -1)) { if (typeof node[k] !== 'object' || !node[k]) node[k] = {}; node = node[k]; }
      if (empty(next)) delete node[keys.at(-1)]; else node[keys.at(-1)] = next;
    }
    const snap = (v, key = null) => ({ key, val: () => copy(v), exists: () => v != null,
      child: p => snap(parts(p).reduce((x, k) => x?.[k], v) ?? null, parts(p).at(-1)),
      forEach(fn) { for (const [k, c] of Object.entries(v || {})) if (fn(snap(c, k)) === true) return true; return false; },
      hasChild: k => v?.[k] != null, numChildren: () => Object.keys(v || {}).length });
    function select(p, q) {
      const v = get(p);
      if (!v || !Object.keys(q || {}).length) return v;
      let rows = Object.entries(v).sort(([a], [b]) => a < b ? -1 : 1);
      if (q.start != null) rows = rows.filter(([k, c]) => (q.by ? c?.[q.by] : k) >= q.start);
      if (q.equal !== undefined) rows = rows.filter(([k, c]) => (q.by ? c?.[q.by] : k) === q.equal);
      if (q.last) rows = rows.slice(-q.last); if (q.first) rows = rows.slice(0, q.first);
      return rows.length ? Object.fromEntries(rows) : null;
    }
    const call = (row, value, key, size) => {
      traffic[row.client] = (traffic[row.client] || 0) + size;
      const entregar = () => { if (!listeners.has(row)) return; try { row.fn(snap(value, key)); } catch (error) { console.error('[Servidor de pruebas]', error); } };
      if (row.lag) setTimeout(entregar, row.lag); else entregar();
    };
    function flush() {
      timer = 0;
      for (const row of [...listeners]) {
        if (!listeners.has(row)) continue;
        const v = select(row.path, row.query);
        if (row.event === 'value') {
          const text = JSON.stringify(v);
          if (text !== row.last) { row.last = text; call(row, v, parts(row.path).at(-1), text.length); }
          continue;
        }
        const now = v && typeof v === 'object' ? v : {};
        for (const [k, c] of Object.entries(now)) {
          const text = JSON.stringify(c), before = row.keys.get(k);
          row.keys.set(k, text);
          if (before === undefined ? row.event === 'child_added' : before !== text && row.event === 'child_changed') call(row, c, k, text.length);
        }
        for (const k of [...row.keys.keys()]) if (!(k in now)) { const old = row.keys.get(k); row.keys.delete(k); if (row.event === 'child_removed') call(row, JSON.parse(old), k, 0); }
      }
    }
    const changed = () => { if (!timer) timer = setTimeout(flush, delay); };
    function client(uid) {
      const ms = Math.max(0, Number(lag(uid)) || 0), mia = epoca;
      const viaje = () => ms ? new Promise(done => setTimeout(done, ms)) : Promise.resolve();
      // Una orden viaja, se aplica en el servidor y su respuesta viaja de regreso.
      const orden = async fn => { await viaje(); if (mia !== epoca) return undefined; const value = fn(); await viaje(); return value; };
      const info = p => p.startsWith('.info');
      const ref = (p = '', q = {}) => ({
        key: parts(p).at(-1) || null, child: c => ref([p, c].join('/')), toString: () => p,
        get parent() { return ref(parts(p).slice(0, -1).join('/')); }, get root() { return ref(); }, get ref() { return ref(p); },
        once: async () => info(p) ? snap(p.endsWith('connected') ? true : 0) : await orden(() => snap(copy(select(p, q)), parts(p).at(-1))) || snap(null),
        get() { return this.once(); },
        on(event, fn) {
          if (info(p)) { queueMicrotask(() => fn(snap(p.endsWith('connected') ? true : 0))); return fn; }
          listeners.add({ path: p, query: q, event, fn, client: uid, lag: ms, keys: new Map(), last: undefined }); changed(); return fn;
        },
        off(event, fn) { for (const row of [...listeners]) if (row.client === uid && row.path === p && (!event || row.event === event) && (!fn || row.fn === fn)) listeners.delete(row); },
        set: v => { const row = copy(v); return orden(() => { put(p, row); changed(); }); }, remove: () => orden(() => { put(p, null); changed(); }),
        update: rows => { const list = Object.entries(copy(rows) || {}); return orden(() => { for (const [k, v] of list) put([p, k].filter(Boolean).join('/'), v); changed(); }); },
        async transaction(fn) {
          return await orden(() => {
            const next = fn(copy(get(p)));
            if (next === undefined) return { committed: false, snapshot: snap(copy(get(p))) };
            put(p, next); changed(); return { committed: true, snapshot: snap(copy(get(p))) };
          }) || { committed: false, snapshot: snap(null) };
        },
        push(v) { const child = ref(`${p}/k${String(Date.now())}${String(++serial).padStart(6, '0')}`); if (v !== undefined) child.set(v); return child; },
        onDisconnect: () => ({ set: async () => {}, remove: async () => {}, update: async () => {}, cancel: async () => {} }),
        orderByKey: () => ref(p, { ...q, by: undefined }), orderByChild: by => ref(p, { ...q, by }),
        startAt: start => ref(p, { ...q, start }), equalTo: equal => ref(p, { ...q, equal }),
        limitToLast: last => ref(p, { ...q, last }), limitToFirst: first => ref(p, { ...q, first }),
      });
      const db = { ref: p => ref(p || ''), goOffline() {}, goOnline() {} };
      const user = { uid, email: '', getIdToken: async () => 'prueba' };
      const auth = { currentUser: user, onAuthStateChanged(fn) { queueMicrotask(() => fn(user)); return () => {}; } };
      const database = () => db; database.ServerValue = { TIMESTAMP: { '.sv': 'timestamp' } };
      return { apps: [{ name: 'prueba' }], app() { return this.apps[0]; }, initializeApp() { return this.apps[0]; }, auth: () => auth, database };
    }
    return Object.freeze({ client, read: p => copy(get(p)), traffic: () => ({ ...traffic }),
      drop: uid => { for (const row of [...listeners]) if (row.client === uid) listeners.delete(row); },
      reset: next => { epoca += 1; listeners.clear(); clearTimeout(timer); timer = 0; data = resolve(copy(next)) || {}; for (const k of Object.keys(traffic)) delete traffic[k]; } });
  }
  global.LuminosServidorPrueba = Object.freeze({ create });
})(typeof window === 'undefined' ? globalThis : window);
