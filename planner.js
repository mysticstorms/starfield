// ---------- Term dates ----------
const KEY = 'starfield-planner-1';
const TERM = { start: '2027-01-11', end: '2027-04-25' };
const COLLEGE = [
  { date: '2027-01-11', name: 'First day of term' },
  { date: '2027-01-22', name: 'Last day for a refund' },
  { date: '2027-02-15', name: 'Family Day, college closed' },
  { date: '2027-03-01', end: '2027-03-05', name: 'Mid-term break' },
  { date: '2027-03-19', name: 'Last day to withdraw without academic penalty' },
  { date: '2027-03-26', name: 'Good Friday, college closed' },
  { date: '2027-04-25', name: 'Last day of term' }
];
// Empty on purpose: this code is public. Your real courses live in your private repository.
const FIRST = { courses: [], work: [], plans: {} };

// ---------- Date helpers. Dates are kept as text like 2027-01-11 ----------
const WD = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const ML = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const pad = (n) => (n < 10 ? '0' : '') + n;
const toIso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const toDate = (s) => { const p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return toIso(d); };
const dayOf = (s) => (toDate(s).getDay() + 6) % 7;
const gap = (a, b) => Math.round((toDate(b) - toDate(a)) / 86400000);
const shortD = (s) => { const d = toDate(s); return ML[d.getMonth()].slice(0, 3) + ' ' + d.getDate(); };
const longD = (s) => { const d = toDate(s); return WD[dayOf(s)] + ', ' + ML[d.getMonth()] + ' ' + d.getDate(); };
const mins = (t) => { const p = (t || '0:0').split(':').map(Number); return p[0] * 60 + (p[1] || 0); };
const clock = (t) => t.replace(/^0/, '');
const noClass = (s) => s < TERM.start || s > TERM.end || s === '2027-02-15' || s === '2027-03-26' || (s >= '2027-03-01' && s <= '2027-03-05');
const datesOn = (s) => COLLEGE.filter((c) => s >= c.date && s <= (c.end || c.date));

// The 15 calendar weeks of the term. The break isn't numbered.
const WEEKS = [];
for (let i = 0, n = 1; i < 15; i++) {
  const start = addDays(TERM.start, i * 7);
  const brk = start === '2027-03-01';
  WEEKS.push({ start: start, end: addDays(start, 6), brk: brk, label: brk ? 'Break' : String(n), title: brk ? 'Mid-term break' : 'Week ' + n });
  if (!brk) n++;
}

// ---------- Constellations: one star for each assignment ----------
const star = (x, y, r) => 'M' + x + ' ' + (y - r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'Z';
// The whole-term constellation follows this shape. Longer lists fall back to a scattered line.
const SHAPE = [[.03, .62], [.13, .3], [.26, .46], [.35, .12], [.5, .2], [.58, .5], [.47, .8], [.64, .95], [.78, .7], [.74, .34], [.87, .06], [.98, .38], [.93, .82]];
const constellation = (list, w, h, seed) => {
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s % 1000) / 1000; };
  const m = 22, n = list.length, step = n > 1 ? (w - m * 2) / (n - 1) : 0;
  const pts = list.map((a, i) => ({ x: Math.round(n > 1 ? m + i * step + (i && i < n - 1 ? (rnd() - 0.5) * step * 0.5 : 0) : w / 2), y: Math.round(m + (i % 2 ? 0.55 : 0) * (h - m * 2) + rnd() * 0.45 * (h - m * 2)), done: a.done }));
  if (h > 100 && n <= SHAPE.length) pts.forEach((p, i) => { p.x = Math.round(m + SHAPE[i][0] * (w - m * 2)); p.y = Math.round(m + SHAPE[i][1] * (h - m * 2)); });
  const r = h > 100 ? 11 : 9;
  return {
    link: pts.length > 1 ? 'M' + pts.map((p) => p.x + ' ' + p.y).join('L') : 'M0 0',
    unlit: pts.filter((p) => !p.done).map((p) => star(p.x, p.y, r)).join('') || 'M0 0',
    lit: pts.filter((p) => p.done).map((p) => star(p.x, p.y, r + 5)).join('') || 'M0 0'
  };
};
const seedOf = (id) => id.split('').reduce((t, ch) => t * 31 % 99991 + ch.charCodeAt(0), 7);

