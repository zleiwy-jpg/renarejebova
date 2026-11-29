/* Tədris materialları: "Qaydalar" və "Test Bankı" qruplarını poster kartları ilə göstərir, mövzu üzrə süzür.
   Siyahı idarəetmə panelindən (bazadan) gəlir; server yoxdursa materials-list.js istifadə olunur.
   Pulsuz PDF birbaşa yüklənir, ödənişli material WhatsApp ilə sifariş verilir. */
(() => {
  "use strict";

  const list = document.querySelector(".materials-list");
  if (!list) return;

  const filters = document.querySelector(".materials-filters");
  const empty = document.querySelector(".materials-empty");
  const kinds = { rules: "Qaydalar", tests: "Test Bankı" };
  const root = window.RenaData?.root || new URL("../", location.href);
  let materials = (window.RENA_MATERIALS || [])
    .filter(item => item && item.title && item.poster && Object.hasOwn(kinds, item.kind))
    .map(item => ({ ...item, access: "paid", poster: `assets/materials/posters/${encodeURIComponent(item.poster)}` }));
  // Mövzu səhifəsində "Funksiyalar" ortaq "Həndəsə və funksiyalar" kitabçalarını da göstərir
  const matches = (item, topic) => topic === "all" || item.topic === topic || (topic === "functions" && item.topic === "geometry");
  const heading = list.dataset.topic ? "h3" : "h2";

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function link(className, text, url, label) {
    const node = element("a", className, text);
    node.href = url;
    node.target = "_blank";
    node.rel = "noopener noreferrer";
    node.setAttribute("aria-label", label);
    return node;
  }

  function card(item) {
    const name = `${kinds[item.kind]}: ${item.title}`;
    const message = `Salam! "${name}" PDF materialını almaq istəyirəm.`;
    const url = `https://wa.me/994707160585?text=${encodeURIComponent(message)}`;
    const node = element("li", "material");

    const free = item.access === "free" && item.download;
    const poster = element("div", "material-poster");
    if (item.poster) {
      const image = element("img");
      image.src = new URL(item.poster, root);
      image.alt = "";
      image.width = 640;
      image.height = 905;
      image.loading = "lazy";
      poster.append(image);
    } else {
      poster.append(element("span", "material-noposter", "PDF"));
    }
    poster.append(element("span", free ? "material-paid material-free" : "material-paid", free ? "Pulsuz" : "Ödənişli"));

    const actions = element("div", "material-actions");
    actions.append(free
      ? link("material-buy", "PDF yüklə", new URL(item.download, root).href, `${name} — PDF yüklə`)
      : link("material-buy", "WhatsApp ilə al", url, `${name} — WhatsApp ilə sifariş et`));
    node.append(poster, element("p", "material-title", item.title), element("p", "material-meta", item.info));
    if (item.price && !free) node.append(element("p", "material-price", item.price));
    node.append(actions);
    return node;
  }

  function group(kind, items) {
    const node = element("section", "material-group");
    const cards = element("ul", "material-grid");
    cards.append(...items.map(card));
    node.append(element(heading, "material-group-title", kinds[kind]), cards);
    return node;
  }

  function show(topic) {
    const visible = materials.filter(item => matches(item, topic));
    list.replaceChildren(...Object.keys(kinds)
      .map(kind => [kind, visible.filter(item => item.kind === kind)])
      .filter(([, items]) => items.length)
      .map(([kind, items]) => group(kind, items)));
    list.hidden = !visible.length;
    empty.hidden = Boolean(visible.length);
    empty.querySelector("p").textContent = "Bu bölmədə hələ material yoxdur.";
    filters?.querySelectorAll("button").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.topic === topic));
    });
  }

  filters?.addEventListener("click", event => {
    const button = event.target.closest("button[data-topic]");
    if (button) show(button.dataset.topic);
  });

  show(list.dataset.topic || "all");

  window.RenaData?.request("materials").then(result => {
    materials = result.materials.filter(item => Object.hasOwn(kinds, item.kind));
    // süzgəcdə olmayan yeni mövzular üçün düymə əlavə edilir
    if (filters) {
      Object.entries(result.sections).forEach(([topic, title]) => {
        if (!materials.some(item => item.topic === topic) || filters.querySelector(`[data-topic="${topic}"]`)) return;
        const button = element("button", "", title);
        button.type = "button";
        button.dataset.topic = topic;
        button.setAttribute("aria-pressed", "false");
        filters.append(button);
      });
    }
    show(list.dataset.topic || filters?.querySelector('[aria-pressed="true"]')?.dataset.topic || "all");
  }).catch(() => {});
})();
