/**
 * 스토릿 커뮤니티 첫 진입 튜토리얼 (community.html, 최초 1회)
 *  G-1 환영: 건너뛰기 → 바로 피드 / 둘러보기 → G-2
 *  G-2 게시판 고르기(탭+정렬) → G-3 하트·댓글(첫 카드 반응) → G-4 글쓰기(FAB) → G-5 알림(편지함, "시작하기")
 *  딤 아무 곳이나 탭해도 다음 단계. 끝나면 CM.set("tutorialSeen", true).
 *  ?tutorial=1 로 다시 보기 가능(설정에서 다시 보기 용).
 */
(function () {
  if (!window.CM) return;
  const force = CM.qs("tutorial") === "1" || window.CMInitialTutorial === true;
  if (CM.state.tutorialSeen && !force) return;
  if (CM.qs("tab") && !force) return; // 다른 화면에서 특정 탭으로 들어온 경우엔 띄우지 않음

  const frame = document.querySelector(".frame");
  const STEPS = [
    {
      title: "게시판 고르기",
      desc: "작품 게시판엔 웹툰 이야기를, 자유 게시판엔 일상 이야기를 나눠요. 최신순·인기순으로 골라 볼 수도 있어요.",
      // Figma: x8 y92 w359 h99 (탭 + 정렬 칩)
      target: () => union([".cm-tabs", ".cmm-sort-chips"], { l: 8, r: 8, t: 4, b: 4 }, true),
      place: "below",
      cardLeft: 47.5,
      radius: 14,
    },
    {
      title: "하트로 공감하기",
      desc: "하트를 누르면 바로 반영돼요.\n말풍선을 누르면 댓글을 보고 남길 수 있어요.",
      target: () => {
        // 실제 A-1 은 이용 안내 배너만큼 피드가 내려가 있어 FAB 와 겹침
        // → Figma G-3 위치(반응 버튼 하단 ≈ 615)까지 피드를 살짝 올려서 강조
        const SEL = [".cmm-feed .cm-post .cm-post-foot [data-react='like']", ".cmm-feed .cm-post .cm-post-foot [data-react='comment']"];
        const u = union(SEL, { l: 8, r: 8, t: 8, b: 8 });
        const sc = document.querySelector(".cm-scroll");
        // 화면이 짧으면(폰 폭 맞춤 모드) 글쓰기 FAB 위까지로 제한 (네비 84 + 16 + FAB 48 + 여유 12)
        const lim = Math.min(615, frame.offsetHeight - 160);
        if (u && sc && u.b > lim) sc.scrollTop += u.b - lim;
        return union(SEL, { l: 8, r: 8, t: 8, b: 8 });
      },
      place: "above",
      cardLeft: 79,
      radius: 22,
    },
    {
      title: "글쓰기",
      desc: "지금 보고 있는 게시판과\n카테고리가 자동으로 골라진 채로\n글쓰기가 열려요.",
      target: () => union([".cmm-fab"], { l: 6, r: 6, t: 6, b: 6 }),
      place: "above",
      cardLeft: 79,
      radius: 30,
    },
    {
      title: "알림 받기",
      desc: "내 글에 좋아요나 댓글이 달리면 여기서\n알려드려요.",
      target: () => union([".cmm-mailbox"], { l: 8, r: 8, t: 8, b: 8 }),
      place: "below",
      cardLeft: 79,
      circle: true,
      last: true,
    },
  ];

  /* 프레임 디자인 좌표(375x812)로 요소 영역 계산 */
  function rectOf(el) {
    const fr = frame.getBoundingClientRect();
    const s = fr.width / 375;
    const r = el.getBoundingClientRect();
    return { l: (r.left - fr.left) / s, t: (r.top - fr.top) / s, r: (r.right - fr.left) / s, b: (r.bottom - fr.top) / s };
  }
  function union(sels, pad, fullWidth) {
    const rs = sels.map((s) => document.querySelector(s)).filter(Boolean).map(rectOf);
    if (!rs.length) return null;
    const u = rs.reduce((a, b) => ({ l: Math.min(a.l, b.l), t: Math.min(a.t, b.t), r: Math.max(a.r, b.r), b: Math.max(a.b, b.b) }));
    if (fullWidth) {
      u.l = 0;
      u.r = 375;
    }
    return { l: u.l + (fullWidth ? pad.l : -pad.l), t: u.t - pad.t, r: u.r - (fullWidth ? pad.r : -pad.r), b: u.b + pad.b };
  }

  let overlay;
  let layer = [];
  /* frame-scale.js 의 MutationObserver 는 속성(class/hidden/style) 변화만 감시한다.
     노드 추가·삭제만으로는 has-open-modal 이 갱신되지 않으므로,
     넣은 뒤 class 를 한 번 바꾸고, 빼기 전에 hidden 을 걸어 신호를 준다. */
  function removeEl(el) {
    el.hidden = true;
    setTimeout(() => el.remove(), 0);
  }
  function clear() {
    layer.forEach(removeEl);
    layer = [];
  }
  function add(el) {
    frame.appendChild(el);
    layer.push(el);
    requestAnimationFrame(() => el.classList.add("is-open"));
    return el;
  }
  function finish() {
    clear();
    if (overlay) removeEl(overlay);
    const sc = document.querySelector(".cm-scroll");
    if (sc) sc.scrollTop = 0;
    CM.set("tutorialSeen", true);
  }

  function showWelcome() {
    overlay = document.createElement("div");
    overlay.className = "cmt-overlay is-dim";
    frame.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add("is-open"));
    const card = add(document.createElement("div"));
    card.className = "cmt-welcome";
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-modal", "true");
    card.innerHTML = `
      <img class="cmt-welcome-illust" src="assets/cm/g_illust_chef_lg.svg" alt="" />
      <h2>스토릿 커뮤니티에<br />오신 걸 환영해요!</h2>
      <p>웹툰 이야기를 나누고 추천도 받아보세요.<br />주요 기능을 30초 만에 알려드릴게요.</p>
      <div class="cm-btn-row">
        <button type="button" class="cm-btn cm-btn--l cm-btn--secondary" data-act="skip">건너뛰기</button>
        <button type="button" class="cm-btn cm-btn--l cm-btn--primary" data-act="tour">둘러보기</button>
      </div>`;
    card.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]");
      if (!b) return;
      if (b.dataset.act === "skip") finish();
      else showStep(0);
    });
    overlay.onclick = null;
  }

  function showStep(i) {
    clear();
    const st = STEPS[i];
    if (!st) return finish();
    overlay.classList.remove("is-dim");
    overlay.onclick = () => showStep(i + 1); // 딤 아무 곳이나 탭 → 다음
    const t = st.target();
    if (!t) return showStep(i + 1);

    const spot = add(document.createElement("div"));
    spot.className = "cmt-spot-coach" + (st.circle ? " is-circle" : "");
    Object.assign(spot.style, { left: t.l + "px", top: t.t + "px", width: t.r - t.l + "px", height: t.b - t.t + "px" });
    if (st.radius) spot.style.borderRadius = st.radius + "px"; // Figma Spotlight Ring 단계별 radius

    const cm = add(document.createElement("div"));
    cm.className = "cmt-coachmark" + (st.place === "above" ? " is-bottom" : "");
    cm.innerHTML = `
      <div class="cmt-arrow-row"><img class="cmt-arrow" src="assets/cm/g_coach_arrow.svg" alt="" /></div>
      <div class="cmt-card">
        <p class="cmt-step">${i + 1} / ${STEPS.length}</p>
        <p class="cmt-title">${st.title}</p>
        <p class="cmt-desc">${st.desc}</p>
        <div class="cmt-foot${st.last ? " is-last" : ""}">
          ${st.last ? "" : '<button type="button" class="cmt-skip" data-act="skip">건너뛰기</button>'}
          <button type="button" class="cm-btn cm-btn--m cm-btn--primary" data-act="next">${st.last ? "시작하기" : "다음"}</button>
        </div>
      </div>`;
    cm.style.left = st.cardLeft + "px";
    // 화살표 가로 위치 = 강조 대상 가로 중앙
    const center = (t.l + t.r) / 2 - st.cardLeft - 10;
    cm.querySelector(".cmt-arrow-row").style.paddingLeft = Math.max(16, Math.min(244, center)) + "px";
    if (st.place === "below") {
      cm.style.top = t.b + 8 + "px";
    } else {
      cm.style.top = "0px";
      cm.style.visibility = "hidden";
      requestAnimationFrame(() => {
        cm.style.top = t.t - 8 - cm.offsetHeight + "px";
        cm.style.visibility = "";
      });
    }
    cm.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]");
      if (!b) return;
      if (b.dataset.act === "skip") finish();
      else showStep(i + 1);
    });
  }

  function start() {
    // 피드가 렌더된 뒤 시작 (첫 카드 위치 측정)
    requestAnimationFrame(() => setTimeout(showWelcome, 50));
  }
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start);
})();
