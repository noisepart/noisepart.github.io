// 두 스토어에 들어가는 글. 고친 뒤 Actions 「App Store 등록정보」를 실행하면 앱스토어에 반영된다. Play는 콘솔에서 직접 고친다
export const site = "https://noisepart.ohsangplay.com";
export const description = `윗집 할아버지, 옆집 고양이, 새벽의 세탁기까지. 시끄러운 이웃들이 모이면 합창단이 됩니다.

소음 합창단은 아파트 창문에 이웃을 들여 노래를 만드는 음악 놀이입니다. 창문의 층이 음 높이, 옆으로 가는 칸이 박자예요. 악보를 몰라도 창을 누르기만 하면 노래가 됩니다.

■ 창문을 누르면 이웃이 노래해요
· 할아버지, 아기, 고양이, 세탁기, 망치, 작가, 성악, 피아노, 트럼펫, 강아지, 청소기까지 이웃 11명
· 같은 창을 또 누르면 한 옥타브씩 위로
· 보통, 길게, 더블로 소리 길이를 바꿔요
· 만들던 노래는 자동으로 저장돼요

■ 동을 늘려 긴 노래로
· 한 동이 여덟 박자, 혼자서 세 동까지 지을 수 있어요
· 이 동만 듣거나 전체를 이어 들을 수 있어요

■ 옆 동 노래에 이어 붙이기
· 다른 이웃이 공개한 노래를 듣고, 마음에 들면 내 동을 이어 붙여요
· 네 동이 모이면 노래 한 곡이 완성돼요
· 누가 내 노래에 이어 붙였는지 「내 동 소식」에서 확인해요
· 내가 이어 붙인 노래만 모아 볼 수도 있어요
· 처음부터 들어 있는 노래 20곡으로 바로 시작해 보세요

■ 서로 편안한 동네
· 불편한 동은 신고하고, 만든 이웃은 차단할 수 있어요
· 여러 이웃이 신고한 동은 자동으로 가려져요

■ 안내
· 혼자 만들기와 듣기는 로그인 없이 할 수 있어요. 노래를 공개하거나 이어 붙여 올릴 때만 로그인이 필요해요.
· 만 13세 이상만 계정을 만들 수 있어요.
· 첫 화면과 노래 목록 아래에 배너 광고가 있어요. 노래를 만들고 들을 때는 광고가 나오지 않아요. 인앱 결제는 없어요.
· 이메일과 실명은 저장하지 않아요. 계정은 설정에서 바로 지울 수 있어요.

문의: dkwkehd2@gmail.com`;
export const play = {title:"소음 합창단", short:"시끄러운 이웃들을 창문에 들이면 합창이 시작돼요. 옆 동 노래에 내 가락도 이어 붙여 보세요."};
export const ios = {
  subtitle:"이웃들의 소음으로 만드는 한 곡",
  promo:"할아버지부터 청소기까지, 시끄러운 이웃 11명을 창문에 들여 합창을 만들어 보세요. 옆 동 노래에 내 가락을 이어 붙이면 네 동이 모여 한 곡이 완성돼요.",
  keywords:"음악만들기,작곡,멜로디,비트,리듬,음악게임,노래만들기,합주,오르골,루프,창작,협동,아파트,고양이,강아지,피아노,트럼펫,캐주얼,힐링",
  whatsNew:"· 첫 화면과 노래 목록 아래에 작은 배너 광고가 들어갔어요. 노래를 만들거나 들을 때는 나오지 않아요.",
  notes:`"Noise Choir" (소음 합창단) is a simple music-making game. The player places noisy neighbors (grandpa, cat, washing machine, etc.) in apartment windows. The row is the pitch and the column is the beat.

HOW TO TEST (no sign-in needed for these)
- Make a song: Home > "혼자 만들기" (Make solo). Pick a neighbor at the bottom, tap the windows, then tap "이 동 듣기" (Play).
- Listen: Home > "옆 동에 이어 붙이기" (Join next door) shows songs by other users and 20 built-in songs. Tap "듣기" (Listen).
- Continue a song: tap "이어 붙이기" (Continue) on a song card and add your own building.

SIGN-IN (optional)
Sign in with Apple is only required to publish a song (button "공개하기", top right of the editor), to send a report to the server, and to change the nickname. Any Apple Account works, so no demo account is provided.

USER-GENERATED CONTENT
Published content consists only of melodies made from built-in sounds, titles chosen from a fixed word list, and nicknames. There is no free text, chat, image or audio upload.
- Terms of use must be accepted before an account is created. They do not tolerate objectionable content or abusive users.
- Nicknames are filtered on the server.
- Report ("신고") and Block ("차단") buttons are next to each building on the song screen. Reported content disappears immediately for the reporter, and is hidden from everyone after three reports.
- Contact email is shown in the app (Settings > 문의하기).

ACCOUNT DELETION
Home > "설정" (Settings) > "계정 지우기" (Delete account).

The app shows AdMob banner ads at the bottom of the home screen and the song list only. The ads are non-personalized, and the app does not track users or ask for tracking permission. There are no in-app purchases. All sounds are CC0 recordings.`};
