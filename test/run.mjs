// 모든 검사: node test/run.mjs <playwright 경로>
import {spawn, execSync, spawnSync} from "node:child_process";
import {rmSync, mkdirSync} from "node:fs";
const pw = process.argv[2] || "playwright"; mkdirSync("test/shots", {recursive:true}); mkdirSync("/tmp/mt", {recursive:true}); rmSync("worker/.wrangler", {recursive:true, force:true});
execSync("npx wrangler d1 migrations apply choir --local -c worker/wrangler.toml", {stdio:"ignore", env:{...process.env, CI:"1"}});
const kids = [spawn("npx", ["wrangler","dev","-c","worker/wrangler.toml","--port","8787","--local","--host","127.0.0.1:8787"], {detached:true, stdio:"ignore"}), spawn("python3", ["-m","http.server","8124","--bind","127.0.0.1","--directory","web"], {detached:true, stdio:"ignore"})];
let code = 0;
try {
  for (let i = 0; ; i++){ try { await fetch("http://127.0.0.1:8787/choir/sync?list=songs"); await fetch("http://127.0.0.1:8124/"); break; } catch(e){ if (i > 40) throw e; await new Promise(r => setTimeout(r, 500)); } }
  for (const [n, a] of [["서버", ["test/server.mjs"]], ["앱과 서버", ["test/app.mjs", pw]], ["원래 게임 27개", ["test/multiuser-sim.cjs", pw]]]){ console.log("== " + n); const s = spawnSync("node", a, {stdio:"inherit"}).status; code = code || s; }
} finally { for (const k of kids) try { process.kill(-k.pid); } catch {} }
process.exit(code);
