// 「소음 합창단」 앱 서버. 주소는 모두 /choir 아래.
import {parseSong, isId, MAX_SONGS, FULL_SONG, STORE_BUILDINGS, MAX_BUILDINGS} from "../../web/model.js";
import {strings as S} from "../../web/strings.js";
import {verifyIdToken, appleRefresh, appleRevoke} from "./auth.js";
import {page} from "./pages.js";
import {ChoirStats, parseBatch} from "./stats.js";
import {checkName} from "./names.js";
import {reportMail, modPage, testMail} from "./mod.js";
export {ChoirStats};

const LISTS = ["songs", "reports", "creator:review"], SYNC_PAGE = 500;
const TERMS = "2026-12-24", DAY = 864e5, SESSION = 180 * DAY;
const CORS = {"access-control-allow-origin":"*", "access-control-allow-headers":"authorization,content-type", "access-control-allow-methods":"GET,POST,DELETE,OPTIONS", "access-control-max-age":"86400"};
const reply = (v, status = 200, extra) => new Response(JSON.stringify(v), {status, headers:{"content-type":"application/json; charset=utf-8", "cache-control":"no-store", ...CORS, ...extra}});
const no = (code, status = 400) => reply({ok:false, code}, status);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
const sha = async t => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)));
const random = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const pick = a => a[crypto.getRandomValues(new Uint32Array(1))[0] % a.length];
// 처음 이름은 정해진 낱말로 만든다. 직접 바꾼 이름은 names.js가 검사한다
const MOODS = ["졸린","신나는","수상한","따뜻한","느긋한","명랑한","씩씩한","조용한","배고픈","부지런한","엉뚱한","다정한"];
const makeName = () => `${pick(MOODS)} ${pick(Object.values(S.name))} ${pick(Array.from({length:900}, (_, i) => i + 100))}`;

const owner = (env, id) => String(env.OWNER_IDS || "").split(",").map(s => s.trim()).includes(id);
async function userOf(req, env){
  const m = /^Bearer ([0-9a-f]{64})$/.exec(req.headers.get("authorization") || "");
  if (!m) return null;
  const u = await env.DB.prepare("SELECT u.id, u.name, u.apple_refresh, u.banned FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.hash = ? AND s.expires > ?").bind(await sha(m[1]), Date.now()).first();
  return u && {...u, creator:owner(env, u.id) ? "owner" : null};
}
const publicMe = u => ({userId:u.id, name:u.name, creator:u.creator});

async function readBody(req){
  const text = await req.text();
  if (text.length > 24000) return {big:true};
  try { const v = JSON.parse(text); return v && typeof v === "object" ? v : {}; } catch { return {}; }
}

async function login(req, env, provider){
  const body = await readBody(req);
  let who;
  if (provider === "dev"){
    if (env.DEV_LOGIN !== "1" || !["127.0.0.1", "localhost"].includes(new URL(req.url).hostname)) return no("NOT_FOUND", 404);
    who = {sub:String(body.token)};
  } else who = await verifyIdToken(provider, body.token, env);
  if (!who) return no("LOGIN_REQUIRED", 401);
  let u = await env.DB.prepare("SELECT id, name FROM users WHERE provider = ? AND sub = ?").bind(provider, who.sub).first();
  if (!u){
    if (body.terms !== TERMS) return no("TERMS_REQUIRED", 403);
    await env.DB.prepare("INSERT INTO users (id, provider, sub, name, terms, created) VALUES (?,?,?,?,?,?) ON CONFLICT DO NOTHING")
      .bind("u" + random(10), provider, who.sub, makeName(), TERMS, Date.now()).run();
    u = await env.DB.prepare("SELECT id, name FROM users WHERE provider = ? AND sub = ?").bind(provider, who.sub).first();
  }
  if (provider === "apple"){
    try { const r = await appleRefresh(env, who.aud, body.code); if (r) await env.DB.prepare("UPDATE users SET apple_refresh = ? WHERE id = ?").bind(r, u.id).run(); }
    catch(e){ console.warn("apple token", e); }
  }
  const token = random(32), now = Date.now();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE user_id = ? AND expires < ?").bind(u.id, now),
    env.DB.prepare("INSERT INTO sessions (hash, user_id, expires) VALUES (?,?,?)").bind(await sha(token), u.id, now + SESSION)]);
  return reply({ok:true, token, me:publicMe({...u, creator:owner(env, u.id) ? "owner" : null})});
}

