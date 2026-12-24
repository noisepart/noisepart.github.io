// noisepart.ohsangplay.com 안내 페이지를 _site에 만든다. 글은 서버와 같은 worker/src/pages.js를 쓴다
import {mkdirSync, writeFileSync, copyFileSync} from "node:fs";
import {page} from "../../worker/src/pages.js";
const root = new URL("../../", import.meta.url).pathname, out = root + "_site/";
mkdirSync(out, {recursive:true});
for (const [p, f] of [["/", "index"], ["/terms", "terms"], ["/privacy", "privacy"], ["/delete", "delete"]])
  writeFileSync(out + f + ".html", page(p).replace(/href="\/choir\/(\w+)"/g, 'href="/$1.html"').replace("<meta name=", '<link rel="icon" href="/icon.png"><meta name='));
copyFileSync(root + "art/store/play-icon-512.png", out + "icon.png");
writeFileSync(out + ".nojekyll", "");
