/* 스토릿 커뮤니티 - 차단한 사용자 (community_blocked.html) */
/**
 * F-11 차단한 사용자 관리 · F-12 해제 확인 · F-13 해제 완료(토스트) · F-14 없음
 * 차단 일시: CM.state.blockedAt[userId] (없으면 표시 생략)
 */
(function () {
  const box = document.querySelector(".cmb-content");
  function render() {
    const ids = CM.state.blocked || [];
    if (!ids.length) {
      box.innerHTML = `<div class="cm-empty cmb-empty">
        <img class="cmb-empty-illust" src="assets/cm/m_illust_thinking_chef.svg" alt="" />
        <p class="cm-empty-title">차단한 사용자가 없어요</p>
        <p class="cm-empty-desc">불편한 사용자가 있다면 글이나 댓글의<br />⋯ 메뉴에서 차단할 수 있어요.</p>
      </div>`;
      return;
    }
    const at = CM.state.blockedAt || {};
    box.innerHTML = `
      <p class="cmb-count">차단한 사용자 <b>${ids.length}</b></p>
      ${ids
        .map((id, i) => {
          const u = CM.user(id);
          return `${i ? '<div class="cmb-divider"></div>' : ""}
          <div class="cmb-row">
            ${CM.avatarHTML("m")}
            <div class="cmb-text">
              <p class="cmb-name"><b>${CM.esc(u.nick)}</b><span>LV. ${u.lv}</span></p>
              ${at[id] ? `<p class="cmb-date">${CM.fmtDate(at[id])} 차단</p>` : ""}
            </div>
            <button type="button" class="cm-btn cm-btn--m cm-btn--secondary" data-unblock="${CM.esc(id)}">차단 해제</button>
          </div>`;
        })
        .join("")}
      <p class="cmb-note">차단을 해제하면 그 사용자의 글과 댓글이 다시 보여요.<br />차단 여부는 상대에게 알려지지 않아요.</p>`;
  }
  box.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-unblock]");
    if (!b) return;
    const u = CM.user(b.dataset.unblock);
    const ok = await CM.dialog({
      icon: "alert",
      title: `${u.nick}님의 차단을 해제할까요?`,
      desc: "해제하면 이 사용자의 글과 댓글이\n다시 보이고 알림도 받을 수 있어요.",
      ok: "해제하기",
      closeX: false, // Figma F-12: 닫기 X 없음
    });
    if (!ok) return;
    CM.unblock(u.id);
    render();
    CM.toast(`${u.nick}님의 차단을 해제했어요.`);
  });
  render();
})();
