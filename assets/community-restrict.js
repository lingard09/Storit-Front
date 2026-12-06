/**
 * 스토릿 커뮤니티 - 이용 제한 가드 & 운영 조치(제재) 데이터 헬퍼 (window.CMRestrict)
 * community-store.js(window.CM) 다음에 불러온다. 스타일은 스스로 <style> 로 주입한다.
 *
 * 쓰기 동작(글쓰기 FAB · 댓글/답글 등록 등) 직전에:
 *   if (!CMRestrict.guard()) return;   // 제한 중이면 J-7/E-9 시트를 띄우고 false
 *
 * 제재 데이터 (CM.state.sanctions[]):
 *   { id, type:"warn"|"7d"|"perm", target:"post"|"comment", postId, commentId,
 *     board, contentText, postTitle, reason, detail, count, appliedAt, until, reviewRequested }
 * 이용 제한 (CM.state.restriction): { type, until, reason, count, sanctionId } | null
 *
 * 데모: CMRestrict.applyDemo("warn"|"7d"|"perm") / CMRestrict.clear()
 *   (community_sanction.html?type=... 가 호출)
 * TODO: 백엔드 연동 시 제재 내역 API 응답으로 교체
 */
(function () {
  if (!window.CM) return;
  const DAY = 24 * 60 * 60 * 1000;
  const pad = (n) => String(n).padStart(2, "0");

  /* "2026. 11. 27. 14:32" */
  function fmtStamp(ts) {
    const d = new Date(ts);
    return `${d.getFullYear()}. ${pad(d.getMonth() + 1)}. ${pad(d.getDate())}. ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  /* "11월 27일 14:32" */
  function fmtShort(ts) {
    const d = new Date(ts);
    return `${d.getMonth() + 1}월 ${d.getDate()}일 ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  /* 제한 기간 문구: "7일 (3차)" · "영구" */
  function periodLabel(r) {
    if (!r) return "";
    if (r.type === "perm") return "영구";
    return `7일${r.count ? ` (${r.count}차)` : ""}`;
  }

  function sanctions() {
    return CM.state.sanctions || [];
  }
  function getSanction(id) {
    return sanctions().find((s) => s.id === id) || null;
  }
  function latest() {
    const list = sanctions().slice().sort((a, b) => b.appliedAt - a.appliedAt);
    return list[0] || null;
  }
  /** 이용 제한 중이면 해당 제재, 아니면 null */
  function activeRestriction() {
    if (!CM.isRestricted()) return null;
    const r = CM.state.restriction;
    return Object.assign({}, r, { sanction: getSanction(r.sanctionId) });
  }
  /** 내 게시글/댓글에 걸린 제재 찾기 */
  function sanctionFor(kind, id) {
    return sanctions().find((s) => (kind === "post" ? s.target === "post" && s.postId === id : s.target === "comment" && s.commentId === id)) || null;
  }

  /* ── 스타일 주입 (J-7 시트) ───────────────────────── */
  function injectStyle() {
    if (document.getElementById("cm-restrict-style")) return;
    const st = document.createElement("style");
    st.id = "cm-restrict-style";
    st.textContent = `
.cmr-sheet { display:flex; flex-direction:column; align-items:center; gap:16px; padding:12px 20px 28px; }
.cmr-sheet .cm-sheet-handle { background: var(--cm-border); }
.cmr-illust { width:65.577px; height:96px; }
.cmr-titles { display:flex; flex-direction:column; align-items:center; gap:6px; text-align:center; }
.cmr-title { font-size:20px; line-height:28px; font-weight:700; color:var(--cm-text); white-space:nowrap; }
.cmr-desc { font-size:13px; line-height:19px; font-weight:500; color:var(--cm-text-2); white-space:nowrap; }
.cmr-info { width:100%; display:flex; flex-direction:column; gap:10px; padding:14px 16px; border-radius:12px; background:#fefaf4; }
.cmr-row { display:flex; justify-content:space-between; align-items:flex-start; white-space:nowrap; }
.cmr-row span { font-size:12px; line-height:16px; font-weight:600; color:var(--cm-text-2); }
.cmr-row b { font-size:14px; line-height:21px; font-weight:700; color:var(--cm-text); }
.cmr-row b.is-danger { color: var(--cm-text-danger); }
.cmr-sheet .cm-btn-row { width:100%; }
`;
    document.head.appendChild(st);
  }

  /** J-7 / E-9: 이용 제한 중 쓰기 시도 시트 */
  function openSheet() {
    const r = activeRestriction();
    if (!r) return;
    injectStyle();
    const frame = document.querySelector(".frame");
    const overlay = document.createElement("div");
    overlay.className = "cm-sheet-overlay";
    const sheet = document.createElement("div");
    sheet.className = "cm-sheet cmr-wrap";
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    sheet.style.paddingBottom = "0";
    const rows = [
      ["위반 항목", CM.esc(r.reason || "운영 정책 위반"), ""],
      ["제한 기간", periodLabel(r), "is-danger"],
    ];
    if (r.type !== "perm" && r.until) rows.push(["해제 예정", fmtStamp(r.until), ""]);
    sheet.innerHTML = `
      <div class="cmr-sheet">
        <span class="cm-sheet-handle"></span>
        <img class="cmr-illust" src="assets/cm/m_illust_sad_chef.svg" alt="" />
        <div class="cmr-titles">
          <p class="cmr-title">커뮤니티 이용이 제한됐어요</p>
          <p class="cmr-desc">운영 정책 위반으로 ${r.type === "perm" ? "앞으로" : "아래 기간 동안"}<br />게시글·댓글·답글을 쓸 수 없어요.</p>
        </div>
        <div class="cmr-info">
          ${rows.map(([k, v, c]) => `<div class="cmr-row"><span>${k}</span><b class="${c}">${v}</b></div>`).join("")}
        </div>
        <div class="cm-btn-row">
          <button type="button" class="cm-btn cm-btn--secondary" data-act="detail">자세히 보기</button>
          <button type="button" class="cm-btn cm-btn--primary" data-act="ok">확인</button>
        </div>
      </div>`;
    frame.appendChild(overlay);
    frame.appendChild(sheet);
    function close() {
      overlay.remove();
      sheet.remove();
    }
    overlay.addEventListener("click", close);
    sheet.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]");
      if (!b) return;
      close();
      if (b.dataset.act === "detail") {
        location.href = "community_sanction.html" + (r.sanctionId ? `?id=${encodeURIComponent(r.sanctionId)}` : "");
      }
    });
  }

  /** 쓰기 가능하면 true. 제한 중이면 시트를 띄우고 false */
  function guard() {
    if (!CM.isRestricted()) return true;
    openSheet();
    return false;
  }

  /* ── 데모 프리셋 (Figma J-4 · J-5 · J-6) ───────────── */
  function clear() {
    sanctions().forEach((s) => {
      if (s.target === "post") {
        const p = CM.getPost(s.postId);
        if (p && p.status === "hidden" && !s.demoCreated) p.status = "ok";
      }
      if (s.target === "comment") {
        const c = CM.getComment(s.commentId);
        if (c && s.demoCreated) CM.state.comments = CM.state.comments.filter((x) => x.id !== c.id);
      }
      if (s.demoCreated && s.target === "post") {
        CM.state.posts = CM.state.posts.filter((p) => p.id !== s.postId);
      }
    });
    CM.state.sanctions = [];
    CM.state.restriction = null;
    CM.save();
  }

  function applyDemo(type) {
    clear();
    const now = Date.now();
    let s;
    if (type === "warn") {
      // J-4: 내 게시글 숨김 + 주의·경고(1차) — 쓰기는 가능
      const p = CM.getPosts({ authorId: "me", includeHidden: true })[0];
      if (!p) return null;
      p.status = "hidden";
      s = { id: "s_warn", type: "warn", target: "post", postId: p.id, board: p.cat,
        contentText: p.title, reason: "욕설 및 타인에 대한 비방", detail: "욕설 및 타인에 대한 비방 · 모욕/인신공격",
        action: "게시글 숨김", penalty: "주의 및 경고 (1차)", count: 1, appliedAt: now };
      CM.state.restriction = { type: "warn", until: null, reason: s.reason, count: 1, sanctionId: s.id };
    } else if (type === "7d") {
      // J-5: 내 댓글 삭제(숨김) + 7일 제한(3차)
      const post = CM.getPosts({}).find((p) => p.authorId !== "me") || CM.getPosts({})[0];
      const c = CM.addComment({ postId: post.id, body: "여기는 바보들만 모여 있냐 다들 호되게 한 번 혼나봐야 정신 차리지?" });
      c.status = "hidden";
      s = { id: "s_7d", type: "7d", target: "comment", postId: post.id, commentId: c.id, board: post.cat,
        contentText: c.body, postTitle: post.title, reason: "욕설 및 타인에 대한 비방",
        detail: "욕설 및 타인에 대한 비방 · 모욕/인신공격", action: "댓글 삭제",
        penalty: "커뮤니티 이용 7일 제한 (3차)", count: 3, appliedAt: now, until: now + 7 * DAY, demoCreated: true };
      CM.state.restriction = { type: "7d", until: s.until, reason: s.reason, count: 3, sanctionId: s.id };
    } else if (type === "perm") {
      // J-6: 게시글 삭제 + 영구 제한
      const p = CM.addPost({ board: "free", cat: "잡담", title: "[무료] 웹툰 전 회차 공유합니다", body: "링크 남깁니다." });
      p.status = "deleted";
      s = { id: "s_perm", type: "perm", target: "post", postId: p.id, board: "자유",
        contentText: p.title, reason: "개인정보·저작권 침해", detail: "개인정보·저작권 침해 · 무단 공유",
        action: "게시글 삭제", penalty: "커뮤니티 영구 이용 제한", count: 4, appliedAt: now, demoCreated: true };
      CM.state.restriction = { type: "perm", until: null, reason: s.reason, count: 4, sanctionId: s.id };
    } else {
      return null;
    }
    CM.state.sanctions = [s];
    CM.save();
    return s;
  }

  window.CMRestrict = {
    guard, openSheet, activeRestriction, latest, getSanction, sanctionFor,
    applyDemo, clear, fmtStamp, fmtShort, periodLabel,
  };
})();
