/**
 * 스토릿 커뮤니티 - 목업 데이터 저장소 + 공통 UI 헬퍼 (window.CM)
 * TODO: 백엔드 연동 시 load/save 와 각 CRUD 를 API 호출로 교체
 *
 * 상태는 localStorage "storit.cm.v2" 한 곳에 저장한다.
 *  posts[]    { id, board:"work"|"free", cat, title, body, images[], webtoon, spoiler,
 *               authorId, createdAt, editedAt, views, likes, liked, status:"ok"|"deleted"|"hidden" }
 *  comments[] { id, postId, parentId, authorId, body, image, createdAt, editedAt,
 *               likes, liked, status:"ok"|"deleted"|"hidden" }
 *  agreed(첫 글/댓글 이용 안내 동의) · tutorialSeen · reportedPosts[] · reportedComments[]
 *  blocked[](차단한 userId) · restriction(null | {type:"warn"|"7d"|"perm", until})
 *  sanctions[](운영 조치 안내) · inbox[](편지함 새 소식)
 *
 * 페이지 간 이동 후 토스트: CM.flash("메시지") → 다음 페이지 로드 시 자동 표시.
 */
(function () {
  // v2: 시드 댓글 순서 변경
  const KEY = "storit.cm.v2";
  const MIN = 60 * 1000;
  const HOUR = 60 * MIN;
  const DAY = 24 * HOUR;

  /* 게시판 / 카테고리 */
  const BOARDS = {
    work: { label: "작품", cats: ["추천해요", "추천받아요", "팬아트"] },
    free: { label: "자유", cats: ["잡담", "창작"] },
  };
  const REPORT_REASONS = [
    "욕설·비방·혐오",
    "분쟁 유발·도배",
    "음란·폭력 등 부적절한 콘텐츠",
    "개인정보·저작권 침해",
    "사칭·광고·홍보",
    "스포일러",
    "기타",
  ];
  const LIMITS = { title: 40, body: 3000, images: 8, imageMB: 10, comment: 300, reportEtc: 100 };

  /* 유저 */
  const USERS = {
    me: { id: "me", nick: "감자도리", lv: 8 },
    u1: { id: "u1", nick: "회귀물중독", lv: 5 },
    u2: { id: "u2", nick: "스포금지요정", lv: 3 },
    u3: { id: "u3", nick: "햄찌대장", lv: 5 },
    u4: { id: "u4", nick: "완결작헌터", lv: 5 },
    u5: { id: "u5", nick: "츠키노우사기", lv: 5 },
    u6: { id: "u6", nick: "판타지수집가", lv: 7 },
    u7: { id: "u7", nick: "무케대왕", lv: 12 },
    u8: { id: "u8", nick: "불꽃소녀", lv: 9 },
  };
  try {
    const n = localStorage.getItem("storit.nickname");
    if (n) USERS.me.nick = n;
  } catch (e) {}

  const IMG = (n) => `assets/cm/sample_${n}.png`;

  /* 시드 데이터 */
  function seed() {
    const now = Date.now();
    const posts = [
      { id: "p1", board: "free", cat: "잡담", title: "점심 메뉴 추천 좀 해주세요",
        body: "맨날 똑같은 것만 먹어서 뭘 먹어야 할지 모르겠어요 ㅋㅋ 제육이랑 돈까스 중에 뭐가 나을까요?",
        images: [], authorId: "me", createdAt: now - 20 * 1000, views: 12, likes: 3 },
      { id: "p2", board: "work", cat: "추천해요", title: "요즘 정주행한 회귀물 중에 이게 원탑",
        body: "초반 10화만 버티면 진짜 미친 듯이 재밌어집니다. 주인공 성장 서사가 탄탄하고 작화도 회차 갈수록 좋아져요. 특히 30화 이후 반전은 진짜 소름 돋았고, 조연들 서사까지 하나하나 다 챙겨줘서 정주행 내내 지루할 틈이 없었어요. 아직 안 보신 분들 꼭 보세요!",
        images: [IMG(1), IMG(2), IMG(3), IMG(4)], webtoon: "돌아온 S급 헌터",
        authorId: "u1", createdAt: now - 3 * HOUR, editedAt: now - 2 * HOUR, views: 50, likes: 24, liked: true },
      { id: "p3", board: "free", cat: "창작", title: "갑자기 날씨가 너무 추워졌어요",
        body: "퇴근길에 떠오른 짧은 이야기 하나 올려봐요. 다들 따뜻하게 입고 다니세요!",
        images: [], authorId: "u2", createdAt: now - 46 * DAY, views: 31, likes: 7 },
      { id: "p4", board: "work", cat: "팬아트", title: "퇴근한 마왕 팬아트 그려봤어요",
        body: "주말 동안 열심히 그려봤어요. 망토 주름 표현이 제일 어려웠네요 ㅠㅠ",
        images: [IMG(2), IMG(4)], webtoon: "퇴근한 마왕", authorId: "u8",
        createdAt: now - 5 * HOUR, views: 210, likes: 156 },
      { id: "p5", board: "free", cat: "잡담", title: "아니 이게 무슨 일이냐",
        body: "어제 진행 중인 이벤트 게임 전체에서 히든 하나도 안 뜬다 했는데 다들 뭐 나왔어요?",
        images: [], authorId: "u4", createdAt: now - 9 * HOUR, views: 50, likes: 12, liked: true },
      { id: "p6", board: "work", cat: "추천받아요", title: "로맨스 판타지 입문작 추천 부탁드려요",
        body: "평소엔 액션물만 봤는데 로판도 한번 보고 싶어요. 너무 길지 않은 작품이면 좋겠어요!",
        images: [], authorId: "u6", createdAt: now - 26 * HOUR, views: 88, likes: 9 },
      { id: "p7", board: "work", cat: "추천해요", title: "66666년 만에 환생한 흑마법사 완결 기념 후기",
        body: "결말까지 깔끔하게 마무리돼서 너무 좋았어요. 최종장 전투씬은 몇 번을 다시 봤는지 몰라요.",
        images: [IMG(3)], webtoon: "66666년 만에 환생한 흑마법사", spoiler: true, authorId: "u7",
        createdAt: now - 2 * DAY, views: 340, likes: 61 },
    ].map((p) => Object.assign(
      { images: [], webtoon: null, spoiler: false, editedAt: null, liked: false, status: "ok" }, p));

    const comments = [
      { id: "c1", postId: "p1", parentId: null, authorId: "u3", body: "무조건 제육이죠. 돈까스는 저녁에 드세요", createdAt: now - HOUR, likes: 1 },
      { id: "c2", postId: "p1", parentId: "c1", authorId: "me", body: "@햄찌대장 오 설득당했습니다 ㅋㅋ", createdAt: now - 10 * 1000, likes: 0 },
      { id: "c3", postId: "p5", parentId: null, authorId: "u5", body: "저도 아무것도 안 나왔어요… 확률 박살 난 듯", createdAt: now - 2 * HOUR, likes: 3, liked: true },
      { id: "c4", postId: "p5", parentId: "c3", authorId: "u1", body: "@츠키노우사기 ㄹㅇ 저도요 ㅠㅠ 공지 기다려 봐요", createdAt: now - 20 * 1000, likes: 0 },
      { id: "c5", postId: "p5", parentId: null, authorId: "u6", body: "고객센터에 문의하니까 오늘 중으로 복구된다고 하네요!", createdAt: now - 70 * MIN, editedAt: now - 30 * MIN, likes: 8 },
      { id: "c6", postId: "p5", parentId: null, authorId: "u2", body: "", createdAt: now - 30 * MIN, likes: 0, status: "deleted" },
      { id: "c7", postId: "p5", parentId: null, authorId: "u7", body: "", createdAt: now - 20 * MIN, likes: 0, status: "hidden" },
      { id: "c8", postId: "p2", parentId: null, authorId: "u5", body: "30화 반전 진짜 인정합니다", createdAt: now - 2 * HOUR, likes: 4 },
      { id: "c9", postId: "p2", parentId: null, authorId: "me", body: "덕분에 정주행 시작했어요!", createdAt: now - 40 * MIN, likes: 1 },
      { id: "c10", postId: "p4", parentId: null, authorId: "u3", body: "와 금손이시네요…", createdAt: now - 4 * HOUR, likes: 5 },
    ].map((c) => Object.assign({ image: null, editedAt: null, liked: false, status: "ok" }, c));

    return {
      posts, comments, seq: 100,
      agreed: false, tutorialSeen: false,
      reportedPosts: [], reportedComments: [], blocked: [],
      restriction: null, sanctions: [], inbox: [],
    };
  }

  /* 저장소 */
  let state;
  function load() {
    try {
      state = JSON.parse(localStorage.getItem(KEY) || "null");
    } catch (e) {
      state = null;
    }
    if (!state || !Array.isArray(state.posts)) {
      state = seed();
      save();
    }
    return state;
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      // 용량 초과(첨부 이미지 dataURL 등) — 데모이므로 조용히 무시
      console.warn("[CM] save failed", e);
    }
  }
  function reset() {
    state = seed();
    save();
  }
  function nextId(prefix) {
    state.seq = (state.seq || 100) + 1;
    return prefix + state.seq;
  }
  load();

  /* 조회 */
  function user(id) {
    return USERS[id] || { id, nick: "알 수 없음", lv: 1 };
  }
  function isMine(item) {
    return item && item.authorId === "me";
  }
  function isBlocked(authorId) {
    return state.blocked.indexOf(authorId) !== -1;
  }
  function getPost(id) {
    return state.posts.find((p) => p.id === id) || null;
  }
  /** filter: { board, cat, sort:"latest"|"popular", authorId, includeHidden } */
  function getPosts(filter) {
    const f = filter || {};
    let list = state.posts.filter((p) => p.status === "ok" || (f.includeHidden && p.status === "hidden"));
    if (!f.authorId) list = list.filter((p) => !isBlocked(p.authorId));
    if (f.board) list = list.filter((p) => p.board === f.board);
    if (f.cat) list = list.filter((p) => p.cat === f.cat);
    if (f.authorId) list = list.filter((p) => p.authorId === f.authorId);
    if (f.sort === "popular") list.sort((a, b) => b.likes - a.likes || b.createdAt - a.createdAt);
    else list.sort((a, b) => b.createdAt - a.createdAt);
    return list;
  }
  /** 오늘의 HOT: 24시간 내 공개 글, 좋아요 70% · 댓글 30% 점수 상위 3 */
  function getHot() {
    const since = Date.now() - DAY;
    return getPosts({})
      .filter((p) => p.createdAt >= since)
      .map((p) => ({ p, s: p.likes * 0.7 + commentCount(p.id) * 0.3 }))
      .sort((a, b) => b.s - a.s)
      .slice(0, 3)
      .map((x) => x.p);
  }
  function getComments(postId) {
    return state.comments.filter((c) => c.postId === postId);
  }
  function commentCount(postId) {
    return state.comments.filter((c) => c.postId === postId && c.status === "ok").length;
  }

  /* 변경 */
  function addPost(data) {
    const p = Object.assign(
      { images: [], webtoon: null, spoiler: false, editedAt: null, views: 0, likes: 0, liked: false, status: "ok" },
      data,
      { id: nextId("p"), authorId: "me", createdAt: Date.now() }
    );
    state.posts.unshift(p);
    save();
    return p;
  }
  function updatePost(id, data) {
    const p = getPost(id);
    if (!p) return null;
    Object.assign(p, data, { editedAt: Date.now() });
    save();
    return p;
  }
  /** 게시글 삭제 시 댓글·좋아요 등 연관 데이터 함께 삭제 */
  function deletePost(id) {
    const p = getPost(id);
    if (p) p.status = "deleted";
    state.comments = state.comments.filter((c) => c.postId !== id);
    save();
  }
  function togglePostLike(id) {
    const p = getPost(id);
    if (!p) return null;
    p.liked = !p.liked;
    p.likes = Math.max(0, p.likes + (p.liked ? 1 : -1));
    save();
    return p;
  }
  function addView(id) {
    const p = getPost(id);
    if (p) {
      p.views += 1;
      save();
    }
  }
  function getComment(id) {
    return state.comments.find((c) => c.id === id) || null;
  }
  function addComment(data) {
    const c = Object.assign(
      { parentId: null, image: null, editedAt: null, likes: 0, liked: false, status: "ok" },
      data,
      { id: nextId("c"), authorId: "me", createdAt: Date.now() }
    );
    state.comments.push(c);
    save();
    return c;
  }
  function updateComment(id, data) {
    const c = getComment(id);
    if (!c) return null;
    Object.assign(c, data, { editedAt: Date.now() });
    save();
    return c;
  }
  /** 답글이 있으면 "삭제된 댓글입니다" 자리 유지, 없으면 제거 */
  function deleteComment(id) {
    const hasReplies = state.comments.some((c) => c.parentId === id && c.status === "ok");
    if (hasReplies) {
      const c = getComment(id);
      if (c) c.status = "deleted";
    } else {
      state.comments = state.comments.filter((c) => c.id !== id);
    }
    save();
  }
  function toggleCommentLike(id) {
    const c = getComment(id);
    if (!c) return null;
    c.liked = !c.liked;
    c.likes = Math.max(0, c.likes + (c.liked ? 1 : -1));
    save();
    return c;
  }
  function reportPost(id, reason) {
    if (state.reportedPosts.indexOf(id) === -1) state.reportedPosts.push(id);
    save();
  }
  function reportComment(id, reason) {
    if (state.reportedComments.indexOf(id) === -1) state.reportedComments.push(id);
    save();
  }
  function block(userId) {
    if (state.blocked.indexOf(userId) === -1) state.blocked.push(userId);
    // 차단한 사용자 목록의 날짜 표기용
    state.blockedAt = state.blockedAt || {};
    state.blockedAt[userId] = Date.now();
    save();
  }
  function unblock(userId) {
    state.blocked = state.blocked.filter((u) => u !== userId);
    save();
  }
  function set(key, value) {
    state[key] = value;
    save();
  }
  /** 편지함을 마지막으로 연 뒤 온 안 읽은 소식이 있는지 (연 적 없으면 true) */
  function hasNewInbox() {
    const seenAt = state.inboxSeenAt || 0;
    return !seenAt || (state.inbox || []).some((n) => !n.read && n.ts > seenAt);
  }
  /** 이용 제한 중인지 (읽기만 가능) */
  function isRestricted() {
    const r = state.restriction;
    if (!r || r.type === "warn") return false;
    if (r.type === "perm") return true;
    return r.until > Date.now();
  }

  /* 포맷 */
  const pad = (n) => String(n).padStart(2, "0");
  function fmtDate(ts) {
    const d = new Date(ts);
    return `${d.getFullYear()}. ${pad(d.getMonth() + 1)}. ${pad(d.getDate())}`;
  }
  /** 상세 게시글 시각: "2026. 10. 21 오후 02:30" */
  function fmtDateTime(ts) {
    const d = new Date(ts);
    const h = d.getHours();
    const ap = h < 12 ? "오전" : "오후";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${fmtDate(ts)} ${ap} ${pad(h12)}:${pad(d.getMinutes())}`;
  }
  /** 1분 미만 "방금 전" · 1~59분 "n분 전" · 1~23시간 "n시간 전" · 이후 날짜 */
  function fmtRelative(ts) {
    const diff = Date.now() - ts;
    if (diff < MIN) return "방금 전";
    if (diff < HOUR) return `${Math.floor(diff / MIN)}분 전`;
    if (diff < DAY) return `${Math.floor(diff / HOUR)}시간 전`;
    return fmtDate(ts);
  }
  function edited(item) {
    return item.editedAt ? "(수정됨) " : "";
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }
  function boardName(p) {
    return `${p.cat}게시판`;
  }

  /* 공통 렌더 */
  function avatarHTML(size) {
    return size === "s"
      ? '<span class="cm-avatar cm-avatar--s"><img src="assets/cm/avatar_my_s.svg" alt="" /></span>'
      : '<span class="cm-avatar"><img src="assets/cm/avatar_my.svg" alt="" /></span>';
  }
  function reactHTML(type, count, on, extraAttr) {
    const icon = type === "like"
      ? (on ? "icon_heart_on.svg" : "icon_heart_line.svg")
      : (on ? "icon_comment_on.svg" : "icon_comment_line.svg");
    return `<button type="button" class="cm-react${on ? " is-on" : ""}" data-react="${type}" ${extraAttr || ""}>
      <img src="assets/cm/${icon}" alt="" />${count}</button>`;
  }
  /** 피드 카드. opts.showBoard: 카테고리 태그 표시 */
  function postCardHTML(p, opts) {
    const o = Object.assign({ showBoard: true }, opts);
    const u = user(p.authorId);
    const cc = commentCount(p.id);
    const long = p.body.length > 75 || p.body.split("\n").length > 3;
    const meta = `${edited(p)}${fmtRelative(p.createdAt)} · 조회수 ${p.views}`;
    const body = p.spoiler
      ? `<div class="cm-spoiler-box"><img src="assets/cm/icon_eye_off_gray.svg" alt="" /><div><b>스포일러가 포함된 글이에요</b><small>탭해서 내용 보기 · 사진도 가려져요</small></div></div>`
      : `<p class="cm-post-body">${esc(p.body)}</p>
         ${long ? '<span class="cm-post-more">더보기</span>' : ""}
         ${p.images.length ? `<div class="cm-post-images">${p.images.map((src) => `<img src="${esc(src)}" alt="" />`).join("")}</div>` : ""}`;
    return `<article class="cm-post" data-post="${p.id}">
      <div class="cm-post-author">
        ${avatarHTML("m")}
        <div class="cm-post-who"><span class="cm-nick">${esc(u.nick)}</span><span class="cm-lv">LV. ${u.lv}</span></div>
        ${o.showBoard ? `<span class="cm-board-tag">${esc(p.cat)}</span>` : ""}
      </div>
      <p class="cm-post-title">${esc(p.title)}</p>
      ${p.board === "work" && p.webtoon ? `<span class="cm-webtoon-tag">${esc(p.webtoon)}</span>` : ""}
      ${body}
      <div class="cm-post-foot">
        <p class="cm-post-meta">${meta}</p>
        ${reactHTML("like", p.likes, p.liked)}
        ${reactHTML("comment", cc, false)}
      </div>
    </article>`;
  }
  /** 피드 카드 클릭 위임: 좋아요는 바로 토글, 나머지는 상세로 */
  function bindFeed(container, onChange) {
    container.addEventListener("click", (e) => {
      const card = e.target.closest("[data-post]");
      if (!card) return;
      const id = card.dataset.post;
      const react = e.target.closest("[data-react]");
      if (react && react.dataset.react === "like") {
        e.stopPropagation();
        const p = togglePostLike(id);
        react.outerHTML = reactHTML("like", p.likes, p.liked);
        if (onChange) onChange(p);
        return;
      }
      if (e.target.closest(".cm-post-images")) {
        // 사진 줄은 가로 스와이프 영역 — 탭하면 상세로
      }
      openPost(id);
    });
  }

  /** 게시판에서 글 열기: 그새 삭제·숨김·차단됐으면 게시판 위에서 바로 안내 */
  async function openPost(id) {
    load(); // 다른 탭·서버에서 바뀐 상태 반영
    const p = getPost(id);
    if (!p || p.status === "deleted") {
      await dialog({ icon: "deleted", title: "삭제된 게시글이에요", desc: "게시글이 삭제되어 더 이상 볼 수 없어요.\n확인을 누르면 게시판으로 돌아가요.", cancel: null, closeX: false });
      location.reload();
      return;
    }
    if (!isMine(p) && (p.status === "hidden" || isBlocked(p.authorId))) {
      const ok = await dialog({ icon: "alert", title: "확인할 수 없는 게시글이에요", desc: "운영 정책에 따라 볼 수 없는 게시글이에요.\n확인을 누르면 게시판으로 돌아가요.", cancel: "이용 안내 보기", ok: "확인", closeX: false });
      if (ok) location.reload();
      else location.href = "community_guide.html";
      return;
    }
    location.href = `community_post.html?id=${encodeURIComponent(id)}`;
  }

  /** 첫 글쓰기 이용 안내 동의 시트 → Promise<boolean> (동의하면 true) */
  function openAgreeSheet() {
    const body = document.createElement("div");
    const items = [
      ["w_icon_comment_brand.svg", "서로 존중해요", "욕설·비방·혐오 표현은 숨김 처리돼요"],
      ["w_icon_eye_off_brand.svg", "스포일러는 미리 알려주세요", '글쓰기에서 "스포일러 포함"을 켜주세요'],
      ["w_icon_megaphone_brand.svg", "광고·사칭·개인정보 공유는 안 돼요", "위반하면 커뮤니티 이용이 제한될 수 있어요"],
    ];
    body.innerHTML = `
      <div class="cmw-agree-list">${items.map(([icon, t, d]) => `
        <div class="cmw-agree-item">
          <span class="cmw-agree-icon"><img src="assets/cm/${icon}" alt="" /></span>
          <span class="cmw-agree-text"><b>${esc(t)}</b><small>${esc(d)}</small></span>
        </div>`).join("")}</div>
      <a class="cmw-agree-more" href="community_guide.html">이용 안내 전체 보기 ›</a>
      <button type="button" class="cmw-agree-check" aria-pressed="false">
        <span class="cmw-checkbox"><img src="assets/cm/w_icon_check_onchip.svg" alt="" /></span>
        이용 안내를 확인했고, 지킬게요
      </button>
      <div class="cmw-agree-cta">
        <button type="button" class="cm-btn cm-btn--primary cm-btn--block cmw-agree-go" disabled>동의하고 시작하기</button>
      </div>`;
    const sheet = openSheet({ title: "커뮤니티 이용 안내", desc: "첫 글을 쓰기 전에 꼭 확인해 주세요", body, actions: false });
    const check = body.querySelector(".cmw-agree-check");
    const go = body.querySelector(".cmw-agree-go");
    check.addEventListener("click", () => {
      const on = !check.classList.contains("is-checked");
      check.classList.toggle("is-checked", on);
      check.setAttribute("aria-pressed", on ? "true" : "false");
      go.disabled = !on;
    });
    go.addEventListener("click", () => {
      set("agreed", true);
      sheet.close("agreed");
    });
    return sheet.then((v) => v === "agreed");
  }

  /* 토스트 */
  let toastTimer;
  /* toast(msg, { plain:true, ms:3000 }) — plain: 배지 없이 가운데 정렬(여러 줄 경고용) */
  function toast(msg, opts) {
    const o = Object.assign({ plain: false, ms: 2000 }, opts);
    const frame = document.querySelector(".frame");
    if (!frame) return;
    let el = frame.querySelector(".cm-toast");
    if (!el) {
      el = document.createElement("div");
      el.className = "cm-toast";
      el.setAttribute("role", "status");
      el.innerHTML = '<span class="cm-toast-badge"><img src="assets/cm/icon_check_toast.svg" alt="" /></span><span class="cm-toast-msg"></span>';
      frame.appendChild(el);
    }
    el.classList.toggle("cm-toast--plain", o.plain);
    el.querySelector(".cm-toast-msg").textContent = msg;
    requestAnimationFrame(() => el.classList.add("is-show"));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-show"), o.ms);
  }

  // TODO: 백엔드 연동 시 서버 금칙어 검사로 교체. 지금은 프론트 화면 확인용 목업 목록
  const BAD_WORDS = ["시발", "씨발", "ㅅㅂ", "병신", "ㅂㅅ", "개새끼", "새끼", "존나", "좆", "미친놈", "미친년", "꺼져", "닥쳐", "○○"];
  function hasBadWord(text) {
    const t = String(text || "").replace(/\s+/g, "");
    return BAD_WORDS.some((w) => t.includes(w));
  }
  function warnBadWord() {
    toast("사용할 수 없는 표현이 포함되어 있어요.\n내용을 수정한 후 다시 등록해 주세요.", { plain: true, ms: 3000 });
  }
  function flash(msg) {
    try {
      sessionStorage.setItem("storit.cm.flash", msg);
    } catch (e) {}
  }
  function consumeFlash() {
    let msg = null;
    try {
      msg = sessionStorage.getItem("storit.cm.flash");
      sessionStorage.removeItem("storit.cm.flash");
    } catch (e) {}
    if (msg) setTimeout(() => toast(msg), 150);
  }

  /* 바텀시트
   * openSheet({ title, desc, options:[{label, icon, danger, chevron, value}], closeLabel })
   *   → Promise<value | null>
   * 커스텀 본문이 필요하면 openSheet({ title, desc, body: HTMLElement|string, actions: false })
   *   → { el, close } 를 sheet.ready 로 받아 직접 제어.
   */
  function frameEl() {
    return document.querySelector(".frame");
  }
  function openSheet(cfg) {
    const c = Object.assign({ closeLabel: "닫기", actions: true }, cfg);
    const frame = frameEl();
    const overlay = document.createElement("div");
    overlay.className = "cm-sheet-overlay";
    const sheet = document.createElement("div");
    sheet.className = "cm-sheet" + (c.className ? " " + c.className : "");
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    const opts = (c.options || []).map((o, i) => `
      <button type="button" class="cm-sheet-option${o.danger ? " cm-sheet-option--danger" : ""}" data-idx="${i}">
        ${o.icon ? `<img class="cm-so-icon" src="assets/cm/${o.icon}" alt="" />` : ""}
        <span>${esc(o.label)}</span>
        ${o.chevron ? '<img class="cm-so-chevron" src="assets/cm/icon_sheet_chevron.svg" alt="" />' : ""}
      </button>`).join("");
    sheet.innerHTML = `
      <div class="cm-sheet-header">
        <span class="cm-sheet-handle"></span>
        ${c.title || c.desc ? `<div class="cm-sheet-titles">
          ${c.title ? `<p class="cm-sheet-title">${esc(c.title)}</p>` : ""}
          ${c.desc ? `<p class="cm-sheet-desc">${esc(c.desc)}</p>` : ""}
        </div>` : ""}
      </div>
      <div class="cm-sheet-body">${opts}</div>
      ${c.actions ? `<div class="cm-sheet-actions"><button type="button" class="cm-btn cm-btn--secondary cm-btn--block" data-close>${esc(c.closeLabel)}</button></div>` : ""}`;
    if (c.body) {
      const bodyEl = sheet.querySelector(".cm-sheet-body");
      if (typeof c.body === "string") bodyEl.innerHTML = c.body;
      else bodyEl.appendChild(c.body);
    }
    frame.appendChild(overlay);
    frame.appendChild(sheet);

    let resolveFn;
    const p = new Promise((r) => (resolveFn = r));
    function close(val) {
      overlay.remove();
      sheet.remove();
      resolveFn(val === undefined ? null : val);
    }
    overlay.addEventListener("click", () => close(null));
    sheet.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) return close(null);
      const opt = e.target.closest(".cm-sheet-option[data-idx]");
      if (opt) {
        const o = c.options[Number(opt.dataset.idx)];
        close(o.value !== undefined ? o.value : o.label);
      }
    });
    p.el = sheet;
    p.close = close;
    return p;
  }

  /* 다이얼로그
   * dialog({ icon:"question"|"alert"|"check"|"deleted"|"cookie", title, desc,
   *          cancel:"취소"|null, ok:"확인", closeX:true, danger:false }) → Promise<boolean>
   * danger: 되돌릴 수 없는 동작(삭제)이면 확인 버튼을 진갈색으로
   */
  function dialog(cfg) {
    const c = Object.assign({ icon: "alert", ok: "확인", cancel: "취소", closeX: true }, cfg);
    const frame = frameEl();
    const overlay = document.createElement("div");
    overlay.className = "cm-dialog-overlay";
    const box = document.createElement("div");
    box.className = "cm-dialog";
    box.setAttribute("role", "alertdialog");
    box.setAttribute("aria-modal", "true");
    const glyph = { question: "?", alert: "!", check: "✓", deleted: "✕", cookie: "🍪" }[c.icon] || "!";
    box.innerHTML = `
      ${c.closeX ? '<button type="button" class="cm-dialog-close" data-v="0" aria-label="닫기"><img src="assets/cm/icon_close.svg" alt="" /></button>' : ""}
      ${c.icon ? `<div class="cm-dialog-icon"><span>${glyph}</span></div>` : ""}
      <p class="cm-dialog-title">${esc(c.title)}</p>
      ${c.desc ? `<p class="cm-dialog-desc">${esc(c.desc)}</p>` : ""}
      <div class="cm-btn-row">
        ${c.cancel ? `<button type="button" class="cm-btn cm-btn--l cm-btn--secondary" data-v="0">${esc(c.cancel)}</button>` : ""}
        <button type="button" class="cm-btn cm-btn--l ${c.danger ? "cm-btn--inverse" : "cm-btn--primary"}" data-v="1">${esc(c.ok)}</button>
      </div>`;
    frame.appendChild(overlay);
    frame.appendChild(box);
    return new Promise((resolve) => {
      function close(v) {
        overlay.remove();
        box.remove();
        resolve(v);
      }
      overlay.addEventListener("click", () => close(false));
      box.addEventListener("click", (e) => {
        const b = e.target.closest("[data-v]");
        if (b) close(b.dataset.v === "1");
      });
    });
  }

  function qs(name) {
    return new URLSearchParams(location.search).get(name);
  }

  /* 모달 중 화면 위·아래 가장자리 띠 (색·표시는 community.css .cm-edge) */
  function addEdges() {
    const edges = ["top", "bottom"].map((pos) => {
      const el = document.createElement("div");
      el.className = "cm-edge cm-edge--" + pos;
      el.setAttribute("aria-hidden", "true");
      document.body.appendChild(el);
      return el;
    });
    // 시트·튜토리얼이 열렸는지는 클래스로 알린다. Safari 는 :has() 를 요소 추가 때 다시 계산하지 않는다.
    const frame = document.querySelector(".frame");
    if (!frame) return;
    const root = document.documentElement.classList;
    const sync = () => {
      const sheet = root.toggle("cm-sheet-open", !!frame.querySelector(".cm-sheet"));
      const tut = root.toggle("cm-tutorial-open", !!frame.querySelector(".cmt-overlay"));
      const key = sheet + "/" + tut;
      // Safari 는 띠 색만 바뀌면 다시 읽지 않으므로, 상태가 바뀌면 띠를 잠깐 숨겼다가 다시 보인다
      if (key !== sync.key) {
        sync.key = key;
        edges.forEach((el) => (el.hidden = true));
        clearTimeout(sync.t);
        sync.t = setTimeout(() => edges.forEach((el) => (el.hidden = false)), 100);
      }
    };
    new MutationObserver(sync).observe(frame, { childList: true });
    sync();
  }
  if (document.body) addEdges();
  else document.addEventListener("DOMContentLoaded", addEdges);

  window.CM = {
    BOARDS, REPORT_REASONS, LIMITS, USERS,
    get state() { return state; },
    load, save, reset, set,
    user, isMine, isBlocked, hasNewInbox,
    isRestricted,
    getPost, getPosts, getHot, getComments, getComment, commentCount,
    addPost, updatePost, deletePost, togglePostLike, addView,
    addComment, updateComment, deleteComment, toggleCommentLike,
    reportPost, reportComment, block, unblock,
    fmtDate, fmtDateTime, fmtRelative, edited, esc, boardName,
    avatarHTML, reactHTML, postCardHTML, bindFeed, openPost, openAgreeSheet,
    toast, flash, consumeFlash, openSheet, dialog, qs, hasBadWord, warnBadWord,
  };

  document.addEventListener("DOMContentLoaded", consumeFlash);
})();
