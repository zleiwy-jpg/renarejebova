"use strict";

const revealElements = [...document.querySelectorAll("[data-reveal]")];
if (revealElements.length && "IntersectionObserver" in window) {
  const statistics = document.querySelector("[data-statistics]");
  const statValues = [...(statistics?.querySelectorAll("[data-count]") || [])];
  statValues.forEach(value => {
    value.dataset.target = value.dataset.count;
    value.textContent = "0";
  });

  function countUpStatistics() {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    statValues.forEach(value => {
      const target = Number(value.dataset.target);
      if (prefersReducedMotion) {
        value.textContent = String(target);
        return;
      }

      const duration = 1300;
      const start = performance.now();
      function update(now) {
        const progress = Math.min((now - start) / duration, 1);
        const easedProgress = 1 - (1 - progress) ** 3;
        value.textContent = String(Math.round(target * easedProgress));
        if (progress < 1) requestAnimationFrame(update);
      }
      requestAnimationFrame(update);
    });
  }

  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      if (entry.target.matches("[data-statistics]")) {
        entry.target.classList.add("is-counting");
        countUpStatistics();
      }
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -24px 0px" });
  document.documentElement.classList.add("reveal-enabled");
  revealElements.forEach(element => revealObserver.observe(element));
}

const input = document.querySelector("#problem-input");
const errorBox = document.querySelector(".inline-error");
const solveButton = document.querySelector(".solve-button");
const tabs = [...document.querySelectorAll(".mode-tab")];
let activeMode = "type";
let selectedImage = null;
let ocrPromise = null;
let lastGraph = null;

function showError(message) {
  errorBox.textContent = message;
  errorBox.hidden = false;
}

function clearError() {
  errorBox.textContent = "";
  errorBox.hidden = true;
}

function setMode(mode) {
  activeMode = mode;
  tabs.forEach(tab => {
    const selected = tab.dataset.mode === mode;
    tab.classList.toggle("selected", selected);
    tab.setAttribute("aria-selected", String(selected));
  });
  document.querySelectorAll(".mode-content").forEach(panel => panel.classList.toggle("active", panel.dataset.content === mode));
  clearError();
  if (mode === "draw") resizeDrawingCanvas();
}

tabs.forEach(tab => tab.addEventListener("click", () => setMode(tab.dataset.mode)));

const dashboardOpen = document.querySelector(".dashboard-open");
const loginDialog = document.querySelector(".login-dialog");
const loginDialogClose = document.querySelector(".login-dialog-close");
const headerLoginForm = document.querySelector(".header-login-form");
const loginDialogMessage = document.querySelector(".login-dialog-message");
const loginDialogTitle = document.querySelector("#login-title");
const loginDialogCopy = document.querySelector(".login-dialog-copy");
const loginDialogSubmitLabel = document.querySelector(".login-dialog-submit-label");
const loginUsernameLabel = document.querySelector('label[for="login-username"]');
const loginPassword = document.querySelector("#login-password");
const loginPasswordConfirm = document.querySelector("#register-password-confirm");
const authModeButtons = [...document.querySelectorAll("[data-auth-mode]")];
const registerOnlyFields = [...document.querySelectorAll(".register-only")];

