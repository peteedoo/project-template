---
name: ebay-cross-border-listings
description: "실제 Android 또는 iPhone의 eBay 앱 또는 모바일 웹에서 해외 판매 매물의 가격, 통화, 배송비, 판매자 위치를 비교해 구조화된 JSON으로 반환합니다."
capabilities: [read]
keywords: [ebay, cross-border, ecommerce, pricing, shipping, listings, marketplace, 해외직구, 가격비교]
platform: [android, ios]
---

# eBay 해외 매물 비교

실제 Android 또는 iPhone에서 eBay를 검색해 해외 판매 매물의 제목, 가격, 3자리 ISO 통화 코드, 배송비, 상품 상태, 판매자 위치, 구매 방식을 구조화된 JSON으로 수집합니다. 기본으로 eBay 네이티브 앱을 먼저 시도하고, 앱이 없거나 열 수 없으면 모바일 Chrome 또는 Safari로 자연스럽게 전환합니다.

## 권한과 멈추는 조건

- **권한:** `read`
- **선택적 국가별 네트워크 라우팅:** `LUSOR_EXIT_COUNTRY`는 `setInternetLocation`을 통해 순환 주거용 또는 모바일 통신사 IP 출구 국가만 설정합니다. 지원되는 Cloud Android 플랜에 이미 연결된 영구 IP(Persistent IP)를 사용할 때는 `LUSOR_EXIT_COUNTRY`를 비워 두세요(영구 IP가 활성화된 상태에서 `setInternetLocation`을 호출하면 HTTP 409 `persistent_ip_active` 오류가 반환되며, 러너는 기존 영구 IP를 해제하지 않습니다). 설정하지 않으면 폰의 현재 네트워크를 그대로 유지합니다.
- **멈추는 조건:** 읽기 전용입니다. 로그인, 입찰, 즉시 구매, 장바구니 담기, 관심 상품 등록, 판매자 메시지 전송, CAPTCHA 해결을 시도하지 않습니다. 로그인 벽이나 차단 화면이 나오면 `login_required` 또는 `blocked`로 안전하게 반환합니다.

## 입력값

| 환경 변수 | 필수 여부 | 기본값 | 용도 |
| --- | --- | --- | --- |
| `LUSOR_API_KEY` | 예 (Cloud) | | 워크스페이스 사이드바에서 발급한 Lusor API 키 |
| `LUSOR_DEVICE_ID` | 아니요 | 첫 번째 연결된 폰 | 대상 폰 ID 또는 고유 접두사 |
| `SEARCH_QUERY` | 아니요 | `Nintendo Switch OLED Japan` | 해외 매물 검색어 |
| `MAX_LISTINGS` | 아니요 | `5` | 반환할 최대 매물 수 (1~10 정수) |
| `LUSOR_EXIT_COUNTRY` | 아니요 | 현재 폰 네트워크 | `setInternetLocation`으로 순환 주거용 또는 모바일 통신사 IP 출구 국가를 설정하는 2자리 ISO 국가 코드 (예: `us`, `gb`, `jp`). 연결된 영구 IP를 유지하려면 비워 두세요 |
| `MAX_CREDITS` | 아니요 | `250` | `lusor.agent()`에 전달하는 크레딧 상한 |

## Lusor Cloud에서 실행하기

```bash
npm install
LUSOR_API_KEY="lusor_..." SEARCH_QUERY="Nintendo Switch OLED Japan" MAX_LISTINGS=5 npm start
```

다른 국가 기준으로 통화와 배송비 확인하기:

```bash
LUSOR_API_KEY="lusor_..." LUSOR_EXIT_COUNTRY="jp" SEARCH_QUERY="Nintendo Switch OLED Japan" npm start
```

러너 타입 검사:

```bash
npm run typecheck
```

## Lusor Cloud 계정 없이 로컬에서 실행하기

본인 모델 키와 `npx lusor-ai`를 사용해 본인 폰에서 동일한 해외 매물 비교를 실행할 수 있습니다. 로컬 폰 제어는 Android에서 Wi-Fi(`adb connect` 및 무선 디버깅), USB `adb`, Android 에뮬레이터로 동작하며, iPhone에서는 Mac의 Xcode로 실행하는 WebDriverAgent를 격리 터널(`--wda-url`), USB `iproxy`, iOS 시뮬레이터로 연결해 동작합니다.

```bash
npx lusor-ai interact https://www.ebay.com/ --prompt "Search for 'Nintendo Switch OLED Japan' and list the top 5 non-sponsored listings with title, price, currency, shipping, condition, seller location, and buying format. Do not sign in, bid, or buy."
```

## 출력

러너는 [`output.schema.json`](output.schema.json)에 맞는 JSON을 검증해 출력하며 `query`, `devicePlatform`, `exitCountry`가 실제 실행 입력과 연결된 폰 정보와 일치하는지 확인합니다. 실제 Android 폰에서 수집한 결과는 [`sample-output.json`](sample-output.json)에서 확인할 수 있습니다(`query: "Nintendo Switch OLED Japan"`, `exitCountry: "us"`, `surface: "mobile_web"` 자동 전환, 비광고 매물 5건의 USD 가격, 배송비, 상태, 판매자 위치, 구매 방식, URL 포함).

## 읽기 전용 및 준수 규칙

- 비교 실행 중에는 로그인, 입찰, 구매, 장바구니 담기, 판매자 메시지 전송을 하지 마세요.
- CAPTCHA나 인증 벽을 해결하거나 우회하려 시도하지 말고 `blocked`로 안전하게 반환하세요.
- 합법적인 해외 가격, 통화, 배송비 리서치 용도로만 사용하세요.
