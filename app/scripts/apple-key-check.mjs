// 애플 로그인 키가 맞는지 확인한다. 일부러 가짜 코드를 보내 보고, 애플이 키는 받아 주는지(invalid_grant)만 본다. 키 값은 출력하지 않는다
import {appleSecret} from "../../worker/src/auth.js";
const env = {APPLE_TEAM_ID:process.env.APPLE_TEAM_ID, APPLE_KEY_ID:process.env.APPLE_SIGNIN_KEY_ID, APPLE_KEY_P8:process.env.APPLE_SIGNIN_P8};
const client = "com.ohsang.play.noisepart", stop = t => { console.log("::error title=애플 로그인 키::" + t); process.exit(1); };
if (!env.APPLE_KEY_ID || !env.APPLE_KEY_P8) stop("Secrets에 " + [!env.APPLE_KEY_ID && "APPLE_SIGNIN_KEY_ID", !env.APPLE_KEY_P8 && "APPLE_SIGNIN_P8"].filter(Boolean).join(", ") + "가 없어요");
if (!/^[A-Z0-9]{10}$/.test(env.APPLE_KEY_ID)) stop(`APPLE_SIGNIN_KEY_ID는 영문 대문자·숫자 10자리여야 해요. 현재 ${env.APPLE_KEY_ID.length}자 (앞뒤 빈칸이나 줄바꿈 확인)`);
if (!/BEGIN PRIVATE KEY/.test(env.APPLE_KEY_P8) || !/END PRIVATE KEY/.test(env.APPLE_KEY_P8)) stop("APPLE_SIGNIN_P8에 BEGIN, END 줄까지 모두 들어 있어야 해요");
let secret; try { secret = await appleSecret(env, client); } catch { stop("APPLE_SIGNIN_P8 내용을 키로 읽을 수 없어요. 파일 전체를 다시 복사해 주세요"); }
const r = await fetch("https://appleid.apple.com/auth/token", {method:"POST", body:new URLSearchParams({client_id:client, client_secret:secret, code:"check", grant_type:"authorization_code"})});
const {error} = await r.json().catch(() => ({}));
if (error === "invalid_grant") console.log("::notice title=애플 로그인 키::애플이 키를 받아 줬어요");
else stop(`애플이 키를 받아 주지 않아요 (${r.status} ${error || "응답 없음"}). Key ID와 .p8이 같은 키인지, Sign in with Apple에 ${client}가 연결됐는지 확인해 주세요`);
