import {strings as S} from "./strings.js";
import {ART, town} from "./art.js";
import {BEATS, FLOORS, IDS, COLORS, MAX_BUILDINGS, FULL_SONG, UNDO_MAX, STARTERS,
  emptyGrid, tapResult, hasNotes, gridFrom, listFrom} from "./model.js";
import {unlock, voice, silence, suspend, setMuted, ensureNotes, loadRest, watchSoundFail, now} from "./audio.js";
import {setupPlayer, play, stop, playMode} from "./player.js";
import {loadSave, allowSave, persist, watchSave} from "./save.js";
import {$, fill, el, icon, PLAY, STOP, face, ROOF, buildGrid, paint, preview, squash, bounceCell, toast, ask,
  dialogAnswer, dialogOpen} from "./ui.js";
import * as songs from "./songs.js";
import {track, trackOnce, countNote} from "./track.js";
import {setupScreens, openList, renderList, songSegments, songBeat, songEnd, stopSong, openSheet, closeSheet, sheetOpen} from "./screens.js";

const state = {buildings:[emptyGrid()], current:0, started:false, chain:null, hidden:[], seen:[], asked:false};
let mode = "solo";                    // 만들기 화면: 혼자 만들기 | 이어 붙이기
let prev = null;                      // 이어 붙이기의 앞 동 {grid, hidden, name}
let selected = "grandpa", selLen = "n", erasing = false, muted = false;
let view = 0, beat = -1;             // view: 화면에 보이는 동, beat: 지금 울리는 박
let screen = "home", undoStack = [], hinted = false, touched = false;
const starter = gridFrom(STARTERS[Math.floor(Math.random() * STARTERS.length)]);

/* ---------- 그림 ---------- */
const wide = window.matchMedia("(orientation: landscape) and (min-width: 700px)");
function drawScene(){
  const svg = $("#bg"), big = wide.matches && window.innerHeight > 500;
  // 넓은 화면은 배경 크기를 화면 비율에 맞춰 늘려서 위나 옆이 잘리지 않게 한다
  const scale = big ? Math.min(window.innerWidth / 1280, window.innerHeight / 800) : 1;
  const w = window.innerWidth / scale, h = window.innerHeight / scale;
  let seed = 77, stars = "";
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < (big ? 140 : 60); i++){
    const x = rnd() * w, y = rnd() * h * 0.6, r = rnd();
    const keep = big ? y > 70 && x < 815 && i < 74 : y > 52 && y < 170 && x > 150;
    if (keep) stars += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(1 + r*1.6).toFixed(1)}" fill="#fff" opacity="${(.4 + r*.6).toFixed(2)}"/>`;
  }
  const mx = big ? w*0.045 + 60 : w - 46, my = big ? 130 : 88, mr = big ? 48 : 22;
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  svg.innerHTML = stars + `<circle cx="${mx}" cy="${my}" r="${mr}" fill="#ffe9a3" stroke="#1c1238" stroke-width="3"/><circle cx="${mx-mr*.3}" cy="${my-mr*.2}" r="${mr*.18}" fill="#f0cd6e"/><circle cx="${mx+mr*.3}" cy="${my+mr*.3}" r="${mr*.26}" fill="#f0cd6e"/>` + (big ? town(w, h) : "");
}

