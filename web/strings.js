export const strings = {
  app: { title: "소음 합창단" },
  app2: {
    login: "로그인", loginWhy: "노래를 공개하고 이웃과 이어 붙이려면 로그인해 주세요. 닉네임은 자동으로 지어 드리고, 설정에서 바꿀 수 있어요",
    noLogin: "로그인을 준비하고 있어요. 만든 노래는 그대로 둘게요", loginFail: "로그인하지 못했어요. 다시 해 주세요",
    apple: "Apple로 계속하기", google: "Google로 계속하기", dev: "시험용 로그인",
    agree1: "만 13세 이상이며 ", terms: "이용약관", agree2: "과 ", privacy: "개인정보처리방침", agree3: "에 동의해요",
    nick: "닉네임", nickChange: "닉네임 바꾸기", nickSave: "바꾸기", nickDone: "이제 {name} 님이에요",
    nickRule: "한글, 영문, 숫자로 2~12자. 공개한 노래의 이름도 함께 바뀌어요",
    NAME_SHAPE: "한글, 영문, 숫자로 2~12자까지 쓸 수 있어요", NAME_BAD: "쓸 수 없는 말이 들어 있어요", NAME_TAKEN: "다른 이웃이 쓰고 있는 닉네임이에요",
    NAME_LATER: "지금은 더 바꿀 수 없어요. 하루에 다섯 번까지 바꿀 수 있어요", LOGIN_REQUIRED: "다시 로그인해 주세요",
    nickReset: "닉네임 초기화", nickResetText: "{name} 님의 닉네임을 자동 이름으로 되돌릴까요? 30일 동안 바꿀 수 없어요", nickResetDone: "닉네임을 되돌렸어요",
    hello: "반가워요, {name} 님", settings: "설정", signedIn: "{name} 님", logout: "로그아웃", erase: "계정 지우기",
    eraseText: "계정과 공개한 노래를 지울까요? 이웃이 이어 붙인 노래에는 음만 남고, 되돌릴 수 없어요", eraseOk: "모두 지우기",
    blocked: "차단한 이웃", noBlocked: "차단한 이웃이 없어요", unblock: "차단 풀기", block: "차단",
    blockText: "{name} 님을 차단할까요? 이 이웃의 노래와 동이 보이지 않아요{report}", blockReport: ". 이 동은 신고도 함께 돼요", blockOk: "차단", blockDone: "차단했어요. 설정에서 풀 수 있어요",
    info: "안내", contact: "문의하기", credits: "소리: Versilian Studios, Ivy Audio, Freesound의 CC0 녹음 · 글꼴: Jua (SIL OFL)", id: "계정 번호", close: "닫기"
  },
  home: {
    listen: "눌러서 듣기", resume: "이어서 만들기", solo: "혼자 만들기",
    join1: "옆 동에", join2: "이어 붙이기", join: "옆 동에 이어 붙이기", fresh: "새로 시작", building: "아파트에 놓인 노래",
    news: "내 동 소식", newsNew: "내 동 소식, 새 소식 {n}개", reports: "신고 모음"
  },
  make: {
    title: "새 노래", back: "처음으로", muteOff: "소리 끄기", muteOn: "소리 켜기", playOne: "이 동 듣기", playAll: "전체 듣기",
    stop: "멈춤", undo: "되돌리기", clear: "비우고 시작", erase: "지우기", normal: "보통", long: "길게", double: "더블",
    grid: "아파트 창문", picker: "이웃 고르기", lengths: "소리 길이", tabs: "동 고르기",
    publish: "공개하기", chainTitle: "이어 붙이기", mine: "내 동만", chain: "이어 듣기", prev: "앞 동 끝 4박", prevHidden: "가려진 동"
  },
  tabs: {
    name: "{n}동", add: "{n}동", addLabel: "{n}동 더 짓기", remove: "마지막 동 지우기", locked: "다른 이웃의 자리"
  },
  save: { saved: "자동 저장됨", none: "이번에는 저장되지 않아요" },
  msg: {
    locked: "여기는 다른 이웃의 자리예요. 공개하면 이웃이 이어 붙일 수 있어요",
    full: "이 박자는 가득 찼어요",
    longLast: "마지막 박자에는 ‘길게’를 놓을 수 없어요",
    longRight: "오른쪽 칸에 이웃이 있어서 ‘길게’ 할 수 없어요",
    longFull: "다음 박자가 가득 차서 ‘길게’ 할 수 없어요",
    hint: "같은 창을 또 누르면 ↑ → ↑↑ → 빈집",
    allLocked: "전체 듣기를 멈추면 고칠 수 있어요",
    sound: "소리를 불러오지 못했어요. 인터넷 연결을 확인해 주세요",
    empty: "먼저 창에 이웃을 들여 주세요",
    published: "노래를 공개했어요",
    deleted: "노래를 지웠어요",
    failed: "지금은 안 돼요. 잠시 뒤에 다시 해 주세요",
    gone: "원래 노래는 지워졌어요. 담아 둔 가락은 그대로예요",
    ownFull: "세 동을 모두 내가 만든 노래예요. 마지막 동은 다른 이웃의 자리예요",
    complete: "이미 완성된 노래예요",
    reported: "신고했어요. 이 동은 이제 보이지 않아요",
    hiddenHere: "이 화면에서는 이 동을 가렸어요",
    decided: "저장했어요"
  },
  dialog: {
    freshText: "저장된 노래를 지우고 새로 시작할까요?", freshOk: "새로 시작",
    removeText: "{n}동을 지울까요? 지운 동은 되돌릴 수 없어요", removeOk: "지우기", cancel: "그대로 두기",
    chainText: "이어 붙이던 가락이 있어요. 지우고 이 노래에 붙일까요?", chainOk: "새로 붙이기",
    deleteText: "이 노래를 지울까요? 이미 이어진 노래에는 음이 남아요", deleteOk: "지우기",
    reportText: "이 동을 신고할까요? 신고하면 내 화면에서 바로 가려져요", reportOk: "신고",
    hideText: "이 동을 모두에게서 가릴까요?", hideOk: "숨기기"
  },
  publish: {
    heading: "노래 공개하기", first: "제목 앞말", second: "제목 뒷말", count: "{n}동짜리 노래를 공개해요",
    agreeKeep: "이어진 노래에는 내 동의 음이 남습니다", agreeOwn: "직접 만든 가락만 올려 주세요",
    ok: "공개하기", cancel: "닫기", busy: "올리는 중…",
    guest: "공개하려면 로그인이 필요해요. 만든 노래는 지우지 않고 그대로 둘게요",
    missing: "여기서는 공개할 수 없어요. 만든 노래는 그대로 둘게요"
  },
  error: {
    LOGIN_REQUIRED: "공개하려면 로그인이 필요해요", TEXT_BLOCKED: "올릴 수 없는 말이 들어 있어요",
    TOO_LARGE: "노래가 너무 커서 올릴 수 없어요", RATE: "너무 빨라요. 잠깐 뒤에 다시 눌러 주세요",
    QUOTA: "노래는 한 사람이 50곡까지 올릴 수 있어요. 지난 노래를 지워 주세요", NOT_ALLOWED: "할 수 없는 일이에요"
  },
  list: {
    feed: "옆 동 노래", joined: "옆 동 노래", tabs: "노래 고르기", tabAll: "모두 보기", tabJoined: "내가 이어 붙인 노래",
    noJoined: "아직 이어 붙여 공개한 노래가 없어요. 모두 보기에서 마음에 드는 노래에 붙여 보세요", needLogin: "로그인하면 내가 이어 붙인 노래를 모아 볼 수 있어요",
    branch: "다른 갈래", news: "내 동 소식", reports: "신고 모음", back: "뒤로",
    waiting: "이웃을 기다리는 노래", latest: "새로 올라온 노래", starters: "처음부터 있는 노래",
    more: "더 보기", loading: "불러오는 중…", offline: "공개된 노래를 지금은 불러올 수 없어요. 처음부터 있는 노래는 들을 수 있어요",
    noLatest: "아직 올라온 노래가 없어요", noBranch: "아직 다른 갈래가 없어요",
    noNews: "아직 내 노래에 이어 붙인 이웃이 없어요", noReports: "들어온 신고가 없어요",
    draft: "이어 붙이던 노래", resume: "계속 붙이기"
  },
  song: {
    listen: "듣기", chain: "이어 붙이기", branches: "다른 갈래 {n}", remove: "지우기", replay: "다시 듣기",
    report: "신고", hide: "숨기기", veil: "가려진 동", row: "{n}동", count: "{n}동", done: "완성 {n}동",
    fresh: "새 소식", joined: "{name} 님이 이어 붙였어요", stage: "노래하는 동네"
  },
  maker: { seed: "합창단 관리인", moved: "이사 간 이웃", someone: "이웃" },
  review: {
    which: "{title} · {n}번째 동", count: "신고 {n}명", auto: "신고가 모여 자동으로 가려짐", none: "판단 전",
    hide: "숨김", ok: "정상", infringe: "침해(쉼표로)", listen: "들어보기"
  },
  contact: { line: "권리자 문의 {email}" },
  notice: { newNeighbor: "내 노래에 새 이웃이 이어 붙였어요" },
  wordA: {
    w0: "한밤의", w1: "새벽", w2: "아침", w3: "주말", w4: "비 오는", w5: "월요일", w6: "옥상", w7: "복도",
    w8: "졸린", w9: "신나는", w10: "수상한", w11: "따뜻한", w12: "시끌벅적", w13: "살금살금", w14: "눈 오는", w15: "노을빛"
  },
  wordB: {
    w0: "행진곡", w1: "자장가", w2: "왈츠", w3: "합창", w4: "수다", w5: "산책", w6: "소동", w7: "잔치",
    w8: "춤", w9: "인사", w10: "빨래", w11: "회의", w12: "체조", w13: "대청소", w14: "노래", w15: "메아리"
  },
  cell: { empty: "{b}박 {note} 빈집", note: "{b}박 {note} {name}", up1: "한 옥타브 위", up2: "두 옥타브 위" },
  note: { n1: "도", n2: "레", n3: "미", n4: "파", n5: "솔", n6: "라", n7: "시" },
  name: {
    grandpa: "할아버지", baby: "아기", cat: "고양이", washer: "세탁기", hammer: "망치", writer: "작가",
    singer: "성악", piano: "피아노", trumpet: "트럼펫", dog: "강아지", vacuum: "청소기"
  }
};
