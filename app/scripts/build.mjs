// web/을 app/www로 복사하고, 휴대폰 기능(native.js)과 설정을 넣는다
import {cpSync, rmSync, writeFileSync, readFileSync} from "node:fs";
import {build} from "esbuild";
const root = new URL("../../", import.meta.url).pathname, www = root + "app/www/";
rmSync(www, {recursive:true, force:true}); cpSync(root + "web", www, {recursive:true});
await build({entryPoints:[root + "app/src/native.js"], bundle:true, minify:true, format:"iife", target:"es2020", outfile:www + "native.js", nodePaths:[root + "app/node_modules"]});
let conf = readFileSync(www + "app-config.js", "utf8");
for (const [k, v] of [["googleWeb", process.env.GOOGLE_WEB_CLIENT_ID], ["googleIos", process.env.GOOGLE_IOS_CLIENT_ID]])
  if (v) conf = conf.replace(`${k}:""`, `${k}:${JSON.stringify(v)}`);
writeFileSync(www + "app-config.js", conf);
console.log("app/www 준비됨");
