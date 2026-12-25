// store/listing.mjs의 글과 답변을 App Store Connect에 넣는다. 심사 제출은 하지 않는다. 연락처 같은 개인정보는 화면에 찍지 않는다
import crypto from "node:crypto"; import {site, description, ios} from "../../store/listing.mjs";
const {ASC_KEY_ID:kid, ASC_ISSUER_ID:iss, KEY_RAW, APP_ID = "6851929134", REF_APP = "6835943217"} = process.env;
const key = KEY_RAW.includes("BEGIN PRIVATE KEY") ? KEY_RAW.replace(/\r/g, "") : Buffer.from(KEY_RAW.replace(/\s/g, ""), "base64").toString();
const b64 = v => Buffer.from(typeof v === "string" ? v : JSON.stringify(v)).toString("base64url"), now = Math.floor(Date.now() / 1000);
const un = `${b64({alg:"ES256", kid, typ:"JWT"})}.${b64({iss, iat:now, exp:now + 900, aud:"appstoreconnect-v1"})}`, tok = un + "." + crypto.sign("sha256", Buffer.from(un), {key, dsaEncoding:"ieee-p1363"}).toString("base64url");
let bad = 0;
async function api(method, path, body, quiet){
  const r = await fetch("https://api.appstoreconnect.apple.com" + (path.startsWith("/v") ? path : "/v1" + path), {method, headers:{authorization:"Bearer " + tok, "content-type":"application/json"}, body:body && JSON.stringify(body)});
  const t = await r.text(), v = t ? JSON.parse(t) : {};
  if (!r.ok && !quiet){ bad++; console.log("RESULT 실패", method, path, r.status, (v.errors || []).map(e => `${e.code}: ${e.detail} ${e.source?.pointer || ""}`).join(" | ")); }
  return r.ok ? v : {error:r.status, errors:v.errors};
}
const patch = (type, id, attributes, relationships) => api("PATCH", `/${type}/${id}`, {data:{type, id, ...(attributes ? {attributes} : {}), ...(relationships ? {relationships} : {})}});
const done = (n, r) => { if (!r.error) console.log("RESULT 통과", n); };
const editable = l => l.data.find(x => !["READY_FOR_SALE","READY_FOR_DISTRIBUTION","REPLACED_WITH_NEW_VERSION","REPLACED_WITH_NEW_INFO"].includes(x.attributes.state || x.attributes.appVersionState || x.attributes.appStoreState)) || l.data[0];

// 앱 정보
const info = editable(await api("GET", `/apps/${APP_ID}/appInfos`));
const loc = (await api("GET", `/appInfos/${info.id}/appInfoLocalizations`)).data.find(x => x.attributes.locale === "ko");
done("부제, 개인정보처리방침", await patch("appInfoLocalizations", loc.id, {subtitle:ios.subtitle, privacyPolicyUrl:site + "/privacy.html"}));
const cat = id => ({data:{type:"appCategories", id}});
done("카테고리", await patch("appInfos", info.id, null, {primaryCategory:cat("GAMES"), primarySubcategoryOne:cat("GAMES_MUSIC"), primarySubcategoryTwo:cat("GAMES_CASUAL"), secondaryCategory:cat("MUSIC")}));
done("콘텐츠 권한", await patch("apps", APP_ID, {contentRightsDeclaration:"USES_THIRD_PARTY_CONTENT"}));   // CC0 녹음을 쓴다

// 연령 등급: 이용자가 만든 노래와 닉네임이 보이는 것만 "예"
const age = (await api("GET", `/appInfos/${info.id}/ageRatingDeclaration`)).data;
console.log("INFO 등급 항목", JSON.stringify(age.attributes));
const YESNO = ["advertising","gambling","healthOrWellnessTopics","lootBox","messagingAndChat","parentalControls","ageAssurance","unrestrictedWebAccess","userGeneratedContent"], LEVEL = ["alcoholTobaccoOrDrugUseOrReferences","contests","gamblingSimulated","gunsOrOtherWeapons","medicalOrTreatmentInformation","profanityOrCrudeHumor","sexualContentGraphicAndNudity","sexualContentOrNudity","horrorOrFearThemes","matureOrSuggestiveThemes","violenceCartoonOrFantasy","violenceRealisticProlongedGraphicOrSadistic","violenceRealistic"];
const known = k => k in age.attributes;
const ans = {...Object.fromEntries(YESNO.filter(known).map(k => [k, k === "userGeneratedContent"])), ...Object.fromEntries(LEVEL.filter(known).map(k => [k, "NONE"]))};
done("연령 등급", await patch("ageRatingDeclarations", age.id, ans));
console.log("INFO 답하지 않은 등급 항목", Object.keys(age.attributes).filter(k => !(k in ans)).join(", "));

