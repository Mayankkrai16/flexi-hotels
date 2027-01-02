![Flexi Hotels — Compare hotel prices across India](docs/banner.png)

<p align="center">
  <a href="https://flexi-hotels.onrender.com/"><img src="https://img.shields.io/badge/Open_live_demo-09675E?style=for-the-badge" alt="Open live demo"></a>
  &nbsp; <a href="https://flexi-hotels.onrender.com/login.html">Log in or continue as a guest</a>
</p>

<p align="center">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-286344?style=flat-square&amp;logo=nodedotjs&amp;logoColor=white">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-735600?style=flat-square&amp;logo=javascript&amp;logoColor=white">
  <img alt="HTML5" src="https://img.shields.io/badge/HTML5-B24022?style=flat-square&amp;logo=html5&amp;logoColor=white">
  <img alt="CSS" src="https://img.shields.io/badge/CSS-5041A3?style=flat-square&amp;logo=css&amp;logoColor=white">
  <img alt="OpenStreetMap" src="https://img.shields.io/badge/OpenStreetMap-08685E?style=flat-square&amp;logo=openstreetmap&amp;logoColor=white">
  <br>
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-196149?style=flat-square&amp;logo=supabase&amp;logoColor=white">
  <img alt="Brevo" src="https://img.shields.io/badge/Brevo-12634D?style=flat-square&amp;logo=brevo&amp;logoColor=white">
  <img alt="Render" src="https://img.shields.io/badge/Render-252532?style=flat-square&amp;logo=render&amp;logoColor=white">
  <img alt="GitHub Actions" src="https://img.shields.io/badge/GitHub%20Actions-1559A0?style=flat-square&amp;logo=githubactions&amp;logoColor=white">
  <br>
  <a href="https://github.com/Mayankkrai16/flexi-hotels/actions/workflows/tests.yml"><img src="https://github.com/Mayankkrai16/flexi-hotels/actions/workflows/tests.yml/badge.svg?branch=main" alt="Flexi Hotels test status"></a>
</p>

**How much will the whole stay cost?** Flexi Hotels compares nightly rates and full-stay totals in Indian rupees. Search across India as a guest, compare offers for the same property or shortlist up to three hotels side by side.

## Screenshots

### Two offers for the same room search

In this Mumbai search, LiteAPI quoted ₹12,352 a night for the Novotel Mumbai International Airport. DataCrawler quoted ₹12,979. Open both offers to check what each rate includes.

![Two Mumbai hotels with nightly prices from two sources](docs/screenshots/offers.webp)

### Three hotels for the same trip

![Shortlist comparing total cost, cancellation, meals, taxes and amenities](docs/screenshots/comparison.webp)

These examples show earlier searches. Prices and availability change.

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

Select **Multiple providers only** to find hotels with more than one price. Open **Compare prices** to inspect the individual offers.

## Accounts and guest access

Use **Continue as guest** to search without an account. To register, enter an email and password, confirm your email, then log in. **Forgot password?** sends a one-time code by email. Supabase Auth manages credentials and Brevo delivers the emails through SMTP.

Saved hotels and recent searches are grouped by account in this browser. They do not sync across devices. Sessions use HTTP-only cookies and expire within an hour or when the server restarts.

## How price comparison works

The Node.js server requests hotel data from the configured sources in parallel. It uses property names and geographic coordinates to match listings. When a match is ambiguous, the listings stay separate.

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
3. Restart the server. The server automatically includes eligible sources. Google Hotels applies to single-room searches only.

| Variable | Purpose |
| --- | --- |
| `LITEAPI_KEY` | Enables LiteAPI hotel searches by default |
| `RAPIDAPI_KEY` | Enables DataCrawler with an active Booking COM subscription |
| `SERPAPI_KEY` | Enables Google Hotels through SerpApi |

Keep credentials in your private `.env` file. Leave the key fields in `.env.example` blank. Sandbox rates may differ from bookable prices.

Successful searches are cached for five minutes. **Check next page** requests another DataCrawler page while reusing the other results. The **Request activity** panel shows local request counts since the server started.

Guest searches can use provider credits. Set `ENABLE_SERPAPI=0` or `ENABLE_DATACRAWLER=0` to pause a source and restart the server.

### Enable accounts (optional)

1. Enable email sign-up and confirmation in Supabase. Set the site URL to `http://127.0.0.1:8000/login.html` for local testing or your HTTPS login page for deployment. Allow the matching redirect URLs.
2. Add `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` to your local `.env` or your Render environment. Use the publishable key. Keep secrets out of Git.
3. Configure Brevo SMTP in Supabase for public email delivery. Keep the confirmation link in the sign-up template and include `{{ .Token }}` in the password reset email.
4. Set the minimum password length to 8 and require uppercase, lowercase, a number and a symbol. The app accepts 8–64 characters up to 72 bytes. Restart the server and visit [the local login page](http://127.0.0.1:8000/login.html).

## Built with

- **Frontend** — HTML, CSS and vanilla JavaScript
- **Backend** — Node.js with built-in HTTP and Fetch APIs
- **Location and maps** — Open-Meteo geocoding and OpenStreetMap
- **Browser storage** — Local preferences, saved hotels and recent searches
- **Authentication and email** — Supabase Auth and Brevo SMTP
- **Hosting and testing** — Render and GitHub Actions

## Tests

Run the offline tests from the project directory.

```sh
node --test
```

The 15 offline tests cover property matching, price parsing, pagination, provider failures, sessions, password recovery and request protection. [GitHub Actions](https://github.com/Mayankkrai16/flexi-hotels/actions) checks JavaScript syntax and runs the suite on Node.js 22 and 24.

## Author

[Mayank Rai](https://github.com/Mayankkrai16)
