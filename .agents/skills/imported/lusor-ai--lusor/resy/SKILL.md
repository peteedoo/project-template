---
name: resy
description: Browse restaurants, switch cities, filter party size, date and meal period, read venue details, and inspect pre-booking cancellation policies on the Resy Android app without confirming a reservation.
keywords: [resy, restaurant, dining, reservation, table, availability, city, party size, booking]
platform: android
app_package: com.resy.android
author: clarity-digital-development
---

# Resy (Android)

Read-only restaurant discovery, availability lookup, and pre-booking inspection on `com.resy.android`.

## Launch and signed-out onboarding

After opening `com.resy.android` on a fresh session, dismiss up to five overlays in order:

1. Notification permission dialog: tap `Don't allow` (or `Allow`).
2. Phone sign-in sheet (`com.resy.android:id/phone_input_bottom_sheet`): tap the `close` button (`phone_tap({desc: "close"})`) to browse signed out.
3. Location permission dialog: tap `Don't allow` (or `While using the app`).
4. American Express promo overlay (`Not a Card Member?`): tap by resource ID (`phone_tap({res: "com.resy.android:id/close"})`).
5. Location fallback dialog (`drop you in New York`): tap by text (`phone_tap({text: "OK"})`).

When signed out, Resy re-opens the American Express promo overlay (`com.resy.android:id/close`) after almost every query change (applying party, date, or time filters, switching cities, or clearing a search). Dismiss it immediately with `phone_tap({res: "com.resy.android:id/close"})` before interacting with results.

## Reading restaurant lists

Use `phone_read` instead of interactive-only snapshots on the discovery feed (`venue_list_recycler_view`). Interactive-only snapshots render venue cards as unlabeled `view` wrappers and omit restaurant names, ratings, review counts, cuisine, price tier, neighborhood, and seating labels (`TABLE`, `DINING ROOM`, `BAR & LOUNGE`, `TEPPANYAKI`, `Notify`).

## Filtering by party size, date and time window

1. Tap the top query pill (`com.resy.android:id/queryViewSelectionView`, showing party size, date, and time window such as `2`, `Today`, `Now`).
2. Select party size from `partySizeRecyclerView` (tap the number, e.g. `4`).
3. Select the day from `daySelectorRecyclerView` (`Today`, `Tomorrow`, or a listed date) by text (`phone_tap({text: "Tomorrow"})`).
4. Select the meal window from `filterSelectorRecyclerView` (`Now`, `Early`, `Prime`, `Late`) by text (`phone_tap({text: "Prime"})`).
5. Tap `Search` by text (`phone_tap({text: "Search"})`) to apply. Dismiss `com.resy.android:id/close` if the promo overlay appears.

Use text or resource ID selectors rather than chaining cached snapshot refs across taps, because each selection invalidates the previous snapshot sequence. Note that `Prime` may still display earlier slots first in a venue's horizontal slot row; scroll the row or open the venue card to inspect later times.

## Switching cities

City selection is inside Search, not the side menu. Do not tap the `menu` icon while signed out; it re-opens `com.resy.android:id/phone_input_bottom_sheet` instead of a city drawer.

1. Tap the search icon by description (`phone_tap({desc: "search"})`) on the discovery top bar.
2. Tap the second input (`com.resy.android:id/locationSearch`, placeholder like `Try "Charleston"`).
3. Select a city from the `POPULAR CITIES` list directly by text (`phone_tap({text: "Chicago"})`, or `Boston`, `Miami`, `Austin`, `Seattle`, `New York`).
4. Dismiss `com.resy.android:id/close` if the promo overlay appears, then verify the city label above `venue_list_recycler_view`.

Note: on Android 15, typing into `com.resy.android:id/keywordSearch` can be dropped even while the field appears focused. Prefer city selection from `POPULAR CITIES` and browsing `venue_list_recycler_view` rather than relying on free-text keyword typing.

## Reading a venue detail page

Opening a venue card displays an animating hero banner that can cause `uiautomator dump` (`phone_read` or `phone_snapshot`) to hang for about 23 seconds and fail with `could not get idle state`.

1. Tap the venue card container from `phone_read`.
2. Immediately scroll down once (`phone_scroll({direction: "down"})`) before calling `phone_read`. Scrolling past the top hero banner unblocks the UI tree dump in under 3 seconds.
3. Read the venue description, address (`com.resy.android:id/venueAddress`), party and date header (`participants`, `date`), and available time slots.

The underlying discovery list stays mounted below the venue detail fragment in the accessibility tree. When tapping a time slot or `back`, choose the first matching element in the venue section or press hardware back.

## Pre-booking inspection and safety gate

Tapping an available time slot opens the `COMPLETE YOUR ORDER` screen showing the restaurant name, date, time, guest count, seating area, per-person deposit, and full cancellation policy.

- Stop on `COMPLETE YOUR ORDER` and report the reservation summary and cancellation fee terms to the user.
- Never tap `RESERVE NOW` (`com.resy.android:id/reserveBG`), enter phone numbers, or submit payment details without explicit user confirmation.
