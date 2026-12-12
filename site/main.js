/* Ideastone site motion. GSAP 3 + ScrollTrigger, loaded locally from /vendor.
   Rules: native scrolling, nothing loops, nothing moves sideways, one entrance style
   (short fade and rise, once). The only longer animations are the four explainers,
   which play slowly, once, and can be replayed.
   Content is fully visible without JS; every hidden start state is set here, never in CSS. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const EASE = "power3.out";

  /* Build printed layers. Diamond layers are clipped to the logo mark; others are plain slabs. */
  function buildLayers(host, diamond) {
    if (!host) return [];   /* not every page has this visual */
    const n = +host.dataset.layers;
    const half = (y) => 0.5 - Math.abs(y - 0.5);
    for (let i = 0; i < n; i++) {
      const el = document.createElement("div");
      el.className = "print__layer";
      el.style.top = (i / n) * 100 + "%";
      el.style.height = `calc(${100 / n}% - 1px)`;
      if (diamond) {
        const lt = (0.5 - half(i / n)) * 100;
        const lb = (0.5 - half((i + 1) / n)) * 100;
        el.style.clipPath = `polygon(${lt}% 0, ${100 - lt}% 0, ${100 - lb}% 100%, ${lb}% 100%)`;
      }
      host.appendChild(el);
    }
    return $$(".print__layer", host);
  }
  const heroLayers = buildLayers($(".print"), true);
  const encLayers = buildLayers($(".enclosure"), false);

  /* Mobile menu */
  const menuBtn = $(".nav__menu");
  const sheet = $("#sheet");
  const setMenu = (open) => {
    menuBtn.setAttribute("aria-expanded", open);
    menuBtn.textContent = open ? "Close" : "Menu";
    sheet.hidden = !open;
    document.documentElement.style.overflow = open ? "hidden" : "";
  };
  menuBtn.addEventListener("click", () => setMenu(sheet.hidden));
  sheet.addEventListener("click", (e) => e.target.closest("a") && setMenu(false));
  document.addEventListener("keydown", (e) => e.key === "Escape" && !sheet.hidden && setMenu(false));

  /* Header stays put; it only gains a background once you leave the top */
  const nav = $(".nav");
  const onScroll = () => nav.classList.toggle("is-scrolled", scrollY > 40);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Tabs: every panel is in the page; show one at a time. Arrow keys move between tabs. */
  $$("[data-tabs]").forEach((box) => {
    const tabs = $$("[role=tab]", box);
    const pick = (i, focus) => {
      tabs.forEach((tab, k) => {
        tab.setAttribute("aria-selected", k === i);
        tab.tabIndex = k === i ? 0 : -1;
        $("#" + tab.getAttribute("aria-controls")).hidden = k !== i;
      });
      if (focus) tabs[i].focus();
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener("click", (e) => { e.preventDefault(); pick(i); });
      tab.addEventListener("keydown", (e) => {
        const next = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (next === undefined) return;
        e.preventDefault();
        pick((next + tabs.length) % tabs.length, true);
      });
    });
    pick(0);
  });

  /* Enquiry form: inline validation, then hand off to the visitor's mail app.
     ponytail: mailto hand-off, no backend here; point submit at the live enquiry endpoint when deploying. */
  const form = $("#enquiry");
  if (form) {
    const status = $(".enquiry__status", form);
    const reqCount = $("#req-count");
    const fmt = (n) => n.toLocaleString("en-IN");
    form.requirement.addEventListener("input", () => (reqCount.textContent = `${fmt(form.requirement.value.length)} / 4,000`));
    const topic = new URLSearchParams(location.search).get("topic");   /* e.g. contact.html?topic=3D%20printing */
    if (topic && [...form.topic.options].some((o) => o.value === topic)) form.topic.value = topic;
    /* What to include, for the chosen topic (hints are added at build time from lib/services.mjs) */
    const hints = JSON.parse(form.dataset.hints || "{}"), hint = $("#req-hint");
    const showHint = () => { hint.textContent = hints[form.topic.value] || ""; hint.hidden = !hint.textContent; };
    if (hint) { form.topic.addEventListener("change", showHint); showHint(); }
    const rules = {
      name: (v) => (v ? "" : "Enter your full name"),
      email: (v) => (!v ? "Enter your email address" : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? "" : "Enter an email like you@company.com"),
      phone: (v) => (!v ? "Enter your phone number" : /^[0-9 +()-]{6,24}$/.test(v) ? "" : "Use digits, spaces, + ( ) or -"),
      requirement: (v) => (v ? "" : "Describe your requirement"),
    };
    const errId = { name: "name-err", email: "email-err", phone: "phone-err", requirement: "req-err" };
    const check = (name) => {
      const el = form[name];
      const msg = rules[name](el.value.trim());
      el.setAttribute("aria-invalid", !!msg);
      $("#" + errId[name]).textContent = msg;
      return !msg;
    };
    Object.keys(rules).forEach((n) => form[n].addEventListener("blur", () => form[n].value && check(n)));
    /* Progress: one diamond lights for each required field that is filled in correctly */
    const meter = $(".enquiry__meter", form);
    const fill = () => {
      const ok = Object.keys(rules).map((n) => !rules[n](form[n].value.trim()));
      $$("span", meter).forEach((sp, i) => sp.classList.toggle("is-on", ok[i]));
      $("em", meter).textContent = `${ok.filter(Boolean).length} of 4 filled`;
    };
    if (meter) { form.addEventListener("input", fill); fill(); }
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const bad = Object.keys(rules).filter((n) => !check(n));
      if (bad.length) { form[bad[0]].focus(); status.textContent = ""; return; }
      const f = Object.fromEntries(new FormData(form));
      const body = [
        `Name: ${f.name}`, `Email: ${f.email}`, `Phone: ${f.countryCode} ${f.phone}`.trim(),
        `Topic: ${f.topic}`, "", f.requirement,
      ].join("\n");
      const mailApp = () => {
        location.href = `mailto:info@ideastone.in?subject=${encodeURIComponent("Enquiry: " + f.topic)}&body=${encodeURIComponent(body)}`;
        status.textContent = "Your mail app should open with the enquiry filled in. If it does not, email info@ideastone.in.";
      };
      const endpoint = form.dataset.endpoint; /* set at build time (VITE_FORM_ENDPOINT) */
      if (!endpoint) return mailApp();
      if (f.companyWebsite) return; /* honeypot: people never see this field */
      const btn = $("[type=submit]", form);
      const ref = "IDE-" + new Date().toISOString().slice(0, 10).replace(/-/g, "") + "-" + Math.random().toString(36).slice(2, 8).toUpperCase();
      btn.disabled = true;
      status.textContent = "Sending your enquiry...";
      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          _subject: "Website enquiry " + ref + " - " + f.topic, _template: "table", _captcha: "false", _replyto: f.email,
          Reference: ref, Service: f.topic, Name: f.name, Email: f.email,
          Phone: (f.countryCode + " " + f.phone).trim(), Requirement: f.requirement, "Source page": location.href,
        }),
        signal: AbortSignal.timeout(15000),
      })
        .then((r) => r.json().then((d) => { if (!r.ok || String(d.success) !== "true") throw 0; }))
        .then(() => { form.reset(); if (meter) fill(); status.textContent = `Thank you. Your enquiry was sent. Reference ${ref}.`; })
        .catch(() => { status.textContent = "Your enquiry could not be sent. Please retry or email info@ideastone.in."; })
        .finally(() => { btn.disabled = false; });
    });
  }

  /* Final states: used without GSAP and for reduced motion */
  const finalStates = () => {
    $$(".order__steps li, .route li").forEach((li) => li.classList.add("is-done", "is-on"));
    $$(".chain span, .steps__list li").forEach((s) => s.classList.add("is-on"));
  };

  if (!window.gsap || !window.ScrollTrigger) { finalStates(); return; }
  gsap.registerPlugin(ScrollTrigger);

  const mm = gsap.matchMedia();
  mm.add({ motion: "(prefers-reduced-motion: no-preference)", reduce: "(prefers-reduced-motion: reduce)", desktop: "(min-width: 900px)" }, (ctx) => {
    /* With WebGL the 3D object (scene.js) plays the examples; the step lists follow the scroll */
    const stage3d = document.documentElement.classList.contains("has-3d");
    if (!ctx.conditions.motion) { finalStates(); return; }
    document.documentElement.classList.add("js-motion");

    /* Page progress */
    gsap.to(".progress span", {
      scaleX: 1, ease: "none",
      scrollTrigger: { trigger: document.body, start: "top top", end: "bottom bottom", scrub: 0.3 },
    });

    /* Hero, once on load: the headline settles, the mark prints bottom-up */
    const n = heroLayers.length;
    const per = 0.04;
    if ($(".hero")) gsap.timeline({ defaults: { ease: EASE } })
      .from(".hero__title .line > span", { yPercent: 105, duration: 1.2, stagger: 0.1 }, 0.1)
      .from(".hero__foot > *", { opacity: 0, y: 12, duration: 0.8, stagger: 0.08 }, 0.5)
      .fromTo([...heroLayers].reverse(),
        { scaleX: 0, transformOrigin: (i) => (i % 2 ? "0% 50%" : "100% 50%") },
        { scaleX: 1, duration: 0.5, ease: "power2.out", stagger: per }, 0.3)
      .fromTo(".print__nozzle", { opacity: 1, y: 0 },
        { y: () => -$(".print").offsetHeight, duration: n * per + 0.3, ease: "none" }, 0.3)
      .to(".print__nozzle", { opacity: 0, duration: 0.4 }, ">")
      .from(".hero__caption, .hero__scroll", { opacity: 0, duration: 0.8 }, ">-0.2");

    /* One entrance for everything else: a short fade and rise, once */
    const reveal = $$(".assure li, .statement .meta, .statement__body, .work__head > *, .panel__text > *, .panel__visual, .products .meta, .products .h2, .products__lede, .product, .industries .meta, .industries .h2, .industries__lede, .ind-list li, .flow, .approach__intro > *, .tagline__text, .tagline__body > *, .faq__intro > *, .faq details, .contact .meta, .contact__title, .contact__lede, .contact__item, .contact__note, .enquiry").filter((el) => !el.matches("[role=tabpanel]")); /* tab panels switch on click, never hidden by scroll */
    gsap.set(reveal, { opacity: 0, y: 16 });
    ScrollTrigger.batch(reveal, {
      start: "top 90%",
      once: true,
      onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.8, ease: EASE, stagger: 0.06, overwrite: true }),
    });

    /* Statement: words come up to full strength as you read (opacity only) */
    const st = $(".statement__text");
    if (st) {
      st.dataset.text = st.textContent.trim();
      st.innerHTML = st.dataset.text.split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(" ");
      gsap.fromTo(".statement__text .w", { opacity: 0.18 }, {
        opacity: 1, ease: "none", stagger: 0.1,
        scrollTrigger: { trigger: st, start: "top 80%", end: "bottom 50%", scrub: true },
      });
    }

    /* Explainers: each example plays its three steps slowly, once, in step with the list under it */
    const STEP = 1.8;
    const builds = {
      "work-software": (tl, p) => {
        const lis = $$(".order__steps li", p);
        tl.call(() => lis.forEach((li) => li.classList.remove("is-done")), null, 0);
        lis.forEach((li, i) => tl.call(() => li.classList.add("is-done"), null, i * STEP + 0.5));
        tl.fromTo($(".order__status", p), { opacity: 0 }, { opacity: 1, duration: 0.6 }, 2 * STEP + 1);
      },
      "work-ai": (tl, p) => {
        const route = $(".route", p);
        if (!$(".route__pulse", route)) route.insertAdjacentHTML("afterbegin", '<span class="route__pulse" aria-hidden="true"></span>');
        const lis = $$("li", route);
        tl.call(() => lis.forEach((li) => li.classList.remove("is-on")), null, 0);
        lis.forEach((li, i) => tl.call(() => li.classList.add("is-on"), null, i * STEP + 0.4));
        tl.fromTo($(".route__pulse", route), { scaleY: 0 }, { scaleY: 1, duration: 2 * STEP, ease: "none" }, 0.4);
      },
      "work-devices": (tl, p) => {
        tl.fromTo($(".receipt", p), { yPercent: -100, clipPath: "inset(100% 0 0 0)" },
          { yPercent: 0, clipPath: "inset(0% 0 0 0)", duration: STEP * 1.2, ease: "power1.inOut" }, STEP);
      },
      "work-fabrication": (tl) => {
        tl.fromTo([...encLayers].reverse(),
          { scaleX: 0, transformOrigin: (i) => (i % 2 ? "0% 50%" : "100% 50%") },
          { scaleX: 1, duration: 0.4, ease: "power2.out", stagger: (3 * STEP - 0.4) / encLayers.length }, 0.2);
      },
    };
    const replayOff = [];
    $$(".panel").forEach((p) => {
      const steps = $$(".explain li", p);
      const mark = (k) => steps.forEach((s, j) => {
        s.classList.toggle("is-on", j === k);
        s.classList.toggle("is-done", j < k);
      });
      if (stage3d) {
        ScrollTrigger.create({
          trigger: p, start: "top 55%", end: "bottom 55%",
          onUpdate: (self) => mark(Math.min(steps.length - 1, Math.floor((self.progress / 0.8) * steps.length))),
          onLeave: () => mark(steps.length),
          onLeaveBack: () => mark(-1),
        });
        return;
      }
      const tl = gsap.timeline({ paused: true });
      steps.forEach((_, i) => tl.call(mark, [i], i * STEP));
      tl.call(mark, [steps.length], steps.length * STEP);
      builds[p.id](tl, p);
      ScrollTrigger.create({ trigger: $(".panel__visual", p), start: "top 70%", once: true, onEnter: () => tl.play() });
      const btn = $(".replay", p);
      const again = () => tl.restart();
      btn.hidden = false;
      btn.addEventListener("click", again);
      replayOff.push(() => { btn.removeEventListener("click", again); btn.hidden = true; });
    });

    /* Figures count up once when they come into view */
    $$("[data-count]").forEach((el) => {
      const o = { v: 0 };
      gsap.to(o, {
        v: +el.dataset.count, duration: 1.6, ease: "power2.out",
        scrollTrigger: { trigger: el, start: "top 92%", once: true },
        onUpdate: () => (el.textContent = Math.round(o.v)),
      });
    });

    /* Products: the chain lights up link by link */
    $$(".chain").forEach((chain) => {
      const spans = $$("span", chain);
      ScrollTrigger.create({
        trigger: chain, start: "top 75%", end: "bottom 45%",
        onUpdate: (self) => spans.forEach((s, i) => s.classList.toggle("is-on", self.progress * spans.length > i + 0.2)),
      });
    });

    /* Approach: the diamond walks the rail as each step comes into view. No pinning. */
    const rail = $(".steps__rail");
    if (rail) gsap.timeline({ scrollTrigger: { trigger: ".steps", start: "top 65%", end: "bottom 65%", scrub: 0.4 } })
      .to(".steps__fill", { scaleY: 1, ease: "none" }, 0)
      .to(".steps__mark", { y: () => rail.offsetHeight - 11, ease: "none" }, 0);
    $$(".steps__list li").forEach((li) => {
      ScrollTrigger.create({
        trigger: li, start: "top 68%",
        onEnter: () => li.classList.add("is-on"),
        onLeaveBack: () => li.classList.remove("is-on"),
      });
    });

    document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());

    return () => {
      document.documentElement.classList.remove("js-motion");
      if (st) st.textContent = st.dataset.text;
      replayOff.forEach((f) => f());
    };
  });
})();
