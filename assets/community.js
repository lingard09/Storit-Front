/**
 * 커뮤니티 메인 (community.html)
 * ?tab=all|work|free &cat=<카테고리> &sort=latest|popular
 */
(function () {
  const EMPTY = {
    work: { "": ["아직 작품 게시판에 글이 없어요", "재미있게 본 웹툰 이야기를 나눠보세요!"],
      추천해요: ["아직 추천 글이 없어요", "재미있게 본 웹툰을 추천해 주세요!"],
      추천받아요: ["아직 추천을 구하는 글이 없어요", "보고 싶은 웹툰 취향을 남겨보세요!"],
      팬아트: ["아직 팬아트가 없어요", "첫 번째 팬아트를 올려보세요!"] },
    free: { "": ["아직 자유 게시판에 글이 없어요", "자유롭게 이야기를 나눠보세요!"],
      잡담: ["아직 잡담이 없어요", "가볍게 첫 이야기를 꺼내보세요!"],
      창작: ["아직 창작 글이 없어요", "직접 만든 이야기를 공유해 주세요!"] },
  };

  // URL 동기화(replaceState)가 ?tutorial=1 을 지우기 전에 기억해 둔다 (community_tutorial.js 가 읽음)
  window.CMInitialTutorial = CM.qs("tutorial") === "1";

  const view = {
    tab: CM.qs("tab") || "all",
    cat: CM.qs("cat") || "",
    sort: CM.qs("sort") || "latest",
  };
  if (!["all", "work", "free"].includes(view.tab)) view.tab = "all";

  const $ = (s) => document.querySelector(s);
  const feed = $(".cmm-feed");
  const scroll = $(".cm-scroll");

  // 새로고침·뒤로가기 시 같은 탭/카테고리로 복귀하도록 URL 동기화
  function syncUrl() {
    const q = new URLSearchParams();
    if (view.tab !== "all") q.set("tab", view.tab);
    if (view.cat) q.set("cat", view.cat);
    if (view.sort !== "latest") q.set("sort", view.sort);
    const s = q.toString();
    history.replaceState(null, "", "community.html" + (s ? "?" + s : ""));
    try {
      sessionStorage.setItem("storit.cm.lastBoard", location.href);
    } catch (e) {}
  }

  function renderTabs() {
    document.querySelectorAll(".cm-tab[data-tab]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.tab === view.tab);
    });
    $('.cmm-board-head[data-for="all"]').hidden = view.tab !== "all";
    $('.cmm-board-head[data-for="board"]').hidden = view.tab === "all";
  }

  function renderSort() {
    document.querySelectorAll("[data-sort]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.sort === view.sort);
    });
  }

  function renderCats() {
    if (view.tab === "all") return;
    const cats = ["", ...CM.BOARDS[view.tab].cats];
    $(".cmm-cat-chips").innerHTML = cats
      .map((c) => `<button type="button" class="cm-chip${c === view.cat ? " is-active" : ""}" data-cat="${CM.esc(c)}">${c || "전체"}</button>`)
      .join("");
  }

  function hotCardHTML(p) {
    const img = p.spoiler ? null : p.images[0];
    const cc = CM.commentCount(p.id);
    const heart = img ? "icon_heart_filled_white.svg" : "icon_heart_filled_brand.svg";
    const cmt = img ? "icon_comment_white.svg" : "icon_comment_gray.svg";
    return `<button type="button" class="cmm-hot-card${img ? " has-image" : ""}" data-post="${p.id}">
      ${img ? `<img class="cmm-hot-bg" src="${CM.esc(img)}" alt="" />` : '<img class="cmm-hot-illust" src="assets/cm/illust_chef.svg" alt="" />'}
      <span class="cmm-hot-tag">${CM.esc(p.cat)}</span>
      <span class="cmm-hot-bottom">
        <span class="cmm-hot-title">${CM.esc(p.title)}</span>
        <span class="cmm-hot-stats">
          <span><img src="assets/cm/${heart}" alt="" />${p.likes}</span>
          <span><img src="assets/cm/${cmt}" alt="" />${cc}</span>
        </span>
      </span>
    </button>`;
  }

  function renderHot() {
    // 후보가 3개 미만이면 있는 만큼만, 하나도 없으면 HOT 영역 숨김
    const hot = CM.getHot();
    $(".cmm-hot").hidden = !hot.length;
    $(".cmm-hot-list").innerHTML = hot.map(hotCardHTML).join("");
  }

  function renderFeed() {
    const filter = { sort: view.sort };
    if (view.tab !== "all") filter.board = view.tab;
    if (view.cat) filter.cat = view.cat;
    const posts = CM.getPosts(filter);
    const empty = !posts.length && view.tab !== "all";
    // 빈 상태에는 정렬 텍스트를 숨김
    $(".cmm-sort-row").hidden = empty;
    if (empty) {
      const [t, d] = EMPTY[view.tab][view.cat] || EMPTY[view.tab][""];
      feed.innerHTML = `<div class="cm-empty">
        <img class="cm-empty-illust" src="assets/cm/illust_plate_chef.svg" alt="" />
        <p class="cm-empty-title">${t}</p>
        <p class="cm-empty-desc">${d}</p>
      </div>`;
      return;
    }
    // 특정 카테고리를 보고 있어도 카드의 카테고리 태그는 표시
    feed.innerHTML = posts.map((p) => CM.postCardHTML(p)).join("");
  }

  function render() {
    renderTabs();
    renderSort();
    renderCats();
    if (view.tab === "all") renderHot();
    renderFeed();
    syncUrl();
  }

  document.querySelector(".cm-tabs").addEventListener("click", (e) => {
    const t = e.target.closest("[data-tab]");
    if (!t || t.dataset.tab === view.tab) return;
    view.tab = t.dataset.tab;
    view.cat = "";
    scroll.scrollTop = 0;
    render();
  });
  document.addEventListener("click", (e) => {
    const s = e.target.closest("[data-sort]");
    if (s && s.dataset.sort !== view.sort) {
      view.sort = s.dataset.sort;
      render();
      return;
    }
    const c = e.target.closest("[data-cat]");
    if (c && c.dataset.cat !== view.cat) {
      view.cat = c.dataset.cat;
      render();
    }
  });
  $(".cmm-hot-list").addEventListener("click", (e) => {
    const card = e.target.closest("[data-post]");
    if (card) CM.openPost(card.dataset.post);
  });
  CM.bindFeed(feed, () => {
    if (view.tab === "all") renderHot();
  });

  // 글쓰기 FAB: 진입한 게시판·카테고리가 기본 선택됨
  $(".cmm-fab").addEventListener("click", async () => {
    if (window.CMMainHooks && window.CMMainHooks.beforeWrite && window.CMMainHooks.beforeWrite() === false) return;
    // 첫 글쓰기면 이용 안내 동의를 받은 뒤 이동
    if (!CM.state.agreed && !(await CM.openAgreeSheet())) return;
    const q = new URLSearchParams();
    if (view.tab !== "all") q.set("board", view.tab);
    if (view.cat) q.set("cat", view.cat);
    const s = q.toString();
    location.href = "community_write.html" + (s ? "?" + s : "");
  });

  // 편지함을 마지막으로 연 뒤 온 안 읽은 소식이 있으면 점 표시 (연 적 없으면 기본 표시)
  const inbox = CM.state.inbox || [];
  const seenAt = CM.state.inboxSeenAt || 0;
  if (!seenAt || inbox.some((n) => !n.read && n.ts > seenAt)) $(".cmm-mailbox").classList.add("has-new");

  window.CMMain = { view, render };
  render();
})();
