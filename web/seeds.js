// 처음부터 들어 있는 노래 20곡. 모두 새로 지은 가락.
// 한 동 = 화음 2개(앞 4박, 뒤 4박) + 목소리 줄. 줄마다 [이웃, 8박].
// 8박 표기: 숫자 1~7 = 도~시, + = 한 옥타브 위, l = 길게(다음 칸은 .), t = 더블, . = 쉼
const SONGS = [
 {t:[0,0],b:[
  ["CG",["piano","3 5 3 1 2 5 7 5"],["grandpa","1l . 5l . 7l . 2l ."]],
  ["FC",["piano","6 4 6 +1 5 3 1l ."],["grandpa","1l . 4l . 1l . 3l ."]]]},
 {t:[1,1],b:[
  ["CF",["cat","5 . 3 5 6 . 4 6"],["washer","1l . 1l . 4l . 1l ."]],
  ["GC",["cat","7 . 5 2 3 5 1l ."],["washer","5l . 7l . 1l . 3l ."]]]},
 {t:[2,2],b:[
  ["CC",["singer","1l . 3 5 3l . 1 3"],["piano","5 . 1 . 5 . 5 ."]],
  ["FG",["singer","4l . 6 4 5l . 7 2"],["piano","1 . 4 . 2 . 5 ."]],
  ["CC",["singer","3 1 3 5 3 2 1l ."],["piano","1 . 5 . 5 . 3 ."]]]},
 {t:[3,3],b:[
  ["CG",["dog","1t . 3t . 5t . 2 ."],["hammer",". 5 . 5 . 2 . 5"],["grandpa","3l . 1l . 7l . 7l ."]],
  ["FC",["dog","4t . 6t . 5 3 1l ."],["hammer",". 1 . 1 . 1 . 3"]]]},
 {t:[4,4],b:[
  ["CC",["trumpet","5 5t 3 . 3 2t 1 ."],["vacuum","1l . 1l . 5l . 3l ."]]]},
 {t:[5,5],b:[
  ["CF",["baby","3 2 1 . 6 5 4 ."],["grandpa","1l . 5l . 4l . 1l ."]],
  ["GC",["baby","5 6 7 . 5 3 1l ."],["grandpa","2l . 2l . 1l . 3l ."]]]},
 {t:[6,6],b:[
  ["CF",["writer","1 3 5t . 4 6 4t ."],["washer","5l . 1l . 1l . 6l ."]],
  ["CG",["writer","3 5 +1 5 7 5 2l ."],["washer","1l . 3l . 2l . 5l ."]],
  ["FC",["writer","6 . 4 6 5 3 1l ."],["washer","4l . 1l . 1l . 3l ."]]]},
 {t:[7,7],b:[
  ["CG",["piano","5 3 . 1 7 2 . 5"],["baby","1 . 5 . 2 . 7 ."],["hammer",". . 1 . . . 5 ."]],
  ["CC",["piano","3 4 5 . 3 2 1l ."],["baby","1 . 1 . 5 . 5 ."]]]},
 {t:[8,8],b:[
  ["FC",["singer","4 6 +1l . 5 3 5l ."],["grandpa","1l . 4l . 1l . 1l ."]],
  ["GC",["singer","5 7 +2l . 3 2 1l ."],["grandpa","2l . 5l . 1l . 3l ."]]]},
 {t:[9,9],b:[
  ["CC",["vacuum","1 . . 5 3 . 1 ."],["cat",". 3 5 . . 5 3 ."],["washer","5l . . . 1l . . ."]]]},
 {t:[10,0],b:[
  ["CF",["trumpet","1 3 1 5 6l . 4 ."],["piano","5l . 3l . 1l . 1l ."]],
  ["GC",["trumpet","5 7 5 2 1l . 3 ."],["piano","2l . 7l . 3l . 5l ."]],
  ["GC",["trumpet","2 . 5 7 3 2 1l ."],["piano","5l . 2l . 5l . 3l ."]]]},
 {t:[11,1],b:[
  ["CG",["cat","3t 3 5 . 2t 2 5 ."],["dog","1 . 1 . 7 . 7 ."]],
  ["CG",["cat","3 5 3 1 2 4 5 ."],["dog","1 . 5 . 5 . 7 ."]],
  ["FC",["cat","6t 6 4 . 3 5 1l ."],["dog","4 . 1 . 1 . 3 ."]]]},
 {t:[0,2],b:[
  ["CF",["baby","5l . 1 3 4l . 6 1"],["writer",". 3 . 5 . 1 . 4"]],
  ["GC",["baby","2l . 7 5 3 . 1l ."],["writer",". 5 . 2 . 5 . 3"]]]},
 {t:[1,3],b:[
  ["CC",["washer","1 5 3 5 1 5 3 1"],["singer","3l . . . 3l . 5 ."]]]},
 {t:[2,4],b:[
  ["CG",["hammer","5 . 5t . 7 . 5t ."],["trumpet","3 . 1 3 2 . . 2"],["vacuum","1l . . . 5l . . ."]],
  ["CC",["hammer","5 . 3t . 1t . 1 ."],["trumpet",". 3 . 5 . 3 . 3"]]]},
 {t:[3,5],b:[
  ["CF",["grandpa","1 . 2 3 4 . 5 6"],["piano","5l . 1l . 1l . 1l ."]],
  ["GC",["grandpa","7 . 6 5 3 . 1l ."],["piano","2l . 2l . 5l . 3l ."]]]},
 {t:[4,6],b:[
  ["CF",["writer","3 . 5 +1 6 . 4l ."],["baby","1l . 3l . 4l . 1l ."]],
  ["CG",["writer","5 . 3 1 2 . 5l ."],["baby","1l . 5l . 5l . 7l ."]],
  ["FC",["writer","4 6 4 2 3 5 1l ."],["baby","1l . 1l . 1l . 3l ."]]]},
 {t:[5,7],b:[
  ["CG",["dog","5 3 1t . 5 7 2t ."],["vacuum","1l . 5l . 2l . 5l ."]],
  ["FG",["dog","6 4 1t . 7 5 2t ."],["vacuum","1l . 4l . 2l . 7l ."]],
  ["CC",["dog","3 . 5 . 3t 2 1l ."],["vacuum","1l . 1l . 5l . 3l ."]]]},
 {t:[6,8],b:[
  ["CF",["singer","1 . 5l . 6 . 4l ."],["washer","3 3 . 3 1 1 . 1"]],
  ["GC",["singer","5 . 2l . 3 . 1l ."],["washer","7 7 . 7 5 5 . 5"]]]},
 {t:[7,9],b:[
  ["CG",["piano","1 3 5 3 2 5 7 ."],["cat",". . 1l . . . 5l ."]],
  ["FC",["piano","4 6 +1 6 5 . 3 ."],["cat","1l . 4l . 3l . 5l ."]],
  ["GC",["piano","7 5 2 5 3 . 1l ."],["cat","2l . 7l . 5l . 3l ."],["grandpa","5 . . . 1l . . ."]]]},
];

export function decodeLine(id, text){
  const out = [];
  text.split(" ").forEach((tok, i) => {
    const m = /^(\+*)([1-7])([lt]?)$/.exec(tok);
    if (m) out.push([i+1, Number(m[2]), id, 1 + m[1].length, m[3] || "n"]);
  });
  return out;
}
export const SEED_SOURCE = SONGS;
export const SEEDS = SONGS.map((s, i) => ({
  id:"seed" + String(i+1).padStart(2, "0"), userId:null, seed:true, mine:false, from:null, title:s.t,
  buildings:s.b.map(([, ...lines]) => ({n:lines.flatMap(([id, text]) => decodeLine(id, text))}))
}));
