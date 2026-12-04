(function () {
  "use strict";

  const B = window.BOOK;
  const leaves = B.chapterI.leaves;
  const ahead = B.ahead;
  const papers = B.papers;

  // Linear reading order: cover, I.1–I.30, papers.
  // Ahead chapters are reachable from Contents only.
  const LINEAR = ["cover"]
    .concat(leaves.map((l) => "i-" + l.n))
    .concat(["papers"]);

  const stage = document.getElementById("stage");
  const folio = document.getElementById("folio");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const panel = document.getElementById("contentsPanel");
  const backdrop = document.getElementById("backdrop");
  const contentsBtn = document.getElementById("contentsBtn");
  const closeBtn = document.getElementById("closeContents");
  const tocMount = document.getElementById("tocMount");

  let currentId = "cover";

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function parseHash() {
    const raw = (location.hash || "#cover").replace(/^#/, "");
    if (raw === "" || raw === "cover") return "cover";
    if (raw === "papers") return "papers";
    if (raw === "contents") return currentId;
    const leaf = raw.match(/^(?:i-)?(\d+)$/i);
    if (leaf) {
      const n = +leaf[1];
      if (n >= 1 && n <= 30) return "i-" + n;
    }
    const ch = ahead.find((c) => c.id === raw.toLowerCase() || raw.toLowerCase() === c.roman.toLowerCase());
    if (ch) return ch.id;
    return "cover";
  }

  function setHash(id, replace) {
    const hash = "#" + id;
    if (replace) history.replaceState(null, "", hash);
    else if (location.hash !== hash) history.pushState(null, "", hash);
  }

  function leafById(id) {
    const m = /^i-(\d+)$/.exec(id);
    return m ? leaves[+m[1] - 1] : null;
  }

  function folioLabel(id) {
    if (id === "cover") return "Cover";
    if (id === "papers") return "Papers";
    const leaf = leafById(id);
    if (leaf) return "I · " + leaf.n + " / 30 · " + leaf.title;
    const ch = ahead.find((c) => c.id === id);
    if (ch) return ch.roman + " · " + ch.title;
    return "";
  }

  function renderCover() {
    return (
      '<div class="cover-wrap">' +
        '<div class="cover-frame">' +
          '<img src="assets/cover.jpg" alt="">' +
          '<div class="cover-type">' +
            '<h1 class="ct-title">Negentropic<br>Consciousness</h1>' +
            '<p class="ct-sub">…a tale from timeless memories</p>' +
            '<span class="ct-mark">RENASCENT-Q</span>' +
          "</div>" +
        "</div>" +
        '<button type="button" class="open-book" id="openBook">Open the book</button>' +
      "</div>"
    );
  }

  function renderLeaf(leaf) {
    const doorClass = leaf.door ? " card door" : "";
    const paras = leaf.paragraphs.map((p) => "<p>" + escapeHtml(p) + "</p>").join("");
    const door = leaf.door
      ? '<p class="door-line">' + escapeHtml(leaf.door) + "</p>"
      : "";
    return (
      '<article class="card' + doorClass + '">' +
        '<p class="kicker">I · Before the light</p>' +
        "<h1 class=\"leaf-title\">" + escapeHtml(leaf.title) + "</h1>" +
        '<div class="leaf-body">' + paras + door + "</div>" +
      "</article>"
    );
  }

  function renderAhead(ch) {
    return (
      '<div class="dark-card">' +
        '<p class="kicker">' + escapeHtml(ch.roman) + "</p>" +
        "<h2>" + escapeHtml(ch.title) + "</h2>" +
        "<p>" + escapeHtml(ch.blurb) + "</p>" +
        '<span class="ahead-note">Not yet written</span>' +
      "</div>"
    );
  }

  function renderPapers() {
    const items = papers
      .map(function (p) {
        const href = "https://doi.org/" + p.doi;
        return (
          "<li>" +
            '<span class="ptitle">' + escapeHtml(p.title) + "</span>" +
            '<a href="' + href + '" rel="noopener noreferrer" target="_blank">' +
              escapeHtml(p.doi) +
            "</a>" +
          "</li>"
        );
      })
      .join("");
    return (
      '<div class="dark-card">' +
        '<p class="kicker">Already public</p>' +
        "<h2>Papers</h2>" +
        '<ul class="papers">' + items + "</ul>" +
      "</div>"
    );
  }

  function render() {
    const id = currentId;
    let html = "";
    if (id === "cover") html = renderCover();
    else if (id === "papers") html = renderPapers();
    else if (leafById(id)) html = renderLeaf(leafById(id));
    else {
      const ch = ahead.find((c) => c.id === id);
      html = ch ? renderAhead(ch) : renderCover();
    }
    stage.innerHTML = html;
    stage.scrollTop = 0;
    folio.textContent = folioLabel(id);

    const lin = LINEAR.indexOf(id);
    const inLinear = lin !== -1;
    prevBtn.disabled = inLinear ? lin <= 0 : false;
    nextBtn.disabled = inLinear ? lin >= LINEAR.length - 1 : false;

    const open = document.getElementById("openBook");
    if (open) open.addEventListener("click", function () { go("i-1"); });

    document.querySelectorAll(".toc-item, .toc-leaf, .toc-chapter").forEach(function (el) {
      el.classList.toggle("active", el.getAttribute("data-id") === id);
    });
  }

  function go(id, replace) {
    currentId = id;
    setHash(id, replace);
    render();
    closeContents();
  }

  function step(dir) {
    const lin = LINEAR.indexOf(currentId);
    if (lin !== -1) {
      const next = lin + dir;
      if (next >= 0 && next < LINEAR.length) go(LINEAR[next]);
      return;
    }
    // From an ahead chapter, left returns to the end of Chapter I; right to Papers.
    if (dir < 0) go("i-30");
    else go("papers");
  }

  /* ---- contents ---- */
  function buildToc() {
    let html = "";
    html += '<button type="button" class="toc-item" data-id="cover">Cover</button>';
    html += '<div class="toc-chapter-head">I · Before the light</div>';
    html += '<div class="toc-leaves">';
    leaves.forEach(function (l) {
      html +=
        '<button type="button" class="toc-leaf' + (l.door ? " door" : "") + '" data-id="i-' + l.n + '">' +
          '<span class="num">' + l.n + "</span>" +
          '<span class="t">' + escapeHtml(l.title) + "</span>" +
        "</button>";
    });
    html += "</div>";
    ahead.forEach(function (c) {
      html +=
        '<button type="button" class="toc-chapter" data-id="' + c.id + '">' +
          '<span class="cname">' + escapeHtml(c.roman) + " · " + escapeHtml(c.title) + "</span>" +
          '<span class="state">Not yet written</span>' +
        "</button>";
    });
    html += '<button type="button" class="toc-item" data-id="papers">Papers</button>';
    tocMount.innerHTML = html;
    tocMount.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-id]");
      if (!btn) return;
      go(btn.getAttribute("data-id"));
    });
  }

  function openContents() {
    panel.classList.add("open");
    backdrop.classList.add("open");
    contentsBtn.setAttribute("aria-expanded", "true");
    panel.setAttribute("aria-hidden", "false");
    const active = panel.querySelector(".active") || closeBtn;
    if (active && active.focus) active.focus();
  }
  function closeContents() {
    panel.classList.remove("open");
    backdrop.classList.remove("open");
    contentsBtn.setAttribute("aria-expanded", "false");
    panel.setAttribute("aria-hidden", "true");
  }
  function toggleContents() {
    if (panel.classList.contains("open")) closeContents();
    else openContents();
  }

  contentsBtn.addEventListener("click", toggleContents);
  closeBtn.addEventListener("click", closeContents);
  backdrop.addEventListener("click", closeContents);
  prevBtn.addEventListener("click", function () { step(-1); });
  nextBtn.addEventListener("click", function () { step(1); });
  document.querySelector(".brand").addEventListener("click", function () { go("cover"); });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      closeContents();
      return;
    }
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (e.key === "ArrowRight" || e.key === "PageDown") {
      e.preventDefault();
      step(1);
    } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
      e.preventDefault();
      step(-1);
    } else if (e.key === "Home") {
      e.preventDefault();
      go("cover");
    }
  });

  /* swipe */
  let touchX = null, touchY = null;
  stage.addEventListener(
    "touchstart",
    function (e) {
      if (e.touches.length !== 1) return;
      touchX = e.touches[0].clientX;
      touchY = e.touches[0].clientY;
    },
    { passive: true }
  );
  stage.addEventListener(
    "touchend",
    function (e) {
      if (touchX == null) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - touchX;
      const dy = t.clientY - touchY;
      touchX = touchY = null;
      if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      if (dx < 0) step(1);
      else step(-1);
    },
    { passive: true }
  );

  window.addEventListener("hashchange", function () {
    const id = parseHash();
    if (id !== currentId) {
      currentId = id;
      render();
    }
    if ((location.hash || "") === "#contents") openContents();
  });

  buildToc();
  currentId = parseHash();
  setHash(currentId, true);
  render();
})();