/* 바뀐 것만 보내기. 누가 물어도 답이 같아서 잠깐 저장해 두고 함께 쓴다 */
async function sync(req, env, ctx, url){
  const list = url.searchParams.get("list"), since = Number(url.searchParams.get("since") || 0);
  if (!LISTS.includes(list) || !Number.isSafeInteger(since) || since < 0) return no("BAD_REQUEST");
  const key = new Request(`${url.origin}/choir/sync?list=${encodeURIComponent(list)}&since=${since}`);
  const hit = await caches.default.match(key);
  if (hit) return hit;
  const {results} = await env.DB.prepare("SELECT id, rev, user_id, name, value, at, deleted FROM entries WHERE list = ? AND rev > ? ORDER BY rev LIMIT ?").bind(list, since, SYNC_PAGE).all();
  const more = results.length === SYNC_PAGE;
  // 끝까지 받은 앱의 번호가 서버보다 크면 서버가 새로 만들어진 것이므로 처음부터 받게 한다
  let reset = false;
  if (!results.length && since) reset = ((await env.DB.prepare("SELECT max(rev) AS m FROM entries WHERE list = ?").bind(list).first()).m || 0) < since;
  // 신고한 사람은 아무에게도 알리지 않는다
  const entries = results.map(r => r.deleted ? {id:r.id, gone:1}
    : {id:r.id, at:r.at, value:JSON.parse(r.value), ...(list === "reports" ? {} : {userId:r.user_id, name:r.name})});
  const res = reply({ok:true, entries, rev:results.length ? results[results.length - 1].rev : since, more, reset}, 200, {"cache-control":`public, max-age=${more ? 300 : 15}`});
  ctx.waitUntil(caches.default.put(key, res.clone()));
  return res;
}

const validKey = v => v && isId(v.o) && Number.isInteger(v.k) && v.k >= 0 && v.k < STORE_BUILDINGS;
// 앱이 보낸 값은 믿지 않고 여기서 다시 만든다. 안 되면 null
function clean(list, v){
  if (list === "songs"){
    const s = parseSong(v);
    if (!s || s.buildings.length > FULL_SONG) return null;
    if (s.from ? s.buildings.length < 2 : s.buildings.length > MAX_BUILDINGS) return null;
    return {v:1, title:s.title, buildings:s.buildings, ...(s.from ? {from:s.from} : {})};
  }
  if (list === "reports") return validKey(v) ? {o:String(v.o), k:v.k} : null;
  if (!v || !Array.isArray(v.items) || v.items.length > 200) return null;
  const items = v.items.filter(it => validKey(it) && ["hide","ok","infringe"].includes(it.d)).map(it => ({o:String(it.o), k:it.k, d:it.d, t:Number(it.t) || 0}));
  return items.length === v.items.length && items.length ? {items} : null;
}
async function post(req, env, ctx, list){
  const u = await userOf(req, env);
  if (!u) return no("LOGIN_REQUIRED", 401);
  if (u.banned) return no("NOT_ALLOWED", 403);
  if (list === "creator:review" && !u.creator) return no("NOT_ALLOWED", 403);
  const body = await readBody(req);
  if (body.big) return no("TOO_LARGE", 413);
  const value = clean(list, body.value);
  if (!value) return no("BAD_REQUEST");
  const now = Date.now();
  const c = await env.DB.prepare("SELECT count(*) AS n, max(at) AS t FROM entries WHERE user_id = ? AND list = ? AND deleted = 0").bind(u.id, list).first();
  if (c.t && now - c.t < 2000) return no("RATE", 429);
  if (c.n >= (list === "songs" ? MAX_SONGS : list === "reports" ? 300 : 50)) return no("QUOTA", 403);
  const dedupe = list === "reports" ? `${u.id}|${value.o}#${value.k}` : null;
  const e = await env.DB.prepare(`INSERT INTO entries (list, rev, user_id, name, value, dedupe, at)
    VALUES (?1, (SELECT coalesce(max(rev), 0) + 1 FROM entries WHERE list = ?1), ?2, ?3, ?4, ?5, ?6) ON CONFLICT DO NOTHING RETURNING id`)
    .bind(list, u.id, u.name, JSON.stringify(value), dedupe, now).first();
  if (!e) return dedupe ? reply({ok:true}) : no("RATE", 429);
  if (list === "reports") ctx.waitUntil(reportMail(env, value).catch(e => console.error("신고 메일", e && e.code, e)));
  return reply({ok:true, entry:{id:e.id, userId:u.id, name:u.name, value, at:now}});
}
const WIPE = "UPDATE entries SET deleted = 1, value = NULL, name = '', user_id = '', dedupe = NULL, rev = (SELECT max(rev) + 1 FROM entries WHERE list = ?1) WHERE id = ?2 AND list = ?1 AND deleted = 0";
async function remove(req, env, list, id){
  const u = await userOf(req, env);
  if (!u) return no("LOGIN_REQUIRED", 401);
  const e = await env.DB.prepare("SELECT user_id FROM entries WHERE id = ? AND list = ? AND deleted = 0").bind(id, list).first();
  if (!e) return no("NOT_FOUND", 404);
  if (e.user_id !== u.id && !u.creator) return no("NOT_ALLOWED", 403);
  await env.DB.prepare(WIPE).bind(list, id).run();
  return reply({ok:true});
}
async function deleteMe(req, env){
  const u = await userOf(req, env);
  if (!u) return no("LOGIN_REQUIRED", 401);
  const {results} = await env.DB.prepare("SELECT id, list FROM entries WHERE user_id = ? AND deleted = 0").bind(u.id).all();
  // 신고는 남의 안전을 위한 것이라 누가 했는지만 지우고 남긴다
  const work = results.filter(r => r.list !== "reports").map(r => env.DB.prepare(WIPE).bind(r.list, r.id));
  work.push(env.DB.prepare("UPDATE entries SET user_id = '', name = '', dedupe = NULL WHERE user_id = ?").bind(u.id),
    env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(u.id), env.DB.prepare("DELETE FROM users WHERE id = ?").bind(u.id));
  await env.DB.batch(work);
  try { await appleRevoke(env, u.apple_refresh); } catch(e){ console.warn("apple revoke", e); }
  return reply({ok:true});
}

