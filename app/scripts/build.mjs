// web/을 app/www로 복사하고, 휴대폰 기능(native.js)과 설정을 넣는다
import {cpSync, rmSync, writeFileSync, readFileSync} from "node:fs";
import {build} from "esbuild";
const root = new URL("../../", import.meta.url).pathname, www = root + "app/www/";
rmSync(www, {recursive:true, force:true}); cpSync(root + "web", www, {recursive:true});
const ads = JSON.parse(readFileSync(root + "app/ads.config.json", "utf8")), ADS = {}, TEST = "ca-app-pub-3940256099942544";
for (const p of ["android", "ios"]){
  const env = k => process.env[`ADMOB_${p.toUpperCase()}_${k}_ID`], real = ["APP", "HOME", "LIST"].map(env);
  if (real.some(Boolean) && !real.every((v, i) => (i ? /^ca-app-pub-\d{16}\/\d{10}$/ : /^ca-app-pub-\d{16}~\d{10}$/).test(v || ""))) throw new Error(`${p} 광고 ID 세 개(APP, HOME, LIST)가 모두 있고 모양이 맞아야 해요`);
  ADS[p] = real[0] ? {home:real[1], list:real[2], testing:real[0].startsWith(TEST)} : {home:ads[p].home, list:ads[p].list, testing:true};
  console.log(`${p} 광고: ${ADS[p].testing ? "테스트" : "실제"}`);
}
await build({define:{ADS:JSON.stringify(ADS)}, entryPoints:[root + "app/src/native.js"], bundle:true, minify:true, format:"iife", target:"es2020", outfile:www + "native.js", nodePaths:[root + "app/node_modules"]});
let conf = readFileSync(www + "app-config.js", "utf8");
for (const [k, v] of [["googleWeb", process.env.GOOGLE_WEB_CLIENT_ID], ["googleIos", process.env.GOOGLE_IOS_CLIENT_ID]])
  if (v) conf = conf.replace(`${k}:""`, `${k}:${JSON.stringify(v)}`);
writeFileSync(www + "app-config.js", conf);
console.log("app/www 준비됨");
