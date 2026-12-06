/**
 * 스토릿 커뮤니티 - 게시글 상세 (community_post.html?id=<postId>)
 *
 * 섹션 4 게시글 보기 · 관리
 *  C-1 상세(댓글 없음) · C-8 관련 게시글 · C-9 이미지 크게 보기 · C-17 스포일러 글
 *  D-1 내 게시글 옵션 → 복사(D-12) · 수정(community_write.html?edit=) · 삭제(D-2 → A-3/D-10 복귀)
 *  D-3 남의 게시글 옵션 → 신고(D-6/D-7 → D-8, 중복 E-6) · 작성자 차단(D-15 → D-16 피드 복귀)
 *  D-13 공유 시트 → 링크 복사(D-14)
 *  E-1 삭제된 글 · E-2 운영정책 숨김 글 · J-3 내 글 숨김(작성자만)
 * 섹션 6 댓글 · 대화
 *  C-2 댓글 있음 · C-3 입력 중 · C-7 사진 첨부 · C-4 답글 · C-14 사진 댓글 등록 · C-15 300자 초과
 *  D-4 내 댓글 옵션 → 수정(C-5, 사진 C-12, 이탈 C-13) · 삭제(E-5 → E-8)
 *  D-5 남의 댓글 옵션 → 신고(D-9 → D-11, 중복 E-7) · 작성자 차단(→ C-18)
 *  E-3/E-4 그새 삭제·숨김된 댓글에 반응 · C-11 삭제·숨김 댓글의 답글
 */
