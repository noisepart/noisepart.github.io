// 아이폰 시뮬레이터에서 앱을 실제로 터치하며 확인한다 (Appium, .github/workflows/simulator.yml)
import {execFileSync} from "node:child_process"; import {mkdirSync} from "node:fs"; import {createServer, request} from "node:http";
const [APP, UDID, NAME, MODE] = process.argv.slice(2), ID = "com.ohsang.play.noisepart", S = "http://127.0.0.1:4723";
const wait = ms => new Promise(r => setTimeout(r, ms)); let bad = 0, sid = "";
const ok = (n, v, x = "") => { if (!v) bad++; console.log("RESULT", v ? "통과" : "실패", `[${NAME}] ${n}`, x); };
mkdirSync("shots", {recursive:true}); let no = MODE === "small" ? 20 : 0; const shot = n => execFileSync("xcrun", ["simctl", "io", UDID, "screenshot", `shots/${++no}-${n}.png`], {stdio:"ignore"});
const wd = (method, path, body) => new Promise((res, rej) => {        // fetch는 5분이면 끊겨서 http를 쓴다
  const q = request(S + path, {method, headers:{"content-type":"application/json"}, timeout:25 * 60000}, r => { let b = ""; r.on("data", d => b += d); r.on("end", () => { try { const v = JSON.parse(b).value; v && v.error ? rej(new Error(`${path.split("/").pop()}: ${v.message.slice(0, 300)}`)) : res(v); } catch(e){ rej(e); } }); });
  q.on("error", e => rej(new Error("도구 연결: " + e.message))); q.on("timeout", () => q.destroy(new Error("시간 넘김"))); q.end(body && JSON.stringify(body)); });
const m = (cmd, a = {}) => wd("POST", `/session/${sid}/execute/sync`, {script:"mobile: " + cmd, args:[a]});
// 앱 안의 다리(ios-bridge.mjs)와 주고받기
let boot = "", waiting = null, seq = 0; const jobs = [], pend = new Map();
const give = () => { if (waiting && jobs.length){ const w = waiting; waiting = null; w.end(JSON.stringify(jobs.shift())); } };
createServer((q, r) => { r.setHeader("access-control-allow-origin", "*"); const u = new URL(q.url, "http://x");
  if (u.pathname === "/next"){ boot = u.searchParams.get("boot"); if (waiting) waiting.end("{}"); waiting = r; const t = setTimeout(() => { if (waiting === r){ waiting = null; r.end("{}"); } }, 8000); r.on("close", () => { clearTimeout(t); if (waiting === r) waiting = null; }); give(); }
  else { let b = ""; q.on("data", d => b += d); q.on("end", () => { r.end("{}"); try { const d = JSON.parse(b), p = pend.get(d.id); pend.delete(d.id); if (p) d.e ? p[1](new Error(d.e)) : p[0](d.v); } catch {} }); } }).listen(9333, "127.0.0.1");
