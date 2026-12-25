// 찍은 화면에 문구를 얹어 스토어 이미지를 만든다. node art/store/src/compose.mjs <playwright 경로> <찍은 화면 폴더>
import {createRequire} from "node:module"; import {readFileSync, mkdirSync} from "node:fs"; import {town} from "../../../web/art.js";
const [pw, raw] = process.argv.slice(2), {chromium} = createRequire(import.meta.url)(pw), root = new URL("../../../", import.meta.url).pathname, out = root + "art/store/";
const b64 = f => readFileSync(f).toString("base64"), N = "#1c1238", CREAM = "#fff3dc";
const face = (id, s = "sing") => `<svg class="f" viewBox="0 0 120 120">${readFileSync(`${root}art/svg/${id}_${s}.svg`, "utf8").replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").replace(/<metadata[\s\S]*?<\/metadata>/g, "")}</svg>`;
const font = `@font-face{font-family:J;src:url(data:font/woff2;base64,${b64(root + "web/fonts/jua-korean-400-normal.woff2")})}@font-face{font-family:J;src:url(data:font/woff2;base64,${b64(root + "web/fonts/jua-latin-400-normal.woff2")});unicode-range:U+0000-00FF}*{box-sizing:border-box;margin:0}body{font-family:J;overflow:hidden}.f{overflow:visible;display:block}`;
const SHOTS = [
  {n:"01-sing", img:"play0", bg:"#ffd447", ink:N, t:["시끄러운 이웃들이", "합창을 시작해요"], who:["grandpa","cat","baby"]},
  {n:"02-neighbors", img:"make", bg:"#ff8068", ink:N, t:["할아버지부터 청소기까지", "이웃 11명이 노래해요"], all:1},
  {n:"03-listen", img:"list", bg:"#4fc9a4", ink:N, t:["옆 동 노래를 듣고", "마음에 들면 이어 붙여요"], who:["dog","trumpet"]},
  {n:"04-chain", img:"chain", bg:"#c9a2ff", ink:N, t:["앞 동 노래에 맞춰", "내 가락을 이어요"], who:["piano","singer"]},
  {n:"05-together", img:"song-all", bg:"#7be3ee", ink:N, t:["네 동이 모이면", "노래 한 곡이 완성돼요"], who:["writer","washer","grandpa"]},
  {n:"06-news", img:"news", bg:"#ff9cc0", ink:N, t:["내 노래에 누가", "이어 붙였을까요?"], who:[], zoom:1.12, foot:["grandpa","cat","baby"]}];
