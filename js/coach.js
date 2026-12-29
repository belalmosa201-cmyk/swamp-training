// ============================================================
//  Swamp Training — لوحة المدرب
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
  const CAT_LABEL = { train: "تدريب", nutrition: "تغذية", goal: "هدف", general: "عام" };

  const AUTH = "swamp.coach.auth";
  let cur = null;
  let q = "";

  let tt = null;
  function toast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(tt);
    tt = setTimeout(() => el.classList.remove("show"), 2600);
  }

  // ---------- البوابة ----------
  function showApp() {
    $("#c-gate").hidden = true;
    $("#c-app").hidden = false;
    $("#c-logout").hidden = false;
    document.body.classList.add("in-app");
    renderList();
  }
  function lock() {
    sessionStorage.removeItem(AUTH);
    $("#c-gate").hidden = false;
    $("#c-app").hidden = true;
    $("#c-logout").hidden = true;
    $("#c-list").innerHTML = "";
    cur = null;
    document.body.classList.remove("in-app");
  }

  $("#gate-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const pin = $("#c-pin").value.trim();
    const err = $("#gate-err");
    if (pin !== String(S.DB.coachPin)) {
      err.textContent = "الـ PIN غلط — الافتراضي 0000";
      err.hidden = false;
      return;
    }
    sessionStorage.setItem(AUTH, "1");
    showApp();
  });
  $("#c-logout").addEventListener("click", lock);

  $("#c-pin-btn").addEventListener("click", function () {
    var p = window.prompt("PIN جديد (4 أرقام):", "");
    if (p === null) return;
    if (!/^\d{4,6}$/.test(p)) { toast("لازم 4 أرقام على الأقل"); return; }
    S.DB.coachPin = p;
    S.save();
    toast("تم تغيير الـ PIN");
  });

  // فتح مباشر بالـ PIN (نفس الـ PIN المطلوب في الشاشة)
  const pinQ = new URLSearchParams(location.search).get("pin");
  if (pinQ && String(pinQ) === String(S.DB.coachPin)) sessionStorage.setItem(AUTH, "1");

  if (sessionStorage.getItem(AUTH)) showApp();

  // ---------- القائمة ----------
  function card(c) {
    const d = S.deltaWeight(c);
    const last = c.checkins[c.checkins.length - 1];
    const cls = d < 0 ? "down" : d > 0 ? "up" : "";
    return (
      '<article class="c-card" data-act="open" data-id="' + esc(c.id) + '" tabindex="0" role="button">' +
        '<div class="c-card-h">' +
          '<span class="avatar">' + esc(c.name.charAt(0)) + "</span>" +
          "<div><b>" + esc(c.name) + "</b><small>" + esc(c.code) + " · " + GOALS[c.goal] + " · " + c.weeks + " أسبوع</small></div>" +
        "</div>" +
        '<div class="c-card-stats">' +
          "<span><b>" + one(c.weight) + "</b> كجم</span>" +
          '<span class="' + cls + '">' + (d > 0 ? "+" : "") + one(d) + " كجم</span>" +
          "<span>التزام " + S.compliance(c) + "%</span>" +
        "</div>" +
        '<div class="c-card-f">' + (last ? "آخر قياس: " + last.date : "مفيش قياسات") + " · الأسبوع " + S.weekNumber(c) + "</div>" +
      "</article>"
    );
  }

  function renderList() {
    const list = S.DB.clients.filter((c) => {
      if (!q) return true;
      const s = (c.name + " " + c.code).toLowerCase();
      return s.indexOf(q.toLowerCase()) > -1;
    });
    $("#c-detail").hidden = true;
    $("#c-list").hidden = false;
    $("#c-list").innerHTML =
      '<div class="p-head"><h2>عملاؤك (' + list.length + ")</h2><p>اضغط على أي عميل عشان تعدّل خطته أو تكتب ملاحظة.</p></div>" +
      (list.length
        ? '<div class="c-grid">' + list.map(card).join("") + "</div>"
        : '<div class="p-card empty">مفيش عميل بالاسم ده. جرّب كلمة تانية أو ضيف عميل جديد.</div>');
  }

  // ---------- تفاصيل عميل ----------
  function mealsEditor(c) {
    const list = c.meals && c.meals.length ? c.meals : S.mealPlan(c);
    const t = c.targets || {};
    const rows = list.map((m, i) =>
      '<div class="ed-meal" data-i="' + i + '">' +
        '<input class="f-input" data-k="name" value="' + esc(m.name) + '" placeholder="اسم الوجبة" />' +
        '<input class="f-input grow" data-k="items" value="' + esc(m.items) + '" placeholder="المكونات" />' +
        '<input class="f-input num" data-k="kcal" type="number" value="' + (m.kcal || 0) + '" aria-label="سعرات" />' +
        '<input class="f-input num" data-k="p" type="number" value="' + (m.p || 0) + '" aria-label="بروتين" />' +
        '<button type="button" class="icon-btn" data-act="del-meal" aria-label="حذف">✕</button>' +
      "</div>"
    ).join("");

    return '<div class="p-card">' +
      '<div class="p-card-h"><h3>النظام الغذائي</h3>' +
        '<button type="button" class="btn btn-primary btn-sm" data-act="save-meals">حفظ النظام</button></div>' +
      '<div class="ed-targets">' +
        '<label class="fld"><span>سعرات</span><input class="f-input" data-t="kcal" type="number" value="' + (t.kcal || "") + '" placeholder="تلقائي" /></label>' +
        '<label class="fld"><span>بروتين (جم)</span><input class="f-input" data-t="p" type="number" value="' + (t.p || "") + '" placeholder="تلقائي" /></label>' +
        '<label class="fld"><span>كارب (جم)</span><input class="f-input" data-t="carb" type="number" value="' + (t.carb || "") + '" placeholder="تلقائي" /></label>' +
        '<label class="fld"><span>دهون (جم)</span><input class="f-input" data-t="fat" type="number" value="' + (t.fat || "") + '" placeholder="تلقائي" /></label>' +
      "</div>" +
      '<p class="p-hint">سيب السعرات فاضية لو عايز الحساب التلقائي من وزنه. لو حطيت رقم، هيظهر للعميل زي ما هو.</p>' +
      '<div class="ed-meals">' + rows + "</div>" +
      '<div class="ed-meals-actions">' +
        '<button type="button" class="btn btn-ghost btn-sm" data-act="add-meal">+ وجبة</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-act="reset-meals">الخطة الافتراضية</button>' +
      "</div>" +
    "</div>";
  }

  function renderDetail(id) {
    const c = S.byId(id);
    if (!c) return;
    cur = id;
    $("#c-list").hidden = true;
    const box = $("#c-detail");
    box.hidden = false;

    const pts = (c.checkins || []).map((k) => ({ date: k.date, value: k.weight }));
    const d = S.deltaWeight(c);
    const notes = (c.notes || []).slice().sort((a, b) => b.date.localeCompare(a.date));

    const days = (c.plan || []).map((day, i) => {
      const items = (day.items || []).map((it) =>
        '<div class="ed-item" data-id="' + esc(it.id) + '">' +
          '<input class="f-input" data-k="name" value="' + esc(it.name) + '" placeholder="اسم التمرين" />' +
          '<input class="f-input num" data-k="sets" type="number" min="1" max="10" value="' + it.sets + '" aria-label="مجموعات" />' +
          '<input class="f-input num" data-k="reps" value="' + esc(it.reps) + '" placeholder="10" aria-label="تكرارات" />' +
          '<button type="button" class="icon-btn" data-act="del-item" aria-label="حذف">✕</button>' +
        "</div>"
      ).join("");
      return (
        '<div class="ed-day" data-day="' + i + '" data-label="' + esc(day.label) + '">' +
          '<div class="ed-day-h">' +
            "<b>" + esc(day.label) + "</b>" +
            '<select class="f-input" data-k="type"><option value="train"' + (day.type === "train" ? " selected" : "") + '>تمرين</option><option value="rest"' + (day.type === "rest" ? " selected" : "") + ">راحة</option></select>" +
            '<input class="f-input grow" data-k="title" value="' + esc(day.title) + '" placeholder="عنوان اليوم" />' +
          "</div>" +
          '<div class="ed-items">' + items + "</div>" +
          '<button type="button" class="btn btn-ghost btn-sm" data-act="add-item" data-day="' + i + '">+ تمرين</button>' +
        "</div>"
      );
    }).join("");

    const rows = (c.checkins || []).slice().reverse().slice(0, 10).map((k) =>
      "<tr><td>" + k.date + "</td><td>" + one(k.weight) + "</td><td>" + (k.waist ? one(k.waist) : "—") + "</td><td>" + (k.energy || "—") + "</td><td>" + (k.adherence || "—") + "</td></tr>"
    ).join("");

    box.innerHTML =
      '<button type="button" class="btn btn-ghost btn-sm back" data-act="back">→ كل العملاء</button>' +

      '<div class="p-card c-detail-h">' +
        '<div class="c-detail-id"><span class="avatar big">' + esc(c.name.charAt(0)) + "</span>" +
          "<div><h2>" + esc(c.name) + "</h2><small>" + esc(c.code) + " · " + GOALS[c.goal] + " · " + c.weeks + " أسبوع · بدأ " + c.startDate + "</small></div></div>" +
        '<div class="tiles small">' +
          '<div class="tile"><span>الوزن</span><b>' + one(c.weight) + "</b></div>" +
          '<div class="tile"><span>الفرق</span><b class="' + (d < 0 ? "down" : d > 0 ? "up" : "") + '">' + (d > 0 ? "+" : "") + one(d) + "</b></div>" +
          '<div class="tile"><span>الالتزام</span><b>' + S.compliance(c) + "%</b></div>" +
          '<div class="tile"><span>الأسابيع</span><b>' + S.weekNumber(c) + "</b></div>" +
        "</div>" +
      "</div>" +

      '<div class="p-card chart-card">' + S.chartSVG(pts) + "</div>" +

      '<div class="p-card">' +
        '<div class="p-card-h"><h3>خطة الأسبوع</h3><button type="button" class="btn btn-primary btn-sm" data-act="save-plan">حفظ الخطة</button></div>' +
        '<div class="ed-days">' + days + "</div>" +
      "</div>" +

      mealsEditor(c) +

      '<div class="p-grid">' +
        '<div class="p-card">' +
          '<div class="p-card-h"><h3>ملاحظات للعميل</h3></div>' +
          '<div class="note-add">' +
            '<select class="f-input" id="note-cat"><option value="train">تدريب</option><option value="nutrition">تغذية</option><option value="goal">هدف</option><option value="general">عام</option></select>' +
            '<textarea class="f-input" id="note-text" rows="3" placeholder="مثلاً: زوّد 2.5 كجم على السكوات، وركّز على البروتين."></textarea>' +
            '<button type="button" class="btn btn-primary btn-sm" data-act="add-note">إضافة</button>' +
          "</div>" +
          '<div id="notes-list">' + (notes.length
            ? notes.map((n) => '<div class="note"><span class="note-date">' + n.date + " · " + CAT_LABEL[(n.cat || "general")] + "</span><p>" + esc(n.text) + "</p></div>").join("")
            : '<p class="p-hint">مفيش ملاحظات لسه.</p>') + "</div>" +
        "</div>" +

        '<div class="p-card">' +
          '<div class="p-card-h"><h3>ملاحظات العميل</h3><span class="pill">خاصة بك</span></div>' +
          ((c.privateNotes && c.privateNotes.length)
            ? c.privateNotes.slice().reverse().map((n) =>
                '<div class="note"><span class="note-date">' + n.date + " · " + esc(n.area) + "</span><p>" + esc(n.text) + "</p></div>"
              ).join("")
            : '<p class="p-hint">مفيش ملاحظات من العميل.</p>') +
        "</div>" +

        '<div class="p-card">' +
          '<div class="p-card-h"><h3>آخر القياسات</h3></div>' +
          (rows
            ? '<table class="mini-table"><thead><tr><th>التاريخ</th><th>وزن</th><th>وسط</th><th>طاقة</th><th>%</th></tr></thead><tbody>' + rows + "</tbody></table>"
            : '<p class="p-hint">مفيش قياسات لسه.</p>') +
          '<button type="button" class="btn btn-ghost btn-sm danger" data-act="delete" style="margin-top:14px">حذف العميل</button>' +
        "</div>" +
      "</div>";

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ---------- حفظ الخطة ----------
  function savePlan() {
    const c = S.byId(cur);
    if (!c) return;
    c.plan = $$(".ed-day").map((dayEl) => ({
      label: dayEl.dataset.label,
      type: dayEl.querySelector('[data-k="type"]').value,
      title: dayEl.querySelector('[data-k="title"]').value.trim() || "—",
      items: Array.from(dayEl.querySelectorAll(".ed-item"))
        .map((row) => ({
          id: row.dataset.id || "n" + Math.random().toString(36).slice(2, 7),
          name: row.querySelector('[data-k="name"]').value.trim(),
          sets: Number(row.querySelector('[data-k="sets"]').value) || 3,
          reps: row.querySelector('[data-k="reps"]').value.trim() || "10"
        }))
        .filter((i) => i.name)
    }));
    S.save();
    toast("تم حفظ الخطة ✅");
  }

  // ---------- الأحداث ----------
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act;

    if (act === "open") { renderDetail(b.dataset.id); return; }
    if (act === "back") { cur = null; renderList(); return; }
    if (act === "toggle-add") {
      const f = $("#add-form");
      f.hidden = !f.hidden;
      if (!f.hidden) f.querySelector('[name="name"]').focus();
      return;
    }
    if (act === "save-plan") { savePlan(); return; }

    if (act === "save-meals") {
      const c = S.byId(cur);
      if (!c) return;
      const t = {};
      $$("[data-t]").forEach((el) => { if (el.value !== "") t[el.dataset.t] = Number(el.value); });
      c.targets = Object.keys(t).length ? t : null;
      c.meals = $$(".ed-meal").map((row) => ({
        name: row.querySelector('[data-k="name"]').value.trim(),
        items: row.querySelector('[data-k="items"]').value.trim(),
        kcal: Number(row.querySelector('[data-k="kcal"]').value) || 0,
        p: Number(row.querySelector('[data-k="p"]').value) || 0
      })).filter((m) => m.name);
      S.save();
      toast("تم حفظ النظام الغذائي ✅");
      return;
    }

    if (act === "add-meal") {
      const wrap = document.querySelector(".ed-meals");
      if (!wrap) return;
      const row = document.createElement("div");
      row.className = "ed-meal";
      row.innerHTML =
        '<input class="f-input" data-k="name" placeholder="اسم الوجبة" />' +
        '<input class="f-input grow" data-k="items" placeholder="المكونات" />' +
        '<input class="f-input num" data-k="kcal" type="number" value="0" aria-label="سعرات" />' +
        '<input class="f-input num" data-k="p" type="number" value="0" aria-label="بروتين" />' +
        '<button type="button" class="icon-btn" data-act="del-meal" aria-label="حذف">✕</button>';
      wrap.appendChild(row);
      row.querySelector('[data-k="name"]').focus();
      return;
    }

    if (act === "del-meal") {
      const row = b.closest(".ed-meal");
      if (row) row.remove();
      return;
    }

    if (act === "reset-meals") {
      const c = S.byId(cur);
      if (!c) return;
      if (!window.confirm("ترجع للخطة الافتراضية؟ أي تعديلات هتتمسح.")) return;
      c.meals = [];
      c.targets = null;
      S.save();
      renderDetail(cur);
      toast("رجعنا للخطة الافتراضية");
      return;
    }

    if (act === "add-item") {
      const dayEl = b.closest(".ed-day");
      const wrap = dayEl.querySelector(".ed-items");
      const row = document.createElement("div");
      row.className = "ed-item";
      row.dataset.id = "n" + Math.random().toString(36).slice(2, 7);
      row.innerHTML =
        '<input class="f-input" data-k="name" placeholder="اسم التمرين" />' +
        '<input class="f-input num" data-k="sets" type="number" min="1" max="10" value="3" aria-label="مجموعات" />' +
        '<input class="f-input num" data-k="reps" value="10" aria-label="تكرارات" />' +
        '<button type="button" class="icon-btn" data-act="del-item" aria-label="حذف">✕</button>';
      wrap.appendChild(row);
      row.querySelector('[data-k="name"]').focus();
      return;
    }
    if (act === "del-item") {
      const row = b.closest(".ed-item");
      if (row) row.remove();
      return;
    }

    if (act === "add-note") {
      const ta = $("#note-text");
      const text = ta.value.trim();
      if (text.length < 3) { toast("اكتب ملاحظة أطول شوية"); return; }
      const c = S.byId(cur);
      const catEl = $("#note-cat");
c.notes.push({ date: S.todayISO(), text, cat: catEl ? catEl.value : "general" });
      S.save();
      const list = $("#notes-list");
      list.insertAdjacentHTML("afterbegin", '<div class="note"><span class="note-date">' + S.todayISO() + " · " + CAT_LABEL[catEl ? catEl.value : "general"] + "</span><p>" + esc(text) + "</p></div>");
      ta.value = "";
      toast("تمت إضافة الملاحظة");
      return;
    }

    if (act === "delete") {
      const c = S.byId(cur);
      if (!c) return;
      if (!window.confirm("متأكد إنك عايز تحذف «" + c.name + "»؟ البيانات هتتمسح نهائياً.")) return;
      S.removeClient(cur);
      cur = null;
      toast("تم حذف العميل");
      renderList();
      return;
    }

    if (act === "export") {
      const blob = new Blob([JSON.stringify(S.DB, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "swamp-backup-" + S.todayISO() + ".json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast("تم تصدير نسخة احتياطية");
      return;
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.matches(".c-card")) e.target.click();
  });

  // ---------- إضافة عميل ----------
  $("#add-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const name = f.name.value.trim();
    const code = f.code.value.trim();
    if (name.length < 3) { toast("اكتب اسم العميل"); return; }
    if (code.length < 4) { toast("الكود لازم 4 حروف/أرقام على الأقل"); return; }
    if (S.DB.clients.some((c) => c.code.toLowerCase() === code.toLowerCase())) {
      toast("الكود ده مستخدم بالفعل");
      return;
    }
    const c = S.addClient({
      name,
      code,
      pin: f.pin.value.trim() || "1234",
      sex: f.sex.value,
      age: Number(f.age.value),
      height: Number(f.height.value),
      weight: Number(f.weight.value),
      goal: f.goal.value,
      weeks: Number(f.weeks.value),
      tpl: f.tpl.value
    });
    f.reset();
    f.hidden = true;
    toast("تمت إضافة " + c.name);
    renderList();
  });

  // ---------- بحث ----------
  $("#c-search").addEventListener("input", (e) => {
    q = e.target.value.trim();
    if (cur) { cur = null; }
    renderList();
  });

  // ---------- استيراد ----------
  $("#c-import").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const data = JSON.parse(r.result);
        if (!data || !Array.isArray(data.clients)) throw new Error("bad");
        S.DB.clients = data.clients;
        S.DB.coachPin = data.coachPin || S.DB.coachPin;
        S.save();
        toast("تم استيراد " + data.clients.length + " عميل");
        renderList();
      } catch (err) {
        toast("الملف مش صحيح");
      }
      e.target.value = "";
    };
    r.readAsText(file);
  });
})();
