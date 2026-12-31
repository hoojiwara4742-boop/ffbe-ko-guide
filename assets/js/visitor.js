/* FFBE 글로벌 오프라인 한글판 안내 — 오늘 방문 · 누적 방문 (아주 작은 방문자 세기)
   - 쿠키 0개 · 개인정보 0개.
   - 이 브라우저가 "오늘 다녀갔는지"만 기억하고(localStorage: ffbe_guide_vday),
     페이지를 열 때마다 한 번 조용히 세어 달라고 부탁해요.
   - 인터넷이 안 되거나 세지 못하면 아무것도 보여 주지 않아요. */

(function () {
  "use strict";

  var VISIT_API = "https://ffbe-codes.hoojiwara4742.workers.dev/api/guide/visit";
  var DAY_KEY = "ffbe_guide_vday";
  var TIMEOUT_MS = 6000;

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  /* 한국 시간 기준 오늘 날짜 "YYYY-MM-DD" */
  function kstDay() {
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    return d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate());
  }

  function readSavedDay() {
    try {
      return window.localStorage.getItem(DAY_KEY) || "";
    } catch (e) {
      return "";
    }
  }

  function saveDay(day) {
    try {
      window.localStorage.setItem(DAY_KEY, day);
    } catch (e) {
      /* 저장하지 못해도 화면은 그대로 */
    }
  }

  function showLine(todayCount, totalCount) {
    var el = document.getElementById("visitLine");
    if (!el) return;
    el.textContent = "오늘 방문 " + todayCount + "명 · 누적 방문 " + totalCount + "명";
    el.hidden = false;
  }

  function run() {
    var today = kstDay();
    var firstToday = readSavedDay() !== today;

    var options = {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: JSON.stringify({ unique: firstToday }),
      cache: "no-store"
    };
    var timer = null;
    try {
      if (typeof AbortController === "function") {
        var controller = new AbortController();
        options.signal = controller.signal;
        timer = setTimeout(function () {
          controller.abort();
        }, TIMEOUT_MS);
      }
    } catch (e) {
      /* 신호 없이 그냥 진행 */
    }

    fetch(VISIT_API, options)
      .then(function (res) {
        return res && res.ok ? res.json() : null;
      })
      .then(function (data) {
        if (timer) clearTimeout(timer);
        if (!data || data.ok !== true || !data.today || !data.total) return;
        if (firstToday) saveDay(data.day || today);
        showLine(Number(data.today.visitors) || 0, Number(data.total.visitors) || 0);
      })
      .catch(function () {
        if (timer) clearTimeout(timer);
        /* 안 되면 아무것도 보여 주지 않아요 (오류 문구 없음) */
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();
