---
name: zomato
description: Browse Zomato on Android to search dishes, explore food categories, and filter restaurant results. Use for read-only restaurant discovery.
keywords: [zomato, food delivery, restaurants, dishes, search, biryani, filters]
platform: android
app_package: com.application.zomato
author: 123-Amir
---

# Zomato

## Search and categories
- The home search hint changes over time. Prefix and full-hint text selectors both failed on the observed run. After a fresh hybrid read, tap the visible search field as a visual fallback. The opened page exposes a focused `Type to search restaurants or dishes` input. Type a dish or restaurant and press Enter to view results.
- Use the home category labels, such as `Biryani`, to browse that category. The label can occur more than once, and a text selector may be ambiguous. Check a fresh hybrid read and choose the visible category occurrence, then verify the result list.
- `Near & Fast` is a result chip. Tapping it updates the list; tapping it again restored the earlier list in the observed run. The label can match several elements, so identify the filter-chip occurrence from a fresh hybrid read. The accessibility tree did not clearly mark its selected state, so verify by reading the results.

## UI tree reliability and safety
- On the observed phone, the initial snapshot exposed only two nodes despite a fully rendered home screen. A hybrid read later returned useful labels, but accessibility dumps intermittently failed with `uiautomator dump did not emit XML hierarchy: Killed`. Retry a hybrid read and use fresh refs after every screen change.
- A welcome panel for the food ordering assistant can cover home content. Dismiss it with its visible close control only when it blocks the requested navigation.
- If reopening the app shows a location-permission or saved-address prompt, do not enable location or choose an address without explicit user approval. The picker can expose saved delivery details, so avoid reading or repeating them.
- Keep browsing read only. Do not add items to a cart, place or pay for an order, or change a delivery address without asking the user first. Do not repeat saved location or account details in reports.
