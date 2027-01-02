---
name: instagram-trial-reels
description: "Research topic Reels and prepare an Instagram Trial Reels draft on a real Android or iPhone device, stopping at a mandatory pause gate before tapping Share or Publish."
capabilities: [read, act]
keywords: [instagram, reels, trial-reels, social-growth, creator, draft, pause-gate]
platform: [android, ios]
---

# Instagram Trial Reels

Research reference Reels for a topic and prepare a Trial Reels draft in the native Instagram app on a real Android or iPhone device. The Kit enforces a strict pause gate: it checks Trial Reels toggle availability and prepares the caption, then stops before tapping Share or Publish (`published: false`). When Instagram is signed out or not installed, the runner returns `login_required` or `app_not_installed` honestly without signing in or fabricating output.

## Capabilities and pause gates

- **Capabilities:** `read`, `act`
- **Pause gate:** Mandatory stop before publishing. The schema requires `published: false`, and the runner rejects any response that violates the pause gate. Never taps Share, Publish, Post, Follow, Like, Comment, or Send DM without explicit human approval.
- **Persistent sessions and regional routing:** Run on a phone you already signed into under **Phones**. Set `LUSOR_EXIT_COUNTRY` only to configure a rotating residential or mobile carrier IP exit location via `setInternetLocation`. Leave `LUSOR_EXIT_COUNTRY` unset when using an already-attached Persistent IP on an eligible Cloud Android plan (calling `setInternetLocation` returns HTTP 409 `persistent_ip_active` while a Persistent IP is active, and the runner never detaches an existing Persistent IP). Keep credentials in workspace Vault if you extend the Kit for sign-in; never place passwords in prompts or source files.

## Inputs

| Environment variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `LUSOR_API_KEY` | Yes (Cloud) | | Lusor API key from the workspace sidebar |
| `LUSOR_DEVICE_ID` | No | First connected phone | Target phone id or unique prefix |
| `TOPIC` | No | `mobile app workflow demo` | Topic to research before drafting a Trial Reel |
| `MODE` | No | `research_and_draft` | Workflow mode: `research_only` or `research_and_draft` |
| `DRAFT_CAPTION` | No | `Testing a short workflow walkthrough as a Trial Reel before sharing to the main feed.` | Caption prepared in the Reel composer when signed in |
| `LUSOR_EXIT_COUNTRY` | No | Current phone network | Optional 2-letter ISO country code for rotating residential or mobile carrier IP routing via `setInternetLocation`; leave unset when using an attached Persistent IP |
| `MAX_CREDITS` | No | `250` | Credit cap passed to `lusor.agent()` |

## Run it on Lusor Cloud

```bash
npm install
LUSOR_API_KEY="lusor_..." TOPIC="mobile app workflow demo" MODE="research_and_draft" npm start
```

Typecheck the runner:

```bash
npm run typecheck
```

## Run it locally without a Lusor Cloud account

You can run the same research and draft preparation flow on a phone you own with `npx lusor-ai` and your own model key. Local phone control works with Android over Wi-Fi (`adb connect` and Wireless Debugging), USB `adb`, and Android Emulators, and with iPhone through a Mac with Xcode running WebDriverAgent over an isolated tunnel (`--wda-url`), USB `iproxy`, or iOS Simulators.

```bash
npx lusor-ai interact app://instagram --prompt "If Instagram is signed out, stop and report login_required. If signed in, research 3 Reels for 'mobile app workflow demo' and check Trial Reels draft readiness without tapping Share or Publish."
```

## Output

The runner validates and prints JSON matching [`output.schema.json`](output.schema.json) and enforces that `topic`, `mode`, and `devicePlatform` match the runner's inputs and connected phone. See [`sample-output.json`](sample-output.json) for a verified real-phone Android capture (`status: "login_required"`, `published: false`, `publishGateStatus: "not_reached"`, stopping immediately at Instagram's logged-out welcome screen without signing in).

## Pause gate and compliance rules

- Never tap Share, Publish, Post, Follow, Like, Comment, or Send DM unless a human explicitly approves the action.
- Never sign in, create accounts, or bypass verification checkpoints automatically inside this Kit.
- Never use this Kit for spam, fake engagement, impersonation, or fraudulent activity.
