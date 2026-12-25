// 직접 정하는 닉네임 검사. 완성된 한글, 영문, 숫자, 띄어쓰기만 2~12자
const BAD = ["씨발","시발","씨팔","시팔","씹","좆","존나","졸라","병신","븅신","지랄","개새","새끼","쌔끼","썅","엿먹","꺼져","닥쳐","느금","니애미","니에미","애미","엠창","보지","자지","섹스","쎅스","야동","야설","포르노","자위","강간","성폭행","몰카","창녀","창놈","한남충","김치녀","된장녀","맘충","급식충","틀딱","쪽바리","짱깨","깜둥이","일베","메갈","자살","마약","대마초","도박","카지노",
  "fuck","shit","bitch","cunt","dick","cock","pussy","penis","vagina","porn","sex","nigg","faggot","nazi","hitler","whore","slut","asshole","bastard"];
const RESERVED = ["관리인","관리자","운영자","운영진","개발자","고객센터","오상플레이","소음합창단","ohsang","admin","official","system"];
export function checkName(v){
  const name = typeof v === "string" ? v.normalize("NFC").replace(/\s+/g, " ").trim() : "";
  if (!/^[가-힣A-Za-z0-9 ]{2,12}$/.test(name) || !/[가-힣A-Za-z]/.test(name)) return {code:"NAME_SHAPE"};
  const flat = name.toLowerCase().replace(/ /g, ""), letters = flat.replace(/[0-9]/g, ""), leet = flat.replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s");
  if ([...BAD, ...RESERVED].some(w => flat.includes(w) || letters.includes(w) || leet.includes(w))) return {code:"NAME_BAD"};
  return {name};
}
