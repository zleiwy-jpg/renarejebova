/* Saytın serverlə əlaqəsi (api/index.php): ziyarət, sınaq nəticəsi, qeydiyyat və giriş.
   PHP olmayan yerdə (məsələn, GitHub Pages) sorğular sadəcə uğursuz olur və sayt sabit məzmunla işləyir. */
(function (global) {
  "use strict";

  const root = new URL("../../", document.currentScript.src);
  const api = new URL("api/index.php", root);

  async function request(action, data) {
    const url = new URL(api);
    url.searchParams.set("action", action);
    if (data !== undefined && !(await available)) throw new Error("Server hazırda əlçatan deyil.");
    const response = await fetch(url, data === undefined
      ? { cache: "no-store" }
      : { method: "POST", headers: { "Content-Type": "application/json", "X-Rena": "1" }, body: JSON.stringify(data), keepalive: true });
    let result = null;
    try { result = await response.json(); } catch (error) {}
    if (!result || !result.ok) {
      const failure = new Error(result?.error || "Server hazırda əlçatan deyil.");
      failure.fromServer = Boolean(result);
      throw failure;
    }
    return result;
  }

  // Ziyarətçi təsadüfi nömrə ilə sayılır; ad və ya IP ünvanı yazılmır.
  function visitorId() {
    const key = "rena.visitor";
    try {
      let id = localStorage.getItem(key);
      if (!id) {
        id = Array.from(crypto.getRandomValues(new Uint8Array(12)), byte => byte.toString(16).padStart(2, "0")).join("");
        localStorage.setItem(key, id);
      }
      return id;
    } catch (error) {
      return "unknown";
    }
  }

  // köhnə paneldən brauzerdə qalan nümunə baza və GitHub açarı silinir
  try {
    ["rena.admin.db.v1", "rena.github.token", "rena.github.autoSync"].forEach(key => localStorage.removeItem(key));
  } catch (error) {}

  // Server varsa <html> elementinə "has-server" sinfi əlavə olunur (məxfilik mətni buna görə dəyişir).
  const available = location.protocol.startsWith("http")
    ? request("me").then(() => true, () => false)
    : Promise.resolve(false);

  available.then(found => {
    if (!found) return;
    document.documentElement.classList.add("has-server");
    request("visit", { visitor: visitorId(), page: location.pathname.split("/").pop() || "index.html" }).catch(() => {});
  });

  global.RenaData = {
    root,
    request,
    addExam(exam) {
      available.then(found => found && request("exam", exam)).catch(() => {});
    }
  };
})(window);
