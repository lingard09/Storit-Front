/**
 * 스토릿 커뮤니티 이용 안내 (community_guide.html, A-12)
 * 뒤로: 이전 화면(배너를 누른 메인 / 글쓰기 동의 시트 등)으로, 히스토리가 없으면 커뮤니티 메인.
 */
(function () {
  document.querySelector(".cmg-back").addEventListener("click", () => {
    if (history.length > 1 && document.referrer) history.back();
    else location.href = "community.html";
  });
})();
