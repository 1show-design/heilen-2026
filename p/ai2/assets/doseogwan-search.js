/* 암정보 도서관 찾기. 쪽 안에 이미 있는 글 제목과 암종 이름만 읽는다. 아무것도 밖으로 보내지 않는다. */
(function () {
  var box = document.querySelector('[data-lib-search]');
  if (!box) return;
  var input = box.querySelector('input'), status = box.querySelector('[data-lib-status]'),
      list = box.querySelector('[data-lib-results]'), more = box.querySelector('[data-lib-more]'),
      empty = box.querySelector('[data-lib-empty]');
  var PAGE = 20, shown = PAGE, found = [];

  // 같은 뜻의 다른 말: 왼쪽 말을 오른쪽 말로 바꿔 찾는다(제목과 검색어에 똑같이 적용).
  var SAME = [['유선암', '유방암'], ['갑상샘', '갑상선'], ['전립샘', '전립선'], ['이자암', '췌장암'],
    ['콩팥암', '신장암'], ['담관암', '담도암'], ['결장암', '대장암'], ['결직장암', '대장암'],
    ['림프암', '림프종'], ['백혈병', '혈액암'], ['자궁체부암', '자궁내막암'], ['키모', '항암']];
  function norm(s) {
    s = String(s).toLowerCase().replace(/[\s·.,()?!'"「」\[\]\/\-]+/g, '');
    SAME.forEach(function (p) { s = s.split(p[0]).join(p[1]); });
    return s;
  }
  // 「자궁암」은 자궁내막암·자궁경부암을 함께 찾는다.
  function variants(t) { return t === '자궁암' ? ['자궁'] : [t]; }

  var items = [], seen = {};
  function add(a, group) {
    var href = a.getAttribute('href'), title = a.textContent.trim();
    if (!href || !title) return;
    var it = seen[href];
    if (!it) { it = seen[href] = { href: href, title: title, groups: [] }; items.push(it); }
    if (group && it.groups.indexOf(group) < 0) it.groups.push(group);
  }
  document.querySelectorAll('.lib-shelf').forEach(function (d) {
    var s = d.querySelector('summary').cloneNode(true), n = s.querySelector('.lib-count');
    if (n) n.remove();
    d.querySelectorAll('ul.lib-geul a').forEach(function (a) { add(a, s.textContent.trim()); });
  });
  document.querySelectorAll('main section .faq details:not(.lib-shelf) a[href^="http"]').forEach(function (a) { add(a, ''); });
  items.forEach(function (it) { it.key = norm(it.title + ' ' + it.groups.join(' ')); });

  function match(words) {
    return items.filter(function (it) {
      return words.every(function (w) {
        return variants(w).some(function (v) { return it.key.indexOf(v) >= 0; });
      });
    });
  }
  function search(q) {
    var words = q.trim().split(/\s+/).map(norm).filter(Boolean);
    if (!words.length) return null;
    var r = match(words);
    if (!r.length) r = match([norm(q)]);
    if (!r.length) {  // 「저림이」처럼 조사가 붙은 말
      r = match(words.map(function (w) { return w.length > 2 ? w.replace(/[이가은는을를의에]$/, '') : w; }));
    }
    return r;
  }
  function draw() {
    list.textContent = '';
    found.slice(0, shown).forEach(function (it) {
      var li = document.createElement('li'), a = document.createElement('a'), sm = document.createElement('small');
      a.href = it.href; a.textContent = it.title;
      sm.textContent = it.groups.join(', ');
      li.appendChild(a); if (sm.textContent) li.appendChild(sm);
      list.appendChild(li);
    });
    more.hidden = found.length <= shown;
  }
  function run() {
    var r = search(input.value);
    shown = PAGE;
    found = r || [];
    status.textContent = r === null ? '' : (found.length ? '찾은 글 ' + found.length + '편' : '');
    empty.hidden = !(r !== null && !found.length);
    draw();
  }
  input.addEventListener('input', run);
  more.addEventListener('click', function () { shown += PAGE; draw(); });
  box.hidden = false;
  if (input.value) run();
})();
