// 공개 노래, 신고, 만든 이 이름. 화면을 모른다. pogl의 어느 것이 없어도 죽지 않는다.
// 남이 쓴 값은 모두 여기서 검사한 뒤에만 내보낸다.
import {parseSong, isId, gridFrom, listFrom, STORE_BUILDINGS} from "./model.js";
import {SEEDS} from "./seeds.js";

export const REPORT_LIMIT = 3;
const PAGE = 50, MAX_PAGES = 40;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const obj = v => !!v && typeof v === "object";

/* ---------- 플랫폼 ---------- */
const pogl = () => window.pogl || {};
const shared = () => pogl().dataStore && pogl().dataStore.shared;
export const hasShared = () => { const s = shared(); return !!s && typeof s.list === "function"; };

export let me = null;
export async function loadMe(){
  try {
    const v = typeof pogl().me === "function" ? await pogl().me() : null;
    me = obj(v) ? {userId:v.userId, name:v.name, guest:v.guest === true,
      creator:["owner","collaborator","editor"].includes(v.creator) ? v.creator : null} : null;
  } catch(e){ console.warn("사용자 정보를 읽지 못했어요", e); me = null; }
  return me;
}
export const loggedIn = () => !!me && !me.guest && isId(me.userId);

async function call(fn, ...args){
  const s = shared();
  if (!s || typeof s[fn] !== "function") return {ok:false, code:"MISSING"};
  try { const r = await s[fn](...args); return obj(r) ? r : {ok:fn === "remove", code:"UNKNOWN"}; }
  catch(e){ console.warn("공유 목록", fn, e); return {ok:false, code:"ERROR"}; }
}
export const remove = (list, id) => call("remove", list, id);
// 2초에 한 번만 올릴 수 있어서, RATE면 기다렸다가 다시 올린다
export async function post(list, value, opts, tries = 1){
  let r;
  for (let i = 0; i < tries; i++){
    if (i) await sleep(2100);
    r = await call("post", list, value, opts);
    if (r.ok || r.code !== "RATE") break;
  }
  return r;
}
const goodEntry = e => obj(e) && isId(e.id);
async function readPage(name, before){
  const r = await call("list", name, before === undefined ? {limit:PAGE} : {limit:PAGE, before});
  if (r.ok === false || !Array.isArray(r.entries)) return null;
  const last = r.entries.length ? r.entries[r.entries.length - 1] : null;
  const next = r.entries.length >= PAGE && goodEntry(last) && last.id !== before ? last.id : null;
  return {entries:r.entries.filter(goodEntry), next};
}
async function readAll(name){
  const out = [];
  let before;
  for (let i = 0; i < MAX_PAGES; i++){
    const p = await readPage(name, before);
    if (!p) return i ? out : null;
    out.push(...p.entries);
    if (p.next === null) break;
    before = p.next;
  }
  return out;
}

