// 앱에만 있는 배너 광고. 첫 화면과 노래 목록 아래에만 띄운다. 만들기와 듣기 화면에는 없다
const native = window.choirNative, ads = native && native.ads, $ = s => document.querySelector(s);
const PLACES = ["home", "list"], KEY = "choir.adh";
if (ads){
  const rt = $("#app"); let ready = false, place = "", shown = "", failed = 0, retry = 0, busy = Promise.resolve();
  const space = h => { rt.style.setProperty("--adh", Math.round(h) + "px"); try { localStorage.setItem(KEY, Math.round(h)); } catch {} };
  try { const h = Number(localStorage.getItem(KEY)); if (h >= 40 && h <= 200) rt.style.setProperty("--adh", h + "px"); } catch {}
  const covered = () => ["#sheet", "#dialog"].some(s => !$(s).hidden) || [...document.querySelectorAll(".applayer")].some(l => !l.hidden);
  // 자리를 먼저 비워 둬서, 광고가 늦게 떠도 단추가 움직여 잘못 눌리는 일이 없게 한다
  function update(){
    place = PLACES.find(p => !$("#" + p).hidden) || "";
    rt.classList.toggle("adbar", !!place && !failed);
    if (!ready) return;
    const want = place && !covered() && !failed ? place : "";
    if (want === shown) return;
    const was = shown; shown = want;
    busy = busy.then(() => want ? ads.show(want) : was && ads.hide()).catch(e => { console.warn("광고", e); if (shown === want) shown = ""; });
  }
  const fail = () => { failed = 1; update(); clearTimeout(retry); retry = setTimeout(() => { failed = 0; update(); }, 60000); };
  const watch = new MutationObserver(update);
  for (const e of document.querySelectorAll(".screen, #sheet, #dialog, .applayer")) watch.observe(e, {attributes:true, attributeFilter:["hidden"]});
  new MutationObserver(l => { for (const m of l) for (const e of m.addedNodes) if (e.classList && e.classList.contains("applayer")) watch.observe(e, {attributes:true, attributeFilter:["hidden"]}); }).observe(rt, {childList:true});
  update();
  ads.start({size:h => { if (h > 0) space(h); }, fail}).then(() => { ready = true; update(); }).catch(e => { console.warn("광고 준비", e); failed = 1; update(); });
}
