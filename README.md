# Flexi Hotels V7.2

Explore stays in India using LiteAPI, Booking COM via DataCrawler and Google Hotels via SerpApi. This is a local college project. No npm install is needed.

## Start on Windows

1. Stop V7.1 with Ctrl+C. Extract the V7.2 ZIP to its own folder.
2. Copy the working .env from V7.1 beside server.js in V7.2. Keep .env private. Use DEMO_DATA=0 and PROVIDER_DEBUG=0 with your existing keys.
3. Double-click Start-Flexi.cmd or open this folder in VS Code and run node server.js. Look for build 7.2 and keep the window open.
4. Open http://127.0.0.1:8000 and press Ctrl+F5. If you changed PORT use that port.
5. Choose Mumbai from the suggestions. Pick two future nights, two adults and one room. Tick DataCrawler to query the second provider and search once.
6. Select Multiple providers only to find matched hotels. If no results remain, clear the filter. Providers can return different hotels. Select two or three priced cards to compare them.
7. Try List or Map. The map selector moves the pin between properties with coordinates. On smaller screens expand Search and filters.

The original V7 folder remains usable. Without any configured provider the original demo cities are available. See RUNNING.md for more setup help.

## Reading offers

- Each search requests the first DataCrawler page within a requested 20 km radius when enabled. DataCrawler is a third-party integration. The official Booking.com and Expedia modules remain inactive.
- DataCrawler totals use all_inclusive_amount in INR. LiteAPI totals may have unknown tax coverage and sandbox rates are for testing. Nightly averages are rounded. Use the total for the stay.
- Matching uses nearby coordinates and similar names. Ambiguous candidates stay separate. Verify addresses before relying on a match. The comparison tray displays the lowest shown offer for each hotel. Filters apply to reported features only. Missing amenities do not mean a hotel lacks them.
- Percentage differences are reserved for comparable room, currency, meal, cancellation and tax fields. These fields are often missing. A price gap alone does not prove a saving.
- A Booking.com link opens a fresh external search. It cannot guarantee an identical room or rate. This app does not take payments or reserve rooms.
- Photos, descriptions, ratings and amenities depend on provider metadata. Larger thumbnails are attempted when available. Individual guest review text is unavailable in the supplied response. Home photos come from the original project.

## Data and quota

The server listens on the local computer. It caches successful searches for five minutes, shares identical in-flight requests and keeps DataCrawler results separate from the merged cache. Opening hotel details may reuse the last page for three minutes. Filters and shortlist controls use loaded data. Revisiting links with rapid=1 after cache expiry can use quota.

The footer's Request activity shows local hotel-provider request counts since server start, including failed attempts. These are not billing figures. Use provider dashboards for quotas. The browser saves theme, view, search history, guest preferences and favourites locally. Recent searches and viewed stays have Clear buttons. Clear site data to remove all preferences.

Maps load from OpenStreetMap when shown. Photos and fonts may load from external sites. Running the app requires Node.js 22+ and internet for remote content. Use node --test for offline checks.

## Finding more matching properties in 7.1

With both providers enabled, the summary reports unique priced properties and matches before filters. Tick Multiple providers only. Use Check next page within five minutes of the original search for one additional DataCrawler page per click. The app reuses the original LiteAPI data. It stops at five pages, when no fresh properties arrive, or when all priced LiteAPI properties have matches. No extra pages are requested automatically. Additional pages can return zero matches.

If a request fails the existing results remain visible. Refreshing after the cache expires starts over at page one. The map and filters operate on the loaded results. Check the provider terms before comparing offers.

## Google Hotels via SerpApi

Register at https://serpapi.com/ and copy your private key into SERPAPI_KEY in .env. Leave the other keys unchanged. Restart the server. Select one room and tick Google Hotels via SerpApi. For a three-source search also tick DataCrawler and configure LiteAPI. No optional service is required to run the four-city demo.

The Google Hotels search retrieves one result page per new query. It is an aggregator and may include the same seller as DataCrawler. The app displays one INR stay total per Google property, preferring after-tax totals. Results without a usable total are omitted. Google guest ratings are scaled to ten. The room type and cancellation details of this aggregated rate remain unknown. Inspect the actual booking terms before treating price differences as savings. Additional DataCrawler pages reuse cached Google results. Reopening an opted-in search after cache expiry may consume quota.

## Development

Run node --test with Node 22 or newer for offline tests. No npm packages are needed.
The local server uses Node HTTP and fetch. Server adapters live in providers/. lib/match.js matches properties by distance and name. lib/hotels.js aggregates the results. The browser uses plain HTML, CSS and JavaScript.

Keep .env private. Share .env.example with blank keys only. The server binds to the local machine. Publishing the repository does not deploy the backend. Verify image rights and provider display terms before public distribution.
