const {chromium}=require(process.argv[2]);const fs=require('fs');
const lists={},saves={},notif=[];let seq=100;const lastPost={};
const U={A:{name:'@maker',creator:'owner'},B:{name:'@bee'},C:{name:'@cee'},D:{name:'@dee'},E:{name:'Guest',guest:true}};
const view=(e,u)=>({id:e.id,userId:'row_'+e.u,value:e.value,at:e.at,mine:e.u===u});
function api(u,op,a){ // Pogl 문서의 규칙을 흉내
 if(op=='load')return saves[u]??null; if(op=='save'){saves[u]=JSON.parse(JSON.stringify(a[0]));return null}
 if(op=='list'){const [n,o={}]=a;let L=(lists[n]||[]).filter(e=>o.parent===undefined?true:e.parent===o.parent);
  if(o.before!==undefined){const i=L.findIndex(e=>e.id===o.before);L=L.slice(i+1)}return{ok:true,entries:L.slice(0,o.limit||20).map(e=>view(e,u))}}
 if(op=='get'){const [n,i]=a;const e=(lists[n]||[]).find(e=>e.id===i);return e?{ok:true,entry:view(e,u)}:{ok:false,code:'NOT_FOUND'}}
 if(op=='post'){const [n,v,o]=a;if(U[u].guest&&!o?.parent)return{ok:false,code:'LOGIN_REQUIRED'};
  if(n.startsWith('creator:')&&!U[u].creator)return{ok:false,code:'NOT_ALLOWED'};
  if(Date.now()-(lastPost[u]||0)<2000)return{ok:false,code:'RATE'};lastPost[u]=Date.now();
  if(JSON.stringify(v).length>16384)return{ok:false,code:'TOO_LARGE'};
  const e={id:'e'+(++seq),u,value:JSON.parse(JSON.stringify(v)),at:Date.now(),parent:o?.parent};(lists[n]=lists[n]||[]).unshift(e);
  if(o?.notify)notif.push([o.parent,o.notify]);return{ok:true,entry:view(e,u)}}
 if(op=='remove'){const [n,i]=a;const L=lists[n]||[];const k=L.findIndex(e=>e.id===i);if(k<0)return{ok:false,code:'NOT_FOUND'};
  if(L[k].u!==u&&!U[u].creator)return{ok:false,code:'NOT_ALLOWED'};L.splice(k,1);return{ok:true}}
}
const ok=(n,c,x='')=>console.log((c?'통과 ':'실패 ')+n+(x!==''?' ['+x+']':''));
(async()=>{
const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
async function open(u,vp={width:390,height:844}){
 const c=await b.newContext({viewport:vp});const p=await c.newPage();p.setDefaultTimeout(6000);
 p.on('pageerror',e=>console.log('오류',u,e.message));p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log('콘솔',u,m.text().slice(0,160))});
 await p.exposeFunction('__api',(op,a)=>api(u,op,a));
 await p.addInitScript(me=>{const s={};for(const k of['list','get','post','remove'])s[k]=(...a)=>__api(k,a);
  window.pogl={load:()=>__api('load',[]),save:d=>__api('save',[d]),dataStore:{shared:s},me:async()=>me,
   profiles:{get:async r=>({name:{row_A:'@maker',row_B:'@bee',row_C:'@cee',row_D:'@dee'}[r.userId]||'@me'})},notify:{ask:async()=>{window.__asked=(window.__asked||0)+1;return'on'}}}},
  {userId:'seat_'+u,name:U[u].name,guest:!!U[u].guest,creator:U[u].creator||null});
 await p.goto('http://127.0.0.1:8124/');await p.waitForFunction(()=>!document.querySelector('#startBtn').disabled);return p}