let homeBoard, makeBoard;
/* ---------- 화면 다시 그리기 ---------- */
function homeGridData(){ return hasNotes(state.buildings) ? state.buildings[0] : starter; }
const curGrid = () => mode === "chain" ? state.chain.grid : state.buildings[state.current];
function render(){
  if (screen === "home"){
    paint(homeBoard, homeGridData(), -1);
    const saved = hasNotes(state.buildings);
    $("#startBtn").innerHTML = PLAY + `<span>${saved ? S.home.resume : S.home.listen}</span>`;
    $("#soloBtn").hidden = saved; $("#freshBtn").hidden = !saved;
    renderHomeLinks();
    return;
  }
  if (screen !== "make") return;
  paint(makeBoard, mode === "chain" ? state.chain.grid : state.buildings[view], beat);
  renderTools();
}
function renderHomeLinks(){
  const n = songs.myNews().filter(x => !state.seen.includes(x.id)).length;
  const btn = $("#newsBtn"), badge = btn.querySelector(".num");
  badge.textContent = n; badge.hidden = !n;
  btn.setAttribute("aria-label", n ? fill(S.home.newsNew, {n}) : S.home.news);
  $("#reportsBtn").hidden = !(songs.me && songs.me.creator);
}
// 내용이 바뀔 때만 다시 쓴다 (누르는 순간에 갈아 끼우면 누름이 사라질 수 있음)
function setListen(el, on, label){
  const key = on + label;
  if (el.dataset.on === key) return;
  el.dataset.on = key;
  el.innerHTML = (on ? STOP : PLAY) + `<span>${on ? S.make.stop : label}</span>`;
}
function renderTools(){
  const playing = playMode(), chain = mode === "chain";
  setListen($("#oneBtn"), playing === "one", chain ? S.make.mine : S.make.playOne);
  setListen($("#allBtn"), playing === (chain ? "chain" : "all"), chain ? S.make.chain : S.make.playAll);
  $("#undoBtn").disabled = !undoStack.length;
  $("#makeTitle").textContent = chain ? S.make.chainTitle : S.make.title;
  $("#tabs").hidden = chain; $("#prevStrip").hidden = !chain;
  $("#make").classList.toggle("chaining", chain);
  if (!chain) renderTabs();
}
let tabKey = "";
function renderTabs(){
  const n = state.buildings.length, key = n + ":" + view + ":" + playMode();
  if (key === tabKey) return;
  tabKey = key;
  const nav = $("#tabs"), hadFocus = nav.contains(document.activeElement) ? document.activeElement.dataset.act : null;
  let html = "";
  for (let i = 0; i < n; i++) html += `<button type="button" class="sign${i === view ? " on" : ""}" data-act="go${i}" aria-pressed="${i === view}">${fill(S.tabs.name, {n:i+1})}</button>`;
  if (n < MAX_BUILDINGS) html += `<button type="button" class="sign add" data-act="add" aria-label="${fill(S.tabs.addLabel, {n:n+1})}">＋${fill(S.tabs.add, {n:n+1})}</button>`;
  html += `<button type="button" class="sign lock" data-act="lock" aria-label="${S.tabs.locked}">${icon("lock", 14)}<span>${S.tabs.locked}</span></button>`;
  if (n > 1) html += `<button type="button" class="sign del" data-act="del" aria-label="${S.tabs.remove}">${icon("trash", 20)}</button>`;
  nav.innerHTML = html;
  if (hadFocus){ const b = nav.querySelector(`[data-act="${hadFocus}"]`); if (b) b.focus(); }
}

/* ---------- 앞 동 (이어 붙이기) ---------- */
function renderPrev(){
  const strip = $("#prevStrip");
  strip.textContent = "";
  if (!prev) return;
  const label = el("span", "plabel");
  label.append(el("b", "", S.make.prev), el("span", "", prev.hidden ? S.make.prevHidden : prev.name));
  strip.append(label);
  for (let b = 4; b < BEATS; b++){
    const c = el("span", "pbeat");
    for (let f = 0; f < FLOORS; f++){
      const n = prev.grid[b][f] || (b > 0 && prev.grid[b-1][f] && prev.grid[b-1][f].len === "l" ? prev.grid[b-1][f] : null);
      if (n) c.insertAdjacentHTML("beforeend", face(n.id, 0, "pf"));      // id는 검사한 이웃 이름
    }
    strip.append(c);
  }
}
function markPrev(b){
  $("#prevStrip").querySelectorAll(".pbeat").forEach((c, i) => c.classList.toggle("now", b === i + 4));
}
let prevRun = 0;
// 앞 동의 가락, 만든 이, 가림 여부를 알아온다
async function loadPrev(){
  const src = state.chain.src, last = src.buildings[src.buildings.length - 1], mine = ++prevRun;
  const key = songs.keyOf(last.o, last.k);
  const set = (hidden, name) => {
    prev = {grid: hidden ? emptyGrid() : gridFrom(last.n), hidden, name};
    ensureNotes(prev.grid.flat().filter(Boolean));
    renderPrev();
  };
  set(songs.isHidden(key, state.hidden), "");
  await songs.loadModeration();
  const [r] = await songs.resolve({id:"", buildings:[last]});
  const name = r.seed ? S.maker.seed : r.moved ? S.maker.moved : (await songs.nameOf(r.entry)) || S.maker.someone;
  if (mine !== prevRun || mode !== "chain") return;
  set(songs.isHidden(key, state.hidden) || !!window.choirApp?.isBlocked(r.userId), name);
  if (await songs.getSong(src.id) === null && mine === prevRun) toast(S.msg.gone);
}
function openChain(){
  mode = "chain"; prev = null; undoStack = []; preview.clear();
  go("make");
  const ready = loadPrev();
  unlock(); listen("chain");
  return ready;
}
function openSolo(){
  if (mode === "chain") undoStack = [];
  mode = "solo"; view = state.current;
  go("make");
}
// 노래 하나에 이어 붙이기 시작 (또는 하던 것 계속)
async function startChain(song){
  unlock();
  if (state.chain && state.chain.src.id === song.id) return openChain();
  if (song.buildings.length >= FULL_SONG){ toast(S.msg.complete); return; }
  const parts = await songs.resolve(song);
  if (song.buildings.length === FULL_SONG - 1 && songs.loggedIn() && parts.every(p => p.mine)){
    toast(S.msg.ownFull); return;
  }
  if (state.chain && !state.chain.published && hasNotes([state.chain.grid])
    && !await ask(S.dialog.chainText, S.dialog.chainOk)) return;
  track("game_start", {mode:"chain", k:song.seed ? "seed" : "user"});
  state.chain = {src:{id:song.id, title:song.title.slice(),
    buildings:parts.map(p => ({n:p.notes, o:p.o, k:p.k}))}, grid:emptyGrid(), published:false};
  changed();
  return openChain();
}

