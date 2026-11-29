(function () {
  "use strict";
  if (document.getElementById("pageLoader")) return;
  // Şəxsi Kabinet başqa səhifədən açılanda yüklənmə ekranı göstərilmir
  if (new URLSearchParams(window.location.search).get("login") === "1") return;
  var formulas = ["π × r² = S", "a² + b² = c²", "√(x²) = |x|", "∑ 1/n² = π²/6", "f(x) = x² + 1", "sin²θ + cos²θ = 1", "2ⁿ > n²", "eⁱπ + 1 = 0"];
  var mathMarks = ["π", "∑", "√", "∞", "∫", "x²", "△", "θ", "÷", "≠", "f(x)"];
  var currentScript = document.currentScript || document.querySelector('script[src*="preloader.js"]');
  var logoUrl = currentScript && currentScript.src ? new URL("../img/nav_logo.png", currentScript.src).href : "assets/img/nav_logo.png";
  var mathBackground = "";
  for (var i = 0; i < 16; i++) {
    mathBackground += '<span class="page-loader-math" style="left:' + (Math.random() * 94 + 2) + '%;top:' + (Math.random() * 94 + 2) + '%;--x:' + (Math.random() * 50 - 25) + 'px;--y:' + (Math.random() * 54 - 27) + 'px;--rotate:' + (Math.random() * 16 - 8) + 'deg;--duration:' + (4 + Math.random() * 5) + 's;--delay:-' + (Math.random() * 5) + 's">' + mathMarks[i % mathMarks.length] + '</span>';
  }
  var loader = document.createElement("div");
  loader.className = "page-loader";
  loader.id = "pageLoader";
  loader.setAttribute("role", "status");
  loader.setAttribute("aria-label", "Səhifə yüklənir");
  loader.innerHTML = '<div class="page-loader-math-bg" aria-hidden="true">' + mathBackground + '</div><div class="page-loader-center"><img class="page-loader-logo" src="' + logoUrl + '" alt="Rəna Rəcəbova" fetchpriority="high"><div class="page-loader-progress" aria-label="Yüklənmə gedişi"><span></span><b></b><b></b><b></b><em>0</em><em>π</em><em>∞</em></div><p class="page-loader-formula"><span>' + formulas[Math.floor(Math.random() * formulas.length)] + '</span></p></div>';
  function start() {
    document.body.insertBefore(loader, document.body.firstChild);
    document.documentElement.classList.add("loader-locked");
    var bar = loader.querySelector(".page-loader-progress span");
    var logo = loader.querySelector(".page-loader-logo");
    var started = performance.now(), duration = 1400, loaded = document.readyState === "complete", logoReady = logo.complete && logo.naturalWidth > 0, finished = false;
    window.addEventListener("load", function () { loaded = true; }, { once:true });
    logo.addEventListener("load", function () { logoReady = true; }, { once:true });
    function setProgress(value) {
      var axis = bar.parentElement;
      var travel = Math.max(0, axis.clientWidth - 33);
      var offset = Math.round(travel * value / 100);
      bar.style.transform = "translateX(" + offset + "px)";
      axis.style.setProperty("--fill", offset + "px");
    }
    function finish() {
      if (finished) return;
      finished = true; setProgress(100);
      window.setTimeout(function () { loader.classList.add("is-leaving"); document.documentElement.classList.remove("loader-locked"); window.setTimeout(function () { loader.remove(); }, 460); }, 160);
    }
    function update(now) {
      var elapsed = now - started;
      setProgress(Math.min(100, elapsed * 100 / duration));
      if ((loaded && logoReady && elapsed >= duration) || elapsed > 4000) { finish(); return; }
      requestAnimationFrame(update);
    }
    requestAnimationFrame(update);
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