// Courses saved by the first version had a planet. Give them a companion and a colour instead.
const OLD = { rose: ['pink', 'sketch'], twin: ['blue', 'gemini'], ring: ['violet', 'volt'], lattice: ['teal', 'pixel'], moon: ['gold', 'astra'] };
let made = 0;
const newId = () => Date.now().toString(36) + (made++).toString(36) + Math.random().toString(36).slice(2, 6);
// To-do items need an id so two devices can agree on which is which
const number = (d) => { Object.keys(d.plans).forEach((k) => d.plans[k].items.forEach((t, i) => { if (!t.id) t.id = t.sample ? k + i : newId(); })); return d; };
const tidy = (c) => { if (!c.pal) { const o = OLD[c.planet] || OLD.rose; c.tone = o[0]; c.pal = o[1]; delete c.planet; } };
const fresh = () => number(JSON.parse(JSON.stringify(FIRST)));
const load = () => {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.courses) && Array.isArray(d.work) && d.plans) { d.courses.forEach(tidy); return number(d); } } catch (e) { /* storage is off: start fresh */ }
  return fresh();
};
// ---------- Companions. Each has a face for lists, and its eyes close when it can rest ----------
// awake: there's work to do. happy (all done) and sleepy (nothing due) both show it resting
const PALS = {
  nova: { face: 'nova-face', awake: 'nova-awake', happy: 'nova-resting', sleepy: 'nova-resting' },
  snooze: { face: 'snooze-face', awake: 'snooze-awake', happy: 'snooze-awake', sleepy: 'snooze-awake' },
  nimbus: { face: 'nimbus-face', awake: 'nimbus-awake', happy: 'nimbus-resting', sleepy: 'nimbus-resting' },
  mochi: { face: 'mochi-face', awake: 'mochi-awake', happy: 'mochi-resting', sleepy: 'mochi-resting' },
  comet: { face: 'comet-face', awake: 'comet-awake', happy: 'comet-resting', sleepy: 'comet-resting' },
  pixel: { face: 'pixel-face', awake: 'pixel-awake', happy: 'pixel-resting', sleepy: 'pixel-resting' },
  sketch: { face: 'sketch-face', awake: 'sketch-awake', happy: 'sketch-resting', sleepy: 'sketch-resting' },
  gemini: { face: 'gemini-face', awake: 'gemini-resting', happy: 'gemini-resting', sleepy: 'gemini-resting' },
  volt: { face: 'volt-face', awake: 'volt-awake', happy: 'volt-resting', sleepy: 'volt-resting' },
  astra: { face: 'astra-face', awake: 'astra-awake', happy: 'astra-resting', sleepy: 'astra-resting' },
  mocha: { face: 'mocha-face', awake: 'mocha-awake', happy: 'mocha-resting', sleepy: 'mocha-resting' },
  page: { face: 'page-face', awake: 'page-awake', happy: 'page-resting', sleepy: 'page-resting' },
  echo: { face: 'echo-face', awake: 'echo-awake', happy: 'echo-resting', sleepy: 'echo-resting' },
  pip: { face: 'pip-face', awake: 'pip-awake', happy: 'pip-resting', sleepy: 'pip-resting' },
  merlin: { face: 'merlin-face', awake: 'merlin-awake', happy: 'merlin-resting', sleepy: 'merlin-resting' },
  wisp: { face: 'wisp-face', awake: 'wisp-awake', happy: 'wisp-resting', sleepy: 'wisp-resting' },
  flutter: { face: 'flutter-face', awake: 'flutter-awake', happy: 'flutter-resting', sleepy: 'flutter-resting' },
  ripple: { face: 'ripple-face', awake: 'ripple-awake', happy: 'ripple-resting', sleepy: 'ripple-resting' },
  tumble: { face: 'tumble-face', awake: 'tumble-awake', happy: 'tumble-resting', sleepy: 'tumble-resting' },
  bop: { face: 'bop-face', awake: 'bop-awake', happy: 'bop-resting', sleepy: 'bop-resting' },
  luna: { face: 'luna-face', awake: 'luna-awake', happy: 'luna-resting', sleepy: 'luna-resting' },
  biscuit: { face: 'biscuit-face', awake: 'biscuit-awake', happy: 'biscuit-resting', sleepy: 'biscuit-resting' },
  scout: { face: 'scout-face', awake: 'scout-awake', happy: 'scout-resting', sleepy: 'scout-resting' },
  fizz: { face: 'fizz-face', awake: 'fizz-awake', happy: 'fizz-resting', sleepy: 'fizz-resting' },
  lumi: { face: 'lumi-face', awake: 'lumi-resting', happy: 'lumi-resting', sleepy: 'lumi-resting' }
};
const SCENES = { gazer: 'lumi-resting', catch: 'comet-awake', party: 'party' };
const TONES = ['pink', 'blue', 'violet', 'teal', 'gold', 'mint', 'coral'];
const art = (id) => 'url(art/' + id + '.svg)';
const palArt = (pal, mood) => art((PALS[pal] || PALS.nova)[mood || 'awake']);
const moodOf = (list) => (!list.length ? 'sleepy' : list.every((x) => x.done) ? 'happy' : 'awake');
const nameOf = (id) => id[0].toUpperCase() + id.slice(1);

// ---------- Sync words ----------
// On your-name.github.io we can guess the private repository
const OWNER = /\.github\.io$/.test(location.hostname) ? location.hostname.split('.')[0] : '';
const HOME_REPO = OWNER ? OWNER + '/starfield-data' : '';
const KEY_PAGE = 'https://github.com/settings/personal-access-tokens/new?name=Starfield&description=Lets+my+planner+save&expires_in=180&contents=write' + (OWNER ? '&target_name=' + OWNER : '');
const SYNC = {
  none: 'Not connected. Saved on this device only', checking: 'Checking for changes', waiting: 'Waiting for GitHub', synced: 'Synced', offline: 'Offline. Saved on this device',
  key: 'Your key stopped working. Add a new one', readonly: "Your key can't save. Add a new one", repo: "Can't find your private repository", file: "The saved planner can't be read"
};
const TROUBLE = {
  offline: "Couldn't reach GitHub. Check your connection and try again.",
  key: "GitHub doesn't accept this key. Copy the whole key, or make a new one.",
  repo: "This key can't see that repository. Check the name, and check you picked it when you made the key.",
  public: 'That repository is public, so anyone could read your planner. Make it private on GitHub, then try again.',
  readonly: 'This key can read but not save. Make a new one with Contents set to Read and write.',
  file: "planner.json in your private repository can't be read. Open its History on GitHub and bring back an older copy. Nothing on this device was lost.",
  storage: "This browser won't remember the key. Turn off private browsing and try again."
};