(function () {
  const $ = (s, el) => (el || document).querySelector(s);
  const esc = CM.esc;
  const frame = $(".frame");
  const scroll = $(".cmp-scroll");
  const content = $(".cmp-content");
  const input = $(".cmp-input");
  const ta = $(".cmp-input-field textarea");
  const sendBtn = $(".cmp-input-send");
  const fileInput = $(".cmp-input-file");

  const REASONS = [
    "욕설 및 타인에 대한 비방",
    "분쟁 유발 및 커뮤니티 이용 방해",
    "음란·폭력 등 부적절한 콘텐츠",
    "개인정보·저작권 침해",
    "사칭 및 부적절한 홍보",
    "스포일러 표기 누락",
    "기타",
  ];
  const MAX_COMMENT = CM.LIMITS.comment; // 300
  const MAX_ETC = CM.LIMITS.reportEtc; // 100

  const postId = CM.qs("id");
  let post = CM.getPost(postId);
  let sort = "asc"; // 등록순(기본) | desc 최신순
  let spoilerOpen = false;
  /** 입력 모드: null | {type:"reply", targetId, parentId, nick} | {type:"edit", id, orig:{body,image}} */
  let mode = null;
  let attach = null; // 첨부 사진 (dataURL 또는 경로)

  /* ── 이동 ──────────────────────────────────────────── */
  function lastBoard() {
    let url = null;
    try {
      url = sessionStorage.getItem("storit.cm.lastBoard");
    } catch (e) {}
    return url || "community.html";
  }
  /** 삭제·차단 후 돌아갈 곳: MY 에서 왔으면 MY, 아니면 보던 게시판 */
  function returnUrl() {
    const ref = document.referrer || "";
    if (/community_my\.html/.test(ref)) return ref;
    if (/community_inbox\.html/.test(ref)) return ref;
    return lastBoard();
  }
  function goBack() {
    const ref = document.referrer || "";
    if (/community[^/]*\.html/.test(ref) && history.length > 1) history.back();
    else location.href = lastBoard();
  }
  function boardUrl(p) {
    return `community.html?tab=${p.board}&cat=${encodeURIComponent(p.cat)}`;
  }

  /* ── 공통 렌더 조각 ────────────────────────────────── */
  function likeS(count, on) {
    return `<span class="cm-react cm-react--s${on ? " is-on" : ""}"><img src="assets/cm/${on ? "icon_heart_on.svg" : "icon_heart_line.svg"}" alt="" />${count}</span>`;
  }
  function boxRow(kind, isReply) {
    const m = {
      deleted: ["icon_trash_brown.svg", "삭제된 댓글입니다."],
      hidden: ["icon_eye_off.svg", "관리자에 의해 숨김 처리된 댓글입니다."],
      blocked: ["icon_eye_off.svg", "차단한 사용자의 댓글입니다."],
    }[kind];
    return `<div class="cmp-comment-box-row${isReply ? " is-reply" : ""}"><div class="cmp-comment-box"><img src="assets/cm/${m[0]}" alt="" />${m[1]}</div></div>`;
  }
  function commentHTML(c, isReply) {
    if (c.status === "deleted") return boxRow("deleted", isReply);
    if (c.status === "hidden") return boxRow("hidden", isReply);
    if (CM.isBlocked(c.authorId)) return boxRow("blocked", isReply);
    const u = CM.user(c.authorId);
    const target = mode && ((mode.type === "reply" && mode.targetId === c.id) || (mode.type === "edit" && mode.id === c.id));
    return `<div class="cmp-comment${isReply ? " is-reply" : ""}${target ? " is-target" : ""}" data-comment="${c.id}">
      ${CM.avatarHTML("s")}
      <div class="cmp-comment-main">
        <div class="cmp-comment-top">
          <span class="cmp-comment-nick">${esc(u.nick)}</span><span class="cm-lv">LV. ${u.lv}</span>
          <span class="cmp-comment-time">${CM.edited(c)}${CM.fmtRelative(c.createdAt)}</span>
          <button type="button" class="cmp-comment-more" data-act="c-more" aria-label="댓글 옵션"><img src="assets/cm/icon_more_sm.svg" alt="" /></button>
        </div>
        ${c.body ? `<p class="cmp-comment-body">${esc(c.body)}</p>` : ""}
        ${c.image ? `<img class="cmp-comment-photo" data-act="c-photo" src="${esc(c.image)}" alt="" />` : ""}
        <div class="cmp-comment-actions">
          <button type="button" data-act="c-like">${likeS(c.likes, c.liked)}</button>
          <button type="button" class="cmp-reply-btn" data-act="c-reply">답글쓰기</button>
        </div>
      </div>
    </div>`;
  }
  /** 화면에 그릴 댓글 목록(최상위 정렬 + 답글은 등록순으로 바로 아래) */
  function orderedComments() {
    const all = CM.getComments(post.id);
    const tops = all.filter((c) => !c.parentId).sort((a, b) => (sort === "asc" ? a.createdAt - b.createdAt : b.createdAt - a.createdAt));
    const out = [];
    tops.forEach((t) => {
      out.push([t, false]);
      all.filter((c) => c.parentId === t.id).sort((a, b) => a.createdAt - b.createdAt).forEach((r) => out.push([r, true]));
    });
    // 부모가 없어진 답글(데이터 정리 누락 대비)
    all.filter((c) => c.parentId && !all.some((t) => t.id === c.parentId)).forEach((r) => out.push([r, true]));
    return out;
  }

  /* ── 페이지 렌더 ───────────────────────────────────── */
  function crumbText(p) {
    return p.board === "work" ? `작품 · ${p.cat}` : CM.boardName(p);
  }
  function bodyHTML(p) {
    const showSpoiler = p.spoiler && !spoilerOpen && !CM.isMine(p);
    if (showSpoiler) {
      const desc = p.webtoon ? `「${p.webtoon}」의 전개나 결말이\n담겨 있을 수 있어요.` : "작품의 전개나 결말이\n담겨 있을 수 있어요.";
      return `<div class="cmp-spoiler">
        <img src="assets/cm/p_icon_eye_off_28.svg" alt="" />
        <b>스포일러가 포함된 글이에요</b>
        <p>${esc(desc)}</p>
        <button type="button" class="cm-btn cm-btn--l cm-btn--secondary" data-act="spoiler">내용 보기</button>
      </div>`;
    }
    const imgs = p.images || [];
    return `<p class="cmp-body">${esc(p.body)}</p>
      ${imgs.length ? `<div class="cmp-slider">
        <div class="cmp-slider-track">${imgs.map((src, i) => `<img src="${esc(src)}" data-act="viewer" data-idx="${i}" alt="" />`).join("")}</div>
        ${imgs.length > 1 ? `<span class="cmp-slider-count">1 / ${imgs.length}</span>` : ""}
      </div>` : ""}`;
  }
  function relatedHTML(p) {
    const list = CM.getPosts({ board: p.board, cat: p.cat }).filter((x) => x.id !== p.id).slice(0, 3);
    if (!list.length) return "";
    return `<div class="cm-divider"></div>
    <section class="cmp-related">
      <div class="cmp-related-head">
        <p>${esc(CM.boardName(p))}의 다른 글</p>
        <a class="cmp-related-more" href="${boardUrl(p)}">더보기<img src="assets/cm/p_icon_chevron_related.svg" alt="" /></a>
      </div>
      ${list.map((x) => `<button type="button" class="cmp-related-item" data-act="related" data-id="${x.id}">
        <span class="cmp-related-text"><b>${esc(x.title)}</b><small>${CM.fmtRelative(x.createdAt)}</small></span>
        ${likeS(x.likes, false)}
        <span class="cm-react cm-react--s"><img src="assets/cm/icon_comment_line.svg" alt="" />${CM.commentCount(x.id)}</span>
      </button>`).join("")}
    </section>`;
  }

  function render(keepScroll) {
    const top = scroll.scrollTop;
    post = CM.getPost(postId);
    const mine = CM.isMine(post);
    const hidden = post.status === "hidden";
    const u = CM.user(post.authorId);
    const items = hidden ? [] : orderedComments();
    const count = hidden ? CM.getComments(post.id).length : items.length;

    let html = "";
    if (hidden) {
      html += `<section class="cmp-sanction">
        <div class="cmp-sanction-card">
          <img src="assets/cm/p_icon_report_red.svg" alt="" />
          <div><b>운영 정책 위반으로\n숨김 처리된 게시글이에요</b>
          <small>이 안내는 작성자 본인에게만 보여요.\n다른 이용자에게는 글이 보이지 않아요.</small></div>
        </div>
        <div class="cm-btn-row">
          <button type="button" class="cm-btn cm-btn--l cm-btn--secondary" data-act="policy">운영 정책 보기</button>
          <button type="button" class="cm-btn cm-btn--l cm-btn--primary" data-act="sanction">조치 사유 보기</button>
        </div>
      </section>`;
    }
    html += `<article class="cmp-post">
      <a class="cmp-crumb" href="${boardUrl(post)}">${esc(crumbText(post))}<img src="assets/cm/icon_chevron_right_sm.svg" alt="" /></a>
      <div class="cmp-author">${CM.avatarHTML("m")}<div class="cmp-author-who"><span class="cm-nick">${esc(u.nick)}</span><span class="cm-lv">LV. ${u.lv}</span></div></div>
      <h1 class="cmp-title">${esc(post.title)}</h1>
      ${post.board === "work" && post.webtoon ? `<span class="cm-webtoon-tag">${esc(post.webtoon)}</span>` : ""}
      ${bodyHTML(post)}
      <p class="cmp-meta">${CM.edited(post)}${Date.now() - post.createdAt < 60000 ? "방금 전" : CM.fmtDateTime(post.createdAt)} · 조회수 ${post.views}</p>
      <div class="cmp-reacts">
        ${CM.reactHTML("like", post.likes, post.liked, 'data-act="p-like"')}
        ${CM.reactHTML("comment", count, false, 'data-act="p-comment"')}
      </div>
    </article>
    <div class="cm-divider"></div>
    <div class="cmp-comments-head">
      <p>댓글 ${count}</p>
      <div class="cm-sort">
        <button type="button" data-sort="asc" class="${sort === "asc" ? "is-active" : ""}">등록순</button><i></i>
        <button type="button" data-sort="desc" class="${sort === "desc" ? "is-active" : ""}">최신순</button>
      </div>
    </div>`;
    if (hidden) {
      html += `<div class="cmp-empty"><img src="assets/cm/p_illust_dough_chef.svg" alt="" /><p>숨김 처리된 글이라\n댓글을 보거나 쓸 수 없어요.</p></div>`;
    } else if (!items.length) {
      html += `<div class="cmp-empty"><img src="assets/cm/p_illust_dough_chef.svg" alt="" /><p>아직 댓글이 없어요.\n첫 번째 댓글을 남겨보세요!</p></div>`;
    } else {
      html += `<div class="cmp-comments">${items.map(([c, r]) => commentHTML(c, r)).join("")}</div>`;
    }
    if (!hidden) html += relatedHTML(post);

    content.innerHTML = html;
    input.hidden = hidden;
    frame.classList.toggle("is-noinput", hidden);
    bindSlider();
    layoutInput();
    if (keepScroll) scroll.scrollTop = top;
    void mine;
  }

  function bindSlider() {
    const track = $(".cmp-slider-track", content);
    const badge = $(".cmp-slider-count", content);
    if (!track || !badge) return;
    const n = track.children.length;
    track.addEventListener("scroll", () => {
      const i = Math.round(track.scrollLeft / track.clientWidth);
      badge.textContent = `${i + 1} / ${n}`;
    }, { passive: true });
  }

  /* ── 이미지 크게 보기 (C-9) ────────────────────────── */
  function openViewer(images, start) {
    const v = document.createElement("div");
    v.className = "cmp-viewer";
    v.setAttribute("role", "dialog");
    v.innerHTML = `<div class="cmp-viewer-bar">
        <button type="button" data-close aria-label="닫기"><img src="assets/cm/p_icon_close_white.svg" alt="" /></button>
        <span class="cmp-viewer-count">${start + 1} / ${images.length}</span><i></i>
      </div>
      <div class="cmp-viewer-track">${images.map((s) => `<img src="${esc(s)}" alt="" />`).join("")}</div>
      ${images.length > 1 ? `<div class="cmp-viewer-dots">${images.map((_, i) => `<i class="${i === start ? "is-on" : ""}"></i>`).join("")}</div>` : ""}`;
    frame.appendChild(v);
    const track = $(".cmp-viewer-track", v);
    track.scrollLeft = start * 375;
    track.addEventListener("scroll", () => {
      const i = Math.round(track.scrollLeft / 375);
      $(".cmp-viewer-count", v).textContent = `${i + 1} / ${images.length}`;
      v.querySelectorAll(".cmp-viewer-dots i").forEach((d, k) => d.classList.toggle("is-on", k === i));
    }, { passive: true });
    v.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) v.remove();
    });
  }

  /* ── 클립보드 ──────────────────────────────────────── */
  function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).catch(() => {});
    } catch (e) {}
    const t = document.createElement("textarea");
    t.value = text;
    t.style.position = "fixed";
    t.style.opacity = "0";
    document.body.appendChild(t);
    t.select();
    try {
      document.execCommand("copy");
    } catch (e) {}
    t.remove();
    return Promise.resolve();
  }

  /* ── 신고 시트 (D-6/D-7 게시글 · D-9 댓글) ─────────── */
  function openReport(kind) {
    const isPost = kind === "post";
    const body = document.createElement("div");
    body.innerHTML = `
      <a class="cmp-guide-link" href="community_guide.html">커뮤니티 이용 안내 보기 ›</a>
      <div class="cmp-reasons">${REASONS.map((r, i) => `<button type="button" class="cmp-radio" data-reason="${i}"><img src="assets/cm/p_radio_off.svg" alt="" />${esc(r)}</button>`).join("")}</div>
      <div class="cmp-etc" hidden>
        <div class="cmp-etc-head"><b>상세 사유 (필수)</b><small class="cmp-etc-count">0 / ${MAX_ETC}</small></div>
        <textarea maxlength="${MAX_ETC}" placeholder="신고 사유를 자세히 적어 주세요."></textarea>
      </div>`;
    const sheet = CM.openSheet({
      title: isPost ? "게시글 신고" : "댓글 신고",
      desc: "신고 내용은 익명으로 접수되며, 운영정책에 따라 검토됩니다.",
      body,
      actions: false,
      className: "cmp-report-sheet",
    });
    const btns = document.createElement("div");
    btns.className = "cmp-sheet-btns cm-btn-row";
    btns.innerHTML = `<button type="button" class="cm-btn cm-btn--secondary" data-r="cancel">취소</button>
      <button type="button" class="cm-btn cm-btn--primary" data-r="submit" disabled>제출</button>`;
    sheet.el.appendChild(btns);

    let picked = -1;
    const etc = $(".cmp-etc", body);
    const etcTa = $("textarea", etc);
    const submit = $('[data-r="submit"]', btns);
    function sync() {
      const isEtc = picked === REASONS.length - 1;
      etc.hidden = !isEtc;
      $(".cmp-etc-count", body).textContent = `${etcTa.value.length} / ${MAX_ETC}`;
      submit.disabled = picked < 0 || (isEtc && !etcTa.value.trim());
      body.querySelectorAll(".cmp-radio").forEach((b) => {
        $("img", b).src = `assets/cm/${Number(b.dataset.reason) === picked ? "p_radio_on" : "p_radio_off"}.svg`;
      });
    }
    body.addEventListener("click", (e) => {
      const r = e.target.closest("[data-reason]");
      if (!r) return;
      picked = Number(r.dataset.reason);
      sync();
      if (picked === REASONS.length - 1) {
        etcTa.focus();
        etc.scrollIntoView({ block: "end" });
      }
    });
    etcTa.addEventListener("input", sync);
    return new Promise((resolve) => {
      btns.addEventListener("click", (e) => {
        const b = e.target.closest("[data-r]");
        if (!b || b.disabled) return;
        if (b.dataset.r === "cancel") {
          sheet.close(null);
          return resolve(null);
        }
        sheet.close(null);
        resolve({ reason: REASONS[picked], detail: etcTa.value.trim() });
      });
      sheet.then((v) => {
        if (v === null) resolve(null);
      });
    });
  }
  function reportDone() {
    return CM.dialog({ icon: "check", title: "신고가 접수되었어요", desc: "운영 정책에 따라 꼼꼼히 검토할게요.\n불편을 드려 죄송해요.", cancel: null, closeX: false });
  }

  /* ── 차단 (D-15) ───────────────────────────────────── */
  function confirmBlock(userId) {
    const nick = CM.user(userId).nick;
    return CM.dialog({
      icon: "alert",
      title: `${nick}님을 차단할까요?`,
      desc: "차단하면 이 사용자의 글과 댓글이 보이지 않고\n이 사용자가 남긴 알림도 받지 않아요.\n차단은 커뮤니티 MY에서 풀 수 있어요.",
      cancel: "취소",
      ok: "차단하기",
      closeX: false,
    }).then((ok) => {
      if (ok) CM.block(userId);
      return ok ? nick : null;
    });
  }

  /* ── 게시글 옵션 ───────────────────────────────────── */
  async function postOptions() {
    const mine = CM.isMine(post);
    const options = mine
      ? [
          { label: "복사하기", icon: "icon_sheet_copy.svg", value: "copy" },
          { label: "수정하기", icon: "icon_sheet_pencil.svg", chevron: true, value: "edit" },
          { label: "삭제하기", icon: "icon_sheet_trash.svg", danger: true, value: "delete" },
        ]
      : [
          { label: "복사하기", icon: "icon_sheet_copy.svg", value: "copy" },
          { label: "신고하기", icon: "p_icon_flag.svg", chevron: true, value: "report" },
          { label: "작성자 차단하기", icon: "p_icon_block.svg", chevron: true, value: "block" },
        ];
    if (post.status === "hidden") options.splice(mine ? 1 : 0, 1); // 숨김 글은 수정 불가
    const v = await CM.openSheet({ title: "게시글 옵션", options });
    if (v === "copy") {
      await copyText(`${post.title}\n\n${post.body}`);
      CM.toast("게시글 내용을 복사했어요.");
    } else if (v === "edit") {
      location.href = `community_write.html?edit=${encodeURIComponent(post.id)}`;
    } else if (v === "delete") {
      const ok = await CM.dialog({ icon: "alert", title: "게시글을 삭제할까요?", desc: "삭제된 게시글과 댓글은 복구할 수 없어요.", cancel: "취소", ok: "삭제하기" });
      if (!ok) return;
      const back = returnUrl();
      CM.deletePost(post.id);
      CM.flash("게시글이 삭제됐어요.");
      location.replace(back);
    } else if (v === "report") {
      if (CM.state.reportedPosts.indexOf(post.id) !== -1) {
        return CM.dialog({ icon: "alert", title: "이미 신고한 게시글이에요", desc: "같은 게시글은 한 번만 신고할 수 있어요.\n운영 정책에 따라 검토 중이에요.", cancel: null, closeX: false });
      }
      const r = await openReport("post");
      if (!r) return;
      CM.reportPost(post.id, r);
      reportDone();
    } else if (v === "block") {
      const nick = await confirmBlock(post.authorId);
      if (!nick) return;
      CM.flash(`${nick}님을 차단했어요.`);
      location.replace(lastBoard());
    }
  }

  async function shareSheet() {
    const v = await CM.openSheet({
      title: "공유하기",
      options: [
        { label: "링크 복사하기", icon: "icon_sheet_copy.svg", value: "link" },
        { label: "카카오톡으로 공유하기", icon: "p_icon_kakao.svg", value: "kakao" },
      ],
    });
    if (v === "link") {
      await copyText(location.href);
      CM.toast("링크를 복사했어요.");
    } else if (v === "kakao") {
      // TODO: 카카오 SDK 연동 (디자인 미정 — 임시 안내)
      CM.toast("카카오톡 공유는 앱에서 지원돼요.");
    }
  }

  /* ── 댓글: 그새 삭제·숨김됐는지 확인 (E-3/E-4) ─────── */
  async function guardComment(id) {
    CM.load(); // 다른 탭·서버에서 바뀐 상태 반영
    const c = CM.getComment(id);
    if (!c || c.status === "deleted") {
      await CM.dialog({ icon: "deleted", title: "삭제된 댓글이에요", desc: "댓글이 삭제되어 더 이상 볼 수 없어요.\n확인을 누르면 게시글로 돌아가요.", cancel: null, closeX: false });
      render(true);
      return null;
    }
    if (c.status === "hidden") {
      const ok = await CM.dialog({ icon: "alert", title: "확인할 수 없는 댓글이에요", desc: "운영 정책에 따라 볼 수 없는 댓글이에요.\n확인을 누르면 게시글로 돌아가요.", cancel: "이용 안내 보기", ok: "확인", closeX: false });
      if (!ok) location.href = "community_guide.html";
      else render(true);
      return null;
    }
    return c;
  }

  /* Figma D-4/D-5: 옵션 시트·신고·삭제 확인이 떠 있는 동안 대상 댓글을 연노랑으로 강조 */
  async function commentOptions(id) {
    const c = await guardComment(id); // 삭제·숨김 안내(E-3/E-4)는 강조 없이
    if (!c) return;
    const el = document.querySelector(`.cmp-comment[data-comment="${id}"]`);
    if (el) el.classList.add("is-target");
    try {
      await commentOptionsFlow(c);
    } finally {
      const cur = document.querySelector(`.cmp-comment[data-comment="${id}"]`);
      const keep = mode && ((mode.type === "edit" && mode.id === id) || (mode.type === "reply" && mode.targetId === id));
      if (cur && !keep) cur.classList.remove("is-target");
    }
  }
  async function commentOptionsFlow(c) {
    const mine = CM.isMine(c);
    const v = await CM.openSheet({
      title: "댓글 옵션",
      options: mine
        ? [
            { label: "수정하기", icon: "icon_sheet_pencil.svg", chevron: true, value: "edit" },
            { label: "삭제하기", icon: "icon_sheet_trash.svg", danger: true, value: "delete" },
          ]
        : [
            { label: "신고하기", icon: "p_icon_flag.svg", chevron: true, value: "report" },
            { label: "작성자 차단하기", icon: "p_icon_block.svg", chevron: true, value: "block" },
          ],
    });
    if (v === "edit") {
      startEdit(c);
    } else if (v === "delete") {
      const ok = await CM.dialog({ icon: "alert", title: "댓글을 삭제할까요?", desc: "삭제된 댓글은 복구할 수 없어요.", cancel: "취소", ok: "삭제하기" });
      if (!ok) return;
      if (mode && mode.type === "edit" && mode.id === c.id) clearMode();
      CM.deleteComment(c.id);
      render(true);
      CM.toast("댓글이 삭제됐어요.");
    } else if (v === "report") {
      if (CM.state.reportedComments.indexOf(c.id) !== -1) {
        return CM.dialog({ icon: "alert", title: "이미 신고한 댓글이에요", desc: "같은 댓글은 한 번만 신고할 수 있어요.\n운영 정책에 따라 검토 중이에요.", cancel: null, closeX: false });
      }
      const r = await openReport("comment");
      if (!r) return;
      CM.reportComment(c.id, r);
      reportDone();
    } else if (v === "block") {
      const nick = await confirmBlock(c.authorId);
      if (!nick) return;
      render(true);
      CM.toast(`${nick}님을 차단했어요.`);
    }
  }

  /* ── 입력바 ────────────────────────────────────────── */
  function layoutInput() {
    const h = input.hidden ? 0 : input.offsetHeight;
    frame.style.setProperty("--cmp-input-h", h + "px");
    frame.style.setProperty("--cm-toast-bottom", (h ? h + 16 : 34) + "px");
  }
  function autosize() {
    ta.style.height = "21px";
    ta.style.height = Math.min(ta.scrollHeight, 84) + "px";
    layoutInput();
  }
  function hasContent() {
    const v = ta.value.trim();
    if (mode && mode.type === "reply") return v.length > 0 && v !== `@${mode.nick}` || !!attach;
    return v.length > 0 || !!attach;
  }
  function dirtyEdit() {
    return mode && mode.type === "edit" && (ta.value !== mode.orig.body || attach !== mode.orig.image);
  }
  function syncInput() {
    sendBtn.disabled = !hasContent() || (mode && mode.type === "edit" && !dirtyEdit());
    const ctx = $(".cmp-input-context");
    ctx.hidden = !mode;
    if (mode) $(".cmp-input-context-text").textContent = mode.type === "reply" ? `${mode.nick}님에게 답글 쓰는 중` : "댓글 수정 중";
    $(".cmp-input-attach").hidden = !attach;
    if (attach) $(".cmp-photo-tile-img").src = attach;
    autosize();
  }
  let limitTimer;
  function limitToast() {
    let el = $(".cmp-limit-toast", frame);
    if (!el) {
      el = document.createElement("div");
      el.className = "cmp-limit-toast";
      el.setAttribute("role", "status");
      el.textContent = `댓글은 ${MAX_COMMENT}자까지 쓸 수 있어요.`;
      frame.appendChild(el);
    }
    requestAnimationFrame(() => el.classList.add("is-show"));
    clearTimeout(limitTimer);
    limitTimer = setTimeout(() => el.classList.remove("is-show"), 2000);
  }
  function clearMode() {
    mode = null;
    attach = null;
    ta.value = "";
    syncInput();
  }
  function canWrite() {
    return !(window.CMRestrict && CMRestrict.guard() === false);
  }
  async function startReply(c) {
    if (!canWrite()) return;
    if (dirtyEdit() && !(await confirmLeaveEdit())) return;
    const nick = CM.user(c.authorId).nick;
    mode = { type: "reply", targetId: c.id, parentId: c.parentId || c.id, nick };
    attach = null;
    ta.value = `@${nick} `;
    render(true);
    syncInput();
    ta.focus();
    ta.setSelectionRange(ta.value.length, ta.value.length);
    scrollToComment(c.id);
  }
  function startEdit(c) {
    mode = { type: "edit", id: c.id, orig: { body: c.body, image: c.image || null } };
    attach = c.image || null;
    ta.value = c.body;
    render(true);
    syncInput();
    ta.focus();
    scrollToComment(c.id);
  }
  function scrollToComment(id) {
    const el = content.querySelector(`[data-comment="${id}"]`);
    if (el) el.scrollIntoView({ block: "nearest" });
  }
  /** C-13: 수정 중 이탈 확인. true = 나가기(수정 취소) */
  async function confirmLeaveEdit() {
    const keep = await CM.dialog({ icon: "question", title: "댓글 수정을 그만둘까요?", desc: "지금 나가면 수정한 내용이 저장되지 않아요.", cancel: "나가기", ok: "계속 수정" });
    if (keep) {
      ta.focus();
      return false;
    }
    clearMode();
    render(true);
    return true;
  }

  /* B-11 과 같은 구성의 첫 댓글 이용 안내 동의 시트 */
  function openAgree() {
    const body = document.createElement("div");
    body.innerHTML = `<div class="cmp-agree-rules">
        <div class="cmp-agree-rule"><span class="cmp-agree-icon"><img src="assets/cm/p_agree_comment.svg" alt="" /></span><div><b>서로 존중해요</b><small>욕설·비방·혐오 표현은 숨김 처리돼요</small></div></div>
        <div class="cmp-agree-rule"><span class="cmp-agree-icon"><img src="assets/cm/p_agree_eyeoff.svg" alt="" /></span><div><b>스포일러는 미리 알려주세요</b><small>글쓰기에서 "스포일러 포함"을 켜주세요</small></div></div>
        <div class="cmp-agree-rule"><span class="cmp-agree-icon"><img src="assets/cm/p_agree_megaphone.svg" alt="" /></span><div><b>광고·사칭·개인정보 공유는 안 돼요</b><small>위반하면 커뮤니티 이용이 제한될 수 있어요</small></div></div>
      </div>
      <a class="cmp-agree-all" href="community_guide.html">이용 안내 전체 보기 ›</a>
      <button type="button" class="cmp-agree-check"><span class="cmp-checkbox"></span>이용 안내를 확인했고, 지킬게요</button>
      <div class="cmp-agree-btn"><button type="button" class="cm-btn cm-btn--primary cm-btn--block" disabled>동의하고 시작하기</button></div>`;
    const sheet = CM.openSheet({ title: "커뮤니티 이용 안내", desc: "첫 댓글을 쓰기 전에 꼭 확인해 주세요", body, actions: false });
    const check = $(".cmp-agree-check", body);
    const go = $(".cmp-agree-btn .cm-btn", body);
    check.addEventListener("click", () => {
      check.classList.toggle("is-on");
      go.disabled = !check.classList.contains("is-on");
    });
    return new Promise((resolve) => {
      go.addEventListener("click", () => {
        CM.set("agreed", true);
        sheet.close(true);
        resolve(true);
      });
      sheet.then((v) => {
        if (v === null) resolve(false);
      });
    });
  }

  async function send() {
    if (sendBtn.disabled) return;
    if (!canWrite()) return;
    if (mode && mode.type === "edit") {
      const c = await guardComment(mode.id);
      if (!c) return clearMode();
      CM.updateComment(c.id, { body: ta.value.trim(), image: attach });
      const id = c.id;
      clearMode();
      render(true);
      scrollToComment(id);
      CM.toast("댓글이 수정됐어요.");
      return;
    }
    if (!CM.state.agreed && !(await openAgree())) return;
    if (mode && mode.type === "reply") {
      const parent = CM.getComment(mode.targetId);
      if (!parent || parent.status !== "ok") {
        await guardComment(mode.targetId);
        return clearMode();
      }
    }
    const c = CM.addComment({ postId: post.id, parentId: mode && mode.type === "reply" ? mode.parentId : null, body: ta.value.trim(), image: attach });
    if (sort === "desc" && !c.parentId) scroll.scrollTop = 0;
    clearMode();
    ta.blur();
    render(true);
    scrollToComment(c.id);
  }

  /* ── 이벤트 ────────────────────────────────────────── */
  $(".cmp-back").addEventListener("click", async () => {
    if (dirtyEdit() && !(await confirmLeaveEdit())) return;
    goBack();
  });
  $(".cmp-share").addEventListener("click", shareSheet);
  $(".cmp-more").addEventListener("click", postOptions);

  // 입력창 위 콘텐츠를 탭하면 키보드 닫힘
  scroll.addEventListener("pointerdown", () => {
    if (document.activeElement === ta) ta.blur();
  });

  content.addEventListener("click", async (e) => {
    const sortBtn = e.target.closest("[data-sort]");
    if (sortBtn) {
      if (sortBtn.dataset.sort !== sort) {
        sort = sortBtn.dataset.sort;
        render(true);
      }
      return;
    }
    const act = e.target.closest("[data-act]");
    if (!act) return;
    const a = act.dataset.act;
    const row = act.closest("[data-comment]");
    if (a === "p-like") {
      const p = CM.togglePostLike(post.id);
      act.outerHTML = CM.reactHTML("like", p.likes, p.liked, 'data-act="p-like"');
    } else if (a === "p-comment") {
      if (!canWrite()) return;
      const first = content.querySelector(".cmp-comments-head");
      if (first) first.scrollIntoView({ block: "start" });
      ta.focus();
    } else if (a === "spoiler") {
      spoilerOpen = true;
      render(true);
    } else if (a === "viewer") {
      openViewer(post.images, Number(act.dataset.idx));
    } else if (a === "related") {
      location.href = `community_post.html?id=${encodeURIComponent(act.dataset.id)}`;
    } else if (a === "policy") {
      location.href = "community_guide.html";
    } else if (a === "sanction") {
      const s = window.CMRestrict && CMRestrict.sanctionFor ? CMRestrict.sanctionFor("post", post.id) : null;
      location.href = s ? `community_sanction.html?id=${encodeURIComponent(s.id)}` : "community_sanction.html";
    } else if (row) {
      const id = row.dataset.comment;
      if (a === "c-more") return commentOptions(id);
      if (a === "c-photo") return openViewer([act.getAttribute("src")], 0);
      const c = await guardComment(id);
      if (!c) return;
      if (a === "c-like") {
        const n = CM.toggleCommentLike(id);
        act.innerHTML = likeS(n.likes, n.liked);
      } else if (a === "c-reply") {
        startReply(c);
      }
    }
  });

  ta.addEventListener("focus", () => {
    if (!canWrite()) ta.blur();
  });
  ta.addEventListener("input", () => {
    if (ta.value.length > MAX_COMMENT) {
      ta.value = ta.value.slice(0, MAX_COMMENT);
      limitToast();
    }
    syncInput();
  });
  ta.addEventListener("keydown", (e) => {
    // 데스크톱: Enter 등록 / Shift+Enter 줄바꿈 (한글 조합 중 제외)
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      send();
    }
  });
  sendBtn.addEventListener("click", send);
  $(".cmp-input-context-x").addEventListener("click", async () => {
    if (dirtyEdit()) {
      await confirmLeaveEdit();
      return;
    }
    clearMode();
    render(true);
  });
  $(".cmp-input-image").addEventListener("click", () => {
    if (!canWrite()) return;
    fileInput.click();
  });
  $(".cmp-photo-tile-x").addEventListener("click", () => {
    attach = null;
    syncInput();
  });
  fileInput.addEventListener("change", () => {
    const f = fileInput.files && fileInput.files[0];
    fileInput.value = "";
    if (!f) return;
    if (f.size > CM.LIMITS.imageMB * 1024 * 1024) {
      CM.toast(`사진은 ${CM.LIMITS.imageMB}MB까지 올릴 수 있어요.`);
      return;
    }
    const rd = new FileReader();
    rd.onload = () => {
      attach = rd.result; // 사진은 1장 — 새로 고르면 교체
      syncInput();
      ta.focus();
    };
    rd.readAsDataURL(f);
  });
  if (window.ResizeObserver) new ResizeObserver(layoutInput).observe(input);

  /* ── 시작 ──────────────────────────────────────────── */
  function gone(kind) {
    frame.classList.add("is-gone", "is-noinput");
    input.hidden = true;
    content.innerHTML = "";
    const back = () => location.replace(returnUrl());
    if (kind === "deleted") {
      CM.dialog({ icon: "deleted", title: "삭제된 게시글이에요", desc: "게시글이 삭제되어 더 이상 볼 수 없어요.\n확인을 누르면 게시판으로 돌아가요.", cancel: null, closeX: false }).then(back);
    } else {
      CM.dialog({ icon: "alert", title: "확인할 수 없는 게시글이에요", desc: "운영 정책에 따라 볼 수 없는 게시글이에요.\n확인을 누르면 게시판으로 돌아가요.", cancel: "이용 안내 보기", ok: "확인", closeX: false }).then((ok) => {
        if (ok) back();
        else location.href = "community_guide.html";
      });
    }
  }

  if (!post || post.status === "deleted") {
    gone("deleted");
  } else if ((post.status === "hidden" && !CM.isMine(post)) || (CM.isBlocked(post.authorId) && !CM.isMine(post))) {
    gone("hidden");
  } else {
    if (!CM.isMine(post)) CM.addView(post.id); // Figma C-10: 내 글은 조회수에 안 셈 (등록 직후 0)
    render();
    syncInput();
  }
})();
