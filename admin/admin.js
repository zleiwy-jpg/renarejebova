(() => {
  "use strict";

  const API = "../api/index.php";
  const $ = id => document.getElementById(id);
  const kinds = { rules: "Qaydalar", tests: "Test Bankı" };
  const levels = { "middle-school": "Orta məktəb", abituriyent: "Abituriyent" };

  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (value === undefined || value === null || value === false) continue;
      if (key === "text") node.textContent = value;
      else if (key === "class") node.className = value;
      else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value === true ? "" : value);
    }
    node.append(...children.flat().filter(child => child !== null && child !== undefined && child !== false));
    return node;
  }

  async function api(action, data) {
    const options = { cache: "no-store" };
    if (data !== undefined) {
      options.method = "POST";
      options.headers = { "X-Rena": "1" };
      if (data instanceof FormData) options.body = data;
      else {
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(data);
      }
    }
    let result;
    try {
      result = await (await fetch(`${API}?action=${action}`, options)).json();
    } catch (error) {
      throw new Error("Serverlə əlaqə yoxdur. XAMPP-da Apache işləyirmi? Paneli http://localhost ünvanından açın.");
    }
    if (!result.ok) {
      if (result.error === "Admin girişi tələb olunur.") location.reload();
      throw new Error(result.error);
    }
    return result;
  }

  function notify(text, bad) {
    const box = $("notice");
    box.textContent = text;
    box.className = bad ? "notice bad" : "notice";
    box.hidden = false;
    clearTimeout(notify.timer);
    notify.timer = setTimeout(() => { box.hidden = true; }, 3500);
  }

  const date = iso => iso ? new Date(iso).toLocaleString("az-AZ", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";
  const person = (name, sub) => el("div", {}, name, sub ? el("small", { text: sub }) : null);
  const tag = (text, tone) => el("span", { class: `tag ${tone || ""}`, text });
  const button = (text, onclick, cls = "btn") => el("button", { type: "button", class: cls, text, onclick });
  const action = (text, onclick, danger) => button(text, onclick, danger ? "link danger" : "link");
  const stat = (label, value) => el("div", { class: "stat" }, el("span", { text: label }), el("strong", { text: String(value) }));

  function table(headers, rows, emptyText = "Hələ məlumat yoxdur.") {
    if (!rows.length) return el("div", { class: "empty", text: emptyText });
    return el("table", {},
      el("thead", {}, el("tr", {}, headers.map(text => el("th", { text })))),
      el("tbody", {}, rows.map(cells => el("tr", {}, cells.map((cell, index) =>
        el("td", { class: headers[index] === "" ? "actions" : null }, cell))))));
  }

  /* ---------- Dialoq pəncərəsi ---------- */
  let submitDialog = null;

  function openDialog(title, body, submit, submitText = "Yadda saxla") {
    $("dialogTitle").textContent = title;
    $("dialogBody").replaceChildren(...body);
    $("dialogSubmit").textContent = submitText;
    $("dialogError").textContent = "";
    submitDialog = submit;
    $("dialog").showModal();
  }

  $("dialogCancel").addEventListener("click", () => $("dialog").close());
  $("dialogForm").addEventListener("submit", async event => {
    event.preventDefault();
    const submit = $("dialogSubmit");
    submit.disabled = true;
    try {
      await submitDialog(new FormData($("dialogForm")));
      $("dialog").close();
      await render();
      notify("Yadda saxlanıldı.");
    } catch (error) {
      $("dialogError").textContent = error.message;
    } finally {
      submit.disabled = false;
    }
  });

  const confirmDelete = (text, run) => openDialog("Silinsin?", [el("p", { text })], run, "Sil");
  const field = (label, name, props = {}) => el("label", {}, label, el("input", { name, ...props }));
  const select = (label, name, options, value) => {
    const node = el("select", { name }, Object.entries(options).map(([key, text]) => el("option", { value: key, text })));
    if (value) node.value = value;
    return label ? el("label", {}, label, node) : node;
  };

  function search(placeholder, redraw) {
    return el("input", { type: "search", placeholder, "aria-label": placeholder, oninput: redraw });
  }

  const found = (input, ...values) => values.join(" ").toLocaleLowerCase("az").includes(input.value.trim().toLocaleLowerCase("az"));

  function csv(filename, rows) {
    // =, +, -, @ ilə başlayan xanalar Excel-də düstur kimi işləməsin
    const cell = value => `"${String(value ?? "").replace(/^[=+\-@\t]/, "'$&").replace(/"/g, '""')}"`;
    const blob = new Blob(["﻿" + rows.map(row => row.map(cell).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const link = el("a", { href: URL.createObjectURL(blob), download: filename });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  /* ---------- Bölmələr ---------- */
  const views = {
    overview: ["İcmal", async () => {
      const { totals, days, pages } = await api("admin.overview");
      return [[], [
        el("div", { class: "stats" },
          stat("Qeydiyyatlı istifadəçi", totals.users),
          stat("Bu gün ziyarətçi", totals.visitorsToday),
          stat("Son 7 gündə ziyarətçi", totals.visitorsWeek),
          stat("Sınaq nəticəsi", totals.exams),
          stat("Orta sınaq balı", totals.exams ? `${totals.average}%` : "—")),
        el("div", { class: "panel table" }, el("h2", { text: "Son 7 gün" }),
          table(["Tarix", "Ziyarətçi", "Baxış", "Qeydiyyat", "Sınaq"],
            [...days].reverse().map(day => [day.day.split("-").reverse().join("."), day.visitors, day.views, day.users, day.exams].map(String)))),
        el("div", { class: "panel table" }, el("h2", { text: "Ən çox açılan səhifələr (7 gün)" }),
          table(["Səhifə", "Baxış", "Ziyarətçi"], pages.map(row => [row.page, String(row.views), String(row.visitors)])))
      ]];
    }],

    users: ["İstifadəçilər", async () => {
      const { users } = await api("admin.users");
      const holder = el("div", { class: "panel table" });
      const input = search("Ad, e-poçt və ya istifadəçi adı", () => draw());
      const shown = () => users.filter(user => found(input, user.name, user.email, user.username));

      const password = user => openDialog(`Yeni şifrə: ${user.name}`,
        [field("Yeni şifrə", "password", { type: "text", minlength: 6, maxlength: 72, required: true, autocomplete: "off" })],
        data => api("admin.user.password", { id: user.id, password: data.get("password") }));

      function draw() {
        holder.replaceChildren(table(["İstifadəçi", "E-poçt", "Qeydiyyat", "Son giriş", "Giriş sayı", "Sınaq", "Status", ""],
          shown().map(user => [
            person(user.name, user.username),
            user.email,
            date(user.created),
            date(user.last_login),
            String(user.logins),
            user.exams ? `${user.exams} (orta ${user.average}%)` : "0",
            user.blocked ? tag("Bloklanıb", "bad") : tag("Aktiv", "good"),
            [
              action(user.blocked ? "Blokdan çıxar" : "Blokla", async () => {
                await api("admin.user.block", { id: user.id, blocked: user.blocked ? 0 : 1 });
                render();
              }),
              action("Şifrə", () => password(user)),
              action("Sil", () => confirmDelete(`${user.name} hesabı silinəcək. Sınaq nəticələri qalacaq.`, () => api("admin.user.delete", { id: user.id })), true)
            ]
          ]), "İstifadəçi tapılmadı."));
      }
      draw();
      return [[input, button("CSV yüklə", () => csv("istifadeciler.csv", [
        ["Ad", "İstifadəçi adı", "E-poçt", "Qeydiyyat", "Son giriş", "Giriş sayı", "Sınaq sayı"],
        ...shown().map(user => [user.name, user.username, user.email, date(user.created), date(user.last_login), user.logins, user.exams])
      ]))], [holder]];
    }],

    exams: ["Sınaq nəticələri", async () => {
      const { exams, sections } = await api("admin.exams");
      const topic = key => key === "all" ? "Bütün mövzular" : sections[key] || key;
      const holder = el("div", { class: "panel table" });
      const input = search("Ad və ya telefon", () => draw());
      const level = select(null, "level", { all: "Bütün səviyyələr", ...levels });
      level.addEventListener("change", () => draw());
      const shown = () => exams.filter(exam => (level.value === "all" || exam.level === level.value) && found(input, exam.name, exam.phone));
      const time = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

      function draw() {
        holder.replaceChildren(table(["Şagird", "Telefon", "Səviyyə", "Mövzu", "Bal", "Düz / səhv / boş", "Vaxt", "Tarix", ""],
          shown().map(exam => [
            person(exam.name, exam.username ? `Hesab: ${exam.username}` : "Qeydiyyatsız"),
            exam.phone || "—",
            levels[exam.level],
            topic(exam.topic),
            tag(`${exam.score}%`, exam.score >= 85 ? "good" : exam.score < 50 ? "bad" : ""),
            `${exam.correct} / ${exam.wrong} / ${exam.blank}`,
            time(exam.duration),
            date(exam.created),
            action("Sil", () => confirmDelete(`${exam.name} adlı şagirdin nəticəsi silinəcək.`, () => api("admin.exam.delete", { id: exam.id })), true)
          ]), "Sınaq nəticəsi yoxdur."));
      }
      draw();
      return [[input, level, button("CSV yüklə", () => csv("sinaq-neticeleri.csv", [
        ["Ad", "Telefon", "Səviyyə", "Mövzu", "Bal", "Düz", "Səhv", "Boş", "Tarix"],
        ...shown().map(e => [e.name, e.phone, levels[e.level], topic(e.topic), e.score, e.correct, e.wrong, e.blank, date(e.created)])
      ]))], [holder]];
    }],

    formulas: ["Düsturlar", async () => {
      const { formulas, sections } = await api("admin.formulas");
      const holder = el("div", { class: "panel table" });
      const input = search("Düstur axtar", () => draw());
      const filter = select(null, "section", { all: "Bütün bölmələr", ...sections }, sessionStorage.getItem("formulaSection"));
      filter.addEventListener("change", () => {
        sessionStorage.setItem("formulaSection", filter.value);
        draw();
      });

      const edit = item => openDialog(item ? "Düsturu dəyiş" : "Yeni düstur", [
        select("Bölmə", "section", sections, item?.section || (filter.value !== "all" ? filter.value : null)),
        field("Adı", "title", { value: item?.title, maxlength: 100, required: true }),
        field("Düstur", "body", { value: item?.body, maxlength: 200, required: true }),
        el("p", { class: "hint", text: "Kəsr üçün “/” yazın: a·h / 2. Simvollar: ² ³ √ π α · ≠ ≤ ≥" })
      ], data => api("admin.formula.save", { id: item?.id || 0, ...Object.fromEntries(data) }));

      function draw() {
        holder.replaceChildren(table(["Bölmə", "Adı", "Düstur", ""],
          formulas.filter(item => (filter.value === "all" || item.section === filter.value) && found(input, item.title, item.body))
            .map(item => [sections[item.section], item.title, item.body, [
              action("Dəyiş", () => edit(item)),
              action("Sil", () => confirmDelete(`“${item.title}” düsturu saytdan silinəcək.`, () => api("admin.formula.delete", { id: item.id })), true)
            ]]), "Düstur tapılmadı."));
      }
      draw();
      return [[input, filter, button("Düstur əlavə et", () => edit(null), "btn primary")], [holder]];
    }],

    materials: ["Materiallar", async () => {
      const { materials, sections } = await api("admin.materials");

      const edit = item => openDialog(item ? "Materialı dəyiş" : "Yeni material", [
        field("Adı", "title", { value: item?.title, maxlength: 120, required: true }),
        select("Növ", "kind", kinds, item?.kind),
        select("Bölmə", "topic", sections, item?.topic),
        select("Giriş", "access", { paid: "Ödənişli (WhatsApp ilə sifariş)", free: "Pulsuz (saytdan yüklənir)" }, item?.access),
        field("Qiymət (ödənişli üçün, məs. 5 AZN)", "price", { value: item?.price, maxlength: 40 }),
        field("Qısa məlumat (məs. 4 səhifə)", "info", { value: item?.info, maxlength: 120 }),
        field(item?.hasPdf ? "PDF faylı (dəyişmək üçün seçin)" : "PDF faylı (ən çox 40 MB)", "pdf", { type: "file", accept: "application/pdf" }),
        field("Üz qabığı şəkli (JPG, PNG, WEBP)", "poster", { type: "file", accept: "image/jpeg,image/png,image/webp" }),
        el("label", {}, el("input", { type: "checkbox", name: "visible", value: "1", checked: item ? Boolean(item.visible) : true }), "Saytda göstər")
      ], data => {
        data.set("id", item?.id || 0);
        data.set("visible", data.has("visible") ? "1" : "0");
        return api("admin.material.save", data);
      });

      return [[button("PDF əlavə et", () => edit(null), "btn primary")], [
        el("div", { class: "panel table" }, table(["Material", "Bölmə", "Giriş", "PDF", "Yükləmə", "Saytda", ""],
          materials.map(item => [
            person(item.title, [kinds[item.kind], item.info].filter(Boolean).join(" · ")),
            sections[item.topic] || item.topic,
            item.access === "free" ? tag("Pulsuz", "good") : tag(item.price || "Ödənişli"),
            item.hasPdf ? el("a", { class: "link", href: `${API}?action=admin.pdf&id=${item.id}`, text: "Yüklə" }) : "Yoxdur",
            String(item.downloads),
            item.visible ? "Görünür" : "Gizli",
            [
              action("Dəyiş", () => edit(item)),
              action("Sil", () => confirmDelete(`“${item.title}” və yüklənmiş faylı silinəcək.`, () => api("admin.material.delete", { id: item.id })), true)
            ]
          ]), "Material yoxdur."))
      ]];
    }],

    settings: ["Parametrlər", async () => {
      const form = el("form", {},
        field("Cari şifrə", "current", { type: "password", required: true, autocomplete: "current-password" }),
        field("Yeni şifrə", "password", { type: "password", minlength: 6, maxlength: 72, required: true, autocomplete: "new-password" }),
        field("Yeni şifrə (təkrar)", "repeat", { type: "password", required: true, autocomplete: "new-password" }),
        el("button", { type: "submit", class: "btn primary", text: "Şifrəni dəyiş" }));
      form.addEventListener("submit", async event => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(form));
        if (data.password !== data.repeat) return notify("Yeni şifrələr uyğun gəlmir.", true);
        try {
          await api("admin.password", data);
          form.reset();
          notify("Şifrə dəyişdirildi.");
        } catch (error) {
          notify(error.message, true);
        }
      });
      return [[], [
        el("div", { class: "panel narrow" }, el("h2", { text: "Admin şifrəsi" }), form),
        el("div", { class: "panel narrow" }, el("h2", { text: "Ehtiyat nüsxə" }),
          el("p", { text: "Bazanın nüsxəsi: istifadəçilər, nəticələr, düsturlar və material siyahısı. PDF faylları daxil deyil, onlar C:\\xampp\\renarejebova-data qovluğundadır." }),
          el("a", { class: "btn", href: `${API}?action=admin.backup`, text: "Bazanı yüklə" }))
      ]];
    }]
  };

  let renderCount = 0;

  async function render() {
    const key = Object.hasOwn(views, location.hash.slice(1)) ? location.hash.slice(1) : "overview";
    const [title, load] = views[key];
    const current = ++renderCount;
    $("nav").querySelectorAll("a").forEach(link => {
      if (link.hash === `#${key}`) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    $("title").textContent = title;
    try {
      const [tools, content] = await load();
      if (current !== renderCount) return;
      $("tools").replaceChildren(...tools);
      $("content").replaceChildren(...content);
    } catch (error) {
      notify(error.message, true);
    }
  }

  /* ---------- Giriş ---------- */
  let setup = false;

  async function start() {
    try {
      const status = await api("admin.status");
      setup = status.needsSetup;
      if (status.signedIn && !setup) {
        $("auth").hidden = true;
        $("app").hidden = false;
        return render();
      }
    } catch (error) {
      $("authError").textContent = error.message;
    }
    $("app").hidden = true;
    $("auth").hidden = false;
    if (setup) {
      $("authTitle").textContent = "İlk quraşdırma";
      $("authText").textContent = "Panel üçün istifadəçi adı və şifrə yaradın.";
      $("authRepeat").hidden = false;
      $("authForm").elements.repeat.required = true;
      $("authSubmit").textContent = "Hesab yarat";
    }
  }

  $("authForm").addEventListener("submit", async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.target));
    $("authError").textContent = "";
    if (setup && data.password !== data.repeat) {
      $("authError").textContent = "Şifrələr uyğun gəlmir.";
      return;
    }
    try {
      await api(setup ? "admin.setup" : "admin.login", data);
      setup = false;
      event.target.reset();
      start();
    } catch (error) {
      $("authError").textContent = error.message;
    }
  });

  $("logout").addEventListener("click", async () => {
    try {
      await api("admin.logout", {});
    } catch (error) {}
    location.reload();
  });

  window.addEventListener("hashchange", () => { if (!$("app").hidden) render(); });
  start();
})();
