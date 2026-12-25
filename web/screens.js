// 옆 동 노래, 다른 갈래, 내 동 소식, 신고 모음, 노래 듣기, 공개하기.
// 남이 쓴 글자(이름)는 textContent로만 넣는다.
import {strings as S} from "./strings.js";
import {BEATS, FLOORS, FULL_SONG, MAX_SONGS, WORDS, gridFrom, emptyGrid, hasNotes} from "./model.js";
import {BEAT, unlock, silence, ensureNotes} from "./audio.js";
import {play, stop, playMode} from "./player.js";
import {$, fill, el, icon, PLAY, ROOF, buildGrid, paint, squash, toast, ask} from "./ui.js";
import {SEEDS} from "./seeds.js";
import {CONTACT_EMAIL} from "./config.js";
import * as songs from "./songs.js";
import {track} from "./track.js";

let app;                       // main.js가 주는 것
const titleOf = t => S.wordA["w" + t[0]] + " " + S.wordB["w" + t[1]];
const errorText = code => S.error[code] || S.msg.failed;
const button = (text, fn, cls) => { const b = el("button", "sm" + (cls ? " " + cls : ""), text); b.addEventListener("click", fn); return b; };
function makerName(part, into, wrap = n => n){
  if (part.seed) into.textContent = wrap(S.maker.seed);
  else if (part.moved) into.textContent = wrap(S.maker.moved);
  else {
    into.textContent = wrap(S.maker.someone);
    songs.nameOf(part.entry).then(n => { if (n) into.textContent = wrap(n); });
  }
}

/* ---------- 목록 ---------- */
let view = {type:"feed"}, shown = 10, listRun = 0, newIds = new Set();

export async function openList(next, keep){
  view = next; if (!keep) shown = 10;
  app.go("list");
  const run = ++listRun;
  const body = $("#listBody");
  body.scrollTop = 0; body.textContent = ""; body.append(el("p", "note", S.list.loading));
  $("#listTitle").textContent = S.list[view.type];
  if (!keep && view.type !== "branch") songs.resetSongs();
  await songs.loadMe();
  if (["news","reports","joined"].includes(view.type)) await songs.loadEverything();
  else if (songs.feed.next === undefined){ await songs.loadMore(); await songs.loadMore(); }
  if (view.type === "reports") await songs.loadModeration(true);
  if (run !== listRun || app.screen() !== "list") return;
  if (view.type === "news"){
    const news = songs.myNews();
    newIds = new Set(news.filter(s => !app.state.seen.includes(s.id)).map(s => s.id));
    if (newIds.size){ app.state.seen = [...app.state.seen, ...newIds].slice(-300); app.save(); }
  }
  renderList();
}

export function renderList(){
  const body = $("#listBody"), top = body.scrollTop;
  body.textContent = "";
  const offline = !songs.hasShared() || songs.feed.failed;
  if (view.type === "feed" || view.type === "joined") body.append(tabs());
  if (view.type === "feed") renderFeed(body, offline);
  else if (view.type === "joined") renderJoined(body, offline);
  else if (view.type === "branch"){
    const list = songs.branchesOf(view.song.id);
    body.append(el("h2", "", titleOf(view.song.title)));
    if (!list.length) body.append(el("p", "note", offline ? S.list.offline : S.list.noBranch));
    for (const s of list) body.append(card(s));
  } else if (view.type === "news"){
    const list = songs.myNews();
    if (offline) body.append(el("p", "note", S.list.offline));
    else if (!list.length) body.append(el("p", "note", S.list.noNews));
    for (const s of list) body.append(card(s, {news:true}));
  } else renderReports(body, offline);
  body.scrollTop = top;
}

