// 익명 사용 기록. 모았다가 묶어서 보내고, 못 보내면 버린다 (게임에는 영향 없음).
// 이름, 계정, 악보는 보내지 않는다. 기기 번호는 여기서 만든 무작위 값이다. 이벤트 목록은 서버의 stats.js와 같아야 한다.
const conf = window.CHOIR || {}, API = (conf.api || "https://api.ohsangplay.com/choir") + "/api/events";
const PLAT = window.choirNative ? window.choirNative.platform : window.CHOIR ? "web" : "pogl", VER = "1.1.0";
const FLUSH = 20000, MAX = 40;
const off = navigator.webdriver && !conf.trackTest;          // 자동 검사 프로그램의 접속은 세지 않는다
let did = "", since = "d0", queue = [], timer = 0;
const once = new Set();
const newId = () => { const a = crypto.getRandomValues(new Uint8Array(12)); return [...a].map(x => x.toString(16).padStart(2, "0")).join(""); };
try {
  const [id, first] = (localStorage.getItem("choir.did") || "").split("|");
  if (/^[0-9a-f]{24}$/.test(id) && Number(first) > 0){
    did = id;
    const d = Math.floor((Date.now() - Number(first)) / 864e5);
    since = d < 1 ? "d0" : d < 2 ? "d1" : d < 7 ? "d2-6" : d < 30 ? "w1-4" : "m1";
  } else { did = newId(); localStorage.setItem("choir.did", did + "|" + Date.now()); }
} catch(e){ did = did || newId(); }

export function track(e, {mode = "", k = ""} = {}){
  if (off) return;
  queue.push({e, mode:String(mode), k:String(k)});
  if (queue.length >= MAX) flush(); else if (!timer) timer = setTimeout(flush, FLUSH);
}
// 켜져 있는 동안 한 번만 센다
export function trackOnce(e, opts = {}){
  const key = [e, opts.mode, opts.k].join("|");
  if (!once.has(key)){ once.add(key); track(e, opts); }
}
export function flush(leaving){
  clearTimeout(timer); timer = 0;
  if (!queue.length) return;
  const body = JSON.stringify({did, plat:PLAT, ver:VER, ev:queue.splice(0, 60)});
  try {
    if (leaving === true && navigator.sendBeacon && navigator.sendBeacon(API, new Blob([body], {type:"text/plain"}))) return;
    fetch(API, {method:"POST", body, headers:{"content-type":"text/plain"}, keepalive:true}).catch(() => {});
  } catch(e){ /* 기록은 실패해도 된다 */ }
}
let notes = 0;
export function countNote(note){ notes++; trackOnce("neighbor", {k:note.id}); trackOnce("length", {k:note.len}); }
function leave(){
  if (document.visibilityState !== "hidden") return;
  if (notes) track("session", {k: notes < 5 ? "1-4" : notes < 10 ? "5-9" : notes < 20 ? "10-19" : notes < 50 ? "20-49" : "50"});
  notes = 0; flush(true);
}
document.addEventListener("visibilitychange", leave);
let errors = 0;
const fail = (file, line) => { if (errors++ < 5) track("client_error", {k:(String(file || "x").split(/[\/?]/).filter(Boolean).pop().replace(/[^\w.-]/g, "").slice(0, 11) + "-" + (line || 0)).slice(0, 16)}); };
window.addEventListener("error", e => { if (e.filename) fail(e.filename, e.lineno); });
window.addEventListener("unhandledrejection", () => fail("promise", 0));
track("open", {mode:since});
