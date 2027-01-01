/* 방문 추적(구글 애널리틱스 4). 측정 번호가 비어 있으면 아무것도 불러오거나 보내지 않는다.
   켜기 전에 할 일은 docs/방문추적_준비_261231.md 를 본다. */
(function () {
  var ID = '';   // 예: 'G-XXXXXXXXXX'
  if (!ID) return;
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  var s = document.createElement('script');
  s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ID);
  document.head.appendChild(s);
  gtag('js', new Date());
  // 주소 뒤의 물음표 값은 광고 꼬리표(utm_)만 남긴다.
  var keep = location.search.slice(1).split('&').filter(function (p) { return p.indexOf('utm_') === 0; }).join('&');
  gtag('config', ID, {
    page_location: location.origin + location.pathname + (keep ? '?' + keep : ''),
    allow_google_signals: false, allow_ad_personalization_signals: false
  });
  // 단추 누름은 이름과 쪽 주소만 보낸다. 화면에 적거나 고른 글은 읽지 않는다.
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('a[href], [data-consult-copy]');
    if (!el) return;
    var href = el.getAttribute('href') || '', name = '';
    if (el.hasAttribute('data-consult-copy')) name = 'consult_copy';
    else if (href.indexOf('tel:') === 0) name = 'click_tel';
    else if (href.indexOf('pf.kakao.com') >= 0) name = 'click_kakao';
    else if (href.indexOf('sangdam.html') === 0) name = 'click_consult';
    if (name) gtag('event', name, { page_path: location.pathname });
  }, true);
})();
