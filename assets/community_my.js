/**
 * 스토릿 커뮤니티 MY (community_my.html)  ?f=posts|comments|likes
 *  F-1 내가 쓴 글 · F-5 빈 상태 · F-7/F-10 댓글 단 글(내 댓글 펼침/접기) · F-6 빈 상태
 *  F-8 좋아요한 글 · F-2 빈 상태 · F-9 이용 제한 중 배너
 *  J-1 운영 조치된 내 글 · J-2 운영 조치된 내 댓글
 */
(function () {
  const $ = (s) => document.querySelector(s);
  const esc = CM.esc;
  const R = window.CMRestrict;
  let filter = CM.qs("f") || "posts";
  if (!["posts", "comments", "likes"].includes(filter)) filter = "posts";

  const EMPTY = {
    posts: ["아직 쓴 글이 없어요", "첫 글을 올리고 이야기를 시작해보세요!", "글 쓰러 가기", "write"],
    comments: ["아직 댓글을 단 글이 없어요", "마음에 드는 글에 댓글을 남겨보세요!", "게시판 둘러보기", "board"],
    likes: ["아직 좋아요한 글이 없어요", "마음에 드는 글에 하트를 눌러 모아보세요.", "게시판 둘러보기", "board"],
  };

  /* ── 데이터 ─────────────────────────────────────── */
  function myPosts() {
    return CM.state.posts
      .filter((p) => p.authorId === "me" && (p.status === "ok" || p.status === "hidden"))
      .sort((a, b) => b.createdAt - a.createdAt);
  }
  function myComments() {
    return CM.state.comments.filter((c) => c.authorId === "me" && (c.status === "ok" || c.status === "hidden"));
  }
  /** 댓글 단 글: 글별로 내 최신 댓글 1개 */
  function commentedPosts() {
    const map = new Map();
    myComments()
      .sort((a, b) => b.createdAt - a.createdAt)
      .forEach((c) => {
        if (map.has(c.postId)) return;
        const p = CM.getPost(c.postId);
        if (p && p.status === "ok") map.set(c.postId, { post: p, comment: c });
      });
    return [...map.values()];
  }
  function likedPosts() {
    return CM.getPosts({}).filter((p) => p.liked);
  }

  /* ── 렌더 조각 ──────────────────────────────────── */
  // MY 카드: 작성자 줄 없이 제목부터 (F-1). 날짜는 절대 날짜(오늘 글은 상대 시간)
  function myCardHTML(p) {
    const base = CM.postCardHTML(p, { showBoard: false });
    return base.replace(/<div class="cm-post-author">[\s\S]*?<\/div>\s*<\/div>/, "");
  }
  function sanctionHead(kind, sanction) {
    const label = kind === "post" ? "운영 정책에 따라 숨김 처리된 게시글" : "운영 정책에 따라 숨김 처리된 댓글";
    const href = "community_sanction.html" + (sanction ? `?id=${encodeURIComponent(sanction.id)}` : "");
    return `<a class="cmy-sanction-head" href="${href}">
      <img src="assets/cm/m_icon_report.svg" alt="" />
      <span>${label}</span>
      <em>자세히<img src="assets/cm/m_icon_chevron_danger.svg" alt="" /></em>
    </a>`;
  }
  function myCommentHTML(c, sanctioned) {
    const long = c.body.length > 44;
    return `<div class="cmy-mycomment${sanctioned ? " is-sanctioned" : ""}">
      <div class="cmy-mycomment-box${long ? " is-clamped" : ""}">
        <p class="cmy-mycomment-head"><b>내 댓글</b><span>${CM.fmtRelative(c.createdAt)}</span></p>
        <p class="cmy-mycomment-body">${esc(c.body)}</p>
        ${long ? '<button type="button" class="cmy-mycomment-toggle">더보기</button>' : ""}
      </div>
    </div>`;
  }

  function renderPosts(feed) {
    const list = myPosts();
    if (!list.length) return false;
    feed.innerHTML = list
      .map((p) => {
        if (p.status === "hidden") {
          const s = R && R.sanctionFor("post", p.id);
          return `<div class="cmy-sanctioned">${sanctionHead("post", s)}${myCardHTML(p)}</div>`;
        }
        return myCardHTML(p);
      })
      .join("");
    return true;
  }
  function renderComments(feed) {
    const list = commentedPosts();
    if (!list.length) return false;
    feed.innerHTML = list
      .map(({ post, comment }) => {
        // 내가 댓글 단 글 → 댓글 반응은 "내가 씀" 상태(연노랑)
        const card = CM.postCardHTML(post).replace(
          /<button type="button" class="cm-react" data-react="comment" >\s*<img src="assets\/cm\/icon_comment_line.svg"/,
          '<button type="button" class="cm-react is-on" data-react="comment" ><img src="assets/cm/icon_comment_on.svg"'
        );
        if (comment.status === "hidden") {
          const s = R && R.sanctionFor("comment", comment.id);
          return `<div class="cmy-sanctioned">${sanctionHead("comment", s)}<div class="cmy-pair">${card}${myCommentHTML(comment, true)}</div></div>`;
        }
        return `<div class="cmy-pair">${card}${myCommentHTML(comment, false)}</div>`;
      })
      .join("");
    return true;
  }
  function renderLikes(feed) {
    const list = likedPosts();
    if (!list.length) return false;
    feed.innerHTML = list.map((p) => CM.postCardHTML(p)).join("");
    return true;
  }

  function renderEmpty(feed) {
    const [t, d, btn, act] = EMPTY[filter];
    feed.innerHTML = `<div class="cm-empty cmy-empty">
      <img class="cm-empty-illust" src="assets/cm/illust_plate_chef.svg" alt="" />
      <p class="cm-empty-title">${t}</p>
      <p class="cm-empty-desc">${d}</p>
      <button type="button" class="cm-btn cm-btn--m cm-btn--secondary" data-empty="${act}">${btn}</button>
    </div>`;
  }

  function renderCounts() {
    $('[data-count="posts"]').textContent = myPosts().length;
    $('[data-count="comments"]').textContent = myComments().length;
    $('[data-count="likes"]').textContent = likedPosts().length;
  }

  function renderRestrict() {
    const el = $(".cmy-restrict");
    const r = R && R.activeRestriction();
    el.hidden = !r;
    if (!r) return;
    const when = r.type === "perm" ? "영구 제한" : `${R.fmtShort(r.until)}까지`;
    el.querySelector(".cmy-restrict-desc").textContent = `${when} · ${r.reason || "운영 정책 위반"}`;
    el.onclick = () => {
      location.href = "community_sanction.html" + (r.sanctionId ? `?id=${encodeURIComponent(r.sanctionId)}` : "");
    };
  }

  function render() {
    document.querySelectorAll(".cmy-chips [data-filter]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.filter === filter);
    });
    renderCounts();
    renderRestrict();
    const feed = $(".cmy-feed");
    const ok = { posts: renderPosts, comments: renderComments, likes: renderLikes }[filter](feed);
    if (!ok) renderEmpty(feed);
    history.replaceState(null, "", "community_my.html" + (filter !== "posts" ? `?f=${filter}` : ""));
  }

  /* ── 이벤트 ─────────────────────────────────────── */
  document.addEventListener("click", (e) => {
    const f = e.target.closest("[data-filter]");
    if (f) {
      if (f.dataset.filter !== filter) {
        filter = f.dataset.filter;
        render();
      }
      return;
    }
    const t = e.target.closest(".cmy-mycomment-toggle");
    if (t) {
      const box = t.closest(".cmy-mycomment-box");
      const open = box.classList.toggle("is-open");
      t.textContent = open ? "접기" : "더보기";
      return;
    }
    const em = e.target.closest("[data-empty]");
    if (em) {
      if (em.dataset.empty === "write") {
        if (R && !R.guard()) return;
        location.href = "community_write.html";
      } else {
        location.href = "community.html";
      }
    }
  });
  // 카드: 좋아요 토글 / 탭하면 상세 (내 댓글 박스 탭도 해당 글 상세로)
  const feed = $(".cmy-feed");
  CM.bindFeed(feed, () => renderCounts());
  feed.addEventListener("click", (e) => {
    if (e.target.closest(".cmy-mycomment-toggle") || e.target.closest(".cmy-sanction-head")) return;
    const pair = e.target.closest(".cmy-pair");
    if (pair && e.target.closest(".cmy-mycomment")) {
      const card = pair.querySelector("[data-post]");
      if (card) location.href = `community_post.html?id=${encodeURIComponent(card.dataset.post)}`;
    }
  });

  if ((CM.state.inbox || []).some((n) => !n.read)) $(".cmy-mailbox").classList.add("has-new");

  render();
})();
