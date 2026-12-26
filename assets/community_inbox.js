/**
 * 편지함 (community_inbox.html)
 * ?from=home      필터 "전체" 기본, 뒤로 = 홈
 * ?from=community 필터 "커뮤니티" 기본, 뒤로 = 커뮤니티
 * TODO: 백엔드 연동 시 알림 API 로 교체
 */
(function () {
  const MIN = 60 * 1000;
  const HOUR = 60 * MIN;
  const DAY = 24 * HOUR;
  const from = CM.qs("from") === "community" ? "community" : "home";

  // 아이콘은 지름 44 원 안에 36 크기(쿠키만 32)
  const ICON_FILES = {
    heart: "i_heart", comment: "i_comment", policy: "i_policy", trophy: "i_trophy", crown: "i_crown",
    cookie: "i_cookie", clover: "i_clover", medal1: "i_medal1", medal2: "i_medal2", medal3: "i_medal3",
    tier5: "i_tier5", tier10: "i_tier10", tier20: "i_tier20", gift: "i_gift", stopwatch: "i_stopwatch",
    friend: "i_friend", mission: "i_mission", quiz: "i_quiz", mail: "i_mail", event: "i_event",
  };
  function iconHTML(key) {
    if (!ICON_FILES[key]) return '<img src="assets/cm/icon_megaphone.svg" alt="" style="width:24px;height:24px" />';
    const h = key === "cookie" ? 32 : 36;
    return `<img src="assets/cm/${ICON_FILES[key]}.svg" alt="" style="height:${h}px;width:auto" />`;
  }
  const FILTERS = [
    { key: "", label: "전체" },
    { key: "community", label: "커뮤니티" },
    { key: "reward", label: "랭킹·쿠키" },
    { key: "quiz", label: "퀴즈·이벤트" },
  ];
  const NOTICES = [
    { icon: "notice", title: "스토릿 커뮤니티 이용 안내", desc: "모두가 즐겁게 소통하기 위한 이용 규칙", link: "community_guide.html", date: "10/20" },
  ];

  /* 시드 데이터 */
  const SEED_VERSION = 2;
  function seedInbox() {
    const now = Date.now();
    const n = (id, cat, icon, title, desc, ago, link) => ({ id, cat, icon, title, desc, ts: now - ago, link, read: false });
    return [
      n("n1", "community", "heart", "완결작헌터님이 내 글을 좋아해요", "점심 메뉴 추천 좀 해주세요", 20 * 1000, "community_post.html?id=p1"),
      n("n2", "community", "heart", "판타지수집가님이 내 댓글을 좋아해요", "아니 이게 무슨 일이냐", 3 * HOUR, "community_post.html?id=p5"),
      n("n3", "community", "comment", "햄찌대장님이 댓글을 남겼어요", '"무조건 제육이죠" · 점심 메뉴 추천 좀 해주세요', 5 * MIN, "community_post.html?id=p1"),
      n("n4", "community", "comment", "츠키노우사기님이 답글을 남겼어요", '"저도 히든 떴어요!" · 아니 이게 무슨 일이냐', HOUR, "community_post.html?id=p5"),
      n("n5", "community", "heart", "완결작헌터님이 내 답글을 좋아해요", '"ㄹㅇ 저도요" · 점심 메뉴 추천 좀 해주세요', 2 * HOUR, "community_post.html?id=p1"),
      n("n6", "community", "policy", "내 게시글이 숨김 처리됐어요", "운영 정책 위반 · 조치 사유를 확인해 주세요.", 30 * 1000, "community_sanction.html?type=warn"),
      n("n7", "community", "policy", "내 댓글이 숨김 처리됐어요", "운영 정책 위반 · 조치 사유를 확인해 주세요.", HOUR, "community_sanction.html?type=7d"),
      n("n8", "community", "policy", "커뮤니티 이용이 제한됐어요", "11월 27일 14:32까지 글을 쓸 수 없어요.", 40 * 1000, "community_sanction.html?type=7d"),
      n("n9", "community", "policy", "재검토 결과가 도착했어요", "운영팀이 다시 확인한 결과를 확인해 주세요.", 6 * DAY, "community_sanction.html?type=warn"),
      n("n10", "community", "policy", "커뮤니티 이용 제한이 해제됐어요", "이제 다시 글과 댓글을 쓸 수 있어요.", 29 * DAY, "community_sanction.html?type=clear"),
      n("n11", "reward", "trophy", "오늘의 랭킹이 발표됐어요!", "내 순위와 보상결과를 확인해보세요.", 6 * HOUR, "ranking.html"),
      n("n12", "reward", "crown", "일간 랭킹 1등 보상을 받았어요!", "1등을 기록해 쿠키 50개를 받았어요.", 25 * DAY, "cookies.html"),
      n("n13", "reward", "cookie", "일간 TOP 100 보상을 받았어요!", "보상으로 쿠키 1개를 받았어요.", 25 * DAY, "cookies.html"),
      n("n14", "reward", "clover", "오늘의 행운 등수에 당첨됐어요!", "보상으로 쿠키 20개를 받았어요.", 25 * DAY, "cookies.html"),
      n("n15", "reward", "medal1", "시즌 랭킹 보상을 받았어요!", "1등을 기록해 쿠키 50개를 받았어요.", 25 * DAY, "season.html"),
      n("n16", "reward", "medal2", "시즌 랭킹 보상을 받았어요!", "2등을 기록해 쿠키 30개를 받았어요.", 25 * DAY, "season.html"),
      n("n17", "reward", "medal3", "시즌 랭킹 보상을 받았어요!", "3등을 기록해 쿠키 20개를 받았어요.", 25 * DAY, "season.html"),
      n("n18", "reward", "tier5", "시즌 랭킹 보상을 받았어요!", "상위 5%를 기록해 쿠키 5개를 받았어요.", 25 * DAY, "season.html"),
      n("n19", "reward", "tier10", "시즌 랭킹 보상을 받았어요!", "상위 10%를 기록해 쿠키 3개를 받았어요.", 25 * DAY, "season.html"),
      n("n20", "reward", "tier20", "시즌 랭킹 보상을 받았어요!", "상위 20%를 기록해 쿠키 2개를 받았어요.", 25 * DAY, "season.html"),
      n("n21", "reward", "gift", "시즌 랭킹 보상을 받았어요!", "시즌 랭킹에 참여해 쿠키 1개를 받았어요.", 25 * DAY, "season.html"),
      n("n22", "reward", "stopwatch", "쿠키가 곧 사라져요!", "12월 20일에 쿠키 12개가 사라져요.", 36 * DAY, "cookies.html"),
      n("n23", "reward", "friend", "친구 초대 보상을 받았어요!", "친구 가입으로 쿠키 2개를 받았어요.", 34 * DAY, "cookies.html"),
      n("n24", "quiz", "cookie", "오늘의 퀴즈가 오픈됐어요!", "새로운 쿠키를 구워볼 시간이에요.", 15 * HOUR, "main.html"),
      n("n25", "quiz", "mission", "오늘의 미션이 남아 있어요!", "자정 전에 참여하고 쿠키를 받아가세요.", 20 * MIN, "mission.html"),
      n("n26", "quiz", "quiz", "퀴즈가 승인되었어요!", "내 퀴즈가 세상 밖으로 나왔어요.", 54 * DAY, "myquiz.html"),
      n("n27", "quiz", "quiz", "퀴즈가 반려되었어요!", "이유를 확인하고, 재등록해보세요.", 33 * DAY, "myquiz.html"),
      n("n28", "quiz", "mail", "문의에 답변이 도착했어요!", "등록 이메일의 메일함을 확인해보세요.", 57 * DAY, "inquiry.html"),
      n("n29", "quiz", "event", "신규 이벤트가 시작됐어요!", "7일 연속 출석 시 쿠키 3개 지급!", 46 * DAY, "checkin.html"),
    ];
  }
  // 알림 종류가 늘어나 예전 목업이 남아 있으면 새 목업으로 교체
  if (!Array.isArray(CM.state.inbox) || !CM.state.inbox.length || CM.state.inboxSeed !== SEED_VERSION) {
    CM.set("inbox", seedInbox());
    CM.set("inboxSeed", SEED_VERSION);
  }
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
      <span class="cmi-letter-icon">${iconHTML(n.icon)}</span>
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
