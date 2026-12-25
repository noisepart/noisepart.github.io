// 앱용 window.pogl. 게임 코드는 Pogl판과 같고, 여기서 기기 저장과 우리 서버로 이어 준다.
const conf = window.CHOIR, native = window.choirNative;
const TERMS = "2026-12-24", FRESH = 20000;
const store = native ? native.store : {get:async k => localStorage.getItem(k), set:async (k, v) => localStorage.setItem(k, v)};
const readJson = async (k, d) => { try { const v = JSON.parse(await store.get(k)); return v ?? d; } catch { return d; } };
let session = null, reports = new Set(), blocks = [], asked = null;

const boot = (async () => { session = await readJson("choir.session", null); blocks = await readJson("choir.blocks", []); })();
async function call(method, path, body){
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), path.startsWith("/sync") ? 6000 : 12000);   // 목록은 오래 기다리지 않는다
  try {
    const headers = {};
    if (session && !path.startsWith("/sync")) headers.authorization = "Bearer " + session.token;
    if (body) headers["content-type"] = "application/json";
    const r = await fetch(conf.api + path, {method, headers, body:body && JSON.stringify(body), signal:ctl.signal});
    const v = await r.json();
    if (r.status === 401 && session && !path.startsWith("/auth")) await setSession(null);
    return v;
  } catch(e){ console.warn("서버", path, e); return {ok:false, code:"ERROR"}; }
  finally { clearTimeout(t); }
}
async function setSession(v){ session = v; asked = null; if (!v) reports = new Set(); await store.set("choir.session", JSON.stringify(v)); }
// 앱을 켠 뒤 한 번 계정을 다시 확인한다. 인터넷이 없으면 저장된 이름을 쓴다
function checkMe(){
  if (!session) return Promise.resolve();
  return asked ||= call("GET", "/me").then(async r => {
    if (r.ok){ reports = new Set(r.reports); session.me = r.me; await store.set("choir.session", JSON.stringify(session)); }
    else if (session) asked = null;
  });
}

/* ---------- 목록: 기기에 사본을 두고 바뀐 것만 받는다 ---------- */
const mirrors = {};
let downUntil = 0;                       // 서버가 응답하지 않으면 잠깐은 다시 묻지 않고 가진 것만 보여 준다
function mirror(name){
  if (mirrors[name]) return mirrors[name];
  const m = mirrors[name] = {rev:0, map:new Map(), time:0, ever:false, busy:null};
  try {
    const c = JSON.parse(localStorage.getItem("choir.list." + name));
    if (c && c.v === 1){ m.rev = c.rev; m.map = new Map(c.entries.map(e => [e.id, e])); m.ever = true; }
  } catch {}
  return m;
}
function refresh(name){
  const m = mirror(name);
  if (Date.now() - m.time < FRESH) return Promise.resolve(true);
  if (Date.now() < downUntil) return Promise.resolve(m.ever);
  return m.busy ||= (async () => {
    let changed = false;
    for (let i = 0; i < 40; i++){
      const r = await call("GET", `/sync?list=${encodeURIComponent(name)}&since=${m.rev}`);
      if (!r.ok){ downUntil = Date.now() + 8000; return m.ever; }
      if (r.reset){ m.rev = 0; m.map.clear(); changed = true; continue; }
      for (const e of r.entries){ if (e.gone) m.map.delete(e.id); else m.map.set(e.id, e); changed = true; }
      m.rev = r.rev;
      if (!r.more) break;
    }
    m.ever = true; m.time = Date.now();
    if (changed) try { localStorage.setItem("choir.list." + name, JSON.stringify({v:1, rev:m.rev, entries:[...m.map.values()]})); } catch {}
    return true;
  })().finally(() => { m.busy = null; });
}
const uid = () => session && session.me.userId;
const view = (name, e) => ({id:e.id, userId:e.userId || "r" + e.id, name:e.name, value:e.value, at:e.at,
  mine:name === "reports" ? reports.has(e.id) : !!uid() && e.userId === uid()});
