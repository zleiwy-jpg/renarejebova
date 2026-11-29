/* Tədris materialları səhifəsi: siyahını göstərir və bölmə üzrə süzür */
(() => {
  "use strict";

  const list = document.querySelector(".materials-list");
  if (!list) return;

  const filters = document.querySelector(".materials-filters");
  const empty = document.querySelector(".materials-empty");
  const topics = {
    numbers: "Ədədlər və hesablamalar",
    algebra: "Cəbr",
    geometry: "Həndəsə",
    functions: "Funksiyalar",
    other: "Digər"
  };
  const materials = (window.RENA_MATERIALS || [])
    .filter(item => item && item.title && item.file)
    .map(item => ({ ...item, topic: Object.hasOwn(topics, item.topic) ? item.topic : "other" }));

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function row(item) {
    const url = `../assets/materials/${encodeURIComponent(item.file)}`;
    const node = element("li", "material");

    const info = element("div", "material-info");
    info.append(
      element("h2", "material-title", item.title),
      element("p", "material-meta", [topics[item.topic], item.grade].filter(Boolean).join(" · "))
    );

    const open = element("a", "material-open", "Aç");
    open.href = url;
    open.target = "_blank";
    open.rel = "noopener";
    open.setAttribute("aria-label", `${item.title} — PDF-i aç`);

    const download = element("a", "material-download", "Yüklə");
    download.href = url;
    download.download = item.file;
    download.setAttribute("aria-label", `${item.title} — PDF-i yüklə`);

    const actions = element("div", "material-actions");
    actions.append(open, download);

    const badge = element("span", "material-badge", "PDF");
    badge.setAttribute("aria-hidden", "true");
    node.append(badge, info, actions);
    return node;
  }

  function show(topic) {
    const visible = materials.filter(item => topic === "all" || item.topic === topic);
    list.replaceChildren(...visible.map(row));
    list.hidden = !visible.length;
    empty.hidden = Boolean(visible.length);
    empty.querySelector("p").textContent = materials.length
      ? "Bu bölmədə hələ material yoxdur."
      : "Materiallar hazırlanır. Tezliklə burada PDF fayllar olacaq.";
    filters?.querySelectorAll("button").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.topic === topic));
    });
  }

  filters?.addEventListener("click", event => {
    const button = event.target.closest("button[data-topic]");
    if (button) show(button.dataset.topic);
  });

  show(list.dataset.topic || "all");
})();