class Planner extends preact.Component {
  state = (() => {
    const today = toIso(new Date());
    const inTerm = today >= TERM.start && today <= TERM.end;
    const day = inTerm ? today : TERM.start;
    return { data: load(), screen: null, stack: [], courseId: null, workId: null, today: today, day: day, month: day.slice(0, 7), week: Math.max(0, Math.floor(gap(TERM.start, day) / 7)), view: null, form: null, draft: undefined, drafts: {}, con: null, sure: false, toast: '', cheer: false };
  })();

  mainRef = (el) => { this.mainEl = el; };

  componentDidMount() {
    this.onStore = (e) => { if (e.key === KEY) { this.state.data = load(); this.setState({}); } };
    window.addEventListener('storage', this.onStore);
    // Android's back button steps back inside the app instead of closing it
    this.onPop = () => { this.guard = false; if (this.state.stack.length) this.back(); else if (this.screen() !== 'home') this.tab('home'); };
    window.addEventListener('popstate', this.onPop);
    Sync.start({ first: fresh, get: () => this.state.data, set: (d) => { this.save(d); this.state.data = d; this.setState({ data: d }); }, status: (s) => { if (this.state.sync !== s) this.setState({ sync: s }); } });
    // A new day should show the new day, even if the app was left open
    this.clock = setInterval(() => { const t = toIso(new Date()); if (t !== this.state.today) this.setState({ today: t }); else this.setState({}); }, 60000);
  }
  componentDidUpdate() {
    if (!this.guard && (this.state.stack.length || this.screen() !== 'home')) { history.pushState({ inside: true }, ''); this.guard = true; }
  }
  componentWillUnmount() { window.removeEventListener('storage', this.onStore); clearTimeout(this.timer); }

