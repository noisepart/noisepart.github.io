// 안드로이드 에뮬레이터에서 앱을 실제로 터치하며 확인한다 (.github/workflows/emulator.yml)
import {execFileSync} from "node:child_process";
import {writeFileSync, mkdirSync} from "node:fs";
const PKG = "com.ohsang.play.noisepart.debug", ACT = PKG + "/com.ohsang.play.noisepart.MainActivity";
const adb = (...a) => execFileSync("adb", a, {encoding:"utf8", maxBuffer:1 << 26, timeout:60000});
const sh = c => adb("shell", c).trim(), wait = ms => new Promise(r => setTimeout(r, ms));
let bad = 0; const ok = (n, v, x = "") => { if (!v) bad++; console.log("RESULT", v ? "통과" : "실패", n, x); return v; };
mkdirSync("shots", {recursive:true});
const shot = n => writeFileSync(`shots/${n}.png`, execFileSync("adb", ["exec-out", "screencap", "-p"], {maxBuffer:1 << 26, timeout:60000}));
const front = () => (sh("dumpsys activity activities | grep -E 'topResumedActivity|mResumedActivity' | head -1").match(/ ([\w.]+)\//) || [])[1];

let ws, seq = 0, pend = new Map(), errors = [];
const HOOK = `(() => { const A = window.AudioContext; if (!A || window.__hook) return; window.__hook = 1;
  window.AudioContext = class extends A { constructor(...a){ super(...a); window.__ctx = this; window.__an = this.createAnalyser(); window.__peak = 0; const b = new Float32Array(2048); setInterval(() => { window.__an.getFloatTimeDomainData(b); for (const v of b) if (Math.abs(v) > window.__peak) window.__peak = Math.abs(v); }, 30); } };
  const c = AudioNode.prototype.connect; AudioNode.prototype.connect = function(d, ...r){ if (window.__ctx && d === window.__ctx.destination && this !== window.__an) c.call(this, window.__an); return c.call(this, d, ...r); }; })()`;
const cdp = (method, params = {}, ms = 20000) => new Promise((res, rej) => { const id = ++seq; pend.set(id, m => m.error ? rej(new Error(m.error.message)) : res(m.result)); ws.send(JSON.stringify({id, method, params})); setTimeout(() => rej(new Error("응답 없음 " + method)), ms); });
const ev = async (e, ms) => { const r = await cdp("Runtime.evaluate", {expression:e, returnByValue:true, awaitPromise:true}, ms); if (r.exceptionDetails) throw new Error(e + " → " + (r.exceptionDetails.exception?.description || "")); return r.result.value; };
const until = async (e, ms = 15000) => { for (const t = Date.now(); Date.now() - t < ms; await wait(200)) if (await ev(e, 3000).catch(() => 0)) return true; return false; };
async function attach(){
  for (let i = 0; i < 60; i++){
    try {
      const pid = sh("pidof " + PKG); adb("forward", "tcp:9222", "localabstract:webview_devtools_remote_" + pid);
      const t = (await (await fetch("http://127.0.0.1:9222/json", {signal:AbortSignal.timeout(8000)})).json()).find(x => x.type === "page" && /localhost/.test(x.url));
      ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; setTimeout(j, 10000); });
      ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { pend.get(d.id)?.(d); pend.delete(d.id); } else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); };
      await cdp("Runtime.enable"); await cdp("Network.enable"); await cdp("Network.setBlockedURLs", {urls:["*/api/events*"]});      // 시험이 사용 기록에 섞이지 않게
      return;
    } catch { await wait(700); }
  }
  throw new Error("앱 화면에 연결하지 못함");
}
async function launch(hook = true){
  sh("am start -W -n " + ACT); await attach();
  if (hook){ await cdp("Page.enable"); await cdp("Page.addScriptToEvaluateOnNewDocument", {source:HOOK}); await cdp("Page.reload"); await wait(1000); }
  if (!await until("document.querySelector('#startBtn') && !document.querySelector('#startBtn').disabled", 60000)) throw new Error("첫 화면이 준비되지 않음");
  await wait(500);
}
const stop = () => { try { ws.close(); } catch {} sh("am force-stop " + PKG); };
let off = {x:0, y:0};
const tapPx = (x, y) => sh(`input tap ${Math.round(x)} ${Math.round(y)}`);
async function calibrate(){       // 화면 좌표와 웹 좌표의 차이 (상태 표시줄 여백)
  await ev("window.__p = null; addEventListener('pointerdown', e => { window.__p = [e.clientX, e.clientY]; }, {capture:true, once:true})");
  const [w, h] = sh("wm size").match(/(\d+)x(\d+)\s*$/).slice(1).map(Number); const x = w / 2, y = h * .45; tapPx(x, y); await until("window.__p", 5000);
  const p = await ev("window.__p"), d = await ev("devicePixelRatio"); off = {x:x - p[0] * d, y:y - p[1] * d}; console.log("INFO 여백", JSON.stringify(off), "배율", d, "화면", w, h);
}
async function tap(expr){
  const r = await ev(`(() => { const e = ${expr}; if (!e) return null; e.scrollIntoView({block:"nearest"}); const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2, devicePixelRatio]; })()`);
  if (!r) throw new Error("누를 것이 없음 " + expr); tapPx(r[0] * r[2] + off.x, r[1] * r[2] + off.y); await wait(600);
}
const q = s => `document.querySelector(${JSON.stringify(s)})`, shown = s => ev(`!!${q(s)} && !${q(s)}.hidden`), cell = (x, f) => `document.querySelectorAll("#grid button.c")[${(6 - f) * 8 + x}]`;
const byText = (s, t) => `[...document.querySelectorAll(${JSON.stringify(s)})].find(b => b.textContent.trim() === ${JSON.stringify(t)})`;
const back = async () => { sh("input keyevent 4"); await wait(900); };
// 눌러야 하는 것이 상태 표시줄, 아래 막대, 화면 밖에 걸리는지
async function fits(name){
  const [W, H] = sh("wm size").match(/(\d+)x(\d+)\s*$/).slice(1).map(Number);
  const bars = sh("dumpsys window | grep -E 'type=(statusBars|navigationBars)' | head -8");
  const sb = Math.max(0, ...[...bars.matchAll(/statusBars[^\n]*?frame=\[\d+,\d+\]\[\d+,(\d+)\]/g)].map(m => +m[1])), nbs = [...bars.matchAll(/navigationBars[^\n]*?frame=\[\d+,(\d+)\]\[\d+,\d+\]/g)].map(m => +m[1]).filter(n => n > H / 2), nb = nbs.length ? Math.min(...nbs) : H;
  const list = await ev(`[...document.querySelectorAll("#app button, #app a")].filter(b => b.offsetParent && !b.closest("#list, #song .rows")).map(b => { const r = b.getBoundingClientRect(); return [b.id || b.textContent.trim().slice(0, 12), r.top, r.bottom, r.left, r.right, devicePixelRatio]; })`);
  const out = list.filter(([, t, b, l, r, d]) => t * d + off.y < sb - 1 || b * d + off.y > nb + 1 || l < -1 || r * d > W + 1).map(x => x[0]);
  const cut = await ev(`[...document.querySelectorAll(".screen:not([hidden]) .top")].some(t => { const a = t.getBoundingClientRect(); return [...t.querySelectorAll(".tt, .badge")].some(x => { const b = x.getBoundingClientRect(); return b.height && (b.top < a.top - 1 || b.bottom > a.bottom + 1); }); })`);
  ok("제목이 잘리지 않음: " + name, !cut);
  ok("화면 안에 다 들어옴: " + name, !out.length, `상태줄 ${sb} 아래막대 ${nb} ${out.slice(0, 6).join(", ")}`);
}
async function main(){
  sh("logcat -c"); console.log("INFO 안드로이드", sh("getprop ro.build.version.release"), "WebView", sh("dumpsys webviewupdate | grep -i 'current webview package' | head -1"));
  await launch(); await calibrate(); stop(); await launch();
  ok("첫 화면이 열림", await shown("#home")); const adOn = await until("Number(localStorage.getItem('choir.adh')) > 0", 60000); ok("배너 광고가 뜸 (첫 화면)", adOn, await ev("localStorage.getItem('choir.adh')")); await wait(3000); shot("1-home"); await fits("첫 화면");
  ok("누르기 전에는 소리 장치가 쉬고 있음", !(await ev("!!window.__ctx && __ctx.state === 'running'")));
  await tap(q("#soloBtn")); ok("혼자 만들기로 들어감", await shown("#make"));
  await tap(cell(0, 0)); await wait(900);
  ok("첫 이웃을 놓자 소리가 남", await ev("window.__ctx?.state === 'running' && window.__peak > 0.005"), "크기 " + await ev("(window.__peak || 0).toFixed(3)"));
  await tap(cell(2, 2)); await tap(cell(4, 4)); ok("이웃 셋이 놓임", await ev("JSON.stringify([...document.querySelectorAll('#grid button.c')].map(b => b.childElementCount > 0 || b.className !== 'c')).match(/true/g)?.length >= 3"));
  ok("자동 저장됨", (await ev(q("#make [data-save]") + ".textContent")) === "자동 저장됨"); shot("2-make"); await fits("만들기 화면");
  await tap(q("#oneBtn")); await wait(700); await ev("window.__peak = 0"); await wait(900); ok("재생하면 소리가 이어짐", await ev("__peak > 0.005"));
  for (let i = 1; i <= 5; i++){                 // 가끔만 생기는 문제를 잡으려고 여러 번
    await ev("window.__t = 0; if (!window.__w) { window.__w = 1; const s = __ctx.suspend.bind(__ctx); __ctx.suspend = () => { window.__t = performance.now(); return s(); }; }");
    await tap(q("#allBtn")); sh("input keyevent 3"); await wait(2500);
    const st = await ev("__ctx.state", 4000).catch(e => "멈춤(" + e.message + ")"); ok("홈으로 나가면 소리가 멈춤 " + i, st !== "running", st);
    sh("am start -n " + ACT); await wait(1200);
  }

  sh("am start -n " + ACT); await wait(1500); ok("돌아오면 만들던 화면 그대로", await shown("#make"));
  await ev("window.__peak = 0"); await tap(cell(6, 6)); await wait(900); ok("돌아온 뒤에도 소리가 남", await ev("__ctx.state === 'running' && __peak > 0.005"));
  await back(); ok("뒤로: 만들기 → 첫 화면", await shown("#home"));
  await tap(q("#joinBtn")); ok("서버에서 노래 목록을 받음", await until("document.querySelectorAll('#listBody .card').length >= 5")); await wait(1200);
  ok("운영 서버와 이어짐", await ev("fetch('https://api.ohsangplay.com/choir/sync?list=songs').then(r => r.ok)")); await wait(5000); ok("목록에 배너 자리", await ev("document.querySelector('#app').classList.contains('adbar')")); shot("3-list");
  await tap("document.querySelector('#listBody .card button')"); await until("!document.querySelector('#song').hidden", 6000); ok("노래 듣기 화면", await shown("#song")); await wait(1500); ok("노래가 들림", await ev("__ctx.state === 'running' && __peak > 0.005")); shot("4-song");
  await back(); ok("뒤로: 듣기 → 목록", await shown("#list")); await back(); ok("뒤로: 목록 → 첫 화면", await shown("#home"));
  await tap(byText(".links button", "설정")); ok("설정 열림", await ev("!document.querySelector('.applayer').hidden")); shot("5-settings");
  await tap(byText(".applayer button", "로그인")); ok("구글 로그인 단추가 보임", await ev(`!!${byText(".applayer button", "Google로 계속하기")}`));
  ok("동의 전에는 잠겨 있음", await ev(byText(".applayer button", "Google로 계속하기") + ".disabled")); shot("6-login");
  await tap(byText(".applayer a", "이용약관")); await wait(3500); ok("약관은 앱 밖에서 열림", front() !== PKG, front()); shot("7-terms"); sh("am start -n " + ACT); await wait(1500);
  ok("돌아와도 로그인 창 그대로", await ev("!document.querySelector('.applayer').hidden"));
  await back(); ok("뒤로: 로그인 창 닫힘", await ev("document.querySelector('.applayer').hidden"));
  await back(); await wait(800); ok("뒤로: 첫 화면에서 앱 종료", front() !== PKG, front());
  stop(); await launch(); ok("완전히 껐다 켜도 노래가 남음", (await ev(q("#startBtn") + ".textContent")).includes("이어서")); await tap(q("#startBtn"));
  ok("이어서 만들기로 들어감", await shown("#make") && (await ev("document.querySelectorAll('#grid button.c').length")) === 56); shot("8-resume");
  stop(); sh("svc wifi disable; svc data disable"); await wait(3000); await launch(false); ok("인터넷 없이도 열림", await shown("#home"));
  await tap(q("#joinBtn")); ok("인터넷 없이도 시작 노래가 보임", await until("document.querySelectorAll('#listBody .card').length >= 5", 20000)); shot("9-offline"); await back();
  sh("svc wifi enable; svc data enable"); stop();
  sh("wm size 720x1280; wm density 320"); await wait(2500); await launch(false); await calibrate(); stop(); await launch(false); await fits("작은 휴대폰 첫 화면"); await tap(q("#startBtn")); await fits("작은 휴대폰 만들기 화면"); shot("10-small");
  sh("settings put system font_scale 1.3"); stop(); await launch(false); await calibrate(); stop(); await launch(false); await tap(q("#startBtn")); ok("큰 글씨에서도 만들기로 들어감", await shown("#make")); await fits("큰 글씨 만들기 화면"); shot("11-bigfont"); sh("settings put system font_scale 1.0; wm size reset; wm density reset");
}
try { await main(); } catch(e){ ok("시험이 중간에 멈춤", false, e.message); try { shot("99-stop"); } catch {} }
ok("화면 오류 없음", !errors.length, errors.slice(0, 3).join(" | "));
const crash = sh("logcat -d -b crash | grep -A6 'Process: com.ohsang' | head -12 || true"); ok("앱이 죽지 않음", !crash, crash);
console.log("RESULT 끝", bad ? `실패 ${bad}개` : "모두 통과"); process.exit(bad ? 1 : 0);
