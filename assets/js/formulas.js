/* Düsturlar səhifəsi: siyahı bazadan yüklənir. Server yoxdursa, səhifədəki sabit siyahı qalır. */
(() => {
  "use strict";

  const page = document.querySelector(".formulas-page");
  if (!page || !window.RenaData) return;

  const make = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };

  window.RenaData.request("formulas").then(({ sections, formulas }) => {
    const groups = Object.entries(sections).map(([key, title]) => {
      const rows = formulas.filter(item => item.section === key);
      if (!rows.length) return null;
      const group = make("section", "", "formulas-group");
      group.id = key;
      const list = make("dl", "", "formulas-list");
      rows.forEach(item => {
        const row = make("div");
        row.append(make("dt", item.title), make("dd", item.body));
        list.append(row);
      });
      group.append(make("h2", title), list);
      return group;
    }).filter(Boolean);

    page.querySelectorAll(".formulas-group").forEach(node => node.remove());
    page.append(...groups);
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }).catch(() => {});
})();
