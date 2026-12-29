# Running Flexi Hotels (Windows)
1. Install Node.js LTS from nodejs.org. Open a NEW Command Prompt and check:  node -v   (must show v22 or higher)
2. Unzip the project (right-click > Extract All). Do not run it from inside the zip.
3. Open Command Prompt IN that folder (the one containing server.js):  cd "C:\path\to\flexi-hotels"
4. If you copied the V7 .env, skip this step. Otherwise create your settings file:  copy .env.example .env     then open .env in Notepad and write your key like:
       LITEAPI_KEY=paste_your_key_here
   (no quotes, no spaces, nothing after it). Save as ".env" (not ".env.txt").
5. Optional LiteAPI test (uses requests):  node check-liteapi.js
6. Start the site:  node server.js     The window must say "build 7.2" and "LiteAPI key: found". Leave it open.
7. In your browser open:  http://127.0.0.1:8000     (NOT by double-clicking index.html, NOT Live Server on port 5500)
To stop: Ctrl+C. After changing any file or .env: stop and start again.
Problems: "EADDRINUSE" = an old server is still running (close that window or set PORT=8001 in .env).
"node is not recognized" = reopen Command Prompt after installing Node. No key = only 4 demo cities.

## Optional DataCrawler search
Copy your existing .env beside server.js or create it from .env.example.
Keep LITEAPI_KEY and PLACES_PROVIDER=openmeteo. Set DEMO_DATA=0 and PROVIDER_DEBUG=0.
Replace the blank RAPIDAPI_KEY line with RAPIDAPI_KEY=your_actual_key. Use one line per setting.
Keep .env private. Restart node server.js. Visit http://127.0.0.1:8000.
Select Mumbai from suggestions, choose future dates and two adults in one room.
Tick Include Booking COM via DataCrawler and click Search hotels.
Check the DataCrawler count above results. Untick and search again for LiteAPI only.

This third-party provider uses one page of coordinate results with a requested radius of 20 km.
Identical successful searches reuse data for five minutes in the same server process.
Reopening search or detail pages after expiry may use quota again. Restarting clears the cache.
A search can match different properties from each provider. Matching by name and distance is approximate.
DataCrawler totals use all_inclusive_amount in INR. LiteAPI tax treatment can be unknown.
Lowest displayed prices can differ in room type and conditions. Sandbox rates are for testing.
No checkout is enabled. Verify provider terms before public use.
