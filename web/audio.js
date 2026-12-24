// 소리 장치: 승인된 시험판의 재생 방식을 그대로 옮김. 녹음은 sounds/에서 가져온다.
export const BPM = 130, BEAT = 60 / BPM;
const FROM_F = [-5,-3,-1,0,2,4,6];            // 같은 옥타브의 파에서 떨어진 반음 수
const COUNT_GAIN = [0, 1, 1, 1];
const VOICE_GAIN = 0.6;
const SR = 44100;
const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;

// 앞쪽 무음을 잘라내고 음량을 맞춘다
function tidy(buf){
  const n = buf.length, mix = new Float32Array(n);
  for (let ch = 0; ch < buf.numberOfChannels; ch++){
    const d = buf.getChannelData(ch);
    for (let i = 0; i < n; i++) mix[i] += d[i] / buf.numberOfChannels;
  }
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(mix[i]));
  if (!peak) return buf;
  let start = 0;
  while (start < n && Math.abs(mix[start]) < peak * 0.01) start++;
  start = Math.max(0, start - Math.floor(buf.sampleRate * 0.002));
  // 음량은 소리 파일에서 이미 귀에 들리는 크기로 맞춰 두었으므로 여기서 바꾸지 않는다
  const len = n - start;
  const g = 1;
  const out = new OAC(1, len, buf.sampleRate).createBuffer(1, len, buf.sampleRate);
  const od = out.getChannelData(0), fade = Math.floor(buf.sampleRate * 0.002);
  for (let i = 0; i < len; i++) od[i] = mix[start+i] * g * Math.min(1, i / fade);
  return out;
}
function decode(bytes){
  const c = new OAC(1, 1, SR);
  return new Promise((res, rej) => {
    const p = c.decodeAudioData(bytes, res, rej); if (p && p.catch) p.catch(() => {});
  });
}

const buffers = {}, pending = {};
let onFail = () => {};
export function watchSoundFail(fn){ onFail = fn; }
function sample(key){
  if (!pending[key]) pending[key] = (async () => {
    try {
      const r = await fetch("sounds/" + key + ".mp3?v=2");
      if (!r.ok && r.status !== 0) throw new Error(r.status);   // iOS 앱은 안에 든 소리 파일을 상태 0으로 돌려준다
      buffers[key] = tidy(await decode(await r.arrayBuffer()));
    } catch(e){
      console.warn("녹음을 읽지 못함", key, e);
      delete pending[key]; onFail();        // 다음에 다시 시도
    }
  })();
  return pending[key];
}
const keysFor = (id, count, len) => {
  const base = id + "_" + (3 + count);
  return len === "t" ? [base + "_half"] : len === "l" ? [base + "_long"] : [base];
};
export function ensureNotes(notes){
  return Promise.all(notes.flatMap(n => keysFor(n.id, n.n, n.len)).map(sample));
}
export async function loadRest(ids){
  const keys = [];
  for (const suffix of ["", "_half", "_long"]) for (const oct of [4,5,6]) for (const id of ids) keys.push(id + "_" + oct + suffix);
  let i = 0;
  const worker = async () => { while (i < keys.length) await sample(keys[i++]); };
  await Promise.all([worker(), worker(), worker(), worker()]);
}

/* ---------- 재생 장치 ---------- */
let ctx = null, bus = null, master = null, muted = false;
const live = new Set();
export const now = () => ctx ? ctx.currentTime : 0;

export function unlock(){
  if (!ctx){
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch(e){}
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC({latencyHint:"balanced"});
    bus = ctx.createGain();
    // 압축기는 음량을 키우며 잡음까지 키우므로 쓰지 않는다. 0.95를 넘는 드문 순간만 눌러 준다
    const shaper = ctx.createWaveShaper(), cv = new Float32Array(4097);
    for (let i = 0; i < cv.length; i++){
      const x = i / 2048 - 1, a = Math.abs(x);
      cv[i] = Math.sign(x) * (a <= 0.95 ? a : 0.95 + 0.045 * Math.tanh((a - 0.95) / 0.045));
    }
    shaper.curve = cv;
    master = ctx.createGain(); master.gain.value = muted ? 0 : 1;
    bus.connect(shaper); shaper.connect(master); master.connect(ctx.destination);
  }
  if (ctx.state !== "running"){
    const p = ctx.resume(); if (p && p.catch) p.catch(() => {});
    const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    s.connect(ctx.destination); s.start(0);
  }
  return true;
}
document.addEventListener("pointerup", () => { if (ctx && ctx.state !== "running") unlock(); });
export function suspend(){
  if (!ctx || !ctx.suspend) return;
  const p = ctx.suspend(); if (p && p.catch) p.catch(() => {});
}
export function setMuted(on){
  muted = on;
  if (master) master.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, 0.01);
}

function hit(buf, rate, when, level, holdFor, release, group){
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = buf; s.playbackRate.value = rate;
  g.gain.setValueAtTime(level, when);
  g.gain.setValueAtTime(level, when + holdFor);
  g.gain.linearRampToValueAtTime(0, when + holdFor + release);
  s.connect(g); g.connect(bus);
  s.start(when); s.stop(when + holdFor + release + 0.01);
  const item = {s, g, group};
  live.add(item);
  s.onended = () => { live.delete(item); g.disconnect(); };
}
export function voice(id, count, floor, len, when, group){
  if (!ctx) return;
  const rate = Math.pow(2, FROM_F[floor] / 12);
  const key = id + "_" + (3 + count), level = VOICE_GAIN * COUNT_GAIN[count];
  // 녹음은 스스로 끝나게 둔다. 「보통」 0.85초, 「더블」 0.4초를 넘는 부분만 줄인다
  if (len === "t"){
    const half = buffers[key + "_half"] || buffers[key]; if (!half) return;
    hit(half, rate, when, level, 0.4, 0.05, group);
    hit(half, rate, when + BEAT/2, level, 0.4, 0.05, group);
  } else if (len === "l"){
    const long = buffers[key + "_long"] || buffers[key]; if (!long) return;
    hit(long, rate, when, level, long.duration / rate, 0, group);
  } else if (buffers[key]) hit(buffers[key], rate, when, level, 0.85, 0.05, group);
}
export function silence(group){
  if (!ctx) return;
  for (const it of live){
    if (group && it.group !== group) continue;
    // 바로 끊으면 「틱」 소리가 나서 짧게 줄인 뒤 멈춘다
    const t = ctx.currentTime, level = it.g.gain.value;
    try {
      it.g.gain.cancelScheduledValues(t);
      it.g.gain.setValueAtTime(level, t);
      it.g.gain.linearRampToValueAtTime(0, t + 0.02);
      it.s.stop(t + 0.025);
    } catch(e){}
    live.delete(it);
  }
}
