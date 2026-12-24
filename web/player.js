// 반복 재생: 시험판의 미리 예약하는 방식. 무엇을 울릴지는 segments(mode)가 그때그때 알려 준다.
// 조각 = {grid, bld, from}: grid의 from박부터 끝까지. 「song」은 한 번만, 나머지는 되풀이.
import {BEAT, voice, silence, now, ensureNotes} from "./audio.js";
import {BEATS, FLOORS} from "./model.js";

const LOOKAHEAD = 0.12;
let mode = null, timer = 0, raf = 0, seg = 0, beat = 0, nextTime = 0, endTime = 0, queue = [], run = 0;
let segments = () => [], onBeat = () => {}, onEnd = () => {};

export function setupPlayer(opts){ ({segments, onBeat, onEnd} = opts); }
export const playMode = () => mode;

function schedule(){
  if (!mode || endTime) return;
  // 타이머가 밀렸으면 몰아서 울리지 않고 지금부터 이어 간다
  if (nextTime < now() - 0.05) nextTime = now() + 0.02;
  while (nextTime < now() + LOOKAHEAD){
    const list = segments(mode);
    if (!list.length){ stop(); return; }
    const s = list[seg % list.length], from = s.from || 0;
    if (beat < from) beat = from;
    for (let f = 0; f < FLOORS; f++){
      const n = s.grid[beat][f];
      if (n) voice(n.id, n.n, f, n.len, nextTime, "loop");
    }
    queue.push({beat, bld:s.bld, seg:seg % list.length, time:nextTime});
    nextTime += BEAT;
    if (++beat === BEATS){
      beat = 0; seg++;
      if (mode === "song" && seg >= list.length){ endTime = nextTime; return; }
      seg %= list.length;
    }
  }
}
function frame(){
  if (!mode) return;
  while (queue.length && queue[0].time <= now()){
    const q = queue.shift();
    onBeat(q.beat, q.bld, q.seg);
  }
  // 한 번 재생이 끝남: 남은 여운은 자르지 않는다
  if (endTime && now() >= endTime){ mode = null; run++; clearInterval(timer); onEnd(); return; }
  raf = requestAnimationFrame(frame);
}
export function play(which){
  stop();
  mode = which;
  const mine = ++run;
  const notes = segments(which).flatMap(s => s.grid.flat().filter(Boolean));
  ensureNotes(notes).then(() => {
    if (mine !== run || !mode) return;
    seg = 0; beat = 0; endTime = 0; nextTime = now() + 0.05; queue = [];
    schedule(); timer = setInterval(schedule, 25); frame();
  });
}
export function stop(){
  mode = null; run++;
  clearInterval(timer); cancelAnimationFrame(raf); queue = []; endTime = 0;
  silence("loop");
}