function tabs(){
  const t = el("div", "ltabs");
  t.setAttribute("role", "group"); t.setAttribute("aria-label", S.list.tabs);
  for (const [type, text] of [["feed", S.list.tabAll], ["joined", S.list.tabJoined]]){
    const b = button(text, () => { if (view.type !== type){ track("list_tab", {k:type}); openList({type}); } });
    b.setAttribute("aria-pressed", view.type === type); t.append(b);
  }
  return t;
}
function renderJoined(body, offline){
  draftCard(body);
  if (!songs.loggedIn()){
    body.append(el("p", "note", S.list.needLogin));
    if (window.choirApp) body.append(button(S.app2.login, async () => { if (await window.choirApp.login()) openList({type:"joined"}); }, "wide"));
    return;
  }
  if (offline) body.append(el("p", "note", S.list.offline));
  const list = songs.myJoined();
  if (!list.length && !offline) body.append(el("p", "note", S.list.noJoined));
  for (const s of list) body.append(card(s));
}
function draftCard(body){
  const chain = app.state.chain;
  // 이미 공개했거나 아직 아무도 들이지 않은 노래는 이어 하라고 하지 않는다
  if (chain && !chain.published && hasNotes([chain.grid])){
    const c = el("div", "card");
    c.append(el("h3", "", S.list.draft), el("p", "", titleOf(chain.src.title)), button(S.list.resume, () => app.resumeChain(), "go"));
    body.append(c);
  }
}
function renderFeed(body, offline){
  draftCard(body);
  if (offline) body.append(el("p", "note", S.list.offline));
  const free = s => s.buildings.length < FULL_SONG && !s.mine && !songs.branchesOf(s.id).length;
  const waiting = songs.feed.songs.filter(free).slice(0, 3);
  for (const s of SEEDS){ if (waiting.length >= 3) break; if (free(s)) waiting.push(s); }
  body.append(el("h2", "", S.list.waiting));
  for (const s of waiting) body.append(card(s));
  body.append(el("h2", "", S.list.latest));
  const all = songs.feed.songs;
  if (!all.length && !offline) body.append(el("p", "note", S.list.noLatest));
  for (const s of all.slice(0, shown)) body.append(card(s));
  if (all.length > shown || (!songs.feed.done && !offline)){
    const more = button(S.list.more, async () => {
      more.disabled = true;
      shown += 10;
      if (songs.feed.songs.length < shown) await songs.loadMore();
      if (app.screen() === "list" && view.type === "feed") renderList();
    }, "wide");
    body.append(more);
  }
  body.append(el("h2", "", S.list.starters));
  for (const s of SEEDS) body.append(card(s));
  if (CONTACT_EMAIL) body.append(el("p", "contact", fill(S.contact.line, {email:CONTACT_EMAIL})));
}

function card(song, {news} = {}){
  const c = el("div", "card"), h = el("h3", "", titleOf(song.title)), p = el("p"), who = el("span"), n = song.buildings.length;
  c.dataset.id = song.id;
  if (n >= FULL_SONG) h.append(el("span", "tag", fill(S.song.done, {n})));
  if (news && newIds.has(song.id)) h.append(el("span", "tag new", S.song.fresh));
  const part = {seed:song.seed, entry:song.entry};
  if (news){ makerName(part, who, name => fill(S.song.joined, {name})); p.append(who); }
  else { makerName(part, who); p.append(who, " · " + fill(S.song.count, {n})); }
  const btns = el("div", "btns"), back = view;
  btns.append(button(S.song.listen, () => openSong(song, {back}), "go"));
  if (n < FULL_SONG) btns.append(button(S.song.chain, () => app.startChain(song), "alt"));
  const kids = songs.branchesOf(song.id).length;
  if (kids) btns.append(button(fill(S.song.branches, {n:kids}), () => openList({type:"branch", song, back}, true)));
  if (song.mine) btns.append(button(S.song.remove, () => removeSong(song, () => renderList())));
  c.append(h, p, btns);
  return c;
}

async function removeSong(song, after){
  if (!await ask(S.dialog.deleteText, S.dialog.deleteOk)) return;
  const r = await songs.remove("songs", song.entry.id);
  if (!r.ok){ toast(errorText(r.code)); return; }
  track("song_delete"); songs.forget(song.id); toast(S.msg.deleted); after();
}