const isBlocked = id => blocks.some(b => b.id === id);

const shared = {
  async list(name, {limit = 20, before} = {}){
    await boot;
    if (name === "reports") await checkMe();
    if (!await refresh(name)) return {ok:false, code:"ERROR"};
    let all = [...mirror(name).map.values()].sort((a, b) => b.id - a.id);
    if (name === "songs") all = all.filter(e => !isBlocked(e.userId));
    if (before !== undefined) all = all.filter(e => e.id < before);
    return {ok:true, entries:all.slice(0, limit).map(e => view(name, e))};
  },
  async get(name, id){
    await boot;
    const good = await refresh(name), e = mirror(name).map.get(id);
    return e ? {ok:true, entry:view(name, e)} : {ok:false, code:good ? "NOT_FOUND" : "ERROR"};
  },
  async post(name, value){
    await boot;
    if (name === "links") return {ok:true};       // 내 동 소식은 노래 목록에서 바로 알 수 있다
    const r = await call("POST", "/entries/" + name, {value});
    if (r.ok && r.entry){
      mirror(name).map.set(r.entry.id, r.entry);
      if (name === "reports") reports.add(r.entry.id);
      return {ok:true, entry:view(name, r.entry)};
    }
    return r;
  },
  async remove(name, id){
    const r = await call("DELETE", `/entries/${name}/${id}`);
    if (r.ok) mirror(name).map.delete(id);
    return r;
  }
};

export const active = !window.pogl;
if (active) window.pogl = {
  load:async () => { const v = await store.get("choir.save"); return v ? JSON.parse(v) : null; },
  save:data => store.set("choir.save", JSON.stringify(data)),
  async me(){
    await boot;
    if (!session) return {guest:true, creator:null};
    checkMe();
    return {...session.me, guest:false};
  },
  ...(native ? {performance:{onLifecycle:fn => native.onActive(active => fn({active}))}} : {}),   // 앱이 뒤로 가면 바로 소리를 멈춘다
  dataStore:{shared},
  profiles:{get:async e => ({name:e.name || ""})}
};

/* ---------- 설정·로그인 화면이 쓰는 것 ---------- */
export const account = {
  api:conf.api,
  get me(){ return session && session.me; },
  ready:boot,
  providers(){
    if (window.CHOIR.dev) return ["dev"];
    if (!native) return [];
    return [...(native.platform === "ios" ? ["apple"] : []), ...(conf.googleWeb && (native.platform !== "ios" || conf.googleIos) ? ["google"] : [])];
  },
  async login(provider){
    const cred = provider === "dev" ? {token:window.CHOIR.dev} : await native.login(provider, conf);
    const r = await call("POST", "/auth/" + provider, {...cred, terms:TERMS});
    if (r.ok) await setSession({token:r.token, me:r.me});
    return r;
  },
  async rename(name){
    const r = await call("POST", "/me/name", {name});
    if (r.ok && session){
      session.me = r.me; await store.set("choir.session", JSON.stringify(session));
      for (const e of mirror("songs").map.values()) if (e.userId === uid()) e.name = r.me.name;
    }
    return r;
  },
  async resetName(id){
    const r = await call("POST", `/names/${id}/reset`);
    if (r.ok) for (const e of mirror("songs").map.values()) if (e.userId === id) e.name = r.name;
    return r;
  },
  async logout(){ await call("POST", "/auth/logout"); await setSession(null); },
  async erase(){
    const r = await call("DELETE", "/me");
    if (r.ok){ const id = uid(); for (const [k, e] of mirror("songs").map) if (e.userId === id) mirror("songs").map.delete(k); await setSession(null); }
    return r;
  },
  blocks:() => blocks.slice(), isBlocked,
  async block(id, name){ if (!isBlocked(id)) blocks.push({id, name}); await store.set("choir.blocks", JSON.stringify(blocks)); },
  async unblock(id){ blocks = blocks.filter(b => b.id !== id); await store.set("choir.blocks", JSON.stringify(blocks)); }
};
