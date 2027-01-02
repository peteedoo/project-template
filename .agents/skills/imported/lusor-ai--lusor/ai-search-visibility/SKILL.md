---
name: ai-search-visibility
description: "Check how a brand appears and gets cited across mobile AI search engines on a real Android or iPhone browser, returning structured JSON with status, mention flag, rank, cited URLs, and mentioned brands."
capabilities: [read]
keywords: [aeo, ai-search, visibility, citations, perplexity, google-mobile, chatgpt, claude, mobile, seo]
platform: [android, ios]
---

# AI search visibility

Check how a target brand appears in mobile AI search answers on a real Android or iPhone browser. The Kit queries requested engines (`perplexity`, `google_mobile`, `chatgpt_web`, `claude`) in order, records whether the target brand is mentioned and ranked, extracts cited URLs and mentioned brands, and returns validated JSON.

## Capabilities and pause gates

- **Capabilities:** `read`
- **Pause gate:** Read-only. Never signs in, creates accounts, enters credentials, posts, buys, or fights login walls or CAPTCHA challenges. If an engine gates access behind login or a verification challenge, the runner records `login_required` or `blocked` cleanly and moves to the next engine.

## Inputs

| Environment variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `LUSOR_API_KEY` | Yes (Cloud) | | Lusor API key from the workspace sidebar |
| `LUSOR_DEVICE_ID` | No | First connected phone | Target phone id or unique prefix |
| `QUERY` | No | `best mobile use agent` | Search prompt sent to each AI search engine |
| `TARGET_BRAND` | No | `Lusor` | Brand name to check for mentions and rank |
| `ENGINES` | No | `perplexity,google_mobile,chatgpt_web` | Comma-separated engines from `perplexity`, `google_mobile`, `chatgpt_web`, `claude` |
| `MAX_CREDITS` | No | `250` | Credit cap passed to `lusor.agent()` |

## Run it on Lusor Cloud

```bash
npm install
LUSOR_API_KEY="lusor_..." QUERY="best mobile use agent" TARGET_BRAND="Lusor" ENGINES="perplexity,google_mobile" npm start
```

Typecheck the runner:

```bash
npm run typecheck
```

## Run it locally without a Lusor Cloud account

You can run the same mobile browser visibility check on a phone you own with `npx lusor-ai` and your own model key. Local phone control works with Android over Wi-Fi (`adb connect` and Wireless Debugging), USB `adb`, and Android Emulators, and with iPhone through a Mac running WebDriverAgent over an isolated tunnel (`--wda-url`), USB `iproxy`, or iOS Simulators.

```bash
npx lusor-ai interact https://www.perplexity.ai/ --prompt "Search for 'best mobile use agent', read whether Lusor is mentioned or ranked, and list the cited URLs and mentioned brands. Do not sign in or try to solve CAPTCHAs."
```

## Output

The runner validates and prints JSON matching [`output.schema.json`](output.schema.json). See [`sample-output.json`](sample-output.json) for a verified real-phone Android run (`query: "best mobile use agent"`, `targetBrand: "Lusor"`, `perplexity` cleanly returning `login_required` without signing in, and `google_mobile` returning `completed` with the Google Mobile AI Overview summary, 6 cited URLs, and 9 mentioned brands).

## Read-only rules

- Never sign in, create an account, or enter credentials on any engine.
- Never attempt to solve or bypass a CAPTCHA or anti-bot gate. Mark that engine `blocked` and continue.
- Never post, save threads, follow links to checkout pages, or perform write actions.
