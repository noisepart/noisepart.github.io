// 신고 알림 메일과 메일에서 여는 처리 화면. 링크는 서명돼 있고 그 동 하나만 다룰 수 있다
import {FLOORS, BEATS, isId, STORE_BUILDINGS} from "../../web/model.js";
import {strings as S} from "../../web/strings.js";
const HIDE_AT = 3, AN_HOUR = 20, KEEP = 90 * 864e5, BASE = "https://api.ohsangplay.com/choir";
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
const keyFor = async env => crypto.subtle.importKey("raw", new TextEncoder().encode("choir-mod:" + env.STATS_KEY), {name:"HMAC", hash:"SHA-256"}, false, ["sign", "verify"]);
const text = (o, k, exp) => new TextEncoder().encode(JSON.stringify([o, k, exp]));
export async function modLink(env, o, k, exp = Date.now() + KEEP, base = BASE){
  return `${base}/mod?${new URLSearchParams({o, k, exp, sig:b64(await crypto.subtle.sign("HMAC", await keyFor(env), text(o, k, exp)))})}`;
}
async function allowed(env, q){
  const o = q.get("o") || "", k = Number(q.get("k")), exp = Number(q.get("exp"));
  if (!env.STATS_KEY || !isId(o) || !Number.isInteger(k) || k < 0 || k >= STORE_BUILDINGS || !(exp > Date.now())) return null;
  let sig; try { sig = Uint8Array.from(atob((q.get("sig") || "").replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)); } catch { return null; }
  return await crypto.subtle.verify("HMAC", await keyFor(env), sig, text(o, k, exp)) ? {o, k} : null;
}
async function look(env, o, k){
  const e = /^\d{1,15}$/.test(o) ? await env.DB.prepare("SELECT user_id, name, value FROM entries WHERE id = ? AND list = 'songs' AND deleted = 0").bind(Number(o)).first() : null;
  const song = e && JSON.parse(e.value), b = song && song.buildings[k];
  const {n} = await env.DB.prepare("SELECT count(*) AS n FROM entries WHERE list = 'reports' AND deleted = 0 AND json_extract(value, '$.o') = ? AND json_extract(value, '$.k') = ?").bind(o, k).first();
  const {results} = await env.DB.prepare("SELECT value FROM entries WHERE list = 'creator:review' AND deleted = 0").all();
  let last = null;
  for (const r of results) for (const it of JSON.parse(r.value).items) if (it.o === o && it.k === k && (!last || it.t > last.t)) last = it;
  return {title:song ? `${S.wordA["w" + song.title[0]]} ${S.wordB["w" + song.title[1]]}` : e === null && !/^\d+$/.test(o) ? "처음부터 들어 있는 노래" : "지워진 노래",
    maker:e ? e.name : "", uid:e ? e.user_id : "", notes:b ? b.n : null, count:n, d:last && last.d};
}
const state = v => v.d === "ok" ? "정상으로 판단해 보이는 중" : v.d ? "가림" : v.count >= HIDE_AT ? "자동으로 가려짐" : "아직 보이는 중";
/* 같은 동은 처음 신고와 자동으로 가려질 때만 보낸다. 한 시간에 20건이 넘으면 멈춘다 */
export async function reportMail(env, {o, k}){
  if (!env.MAIL || !env.STATS_KEY) return false;
  const v = await look(env, o, k);
  if (v.count !== 1 && v.count !== HIDE_AT) return false;
  const {n} = await env.DB.prepare("SELECT count(*) AS n FROM entries WHERE list = 'reports' AND at > ?").bind(Date.now() - 36e5).first();
  if (n > AN_HOUR) return false;
  const link = await modLink(env, o, k), rows = [["노래", v.title], ["동", `${k + 1}동`], ["만든 사람", v.maker || "알 수 없음"], ["신고", `${v.count}건`], ["지금", state(v)]];
  const many = n === AN_HOUR ? "\n신고가 한 시간에 20건을 넘어 잠시 메일을 멈춥니다." : "";
  await env.MAIL.send({from:{email:"noisepart@ohsangplay.com", name:"소음 합창단"}, to:env.REPORT_MAIL,
    subject:`[소음 합창단] 신고 ${v.count}건: ${v.title} ${k + 1}동${v.count === HIDE_AT ? " (자동으로 가려짐)" : ""}`,
    text:rows.map(r => r.join(": ")).join("\n") + `\n\n확인하고 처리하기:\n${link}\n${many}`,
    html:`<div style="font:16px/1.7 sans-serif">${rows.map(r => `<b>${r[0]}</b> ${esc(r[1])}`).join("<br>")}<p><a href="${esc(link)}" style="display:inline-block;padding:10px 18px;background:#5a35c0;color:#fff;border-radius:8px;text-decoration:none">확인하고 처리하기</a></p><p>${many}</p></div>`});
  return true;
}
// 배포할 때 메일이 나가는지 확인한다. 안 되면 까닭을 돌려준다
export async function testMail(env){
  try { await env.MAIL.send({from:{email:"noisepart@ohsangplay.com", name:"소음 합창단"}, to:env.REPORT_MAIL, subject:"[소음 합창단] 신고 알림 시험", text:"신고 알림 메일이 잘 도착하는지 보는 시험이에요. 실제 신고가 아니니 할 일은 없어요."}); return {ok:true}; }
  catch(e){ return {ok:false, code:String(e && e.code || "ERROR"), message:String(e && e.message || e).slice(0, 200)}; }
}
const html = (title, body, status = 200) => new Response(`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="referrer" content="no-referrer"><title>${title}</title><style>body{font:16px/1.7 system-ui,sans-serif;max-width:560px;margin:0 auto;padding:24px 18px;color:#1c1238;background:#fffaf0}table{border-collapse:collapse;width:100%;table-layout:fixed;font-size:12px}td{border:1px solid #d8cfe8;height:34px;text-align:center;overflow:hidden}td.on{background:#ffdf9e}button{font:inherit;width:100%;padding:12px;margin:6px 0;border:1px solid #5a35c0;border-radius:8px;background:#fff;color:#5a35c0}.done{background:#dff5e3;padding:10px;border-radius:8px}</style><h1 style="font-size:22px">${title}</h1>${body}</html>`,
  {status, headers:{"content-type":"text/html; charset=utf-8", "cache-control":"no-store", "content-security-policy":"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'"}});
