// 아이콘과 시작 화면을 art/svg의 이웃 그림으로 만든다: node app/scripts/icons.mjs
import {readFileSync, writeFileSync, mkdirSync} from "node:fs"; import sharp from "sharp";
const root = new URL("../../", import.meta.url).pathname, res = root + "app/android/app/src/main/res/";
const art = id => readFileSync(`${root}art/svg/${id}_sing.svg`, "utf8").replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").replace(/<metadata[\s\S]*?<\/metadata>/g, "");
// 모자나 머리 끝이 그림 틀 위로 조금 나가므로, 그림 틀이 아니라 창문 모양으로 자른다
const win = (x, y, id, fill) => `<clipPath id="w-${id}"><rect x="${x}" y="${y}" width="330" height="330" rx="46"/></clipPath><rect x="${x}" y="${y}" width="330" height="330" rx="46" fill="${fill}"/><g clip-path="url(#w-${id})"><g transform="translate(${x + 25} ${y + 38}) scale(2.333)">${art(id)}</g></g><rect x="${x}" y="${y}" width="330" height="330" rx="46" fill="none" stroke="#1c1238" stroke-width="20"/>`;
const house = `<rect x="110" y="110" width="804" height="804" rx="90" fill="#ff8068" stroke="#1c1238" stroke-width="24"/>` + win(166, 166, "grandpa", "#4a55a8") + win(528, 166, "cat", "#8a5fc7") + win(166, 528, "baby", "#c95590") + win(528, 528, "singer", "#3c8f96");
// 앱 아이콘은 건물 벽이 꽉 차고 창문 넷이 크게 보이게 한다 (house는 시작 화면용)
const WALL = "#ff8068", four = `<g transform="translate(512 512) scale(1.2) translate(-512 -512)">` + win(166, 166, "grandpa", "#4a55a8") + win(528, 166, "cat", "#8a5fc7") + win(166, 528, "baby", "#c95590") + win(528, 528, "singer", "#3c8f96") + `</g>`;
const svg = (inner, bg = "") => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${bg}${inner}</svg>`);
const back = `<rect width="1024" height="1024" fill="${WALL}"/>`;
mkdirSync(root + "art/store", {recursive:true});
const full = await sharp(svg(four, back)).png().toBuffer(), fg = await sharp(svg(`<g transform="translate(512 512) scale(.545) translate(-512 -512)">${four}</g>`)).png().toBuffer();
writeFileSync(root + "art/store/icon-1024.png", await sharp(full).flatten({background:WALL}).png().toBuffer()); await sharp(full).resize(512).toFile(root + "art/store/play-icon-512.png");
const round = await sharp(svg(`<g transform="translate(512 512) scale(.8) translate(-512 -512)">${four}</g>`, back)).png().toBuffer();
const mask = n => Buffer.from(`<svg width="${n}" height="${n}"><circle cx="${n/2}" cy="${n/2}" r="${n/2}"/></svg>`);
for (const [d, k] of [["mdpi",1],["hdpi",1.5],["xhdpi",2],["xxhdpi",3],["xxxhdpi",4]]){
  const dir = `${res}mipmap-${d}/`, n = 48 * k;
  await sharp(full).resize(n).toFile(dir + "ic_launcher.png"); await sharp(round).resize(n).composite([{input:mask(n), blend:"dest-in"}]).png().toFile(dir + "ic_launcher_round.png");
  await sharp(fg).resize(108 * k).toFile(dir + "ic_launcher_foreground.png");
  for (const [o, w, h] of [["port",320,480],["land",480,320]]) await sharp({create:{width:w*k, height:h*k, channels:3, background:"#35246e"}}).composite([{input:await sharp(svg(house)).resize(160*k).png().toBuffer()}]).png().toFile(`${res}drawable-${o}-${d}/splash.png`);
}
await sharp({create:{width:480, height:320, channels:3, background:"#35246e"}}).png().toFile(res + "drawable/splash.png");
// iOS
const ios = root + "app/ios/App/App/Assets.xcassets/";
await sharp(full).flatten({background:WALL}).removeAlpha().toFile(ios + "AppIcon.appiconset/AppIcon-512@2x.png");
const big = await sharp({create:{width:2732, height:2732, channels:3, background:"#35246e"}}).composite([{input:await sharp(svg(house)).resize(620).png().toBuffer()}]).png().toBuffer();
for (const n of ["", "-1", "-2"]) writeFileSync(ios + `Splash.imageset/splash-2732x2732${n}.png`, big);