/* 닉네임. 이미 공개한 노래의 이름도 함께 바꾸고, 바뀐 것으로 알린다 */
const NAMES_A_DAY = 5, today = () => Math.floor((Date.now() + 9 * 36e5) / DAY);
async function applyName(env, id, name, day, count){
  const {results} = await env.DB.prepare("SELECT id FROM entries WHERE user_id = ? AND list = 'songs' AND deleted = 0").bind(id).all();
  await env.DB.batch([env.DB.prepare("UPDATE users SET name = ?, name_day = ?, name_count = ? WHERE id = ?").bind(name, day, count, id),
    ...results.map(r => env.DB.prepare("UPDATE entries SET name = ?1, rev = (SELECT max(rev) + 1 FROM entries WHERE list = 'songs') WHERE id = ?2 AND deleted = 0").bind(name, r.id))]);
}
async function rename(req, env){
  const u = await userOf(req, env);
  if (!u) return no("LOGIN_REQUIRED", 401);
  if (u.banned) return no("NOT_ALLOWED", 403);
  const v = checkName((await readBody(req)).name);
  if (v.code) return no(v.code);
  if (v.name === u.name) return reply({ok:true, me:publicMe(u)});
  const now = today(), h = await env.DB.prepare("SELECT name_day, name_count FROM users WHERE id = ?").bind(u.id).first();
  const count = h.name_day === now ? h.name_count : 0;
  if (h.name_day > now || count >= NAMES_A_DAY) return no("NAME_LATER", 429);
  if (await env.DB.prepare("SELECT 1 FROM users WHERE name = ? COLLATE NOCASE AND id <> ?").bind(v.name, u.id).first()) return no("NAME_TAKEN", 409);
  await applyName(env, u.id, v.name, now, count + 1);
  return reply({ok:true, me:publicMe({...u, name:v.name})});
}
// 관리자만: 나쁜 닉네임을 낱말 이름으로 되돌리고 30일 동안 못 바꾸게 한다
async function resetName(req, env, id){
  const u = await userOf(req, env);
  if (!u) return no("LOGIN_REQUIRED", 401);
  if (!u.creator) return no("NOT_ALLOWED", 403);
  const name = await resetTo(env, id);
  return name ? reply({ok:true, name}) : no("NOT_FOUND", 404);
}
async function resetTo(env, id){
  if (!await env.DB.prepare("SELECT 1 FROM users WHERE id = ?").bind(id).first()) return null;
  const name = makeName();
  await applyName(env, id, name, today() + 30, 0);
  return name;
}

