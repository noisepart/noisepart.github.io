// Pogl 저장. 다른 저장소는 쓰지 않는다. pogl이 없거나 load가 실패하면 이번에는 저장하지 않는다.
import {parseSave, toSave} from "./model.js";

let allowed = false;      // load가 끝나고 저장해도 될 때만 true
let onStatus = () => {};
export function watchSave(fn){ onStatus = fn; }

function fail(e){
  console.warn("저장할 수 없어요", e);
  allowed = false; onStatus("none");
}

// 읽은 결과: {ok:false} 저장 불가 | {ok:true, data:null | 상태}
export async function loadSave(){
  const pogl = window.pogl;
  if (!pogl || typeof pogl.load !== "function" || typeof pogl.save !== "function") return {ok:false};
  try {
    const raw = await pogl.load();
    // 더 새 판이 남긴 저장은 덮어쓰지 않는다
    if (raw && typeof raw.version === "number" && raw.version > 1) return {ok:false};
    return {ok:true, data:parseSave(raw)};
  } catch(e){ console.warn("저장을 읽지 못했어요", e); return {ok:false}; }
}
export function allowSave(yes, stored){
  allowed = yes;
  if (!yes) onStatus("none"); else if (stored) onStatus("saved");
}
export function persist(state){
  if (!allowed) return;
  try {
    const p = window.pogl.save(toSave(state));
    onStatus("saved");
    if (p && typeof p.then === "function") p.then(null, fail);
  } catch(e){ fail(e); }
}