// 버전 1.0
const ver = editable(await api("GET", `/apps/${APP_ID}/appStoreVersions?limit=5`));
const refVer = (await api("GET", `/apps/${REF_APP}/appStoreVersions?limit=1`)).data[0];
done("버전, 저작권, 수동 출시", await patch("appStoreVersions", ver.id, {versionString:"1.0.0", copyright:refVer.attributes.copyright, releaseType:"MANUAL"}));
console.log("INFO 저작권", refVer.attributes.copyright);
const vl = (await api("GET", `/appStoreVersions/${ver.id}/appStoreVersionLocalizations`)).data.find(x => x.attributes.locale === "ko");
done("설명, 키워드, 주소", await patch("appStoreVersionLocalizations", vl.id, {description, keywords:ios.keywords, promotionalText:ios.promo, supportUrl:site, marketingUrl:site}));
const ref = (await api("GET", `/appStoreVersions/${refVer.id}/appStoreReviewDetail`)).data?.attributes || {}, me = (await api("GET", `/appStoreVersions/${ver.id}/appStoreReviewDetail`, null, true)).data;
const rv = {contactFirstName:ref.contactFirstName, contactLastName:ref.contactLastName, contactPhone:ref.contactPhone, contactEmail:ref.contactEmail, demoAccountRequired:false, notes:ios.notes};
console.log("INFO 연락처 칸", Object.entries(rv).slice(0, 4).map(([k, v]) => k + "=" + (v ? "있음" : "없음")).join(" "));
done("심사 정보", me ? await patch("appStoreReviewDetails", me.id, rv) : await api("POST", "/appStoreReviewDetails", {data:{type:"appStoreReviewDetails", attributes:rv, relationships:{appStoreVersion:{data:{type:"appStoreVersions", id:ver.id}}}}}));

// 가장 새 빌드
const builds = (await api("GET", `/builds?filter[app]=${APP_ID}&sort=-uploadedDate&limit=5`)).data; for (const b of builds) console.log("INFO 빌드", b.attributes.version, b.attributes.processingState);
const b = builds.find(x => x.attributes.processingState === "VALID"), want = process.env.BUILD;
if (b && (!want || b.attributes.version === want)) done("빌드 " + b.attributes.version, await api("PATCH", `/appStoreVersions/${ver.id}/relationships/build`, {data:{type:"builds", id:b.id}})); else { bad++; console.log("RESULT 실패 아직 처리된 새 빌드가 없음"); }

// 가격과 국가: 전에 낸 앱과 비교만 한다
const terr = async id => { const a = await api("GET", `/apps/${id}/appAvailabilityV2`, null, true); if (a.error) return "없음"; const t = await api("GET", `/v2/appAvailabilities/${a.data.id}/territoryAvailabilities?limit=200&include=territory`, null, true); return t.error ? "?" : t.data.filter(x => x.attributes.available).map(x => x.relationships.territory.data.id).join(",").slice(0, 200) + " 새 지역 " + a.data.attributes.availableInNewTerritories; };
console.log("INFO 국가: 전 앱", await terr(REF_APP), "/ 이 앱", await terr(APP_ID));
const price = await api("GET", `/apps/${APP_ID}/appPriceSchedule?include=baseTerritory,manualPrices`, null, true); console.log("INFO 가격", price.error ? "없음" : JSON.stringify(price.included || []).slice(0, 300));
process.exit(bad ? 1 : 0);