const stats = env => env.STATS.get(env.STATS.idFromName("all"));
async function ingest(req, env){
  const text = await req.text();
  if (text.length > 16000) return no("TOO_LARGE", 413);
  let b = null; try { b = parseBatch(JSON.parse(text)); } catch {}
  if (!b) return no("BAD_REQUEST");
  if (b.events.length) await stats(env).ingest(b, Date.now());
  return new Response(null, {status:204, headers:CORS});
}
async function readStats(req, env, url){          // 리포트 사이트만 (KEY_NOISEPART = STATS_KEY)
  if (!env.STATS_KEY) return no("NOT_READY", 503);
  if (req.headers.get("authorization") !== "Bearer " + env.STATS_KEY) return no("NOT_ALLOWED", 401);
  return reply(await stats(env).read(Math.min(90, Math.max(1, Number(url.searchParams.get("days")) || 14)), Date.now()));
}

export default {
  async fetch(req, env, ctx){
    const url = new URL(req.url), path = url.pathname.replace(/^\/choir(?=\/|$)/, "").replace(/\/$/, "") || "/";
    if (req.method === "OPTIONS") return new Response(null, {status:204, headers:CORS});
    try {
      if (path === "/mod" && ["GET", "POST"].includes(req.method)) return await modPage(req, env, url, id => resetTo(env, id));
      if (req.method === "GET"){
        const html = page(path);
        if (html) return new Response(html, {headers:{"content-type":"text/html; charset=utf-8", "cache-control":"public, max-age=3600"}});
        if (path === "/api/health") return reply({ok:true});
        if (path === "/api/stats") return await readStats(req, env, url);
        if (path === "/sync") return await sync(req, env, ctx, url);
        if (path === "/me"){
          const u = await userOf(req, env);
          if (!u) return no("LOGIN_REQUIRED", 401);
          const {results} = await env.DB.prepare("SELECT id FROM entries WHERE user_id = ? AND list = 'reports' AND deleted = 0").bind(u.id).all();
          return reply({ok:true, me:publicMe(u), reports:results.map(r => r.id)});
        }
      }
      if (req.method === "POST" && path === "/api/events") return await ingest(req, env);
      if (req.method === "POST" && path === "/api/mail-test"){
        if (!env.STATS_KEY || req.headers.get("authorization") !== "Bearer " + env.STATS_KEY) return no("NOT_ALLOWED", 401);
        return reply(await testMail(env));
      }
      let m;
      if (req.method === "POST" && (m = /^\/auth\/(apple|google|dev)$/.exec(path))) return await login(req, env, m[1]);
      if (req.method === "POST" && path === "/auth/logout"){
        const t = (req.headers.get("authorization") || "").slice(7);
        await env.DB.prepare("DELETE FROM sessions WHERE hash = ?").bind(await sha(t)).run();
        return reply({ok:true});
      }
      if (req.method === "POST" && path === "/me/name") return await rename(req, env);
      if (req.method === "POST" && (m = /^\/names\/(u[0-9a-f]{20})\/reset$/.exec(path))) return await resetName(req, env, m[1]);
      if (req.method === "DELETE" && path === "/me") return await deleteMe(req, env);
      if (req.method === "POST" && (m = /^\/entries\/([a-z:]+)$/.exec(path)) && LISTS.includes(m[1])) return await post(req, env, ctx, m[1]);
      if (req.method === "DELETE" && (m = /^\/entries\/([a-z:]+)\/(\d{1,15})$/.exec(path)) && LISTS.includes(m[1])) return await remove(req, env, m[1], Number(m[2]));
      return no("NOT_FOUND", 404);
    } catch(e){ console.error(e); return no("ERROR", 500); }
  }
};
