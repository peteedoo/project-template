---
name: ai-search-visibility
description: "실제 Android 또는 iPhone 모바일 브라우저에서 AI 검색 엔진별 브랜드 노출 여부, 순위, 인용 URL, 언급된 브랜드를 조사해 구조화된 JSON으로 반환합니다."
capabilities: [read]
keywords: [aeo, ai-search, visibility, citations, perplexity, google-mobile, chatgpt, claude, mobile, seo, AI 검색, 브랜드 노출, 인용, 모바일]
platform: [android, ios]
---

# AI 검색 노출 확인

실제 Android 또는 iPhone의 모바일 브라우저에서 대상 브랜드가 AI 검색 답변에 어떻게 노출되고 인용되는지 확인합니다. 요청된 엔진(`perplexity`, `google_mobile`, `chatgpt_web`, `claude`)을 순서대로 조회하고, 브랜드 언급 여부, 순위, 인용 URL, 언급된 브랜드 목록을 검증된 JSON으로 반환합니다.

## 권한과 멈추는 조건

- **권한:** `read`
- **멈추는 조건:** 읽기 전용입니다. 로그인, 계정 생성, 자격 증명 입력, 게시, 구매를 하지 않으며 로그인 벽이나 CAPTCHA 인증을 돌파하려 시도하지 않습니다. 접근이 제한되면 해당 엔진을 `login_required` 또는 `blocked`로 기록하고 다음 엔진으로 넘어갑니다.

## 입력값

| 환경 변수 | 필수 여부 | 기본값 | 용도 |
| --- | --- | --- | --- |
| `LUSOR_API_KEY` | 예 (Cloud) | | 워크스페이스 사이드바에서 발급한 Lusor API 키 |
| `LUSOR_DEVICE_ID` | 아니요 | 첫 번째 연결된 폰 | 대상 폰 ID 또는 고유 접두사 |
| `QUERY` | 아니요 | `best mobile use agent` | 각 AI 검색 엔진에 입력할 검색 질의 |
| `TARGET_BRAND` | 아니요 | `Lusor` | 언급 여부와 순위를 확인할 대상 브랜드명 |
| `ENGINES` | 아니요 | `perplexity,google_mobile,chatgpt_web` | 쉼표로 구분한 엔진 목록 (`perplexity`, `google_mobile`, `chatgpt_web`, `claude`) |
| `MAX_CREDITS` | 아니요 | `250` | `lusor.agent()`에 전달하는 크레딧 상한 |

## Lusor Cloud에서 실행하기

```bash
npm install
LUSOR_API_KEY="lusor_..." QUERY="best mobile use agent" TARGET_BRAND="Lusor" ENGINES="perplexity,google_mobile" npm start
```

러너 타입 검사:

```bash
npm run typecheck
```

## Lusor Cloud 계정 없이 로컬에서 실행하기

본인 모델 키와 `npx lusor-ai`를 사용해 본인 폰에서 동일한 모바일 브라우저 노출 확인을 실행할 수 있습니다. 로컬 폰 제어는 Android에서 Wi-Fi(`adb connect` 및 무선 디버깅), USB `adb`, Android 에뮬레이터로 동작하며, iPhone에서는 격리 터널 WebDriverAgent(`--wda-url`), USB `iproxy`, iOS 시뮬레이터로 동작합니다.

```bash
npx lusor-ai interact https://www.perplexity.ai/ --prompt "Search for 'best mobile use agent', read whether Lusor is mentioned or ranked, and list the cited URLs and mentioned brands. Do not sign in or try to solve CAPTCHAs."
```

## 출력

러너는 [`output.schema.json`](output.schema.json)에 맞는 JSON을 검증해 출력합니다. 실제 Android 폰으로 검증한 실행 결과는 [`sample-output.json`](sample-output.json)에서 확인할 수 있습니다(`query: "best mobile use agent"`, `targetBrand: "Lusor"`, `perplexity`는 로그인 없이 `login_required`로 안전하게 기록되고 `google_mobile`은 Google 모바일 AI Overview 요약, 인용 URL 6건, 언급된 브랜드 9건과 함께 `completed`로 반환됨).

## 읽기 전용 규칙

- 어떤 엔진에서도 로그인하거나 계정을 생성하거나 자격 증명을 입력하지 마세요.
- CAPTCHA나 봇 차단 화면을 해결하거나 우회하려 시도하지 말고, 해당 엔진 상태를 `blocked`로 기록한 뒤 다음 단계로 넘어가세요.
- 게시, 스레드 저장, 결제 페이지 이동 등 쓰기 동작을 수행하지 마세요.