function renderReports(body, offline){
  if (!(songs.me && songs.me.creator)){ body.append(el("p", "note", S.error.NOT_ALLOWED)); return; }
  // 남은 노래 어디에도 없는 동은 뺀다. 노래를 다 읽지 못했으면 알 수 없으니 그대로 둔다
  const whole = songs.feed.done && !songs.feed.failed;
  const keys = [...new Set([...songs.mod.reports.keys(), ...songs.mod.review.keys()])]
    .filter(key => !whole || songs.isLeft(key));
  keys.sort((a, b) => (songs.mod.review.has(a) - songs.mod.review.has(b)) || (songs.mod.reports.get(b)?.size || 0) - (songs.mod.reports.get(a)?.size || 0));
  if (offline) body.append(el("p", "note", S.list.offline));
  else if (!keys.length) body.append(el("p", "note", S.list.noReports));
  for (const key of keys) body.append(reportCard(key));
}
function reportCard(key){
  const cut = key.lastIndexOf("#"), o = key.slice(0, cut), k = Number(key.slice(cut + 1));
  const count = songs.mod.reports.get(key)?.size || 0, d = songs.mod.review.get(key);
  const c = el("div", "card"), h = el("h3"), p = el("p"), who = el("span"), btns = el("div", "btns");
  c.dataset.key = key;
  h.textContent = fill(S.review.which, {title:"…", n:k + 1});
  const status = d ? S.review[d] : count >= songs.REPORT_LIMIT ? S.review.auto : S.review.none;
  p.append(fill(S.review.count, {n:count}) + " · " + status, el("br"), who);
  const back = view;
  // 처음 글이 지워졌으면, 그 동이 남아 있는 노래에서 들어 본다
  songs.getSong(o).then(src => {
    let song = src && src.buildings[k] ? src : null;
    if (!song) song = songs.feed.songs.find(s => s.buildings.some(b => b.o === o && b.k === k));
    if (!song){ h.textContent = fill(S.review.which, {title:S.maker.moved, n:k + 1}); return; }
    h.textContent = fill(S.review.which, {title:titleOf(song.title), n:k + 1});
    if (src) makerName({seed:src.seed, entry:src.entry}, who); else makerName({moved:true}, who);
    const uid = src && !src.seed && src.entry && src.entry.userId;
    if (window.choirApp && uid) btns.append(button(S.app2.nickReset, async () => {
      if (!await ask(fill(S.app2.nickResetText, {name:src.entry.name || S.maker.someone}), S.app2.nickReset)) return;
      const r = await window.choirApp.resetName(uid);
      toast(r.ok ? S.app2.nickResetDone : errorText(r.code));
      if (r.ok && app.screen() === "list" && view.type === "reports") openList({type:"reports"});
    }));
    btns.prepend(button(S.review.listen, () => openSong(song, {back, reveal:true}), "go"));
  });
  for (const code of songs.DECISIONS){
    const b = button(S.review[code], async () => {
      for (const x of btns.children) x.disabled = true;
      const r = await songs.decide(o, k, code);
      toast(r.ok ? S.msg.decided : errorText(r.code));
      if (app.screen() === "list" && view.type === "reports") renderList();
    });
    b.setAttribute("aria-pressed", d === code);
    btns.append(b);
  }
  c.append(h, p, btns);
  return c;
}

/* ---------- 노래 듣기 ---------- */
let cur = null, songRun = 0;     // cur: {song, parts, grids, hidden, boards, at, overview, back, reveal}

export const songSegments = () => cur && cur.grids ? cur.grids.map((grid, bld) => ({grid, bld})) : [];
export function stopSong(){ cur = null; songRun++; }

