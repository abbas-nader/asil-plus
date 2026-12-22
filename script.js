(() => {
  "use strict";
  const navLinks = [...document.querySelectorAll(".main-nav a")];
  const toTop = document.querySelector(".to-top");
  const toast = document.querySelector(".toast");
  const header = document.querySelector(".site-header");
  let chosen = null;   // بخشی که کاربر از منو انتخاب کرده
  let timer;

  function setCurrent(id) {
    navLinks.forEach(link => {
      if (link.hash === "#" + id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }

  // مشخص کردن بخش فعال در منو هنگام اسکرول
  function onScroll() {
    toTop.hidden = window.scrollY < 500;
    if (document.body.dataset.page === "about") return setCurrent("about");
    if (chosen) return setCurrent(chosen);
    const line = header.offsetHeight + 120;
    let current = "home";
    ["glance", "articles"].forEach(id => {
      if (document.getElementById(id).getBoundingClientRect().top <= line) current = id;
    });
    const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    if (atEnd && window.scrollY > 0) current = "articles";
    setCurrent(current);
  }

  document.querySelectorAll('a[href^="#"]:not([data-soon]):not(.skip)').forEach(link => {
    link.addEventListener("click", () => {
      chosen = link.hash.slice(1);
      setCurrent(chosen);
    });
  });
  // با اسکرول دستی، دوباره موقعیت صفحه ملاک است
  ["wheel", "touchstart", "keydown"].forEach(type =>
    window.addEventListener(type, () => { chosen = null; }, { passive: true })
  );
  window.addEventListener("scroll", onScroll, { passive: true });

  toTop.addEventListener("click", () => {
    chosen = null;
    window.scrollTo({ top: 0 });
    document.getElementById("main").focus({ preventScroll: true });
  });

  // لینک‌هایی که هنوز صفحه ندارند
  document.querySelectorAll("[data-soon]").forEach(link => {
    link.addEventListener("click", event => {
      event.preventDefault();
      toast.textContent = "این بخش به‌زودی اضافه می‌شود.";
      toast.classList.add("show");
      clearTimeout(timer);
      timer = setTimeout(() => toast.classList.remove("show"), 2500);
    });
  });

  // ---------- جابه‌جایی بین صفحهٔ خانه و درباره ما ----------
  const views = { home: document.getElementById("view-home"), about: document.getElementById("view-about") };
  const homeTitle = document.title;

  function showPage() {
    const page = location.hash === "#about" ? "about" : "home";
    document.body.dataset.page = page;
    Object.keys(views).forEach(name => {
      views[name].hidden = name !== page;
      document.getElementById("footer-" + name).hidden = name !== page;
    });
    document.title = page === "about" ? "درباره ما | اصیل پلاس" : homeTitle;
  }

  function route(event) {
    const before = document.body.dataset.page;
    showPage();
    if (document.body.dataset.page === "about") {
      chosen = null;
      window.scrollTo({ top: 0, behavior: "instant" });
      if (event) document.getElementById("about-h1").focus({ preventScroll: true });
    } else if (before === "about") {
      // صفحهٔ خانه تازه نمایان شده؛ به بخش درخواستی برو
      const target = document.getElementById(location.hash.slice(1));
      if (target && target.id !== "home") target.scrollIntoView({ behavior: "instant" });
      else window.scrollTo({ top: 0, behavior: "instant" });
    }
    onScroll();
  }

  window.addEventListener("hashchange", event => {
    const changes = (location.hash === "#about") !== (document.body.dataset.page === "about");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (changes && !calm && document.startViewTransition) document.startViewTransition(() => route(event));
    else route(event);
  });
  route();
})();

(() => {
  "use strict";
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const mouse = matchMedia("(hover: hover) and (pointer: fine)");
  const behavior = () => calm.matches ? "auto" : "smooth";

  /* ---------- ۱. پیشرفت اسکرول و هدر جمع‌شونده ---------- */
  const header = $(".site-header"), bar = $(".progress"), toTop = $(".to-top");
  let ticking = false;
  function paint() {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(scrollY / max, 1) : 0;
    bar.style.setProperty("--p", p);
    toTop.style.setProperty("--p", p);
    header.classList.toggle("scrolled", scrollY > 24);
    updateDots();
    ticking = false;
  }
  const requestPaint = () => { if (!ticking) { ticking = true; requestAnimationFrame(paint); } };
  addEventListener("scroll", requestPaint, { passive: true });

  /* ---------- ۲. نشانگر متحرک منو ---------- */
  const nav = $(".main-nav"), links = $$("a[href], button", nav);
  const ink = document.createElement("span");
  ink.className = "nav-ink";
  ink.setAttribute("aria-hidden", "true");
  nav.append(ink);
  function moveInk(link = $("a[aria-current]", nav)) {
    if (!link) return;
    const a = link.getBoundingClientRect(), n = nav.getBoundingClientRect();
    ink.style.width = a.width + "px";
    ink.style.height = a.height + "px";
    ink.style.translate = `${a.left - n.left}px ${a.top - n.top}px`;
  }
  links.forEach(link => {
    link.addEventListener("pointerenter", () => moveInk(link));
    link.addEventListener("focus", () => moveInk(link));
  });
  nav.addEventListener("pointerleave", () => moveInk());
  nav.addEventListener("focusout", () => moveInk());
  new MutationObserver(() => moveInk()).observe(nav, { subtree: true, attributeFilter: ["aria-current"] });
  new MutationObserver(() => { moveInk(); requestPaint(); }).observe(document.body, { attributeFilter: ["data-page"] });
  addEventListener("resize", () => { moveInk(); requestPaint(); });
  document.fonts.ready.then(() => moveInk());

  /* ---------- ۳. ظاهر شدن تدریجی هنگام اسکرول ---------- */
  const targets = $$(".section h2, .glance article, .duo article, .card, .intro > *, .footer-inner > *");
  if ("IntersectionObserver" in window) {
    const seen = new IntersectionObserver(entries => {
      entries.filter(e => e.isIntersecting).forEach((entry, i) => {
        const el = entry.target;
        el.style.setProperty("--d", i * 120 + "ms");
        el.classList.add("in");
        if (el.matches("h2")) el.classList.add("lined");
        setTimeout(() => el.style.removeProperty("--d"), 1200);
        seen.unobserve(el);
      });
    }, { threshold: .12 });
    targets.forEach(el => { el.classList.add("reveal"); seen.observe(el); });
  }

  /* ---------- ۴. کج شدن سه‌بعدی و نور دنبال‌کننده ---------- */
  function tilt(el, strength) {
    el.addEventListener("pointermove", e => {
      if (!mouse.matches || calm.matches) return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.setProperty("--mx", x * 100 + "%");
      el.style.setProperty("--my", y * 100 + "%");
      el.style.setProperty("--ry", (x - .5) * strength + "deg");
      el.style.setProperty("--rx", (.5 - y) * strength + "deg");
    });
    el.addEventListener("pointerleave", () => {
      el.style.removeProperty("--rx");
      el.style.removeProperty("--ry");
    });
  }
  $$(".card, .glance article, .duo article").forEach(el => tilt(el, 7));
  tilt($(".hero-image"), 10);

  /* ---------- ۵. دکمهٔ مغناطیسی و موج کلیک ---------- */
  const cta = $(".btn");
  cta.addEventListener("pointermove", e => {
    if (!mouse.matches || calm.matches) return;
    const r = cta.getBoundingClientRect();
    cta.style.setProperty("--tx", (e.clientX - r.left - r.width / 2) * .15 + "px");
    cta.style.setProperty("--ty", (e.clientY - r.top - r.height / 2) * .25 + "px");
  });
  cta.addEventListener("pointerleave", () => { cta.style.removeProperty("--tx"); cta.style.removeProperty("--ty"); });
  document.addEventListener("pointerdown", e => {
    const el = e.target.closest(".btn, button.text-link, .social a");
    if (!el || calm.matches) return;
    const r = el.getBoundingClientRect(), size = Math.max(r.width, r.height) * 2.2;
    const wave = document.createElement("span");
    wave.className = "ripple";
    wave.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
    el.append(wave);
    wave.addEventListener("animationend", () => wave.remove());
  });

  /* ---------- ۶. پیش‌نمایش مقاله ---------- */
  const preview = $("#preview"), buttons = $$("[data-preview]");
  const articles = buttons.map(button => {
    const card = button.closest(".card");
    return { title: $("h3", card).textContent, text: $("p", card).textContent, img: $("img", card) };
  });
  let index = 0;
  function showArticle(i) {
    index = (i + articles.length) % articles.length;
    const a = articles[index];
    $("img", preview).src = a.img.src;
    $("img", preview).alt = a.img.alt;
    $("h2", preview).textContent = a.title;
    $(".lead", preview).textContent = a.text;
    if (!preview.open) preview.showModal();
  }
  buttons.forEach((button, i) => button.addEventListener("click", () => showArticle(i)));
  $("[data-next]", preview).addEventListener("click", () => showArticle(index + 1));
  $("[data-prev]", preview).addEventListener("click", () => showArticle(index - 1));
  preview.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") showArticle(index + 1);
    if (e.key === "ArrowRight") showArticle(index - 1);
  });

  // بستن پنجره‌ها با دکمه یا کلیک روی پس‌زمینه
  $$("dialog").forEach(d => d.addEventListener("click", e => {
    if (e.target === d || e.target.closest(".close")) d.close();
  }));

  /* ---------- ۸. نقطه‌های راهنمای صفحهٔ درباره ما ---------- */
  const sections = $$("#view-about .section");
  const dots = $(".dots");
  sections.forEach(section => {
    const name = $("h1, h2", section).textContent;
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", name);
    const tip = document.createElement("span");
    tip.setAttribute("aria-hidden", "true");
    tip.textContent = name;
    button.append(tip);
    button.addEventListener("click", () => section.scrollIntoView({ behavior: behavior() }));
    dots.append(button);
  });
  function updateDots() {
    let active = 0;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .45) active = i; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) active = sections.length - 1;
    [...dots.children].forEach((b, i) => i === active ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
  }

  /* ---------- تم روشن و تاریک ---------- */
  const themeButton = $(".theme-toggle");
  const rootEl = document.documentElement;
  function setTheme(theme) {
    rootEl.dataset.theme = theme;
    themeButton.setAttribute("aria-pressed", String(theme === "dark"));
  }
  themeButton.addEventListener("click", () => {
    const theme = rootEl.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("asil-theme", theme); } catch (e) { /* ذخیره در دسترس نیست */ }
    if (document.startViewTransition && !calm.matches) document.startViewTransition(() => setTheme(theme));
    else setTheme(theme);
  });
  setTheme(rootEl.dataset.theme);

  paint();
})();
