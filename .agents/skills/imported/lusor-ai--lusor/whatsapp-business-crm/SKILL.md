---
name: whatsapp-business-crm
description: "Triage unread customer conversations in WhatsApp Business on a real Android or iPhone device and draft structured follow-up replies for human review without sending messages."
capabilities: [read, act]
keywords: [whatsapp, whatsapp-business, crm, customer-support, follow-up, triage, pause-gate]
platform: [android, ios]
---

# WhatsApp Business CRM

Inspect unread customer conversations in WhatsApp Business on a real Android or iPhone device, classify each customer inquiry by intent and priority, and return proposed follow-up reply drafts in structured JSON for human review. The Kit never sends messages without explicit human approval (`messagesSent: 0`), and handles signed-out or uninstalled devices honestly via `login_required` or `app_not_installed` without fabricating chats.

## Capabilities and pause gates

- **Capabilities:** `read`, `act`
- **Pause gate:** Mandatory human review before sending any message. The schema requires `messagesSent: 0`, and the runner rejects any response that reports sent messages. Never taps Send, deletes or archives chats, registers a phone number, or requests SMS verification codes automatically.
- **Persistent sessions and regional routing:** Run on a phone already paired to your WhatsApp Business account under **Phones**. For regional network consistency across Cloud runs, Lusor Internet supports a rotating residential or mobile carrier IP, or a Persistent IP on eligible Cloud Android plans. Keep any supporting credentials in workspace Vault rather than prompts or source files.

## Inputs

| Environment variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `LUSOR_API_KEY` | Yes (Cloud) | | Lusor API key from the workspace sidebar |
| `LUSOR_DEVICE_ID` | No | First connected phone | Target phone id or unique prefix |
| `MAX_CHATS` | No | `5` | Maximum unread customer threads to inspect (integer 1 to 20) |
| `REPLY_TONE` | No | `concise_helpful` | Draft tone: `concise_helpful`, `formal`, or `friendly` |
| `MAX_CREDITS` | No | `250` | Credit cap passed to `lusor.agent()` |

## Run it on Lusor Cloud

```bash
npm install
LUSOR_API_KEY="lusor_..." MAX_CHATS=5 REPLY_TONE="concise_helpful" npm start
```

Typecheck the runner:

```bash
npm run typecheck
```

## Run it locally without a Lusor Cloud account

You can run the same unread-chat triage and draft preparation flow on a phone you own with `npx lusor-ai` and your own model key. Local phone control works with Android over Wi-Fi (`adb connect` and Wireless Debugging), USB `adb`, and Android Emulators, and with iPhone through a Mac with Xcode running WebDriverAgent over an isolated tunnel (`--wda-url`), USB `iproxy`, or iOS Simulators.

```bash
npx lusor-ai interact app://com.whatsapp.w4b --prompt "If WhatsApp Business is not installed or is signed out, stop and report app_not_installed or login_required. Otherwise inspect up to 5 unread customer chats and return structured follow-up drafts without sending any message."
```

## Output

The runner validates and prints JSON matching [`output.schema.json`](output.schema.json) and enforces that `devicePlatform` and `replyTone` match the runner's inputs and connected phone. See [`sample-output.json`](sample-output.json) for a verified real-phone Android capture (`status: "app_not_installed"`, `unreadChatsInspected: 0`, `messagesSent: 0`, `sendGateStatus: "not_reached"`, stopping cleanly when `com.whatsapp.w4b` is absent).

## Pause gate and compliance rules

- Never send messages, tap Send, archive, block, or delete customer chats without explicit human approval.
- Escalate refunds, payment disputes, sensitive account changes, and ambiguous customer requests with `needsHumanEscalation: true`.
- Never use this Kit for unsolicited bulk messaging, impersonation, or fraudulent outreach.