/* ---------- 고치기 ---------- */
function changed(){ touched = true; state.started = true; persist(state); }
function edited(){ if (mode === "chain") state.chain.published = false; changed(); }
function remember(){
  undoStack.push({i:state.current, g:JSON.stringify(curGrid())});
  if (undoStack.length > UNDO_MAX) undoStack.shift();
}
// 전체 듣기 중에는 보이는 동이 바뀌므로 고치지 않는다
function blocked(){
  if (playMode() !== "all") return false;
  toast(S.msg.allLocked); return true;
}
function tap(b, f){
  unlock();
  if (blocked()) return;
  const grid = curGrid();
  const r = tapResult(grid, b, f, {selected, selLen, erasing});
  if (!r) return;
  if (r.why){ toast(S.msg[r.why]); return; }
  remember(); grid[r.col][f] = r.next; edited(); render();
  const n = r.next;
  if (!n) return;
  countNote(n);
  if (!hinted){ hinted = true; toast(S.msg.hint); }
  ensureNotes([n]).then(() => {
    voice(n.id, n.n, f, n.len, now() + 0.005, "tap");
    if (grid !== (mode === "chain" ? curGrid() : state.buildings[view])) return;
    const k = r.col + "," + f;
    preview.add(k); render(); bounceCell(makeBoard, r.col, f, n.len);
    setTimeout(() => { preview.delete(k); render(); }, n.len === "l" ? 900 : 460);
  });
}
function onBeat(b, bld){
  if (playMode() === "song"){ songBeat(b, bld); return; }
  if (screen !== "make") return;
  if (mode === "chain"){
    markPrev(bld < 0 ? b : -1);
    beat = bld < 0 ? -1 : b; render();
    if (bld >= 0) for (let f = 0; f < FLOORS; f++){
      const n = state.chain.grid[b][f];
      if (n) bounceCell(makeBoard, b, f, n.len);
    }
    return;
  }
  const moved = bld !== view;
  beat = b; view = bld; render();
  if (moved){
    const g = $("#make .bd"); g.classList.remove("slide"); void g.offsetWidth; g.classList.add("slide");
  }
  for (let f = 0; f < FLOORS; f++){
    const n = state.buildings[bld][b][f];
    if (n) bounceCell(makeBoard, b, f, n.len);
  }
}
// 재생기가 지금 울릴 조각들
function segments(which){
  if (which === "song") return songSegments();
  if (which === "all") return state.buildings.map((grid, bld) => ({grid, bld}));
  if (which === "chain") return [{grid: prev ? prev.grid : emptyGrid(), bld:-1, from:4}, {grid:state.chain.grid, bld:0}];
  return [{grid:curGrid(), bld: mode === "chain" ? 0 : state.current}];
}