export async function modPage(req, env, url, resetTo){
  const at = await allowed(env, url.searchParams);
  if (!at) return html("열 수 없는 링크예요", "<p>링크가 잘렸거나 90일이 지났어요. 최근에 받은 메일에서 다시 열어 주세요.</p>", 403);
  const {o, k} = at; let done = "";
  if (req.method === "POST"){
    const act = String((await req.formData()).get("act"));
    if (act === "hide" || act === "ok"){
      await env.DB.prepare("INSERT INTO entries (list, rev, user_id, name, value, at) VALUES ('creator:review', (SELECT coalesce(max(rev), 0) + 1 FROM entries WHERE list = 'creator:review'), '', '', ?, ?)")
        .bind(JSON.stringify({items:[{o, k, d:act, t:Date.now()}]}), Date.now()).run();
      done = act === "hide" ? "가렸어요. 앱에는 잠시 뒤 반영돼요." : "정상으로 되돌렸어요. 앱에는 잠시 뒤 반영돼요.";
    } else if (act === "name"){
      const {uid} = await look(env, o, k), name = uid && await resetTo(uid);
      done = name ? `닉네임을 「${name}」(으)로 바꾸고 30일 동안 못 바꾸게 했어요.` : "이미 지워진 노래라 닉네임을 바꿀 수 없어요.";
    }
  }
  const v = await look(env, o, k), grid = v.notes ? `<p>창문 모습 (위가 높은 음, 오른쪽으로 갈수록 나중 박자)</p><table>${Array.from({length:FLOORS}, (_, i) => FLOORS - i).map(f => `<tr>${Array.from({length:BEATS}, (_, b) => { const n = v.notes.find(x => x[0] === b + 1 && x[1] === f); return n ? `<td class="on">${esc(S.name[n[2]])}</td>` : "<td></td>"; }).join("")}</tr>`).join("")}</table>` : "";
  const btn = (act, label) => `<button name="act" value="${act}">${label}</button>`;
  return html("신고 처리", `${done ? `<p class="done">${esc(done)}</p>` : ""}<p><b>노래</b> ${esc(v.title)} · ${k + 1}동<br><b>만든 사람</b> ${esc(v.maker || "알 수 없음")}<br><b>신고</b> ${v.count}건<br><b>지금</b> ${state(v)}</p>${grid}
<form method="post">${btn("hide", "이 동 가리기")}${btn("ok", "문제없음 (다시 보이기)")}${v.uid ? btn("name", "닉네임 초기화") : ""}</form><p>소리는 앱의 「옆 동에 이어 붙이기」에서 같은 제목의 노래를 찾아 들어 볼 수 있어요.</p>`);
}
