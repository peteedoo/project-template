---
name: instagram-trial-reels
description: "실제 Android 또는 iPhone의 Instagram 앱에서 주제별 릴스를 조사하고 Trial Reels 초안을 준비하며, 공유 또는 게시 버튼을 누르기 전에 반드시 멈춥니다."
capabilities: [read, act]
keywords: [instagram, reels, trial-reels, social-growth, creator, draft, pause-gate, 인스타그램, 릴스]
platform: [android, ios]
---

# Instagram Trial Reels 워크플로

실제 Android 또는 iPhone의 네이티브 Instagram 앱에서 지정한 주제의 참고 릴스를 조사하고 Trial Reels 초안을 준비합니다. 이 Kit은 엄격한 멈춤 조건을 적용해 Trial Reels 토글 가능 여부를 확인하고 캡션을 준비한 뒤 공유 또는 게시 전에 반드시 멈춥니다(`published: false`). Instagram이 로그아웃되어 있거나 설치되지 않은 경우 로그인하거나 데이터를 지어내지 않고 `login_required` 또는 `app_not_installed`를 그대로 반환합니다.

## 권한과 멈추는 조건

- **권한:** `read`, `act`
- **멈추는 조건:** 게시 전 필수 멈춤. 스키마는 `published: false`를 강제하며 러너는 이를 위반하는 응답을 거부합니다. 명시적 사람 승인 없이 공유, 게시, 팔로우, 좋아요, 댓글, DM 전송을 수행하지 않습니다.
- **로그인 세션 유지 및 지역 라우팅:** **Phones**에 미리 로그인해 둔 폰에서 실행하세요. `LUSOR_EXIT_COUNTRY`는 `setInternetLocation`으로 순환 주거용 또는 모바일 통신사 IP 출구 국가만 설정합니다. 지원되는 Cloud Android 플랜에 이미 연결된 영구 IP(Persistent IP)를 사용할 때는 `LUSOR_EXIT_COUNTRY`를 비워 두세요(영구 IP가 활성화된 상태에서 `setInternetLocation`을 호출하면 HTTP 409 `persistent_ip_active` 오류가 반환되며, 러너는 기존 영구 IP를 해제하지 않습니다). 로그인 흐름으로 확장할 경우 자격 증명은 워크스페이스 Vault에 보관하고 프롬프트나 소스 코드에 넣지 마세요.

## 입력값

| 환경 변수 | 필수 여부 | 기본값 | 용도 |
| --- | --- | --- | --- |
| `LUSOR_API_KEY` | 예 (Cloud) | | 워크스페이스 사이드바에서 발급한 Lusor API 키 |
| `LUSOR_DEVICE_ID` | 아니요 | 첫 번째 연결된 폰 | 대상 폰 ID 또는 고유 접두사 |
| `TOPIC` | 아니요 | `mobile app workflow demo` | Trial Reel 초안 준비 전에 조사할 주제 |
| `MODE` | 아니요 | `research_and_draft` | 실행 모드 (`research_only` 또는 `research_and_draft`) |
| `DRAFT_CAPTION` | 아니요 | `Testing a short workflow walkthrough as a Trial Reel before sharing to the main feed.` | 로그인 상태에서 릴스 작성 화면에 준비할 캡션 |
| `LUSOR_EXIT_COUNTRY` | 아니요 | 현재 폰 네트워크 | `setInternetLocation`으로 순환 주거용 또는 모바일 통신사 IP 출구 국가를 설정하는 2자리 ISO 국가 코드. 연결된 영구 IP를 유지하려면 비워 두세요 |
| `MAX_CREDITS` | 아니요 | `250` | `lusor.agent()`에 전달하는 크레딧 상한 |

## Lusor Cloud에서 실행하기

```bash
npm install
LUSOR_API_KEY="lusor_..." TOPIC="mobile app workflow demo" MODE="research_and_draft" npm start
```

러너 타입 검사:

```bash
npm run typecheck
```

## Lusor Cloud 계정 없이 로컬에서 실행하기

본인 모델 키와 `npx lusor-ai`를 사용해 본인 폰에서 동일한 조사 및 초안 준비 흐름을 실행할 수 있습니다. 로컬 폰 제어는 Android에서 Wi-Fi(`adb connect` 및 무선 디버깅), USB `adb`, Android 에뮬레이터로 동작하며, iPhone에서는 Mac의 Xcode로 실행하는 WebDriverAgent를 격리 터널(`--wda-url`), USB `iproxy`, iOS 시뮬레이터로 연결해 동작합니다.

```bash
npx lusor-ai interact app://instagram --prompt "If Instagram is signed out, stop and report login_required. If signed in, research 3 Reels for 'mobile app workflow demo' and check Trial Reels draft readiness without tapping Share or Publish."
```

## 출력

러너는 [`output.schema.json`](output.schema.json)에 맞는 JSON을 검증해 출력하며 `topic`, `mode`, `devicePlatform`이 실행 입력과 연결된 폰 플랫폼과 일치하는지 확인합니다. 실제 Android 폰에서 수집한 결과는 [`sample-output.json`](sample-output.json)에서 확인할 수 있습니다(`status: "login_required"`, `published: false`, `publishGateStatus: "not_reached"`, Instagram 로그아웃 시작 화면에서 로그인 없이 즉시 중단됨).

## 멈춤 조건 및 준수 규칙

- 사람의 명시적 승인 없이 공유, 게시, 팔로우, 좋아요, 댓글, DM 전송을 누르지 마세요.
- 이 Kit 안에서 자동으로 로그인하거나 계정을 생성하거나 보안 인증 화면을 우회하지 마세요.
- 스팸, 허위 참여 유도, 사칭, 부정 행위 용도로 사용하지 마세요.
