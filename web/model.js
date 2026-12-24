// 악보, 놓기 규칙, 저장 자료. 화면이나 소리를 모른다.
import {strings as S} from "./strings.js";
export const BEATS = 8, FLOORS = 7, MAX_PER_BEAT = 3, MAX_BUILDINGS = 3, UNDO_MAX = 20;
// 혼자서는 3동까지, 4동이면 완성. 저장 모양은 8동까지 받는다
export const FULL_SONG = 4, STORE_BUILDINGS = 8, MAX_SONGS = 50;
export const WORDS = [Object.keys(S.wordA).length, Object.keys(S.wordB).length];
export const IDS = ["grandpa","baby","cat","washer","hammer","writer","singer","piano","trumpet","dog","vacuum"];
export const COLORS = {grandpa:"#8fb4ff",baby:"#ff9cc0",cat:"#ffc45c",washer:"#7be3ee",hammer:"#ff9a66",writer:"#c9a2ff",
  singer:"#ff8585",piano:"#f6eedc",trumpet:"#f3ee4e",dog:"#cfa987",vacuum:"#84e8a4"};
const LENS = ["n","l","t"];

// grid[박][층] = null | {id, n(인원 1~3 = 옥타브), len}
export const emptyGrid = () => Array.from({length:BEATS}, () => Array(FLOORS).fill(null));

export function noteAt(g, b, f){
  if (g[b][f]) return {note:g[b][f], start:b};
  if (b > 0 && g[b-1][f] && g[b-1][f].len === "l") return {note:g[b-1][f], start:b-1};
  return null;
}
export function occupancy(g, b, skipFloor){
  let n = 0;
  for (let f = 0; f < FLOORS; f++) if (f !== skipFloor && noteAt(g, b, f)) n++;
  return n;
}
// 「길게」를 놓을 수 없는 까닭 (strings.msg의 이름), 놓을 수 있으면 ""
function longProblem(g, b, f){
  if (b === BEATS - 1) return "longLast";
  if (g[b+1][f]) return "longRight";
  if (occupancy(g, b+1, f) >= MAX_PER_BEAT) return "longFull";
  return "";
}
// 창을 눌렀을 때 바뀔 내용. null = 아무 일 없음, {why} = 안 됨, {col, next} = 바꾸기
export function tapResult(g, b, f, {selected, selLen, erasing}){
  const found = noteAt(g, b, f);
  if (erasing) return found ? {col:found.start, next:null} : null;
  if (found){
    const col = found.start, cur = found.note;
    if (cur.id === selected && cur.len === selLen)
      return {col, next: cur.n < 3 ? {id:cur.id, n:cur.n+1, len:cur.len} : null};
    if (selLen === "l" && cur.len !== "l"){ const why = longProblem(g, col, f); if (why) return {why}; }
    return {col, next:{id:selected, n: cur.id === selected ? cur.n : 1, len:selLen}};
  }
  if (occupancy(g, b) >= MAX_PER_BEAT) return {why:"full"};
  if (selLen === "l"){ const why = longProblem(g, b, f); if (why) return {why}; }
  return {col:b, next:{id:selected, n:1, len:selLen}};
}

export const hasNotes = list => list.some(g => g.some(col => col.some(Boolean)));

// [박(1~8), 층(1~7), 이웃, 인원, 길이]
export const STARTERS = [
  [[1,1,"grandpa"],[2,3,"cat"],[3,5,"baby"],[4,3,"cat"]],
  [[1,5,"cat"],[2,5,"cat",1,"t"],[3,3,"baby"],[4,1,"washer"]],
  [[1,1,"hammer",1,"t"],[2,3,"dog"],[3,5,"singer"],[4,6,"baby"],[1,3,"piano"]],
  [[1,3,"piano"],[2,2,"piano"],[3,1,"grandpa",1,"l"],[3,5,"trumpet"],[4,6,"trumpet"]],
  [[1,1,"washer",1,"l"],[1,5,"baby"],[2,6,"baby"],[3,5,"cat",2],[4,3,"hammer"]]
];

