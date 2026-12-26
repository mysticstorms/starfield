// Turns screens.html into what you see. You rarely need to touch this file.
// In screens.html:  {{ name }} shows a value,  <if value="{{ x }}"> shows a part only when x is true,
// and <for list="{{ items }}" as="item"> repeats a part for each item.
(function () {
  const VOID = { input: 1, br: 1, img: 1, hr: 1 };
  const entity = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&nbsp;/g, '\u00a0');

  // 1. Read the markup into a tree
  function parse(src) {
    const root = { tag: 'root', attrs: [], kids: [] }, stack = [root];
    const re = /<!--[\s\S]*?-->|<\/([\w-]+)\s*>|<([\w-]+)((?:\s+[\w:-]+(?:="[^"]*")?)*)\s*(\/?)>|[^<]+/g;
    let m;
    while ((m = re.exec(src))) {
      const top = stack[stack.length - 1];
      if (m[1]) {
        if (top.tag !== m[1]) throw new Error('screens.html: </' + m[1] + '> closes <' + top.tag + '>');
        stack.pop();
      } else if (m[2]) {
        const node = { tag: m[2], attrs: [], kids: [] };
        (m[3].match(/[\w:-]+(?:="[^"]*")?/g) || []).forEach((a) => { const i = a.indexOf('='); node.attrs.push(i < 0 ? [a, true] : [a.slice(0, i), text(entity(a.slice(i + 2, -1)))]); });
        top.kids.push(node);
        if (!m[4] && !VOID[m[2]]) stack.push(node);
      } else if (m[0].slice(0, 4) !== '<!--') {
        if (/\S/.test(m[0]) || m[0].indexOf('\n') < 0) top.kids.push({ text: text(entity(m[0])) });
      }
    }
    if (stack.length > 1) throw new Error('screens.html: <' + stack.pop().tag + '> is never closed');
    return root.kids;
  }

  // 2. Text with {{ holes }} becomes a small function that looks the values up
  function text(s) {
    const parts = s.split(/\{\{\s*([\w.]+)\s*\}\}/);
    if (parts.length === 1) return () => s;
    const get = (path) => { const keys = path.split('.'); return (scope) => path === 'true' ? true : path === 'false' ? false : keys.reduce((o, k) => (o == null ? undefined : o[k]), scope); };
    const fns = parts.map((p, i) => (i % 2 ? get(p) : () => p));
    if (parts.length === 3 && !parts[0] && !parts[2]) return fns[1];
    return (scope) => fns.map((f) => { const v = f(scope); return v == null ? '' : v; }).join('');
  }

  // 3. Draw the tree with the current values
  const h = preact.h, NAMES = { onChange: 'onInput' };
  function draw(kids, scope) {
    return kids.map((n) => {
      if (n.text) { const v = n.text(scope); return v == null || v === false ? '' : typeof v === 'number' ? String(v) : v; }
      const at = (k) => { const a = n.attrs.find((x) => x[0] === k); return a && (a[1] === true ? true : a[1](scope)); };
      if (n.tag === 'if') return at('value') ? h(preact.Fragment, null, draw(n.kids, scope)) : null;
      if (n.tag === 'for') return h(preact.Fragment, null, (at('list') || []).map((item) => { const s = Object.create(scope); s[at('as')] = item; return h(preact.Fragment, null, draw(n.kids, s)); }));
      const props = {};
      n.attrs.forEach((a) => { props[NAMES[a[0]] || a[0]] = a[1] === true ? true : a[1](scope); });
      return h(n.tag, props, draw(n.kids, scope));
    });
  }
  window.Screens = { load: (src) => { const tree = parse(src); return (values) => draw(tree, values); }, parse: parse };
})();