export async function openSong(song, {back, reveal = false} = {}){
  unlock();
  app.go("song");
  track("song_open", {mode:song.seed ? "seed" : song.mine ? "mine" : "user", k:song.buildings.length});
  const run = ++songRun;
  cur = {song, back, reveal, at:0, overview:false};
  $("#songTitle").textContent = titleOf(song.title);
  $("#track").textContent = ""; $("#rows").textContent = ""; $("#songActs").textContent = "";
  $("#caption").textContent = S.list.loading;
  await songs.loadModeration();
  const parts = await songs.resolve(song);
  if (run !== songRun) return;
  cur.parts = parts;
  build();
  replay();
}
function build(){
  const {parts, reveal} = cur;
  cur.hidden = parts.map(p => !reveal && (songs.isHidden(p.key, app.state.hidden) || !!window.choirApp?.isBlocked(p.userId)));
  cur.grids = parts.map((p, i) => cur.hidden[i] ? emptyGrid() : gridFrom(p.notes));
  const track = $("#track");
  track.textContent = "";
  cur.boards = cur.grids.map((grid, i) => {
    const col = el("div", "col"), roof = el("div", "roof"), bd = el("div", "bd");
    roof.innerHTML = ROOF;
    col.append(roof, bd); track.append(col);
    if (cur.hidden[i]){ bd.classList.add("veil"); bd.append(el("span", "", S.song.veil)); return null; }
    const gr = el("div", "gr");
    gr.setAttribute("role", "img"); gr.setAttribute("aria-label", fill(S.song.row, {n:i+1}));
    bd.append(gr);
    const board = buildGrid(gr, null);
    paint(board, grid, -1);
    return board;
  });
  renderRows(); renderActs(); camera();
}
function renderRows(){
  const rows = $("#rows");
  rows.textContent = "";
  cur.parts.forEach((part, i) => {
    const li = el("li"), who = el("span"), n = i + 1;
    const label = name => fill(S.song.row, {n}) + " · " + name;
    if (cur.hidden[i]) who.textContent = label(S.song.veil); else makerName(part, who, label);
    li.append(who);
    if (!cur.hidden[i] && !part.seed){
      if (!part.mine) li.append(button(S.song.report, () => report(part)));
      if (window.choirApp && !part.mine && part.userId) li.append(button(S.app2.block, () => block(part)));
      if (songs.me && songs.me.creator) li.append(button(S.song.hide, () => hide(part)));
    }
    rows.append(li);
  });
  caption();
}
function renderActs(){
  const acts = $("#songActs"), {song} = cur;
  acts.textContent = "";
  const again = button("", () => { unlock(); replay(); }, "go");
  again.innerHTML = PLAY; again.append(" " + S.song.replay);
  acts.append(again);
  if (song.buildings.length < FULL_SONG) acts.append(button(S.song.chain, () => app.startChain(song), "alt"));
  const kids = songs.branchesOf(song.id).length;
  if (kids) acts.append(button(fill(S.song.branches, {n:kids}), () => openList({type:"branch", song, back:{type:"feed"}}, true)));
  if (song.mine) acts.append(button(S.song.remove, () => removeSong(song, leaveSong)));
}
function caption(){
  const i = cur.at, part = cur.parts[i], c = $("#caption");
  const label = name => fill(S.song.row, {n:i+1}) + " · " + name;
  if (cur.hidden[i]) c.textContent = label(S.song.veil); else makerName(part, c, label);
  [...$("#rows").children].forEach((li, k) => li.classList.toggle("now", k === i));
}
// 울리는 동을 가운데에. 마지막 2초에는 단지 전체 (셋 이상이고 더 크게 보이면 두 줄로)
function camera(){
  if (!cur || !cur.boards) return;
  const cam = $("#cam"), track = $("#track"), W = cam.clientWidth, H = cam.clientHeight, n = cur.boards.length;
  const gap = 10, w = Math.max(1, Math.min(n > 1 ? W - 28 : W - 8, 640));
  const cols = [...track.children];
  for (const col of cols) col.style.width = w + "px";
  const tall = Math.max(1, ...cols.map(c => [...c.children].reduce((sum, x) => sum + x.offsetHeight, 0)));
  const fit = a => Math.min(1, (W - 8 - (a - 1) * gap) / (a * w), (H - 4 - (Math.ceil(n / a) - 1) * gap) / (Math.ceil(n / a) * tall));
  const across = n > 2 && fit(Math.ceil(n / 2)) > fit(n) * 1.3 ? Math.ceil(n / 2) : n, down = Math.ceil(n / across);
  const scale = cur.overview ? fit(across) : 1;
  const left = (W - across * w * scale - (across - 1) * gap) / 2;
  cols.forEach((col, i) => {
    const x = cur.overview ? left + (i % across) * (w * scale + gap) : (W - w) / 2 + (i - cur.at) * (w + gap);
    const y = cur.overview ? -(down - 1 - Math.floor(i / across)) * (tall * scale + gap) : 0;
    col.style.transform = `translate(${x}px,${y}px) scale(${scale})`;
  });
  track.dataset.overview = cur.overview;
}
function quiet(){
  for (const board of cur.boards) if (board) for (const col of board.cells) for (const c of col) c.classList.remove("sing");
}
function replay(){
  if (!cur || !cur.grids) return;
  cur.at = 0; cur.overview = false; quiet(); camera(); caption(); silence();
  ensureNotes(cur.grids.flatMap(g => g.flat().filter(Boolean)));
  play("song");
}
export function songBeat(b, bld){
  if (!cur || !cur.boards || bld >= cur.boards.length) return;
  const left = (cur.boards.length * BEATS - (bld * BEATS + b)) * BEAT;
  const over = left <= 2;
  if (bld !== cur.at || over !== cur.overview){ cur.at = bld; cur.overview = over; camera(); caption(); }
  const board = cur.boards[bld], grid = cur.grids[bld];
  quiet();
  if (!board) return;
  for (let f = 0; f < FLOORS; f++){
    const here = grid[b][f], before = b > 0 && grid[b-1][f] && grid[b-1][f].len === "l" ? grid[b-1][f] : null;
    if (before) board.cells[b-1][f].classList.add("sing");
    if (here){ board.cells[b][f].classList.add("sing"); squash(board.cells[b][f].querySelector(".sp"), here.len); }
  }
}
export function songEnd(){
  if (!cur || !cur.boards) return;
  quiet(); cur.overview = true; camera();
}
function leaveSong(){
  const back = cur && cur.back;
  stopSong();
  if (!back) app.backToMake();
  else openList(back, true);
}
// 가리거나 판단이 바뀐 뒤: 소리를 멈추고 다시 그린다
function redraw(){
  if (!cur) return;
  stop(); cur.overview = true; build();
}
async function report(part){
  if (!await ask(S.dialog.reportText, S.dialog.reportOk) || !cur) return;
  if (!app.state.hidden.includes(part.key)){ app.state.hidden.push(part.key); app.save(); }
  redraw();
  const r = await songs.sendReport(part.o, part.k);
  track("report", {k:r.ok ? "ok" : r.code || "fail"});
  toast(r.ok ? S.msg.reported : S.msg.hiddenHere);
}
async function block(part){
  if (!await window.choirApp.block(part, await songs.nameOf(part.entry))) return;
  songs.sendReport(part.o, part.k);
  songs.resetSongs();
  if (cur) redraw();
}
async function hide(part){
  if (!await ask(S.dialog.hideText, S.dialog.hideOk)) return;
  const r = await songs.decide(part.o, part.k, "hide");
  toast(r.ok ? S.msg.decided : errorText(r.code));
  if (r.ok) redraw();
}

