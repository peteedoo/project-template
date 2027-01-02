---
name: spotify
description: Android와 iPhone용 Spotify 음악 앱을 열어 음악과 팟캐스트를 찾고 재생합니다. 곡·아티스트·앨범·플레이리스트·팟캐스트 검색, 재생 및 일시정지, 라이브러리 확인, 로그아웃 시작 화면 처리, 그리고 명시적으로 요청된 Android 무료 가입 진행에 사용합니다.
keywords: [spotify, music, song, artist, album, playlist, podcast, play, pause, library, search spotify, 스포티파이, 음악, 노래, 아티스트, 플레이리스트, 팟캐스트, 재생]
platform: [android, ios]
app_package: com.spotify.music
bundle_id: com.spotify.client
---

# Spotify

## 앱 실행
- Android에서는 `phone_open({app: "com.spotify.music"})`, iPhone에서는 `phone_open({app: "com.spotify.client"})`로 앱을 엽니다.

## 로그아웃 상태와 명시적 가입
로그인된 계정이 없으면 Android와 iPhone 모두 Spotify 로고와 "Millions of songs. Free on Spotify." 문구, 초록색 "Sign up free" 버튼, 테두리선 "Log in" 버튼 두 개만 있는 시작 화면으로 열립니다. 탐색이나 비회원 옵션은 없습니다.
- 검색, 재생, 라이브러리 확인 같은 일반 작업에서는 멈추고 사용자에게 로그인을 요청합니다. "Sign up free"나 "Log in"을 탭하거나 계정을 만들거나 이메일, 비밀번호, 인증 코드, 생년월일을 입력하지 않습니다.
- 작업이 Android에서 무료 Spotify 계정 가입을 명시적으로 요청한 경우에만 [references/sign-in-and-guest-gates.ko.md](references/sign-in-and-guest-gates.ko.md)의 단계, 비밀번호 처리, 생년월일 선택기 규칙, 온보딩 기본값, 중단 규칙을 따릅니다.
- 명시적 가입의 생년월일 화면에서는 호출 작업이 정확한 생년월일이나 별도 연령 범위로 덮어쓰지 않았다면 실행 날짜 기준 만 24세에서 28세 사이(양 끝 포함)를 기본값으로 사용합니다. "Next"를 탭하기 전에 가운데에 표시된 세 휠 값을 모두 검증합니다.

## 로그인된 상태
- 하단 바에는 Home, Search, Your Library가 있습니다. 위치가 아니라 라벨로 탭을 선택합니다.
- 음악을 찾으려면 Search를 열고 검색창을 탭해 검색어를 입력한 뒤 Enter를 누르거나 추천 항목을 탭합니다. 결과는 Songs, Artists, Albums, Playlists, Podcasts 등의 필터로 나뉩니다.
- 곡을 탭해 재생합니다. 하단 바 위의 미니 플레이어에 재생 중인 제목, 아티스트, 재생/일시정지 버튼이 표시됩니다. 미니 플레이어를 탭하면 탐색 막대, 셔플, 반복, 기기 선택기가 있는 전체 플레이어가 열립니다.
- 아티스트 페이지에는 월간 청취자 수, Follow, 인기 곡이 표시됩니다. 앨범이나 플레이리스트 페이지에는 수록곡이 순서대로 나열됩니다.
- Your Library에는 저장된 플레이리스트, 앨범, 아티스트, 팟캐스트가 상단 필터 칩과 함께 표시됩니다.

## 사용자 대신 임의 행동 금지
- 요청받지 않았다면 아티스트 팔로우, 곡 좋아요, 플레이리스트 추가, 플레이리스트 생성 또는 삭제를 하지 않습니다.
- Premium 체험이나 구독을 절대 시작하지 않습니다. Premium 제안은 "Dismiss" 또는 X로 닫습니다.
- 기기 선택기(device picker)는 다른 스피커나 컴퓨터로 재생을 전환하므로 요청받지 않았다면 기기를 바꾸지 않습니다.

## 팝업 및 중단 처리
- 알림 권한 요청: Don't allow를 탭합니다.
- 무료 요금제에서 곡 사이에 나오는 광고: 끝날 때까지 기다립니다. 광고 링크는 절대 탭하지 않습니다.

## 참고 가이드
- [references/sign-in-and-guest-gates.ko.md](references/sign-in-and-guest-gates.ko.md): Android와 iPhone의 로그아웃 시작 화면, 명시적 Android 무료 가입 흐름, 비밀번호 처리, 생년월일 기본값 및 선택기 조작, 온보딩 완료 규칙 안내입니다.

## 보고 전 확인
화면에 표시된 정확한 제목과 아티스트를 보고하고, 현재 재생 중인지 일시정지 상태인지 함께 알립니다.
