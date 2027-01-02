---
name: whatsapp-business-crm
description: "실제 Android 또는 iPhone의 WhatsApp Business에서 읽지 않은 고객 대화를 분류하고 사람이 검토할 후속 답변 초안을 구조화된 JSON으로 생성합니다. 승인 없이 메시지를 보내지 않습니다."
capabilities: [read, act]
keywords: [whatsapp, whatsapp-business, crm, customer-support, follow-up, triage, pause-gate, 고객응대]
platform: [android, ios]
---

# WhatsApp Business CRM 후속 응대

실제 Android 또는 iPhone의 WhatsApp Business에서 읽지 않은 고객 대화를 확인하고, 문의 의도와 우선순위를 분류한 뒤 사람이 검토할 수 있는 후속 답변 초안을 구조화된 JSON으로 반환합니다. 명시적 승인 없이 어떤 메시지도 전송하지 않으며(`messagesSent: 0`), 앱이 설치되지 않았거나 로그아웃된 상태에서는 대화를 지어내지 않고 `app_not_installed` 또는 `login_required`를 그대로 반환합니다.

## 권한과 멈추는 조건

- **권한:** `read`, `act`
- **멈추는 조건:** 메시지 발송 전 사람 검토 필수. 스키마는 `messagesSent: 0`을 강제하며 러너는 전송이 기록된 응답을 거부합니다. 전송 버튼을 누르거나 대화를 보관 또는 삭제하지 않으며, 전화번호 등록이나 SMS 인증 코드 요청을 자동으로 실행하지 않습니다.
- **로그인 세션 유지 및 네트워크 일관성:** **Phones**에서 WhatsApp Business 계정이 이미 연결된 폰에서 실행하세요. 클라우드 실행 시 지역 네트워크 일관성이 필요하면 Lusor Internet의 순환 주거용 또는 모바일 통신사 IP, 혹은 지원되는 Cloud Android 플랜의 영구 IP(Persistent IP)를 사용할 수 있습니다. 보조 자격 증명은 프롬프트나 코드 대신 워크스페이스 Vault에 보관하세요.

## 입력값

| 환경 변수 | 필수 여부 | 기본값 | 용도 |
| --- | --- | --- | --- |
| `LUSOR_API_KEY` | 예 (Cloud) | | 워크스페이스 사이드바에서 발급한 Lusor API 키 |
| `LUSOR_DEVICE_ID` | 아니요 | 첫 번째 연결된 폰 | 대상 폰 ID 또는 고유 접두사 |
| `MAX_CHATS` | 아니요 | `5` | 확인할 최대 미확인 고객 대화 수 (1~20 정수) |
| `REPLY_TONE` | 아니요 | `concise_helpful` | 답변 초안 어조 (`concise_helpful`, `formal`, `friendly`) |
| `MAX_CREDITS` | 아니요 | `250` | `lusor.agent()`에 전달하는 크레딧 상한 |

## Lusor Cloud에서 실행하기

```bash
npm install
LUSOR_API_KEY="lusor_..." MAX_CHATS=5 REPLY_TONE="concise_helpful" npm start
```

러너 타입 검사:

```bash
npm run typecheck
```

## Lusor Cloud 계정 없이 로컬에서 실행하기

본인 모델 키와 `npx lusor-ai`를 사용해 본인 폰에서 동일한 미확인 대화 분류 및 초안 작성 흐름을 실행할 수 있습니다. 로컬 폰 제어는 Android에서 Wi-Fi(`adb connect` 및 무선 디버깅), USB `adb`, Android 에뮬레이터로 동작하며, iPhone에서는 Mac의 Xcode로 실행하는 WebDriverAgent를 격리 터널(`--wda-url`), USB `iproxy`, iOS 시뮬레이터로 연결해 동작합니다.

```bash
npx lusor-ai interact app://com.whatsapp.w4b --prompt "If WhatsApp Business is not installed or is signed out, stop and report app_not_installed or login_required. Otherwise inspect up to 5 unread customer chats and return structured follow-up drafts without sending any message."
```

## 출력

러너는 [`output.schema.json`](output.schema.json)에 맞는 JSON을 검증해 출력하며 `devicePlatform`과 `replyTone`이 실제 실행 입력과 연결된 폰 플랫폼과 일치하는지 확인합니다. 실제 Android 폰에서 수집한 결과는 [`sample-output.json`](sample-output.json)에서 확인할 수 있습니다(`status: "app_not_installed"`, `unreadChatsInspected: 0`, `messagesSent: 0`, `sendGateStatus: "not_reached"`, `com.whatsapp.w4b` 미설치 상태에서 안전하게 중단됨).

## 멈춤 조건 및 준수 규칙

- 사람의 명시적 승인 없이 메시지를 전송하거나 대화를 보관, 차단, 삭제하지 마세요.
- 환불, 결제 분쟁, 민감한 계정 변경, 모호한 고객 요청은 `needsHumanEscalation: true`로 표시해 담당자에게 에스컬레이션하세요.
- 원치 않는 대량 발송, 사칭, 부정 행위 용도로 사용하지 마세요.