/* ---------- 노래 ---------- */
const uid = v => isId(v) ? String(v) : null;
function toSong(e){
  const v = parseSong(e.value);
  if (!v || String(e.id).startsWith("seed")) return null;
  const at = typeof e.at === "number" || typeof e.at === "string" ? e.at : 0;
  return {...v, id:String(e.id), rawId:e.id, userId:uid(e.userId), at, mine:e.mine === true, seed:false, entry:e};
}
// 새것부터 차례로 읽어 온 노래들. 뒤에 붙은 노래가 늘 더 새것이라, 읽은 노래의 갈래는 모두 읽혀 있다
export const feed = {songs:[], next:undefined, done:false, failed:false};
const single = new Map();        // id → 노래 | null(지워짐)
export function resetSongs(){
  feed.songs = []; feed.next = undefined; feed.done = false; feed.failed = false; single.clear(); loading = null;
  if (window.choirApp) names.clear();          // 앱에서는 닉네임이 바뀔 수 있다
}
let loading = null;
export function loadMore(){
  if (feed.done) return Promise.resolve();
  if (!loading){
    const p = loading = (async () => {
      const page = await readPage("songs", feed.next);
      if (loading !== p) return;                 // 그사이 새로 읽기 시작함
      if (!page){ feed.failed = true; return; }
      feed.failed = false;
      const have = new Set(feed.songs.map(s => s.id));
      for (const e of page.entries){
        const s = toSong(e);
        if (s && !have.has(s.id)) feed.songs.push(s);
      }
      if (page.next === null) feed.done = true; else feed.next = page.next;
    })().finally(() => { if (loading === p) loading = null; });
  }
  return loading;
}
export async function loadEverything(){
  for (let i = 0; i < MAX_PAGES && !feed.done; i++){
    await loadMore();
    if (feed.failed) return false;
  }
  return true;
}
export const branchesOf = id => feed.songs.filter(s => s.from === id);
// 내가 이어 붙여 공개한 노래 (새것부터)
export const myJoined = () => feed.songs.filter(s => s.mine && s.from);
export const myNews = () => {
  const mine = new Set(feed.songs.filter(s => s.mine).map(s => s.id));
  return feed.songs.filter(s => !s.mine && s.from && mine.has(s.from));
};
export function forget(id){
  feed.songs = feed.songs.filter(s => s.id !== id);
  single.set(id, null);
}
export function remember(entry){
  const s = toSong(entry);
  if (s){ feed.songs = [s, ...feed.songs.filter(x => x.id !== s.id)]; single.set(s.id, s); }
  return s;
}
// 노래 | null(없음) | undefined(지금은 알 수 없음)
export async function getSong(id){
  const seed = SEEDS.find(s => s.id === id);
  if (seed) return seed;
  if (single.has(id)) return single.get(id);
  const found = feed.songs.find(s => s.id === id);
  if (found) return found;
  const num = Number(id);
  const r = await call("get", "songs", Number.isSafeInteger(num) && String(num) === id ? num : id);
  if (r.ok === false && r.code !== "NOT_FOUND") return undefined;
  const song = goodEntry(r.entry) ? toSong(r.entry) : null;
  single.set(id, song);
  return song;
}

/* ---------- 동의 처음 주인 ---------- */
export const sameNotes = (a, b) => JSON.stringify(listFrom(gridFrom(a))) === JSON.stringify(listFrom(gridFrom(b)));
export const keyOf = (o, k) => o + "#" + k;
// 노래의 각 동 → {notes, o, k, key, userId, entry, seed, moved, mine}
// o는 누구나 적을 수 있으므로, 처음 글에 같은 가락이 있을 때만 믿는다
export async function resolve(song){
  return Promise.all(song.buildings.map(async (b, i) => {
    const own = {notes:b.n, o:song.id, k:i, userId:song.userId, entry:song.entry, seed:!!song.seed, moved:false, mine:song.mine};
    let r = own;
    if (b.o && b.o !== song.id){
      const src = await getSong(b.o);
      const theirs = src && src.buildings[b.k];
      if (src === null) r = {notes:b.n, o:b.o, k:b.k, userId:null, entry:null, seed:false, moved:true, mine:false};
      else if (src === undefined) r = {...own, o:b.o, k:b.k, userId:null, entry:null, mine:false};
      else if (theirs && !theirs.o && sameNotes(theirs.n, b.n))
        r = {notes:b.n, o:b.o, k:b.k, userId:src.userId, entry:src.entry, seed:!!src.seed, moved:false, mine:src.mine};
    }
    return {...r, key:keyOf(r.o, r.k)};
  }));
}

// 그 동이 시작 노래나 남아 있는 공개 노래에 들어 있는가
export const isLeft = key => [...SEEDS, ...feed.songs].some(s =>
  s.buildings.some((b, i) => (b.o && b.o !== s.id ? keyOf(b.o, b.k) : keyOf(s.id, i)) === key));

