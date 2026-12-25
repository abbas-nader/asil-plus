(() => {
  "use strict";

  if (location.hash === "#about") {
    location.replace("about.html");
    return;
  }

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const root = document.documentElement;
  const body = document.body;
  const isAbout = body.dataset.page === "about";
  const isArticle = body.dataset.page === "article";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const header = $(".site-header");
  const nav = $(".main-nav");
  const navLinks = $$("a", nav || document);
  const pageName = isAbout ? "about" : isArticle ? "articles" : "home";
  const currentLink = isAbout
    ? navLinks.find(link => link.getAttribute("href") === "about.html")
    : navLinks.find(link => link.hash === "#" + pageName);
  currentLink?.setAttribute("aria-current", "page");
  const progress = $(".progress");
  const toTop = $(".to-top");
  const toast = $(".toast");
  const main = $("#main");
  const calmScroll = () => reduceMotion.matches ? "auto" : "smooth";
  let selectedSection = null;
  let toastTimer = 0;
  let paintQueued = false;

  function setCurrentSection(id) {
    navLinks.forEach(link => {
      if (link.hash === "#" + id) link.setAttribute("aria-current", "location");
      else if (link.getAttribute("aria-current") === "location") link.removeAttribute("aria-current");
    });
  }

  function updateScrollState() {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const percentage = scrollable > 0 ? Math.min(window.scrollY / scrollable, 1) : 0;

    progress?.style.setProperty("--p", percentage);
    toTop?.style.setProperty("--p", percentage);
    toTop?.toggleAttribute("hidden", window.scrollY < 500);
    header?.classList.toggle("scrolled", window.scrollY > 24);

    if (isAbout || isArticle || selectedSection) {
      if (selectedSection && !isAbout && !isArticle) setCurrentSection(selectedSection);
      updateDots();
      return;
    }

    const threshold = (header?.offsetHeight || 0) + 120;
    let active = "home";

    ["glance", "articles"].forEach(id => {
      const section = document.getElementById(id);
      if (section && section.getBoundingClientRect().top <= threshold) active = id;
    });

    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2 && window.scrollY > 0) {
      active = "articles";
    }

    setCurrentSection(active);
    updateDots();
  }

  function requestPaint() {
    if (paintQueued) return;
    paintQueued = true;
    window.requestAnimationFrame(() => {
      updateScrollState();
      paintQueued = false;
    });
  }

  document.querySelectorAll('a[href^="#"]:not([data-soon]):not(.skip)').forEach(link => {
    link.addEventListener("click", () => {
      selectedSection = link.hash.slice(1);
      setCurrentSection(selectedSection);
    });
  });

  ["wheel", "touchstart", "keydown"].forEach(type => {
    window.addEventListener(type, () => {
      selectedSection = null;
    }, { passive: true });
  });

  window.addEventListener("scroll", requestPaint, { passive: true });
  window.addEventListener("resize", requestPaint);
  window.addEventListener("load", requestPaint);

  toTop?.addEventListener("click", () => {
    selectedSection = null;
    window.scrollTo({ top: 0, behavior: calmScroll() });
    main?.focus({ preventScroll: true });
  });

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2500);
  }

  $$("[data-soon]").forEach(link => {
    link.addEventListener("click", event => {
      event.preventDefault();
      showToast("این بخش به‌زودی اضافه می‌شود.");
    });
  });

  if (nav) {
    const ink = document.createElement("span");
    ink.className = "nav-ink";
    ink.setAttribute("aria-hidden", "true");
    nav.append(ink);

    function moveInk(link = $('a[aria-current="page"], a[aria-current="location"]', nav)) {
      if (!link || !ink.isConnected) return;
      const linkRect = link.getBoundingClientRect();
      const navRect = nav.getBoundingClientRect();
      ink.style.width = linkRect.width + "px";
      ink.style.height = linkRect.height + "px";
      ink.style.translate = (linkRect.left - navRect.left) + "px " + (linkRect.top - navRect.top) + "px";
    }

    nav.querySelectorAll("a").forEach(link => {
      link.addEventListener("pointerenter", () => moveInk(link));
      link.addEventListener("focus", () => moveInk(link));
    });

    nav.addEventListener("pointerleave", () => moveInk());
    nav.addEventListener("focusout", () => window.requestAnimationFrame(() => moveInk()));

    if ("MutationObserver" in window) {
      const navObserver = new MutationObserver(() => moveInk());
      navObserver.observe(nav, { subtree: true, attributes: true, attributeFilter: ["aria-current"] });
    }

    window.addEventListener("resize", () => moveInk());
    if (document.fonts?.ready) document.fonts.ready.then(() => moveInk());
    else moveInk();
  }

  if (!reduceMotion.matches && "IntersectionObserver" in window) {
    const targets = $$(".section h2, .glance article, .duo article, .card, .intro > *, .footer-inner > *");
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const element = entry.target;
        element.classList.add("in");
        if (element.matches("h2")) element.classList.add("lined");
        revealObserver.unobserve(element);
      });
    }, { threshold: 0.12 });

    targets.forEach(element => {
      element.classList.add("reveal");
      revealObserver.observe(element);
    });
  }

  if (!reduceMotion.matches) {
    document.addEventListener("pointerdown", event => {
      const target = event.target instanceof Element ? event.target : event.target.parentElement;
      const button = target?.closest(".btn, button.text-link, .social a, .social button");
      if (!button) return;

      const rect = button.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2.2;
      const ripple = document.createElement("span");
      ripple.className = "ripple";
      ripple.style.cssText = "width:" + size + "px;height:" + size + "px;left:" +
        (event.clientX - rect.left - size / 2) + "px;top:" +
        (event.clientY - rect.top - size / 2) + "px";
      button.append(ripple);
      ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
    });
  }

  const aboutSections = $$("#view-about .section");
  const dots = $(".dots");

  function updateDots() {
    if (!dots || !aboutSections.length) return;

    let activeIndex = 0;
    aboutSections.forEach((section, index) => {
      if (section.getBoundingClientRect().top < window.innerHeight * 0.45) activeIndex = index;
    });

    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      activeIndex = aboutSections.length - 1;
    }

    [...dots.children].forEach((button, index) => {
      if (index === activeIndex) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });
  }

  if (dots && isAbout) {
    aboutSections.forEach(section => {
      const heading = $("h1, h2", section);
      if (!heading) return;

      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", heading.textContent.trim());

      const tooltip = document.createElement("span");
      tooltip.setAttribute("aria-hidden", "true");
      tooltip.textContent = heading.textContent.trim();
      button.append(tooltip);
      button.addEventListener("click", () => section.scrollIntoView({ behavior: calmScroll() }));
      dots.append(button);
    });
  }

  const themeButton = $(".theme-toggle");

  function setTheme(theme) {
    const normalizedTheme = theme === "dark" ? "dark" : "light";
    root.dataset.theme = normalizedTheme;

    if (themeButton) {
      const dark = normalizedTheme === "dark";
      themeButton.setAttribute("aria-pressed", String(dark));
      themeButton.setAttribute("aria-label", dark ? "فعال‌سازی تم روشن" : "فعال‌سازی تم تاریک");
    }
  }

  themeButton?.addEventListener("click", () => {
    const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
    if (document.startViewTransition && !reduceMotion.matches) {
      try {
        document.startViewTransition(() => setTheme(nextTheme));
      } catch (error) {
        setTheme(nextTheme);
      }
    } else {
      setTheme(nextTheme);
    }

    try {
      localStorage.setItem("asil-theme", nextTheme);
    } catch (error) {
      showToast("ذخیره تنظیمات پوسته در این مرورگر در دسترس نیست.");
    }
  });

  window.addEventListener("storage", event => {
    if (event.key === "asil-theme" && (event.newValue === "light" || event.newValue === "dark")) {
      setTheme(event.newValue);
    }
  });

  setTheme(root.dataset.theme || "light");
  updateScrollState();
})();