/* ---------- 듣기 ---------- */
function halt(){
  stop(); beat = -1; view = state.current; markPrev(-1);
}
function listen(which){
  unlock();
  if (playMode() === which){ halt(); render(); return; }
  track("listen", {mode:which});
  beat = -1; view = which === "all" ? 0 : state.current; markPrev(-1);
  play(which); render();
}
function go(name){
  halt(); silence(); closeSheet();
  if (screen === "song" && name !== "song") stopSong();
  screen = name;
  trackOnce("screen", {k:name});
  for (const x of document.querySelectorAll("section.screen")) x.hidden = x.id !== name;
  render();
  if (name === "home") refreshNews();
}
let newsTime = 0;
async function refreshNews(){
  if (!songs.loggedIn() || !songs.hasShared() || Date.now() - newsTime < 30000) return;
  newsTime = Date.now();
  songs.resetSongs();
  await songs.loadEverything();
  if (screen === "home") renderHomeLinks();
}

/* ---------- 동 ---------- */
async function tabAction(act){
  unlock();
  if (act === "lock"){ toast(S.msg.locked); return; }
  if (act.startsWith("go")){
    const i = Number(act.slice(2));
    if (playMode() === "all") halt();
    if (i === state.current){ view = i; render(); return; }
    state.current = view = i; preview.clear(); changed();
    if (playMode() === "one") play("one");
    beat = -1; render();
  } else if (act === "add" && state.buildings.length < MAX_BUILDINGS){
    halt();
    state.buildings.push(emptyGrid());
    state.current = view = state.buildings.length - 1; preview.clear(); changed(); render();
  } else if (act === "del" && state.buildings.length > 1){
    halt(); render();
    const n = state.buildings.length;
    if (!await ask(fill(S.dialog.removeText, {n}), S.dialog.removeOk) || state.buildings.length !== n) return;
    state.buildings.pop();
    undoStack = undoStack.filter(u => u.i < n - 1);
    state.current = view = Math.min(state.current, n - 2); preview.clear(); changed(); render();
  }
}

