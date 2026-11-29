/* Mövzu bölməsi səhifəsi: ünvandakı ?movzu= dəyərinə uyğun bölməni göstərir */
(() => {
  "use strict";

  const key = new URLSearchParams(location.search).get("movzu");
  const view = [...document.querySelectorAll(".section-view")].find(node => node.dataset.section === key);
  if (!view) {
    location.replace("movzular.html");
    return;
  }

  view.hidden = false;
  document.title = `${view.querySelector(".section-title").textContent} — Rəna Rəcəbova.az`;
  // materials.js yalnız bu bölmənin fayllarını göstərsin
  document.querySelector(".materials-list").dataset.topic = key;
})();