  // ---------- Saving ----------
  commit(data, extra) {
    this.save(data);
    this.state.data = data;
    this.setState(Object.assign({ data: data }, extra || {}));
    Sync.changed();
  }
  save(data) { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* keeps working, just isn't remembered */ } }
  say(text) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.setState({ toast: '', cheer: false }), 2800);
    return { toast: text, cheer: false };
  }

  // ---------- Sync with GitHub ----------
  setCon(part) { this.setState({ con: Object.assign({}, this.state.con, part) }); }
  async connect() {
    const con = this.state.con || {}, key = (con.key || '').trim();
    const repo = (Sync.link() ? Sync.link().repo : con.repo == null ? HOME_REPO : con.repo).trim().replace(/^https?:\/\/github\.com\//, '').replace(/(\.git)?\/*$/, '');
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) { this.setCon({ error: 'Write the repository as your-name/starfield-data.' }); return; }
    if (!key) { this.setCon({ error: 'Paste your key first.' }); return; }
    this.setCon({ error: '', busy: true });
    try { await Sync.connect(repo, key); this.setState(Object.assign({ con: null }, this.say('This device is connected'))); }
    catch (e) { this.setCon({ error: TROUBLE[e.kind] || TROUBLE.offline, busy: false }); }
  }

  // ---------- Moving around ----------
  screen() { return this.state.screen || this.props.start || 'home'; }
  top() { if (this.mainEl) this.mainEl.scrollTop = 0; }
  tab(screen) { this.setState({ screen: screen, stack: [], draft: null, sure: false }); this.top(); }
  push(screen, extra) {
    const s = this.state;
    this.setState(Object.assign({ screen: screen, sure: false, stack: s.stack.concat([{ screen: this.screen(), courseId: s.courseId, workId: s.workId }]) }, extra || {}));
    this.top();
  }
  back(extra) {
    const st = this.state.stack.slice();
    const prev = st.pop() || { screen: 'courses' };
    this.setState(Object.assign({ stack: st, sure: false, draft: null }, prev, extra || {}));
    this.top();
  }

  // ---------- Assignments ----------
  toggleWork(id) {
    const d = this.state.data;
    const work = d.work.map((a) => (a.id === id ? Object.assign({}, a, { done: !a.done }) : a));
    const lit = work.some((a) => a.id === id && a.done), n = work.filter((a) => a.done).length;
    // A star cat leaps up when an assignment is finished
    this.commit(Object.assign({}, d, { work: work }), lit ? Object.assign(this.say(n === work.length ? 'Every star is lit!' : 'You caught a star! ' + n + ' of ' + work.length), { cheer: true, party: n === work.length }) : { cheer: false, toast: '' });
  }
  openForm(work, course) {
    const f = work ? Object.assign({ instructions: '', rubric: '' }, work) : { id: null, course: course, name: '', due: '', instructions: '', rubric: '' };
    this.push('form', { form: Object.assign({ error: false }, f) });
  }
  saveWork() {
    const f = this.state.form, d = this.state.data;
    if (!f.name.trim() || !f.due || !f.course) { this.setState({ form: Object.assign({}, f, { error: true }) }); return; }
    const old = d.work.find((a) => a.id === f.id);
    const a = { id: f.id || 'w' + newId(), course: f.course, name: f.name.trim(), due: f.due, instructions: f.instructions, rubric: f.rubric, done: old ? !!old.done : false };
    this.commit(Object.assign({}, d, { work: old ? d.work.map((x) => (x.id === a.id ? a : x)) : d.work.concat([a]) }));
    this.back(this.say('Assignment saved'));
  }
  deleteWork() {
    if (!this.state.sure) { this.setState({ sure: true }); return; }
    const d = this.state.data, id = this.state.form.id;
    this.commit(Object.assign({}, d, { work: d.work.filter((a) => a.id !== id) }));
    const st = this.state.stack.filter((x) => x.screen !== 'assignment');
    const prev = st.pop() || { screen: 'home' };
    this.setState(Object.assign({ stack: st, sure: false }, prev, this.say('Assignment deleted')));
    this.top();
  }

  // ---------- Weekly plan ----------
  changePlan(key, fn) {
    const d = this.state.data;
    const p = d.plans[key] || { topic: '', items: [] };
    const plans = Object.assign({}, d.plans);
    plans[key] = Object.assign({}, p, fn(p));
    this.commit(Object.assign({}, d, { plans: plans }));
  }

  // ---------- Courses ----------
  draftNow() {
    if (this.state.draft !== undefined) return this.state.draft;
    const c = this.props.open && this.state.data.courses.find((x) => x.id === this.props.open);
    return c && this.screen() === 'edit' ? JSON.parse(JSON.stringify(c)) : null;
  }
  editDraft(change) { this.setState({ draft: Object.assign({}, this.draftNow(), change, { error: '' }), sure: false }); }
  saveCourse() {
    const f = this.draftNow(), d = this.state.data;
    const bad = f.slots.some((s) => !s.from || !s.to || mins(s.to) <= mins(s.from));
    if (!f.title.trim() || bad) { this.setState({ draft: Object.assign({}, f, { error: !f.title.trim() ? 'Add a course name to save.' : 'Each class needs an end time after its start time.' }) }); return; }
    const c = Object.assign({}, f, { title: f.title.trim(), short: f.short.trim() || f.title.trim().slice(0, 12), grades: f.grades.filter((g) => g.name.trim()).map((g) => ({ name: g.name.trim(), pct: Number(g.pct) || 0 })) });
    delete c.error;
    const old = d.courses.some((x) => x.id === c.id);
    this.commit(Object.assign({}, d, { courses: old ? d.courses.map((x) => (x.id === c.id ? c : x)) : d.courses.concat([c]) }), Object.assign({ draft: null, sure: false }, this.say('Course saved')));
    this.top();
  }
  deleteCourse() {
    if (!this.state.sure) { this.setState({ sure: true }); return; }
    const id = this.draftNow().id, d = this.state.data, plans = {};
    Object.keys(d.plans).forEach((k) => { if (k.split('|')[1] !== id) plans[k] = d.plans[k]; });
    this.commit({ courses: d.courses.filter((c) => c.id !== id), work: d.work.filter((a) => a.course !== id), plans: plans },
      Object.assign({ draft: null, sure: false, stack: this.state.stack.filter((x) => x.courseId !== id) }, this.say('Course deleted')));
    this.top();
  }
  clearSamples() {
    const d = this.state.data, plans = {};
    Object.keys(d.plans).forEach((k) => { plans[k] = { topic: d.plans[k].topic, items: d.plans[k].items.filter((i) => !i.sample) }; });
    this.commit(Object.assign({}, d, { work: d.work.filter((a) => !a.sample), plans: plans }), this.say('Sample work deleted'));
  }

  // ---------- Everything the screens show ----------
  render() { return this.props.view(this.renderVals()); }
  renderVals() {
    const s = this.state, d = s.data, scr = this.screen(), today = s.today;
    const courseBy = (id) => d.courses.find((c) => c.id === id);
    const openCourse = (id) => () => this.push('course', { courseId: id });
    const whenOf = (c) => {
      if (!c.slots.length) return 'No set class time';
      const same = c.slots.every((x) => x.from === c.slots[0].from && x.to === c.slots[0].to);
      const t = (x) => clock(x.from) + ' to ' + clock(x.to);
      return same ? c.slots.map((x) => WD[x.day]).join(' and ') + ', ' + t(c.slots[0]) : c.slots.map((x) => WD[x.day] + ', ' + t(x)).join('; ');
    };
    const classesOn = (iso) => {
      if (noClass(iso)) return [];
      const k = dayOf(iso), out = [];
      d.courses.forEach((c) => c.slots.forEach((x) => { if (Number(x.day) === k) out.push({ c: c, x: x }); }));
      return out.sort((a, b) => mins(a.x.from) - mins(b.x.from));
    };
    const work = d.work.filter((a) => courseBy(a.course)).map((a) => {
      const c = courseBy(a.course), left = gap(today, a.due), late = !a.done && left < 0;
      return Object.assign({}, a, {
        tone: c.tone, face: palArt(c.pal, 'face'), pic: palArt(c.pal, a.done ? 'happy' : 'awake'), short: c.short, courseTitle: c.title, done: !!a.done, pressed: a.done ? 'true' : 'false',
        checkLabel: 'Mark ' + a.name + ' as ' + (a.done ? 'not completed' : 'completed'),
        dueShort: late ? 'Overdue' : shortD(a.due), dueLong: longD(a.due), lateClass: late ? 'late' : '',
        sub: c.short + (a.sample ? ', sample' : ''), note: a.sample ? 'Sample, not a real due date' : (late ? 'Was due ' + shortD(a.due) : ''),
        countdown: a.done ? 'Completed' : left < 0 ? 'Overdue by ' + -left + (left === -1 ? ' day' : ' days') : left === 0 ? 'Due today' : left === 1 ? 'Due tomorrow' : left + ' days left',
        toggle: () => this.toggleWork(a.id), open: () => this.push('assignment', { workId: a.id, courseId: a.course })
      });
    }).sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
    const todo = work.filter((a) => !a.done);
    const progress = (list) => (list.length ? list.filter((a) => a.done).length + ' of ' + list.length + ' completed' : 'No assignments yet');

    // Home
    const now = new Date(), nowM = now.getHours() * 60 + now.getMinutes();
    const todays = classesOn(today);
    let hero = todays.filter((k) => mins(k.x.to) > nowM), heroDay = today;
    for (let i = 1; !hero.length && i < 200; i++) { heroDay = addDays(today, i); hero = classesOn(heroDay).slice(0, 1); }
    const wait = gap(today, TERM.start);
    const line = wait > 0 ? 'Term starts in ' + wait + (wait === 1 ? ' day' : ' days') + '. Your first class is:'
      : heroDay === today && hero.length ? 'Today you have:'
      : hero.length ? (todays.length ? 'You\'re done for today. ' : 'No classes today. ') + 'Next up:' : 'No more classes this term.';
    const heroClasses = hero.map((k) => ({ title: k.c.title, pic: palArt(k.c.pal), open: openCourse(k.c.id), when: (heroDay === today ? '' : longD(heroDay) + ', ') + clock(k.x.from) + ' to ' + clock(k.x.to) + (k.x.room ? ', ' + k.x.room : '') }));
    const termSky = Object.assign(constellation(work, 440, 150, 421), { label: work.length ? progress(work).replace('completed', 'assignments completed') : 'Your stars appear here when you add assignments.' });

    // Timetable
    const slots = [].concat.apply([], d.courses.map((c) => c.slots.map((x) => ({ c: c, x: x }))));
    const lo = slots.length ? Math.floor(Math.min.apply(null, slots.map((k) => mins(k.x.from))) / 60) : 9;
    const hi = slots.length ? Math.ceil(Math.max.apply(null, slots.map((k) => mins(k.x.to))) / 60) : 17;
    const span = hi - lo, HOUR = 42, TOP = 14;
    const hours = [];
    for (let h = lo; h <= hi; h++) hours.push({ label: String(h), top: (TOP + (h - lo) * HOUR) + 'px' });
    const dayCount = Math.max.apply(null, [4].concat(slots.map((k) => Number(k.x.day)))) + 1;
    const tt = {
      height: (span * HOUR + TOP * 2) + 'px', hours: hours,
      days: WD.slice(0, dayCount).map((name, i) => ({ label: name.slice(0, 3), cls: i === dayOf(today) && !noClass(today) ? 'today' : '', blocks: slots.filter((k) => Number(k.x.day) === i).map((k) => ({
        tone: k.c.tone, short: k.c.short, time: clock(k.x.from) + ' to ' + clock(k.x.to), room: k.x.room, open: openCourse(k.c.id),
        top: (TOP + (mins(k.x.from) / 60 - lo) * HOUR) + 'px', height: Math.max(40, (mins(k.x.to) - mins(k.x.from)) / 60 * HOUR - 2) + 'px' })) })),
      any: d.courses.filter((c) => !c.slots.length).map((c) => ({ short: c.short, tone: c.tone, open: openCourse(c.id) }))
    };
    tt.hasAny = tt.any.length > 0;

    // Courses
    const draft = this.draftNow();
    const courses = d.courses.map((c) => {
      const mine = work.filter((a) => a.course === c.id);
      return Object.assign({}, c, { face: palArt(c.pal, 'face'), pic: palArt(c.pal, moodOf(mine)), when: whenOf(c), progress: progress(mine), sky: constellation(mine, 320, 70, seedOf(c.id)), open: openCourse(c.id), editing: draft && draft.id === c.id ? 'true' : 'false',
        edit: () => { this.setState({ draft: JSON.parse(JSON.stringify(c)), sure: false }); this.top(); } });
    });
    const cur = courses.find((c) => c.id === (s.courseId || this.props.open)) || courses[0];
    const mine = cur ? work.filter((a) => a.course === cur.id) : [];
    const course = Object.assign({ tone: 'pink', pic: 'none', title: '', prof: '', where: '', grades: [], when: '' }, cur, {
      codeLine: cur ? [cur.code, cur.sec ? 'section ' + cur.sec : ''].filter(Boolean).join(', ') : '',
      todo: mine.filter((a) => !a.done), finished: mine.filter((a) => a.done), hasDone: mine.some((a) => a.done), none: !mine.some((a) => !a.done),
      edit: () => this.push('edit', { draft: JSON.parse(JSON.stringify(courseBy(cur.id))) })
    });

    // One assignment
    const w = work.find((a) => a.id === (s.workId || this.props.open)) || work[0];
    const asg = Object.assign({ tone: 'pink', pic: 'none', name: '', courseTitle: '', dueLong: '', pressed: 'false', doneLabel: '' }, w, w ? {
      instrText: w.instructions || 'No instructions yet. Choose Edit to add them.', instrClass: w.instructions ? '' : 'muted',
      rubricText: w.rubric || 'No rubric yet. Choose Edit to add it.', rubricClass: w.rubric ? '' : 'muted',
      doneLabel: w.done ? 'Completed' : 'Mark as completed', sampleNote: w.sample ? 'Sample, not a real due date' : '', edit: () => this.openForm(d.work.find((a) => a.id === w.id))
    } : {});

    // Add or edit an assignment
    const f = s.form || { id: null, course: d.courses[0] ? d.courses[0].id : '', name: '', due: '', instructions: '', rubric: '', error: false };
    const setF = (k) => (e) => { const n = Object.assign({}, f, { error: false }); n[k] = e.target.value; this.setState({ form: n, sure: false }); };
    const af = Object.assign({}, f, { heading: f.id ? 'Edit assignment' : 'Add assignment', isEdit: !!f.id, removeLabel: s.sure ? 'Yes, delete it' : 'Delete assignment',
      setName: setF('name'), setCourse: setF('course'), setDue: setF('due'), setInstructions: setF('instructions'), setRubric: setF('rubric'), save: () => { if (!this.state.form) this.state.form = f; this.saveWork(); }, remove: () => this.deleteWork() });

    // Weekly plan
    const wi = Math.min(14, s.week), W = WEEKS[wi], view = s.view || (this.props.open === 'term' ? 'all' : 'one');
    const rangeOf = (x) => shortD(x.start) + ' to ' + shortD(x.end);
    const inWeek = (x, iso) => iso >= x.start && iso <= x.end;
    const collegeIn = (x) => COLLEGE.filter((c) => c.date <= x.end && (c.end || c.date) >= x.start);
    const goWeek = (i) => () => this.setState({ week: Math.max(0, Math.min(14, i)), view: 'one' });
    const plans = d.courses.map((c) => {
      const key = W.start + '|' + c.id, p = d.plans[key] || { topic: '', items: [] };
      const meet = c.slots.map((x) => ({ x: x, iso: addDays(W.start, Number(x.day)) })).sort((a, b) => (a.iso < b.iso ? -1 : 1));
      const on = meet.filter((k) => !noClass(k.iso));
      const dkey = key, dueHere = work.filter((a) => a.course === c.id && inWeek(W, a.due));
      return {
        tone: c.tone, pic: palArt(c.pal, moodOf(dueHere.concat(p.items))), short: c.short, topic: p.topic,
        when: !c.slots.length ? 'Any time this week' : !on.length ? 'No class this week' : on.map((k) => WD[k.x.day].slice(0, 3) + ' ' + shortD(k.iso) + ', ' + clock(k.x.from)).join(' and '),
        setTopic: (e) => { const v = e.target.value; this.changePlan(key, () => ({ topic: v })); },
        due: dueHere,
        items: p.items.map((t, i) => ({ text: t.text, cls: t.done ? 'struck' : '', pressed: t.done ? 'true' : 'false', checkLabel: 'Mark ' + t.text + ' as ' + (t.done ? 'not completed' : 'completed'), removeLabel: 'Remove ' + t.text,
          toggle: () => this.changePlan(key, (q) => ({ items: q.items.map((y, j) => (j === i ? Object.assign({}, y, { done: !y.done }) : y)) })),
          remove: () => this.changePlan(key, (q) => ({ items: q.items.filter((y, j) => j !== i) })) })),
        draft: s.drafts[dkey] || '', addLabel: 'Add something to do for ' + c.short,
        setDraft: (e) => { const n = Object.assign({}, this.state.drafts); n[dkey] = e.target.value; this.setState({ drafts: n }); },
        add: (e) => {
          if (e && e.preventDefault) e.preventDefault();
          const t = (this.state.drafts[dkey] || '').trim(); if (!t) return;
          const n = Object.assign({}, this.state.drafts); n[dkey] = ''; this.setState({ drafts: n });
          this.changePlan(key, (q) => ({ items: q.items.concat([{ id: newId(), text: t, done: false }]) }));
        }
      };
    });
    const wk = {
      one: view === 'one', all: view === 'all', oneOn: view === 'one' ? 'true' : 'false', allOn: view === 'all' ? 'true' : 'false',
      showOne: () => this.setState({ view: 'one' }), showAll: () => this.setState({ view: 'all' }),
      list: WEEKS.map((x, i) => ({ label: x.brk ? '–' : x.label, start: shortD(x.start), aria: x.title + ', ' + rangeOf(x), on: i === wi ? 'true' : 'false', pick: goWeek(i) })),
      title: W.title, range: rangeOf(W), prev: goWeek(wi - 1), next: goWeek(wi + 1), plans: plans,
      dates: collegeIn(W).map((c) => ({ when: shortD(c.date) + (c.end ? ' to ' + shortD(c.end) : ''), name: c.name })), hasDates: collegeIn(W).length > 0,
      term: WEEKS.map((x, i) => {
        const items = collegeIn(x).map((c) => ({ tone: '', cls: '', text: c.name + ', ' + shortD(c.date) }))
          .concat([].concat.apply([], d.courses.map((c) => {
            const p = d.plans[x.start + '|' + c.id] || { topic: '', items: [] };
            return (p.topic ? [{ tone: c.tone, cls: '', text: c.short + ': ' + p.topic }] : [])
              .concat(work.filter((a) => a.course === c.id && inWeek(x, a.due)).map((a) => ({ tone: c.tone, cls: a.done ? 'struck' : '', text: c.short + ': ' + a.name + ', due ' + shortD(a.due) })))
              .concat(p.items.map((t) => ({ tone: c.tone, cls: t.done ? 'struck' : '', text: c.short + ': ' + t.text })));
          })));
        return { title: x.title, range: rangeOf(x), items: items, empty: !items.length, open: () => { this.setState({ week: i, view: 'one' }); this.top(); } };
      })
    };

    // Calendar
    const ym = s.month.split('-').map(Number), firstIso = s.month + '-01', count = new Date(ym[0], ym[1], 0).getDate();
    const moveMonth = (n) => () => { const m = new Date(ym[0], ym[1] - 1 + n, 1), iso = toIso(m); this.setState({ month: iso.slice(0, 7), day: iso.slice(0, 7) === TERM.start.slice(0, 7) ? TERM.start : iso }); };
    const blanks = []; for (let i = 0; i < dayOf(firstIso); i++) blanks.push({ i: i });
    const days = [];
    for (let n = 1; n <= count; n++) {
      const iso = s.month + '-' + pad(n), cl = classesOn(iso), du = work.filter((a) => a.due === iso), co = datesOn(iso);
      days.push({ num: n, cls: iso === today ? 'today' : '', on: iso === s.day ? 'true' : 'false', pick: () => this.setState({ day: iso }),
        aria: longD(iso) + (cl.length ? ', ' + cl.length + (cl.length > 1 ? ' classes' : ' class') : '') + (du.length ? ', ' + du.length + ' due' : '') + co.map((c) => ', ' + c.name).join(''),
        marks: co.map((c) => ({ cls: 'college', text: c.name })).concat(du.map((a) => ({ cls: 'due ' + a.tone, text: a.name })), cl.map((k) => ({ cls: 'cls ' + k.c.tone, text: clock(k.x.from) + ' ' + k.c.short }))).slice(0, 4) });
    }
    const items = work.filter((a) => a.due === s.day).map((a) => ({ face: a.face, title: a.name, sub: (a.done ? 'Completed, ' : 'Due, ') + a.sub, open: a.open }))
      .concat(classesOn(s.day).map((k) => ({ face: palArt(k.c.pal, 'face'), title: k.c.title, sub: clock(k.x.from) + ' to ' + clock(k.x.to) + (k.x.room ? ', ' + k.x.room : ''), open: openCourse(k.c.id) })));
    const notes = datesOn(s.day);
    const cal = { label: ML[ym[1] - 1] + ' ' + ym[0], prev: moveMonth(-1), next: moveMonth(1), dow: WD.map((x) => ({ label: x.slice(0, 3) })), blanks: blanks, days: days, dayLabel: longD(s.day), items: items, notes: notes, empty: !items.length && !notes.length };

    // Edit courses
    const g = draft || { id: '', title: '', short: '', prof: '', code: '', where: '', pal: 'nova', tone: 'pink', slots: [], grades: [], error: '' };
    const setG = (k) => (e) => { const ch = {}; ch[k] = e.target.value; this.editDraft(ch); };
    const setRow = (list, i, k, num) => (e) => { const v = num ? Number(e.target.value) : e.target.value, ch = {}; ch[list] = g[list].map((x, j) => { if (j !== i) return x; const y = Object.assign({}, x); y[k] = v; return y; }); this.editDraft(ch); };
    const cut = (list, i) => () => { const ch = {}; ch[list] = g[list].filter((x, j) => j !== i); this.editDraft(ch); };
    const sum = g.grades.reduce((t, x) => t + (Number(x.pct) || 0), 0);
    const exists = d.courses.some((c) => c.id === g.id);
    const nWork = d.work.filter((a) => a.course === g.id).length;
    const ed = {
      heading: 'Edit courses', editing: draft ? 'true' : 'false', open: !!draft, idle: !draft,
      back: () => { if (draft && this.state.stack.length && this.state.stack[this.state.stack.length - 1].screen === 'courses') { this.setState({ draft: null, sure: false }); this.top(); } else this.back(); },
      title: g.title, short: g.short, prof: g.prof, code: g.code, where: g.where,
      set: { title: setG('title'), short: setG('short'), prof: setG('prof'), code: setG('code'), where: setG('where') },
      pals: Object.keys(PALS).map((p) => ({ name: nameOf(p), face: palArt(p, 'face'), on: g.pal === p ? 'true' : 'false', pick: () => this.editDraft({ pal: p }) })),
      tones: TONES.map((t) => ({ id: t, name: nameOf(t), on: g.tone === t ? 'true' : 'false', pick: () => this.editDraft({ tone: t }) })),
      slots: g.slots.map((x, i) => ({ day: String(x.day), from: x.from, to: x.to, room: x.room, setDay: setRow('slots', i, 'day', true), setFrom: setRow('slots', i, 'from'), setTo: setRow('slots', i, 'to'), setRoom: setRow('slots', i, 'room'), remove: cut('slots', i) })), noSlots: !g.slots.length,
      addSlot: () => this.editDraft({ slots: g.slots.concat([{ day: 0, from: '09:00', to: '12:00', room: '' }]) }),
      grades: g.grades.map((x, i) => ({ name: x.name, pct: x.pct, setName: setRow('grades', i, 'name'), setPct: setRow('grades', i, 'pct'), remove: cut('grades', i) })),
      addGrade: () => this.editDraft({ grades: g.grades.concat([{ name: '', pct: '' }]) }),
      total: sum === 100 ? 'Total: 100%' : 'Total: ' + sum + '%. It usually adds up to 100%.', totalClass: sum === 100 ? 'muted' : 'late',
      hasError: !!g.error, error: g.error || '', canDelete: exists,
      removeLabel: s.sure ? 'Yes, delete it' + (nWork ? ' and its ' + nWork + (nWork === 1 ? ' assignment' : ' assignments') : '') : 'Delete course',
      save: () => this.saveCourse(), remove: () => this.deleteCourse(), cancel: () => { this.setState({ draft: null, sure: false }); this.top(); },
      addCourse: () => { const free = (list, k) => list.find((x) => !d.courses.some((c) => c[k] === x)) || list[d.courses.length % list.length]; this.setState({ draft: { id: 'c' + newId(), pal: free(Object.keys(PALS), 'pal'), tone: free(TONES, 'tone'), code: '', sec: '', title: '', short: '', prof: '', where: '', late: false, slots: [], grades: [] }, sure: false }); this.top(); },
      hasSamples: d.work.some((a) => a.sample), clearSamples: () => this.clearSamples()
    };

    const at = (name) => (name ? 'page' : 'false');
    const link = Sync.link(), con = s.con || {};
    return {
      mainRef: this.mainRef, skyName: scr === 'home' || scr === 'courses' ? 'galaxy' : 'drift',
      is: { home: scr === 'home', courses: scr === 'courses', course: scr === 'course', assignment: scr === 'assignment', form: scr === 'form', week: scr === 'week', calendar: scr === 'calendar', edit: scr === 'edit', sync: scr === 'sync' },
      cur: { home: at(scr === 'home'), calendar: at(scr === 'calendar'), week: at(scr === 'week'), courses: at(['courses', 'course', 'assignment', 'form', 'edit'].indexOf(scr) >= 0) },
      go: { home: () => this.tab('home'), calendar: () => this.tab('calendar'), week: () => this.tab('week'), courses: () => this.tab('courses'), edit: () => this.push('edit', { draft: null }), sync: () => { if (scr !== 'sync') this.push('sync', { con: null }); } },
      back: () => this.back(), addAssignment: () => this.openForm(null, scr === 'course' && cur ? cur.id : (d.courses[0] || {}).id),
      todayLabel: longD(today), todayLine: heroClasses.length ? line : line.replace(/ Your (first|next) class is:$/, ''),
      syncText: SYNC[s.sync] || SYNC.checking, syncDot: s.sync === 'synced' ? 'synced' : !s.sync || s.sync === 'checking' || s.sync === 'waiting' ? '' : 'offline',
      sy: {
        on: !!link, off: !link, repo: link ? link.repo : con.repo == null ? HOME_REPO : con.repo, key: con.key || '', keyPage: KEY_PAGE,
        setRepo: (e) => this.setCon({ repo: e.target.value }), setKey: (e) => this.setCon({ key: e.target.value }),
        connect: (e) => { e.preventDefault(); if (!con.busy) this.connect(); }, connectClass: link ? 'btn quiet' : 'btn', connectLabel: con.busy ? 'Checking' : link ? 'Use this key' : 'Connect',
        hasError: !!con.error, error: con.error || '', hasTrouble: !!link && !!TROUBLE[s.sync], trouble: TROUBLE[s.sync] || '',
        now: () => { this.setState({ sync: 'checking' }); Sync.now(); }, disconnect: () => { Sync.disconnect(); this.setState(Object.assign({ con: null }, this.say('Disconnected. Your planner is still on this device'))); }
      },
      heroClasses: heroClasses, termSky: termSky,
      dueSoon: todo.slice(0, 4), noDueSoon: !todo.length,
      collegeSoon: COLLEGE.filter((c) => (c.end || c.date) >= today).slice(0, 4).map((c) => ({ name: c.name, when: shortD(c.date) })),
      tt: tt, courses: courses, noCourses: !courses.length, course: course, asg: asg, af: af, wk: wk, cal: cal, ed: ed,
      art: { gazer: art(SCENES.gazer), snooze: palArt('snooze', 'sleepy'), luna: palArt('luna', 'sleepy'), scout: palArt('scout'), nimbus: palArt('nimbus', todo.length ? 'awake' : work.length ? 'happy' : 'sleepy'), biscuit: palArt('biscuit', 'happy') }, cheerPic: art(s.party ? SCENES.party : SCENES.catch),
      hasToast: !!s.toast, toast: s.toast, cheer: !!s.cheer, toastClass: s.cheer ? 'cheer' : ''
    };
  }
}

// ---------- Start ----------
fetch('screens.html').then((r) => r.text()).then((src) => {
  preact.render(preact.h(Planner, { view: Screens.load(src) }), document.getElementById('app'));
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
