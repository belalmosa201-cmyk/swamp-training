// ============================================================
//  Swamp Training — طبقة البيانات (متجر محلي جاهز للترقية لـ Supabase)
// ============================================================
(function () {
  "use strict";

  const KEY = "swamp.portal.v2";
  const SESSION = "swamp.session.v2";

  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const todayISO = () => iso(new Date());
  const daysAgoISO = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
  const parseISO = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const DAYS = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
  // getDay(): 0=الأحد … 6=السبت  →  نبدأ الأسبوع بالسبت
  const dayIndex = (date) => (parseISO(date).getDay() + 1) % 7;

  // ---------- قوالب الخطط ----------
  const TPL = {
    gym3: {
      name: "3 أيام جيم",
      days: [
        { type: "train", title: "دفع + كتف", items: [
          { name: "بنش بريس بار", sets: 4, reps: "8" },
          { name: "كتف أمامي دمبل", sets: 3, reps: "10" },
          { name: "ترايسبس كابل", sets: 3, reps: "12" },
          { name: "بلانك", sets: 3, reps: "45 ث" }
        ]},
        { type: "rest", title: "راحة / مشي 30 دقيقة", items: [] },
        { type: "train", title: "سحب + ظهر", items: [
          { name: "سحب أرضي", sets: 4, reps: "10" },
          { name: "ديدليفت", sets: 3, reps: "6" },
          { name: "سحب علوي", sets: 3, reps: "10" },
          { name: "بايسبس بار", sets: 3, reps: "12" }
        ]},
        { type: "rest", title: "راحة", items: [] },
        { type: "train", title: "رجل + كور", items: [
          { name: "سكوات", sets: 4, reps: "8" },
          { name: "رجل أمامية", sets: 3, reps: "10" },
          { name: "رجل خلفية", sets: 3, reps: "12" },
          { name: "سمانة واقف", sets: 4, reps: "15" }
        ]},
        { type: "rest", title: "راحة نشطة", items: [] },
        { type: "rest", title: "راحة", items: [] }
      ]
    },
    home3: {
      name: "3 أيام بيت",
      days: [
        { type: "train", title: "جسم كامل A", items: [
          { name: "سكوات دمبل", sets: 4, reps: "12" },
          { name: "ضغط أرضي", sets: 4, reps: "10" },
          { name: "سحب دمبل", sets: 3, reps: "12" },
          { name: "بلانك", sets: 3, reps: "40 ث" }
        ]},
        { type: "rest", title: "مشي 30 دقيقة", items: [] },
        { type: "train", title: "جسم كامل B", items: [
          { name: "لانجز", sets: 3, reps: "12" },
          { name: "ضغط كتف دمبل", sets: 3, reps: "10" },
          { name: "بريدج", sets: 3, reps: "15" },
          { name: "كرانش", sets: 3, reps: "20" }
        ]},
        { type: "rest", title: "راحة", items: [] },
        { type: "train", title: "كارديو + كور", items: [
          { name: "جري / مشي سريع", sets: 1, reps: "25 د" },
          { name: "بيربي", sets: 3, reps: "10" },
          { name: "بطن جانبي", sets: 3, reps: "15" }
        ]},
        { type: "rest", title: "راحة", items: [] },
        { type: "rest", title: "راحة", items: [] }
      ]
    },
    gym4: {
      name: "4 أيام جيم",
      days: [
        { type: "train", title: "علوي A", items: [
          { name: "بنش بريس", sets: 4, reps: "6-8" },
          { name: "سحب علوي", sets: 4, reps: "8" },
          { name: "كتف جانبي", sets: 3, reps: "12" },
          { name: "بايسبس + ترايسبس", sets: 3, reps: "12" }
        ]},
        { type: "train", title: "سفلي A", items: [
          { name: "سكوات", sets: 4, reps: "6" },
          { name: "رجل أمامية", sets: 3, reps: "10" },
          { name: "سمانة", sets: 4, reps: "15" }
        ]},
        { type: "rest", title: "راحة", items: [] },
        { type: "train", title: "علوي B", items: [
          { name: "كتف أمامي بار", sets: 4, reps: "8" },
          { name: "سحب أرضي", sets: 4, reps: "8" },
          { name: "ضغط مائل دمبل", sets: 3, reps: "10" }
        ]},
        { type: "train", title: "سفلي B", items: [
          { name: "ديدليفت روماني", sets: 4, reps: "8" },
          { name: "رجل خلفية", sets: 3, reps: "12" },
          { name: "بلانك", sets: 3, reps: "45 ث" }
        ]},
        { type: "rest", title: "راحة", items: [] },
        { type: "rest", title: "راحة", items: [] }
      ]
    }
  };

  function clonePlan(tplKey) {
    const t = TPL[tplKey] || TPL.gym3;
    return t.days.map((d, i) => ({
      label: DAYS[i],
      type: d.type,
      title: d.title,
      items: d.items.map((it, j) => ({ id: "x" + i + "_" + j, name: it.name, sets: it.sets, reps: it.reps }))
    }));
  }

  // لفّ الأيام بحيث يبدأ العميل التجريبي على يوم تمرين
  function rotatePlan(plan) {
    const firstTrain = plan.findIndex((d) => d.type === "train");
    if (firstTrain < 0) return plan;
    const shift = (dayIndex(todayISO()) - firstTrain + 7) % 7;
    if (!shift) return plan;
    const rotated = plan.map((_, i) => plan[(i - shift + 7) % 7]);
    return rotated.map((d, i) => Object.assign({}, d, { label: DAYS[i] }));
  }

  function makeClient(o) {
    return {
      id: o.id || "c" + Math.random().toString(36).slice(2, 8),
      name: o.name,
      code: o.code,
      pin: o.pin || "1234",
      sex: o.sex || "m",
      age: o.age || 28,
      height: o.height || 175,
      weight: o.weight || 80,
      activity: o.activity || 1.375,
      goal: o.goal || "cut",
      weeks: o.weeks || 12,
      startDate: o.startDate || todayISO(),
      tpl: o.tpl || "gym3",
      plan: o.plan || clonePlan(o.tpl || "gym3"),
      logs: o.logs || {},
      checkins: o.checkins || [],
      notes: o.notes || [],
      videos: o.videos || [],
      meals: o.meals || [],
      targets: o.targets || null,
      createdAt: Date.now()
    };
  }

  // ---------- بيانات تجريبية ----------
  function seed() {
    const a = makeClient({ name: "أحمد محمود", code: "SW-1024", pin: "1234", sex: "m", age: 29, height: 178, weight: 92, goal: "cut", weeks: 16, tpl: "gym3", startDate: daysAgoISO(56) });
    const b = makeClient({ name: "منة عبد الله", code: "SW-2048", pin: "1234", sex: "f", age: 34, height: 164, weight: 71, goal: "maintain", weeks: 12, tpl: "home3", startDate: daysAgoISO(35) });
    a.plan = rotatePlan(a.plan);
    b.plan = rotatePlan(b.plan);

    const wa = [92, 91.4, 90.8, 90.6, 90.1, 89.4, 89.0, 88.6, 88.2];
    wa.forEach((w, i) => {
      const d = daysAgoISO((wa.length - 1 - i) * 7);
      a.checkins.push({ date: d, weight: w, waist: 96 - i, energy: 3 + (i % 2), adherence: 60 + i * 4, note: i === 3 ? "الأسبوع ده كان صعب في الشغل بس كملت." : "" });
    });
    a.notes.push({ date: daysAgoISO(3), text: "زيد 2.5 كجم على السكوات الأسبوع الجاي. البروتين ناقص يومين — ركّز على وجبة الصبح." });
    a.notes.push({ date: daysAgoISO(10), text: "تقدم ممتاز في الالتزام. الفورم في الديدليفت اتظبط." });

    const wb = [71, 70.6, 70.8, 70.2, 70.0, 69.7];
    wb.forEach((w, i) => {
      const d = daysAgoISO((wb.length - 1 - i) * 7);
      b.checkins.push({ date: d, weight: w, waist: 78 - i * 0.6, energy: 4, adherence: 70 + i * 4, note: "" });
    });
    b.notes.push({ date: daysAgoISO(2), text: "مقاس الوسط نزل 3 سم — كمّلي بنفس الشكل. المية 2.5 لتر يومياً." });

    // تسجيل تمرين امبارح
    const y = daysAgoISO(1);
    a.logs[y] = { workout: true, water: 6, meals: [true, true, false, true], note: "" };

    return { version: 2, clients: [a, b], coachPin: "0000", currentClientId: null };
  }

  let DB;
  try {
    DB = JSON.parse(localStorage.getItem(KEY) || "null");
  } catch (e) { DB = null; }
  if (!DB || !DB.clients) DB = seed();

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { /* ignore */ }
  }
  save();

  // ---------- جلسة ----------
  function getSession() {
    try { return JSON.parse(localStorage.getItem(SESSION) || "null"); } catch (e) { return null; }
  }
  function setSession(v) {
    if (v) localStorage.setItem(SESSION, JSON.stringify(v));
    else localStorage.removeItem(SESSION);
  }

  // ---------- عمليات ----------
  function findClient(code, pin) {
    const c = DB.clients.find((x) => x.code.toLowerCase() === String(code || "").trim().toLowerCase() && String(x.pin) === String(pin));
    return c || null;
  }
  function byId(id) { return DB.clients.find((c) => c.id === id) || null; }

  function logFor(c, date) {
    if (!c.logs[date]) c.logs[date] = { workout: false, water: 0, meals: [false, false, false, false], note: "" };
    return c.logs[date];
  }

  function addCheckin(c, data) {
    const date = data.date || todayISO();
    const existing = c.checkins.find((k) => k.date === date);
    const row = {
      date,
      weight: Number(data.weight) || c.weight,
      waist: Number(data.waist) || 0,
      energy: Number(data.energy) || 3,
      adherence: Number(data.adherence) || 0,
      note: data.note || ""
    };
    if (existing) Object.assign(existing, row); else c.checkins.push(row);
    c.checkins.sort((x, y) => x.date.localeCompare(y.date));
    c.weight = row.weight;
    save();
  }

  function nutrition(c) {
    const w = c.weight, h = c.height, a = c.age;
    const bmr = 10 * w + 6.25 * h - 5 * a + (c.sex === "m" ? 5 : -161);
    const tdee = bmr * (c.activity || 1.375);
    const f = c.goal === "cut" ? 0.8 : c.goal === "bulk" ? 1.12 : 1;
    let kcal = Math.round(tdee * f);
    let p = Math.round(w * (c.goal === "cut" ? 2.2 : c.goal === "bulk" ? 1.8 : 1.6));
    if (p * 4 > kcal * 0.4) p = Math.round((kcal * 0.4) / 4);
    let fat = Math.round((kcal * 0.27) / 9);
    let carb = Math.max(0, Math.round((kcal - p * 4 - fat * 9) / 4));
    const t = c.targets;
    if (t && Number(t.kcal) > 0) {
      kcal = Number(t.kcal);
      p = Number(t.p) || p;
      carb = Number(t.carb) || carb;
      fat = Number(t.fat) || fat;
    }
    return { kcal, p, carb, fat, water: +(w * 0.035).toFixed(1), tdee: Math.round(tdee), bmr: Math.round(bmr) };
  }

  function weekNumber(c) {
    const start = parseISO(c.startDate).getTime();
    const now = parseISO(todayISO()).getTime();
    return Math.max(1, Math.floor((now - start) / 86400000 / 7) + 1);
  }

  function currentDayPlan(c) {
    return c.plan[dayIndex(todayISO())];
  }

  function streak(c) {
    let n = 0;
    for (let i = 0; i < 60; i++) {
      const d = daysAgoISO(i);
      const l = c.logs[d];
      const done = l && (l.workout || (l.meals || []).some(Boolean) || l.water >= 4);
      const hasCheck = c.checkins.some((k) => k.date === d);
      if (done || hasCheck) n++; else break;
    }
    return n;
  }

  function firstWeight(c) { return c.checkins.length ? c.checkins[0].weight : c.weight; }
  function deltaWeight(c) { return +(c.weight - firstWeight(c)).toFixed(1); }

  function compliance(c) {
    const start = parseISO(c.startDate).getTime();
    const total = Math.max(1, Math.floor((Date.now() - start) / 86400000));
    const trained = Object.keys(c.logs).filter((d) => c.logs[d].workout).length;
    return Math.min(100, Math.round((trained / Math.max(1, total * 0.45)) * 100));
  }

  function chartSVG(points, opts) {
    const o = Object.assign({ w: 640, h: 220, pad: 30 }, opts || {});
    if (!points.length) return '<p class="chart-empty">مفيش بيانات لسه — أول قياس هيظهر هنا.</p>';
    const vals = points.map((p) => p.value);
    let min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
    if (max - min < 1) { max += 1; min -= 1; }
    const span = max - min;
    const innerW = o.w - o.pad * 2, innerH = o.h - o.pad * 2 - 14;
    const x = (i) => o.pad + (points.length === 1 ? innerW / 2 : (i * innerW) / (points.length - 1));
    const y = (v) => o.pad + 8 + innerH - ((v - min) / span) * innerH;
    let line = "", area = "";
    points.forEach((p, i) => {
      const px = x(i), py = y(p.value);
      line += (i ? "L" : "M") + px.toFixed(1) + " " + py.toFixed(1) + " ";
      area += (i ? "L" : "M") + px.toFixed(1) + " " + py.toFixed(1) + " ";
    });
    area += "L" + x(points.length - 1).toFixed(1) + " " + (o.pad + 8 + innerH) + " L" + x(0).toFixed(1) + " " + (o.pad + 8 + innerH) + " Z";

    let grid = "";
    for (let g = 0; g <= 3; g++) {
      const gy = o.pad + 8 + (innerH * g) / 3;
      grid += '<line x1="' + o.pad + '" y1="' + gy + '" x2="' + (o.w - o.pad) + '" y2="' + gy + '" class="grid"/>';
    }
    let dots = "";
    points.forEach((p, i) => {
      const last = i === points.length - 1;
      dots += '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(p.value).toFixed(1) + '" r="' + (last ? 5 : 3) + '" class="dot' + (last ? " last" : "") + '"/>';
    });
    const fmt = (d) => { const p = parseISO(d); return p.getDate() + "/" + (p.getMonth() + 1); };
    return (
      '<svg class="chart" viewBox="0 0 ' + o.w + " " + o.h + '" preserveAspectRatio="none" role="img" aria-label="رسم بياني للتقدم">' +
      '<defs><linearGradient id="gA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0e7c6b" stop-opacity=".28"/><stop offset="1" stop-color="#0e7c6b" stop-opacity="0"/></linearGradient></defs>' +
      grid +
      '<path d="' + area + '" fill="url(#gA)"/>' +
      '<path d="' + line + '" class="line"/>' +
      dots +
      '<text x="' + (o.w - o.pad) + '" y="' + (o.h - 6) + '" class="lbl" text-anchor="end">' + fmt(points[points.length - 1].date) + "</text>" +
      '<text x="' + o.pad + '" y="' + (o.h - 6) + '" class="lbl">' + fmt(points[0].date) + "</text>" +
      "</svg>"
    );
  }


  // ---------- خطط الوجبات ----------
  const MEAL_PLANS = {
    cut: [
      { name: "فطار", items: "3 بيض + توست أسمر + جبنة قريش", kcal: 480, p: 35 },
      { name: "سناك", items: "زبادي يوناني + تفاحة", kcal: 220, p: 18 },
      { name: "غدا", items: "150 جم فراخ مشوية + رز مسلوق + سلطة", kcal: 650, p: 50 },
      { name: "عشا", items: "سمك أو تونة + خضار سوتيه", kcal: 500, p: 40 }
    ],
    maintain: [
      { name: "فطار", items: "بيض + فول + خبز بلدي", kcal: 550, p: 28 },
      { name: "سناك", items: "فاكهة + حفنة مكسرات", kcal: 300, p: 8 },
      { name: "غدا", items: "200 جم فراخ + أرز + خضار", kcal: 700, p: 45 },
      { name: "عشا", items: "جبنة قريش + خضار + توست", kcal: 450, p: 30 },
      { name: "سناك 2", items: "زبادي + عسل", kcal: 200, p: 15 }
    ],
    bulk: [
      { name: "فطار", items: "شوفان + لبن + موز + زبدة فستق", kcal: 700, p: 30 },
      { name: "سناك", items: "ساندويتش تونة + عصير", kcal: 450, p: 30 },
      { name: "غدا", items: "200 جم لحمة + بطاطس + سلطة", kcal: 850, p: 55 },
      { name: "عشا", items: "4 بيض + جبنة + خبز", kcal: 600, p: 40 },
      { name: "سناك 2", items: "مكسرات + لبن", kcal: 250, p: 12 }
    ]
  };

  window.Store = {
    DB, save, TPL, DAYS,
    todayISO, daysAgoISO, iso, parseISO, dayIndex,
    getSession, setSession, findClient, byId,
    logFor, addCheckin, nutrition, weekNumber, currentDayPlan, streak,
    deltaWeight, firstWeight, compliance, chartSVG,
    makeClient, clonePlan, mealPlan: (c) => (c && c.meals && c.meals.length ? c.meals : MEAL_PLANS[(c && c.goal) || "cut"] || MEAL_PLANS.cut), addClient: (o) => { const c = makeClient(o); DB.clients.push(c); save(); return c; },
    removeClient: (id) => { DB.clients = DB.clients.filter((c) => c.id !== id); save(); },
    reset: () => { DB = seed(); save(); }
  };
})();
