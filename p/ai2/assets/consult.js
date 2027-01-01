/* 상담 신청 문장 만들기. 고른 값으로 글을 만들어 이 화면에만 보여 준다. 저장하거나 보내지 않는다. */
(function () {
  var box = document.querySelector('[data-consult]');
  if (!box) return;
  var out = box.querySelector('textarea'), status = box.querySelector('[data-consult-status]'),
      date = box.querySelector('#c-date'), DAYS = '일월화수목금토';
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  var now = new Date();
  date.min = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
  function val(id) { return box.querySelector('#' + id).value; }
  function dateText() {
    if (!date.value) return '상담실과 상의해서 정하겠습니다';
    var p = date.value.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]);
    return (+p[1]) + '월 ' + (+p[2]) + '일(' + DAYS.charAt(d.getDay()) + ')';
  }
  function build() {
    out.value = '[상담 신청]\n상담 방법: ' + val('c-how') + '\n용건: ' + val('c-what') +
      '\n희망 날짜: ' + dateText() + '\n희망 시간: ' + val('c-time') +
      '\n\n입원 예약 확정이 아닌 상담 신청입니다. 연락 부탁드립니다.';
    status.textContent = '';
  }
  function copied() { status.textContent = '복사했습니다. 카카오톡 채널을 열고 대화창에 붙여 넣어 보내 주십시오.'; }
  function manual() { status.textContent = '복사가 되지 않았습니다. 위 글을 길게 눌러 복사해 주십시오.'; }
  function fallback() {
    out.focus(); out.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    ok ? copied() : manual();
  }
  box.querySelector('[data-consult-copy]').addEventListener('click', function () {
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(out.value).then(copied, fallback);
    else fallback();
  });
  box.addEventListener('change', build);
  build();
  box.hidden = false;
})();
