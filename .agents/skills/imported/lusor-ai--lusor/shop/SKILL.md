---
name: shop
description: Search products, apply sale, color and price filters, verify real in-stock variant prices and sizes, and read merchant return or shipping policies in the Shop Android app without adding to cart or checking out.
keywords: [shop, shopify, shopping, search, filters, variants, sizes, price, shipping, returns]
platform: android
app_package: com.shopify.arrive
author: tamatar-23
---

# Shop on Android

Open `com.shopify.arrive`. Treat account details shown in the Home header (`Account` email) and any postal code or address under `Ship to` as private data, never repeat them in replies, and stop immediately at sign-in (`shop.app` Chrome Custom Tab), verification, or permission prompts.

## Reading screens cleanly

- Prefer `read` over interactive-only snapshots. Shop wraps most labels in sibling or child text nodes next to unlabeled `view`, `button`, `input`, or `checkbox` containers, so interactive-only snapshots emit unlabeled refs across Home, Search, and Filter sheets.
- On the signed-out launch screen, the animated product collage shifts bounds between turns and invalidates sequence-pinned refs. Tap `Get Started` using a text selector if prompted, then stop for the user at the `shop.app` Chrome Custom Tab sign-in screen. If the launch screen shows `Skip` at the top right (description `Skip Get Started`), it opens Home without signing in. Search, filters, product pages, reviews and policies work signed out.

## Search and safe card taps

- On Home, tap the `Search` text label or the `input` ref directly before `Search`, then type and submit the query directly without taking an exploratory Home screenshot.
- On search result cards, each card exposes two unlabeled `button` controls: the first `button` (near the image and discount badge, above the merchant name) is the Heart / Save toggle. Never tap that first `button`. Open a product by tapping its title text or the card `button` appearing after the price lines.
- Search cards print the sale price first and the crossed-out compare-at price second with no strikethrough label. Confirm discounted and compare-at prices on the product page, where the `discounted from` phrasing is explicit.
- Search results display localized currency (for example `Prices in INR`), while individual merchant product pages may switch to the merchant's native currency (for example `EUR`). Report both currencies when they differ.

## Filters and price ceilings

- Do not tap `Filter` using a text selector; the filter icon stores `Filter` in its content description, not text. Tap it with a description selector (`Filter`) or the `view` ref directly before `Filter`.
- Inside the Filter sheet, `In-stock` is enabled by default. Toggle `On sale` using a text selector or its adjacent ref, and toggle `Color` checkboxes using a description selector or the adjacent checkbox ref (color swatch names are stored in content description, not text). Each toggle updates `[checked]` state and invalidates prior snapshot refs, so refresh or use selectors between toggles before tapping `Done`.
- After applying Filter-sheet selections, Shop displays no numeric count badge on the Filter button. Verify activation by checking that the `Filter` `view` is `[checked]` (visually solid black) while adjacent unselected pills update to category suggestions.
- The `Price` pill opens four preset range pills (all initially `[checked]`) and a dual-thumb range slider with no numeric text field. To set a custom ceiling in one drag, take one screenshot (or inspect slider bounds) and drag the right (`Max`) thumb horizontally to slightly below `target / max` along the track. Avoid micro-drags shorter than roughly 40 px (Android touch slop ignores them); as soon as `read` confirms a ceiling at or below the requested limit, tap `Done` immediately.
- Filter-sheet sizes use US sizing (`US 4` to `US 14`), whereas product pages may list UK or merchant-specific sizes. Always verify the exact size system on the product page.
- To leave a sheet without applying changes, tap `Close` at its top right. Never tap `Close sheet`: its frame covers the whole screen, so a tap on it lands inside the sheet and can switch on a filter there. Nothing is applied until `Done`.
- When a preset price range is enough, tap it and then `Done`. The `Price` pill is then labelled `$`, so a text selector for `Price` no longer finds it. Skip the very long `Ships to` country list at the end of the Filter sheet unless the user asks about it.
- A price range can change the price printed on a result card, because the card may switch to the cheaper size that fits the range. The product can still have sizes above the ceiling. Never report a card price as the price of a size the user asked for. Open the product, select that size and read the price again.

## Product variants and sold-out traps

- Sold-out sizes (visually struck through) are not marked `[disabled]` or `Sold out` in the accessibility tree; they appear identical to available `radio` controls.
- Do not run a full scroll down to check `Add to cart` vs `Sold out`, because a full scroll moves the size radios off screen. Check stock while staying at the top of the product page either by taking one screenshot of the size grid (struck-through pills are sold out) or by tapping the target size radio and reading the updated screen: a sold-out selection prints `Sold out`, drops compare-at and discount lines (shifting subsequent ref numbers down by 1), and marks Quantity `Increment` as `[disabled]`.
- Always re-read fresh refs after any variant tap, and restore the starting size if you changed it only to verify availability.
- When `Add to cart` is partly hidden behind the bottom navigation bar, it can appear as a wide `button` with no name below Quantity. Do not tap a wide unnamed button there, and do not tap the navigation bar by coordinates on a product page.

## Lowest rated reviews

- Tap the star rating under the product title to open all reviews without scrolling down the page. Read the breakdown first (for example `0% of reviews were 1 star`) to learn the lowest rating that exists. Several reviews can share the lowest rating, so sort before you answer unless every review is already on screen.
- To sort, tap the `Filters` icon above the reviews with a description selector, then `Sort by`, `Rating: Low → High` and `Done`. The icon scrolls away with the page, so scroll up if it is missing.
- Report every review that shares the lowest rating, with the star rating. The lowest one can still be 4 stars. Leave out reviewer names and never tap `Helpful`.

## Delivery, returns and policy WebViews

- Scroll down once from the top of a product page and run `read` before scrolling again; external-storefront product pages omit `Highlights` and in-app purchase buttons, so two blind scrolls overshoot `Delivery & Returns`. On full in-app listings, scroll down a second time to reach `Delivery & Returns`, which shows `Ship to`, shipping summary (such as `Shipping calculated at checkout` or `Add address`), `Return policy`, `Shipping policy`, and `Open storefront webview`.
- Some products are external-storefront listings showing `Open storefront webview` and `Excluded from Shop promotions` with no in-app `Add to cart` or `Buy now` buttons.
- Tapping `Return policy` (`Refund policy`) or `Shipping policy` opens an asynchronously loaded WebView (`[disabled]` spinner plus an empty `view` for roughly 3 to 5 seconds). Wait 4 to 5 seconds before running `read` (and re-read once if the `[disabled]` spinner is still shown); take a screenshot fallback only if the body remains blank after waiting. If a policy view displays `Whoops! Something has gone wrong`, report the in-app load error honestly and navigate back.

## Ask before acting

- Always ask the user before tapping `Add to cart`, `Buy now`, Shop Pay checkout, `Save` or Heart toggles, `Follow`, `Share Product`, `Open storefront webview` checkout flows, or editing `Account`, `Ship to`, or notification settings.
- Stop immediately and report if any cart count or saved-item state changes unexpectedly.
