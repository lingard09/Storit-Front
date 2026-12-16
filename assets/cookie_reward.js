/**
 * 쿠키 획득 완료
 * 미션을 모두 완료하면 mission.js 가 대기 플래그(storit.mission.rewardPending)를 설정하고,
 * 이 화면에서 플래그가 있을 때만 쿠키를 1회 지급한다.
 */
(function () {
  var REWARD = 1;
  var KEY_BALANCE = "storit.cookies";
  var KEY_PENDING = "storit.mission.rewardPending";

  var balance = parseInt(localStorage.getItem(KEY_BALANCE), 10);
  if (!isFinite(balance)) balance = 4; // 데모 기본 보유량

  var before = balance;
  var granted = localStorage.getItem(KEY_PENDING) === "1";

  if (granted) {
    balance += REWARD;
    localStorage.setItem(KEY_BALANCE, String(balance));
    localStorage.removeItem(KEY_PENDING); // 1회만 지급
    // 오늘 쿠키를 구움 → 미션 재진입 시 "이미 구웠어요" 표시용 날짜 기록
    localStorage.setItem(
      "storit.mission.bakedDate",
      new Date().toISOString().slice(0, 10),
    );
  }

  var beforeEl = document.querySelector(".cr-count-before");
  var afterEl = document.querySelector(".cr-count-after");
  if (beforeEl) beforeEl.textContent = before;
  // 항상 획득 후 수량을 표시
  if (afterEl) afterEl.textContent = before + REWARD;

  // 홈으로 가기: 경험치 획득 플래그를 세팅해 메인에서 모달이 뜨게 함
  var homeBtn = document.querySelector(".cr-home-btn");
  if (homeBtn) {
    homeBtn.addEventListener("click", function () {
      sessionStorage.setItem("storit.showExpModal", "30");
      location.href = "main.html";
    });
  }
})();
