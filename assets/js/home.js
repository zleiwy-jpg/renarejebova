/* Ana səhifə: "Günün məsələsi" və "Düstur lövhəsi" */
(() => {
  "use strict";

  // Yeni məsələ əlavə etmək üçün siyahıya bir sətir yaz: answer yalnız ədəd olmalıdır.
  const problems = [
    { grade: "5–6-cı sinif", question: "Qiyməti 80 manat olan çanta 25% ucuzlaşdı. Yeni qiyməti neçə manatdır?", answer: 60, hint: "Əvvəlcə 80-in 25%-ni tap.", solution: "80 · 25 / 100 = 20 manat endirimdir. 80 − 20 = 60 manat." },
    { grade: "7-ci sinif", question: "Bir ədədin 3 misli ilə 7-nin cəmi 31-ə bərabərdir. Bu ədədi tap.", answer: 8, hint: "Ədədi x ilə işarə edib tənlik qur.", solution: "3x + 7 = 31, 3x = 24, x = 8." },
    { grade: "8-ci sinif", question: "Katetləri 9 sm və 12 sm olan düzbucaqlı üçbucağın hipotenuzu neçə santimetrdir?", answer: 15, hint: "Pifaqor teoremini xatırla.", solution: "c² = 9² + 12² = 81 + 144 = 225, c = 15 sm." },
    { grade: "5–6-cı sinif", question: "Sinifdəki 30 şagirdin 3/5 hissəsi qızdır. Sinifdə neçə oğlan var?", answer: 12, hint: "Əvvəlcə qızların sayını tap.", solution: "30 · 3/5 = 18 qız. 30 − 18 = 12 oğlan." },
    { grade: "7-ci sinif", question: "Düzbucaqlının perimetri 34 sm-dir, uzunluğu enindən 3 sm böyükdür. Sahəsi neçə sm²-dir?", answer: 70, hint: "Uzunluqla enin cəmi perimetrin yarısıdır.", solution: "a + b = 17 və a − b = 3 olduğundan a = 10, b = 7. S = 10 · 7 = 70 sm²." },
    { grade: "6-cı sinif", question: "1-dən 50-yə qədər bütün natural ədədlərin cəmi neçədir?", answer: 1275, hint: "Ədədləri cütləşdir: 1 + 50, 2 + 49, …", solution: "25 cüt var, hər birinin cəmi 51-dir: 25 · 51 = 1275." },
    { grade: "8-ci sinif", question: "x² − 9x + 20 = 0 tənliyinin böyük kökünü tap.", answer: 5, hint: "Viyet teoremi: köklərin cəmi 9, hasili 20-dir.", solution: "Cəmi 9, hasili 20 olan ədədlər 4 və 5-dir. Böyük kök 5." },
    { grade: "7-ci sinif", question: "Üçbucağın bucaqları 2 : 3 : 4 nisbətindədir. Ən böyük bucaq neçə dərəcədir?", answer: 80, hint: "Üçbucağın bucaqları cəmi 180°-dir.", solution: "2k + 3k + 4k = 180, k = 20. Ən böyük bucaq 4 · 20 = 80°." },
    { grade: "6-cı sinif", question: "Bir ədədin 40%-i 36-ya bərabərdir. Bu ədədi tap.", answer: 90, hint: "40% = 0,4.", solution: "x · 0,4 = 36, x = 36 : 0,4 = 90." },
    { grade: "5–6-cı sinif", question: "Ardıcıl üç natural ədədin cəmi 72-dir. Ən böyük ədəd neçədir?", answer: 25, hint: "Ortadakı ədəd cəmin üçdə biridir.", solution: "72 : 3 = 24 ortadakıdır. Ədədlər 23, 24, 25; ən böyüyü 25." },
    { grade: "9-cu sinif", question: "2, 5, 10, 17, 26, … ardıcıllığında növbəti ədəd hansıdır?", answer: 37, hint: "Qonşu ədədlərin fərqinə bax.", solution: "Fərqlər 3, 5, 7, 9-dur, növbəti fərq 11. 26 + 11 = 37." },
    { grade: "8-ci sinif", question: "f(x) = 2x − 5 funksiyasında f(x) = 11 olarsa, x neçədir?", answer: 8, hint: "2x − 5 = 11 tənliyini həll et.", solution: "2x = 16, x = 8." },
    { grade: "5–6-cı sinif", question: "60 km/saat sürətlə gedən avtomobil 2 saat 30 dəqiqədə neçə kilometr yol gedər?", answer: 150, hint: "2 saat 30 dəqiqə = 2,5 saat.", solution: "s = v · t = 60 · 2,5 = 150 km." },
    { grade: "9–11-ci sinif", question: "log₂8 + log₂4 ifadəsinin qiymətini tap.", answer: 5, hint: "2-nin neçənci qüvvəti 8-dir?", solution: "log₂8 = 3, log₂4 = 2. Cəmi 5." }
  ];

  const daily = document.querySelector(".daily");
  if (daily) {
    const find = selector => daily.querySelector(selector);
    const form = find(".daily-form");
    const input = find("#daily-answer");
    const result = find(".daily-result");
    const today = new Date();
    // Hər yeniləmədə başqa məsələ: hamısı bir dəfə göstərilməmiş heç biri təkrarlanmır.
    const queueKey = "rena-daily-queue";
    const takeNext = previous => {
      let saved = {};
      try { saved = JSON.parse(localStorage.getItem(queueKey)) || {}; } catch {}
      const last = previous ?? saved.last;
      let queue = Array.isArray(saved.queue) ? saved.queue.filter(i => Number.isInteger(i) && i >= 0 && i < problems.length) : [];
      if (!queue.length) {
        queue = problems.map((_, i) => i);
        for (let i = queue.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [queue[i], queue[j]] = [queue[j], queue[i]];
        }
        if (queue[0] === last) queue.push(queue.shift());
      }
      const next = queue.shift();
      try { localStorage.setItem(queueKey, JSON.stringify({ queue, last: next })); } catch {}
      return next;
    };
    let index = takeNext();
    const months = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avqust", "sentyabr", "oktyabr", "noyabr", "dekabr"];
    find(".daily-date").textContent = `${today.getDate()} ${months[today.getMonth()]}`;

    const show = () => {
      const problem = problems[index];
      find(".daily-grade").textContent = problem.grade;
      find(".daily-question").textContent = problem.question;
      find(".daily-hint p").textContent = problem.hint;
      find(".daily-solution p").textContent = problem.solution;
      daily.querySelectorAll("details").forEach(item => { item.open = false; });
      find(".daily-solution").hidden = true; // cavab yazılana qədər gizlidir
      input.value = "";
      result.textContent = "";
      result.className = "daily-result";
    };

    form.addEventListener("submit", event => {
      event.preventDefault();
      const text = input.value.trim().replace(",", ".").replace("−", "-");
      const value = Number(text);
      const valid = text !== "" && Number.isFinite(value);
      const correct = valid && Math.abs(value - problems[index].answer) < 1e-9;
      if (valid) find(".daily-solution").hidden = false;
      result.className = `daily-result ${correct ? "is-correct" : "is-wrong"}`;
      result.textContent = !valid
        ? "Cavabı rəqəmlə yaz."
        : correct ? "Düzdür, əla!" : "Hələ düz deyil. İpucuna bax və yenidən yoxla.";
    });

    find(".daily-next").addEventListener("click", () => {
      index = takeNext(index);
      find(".daily-date").textContent = "Əlavə məşq";
      show();
    });

    show();
  }

  const formulas = document.querySelector(".formulas");
  formulas?.querySelector(".formulas-tabs").addEventListener("click", event => {
    const button = event.target.closest("button[data-sheet]");
    if (!button) return;
    formulas.querySelectorAll(".formulas-tabs button").forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    formulas.querySelectorAll(".formulas-list").forEach(list => { list.hidden = list.dataset.sheet !== button.dataset.sheet; });
  });
})();
