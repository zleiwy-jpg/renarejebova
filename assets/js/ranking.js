(function () {
  "use strict";
  // Səhifədə reytinq bölməsi yoxdursa, fayl hərəkət etmir və səmərəli xəta vermir.
  var rankingSection = document.querySelector(".ranking-section, [data-ranking]");
  if (!rankingSection) return;

  if (window.RenaData && typeof window.RenaData.getRanking === "function") {
    var list = rankingSection.querySelector(".ranking-list");
    if (!list) return;
    var leaders = window.RenaData.getRanking();
    list.replaceChildren();
    leaders.slice(0, 10).forEach(function (student, index) {
      var item = document.createElement("div");
      item.className = "ranking-item";
      item.innerHTML =
        '<span class="ranking-place">' + (index + 1) + '</span>' +
        '<span class="ranking-name">' + student.name + '</span>' +
        '<span class="ranking-score">' + student.answers + ' cavab</span>';
      list.appendChild(item);
    });
  }
})();
