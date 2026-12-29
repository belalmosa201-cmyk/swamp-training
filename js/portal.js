// ============================================================
//  Swamp Training — منطقة العميل
// ============================================================
(function () {
  "use strict";

  const S = window.Store;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  const fmt = (n) => Math.round(n).toLocaleString("en-US");
  const one = (n) => (Math.round(n * 10) / 10).toFixed(1).replace(/\.0$/, "");
  const GOALS = { cut: "تنشيف", maintain: "ثبات", bulk: "تضخيم" };
  const MEALS = ["فطار", "غدا", "سناك", "عشا"];

  let me = null;
  let tab = "today";

  // ---------- توست ----------
  let tt = null;
  function toast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(tt);
    tt = setTimeout(() => el.classList.remove("show"), 2600);
  }

  // ---------- الدخول ----------
  function startSession(client) {
    me = client;
    S.setSession({ clientId: client.id, at: Date.now() });
    $("#p-login").hidden = true;
    $("#p-app").hidden = false;
    $("#p-user").hidden = false;
    $("#p-logout").hidden = false;
    $("#p-name").textContent = client.name;
    $("#p-goal").textContent = GOALS[client.goal] + " · الأسبوع " + S.weekNumber(client) + " من " + client.weeks;
    $("#p-avatar").textContent = client.name.trim().charAt(0);
    document.body.classList.add("in-app");
    render();
  }

  function logout() {
    me = null;
    S.setSession(null);
    $("#p-login").hidden = false;
    $("#p-app").hidden = true;
    $("#p-user").hidden = true;
    $("#p-logout").hidden = true;
    document.body.classList.remove("in-app");
  }

  const sess = S.getSession();
  if (sess && sess.clientId) {
    const c = S.byId(sess.clientId);
    if (c) startSession(c);
  }

  // للعروض واللقطات: ?autologin=SW-1024:1234
  const auto = new URLSearchParams(location.search).get("autologin");
  if (auto && !me) {
    const parts = auto.split(":");
    const cl = S.findClient(parts[0], parts[1]);
    if (cl) startSession(cl);
  }

  const loginForm = $("#login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const code = $("#in-code").value.trim();
      const pin = $("#in-pin").value.trim();
      const err = $("#login-err");
      if (!code || !pin) {
        err.textContent = "اكتب الكود والـ PIN";
        err.hidden = false;
        return;
      }
      const c = S.findClient(code, pin);
      if (!c) {
        err.textContent = "الكود أو الـ PIN غلط. جرّب SW-1024 / 1234.";
        err.hidden = false;
        return;
      }
      err.hidden = true;
      startSession(c);
    });
  }
  const lo = $("#p-logout");
  if (lo) lo.addEventListener("click", logout);

  // ---------- تبويبات ----------
  function showTab(name) {
    tab = name;
    $$(".p-tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === name));
    $$("[data-panel]").forEach((p) => { p.hidden = p.dataset.panel !== name; });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ---------- أدوات عرض ----------
  function ring(pct) {
    const C = 119.38;
    const off = C - (C * pct) / 100;
    return (
      '<div class="ring" role="img" aria-label="نسبة إنجاز اليوم ' + pct + '%">' +
      '<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" class="r-bg"/>' +
      '<circle cx="22" cy="22" r="19" class="r-fg" style="stroke-dashoffset:' + off.toFixed(1) + '"/></svg>' +
      "<b>" + pct + "%</b></div>"
    );
  }

  function bar(label, grams, pct, cls) {
    return (
      '<div class="mb-row"><span class="mb-l">' + label + "</span>" +
      '<span class="mb-bar ' + cls + '"><i style="width:' + pct + '%"></i></span>' +
      '<b class="mb-v">' + grams + " جم</b></div>"
    );
  }

  function todayLog() {
    const d = S.todayISO();
    const l = S.logFor(me, d);
    if (!l.items) l.items = {};
    return l;
  }

  // ---------- مساعدات الملاحظات ----------
  function waShare(v) {
    var num = (window.SWAMP && window.SWAMP.whatsapp) || "";
    var msg = "السلام عليكم 👋\nفيديو تمرين: " + v.exercise + "\n" + v.url;
    return "https://wa.me/" + num + "?text=" + encodeURIComponent(msg);
  }
  function noteCard(title, area, placeholder) {
    return '<div class="p-card note-card">' +
      '<div class="p-card-h"><h3>' + title + '</h3><span class="pill">للمدرب فقط</span></div>' +
      '<form class="note-form" data-area="' + area + '">' +
        '<textarea class="f-input" name="text" rows="2" placeholder="' + placeholder + '"></textarea>' +
        '<button class="btn btn-ghost btn-sm" type="submit">إرسال للمدرب</button>' +
      '</form>' +
      '<p class="p-hint">الملاحظة بتوصل للمدرب ومش بتظهر تاني هنا.</p>' +
    '</div>';
  }
  function exNoteCard() {
    var items = (S.currentDayPlan(me) || {}).items || [];
    if (!items.length) return "";
    return '<div class="p-card note-card">' +
      '<div class="p-card-h"><h3>ملاحظة على تمرين</h3><span class="pill">للمدرب فقط</span></div>' +
      '<form class="note-form" data-area="exercise">' +
        '<select class="f-input" name="ex">' + items.map(function (i) { return '<option>' + esc(i.name) + '</option>'; }).join("") + '</select>' +
        '<textarea class="f-input" name="text" rows="2" placeholder="مثلاً: حسيت بوجع في الركبة"></textarea>' +
        '<button class="btn btn-ghost btn-sm" type="submit">إرسال للمدرب</button>' +
      '</form>' +
    '</div>';
  }
  function coachNotes(cat, all) {
    var arr = (me.notes || []).filter(function (n) { return all ? true : (n.cat || "general") === cat; });
    arr = arr.slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
    if (!arr.length) return '<p class="p-hint">مفيش ملاحظات لسه.</p>';
    return arr.map(function (n) {
      return '<div class="note"><span class="note-date">' + n.date + '</span><p>' + esc(n.text) + '</p></div>';
    }).join("");
  }

  // ---------- ١) النهارده ----------
  function renderToday() {
    const d = S.todayISO();
    const plan = S.currentDayPlan(me);
    const log = todayLog();
    const n = S.nutrition(me);
    const items = plan ? plan.items : [];
    const doneCount = items.filter((i) => log.items[i.id]).length;
    const pct = items.length ? Math.round((doneCount / items.length) * 100) : 100;
    const hour = new Date().getHours();
    const greet = hour < 12 ? "صباح الخير" : hour < 18 ? "نهارك سعيد" : "مساء الخير";
    const vids = (me.videos || []).slice(-3).reverse();
    const notes = (me.notes || []).filter((n) => (n.cat || "general") === "train").slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 1);

    const exRows = items.length
      ? items.map((it) => {
          const done = !!log.items[it.id];
          const href = it.video || "https://www.youtube.com/results?search_query=" + encodeURIComponent(it.name + " exercise form");
          return (
            '<li class="ex' + (done ? " done" : "") + '">' +
            '<label><input type="checkbox" data-act="ex" data-id="' + esc(it.id) + '"' + (done ? " checked" : "") + " />" +
            '<span class="ex-box"></span>' +
            '<span class="ex-txt"><b>' + esc(it.name) + "</b><small>" + it.sets + " مجموعات × " + esc(it.reps) + "</small></span></label>" +
            '<a class="ex-link" href="' + esc(href) + '" target="_blank" rel="noopener" title="شكل التمرين">▶ شرح</a>' +
            "</li>"
          );
        }).join("")
      : '<li class="ex rest-row">يوم راحة — امشي 20 دقيقة لو تقدر، ونام كويس.</li>';

    $("#tab-today").innerHTML =
      '<div class="p-hero">' +
        '<div class="p-hero-txt">' +
          '<span class="p-kicker">' + S.DAYS[S.dayIndex(d)] + " · الأسبوع " + S.weekNumber(me) + " من " + me.weeks + "</span>" +
          "<h2>" + greet + " يا " + esc(me.name.split(" ")[0]) + " 👋</h2>" +
          "<p>" + (items.length ? "النهارده «" + esc(plan.title) + "» — " + items.length + " تمارين." : "النهارده راحة. جسمك بيبني في الراحة مش في التمرين.") + "</p>" +
          '<div class="p-hero-stats">' +
            "<span><b>" + S.streak(me) + "</b> يوم متواصل</span>" +
            "<span><b>" + one(me.weight) + "</b> كجم وزنك الحالي</span>" +
            "<span><b>" + fmt(n.kcal) + "</b> كالوري هدفك</span>" +
          "</div>" +
        "</div>" +
        '<div class="p-hero-ring">' + ring(pct) + "<small>إنجاز النهارده</small></div>" +
      "</div>" +

      '<div class="p-grid">' +
        '<div class="p-card">' +
          '<div class="p-card-h"><h3>تمرين النهارده</h3><span class="pill">' + doneCount + "/" + items.length + "</span></div>" +
          '<ul class="ex-list">' + exRows + "</ul>" +
          (items.length ? '<button type="button" class="btn btn-ghost btn-block btn-sm" data-act="all">علّم الكل خلصت ✅</button>' : "") +
        "</div>" +

        '<aside class="p-side">' +
          '<div class="p-card">' +
            '<div class="p-card-h"><h3>فيديوهات التمرين</h3><span class="pill">' + (me.videos || []).length + "</span></div>" +
            '<p class="p-hint">ارفع الفيديو على درايف/يوتيوب وحط اللينك — المدرب بيصحح الفورم.</p>' +
            (vids.length
              ? '<ul class="vid-list">' + vids.map((v) =>
                  '<li><a href="' + esc(v.url) + '" target="_blank" rel="noopener">' + esc(v.exercise) + "</a><small>" + esc(v.date) + "</small></li>"
                ).join("") + "</ul>"
              : "") +
            '<button type="button" class="btn btn-primary btn-sm btn-block" data-act="tab" data-tab="videos">ضيف فيديو</button>' +
          "</div>" +
          '<div class="p-card">' +
            '<div class="p-card-h"><h3>ملاحظات المدرب</h3></div>' +
            (notes.length ? '<div class="note"><span class="note-date">' + notes[0].date + "</span><p>" + esc(notes[0].text) + "</p></div>" : '<p class="p-hint">مفيش ملاحظات لسه.</p>') +
          "</div>" +
        "</aside>" +
      "</div>" + exNoteCard();
  }

  // ---------- ٢) الخطة ----------
  function renderWeek() {
    const todayIdx = S.dayIndex(S.todayISO());
    const cards = (me.plan || []).map((d, i) => {
      const items = d.items || [];
      return (
        '<article class="day-card' + (i === todayIdx ? " is-today" : "") + (d.type === "rest" ? " is-rest" : "") + '">' +
          '<div class="day-top"><span class="day-name">' + esc(d.label) + "</span>" +
          (i === todayIdx ? '<span class="day-badge">النهارده</span>' : "") +
          "</div>" +
          "<h4>" + esc(d.title) + "</h4>" +
          (items.length
            ? '<ul class="day-items">' + items.map((it) => "<li>" + esc(it.name) + ' <small>' + it.sets + "×" + esc(it.reps) + "</small></li>").join("") + "</ul>"
            : '<p class="day-rest">راحة</p>') +
        "</article>"
      );
    }).join("");

    $("#tab-week").innerHTML =
      '<div class="p-head"><h2>خطتك الأسبوعية</h2><p>' + esc(me.tpl ? S.TPL[me.tpl].name : "خطة مخصصة") + " · " + me.weeks + " أسبوع</p></div>" +
      '<div class="week-grid">' + cards + "</div>" +
      '<div class="p-note"><b>ملاحظة:</b> لو فوتت يوم، مش نهاية العالم — كمّل من اليوم اللي بعده ومتزودش التمارين عشان تعوّض.</div>';
  }

  // ---------- ٣) التغذية ----------
  function renderNutrition() {
    const n = S.nutrition(me);
    const log = todayLog();
    const sum = n.p * 4 + n.carb * 4 + n.fat * 9;
    const pPct = Math.round((n.p * 4 * 100) / sum);
    const cPct = Math.round((n.carb * 4 * 100) / sum);
    const fPct = 100 - pPct - cPct;
    const plan = S.mealPlan(me);
    const totalK = plan.reduce((a, m) => a + m.kcal, 0);
    const totalP = plan.reduce((a, m) => a + m.p, 0);

    const mealCards = plan.map((m, i) =>
      '<div class="meal-card' + (log.meals[i] ? " done" : "") + '">' +
        '<div class="meal-top"><b>' + esc(m.name) + "</b><span>" + m.kcal + " كالوري · " + m.p + " جم بروتين</span></div>" +
        '<p>' + esc(m.items) + "</p>" +
        '<label class="meal-check"><input type="checkbox" data-act="meal" data-i="' + i + '"' + (log.meals[i] ? " checked" : "") + " /><span class=\"ex-box\"></span> أكلتها</label>" +
      "</div>"
    ).join("");

    $("#tab-nutrition").innerHTML =
      '<div class="p-head"><h2>تغذيتك النهارده</h2><p>الأرقام دي بتتحدّث تلقائياً مع كل قياس وزن.</p></div>' +
      '<div class="p-grid">' +
        '<div class="p-card nut">' +
          '<div class="nut-top"><div><span class="p-kicker">هدف السعرات</span><b class="nut-kcal">' + fmt(n.kcal) + '</b><small>كالوري / يوم</small></div>' +
          '<div class="nut-side"><span>TDEE</span><b>' + fmt(n.tdee) + "</b></div></div>" +
          '<div class="macros">' +
            bar("بروتين", n.p, pPct, "b-p") +
            bar("كارب", n.carb, cPct, "b-c") +
            bar("دهون", n.fat, fPct, "b-f") +
          "</div>" +
          '<p class="p-hint">بروتينك ' + n.p + " جم ≈ " + one(n.p / 4) + " جرام لكل كجم من وزنك.</p>" +
        "</div>" +
        '<div class="p-card">' +
          '<div class="p-card-h"><h3>المية</h3><span class="pill">' + one(log.water * 0.25) + " / " + n.water + " لتر</span></div>" +
          '<div class="water">' +
            Array.from({ length: 8 }).map((_, i) =>
              '<button type="button" class="cup' + (i < log.water ? " full" : "") + '" data-act="water" data-n="' + (i + 1) + '"></button>'
            ).join("") +
          "</div>" +
          '<p class="p-hint">كوب = 250 مل.</p>' +
        "</div>" +
      "</div>" +

      '<div class="p-card meal-plan-card">' +
        '<div class="p-card-h"><h3>خطة الوجبات</h3><span class="pill">' + totalK + " كالوري · " + totalP + " جم بروتين</span></div>" +
        '<div class="meal-grid">' + mealCards + "</div>" +
        '<p class="p-hint">البدائل مفتوحة: بدّل أي وجبة بأي حاجة بنفس السعرات والبروتين.</p>' +
      "</div>" +
      '<div class="p-card notes-card">' +
        '<div class="p-card-h"><h3>ملاحظات المدرب — التغذية</h3></div>' + coachNotes("nutrition") +
      "</div>" +
      noteCard("ملاحظة على التغذية", "nutrition", "مثلاً: مش قادر آكل كل ده");
  }

  // ---------- ٤) التقدم ----------
  var chartMetric = "weight";
  function renderProgress() {
    const c = me;
    const today = S.todayISO();
    const last = c.checkins[c.checkins.length - 1] || null;
    const d = S.deltaWeight(c);
    const dTxt = d > 0 ? "+" + one(d) : one(d);

    const pts = (c.checkins || [])
      .filter((k) => (chartMetric === "weight" ? k.weight > 0 : k.waist > 0))
      .map((k) => ({ date: k.date, value: chartMetric === "weight" ? k.weight : k.waist }));

    let locked = false;
    let nextIn = 0;
    if (last) {
      const diff = Math.floor((new Date(today) - new Date(last.date)) / 86400000);
      if (diff < 7) { locked = true; nextIn = 7 - diff; }
    }

    const history = (c.checkins || []).slice(-6).reverse().map((k) =>
      "<tr><td>" + k.date + "</td><td>" + one(k.weight) + "</td><td>" + (k.waist ? one(k.waist) : "—") + "</td><td>" + (k.adherence || "—") + "</td></tr>"
    ).join("");

    const formHtml = locked
      ? '<div class="p-card p-form ci"><div class="p-card-h"><h3>سجّل قياسك</h3></div><p class="p-hint">✅ سجّلت قياسك الأسبوع ده. القياس الجاي بعد ' + nextIn + ' يوم — بنقيس مرة كل أسبوع عشان النتيجة تبان.</p></div>'
      : '<form class="p-card p-form ci" id="ci-form">' +
          '<div class="p-card-h"><h3>سجّل قياس الأسبوع</h3></div>' +
          '<div class="ci-grid">' +
            '<label class="fld"><span>الوزن (كجم)</span><input class="f-input" name="weight" type="number" step="0.1" value="' + one(c.weight) + '" required /></label>' +
            '<label class="fld"><span>الوسط (سم)</span><input class="f-input" name="waist" type="number" step="0.5" value="' + (last && last.waist ? one(last.waist) : "") + '" /></label>' +
            '<label class="fld"><span>الطاقة</span><select class="f-input" name="energy">' +
              [5, 4, 3, 2, 1].map((v) => '<option value="' + v + '"' + (v === 4 ? " selected" : "") + ">" + v + " / 5</option>").join("") +
            "</select></label>" +
            '<label class="fld"><span>الالتزام %</span><select class="f-input" name="adherence">' +
              [100, 90, 80, 70, 60, 50].map((v) => '<option value="' + v + '">' + v + "%</option>").join("") +
            "</select></label>" +
          "</div>" +
          '<label class="fld"><span>ملاحظة (اختياري)</span><input class="f-input" name="note" placeholder="مثلاً: نومي كان قليل الأسبوع ده" /></label>' +
          '<button class="btn btn-primary btn-block" type="submit">حفظ القياس</button>' +
        "</form>";

    $("#tab-progress").innerHTML =
      '<div class="p-head"><h2>تقدمك</h2><p>القياس الأسبوعي — عشان النتيجة تبان بوضوح.</p></div>' +
      '<div class="tiles">' +
        '<div class="tile"><span>الوزن الحالي</span><b>' + one(c.weight) + " <small>كجم</small></b></div>" +
        '<div class="tile"><span>الفرق من البداية</span><b class="' + (d < 0 ? "down" : d > 0 ? "up" : "") + '">' + dTxt + " <small>كجم</small></b></div>" +
        '<div class="tile"><span>الالتزام</span><b>' + S.compliance(c) + " <small>%</small></b></div>" +
        '<div class="tile"><span>أيام متتالية</span><b>' + S.streak(c) + "</b></div>" +
      "</div>" +

      '<div class="p-card chart-card">' +
        '<div class="p-card-h"><h3>منحنى التقدم</h3>' +
          '<div class="chart-tabs">' +
            '<button type="button" class="' + (chartMetric === "weight" ? "on" : "") + '" data-act="metric" data-m="weight">الوزن</button>' +
            '<button type="button" class="' + (chartMetric === "waist" ? "on" : "") + '" data-act="metric" data-m="waist">الوسط</button>' +
          "</div>" +
        "</div>" +
        S.chartSVG(pts) +
      "</div>" +

      '<div class="p-grid">' +
        formHtml +
        '<div class="p-side">' +
          '<div class="p-card">' +
            '<div class="p-card-h"><h3>آخر القياسات</h3></div>' +
            (history
              ? '<table class="mini-table"><thead><tr><th>التاريخ</th><th>وزن</th><th>وسط</th><th>%</th></tr></thead><tbody>' + history + "</tbody></table>"
              : '<p class="p-hint">مفيش قياسات لسه.</p>') +
          "</div>" +
          '<div class="p-card notes-card">' +
            '<div class="p-card-h"><h3>ملاحظات المدرب</h3></div>' +
            coachNotes("", true) +
          "</div>" +
        "</div>" +
      "</div>" +
      noteCard("ملاحظة عامة", "general", "أي حاجة تحب تقولها للمدرب");
  }

  // ---------- ٥) الفيديوهات ----------
  function renderVideos() {
    const list = (me.videos || []).map((v, i) => ({ v: v, i: i })).reverse();
    $("#tab-videos").innerHTML =
      '<div class="p-head"><h2>فيديوهات التمرين</h2><p>سجّل أداءك — المدرب بيصحح الفورم على الفيديو.</p></div>' +
      '<div class="p-grid">' +
        '<div class="p-card">' +
          '<div class="p-card-h"><h3>ضيف فيديو جديد</h3></div>' +
          '<form class="vid-form" id="vid-form">' +
            '<label class="fld"><span>التمرين</span><input class="f-input" name="exercise" placeholder="مثلاً: سكوات" /></label>' +
            '<label class="fld"><span>لينك الفيديو (يوتيوب / درايف)</span><input class="f-input" name="url" type="url" dir="ltr" placeholder="https://..." /></label>' +
            '<label class="fld"><span>ملاحظة (اختياري)</span><input class="f-input" name="note" placeholder="مثلاً: حسيت بوجع في الركبة" /></label>' +
            '<button class="btn btn-primary" type="submit">إضافة الفيديو</button>' +
          "</form>" +
        "</div>" +
        '<div class="p-card">' +
          '<div class="p-card-h"><h3>فيديوهاتك</h3><span class="pill">' + list.length + "</span></div>" +
          (list.length
            ? '<ul class="vid-list big">' + list.map((x) =>
                '<li><a href="' + esc(x.v.url) + '" target="_blank" rel="noopener">' + esc(x.v.exercise) + "</a>" +
                "<small>" + esc(x.v.date) + (x.v.note ? " · " + esc(x.v.note) : "") + "</small>" +
                '<a class="ex-link" href="' + waShare(x.v) + '" target="_blank" rel="noopener">واتساب</a>' +
                '<button type="button" class="icon-btn" data-act="del-video" data-i="' + x.i + '" aria-label="حذف">✕</button></li>'
              ).join("") + "</ul>"
            : '<p class="p-hint">مفيش فيديوهات لسه — ضيف أول واحد.</p>') +
        "</div>" +
      "</div>";
  }

  function render() {
    if (!me) return;
    renderToday();
    renderWeek();
    renderNutrition();
    renderProgress();
    renderVideos();
  }

  // ---------- الأحداث ----------
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-act]");
    if (!btn || !me) return;
    const act = btn.dataset.act;

    if (act === "tab") { showTab(btn.dataset.tab); return; }

    if (act === "metric") { chartMetric = btn.dataset.m; renderProgress(); return; }

    if (act === "water") {
      const n = Number(btn.dataset.n);
      const log = todayLog();
      log.water = log.water === n ? n - 1 : n;
      S.save();
      renderToday(); renderNutrition();
      return;
    }

    if (act === "all") {
      const log = todayLog();
      const plan = S.currentDayPlan(me);
      (plan ? plan.items : []).forEach((i) => { log.items[i.id] = true; });
      log.workout = true;
      S.save();
      toast("تمام 👌 سجّلنا تمرين النهارده");
      renderToday(); renderWeek();
      return;
    }

    if (act === "del-video") {
      const i = Number(btn.dataset.i);
      if (me.videos && me.videos[i]) {
        me.videos.splice(i, 1);
        S.save();
        renderVideos();
        renderToday();
        toast("تم الحذف");
      }
      return;
    }

    if (act === "logout") { logout(); return; }
  });

  document.addEventListener("change", (e) => {
    const t = e.target;
    if (!me || !t.dataset.act) return;

    if (t.dataset.act === "ex") {
      const log = todayLog();
      log.items[t.dataset.id] = t.checked;
      const plan = S.currentDayPlan(me);
      const all = plan && plan.items.length ? plan.items.every((i) => log.items[i.id]) : false;
      if (all) log.workout = true;
      S.save();
      renderToday();
      if (all) toast("خلصت تمرين النهارده 💪");
    }

    if (t.dataset.act === "meal") {
      const log = todayLog();
      log.meals[Number(t.dataset.i)] = t.checked;
      S.save();
      renderToday(); renderNutrition();
    }
  });

  document.addEventListener("submit", (e) => {
    if (!me || !e.target.classList || !e.target.classList.contains("note-form")) return;
    e.preventDefault();
    const nf = e.target;
    const text = (nf.querySelector('[name="text"]').value || "").trim();
    let area = nf.dataset.area || "general";
    if (area === "exercise") {
      const sel = nf.querySelector('[name="ex"]');
      if (sel) area = "تمرين: " + sel.value;
    }
    if (text.length < 2) { toast("اكتب الملاحظة الأول"); return; }
    me.privateNotes = me.privateNotes || [];
    me.privateNotes.push({ date: S.todayISO(), area: area, text: text });
    S.save();
    nf.reset();
    toast("وصلت للمدرب ✅");
  });

  document.addEventListener("submit", (e) => {
    if (e.target.id !== "vid-form" || !me) return;
    e.preventDefault();
    const f = e.target;
    const ex = (f.exercise.value || "").trim();
    const url = (f.url.value || "").trim();
    if (ex.length < 2) { toast("اكتب اسم التمرين"); return; }
    if (!/^https?:\/\/.+/.test(url)) { toast("اللينك لازم يبدأ بـ http"); return; }
    me.videos.push({ date: S.todayISO(), exercise: ex, url: url, note: (f.note.value || "").trim() });
    S.save();
    toast("تمت إضافة الفيديو ✅");
    var shareUrl = "https://wa.me/" + ((window.SWAMP && window.SWAMP.whatsapp) || "") + "?text=" + encodeURIComponent("السلام عليكم 👋\nفيديو تمرين: " + ex + "\n" + url);
    window.open(shareUrl, "_blank", "noopener");
    renderVideos();
    renderToday();
    f.reset();
  });

  document.addEventListener("submit", (e) => {
    if (e.target.id !== "ci-form" || !me) return;
    e.preventDefault();
    const f = e.target;
    const data = {
      date: S.todayISO(),
      weight: f.weight.value,
      waist: f.waist.value,
      energy: f.energy.value,
      adherence: f.adherence.value,
      note: f.note.value
    };
    if (!data.weight || Number(data.weight) < 30 || Number(data.weight) > 250) {
      toast("أدخل وزن منطقي (30–250)");
      return;
    }
    S.addCheckin(me, data);
    toast("تم حفظ القياس ✅");
    render();
    $("#p-goal").textContent = GOALS[me.goal] + " · الأسبوع " + S.weekNumber(me) + " من " + me.weeks;
  });
})();