const html = (s, w, h) => {
  const tall = h / w > 2, none = s.who && !s.who.length, fs = w * (tall ? .088 : .08), top = tall ? h * .05 : h * .042, cap = fs * 1.24 * 2, fh = none ? w * .06 : w * (tall ? .2 : .165), y = top + cap + fh * .98, left = h - y - w * .045;
  if (s.all) return everyone(s, w, h, fs, top, cap);
  let sh = left, sw = sh / 1.95; if (s.zoom){ sw = Math.min(w * .92, sw * s.zoom); sh = sw * 1.95; }
  const view = s.zoom ? left + w * .045 + 30 : sh, big = w * .5;
  return `<style>${font}body{width:${w}px;height:${h}px;background:${s.bg};position:relative}
  h1{position:absolute;top:${top}px;width:100%;text-align:center;font-weight:400;font-size:${fs}px;line-height:1.24;color:${s.ink};letter-spacing:-.01em;word-break:keep-all}
  .who{position:absolute;left:0;right:0;top:${y - fh * .86}px;display:flex;justify-content:center;gap:${w * .035}px}.who .f{width:${fh}px;height:${fh}px}
  .scr{position:absolute;left:${(w - sw) / 2}px;top:${y}px;width:${sw}px;height:${view}px;border:${w * .011}px solid ${N};border-radius:${w * .055}px;overflow:hidden;background:#33246f}
  .scr img{display:block;width:100%}.foot{position:absolute;left:-10%;right:-10%;bottom:${-big * .06}px;display:flex;justify-content:center}.foot .f{width:${big}px;height:${big}px;margin:0 ${-big * .06}px}.foot .f:nth-child(2){transform:translateY(-6%)}</style><h1>${s.t.join("<br>")}</h1><div class="who">${s.who.map(x => face(x)).join("")}</div><div class="scr"><img src="data:image/png;base64,${b64(`${raw}/${s.img}.png`)}"></div>${s.foot ? `<div class="foot">${s.foot.map(x => face(x)).join("")}</div>` : ""}`;
};
// 이웃 11명을 창문에 크게, 아래에는 실제 앱의 이웃 고르기
const TONE = {grandpa:"#4a55a8", baby:"#c95590", cat:"#8a5fc7", washer:"#2f7f9c", hammer:"#b0573a", writer:"#6a4fb0", singer:"#3c8f96", piano:"#8d6f5a", trumpet:"#8d7a2c", dog:"#8a6a50", vacuum:"#2f6f5e"};
function everyone(s, w, h, fs, top, cap){
  const sw = w * .9, img = sw * 1.95, part = img * .211, y0 = top + cap + w * .05, room = h - y0 - part - w * .1, g = w * .022, high = (room - g * 3) / 4, wide = Math.min((w * .9 - g * 2) / 3, high * 1.35), f = Math.min(wide, high) * .93;
  return `<style>${font}body{width:${w}px;height:${h}px;background:${s.bg};position:relative}h1{position:absolute;top:${top}px;width:100%;text-align:center;font-weight:400;font-size:${fs}px;line-height:1.24;color:${s.ink};letter-spacing:-.01em}
  .g{position:absolute;top:${y0}px;left:0;right:0;display:flex;flex-wrap:wrap;justify-content:center;gap:${g}px;padding:0 ${(w - wide * 3 - g * 2) / 2 - .5}px}.w{width:${wide}px;height:${high}px;border:${w * .011}px solid ${N};border-radius:${w * .045}px;position:relative;overflow:hidden}.w{display:flex;justify-content:center;align-items:flex-end}.w .f{width:${f}px;height:${f}px;flex:none;margin-bottom:-2px}
  .scr{position:absolute;left:${(w - sw) / 2}px;bottom:${w * .05}px;width:${sw}px;height:${part}px;border:${w * .011}px solid ${N};border-radius:${w * .045}px;overflow:hidden;background:#fff3dc}.scr img{position:absolute;bottom:0;left:0;width:100%;display:block}</style><h1>${s.t.join("<br>")}</h1><div class="g">${Object.entries(TONE).map(([id, c]) => `<div class="w" style="background:${c}">${face(id)}</div>`).join("")}</div><div class="scr"><img src="data:image/png;base64,${b64(`${raw}/${s.img}.png`)}"></div>`;
}
const br = await chromium.launch();
async function render(code, w, h, dpr, file){ const c = await br.newContext({viewport:{width:w, height:h}, deviceScaleFactor:dpr}), p = await c.newPage(); await p.setContent(code); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150); await p.screenshot({path:file, type:"png", omitBackground:false}); await c.close(); }
for (const [dir, w, h] of [["play-phone-1080x1920", 360, 640], ["appstore-iphone-1206x2622", 402, 874], ["appstore-iphone-1320x2868", 440, 956]]){ mkdirSync(out + dir, {recursive:true}); for (const s of SHOTS) await render(html(s, w, h), w, h, 3, `${out}${dir}/${s.n}.png`); }
// Play 그래픽 이미지: 밤 동네와 노래하는 아파트
const C = [["dog","#8a6a50"],["grandpa","#4a55a8"],["cat","#8a5fc7"],["baby","#c95590"],["singer","#3c8f96"],["washer","#2f7f9c"],["trumpet","#8d7a2c"]];
await render(`<style>${font}body{width:1024px;height:500px;background:#35246e;position:relative}.sky{position:absolute;inset:0;opacity:.55}h1{position:absolute;top:62px;width:100%;text-align:center;font-weight:400;font-size:112px;line-height:1;color:${CREAM};letter-spacing:.01em;-webkit-text-stroke:14px ${N};paint-order:stroke fill}
p{position:absolute;top:192px;width:100%;text-align:center;font-size:31px;color:#ffd93d}.b{position:absolute;left:62px;right:62px;top:262px;height:400px;background:#ff8068;border:8px solid ${N};border-radius:34px 34px 0 0;display:flex;flex-wrap:wrap;align-content:flex-start;justify-content:center;gap:12px;padding:20px 10px}.w{width:112px;height:136px;border:7px solid ${N};border-radius:18px;overflow:hidden;position:relative;flex:none}.w .f{position:absolute;left:3px;bottom:-2px;width:92px;height:92px}</style>
<svg class="sky" viewBox="0 0 1280 625" preserveAspectRatio="xMidYMax slice">${town(1280, 625)}</svg><h1>소음 합창단</h1><p>시끄러운 이웃들이 부르는 한 곡</p><div class="b">${[...C.map(([id, c]) => [id, c, "sing"]), ["vacuum","#2f6f5e","idle"], ["piano","#8d6f5a","idle"], ["hammer","#b0573a","idle"], ["writer","#6a4fb0","idle"], ["cat","#4a55a8","idle"], ["dog","#3c8f96","idle"], ["baby","#8a5fc7","idle"]].map(([id, c, m]) => `<div class="w" style="background:${c}">${face(id, m)}</div>`).join("")}</div>`, 1024, 500, 1, out + "play-feature-1024x500.png");
await br.close();
