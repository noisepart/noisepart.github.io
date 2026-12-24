#!/bin/bash
# 구글 로그인이 앱으로 돌아올 주소를 Info.plist에 넣는다 (iOS 클라이언트 ID가 있을 때만)
P="$(dirname "$0")/../ios/App/App/Info.plist"; ID="$GOOGLE_IOS_CLIENT_ID"
if [ -z "$ID" ]; then echo "GOOGLE_IOS_CLIENT_ID 없음: 애플 로그인만 넣어요"; exit 0; fi
R="com.googleusercontent.apps.${ID%.apps.googleusercontent.com}"
B=/usr/libexec/PlistBuddy
$B -c "Add :GIDClientID string $ID" -c "Add :CFBundleURLTypes array" -c "Add :CFBundleURLTypes:0 dict" -c "Add :CFBundleURLTypes:0:CFBundleURLSchemes array" -c "Add :CFBundleURLTypes:0:CFBundleURLSchemes:0 string $R" "$P"
