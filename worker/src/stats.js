// 익명 사용 기록. 날짜별 횟수만 쌓는다. 모양은 리포트 사이트 공통 형식(오늘도 당구, 천 마리 학)과 같다
import {DurableObject} from "cloudflare:workers";
export const EVENTS = ["open", "screen", "game_start", "resume", "game_end", "listen", "song_open", "session", "neighbor", "length",
  "publish_open", "publish_fail", "song_delete", "report", "block", "login", "rename", "list_tab", "st_save", "sound_fail", "client_error"];
const KNOWN = new Set(EVENTS), PLATS = ["pogl", "ios", "android", "web"], KEEP = 400;
const dim = (v, max = 16) => typeof v === "string" && /^[A-Za-z0-9._-]*$/.test(v) ? v.slice(0, max) : typeof v === "string" ? v.replace(/[^A-Za-z0-9.-]/g, "-").slice(0, max) : "";
export function parseBatch(b){
  if (!b || typeof b !== "object" || !/^[0-9a-f]{24}$/.test(b.did) || !PLATS.includes(b.plat) || !Array.isArray(b.ev)) return null;
  const events = b.ev.slice(0, 60).filter(e => e && KNOWN.has(e.e)).map(e => ({e:e.e, mode:dim(e.mode), k:dim(e.k)}));
  return {did:b.did, plat:b.plat, ver:dim(b.ver) || "?", events};
}
const kst = now => new Date(now + 9 * 36e5).toISOString().slice(0, 10);
export class ChoirStats extends DurableObject {
  constructor(ctx, env){
    super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS counts (day TEXT, ev TEXT, plat TEXT, ver TEXT, mode TEXT, game TEXT, k TEXT, n INTEGER, PRIMARY KEY (day, ev, plat, ver, mode, game, k)) WITHOUT ROWID");
    this.sql.exec("CREATE TABLE IF NOT EXISTS devices (day TEXT, plat TEXT, ver TEXT, did TEXT, PRIMARY KEY (day, plat, did)) WITHOUT ROWID");
    this.sql.exec("CREATE INDEX IF NOT EXISTS devices_did ON devices (did, day)");
  }
  async ingest(b, now){
    const day = kst(now), sum = new Map();
    this.sql.exec("INSERT OR IGNORE INTO devices (day, plat, ver, did) VALUES (?,?,?,?)", day, b.plat, b.ver, b.did);
    for (const e of b.events){ const key = JSON.stringify([e.e, e.mode, e.k]); sum.set(key, (sum.get(key) || 0) + 1); }
    for (const [key, n] of sum){
      const [ev, mode, k] = JSON.parse(key);
      this.sql.exec("INSERT INTO counts (day, ev, plat, ver, mode, game, k, n) VALUES (?,?,?,?,?,'',?,?) ON CONFLICT DO UPDATE SET n = n + excluded.n", day, ev, b.plat, b.ver, mode, k, n);
    }
    if (Math.random() < 0.02) for (const t of ["counts", "devices"]) this.sql.exec(`DELETE FROM ${t} WHERE day < ?`, kst(now - KEEP * 864e5));
  }
  async read(days, now){
    const from = kst(now - (days - 1) * 864e5);
    const all = (q, ...a) => this.sql.exec(q, ...a).toArray(), again = d => `SUM(EXISTS(SELECT 1 FROM devices x WHERE x.did = f.did AND x.day = date(f.d0, '+${d} day'))) AS d${d}`;
    return {counts:all("SELECT day, ev, plat, ver, mode, game, k, n FROM counts WHERE day >= ? ORDER BY day", from),
      devices:all("SELECT day, plat, ver, COUNT(*) AS n FROM devices WHERE day >= ? GROUP BY day, plat, ver ORDER BY day", from),
      retention:all(`WITH f AS (SELECT did, MIN(day) AS d0 FROM devices GROUP BY did) SELECT d0 AS day, COUNT(*) AS n, ${again(1)}, ${again(7)}, ${again(30)} FROM f WHERE d0 >= ? GROUP BY d0 ORDER BY d0`, from), from, to:kst(now)};
  }
}
