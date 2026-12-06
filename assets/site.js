(function () {
  var KEY = "fm-lang";
  var root = document.documentElement;
  var stored = null;
  try { stored = localStorage.getItem(KEY); } catch (e) {}
  var query = new URLSearchParams(location.search).get("lang");
  var lang = query || stored || root.getAttribute("data-lang") || "es";

  function pageMeta() {
    var el = document.getElementById("page-meta");
    if (!el) return null;
    try { return JSON.parse(el.textContent); } catch (e) { return null; }
  }

  function setAttr(selector, attr, value) {
    var node = document.querySelector(selector);
    if (node && value) node.setAttribute(attr, value);
  }

  function withLang(base, v) {
    if (!base) return base;
    if (v === "en") return base + (base.indexOf("?") >= 0 ? "&" : "?") + "lang=en";
    return base;
  }

  function set(v) {
    root.setAttribute("data-lang", v);
    root.setAttribute("lang", v);
    try { localStorage.setItem(KEY, v); } catch (e) {}
    document.querySelectorAll(".lang").forEach(function (b) {
      b.textContent = v === "es" ? "EN" : "ES";
      b.setAttribute("aria-label", v === "es" ? "Switch to English" : "Cambiar a español");
    });
    var meta = pageMeta();
    if (!meta || !meta[v]) return;
    var m = meta[v];
    if (m.title) document.title = m.title;
    setAttr('meta[name="description"]', "content", m.description);
    setAttr('meta[property="og:title"]', "content", m.title);
    setAttr('meta[property="og:description"]', "content", m.description);
    setAttr('meta[property="og:locale"]', "content", m.locale);
    setAttr('meta[name="twitter:title"]', "content", m.title);
    setAttr('meta[name="twitter:description"]', "content", m.description);
    var can = document.querySelector('link[rel="canonical"]');
    var base = can && (can.getAttribute("data-base") || can.getAttribute("href"));
    if (base) {
      var url = withLang(base, v);
      can.setAttribute("href", url);
      setAttr('meta[property="og:url"]', "content", url);
      setAttr('meta[name="twitter:url"]', "content", url);
    }
  }

  set(lang);
  document.addEventListener("click", function (e) {
    if (e.target.classList.contains("lang")) {
      set(root.getAttribute("data-lang") === "es" ? "en" : "es");
    }
  });
})();

(function () {
  function setupHeroVideo() {
    var video = document.querySelector(".orb-video");
    if (!video) return;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var mobile = window.matchMedia("(max-width: 860px)").matches;
    if (reduce || mobile) {
      video.removeAttribute("autoplay");
      video.pause();
      video.preload = "none";
      try { video.removeAttribute("src"); video.load(); } catch (e) {}
      return;
    }
    video.preload = "metadata";
    var play = video.play();
    if (play && play.catch) play.catch(function () {});
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setupHeroVideo);
  } else {
    setupHeroVideo();
  }
})();

(function () {
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".copy-btn");
    if (!b) return;
    var src = document.getElementById(b.getAttribute("data-copy"));
    if (!src) return;
    var done = function () {
      b.classList.add("copied");
      setTimeout(function () { b.classList.remove("copied"); }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(src.textContent).then(done, function () {});
    } else {
      var r = document.createRange(); r.selectNodeContents(src);
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
      try { document.execCommand("copy"); done(); } catch (err) {}
    }
  });
})();
