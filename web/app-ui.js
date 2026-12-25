// 앱에만 있는 화면: 로그인, 설정, 차단, 안드로이드 뒤로 가기. 게임은 window.choirApp으로 부른다
import {active, account} from "./app-pogl.js";
import {strings} from "./strings.js";
import {el, ask, toast} from "./ui.js";
import {track} from "./track.js";
const T = strings.app2, $ = s => document.querySelector(s), native = window.choirNative;
const btn = (text, fn, cls = "sm wide") => { const b = el("button", cls, text); b.type = "button"; b.addEventListener("click", fn); return b; };
const link = (text, path) => { const a = el("a", "alink", text); a.href = account.api + path; a.target = "_blank"; a.rel = "noopener"; return a; };
const layer = el("div", "applayer"), box = el("div", "box");
layer.hidden = true; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.tabIndex = -1; layer.append(box);
let done = null;
function open(label, ...nodes){
  box.textContent = ""; layer.classList.remove("typing"); box.setAttribute("aria-label", label);
  box.append(el("h2", "", label), ...nodes); layer.hidden = false; box.scrollTop = 0; box.focus();
}
function close(v){ layer.hidden = true; const d = done; done = null; if (d) d(v === true); }

function login(){
  return new Promise(res => {
    done = res;
    const agree = el("label", "agree"), check = el("input"), text = el("span");
    check.type = "checkbox"; check.id = "termsCheck";
    text.append(T.agree1, link(T.terms, "/terms"), T.agree2, link(T.privacy, "/privacy"), T.agree3);
    agree.append(check, text);
    const list = account.providers();
    const buttons = list.map(p => {
      const b = btn(T[p], async () => {
        for (const x of buttons) x.disabled = true;
        let r; try { r = await account.login(p); } catch(e){ console.warn(e); r = {code:String(e && e.code || "PLUGIN")}; }
        track("login", {mode:p, k:r.ok ? "ok" : r.code || "fail"});
        if (r.ok){ toast(T.hello.replace("{name}", account.me.name)); close(true); return; }
        for (const x of buttons) x.disabled = !check.checked;
        toast(T.loginFail);
      }, "sm wide " + p);
      b.disabled = true; return b;
    });
    check.addEventListener("change", () => { for (const b of buttons) b.disabled = !check.checked; });
    open(T.login, el("p", "", list.length ? T.loginWhy : T.noLogin), ...(list.length ? [agree, ...buttons] : []), btn(T.close, () => close()));
  });
}
function rename(){
  const input = el("input", "nick"), hint = el("p", "small", T.nickRule);
  input.type = "text"; input.maxLength = 12; input.value = account.me.name; input.autocomplete = "off"; input.spellcheck = false;
  input.setAttribute("aria-label", T.nick); input.enterKeyHint = "done"; hint.setAttribute("role", "status");
  const say = t => { hint.textContent = t; hint.classList.add("bad"); };
  const save = btn(T.nickSave, async () => {
    if (save.disabled) return;
    save.disabled = true; hint.textContent = T.nickRule; hint.classList.remove("bad");
    const r = await account.rename(input.value.trim());
    track("rename", {k:r.ok ? "ok" : r.code || "fail"});
    if (r.ok){ input.blur(); toast(T.nickDone.replace("{name}", r.me.name)); await settings(); return; }
    say(T[r.code] || strings.msg.failed); save.disabled = false;
  });
  input.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) save.click(); });
  open(T.nickChange, input, hint, save, btn(T.close, settings));
  layer.classList.add("typing"); input.focus(); input.select();
}
async function settings(){
  await account.ready;
  const me = account.me, nodes = [];
  if (me){
    nodes.push(el("p", "", T.signedIn.replace("{name}", me.name)),
      btn(T.nickChange, rename),
      btn(T.logout, async () => { await account.logout(); location.reload(); }),
      btn(T.erase, async () => {
        if (!await ask(T.eraseText, T.eraseOk)) return;
        const r = await account.erase();
        if (r.ok) location.reload(); else toast(strings.msg.failed);
      }, "sm wide danger"));
  } else nodes.push(btn(T.login, async () => { if (await login()) location.reload(); }));
  const blocked = account.blocks();
  nodes.push(el("h3", "", T.blocked));
  if (!blocked.length) nodes.push(el("p", "", T.noBlocked));
  for (const b of blocked){
    const row = el("div", "brow"); row.append(el("span", "", b.name || strings.maker.someone), btn(T.unblock, async () => { await account.unblock(b.id); settings(); }, "sm"));
    nodes.push(row);
  }
  const mail = el("a", "alink", T.contact); mail.href = "mailto:dkwkehd2@gmail.com";
  const links = el("p", "alinks"); links.append(link(T.terms, "/terms"), link(T.privacy, "/privacy"), mail);
  nodes.push(el("h3", "", T.info), links, el("p", "small", T.credits));
  if (me) nodes.push(el("p", "small", T.id + " " + me.userId));
  nodes.push(btn(T.close, () => close()));
  open(T.settings, ...nodes);
}
function back(){
  if (!$("#dialog").hidden) return $("#dialogCancel").click();
  if (!layer.hidden) return close();
  if (!$("#sheet").hidden) return $("#sheetCancel").click();
  for (const [s, b] of [["#make", "#backBtn"], ["#list", "#listBack"], ["#song", "#songBack"]]) if (!$(s).hidden) return $(b).click();
  if (native) native.exit();
}
if (active){
  $("#app").insertBefore(layer, $("#toast"));
  $(".links").append(btn(T.settings, settings, "lk"));
  window.choirApp = {login, back, resetName:account.resetName, isBlocked:id => !!id && account.isBlocked(id), async block(part, name){
    if (!await ask(T.blockText.replace("{name}", name || strings.maker.someone).replace("{report}", account.me ? T.blockReport : ""), T.blockOk)) return false;
    await account.block(part.userId, name); track("block"); toast(T.blockDone); return true;
  }};
  if (native) native.onBack(back);
}
