/**
 * 글쓰기 / 게시글 수정 (community_write.html)
 * 새 글: ?board=work|free&cat=<카테고리>
 * 수정:  ?edit=<postId>
 * TODO: 백엔드 연동 시 웹툰 검색 API · 이미지 업로드 API 로 교체
 */
(function () {
  const $ = (s, el) => (el || document).querySelector(s);
  const L = CM.LIMITS;

  // 관련 웹툰 검색용 목업 카탈로그
  const CATALOG = [
    { title: "돌아온 S급 헌터", thumb: "assets/cm/sample_1.png", platform: "naver", genres: "판타지 · 액션 · 회귀 · 헌터" },
    { title: "나만 아는 판타지", thumb: "assets/cm/sample_4.png", platform: "kakaowebtoon", genres: "판타지 · 로맨스 · 이세계" },
    { title: "퇴근한 마왕", thumb: "assets/cm/sample_2.png", platform: "kakaopage", genres: "로맨스 · 코미디 · 판타지 · 오피스 · 일상" },
    { title: "오늘도 너에게", thumb: "assets/cm/sample_3.png", platform: "naver", genres: "로맨스 · 학원 · 드라마" },
  ];
  // 카테고리마다 내용 입력칸 안내 문구가 다름
  const PLACEHOLDER = {
    추천해요: "재미있게 본 웹툰을 자유롭게 추천해 주세요.",
    추천받아요: "추천받고 싶은 장르나 스토리 등을 작성해 보세요.",
    팬아트: "팬아트를 자유롭게 작성해 주세요.",
    free: "자유롭게 이야기를 나눠보세요.",
  };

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
    bodyInput.placeholder = (work && PLACEHOLDER[form.cat]) || PLACEHOLDER.free;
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

  /* 사진 첨부 */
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

  /* 관련 웹툰 검색 시트 */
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
            <span class="cmw-wt-text"><b>${CM.esc(w.title)}</b>
              <small><img class="cmw-wt-platform" src="assets/platform/${w.platform}.png" alt="" />${CM.esc(w.genres)}</small></span>
            <span class="cmw-wt-check"><img src="assets/cm/w_icon_check_onchip.svg" alt="" /></span>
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
        // 직접 추가하면 바로 반영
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
    // 터치 기기는 열자마자 키보드가 목록을 가리므로 자동 포커스하지 않는다
    if (matchMedia("(hover: hover)").matches) setTimeout(() => input.focus({ preventScroll: true }), 50);
  }

  /* 첫 글쓰기 이용 안내 동의 */
  function openAgreeSheet() {
    // 동의하지 않고 닫으면(딤 탭) 글쓰기에 들어가지 않고 돌아감
    CM.openAgreeSheet().then((ok) => {
      if (!ok) leave();
    });
  }

  /* 이탈 / 등록 */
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
    if (ok === false && lastDialogChoice === "leave") leave();
  }
  // CM.dialog 는 X·딤·왼쪽 버튼이 모두 false 라서, 왼쪽 버튼만 "나가기"로 처리하려고 클릭 대상을 기록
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

  function setBadWordError(titleBad, bodyBad) {
    titleInput.classList.toggle("is-error", titleBad);
    bodyInput.classList.toggle("is-error", bodyBad);
    $(".cmw-error").hidden = !(titleBad || bodyBad);
  }
  titleInput.addEventListener("input", () => setBadWordError(false, bodyInput.classList.contains("is-error")));
  bodyInput.addEventListener("input", () => setBadWordError(titleInput.classList.contains("is-error"), false));

  submit.addEventListener("click", () => {
    if (!valid()) return;
    // 금칙어가 있으면 등록을 막고 입력한 내용은 그대로 둠
    const titleBad = CM.hasBadWord(form.title);
    const bodyBad = CM.hasBadWord(form.body);
    if (titleBad || bodyBad) {
      setBadWordError(titleBad, bodyBad);
      CM.warnBadWord();
      return;
    }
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

  renderAll();
  // 이용 제한 중이면 community-restrict.js 가 안내 후 돌려보냄
  if (typeof window.CMRestrict !== "undefined" && window.CMRestrict && typeof window.CMRestrict.guard === "function") {
    if (window.CMRestrict.guard() === false) return;
  }
  if (!editing && !CM.state.agreed) openAgreeSheet();
})();