const cells=p=>p.locator('#grid button.c');const tap=async(p,b,f)=>{await cells(p).nth((6-f)*8+b).click();await p.waitForTimeout(80)};
const toast=p=>p.locator('#toast').textContent();
async function publish(p){await p.click('#publishBtn');await p.waitForSelector('#sheet:not([hidden])');
 const dis=await p.locator('#sheetOk').isDisabled();await p.check('#agreeKeep');const dis2=await p.locator('#sheetOk').isDisabled();await p.check('#agreeOwn');
 await p.selectOption('#wordA',{index:3});await p.click('#sheetOk');await p.waitForSelector('#song:not([hidden])').catch(async e=>{console.log('공개 실패:',await toast(p));throw e});return dis&&dis2}
const feed=async p=>{await p.click('#joinBtn');await p.waitForFunction(()=>document.querySelectorAll('#listBody .card').length>3)};
const card=(p,id)=>p.locator(`#listBody .card[data-id="${id}"]`).first();
const chain=async(p,id,b,f)=>{await feed(p);await card(p,id).getByRole('button',{name:'이어 붙이기'}).click();await p.waitForSelector('#prevStrip:not([hidden])');await tap(p,b,f);await tap(p,b+2,f+1)};
const shot=(p,n)=>p.screenshot({path:'/tmp/mt/'+n+'.png'});
const songs=()=>lists.songs||[];
// A 공개
const A=await open('A');await A.click('#soloBtn');await A.click('#publishBtn');await A.waitForTimeout(200);ok('빈 노래 공개 막기',await A.locator('#sheet').isHidden(),await toast(A));
await tap(A,0,0);await tap(A,2,2);ok('동의 두 개 전에는 공개 단추 잠김',await publish(A));
const a1=songs()[0].id;ok('A 공개',songs().length===1);ok('공개 뒤 알림 묻기',await A.evaluate(()=>window.__asked)===1);await A.waitForTimeout(500);await shot(A,'songA');
// E 손님
const E=await open('E');await E.click('#soloBtn');await tap(E,1,1);await E.click('#publishBtn');await E.waitForSelector('#sheet:not([hidden])');ok('손님은 로그인 안내',await E.locator('#sheetForm').isHidden(),await E.locator('#sheetText').textContent());await E.click('#sheetCancel');
// B, C 이어 붙이기
const B=await open('B'),C=await open('C'),D=await open('D');
await chain(B,a1,1,1);await shot(B,'chainB');await publish(B);const b1=songs()[0].id;ok('B가 A에 붙임',songs()[0].value.from===a1&&songs()[0].value.buildings.length===2);
await chain(C,a1,3,3);await publish(C);const c1=songs()[0].id;ok('C가 A에 다른 갈래로 붙임',songs()[0].value.from===a1);
await chain(D,b1,4,4);await publish(D);const d1=songs()[0].id;ok('D가 B에 붙여 3동',songs()[0].value.buildings.length===3);
await C.waitForTimeout(4800);await C.click('#songBack');await C.waitForTimeout(300);if(await C.locator('#make').isVisible())await C.click('#backBtn');else await C.click('#listBack');
await chain(C,d1,2,4);await publish(C);const c2=songs()[0].id;ok('C가 붙여 4동 완성',songs()[0].value.buildings.length===4);
ok('완성 노래에는 이어 붙이기 단추 없음',await C.locator('#songActs').getByRole('button',{name:'이어 붙이기'}).count()===0);await C.waitForTimeout(600);await shot(C,'song4');
await D.waitForTimeout(2300);ok('이웃 알림 답글',(lists.links||[]).length===4,(lists.links||[]).length+'개, '+[...new Set(notif.map(n=>n[1]))]);
// A 소식
await A.reload();await A.waitForFunction(()=>!document.querySelector('#startBtn').disabled);await A.waitForTimeout(800);
const badge=await A.locator('#newsBtn').textContent();await A.click('#newsBtn');await A.waitForSelector('#listBody .card');const nc=await A.locator('#listBody .card').count();
ok('A 소식에 직접 붙인 두 갈래',nc===2,badge+' / '+(await A.locator('#listBody .card').allTextContents()).join(' | '));await shot(A,'news');await A.click('#listBack');
await A.waitForTimeout(200);ok('본 뒤 새 소식 표시 사라짐',!(await A.locator('#newsBtn .num').isVisible()));
// 다른 갈래
await feed(A);await card(A,a1).getByRole('button',{name:/다른 갈래/}).click();await A.waitForTimeout(500);ok('다른 갈래 목록 2개',await A.locator('#listBody .card').count()===2);await shot(A,'branch');await A.click('#listBack');await A.waitForTimeout(400);
ok('시작 노래 20곡',await A.locator('#listBody .card[data-id^="seed"]').evaluateAll(x=>new Set(x.map(e=>e.dataset.id)).size)===20);await shot(A,'feed');
// 신고: c2의 2번째 동(B의 동)
async function report(p){await feed(p);await card(p,c2).getByRole('button',{name:'듣기'}).click();await p.waitForSelector('#rows li:nth-child(2) button');await p.locator('#rows li').nth(1).getByRole('button',{name:'신고'}).click();await p.click('#dialogOk');await p.waitForTimeout(700);return (await p.locator('#rows li').nth(1).textContent())}
const home=async p=>{await p.reload();await p.waitForFunction(()=>!document.querySelector('#startBtn').disabled)};
const second=async p=>{await home(p);await feed(p);await card(p,c2).getByRole('button',{name:'듣기'}).click();await p.waitForSelector('#rows li:nth-child(2)');await p.waitForTimeout(500);return p.locator('#rows li').nth(1).textContent()};
await home(A);ok('A 신고 뒤 내 화면에서 가림',(await report(A)).includes('가려진'));await home(C);await report(C);
ok('신고 2명은 손님에게 보임',!(await second(E)).includes('가려진'));
await home(D);await report(D);ok('신고 3명이면 모두에게 가림',(await second(E)).includes('가려진'));await shot(E,'veil');
await D.close();ok('신고 글 3개',lists.reports.length===3);
await home(A);ok('제작자에게 신고 모음 보임',await A.locator('#reportsBtn').isVisible());ok('손님에게 신고 모음 안 보임',await E.locator('#reportsBtn').isHidden());
await A.click('#reportsBtn');await A.waitForSelector('#listBody .card[data-key]');await A.waitForTimeout(400);await shot(A,'reports');console.log('  ',await A.locator('#listBody .card').first().textContent());
await A.getByRole('button',{name:'정상',exact:true}).click();await A.waitForTimeout(2600);ok('정상 판단 뒤 다시 보임',!(await second(E)).includes('가려진'));
await A.locator('#listBody .card').first().getByRole('button',{name:'숨김',exact:true}).click();await A.waitForTimeout(2600);ok('숨김 판단 뒤 가림',(await second(E)).includes('가려진'));ok('판단 글은 하나로 모임',lists['creator:review'].length===1);
await A.locator('#listBody .card').first().getByRole('button',{name:'정상',exact:true}).click();await A.waitForTimeout(2600);
// 지우기
await home(B);await feed(B);await card(B,b1).getByRole('button',{name:'지우기'}).click();await B.click('#dialogOk');await B.waitForTimeout(500);ok('B 노래 지움',!songs().some(s=>s.id===b1),await toast(B));
const t=await second(E);ok('이어진 노래에는 남고 이사 간 이웃으로 표시',t.includes('이사 간'),t);
// 시작 노래에 붙이기, 이어 붙이던 노래 저장
await home(B);await feed(B);await B.locator('#listBody .card[data-id^="seed"]').first().getByRole('button',{name:'이어 붙이기'}).click();await B.waitForSelector('#prevStrip:not([hidden])');await tap(B,5,2);await B.waitForTimeout(300);await home(B);await feed(B);ok('이어 붙이던 노래가 남음',(await B.locator('#listBody .card').first().textContent()).includes('이어 붙이던'));
// PC 화면
const P=await open('A',{width:1568,height:772});await feed(P);await P.waitForTimeout(300);await shot(P,'pcFeed');await card(P,c2).getByRole('button',{name:'듣기'}).click();await P.waitForTimeout(1500);await shot(P,'pcSong');
await b.close()})().catch(e=>{console.log('중단',e.message.slice(0,600));process.exit(1)});
