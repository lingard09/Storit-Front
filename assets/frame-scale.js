/* 폰 크기 대응(비율 스케일)
   375x812 디자인을 화면에 맞춰 비율 유지하며 확대/축소한다(contain).
   남는 여백은 페이지 배경으로 채운다. head 에서 동기 실행해 첫 페인트 전에 적용(깜빡임 방지). */
(function () {
  var DESIGN_W = 375;
  var DESIGN_H = 812;
  var MAX_SCALE = 1.5; // 데스크톱에서 과도한 확대 방지

  /* 폭 맞춤 모드 (<meta name="storit-frame" content="fit-width">, 커뮤니티 페이지):
     폰 세로 폭(≤ FIT_MAX_W)에서는 폭 기준으로 스케일하고 프레임 높이(--frame-h)를 화면 높이에 맞춘다. */
  var FIT_MAX_W = 500;
  var fitMeta = document.querySelector('meta[name="storit-frame"]');
  var FIT_WIDTH = !!fitMeta && fitMeta.getAttribute("content") === "fit-width";

  /* 100vh 는 모바일에서 실제 보이는 높이보다 크므로, 실측 높이를 --vh 로 발행해 CSS 에서 사용 */
  var lastW = 0;
  var lastH = 0;

  /* 키보드가 올라온 상태인지. 모바일은 키보드가 뜨면 innerHeight 가 줄어 프레임이 축소된다. */
  function keyboardOpen() {
    var el = document.activeElement;
    if (!el) return false;
    var tag = el.tagName;
    if (tag === "TEXTAREA") return true;
    if (tag !== "INPUT") return false;
    // 텍스트 입력 계열만
    return !/^(button|submit|reset|checkbox|radio|file|range|image)$/i.test(
      el.type || "text"
    );
  }

  function apply() {
    var w = window.innerWidth;
    var h = window.innerHeight;

    // 폭은 그대로인데 높이만 줄었고 입력 요소에 포커스가 있으면 키보드로 보고 직전 높이를 유지
    if (lastH && w === lastW && h < lastH && keyboardOpen()) h = lastH;
    lastW = w;
    lastH = h;

    var scale = Math.min(w / DESIGN_W, h / DESIGN_H);
    scale = Math.min(scale, MAX_SCALE);
    var frameH = DESIGN_H;
    var fit = FIT_WIDTH && w <= FIT_MAX_W;
    if (fit) {
      scale = w / DESIGN_W;
      frameH = h / scale;
    }

    var root = document.documentElement.style;
    if (FIT_WIDTH) {
      document.documentElement.classList.toggle("is-fit-width", fit);
      root.setProperty("--frame-h", frameH + "px");
    }
    root.setProperty("--frame-scale", scale);
    root.setProperty("--vh", h + "px");
    // 프레임 위쪽에 생기는 여백(화면 px). 상단 고정 배경 바가 헤더와 아래변을 맞출 때 사용
    root.setProperty(
      "--frame-top-gap",
      Math.max(0, (h - frameH * scale) / 2) + "px"
    );
  }

  apply();
  window.addEventListener("resize", apply);
  window.addEventListener("orientationchange", apply);
  // 주소창이 접히고 펴질 때 window resize 가 안 오는 브라우저 대응
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", apply);
  }

  /* 모달 열림 감지: 프레임 안 딤 오버레이가 보이면 .has-open-modal 토글 */
  function initModalWatch() {
    var frame = document.querySelector(".frame");
    if (!frame || typeof MutationObserver === "undefined") return;

    function anyOverlayVisible() {
      // 딤 오버레이(-overlay) · 코치마크(-coach) · 스포트라이트(-spotlight)
      var os = frame.querySelectorAll(
        '[class*="-overlay"], [class*="-coach"], [class*="-spotlight"]',
      );
      for (var i = 0; i < os.length; i++) {
        // 보이는 요소가 하나라도 있으면 모달 열림
        if (os[i].getClientRects().length > 0) return true;
      }
      return false;
    }
    /* 모달 중에는 하단 네비를 프레임 안으로 옮긴다.
       프레임은 transform 때문에 자체 스택 컨텍스트라, 밖에 있으면 본문과 딤 사이에 놓을 수 없다. */
    function placeNav(open) {
      var nav = document.querySelector(".mn-nav");
      if (!nav) return;
      var target = open ? frame : document.body;
      if (nav.parentNode !== target) target.appendChild(nav);
    }

    function update() {
      var open = anyOverlayVisible();
      frame.classList.toggle("has-open-modal", open);
      placeNav(open);
    }
    new MutationObserver(update).observe(frame, {
      subtree: true,
      // 시트/다이얼로그를 DOM 에 붙였다 떼는 방식(커뮤니티 CM.openSheet 등)도 감지
      childList: true,
      attributes: true,
      attributeFilter: ["hidden", "class", "style"],
    });
    update();
  }

  /* 하단 네비를 body 직속으로 옮겨 전체 폭 바로 만든다 */
  function initFullWidthBars() {
    var nav = document.querySelector(".frame .mn-nav");
    if (nav) {
      document.body.appendChild(nav);
      document.body.classList.add("has-mn-nav");
    }
    // 헤더는 프레임 안에 둔다 (body 로 옮기면 폭에 따라 우측 요소가 화면 밖으로 잘림)
  }

  /* 약관 체크리스트·시트 페이지의 뒤로가기 버튼을 body 직속으로 옮겨 화면 좌상단에 고정
     (약관 상세 페이지와 같은 위치). .terms-doc 은 이미 전체 폭이라 제외. */
  function initTermsBack() {
    if (document.querySelector(".terms-doc")) return;
    var back = document.querySelector(".frame .terms-back, .frame .sheet-back");
    if (back) {
      document.body.appendChild(back);
      document.body.classList.add("has-terms-back");
    }
  }

  function initDom() {
    initFullWidthBars();
    initTermsBack();
    initModalWatch();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initDom);
  } else {
    initDom();
  }
})();
