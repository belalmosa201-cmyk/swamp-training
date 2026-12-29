// ============================================================
//  Swamp Training — الواجهة العامة
// ============================================================
(function () {
  "use strict";

  const cfg = window.SWAMP || {};
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  // وضع اللقطات/الاختبار: ?static يوقف الحركة والظهور التدريجي
  if (new URLSearchParams(location.search).has("static")) {
    document.documentElement.classList.add("static");
  }

  // ---------- روابط واتساب ----------
  const waLink = (msg) =>
    "https://wa.me/" + cfg.whatsapp + "?text=" + encodeURIComponent(msg || cfg.defaultMsg);
  window.waLink = waLink;

  $$("[data-wa]").forEach((a) => {
    a.setAttribute("href", waLink(a.dataset.msg));
    a.setAttribute("target", "_blank");
    a.setAttribute("rel", "noopener");
  });
  $$("[data-ig]").forEach((a) => { if (cfg.instagram) a.href = cfg.instagram; });
  $$("[data-tt]").forEach((a) => { if (cfg.tiktok) a.href = cfg.tiktok; });
  $$("[data-yt]").forEach((a) => { if (cfg.youtube) a.href = cfg.youtube; });
  $$("[data-phone]").forEach((el) => { el.textContent = cfg.phoneDisplay || ""; });
  $$("[data-mail]").forEach((el) => { el.textContent = cfg.email || ""; });
  $$("[data-city]").forEach((el) => { el.textContent = cfg.city || ""; });
  $$("[data-hours]").forEach((el) => { el.textContent = cfg.hours || ""; });
  $$("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });

  // ---------- هيدر عند التمرير ----------
  const header = $("#header");
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle("scrolled", window.scrollY > 16);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ---------- قائمة الموبايل ----------
  const burger = $("#burger");
  const nav = $("#nav");
  const closeNav = () => {
    document.body.classList.remove("nav-open");
    if (burger) burger.setAttribute("aria-expanded", "false");
  };
  if (burger) {
    burger.addEventListener("click", () => {
      const open = document.body.classList.toggle("nav-open");
      burger.setAttribute("aria-expanded", String(open));
    });
  }
  if (nav) {
    nav.addEventListener("click", (e) => {
      if (e.target.closest("a")) closeNav();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeNav();
  });

  // ---------- ظهور العناصر ----------
  const revealEls = $$(".reveal");
  if ("IntersectionObserver" in window && revealEls.length) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            io.unobserve(en.target);
          }
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.06 }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("in"));
  }

  // ---------- العدّادات ----------
  const counters = $$("[data-count]");
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const runCounter = (el) => {
    const target = parseFloat(el.dataset.count);
    const dec = parseInt(el.dataset.decimals || "0", 10);
    const suffix = el.dataset.suffix || "";
    const dur = 1300;
    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / dur);
      const val = target * easeOut(p);
      el.textContent = val.toFixed(dec) + suffix;
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = target.toFixed(dec) + suffix;
    };
    requestAnimationFrame(step);
  };
  if ("IntersectionObserver" in window && counters.length) {
    const cio = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            runCounter(en.target);
            cio.unobserve(en.target);
          }
        });
      },
      { threshold: 0.5 }
    );
    counters.forEach((c) => cio.observe(c));
  }

  // ---------- تحديد القسم النشط في القائمة ----------
  const navLinks = $$(".nav a[href^='#']");
  const targets = navLinks.map((l) => $(l.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window && targets.length) {
    const sio = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const id = "#" + en.target.id;
          navLinks.forEach((l) => l.classList.toggle("active", l.getAttribute("href") === id));
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    targets.forEach((t) => sio.observe(t));
  }

  // ---------- التوست ----------
  const toastEl = $("#toast");
  let toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3200);
  }
  window.toast = toast;

  // ---------- نموذج التواصل ----------
  const form = $("#lead-form");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const fName = form.querySelector('[name="name"]');
      const fPhone = form.querySelector('[name="phone"]');
      const fGoal = form.querySelector('[name="goal"]');
      const fNote = form.querySelector('[name="note"]');
      const name = (fName.value || "").trim();
      const phone = (fPhone.value || "").trim();
      const goal = fGoal.value;
      const note = (fNote.value || "").trim();

      if (name.length < 2) { toast("اكتب اسمك الأول على الأقل"); fName.focus(); return; }
      if (!/^[0-9+\s-]{8,}$/.test(phone)) { toast("رقم الموبايل مش مظبوط"); fPhone.focus(); return; }

      const msg =
        "السلام عليكم 👋\n" +
        "أنا " + name + " — عايز أبدأ تدريب في Swamp Training.\n" +
        "رقمي: " + phone + "\n" +
        "هدفي: " + goal +
        (note ? "\n" + note : "");
      window.open(waLink(msg), "_blank", "noopener");
      toast("فتحنا لك واتساب برسالة جاهزة 👌");
    });
  }

  // ---------- حجز المواعيد ----------
  const daysEl = $("#booking-days");
  const slotsEl = $("#booking-slots");
  if (daysEl && slotsEl) {
    const TIMES = ["4:00 م", "5:30 م", "7:00 م", "8:30 م"];
    const NAMES = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "السبت"];
    const days = [];
    for (let i = 1; days.length < 5 && i < 25; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      if (d.getDay() === 5) continue;
      days.push(d);
    }
    let selDay = 0;
    let selTime = null;
    const fmt = (d) => d.getDate() + "/" + (d.getMonth() + 1);

    function renderDays() {
      daysEl.innerHTML = days
        .map(
          (d, i) =>
            '<button type="button" class="day-btn' + (i === selDay ? " on" : "") + '" data-i="' + i + '"><b>' +
            NAMES[d.getDay()] + "</b><span>" + fmt(d) + "</span></button>"
        )
        .join("");
    }
    function renderSlots() {
      slotsEl.innerHTML = TIMES.map(
        (t) => '<button type="button" class="slot' + (t === selTime ? " on" : "") + '" data-t="' + t + '">' + t + "</button>"
      ).join("");
    }
    function sync() {
      const cta = $("#booking-cta");
      const hint = $("#booking-hint");
      if (!cta) return;
      if (selTime) {
        const d = days[selDay];
        const msg = "السلام عليكم 👋 عايز أحجز جلسة حضورية يوم " + NAMES[d.getDay()] + " " + fmt(d) + " الساعة " + selTime + ".";
        cta.setAttribute("href", waLink(msg));
        cta.setAttribute("target", "_blank");
        cta.setAttribute("rel", "noopener");
        if (hint) hint.textContent = "هتحجز: " + NAMES[d.getDay()] + " " + fmt(d) + " · " + selTime;
      } else if (hint) {
        hint.textContent = "اختار يوم وساعة الأول.";
      }
    }
    daysEl.addEventListener("click", (e) => {
      const b = e.target.closest(".day-btn");
      if (!b) return;
      selDay = Number(b.dataset.i);
      renderDays();
      sync();
    });
    slotsEl.addEventListener("click", (e) => {
      const b = e.target.closest(".slot");
      if (!b) return;
      selTime = b.dataset.t;
      renderSlots();
      sync();
    });
    renderDays();
    renderSlots();
    sync();
  }

  // ---------- فورم الاشتراك ----------
  const subForm = $("#sub-form");
  if (subForm) {
    subForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = (n) => (subForm.querySelector('[name="' + n + '"]').value || "").trim();
      const name = v("name");
      const age = v("age");
      const weight = v("weight");
      const height = v("height");
      const injury = v("injury");
      const plan = subForm.querySelector('[name="plan"]').value;
      if (name.length < 2) { toast("اكتب اسمك"); return; }
      if (!age || Number(age) < 10 || Number(age) > 80) { toast("السن مش مظبوط"); return; }
      if (!weight || Number(weight) < 30 || Number(weight) > 250) { toast("الوزن مش مظبوط"); return; }
      if (!height || Number(height) < 120 || Number(height) > 220) { toast("الطول مش مظبوط"); return; }
      if (!injury) { toast("اكتب تاريخ الإصابات أو «لا»"); return; }
      const msg =
        "السلام عليكم 👋\nعايز أشترك في Swamp Training.\n\n" +
        "الاسم: " + name + "\nالسن: " + age + "\nالوزن: " + weight + " كجم\nالطول: " + height + " سم\n" +
        "الباقة: " + plan + "\nإصابات: " + injury + "\n\nهحوّل المبلغ وأرسل صورة التحويل.";
      window.open(waLink(msg), "_blank", "noopener");
      toast("فتحنا واتساب ببياناتك ✅");
    });
  }

  // ---------- فورم الخطة المجانية ----------
  const planForm = $("#plan-form");
  if (planForm) {
    planForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = (planForm.querySelector('[name="name"]').value || "").trim();
      const phone = (planForm.querySelector('[name="phone"]').value || "").trim();
      if (name.length < 2) { toast("اكتب اسمك"); return; }
      if (!/^[0-9+\s-]{8,}$/.test(phone)) { toast("رقم الموبايل مش مظبوط"); return; }
      const msg =
        "السلام عليكم 👋\nأنا " + name + " — عايز الخطة المجانية (٤ أسابيع).\n" +
        "رقمي: " + phone + "\nشكراً!";
      window.open(waLink(msg), "_blank", "noopener");
      toast("بعتنالك الخطة على واتساب ✅");
    });
  }

  // ---------- نسخ أرقام الدفع ----------
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-copy]");
    if (!b) return;
    const val = b.dataset.copy;
    const done = () => {
      b.textContent = "تم ✓";
      setTimeout(() => { b.textContent = "نسخ"; }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val).then(done).catch(() => toast("انسخ يدوي: " + val));
    } else {
      toast("انسخ يدوي: " + val);
    }
  });

  // ---------- بارالاكس الماوس ----------
  (function () {
    var root = document.documentElement;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    var mx = 0, my = 0, raf = null, tx = 0, ty = 0;
    function apply() {
      raf = null;
      mx += (tx - mx) * 0.14;
      my += (ty - my) * 0.14;
      root.style.setProperty("--mx", mx.toFixed(4));
      root.style.setProperty("--my", my.toFixed(4));
      if (Math.abs(tx - mx) > 0.001 || Math.abs(ty - my) > 0.001) raf = requestAnimationFrame(apply);
    }
    function onMove(e) {
      tx = (e.clientX / window.innerWidth) * 2 - 1;
      ty = (e.clientY / window.innerHeight) * 2 - 1;
      mx = tx;
      my = ty;
      root.style.setProperty("--mx", mx.toFixed(4));
      root.style.setProperty("--my", my.toFixed(4));
      if (!raf) raf = requestAnimationFrame(apply);
    }
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("mousemove", onMove, { passive: true });
  })();

  // ---------- ثيم السيدات/الرجال ----------
  (function () {
    var root = document.documentElement;
    var saved = "men";
    try { saved = localStorage.getItem("swamp.gender") || "men"; } catch (e) {}
    function apply(g) {
      if (g === "women") root.setAttribute("data-gender", "women");
      else root.removeAttribute("data-gender");
      $$("[data-gender-btn]").forEach(function (b) { b.classList.toggle("on", b.dataset.genderBtn === g); });
      try { localStorage.setItem("swamp.gender", g); } catch (e) {}
    }
    apply(saved);
    document.addEventListener("click", function (e) {
      var b = e.target.closest("[data-gender-btn]");
      if (b) apply(b.dataset.genderBtn);
    });
  })();

  // ---------- تقييمات العملاء ----------
  (function () {
    var KEY = "swamp.reviews";
    var list = $("#reviews-list");
    var empty = $("#review-empty");
    var form = $("#review-form");
    if (!list) return;
    function load() {
      try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; }
    }
    function save(arr) {
      try { localStorage.setItem(KEY, JSON.stringify(arr)); } catch (e) {}
    }
    function esc(x) {
      return String(x).replace(/[&<>"']/g, function (m) {
        return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]);
      });
    }
    function render() {
      var arr = load();
      list.innerHTML = arr.map(function (r) {
        var st = Math.max(1, Math.min(5, r.stars || 5));
        var stars = "★★★★★".slice(0, st) + "☆☆☆☆☆".slice(0, 5 - st);
        return '<article class="quote-card"><span class="qm">”</span><div class="stars">' + stars +
          "</div><p>" + esc(r.text) + '</p><div class="who"><span class="avatar">' + esc(r.name.charAt(0)) +
          "</span><div><b>" + esc(r.name) + "</b><span>عميل · " + esc(r.date) + "</span></div></div></article>";
      }).join("");
      if (empty) empty.hidden = arr.length > 0;
      list.style.display = arr.length ? "" : "none";
    }
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var nameEl = form.querySelector('[name="name"]');
        var textEl = form.querySelector('[name="text"]');
        var starsEl = form.querySelector('[name="stars"]');
        var name = (nameEl.value || "").trim();
        var text = (textEl.value || "").trim();
        var stars = Number(starsEl.value) || 5;
        if (name.length < 2) { toast("اكتب اسمك"); return; }
        if (text.length < 5) { toast("اكتب رأيك في سطرين"); return; }
        var arr = load();
        arr.unshift({ name: name, text: text, stars: stars, date: new Date().toISOString().slice(0, 10) });
        save(arr);
        render();
        form.reset();
        toast("شكراً — تقييمك اتنشر ✅");
      });
    }
    render();
  })();

  // ---------- سنة الفوتر ----------
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
