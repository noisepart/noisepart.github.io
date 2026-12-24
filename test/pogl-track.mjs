// Pogl판(폴더를 8125로 띄움)이 기록을 남기는지, 기록 서버가 없어도 게임이 되는지
import {createRequire} from "node:module"; const {chromium} = createRequire(import.meta.url)(process.argv[2]);
let bad = 0; const ok = (n, v, x = "") => { if (!v) bad++; console.log(v ? "통과" : "실패", n, x); };
const b = await chromium.launch();
for (const mode of ["정상", "서버 없음", "자동 검사"]){
  const p = await (await b.newContext({viewport:{width:390, height:844}})).newPage(), got = [], errs = [];
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
  if (mode !== "자동 검사") await p.addInitScript(() => Object.defineProperty(navigator, "webdriver", {get:() => false}));
  await p.route("https://api.ohsangplay.com/**", r => { got.push({url:r.request().url(), ...JSON.parse(r.request().postData())}); return mode === "정상" ? r.fulfill({status:204, headers:{"access-control-allow-origin":"*"}}) : r.abort(); });
  await p.goto("http://127.0.0.1:8125/"); await p.waitForFunction(() => !document.querySelector("#startBtn").disabled);
  await p.click("#soloBtn"); await p.locator("#grid button.c").nth(48).click(); await p.locator("#grid button.c").nth(42).click(); await p.waitForTimeout(300); await p.click("#oneBtn"); await p.click("#publishBtn"); await p.waitForTimeout(300); await p.click("#sheetCancel"); await p.click("#backBtn"); await p.click("#joinBtn"); await p.waitForTimeout(300);
  await p.locator("#listBody .card").first().getByRole("button", {name:"듣기"}).click(); await p.waitForTimeout(400); const playing = await p.locator("#song").isVisible();
  if (mode === "자동 검사") await p.waitForTimeout(500); else await p.waitForTimeout(20500);
  const ev = got.flatMap(g => g.ev), has = (e, k) => ev.some(x => x.e === e && (k === undefined || x.k === k));
  if (mode === "정상") ok("Pogl판이 기록을 보냄", got[0]?.plat === "pogl" && got[0].url.endsWith("/choir/api/events") && has("open") && has("game_start", "empty") && has("neighbor", "grandpa") && has("listen") && has("publish_open", "missing") && has("song_open", "2"), ev.map(x => [x.e, x.mode, x.k].filter(Boolean).join(":")).join(" "));
  if (mode === "서버 없음") ok("기록 서버가 없어도 게임이 됨", playing && got.length > 0 && !errs.some(e => !/Failed to load resource/.test(e)), errs.join());
  if (mode === "자동 검사") ok("자동 검사 접속은 세지 않음", got.length === 0 && errs.length === 0, errs.join());
}
await b.close(); process.exit(bad ? 1 : 0);
