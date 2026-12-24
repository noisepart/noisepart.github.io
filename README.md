# 소음 합창단 앱

- `web/` 게임 (Pogl판 복사본 + 앱 전용 `app-*.js`), `app/` Capacitor 9 앱, `worker/` Cloudflare 서버(D1)
- 패키지명 `com.ohsang.play.noisepart`, 서버 `https://api.ohsangplay.com/choir`, 안내 페이지 `https://noisepart.ohsangplay.com`
- 시험: `npm ci && node test/run.mjs <playwright 경로>` (로컬 시험용 `worker/.dev.vars`에 `DEV_LOGIN=1` 필요)

## 처음 설정
1. Settings → Secrets and variables → Actions → **Secrets**: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` (다른 앱과 같은 값. 토큰에 D1 편집 권한 필요), `STATS_KEY` (새로 만든 긴 비밀번호. 리포트 저장소의 `KEY_NOISEPART`와 같은 값)
2. Actions → **서버 배포** → Run workflow
3. Actions → **안드로이드 빌드** → 끝나면 Artifacts에서 APK 받기

## 나중에
- 구글 로그인: **Variables** `GOOGLE_WEB_CLIENT_ID`, `GOOGLE_IOS_CLIENT_ID`. 없으면 앱에 "로그인을 준비하고 있어요"가 나온다
- 신고 모음: 앱 설정 화면 아래 계정 번호를 Variables `OWNER_IDS`에 넣고 서버를 다시 배포
- 스토어용 AAB: Secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`
- 애플 탈퇴 연동: Worker 비밀값 `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_KEY_P8`
