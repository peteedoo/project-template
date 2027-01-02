---
name: ebay-cross-border-listings
description: "Compare cross-border eBay listings, prices, currencies, shipping costs, and seller locations on a real Android or iPhone device using the eBay app or a mobile web fallback."
capabilities: [read]
keywords: [ebay, cross-border, ecommerce, pricing, shipping, listings, marketplace, geo-routing]
platform: [android, ios]
---

# eBay cross-border listings

Search eBay on a real Android or iPhone device and compare cross-border listings in structured JSON, capturing item title, price, 3-letter ISO currency code, shipping cost, condition, seller location, and buying format. The Kit checks the native eBay app first and falls back to mobile Chrome or Safari when the app is unavailable.

## Capabilities and pause gates

- **Capabilities:** `read`
- **Optional regional exit country:** Set `LUSOR_EXIT_COUNTRY` to configure a rotating residential or mobile carrier IP exit location via `setInternetLocation` before checking regional shipping and currency display. Leave `LUSOR_EXIT_COUNTRY` unset when using an already-attached Persistent IP on an eligible Cloud Android plan (calling `setInternetLocation` returns HTTP 409 `persistent_ip_active` while a Persistent IP is active, and the runner never detaches an existing Persistent IP) or to keep the phone's current network unchanged.
- **Pause gate:** Read-only. Never signs in, bids, taps Buy It Now, adds to cart, watches items, messages sellers, or attempts to solve CAPTCHAs. If a login wall or verification challenge blocks results, the runner records `login_required` or `blocked` cleanly.

## Inputs

| Environment variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `LUSOR_API_KEY` | Yes (Cloud) | | Lusor API key from the workspace sidebar |
| `LUSOR_DEVICE_ID` | No | First connected phone | Target phone id or unique prefix |
| `SEARCH_QUERY` | No | `Nintendo Switch OLED Japan` | Cross-border product search query |
| `MAX_LISTINGS` | No | `5` | Maximum listings to return (integer 1 to 10) |
| `LUSOR_EXIT_COUNTRY` | No | Current phone network | Optional 2-letter ISO country code (for example `us`, `gb`, `jp`) for rotating residential or mobile carrier IP routing via `setInternetLocation`; leave unset when using an attached Persistent IP |
| `MAX_CREDITS` | No | `250` | Credit cap passed to `lusor.agent()` |

## Run it on Lusor Cloud

```bash
npm install
LUSOR_API_KEY="lusor_..." SEARCH_QUERY="Nintendo Switch OLED Japan" MAX_LISTINGS=5 npm start
```

Check regional currency and shipping from another country:

```bash
LUSOR_API_KEY="lusor_..." LUSOR_EXIT_COUNTRY="jp" SEARCH_QUERY="Nintendo Switch OLED Japan" npm start
```

Typecheck the runner:

```bash
npm run typecheck
```

## Run it locally without a Lusor Cloud account

You can run the same cross-border listing check on a phone you own with `npx lusor-ai` and your own model key. Local phone control works with Android over Wi-Fi (`adb connect` and Wireless Debugging), USB `adb`, and Android Emulators, and with iPhone through a Mac with Xcode running WebDriverAgent over an isolated tunnel (`--wda-url`), USB `iproxy`, or iOS Simulators.

```bash
npx lusor-ai interact https://www.ebay.com/ --prompt "Search for 'Nintendo Switch OLED Japan' and list the top 5 non-sponsored listings with title, price, currency, shipping, condition, seller location, and buying format. Do not sign in, bid, or buy."
```

## Output

The runner validates and prints JSON matching [`output.schema.json`](output.schema.json) and enforces that `query`, `devicePlatform`, and `exitCountry` match the runner's inputs and connected phone. See [`sample-output.json`](sample-output.json) for a verified real-phone Android capture (`query: "Nintendo Switch OLED Japan"`, `exitCountry: "us"`, clean fallback to `surface: "mobile_web"`, and 5 non-sponsored listings with USD pricing, delivery costs, condition, seller location, buying format, and URLs).

## Read-only and compliance rules

- Never sign in, bid, buy, add to cart, or message sellers during a comparison run.
- Never attempt to solve or bypass a CAPTCHA or verification wall. Return `blocked` cleanly.
- Use this Kit only for legitimate cross-border price, currency, and shipping research.