// 저장 자료를 읽는다. 모양이나 규칙에 맞지 않는 음은 버린다
export function gridFrom(list){
  const g = emptyGrid();
  if (!Array.isArray(list)) return g;
  for (const item of list.slice(0, BEATS * FLOORS)){
    if (!Array.isArray(item)) continue;
    const [b, f, id, n = 1, len = "n"] = item;
    if (!Number.isInteger(b) || b < 1 || b > BEATS || !Number.isInteger(f) || f < 1 || f > FLOORS) continue;
    if (!IDS.includes(id) || ![1,2,3].includes(n) || !LENS.includes(len)) continue;
    const x = b - 1, y = f - 1;
    if (noteAt(g, x, y) || occupancy(g, x) >= MAX_PER_BEAT) continue;
    if (len === "l" && longProblem(g, x, y)) continue;
    g[x][y] = {id, n, len};
  }
  return g;
}
export function listFrom(g){
  const out = [];
  g.forEach((col, b) => col.forEach((c, f) => { if (c) out.push([b+1, f+1, c.id, c.n, c.len]); }));
  return out;
}
// 남이 쓴 값은 모두 믿지 않는다
export const isId = v => (typeof v === "string" && v.length > 0 && v.length <= 80) || Number.isSafeInteger(v);
const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
export const validTitle = t => Array.isArray(t) && t.length === 2 && t.every((i, k) => Number.isInteger(i) && i >= 0 && i < WORDS[k]);
// 음 목록이 규칙에 하나라도 어긋나면 null
export function strictNotes(list){
  if (!Array.isArray(list) || !list.length || list.length > BEATS * MAX_PER_BEAT) return null;
  const out = listFrom(gridFrom(list));
  return out.length === list.length ? out : null;
}
export function parseBuildings(list){
  if (!Array.isArray(list) || !list.length || list.length > STORE_BUILDINGS) return null;
  const out = [];
  for (const b of list){
    if (!isObj(b)) return null;
    const n = strictNotes(b.n);
    if (!n) return null;
    if (b.o === undefined || b.o === null) out.push({n});
    else if (isId(b.o) && Number.isInteger(b.k) && b.k >= 0 && b.k < STORE_BUILDINGS) out.push({n, o:String(b.o), k:b.k});
    else return null;
  }
  return out;
}
// 노래 글의 내용 → {title, buildings, from} | null
export function parseSong(v){
  if (!isObj(v) || v.v !== 1 || !validTitle(v.title)) return null;
  const buildings = parseBuildings(v.buildings);
  if (!buildings) return null;
  if (v.from !== undefined && v.from !== null && !isId(v.from)) return null;
  return {title:[v.title[0], v.title[1]], buildings, from: isId(v.from) ? String(v.from) : null};
}

// 이어 붙이던 노래: {src:{id, title, buildings}, grid, published}
function parseChain(c){
  if (!isObj(c) || !isObj(c.src) || !isId(c.src.id) || !validTitle(c.src.title)) return null;
  const buildings = parseBuildings(c.src.buildings);
  if (!buildings || !buildings.every(b => b.o)) return null;
  return {src:{id:String(c.src.id), title:c.src.title.slice(), buildings}, grid:gridFrom(c.grid), published: c.published === true};
}
const keyList = (v, max) => Array.isArray(v) ? v.filter(k => typeof k === "string" && k.length <= 90).slice(-max) : [];

// 읽은 저장 → {buildings, current, started, chain, hidden, seen}. 쓸 수 없는 모양이면 null
export function parseSave(d){
  if (!isObj(d) || d.version !== 1 || !Array.isArray(d.buildings) || !d.buildings.length) return null;
  const buildings = d.buildings.slice(0, MAX_BUILDINGS).map(gridFrom);
  const current = Number.isInteger(d.current) && d.current >= 0 && d.current < buildings.length ? d.current : 0;
  return {buildings, current, started: d.started === true,
    chain: parseChain(d.chain), asked: d.asked === true, hidden: keyList(d.hidden, 500), seen: keyList(d.seen, 300)};
}
// 새 항목은 있을 때만 쓴다 (예전 저장 모양 그대로)
export function toSave(s){
  const out = {version:1, buildings:s.buildings.map(listFrom), current:s.current, started:s.started};
  if (s.chain) out.chain = {src:s.chain.src, grid:listFrom(s.chain.grid), published:s.chain.published};
  if (s.hidden && s.hidden.length) out.hidden = s.hidden.slice(-500);
  if (s.seen && s.seen.length) out.seen = s.seen.slice(-300);
  if (s.asked) out.asked = true;
  return out;
}
