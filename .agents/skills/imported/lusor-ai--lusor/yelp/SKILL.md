---
name: yelp
description: Search Yelp on Android, set a search location, read result cards, open a business page, switch between Menu, Info and Reviews, apply price and open time filters, and switch between list and map results. Use for finding a business, comparing branches, reading ratings, review counts, hours or address, or browsing nearby results. Read only. Never signs in, orders, books, calls, writes reviews or changes account settings.
keywords: [yelp, restaurants, reviews, rating, price, hours, address, map, filters, search, coffee, nearby]
platform: android
app_package: com.yelp.android
---

# Yelp

## Opening
- Open with `phone_open({app: "com.yelp.android"})`.
- Stay signed out. On the sign in screen, tap **Skip**.

## First launch
- On a clean install Android shows a system dialog "Allow Yelp to send you notifications?" before Yelp opens. Tap **Don’t allow** using the exact label, which has a curly apostrophe. The dialog is a system window, so a selector for Yelp elements fails until it is closed.
- In Yelp 26.50 the first screen is **Welcome to Yelp** with Continue with Google, an email input, Sign in with passkey, the terms line and a **Skip** button. Older builds may show a location explainer and location permission prompt first. Decline those with the exact label on screen, then tap **Skip**.
- Home then shows the quick category shortcuts (Restaurants, Auto Repair, Movers, Plumbers, Cleaning, More), a search bar whose prompt rotates, and the bottom tabs Search, Projects, Assistant, My Lists and Me.

## Searching for a business or category
1. Tap the search bar by resource ID `HomeSearchBar`.
2. The search screen has two inputs: the query input `SearchTermInput`, which is focused, and the location input `LocationTermInput`, which defaults to Current Location.
3. Type the query in the focused query field with `phone_type`.
4. For a named city, tap `LocationTermInput`, type the city, and wait for suggestions. The typed city matches both the input and the suggestion, so a text tap fails as ambiguous. Tap the suggestion by resource ID `SuggestItemTitle<City>` or by snapshot ref instead.
5. Choosing a location runs the search. With Current Location selected, no suggestion pick is needed.

## Search results
- Results open in a split view with a map above and a result sheet below.
- The map pins are exposed as view nodes and carry business names, but they are all flagged as occluded. Do not read map pins as the result list.
- The list and map toggle is an image. Match it by content description, not text: **Change to list view** when the map is open, **Change to map view** when the list is open.
- Above **All Results** there can be a **Sponsored Result** card. Skip it unless the task asks for the first card of any kind.
- Numbered rows under All Results read like "1. Sightglass Coffee", followed by the star line, the numeric rating and review count such as "4.0 (2.2k reviews)", the neighborhood and price such as "SoMa • $$", a status line such as "Closed until 8:00 AM", "Closes in 14 min" or "Open until 8:00 PM", and a review snippet.
- Wait for the sheet to settle after a scroll before reading. Rows recycle and refs change between snapshots.

## Filters
- The quick filter bar is a horizontal strip of chips under the results, including Open Now, Price and Offers Delivery, with a summary chip that reads "See all filters" or "N filters selected - See all filters".
- Do not tap the container resource `com.yelp.android:id/search_tag_filters`. On Yelp 26.50 a tap on the container applies the first quick chip (for example "Open at 3:46 pm") instead of opening all filters.
- The summary chip is matched by content description, not text. Use `phone_tap({desc: "See all filters"})` or `phone_tap({desc: "1 filter selected - See all filters"})`. A text selector for the same string fails.
- The Filters sheet has Price ($ to $$$$), Popular options, Sort and the buttons **RESET**, **CANCEL** and **SEARCH**. Tap the option labels, then tap **SEARCH** to apply. There is no apply button with another name.
- Quote a price label in the shell: an unquoted `$$` is expanded by the shell before phone-cli sees it.
- After applying, the summary chip counts the filters and a chip shows the active value, for example "Open at 3:46 pm" with lowercase pm. Report the status line from each row, not the filter label.

## Business page
- Tap a numbered row by its full text, for example "1. Sightglass Coffee". If the same business appears twice, pick the row that lists the branch the task names.
- The header shows the business name, the exact rating and review count such as "4.0 (2,239 reviews)", the price and category line such as "$$ • Coffee Roasteries", and a status line with hours and **See hours**. The list card rounds the count ("2.2k reviews"), the business page shows the exact number. Report the exact one.
- Tabs under the header are Menu, Ask, Info, Reviews and More like this. Menu is selected by default. These tabs stay sticky at the bottom of the screen while you scroll.
- A scrolling screenshot or a read after a scroll can show the **Ask Yelp Assistant** input with suggestion pills and the sticky buttons Order, Ask, Website and Call. These are not part of the business details.
- Tap the Info tab with text "Info". When both the Info section heading and the tab are visible, the text match is ambiguous and the tap fails. Use a snapshot ref in that case.
- The Info tab shows Website, Call, Get directions, the full address and city, and blocks such as Accessibility and Payments. Read the address from the address row, for example "270 Seventh St SoMa San Francisco, CA 94103".
- The Menu tab shows See full menu and a Popular Drinks or Popular Dishes carousel. On Yelp 26.50 the carousel rows are unlabeled view nodes with no dish name in the tree. Do not invent dish names from it.

## Safety and permissions
- Keep the task read only: search, filter, open pages and read values.
- Never tap Order, Call, Website, Get directions, Save, Add review, a vote or a recommendation button unless the task asks for it. Directions opens another app; ask first.
- Never sign in, type a phone number, email address or password, change location or notification settings, or tap **Yes** and **No** under "Do you recommend this business?". Those actions are account actions.