if (loginDialog && dashboardOpen && loginDialogClose && headerLoginForm && loginDialogMessage) {
  function setAuthMode(mode) {
    const isRegister = mode === "register";
    authModeButtons.forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.authMode === mode));
    });
    registerOnlyFields.forEach(field => {
      field.hidden = !isRegister;
      if (field instanceof HTMLInputElement) {
        field.disabled = !isRegister;
        field.required = isRegister;
      }
    });
    loginDialogTitle.textContent = isRegister ? "Yeni hesab yaradın" : "Hesaba daxil olun";
    loginDialogCopy.textContent = isRegister
      ? "Qeydiyyat üçün ad, e-poçt və şifrəni yazın."
      : "Davam etmək üçün e-poçt və şifrənizi yazın.";
    loginDialogSubmitLabel.textContent = isRegister ? "Qeydiyyatdan keç" : "Daxil ol";
    loginUsernameLabel.textContent = isRegister ? "İstifadəçi adı" : "E-poçt və ya istifadəçi adı";
    loginPassword.autocomplete = isRegister ? "new-password" : "current-password";
    loginDialogMessage.hidden = true;
    headerLoginForm.reset();
  }

  authModeButtons.forEach(button => {
    button.addEventListener("click", () => setAuthMode(button.dataset.authMode));
  });

  function closeLoginDialog() {
    if (!loginDialog.open || loginDialog.classList.contains("is-closing")) return;
    loginDialog.classList.add("is-closing");
    const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 220;
    window.setTimeout(() => {
      loginDialog.classList.remove("is-closing");
      loginDialog.close();
    }, delay);
  }

  dashboardOpen.addEventListener("click", () => {
    setAuthMode("login");
    loginDialog.showModal();
    loginDialog.querySelector("#login-username").focus();
  });

  if (new URLSearchParams(window.location.search).get("login") === "1") {
    setAuthMode("login");
    loginDialog.showModal();
    loginDialog.querySelector("#login-username").focus();
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.hash}`);
  }

  loginDialogClose.addEventListener("click", closeLoginDialog);
  loginDialog.addEventListener("cancel", event => {
    event.preventDefault();
    closeLoginDialog();
  });
  loginDialog.addEventListener("click", event => {
    if (event.target === loginDialog) closeLoginDialog();
  });
  const authTabs = loginDialog.querySelector(".login-dialog-tabs");
  const account = document.createElement("div");
  account.className = "login-account";
  account.hidden = true;
  const logoutButton = document.createElement("button");
  logoutButton.type = "button";
  logoutButton.className = "login-dialog-submit";
  logoutButton.textContent = "Hesabdan çıx";
  const accountCheck = document.createElement("a");
  accountCheck.className = "cabinet-check";
  accountCheck.href = "pages/yoxlama.html";
  accountCheck.textContent = "Tapşırığımı yoxlat";
  account.append(logoutButton, accountCheck);
  headerLoginForm.after(account);
  let currentUser = null;

  function showMessage(text) {
    loginDialogMessage.textContent = text;
    loginDialogMessage.hidden = false;
  }

  function showAccount(user) {
    currentUser = user;
    authTabs.hidden = Boolean(user);
    headerLoginForm.hidden = Boolean(user);
    account.hidden = !user;
    const label = dashboardOpen.querySelector(".cabinet-label");
    if (label) label.textContent = user ? user.name.split(" ")[0] : "Şəxsi Kabinet";
    if (!user) return;
    loginDialogTitle.textContent = `Salam, ${user.name}`;
    loginDialogCopy.textContent = `${user.email} · ${user.username}`;
  }

  // data-store.js bu skriptdən əvvəl yüklənir
  window.RenaData?.request("me").then(result => { if (result.user) showAccount(result.user); }).catch(() => {});
  dashboardOpen.addEventListener("click", () => { if (currentUser) showAccount(currentUser); });

  logoutButton.addEventListener("click", async () => {
    try {
      await window.RenaData.request("logout", {});
    } catch (error) {}
    showAccount(null);
    setAuthMode("login");
  });

  headerLoginForm.addEventListener("submit", async event => {
    event.preventDefault();
    const fields = headerLoginForm.elements;
    const isRegister = !fields.passwordConfirm.disabled;
    if (isRegister && fields.password.value !== fields.passwordConfirm.value) {
      showMessage("Şifrələr uyğun gəlmir.");
      return;
    }
    const submit = headerLoginForm.querySelector("[type=submit]");
    submit.disabled = true;
    loginDialogMessage.hidden = true;
    try {
      const data = { username: fields.username.value.trim(), password: fields.password.value };
      if (isRegister) {
        Object.assign(data, { name: fields.fullName.value.trim(), email: fields.email.value.trim(), consent: fields.privacyConsent.checked });
      }
      const result = await window.RenaData.request(isRegister ? "register" : "login", data);
      headerLoginForm.reset();
      showAccount(result.user);
    } catch (error) {
      showMessage(error.fromServer ? error.message : "Qeydiyyat və giriş hazırda əlçatan deyil.");
    } finally {
      submit.disabled = false;
    }
  });

  // Maskotun göz bəbəkləri siçanın (və ya barmağın) istiqamətinə baxır
  const mascot = loginDialog.querySelector(".login-mascot");
  const pupils = [...loginDialog.querySelectorAll(".login-mascot-pupil")];
  const head = loginDialog.querySelector(".login-mascot-head");

  // Gözlər hədəfə hər kadrda bir az yaxınlaşır: hərəkət axıcı olur və kadrda yalnız bir dəfə hesablanır
  let pointer = null;
  let frame = 0;
  let previous = 0;
  const eased = pupils.map(() => ({ x: 0, y: 0 }));
  const turn = { x: 0, y: 0 };

  function moveEyes(now) {
    frame = 0;
    const matrix = loginDialog.open && mascot ? mascot.getScreenCTM() : null;
    if (!matrix || !pointer) return;
    // Kursorun yerini SVG koordinatlarına çeviririk
    const target = new DOMPoint(pointer.x, pointer.y).matrixTransform(matrix.inverse());
    const step = 1 - Math.exp(-Math.min(now - previous, 50) / 60);
    previous = now;
    let remaining = 0;
    const ease = (state, key, goal) => {
      state[key] += (goal - state[key]) * step;
      remaining = Math.max(remaining, Math.abs(goal - state[key]));
    };

    // Üz də həmin tərəfə bir az dönür (90, 60 üzün mərkəzidir)
    ease(turn, "x", Math.max(-1, Math.min(1, (target.x - 90) / 250)));
    ease(turn, "y", Math.max(-1, Math.min(1, (target.y - 60) / 250)));
    head?.setAttribute("transform", `translate(${(turn.x * 10).toFixed(2)} ${(turn.y * 6).toFixed(2)}) rotate(${(turn.x * 8).toFixed(2)} 90 60)`);

    pupils.forEach((pupil, index) => {
      const eye = pupil.querySelector("circle");
      const dx = target.x - eye.cx.baseVal.value;
      const dy = target.y - eye.cy.baseVal.value;
      const distance = Math.hypot(dx, dy);
      // Kursor gözə yaxınlaşdıqca bəbək mərkəzə qayıdır, uzaqda isə gözün kənarında qalır
      const reach = Math.min(distance / 40, 1);
      ease(eased[index], "x", distance ? (dx / distance) * 4.5 * reach : 0);
      ease(eased[index], "y", distance ? (dy / distance) * 6 * reach : 0);
      pupil.setAttribute("transform", `translate(${eased[index].x.toFixed(2)} ${eased[index].y.toFixed(2)})`);
    });

    if (remaining > 0.01) frame = requestAnimationFrame(moveEyes);
  }

  function lookAt(event) {
    if (!loginDialog.open) return;
    pointer = { x: event.clientX, y: event.clientY };
    if (!frame) {
      previous = performance.now() - 16;
      frame = requestAnimationFrame(moveEyes);
    }
  }

  document.addEventListener("pointermove", lookAt, { passive: true });
  document.addEventListener("pointerdown", lookAt, { passive: true });
  document.addEventListener("dragover", lookAt, { passive: true });
}

function tokenize(source) {
  const normalized = source.replace(/[−–]/g, "-").replace(/[×·]/g, "*").replace(/÷/g, "/").replace(/²/g, "^2").replace(/,/g, ".");
  const tokens = normalized.match(/(?:\d+(?:\.\d*)?|\.\d+)|(?:[a-zA-Z]+)|[()+\-*/^=]/g) || [];
  if (tokens.join("") !== normalized.replace(/\s/g, "")) {
    throw new Error("İfadədə tanınmayan simvol var. +, −, ×, ÷, mötərizə və x istifadə et.");
  }
  return tokens;
}

function parsePolynomial(source) {
  const tokens = tokenize(source);
  let position = 0;
  const peek = () => tokens[position];
  const take = () => tokens[position++];
  const isPrimaryStart = token => token !== undefined && (token === "(" || /^[a-zA-Z]+$/.test(token) || /^(?:\d|\.)/.test(token));
  const clean = values => values.map(value => Math.abs(value) < 1e-11 ? 0 : value);
  const add = (a, b, sign = 1) => clean([0, 1, 2].map(index => (a[index] || 0) + sign * (b[index] || 0)));
  const multiply = (a, b) => {
    const result = [0, 0, 0, 0, 0];
    a.forEach((left, i) => b.forEach((right, j) => { result[i + j] += left * right; }));
    if (Math.abs(result[3]) > 1e-10 || Math.abs(result[4]) > 1e-10) throw new Error("Hazırda yalnız x²-yə qədər çoxhədli ifadələr dəstəklənir.");
    return clean(result.slice(0, 3));
  };
  const divide = (a, b) => {
    if (b[1] !== 0 || b[2] !== 0 || b[0] === 0) throw new Error("Bölən sıfırdan fərqli sabit olmalıdır.");
    return clean(a.map(value => value / b[0]));
  };
  function expression() {
    let value = product();
    while (peek() === "+" || peek() === "-") {
      const operator = take();
      value = add(value, product(), operator === "+" ? 1 : -1);
    }
    return value;
  }
  function product() {
    let value = signed();
    while (peek() === "*" || peek() === "/" || isPrimaryStart(peek())) {
      const operator = peek() === "*" || peek() === "/" ? take() : "*";
      const next = signed();
      value = operator === "/" ? divide(value, next) : multiply(value, next);
    }
    return value;
  }
  function signed() {
    if (peek() === "+") { take(); return signed(); }
    if (peek() === "-") { take(); return signed().map(value => -value); }
    return power();
  }
  function power() {
    const base = primary();
    if (peek() !== "^") return base;
    take();
    const exponent = signed();
    if (exponent[1] !== 0 || exponent[2] !== 0 || !Number.isInteger(exponent[0]) || exponent[0] < 0 || exponent[0] > 2) {
      throw new Error("Qüvvət 0, 1 və ya 2 ola bilər.");
    }
    let result = [1, 0, 0];
    for (let i = 0; i < exponent[0]; i++) result = multiply(result, base);
    return result;
  }
  function primary() {
    const token = take();
    if (token === "(") {
      const value = expression();
      if (take() !== ")") throw new Error("Mötərizələri yoxla.");
      return value;
    }
    if (token && /^[a-zA-Z]+$/.test(token)) {
      if (token.toLowerCase() === "x") return [0, 1, 0];
      if (token.toLowerCase() === "pi") return [Math.PI, 0, 0];
      if (token.toLowerCase() === "e") return [Math.E, 0, 0];
      throw new Error(`«${token}» dəyişəni tanınmadı. Dəyişən kimi x istifadə et.`);
    }
    if (token && /^(?:\d|\.)/.test(token)) {
      const value = Number(token);
      if (Number.isFinite(value)) return [value, 0, 0];
    }
    throw new Error("Riyazi ifadəni yoxla; məsələn: 2x + 5 = 13.");
  }
  if (!tokens.length) throw new Error("Əvvəlcə məsələni daxil et.");
  const result = expression();
  if (position !== tokens.length) throw new Error("İfadənin yazılışını və mötərizələri yoxla.");
  return result;
}

function formatNumber(number) {
  if (Math.abs(number) < 1e-10) return "0";
  return String(Math.round(number * 1e8) / 1e8);
}

function formatPolynomial(poly) {
  const pieces = [];
  for (let degree = 2; degree >= 0; degree--) {
    const coefficient = poly[degree] || 0;
    if (Math.abs(coefficient) < 1e-10) continue;
    const magnitude = Math.abs(coefficient);
    const term = degree === 0 ? formatNumber(magnitude) : `${magnitude === 1 ? "" : formatNumber(magnitude)}x${degree === 1 ? "" : "^2"}`;
    if (!pieces.length) pieces.push(coefficient < 0 ? `-${term}` : term);
    else pieces.push(`${coefficient < 0 ? "−" : "+"} ${term}`);
  }
  return pieces.join(" ") || "0";
}

function formatInput(source) {
  return source.replace(/\s+/g, " ").trim().replace(/\*/g, "×").replace(/\bpi\b/gi, "π");
}

function solveMath(source) {
  const isFunction = /^\s*y\s*=/i.test(source);
  const cleaned = source.trim().replace(/^\s*y\s*=\s*/i, "");
  const equalParts = cleaned.split("=");
  if (equalParts.length > 2) throw new Error("Məsələdə yalnız bir bərabərlik işarəsi ola bilər.");
  if (equalParts.length === 1) {
    const value = parsePolynomial(cleaned);
    if (isFunction || value[1] !== 0 || value[2] !== 0) {
      return {
        kind: "function",
        graph: value,
        answer: `y = ${formatPolynomial(value)}`,
        steps: [
          ["İfadəni oxuyaq", `${formatInput(cleaned)} funksiyasını standart çoxhədli şəklində yazırıq.`],
          ["Qrafik üçün hazırdır", `y = ${formatPolynomial(value)}. Qrafik seçilmiş x qiymətləri üçün hesablanır.`]
        ]
      };
    }
    return {
      kind: "arithmetic",
      answer: formatNumber(value[0]),
      steps: [
        ["Əməliyyat ardıcıllığı", "Əvvəl mötərizələri, sonra vurma və bölməni, sonda toplama və çıxmanı hesablayırıq."],
        ["Hesablayırıq", `${formatInput(cleaned)} = ${formatNumber(value[0])}.`]
      ]
    };
  }

  const left = parsePolynomial(equalParts[0]);
  const right = parsePolynomial(equalParts[1]);
  const polynomial = left.map((value, index) => value - right[index]);
  const [constant, linear, quadratic] = polynomial;
  const steps = [
    ["Hədləri müqayisə edək", `${formatPolynomial(left)} = ${formatPolynomial(right)}.`],
    ["Oxşar hədləri birləşdirək", `${formatPolynomial(polynomial)} = 0.`]
  ];
  if (Math.abs(quadratic) > 1e-10) {
    const discriminant = linear * linear - 4 * quadratic * constant;
    steps.push(["Diskriminantı tapaq", `D = b² − 4ac = ${formatNumber(discriminant)}.`]);
    if (discriminant < -1e-10) return { kind: "equation", graph: polynomial, steps, answer: "Həqiqi kök yoxdur" };
    if (Math.abs(discriminant) <= 1e-10) {
      const root = -linear / (2 * quadratic);
      steps.push(["İkiqat kökü hesablayaq", `x = −b / 2a = ${formatNumber(root)}.`]);
      return { kind: "equation", graph: polynomial, roots: [root], steps, answer: `x = ${formatNumber(root)}` };
    }
    const roots = [(-linear - Math.sqrt(discriminant)) / (2 * quadratic), (-linear + Math.sqrt(discriminant)) / (2 * quadratic)].sort((a, b) => a - b);
    steps.push(["Kökləri tapaq", `x = (−b ± √D) / 2a = ${formatNumber(roots[0])} və ${formatNumber(roots[1])}.`]);
    return { kind: "equation", graph: polynomial, roots, steps, answer: `x₁ = ${formatNumber(roots[0])},  x₂ = ${formatNumber(roots[1])}` };
  }
  if (Math.abs(linear) > 1e-10) {
    const root = -constant / linear;
    steps.push(["x-i sərbəst buraxaq", `${formatNumber(linear)}x = ${formatNumber(-constant)}.`]);
    steps.push(["Hər iki tərəfi əmsala bölək", `x = ${formatNumber(-constant)} / ${formatNumber(linear)} = ${formatNumber(root)}.`]);
    return { kind: "equation", graph: polynomial, roots: [root], steps, answer: `x = ${formatNumber(root)}` };
  }
  const hasSolution = Math.abs(constant) <= 1e-10;
  steps.push(["Nəticəni yoxlayaq", hasSolution ? "Bərabərlik hər bir x üçün doğrudur." : "Sabit bərabərlik alınır və bu, yanlışdır."]);
  return { kind: "equation", graph: polynomial, roots: [], steps, answer: hasSolution ? "İstənilən x" : "Həll yoxdur" };
}

function drawGraph(polynomial, roots) {
  const canvas = document.querySelector(".solution-graph");
  const bounds = canvas.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(bounds.width * ratio);
  canvas.height = Math.round(bounds.height * ratio);
  const ctx = canvas.getContext("2d");
  ctx.scale(ratio, ratio);
  const width = bounds.width;
  const height = bounds.height;
  const xs = roots.length ? [Math.min(...roots) - 3, Math.max(...roots) + 3] : [-5, 5];
  if (xs[1] - xs[0] < 5) { xs[0] -= 2; xs[1] += 2; }
  const evaluate = x => polynomial[0] + polynomial[1] * x + polynomial[2] * x * x;
  const samples = Array.from({ length: 101 }, (_, index) => evaluate(xs[0] + index * (xs[1] - xs[0]) / 100));
  const maxY = Math.max(4, ...samples.map(Math.abs));
  const ys = [-maxY * 1.15, maxY * 1.15];
  const px = x => 29 + (x - xs[0]) / (xs[1] - xs[0]) * (width - 42);
  const py = y => 8 + (ys[1] - y) / (ys[1] - ys[0]) * (height - 24);
  ctx.clearRect(0, 0, width, height);
  ctx.strokeStyle = "rgba(255,183,77,.14)";
  ctx.lineWidth = 1;
  for (let index = 0; index <= 8; index++) {
    const x = 29 + index * (width - 42) / 8;
    const y = 8 + index * (height - 24) / 5;
    ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x, height - 16); ctx.stroke();
    if (index <= 5) { ctx.beginPath(); ctx.moveTo(29, y); ctx.lineTo(width - 13, y); ctx.stroke(); }
  }
  ctx.strokeStyle = "rgba(255,152,0,.48)";
  ctx.beginPath(); ctx.moveTo(29, py(0)); ctx.lineTo(width - 13, py(0)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(px(0), 8); ctx.lineTo(px(0), height - 16); ctx.stroke();
  ctx.beginPath();
  const progress = { value: 0 };
  const start = performance.now();
  const animate = now => {
    progress.value = Math.min(1, (now - start) / 850);
    const last = Math.max(1, Math.floor(progress.value * (samples.length - 1)));
    ctx.clearRect(29, 8, width - 42, height - 24);
    ctx.strokeStyle = "rgba(255,183,77,.14)";
    for (let index = 0; index <= 8; index++) {
      const x = 29 + index * (width - 42) / 8;
      const y = 8 + index * (height - 24) / 5;
      ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x, height - 16); ctx.stroke();
      if (index <= 5) { ctx.beginPath(); ctx.moveTo(29, y); ctx.lineTo(width - 13, y); ctx.stroke(); }
    }
    ctx.strokeStyle = "rgba(255,152,0,.48)";
    ctx.beginPath(); ctx.moveTo(29, py(0)); ctx.lineTo(width - 13, py(0)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px(0), 8); ctx.lineTo(px(0), height - 16); ctx.stroke();
    ctx.beginPath();
    for (let index = 0; index <= last; index++) {
      const x = xs[0] + index * (xs[1] - xs[0]) / (samples.length - 1);
      const y = Math.max(-maxY * 1.1, Math.min(maxY * 1.1, samples[index]));
      if (!index) ctx.moveTo(px(x), py(y)); else ctx.lineTo(px(x), py(y));
    }
    ctx.strokeStyle = "#FF9800"; ctx.lineWidth = 2.5; ctx.lineCap = "round"; ctx.stroke();
    roots.forEach(root => {
      if (root >= xs[0] && root <= xs[1]) {
        ctx.beginPath(); ctx.arc(px(root), py(0), 3.5, 0, Math.PI * 2);
        ctx.fillStyle = "#FFD54F"; ctx.fill();
      }
    });
    if (progress.value < 1) requestAnimationFrame(animate);
  };
  requestAnimationFrame(animate);
}

function revealAnswer() {
  document.querySelector(".answer-box").classList.add("revealed");
  document.querySelector(".answer-value").style.filter = "none";
  document.querySelector(".answer-scratch").classList.add("cleared");
}

function paintAnswerScratch() {
  const canvas = document.querySelector(".answer-scratch");
  const bounds = canvas.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(bounds.width * ratio);
  canvas.height = Math.round(bounds.height * ratio);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.fillStyle = "#fff";
  context.fillRect(0, 0, bounds.width, bounds.height);
}

function updateScratchProgress() {
  const canvas = document.querySelector(".answer-scratch");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
  let visiblePixels = 0;
  let totalPixels = 0;
  const stride = 4 * 12;
  for (let index = 3; index < pixels.length; index += stride) {
    totalPixels++;
    if (pixels[index] > 16) visiblePixels++;
  }
  if (totalPixels && visiblePixels / totalPixels < 0.45) revealAnswer();
}

const answerScratch = document.querySelector(".answer-scratch");
let scratchingAnswer = false;
function startAnswerScratch(event) {
  scratchingAnswer = true;
  if (event.pointerId !== undefined) answerScratch.setPointerCapture(event.pointerId);
  const bounds = answerScratch.getBoundingClientRect();
  const context = answerScratch.getContext("2d");
  context.globalCompositeOperation = "destination-out";
  context.beginPath();
  context.arc(event.clientX - bounds.left, event.clientY - bounds.top, 17, 0, Math.PI * 2);
  context.fill();
  context.beginPath();
  context.moveTo(event.clientX - bounds.left, event.clientY - bounds.top);
}
function moveAnswerScratch(event) {
  if (!scratchingAnswer) return;
  const bounds = answerScratch.getBoundingClientRect();
  const context = answerScratch.getContext("2d");
  context.globalCompositeOperation = "destination-out";
  context.lineWidth = 34;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.lineTo(event.clientX - bounds.left, event.clientY - bounds.top);
  context.stroke();
}
function finishAnswerScratch() {
  if (!scratchingAnswer) return;
  scratchingAnswer = false;
  updateScratchProgress();
}
answerScratch.addEventListener("pointerdown", startAnswerScratch);
answerScratch.addEventListener("pointermove", moveAnswerScratch);
answerScratch.addEventListener("pointerup", finishAnswerScratch);
["pointercancel", "lostpointercapture"].forEach(name => answerScratch.addEventListener(name, finishAnswerScratch));
answerScratch.addEventListener("mousedown", startAnswerScratch);
answerScratch.addEventListener("mousemove", moveAnswerScratch);
["mouseup", "mouseleave"].forEach(name => answerScratch.addEventListener(name, finishAnswerScratch));
function renderSolution(problem, result) {
  document.querySelector(".empty-state").hidden = true;
  document.querySelector(".solution-state").hidden = false;
  document.querySelector(".solution-problem strong").textContent = formatInput(problem);
  document.querySelector(".answer-value").textContent = result.answer;
  document.querySelector(".answer-value").style.removeProperty("filter");
  const isWordProblem = ["word", "fraction-word", "word-ai"].includes(result.kind);
  document.querySelector(".graph-caption").textContent = result.kind === "word-ai" ? "Məsələyə uyğun şəkilli izah" : result.kind === "arithmetic" ? "Qrafik tələb olunmur" : "x oxu üzrə qiymətlər";
  document.querySelector(".graph-wrap").hidden = result.kind === "arithmetic" || isWordProblem;
  document.querySelector(".answer-box").classList.remove("revealed");
  answerScratch.classList.remove("cleared");
  const stepsList = document.querySelector(".steps-list");
  stepsList.replaceChildren();
  result.steps.forEach(([title, detail], index) => {
    const step = document.createElement("div");
    step.className = "solution-step";
    step.style.animationDelay = `${index * 220}ms`;
    const number = document.createElement("b");
    number.textContent = String(index + 1);
    const copy = document.createElement("div");
    const heading = document.createElement("strong");
    heading.textContent = title;
    copy.append(heading, document.createTextNode(detail));
    step.append(number, copy);
    stepsList.append(step);
  });
  lastGraph = result.kind === "equation" || result.kind === "function"
    ? { polynomial: result.graph, roots: result.roots || [] }
    : null;
  if (lastGraph) drawGraph(lastGraph.polynomial, lastGraph.roots);
  paintAnswerScratch();
}

function isMathExpression(problem) {
  return /^[\d\s.,+\-−–×*/÷^()=xXπpieE]*$/.test(problem);
}

let serverBusyDialog = null;

function showServerBusyModal() {
  if (!serverBusyDialog) {
    serverBusyDialog = document.createElement("dialog");
    serverBusyDialog.className = "busy-dialog";
    serverBusyDialog.setAttribute("aria-labelledby", "busy-dialog-title");
    serverBusyDialog.innerHTML = `
      <button class="busy-dialog-close" type="button" aria-label="Bağla">×</button>
      <h3 class="busy-title" id="busy-dialog-title">Həll edilir</h3>
      <p class="busy-copy">Bir az gözləyin.</p>
    `;
    serverBusyDialog.querySelector(".busy-dialog-close").addEventListener("click", () => serverBusyDialog.close());
    serverBusyDialog.addEventListener("click", event => {
      if (event.target === serverBusyDialog) serverBusyDialog.close();
    });
    document.body.append(serverBusyDialog);
  }
  if (!serverBusyDialog.open) serverBusyDialog.showModal();
}

function serverBusyError() {
  const error = new Error("Server hazır deyil.");
  error.serverBusy = true;
  return error;
}

async function analyzeWordProblem(problem) {
  let response;
  try {
    response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ problem })
    });
  } catch {
    throw serverBusyError();
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 404 || response.status === 503 || response.status >= 500 || !payload.error) {
      throw serverBusyError();
    }
    throw new Error(payload.error);
  }
  if (!payload.understood || !payload.wordProblem || !Array.isArray(payload.wordProblem.actions) || !Array.isArray(payload.steps)) {
    throw new Error("Məsələnin məzmunu dəqiq anlaşılmadı. Mətni bir az aydınlaşdırıb yenidən yoxla.");
  }
  return {
    kind: "word-ai",
    answer: payload.answer,
    wordProblem: payload.wordProblem,
    steps: payload.steps.map(step => [step.title, step.detail])
  };
}

// Həll serveri yalnız lokal inkişafda işləyir. Sayt statik hostinqdə
// (GitHub Pages) yerləşəndə backend olmadığı üçün dərhal mehriban modal göstərilir.
const localSolverHosts = ["localhost", "127.0.0.1", "::1"];
const isLocalDev = localSolverHosts.includes(location.hostname);

solveButton.addEventListener("click", async () => {
  clearError();
  const problem = input.value.trim();
  if (!problem) {
    showError("Həll etmək üçün məsələni yaz və ya aşağıdakı nümunələrdən birini seç.");
    input.focus();
    return;
  }
  if (problem.length > 2000) {
    showError("Məsələ çox uzundur. Zəhmət olmasa 2 000 simvoldan qısa yaz.");
    return;
  }
  if (!isLocalDev) {
    showServerBusyModal();
    return;
  }
  const originalButtonText = solveButton.innerHTML;
  solveButton.disabled = true;
  solveButton.innerHTML = isMathExpression(problem) ? "Həll edilir…" : "Məsələ təhlil olunur…";
  try {
    const result = isMathExpression(problem)
      ? solveMath(problem)
      : await analyzeWordProblem(problem);
    renderSolution(problem, result);
  } catch (error) {
    if (error && error.serverBusy) {
      showServerBusyModal();
    } else {
      showError(error instanceof Error ? error.message : "Məsələni həll edərkən xəta baş verdi.");
    }
  } finally {
    solveButton.disabled = false;
    solveButton.innerHTML = originalButtonText;
  }
});

function resizeDrawingCanvas() {
  const canvas = document.querySelector(".drawing-canvas");
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const ratio = window.devicePixelRatio || 1;
  const previous = document.createElement("canvas");
  previous.width = canvas.width;
  previous.height = canvas.height;
  if (previous.width && previous.height) previous.getContext("2d").drawImage(canvas, 0, 0);
  canvas.width = Math.round(rect.width * ratio);
  canvas.height = Math.round(rect.height * ratio);
  const context = canvas.getContext("2d");
  context.scale(ratio, ratio);
  context.lineWidth = 2.4;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.strokeStyle = "#FFB74D";
  if (previous.width && previous.height) context.drawImage(previous, 0, 0, rect.width, rect.height);
}

const drawingCanvas = document.querySelector(".drawing-canvas");
let drawing = false;
drawingCanvas.addEventListener("pointerdown", event => {
  drawing = true;
  drawingCanvas.setPointerCapture(event.pointerId);
  const bounds = drawingCanvas.getBoundingClientRect();
  drawingCanvas.getContext("2d").beginPath();
  drawingCanvas.getContext("2d").moveTo(event.clientX - bounds.left, event.clientY - bounds.top);
});
drawingCanvas.addEventListener("pointermove", event => {
  if (!drawing) return;
  const bounds = drawingCanvas.getBoundingClientRect();
  const context = drawingCanvas.getContext("2d");
  context.lineTo(event.clientX - bounds.left, event.clientY - bounds.top);
  context.stroke();
});
["pointerup", "pointercancel", "lostpointercapture"].forEach(name => drawingCanvas.addEventListener(name, () => { drawing = false; }));
document.querySelector(".clear-canvas").addEventListener("click", () => drawingCanvas.getContext("2d").clearRect(0, 0, drawingCanvas.width, drawingCanvas.height));
window.addEventListener("resize", () => {
  resizeDrawingCanvas();
  if (lastGraph) drawGraph(lastGraph.polynomial, lastGraph.roots);
  if (!document.querySelector(".solution-state").hidden && !document.querySelector(".answer-box").classList.contains("revealed")) {
    paintAnswerScratch();
  }
});

function displayImage(file) {
  clearError();
  if (!file || !file.type.startsWith("image/")) { showError("Zəhmət olmasa JPG, PNG və ya WEBP formatında şəkil seç."); return; }
  if (file.size > 10 * 1024 * 1024) { showError("Şəklin ölçüsü 10 MB-dan çox olmamalıdır."); return; }
  selectedImage = file;
  const preview = document.querySelector(".image-preview");
  preview.querySelector("img").src = URL.createObjectURL(file);
  preview.hidden = false;
  document.querySelector(".upload-zone").hidden = true;
  document.querySelector(".image-recognize").hidden = false;
}

document.querySelector("#image-input").addEventListener("change", event => displayImage(event.target.files[0]));
document.querySelector(".remove-image").addEventListener("click", () => {
  const image = document.querySelector(".image-preview img");
  if (image.src.startsWith("blob:")) URL.revokeObjectURL(image.src);
  image.removeAttribute("src");
  document.querySelector(".image-preview").hidden = true;
  document.querySelector(".upload-zone").hidden = false;
  document.querySelector(".image-recognize").hidden = true;
  document.querySelector("#image-input").value = "";
  selectedImage = null;
});
const uploadZone = document.querySelector(".upload-zone");
uploadZone.addEventListener("dragover", event => { event.preventDefault(); uploadZone.classList.add("dragover"); });
uploadZone.addEventListener("dragleave", () => uploadZone.classList.remove("dragover"));
uploadZone.addEventListener("drop", event => { event.preventDefault(); uploadZone.classList.remove("dragover"); displayImage(event.dataTransfer.files[0]); });

async function loadOcr() {
  if (!ocrPromise) {
    ocrPromise = new Promise((resolve, reject) => {
      if (window.Tesseract) { resolve(window.Tesseract); return; }
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
      script.onload = () => window.Tesseract ? resolve(window.Tesseract) : reject(new Error("Mətn tanıma kitabxanası yüklənmədi."));
      script.onerror = () => reject(new Error("Mətn tanıma üçün internet bağlantısı lazımdır. Məsələni mətn sahəsinə də yaza bilərsən."));
      document.head.append(script);
    });
  }
  return ocrPromise;
}

async function recognizeText(source, button) {
  clearError();
  const original = button.innerHTML;
  button.disabled = true;
  button.textContent = "Mətn tanınır…";
  try {
    const tesseract = await loadOcr();
    const result = await tesseract.recognize(source, "eng");
    const text = result.data.text.trim();
    if (!text) throw new Error("Şəkildə oxuna bilən mətn tapılmadı. Daha aydın şəkil çək və ya məsələni yaz.");
    setMode("type");
    input.value = text;
    input.focus();
    showError("Tanınan mətni yoxla və lazım olsa düzəlt, sonra «Həll yolunu göstər» düyməsinə bas.");
  } catch (error) {
    showError(error instanceof Error ? error.message : "Mətn tanınarkən xəta baş verdi.");
  } finally {
    button.disabled = false;
    button.innerHTML = original;
  }
}

document.querySelector(".image-recognize").addEventListener("click", event => {
  if (selectedImage) recognizeText(selectedImage, event.currentTarget);
});
document.querySelector(".draw-recognize").addEventListener("click", event => {
  const canvas = document.createElement("canvas");
  canvas.width = drawingCanvas.width;
  canvas.height = drawingCanvas.height;
  const context = canvas.getContext("2d");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(drawingCanvas, 0, 0);
  recognizeText(canvas, event.currentTarget);
});
input.addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") solveButton.click();
});

const lessonPlayer = document.querySelector(".hero-player");

if (lessonPlayer) {
  const LESSON_NS = "http://www.w3.org/2000/svg";
  const lessonRand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const lessonEase = p => p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  const lessonTf = (cx, cy, s) => `translate(${cx} ${cy}) scale(${s.toFixed(3)}) translate(${-cx} ${-cy})`;
  const lessonQuery = selector => lessonPlayer.querySelector(selector);

  class LessonStop {}
  let lessonToken = 0;
  let lessonBasket = [];
  let lessonNeneBasket = [];
  let lessonProblem = null;

  const lessonAppleDef = (id, gradient) => `<g id="${id}">
  <path d="M0 -6 C-7 -13 -21 -12 -21 3 C-21 17 -11 21 0 16 C11 21 21 17 21 3 C21 -12 7 -13 0 -6Z" fill="url(#${gradient})"/>
  <path d="M12 -2 Q17 6 10 16 Q18 10 12 -2Z" fill="#000" opacity=".15"/>
  <ellipse cx="-11" cy="2" rx="3.5" ry="6" fill="#fff" opacity=".35" transform="rotate(20 -11 2)"/>
  <path d="M0 -6 Q1 -14 6 -19" stroke="#4E342E" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  <path d="M4 -14 Q12 -25 22 -20 Q14 -10 4 -14Z" fill="url(#lessonLeaf)"/>
