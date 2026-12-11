/* Beursfeed — homepage v2 behaviour. Plain JS, no dependencies, no backend. */

(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  $$("[data-year]").forEach((n) => { n.textContent = String(new Date().getFullYear()); });

  /* ── Announcement bar ───────────────────────────────────────────────── */
  $("[data-promo-close]")?.addEventListener("click", () => { $("[data-promo]").hidden = true; });

  /* ── Mobile menu ────────────────────────────────────────────────────── */
  const header = $("[data-header]");
  const menuBtn = $("[data-menu-btn]"), menu = $("[data-menu]"), menuLabel = $("[data-menu-label]");
  function setMenu(open) {
    menuBtn.setAttribute("aria-expanded", String(open));
    if (open) menu.style.top = `${header.getBoundingClientRect().bottom}px`;
    menu.hidden = !open;
    menuLabel.textContent = open ? "Close menu" : "Open menu";
    document.body.style.overflow = open ? "hidden" : "";
    if (open) $("a", menu)?.focus();
  }
  menuBtn.addEventListener("click", () => setMenu(menuBtn.getAttribute("aria-expanded") !== "true"));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { setMenu(false); menuBtn.focus(); } });
  matchMedia("(min-width: 1181px)").addEventListener("change", (e) => { if (e.matches) setMenu(false); });

  /* ── Main navigation: highlight the section in view ─────────────────── */
  const navLinks = $$("[data-nav]");
  if ("IntersectionObserver" in window && navLinks.length) {
    const navIo = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      navLinks.forEach((a) => {
        const on = a.dataset.nav === e.target.id;
        a.classList.toggle("is-active", on);
        if (on) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
      });
    }), { rootMargin: "-45% 0px -50% 0px" });
    navLinks.map((a) => document.getElementById(a.dataset.nav)).filter(Boolean).forEach((sec) => navIo.observe(sec));
  }

  /* ── Market ticker: wrap the list in a track and append an aria-hidden
     copy so the CSS loop (translateX -50%) is seamless.              */
  const tickerList = $("[data-ticker]");
  if (tickerList) {
    // Mini sparkline per instrument. Example data: a seeded random walk
    // that trends in the direction of the day's change.
    const NS = "http://www.w3.org/2000/svg";
    $$("li", tickerList).forEach((li) => {
      const name = li.querySelector("b").textContent;
      const up = !!li.querySelector(".up");
      let seed = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
      const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
      const n = 20, pts = [];
      let v = 0;
      for (let i = 0; i < n; i++) { v += (rnd() - 0.5) * 2 + (up ? 0.35 : -0.35); pts.push(v); }
      const min = Math.min(...pts), max = Math.max(...pts), W = 56, H = 18;
      const d = pts.map((y, i) => `${i ? "L" : "M"}${((i / (n - 1)) * W).toFixed(1)} ${(H - 2 - ((y - min) / (max - min || 1)) * (H - 4)).toFixed(1)}`).join(" ");
      const svg = document.createElementNS(NS, "svg");
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      svg.setAttribute("width", W);
      svg.setAttribute("height", H);
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("class", `spark ${up ? "spark-up" : "spark-down"}`);
      const area = document.createElementNS(NS, "path");
      area.setAttribute("d", `${d} L${W} ${H} L0 ${H} Z`);
      area.setAttribute("class", "spark-area");
      const line = document.createElementNS(NS, "path");
      line.setAttribute("d", d);
      line.setAttribute("class", "spark-line");
      svg.append(area, line);
      li.querySelector("b").after(svg);
    });

    const track = document.createElement("div");
    track.className = "ticker-track";
    tickerList.before(track);
    const copy = tickerList.cloneNode(true);
    copy.removeAttribute("data-ticker");
    copy.setAttribute("aria-hidden", "true");
    track.append(tickerList, copy);
  }

  /* ── "Latest" news line: show one headline at a time. Pauses on hover
     and focus; stays on the first headline if motion is reduced.       */
  const wireItems = $$("[data-wire] li");
  if (wireItems.length > 1 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const wire = $("[data-wire]").closest(".wire");
    let idx = 0, paused = false;
    ["mouseenter", "focusin"].forEach((ev) => wire.addEventListener(ev, () => { paused = true; }));
    ["mouseleave", "focusout"].forEach((ev) => wire.addEventListener(ev, () => { paused = false; }));
    setInterval(() => {
      if (paused || document.hidden) return;
      wireItems[idx].classList.remove("is-on");
      idx = (idx + 1) % wireItems.length;
      wireItems[idx].classList.add("is-on");
    }, 4500);
  }

  /* ── Generic tablist helper ─────────────────────────────────────────── */
  function tablist(tabs, onSelect) {
    const select = (tab, focus) => {
      tabs.forEach((t) => { const on = t === tab; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; });
      if (focus) tab.focus();
      onSelect(tab);
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => select(t));
      t.addEventListener("keydown", (e) => {
        const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (d) { e.preventDefault(); select(tabs[(i + d + tabs.length) % tabs.length], true); }
      });
    });
  }

  /* Feature showcase: text panel + product stage.
     A dark pill slides under the selected tab (.seg-indicator). */
  const segTabs = $("[data-showcase] .seg-tabs");
  let moveIndicator = () => {};
  if (segTabs) {
    const ind = document.createElement("span");
    ind.className = "seg-indicator";
    ind.setAttribute("aria-hidden", "true");
    segTabs.prepend(ind);
    segTabs.classList.add("has-indicator");
    moveIndicator = () => {
      const on = $("[role=tab][aria-selected=true]", segTabs);
      if (!on) return;
      ind.style.width = `${on.offsetWidth}px`;
      ind.style.transform = `translateX(${on.offsetLeft}px)`;
    };
    moveIndicator();
    addEventListener("resize", moveIndicator);
    document.fonts?.ready.then(moveIndicator);
  }
  /* Folded gallery: one photo in front, the next two peek out behind.
     showPic() changes only the photos — never the tabs or the text. */
  const stagePics = $$("[data-stage-for]");
  const stackMid = $(".stack-card-mid"), stackBack = $(".stack-card-back");
  let picIndex = 0;
  const showPic = (i) => {
    if (!stagePics.length) return;
    picIndex = (i + stagePics.length) % stagePics.length;
    stagePics.forEach((img, n) => { img.hidden = n !== picIndex; });
    const bg = (n) => `url("${stagePics[(picIndex + n) % stagePics.length].getAttribute("src")}")`;
    [[stackMid, 1], [stackBack, 2]].forEach(([card, n]) => {
      if (!card) return;
      card.style.backgroundImage = bg(n);
      card.classList.remove("is-shuffling");
      void card.offsetWidth; // restart the slide-up animation
      card.classList.add("is-shuffling");
    });
  };
  const picFor = (key) => stagePics.findIndex((img) => img.dataset.stageFor === key);
  let restartGallery = () => {};
  showPic(0);

  tablist($$("[data-showcase] [role=tab]"), (tab) => {
    const key = tab.dataset.tab;
    $$("[data-panel]").forEach((p) => { p.hidden = p.dataset.panel !== key; });
    moveIndicator();
    showPic(picFor(key));
    restartGallery();
  });

  /* Image-only autoplay: the photo cards keep shuffling every 4 s while the
     gallery is on screen. Tabs and text stay where the visitor left them.
     Pauses on hover and in background tabs; off for reduced motion. */
  const stack = $(".photo-stack");
  if (stack && stagePics.length > 1 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const DELAY = 4000;
    let timer = null, inView = false, hovering = false;
    const stop = () => { clearInterval(timer); timer = null; };
    const start = () => { stop(); if (inView && !hovering && !document.hidden) timer = setInterval(() => showPic(picIndex + 1), DELAY); };
    restartGallery = start;
    stack.addEventListener("mouseenter", () => { hovering = true; stop(); });
    stack.addEventListener("mouseleave", () => { hovering = false; start(); });
    document.addEventListener("visibilitychange", start);
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; start(); }, { threshold: 0.35 }).observe(stack);
  }

  /* Read / listen mode */
  tablist($$("[data-mode] [role=tab]"), (tab) => {
    const key = tab.dataset.modeBtn;
    $$("[data-mode-panel]").forEach((p) => { p.hidden = p.dataset.modePanel !== key; });
    $$("[data-mode-img]").forEach((img) => { img.hidden = img.dataset.modeImg !== key; });
  });

  /* ── Example gallery filter ─────────────────────────────────────────── */
  const filters = $$("[data-filters] [data-filter]"), cards = $$("[data-gallery] .ex");
  filters.forEach((f) => f.addEventListener("click", () => {
    filters.forEach((x) => x.setAttribute("aria-pressed", String(x === f)));
    cards.forEach((c) => { c.hidden = f.dataset.filter !== "all" && c.dataset.cat !== f.dataset.filter; });
  }));
})();
