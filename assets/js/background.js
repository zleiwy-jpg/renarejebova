/* Saytın canlı fonu: dəftər toru, funksiya qrafikləri və çevrə.
   Hər şey sönük çəkilir ki, mətnin oxunmasına mane olmasın. */
(() => {
  "use strict";

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return;
  canvas.className = "site-background";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);

  const CELL = 32;
  const PAPER = "232, 230, 225";
  const GOLD = "212, 168, 83";
  const BLUE = "127, 179, 213";
  const GREEN = "134, 197, 168";

  // base: ekran hündürlüyündə yeri, amplitude və period pikslə, speed radian/saniyə
  const curves = [
    { color: GOLD, alpha: 0.24, base: 0.74, amplitude: 58, period: 620, speed: 0.22 },
    { color: BLUE, alpha: 0.15, base: 0.80, amplitude: 38, period: 430, speed: -0.16 },
    { color: GREEN, alpha: 0.11, base: 0.24, amplitude: 30, period: 760, speed: 0.12 }
  ];

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let width = 0;
  let height = 0;
  let frame = 0;
  let lastDraw = 0;

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw(lastDraw);
  }

  function line(x1, y1, x2, y2, color) {
    context.strokeStyle = color;
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.stroke();
  }

  function dot(x, y, radius, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }

  // Tor səhifə ilə birlikdə yavaş sürüşür (dərinlik hissi)
  function drawGrid() {
    const shift = window.scrollY * 0.15;
    context.lineWidth = 1;

    for (let column = 0, x = (width / 2) % CELL; x <= width; x += CELL, column += 1) {
      const index = Math.round((x - width / 2) / CELL);
      line(Math.round(x) + 0.5, 0, Math.round(x) + 0.5, height, `rgba(${PAPER}, ${index % 5 ? 0.026 : 0.05})`);
    }

    const first = Math.floor(shift / CELL);
    for (let index = first; index * CELL - shift <= height; index += 1) {
      const y = Math.round(index * CELL - shift) + 0.5;
      line(0, y, width, y, `rgba(${PAPER}, ${index % 5 ? 0.026 : 0.05})`);
    }
  }

  function curveY(curve, x, time) {
    return height * curve.base + curve.amplitude * Math.sin((x / curve.period) * Math.PI * 2 + time * curve.speed);
  }

  function drawCurves(time) {
    curves.forEach(curve => {
      context.lineWidth = 1.5;
      context.strokeStyle = `rgba(${curve.color}, ${curve.alpha})`;
      context.beginPath();
      for (let x = 0; x <= width + 8; x += 8) {
        const y = curveY(curve, x, time);
        if (x === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.stroke();
    });

    // Qızılı qrafik üzrə hərəkət edən nöqtə və onun proyeksiyası
    const main = curves[0];
    const x = ((time * 34) % (width + 120)) - 60;
    const y = curveY(main, x, time);
    context.lineWidth = 1;
    context.setLineDash([3, 5]);
    line(x, y, x, height, `rgba(${GOLD}, 0.18)`);
    context.setLineDash([]);
    dot(x, y, 3.5, `rgba(${GOLD}, 0.75)`);
  }

  // Sağ yuxarıda yavaş dönən radiuslu çevrə
  function drawCircle(time) {
    const radius = Math.max(90, Math.min(width, height) * 0.2);
    const cx = width - radius * 0.55;
    const cy = radius * 1.25;
    const angle = time * 0.14;
    const px = cx + radius * Math.cos(angle);
    const py = cy - radius * Math.sin(angle);

    context.lineWidth = 1;
    context.strokeStyle = `rgba(${PAPER}, 0.08)`;
    context.beginPath();
    context.arc(cx, cy, radius, 0, Math.PI * 2);
    context.stroke();
    line(cx - radius - 24, cy, cx + radius + 24, cy, `rgba(${PAPER}, 0.07)`);
    line(cx, cy - radius - 24, cx, cy + radius + 24, `rgba(${PAPER}, 0.07)`);
    line(cx, cy, px, py, `rgba(${GOLD}, 0.28)`);
    context.setLineDash([3, 5]);
    line(px, py, px, cy, `rgba(${BLUE}, 0.24)`);
    line(px, py, cx, py, `rgba(${GREEN}, 0.2)`);
    context.setLineDash([]);
    dot(px, py, 3, `rgba(${GOLD}, 0.6)`);
  }

  function draw(milliseconds) {
    // Hərəkəti azaltmaq istəyənlər üçün sabit bir an çəkilir
    const time = reducedMotion.matches ? 9 : milliseconds / 1000;
    context.clearRect(0, 0, width, height);
    drawGrid();
    drawCircle(time);
    drawCurves(time);
  }

  function animate(now) {
    frame = window.requestAnimationFrame(animate);
    if (now - lastDraw < 32) return; // ~30 kadr/saniyə kifayətdir
    lastDraw = now;
    draw(now);
  }

  function start() {
    window.cancelAnimationFrame(frame);
    if (reducedMotion.matches) draw(0);
    else frame = window.requestAnimationFrame(animate);
  }

  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("scroll", () => {
    if (reducedMotion.matches) draw(0);
  }, { passive: true });
  reducedMotion.addEventListener?.("change", start);

  resize();
  start();
})();
