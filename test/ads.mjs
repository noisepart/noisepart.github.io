// 배너 자리 검사 (가짜 광고): node test/ads.mjs <playwright 경로> [화면 저장 폴더]
import {createRequire} from "node:module"; import {createServer} from "node:http"; import {readFileSync, existsSync, mkdirSync} from "node:fs";
const {chromium} = createRequire(import.meta.url)(process.argv[2] || "playwright"), out = process.argv[3]; if (out) mkdirSync(out, {recursive:true});
const MIME = {html:"text/html", js:"text/javascript", css:"text/css", woff2:"font/woff2", mp3:"audio/mpeg"};
const srv = createServer((q, r) => { const f = "web" + (q.url.split("?")[0].replace(/\/$/, "/index.html")); if (!existsSync(f)){ r.writeHead(404); return r.end(); } r.writeHead(200, {"content-type":MIME[f.split(".").pop()] || ""}); r.end(readFileSync(f)); }).listen(8131);
let bad = 0; const ok = (n, v, x = "") => { if (!v) bad++; console.log(v ? "통과" : "실패", n, x); };
const b = await chromium.launch(existsSync("/usr/bin/chromium") ? {executablePath:"/usr/bin/chromium"} : {});
for (const [w, h, ad] of [[360, 640, 56], [390, 844, 61], [412, 915, 64]]){
  const p = await b.newPage({viewport:{width:w, height:h}}), errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.route("https://**", r => r.abort());
  await p.addInitScript(ad => {
    const mem = {}; window.__log = []; let h;
    const box = () => { let e = document.querySelector("#fakead"); if (!e){ e = document.createElement("div"); e.id = "fakead"; e.style.cssText = `position:fixed;left:0;right:0;bottom:0;height:${ad}px;background:#ddd;z-index:99;font:14px sans-serif;color:#333;text-align:center;line-height:${ad}px`; e.textContent = "광고"; document.body.append(e); } return e; };
    window.choirNative = {platform:"android", store:{get:async k => mem[k] ?? null, set:async (k, v) => { mem[k] = v; }}, onActive(){}, onBack(){}, exit(){}, login:async () => ({}),
      ads:{async start(o){ h = o; window.__fail = o.fail; }, async show(q){ window.__log.push("show " + q); box().hidden = false; h.size(ad); }, async hide(){ window.__log.push("hide"); box().hidden = true; h.size(0); }}};
  }, ad);
  await p.goto("http://127.0.0.1:8131/"); await p.waitForFunction(() => !document.querySelector("#startBtn").disabled, null, {timeout:20000}); await p.waitForTimeout(600);
  const log = () => p.evaluate(() => window.__log.join()), over = s => p.evaluate(([s, ad]) => [...document.querySelectorAll(s)].filter(e => e.offsetParent && !e.closest("#listBody")).map(e => innerHeight - ad - e.getBoundingClientRect().bottom).reduce((a, x) => Math.min(a, x), 999), [s, ad]);
  const seen = () => p.evaluate(() => { const e = document.querySelector("#fakead"); return !!e && !e.hidden; }), shot = async n => out && p.screenshot({path:`${out}/${w}-${n}.png`});
  ok(`${w} 첫 화면에 배너`, await log() === "show home"); const g = await over("#home button"); ok(`${w} 단추와 떨어져 있음`, g >= 8, Math.round(g) + "px"); await shot("home");
  const grid = await p.evaluate(() => document.querySelector("#homeGrid").getBoundingClientRect().height); ok(`${w} 첫 화면 아파트가 보임`, grid > 120, Math.round(grid) + "px");
  await p.click("#joinBtn"); await p.waitForTimeout(900); ok(`${w} 목록에 배너`, (await log()).endsWith("show list") && await seen()); await shot("list");
  ok(`${w} 목록 끝까지 가리지 않음`, await p.evaluate(ad => document.querySelector("#listBody").getBoundingClientRect().bottom <= innerHeight - ad, ad));
  await p.click("#listBack"); await p.waitForTimeout(400); await p.click("#startBtn"); await p.waitForTimeout(700); ok(`${w} 만들기 화면에는 없음`, !await seen() && !await p.evaluate(() => document.querySelector("#app").classList.contains("adbar"))); await shot("make");
  await p.click("#backBtn"); await p.waitForTimeout(700); ok(`${w} 돌아오면 다시`, await seen());
  await p.evaluate(() => window.__fail()); await p.waitForTimeout(300); ok(`${w} 광고가 없으면 자리도 없앰`, !await seen() && !await p.evaluate(() => document.querySelector("#app").classList.contains("adbar")));
  ok(`${w} 오류 없음`, !errs.length, errs.join()); await p.close();
}
await b.close(); srv.close(); process.exit(bad ? 1 : 0);
