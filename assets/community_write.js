/**
 * 스토릿 커뮤니티 글쓰기 / 게시글 수정 (community_write.html)
 *  새 글:  ?board=work|free&cat=<카테고리>   (메인 FAB 이 진입한 게시판·카테고리 전달)
 *  수정:   ?edit=<postId>
 *
 *  B-11/B-12 첫 글쓰기 이용 안내 동의 시트 → CM.set("agreed", true)
 *  B-1 기본 · B-2/B-3 관련 웹툰 검색·직접 추가 · B-10 직접 추가 후 · B-4 작성 완료
 *  B-8 사진 8장 초과 · B-5 자유 게시판 · B-6 작성 중 이탈 · C-10 등록 완료(상세 + 토스트)
 *  B-7 게시글 수정 · B-9 수정 중 이탈 · C-6 수정 완료(상세 + 토스트)
 *  규칙: 제목 40 · 본문 3,000 · 사진 8장(JPG/PNG/WebP, 10MB) · 작품 게시판만 관련 웹툰·스포일러
 *        이탈 확인은 입력 내용이 있을 때만 · 자동 저장 없음
 *  TODO: 백엔드 연동 시 웹툰 검색 API · 이미지 업로드 API 로 교체
 */
(function () {
  const $ = (s, el) => (el || document).querySelector(s);
  const L = CM.LIMITS;

  // 관련 웹툰 검색용 목업 카탈로그 (Figma B-2 결과 예시)
  const CATALOG = [
    { title: "돌아온 S급 헌터", thumb: "assets/cm/sample_1.png", meta: "작가명 · 판타지" },
    { title: "나만 아는 판타지", thumb: "assets/cm/sample_4.png", meta: "작가명 · 판타지" },
    { title: "퇴근한 마왕", thumb: "assets/cm/sample_2.png", meta: "작가명 · 판타지" },
    { title: "오늘도 너에게", thumb: "assets/cm/sample_3.png", meta: "작가명 · 판타지" },
  ];
  const PLACEHOLDER = {
    work: "재미있게 본 웹툰을 자유롭게 추천해 주세요.",
    free: "자유롭게 이야기를 나눠보세요.",
  };

  /* ── 초기 상태 ─────────────────────────────────────── */
  const editId = CM.qs("edit");
  const editing = editId ? CM.getPost(editId) : null;
  if (editId && (!editing || !CM.isMine(editing) || editing.status !== "ok")) {
    location.replace("community.html");
    return;
  }

  const form = {
    board: "work",
    cat: "",
    webtoon: null,
    spoiler: false,
    title: "",
    body: "",
    images: [],
  };
  if (editing) {
    Object.assign(form, {
      board: editing.board,
      cat: editing.cat,
      webtoon: editing.webtoon,
      spoiler: !!editing.spoiler,
      title: editing.title,
      body: editing.body,
      images: editing.images.slice(),
    });
  } else {
    const qb = CM.qs("board");
    if (qb === "work" || qb === "free") form.board = qb;
    const qc = CM.qs("cat");
    if (qc && CM.BOARDS[form.board].cats.includes(qc)) form.cat = qc;
  }
  if (!form.cat) form.cat = CM.BOARDS[form.board].cats[0];
  const initial = JSON.stringify(form);

  /* ── 엘리먼트 ──────────────────────────────────────── */
  const titleInput = $(".cmw-title-input");
  const bodyInput = $(".cmw-textarea");
  const submit = $(".cmw-submit");
  const fileInput = $(".cmw-file");

  if (editing) {
    document.title = "스토릿 - 게시글 수정";
    $(".cmw-title").textContent = "게시글 수정";
    submit.textContent = "수정하기";
  }
  titleInput.value = form.title;
  bodyInput.value = form.body;

  /* ── 렌더 ──────────────────────────────────────────── */
  function renderBoard() {
    document.querySelectorAll(".cmw-seg-item").forEach((b) => {
      const on = b.dataset.board === form.board;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-checked", on ? "true" : "false");
    });
    $(".cmw-cats").innerHTML = CM.BOARDS[form.board].cats
      .map((c) => `<button type="button" class="cm-chip${c === form.cat ? " is-active" : ""}" data-cat="${CM.esc(c)}">${CM.esc(c)}</button>`)
      .join("");
    const work = form.board === "work";
    document.querySelectorAll("[data-work-only]").forEach((el) => (el.hidden = !work));
    bodyInput.placeholder = PLACEHOLDER[form.board];
  }

  function renderWebtoon() {
    const has = !!form.webtoon;
    $(".cmw-webtoon-open").hidden = has;
    $(".cmw-webtoon-tag").hidden = !has;
    $(".cmw-webtoon-name").textContent = form.webtoon || "";
  }

  function renderSpoiler() {
    $(".cmw-spoiler").classList.toggle("is-on", form.spoiler);
    $(".cmw-spoiler-input").checked = form.spoiler;
  }

  function renderPhotos() {
    const n = form.images.length;
    const wrap = $(".cmw-photos");
    wrap.querySelectorAll(".cmw-photo").forEach((el) => el.remove());
    wrap.insertAdjacentHTML(
      "beforeend",
      form.images
        .map((src, i) => `<div class="cmw-photo"><img src="${CM.esc(src)}" alt="" />
          <button type="button" class="cmw-photo-del" data-del="${i}" aria-label="사진 삭제"><img src="assets/cm/w_icon_close_white.svg" alt="" /></button></div>`)
        .join("")
    );
    document.querySelectorAll('[data-count="photo"], [data-count="photo-tile"]').forEach((el) => {
      el.textContent = `${n}/${L.images}`;
    });
  }

  function renderCounters() {
    $('[data-count="title"]').textContent = `${form.title.length}/${L.title}`;
    $('[data-count="body"]').textContent = `${form.body.length.toLocaleString()}/${L.body.toLocaleString()}`;
  }

  function valid() {
    return !!form.cat && form.title.trim().length > 0 && form.body.trim().length > 0;
  }
  function dirty() {
    return JSON.stringify(form) !== initial;
  }
  function hasInput() {
    // 새 글: 무엇이든 입력했으면 이탈 확인 / 수정: 바뀐 게 있으면
    if (editing) return dirty();
    return !!(form.title.trim() || form.body.trim() || form.images.length || form.webtoon || form.spoiler);
  }
  function renderSubmit() {
    submit.disabled = !valid();
  }

  function renderAll() {
    renderBoard();
    renderWebtoon();
    renderSpoiler();
    renderPhotos();
    renderCounters();
    renderSubmit();
  }

  /* ── 입력 이벤트 ───────────────────────────────────── */
  $(".cmw-seg").addEventListener("click", (e) => {
    const b = e.target.closest("[data-board]");
    if (!b || b.dataset.board === form.board) return;
    form.board = b.dataset.board;
    form.cat = CM.BOARDS[form.board].cats[0];
    // 자유 게시판에는 관련 웹툰·스포일러가 없음
    if (form.board === "free") {
      form.webtoon = null;
      form.spoiler = false;
    }
    renderAll();
  });
  $(".cmw-cats").addEventListener("click", (e) => {
    const c = e.target.closest("[data-cat]");
    if (!c) return;
    form.cat = c.dataset.cat;
    renderBoard();
    renderSubmit();
  });
  titleInput.addEventListener("input", () => {
    form.title = titleInput.value.slice(0, L.title);
    renderCounters();
    renderSubmit();
  });
  bodyInput.addEventListener("input", () => {
    form.body = bodyInput.value.slice(0, L.body);
    renderCounters();
    renderSubmit();
  });
  $(".cmw-spoiler-input").addEventListener("change", (e) => {
    form.spoiler = e.target.checked;
    renderSpoiler();
  });
  $(".cmw-webtoon-open").addEventListener("click", () => openWebtoonSheet(""));
  $(".cmw-webtoon-name").addEventListener("click", () => openWebtoonSheet(form.webtoon || ""));
  $(".cmw-webtoon-clear").addEventListener("click", () => {
    form.webtoon = null;
    renderWebtoon();
  });

  /* ── 사진 첨부 ─────────────────────────────────────── */
  const TYPES = ["image/jpeg", "image/png", "image/webp"];
  $(".cmw-photo-add").addEventListener("click", () => {
    if (form.images.length >= L.images) {
      CM.toast(`사진은 최대 ${L.images}장까지 첨부할 수 있어요.`);
      return;
    }
    fileInput.click();
  });
  $(".cmw-photos").addEventListener("click", (e) => {
    const d = e.target.closest("[data-del]");
    if (!d) return;
    form.images.splice(Number(d.dataset.del), 1);
    renderPhotos();
  });
  // localStorage 용량 보호: 긴 변 900px JPEG 로 줄여 저장 (목업 전용)
  function shrink(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const max = 900;
          const r = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement("canvas");
          c.width = Math.round(img.width * r);
          c.height = Math.round(img.height * r);
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL("image/jpeg", 0.8));
        };
        img.onerror = () => resolve(null);
        img.src = reader.result;
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  }
  fileInput.addEventListener("change", async () => {
    const files = Array.from(fileInput.files || []);
    fileInput.value = "";
    let over = false;
    let rejected = false;
    for (const f of files) {
      if (form.images.length >= L.images) {
        over = true;
        break;
      }
      if (!TYPES.includes(f.type) || f.size > L.imageMB * 1024 * 1024) {
        rejected = true;
        continue;
      }
      const src = await shrink(f);
      if (src) form.images.push(src);
    }
    renderPhotos();
    if (over) CM.toast(`사진은 최대 ${L.images}장까지 첨부할 수 있어요.`);
    else if (rejected) CM.toast(`JPG, PNG, WebP 형식 · 장당 ${L.imageMB}MB 이하만 첨부할 수 있어요.`);
  });

  /* ── 관련 웹툰 검색 시트 (B-2 · B-3 · B-10) ───────────── */
  function openWebtoonSheet(query) {
    let selected = form.webtoon;
    const body = document.createElement("div");
    body.innerHTML = `
      <div class="cmw-search-wrap"><label class="cmw-search">
        <input type="search" placeholder="작품명을 검색해 주세요." value="${CM.esc(query)}" />
        <img src="assets/cm/w_icon_search.svg" alt="" />
      </label></div>
      <div class="cmw-results"></div>
      <div class="cmw-sheet-btns">
        <button type="button" class="cm-btn cm-btn--secondary" data-close>취소</button>
        <button type="button" class="cm-btn cm-btn--primary cmw-pick">선택하기</button>
      </div>`;
    const sheet = CM.openSheet({ title: "관련 웹툰", body, actions: false });
    const input = $("input", body);
    const results = $(".cmw-results", body);
    const pick = $(".cmw-pick", body);

    function render() {
      const q = input.value.trim();
      const list = q ? CATALOG.filter((w) => w.title.includes(q)) : CATALOG;
      const exact = CATALOG.some((w) => w.title === q);
      results.innerHTML =
        list.map((w) => `<button type="button" class="cmw-wt${w.title === selected ? " is-selected" : ""}" data-wt="${CM.esc(w.title)}">
            <img class="cmw-wt-thumb" src="${w.thumb}" alt="" />
            <span class="cmw-wt-text"><b>${CM.esc(w.title)}</b><small>${CM.esc(w.meta)}</small></span>
            <img class="cmw-wt-check" src="assets/cm/w_icon_check.svg" alt="" />
          </button>`).join("") +
        (q && !exact
          ? `<button type="button" class="cmw-wt cmw-wt-add" data-add="${CM.esc(q)}">
              <span class="cmw-wt-add-thumb"><img src="assets/cm/w_icon_plus.svg" alt="" /></span>
              <span class="cmw-wt-text"><b>"${CM.esc(q)}" 웹툰 직접 추가</b></span>
            </button>`
          : "");
      pick.disabled = !selected || selected === form.webtoon;
    }
    input.addEventListener("input", render);
    results.addEventListener("click", (e) => {
      const add = e.target.closest("[data-add]");
      if (add) {
        // B-3 → B-10: 직접 추가하면 바로 반영 + 토스트
        form.webtoon = add.dataset.add.slice(0, L.title);
        renderWebtoon();
        sheet.close(null);
        CM.toast("관련 웹툰이 추가됐어요.");
        return;
      }
      const item = e.target.closest("[data-wt]");
      if (!item) return;
      selected = item.dataset.wt;
      render();
    });
    pick.addEventListener("click", () => {
      if (!selected) return;
      form.webtoon = selected;
      renderWebtoon();
      sheet.close(null);
    });
    render();
    setTimeout(() => input.focus(), 50);
  }

  /* ── 첫 글쓰기 이용 안내 동의 (B-11 · B-12) ─────────────── */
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
          <span class="cmw-agree-text"><b>${CM.esc(t)}</b><small>${CM.esc(d)}</small></span>
        </div>`).join("")}</div>
      <a class="cmw-agree-more" href="community_guide.html">이용 안내 전체 보기 ›</a>
      <button type="button" class="cmw-agree-check" aria-pressed="false">
        <span class="cmw-checkbox"><img src="assets/cm/w_icon_check_white.svg" alt="" /></span>
        이용 안내를 확인했고, 지킬게요
      </button>
      <div class="cmw-agree-cta">
        <button type="button" class="cm-btn cm-btn--primary cm-btn--block cmw-agree-go" disabled>동의하고 시작하기</button>
      </div>`;
    const sheet = CM.openSheet({
      title: "커뮤니티 이용 안내",
      desc: "첫 글을 쓰기 전에 꼭 확인해 주세요",
      body,
      actions: false,
    });
    const check = $(".cmw-agree-check", body);
    const go = $(".cmw-agree-go", body);
    check.addEventListener("click", () => {
      const on = !check.classList.contains("is-checked");
      check.classList.toggle("is-checked", on);
      check.setAttribute("aria-pressed", on ? "true" : "false");
      go.disabled = !on;
    });
    go.addEventListener("click", () => {
      CM.set("agreed", true);
      sheet.close("agreed");
    });
    // 동의하지 않고 닫으면(딤 탭) 글쓰기에 들어가지 않고 돌아감
    sheet.then((v) => {
      if (v !== "agreed") leave();
    });
  }

  /* ── 이탈 / 등록 ───────────────────────────────────── */
  function leave() {
    if (editing) {
      location.replace(`community_post.html?id=${encodeURIComponent(editing.id)}`);
      return;
    }
    let back = null;
    try {
      back = sessionStorage.getItem("storit.cm.lastBoard");
    } catch (e) {}
    if (back) location.replace(back);
    else if (history.length > 1) history.back();
    else location.replace("community.html");
  }

  async function tryLeave() {
    if (!hasInput()) return leave();
    const ok = editing
      ? await CM.dialog({
          icon: "question",
          title: "수정을 그만둘까요?",
          desc: "지금 나가면 수정한 내용이 저장되지 않아요.",
          cancel: "나가기",
          ok: "계속 수정",
        })
      : await CM.dialog({
          icon: "question",
          title: "작성 중인 내용이 있어요",
          desc: "지금 나가면 작성한 내용이 사라져요.\n정말 나가시겠어요?",
          cancel: "나가기",
          ok: "머무르기",
        });
    // 왼쪽(Secondary) = 나가기 → false. X 닫기·딤 탭도 false 지만 머무는 쪽이 안전하므로 구분
    if (ok === false && lastDialogChoice === "leave") leave();
  }
  // CM.dialog 는 X·딤·왼쪽 버튼 모두 false → 왼쪽 버튼만 "나가기"로 처리하기 위해 클릭 대상 기록
  let lastDialogChoice = null;
  document.addEventListener(
    "click",
    (e) => {
      const b = e.target.closest(".cm-dialog [data-v]");
      if (!b) return;
      lastDialogChoice = b.classList.contains("cm-btn--secondary") ? "leave" : "stay";
    },
    true
  );

  $(".cmw-back").addEventListener("click", () => {
    lastDialogChoice = null;
    tryLeave();
  });

  submit.addEventListener("click", () => {
    if (!valid()) return;
    const data = {
      board: form.board,
      cat: form.cat,
      title: form.title.trim(),
      body: form.body.trim(),
      images: form.images.slice(0, L.images),
      webtoon: form.board === "work" ? form.webtoon : null,
      spoiler: form.board === "work" ? form.spoiler : false,
    };
    if (editing) {
      CM.updatePost(editing.id, data);
      CM.flash("게시글이 수정됐어요.");
      location.replace(`community_post.html?id=${encodeURIComponent(editing.id)}`);
    } else {
      const p = CM.addPost(data);
      CM.flash("게시글이 등록됐어요.");
      location.replace(`community_post.html?id=${encodeURIComponent(p.id)}`);
    }
  });

  window.__cmwTest = (a) => { form.images = a; renderPhotos(); }; // TEMP-TEST
  /* ── 시작 ──────────────────────────────────────────── */
  renderAll();
  // 이용 제한 중이면 restrict 스크립트가 안내 후 돌려보냄 (다른 담당 파일, 없으면 무시)
  if (typeof window.CMRestrict !== "undefined" && window.CMRestrict && typeof window.CMRestrict.guard === "function") {
    if (window.CMRestrict.guard() === false) return;
  }
  if (!editing && !CM.state.agreed) openAgreeSheet();
})();
