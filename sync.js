// Keeps your devices the same by saving one file, planner.json, in your private GitHub repository.
// Everything is saved on the device first, so the app works with no connection and catches up later.
window.Sync = (function () {
  const LINK = 'starfield-github-1';  // which repository, and this device's key
  const BASE = 'starfield-synced-1';  // the last copy GitHub and this device agreed on
  const FILE = 'planner.json', API = 'https://api.github.com/repos/';
  const WAIT = 4000, CHECK = 30000;   // save 4 seconds after your last change, look for changes every 30 seconds
  let app = null, busy = false, again = false, wait = null;
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const problem = (kind, text) => Object.assign(new Error(text || kind), { kind: kind });

  // Text to base64 and back, the way GitHub wants files. Accents and emoji survive.
  const pack = (s) => { const b = new TextEncoder().encode(s); let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(t); };
  const unpack = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

  async function ask(link, path, options) {
    const res = await fetch(API + link.repo + path, Object.assign({ cache: 'no-store' }, options, { headers: { Authorization: 'Bearer ' + link.key, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' } }));
    if (res.status === 401) throw problem('key');
    if ((res.status === 403 || res.status === 429) && (res.headers.get('x-ratelimit-remaining') === '0' || res.headers.get('retry-after') || res.status === 429)) throw problem('offline');
    if (res.status === 403) throw problem('readonly');
    if (res.status >= 500) throw problem('offline');
    return res;
  }
  async function getFile(link) {
    const res = await ask(link, '/contents/' + FILE);
    if (res.status === 404) { // no file yet, or the key can't see the repository
      if ((await ask(link, '')).status !== 200) throw problem('repo');
      return { sha: null, rev: 0, data: null };
    }
    if (!res.ok) throw problem('offline');
    const f = await res.json();
    let body; try { body = JSON.parse(unpack(f.content)); } catch (e) { throw problem('file'); }
    const d = body && body.data;
    if (!d || !Array.isArray(d.courses) || !Array.isArray(d.work) || !d.plans) throw problem('file'); // never save over a file we can't read
    return { sha: f.sha, rev: Number(body.rev) || 0, data: d };
  }
  async function putFile(link, sha, rev, data) {
    const body = { message: 'Planner saved', content: pack(JSON.stringify({ rev: rev, saved: new Date().toISOString(), data: data }, null, 1) + '\n') };
    if (sha) body.sha = sha;
    const res = await ask(link, '/contents/' + FILE, { method: 'PUT', body: JSON.stringify(body) });
    if (res.status === 409 || res.status === 422) return false; // another device saved in between
    if (res.status === 404) throw problem('readonly');
    if (!res.ok) throw problem('offline');
    return true;
  }

  async function run() {
    const link = read(LINK);
    if (!app) return;
    if (!link) { app.status('none'); return; }
    if (busy) { again = true; return; }
    clearTimeout(wait);
    busy = true; again = false;
    try {
      let saved = false;
      for (let tries = 0; tries < 5 && !saved; tries++) {
        if (tries) await new Promise((r) => setTimeout(r, 400 * tries + Math.random() * 400));
        const server = await getFile(link), last = read(BASE), mine = app.get();
        // Right after a save, GitHub can hand back the copy from before it. Don't mistake that for a change.
        if (last && server.rev < last.rev && Date.now() - last.at < 120000) { again = true; break; }
        const next = server.data ? Merge.merge(last ? last.data : app.first(), mine, server.data) : mine;
        let rev = server.rev;
        if (!server.data || !Merge.same(next, server.data)) {
          rev = Math.max(server.rev, last ? last.rev : 0) + 1;
          if (!(await putFile(link, server.sha, rev, next))) continue;
        }
        if (!read(LINK)) return; // disconnected while we were waiting
        // Something typed while we were waiting? Keep it and go round once more.
        if (!Merge.same(app.get(), mine)) { app.set(Merge.merge(mine, app.get(), next)); again = true; } else if (!Merge.same(next, mine)) app.set(next);
        keep(BASE, { rev: rev, at: last && last.rev === rev ? last.at : Date.now(), data: next });
        saved = true;
      }
      app.status(saved ? 'synced' : 'waiting');
      if (!saved) again = true;
    } catch (e) { app.status(e.kind || 'offline'); } finally { busy = false; }
    if (again) soon(WAIT);
  }
  function soon(ms) { clearTimeout(wait); wait = setTimeout(run, ms); }

  return {
    start(a) {
      app = a; run();
      window.addEventListener('online', run);
      window.addEventListener('focus', run);
      document.addEventListener('visibilitychange', run); // also saves as you leave the app
      setInterval(() => { if (!document.hidden) run(); }, CHECK);
    },
    changed: () => soon(WAIT), now: run,
    link: () => { const l = read(LINK); return l && { repo: l.repo }; },
    // Check a repository and key, then remember them on this device. Throws a problem if something is wrong.
    async connect(repo, key) {
      const link = { repo: repo, key: key };
      let res; try { res = await ask(link, ''); } catch (e) { throw e.kind ? e : problem('offline'); }
      if (res.status !== 200) throw problem('repo');
      if (!(await res.json()).private) throw problem('public');
      const old = read(LINK);
      if (!old || old.repo !== repo) localStorage.removeItem(BASE);
      if (!keep(LINK, link)) throw problem('storage');
      app.status('checking');
      await run();
    },
    disconnect() { localStorage.removeItem(LINK); localStorage.removeItem(BASE); app.status('none'); }
  };
})();
