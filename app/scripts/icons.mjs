// 아이콘과 시작 화면을 art/svg의 이웃 그림으로 만든다: node app/scripts/icons.mjs
import {readFileSync, writeFileSync, mkdirSync} from "node:fs"; import sharp from "sharp";
const root = new URL("../../", import.meta.url).pathname, res = root + "app/android/app/src/main/res/";
const art = id => { const s = readFileSync(`${root}art/svg/${id}_sing.svg`, "utf8"); return "data:image/svg+xml;base64," + Buffer.from(s).toString("base64"); };
const win = (x, y, id, fill) => `<rect x="${x}" y="${y}" width="330" height="330" rx="46" fill="${fill}" stroke="#1c1238" stroke-width="20"/><image href="${art(id)}" x="${x + 22}" y="${y + 28}" width="286" height="286"/>`;
const house = `<rect x="110" y="110" width="804" height="804" rx="90" fill="#ff8068" stroke="#1c1238" stroke-width="24"/>` + win(166, 166, "grandpa", "#4a55a8") + win(528, 166, "cat", "#8a5fc7") + win(166, 528, "baby", "#c95590") + win(528, 528, "singer", "#3c8f96");
const svg = (inner, bg = "") => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${bg}${inner}</svg>`);
const back = `<rect width="1024" height="1024" fill="#35246e"/>`;
mkdirSync(root + "art/store", {recursive:true});
const full = await sharp(svg(house, back)).png().toBuffer(), fg = await sharp(svg(`<g transform="translate(512 512) scale(.66) translate(-512 -512)">${house}</g>`)).png().toBuffer();
writeFileSync(root + "art/store/icon-1024.png", await sharp(full).flatten({background:"#35246e"}).png().toBuffer()); await sharp(full).resize(512).toFile(root + "art/store/play-icon-512.png");
const mask = n => Buffer.from(`<svg width="${n}" height="${n}"><circle cx="${n/2}" cy="${n/2}" r="${n/2}"/></svg>`);
for (const [d, k] of [["mdpi",1],["hdpi",1.5],["xhdpi",2],["xxhdpi",3],["xxxhdpi",4]]){
  const dir = `${res}mipmap-${d}/`, n = 48 * k;
  await sharp(full).resize(n).toFile(dir + "ic_launcher.png"); await sharp(full).resize(n).composite([{input:mask(n), blend:"dest-in"}]).png().toFile(dir + "ic_launcher_round.png");
  await sharp(fg).resize(108 * k).toFile(dir + "ic_launcher_foreground.png");
  for (const [o, w, h] of [["port",320,480],["land",480,320]]) await sharp({create:{width:w*k, height:h*k, channels:3, background:"#35246e"}}).composite([{input:await sharp(svg(house)).resize(160*k).png().toBuffer()}]).png().toFile(`${res}drawable-${o}-${d}/splash.png`);
}
await sharp({create:{width:480, height:320, channels:3, background:"#35246e"}}).png().toFile(res + "drawable/splash.png");
// iOS
const ios = root + "app/ios/App/App/Assets.xcassets/";
await sharp(full).flatten({background:"#35246e"}).removeAlpha().toFile(ios + "AppIcon.appiconset/AppIcon-512@2x.png");
const big = await sharp({create:{width:2732, height:2732, channels:3, background:"#35246e"}}).composite([{input:await sharp(svg(house)).resize(620).png().toBuffer()}]).png().toBuffer();
for (const n of ["", "-1", "-2"]) writeFileSync(ios + `Splash.imageset/splash-2732x2732${n}.png`, big);
