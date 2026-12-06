/**
 * 스토릿 편지함 (community_inbox.html)
 *  ?from=home      → L-1'  : 필터 "전체" 기본, 뒤로 = 홈
 *  ?from=community → L-1'' : 필터 "커뮤니티" 기본, 뒤로 = 커뮤니티
 *  탭: 새 소식(안 읽은 소식) / 확인 완료(읽은 소식) / 공지사항
 *  소식을 누르면 확인 완료로 옮겨지고 해당 화면으로 이동. "모두 확인" = 전부 읽음 처리.
 * TODO: 백엔드 연동 시 알림 API 로 교체
 */
(function () {
  const MIN = 60 * 1000;
  const HOUR = 60 * MIN;
  const DAY = 24 * HOUR;
  const from = CM.qs("from") === "community" ? "community" : "home";

  const ICONS = {
    heart: '<img src="assets/cm/g_icon_heart24.svg" alt="" style="width:24px;height:24px" />',
    comment: '<img src="assets/cm/g_icon_comment24.svg" alt="" style="width:24px;height:24px" />',
    mission: '<img src="assets/cm/g_icon_duo_mission.svg" alt="" style="width:28px;height:28px" />',
    clover: '<img src="assets/cm/g_illust_clover.svg" alt="" style="width:27.1466px;height:26.7826px;margin-right:0.85px" />',
    coin: '<img src="assets/cm/g_illust_coin.svg" alt="" style="width:28px;height:21.875px" />',
    rank: '<img src="assets/cm/g_icon_rank.svg" alt="" style="width:28px;height:28px" />',
    cookie: '<img src="assets/cm/g_illust_cookie.svg" alt="" style="width:28px;height:28px" />',
    myquiz: '<img src="assets/cm/g_icon_duo_myquiz.svg" alt="" style="width:28px;height:28px" />',
    stopwatch: '<img src="assets/cm/g_illust_stopwatch.svg" alt="" style="width:24.5px;height:28px" />',
    notice: '<img src="assets/cm/icon_megaphone.svg" alt="" style="width:24px;height:24px" />',
  };
  const FILTERS = [
    { key: "", label: "전체" },
    { key: "community", label: "커뮤니티" },
    { key: "reward", label: "랭킹·쿠키" },
    { key: "quiz", label: "퀴즈·미션" },
  ];
  const NOTICES = [
    { icon: "notice", title: "스토릿 커뮤니티 이용 안내", desc: "모두가 즐겁게 소통하기 위한 이용 규칙", link: "community_guide.html", date: "10/20" },
  ];

  /* ── 시드 (Figma L-1' · L-1'' 예시) ─────────────────── */
  function seedInbox() {
    const now = Date.now();
    return [
      { id: "n1", cat: "community", icon: "heart", title: "완결작헌터님이 내 글을 좋아해요", desc: "점심 메뉴 추천 좀 해주세요", ts: now - 20 * 1000, link: "community_post.html?id=p1" },
      { id: "n2", cat: "community", icon: "comment", title: "햄찌대장님이 댓글을 남겼어요", desc: '"무조건 제육이죠" · 점심 메뉴 추천 좀 해주세요', ts: now - 5 * MIN, link: "community_post.html?id=p1" },
      { id: "n3", cat: "community", icon: "comment", title: "츠키노우사기님이 답글을 남겼어요", desc: '"저도 히든 떴어요!" · 아니 이게 무슨 일이냐', ts: now - HOUR, link: "community_post.html?id=p5" },
      { id: "n4", cat: "community", icon: "heart", title: "판타지수집가님이 내 댓글을 좋아해요", desc: "아니 이게 무슨 일이냐", ts: now - 3 * HOUR, link: "community_post.html?id=p5" },
      { id: "n5", cat: "quiz", icon: "mission", title: "오늘의 미션이 남아 있어요!", desc: "자정 전에 참여하고 쿠키를 받아가세요.", ts: now - 20 * MIN, link: "mission.html" },
      { id: "n6", cat: "reward", icon: "clover", title: "오늘의 행운 등수에 당첨됐어요!", desc: "보상으로 쿠키 20개를 받았어요.", ts: now - 15 * HOUR, link: "cookies.html" },
      { id: "n7", cat: "reward", icon: "coin", title: "일간 TOP 100 보상을 받았어요!", desc: "보상으로 쿠키 1개를 받았어요.", ts: now - 15 * HOUR, link: "cookies.html" },
      { id: "n8", cat: "reward", icon: "rank", title: "오늘의 랭킹이 발표됐어요!", desc: "내 순위와 보상결과를 확인해보세요.", ts: now - 15 * HOUR, link: "ranking.html" },
      { id: "n9", cat: "quiz", icon: "cookie", title: "오늘의 퀴즈가 오픈됐어요!", desc: "새로운 쿠키를 구워볼 시간이에요.", ts: now - 15 * HOUR, link: "main.html" },
      { id: "n10", cat: "quiz", icon: "myquiz", title: "퀴즈가 반려되었어요!", desc: "이유를 확인하고, 재등록해보세요.", ts: now - 12 * DAY, link: "myquiz.html" },
      { id: "n11", cat: "reward", icon: "stopwatch", title: "쿠키가 곧 사라져요!", desc: "12월 20일에 쿠키 12개가 사라져요.", ts: now - 15 * DAY, link: "cookies.html" },
    ].map((n) => Object.assign({ read: false }, n));
  }
  if (!Array.isArray(CM.state.inbox) || !CM.state.inbox.length) CM.set("inbox", seedInbox());
  // 편지함을 열면 메인 편지함 아이콘의 새 소식 점은 사라짐
  CM.set("inboxSeenAt", Date.now());

  const view = { tab: "new", filter: from === "community" ? "community" : "" };
  const $ = (s) => document.querySelector(s);

  function fmtTime(ts) {
    const diff = Date.now() - ts;
    if (diff < DAY) return CM.fmtRelative(ts);
    const d = new Date(ts);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  }

  function letterHTML(n) {
    return `<button type="button" class="cmi-letter${n.read ? " is-read" : ""}" data-id="${CM.esc(n.id || "")}" data-link="${CM.esc(n.link || "")}">
      <span class="cmi-letter-icon">${ICONS[n.icon] || ICONS.notice}</span>
      <span class="cmi-letter-text">
        <span class="cmi-letter-row">
          <span class="cmi-letter-title">${CM.esc(n.title)}</span>
          <span class="cmi-letter-time">${n.ts ? fmtTime(n.ts) : CM.esc(n.date || "")}</span>
        </span>
        <span class="cmi-letter-desc">${CM.esc(n.desc)}</span>
      </span>
    </button>`;
  }

  function render() {
    document.querySelectorAll(".cmi-tab").forEach((t) => t.classList.toggle("is-active", t.dataset.tab === view.tab));
    const isNotice = view.tab === "notice";
    const chips = $(".cmi-chips");
    chips.hidden = isNotice;
    chips.innerHTML = FILTERS.map((f) =>
      `<button type="button" class="cm-chip${f.key === view.filter ? " is-active" : ""}" data-filter="${f.key}">${f.label}</button>`).join("");

    let items;
    let label;
    if (isNotice) {
      items = NOTICES;
      label = "공지사항";
    } else {
      items = CM.state.inbox
        .filter((n) => (view.tab === "new" ? !n.read : n.read))
        .filter((n) => !view.filter || n.cat === view.filter)
        .sort((a, b) => b.ts - a.ts);
      label = view.tab === "new" ? "새 소식" : "확인 완료";
    }
    $(".cmi-count-label").textContent = label;
    $(".cmi-count-num").textContent = items.length;
    $(".cmi-mark-all").hidden = view.tab !== "new" || !items.length;
    $(".cmi-foot").hidden = view.tab !== "new";

    $(".cmi-list").innerHTML = items.length
      ? items.map(letterHTML).join("")
      : `<div class="cm-empty cmi-empty">
          <img class="cm-empty-illust" src="assets/cm/illust_plate_chef.svg" alt="" />
          <p class="cm-empty-title">${view.tab === "new" ? "새 소식이 없어요" : "확인한 소식이 없어요"}</p>
          <p class="cm-empty-desc">새로운 소식이 오면 여기서 알려드릴게요.</p>
        </div>`;
  }

  /* ── 이벤트 ────────────────────────────────────────── */
  $(".cmi-tabs").addEventListener("click", (e) => {
    const t = e.target.closest("[data-tab]");
    if (!t) return;
    view.tab = t.dataset.tab;
    render();
  });
  $(".cmi-chips").addEventListener("click", (e) => {
    const c = e.target.closest("[data-filter]");
    if (!c) return;
    view.filter = c.dataset.filter;
    render();
  });
  $(".cmi-mark-all").addEventListener("click", () => {
    CM.state.inbox.forEach((n) => {
      if (!view.filter || n.cat === view.filter) n.read = true;
    });
    CM.save();
    render();
    CM.toast("새 소식을 모두 확인했어요.");
  });
  $(".cmi-list").addEventListener("click", (e) => {
    const el = e.target.closest(".cmi-letter");
    if (!el) return;
    const n = CM.state.inbox.find((x) => x.id === el.dataset.id);
    if (n && !n.read) {
      n.read = true;
      CM.save();
    }
    if (el.dataset.link) location.href = el.dataset.link;
  });
  $(".cmi-back").addEventListener("click", () => {
    location.href = from === "community" ? "community.html" : "main.html";
  });

  render();
})();