/* ---------- 공개하기 ---------- */
let sheet = null, busy = false;   // sheet: {chain, buildings}
export const sheetOpen = () => !$("#sheet").hidden;
export function closeSheet(){ $("#sheet").hidden = true; sheet = null; }

export async function openSheet(draft){
  const mine = sheet = draft;
  await songs.loadMe();
  if (sheet !== mine || app.screen() !== "make") return;
  if (window.choirApp && !songs.loggedIn()){          // 앱: 안내 대신 바로 로그인 창
    if (!await window.choirApp.login() || sheet !== mine){ if (sheet === mine) sheet = null; return; }
    await songs.loadMe();
  }
  const can = songs.hasShared() && songs.loggedIn();
  track("publish_open", {mode:draft.chain ? "chain" : "solo", k:can ? "form" : songs.hasShared() ? "guest" : "missing"});
  $("#sheetForm").hidden = !can; $("#sheetOk").hidden = !can;
  $("#sheetText").textContent = can ? fill(S.publish.count, {n:draft.buildings.length})
    : !songs.hasShared() ? S.publish.missing : S.publish.guest;
  $("#agreeKeep").checked = $("#agreeOwn").checked = false;
  for (const [id, n] of [["#wordA", WORDS[0]], ["#wordB", WORDS[1]]]) $(id).selectedIndex = Math.floor(Math.random() * n);
  $("#sheetOk").textContent = S.publish.ok; $("#sheetOk").disabled = true;
  $("#sheet").hidden = false;
  (can ? $("#wordA") : $("#sheetCancel")).focus();
}
const agreed = () => $("#agreeKeep").checked && $("#agreeOwn").checked;

