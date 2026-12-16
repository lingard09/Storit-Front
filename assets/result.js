/**
 * 퀴즈 완료 결과 화면
 * TODO: 백엔드 연동 시 채점 결과(점수/경험치/시간)를 API 응답으로 교체
 */
(function () {
  const total = Number(sessionStorage.getItem("storit.quizTotal") || 5);
  const correct = Number(sessionStorage.getItem("storit.lastScore") || 0);
  const elapsed = Number(sessionStorage.getItem("storit.quizElapsed") || 0);
  const title = sessionStorage.getItem("storit.quizTitle");

  /* 메인 카드의 "결과 보기" 로 다시 여는 경우(재열람).
     경험치를 재지급하지 않고, 획득 팝업·레벨업·점수 설명 시트도 띄우지 않는다. */
  const isReview = sessionStorage.getItem("storit.resultReview") === "1";
  sessionStorage.removeItem("storit.resultReview");

  /* 프리뷰: result.html?score=N (69점 이하는 아쉬움 상태)
     맞춘 문제 수·경험치도 이 점수에서 환산한다.
     TODO: 백엔드 연동 시 제거 */
  const scoreParam = new URLSearchParams(location.search).get("score");
  const previewScore =
    scoreParam !== null && scoreParam !== "" && Number.isFinite(Number(scoreParam))
      ? Math.max(0, Math.min(100, Math.round(Number(scoreParam))))
      : null;

  // 파생값: 경험치 = 맞춘 문제 x 12, 점수 = 정답률 기반
  const correctCount =
    previewScore === null ? correct : Math.round((previewScore / 100) * total);
  const exp = correctCount * 12;
  const score =
    previewScore === null ? Math.round((correctCount / total) * 100) : previewScore;

  const set = (sel, text) => {
    const el = document.querySelector(sel);
    if (el) el.textContent = text;
  };

  if (title) set(".rs-title", title);
  set(".rs-score-num", String(score));

  // 점수 69점 이하: 아쉬움 상태 (말풍선 문구 + 마스코트 이미지 교체)
  if (score <= 69) {
    const heroMsg = document.querySelector(".rs-hero-msg");
    if (heroMsg) {
      heroMsg.innerHTML =
        '아쉬워요!<br /><span class="accent-y">다른 웹툰</span>도<br />풀어볼까요!';
    }
    const heroMascot = document.querySelector(".rs-hero-mascot");
    if (heroMascot) {
      heroMascot.src = "assets/mascot_low.png";
      heroMascot.classList.add("is-low");
    }
  }

  // 원형 프로그레스 링 — 점수(100점 만점) 비율만큼 채움 (둥근 끝)
  const fill = document.querySelector(".rs-ring-fill");
  if (fill) {
    const pct = Math.max(0, Math.min(100, score));
    const C = 2 * Math.PI * 114; // r=114 원둘레
    fill.style.strokeDasharray = String(C);
    fill.style.strokeDashoffset = String(C * (1 - pct / 100));
  }
  set(".rs-correct", `${correctCount}개`);
  set(".rs-exp-val", `${exp}XP`);
  set(".rs-exp-amount-num", String(exp));
  if (elapsed > 0) set(".rs-time", `${elapsed.toFixed(2)}초`);

  // 퀴즈 평가 (하나 선택)
  const evalBtns = Array.from(document.querySelectorAll(".rs-eval-btn"));
  evalBtns.forEach((b) => {
    b.addEventListener("click", () => {
      evalBtns.forEach((o) => o.classList.remove("is-selected"));
      b.classList.add("is-selected");
    });
  });

  // 응원 입력 (프로토타입: 입력 후 초기화)
  const cheerBtn = document.querySelector(".rs-cheer-submit");
  const cheerInput = document.querySelector(".rs-cheer-input");
  if (cheerBtn && cheerInput) {
    cheerBtn.addEventListener("click", () => {
      const v = cheerInput.value.trim();
      if (!v) return;

      const nickname = localStorage.getItem("storit.nickname") || "나";
      // TODO: 백엔드 연동 시 응원 등록 API
      localStorage.setItem("storit.myCheer", v); // 메인 응원 피드에 반영

      // 입력창을 숨기고 작성한 응원 문구를 표시
      const tail = document.querySelector(".rs-cheer-tail");
      const result = document.querySelector(".rs-cheer-result");
      if (result) {
        result.textContent = `${v}_${nickname}`;
        result.hidden = false;
      }
      cheerInput.hidden = true;
      cheerBtn.hidden = true;
      if (tail) tail.hidden = true;
    });
  }

  // 하단 버튼
  const rank = document.querySelector(".rs-action--weak");
  if (rank)
    rank.addEventListener("click", () => {
      window.location.href = localStorage.getItem("rankObSeen")
        ? "ranking.html"
        : "rank_onboarding1.html";
    });
  const more = document.querySelector(".rs-action--fill");
  if (more) more.addEventListener("click", () => (window.location.href = "main.html"));

  // 미션 확인하기 → 오늘의 미션 페이지
  const missionBtn = document.querySelector(".rs-mission-btn");
  if (missionBtn)
    missionBtn.addEventListener("click", () => (window.location.href = "mission.html"));

  // 뒤로가기 → 메인
  const back = document.querySelector(".rs-back");
  if (back) back.addEventListener("click", () => (window.location.href = "main.html"));

  // 점수 설명 바텀시트 (경험치 팝업 닫으면 표시)
  const sheet = document.querySelector(".rs-sheet");
  if (sheet) {
    // 랭킹 확인하러 가기 → 시트·딤 닫고 result 페이지 전체 노출
    // TODO: 랭킹 페이지(ranking.html) 완성 시 window.location.href 로 교체
    sheet.querySelector(".rs-sheet-cta").addEventListener("click", () => {
      sheet.hidden = true;
      hideSpotlight();
    });
  }

  // 링·통계바만 밝게 남기는 스포트라이트 딤
  const frame = document.querySelector(".frame");
  function showSpotlight() {
    if (!frame) return;
    hideSpotlight();
    const ringEl = document.querySelector(".rs-hero-ring");
    const statsEl = document.querySelector(".rs-stats");
    if (!ringEl || !statsEl) return;
    const fr = frame.getBoundingClientRect();
    const scale = fr.width / 375 || 1; // 렌더폭/로컬폭 = --frame-scale

    // 구멍 좌표를 프레임 기준으로 환산
    const holeRect = (el, pad, rad) => {
      if (!el) return "";
      const b = el.getBoundingClientRect();
      const x = (b.left - fr.left) / scale - pad;
      const y = (b.top - fr.top) / scale - pad;
      const w = b.width / scale + pad * 2;
      const h = b.height / scale + pad * 2;
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rad}" fill="#000"/>`;
    };

    const rr = ringEl.getBoundingClientRect();
    const cx = (rr.left - fr.left + rr.width / 2) / scale;
    const cy = (rr.top - fr.top + rr.height / 2) / scale;
    const r = rr.width / scale / 2 + 6; // 링 원형 구멍

    const bubbleEl = document.querySelector(".rs-hero-bubble");
    const scoreEl = document.querySelector(".rs-score");
    const scoreH = scoreEl ? scoreEl.getBoundingClientRect().height / scale : 0;

    // 화면 전체를 덮도록 viewBox·크기 계산 (구멍은 프레임 좌표 유지)
    // 가장자리에 틈이 생기지 않게 사방으로 여유를 둔다
    const PAD = 8;
    const vw = window.innerWidth / scale + PAD * 2;
    const vh = window.innerHeight / scale + PAD * 2;
    // 화면 원점의 프레임 좌표는 정렬 방식과 무관하게 실측값으로 구한다
    const offX = -fr.left / scale - PAD;
    const offY = -fr.top / scale - PAD;

    const svg =
      `<svg class="rs-spotlight" viewBox="${offX} ${offY} ${vw} ${vh}" preserveAspectRatio="none" aria-hidden="true" ` +
      `style="left:${offX}px;top:${offY}px;width:${vw}px;height:${vh}px">` +
      `<defs><mask id="rs-holes">` +
      `<rect x="-2000" y="-2000" width="4000" height="4000" fill="#fff"/>` +
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#000"/>` + // 링
      holeRect(bubbleEl, 4, 16) + // 말풍선
      holeRect(scoreEl, 4, scoreH / 2 + 4) + // 점수 박스(알약)
      holeRect(statsEl, 2, 12) + // 통계바
      `</mask></defs>` +
      `<rect x="-2000" y="-2000" width="4000" height="4000" fill="rgba(0,0,0,0.6)" mask="url(#rs-holes)"/>` +
      `</svg>`;
    frame.insertAdjacentHTML("beforeend", svg);
    frame.classList.add("rs-spotlighting");
  }
  function hideSpotlight() {
    const sp = frame && frame.querySelector(".rs-spotlight");
    if (sp) sp.remove();
    if (frame) frame.classList.remove("rs-spotlighting");
  }
  // 리사이즈 시 위치 재계산
  window.addEventListener("resize", () => {
    if (frame && frame.querySelector(".rs-spotlight")) showSpotlight();
  });

  // 점수 설명 시트: 핸들 닫기 → 스포트라이트 제거
  if (sheet) {
    sheet.querySelector(".rs-sheet-handle").addEventListener("click", () => {
      sheet.hidden = true;
      hideSpotlight();
    });
  }

  // 레벨업 판정 (경험치 획득으로 레벨 상승 시)
  // TODO: 백엔드 연동 시 현재 경험치/레벨을 API 응답으로 교체
  const XP_PER_LEVEL = 100;
  const storedXp = localStorage.getItem("storit.xp");
  // 미설정이면 데모 시작값 790(레벨 8). Number(null)=0 이라 null 을 먼저 분기
  let oldXp = storedXp == null ? 790 : Number(storedXp);
  if (!Number.isFinite(oldXp) || oldXp < 0) oldXp = 790;
  const oldLevel = Math.floor(oldXp / XP_PER_LEVEL) + 1;
  // 재열람이면 경험치 증가 없음 (중복 지급 방지)
  const newXp = oldXp + (isReview ? 0 : exp);
  const newLevel = Math.floor(newXp / XP_PER_LEVEL) + 1;
  const leveledUp = newLevel > oldLevel;
  if (!isReview) localStorage.setItem("storit.xp", String(newXp));

  const lvupModal = document.querySelector(".mn-levelup");
  if (lvupModal) {
    const fromEl = lvupModal.querySelector(".mn-levelup-lv--from");
    const toEl = lvupModal.querySelector(".mn-levelup-lv--to");
    if (fromEl) fromEl.textContent = `LV ${oldLevel}`;
    if (toEl) toEl.textContent = `LV ${newLevel}`;
    // 5레벨 배수 달성 시에만 보너스 문구·쿠키 노출
    const isBonusLevel = newLevel % 5 === 0;
    lvupModal.querySelectorAll(".mn-levelup-cookie").forEach((c) => {
      c.hidden = !isBonusLevel;
    });
    const bonusLv = lvupModal.querySelector(".mn-levelup-bonus");
    if (bonusLv) bonusLv.hidden = !isBonusLevel;
  }

  // 점수 설명 시트로 진행 (스포트라이트 유지)
  const proceedToSheet = () => {
    if (sheet) {
      sheet.hidden = false;
      showSpotlight();
    } else {
      hideSpotlight();
    }
  };

  // 레벨업 모달 → 닫으면 점수 설명 시트
  if (lvupModal) {
    const closeLv = () => {
      lvupModal.hidden = true;
      proceedToSheet();
    };
    lvupModal
      .querySelectorAll("[data-close-levelup]")
      .forEach((el) => el.addEventListener("click", closeLv));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !lvupModal.hidden) closeLv();
    });
  }

  // 경험치 획득 팝업 (진입 시 표시)
  // → 닫을 때 레벨업이면 레벨업 모달, 아니면 점수 설명 시트
  const expModal = document.querySelector(".rs-exp");
  if (expModal && !isReview) {
    expModal.hidden = false; // 팝업일 땐 일반 딤, 하이라이트 없음
    const close = () => {
      expModal.hidden = true;
      if (leveledUp && lvupModal) {
        lvupModal.hidden = false; // 레벨업 축하 먼저
      } else {
        proceedToSheet();
      }
    };
    expModal.querySelector(".rs-exp-overlay").addEventListener("click", close);
    expModal.querySelector(".rs-exp-close").addEventListener("click", close);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !expModal.hidden) close();
    });
  }
})();
