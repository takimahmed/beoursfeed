/* v4: behaviour for the v3 middle sections only (explore cards, fan,
   methodology tabs with sliding pill and shuffling photos).
   Header, menu, hero, pricing and footer are handled by script.js (v2). */
(() => {
  "use strict";
  const root = document.querySelector(".v3");
  if (!root) return;
  const $ = (s, r = root) => r.querySelector(s);
  const $$ = (s, r = root) => [...r.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const tablist = (tabs, onSelect) => {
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
  };

  /* Cards that widen on hover/focus; one is always open. */
  const accordion = (list, item) => {
    if (!list) return;
    const cards = $$(item, list);
    const open = (card) => cards.forEach((c) => c.classList.toggle("is-open", c === card));
    cards.forEach((c) => ["mouseenter", "focusin", "click"].forEach((ev) => c.addEventListener(ev, () => open(c))));
    return { cards, open };
  };
  accordion($("[data-explore]"), ".ex-card");
  const fan = accordion($("[data-fan]"), ".fan-card");

  /* Off-radar cards open one by one on their own while the section is on
     screen. Pauses while the visitor hovers or focuses a card, picks up from
     whichever card they left open, and stays still for reduced motion. */
  if (fan && !reduced) {
    const list = $("[data-fan]");
    const STEP = 3500;
    let timer = 0, inView = false, hovering = false;
    const current = () => Math.max(0, fan.cards.findIndex((c) => c.classList.contains("is-open")));
    const show = (card) => {
      fan.open(card);
      // On narrow screens the row scrolls sideways: bring the open card into view.
      if (list.scrollWidth > list.clientWidth + 1) {
        list.scrollTo({ left: card.offsetLeft - list.offsetLeft - 20, behavior: "smooth" });
      }
    };
    const stop = () => { clearInterval(timer); timer = 0; };
    const play = () => {
      stop();
      if (!inView || hovering || document.hidden) return;
      timer = setInterval(() => show(fan.cards[(current() + 1) % fan.cards.length]), STEP);
    };
    list.addEventListener("mouseenter", () => { hovering = true; stop(); });
    list.addEventListener("mouseleave", () => { hovering = false; play(); });
    list.addEventListener("focusin", () => { hovering = true; stop(); });
    list.addEventListener("focusout", () => { hovering = false; play(); });
    list.addEventListener("touchstart", () => { stop(); setTimeout(play, STEP * 2); }, { passive: true });
    document.addEventListener("visibilitychange", play);
    new IntersectionObserver(([e]) => {
      const wasInView = inView;
      inView = e.isIntersecting;
      if (inView && !wasInView) show(fan.cards[0]);   // start from "Portfolio holdings"
      play();
    }, { threshold: 0.4 }).observe(list);
  }

  /* Methodology tabs: sliding pill + photo stack that keeps shuffling. */
  const seg = $("[data-biz-tabs]");
  if (!seg) return;
  const ind = $(".seg-ind", seg);
  const tabs = $$("[role=tab]", seg);
  const pics = $$("[data-biz-pic]");
  const mid = $(".stack-mid"), back = $(".stack-back");
  let picIndex = 0, restart = () => {};
  const moveInd = () => {
    const on = tabs.find((t) => t.getAttribute("aria-selected") === "true");
    if (!on || !ind) return;
    ind.style.width = `${on.offsetWidth}px`;
    ind.style.transform = `translateX(${on.offsetLeft}px)`;
  };
  const showPic = (i) => {
    picIndex = (i + pics.length) % pics.length;
    pics.forEach((p, n) => { p.hidden = n !== picIndex; });
    [[mid, 1], [back, 2]].forEach(([card, n]) => {
      if (!card) return;
      card.style.backgroundImage = `url("${pics[(picIndex + n) % pics.length].getAttribute("src")}")`;
      card.classList.remove("is-shuffling"); void card.offsetWidth; card.classList.add("is-shuffling");
    });
  };
  tablist(tabs, (tab) => {
    const key = tab.dataset.biz;
    $$("[data-biz-panel]").forEach((p) => { p.hidden = p.dataset.bizPanel !== key; });
    moveInd();
    showPic(pics.findIndex((p) => p.dataset.bizPic === key));
    restart();
  });
  showPic(0); moveInd();
  addEventListener("resize", moveInd);
  document.fonts?.ready.then(moveInd);

  const stack = $(".stack");
  if (stack && pics.length > 1 && !reduced) {
    let timer = null, inView = false, hover = false;
    const stop = () => { clearInterval(timer); timer = null; };
    const start = () => { stop(); if (inView && !hover && !document.hidden) timer = setInterval(() => showPic(picIndex + 1), 4000); };
    restart = start;
    stack.addEventListener("mouseenter", () => { hover = true; stop(); });
    stack.addEventListener("mouseleave", () => { hover = false; start(); });
    document.addEventListener("visibilitychange", start);
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; start(); }, { threshold: 0.35 }).observe(stack);
  }
})();

/* Guides carousel arrows: scroll one card at a time; disable at the ends. */
(() => {
  const list = document.querySelector(".v3 [data-power]");
  const prev = document.querySelector(".v3 [data-power-prev]"), next = document.querySelector(".v3 [data-power-next]");
  if (!list || !prev || !next) return;
  const step = () => { const li = list.querySelector("li"); return li ? li.getBoundingClientRect().width + 16 : 300; };
  const update = () => {
    prev.disabled = list.scrollLeft <= 2;
    next.disabled = list.scrollLeft + list.clientWidth >= list.scrollWidth - 2;
  };
  prev.addEventListener("click", () => list.scrollBy({ left: -step(), behavior: "smooth" }));
  next.addEventListener("click", () => list.scrollBy({ left: step(), behavior: "smooth" }));
  list.addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
})();
