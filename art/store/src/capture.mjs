// 스토어용 앱 화면 찍기: 시험 서버에 보기용 노래를 올리고 실제 앱 화면을 찍는다. node art/store/src/capture.mjs <playwright 경로> <저장 폴더>
import {createRequire} from "node:module"; import {spawn, execSync} from "node:child_process"; import {rmSync, mkdirSync} from "node:fs";
import {SEEDS} from "../../../web/seeds.js";
const [pw, out] = process.argv.slice(2), {chromium} = createRequire(import.meta.url)(pw), API = "http://127.0.0.1:8787/choir", wait = ms => new Promise(r => setTimeout(r, ms));
mkdirSync(out, {recursive:true}); rmSync("worker/.wrangler", {recursive:true, force:true});
execSync("npx wrangler d1 migrations apply choir --local -c worker/wrangler.toml", {stdio:"ignore", env:{...process.env, CI:"1"}});
const kids = [spawn("npx", ["wrangler","dev","-c","worker/wrangler.toml","--port","8787","--local","--host","127.0.0.1:8787"], {detached:true, stdio:"ignore"}), spawn("python3", ["-m","http.server","8124","--bind","127.0.0.1","--directory","web"], {detached:true, stdio:"ignore"})];
try {
  for (let i = 0; i < 60; i++){ try { await fetch(API + "/api/health"); await fetch("http://127.0.0.1:8124/"); break; } catch { await wait(500); } }
  const call = async (path, token, body) => { const r = await (await fetch(API + path, {method:"POST", headers:token ? {authorization:"Bearer " + token} : {}, body:JSON.stringify(body)})).json(); if (!r.ok) throw new Error(path + JSON.stringify(r)); return r; };
  const join = async (t, name) => { const r = await call("/auth/dev", null, {token:t, terms:"2026-12-24"}); await call("/me/name", r.token, {name}); return r.token; };
  const n = (s, b) => ({n:SEEDS[s].buildings[b].n});
  const post = async (token, title, buildings, from) => { await wait(2100); return (await call("/entries/songs", token, {value:{v:1, title, buildings, ...(from ? {from} : {})}})).entry; };
  const [me, a, b, c, d] = [await join("me", "옥상 고양이"), await join("a", "새벽 세탁기"), await join("b", "복도 피아노"), await join("c", "낮잠 할아버지"), await join("d", "주말 트럼펫")];
  const own = (e, k) => ({o:e.id, k});
  // 네 이웃이 이어 만든 노래
  const s1 = await post(a, [0,3], [n(6,0)]), s2 = await post(b, [0,3], [{...n(6,0), ...own(s1,0)}, n(0,0)], s1.id), s3 = await post(me, [12,3], [{...n(6,0), ...own(s1,0)}, {...n(0,0), ...own(s2,1)}, n(3,0)], s2.id);
  await post(c, [12,3], [{...n(6,0), ...own(s1,0)}, {...n(0,0), ...own(s2,1)}, {...n(3,0), ...own(s3,2)}, n(15,1)], s3.id);
  const m1 = await post(me, [1,5], [n(9,0)]);
  await post(d, [9,8], [{...n(9,0), ...own(m1,0)}, n(4,0)], m1.id); await post(b, [15,14], [{...n(9,0), ...own(m1,0)}, n(7,0)], m1.id);
  await post(a, [6,10], [n(5,0), n(5,1)]); await post(c, [4,7], [n(2,0)]); await post(d, [14,1], [n(8,0), n(8,1)]);
  const br = await chromium.launch();
  const open = async (who, save) => { const x = await br.newContext({viewport:{width:400, height:780}, deviceScaleFactor:3}), p = await x.newPage(); await p.addInitScript(([dev, save]) => { window.CHOIR = {api:"http://127.0.0.1:8787/choir", dev}; if (save && !localStorage.getItem("choir.save")) localStorage.setItem("choir.save", save); }, [who, save]);
    await p.goto("http://127.0.0.1:8124/"); await p.waitForFunction(() => !document.querySelector("#startBtn").disabled); return p; };
  const shot = async (p, name) => { await p.evaluate(() => { document.querySelector("#toast").style.visibility = "hidden"; document.querySelector("#songContact").style.visibility = "hidden"; }); await p.screenshot({path:`${out}/${name}.png`}); };
  const enter = async p => { await p.getByRole("button", {name:"설정"}).click(); await p.getByRole("button", {name:"로그인", exact:true}).click(); await p.check("#termsCheck"); await p.click(".applayer .dev"); await p.waitForTimeout(1500); await p.waitForFunction(() => !document.querySelector("#startBtn").disabled); };
  const put = async (p, who, spots, len) => { await p.locator("#make button", {hasText:new RegExp("^" + who + "$")}).first().click(); if (len) await p.getByRole("button", {name:len, exact:true}).click(); for (const [x, f] of spots){ await p.locator("#grid button.c").nth((6 - f) * 8 + x).click(); await p.waitForTimeout(70); } if (len) await p.getByRole("button", {name:"보통", exact:true}).click(); };
  // 1. 만들기 (연주 중)
  const p = await open("x1"); await shot(p, "home"); await p.click("#soloBtn");
  await put(p, "할아버지", [[0,0],[4,1]], "길게"); await put(p, "고양이", [[0,4],[2,5],[6,3],[4,4]]); await put(p, "아기", [[0,6],[3,4],[7,6]]); await put(p, "강아지", [[2,2],[5,4],[7,2]]); await put(p, "성악", [[4,6],[1,5]]); await put(p, "트럼펫", [[6,1],[1,2]]); await put(p, "세탁기", [[3,1],[6,5]]); await put(p, "작가", [[3,6],[5,2]]); await put(p, "망치", [[2,0]]); await put(p, "청소기", [[7,4]]);
  await p.waitForTimeout(1200); await shot(p, "make"); await p.click("#oneBtn");
  for (let i = 0; i < 4; i++){ await p.waitForFunction(k => { const b = document.querySelectorAll("#grid .bt"); return b[k] && (b[k].classList.contains("now") || b[k].classList.contains("on")) || document.querySelectorAll("#grid .c.now").length; }, 4, {timeout:4000}).catch(() => {}); await shot(p, "play" + i); await p.waitForTimeout(430); }
  // 2. 목록, 듣기, 이어 붙이기
  const q = await open("me"); await enter(q); await q.click("#joinBtn"); await q.waitForFunction(() => document.querySelectorAll("#listBody .card").length > 6); await q.waitForTimeout(600); await shot(q, "list");
  await q.locator("#listBody .card", {hasText:"4동"}).first().getByRole("button", {name:"듣기"}).click(); await q.waitForSelector("#rows li:nth-child(4)"); await q.waitForTimeout(2600); await shot(q, "song-one");
  await q.waitForFunction(() => document.querySelector("#track").dataset.overview === "true", null, {timeout:30000}); await q.waitForTimeout(700); await shot(q, "song-all"); await q.evaluate(() => window.choirApp.back()); await q.waitForTimeout(500);
  await q.locator("#listBody .card", {hasText:"새벽 세탁기"}).first().getByRole("button", {name:"이어 붙이기"}).click(); await q.waitForSelector("#prevStrip:not([hidden])");
  await put(q, "피아노", [[0,2],[1,4],[3,5],[5,3]]); await put(q, "할아버지", [[0,0],[4,0]], "길게"); await put(q, "청소기", [[2,1]]); await put(q, "고양이", [[6,4],[7,2]]); await q.waitForTimeout(1200); await shot(q, "chain");
  await q.evaluate(() => window.choirApp.back()); await q.waitForTimeout(400); while (!await q.locator("#home").isVisible()){ await q.evaluate(() => window.choirApp.back()); await q.waitForTimeout(400); }
  await q.click("#newsBtn"); await q.waitForSelector("#listBody .card"); await q.waitForTimeout(700); await shot(q, "news");
  await br.close();
} finally { for (const k of kids) try { process.kill(-k.pid); } catch {} rmSync("worker/.wrangler", {recursive:true, force:true}); }
process.exit();
