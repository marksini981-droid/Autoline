/* AutoLine – mali pokretač stranica (bez spoljnih biblioteka). */
(function () {
  'use strict';
  var SVG = 'http://www.w3.org/2000/svg';
  var REG = {};
  var queue = [];
  var pending = false;

  function DCLogic(props) { this.props = props || {}; this.state = this.state || {}; }
  DCLogic.prototype.setState = function (p, cb) {
    var n = typeof p === 'function' ? p(this.state, this.props) : p;
    if (n) this.state = Object.assign({}, this.state, n);
    schedule(this);
    if (cb) Promise.resolve().then(cb);
  };
  DCLogic.prototype.forceUpdate = function (cb) { schedule(this); if (cb) Promise.resolve().then(cb); };
  window.DCLogic = DCLogic;

  function schedule(inst) {
    if (!inst.__host) return;
    if (queue.indexOf(inst) < 0) queue.push(inst);
    if (!pending) { pending = true; Promise.resolve().then(flush); }
  }
  function flush() {
    pending = false;
    var q = queue; queue = [];
    q.forEach(function (inst) { if (inst.__host && inst.__host.isConnected) render(inst); });
  }

  /* ---------- izrazi ---------- */
  var WHOLE = /^\s*\{\{\s*([^}]*?)\s*\}\}\s*$/;
  var ANY = /\{\{\s*([^}]*?)\s*\}\}/g;
  function lookup(path, scope) {
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (path === 'undefined' || path === '') return undefined;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    var q = path.match(/^(['"])(.*)\1$/); if (q) return q[2];
    var parts = path.split('.'), v = scope;
    for (var i = 0; i < parts.length; i++) {
      if (v == null) return undefined;
      v = v[parts[i]];
    }
    return v;
  }
  function str(v) { return v == null || v === false ? '' : String(v); }
  function evalAttr(raw, scope) {
    var m = raw.match(WHOLE);
    if (m) return lookup(m[1], scope);
    if (raw.indexOf('{{') < 0) return raw;
    return raw.replace(ANY, function (_, p) { return str(lookup(p, scope)); });
  }

  /* ---------- gradnja ---------- */
  function camel(s) { return s.replace(/-([a-z])/g, function (_, c) { return c.toUpperCase(); }); }

  function build(node, scope, inSvg, out) {
    if (typeof node === 'string') {
      if (node.indexOf('{{') < 0) { out.push(document.createTextNode(node)); return; }
      var m = node.match(WHOLE);
      out.push(document.createTextNode(m ? str(lookup(m[1], scope)) : node.replace(ANY, function (_, p) { return str(lookup(p, scope)); })));
      return;
    }
    var tag = node[0], attrs = node[1], kids = node[2];
    if (tag === 'sc-if') {
      if (evalAttr(attrs.value || '', scope)) kids.forEach(function (k) { build(k, scope, inSvg, out); });
      return;
    }
    if (tag === 'sc-for') {
      var list = evalAttr(attrs.list || '', scope) || [];
      var as = attrs.as || 'item';
      Array.prototype.forEach.call(list, function (item, i) {
        var s = Object.create(scope); s[as] = item; s.$index = i;
        kids.forEach(function (k) { build(k, s, inSvg, out); });
      });
      return;
    }
    if (tag === 'dc-import') {
      var props = {};
      Object.keys(attrs).forEach(function (a) {
        if (a === 'name' || a.indexOf('hint-') === 0) return;
        props[camel(a)] = evalAttr(attrs[a], scope);
      });
      var hostEl = document.createElement('div');
      hostEl.style.display = 'contents';
      hostEl.__dci = { name: attrs.name, props: props };
      out.push(hostEl);
      return;
    }
    var svg = inSvg || tag === 'svg';
    var el = svg ? document.createElementNS(SVG, tag) : document.createElement(tag);
    var ev = null, props2 = null;
    Object.keys(attrs).forEach(function (a) {
      var raw = attrs[a];
      var low = a.toLowerCase();
      if (low.length > 2 && low.indexOf('on') === 0 && raw.indexOf('{{') >= 0) {
        var fn = evalAttr(raw, scope);
        if (typeof fn === 'function') { ev = ev || {}; ev[low.slice(2)] = fn; }
        return;
      }
      var v = evalAttr(raw, scope);
      if (!svg && (low === 'value' || low === 'checked' || low === 'selected') && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA' || el.tagName === 'OPTION')) {
        props2 = props2 || {}; props2[low] = v;
        if (low === 'value' && el.tagName === 'OPTION') el.setAttribute('value', str(v));
        return;
      }
      if (v === false || v == null) return;
      if (v === true) v = '';
      if (typeof v === 'function' || typeof v === 'object') return;
      el.setAttribute(a, String(v));
    });
    var ch = [];
    kids.forEach(function (k) { build(k, scope, svg && tag !== 'foreignObject', ch); });
    ch.forEach(function (c) { el.appendChild(c); });
    el.__ev = ev;
    el.__p = props2;
    out.push(el);
  }

  /* ---------- usklađivanje ---------- */
  function applyProps(el) {
    var p = el.__p;
    if (!p) return;
    if ('value' in p && el.tagName !== 'OPTION') { var sv = str(p.value); if (el.value !== sv) el.value = sv; }
    if ('checked' in p) el.checked = !!p.checked;
    if ('selected' in p) el.selected = !!p.selected;
  }
  function sameKind(a, b) {
    if (a.nodeType !== b.nodeType) return false;
    if (a.nodeType === 3) return true;
    if (a.nodeName !== b.nodeName) return false;
    if (a.__dci || b.__dci) return !!(a.__dci && b.__dci && a.__dci.name === b.__dci.name);
    return true;
  }
  function morphChildren(parent, newKids) {
    var old = Array.prototype.slice.call(parent.childNodes);
    var i;
    for (i = 0; i < newKids.length; i++) {
      var n = newKids[i], o = old[i];
      if (!o) { parent.appendChild(n); mountTree(n); applyTree(n); continue; }
      if (!sameKind(o, n)) { unmountTree(o); parent.replaceChild(n, o); mountTree(n); applyTree(n); continue; }
      morph(o, n);
    }
    for (; i < old.length; i++) { unmountTree(old[i]); parent.removeChild(old[i]); }
  }
  function morph(o, n) {
    if (o.nodeType === 3) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
    if (o.__dci) {
      var inst = o.__inst;
      o.__dci = n.__dci;
      if (inst) { inst.props = n.__dci.props; render(inst); }
      return;
    }
    var oa = o.attributes, na = n.attributes, j;
    for (j = oa.length - 1; j >= 0; j--) { var nm = oa[j].name; if (!n.hasAttribute(nm)) o.removeAttribute(nm); }
    for (j = 0; j < na.length; j++) { if (o.getAttribute(na[j].name) !== na[j].value) o.setAttribute(na[j].name, na[j].value); }
    o.__ev = n.__ev;
    o.__p = n.__p;
    morphChildren(o, Array.prototype.slice.call(n.childNodes));
    applyProps(o);
  }
  function applyTree(n) {
    if (n.nodeType !== 1) return;
    if (n.querySelectorAll) Array.prototype.forEach.call(n.querySelectorAll('input,select,textarea,option'), applyProps);
    applyProps(n);
  }
  function hostsIn(n) {
    if (n.nodeType !== 1) return [];
    var r = [];
    if (n.__dci) r.push(n);
    var all = n.getElementsByTagName('div');
    for (var i = 0; i < all.length; i++) if (all[i].__dci) r.push(all[i]);
    return r;
  }
  function mountTree(n) {
    hostsIn(n).forEach(function (h) { if (!h.__inst) mountComponent(h.__dci.name, h, h.__dci.props); });
  }
  function unmountTree(n) {
    hostsIn(n).forEach(function (h) {
      var inst = h.__inst;
      if (inst) { if (inst.componentWillUnmount) try { inst.componentWillUnmount(); } catch (e) { console.error(e); } inst.__host = null; h.__inst = null; }
    });
  }

  function render(inst) {
    var def = REG[inst.__name];
    var vals;
    try { vals = inst.renderVals ? inst.renderVals() || {} : {}; } catch (e) { console.error(inst.__name, e); return; }
    var out = [];
    def.tree.forEach(function (k) { build(k, vals, false, out); });
    var prev = inst.__prevState;
    morphChildren(inst.__host, out);
    inst.__prevState = inst.state;
    if (inst.__mounted && inst.componentDidUpdate) try { inst.componentDidUpdate(inst.__prevProps || inst.props, prev || inst.state); } catch (e) { console.error(e); }
  }

  function mountComponent(name, host, props) {
    var def = REG[name];
    if (!def) { console.warn('Nema komponente', name); return null; }
    var inst = new def.Cls(props || {});
    inst.props = props || {};
    if (!inst.state) inst.state = {};
    inst.__name = name; inst.__host = host; host.__inst = inst;
    render(inst);
    inst.__mounted = true;
    if (inst.componentDidMount) try { inst.componentDidMount(); } catch (e) { console.error(e); }
    return inst;
  }

  /* ---------- događaji (delegirano, kao React) ---------- */
  function wrap(e, cur) {
    return {
      type: e.type, target: e.target, currentTarget: cur, nativeEvent: e,
      key: e.key, keyCode: e.keyCode, shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, metaKey: e.metaKey, altKey: e.altKey,
      clientX: e.clientX, clientY: e.clientY, button: e.button, detail: e.detail,
      preventDefault: function () { e.preventDefault(); },
      stopPropagation: function () { e.stopPropagation(); this.__stop = true; },
      persist: function () {}
    };
  }
  function textLike(el) {
    if (el.tagName === 'TEXTAREA') return true;
    if (el.tagName !== 'INPUT') return false;
    var t = (el.type || 'text').toLowerCase();
    return t !== 'checkbox' && t !== 'radio' && t !== 'file';
  }
  function dispatch(e, names) {
    var el = e.target;
    while (el && el !== document) {
      var ev = el.__ev;
      if (ev) {
        for (var i = 0; i < names.length; i++) {
          var fn = ev[names[i]];
          if (fn) { var w = wrap(e, el); fn(w); if (w.__stop) return; }
        }
      }
      el = el.parentNode;
    }
  }
  ['click', 'submit', 'keydown', 'keyup', 'focus', 'blur', 'mouseenter', 'mouseleave', 'pointerdown', 'pointerup'].forEach(function (t) {
    document.addEventListener(t, function (e) { dispatch(e, [t]); }, t === 'focus' || t === 'blur' || t === 'mouseenter' || t === 'mouseleave');
  });
  document.addEventListener('input', function (e) {
    var names = ['input'];
    if (textLike(e.target)) names.push('change');
    dispatch(e, names);
  });
  document.addEventListener('change', function (e) {
    if (!textLike(e.target)) dispatch(e, ['change']);
  });

  window.DC = {
    def: function (name, tree, factory) { REG[name] = { tree: tree, Cls: factory(DCLogic) }; },
    mount: function (name, el) { return mountComponent(name, el, {}); }
  };
})();