</g>`;

  const LESSON_DEFS = `<defs>
  <radialGradient id="lessonRed" cx="35%" cy="30%" r="75%">
    <stop offset="0" stop-color="#FFA08F"/><stop offset=".4" stop-color="#D94A3F"/><stop offset="1" stop-color="#6E0F0F"/>
  </radialGradient>
  <radialGradient id="lessonGreen" cx="35%" cy="30%" r="75%">
    <stop offset="0" stop-color="#F1FBC4"/><stop offset=".45" stop-color="#9CCC65"/><stop offset="1" stop-color="#33691E"/>
  </radialGradient>
  <linearGradient id="lessonLeaf" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#9CCC65"/><stop offset="1" stop-color="#2E7D32"/>
  </linearGradient>
  <linearGradient id="lessonWicker" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#C58B4E"/><stop offset="1" stop-color="#7A4F26"/>
  </linearGradient>
  ${lessonAppleDef("lessonApRed", "lessonRed")}
  ${lessonAppleDef("lessonApGreen", "lessonGreen")}
</defs>`;

  const lessonColorAt = index => (index % 3 === 1 ? "#lessonApGreen" : "#lessonApRed");
  const lessonBasketShift = 300;
  const lessonBasketPos = index => ({ x: 60 + (index % 5) * 20, y: 306 - Math.floor(index / 5) * 18 });
  const lessonBasketGlobalPos = index => {
    const position = lessonBasketPos(index);
    return { x: position.x + lessonBasketShift, y: position.y };
  };
  const lessonNeneStartX = 760;
  const lessonNeneFinalX = 640;
  const lessonNeneBasketScale = 0.7;
  const lessonNeneBasketTransform = x => `translate(${x},330) scale(${lessonNeneBasketScale}) translate(-100,-330)`;
  const lessonNeneBasketGlobalPos = index => {
    const position = lessonBasketPos(index);
    return {
      x: lessonNeneFinalX + (position.x - 100) * lessonNeneBasketScale,
      y: 330 + (position.y - 330) * lessonNeneBasketScale
    };
  };

  const lessonPerson = (x, id, options) => `<g id="${id}" transform="translate(${x},330) scale(1,${options.scaleY || 1})">
    ${options.long ? `<path d="M-34 -184 Q-46 -130 -32 -112 L32 -112 Q46 -130 34 -184Z" fill="${options.hairColor}"/>` : ""}
    <rect x="-11" y="-72" width="9" height="72" rx="4.5" fill="${options.pants}"/>
    <rect x="2" y="-72" width="9" height="72" rx="4.5" fill="${options.pants}"/>
    <ellipse cx="-7" cy="1" rx="9" ry="4" fill="#111"/>
    <ellipse cx="7" cy="1" rx="9" ry="4" fill="#111"/>
    <rect x="-26" y="-150" width="52" height="84" rx="18" fill="${options.shirt}"/>
    <path d="M-24 -136 Q-40 -112 -40 -84" stroke="${options.shirt}" stroke-width="12" fill="none" stroke-linecap="round"/>
    <path d="M24 -136 Q40 -112 40 -84" stroke="${options.shirt}" stroke-width="12" fill="none" stroke-linecap="round"/>
    <circle cx="-40" cy="-82" r="6.5" fill="${options.skin}"/>
    <circle cx="40" cy="-82" r="6.5" fill="${options.skin}"/>
    <rect x="-6" y="-166" width="12" height="18" fill="${options.skin}"/>
    <circle cx="0" cy="-182" r="28" fill="${options.skin}"/>
    <path d="M-29 -186 Q-30 -212 0 -212 Q30 -212 29 -186 Q14 -199 0 -200 Q-14 -199 -29 -186Z" fill="${options.hairColor}"/>
    ${options.scarf ? `<path d="M-31 -172 Q0 -196 31 -172 Q24 -184 0 -186 Q-24 -184 -31 -172Z" fill="${options.scarf}"/>` : ""}
    <path id="${id}-brow-l" d="M-15 -192 Q-10 -195 -5 -191" stroke="#111" stroke-width="2" fill="none" stroke-linecap="round" opacity="0"/>
    <path id="${id}-brow-r" d="M5 -191 Q10 -195 15 -192" stroke="#111" stroke-width="2" fill="none" stroke-linecap="round" opacity="0"/>
    <circle id="${id}-eye-l" cx="-10" cy="-182" r="2.8" fill="#111"/>
    <circle id="${id}-eye-r" cx="10" cy="-182" r="2.8" fill="#111"/>
    <circle id="${id}-tear" cx="-14" cy="-174" r="3" fill="#7FA8D8" opacity="0"/>
    <path id="${id}-mouth" d="M-6 -167 Q0 -162 6 -167" stroke="#111" stroke-width="2" fill="none" stroke-linecap="round"/>
    <text x="0" y="38" text-anchor="middle" font-size="16" font-weight="700" fill="#D4A853">${options.name}</text>
  </g>`;

  const LESSON_PYTH_BODY = `
  <polygon id="lesson-sqB" points="300,120 120,120 120,300 300,300" fill="rgba(95,175,158,.22)" stroke="#5FAF9E" stroke-width="3" transform="${lessonTf(210, 210, 0)}"/>
  <polygon id="lesson-sqA" points="300,300 540,300 540,540 300,540" fill="rgba(212,168,83,.22)" stroke="#D4A853" stroke-width="3" transform="${lessonTf(420, 420, 0)}"/>
  <polygon id="lesson-sqC" points="300,120 540,300 720,60 480,-120" fill="rgba(127,168,216,.22)" stroke="#7FA8D8" stroke-width="3" transform="${lessonTf(510, 90, 0)}"/>
  <polygon id="lesson-tri-fill" points="300,300 540,300 300,120" fill="rgba(212,168,83,.14)" stroke="none" opacity="0"/>
  <polygon id="lesson-tri" points="300,300 540,300 300,120" fill="none" stroke="#E8C57A" stroke-width="4" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
  <path id="lesson-ra" d="M300 280 L320 280 L320 300" fill="none" stroke="#E8C57A" stroke-width="2" opacity="0"/>
  <text id="lesson-la" x="420" y="284" font-size="22" fill="#E8E6E1" text-anchor="middle" opacity="0">a = 4</text>
  <text id="lesson-lb" x="312" y="214" font-size="22" fill="#E8E6E1" opacity="0">b = 3</text>
  <text id="lesson-lc" x="400" y="250" font-size="22" fill="#E8C57A" text-anchor="middle" opacity="0">c = 5</text>
  <text id="lesson-aB" x="210" y="218" font-size="24" font-weight="700" fill="#E8E6E1" text-anchor="middle" opacity="0">b² = 9</text>
  <text id="lesson-aA" x="420" y="428" font-size="24" font-weight="700" fill="#E8E6E1" text-anchor="middle" opacity="0">a² = 16</text>
  <text id="lesson-aC" x="510" y="98" font-size="24" font-weight="700" fill="#E8E6E1" text-anchor="middle" opacity="0">c² = 25</text>
  <g id="lesson-fx"></g>`;

  const LESSON_APPLE_BODY = `
  <circle cx="700" cy="50" r="26" fill="#273041"/>
  <rect x="0" y="330" width="800" height="130" fill="#1B2E23"/>
  <path d="M0 330 Q200 318 400 330 T800 330 V336 H0Z" fill="#244132"/>
  ${lessonPerson(420, "lesson-aydan", { name: "Aydan", skin: "#E3AC7F", shirt: "#7A5C36", pants: "#1D2A4A", hairColor: "#2E1D12", long: true })}
  <g id="lesson-aydan-bubble" opacity="0" style="transition:opacity .25s ease">
    <rect x="470" y="38" width="190" height="46" rx="18" fill="#E8E6E1" stroke="#D4A853" stroke-width="2"/>
    <path d="M486 82 L464 106 L502 84Z" fill="#E8E6E1" stroke="#D4A853" stroke-width="2"/>
    <text x="565" y="68" text-anchor="middle" font-size="15" font-weight="700" fill="#151515">Alma İstəyirəm!!</text>
  </g>
  ${lessonPerson(220, "lesson-valeh", { name: "Valeh", skin: "#CF9A6E", shirt: "#2E7D5B", pants: "#1D3A2F", hairColor: "#151515", scaleY: 1.2 })}
  ${lessonPerson(lessonNeneStartX, "lesson-nene", { name: "Nənə", skin: "#D9B08C", shirt: "#6F5A7D", pants: "#3A3A4A", hairColor: "#9A9A9A", scarf: "#5B3A7A", scaleY: 0.92 })}
  <g id="lesson-nene-basket" transform="${lessonNeneBasketTransform(lessonNeneStartX)}">
    <path d="M34 268 L166 268 L152 334 Q100 342 48 334Z" fill="url(#lessonWicker)"/>
    <path d="M40 292 L160 292 M44 312 L156 312" stroke="#5C3A1C" stroke-width="2" opacity=".5"/>
    <g id="lesson-neneBAp"></g>
    <rect x="28" y="258" width="144" height="14" rx="7" fill="#B07A3E"/>
  </g>
  <g id="lesson-basket" transform="translate(${lessonBasketShift},0)">
    <path d="M34 268 L166 268 L152 334 Q100 342 48 334Z" fill="url(#lessonWicker)"/>
    <path d="M40 292 L160 292 M44 312 L156 312" stroke="#5C3A1C" stroke-width="2" opacity=".5"/>
    <g id="lesson-bAp"></g>
    <rect x="28" y="258" width="144" height="14" rx="7" fill="#B07A3E"/>
  </g>
  <g id="lesson-fx"></g>`;

  function lessonEl(tag, attrs, parent) {
    const node = document.createElementNS(LESSON_NS, tag);
    for (const key in attrs) node.setAttribute(key, attrs[key]);
    if (parent) parent.appendChild(node);
    return node;
  }

  function lessonAnim(t, duration, fn) {
    return new Promise((resolve, reject) => {
      const start = performance.now();
      const step = now => {
        if (t !== lessonToken) {
          reject(new LessonStop());
          return;
        }
        const progress = Math.min(1, (now - start) / duration);
        fn(lessonEase(progress));
        if (progress < 1) requestAnimationFrame(step); else resolve();
      };
      requestAnimationFrame(step);
    });
  }

  function lessonWait(t, ms) {
    return new Promise((resolve, reject) => {
      setTimeout(() => t === lessonToken ? resolve() : reject(new LessonStop()), ms);
    });
  }

  function lessonFade(t, selectors, duration) {
    const nodes = selectors.map(lessonQuery).filter(Boolean);
    return lessonAnim(t, duration, q => nodes.forEach(node => node.setAttribute("opacity", q)));
  }

  function lessonGrow(t, selector, cx, cy, duration) {
    const node = lessonQuery(selector);
    if (!node) return Promise.resolve();
    return lessonAnim(t, duration, q => node.setAttribute("transform", lessonTf(cx, cy, q)));
  }

  function lessonSay(text, math = "") {
    lessonQuery(".lesson-caption").textContent = text;
    lessonQuery(".lesson-math").textContent = math;
  }

  function lessonScene(viewBox, body) {
    const stage = lessonQuery(".lesson-stage");
    stage.setAttribute("viewBox", viewBox);
    stage.innerHTML = LESSON_DEFS + body;
  }

  async function lessonPyth(t) {
    lessonScene("-100 -150 1000 700", LESSON_PYTH_BODY);
    lessonSay("Düzbucaqlı üçbucaq çəkirik. Düz bucaq C təpəsindədir.");
    await lessonAnim(t, 1800, q => lessonQuery("#lesson-tri").setAttribute("stroke-dashoffset", 1 - q));
    await lessonFade(t, ["#lesson-tri-fill"], 500);
    await lessonWait(t, 400);

    lessonSay("Düz bucaq qarşısındakı tərəf hipotenuzadır (c). Digər iki tərəf katetlərdir (a və b).");
    await lessonFade(t, ["#lesson-ra", "#lesson-la", "#lesson-lb", "#lesson-lc"], 700);
    await lessonWait(t, 1800);

    lessonSay("Hər tərəf üzərində kvadrat qururuq. Kvadratın sahəsi tərəfin uzunluğunun kvadratına bərabərdir.");
    await lessonGrow(t, "#lesson-sqB", 210, 210, 650);
    await lessonFade(t, ["#lesson-aB"], 400);
    await lessonGrow(t, "#lesson-sqA", 420, 420, 650);
    await lessonFade(t, ["#lesson-aA"], 400);
    await lessonGrow(t, "#lesson-sqC", 510, 90, 650);
    await lessonFade(t, ["#lesson-aC"], 400);
    await lessonWait(t, 1200);

    lessonSay("Qayda: katetlərin kvadratları cəmi hipotenuzanın kvadratına bərabərdir.", "a² + b² = c²");
    await lessonWait(t, 2800);

    lessonSay("Ədədləri yerinə qoyuruq.", "4² + 3² = 16 + 9 = 25");
    await lessonWait(t, 2400);

    lessonSay("Kvadrat kökünü alsaq, c = 5 olur.", "c = √25 = 5");
    await lessonWait(t, 2600);
  }

  async function lessonPutApple(t, instant = false) {
    const index = lessonBasket.length;
    const position = lessonBasketPos(index);
    const color = lessonColorAt(index);
    const node = lessonEl("use", { href: color }, lessonQuery("#lesson-bAp"));
    lessonBasket.push({ node, color });
    if (instant) {
      node.setAttribute("transform", `translate(${position.x},${position.y}) scale(0.55)`);
    } else {
      await lessonAnim(t, 320, q => node.setAttribute("transform", `translate(${position.x},${position.y}) scale(${(0.55 * q).toFixed(3)})`));
    }
  }

  function lessonTakeApple() {
    const { node, color } = lessonBasket.pop();
    node.remove();
    return { position: lessonBasketGlobalPos(lessonBasket.length), color };
  }

  function lessonPutNeneApple(index) {
    const position = lessonBasketPos(index);
    const color = lessonColorAt(index);
    const node = lessonEl("use", { href: color }, lessonQuery("#lesson-neneBAp"));
    node.setAttribute("transform", `translate(${position.x},${position.y}) scale(0.55)`);
    lessonNeneBasket.push({ node, color });
  }

  function lessonTakeNeneApple() {
    const { node, color } = lessonNeneBasket.pop();
    node.remove();
    return { position: lessonNeneBasketGlobalPos(lessonNeneBasket.length), color };
  }

  function lessonSetMood(id, mood) {
    const mouth = lessonQuery(`#${id}-mouth`);
    if (!mouth) return;
    const sad = mood === "sad";
    mouth.setAttribute("d", sad ? "M-7 -164 Q0 -172 7 -164" : "M-6 -167 Q0 -162 6 -167");
    lessonQuery(`#${id}-brow-l`).setAttribute("opacity", sad ? "1" : "0");
    lessonQuery(`#${id}-brow-r`).setAttribute("opacity", sad ? "1" : "0");
    lessonQuery(`#${id}-tear`).setAttribute("opacity", sad ? "1" : "0");
    lessonQuery(`#${id}-eye-l`).setAttribute("r", sad ? "2.2" : "2.8");
    lessonQuery(`#${id}-eye-r`).setAttribute("r", sad ? "2.2" : "2.8");
    const bubble = lessonQuery("#lesson-aydan-bubble");
    if (bubble) bubble.setAttribute("opacity", sad ? "1" : "0");
  }

  function lessonFlyApple(t, a, b, color, duration, lift, shrink) {
    const node = lessonEl("use", { href: color }, lessonQuery("#lesson-fx"));
    const middleX = (a.x + b.x) / 2;
    const middleY = Math.min(a.y, b.y) - lift;
    return lessonAnim(t, duration, q => {
      const x = (1 - q) * (1 - q) * a.x + 2 * (1 - q) * q * middleX + q * q * b.x;
      const y = (1 - q) * (1 - q) * a.y + 2 * (1 - q) * q * middleY + q * q * b.y;
      const scale = shrink
        ? 0.8 * (1 - Math.pow(Math.max(0, (q - 0.6) / 0.4), 1.5))
        : 0.8 + 0.08 * Math.sin(Math.PI * q);
      node.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${scale.toFixed(3)})`);
    }).finally(() => node.remove());
  }

  function lessonPopText(t, x, y, text, color) {
    const node = lessonEl("text", { x, y, "text-anchor": "middle", "font-size": 20, "font-weight": 700, fill: color }, lessonQuery("#lesson-fx"));
    node.textContent = text;
    lessonAnim(t, 900, q => {
      node.setAttribute("y", y - 30 * q);
      node.setAttribute("opacity", 1 - q);
    }).catch(() => {}).finally(() => node.remove());
  }

  function lessonConfetti(t) {
    const colors = ["#D94A3F", "#D4A853", "#5FAF9E", "#7FA8D8", "#A77FD6"];
    for (let index = 0; index < 40; index += 1) {
      const node = lessonEl("rect", { width: 7, height: 11, fill: colors[index % colors.length] }, lessonQuery("#lesson-fx"));
      const x0 = lessonRand(20, 780);
      const dx = lessonRand(-60, 60);
      const duration = lessonRand(2200, 3000);
      node.setAttribute("transform", `translate(${x0},-40)`);
      setTimeout(() => {
        if (t !== lessonToken) {
          node.remove();
          return;
        }
        lessonAnim(t, duration, q => node.setAttribute("transform", `translate(${x0 + dx * q},${-40 + 520 * q}) rotate(${720 * q})`))
          .catch(() => {}).finally(() => node.remove());
      }, lessonRand(0, 700));
    }
  }

  async function lessonApples(t) {
    const { A, g, e, h, left, fin } = lessonProblem;
    lessonScene("0 -10 800 460", LESSON_APPLE_BODY);
    lessonBasket = [];
    lessonNeneBasket = [];
    for (let index = 0; index < h; index += 1) lessonPutNeneApple(index);

    lessonSay(`Aydanın ${A} alması var.`, `Aydan: ${A} alma`);
    for (let index = 0; index < A; index += 1) await lessonPutApple(t, true);
    await lessonWait(t, 1200);

    lessonSay(`Aydan ${g} almanı Valehə verir.`, `${A} − ${g} = ${A - g}`);
    for (let index = 0; index < g; index += 1) {
      const { position, color } = lessonTakeApple();
      await lessonFlyApple(t, position, { x: 220, y: 236 }, color, 850, 120, false);
      lessonPopText(t, 220, 190, "+1", "#7FD39A");
      await lessonWait(t, 350);
    }
    await lessonWait(t, 400);

    lessonSay(`Aydan ${e} almanı yeyir.`, `${A - g} − ${e} = ${left}`);
    for (let index = 0; index < e; index += 1) {
      const { position, color } = lessonTakeApple();
      await lessonFlyApple(t, position, { x: 420, y: 162 }, color, 800, 80, true);
      lessonPopText(t, 420, 120, "nam!", "#FFB86B");
      await lessonWait(t, 450);
    }
    await lessonWait(t, 500);
    lessonSetMood("lesson-aydan", "sad");
    await lessonWait(t, 900);

    lessonSay(`Nənə gəlir və Aydana ${h} alma verir.`, `${left} + ${h} = ${left + h}`);
    await lessonAnim(t, 1500, q => {
      const x = lessonNeneStartX + (lessonNeneFinalX - lessonNeneStartX) * q;
      lessonQuery("#lesson-nene").setAttribute("transform", `translate(${x},330) scale(1,0.92)`);
      lessonQuery("#lesson-nene-basket").setAttribute("transform", lessonNeneBasketTransform(x));
    });
    for (let index = 0; index < h; index += 1) {
      const { position, color } = lessonTakeNeneApple();
      const target = lessonBasketGlobalPos(lessonBasket.length);
      await lessonFlyApple(t, position, target, color, 850, 150, false);
      await lessonPutApple(t);
      if (index === 0) lessonSetMood("lesson-aydan", "happy");
      lessonPopText(t, target.x, target.y - 26, "+1", "#7FD39A");
      await lessonWait(t, 300);
    }
    await lessonWait(t, 500);

    lessonSay("Aydanın neçə alması olacaq?", `${A} − ${g} − ${e} + ${h} = ?`);
    await lessonWait(t, 2400);

    lessonSay(`Cavab: Aydanın ${fin} alması olacaq!`, `${A} − ${g} − ${e} + ${h} = ${fin}`);
    lessonConfetti(t);
  }

  function lessonMakeProblem(A, g, e, h) {
    return { A, g, e, h, left: A - g - e, fin: A - g - e + h };
  }

  function lessonRunScene(which) {
    const t = ++lessonToken;
    (async () => {
      try {
        if (which === "pyth") {
          await lessonPyth(t);
          await lessonWait(t, 1200);
        }
        // Pifaqor bitəndən sonra alma məsələsi gəlir
        await lessonApples(t);
      } catch (error) {
        if (!(error instanceof LessonStop)) console.error(error);
      }
    })();
  }

  lessonProblem = lessonMakeProblem(8, 2, 4, 6);
  lessonRunScene("pyth");
}
