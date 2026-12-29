// ============================================================
//  Swamp Training — الأدوات الذكية (حاسبة السعرات + اختبار البرنامج)
// ============================================================
(function () {
  "use strict";

  const cfg = window.SWAMP || {};
  const wa = window.waLink || ((m) => "https://wa.me/" + cfg.whatsapp + "?text=" + encodeURIComponent(m));
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const num = (n) => Math.round(n).toLocaleString("en-US");

  /* ==========================================================
     ١) حاسبة السعرات والماكروز
     ========================================================== */
  const calc = $("#calc");
  if (calc) {
    const age = $("#age");
    const height = $("#height");
    const weight = $("#weight");
    const activity = $("#activity");
    const sexInputs = $$("input[name='sex']");
    const goalInputs = $$("input[name='goal']");

    const ACT = { 1.2: 1.2, 1.375: 1.375, 1.55: 1.55, 1.725: 1.725, 1.9: 1.9 };

    function compute() {
      const sex = ($("input[name='sex']:checked") || {}).value || "male";
      const goal = ($("input[name='goal']:checked") || {}).value || "cut";
      const a = parseFloat(age.value) || 0;
      const h = parseFloat(height.value) || 0;
      const w = parseFloat(weight.value) || 0;
      const act = ACT[parseFloat(activity.value)] || 1.375;

      if (a < 10 || a > 90 || h < 100 || h > 230 || w < 30 || w > 250) {
        calc.classList.add("invalid");
        return;
      }
      calc.classList.remove("invalid");

      // Mifflin-St Jeor
      const bmr = 10 * w + 6.25 * h - 5 * a + (sex === "male" ? 5 : -161);
      const tdee = bmr * act;
      const factor = goal === "cut" ? 0.8 : goal === "bulk" ? 1.12 : 1;
      let target = tdee * factor;

      // بروتين حسب الهدف، بحد أقصى 40% من السعرات
      const pPerKg = goal === "cut" ? 2.2 : goal === "bulk" ? 1.8 : 1.6;
      let protein = w * pPerKg;
      if (protein * 4 > target * 0.4) protein = (target * 0.4) / 4;

      const fat = (target * 0.27) / 9;
      let carbs = (target - protein * 4 - fat * 9) / 4;
      if (carbs < 0) carbs = 0;

      const water = w * 0.035;
      const steps = goal === "cut" ? 10000 : goal === "bulk" ? 7000 : 8000;

      // تقدير التغير في 12 أسبوع (7700 كالوري/كجم)
      const delta = ((target - tdee) * 7 * 12) / 7700;

      const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      set("r-target", num(target));
      set("r-bmr", num(bmr));
      set("r-tdee", num(tdee));
      set("r-protein", num(protein) + " جم");
      set("r-carbs", num(carbs) + " جم");
      set("r-fat", num(fat) + " جم");
      set("r-water", water.toFixed(1) + " لتر");
      set("r-steps", num(steps) + " خطوة");

      const pPct = (protein * 4) / target * 100;
      const cPct = (carbs * 4) / target * 100;
      const fPct = (fat * 9) / target * 100;
      const bar = (id, v) => { const el = document.getElementById(id); if (el) el.style.width = Math.max(0, v).toFixed(1) + "%"; };
      bar("bar-p", pPct);
      bar("bar-c", cPct);
      bar("bar-f", fPct);
      set("pct-p", Math.round(pPct) + "%");
      set("pct-c", Math.round(cPct) + "%");
      set("pct-f", Math.round(fPct) + "%");

      const dEl = $("#r-delta");
      if (dEl) {
        if (Math.abs(delta) < 0.4) {
          dEl.textContent = "ثبات تقريباً — وزنك هيفضل في نفس النطاق";
          dEl.dataset.state = "flat";
        } else if (delta < 0) {
          dEl.textContent = "≈ −" + Math.abs(delta).toFixed(1) + " كجم خلال 12 أسبوع";
          dEl.dataset.state = "down";
        } else {
          dEl.textContent = "≈ +" + delta.toFixed(1) + " كجم خلال 12 أسبوع";
          dEl.dataset.state = "up";
        }
      }

      // زر واتساب بنتيجة الحاسبة
      const cta = $("#calc-wa");
      if (cta) {
        const msg =
          "السلام عليكم 👋\nحسبت احتياجي من موقع Swamp Training:\n" +
          "هدف السعرات: " + num(target) + " كالوري/يوم\n" +
          "بروتين: " + num(protein) + " جم · كارب: " + num(carbs) + " جم · دهون: " + num(fat) + " جم\n" +
          "عايز خطة مبنية على الأرقام دي.";
        cta.setAttribute("href", wa(msg));
        cta.setAttribute("target", "_blank");
        cta.setAttribute("rel", "noopener");
      }

      const pulse = $("#r-target");
      if (pulse) {
        pulse.classList.remove("pulse");
        void pulse.offsetWidth;
        pulse.classList.add("pulse");
      }
    }

    [age, height, weight, activity].forEach((el) => {
      if (el) el.addEventListener("input", compute);
      if (el) el.addEventListener("change", compute);
    });
    sexInputs.concat(goalInputs).forEach((el) => el.addEventListener("change", compute));
    compute();
  }

  /* ==========================================================
     ٢) اختبار «أي برنامج يناسبك؟»
     ========================================================== */
  const quiz = $("#quiz");
  if (quiz) {
    const answers = { goal: null, exp: null, days: null, place: null };

    const PLANS = {
      start: {
        name: "أول مسكة",
        price: "1,450 ج.م · 6 أسابيع",
        reason:
          "عندك بداية من الصفر، وأول حاجة محتاجها مسكة على الأساسيات مش برنامج ضخم. «أول مسكة» بتديك 6 أسابيع واضحة، بتمارين قليلة ومتابعة قريبة — عشان تكمل بدل ما تبدأ من جديد.",
      },
      rise: {
        name: "الصعود",
        price: "2,950 ج.م · 12 أسبوع",
        reason:
          "عندك خبرة كافية تدخل على برنامج 12 أسبوع بتدرج محسوب وتعديل كل أسبوعين. ده اللي بيخليك تعمل فرق حقيقي بدل ما تلف في مكانك.",
      },
      grip: {
        name: "التمسّك",
        price: "5,400 ج.م · شهرياً",
        reason:
          "مستواك وأيامك تتحمل شغل أقرب لمتابعة يومية. «التمسّك» بيديك مكالمات أسبوعية وتعديل لحظي على التمرين والأكل — أقصى دعم ممكن.",
      },
    };

    const resultBox = $("#quiz-result");
    const placeholder = $("#quiz-placeholder");

    function pick() {
      const s = { start: 0, rise: 0, grip: 0 };
      if (answers.goal === "fat") s.start += 1;
      if (answers.goal === "health") s.start += 1;
      if (answers.goal === "muscle") s.grip += 1;
      if (answers.exp === "new") s.start += 3;
      if (answers.exp === "some") s.rise += 2;
      if (answers.exp === "exp") s.grip += 2;
      if (answers.days === "2") s.start += 2;
      if (answers.days === "3") s.rise += 1;
      if (answers.days === "4") s.grip += 1;
      if (answers.place === "home") s.start += 1;
      if (answers.place === "gym") s.rise += 1;

      let best = "start";
      let bestScore = -1;
      ["start", "rise", "grip"].forEach((k) => {
        if (s[k] > bestScore) { bestScore = s[k]; best = k; }
      });
      return best;
    }

    function render() {
      const done = Object.values(answers).every(Boolean);
      if (!done) return;
      const key = pick();
      const plan = PLANS[key];
      const el = (id) => document.getElementById(id);
      if (el("q-name")) el("q-name").textContent = plan.name;
      if (el("q-price")) el("q-price").textContent = plan.price;
      if (el("q-reason")) el("q-reason").textContent = plan.reason;
      if (el("q-cta")) {
        const msg =
          "السلام عليكم 👋\nعملت الاختبار على موقع Swamp Training وطلع لي «" + plan.name + "».\n" +
          "هدف: " + label("goal", answers.goal) + " · خبرة: " + label("exp", answers.exp) +
          " · أيام: " + label("days", answers.days) + " · مكان: " + label("place", answers.place) +
          "\nعايز أعرف خطوات البداية.";
        el("q-cta").setAttribute("href", wa(msg));
        el("q-cta").setAttribute("target", "_blank");
        el("q-cta").setAttribute("rel", "noopener");
      }
      if (resultBox) resultBox.hidden = false;
      if (placeholder) placeholder.hidden = true;
      if (resultBox) {
        resultBox.classList.remove("pop");
        void resultBox.offsetWidth;
        resultBox.classList.add("pop");
      }
    }

    function label(group, val) {
      const map = {
        goal: { fat: "خسارة دهون", muscle: "عضل وقوة", health: "لياقة وصحة" },
        exp: { new: "مبتدئ تماماً", some: "جربت ووقفت", exp: "متدرب من سنة+" },
        days: { "2": "يومين", "3": "3 أيام", "4": "4-5 أيام" },
        place: { gym: "جيم", home: "بيت", both: "الاتنين" },
      };
      return (map[group] && map[group][val]) || val;
    }

    $$("input", quiz).forEach((input) => {
      input.addEventListener("change", () => {
        const group = input.name.replace("q-", "");
        answers[group] = input.value;
        // تحديث شكل الاختيار
        $$("input[name='" + input.name + "']").forEach((i) => {
          const lab = i.closest(".quiz-opt");
          if (lab) lab.classList.toggle("picked", i.checked);
        });
        render();
      });
    });

    const reset = $("#quiz-reset");
    if (reset) {
      reset.addEventListener("click", () => {
        answers.goal = answers.exp = answers.days = answers.place = null;
        $$("input", quiz).forEach((i) => { i.checked = false; });
        $$(".quiz-opt", quiz).forEach((l) => l.classList.remove("picked"));
        if (resultBox) resultBox.hidden = true;
        if (placeholder) placeholder.hidden = false;
        quiz.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }
  }
})();
