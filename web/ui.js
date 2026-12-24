// 화면들이 같이 쓰는 것: 아이콘, 창문, 알림, 묻기
import {strings as S} from "./strings.js";
import {BEATS, FLOORS, COLORS, noteAt} from "./model.js";

export const $ = s => document.querySelector(s);
export const fill = (t, v) => t.replace(/\{(\w+)\}/g, (_, k) => v[k]);
export function el(tag, cls, text){
  const x = document.createElement(tag);
  if (tag === "button") x.type = "button";
  if (cls) x.className = cls;
  if (text !== undefined) x.textContent = text;
  return x;
}
const ICON = {undo:"M9 6L4 11L9 16M4 11H15C21 11 21 20 15 20H11", back:"M15 5L8 12L15 19",
  sound:"M4 9V15H8L13 19V5L8 9ZM17 9Q19 12 17 15M19.5 6.5Q23 12 19.5 17.5", mute:"M4 9V15H8L13 19V5L8 9ZM16.5 9.5L21.5 14.5M21.5 9.5L16.5 14.5",
  erase:"M8 20H20M5 14L13 5L20 11L12 20H9Z", trash:"M5 7H19M9 7V4H15V7M7 7L8 20H16L17 7", lock:"M7 11V8a5 5 0 0 1 10 0v3M5 11H19V20H5Z"};
export const icon = (n, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;
export const PLAY = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4L20 12L7 20Z"/></svg>';
export const STOP = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>';
const ARROW = '<svg viewBox="0 0 14 9" aria-hidden="true"><path class="ab" d="M2 7L7 2L12 7"/><path class="af" d="M2 7L7 2L12 7"/></svg>';
export const face = (id, s, cls) => `<svg class="${cls}" viewBox="0 0 120 120" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><use href="#n-${id}-${s}"/></svg>`;
export const ROOF = '<svg class="rf" viewBox="0 0 360 46" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g stroke="#1c1238" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M40 46V24H84V46Z" fill="#b8a9ff"/><path d="M36 24L62 8L88 24Z" fill="#ffd84d"/><path d="M290 46V10M278 14H302M282 22H298" fill="none"/><path d="M226 46V34H262V46Z" fill="#fff"/><path d="M120 46V38H200V46" fill="#ff9b85"/><path d="M130 38Q136 22 142 38M150 38Q158 18 164 38" fill="#4fd0a0"/></g></svg>';

/* ---------- 창문 ---------- */
export function buildGrid(el, onTap){
  const interactive = !!onTap;
  const cells = Array.from({length:BEATS}, () => []), beats = [];
  for (let f = FLOORS - 1; f >= 0; f--){
    const l = document.createElement("span"); l.className = "fl"; l.textContent = S.note["n" + (f+1)]; el.appendChild(l);
    for (let b = 0; b < BEATS; b++){
      const c = document.createElement(interactive ? "button" : "span");
      c.className = "c";
      if (interactive){ c.type = "button"; c.addEventListener("click", () => onTap(b, f)); }
      el.appendChild(c); cells[b][f] = c;
    }
  }
  el.appendChild(document.createElement("span"));
  for (let b = 0; b < BEATS; b++){
    const d = document.createElement("span"); d.className = "bt"; d.textContent = b + 1; el.appendChild(d); beats.push(d);
  }
  return {cells, beats, interactive};
}
export const preview = new Set();       // 눌러서 잠깐 노래하는 칸 "박,층"

function cellLabel(b, f, found){
  const v = {b:b+1, note:S.note["n" + (f+1)]};
  if (!found) return fill(S.cell.empty, v);
  const n = found.note;
  let t = fill(S.cell.note, {...v, name:S.name[n.id]});
  if (n.n > 1) t += " " + S.cell["up" + (n.n - 1)];
  if (n.len === "l") t += " " + S.make.long;
  if (n.len === "t") t += " " + S.make.double;
  return t;
}
export function paint(board, grid, sounding){
  for (let b = 0; b < BEATS; b++){
    let top = -1;
    for (let f = 0; f < FLOORS; f++) if (noteAt(grid, b, f)) top = f;
    for (let f = 0; f < FLOORS; f++){
      const el = board.cells[b][f], found = noteAt(grid, b, f);
      const start = found && found.start === b;
      const key = found ? found.note.id + found.note.n + found.note.len + (start ? "s" : "e") : "";
      if (el.dataset.key !== key){
        el.dataset.key = key;
        let html = '<i class="li"></i>';
        if (start){
          const n = found.note;
          html += `<span class="sp">${face(n.id, 0, "id")}${face(n.id, 1, "sg")}</span>`;
          if (n.n > 1) html += `<span class="up">${ARROW.repeat(n.n - 1)}</span>`;
          if (n.len === "t") html += '<span class="dt"><i></i><i></i></span>';
          if (n.len === "l") html += '<i class="bn"></i>';
        }
        el.innerHTML = html;
      }
      const color = found ? COLORS[found.note.id] : (f < top ? COLORS[noteAt(grid, b, top).note.id] : "transparent");
      el.firstChild.style.background = color;
      el.classList.toggle("has", !!found);
      el.classList.toggle("un", !found && f < top);
      el.classList.toggle("now", sounding === b && f <= top);
      // 노래 그림: 울리는 박에서 시작한 음, 길게는 두 박 동안
      const singing = start && (sounding === b || (found.note.len === "l" && sounding === b + 1) || (board.interactive && preview.has(b + "," + f)));
      el.classList.toggle("sing", !!singing);
      if (board.interactive) el.setAttribute("aria-label", cellLabel(b, f, found));
    }
    board.beats[b].classList.toggle("now", sounding === b);
  }
}
export function squash(el, len){
  if (!el) return;
  el.classList.remove("sq", "sqD"); void el.offsetWidth; el.classList.add(len === "t" ? "sqD" : "sq");
}
export function bounceCell(board, b, f, len){ squash(board.cells[b][f].querySelector(".sp"), len); }

export function toast(msg){
  const t = $("#toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.remove("show"), 2400);
}
let dialogDone = null;
export function ask(text, ok){
  $("#dialogText").textContent = text;
  $("#dialogOk").textContent = ok;
  $("#dialog").hidden = false;
  $("#dialogCancel").focus();
  return new Promise(res => { dialogDone = yes => { dialogDone = null; $("#dialog").hidden = true; res(yes); }; });
}

export const dialogAnswer = yes => { if (dialogDone) dialogDone(yes); };
export const dialogOpen = () => !!dialogDone;
