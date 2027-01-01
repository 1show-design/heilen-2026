/* 하일렌 오른쪽 아래 상담 단추 — AI 상담 창. 적은 말은 저장하지도 보내지도 않습니다. */
(function () {
  'use strict';

  /* ── 찾기: 화면과 떨어져 있어 node 에서도 부를 수 있습니다 ── */
  function squeeze(s) { return String(s || '').normalize('NFC').toLowerCase().replace(/한\s*박/g, '1박').replace(/[^0-9a-z가-힣.]/g, '').replace(/\.(?!\d)/g, '').replace(/실비용/g, '실_비용'); }
  function has(text, phrase) {
    return phrase.split(' ').every(function (p) { p = squeeze(p); return p && text.indexOf(p) >= 0; });
  }
  function grams(s) { var o = {}, i; for (i = 0; i < s.length - 1; i++) o[s.substr(i, 2)] = 1; return o; }
  function overlap(a, b) {
    var ga = grams(a), gb = grams(b), n = 0, ka = Object.keys(ga), kb = Object.keys(gb);
    if (!ka.length || !kb.length) return 0;
    ka.forEach(function (k) { if (gb[k]) n++; });
    return 2 * n / (ka.length + kb.length);
  }
  function find(question, data) {
    var t = squeeze(question), i, j, b;
    if (!t) return { type: 'empty' };
    for (i = 0; i < data.items.length; i++) if (squeeze(data.items[i].q) === t) return { type: 'answer', item: data.items[i], score: 99, others: [] };
    for (i = 0; i < data.blocked.length; i++) {
      b = data.blocked[i];
      for (j = 0; j < b.words.length; j++) if (has(t, b.words[j])) return { type: 'blocked', block: b, by: b.words[j] };
      if (b.pattern && new RegExp(b.pattern).test(t)) return { type: 'blocked', block: b, by: 'pattern' };
    }
    for (i = 0; i < data.items.length; i++) if (data.items[i].first && new RegExp(data.items[i].first).test(t)) return { type: 'answer', item: data.items[i], score: 50, others: [] };
    var scored = data.items.map(function (it) {
      var kw = 0;
      it.keywords.forEach(function (k) { if (has(t, k)) kw = Math.max(kw, 1 + squeeze(k).length * 0.25 + (k.split(' ').length - 1) * 0.5); });
      var ov = overlap(t, squeeze(it.q));
      return { item: it, score: (kw + ov * 2) * (it.weight || 1), ok: kw > 0 || ov >= 0.55 };
    }).filter(function (s) { return s.ok; }).sort(function (x, y) { return y.score - x.score; });
    if (!scored.length) return { type: 'none' };
    return { type: 'answer', item: scored[0].item, score: scored[0].score, others: scored.slice(1).filter(function (s) { return !s.item.hidden; }).slice(0, 2).map(function (s) { return s.item; }) };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { find: find, squeeze: squeeze };
  if (typeof document === 'undefined') return;

  /* ── 화면 ── */
  if (window.HEILEN_SANGDAM_RELAY === undefined) window.HEILEN_SANGDAM_RELAY = null;
  var self = document.currentScript, BASE = self && self.src ? self.src.replace(/[^\/]*$/, '') : 'assets/';
  var KAKAO = 'https://pf.kakao.com/_hrVAG', PHONE = '062-439-1000';
  var HELLO = ['안녕하세요, 하일렌요양병원 AI 안내 도우미입니다.',
    '이 창은 진료가 아니라 상담 안내입니다. 입원, 외래, 비용 절차처럼 병원이 정해 둔 안내에 답하고, 진단, 약, 몸 상태, 치료 효과는 답하지 않고 상담실로 이어 드립니다.',
    '응급 상황이면 이 창을 쓰지 마시고 바로 119에 연락해 주십시오.'];
  var NOTE = '적으신 말은 저장하지도 보내지도 않습니다. 성함, 연락처, 병명은 적지 않으셔도 됩니다.';
  var FALLBACK = '지금은 이 창에서 답을 드리기 어렵습니다. 원내 상담실(' + PHONE + ')이나 카카오톡 채널 상담으로 물어 주십시오.';

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function link(text, href, cls, out) { var a = el('a', cls, text); a.href = href; if (out) { a.target = '_blank'; a.rel = 'noopener'; } return a; }

  function start() {
    var all = document.querySelectorAll('[data-fab-ai]'), ai = all[0];   /* ai: 창을 연 단추. 닫으면 여기로 돌아갑니다 */
    if (!ai) return;
    var panel, log, input, loading;

    function load(cb) {
      if (window.HEILEN_SANGDAM) return cb(window.HEILEN_SANGDAM);
      if (loading) return loading.push(cb);
      loading = [cb];
      var s = document.createElement('script');
      function done() { var list = loading; loading = null; list.forEach(function (f) { f(window.HEILEN_SANGDAM || null); }); }
      s.src = BASE + 'sangdam-data.js'; s.onload = done; s.onerror = done;
      document.head.appendChild(s);
    }
    function paras(box, text, cls) { String(text).split('\n').forEach(function (t) { if (t) box.appendChild(el('p', cls, t)); }); }
    function put(box) { if (!log) return box; log.appendChild(box); log.scrollTop = Math.max(0, box.offsetTop - log.offsetTop - 60); return box; }
    function contacts(box) {
      var r = el('div', 'hs-row');
      r.appendChild(link('카카오톡 상담', KAKAO, 'ka', true));
      r.appendChild(link('전화 상담', 'tel:' + PHONE, 'go'));
      box.appendChild(r);
    }
    function questions(box, items) {
      var r = el('div', 'hs-row hs-list');
      items.forEach(function (it) {
        var b = el('button', null, it.q); b.type = 'button';
        b.addEventListener('click', function () { put(el('div', 'hs-m me', it.q)); answer(it, []); input.focus({ preventScroll: true }); });
        r.appendChild(b);
      });
      box.appendChild(r);
    }
    function answer(it, others) {
      var m = el('div', 'hs-m');
      m.appendChild(el('p', 'hs-q', it.q));
      paras(m, it.a); m.appendChild(el('p', 'hs-close', it.closing));
      contacts(m);
      if (others.length) { m.appendChild(el('p', 'hs-close', '찾으시는 안내가 아니면 아래를 눌러 주십시오.')).style.marginTop = '14px'; questions(m, others); }
      put(m);
    }
    function handoff(text) { var m = el('div', 'hs-m'); paras(m, text); contacts(m); put(m); }
    function urgent(b) {
      var m = el('div', 'hs-m urgent'), r = el('div', 'hs-row'); m.setAttribute('role', 'alert');
      paras(m, b.text);
      if (b.kind === 'crisis') r.appendChild(link('109 전화', 'tel:109', 'go'));
      r.appendChild(link('119 전화', 'tel:119', 'go'));
      m.appendChild(r); put(m);
    }
    function topics(data) {
      var m = el('div', 'hs-m'), r = el('div', 'hs-row');
      m.appendChild(el('p', null, '궁금하신 주제를 누르시거나 아래 칸에 적어 주십시오.'));
      data.topics.forEach(function (t) {
        var b = el('button', null, t.name); b.type = 'button';
        b.addEventListener('click', function () {
          var box = el('div', 'hs-m'); box.appendChild(el('p', 'hs-q', t.name));
          questions(box, data.items.filter(function (it) { return it.topic === t.id && !it.hidden; }));
          put(box); box.querySelector('button').focus({ preventScroll: true });
        });
        r.appendChild(b);
      });
      m.appendChild(r); log.appendChild(m);
    }
    function ask(q) {
      q = q.trim(); if (!q) return;
      put(el('div', 'hs-m me', q));
      load(function (data) {
        if (!data) return handoff(FALLBACK);
        var none = data.handoff.text + '\n' + data.handoff.signs, r = find(q, data), relay = window.HEILEN_SANGDAM_RELAY;
        if (r.type === 'blocked') {
          if (r.block.kind === 'crisis' || r.block.kind === 'emergency') return urgent(r.block);
          return handoff(r.block.text || data.handoff.text);
        }
        if (r.type === 'answer') return answer(r.item, r.others);
        if (typeof relay === 'function') {
          return Promise.resolve().then(function () { return relay(q); }).then(function (x) { handoff(x && x.text ? x.text : none); }, function () { handoff(none); });
        }
        handoff(none);
      });
    }
    function build() {
      panel = el('section', 'hs'); panel.id = 'hs-panel'; panel.tabIndex = -1;
      panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-labelledby', 'hs-title');
      var head = el('div', 'hs-head'), title = el('p', 'hs-title', 'AI 상담'), x = el('button', 'hs-x', '×');
      title.id = 'hs-title'; title.appendChild(el('span', null, '진료가 아닌 상담 안내'));
      x.type = 'button'; x.setAttribute('aria-label', 'AI 상담 창 닫기'); x.addEventListener('click', close);
      head.appendChild(title); head.appendChild(x);
      log = el('div', 'hs-log'); log.setAttribute('role', 'log'); log.setAttribute('aria-live', 'polite'); log.setAttribute('aria-label', '상담 안내 내용'); log.tabIndex = 0;
      var hello = el('div', 'hs-m'); HELLO.forEach(function (t) { hello.appendChild(el('p', null, t)); }); log.appendChild(hello);
      var form = el('form', 'hs-form'), send = el('button', null, '찾기');
      input = el('input'); input.type = 'text'; input.maxLength = 200; input.autocomplete = 'off'; input.placeholder = '궁금하신 점을 적어 주십시오';
      input.setAttribute('aria-label', '궁금하신 점'); send.type = 'submit';
      form.appendChild(input); form.appendChild(send);
      form.addEventListener('submit', function (e) { e.preventDefault(); var q = input.value; input.value = ''; ask(q); });
      panel.appendChild(head); panel.appendChild(log); panel.appendChild(form); panel.appendChild(el('p', 'hs-note', NOTE));
      document.body.appendChild(panel);
      var mine = log;
      load(function (data) { if (log !== mine) return; if (data) topics(data); else handoff(FALLBACK); log.scrollTop = 0; });
    }
    function open(from) {
      ai.setAttribute('aria-expanded', 'false'); ai = from;
      if (!panel) build();
      if (window.matchMedia && matchMedia('(max-width: 899px)').matches) panel.setAttribute('aria-modal', 'true'); else panel.removeAttribute('aria-modal');
      document.documentElement.classList.add('hs-open'); ai.setAttribute('aria-expanded', 'true');
      panel.focus({ preventScroll: true });
    }
    /* 닫으면 대화도 지웁니다 */
    function close() {
      panel.remove(); panel = null; log = null; document.documentElement.classList.remove('hs-open'); ai.setAttribute('aria-expanded', 'false'); ai.focus({ preventScroll: true });
    }

    Array.prototype.forEach.call(all, function (btn) {
      btn.setAttribute('role', 'button'); btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-expanded', 'false');
      btn.addEventListener('click', function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); open(btn); });
      btn.addEventListener('keydown', function (e) { if (e.key === ' ') { e.preventDefault(); open(btn); } });
    });
    document.addEventListener('keydown', function (e) {
      if (!panel) return;
      if (e.key === 'Escape' && !e.isComposing) return close();
      if (e.key !== 'Tab' || !panel.hasAttribute('aria-modal')) return;
      var f = panel.querySelectorAll('button, a[href], input, [tabindex="0"]'), first = f[0], last = f[f.length - 1], on = document.activeElement;
      if (!panel.contains(on) || (e.shiftKey ? on === first || on === panel : on === last)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