/* ---------- 시작 ---------- */
function setup(){
  document.title = S.app.title;
  $("#defs").innerHTML = IDS.map(id => [0,1].map(s => `<symbol id="n-${id}-${s}" viewBox="0 0 120 120" overflow="visible">${ART[id][s]}</symbol>`).join("")).join("");
  const words = S.app.title.split(" "), lastWord = words.length > 1 ? words.pop() : "";
  $("#homeTitle").append(words.join(" ") + " ", document.createElement("br"), lastWord);
  for (const r of document.querySelectorAll(".roof")) r.innerHTML = ROOF;
  $("#homeGrid").setAttribute("aria-label", S.home.building);
  $("#grid").setAttribute("aria-label", S.make.grid);
  $("#tabs").setAttribute("aria-label", S.make.tabs);
  $("#lens").setAttribute("aria-label", S.make.lengths);
  $("#picker").setAttribute("aria-label", S.make.picker);
  homeBoard = buildGrid($("#homeGrid"), null);
  makeBoard = buildGrid($("#grid"), tap);
  $("#newsBtn").prepend(S.home.news);
  $("#reportsBtn").textContent = S.home.reports;
  $("#publishBtn").textContent = S.make.publish;
  $("#prevStrip").setAttribute("aria-label", S.make.prev);
  $("#soloBtn").textContent = S.home.solo;
  $("#freshBtn").textContent = S.home.fresh;
  $("#joinBtn").setAttribute("aria-label", S.home.join);
  $("#joinBtn").append(S.home.join1, document.createElement("br"), S.home.join2);
  $("#backBtn").innerHTML = icon("back"); $("#backBtn").setAttribute("aria-label", S.make.back);
  const muteUI = () => {
    for (const id of ["#muteBtn", "#songMute"]){
      $(id).innerHTML = icon(muted ? "mute" : "sound");
      $(id).setAttribute("aria-label", muted ? S.make.muteOn : S.make.muteOff);
      $(id).setAttribute("aria-pressed", muted);
    }
  };
  muteUI();
  $("#undoBtn").innerHTML = icon("undo"); $("#undoBtn").setAttribute("aria-label", S.make.undo);
  $("#clearBtn").textContent = S.make.clear;
  $("#dialogCancel").textContent = S.dialog.cancel;

  for (const [len, label] of [["n", S.make.normal], ["l", S.make.long], ["t", S.make.double]]){
    const x = document.createElement("button"); x.type = "button"; x.textContent = label; x.dataset.len = len;
    x.setAttribute("aria-pressed", len === selLen);
    x.addEventListener("click", () => {
      unlock(); selLen = len; erasing = false;
      for (const q of $("#lens").children) q.setAttribute("aria-pressed", q === x);
      pickerUI();
    });
    $("#lens").appendChild(x);
  }
  const picker = $("#picker");
  const pickerUI = () => {
    for (const q of picker.children) q.setAttribute("aria-pressed", q.dataset.id ? !erasing && q.dataset.id === selected : erasing);
  };
  for (const id of IDS){
    const x = document.createElement("button"); x.type = "button"; x.className = "nb"; x.dataset.id = id;
    x.style.setProperty("--n", COLORS[id]);
    x.innerHTML = `<span class="sp">${face(id, 0, "id")}${face(id, 1, "sg")}</span><b>${S.name[id]}</b>`;
    x.addEventListener("click", () => {
      unlock(); selected = id; erasing = false; pickerUI();
      const n = {id, n:1, len:"n"};
      ensureNotes([n]).then(() => {
        voice(id, 1, 3, "n", now() + 0.005, "tap");
        squash(x.querySelector(".sp"), "n");
        x.classList.add("sing"); clearTimeout(x.timer); x.timer = setTimeout(() => x.classList.remove("sing"), 460);
      });
    });
    picker.appendChild(x);
  }
  const er = document.createElement("button"); er.type = "button"; er.className = "nb er";
  er.innerHTML = icon("erase", 28) + `<b>${S.make.erase}</b>`;
  er.addEventListener("click", () => { unlock(); erasing = !erasing; pickerUI(); });
  picker.appendChild(er);
  pickerUI();

  $("#startBtn").addEventListener("click", () => {
    unlock();
    // 저장된 노래가 있으면 그대로 이어서 (덮어쓰지 않음)
    if (hasNotes(state.buildings)){ touched = true; track("resume"); openSolo(); return; }
    track("game_start", {mode:"solo", k:"starter"});
    state.buildings = [starter.map(col => col.map(c => c && {...c}))]; state.current = 0; undoStack = [];
    changed(); openSolo(); listen("one");
  });
  $("#soloBtn").addEventListener("click", () => {
    unlock(); track("game_start", {mode:"solo", k:"empty"});
    state.buildings = [emptyGrid()]; state.current = 0; undoStack = [];
    changed(); openSolo();
  });
  $("#freshBtn").addEventListener("click", async () => {
    unlock();
    if (!await ask(S.dialog.freshText, S.dialog.freshOk)) return;
    state.buildings = [emptyGrid()]; state.current = view = 0; undoStack = [];
    changed(); state.started = false; persist(state); render();
  });
  $("#joinBtn").addEventListener("click", () => { unlock(); openList({type:"feed"}); });
  $("#newsBtn").addEventListener("click", () => { unlock(); openList({type:"news"}); });
  $("#reportsBtn").addEventListener("click", () => { unlock(); openList({type:"reports"}); });
  $("#publishBtn").addEventListener("click", () => {
    unlock(); halt(); render();
    if (mode === "chain"){
      if (!hasNotes([state.chain.grid])){ toast(S.msg.empty); return; }
      openSheet({chain:state.chain, buildings:[...state.chain.src.buildings, {n:listFrom(state.chain.grid)}]});
    } else {
      const own = state.buildings.filter(g => hasNotes([g])).map(g => ({n:listFrom(g)}));
      if (!own.length){ toast(S.msg.empty); return; }
      openSheet({chain:null, buildings:own});
    }
  });
  $("#backBtn").addEventListener("click", () => go("home"));
  for (const id of ["#muteBtn", "#songMute"]) $(id).addEventListener("click", () => { unlock(); muted = !muted; setMuted(muted); muteUI(); });
  $("#oneBtn").addEventListener("click", () => listen("one"));
  $("#allBtn").addEventListener("click", () => listen(mode === "chain" ? "chain" : "all"));
  $("#undoBtn").addEventListener("click", () => {
    unlock();
    if (blocked() || !undoStack.length) return;
    const u = undoStack.pop();
    if (mode === "chain") state.chain.grid = JSON.parse(u.g); else state.buildings[u.i] = JSON.parse(u.g);
    if (mode !== "chain" && u.i !== state.current){ state.current = view = u.i; beat = -1; if (playMode() === "one") play("one"); }
    preview.clear(); edited(); render();
  });
  $("#clearBtn").addEventListener("click", () => {
    unlock();
    if (blocked() || !hasNotes([curGrid()])) return;
    remember();
    if (mode === "chain") state.chain.grid = emptyGrid(); else state.buildings[state.current] = emptyGrid();
    silence(); preview.clear(); edited(); render();
  });
  $("#tabs").addEventListener("click", e => { const b = e.target.closest("button"); if (b) tabAction(b.dataset.act); });
  $("#dialogOk").addEventListener("click", () => dialogAnswer(true));
  $("#dialogCancel").addEventListener("click", () => dialogAnswer(false));
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (dialogOpen()) dialogAnswer(false); else if (sheetOpen()) closeSheet();
  });

  setupScreens({state, save:() => persist(state), go, screen:() => screen, startChain,
    resumeChain:() => { unlock(); return openChain(); }, backToMake:() => mode === "chain" ? openChain() : openSolo()});
  setupPlayer({segments, onBeat, onEnd:songEnd});
  let soundWarned = false;
  watchSoundFail(() => { if (!soundWarned){ soundWarned = true; track("sound_fail"); toast(S.msg.sound); } });
  watchSave(status => {
    for (const el of document.querySelectorAll("[data-save]")){ el.textContent = S.save[status]; el.dataset.status = status; }
  });
  drawScene();
  window.addEventListener("resize", drawScene);
}

