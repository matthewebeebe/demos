/* Tiny template runtime: runs a design prototype's markup (sc-if, sc-for, {{ }}) and its Component class
   without the design canvas. Shared by the desktop demos (Compa, Cohart). SVG subtrees are live, so
   attributes like d="{{x.icon}}" update. */
(function () {
  let uid = 0;
  const HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  const whole = (v) => { const m = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/.exec(v); return m ? m[1] : null; };
  function compile(node, inSvg) {
    if (node.nodeType === 3) {
      const text = node.nodeValue;
      if (!text.trim()) return null;
      return { id: ++uid, kind: 'text', text: text, dyn: text.indexOf('{{') >= 0 };
    }
    if (node.nodeType !== 1) return null;
    const tag = (inSvg || node.localName === 'svg') ? node.localName : node.tagName.toLowerCase();
    const svg = inSvg || tag === 'svg';
    const kids = () => Array.from(node.childNodes).map((c) => compile(c, svg)).filter(Boolean);
    if (tag === 'sc-if') return { id: ++uid, kind: 'if', path: whole(node.getAttribute('value')), kids: kids() };
    if (tag === 'sc-for') return { id: ++uid, kind: 'for', path: whole(node.getAttribute('list')), as: node.getAttribute('as'), kids: kids() };
    const t = { id: ++uid, kind: 'el', tag: tag, ns: svg, stat: [], dyn: [], ev: [], kids: kids() };
    Array.from(node.attributes).forEach((a) => {
      if (a.name.indexOf('hint-') === 0) return;
      const w = whole(a.value);
      if (a.name.indexOf('on') === 0 && w) t.ev.push([a.name.slice(2) === 'change' ? 'input' : a.name.slice(2), w]);
      else if (a.value.indexOf('{{') >= 0) t.dyn.push([a.name, a.value, w]);
      else t.stat.push([a.name, a.value]);
    });
    return t;
  }
  function look(scope, path) {
    if (path === 'true') return true;
    if (path === 'false') return false;
    const parts = path.split('.');
    let s = scope, v;
    while (s && !(parts[0] in s.vars)) s = s.up;
    if (!s) return undefined;
    v = s.vars[parts[0]];
    for (let i = 1; i < parts.length && v != null; i++) v = v[parts[i]];
    return v;
  }
  const fill = (str, scope) => str.replace(HOLE, (m, p) => { const v = look(scope, p); return v == null ? '' : String(v); });
  // template → flat list of virtual nodes, each keyed by where it came from (so elements keep their identity)
  function expand(list, scope, pre, out) {
    list.forEach((t) => {
      const key = pre + t.id;
      if (t.kind === 'if') { if (look(scope, t.path)) expand(t.kids, scope, key + '/', out); return; }
      if (t.kind === 'for') {
        const arr = look(scope, t.path) || [];
        arr.forEach((item, i) => { const vars = { $index: i }; vars[t.as] = item; expand(t.kids, { vars: vars, up: scope }, key + '[' + i + ']/', out); });
        return;
      }
      if (t.kind === 'text') { out.push({ key: key, t: t, text: t.dyn ? fill(t.text, scope) : t.text }); return; }
      if (t.kind === 'static') { out.push({ key: key, t: t }); return; }
      const v = { key: key, t: t, attrs: {}, ev: {}, kids: [] };
      t.dyn.forEach((d) => { v.attrs[d[0]] = d[2] ? look(scope, d[2]) : fill(d[1], scope); });
      t.ev.forEach((e) => { v.ev[e[0]] = look(scope, e[1]); });
      expand(t.kids, scope, '', v.kids);
      out.push(v);
    });
    return out;
  }
  function styleMap(str) {
    const m = {};
    String(str || '').split(';').forEach((d) => { const i = d.indexOf(':'); if (i > 0) m[d.slice(0, i).trim()] = d.slice(i + 1).trim(); });
    return m;
  }
  function setAttr(el, name, val, old) {
    if (name === 'style') {
      const a = styleMap(old), b = styleMap(val);
      Object.keys(a).forEach((k) => { if (!(k in b)) el.style.removeProperty(k); });
      Object.keys(b).forEach((k) => { if (a[k] !== b[k]) el.style.setProperty(k, b[k]); });
    } else if (name === 'class') el.setAttribute('class', val || '');
    else if (name === 'value') { if (el.value !== String(val == null ? '' : val)) el.value = val == null ? '' : val; }
    else if (val == null || val === false) el.removeAttribute(name);
    else el.setAttribute(name, String(val));
  }
  function dispatch(e) { const h = e.currentTarget.__h && e.currentTarget.__h[e.type]; if (typeof h === 'function') h(e); }
  function create(v) {
    const t = v.t;
    if (t.kind === 'text') return document.createTextNode(v.text);
    if (t.kind === 'static') return t.node.cloneNode(true);
    const el = t.ns ? document.createElementNS('http://www.w3.org/2000/svg', t.tag) : document.createElement(t.tag);
    t.stat.forEach((a) => { if (a[0] === 'style') el.style.cssText = a[1]; else el.setAttribute(a[0], a[1]); });
    el.__h = {};
    t.ev.forEach((e) => el.addEventListener(e[0], dispatch));
    Object.keys(v.attrs).forEach((k) => setAttr(el, k, v.attrs[k], k === 'style' ? '' : undefined));
    el.__h = v.ev;
    sync(el, [], v.kids);
    return el;
  }
  function update(el, a, b) {
    const t = b.t;
    if (t.kind === 'text') { if (a.text !== b.text) el.nodeValue = b.text; return; }
    if (t.kind === 'static') return;
    Object.keys(b.attrs).forEach((k) => { if (a.attrs[k] !== b.attrs[k] || k === 'value') setAttr(el, k, b.attrs[k], a.attrs[k]); });
    el.__h = b.ev;
    sync(el, a.kids, b.kids);
  }
  function sync(parent, olds, news) {
    const byKey = {};
    olds.forEach((o) => { byKey[o.key] = o; });
    news.forEach((n) => {
      const o = byKey[n.key];
      if (o) { n.dom = o.dom; delete byKey[n.key]; update(n.dom, o, n); } else n.dom = create(n);
    });
    Object.keys(byKey).forEach((k) => { const d = byKey[k].dom; if (d.parentNode === parent) parent.removeChild(d); });
    let ref = parent.firstChild;
    news.forEach((n) => { if (n.dom === ref) ref = ref.nextSibling; else parent.insertBefore(n.dom, ref); });
  }
  class DCLogic {
    constructor() { this.props = {}; this.state = {}; this.__tree = []; this.__busy = false; this.__dirty = false; }
    setState(p) { this.state = Object.assign({}, this.state, p); this.__render(); }
    forceUpdate() { this.__render(); }
    __render() {
      if (this.__busy) { this.__dirty = true; return; }
      this.__busy = true;
      do {
        this.__dirty = false;
        const next = expand(this.__tpl, { vars: this.renderVals(), up: null }, '', []);
        sync(this.__host, this.__tree, next);
        this.__tree = next;
        if (this.__mounted && this.componentDidUpdate) this.componentDidUpdate();
      } while (this.__dirty);
      this.__busy = false;
    }
  }
  window.DCLogic = DCLogic;
  window.mountPrototype = function (Component, tplEl, host) {
    const c = new Component();
    c.__tpl = Array.from(tplEl.content.childNodes).map((n) => compile(n, false)).filter(Boolean);
    c.__host = host;
    c.__render();
    c.__mounted = true;
    if (c.componentDidMount) c.componentDidMount();
    return c;
  };
})();

