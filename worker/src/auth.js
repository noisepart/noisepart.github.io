// 애플·구글이 서명한 로그인 토큰 확인
const PROVIDERS = {
  apple:{jwks:"https://appleid.apple.com/auth/keys", iss:["https://appleid.apple.com"], aud:"APPLE_CLIENT_IDS"},
  google:{jwks:"https://www.googleapis.com/oauth2/v3/certs", iss:["https://accounts.google.com","accounts.google.com"], aud:"GOOGLE_CLIENT_IDS"}
};
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const json = s => JSON.parse(new TextDecoder().decode(b64(s)));
const url64 = v => btoa(String.fromCharCode(...new Uint8Array(v))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const keys = {};
async function keyFor(p, kid){
  for (const fresh of [false, true]){
    if (fresh || !keys[p] || Date.now() - keys[p].t > 36e5){
      const r = await fetch(PROVIDERS[p].jwks);
      if (!r.ok) throw new Error("jwks " + r.status);
      keys[p] = {t:Date.now(), list:(await r.json()).keys};
    }
    const k = keys[p].list.find(x => x.kid === kid);
    if (k) return k;
  }
  return null;
}
// 맞는 토큰이면 {sub}, 아니면 null
export async function verifyIdToken(p, token, env, getKey = keyFor){
  const conf = PROVIDERS[p], allowed = String(env[conf.aud] || "").split(",").map(s => s.trim()).filter(Boolean);
  if (!allowed.length || typeof token !== "string" || token.length > 8000) return null;
  let head, body, parts;
  try { parts = token.split("."); if (parts.length !== 3) return null; head = json(parts[0]); body = json(parts[1]); } catch { return null; }
  if (head.alg !== "RS256" || !head.kid) return null;
  if (!conf.iss.includes(body.iss) || !allowed.includes(body.aud) || !(body.exp > Date.now() / 1000) || !body.sub) return null;
  const jwk = await getKey(p, head.kid);
  if (!jwk) return null;
  const alg = {name:"RSASSA-PKCS1-v1_5", hash:"SHA-256"};
  const key = await crypto.subtle.importKey("jwk", {kty:jwk.kty, n:jwk.n, e:jwk.e}, alg, false, ["verify"]);
  let sig; try { sig = b64(parts[2]); } catch { return null; }
  const good = await crypto.subtle.verify(alg, key, sig, new TextEncoder().encode(parts[0] + "." + parts[1]));
  return good ? {sub:String(body.sub), aud:body.aud} : null;
}
/* 애플은 계정을 지울 때 토큰도 취소하라고 한다. 키가 없으면 건너뛴다 */
export async function appleSecret(env, client){
  if (!env.APPLE_TEAM_ID || !env.APPLE_KEY_ID || !env.APPLE_KEY_P8) return null;
  const pem = b64(env.APPLE_KEY_P8.replace(/-----[^-]+-----/g, "").replace(/\s/g, ""));
  const alg = {name:"ECDSA", namedCurve:"P-256", hash:"SHA-256"};
  const key = await crypto.subtle.importKey("pkcs8", pem, alg, false, ["sign"]);
  const now = Math.floor(Date.now() / 1000), enc = o => url64(new TextEncoder().encode(JSON.stringify(o)));
  const text = enc({alg:"ES256", kid:env.APPLE_KEY_ID}) + "." + enc({iss:env.APPLE_TEAM_ID, iat:now, exp:now + 600, aud:"https://appleid.apple.com", sub:client});
  return text + "." + url64(await crypto.subtle.sign(alg, key, new TextEncoder().encode(text)));
}
export async function appleRefresh(env, client, code){
  const secret = code && await appleSecret(env, client);
  if (!secret) return null;
  const r = await fetch("https://appleid.apple.com/auth/token", {method:"POST",
    body:new URLSearchParams({client_id:client, client_secret:secret, code, grant_type:"authorization_code"})});
  return r.ok ? JSON.stringify([client, (await r.json()).refresh_token]) : null;
}
export async function appleRevoke(env, saved){
  if (!saved) return;
  const [client, token] = JSON.parse(saved), secret = await appleSecret(env, client);
  if (secret) await fetch("https://appleid.apple.com/auth/revoke", {method:"POST",
    body:new URLSearchParams({client_id:client, client_secret:secret, token, token_type_hint:"refresh_token"})});
}
