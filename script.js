(async () => {
  "use strict";
  async function loadIncludes() {
    const includes = [
      {
        selector: '[data-include="header"]',
        file: "header.html",
        expected: ".site-header"
      },
      {
        selector: '[data-include="footer"]',
        file: "footer.html",
        expected: ".site-footer"
      }
    ];

    const loaded = await Promise.all(includes.map(async include => {
      const target = document.querySelector(include.selector);
      if (!target) throw new Error("محل قرارگیری " + include.file + " در صفحه پیدا نشد.");

      const response = await fetch(new URL(include.file, document.baseURI));
      if (!response.ok) throw new Error("دریافت " + include.file + " ناموفق بود: " + response.status);

      const template = document.createElement("template");
      template.innerHTML = (await response.text()).trim();

      const element = template.content.firstElementChild;
      if (!element || !element.matches(include.expected)) {
        throw new Error("ساختار فایل " + include.file + " معتبر نیست.");
      }

      return { target, content: template.content };
    }));

    loaded.forEach(({ target, content }) => target.replaceWith(content));
  }

  try {
    await loadIncludes();
  } catch (error) {
    console.error("بارگذاری بخش‌های مشترک انجام نشد:", error);
    return;
  }
  // نشانی قدیمی index.html#about به صفحهٔ جدید منتقل می‌شود
  if (location.hash === "#about") return location.replace("about.html");
  const isAbout = document.body.dataset.page === "about";
  const isArticle = document.body.dataset.page === "article";
  const navLinks = [...document.querySelectorAll(".main-nav a")];
  const page = isAbout ? "about" : isArticle ? "articles" : "home";
  const currentLink = isAbout ? navLinks.find(link => link.getAttribute("href") === "about.html") : navLinks.find(link => link.hash === "#" + page);
  if (currentLink) currentLink.setAttribute("aria-current", "page");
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
    if (toTop) toTop.hidden = window.scrollY < 500;
    if (isAbout || isArticle) return;
    if (chosen) return setCurrent(chosen);
    const line = header.offsetHeight + 120;
    let current = "home";
    ["glance", "articles"].forEach(id => {
      const section = document.getElementById(id);
      if (section && section.getBoundingClientRect().top <= line) current = id;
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

  toTop?.addEventListener("click", () => {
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

  onScroll();

  (() => {
    "use strict";
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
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

  /* ---------- ۴. بازخورد موجی هنگام کلیک ---------- */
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
  $("#preview [data-next]")?.addEventListener("click", () => showArticle(index + 1));
  $("#preview [data-prev]")?.addEventListener("click", () => showArticle(index - 1));
  preview?.addEventListener("keydown", e => {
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
    [...(dots?.children ?? [])].forEach((b, i) => i === active ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
  }

  /* ---------- تم روشن و تاریک ---------- */
  const themeButton = $(".theme-toggle");
  const rootEl = document.documentElement;
  function setTheme(theme) {
    rootEl.dataset.theme = theme;
    themeButton.setAttribute("aria-pressed", String(theme === "dark"));
    themeButton.setAttribute("aria-label", theme === "dark" ? "فعال‌سازی تم روشن" : "فعال‌سازی تم تاریک");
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

})();