/* ---------- 만든 이 이름 ---------- */
const names = new Map();
export async function nameOf(entry){
  if (!entry || !pogl().profiles || typeof pogl().profiles.get !== "function") return "";
  const k = uid(entry.userId) || String(entry.id);
  if (!names.has(k)) names.set(k, (async () => {
    try {
      const p = await pogl().profiles.get(entry);
      return p && typeof p.name === "string" ? p.name.slice(0, 20) : "";
    } catch(e){ console.warn("이름을 읽지 못했어요", e); names.delete(k); return ""; }
  })());
  return names.get(k);
}

/* ---------- 신고와 판단 ---------- */
export const DECISIONS = ["hide","ok","infringe"];
export const mod = {reports:new Map(), review:new Map(), mine:new Set()};      // key → Set(userId) | 판단
const validKey = v => obj(v) && isId(v.o) && Number.isInteger(v.k) && v.k >= 0 && v.k < STORE_BUILDINGS;
let modTime = 0;
export async function loadModeration(force){
  if (!force && Date.now() - modTime < 15000) return;
  const [reports, review] = await Promise.all([readAll("reports"), readAll("creator:review")]);
  if (reports){
    mod.reports = new Map(); mod.mine = new Set();
    for (const e of reports){
      const u = uid(e.userId);
      if (!u || !validKey(e.value)) continue;
      const key = keyOf(String(e.value.o), e.value.k);
      if (!mod.reports.has(key)) mod.reports.set(key, new Set());
      mod.reports.get(key).add(u);
      if (e.mine === true) mod.mine.add(key);
    }
  }
  if (review){
    mod.review = new Map();
    const at = new Map();
    for (const e of review){                        // 새것부터
      const items = obj(e.value) && Array.isArray(e.value.items) ? e.value.items : [];
      for (const it of items.slice(0, 250)){
        if (!validKey(it) || !DECISIONS.includes(it.d)) continue;
        const key = keyOf(String(it.o), it.k), t = Number.isFinite(it.t) ? it.t : 0;
        if (at.has(key) && at.get(key) >= t) continue;
        at.set(key, t); mod.review.set(key, it.d);
      }
    }
  }
  if (reports && review) modTime = Date.now();
}
export function isHidden(key, mineHidden){
  if (mineHidden.includes(key)) return true;
  const d = mod.review.get(key);
  if (d === "hide" || d === "infringe") return true;
  return d !== "ok" && (mod.reports.get(key)?.size || 0) >= REPORT_LIMIT;
}
export async function sendReport(o, k){
  if (!loggedIn()) return {ok:false, code:"LOGIN_REQUIRED"};
  const key = keyOf(o, k);
  // 목록 글의 userId는 me.userId와 다르므로 내가 이미 신고했는지는 mine으로 본다
  if (mod.mine.has(key)) return {ok:true};
  const r = await post("reports", {o, k}, undefined, 3);
  if (r.ok){
    if (!mod.reports.has(key)) mod.reports.set(key, new Set());
    mod.reports.get(key).add(r.entry ? String(r.entry.userId) : "me");
    mod.mine.add(key);
  }
  return r;
}
// 한 사람이 올릴 수 있는 글이 50개뿐이라, 판단은 내 글 하나에 200개까지 모아 쓴다
let deciding = Promise.resolve();
export function decide(o, k, d){
  const run = deciding.then(async () => {
    const all = await readAll("creator:review");
    if (!all) return {ok:false, code:"ERROR"};
    const last = all.find(e => e.mine === true && obj(e.value) && Array.isArray(e.value.items));
    let items = last ? last.value.items.filter(it => validKey(it) && !(String(it.o) === o && it.k === k)) : [];
    const reuse = last && items.length < 200;
    if (!reuse) items = [];
    items.push({o, k, d, t:Date.now()});
    const r = await post("creator:review", {items}, undefined, 3);
    if (r.ok){
      mod.review.set(keyOf(o, k), d);
      if (reuse) await remove("creator:review", last.id);
    }
    return r;
  });
  deciding = run.catch(() => {});
  return run;
}
