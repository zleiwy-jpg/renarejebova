/* Yoxlama serverini öz kompüterində işə salır (http://127.0.0.1:8787).
   Açar ilə:  $env:ANTHROPIC_API_KEY="..."; $env:CLASS_CODE="1234"; node local.mjs
   Açarsız:   node local.mjs --demo   (hazır nümunə nəticə qaytarır, kod: demo) */
import http from "node:http";
import worker, { summarize } from "./worker.js";

const demo = process.argv.includes("--demo");
const env = {
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  CLASS_CODE: process.env.CLASS_CODE,
  MODEL: process.env.MODEL,
  ALLOWED_ORIGINS: "http://127.0.0.1:8001,http://localhost:8001,http://localhost,http://127.0.0.1"
};

const sample = summarize({
  advice: "Nümunə nəticədir. Kəsrlərlə vurmanı bir daha təkrarla.",
  questions: [
    { number: "1", question: "30 · 3/5 ifadəsinin qiyməti", correct_answer: "18", student_answer: "18", status: "correct", explanation: "30 · 3 / 5 = 18." },
    { number: "2", question: "2x + 3 = 11 tənliyinin kökü", correct_answer: "B", student_answer: "C", status: "wrong", explanation: "2x = 8, deməli x = 4." },
    { number: "3", question: "Katetləri 3 və 4 olan üçbucağın hipotenuzu", correct_answer: "5", student_answer: "", status: "blank", explanation: "c² = 9 + 16 = 25, c = 5." },
    { number: "4", question: "Oxunmayan sual", correct_answer: "", student_answer: "", status: "unclear", explanation: "Şəkil bulanıqdır, yenidən çək." }
  ]
});

http.createServer(async (req, res) => {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 13_000_000) return req.destroy();
    chunks.push(chunk);
  }
  const body = chunks.length ? Buffer.concat(chunks) : undefined;

  let response;
  if (demo && req.method === "POST") {
    const ok = JSON.parse(body.toString() || "{}").code === "demo";
    response = new Response(JSON.stringify(ok ? sample : { error: "Sinif kodu səhvdir. Kodu müəllimdən soruş." }), {
      status: ok ? 200 : 401,
      headers: { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": req.headers.origin || "*" }
    });
  } else {
    response = await worker.fetch(new Request(`http://127.0.0.1:8787${req.url}`, {
      method: req.method,
      headers: req.headers,
      body: ["GET", "HEAD", "OPTIONS"].includes(req.method) ? undefined : body
    }), env);
  }
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}).listen(8787, "127.0.0.1", () => console.log(`Yoxlama serveri: http://127.0.0.1:8787${demo ? " (demo)" : ""}`));
