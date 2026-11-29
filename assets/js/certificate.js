/* Online sınaqda yüksək nəticə üçün sertifikat.
   Hədd dəyişəndə pages/sinaq.html və index.html-dəki "85%" yazılarını da dəyiş. */
(() => {
  "use strict";

  const minimumScore = 85;
  const levels = { "middle-school": "Orta məktəb", abituriyent: "Abituriyent" };
  const months = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avqust", "sentyabr", "oktyabr", "noyabr", "dekabr"];

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  // mətn sığmırsa şrift kiçilir
  function line(context, text, y, size, font, color, maxWidth = 1300) {
    let current = size;
    do {
      context.font = font.replace("#", `${current}px`);
      current -= 2;
    } while (context.measureText(text).width > maxWidth && current > 16);
    context.fillStyle = color;
    context.fillText(text, 800, y);
  }

  async function draw(data) {
    try {
      await Promise.all(['700 60px "Montserrat"', '400 30px "Inter"', '600 30px "Inter"'].map(font => document.fonts.load(font, "Əəşğ")));
    } catch {}

    const canvas = document.createElement("canvas");
    canvas.width = 1600;
    canvas.height = 1131; // A4 üfüqi nisbəti
    const context = canvas.getContext("2d");
    const ink = "#17263A";
    const gold = "#A87A24";
    const muted = "#5B6675";
    const head = '700 # "Montserrat", sans-serif';
    const body = '400 # "Inter", sans-serif';
    const strong = '600 # "Inter", sans-serif';

    context.fillStyle = "#FBF8F0";
    context.fillRect(0, 0, 1600, 1131);
    context.strokeStyle = ink;
    context.lineWidth = 14;
    context.strokeRect(40, 40, 1520, 1051);
    context.strokeStyle = gold;
    context.lineWidth = 3;
    context.strokeRect(68, 68, 1464, 995);

    // künclərdə dəftər toru
    context.strokeStyle = "rgba(23, 38, 58, 0.07)";
    context.lineWidth = 1;
    for (const [x, y] of [[90, 90], [1270, 801]]) {
      for (let step = 0; step <= 240; step += 24) {
        context.beginPath();
        context.moveTo(x + step, y);
        context.lineTo(x + step, y + 240);
        context.moveTo(x, y + step);
        context.lineTo(x + 240, y + step);
        context.stroke();
      }
    }

    context.textAlign = "center";
    context.textBaseline = "alphabetic";
    line(context, "Rəna Rəcəbova.az", 175, 34, strong, gold);
    line(context, "SERTİFİKAT", 305, 96, head, ink);
    line(context, "Riyaziyyat üzrə onlayn sınaq", 362, 30, body, muted);
    line(context, "Bu sertifikat təqdim olunur", 462, 28, body, muted);
    line(context, data.name, 560, 70, head, ink, 1200);
    context.fillStyle = gold;
    context.fillRect(480, 590, 640, 3);
    line(context, `Onlayn sınaqda ${data.score}% nəticə göstərdiyi üçün`, 665, 34, body, ink);
    line(context, `${data.total} sualdan ${data.correct}-i düzgün cavablandırılıb`, 715, 28, body, muted);
    line(context, [levels[data.level], data.topic].filter(Boolean).join(" · "), 765, 28, strong, ink);

    const date = new Date();
    const dateText = `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
    context.fillStyle = ink;
    context.fillRect(230, 935, 360, 2);
    context.fillRect(1010, 935, 360, 2);
    context.font = strong.replace("#", "30px");
    context.fillText(dateText, 410, 915);
    context.fillText("Rəcəbova Rəna", 1190, 915);
    context.fillStyle = muted;
    context.font = body.replace("#", "22px");
    context.fillText("Tarix", 410, 972);
    context.fillText("Riyaziyyat müəllimi", 1190, 972);

    // möhür: Pifaqor fiquru
    context.beginPath();
    context.arc(800, 915, 84, 0, Math.PI * 2);
    context.strokeStyle = gold;
    context.lineWidth = 4;
    context.stroke();
    context.beginPath();
    context.arc(800, 915, 72, 0, Math.PI * 2);
    context.lineWidth = 1.5;
    context.stroke();
    context.fillStyle = gold;
    context.font = head.replace("#", "44px");
    context.fillText(`${data.score}%`, 800, 930);

    return canvas;
  }

  async function attach(container, data) {
    if (data.score < minimumScore) {
      const note = make("p", "certificate-missed", `Sertifikat ${minimumScore}% və daha yüksək nəticəyə verilir. Mövzuları təkrarla və yenidən cəhd et.`);
      container.querySelector(".result-breakdown").after(note);
      return;
    }

    const box = make("section", "certificate");
    box.setAttribute("aria-label", "Sertifikat");
    box.append(
      make("h3", "", "Təbriklər, sertifikat qazandın!"),
      make("p", "", "Sertifikatı indi yüklə: səhifə bağlananda və ya yeni sınaq başlayanda yenidən açılmayacaq.")
    );
    container.querySelector(".result-breakdown").after(box);

    const canvas = await draw(data);
    const preview = make("img", "certificate-preview");
    preview.src = canvas.toDataURL("image/png");
    preview.alt = `${data.name} üçün ${data.score}% nəticə sertifikatı`;

    const download = make("a", "certificate-download", "Sertifikatı yüklə");
    download.href = preview.src;
    download.download = "sertifikat-rena-recebova.png";

    const message = `Salam! Mən ${data.name}. Onlayn sınaqda ${data.score}% nəticə göstərib sertifikat qazandım.`;
    const share = make("a", "certificate-share", "Müəllimə WhatsApp ilə xəbər ver");
    share.href = `https://wa.me/994707160585?text=${encodeURIComponent(message)}`;
    share.target = "_blank";
    share.rel = "noopener noreferrer";

    const actions = make("div", "certificate-actions");
    actions.append(download, share);
    box.append(preview, actions);
  }

  window.RenaCertificate = { attach, minimumScore };
})();
