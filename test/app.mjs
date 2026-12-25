// 앱 화면과 진짜 서버를 함께 쓰는 검사
import {createRequire} from "node:module"; const {chromium} = createRequire(import.meta.url)(process.argv[2]);
let bad = 0; const ok = (n, v, x = "") => { if (!v) bad++; console.log(v ? "통과" : "실패", n, x); };
const b = await chromium.launch(), run = Date.now(), shots = "test/shots/";
async function open(u){
  const c = await b.newContext({viewport:{width:360, height:740}}), p = await c.newPage(); p.ctx = c; p.on("pageerror", e => { bad++; console.log("오류", u, e.message); });
  await p.addInitScript(([dev]) => { window.CHOIR = {api:"http://127.0.0.1:8787/choir", dev}; }, [u + run]);
  await p.goto("http://127.0.0.1:8124/"); await ready(p); return p;
}
const ready = p => p.waitForFunction(() => !document.querySelector("#startBtn").disabled);
const tap = async (p, x, f) => { await p.locator("#grid button.c").nth((6 - f) * 8 + x).click(); await p.waitForTimeout(60); };
const login = async p => { await p.waitForSelector(".applayer:not([hidden])"); const locked = await p.locator(".applayer .dev").isDisabled(); await p.check("#termsCheck"); await p.click(".applayer .dev"); return locked; };
const agree = async p => { await p.waitForSelector("#sheet:not([hidden])"); await p.check("#agreeKeep"); await p.check("#agreeOwn"); await p.click("#sheetOk"); await p.waitForSelector("#song:not([hidden])", {timeout:15000}); };
const feed = async p => { await p.click("#joinBtn"); await p.waitForFunction(() => document.querySelectorAll("#listBody .card").length > 3); };
const A = await open("A");
await A.click("#soloBtn"); await tap(A, 0, 0); await tap(A, 2, 2);
ok("자동 저장 표시", (await A.textContent("#make [data-save]")) === "자동 저장됨");
await A.reload(); await ready(A); ok("껐다 켜도 노래가 남음", (await A.textContent("#startBtn")).includes("이어서"));
await A.click("#startBtn"); await A.click("#publishBtn");
await A.waitForSelector(".applayer:not([hidden])"); await A.screenshot({path:shots + "login.png"});
ok("동의 전 로그인 잠김", await login(A)); await agree(A); ok("로그인하고 바로 공개", true);
await A.reload(); await ready(A);
await A.waitForTimeout(15500);
const B = await open("B"); await feed(B);
const first = B.locator('#listBody .card:not([data-id^="seed"])').first(); ok("다른 사람에게 노래가 보임", await first.count() === 1, await first.innerText());
await first.getByRole("button", {name:"이어 붙이기"}).click(); await B.waitForSelector("#prevStrip:not([hidden])"); await tap(B, 1, 1); await tap(B, 4, 4);
await B.click("#publishBtn"); await login(B); await agree(B); ok("이어 붙여 공개", await B.locator("#rows li").count() === 2);
await B.waitForTimeout(500); await B.screenshot({path:shots + "song.png"});
// 내가 이어 붙인 노래만 보기
await B.evaluate(() => window.choirApp.back()); if (await B.locator("#make").isVisible()) await B.evaluate(() => window.choirApp.back()); await feed(B); const every = await B.locator("#listBody .card").count();
await B.getByRole("button", {name:"내가 이어 붙인 노래"}).click(); await B.waitForTimeout(700); await B.screenshot({path:shots + "joined.png"});
ok("내가 이어 붙인 노래만 보임", await B.locator("#listBody .card").count() === 1 && every > 3 && (await B.locator("#listBody .card").textContent()).includes("2동"), await B.locator("#listBody").innerText());
await B.locator("#listBody .card").getByRole("button", {name:"듣기"}).click(); await B.waitForSelector("#rows li"); await B.evaluate(() => window.choirApp.back()); await B.waitForTimeout(500);
ok("듣고 돌아오면 모아 보기 그대로", await B.locator('.ltabs [aria-pressed="true"]').textContent() === "내가 이어 붙인 노래" && await B.locator("#listBody .card").count() === 1);
await B.getByRole("button", {name:"모두 보기"}).click(); await B.waitForFunction(() => document.querySelectorAll("#listBody .card").length > 3); ok("모두 보기로 돌아감", true); await B.screenshot({path:shots + "feed.png"}); await B.evaluate(() => window.choirApp.back());
// 닉네임
const nick = "바삭한 " + String(run).slice(-4); await B.getByRole("button", {name:"설정"}).click(); await B.getByRole("button", {name:"닉네임 바꾸기"}).click(); await B.screenshot({path:shots + "nick.png"});
await B.fill(".nick", "운영자"); await B.click(".applayer .sm.wide >> nth=0"); await B.waitForSelector(".small.bad"); ok("쓸 수 없는 닉네임 안내", (await B.textContent(".small.bad")).includes("쓸 수 없는 말"));
await B.fill(".nick", nick); await B.keyboard.press("Enter"); await B.waitForFunction(n => document.querySelector(".applayer .box").textContent.includes(n + " 님"), nick); ok("닉네임을 바꾸면 설정에 보임", true); await B.screenshot({path:shots + "settings-in.png"});
await B.evaluate(() => window.choirApp.back()); await feed(B); await B.getByRole("button", {name:"내가 이어 붙인 노래"}).click(); await B.waitForTimeout(700); ok("내 노래의 이름도 바로 바뀜", (await B.locator("#listBody .card").textContent()).includes(nick)); await B.evaluate(() => window.choirApp.back());
await A.waitForTimeout(15500); await A.reload(); await ready(A); await A.waitForSelector("#newsBtn .num:not([hidden])", {timeout:8000}).catch(() => {});
const num = await A.textContent("#newsBtn .num"); await A.click("#newsBtn"); await A.waitForSelector("#listBody .card"); await A.waitForTimeout(300); ok("다른 사람 화면에도 새 닉네임", (await A.textContent("#listBody .card")).includes(nick), await A.textContent("#listBody .card")); await A.evaluate(() => window.choirApp.back());
ok("A에게 새 소식 1개", num === "1");
await A.click("#newsBtn"); await A.waitForSelector("#listBody .card"); await A.locator("#listBody .card").first().getByRole("button", {name:"듣기"}).click();
await A.waitForSelector("#rows li:nth-child(2) button"); await A.locator("#rows li").nth(1).getByRole("button", {name:"차단"}).click(); await A.click("#dialogOk"); await A.waitForTimeout(900);
ok("차단하면 그 동이 가려짐", (await A.locator("#rows li").nth(1).textContent()).includes("가려진"));
await A.evaluate(() => window.choirApp.back()); await A.waitForTimeout(400); ok("뒤로: 듣기에서 소식으로", await A.locator("#list").isVisible());
ok("차단한 사람 노래가 목록에서 빠짐", await A.locator('#listBody .card').count() === 0);
await A.evaluate(() => window.choirApp.back()); ok("뒤로: 소식에서 처음으로", await A.locator("#home").isVisible());
await A.getByRole("button", {name:"설정"}).click(); await A.waitForSelector(".applayer:not([hidden])"); await A.screenshot({path:shots + "settings.png"});
ok("설정에 차단 목록", await A.locator(".brow").count() === 1); await A.getByRole("button", {name:"차단 풀기"}).click(); await A.waitForTimeout(200); ok("차단 풀기", await A.locator(".brow").count() === 0);
await A.evaluate(() => window.choirApp.back()); ok("뒤로: 설정 닫기", await A.locator(".applayer").isHidden());
// 인터넷 끊김 (서버만 막음)
await B.route("**/choir/**", r => r.abort()); await B.reload(); await ready(B); await feed(B);
ok("서버가 안 돼도 받아 둔 노래가 보임", await B.locator('#listBody .card:not([data-id^="seed"])').count() > 0); await B.unroute("**/choir/**");
await A.getByRole("button", {name:"설정"}).click(); await A.getByRole("button", {name:"계정 지우기"}).click(); await A.click("#dialogOk"); await A.waitForNavigation().catch(() => {}); await ready(A);
ok("계정 지운 뒤 로그아웃되고 만들던 노래는 남음", await A.evaluate(() => JSON.parse(localStorage.getItem("choir.session")) === null) && (await A.textContent("#startBtn")).includes("이어서"));
const C = await open("C"); await C.click("#joinBtn"); await C.waitForSelector(".ltabs"); await C.waitForTimeout(500); await C.getByRole("button", {name:"내가 이어 붙인 노래"}).click(); await C.waitForTimeout(600); ok("로그인 전에는 로그인 안내", (await C.textContent("#listBody")).includes("로그인하면")); await C.screenshot({path:shots + "joined-guest.png"}); await C.reload(); await ready(C); await C.route("**/choir/sync**", () => {}); const t0 = Date.now(); await C.click("#joinBtn");
await C.waitForFunction(() => document.querySelectorAll("#listBody .card").length > 3, null, {timeout:20000}).catch(() => {}); const took = Date.now() - t0;
ok("서버가 답하지 않아도 시작 노래가 10초 안에 보임", took < 10000, (took / 1000).toFixed(1) + "초");
await b.close(); process.exit(bad ? 1 : 0);
