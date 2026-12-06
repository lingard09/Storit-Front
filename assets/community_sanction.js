/**
 * 스토릿 커뮤니티 - 운영 조치 안내 (community_sanction.html)
 *  ?id=<sanctionId>          저장된 제재 내역 표시
 *  ?type=warn|7d|perm        데모: 해당 제재를 적용(J-4 · J-5 · J-6)한 뒤 표시
 *  ?type=clear               데모: 제재·이용 제한 해제 후 MY 로 이동
 */
(function () {
  const R = window.CMRestrict;
  const esc = CM.esc;
  const box = document.querySelector(".cms-content");

  const type = CM.qs("type");
  if (type === "clear") {
    R.clear();
    CM.flash("이용 제한을 해제했어요.");
    location.replace("community_my.html");
    return;
  }
  let s = null;
  if (type) {
    s = R.applyDemo(type);
    if (s) history.replaceState(null, "", `community_sanction.html?id=${s.id}`);
  } else {
    s = CM.qs("id") ? R.getSanction(CM.qs("id")) : R.latest();
  }

  document.querySelector(".cms-back").addEventListener("click", goBack);
  function goBack() {
    if (history.length > 1 && document.referrer) history.back();
    else location.href = "community_my.html";
  }

  if (!s) {
    box.innerHTML = `<div class="cm-empty">
      <img class="cm-empty-illust" src="assets/cm/m_illust_thinking_chef.svg" alt="" style="width:96px" />
      <p class="cm-empty-title">운영 조치 내역이 없어요</p>
      <p class="cm-empty-desc">커뮤니티 이용 안내를 지키며 즐겁게 이야기해 주세요.</p>
    </div>`;
    return;
  }

  const HEAD = {
    warn: ["운영 정책 위반으로", "게시글이 숨김 처리됐어요"],
    "7d": ["운영 정책 위반으로", "커뮤니티 이용이 제한됐어요"],
    perm: ["커뮤니티 이용이", "영구 제한됐어요"],
  }[s.type];
  if (s.type === "warn" && s.target === "comment") HEAD[1] = "댓글이 숨김 처리됐어요";

  const kind = s.target === "post" ? "게시글" : "댓글";
  const targetLabel = s.target === "post" ? `게시글 · ${s.board}게시판` : "댓글";
  // 원문 보기: 숨김 처리된 내 글은 작성자만 열람 가능(J-3) — 삭제된 글은 링크 없음
  const post = s.postId ? CM.getPost(s.postId) : null;
  const canOpen = s.target === "post" && post && post.status === "hidden";

  const rows = [
    ["대상 콘텐츠", `${esc(targetLabel)}<br />“${esc(s.contentText)}”${canOpen ? `<a class="cms-origin" href="community_post.html?id=${encodeURIComponent(s.postId)}">원문 보기 ›</a>` : ""}`],
  ];
  if (s.target === "comment" && s.postTitle) rows.push(["댓글 단 글", esc(s.postTitle)]);
  rows.push(["위반 항목", esc(s.detail || s.reason)]);
  rows.push(["콘텐츠 조치", `<span class="is-danger">${esc(s.action || `${kind} 숨김`)}</span>`]);
  rows.push(["이용자 제재", s.type === "warn" ? esc(s.penalty) : `<span class="is-danger">${esc(s.penalty)}</span>`]);
  rows.push(["적용 일시", R.fmtStamp(s.appliedAt)]);
  if (s.type === "7d" && s.until) rows.push(["해제 예정", R.fmtStamp(s.until)]);

  const limit = {
    "7d": ["제한 기간에는 게시글·댓글·답글을 쓸 수 없어요.", "글 읽기와 웹툰 퀴즈·보상·상점은 그대로 이용할 수 있어요."],
    perm: ["앞으로 게시글·댓글·답글을 쓸 수 없어요.", "글 읽기와 웹툰 퀴즈·보상·상점은 그대로 이용할 수 있어요."],
  }[s.type];

  box.innerHTML = `
    <section class="cms-header">
      <div class="cms-header-text">
        <p class="cms-header-title">${HEAD[0]}<br />${HEAD[1]}</p>
        <p class="cms-header-desc">자세한 내용을 확인해 주세요.</p>
      </div>
      <img class="cms-header-illust" src="assets/cm/m_illust_thinking_chef_sm.svg" alt="" />
    </section>

    <section class="cms-card">
      <p class="cms-card-title"><img src="assets/cm/m_icon_report_20.svg" alt="" />조치 내용</p>
      ${rows.map(([k, v]) => `<div class="cms-row"><span class="cms-row-key">${k}</span><p class="cms-row-val">${v}</p></div>`).join("")}
      ${limit ? `<div class="cms-limit">${limit[0]}<br />${limit[1]}</div>` : ""}
      ${s.type !== "perm" ? '<p class="cms-foot">* 이용 제한은 최근 90일 안에 확정된 위반 횟수에 따라 정해져요. 90일 동안 추가 위반이 없으면 초기화돼요.</p>' : ""}
    </section>

    <section class="cms-card cms-review">
      <p class="cms-card-title"><img src="assets/cm/m_icon_megaphone_20.svg" alt="" />재검토 요청</p>
      <p class="cms-review-desc">조치 내용에 이의가 있다면 재검토를 요청할 수 있어요.<br />결과는 편지함으로 알려 드려요.</p>
      <button type="button" class="cm-btn cm-btn--l cm-btn--block cms-review-btn"${s.reviewRequested ? " disabled" : ""}>${s.reviewRequested ? "재검토 요청 완료" : "재검토 요청하기"}</button>
    </section>

    <a class="cms-policy" href="community_guide.html">커뮤니티 이용 안내 보기<img src="assets/cm/m_icon_chevron_brand_16.svg" alt="" /></a>

    <button type="button" class="cm-btn cm-btn--primary cm-btn--block cms-ok">확인</button>
  `;

  box.querySelector(".cms-review-btn").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    const ok = await CM.dialog({
      icon: "question",
      title: "재검토를 요청할까요?",
      desc: "운영팀이 다시 확인한 뒤\n결과를 편지함으로 알려 드려요.",
      ok: "요청하기",
    });
    if (!ok) return;
    s.reviewRequested = true;
    CM.save();
    btn.disabled = true;
    btn.textContent = "재검토 요청 완료";
    CM.toast("재검토 요청이 접수됐어요.");
  });
  box.querySelector(".cms-ok").addEventListener("click", goBack);
})();