async function publish(){
  if (!sheet || busy || !agreed() || !songs.loggedIn()) return;
  busy = true;
  const draft = sheet, okBtn = $("#sheetOk");
  okBtn.disabled = true; okBtn.textContent = S.publish.busy;
  try {
    const title = [$("#wordA").selectedIndex, $("#wordB").selectedIndex];
    await songs.loadEverything();
    const mine = songs.feed.songs.filter(s => s.mine);
    if (mine.length >= MAX_SONGS){ toast(S.error.QUOTA); return; }
    // 내가 이미 공개한 것과 똑같은 동은 처음 공개한 글을 가리킨다
    const buildings = draft.buildings.map(b => {
      if (b.o) return b;
      for (let i = mine.length - 1; i >= 0; i--){
        const k = mine[i].buildings.findIndex(x => !x.o && songs.sameNotes(x.n, b.n));
        if (k >= 0) return {n:b.n, o:mine[i].id, k};
      }
      return b;
    });
    const value = {v:1, title, buildings};
    let src = null;
    if (draft.chain){
      value.from = draft.chain.src.id;
      src = await songs.getSong(value.from);
    }
    const r = await songs.post("songs", value);
    if (!r.ok || !r.entry){ track("publish_fail", {k:r.code || "fail"}); toast(errorText(r.code)); return; }
    track("game_end", {mode:draft.chain ? "chain" : "solo", k:buildings.length});
    // 첫 공개 직후에 한 번만 알림을 물어본다. 거절해도 다시 묻지 않는다
    try {
      const n = window.pogl.notify;
      if (!app.state.asked && n && n.ask){
        app.state.asked = true; app.save();
        Promise.resolve(n.ask()).catch(e => console.warn(e));
      }
    } catch(e){ console.warn(e); }
    const song = songs.remember({...r.entry, value:r.entry.value ?? value, userId:r.entry.userId ?? songs.me.userId, mine:true});
    if (draft.chain){ draft.chain.published = true; app.save(); }
    // 앞 사람에게 알리는 작은 답글 (처음 노래와 내 노래에는 안 보낸다)
    if (src && !src.seed && !src.mine && song)
      songs.post("links", {to:song.id}, {parent:src.entry.id, notify:"notice.newNeighbor"}, 4)
        .then(x => { if (!x.ok) console.warn("알림 답글을 올리지 못함", x.code); });
    const open = sheet === draft && app.screen() === "make";
    if (sheet === draft) closeSheet();
    toast(draft.chain && src === null ? S.msg.gone : S.msg.published);
    if (open && song) openSong(song);
  } finally {
    busy = false;
    okBtn.textContent = S.publish.ok; okBtn.disabled = !agreed();
  }
}

/* ---------- 시작 ---------- */
export function setupScreens(a){
  app = a;
  for (const id of ["#listBack", "#songBack"]){ $(id).innerHTML = icon("back"); $(id).setAttribute("aria-label", S.list.back); }
  $("#listBack").addEventListener("click", () => {
    if (view.type === "branch") openList(view.back || {type:"feed"}, true); else app.go("home");
  });
  $("#songBack").addEventListener("click", leaveSong);
  $("#cam").setAttribute("aria-label", S.song.stage);
  if (CONTACT_EMAIL){ $("#songContact").textContent = fill(S.contact.line, {email:CONTACT_EMAIL}); $("#songContact").hidden = false; }
  $("#sheetHead").textContent = S.publish.heading;
  $("#sheetCancel").textContent = S.publish.cancel;
  for (const [id, words, label] of [["#wordA", S.wordA, S.publish.first], ["#wordB", S.wordB, S.publish.second]]){
    const sel = $(id);
    sel.setAttribute("aria-label", label);
    for (let i = 0; i < Object.keys(words).length; i++) sel.append(el("option", "", words["w" + i]));
  }
  $("#agreeKeep").nextElementSibling.textContent = S.publish.agreeKeep;
  $("#agreeOwn").nextElementSibling.textContent = S.publish.agreeOwn;
  for (const id of ["#agreeKeep", "#agreeOwn"]) $(id).addEventListener("change", () => { $("#sheetOk").disabled = busy || !agreed(); });
  $("#sheetOk").addEventListener("click", publish);
  $("#sheetCancel").addEventListener("click", closeSheet);
  if (window.ResizeObserver) new ResizeObserver(camera).observe($("#cam"));
  else window.addEventListener("resize", camera);
}
