// Combines changes made on two devices.
// base   = the last copy both sides agreed on
// mine   = this device
// theirs = the server
// A change on either side is kept. If both changed the very same thing, this device wins.
(function (root) {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const byId = (list) => { const o = {}; (list || []).forEach((x) => { o[x.id] = x; }); return o; };

  function fields(base, mine, theirs, skip) {
    const out = {};
    Object.keys(Object.assign({}, theirs, mine)).forEach((k) => {
      if (skip === k) return;
      const changed = !same((mine || {})[k], (base || {})[k]);
      const v = changed ? (mine || {})[k] : (theirs || {})[k];
      if (v !== undefined) out[k] = v;
    });
    return out;
  }
  function list(base, mine, theirs) {
    const b = byId(base), m = byId(mine), t = byId(theirs), out = [], done = {};
    (theirs || []).concat(mine || []).forEach((x) => {
      const id = x.id;
      if (done[id]) return;
      done[id] = true;
      if (m[id] && t[id]) out.push(fields(b[id], m[id], t[id]));
      else if (m[id]) { if (!b[id] || !same(m[id], b[id])) out.push(m[id]); } // they deleted it, unless I changed it
      else if (!b[id] || !same(t[id], b[id])) out.push(t[id]);                // I deleted it, unless they changed it
    });
    return out;
  }
  function merge(base, mine, theirs) {
    base = base || { courses: [], work: [], plans: {} };
    const plans = {};
    Object.keys(Object.assign({}, theirs.plans, mine.plans)).forEach((k) => {
      const b = (base.plans || {})[k] || { topic: '', items: [] }, m = mine.plans[k] || { topic: '', items: [] }, t = theirs.plans[k] || { topic: '', items: [] };
      const p = Object.assign(fields(b, m, t, 'items'), { items: list(b.items, m.items, t.items) });
      if (p.topic || p.items.length) plans[k] = p;
    });
    return { courses: list(base.courses, mine.courses, theirs.courses), work: list(base.work, mine.work, theirs.work), plans: plans };
  }
  const api = { merge: merge, same: same };
  if (typeof module !== 'undefined') module.exports = api; else root.Merge = api;
})(typeof window === 'undefined' ? this : window);