const ev = (e, ms = 20000) => new Promise((res, rej) => { const id = ++seq, t = setTimeout(() => { pend.delete(id); const k = jobs.findIndex(x => x.id === id); if (k >= 0) jobs.splice(k, 1); rej(new Error("앱 응답 없음: " + e.slice(0, 60))); }, ms); pend.set(id, [v => { clearTimeout(t); res(v); }, x => { clearTimeout(t); rej(x); }]); jobs.push({id, expr:"(" + e + ")"}); give(); });
const until = async (e, ms = 20000) => { for (const t = Date.now(); Date.now() - t < ms; await wait(300)) if (await ev(e, 5000).catch(() => 0)) return true; return false; };
async function web(old = ""){       // 새로 켜진 앱이 준비될 때까지
  for (const t = Date.now(); Date.now() - t < 120000; await wait(500)) if (boot && boot !== old && await ev("document.querySelector('#startBtn') && !document.querySelector('#startBtn').disabled", 5000).catch(() => 0)) return;
  throw new Error("앱 화면이 준비되지 않음 (다리 " + (boot ? "연결됨" : "연결 안 됨") + ")");
}
const relaunch = async () => { const old = boot; await m("terminateApp", {bundleId:ID}); await wait(800); await m("launchApp", {bundleId:ID}); await wait(2000); await web(old); };
async function tap(expr){
  const r = await ev(`(() => { const e = ${expr}; if (!e) return null; e.scrollIntoView({block:"nearest"}); const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
  if (!r) throw new Error("누를 것이 없음 " + expr); await m("tap", {x:r[0], y:r[1]}); await wait(700);
}
const q = s => `document.querySelector(${JSON.stringify(s)})`, shown = s => ev(`!!${q(s)} && !${q(s)}.hidden`), cell = (x, f) => `document.querySelectorAll("#grid button.c")[${(6 - f) * 8 + x}]`;
const byText = (s, t) => `[...document.querySelectorAll(${JSON.stringify(s)})].find(b => b.textContent.trim() === ${JSON.stringify(t)})`;
async function fits(name){
  const r = await ev(`(() => { const p = document.createElement("div"); p.style.cssText = "position:fixed;top:env(safe-area-inset-top);bottom:env(safe-area-inset-bottom)"; document.body.append(p); const s = p.getBoundingClientRect(), t = s.top, b = s.bottom; p.remove();
    const out = [...document.querySelectorAll("#app button, #app a, .screen:not([hidden]) .tt")].filter(e => e.offsetParent && !e.closest("#list, #song .rows")).filter(e => { const r = e.getBoundingClientRect(); return r.top < t - 1 || r.bottom > b + 1 || r.left < -1 || r.right > innerWidth + 1; }).map(e => e.id || e.textContent.trim().slice(0, 10)); return [t, innerHeight - b, innerWidth, innerHeight, out.join(", ")]; })()`);
  ok("화면 안에 다 들어옴: " + name, !r[4], `위 ${r[0]} 아래 ${r[1]} 크기 ${r[2]}x${r[3]} ${r[4]}`);
}
const errs = async () => { const e = await ev("window.__errs").catch(() => []); ok("화면 오류 없음", !e.length, e.join(" | ")); };
async function main(){
  const s = await wd("POST", "/session", {capabilities:{alwaysMatch:{platformName:"iOS", "appium:automationName":"XCUITest", "appium:udid":UDID, "appium:app":APP, "appium:newCommandTimeout":600, "appium:wdaLaunchTimeout":1200000, "appium:wdaConnectionTimeout":1200000, "appium:simulatorStartupTimeout":600000, "appium:useNewWDA":false, ...(process.env.WDA_DIR ? {"appium:usePrebuiltWDA":true, "appium:derivedDataPath":process.env.WDA_DIR} : {}), "appium:autoAcceptAlerts":false}, firstMatch:[{}]}});
  sid = s.sessionId; console.log("INFO", NAME, "iOS", s.capabilities.platformVersion);
  await web(); ok("첫 화면이 열림", await shown("#home")); shot("home"); await fits("첫 화면");
  await tap(q("#soloBtn")); ok("혼자 만들기로 들어감", await shown("#make")); await fits("만들기 화면");
  await tap(cell(0, 0)); await wait(1200); ok("첫 이웃을 놓자 소리가 남", await ev("!!window.__ctx && __ctx.state === 'running' && __peak > 0.005"), String(await ev("[window.__ctx && __ctx.state, (window.__peak || 0).toFixed(3)].join(' ')")));
  console.log("INFO 소리 진단", await ev(`(async () => { const o = {}; const c = window.__ctx; o.state = c.state; o.rate = c.sampleRate; const a = c.currentTime; await new Promise(r => setTimeout(r, 1000)); o.clock = +(c.currentTime - a).toFixed(3); o.session = navigator.audioSession && navigator.audioSession.type;
    try { const r = await fetch("sounds/grandpa_4.mp3?v=2"); o.http = r.status; const b = await r.arrayBuffer(); o.bytes = b.byteLength; const d = await c.decodeAudioData(b); o.dur = +d.duration.toFixed(2); const x = d.getChannelData(0); let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); o.max = +m.toFixed(2);
      const off = new OfflineAudioContext(1, 22050, 44100), s = off.createBufferSource(); s.buffer = d; s.connect(off.destination); s.start(); const y = (await off.startRendering()).getChannelData(0); let k = 0; for (const v of y) k = Math.max(k, Math.abs(v)); o.offline = +k.toFixed(2);
      window.__peak = 0; const osc = c.createOscillator(); osc.connect(c.destination); osc.start(); await new Promise(r => setTimeout(r, 500)); osc.stop(); o.osc = +window.__peak.toFixed(3); } catch(e){ o.err = String(e); } o.peakAgain = 0; return JSON.stringify(o); })()`));
  await ev("(window.__peak = 0, 1)"); await tap(cell(1, 1)); await wait(1500); console.log("INFO 다시 놓은 소리", await ev("__peak.toFixed(3)"));
  await tap(cell(2, 2)); await tap(cell(4, 4)); ok("자동 저장됨", (await ev(q("#make [data-save]") + ".textContent")) === "자동 저장됨"); shot("make");
  if (MODE === "small"){ await errs(); return; }
  for (let i = 1; i <= 3; i++){
    await tap(q("#oneBtn")); await ev("(__log.length = 0, 1)"); await m("pressButton", {name:"home"}); await wait(2500); await m("activateApp", {bundleId:ID}); await wait(1500);
    const l = await ev("__log.join(',')"); ok("홈으로 나가면 소리가 멈춤 " + i, /suspended|interrupted/.test(l), l); if (await ev("document.querySelector('#oneBtn').getAttribute('aria-pressed') === 'true' || /그만|멈/.test(document.querySelector('#oneBtn').textContent)")) await tap(q("#oneBtn"));
  }
  ok("돌아오면 만들던 화면 그대로", await shown("#make")); await ev("(window.__peak = 0, 1)"); await tap(cell(6, 6)); await wait(1200); ok("돌아온 뒤에도 소리가 남", await ev("__ctx.state === 'running' && __peak > 0.005"), await ev("__ctx.state"));
  await tap(q("#backBtn")); ok("뒤로: 만들기 → 첫 화면", await shown("#home"));
  await tap(q("#joinBtn")); ok("노래 목록이 보임", await until("document.querySelectorAll('#listBody .card').length >= 5")); ok("운영 서버와 이어짐", await until("!!localStorage.getItem('choir.list.songs') || !document.querySelector('#listBody').textContent.includes('불러올 수 없')", 5000)); shot("list");
  await tap("document.querySelector('#listBody .card button')"); await until("!document.querySelector('#song').hidden", 6000); await ev("(window.__peak = 0, 1)"); await wait(1800); ok("노래가 들림", await ev("__ctx.state === 'running' && __peak > 0.005")); shot("song"); await fits("듣기 화면");
  await tap(q("#songBack")); await tap(q("#listBack")); ok("목록에서 첫 화면으로", await shown("#home"));
  await tap(byText(".links button", "설정")); ok("설정 열림", await ev("!document.querySelector('.applayer').hidden")); shot("settings");
  await tap(byText(".applayer button", "로그인")); ok("애플 로그인 단추가 보임", await ev(`!!${byText(".applayer button", "Apple로 계속하기")}`)); ok("동의 전에는 잠겨 있음", await ev(byText(".applayer button", "Apple로 계속하기") + ".disabled")); shot("login");
  await tap(byText(".applayer a", "이용약관")); await wait(5000); const front = (await m("activeAppInfo")).bundleId; ok("약관은 앱 밖에서 열림", front === "com.apple.mobilesafari", front); shot("terms");
  await m("activateApp", {bundleId:ID}); await wait(1500); ok("돌아와도 로그인 창 그대로", await ev("!document.querySelector('.applayer').hidden"));
  await tap("document.querySelector('#termsCheck')"); await tap(byText(".applayer button", "Apple로 계속하기")); await wait(4000); shot("apple");
  await errs(); await relaunch(); ok("완전히 껐다 켜도 노래가 남음", (await ev(q("#startBtn") + ".textContent")).includes("이어서"));
  await tap(q("#startBtn")); ok("이어서 만들기로 들어감", await shown("#make")); shot("resume"); await errs();
}
try { await main(); } catch(e){ ok("시험이 중간에 멈춤", false, e.message); try { shot("stop"); } catch {} }
if (sid) await wd("DELETE", "/session/" + sid).catch(() => {});
console.log("RESULT 끝", `[${NAME}]`, bad ? `실패 ${bad}개` : "모두 통과"); process.exit(bad ? 1 : 0);
