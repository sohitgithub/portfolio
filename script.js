const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Year
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = String(new Date().getFullYear());

// Header border after scroll
const header = document.querySelector(".site-header");
const onScroll = () => header && header.classList.toggle("is-scrolled", window.scrollY > 8);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// Mobile menu
const navToggle = document.querySelector(".nav-toggle");
const siteNav = document.getElementById("site-nav");
function setNav(open) {
  if (!navToggle || !siteNav) return;
  siteNav.classList.toggle("open", open);
  navToggle.setAttribute("aria-expanded", String(open));
  navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}
if (navToggle && siteNav) {
  navToggle.addEventListener("click", () => setNav(!siteNav.classList.contains("open")));
  siteNav.addEventListener("click", (e) => { if (e.target instanceof HTMLAnchorElement) setNav(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setNav(false); });
  window.addEventListener("resize", () => { if (window.innerWidth > 820) setNav(false); });
}

// Active nav link
const navLinks = [...document.querySelectorAll('.site-nav a[href^="#"]')];
if ("IntersectionObserver" in window && navLinks.length) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
      }
    });
  }, { rootMargin: "-40% 0px -55% 0px" });
  navLinks.forEach((a) => {
    const el = document.querySelector(a.getAttribute("href"));
    if (el) io.observe(el);
  });
}

// Project filters
const filters = document.querySelectorAll(".filter");
const cards = document.querySelectorAll(".work-card");
filters.forEach((btn) => {
  btn.addEventListener("click", () => {
    const f = btn.dataset.filter;
    filters.forEach((b) => {
      const on = b === btn;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    cards.forEach((card) => {
      const show = f === "all" || card.dataset.cat === f;
      card.classList.remove("is-entering");
      card.classList.toggle("is-hidden", !show);
      if (show && !reduceMotion) { void card.offsetWidth; card.classList.add("is-entering"); }
    });
  });
});

// Count up the stats when they come into view
const nums = document.querySelectorAll("[data-count]");
if (nums.length && "IntersectionObserver" in window && !reduceMotion) {
  const run = (el) => {
    const end = parseInt(el.dataset.count, 10);
    const start = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - start) / 1200);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + "+";
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } });
  }, { threshold: 0.6 });
  nums.forEach((n) => io.observe(n));
}

// Contact form to Formspree, with a toast instead of a redirect
const form = document.getElementById("contact-form");
const toast = document.getElementById("contact-toast");
function showToast(msg, error) {
  if (!toast) return;
  toast.querySelector(".toast-message").textContent = msg;
  toast.classList.toggle("toast--error", !!error);
  toast.setAttribute("role", error ? "alert" : "status");
  toast.hidden = false;
  requestAnimationFrame(() => toast.classList.add("show"));
  clearTimeout(showToast.t);
  showToast.t = setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => { toast.hidden = true; }, 300);
  }, 4500);
}
if (form) {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.disabled = true;
    try {
      const res = await fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
      if (res.ok) {
        showToast("Message sent. I will reply within a few hours.");
        form.reset();
      } else {
        const data = await res.json().catch(() => null);
        showToast(data && typeof data.error === "string" ? data.error : "Your message was not sent. Please try again, or message me on WhatsApp.", true);
      }
    } catch {
      showToast("No internet connection. Check it and try again, or message me on WhatsApp.", true);
    } finally {
      if (btn) btn.disabled = false;
    }
  });
}

// Hero deck: the top card slides away and goes to the back
(() => {
  const deck = document.querySelector(".deck");
  if (!deck) return;
  const wrap = deck.closest(".deck-wrap");
  const cards = [...deck.querySelectorAll(".deck-card")];
  const now = wrap.querySelector(".deck-now");
  const nextBtn = wrap.querySelector(".deck-next");
  const order = cards.map((_, k) => k);
  let busy = false, timer = null;
  const paint = () => {
    order.forEach((cardIdx, pos) => {
      const c = cards[cardIdx];
      c.style.setProperty("--pos", pos);
      c.dataset.pos = pos;
      c.setAttribute("aria-hidden", pos === 0 ? "false" : "true");
      c.querySelectorAll("a").forEach((a) => { a.tabIndex = pos === 0 ? 0 : -1; });
    });
    if (now) now.textContent = String(order[0] + 1);
  };
  const next = () => {
    if (busy) return;
    busy = true;
    const top = cards[order[0]];
    cards.forEach((c) => c.classList.add("no-anim"));
    if (reduceMotion) { order.push(order.shift()); paint(); busy = false; return; }
    top.classList.add("is-leaving");
    setTimeout(() => {
      order.push(order.shift());
      top.style.transition = "none";
      top.classList.remove("is-leaving");
      paint();
      void top.offsetWidth;
      top.style.transition = "";
      busy = false;
    }, 560);
  };
  const start = () => { if (reduceMotion) return; stop(); timer = setInterval(next, 3600); };
  const stop = () => { clearInterval(timer); timer = null; };
  paint();
  if (nextBtn) nextBtn.addEventListener("click", () => { next(); start(); });
  wrap.addEventListener("mouseenter", stop);
  wrap.addEventListener("mouseleave", start);
  wrap.addEventListener("focusin", stop);
  // wait for the deal-in animation before rotating
  setTimeout(start, 1800);
})();