/* ---------- 화면을 벗어날 때 ---------- */
let hiddenByPage = false, inactive = false, resumeMode = null, away = false;
function presence(){
  const gone = hiddenByPage || inactive;
  if (gone === away) return;
  away = gone;
  if (gone){
    resumeMode = playMode();
    halt(); silence(); suspend(); render();
  } else if (resumeMode || touched){
    unlock();
    if (resumeMode && screen === "make") listen(resumeMode);
    else if (resumeMode === "song" && screen === "song"){ play("song"); }
    resumeMode = null;
  }
}

function ready(){
  $("#startBtn").disabled = false; $("#soloBtn").disabled = false;
  const pf = window.pogl && window.pogl.performance;
  try { pf && pf.reportPlayable && pf.reportPlayable(); } catch(e){ console.warn(e); }
}
function applySave(data){
  // 읽는 동안 가리거나 본 것은 남긴다
  const hidden = [...new Set([...data.hidden, ...state.hidden])], seen = [...new Set([...data.seen, ...state.seen])];
  Object.assign(state, data, {hidden, seen, asked:data.asked || state.asked}); view = state.current;
}
// 지금 노래에 필요한 소리를 먼저, 나머지는 뒤에서
function preload(){
  const grids = hasNotes(state.buildings) ? state.buildings : [starter];
  ensureNotes(grids.flatMap(g => g.flat().filter(Boolean))).then(() => loadRest(IDS));
}

async function boot(){
  setup();
  const pf = window.pogl && window.pogl.performance;
  try {
    pf && pf.registerSurface && pf.registerSurface($("#app"), {kind:"dom"});
    pf && pf.onLifecycle && pf.onLifecycle(({active}) => { inactive = !active; presence(); });
  } catch(e){ console.warn(e); }
  document.addEventListener("visibilitychange", () => { hiddenByPage = document.hidden; presence(); });
  render();
  songs.loadMe().then(() => { if (screen === "home"){ renderHomeLinks(); refreshNews(); } });

  // 저장을 다 읽기 전에는 시작 단추를 잠그고, 절대 저장하지 않는다
  let late = false, settled = false;
  const slow = setTimeout(() => { if (!settled){ late = true; ready(); preload(); } }, 4000);
  const res = await loadSave();
  settled = true; clearTimeout(slow);
  trackOnce("st_save", {k:res.ok ? (res.data ? "old" : "new") : "none"});
  if (!res.ok) allowSave(false);
  else if (late && touched) allowSave(false);     // 늦게 온 저장은 덮어쓰지 않는다
  else { if (res.data) applySave(res.data); allowSave(true, !!res.data); }
  render();
  if (screen === "list") renderList();
  if (!late){ ready(); preload(); }
}
boot();
