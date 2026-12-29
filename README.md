![Flexi Hotels — Compare hotel prices across India](docs/banner.png)

<p align="center">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-286344?style=flat-square&amp;logo=nodedotjs&amp;logoColor=white">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&amp;logo=javascript&amp;logoColor=222222">
  <img alt="HTML5" src="https://img.shields.io/badge/HTML5-C74521?style=flat-square&amp;logo=html5&amp;logoColor=white">
  <img alt="CSS" src="https://img.shields.io/badge/CSS-5041A3?style=flat-square&amp;logo=css&amp;logoColor=white">
  <img alt="OpenStreetMap" src="https://img.shields.io/badge/OpenStreetMap-08685E?style=flat-square&amp;logo=openstreetmap&amp;logoColor=white">
</p>
<p align="center">
  <a href="https://github.com/Mayankkrai16/flexi-hotels/actions/workflows/tests.yml">
    <img src="https://github.com/Mayankkrai16/flexi-hotels/actions/workflows/tests.yml/badge.svg" alt="Flexi Hotels Tests">
  </a>
</p>

Flexi Hotels helps travellers compare hotel prices across India. Search by destination, dates and guests to see nightly prices and full-stay totals in Indian rupees. You can compare offers for the same property or shortlist up to three different hotels side by side.

![Flexi Hotels homepage with destination, dates and guest selection](docs/screenshots/homepage.webp)

## Screenshots

Select a preview to see it at full size. Prices and availability reflect the searches shown.

| Search across three sources | Compare prices for the same hotel |
| --- | --- |
| [![Mumbai results from LiteAPI, DataCrawler and Google Hotels](docs/screenshots/search-results.webp)](docs/screenshots/search-results.webp) | [![Two nightly rates for each of two Mumbai airport hotels](docs/screenshots/provider-prices.webp)](docs/screenshots/provider-prices.webp) |

### Compare a shortlist

Check the full stay total, cancellation policy, taxes and amenities for up to three hotels together.

![Three Mumbai hotels compared side by side in dark mode](docs/screenshots/shortlist.webp)

<details>
<summary>View hotel details and the location map</summary>

<p align="center">
  <img src="docs/screenshots/hotel-map.webp" width="600" alt="Hotel Pearl details, two-night price breakdown and location on OpenStreetMap">
</p>

</details>

## Try a search

1. Choose **Mumbai**, select two future nights and set two adults in one room.
2. Browse the results in **Grid**, **List** or **Map** view. Narrow them down by budget, guest rating, distance or amenities.
3. Select **Compare** on two or three hotel cards, then choose **Compare hotels** to see prices, cancellation terms, taxes and amenities together.
4. Save your favourites with the heart icon. Saved hotels, recent searches and display preferences stay in your browser.

With multiple sources enabled, select **Multiple providers only** to find hotels with more than one price. Open **Compare prices** to inspect the individual offers.

## How price comparison works

The Node.js server requests hotel data from the selected sources in parallel. It uses property names and geographic coordinates to match listings. When a match is ambiguous, the listings stay separate.

| Source | What it provides |
| --- | --- |
| [LiteAPI](https://liteapi.travel/) | Hotel details, availability and room rates for the selected dates |
| [Booking COM via DataCrawler](https://rapidapi.com/DataCrawler/api/booking-com15) | Nearby properties and stay totals including reported taxes |
| [Google Hotels via SerpApi](https://serpapi.com/google-hotels-api) | Aggregated hotel prices for single-room searches |

**Compare the full stay total.** The nightly price is a rounded average. For example, a two-night stay costing ₹4,345 displays as ₹2,173 per night. Taxes, meals and cancellation terms can differ between offers, and Google Hotels may include a seller already shown elsewhere.

Flexi Hotels highlights the lowest displayed price. It only shows percentage differences when the relevant room and pricing terms match. Where available, external links let you check the final offer on the booking site. Flexi Hotels does not process reservations or payments.

## Run locally

Install [Node.js](https://nodejs.org/) 22 or later. The app uses built-in Node.js modules and has no npm dependencies.

```sh
git clone https://github.com/Mayankkrai16/flexi-hotels.git
cd flexi-hotels
node server.js
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000). Without API keys, you can explore sample listings for Mumbai, Delhi, Goa and Shimla. These prices are labelled as demo data.

### Enable provider searches

1. Copy [`.env.example`](.env.example) to `.env` in the same directory as `server.js`.
2. Enter your credentials for the sources you want to use. Keep `DEMO_DATA=0` to avoid mixing sample listings with provider results.
3. Restart the server. Use the search form checkboxes to include DataCrawler or Google Hotels.

| Variable | Purpose |
| --- | --- |
| `LITEAPI_KEY` | Enables LiteAPI hotel searches by default |
| `RAPIDAPI_KEY` | Enables DataCrawler with an active Booking COM subscription |
| `SERPAPI_KEY` | Enables Google Hotels through SerpApi |

Keep credentials in your private `.env` file. Leave the key fields in `.env.example` blank. Sandbox rates may differ from bookable prices.

Successful searches are cached for five minutes. **Check next page** requests another DataCrawler page while reusing the other results. The **Request activity** panel shows local request counts since the server started.

## Built with

- **Frontend** — HTML, CSS and vanilla JavaScript
- **Backend** — Node.js with built-in HTTP and Fetch APIs
- **Location and maps** — Open-Meteo geocoding and OpenStreetMap
- **Browser storage** — Local preferences, saved hotels and recent searches

## Tests

Run the offline tests from the project directory.

```sh
node --test
```

The tests cover property matching, price parsing, duplicate results, pagination and provider failures.

## Author

[Mayank Rai](https://github.com/Mayankkrai16)
