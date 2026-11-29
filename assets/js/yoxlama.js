/* Tapşırıq yoxlanışı: şəkilləri kiçildib serverə göndərir və nəticəni göstərir. */
(() => {
  "use strict";

  // Server yayımlananda ünvanını bura yaz (bax: server/README.md)
  const liveServer = "";
  const local = ["localhost", "127.0.0.1"].includes(location.hostname);
  const server = local ? "http://127.0.0.1:8787" : liveServer;

  const form = document.querySelector(".check-form");
  if (!form) return;
  const status = form.querySelector(".check-status");
  const submit = form.querySelector(".check-submit");
  const output = document.querySelector(".check-result");
  const inputs = [...form.querySelectorAll('input[type="file"]')];

  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const say = (text, isError) => {
    status.textContent = text;
    status.classList.toggle("is-error", Boolean(isError));
  };

  // Səhifə yalnız hesaba daxil olmuş şagirdlərə açılır
  const locked = document.querySelector(".check-locked");
  const lockedText = locked.querySelector(".check-locked-text");
  const lock = () => {
    lockedText.textContent = "Tapşırıq yoxlanışı yalnız qeydiyyatdan keçən şagirdlər üçündür.";
    locked.querySelector("a").hidden = false;
  };
  const unavailable = () => { lockedText.textContent = "Tapşırıq yoxlanışı hazırda onlayn istifadəyə verilməyib."; };
  Promise.resolve(window.RenaData?.request("me")).then(result => {
    if (!result?.user) return lock();
    locked.hidden = true;
    form.hidden = false;
  }).catch(error => (error.fromServer ? lock() : unavailable()));

  if (!server) {
    say("Yoxlama xidməti hazırlanır. Tezliklə istifadəyə veriləcək.");
    submit.disabled = true;
  }

  for (const input of inputs) {
    input.addEventListener("change", () => {
      const list = input.closest(".check-drop").querySelector(".check-thumbs");
      list.querySelectorAll("img").forEach(img => URL.revokeObjectURL(img.src));
      list.replaceChildren();
      const limit = Number(input.dataset.limit);
      if (input.files.length > limit) {
        input.value = "";
        say(`Bu hissəyə ən çox ${limit} şəkil seçmək olar.`, true);
        return;
      }
      for (const file of input.files) {
        const image = make("img");
        image.src = URL.createObjectURL(file);
        image.alt = file.name;
        list.append(image);
      }
      say("");
    });
  }

  // Uzun tərəfi 2000 pikselə qədər kiçildir; canvas şəkildəki məkan (EXIF) məlumatını da silir
  async function prepare(file) {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    const canvas = make("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return { type: "image/jpeg", data: canvas.toDataURL("image/jpeg", 0.85).split(",")[1] };
  }

  const labels = { correct: "Düzdür", wrong: "Səhvdir", blank: "Cavabsız", unclear: "Oxunmadı" };

  function render(result) {
    const summary = make("div", "check-summary");
    const score = make("p", "check-score", result.percent === null ? "—" : `${result.percent}%`);
    const counts = make("ul", "check-counts");
    for (const key of ["correct", "wrong", "blank", "unclear"]) {
      const item = make("li", `is-${key}`);
      item.append(make("b", "", String(result[key])), make("span", "", labels[key]));
      counts.append(item);
    }
    summary.append(score, counts);

    const list = make("ol", "check-list");
    for (const question of result.questions) {
      const item = make("li", `check-item is-${question.status}`);
      const head = make("div", "check-item-head");
      head.append(make("strong", "", `Sual ${question.number}`), make("span", "check-badge", labels[question.status]));
      const answers = make("dl", "check-answers");
      answers.append(make("dt", "", "Sənin cavabın"), make("dd", "", question.student_answer || "—"));
      answers.append(make("dt", "", "Düzgün cavab"), make("dd", "", question.correct_answer || "—"));
      item.append(head, make("p", "check-question", question.question), answers, make("p", "check-explanation", question.explanation));
      list.append(item);
    }

    const title = make("h2", "", "Nəticə");
    title.tabIndex = -1;
    output.replaceChildren(title, summary);
    if (result.advice) output.append(make("p", "check-advice", result.advice));
    output.append(list, make("p", "check-warning", "Nəticəni süni intellekt hazırlayıb və səhv ola bilər. Şübhə etdiyin sualı müəllimlə yoxla."));
    output.hidden = false;
    title.focus({ preventScroll: true });
    output.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const [questions, answers] = inputs.map(input => [...input.files]);
    if (!questions.length || !answers.length) return say("Həm sualların, həm də cavab vərəqinin şəklini seç.", true);
    const code = form.elements.code.value.trim();
    if (!code) return say("Sinif kodunu yaz.", true);
    if (!form.elements.consent.checked) return say("Davam etmək üçün razılıq qutusunu işarələ.", true);

    submit.disabled = true;
    output.hidden = true;
    say("Yoxlanılır… Bu, bir neçə dəqiqə çəkə bilər. Səhifəni bağlama.");
    try {
      let body;
      try {
        body = JSON.stringify({
          code,
          questions: await Promise.all(questions.map(prepare)),
          answers: await Promise.all(answers.map(prepare))
        });
      } catch {
        throw new Error("Şəkil açılmadı. JPG və ya PNG şəkil seç.");
      }
      let response;
      try {
        response = await fetch(`${server}/check`, { method: "POST", headers: { "content-type": "application/json" }, body });
      } catch {
        throw new Error("Serverə qoşulmaq alınmadı. İnterneti yoxla və yenidən cəhd et.");
      }
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !Array.isArray(result.questions)) throw new Error(result.error || "Yoxlama alınmadı.");
      say("");
      render(result);
    } catch (error) {
      say(error.message, true);
    } finally {
      submit.disabled = false;
    }
  });
})();
