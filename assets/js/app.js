/* FFBE 글로벌 오프라인 한글판 — 큰 글씨 안내 사이트
   최신 정식판 내려받기 · 최신 소식 · 사용설명서 15장 보기 · 길안내 지도 · 실험실 실제 폰 화면 6장 보기 */

(function () {
  "use strict";

  var RELEASES_LATEST_API =
    "https://api.github.com/repos/hoojiwara4742-boop/Exvius-Ko-story-Pack/releases/latest";
  var RELEASES_LIST_API =
    "https://api.github.com/repos/hoojiwara4742-boop/Exvius-Ko-story-Pack/releases?per_page=15";
  var RELEASES_LATEST_PAGE =
    "https://github.com/hoojiwara4742-boop/Exvius-Ko-story-Pack/releases/latest";
  var NOTICES_URL =
    "https://raw.githubusercontent.com/hoojiwara4742-boop/Exvius-Ko-story-Pack/main/notices/live_notices.json";
  var CAFE_URL = "https://cafe.naver.com/flatblack1";

  var MANUAL_BASE = "assets/manual/";
  var PAGES = [
    { n: 1, w: 1080, h: 871, title: "시작과 세 가지 약속" },
    { n: 2, w: 1080, h: 1507, title: "처음 설치하는 법 — 설치 파일 받기" },
    { n: 3, w: 1080, h: 1052, title: "처음 설치하는 법 — 런처와 게임 시작" },
    { n: 4, w: 1080, h: 1085, title: "PC에서 즐기기 (LD플레이어 14)" },
    { n: 5, w: 1080, h: 1292, title: "핵심 편의 기능 — 전투 중 OD 바꾸기" },
    { n: 6, w: 1080, h: 1140, title: "핵심 편의 기능 — 2번째 OD 미리 고르기" },
    { n: 7, w: 1080, h: 1195, title: "핵심 편의 기능 — 2번째 OD 목록 · 퀘스트 바로 이동" },
    { n: 8, w: 1080, h: 1431, title: "핵심 편의 기능 — 퀘스트 바로 이동 · 3D 영상" },
    { n: 9, w: 1080, h: 1474, title: "핵심 편의 기능 — 한글화" },
    { n: 10, w: 1080, h: 1530, title: "핵심 편의 기능 — 안내 카드 · 플레이 설정" },
    { n: 11, w: 1080, h: 1225, title: "편리해진 것들 — 장비 세팅 · 자동 업데이트" },
    { n: 12, w: 1080, h: 1489, title: "자주 묻는 질문 (1)" },
    { n: 13, w: 1080, h: 886, title: "자주 묻는 질문 (2)" },
    { n: 14, w: 1080, h: 1502, title: "오류 제보 · 마무리 · 준비 중인 이야기" },
    { n: 15, w: 1080, h: 1730, title: "길안내 지도 나침반 — 따라가면 상자를 찾아요" }
  ];
  var TOTAL = PAGES.length;
  var pad2 = function (num) {
    return num < 10 ? "0" + num : String(num);
  };
  var pageFile = function (index) {
    return MANUAL_BASE + "manual_p" + pad2(PAGES[index].n) + ".png";
  };
  var pageAlt = function (index) {
    return (
      "사용설명서 " + PAGES[index].n + "쪽 / " + TOTAL + " — " + PAGES[index].title
    );
  };

  function $(id) {
    return document.getElementById(id);
  }

  /* ───── 공통 도우미 ───── */

  function fetchWithTimeout(url, ms, options) {
    var controller = new AbortController();
    var timer = setTimeout(function () {
      controller.abort();
    }, ms);
    var opts = Object.assign({}, options || {}, { signal: controller.signal });
    return fetch(url, opts).finally(function () {
      clearTimeout(timer);
    });
  }

  function getJson(url, ms, options) {
    return fetchWithTimeout(url, ms, options).then(function (res) {
      if (!res.ok) {
        throw new Error("요청 실패 (" + res.status + ")");
      }
      return res.json();
    });
  }

  function isHttpsUrl(value) {
    if (typeof value !== "string") return false;
    if (!/^https:\/\//i.test(value)) return false;
    return true;
  }

  function formatNoticeDateTime(value) {
    var m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(String(value || ""));
    if (!m) return String(value || "");
    return m[1] + "." + m[2] + "." + m[3] + " " + m[4] + ":" + m[5];
  }

  function formatIsoKstDateTime(value) {
    var d = new Date(value);
    if (isNaN(d.getTime())) return "";
    try {
      var parts = new Intl.DateTimeFormat("ko-KR", {
        timeZone: "Asia/Seoul",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      }).formatToParts(d);
      var pick = function (type) {
        var hit = null;
        for (var i = 0; i < parts.length; i++) {
          if (parts[i].type === type) hit = parts[i].value;
        }
        return hit || "";
      };
      return (
        pick("year") + "." + pick("month") + "." + pick("day") + " " +
        pick("hour") + ":" + pick("minute")
      );
    } catch (err) {
      return d.toISOString().slice(0, 16).replace(/-/g, ".").replace("T", " ");
    }
  }

  /* ───── 1. 최신 앱 내려받기 (자동) ───── */

  function pickApkAsset(release) {
    if (!release || !Array.isArray(release.assets)) return null;
    var assets = release.assets.filter(function (asset) {
      return (
        asset &&
        typeof asset.name === "string" &&
        /\.apk$/i.test(asset.name) &&
        isHttpsUrl(asset.browser_download_url)
      );
    });
    if (!assets.length) return null;
    for (var i = 0; i < assets.length; i++) {
      if (/^exvius-offline-ko-launcher/i.test(assets[i].name)) return assets[i];
    }
    return assets[0];
  }

  function findLatestApkRelease() {
    return getJson(RELEASES_LATEST_API, 8000, {
      cache: "no-store",
      headers: { Accept: "application/vnd.github+json" }
    })
      .then(function (latest) {
        var apk = pickApkAsset(latest);
        if (apk) return { release: latest, apk: apk };
        // 최신 정식판이 데이터만 있는 경우: 최근 정식판 중 앱 파일이 있는 것을 찾는다.
        return getJson(RELEASES_LIST_API, 8000, {
          cache: "no-store",
          headers: { Accept: "application/vnd.github+json" }
        }).then(function (list) {
          if (Array.isArray(list)) {
            for (var i = 0; i < list.length; i++) {
              var rel = list[i];
              if (!rel || rel.draft || rel.prerelease) continue;
              var found = pickApkAsset(rel);
              if (found) return { release: rel, apk: found };
            }
          }
          throw new Error("앱 파일을 찾지 못했습니다.");
        });
      });
  }

  function initRelease() {
    var btn = $("downloadBtn");
    var sub = $("downloadSub");
    var status = $("releaseStatus");
    var note = $("downloadNote");
    if (!btn || !sub || !status) return;

    findLatestApkRelease()
      .then(function (result) {
        var release = result.release;
        var apk = result.apk;
        var tag = typeof release.tag_name === "string" ? release.tag_name.slice(0, 40) : "";
        var sizeMb = 0;
        if (typeof apk.size === "number" && apk.size > 0) {
          sizeMb = Math.round(apk.size / (1024 * 1024));
        }
        btn.href = apk.browser_download_url;
        btn.setAttribute("download", "");
        var parts = [];
        if (tag) parts.push(tag + " 정식판");
        if (sizeMb) parts.push("약 " + sizeMb + " MB");
        parts.push("바로 내려받기");
        sub.textContent = parts.join(" · ");
        var when = formatIsoKstDateTime(release.published_at).slice(0, 10);
        status.textContent =
          "지금 최신 정식판: " + (tag || "최신판") + (when ? " · " + when : "");
        btn.dataset.ready = "yes";
        if (note) note.hidden = true;
      })
      .catch(function () {
        btn.href = RELEASES_LATEST_PAGE;
        btn.removeAttribute("download");
        sub.textContent = "최신 정식판 페이지 열기";
        status.textContent = "최신 정식판은 아래 버튼을 누르면 바로 열려요.";
        if (note) note.hidden = false;
      });
  }

  /* ───── 2. 최신 업데이트 소식 (자동 · 안전 표시) ───── */

  var TAB_LABELS = { patch: "업데이트", bugfix: "긴급 수정" };
  var TAB_CLASSES = { patch: "badge-patch", bugfix: "badge-bugfix" };

  // 표시용 문구 다듬기 (공지 본문에 들어 있는 표현을 사이트 표기에 맞춰 자연스럽게 바꿔 표시 · 원본 데이터는 그대로)
  function polishNoticeText(text) {
    return String(text || "")
      .replace(/만든/g, "다듬은")
      .replace(/공식 팬카페/g, "네이버 팬카페");
  }

  var SAFE_TAGS = {
    H2: "h2",
    H3: "h3",
    H4: "h4",
    P: "p",
    UL: "ul",
    OL: "ol",
    LI: "li",
    STRONG: "strong",
    B: "strong",
    EM: "em",
    BR: "br",
    DIV: "div",
    SPAN: "span"
  };
  var SKIP_TAGS = {
    SCRIPT: true,
    STYLE: true,
    NOSCRIPT: true,
    TEMPLATE: true,
    IFRAME: true,
    OBJECT: true,
    EMBED: true,
    SVG: true,
    IMG: true,
    VIDEO: true,
    AUDIO: true,
    FORM: true,
    INPUT: true,
    BUTTON: true,
    SELECT: true,
    TEXTAREA: true,
    CANVAS: true
  };

  function appendSafeNodes(sourceNode, targetParent) {
    var children = sourceNode.childNodes;
    for (var i = 0; i < children.length; i++) {
      var node = children[i];
      if (node.nodeType === 3) {
        targetParent.appendChild(document.createTextNode(polishNoticeText(node.nodeValue)));
        continue;
      }
      if (node.nodeType !== 1) continue;
      var tag = String(node.tagName || "").toUpperCase();
      if (SKIP_TAGS[tag]) continue;

      if (tag === "A") {
        var href = node.getAttribute("href") || "";
        if (isHttpsUrl(href)) {
          var anchor = document.createElement("a");
          anchor.href = href;
          anchor.target = "_blank";
          anchor.rel = "noopener noreferrer";
          appendSafeNodes(node, anchor);
          targetParent.appendChild(anchor);
        } else {
          appendSafeNodes(node, targetParent);
        }
        continue;
      }

      var safeTag = SAFE_TAGS[tag];
      if (safeTag) {
        var el = document.createElement(safeTag);
        if (safeTag === "div" && node.classList && node.classList.contains("warn")) {
          el.className = "notice-warn";
        }
        appendSafeNodes(node, el);
        targetParent.appendChild(el);
        continue;
      }

      // 허용하지 않은 태그는 내용만 글자로 옮긴다 (새 태그를 만들지 않음).
      appendSafeNodes(node, targetParent);
    }
  }

  function buildSafeNoticeBody(html) {
    var fragment = document.createDocumentFragment();
    if (typeof html !== "string" || !html.trim()) {
      var empty = document.createElement("p");
      empty.textContent = "본문이 비어 있습니다.";
      fragment.appendChild(empty);
      return fragment;
    }
    var parsed;
    try {
      parsed = new DOMParser().parseFromString(html, "text/html");
    } catch (err) {
      var plain = document.createElement("p");
      plain.textContent = polishNoticeText(html.replace(/<[^>]*>/g, " "));
      fragment.appendChild(plain);
      return fragment;
    }
    if (parsed && parsed.body) {
      appendSafeNodes(parsed.body, fragment);
    }
    if (!fragment.childNodes.length) {
      var none = document.createElement("p");
      none.textContent = "본문이 비어 있습니다.";
      fragment.appendChild(none);
    }
    return fragment;
  }

  function buildNotice(notice, index) {
    var article = document.createElement("article");
    article.className = "notice";

    var tab = typeof notice.tab === "string" ? notice.tab : "";
    var label = TAB_LABELS[tab] || "공지";
    var badgeClass = TAB_CLASSES[tab] || "badge-info";

    var head = document.createElement("button");
    head.type = "button";
    head.className = "notice-head";
    head.setAttribute("aria-expanded", "false");
    head.setAttribute("aria-controls", "notice-body-" + index);

    var badge = document.createElement("span");
    badge.className = "badge " + badgeClass;
    badge.textContent = label;

    var title = document.createElement("span");
    title.className = "notice-title";
    title.textContent = polishNoticeText(notice.title || "제목 없음");

    var meta = document.createElement("span");
    meta.className = "notice-meta";

    var timeEl = document.createElement("time");
    var dateRaw = typeof notice.date === "string" ? notice.date : "";
    timeEl.dateTime = dateRaw.replace(" ", "T");
    timeEl.textContent = formatNoticeDateTime(dateRaw);

    var hint = document.createElement("span");
    hint.className = "notice-hint";
    hint.textContent = "눌러서 본문 보기";

    meta.appendChild(timeEl);
    meta.appendChild(hint);
    head.appendChild(badge);
    head.appendChild(title);
    head.appendChild(meta);

    var body = document.createElement("div");
    body.className = "notice-body";
    body.id = "notice-body-" + index;
    body.hidden = true;
    body.appendChild(buildSafeNoticeBody(notice.body_html));

    head.addEventListener("click", function () {
      var isOpen = head.getAttribute("aria-expanded") === "true";
      head.setAttribute("aria-expanded", isOpen ? "false" : "true");
      body.hidden = isOpen;
      hint.textContent = isOpen ? "눌러서 본문 보기" : "눌러서 접기";
    });

    article.appendChild(head);
    article.appendChild(body);
    return article;
  }

  function showNewsFallback() {
    var status = $("newsStatus");
    var list = $("newsList");
    var fallback = $("newsFallback");
    if (status) status.textContent = "지금은 소식을 자동으로 불러오지 못했어요.";
    if (list) list.replaceChildren();
    if (fallback) fallback.hidden = false;
  }

  function initNotices() {
    var listEl = $("newsList");
    var status = $("newsStatus");
    if (!listEl || !status) return;

    getJson(NOTICES_URL, 10000, { cache: "no-store" })
      .then(function (data) {
        if (!data || !Array.isArray(data.notices)) {
          throw new Error("소식 목록이 비어 있습니다.");
        }
        var items = data.notices.slice().sort(function (a, b) {
          return String(b && b.date ? b.date : "").localeCompare(
            String(a && a.date ? a.date : "")
          );
        });
        var top = items.slice(0, 5).filter(function (item) {
          return item && typeof item === "object";
        });
        if (!top.length) throw new Error("소식이 없습니다.");
        var nodes = top.map(function (item, idx) {
          return buildNotice(item, idx);
        });
        listEl.replaceChildren.apply(listEl, nodes);
        var updated = formatNoticeDateTime(data.updated_at);
        status.textContent =
          "최신 소식 " + top.length + "건" + (updated ? " · 공지 갱신 " + updated : "");
        var fallback = $("newsFallback");
        if (fallback) fallback.hidden = true;
      })
      .catch(function () {
        showNewsFallback();
      });
  }

  /* ───── 3. 사용설명서 15장 ───── */

  var currentPage = 0;
  var viewAllOn = false;
  var allBuilt = false;
  var lightboxIndex = 0;
  var lastTrigger = null;

  function setImage(img, index) {
    var page = PAGES[index];
    img.src = pageFile(index);
    img.width = page.w;
    img.height = page.h;
    img.alt = pageAlt(index);
  }

  function updateViewer() {
    var img = $("manualImage");
    var counter = $("manualCounter");
    var prevBtn = $("prevBtn");
    var nextBtn = $("nextBtn");
    var nums = $("pageNumbers");
    if (!img || !counter || !prevBtn || !nextBtn || !nums) return;

    setImage(img, currentPage);
    counter.textContent = PAGES[currentPage].n + " / " + TOTAL + " 쪽";
    prevBtn.disabled = currentPage === 0;
    nextBtn.disabled = currentPage === TOTAL - 1;
    var imgBtn = $("manualImageBtn");
    if (imgBtn) imgBtn.setAttribute("aria-label", PAGES[currentPage].n + "쪽 크게 보기");

    var buttons = nums.querySelectorAll(".page-num");
    for (var i = 0; i < buttons.length; i++) {
      if (i === currentPage) {
        buttons[i].setAttribute("aria-current", "true");
      } else {
        buttons[i].removeAttribute("aria-current");
      }
    }
  }

  function goToPage(index) {
    var next = Math.max(0, Math.min(TOTAL - 1, index));
    if (next === currentPage) return;
    currentPage = next;
    updateViewer();
  }

  function buildPageNumbers() {
    var nums = $("pageNumbers");
    if (!nums) return;
    var frag = document.createDocumentFragment();
    for (var i = 0; i < TOTAL; i++) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "page-num";
      btn.textContent = pad2(PAGES[i].n);
      btn.setAttribute("aria-label", PAGES[i].n + "쪽 보기");
      (function (idx) {
        btn.addEventListener("click", function () {
          goToPage(idx);
        });
      })(i);
      frag.appendChild(btn);
    }
    nums.appendChild(frag);
  }

  function buildViewAll() {
    var all = $("manualAll");
    if (!all || allBuilt) return;
    var frag = document.createDocumentFragment();
    for (var i = 0; i < TOTAL; i++) {
      var fig = document.createElement("figure");
      fig.className = "all-page";

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "all-img-btn";
      btn.setAttribute("aria-label", PAGES[i].n + "쪽 크게 보기");

      var img = document.createElement("img");
      img.src = pageFile(i);
      img.width = PAGES[i].w;
      img.height = PAGES[i].h;
      img.loading = "lazy";
      img.decoding = "async";
      img.alt = pageAlt(i);
      btn.appendChild(img);

      (function (idx) {
        btn.addEventListener("click", function () {
          openLightbox(idx, btn);
        });
      })(i);

      var cap = document.createElement("figcaption");
      cap.textContent = PAGES[i].n + " / " + TOTAL + " · " + PAGES[i].title;

      fig.appendChild(btn);
      fig.appendChild(cap);
      frag.appendChild(fig);
    }
    all.appendChild(frag);
    allBuilt = true;
  }

  function setViewAll(on) {
    var viewer = $("manualViewer");
    var all = $("manualAll");
    var toggle = $("viewAllBtn");
    if (!viewer || !all || !toggle) return;
    viewAllOn = !!on;
    if (viewAllOn) buildViewAll();
    viewer.hidden = viewAllOn;
    all.hidden = !viewAllOn;
    toggle.setAttribute("aria-pressed", viewAllOn ? "true" : "false");
    toggle.textContent = viewAllOn ? "한 쪽씩 보기" : "한 번에 쭉 보기";
  }

  /* ───── 4. 크게 보기 ───── */

  function updateLightbox() {
    var img = $("lightboxImage");
    var counter = $("lightboxCounter");
    var prevBtn = $("lightboxPrev");
    var nextBtn = $("lightboxNext");
    if (!img || !counter || !prevBtn || !nextBtn) return;
    setImage(img, lightboxIndex);
    img.alt = pageAlt(lightboxIndex) + " (크게 보기)";
    counter.textContent = PAGES[lightboxIndex].n + " / " + TOTAL + " 쪽";
    prevBtn.disabled = lightboxIndex === 0;
    nextBtn.disabled = lightboxIndex === TOTAL - 1;
  }

  function openLightbox(index, trigger) {
    var box = $("lightbox");
    var scrollBox = $("lightboxScroll");
    if (!box) return;
    lastTrigger = trigger || document.activeElement;
    lightboxIndex = Math.max(0, Math.min(TOTAL - 1, index));
    updateLightbox();
    box.hidden = false;
    document.body.classList.add("no-scroll");
    if (scrollBox) {
      scrollBox.scrollTop = 0;
      scrollBox.scrollLeft = 0;
    }
    var closeBtn = $("lightboxClose");
    if (closeBtn) closeBtn.focus();
  }

  function closeLightbox() {
    var box = $("lightbox");
    if (!box || box.hidden) return;
    box.hidden = true;
    document.body.classList.remove("no-scroll");
    if (lastTrigger && typeof lastTrigger.focus === "function") {
      lastTrigger.focus();
    }
    lastTrigger = null;
  }

  function lightboxStep(delta) {
    var next = Math.max(0, Math.min(TOTAL - 1, lightboxIndex + delta));
    if (next === lightboxIndex) return;
    lightboxIndex = next;
    updateLightbox();
    var scrollBox = $("lightboxScroll");
    if (scrollBox) {
      scrollBox.scrollTop = 0;
      scrollBox.scrollLeft = 0;
    }
  }

  function initManual() {
    var viewer = $("manualViewer");
    if (!viewer) return;

    buildPageNumbers();
    updateViewer();

    var prevBtn = $("prevBtn");
    var nextBtn = $("nextBtn");
    var imgBtn = $("manualImageBtn");
    var toggle = $("viewAllBtn");
    if (prevBtn) prevBtn.addEventListener("click", function () { goToPage(currentPage - 1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { goToPage(currentPage + 1); });
    if (imgBtn) imgBtn.addEventListener("click", function () { openLightbox(currentPage, imgBtn); });
    if (toggle) toggle.addEventListener("click", function () { setViewAll(!viewAllOn); });

    // 모바일 좌우 밀기
    var touchStartX = 0;
    var touchStartY = 0;
    var tracking = false;
    viewer.addEventListener(
      "touchstart",
      function (event) {
        if (!event.touches || event.touches.length !== 1) {
          tracking = false;
          return;
        }
        tracking = true;
        touchStartX = event.touches[0].clientX;
        touchStartY = event.touches[0].clientY;
      },
      { passive: true }
    );
    viewer.addEventListener(
      "touchend",
      function (event) {
        if (!tracking || !event.changedTouches || event.changedTouches.length !== 1) {
          tracking = false;
          return;
        }
        tracking = false;
        var dx = event.changedTouches[0].clientX - touchStartX;
        var dy = event.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          if (dx < 0) goToPage(currentPage + 1);
          else goToPage(currentPage - 1);
        }
      },
      { passive: true }
    );

    // 키보드 좌우 (한 쪽씩 보기에서 초점이 설명서 안에 있을 때)
    viewer.addEventListener("keydown", function (event) {
      if (event.key === "ArrowLeft") {
        goToPage(currentPage - 1);
      } else if (event.key === "ArrowRight") {
        goToPage(currentPage + 1);
      }
    });

    // 크게 보기 버튼들
    var closeBtn = $("lightboxClose");
    var lbPrev = $("lightboxPrev");
    var lbNext = $("lightboxNext");
    var box = $("lightbox");
    if (closeBtn) closeBtn.addEventListener("click", closeLightbox);
    if (lbPrev) lbPrev.addEventListener("click", function () { lightboxStep(-1); });
    if (lbNext) lbNext.addEventListener("click", function () { lightboxStep(1); });
    if (box) {
      box.addEventListener("click", function (event) {
        if (event.target === box || event.target === $("lightboxScroll")) {
          closeLightbox();
        }
      });
    }

    document.addEventListener("keydown", function (event) {
      var lightbox = $("lightbox");
      if (!lightbox || lightbox.hidden) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeLightbox();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        lightboxStep(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        lightboxStep(1);
      }
    });
  }

  /* ───── 5. 길안내 지도 · ⑤ 실험실 실제 폰 화면 6장 크게 보기 ───── */

  var TREASURE_SHOTS = [
    {
      src: "assets/guide/treasure_01_map.webp",
      w: 480,
      h: 855,
      caption: "① 길안내 지도 창 — 번호 핀·목록·내 위치",
      alt: "공업도시 딜마기아 길안내 지도 창 — 번호 핀, 상자·채집·시설·출구·퀘스트·숨은길 탭, 보물·채집 목록, 가장 가까운 미획득 버튼"
    },
    {
      src: "assets/guide/treasure_02_line.webp",
      w: 480,
      h: 855,
      caption: "② 실시간 길안내 — 바닥에 반짝이는 길 + 유리 안내 바",
      alt: "바닥에 반짝이는 노란 실시간 길안내 선과 반투명 유리 안내 바 — 실제 아이템 도트, 남은 칸 수, 크기 2 버튼, 접기 버튼"
    },
    {
      src: "assets/guide/treasure_03_button.webp",
      w: 596,
      h: 256,
      caption: "③ 가까이 — 마을 메뉴 위 금빛 날개 [길안내 지도] 버튼",
      alt: "마을 메뉴 위의 금빛 날개 길안내 지도 버튼 — 옆에 지도 조정, 메뉴 버튼"
    },
    {
      src: "assets/guide/treasure_04_bar.webp",
      w: 596,
      h: 235,
      caption: "④ 가까이 — 68% 유리 안내 바 · 실제 아이템 도트 · [크기 2] · [– 접기]",
      alt: "68% 반투명 유리 안내 바 — 실제 아이템 도트, 남은 칸 수, 크기 2 버튼, 접기 버튼"
    },
    {
      src: "assets/guide/lab_01_lab_tab.webp",
      w: 480,
      h: 661,
      caption: "⑤ 실험실 탭 — 자동 보물 줍기 (사진은 켜 본 모습 · 처음엔 꺼짐)",
      alt: "플레이 설정 ⑤ 실험실 탭 — 실험실 안내 카드와 자동 보물 줍기 (실험) 카드, 켜짐 스위치"
    },
    {
      src: "assets/guide/lab_02_lab_more.webp",
      w: 480,
      h: 424,
      caption: "⑤ 실험실 아래 — 탐험 [모두 출발] (사진은 켜 본 모습)",
      alt: "⑤ 실험실 탭 아래쪽 — 탐험 [모두 출발] (실험) 카드와 모두 기본 꺼짐 안내 문구"
    }
  ];
  var photoIndex = 0;
  var photoLastTrigger = null;

  function updatePhotoLightbox() {
    var shot = TREASURE_SHOTS[photoIndex];
    var img = $("photoImage");
    var counter = $("photoCounter");
    var caption = $("photoCaption");
    var prevBtn = $("photoPrev");
    var nextBtn = $("photoNext");
    if (!shot || !img) return;
    img.src = shot.src;
    img.width = shot.w;
    img.height = shot.h;
    img.alt = shot.alt + " (크게 보기)";
    if (counter) counter.textContent = (photoIndex + 1) + " / " + TREASURE_SHOTS.length + " 장";
    if (caption) caption.textContent = shot.caption;
    if (prevBtn) prevBtn.disabled = photoIndex === 0;
    if (nextBtn) nextBtn.disabled = photoIndex === TREASURE_SHOTS.length - 1;
  }

  function openPhotoLightbox(index, trigger) {
    var box = $("photoLightbox");
    var scrollBox = $("photoScroll");
    if (!box) return;
    photoLastTrigger = trigger || document.activeElement;
    photoIndex = Math.max(0, Math.min(TREASURE_SHOTS.length - 1, index));
    updatePhotoLightbox();
    box.hidden = false;
    document.body.classList.add("no-scroll");
    if (scrollBox) {
      scrollBox.scrollTop = 0;
      scrollBox.scrollLeft = 0;
    }
    var closeBtn = $("photoClose");
    if (closeBtn) closeBtn.focus();
  }

  function closePhotoLightbox() {
    var box = $("photoLightbox");
    if (!box || box.hidden) return;
    box.hidden = true;
    document.body.classList.remove("no-scroll");
    if (photoLastTrigger && typeof photoLastTrigger.focus === "function") {
      photoLastTrigger.focus();
    }
    photoLastTrigger = null;
  }

  function photoLightboxStep(delta) {
    var next = Math.max(0, Math.min(TREASURE_SHOTS.length - 1, photoIndex + delta));
    if (next === photoIndex) return;
    photoIndex = next;
    updatePhotoLightbox();
    var scrollBox = $("photoScroll");
    if (scrollBox) {
      scrollBox.scrollTop = 0;
      scrollBox.scrollLeft = 0;
    }
  }

  function initPhotos() {
    var buttons = document.querySelectorAll(".shot-btn");
    if (!buttons.length) return;
    for (var i = 0; i < buttons.length; i++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          var idx = parseInt(btn.getAttribute("data-shot"), 10);
          if (isNaN(idx)) idx = 0;
          openPhotoLightbox(idx, btn);
        });
      })(buttons[i]);
    }
    var closeBtn = $("photoClose");
    var prevBtn = $("photoPrev");
    var nextBtn = $("photoNext");
    var box = $("photoLightbox");
    if (closeBtn) closeBtn.addEventListener("click", closePhotoLightbox);
    if (prevBtn) prevBtn.addEventListener("click", function () { photoLightboxStep(-1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { photoLightboxStep(1); });
    if (box) {
      box.addEventListener("click", function (event) {
        if (event.target === box || event.target === $("photoScroll")) {
          closePhotoLightbox();
        }
      });
    }
    document.addEventListener("keydown", function (event) {
      var photoBox = $("photoLightbox");
      if (!photoBox || photoBox.hidden) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closePhotoLightbox();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        photoLightboxStep(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        photoLightboxStep(1);
      }
    });
  }

  /* ───── 시작 ───── */

  function init() {
    initRelease();
    initNotices();
    initManual();
    initPhotos();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
