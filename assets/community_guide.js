/**
 * 커뮤니티 이용 안내 (community_guide.html)
 * 뒤로: 이전 화면으로, 히스토리가 없으면 커뮤니티 메인으로
 */
(function () {
  document.querySelector(".cmg-back").addEventListener("click", () => {
    if (history.length > 1 && document.referrer) history.back();
    else location.href = "community.html";
  });
})();
