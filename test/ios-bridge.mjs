// 시뮬레이터 시험용 빌드에만 넣는 다리: 앱이 시험 프로그램에게 할 일을 물어 실행한다. 실제 앱에는 들어가지 않는다
import {readFileSync, writeFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
const P = "app/ios/App/App/public/", js = `(() => {
  window.__errs = []; window.__log = []; window.__peak = 0;
  addEventListener("error", e => __errs.push(String(e.message))); addEventListener("unhandledrejection", e => __errs.push("promise " + (e.reason && e.reason.message || e.reason)));
  document.addEventListener("visibilitychange", () => __log.push("page-" + document.visibilityState)); addEventListener("pointerdown", e => __log.push("touch" + Math.round(e.clientX) + "/" + Math.round(e.clientY)), true);
  addEventListener("load", () => { const A = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.App; if (A) for (const n of ["pause", "resume"]) A.addListener(n, () => __log.push(n)); });
  const f = window.fetch.bind(window), B = "http://127.0.0.1:9333";
  window.fetch = (u, ...r) => String(u).includes("/api/events") ? Promise.resolve(new Response(null, {status:204})) : f(u, ...r); navigator.sendBeacon = () => true;
  const A = window.AudioContext; window.AudioContext = class extends A { constructor(...a){ super(...a); window.__ctx = this; window.__an = this.createAnalyser(); this.addEventListener("statechange", () => __log.push(this.state)); const b = new Float32Array(2048); setInterval(() => { __an.getFloatTimeDomainData(b); for (const v of b) if (Math.abs(v) > __peak) __peak = Math.abs(v); }, 30); } };
  const c = AudioNode.prototype.connect; AudioNode.prototype.connect = function(d, ...r){ if (window.__ctx && d === __ctx.destination && this !== window.__an) c.call(this, __an); return c.call(this, d, ...r); };
  const boot = String(Date.now()); (async () => { for (;;){ try { const t = await (await f(B + "/next?boot=" + boot)).json(); if (t.id){ let v, e; try { v = await (0, eval)(t.expr); } catch(x){ e = String(x); } await f(B + "/done", {method:"POST", body:JSON.stringify({id:t.id, v, e})}); } } catch(x){ await new Promise(r => setTimeout(r, 500)); } } })();
})();`;
writeFileSync(P + "test-bridge.js", js);
const h = readFileSync(P + "index.html", "utf8"); writeFileSync(P + "index.html", h.replace('<script src="app-config.js">', '<script src="test-bridge.js"></script>\n<script src="app-config.js">'));
execFileSync("/usr/libexec/PlistBuddy", ["-c", "Add :NSAppTransportSecurity dict", "-c", "Add :NSAppTransportSecurity:NSAllowsLocalNetworking bool true", "app/ios/App/App/Info.plist"]);
