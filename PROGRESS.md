## v1.5.3 - Sidebar logo size

- The full logo in the sidebar was 140 px wide inside the icon rail (below 1200 px), where the sidebar is 72 px. It overflowed over the page. Below 1200 px the sidebar now shows only the mark (30 px). From 1200 px, where the sidebar is 240 px, the full logo returns.

Verification: unit tests 185/185. Measured logo box at 390, 1000 and 1200 px: 0 (hidden, mobile top bar shows the mark), 30 px rail mark, 140 px full logo.

## v1.5.2 - Loading screen and responsive fixes

- Loading screen no longer wobbles: the entrance rises and blurs in place without rotation.
- Logo centered in the loading screen. The mask keeps the artwork's 780:636 ratio and is centered in its box, so it no longer sits left in a box of different proportions. The sidebar and top bar use the same rule.
- Figures in stat cards wrap inside the card (`overflow-wrap: anywhere`) and use a smaller size below 520 px, so long values such as "72,67 mil M US$" stay inside the card.

Verification: unit tests 185/185. Bundle with code splitting built with esbuild. Loader logo measured at 195 px center on a 390 px viewport. Stat-card overflow was not reproduced in the sandbox (no market data loads there); the fix is CSS-only and should be confirmed on the device.

## v1.5.1 - Logo, theme-aware mark and fixes

- New logo (`public/logo-full.png`, `public/logo-mark.png`): a transparent mask generated from the supplied artwork. It is drawn with the theme text color, so the V and wordmark are white in dark theme and black in light theme. Used in the sidebar, the top bar (mark only) and the loading screen.
- Entrance animation of the blocks runs only on the first view (`.is-first` on the outlet, removed 1.6 s after first render). Previously it also ran on every navigation, which combined with the view transition looked like a repeated animation.
- Failed route chunk load: the router reloads the page once per session before showing the load error, so a stale chunk from a previous deployment is replaced by the current build.

Verification: unit tests 185/185. Bundle with code splitting built with esbuild. Checked in Chromium at 1280px dark and light and at 390px dark. Not performed: `vite build`, live deployment, physical device.

# vyrnn progress

## v1.5 - Motion and loading screen

Status: implemented and unit tested. Browser checks on a stubbed build are listed under Verification.

### Implemented

- Loading screen (`index.html`, `#boot`): the overlay is markup and CSS, so it paints before any JavaScript runs. The mark assembles from a rotated, defocused state, the wordmark rises letter by letter from a mask, a chrome hairline sweeps beneath, and the mark's sheen loops. It stays for at least 1.1 s (`BOOT_MIN_MS` in `src/motion/boot.js`) and lifts away once the first view has rendered. A failed start also dismisses it.
- Page transitions: navigation and back/forward use the View Transitions API when the browser supports it. The outgoing page blurs and lifts; the incoming page is revealed by a clip from its top edge. Browsers without support, and reduced motion, fall back to an instant swap.
- Entrance of each view block: sections rise in a short stagger with a top-edge clip reveal. Disabled during navigation so the view transition is the only motion there.
- Decoded figures: values marked `data-scramble` (overview stat cards, the coin detail price) resolve from random glyphs into the real text, left to right. A mutation observer decodes figures that arrive later from the API, once each.
- Sparkline draw-on: every trend line draws in on its own short delay.
- Glass spotlight: panels and stat cards carry a soft light that follows the pointer (mouse and pen only). Its strength is a token, brighter in light theme.

### Files

Added: `src/motion/boot.js`, `src/motion/scramble.js`, `src/motion/spotlight.js`, `src/styles/motion.css`.

Changed: `index.html` (loader markup), `src/main.js`, `src/router.js` (transition option, swap wrapped for `startViewTransition`), `src/components/sparkline.js`, `src/components/stat-card.js`, `src/views/coin.js` (one attribute), `src/styles/main.css`, `package.json` (1.5.0).

### Notes

- Motion uses only `transform`, `opacity`, `clip-path` and `filter`, no layout properties.
- Inline styles are set through CSSOM only, because the CSP has `style-src 'self'`.
- Every animation respects `prefers-reduced-motion` (global rule in `base.css`, plus JavaScript checks in the decode and transition code).

### Verification

- Unit tests (`npm test`, Node 22): 185 passed, 0 failed.
- esbuild bundled the JavaScript and stylesheet without errors. Not a `vite build`: the sandbox has no network to install Vite 8.
- Browser (Chromium, Playwright) against the bundle with the API stubbed as unavailable: loader visible at 450 ms and removed after the minimum time; navigation to Markets changed the URL and cleared the transition class; no page errors. The only console errors were the expected 503s from the stubbed API. Real figure decoding was not observed because no API data loaded in the sandbox.

Not performed: `vite build`, `vite dev`, live CoinGecko data, a visual pass on the real data, and a run on a physical phone.

## v1.4 - Market screener and theme system

Status: first complete delivery. Implemented and unit tested. Browser verification is recorded at the end of this section; items not listed as executed were not run.

### Implemented

- Screener at `/screener` (navigation item "Screener"): search by name or symbol, category, sort (rank, price, market cap, 24h volume, 24h change) with direction, minimum and maximum for price, market cap, 24h volume, 24h change and market rank, scan depth (top 250, 500 or 1000), active filter chips with individual removal, clear all, result count, scanned count, pagination (50 per page), loading, empty, error, partial scan and stale states. All filters combine with AND semantics. An asset with an unknown value never matches a filter on that value. Amount fields accept K, M, B and T suffixes.
- Shareable filters: every filter, sort, depth and page is in the URL (`/screener?q=eth&category=layer-1&sort=change&minPrice=1&maxRank=100`). Parameters are validated and sanitized on load (inverted ranges are swapped, malformed values dropped), the URL is canonicalized, defaults are omitted. Typing updates the URL in place; pagination, chip removal, clear all and applying a saved filter add history entries.
- Saved filters (localStorage, `vyrnn.screens`): save with a custom name, apply, rename, delete, up to 20, duplicate names refused case-insensitively, invalid or outdated stored data repaired or dropped, storage failures reported. The name dialog is a native modal `dialog`.
- Categories: live from the provider (`/coins/categories`, top 60 by market cap), cached for one hour with a 24 hour stale window. Nothing is hardcoded. Category filtering is done by the provider (`category` parameter of `/coins/markets`).
- Quick actions on every result: open the asset page, add or remove from the watchlist, add or remove from a comparison tray (`vyrnn.compare-tray`, maximum 4, a message at the limit). A sticky tray links to `/compare?ids=...` when two or more assets are selected.
- Theme system: Light, Dark and System, a visible menu in the top bar, persisted in `vyrnn.theme`, applied by `/theme-init.js` before the stylesheet loads (external script because of the CSP) so there is no flash, live updates when the operating system preference changes while System is selected, no reload on change. All colors come from semantic tokens in `tokens.css`; the dark set is a separate design (near-black surfaces, layered grays, silver chrome details, adjusted green and red, inverted ink for buttons and chart series). No component keeps hardcoded colors.
- Language and theme menus share one accessible `choice-menu` component; category and sort pickers use it too.
- Translations in EN, ES, PT and FR for all new text.

### Backend

| Endpoint | Behavior |
| --- | --- |
| `GET /api/screener` | Loads the top 250, 500 or 1000 assets by market cap (1, 2 or 4 provider requests of 250, cached 120 s and shared between all filter combinations), then filters, searches, sorts and paginates in memory. Optional `category`. Returns `coins`, `total`, `pages`, `page`, `scanned`, `complete`. If only later provider pages fail the result is partial (`complete: false`); if the first page fails the request fails. Validates every parameter (plain decimals only, bounds per field, minimum not greater than maximum). |
| `GET /api/categories` | Provider categories ordered by market cap. |

- Changing filters never causes new provider requests (the scanned universe is cached); only changing the category or scan depth can.
- New validators: `number`, `searchText` (v1.3). Pure logic in `api/_lib/screener.js`.

### Files

Added: `api/screener.js`, `api/categories.js`, `api/_lib/screener.js`, `public/theme-init.js`, `src/state/theme.js`, `saved-screens.js`, `compare-tray.js`, `src/utils/screener-state.js`, `src/views/screener.js`, `src/components/choice-menu.js`, `theme-menu.js`, `range-field.js`, `saved-screens-panel.js`, `name-dialog.js`, `compare-button.js`, `compare-tray.js`, tests `screener`, `screener-state`, `saved-screens`, `theme`.

Changed: `api/_lib/endpoints.js`, `normalizers.js`, `validation.js`; `index.html` (theme-init script); `src/state/watchlist.js` (configurable storage key); `src/components/language-menu.js` (now built on `choice-menu`), `shell.js`, `coin-table.js` (compare column), `icon.js`; `src/routes.js`, `src/api/market.js`; all stylesheets (tokens replace every hardcoded color, dark token set, new component styles); translation catalogs; `package.json` (1.4.0); tests `endpoints`, `normalizers`, `validation`, `watchlist`.

Class names of the language menu changed (`lang-*` to `choice-*`, with `data-menu="language"`).

### Verification

Executed:

- Unit tests (`npm test`, Node 22): 185 passed, 0 failed. New: screener filtering, sorting, boundaries, combined filters, pagination, null handling; screener and categories endpoints (provider requests, depth, category, partial scan, stale, validation of 24 invalid inputs, rate limit); number validator; screener URL state; amounts; saved filters (including corrupt data); theme controller and the early init script.
- `esbuild` bundled the JavaScript (code split) and the stylesheet without errors. This is not a Vite build.

Not performed (see the final section if updated below):

- `vite build` and `vite dev` (no network in the sandbox).
- Live CoinGecko requests.

## v1.3 - Asset comparison

Status: complete and verified except for the items listed under "Not performed".

### Completed functionality

- Compare page at `/compare`, added to the navigation (Overview, Markets, Watchlist, Compare) on desktop, rail and mobile bar.
- Selection: search by name or symbol, 2 to 4 assets, individual removal, adding an asset without reloading the others. Fewer than 2 assets shows guidance; at 4 the picker is disabled with an explanation.
- Picker (accessible combobox): suggestions are the top assets by market cap (the same request the Overview already makes), search starts at 2 characters and is debounced, results already selected are hidden, stale responses are cancelled, keyboard support (arrows, Enter, Escape, Tab), outside click closes, loading, empty and error messages, logos from the allowed host only.
- Shareable URL: `/compare?ids=bitcoin,ethereum,solana&range=30`. The URL is updated in place with `replaceState` on every change, sanitized on load (invalid and duplicate identifiers dropped, maximum 4, unknown range ignored), restored by reload, back and forward, and language changes. A Copy link action uses the clipboard and reports success or failure. Asset pages link into the comparison with `/compare?ids=<id>`.
- Comparison cards: logo, name, symbol, rank, price, 24h change, market capitalization and 24h volume, a link to the asset page, a remove button, and the line style used in the chart. Cards show loading, a provider error with retry, or a message when the provider does not know the asset.
- Performance chart: every selected asset on one chart, normalized to percentage change from the first point of the selected period (0% at the start), zero baseline, percent axis, the five existing ranges (24H, 7D, 1M, 3M, 1Y), a crosshair with a tooltip that lists every asset with its percentage and price at the hovered time, and a legend with each asset, its period change and notes. Lines are distinguished by shade and dash pattern (solid black, dashed gray, solid silver, dotted black) so the chart works without color; green and red appear only on change badges.
- Partial and missing data: an asset with no history is labeled "No history" (never 0%); a history that starts well after the period began is labeled with its start date and shows a dash in the tooltip before that date; a failed history is labeled unavailable with a retry while the other assets stay plotted, with a "Showing N of M assets" note; if every history fails the chart area shows an error with retry. Missing price, market cap, volume or rank render as a dash. Stale provider data shows one notice with the time of the saved data.
- Translations in EN, ES, PT and FR for all new text. Responsive layout verified from 320px (cards in two columns on phones and up to four on desktop).

### Backend

Reused the client, cache, rate limiter, validation, timeouts and stale handling. Added one endpoint; everything else reuses existing ones.

| Endpoint | Purpose |
| --- | --- |
| `GET /api/search?q=` (new) | Provider `/search`. `q` is trimmed, lowercased, 2 to 40 characters of letters, digits, spaces, dot, dash or underscore. Returns up to 10 assets (`id`, `name`, `symbol`, `rank`, `image`). Entries whose identifier could not be selected later are dropped. Edge cache 600 s. |
| `GET /api/markets?ids=` (v1.2) | Market data for the selected assets. |
| `GET /api/chart?id=&days=` (v1.1) | One history per asset, edge cached and shared with detail pages. |

- Normalization of histories is done in the browser (`src/utils/performance.js`), so no endpoint is needed and cached histories are reused.
- Upstream calls for a cold comparison of four assets: one markets request and four histories (plus the shared top 100 request when the picker is opened). Changing the range requests only the missing histories; adding an asset requests only that asset; removing requests nothing. The keyless provider limit (10 calls per minute by default) can be reached; the page then degrades to partial data as described above.

### Files and architecture

Added:

- `api/search.js`
- `src/views/compare.js`
- `src/components/asset-picker.js`, `compare-asset.js`, `chart-legend.js`, `series-swatch.js`
- `src/utils/compare-state.js`, `performance.js`, `series.js`, `ranges.js`
- Tests: `compare-state`, `performance`

Changed:

- `api/_lib/endpoints.js`, `normalizers.js` (`normalizeSearch`), `validation.js` (`searchText`)
- `src/components/line-chart.js` (generic multi-series chart with per-series markers and a render function for tooltips), `price-chart.js` (uses the generic chart), `icon.js`, `data-state.js` (stale note exported), `shell.js` unchanged but receives the new route
- `src/router.js` (views receive `replace` to update the URL without navigating), `src/routes.js`, `src/api/market.js`, `src/views/coin.js` (Compare action), `src/utils/format.js` (percent axis format)
- Styles: `tokens.css` (series colors), `data.css`, `components.css`, `views.css`
- Translation catalogs, `package.json` (1.3.0), tests: `endpoints`, `fixtures`, `normalizers`, `validation`, `i18n`

### Tests executed

Unit tests (`npm test`, Node 22): 130 passed, 0 failed. New in v1.3:

- Search endpoint: query normalization, parameters sent to the provider, validation of missing, short, long, symbol-containing and repeated parameters, stale flag, provider rate limit and failure without data, per-client rate limit returning 429.
- Search text validator, search normalizer (invalid identifiers, image allowlist, result limit, malformed payloads).
- Comparison state: parsing, sanitizing, maximum, canonical URLs, round trip.
- Performance normalization: baseline, different price scales, unusable starting prices, flat series, late histories, nearest point lookup.

Browser tests (Chromium through Playwright, real API handlers with a stubbed CoinGecko): final run 139 new checks, 161 from v1.2 and 113 from v1.1, all passed (413 of 413).

- Selection: suggestions from the backend, keyboard navigation and ARIA attributes, adding by Enter and by click, exclusion of selected assets, URL updates, minimum of two assets, maximum of four, removal at every size, line styles kept after removal, only the new history requested when adding, nothing requested when removing.
- Search: debounce into a single request, results with rank and logo, single character shows suggestions, empty result, Escape and outside click, slow earlier responses never overwrite newer ones, provider failure, hostile input rejected and never rendered as markup, rate limited search.
- URL and navigation: range from the URL, copy link content, range changes, back and forward, reload, language change, sanitizing invalid and duplicate identifiers, extra identifiers dropped and URL canonicalized, link from asset pages.
- Normalization: legend percentages equal the change computed from backend histories (+10.00%, -5.00%, +25.00%, 0.00%), identical baseline for all series, series ordering, zero line, percent axis, tooltip content at both ends, one marker per series, text summary for assistive technology.
- Missing and partial data: no history, late history, unknown asset, missing market values rendered as dashes (never zero), market data failure with a working chart, failing history for one asset with retry, all histories failing, rate limited history, stale data and the end of the stale window.
- Loading skeletons, mobile layout at 375px, touch targets of at least 44px, tooltip and picker inside the viewport.
- No horizontal overflow at 320, 360, 375, 412, 768, 844x390, 1024, 1280 and 1440px on four different comparison URLs, and no console problems or CSP violations in clean runs. No stray `null`, `undefined`, `NaN` or `[object` text on any of 12 pages.
- Green and red limited to movement elements.

Bugs found by the tests and fixed:

- The picker opened when it received focus programmatically (for example right after removing an asset). It now opens on click, typing or the arrow keys.
- A literal "null" appeared under the comparison cards when four assets were selected (`replaceChildren` received `null`). Found during visual review; a page-wide check now guards against it.

Other checks executed:

- Real HTTP checks against the local server: `/api/search` returns 429 with `Retry-After` after the configured per-minute limit, and validation returns 400 for missing, short, symbol-containing, repeated and oversized parameters and 405 for other methods.
- `esbuild` (0.28.2, available locally) bundled `src/main.js` with code splitting and the stylesheet without errors. It confirms that imports resolve; it is not a Vite build.
- Source scan: no comments, TODO markers, `console.log`, debugger statements or emoji; no unused exports besides items used by tests.

### Not performed

- `vite build` and `vite dev`: the sandbox has no network, so Vite cannot be installed. The production build was not run. Run `npm install` and `npm run build` before deploying.
- Live CoinGecko requests: none were possible. The stub returned CoinGecko shaped payloads with invented numbers. The search response (`coins` with `id`, `name`, `symbol`, `market_cap_rank`, `thumb`) follows the provider's documented shape but was not observed live; check the picker once after deploying.
- Real devices and other browsers: touch behavior was tested with Chromium emulation only. Android and iOS devices, Firefox and Safari were not tested.

### Known limitations

- Normalization starts at the first available point of each history; for assets listed after the period began the legend says so, but the percentages are not measured from the same date as the other assets.
- Histories are limited to 1 year. Prices are in USD only.
- On very narrow screens the multi-asset tooltip can cover part of the lines while it is shown.
- The picker shows 8 suggestions and at most 10 search results; search needs at least 2 characters.
- Copy link needs clipboard access (HTTPS and permission); a message is shown when it fails.
- No package-lock.json (run `npm install` and commit it). Cache and rate limiting are per serverless instance; Vercel edge caching is the shared layer.

### Suggested commit message

```
feat: add v1.3 asset comparison

Add /compare to compare two to four assets with a shareable URL, an
accessible asset picker backed by the new /api/search endpoint, market
cards and a percentage performance chart normalized to the start of the
selected period. Generalize the line chart to multiple series with a
tooltip and legend, and handle missing, partial, stale and rate limited
data without inventing values.
```

## v1.2 - Asset pages, watchlist and mobile usability

Status: complete and verified except for the items listed under "Not performed".

### Completed functionality

- Asset detail pages at `/coins/:id`: logo, name, symbol, market rank, current price, 24h change, market capitalization (with its 24h change), 24h volume (with its share of market cap), fully diluted valuation, circulating supply (with its share of max supply), interactive price chart with five ranges (24H, 7D, 1M, 3M, 1Y), and a Market statistics panel with the 24h range, 7 day, 30 day and 1 year changes, all-time high and low (price, date and distance), total and max supply. Fields the provider does not return are omitted, never filled in.
- Every asset in Overview (top assets, trending, movers), Markets and Watchlist links to its detail page. Unknown identifiers show a not-found state with a way back.
- Back link on detail pages returns to where the user came from, including the market page and sort (`/markets?sort=volume&page=2`), Overview or Watchlist. Direct visits default to Markets. The document title becomes the asset name.
- Watchlist: star action on every table row and a labeled action on detail pages; dedicated `/watchlist` page with live market data, sparkline and the same columns as Markets; skeleton loading, error with retry, stale notice, empty state with a link to Markets, and a list of saved assets the provider no longer returns (each removable). Rows are ordered by market rank. Removal on the page updates immediately.
- Persistence in `localStorage` (`vyrnn.watchlist`, versioned), restored after refresh and reopening. Corrupt or hostile stored data is sanitized, the limit is 50 assets (a message explains when it is reached), and a message appears if the browser cannot save. Changes in one tab update other open tabs. No accounts, authentication or external personal data.
- Navigation: Overview, Markets and Watchlist on desktop and mobile. Asset pages keep Markets highlighted.
- Mobile and responsive work:
  - Bottom bar below 960px uses the full width with three equal items; below 960px no sidebar space is reserved. Compact bar in short landscape viewports (phones turned sideways).
  - 960px to 1199px uses a narrow icon rail instead of the full sidebar; the full sidebar starts at 1200px.
  - Tables: below 640px each row shows the full asset name (wrapping, not cut off), symbol, price, the 24h change under the price, and a line with rank, market cap and volume. Nothing important is hidden; only the 7 day sparkline is omitted below 860px.
  - Touch targets of at least 44px on touch devices, larger base text sizes, stat cards, chart and detail header adapt to narrow screens.
  - Tested from 320px upward (see tests).
- Visual identity unchanged: monochrome palette, glass surfaces, green and red only on market movements (verified by a test that scans every element).

### Backend

Reused the existing client, cache, rate limiter, validation and error model. Changes:

| Endpoint | Change |
| --- | --- |
| `GET /api/markets` | New optional `ids` (up to 50 comma separated identifiers). Used by the watchlist. When present it replaces `page` and `perPage`. |
| `GET /api/coin?id=` | New. One provider call to `/coins/markets` with `ids`, `price_change_percentage=7d,30d,1y` and no sparkline. Returns `{ data: { coin }, meta }`. Responds 404 when the provider has no such asset. Edge cache 60 s. |

- `identifierList` validator, `normalizeCoinDetail` normalizer (dates validated, missing values stay `null`).
- Chart endpoint was reused as is for any asset.
- Stale data handling is unchanged: `meta.stale` is shown as a notice with the time of the saved data.

### Files and architecture

Added:

- `api/coin.js`
- `src/state/watchlist.js` (store with injectable storage, sanitizing, limit, change events and cross-tab sync)
- `src/views/coin.js`, `src/views/watchlist.js`
- `src/components/watch-button.js`, `toast.js`, `price-chart.js`
- `tests/watchlist.test.js`

Changed:

- Backend: `api/_lib/endpoints.js`, `normalizers.js`, `validation.js`
- Frontend: `src/router.js` (history entries remember where the user came from; views receive `from` and `setTitle`), `src/routes.js` (watchlist and asset routes, `section` for the active navigation item), `src/api/market.js`, `src/components/coin-cell.js` (links, meta line), `coin-table.js` (watch column, mobile layout), `shell.js`, `icon.js`, `src/utils/format.js`, `src/views/overview.js` (now uses the shared price chart), `src/views/markets.js`
- Styles: `tokens.css`, `layout.css`, `data.css`, `components.css`, `views.css`
- Translation catalogs (EN, ES, PT, FR): chart keys moved to a shared `chart` group, new `watchlist` and `detail` groups, `nav.watchlist`, table keys
- Tests: `endpoints`, `fixtures`, `i18n`, `normalizers`, `validation`

Notes:

- Watch buttons are stateless DOM nodes identified by `data-watch-id`; one module level subscription keeps every button on the page in sync, so there are no per-button listeners to clean up.
- The detail view builds its chart after the asset loads, so the chart title uses the real asset name.
- Language is still switched without replacing the translation system; views remount and use cached server responses.

### Tests executed

Unit tests (`npm test`, Node 22): 110 passed, 0 failed. New in v1.2:

- Watchlist store: add, remove, order, duplicates, persistence between instances, sanitizing of corrupt data, limit, invalid identifiers, storage write failure, subscriptions, cross-tab storage events.
- `identifierList` validation, `normalizeCoinDetail` (including missing fields), `/api/markets?ids`, `/api/coin` (details, 404, validation, stale flag), updated translation key checks.

Browser tests (Chromium through Playwright, real API handlers with a stubbed CoinGecko): 161 new checks and the 113 checks from v1.1, all passed (274 of 274 in the final run).

- Detail pages: header, price, statistics, omission of missing fields, chart range requests and tooltip, links from Overview, Markets, trending and movers, client-side navigation, document title, back link to Overview, to the exact market page and sort, and to Watchlist, direct visits, not-found state, very long asset names, stale notice.
- Watchlist: empty state, add and remove from rows and detail pages, localStorage content, restore after reload, live data requested by identifier, removal on the page, second tab sync, empty state after the last removal, corrupt storage, unavailable assets, full watchlist message, loading state, provider failure with retry.
- Mobile: bottom bar with three equal full-width items, content uses the full width, long names wrap, meta line, 24h under price, 44px star target, touch tap saves, controls at least 36px, detail page layout.
- Responsive: no horizontal overflow and no table scrolling at 320, 360, 412, 768, 980, 1100, 1199, 1200, 1280 and 1440px widths and 844x390 landscape, on Overview, Markets, Watchlist, two asset pages and Status; sidebar mode per width (bottom bar, rail, full).
- Translations: navigation, watchlist, detail and statistics in all four languages.
- No console errors, failed requests or CSP violations in the clean runs, with the production CSP header from `vercel.json`.

Bugs found by the tests and fixed:

- The touch device rule gave the labeled watchlist button a fixed 44px width, so its text overflowed the screen on phones.
- Row detail lines could force table scrolling at 320px; they now wrap below 360px.
- Chart tooltip behavior on touch devices (v1.1) remains correct.

Other checks executed:

- `esbuild` (0.28.2, available locally) bundled `src/main.js` with code splitting and the stylesheet without errors. This confirms that imports resolve. It is not a Vite build.
- Source scan: no comments, TODO markers, `console.log`, debugger statements or emoji; no unused exports besides items used by tests.

### Not performed

- `vite build` and `vite dev`: the sandbox has no network, so Vite cannot be installed. The production build was not run. Run `npm install` and `npm run build` before deploying.
- Live CoinGecko requests: none were possible. The stub returned CoinGecko shaped payloads with invented numbers. The extended fields used by detail pages (all-time high and low, supply, 7 day, 30 day and 1 year changes) follow the provider's documented `/coins/markets` response but were not observed live, so check one real asset page after deploying.
- Real devices and other browsers: touch behavior was tested with Chromium emulation only. Android and iOS devices, Firefox and Safari were not tested.

### Known limitations

- No search or filters, no coin descriptions, links or categories on detail pages.
- Watchlist is limited to 50 assets and is local to the browser; it does not sync between devices.
- Rows are ordered by market rank in the watchlist, not by the order assets were added.
- The 7 day sparkline is hidden below 860px.
- Language changes remount the current page and request data again from the server cache; the chart range returns to 7D.
- Prices are in USD only. No `package-lock.json` (run `npm install` and commit it).
- Cache and rate limiting are per serverless instance; Vercel edge caching is the shared layer.

### Suggested commit message

```
feat: add v1.2 asset pages, watchlist and mobile layout

Add /coins/:id detail pages with price chart and market statistics, a
localStorage watchlist with its own page and row actions, and link every
asset to its page. Add /api/coin and an ids parameter on /api/markets.
Rework the mobile layout: full-width bottom bar, icon rail for mid-size
screens, wrapping asset names and larger touch targets.
```

## v1.1 - Market dashboard

Status: complete and verified except for the items listed under "Not performed".

### Completed functionality

- Overview is now a market dashboard: total market capitalization, 24h trading volume (with its share of market cap), Bitcoin dominance (with Ethereum), 24h market movement, a Bitcoin price chart with five ranges (24H, 7D, 1M, 3M, 1Y), a top 10 assets table, a Trending panel and a Top movers panel (gainers and losers).
- Markets page: 50 assets per page with pagination, server-side sorting by market cap or volume, logos, price, 24h change, market cap, 24h volume and a 7 day sparkline. Page and sort live in the URL (`/markets?sort=volume&page=2`).
- System status moved to `/status`, reachable from the footer. It is no longer part of the main experience.
- Navigation: left sidebar on desktop (960px and up), bottom tab bar on mobile. Only Overview and Markets appear in navigation.
- Language selector: custom dropdown replacing the native select. Compact trigger (globe, code on mobile, name on desktop), menu anchored directly under the trigger, no operating system picker. Closes on selection, outside click, Escape and Tab. Keyboard: Enter, Space and arrow keys open it, arrows, Home and End move, Escape returns focus to the trigger. Uses `menu` and `menuitemradio` roles. The translation system, dictionaries, persistence and detection are unchanged.
- All new strings exist in EN, ES, PT and FR; numbers, currencies, percentages and dates follow the active locale.
- States: skeleton loading, per-section error with retry, empty states, and a stale-data notice with the time of the saved data. Each dashboard section loads and fails independently.
- Green and red are used only on market movement elements (change badges and sparklines). A browser test scans every element to enforce this.

### Backend

New endpoints, all built on the existing client, cache, rate limiter, validation and error model:

| Endpoint | Parameters | Provider calls |
| --- | --- | --- |
| `GET /api/global` | none | `/global` |
| `GET /api/markets` | `page` 1-100, `perPage` 1-100, `order` `market_cap_desc` or `volume_desc` | `/coins/markets` |
| `GET /api/chart` | `id` (required), `days` 1, 7, 30, 90 or 365 | `/coins/{id}/market_chart` |
| `GET /api/trending` | none | `/search/trending`, then `/coins/markets` for the listed ids |

- Responses are `{ data, meta }` with `meta = { source, stale, updatedAt }`. `source` is `upstream`, `cache` or `stale`. `updatedAt` is when the provider data was fetched.
- When the provider fails and an older cached copy exists, that copy is served with `stale: true` and only a few seconds of edge caching. Without a cached copy the endpoint returns an error. No substitute data is ever generated.
- Provider payloads are normalized and validated. Unexpected shapes become `upstream_error`. Coin logos are accepted only from `coin-images.coingecko.com` and `assets.coingecko.com`. Sparklines are reduced to 32 points and chart series to 180 points.
- The cache now stores a fetch timestamp with each entry (`fetchedAt`). The client returns it alongside `source`.
- Edge cache lifetimes: global and markets 60 s, trending 300 s, chart 120 s to 1800 s by range.
- Prices are in USD. Currency selection is not part of this version.

### Files and architecture

Added:

- `api/global.js`, `api/markets.js`, `api/chart.js`, `api/trending.js` (thin entry points)
- `api/_lib/endpoints.js`, `market-handler.js`, `normalizers.js`, `downsample.js`
- `src/api/market.js`
- `src/views/markets.js`, `src/views/status.js`
- `src/components/`: `language-menu`, `icon`, `panel`, `segmented`, `stat-card`, `change-badge`, `sparkline`, `coin-cell`, `coin-table`, `asset-list`, `line-chart`, `pagination`, `data-state`
- `src/utils/movers.js`, `src/utils/resource.js`
- `src/styles/data.css`
- Tests: `normalizers`, `endpoints`, `downsample`, `format`, `movers`, `resource`, plus `fixtures.js`

Changed:

- `api/_lib/coingecko.js` (cache entries carry `fetchedAt`)
- `src/views/overview.js` (rewritten as the dashboard), `src/components/shell.js`, `src/routes.js`, `src/router.js` (views receive `navigate`), `src/main.js`, `src/utils/dom.js` (`svg` helper), `src/utils/format.js`
- All stylesheets except `main.css` imports order; locale catalogs; `package.json` version; `tests/coingecko.test.js`, `tests/i18n.test.js`

Removed: `src/components/language-select.js`.

Notes:

- Views follow the contract `{ mount(container, { params, query, navigate }) }` and may return an unmount function.
- Data sections use `createResource` plus `renderResource`: one fetch per section, loading, error and ready states rendered in the same container.
- The Bitcoin price is the reference chart. The provider's total market cap history requires a paid plan, so no total market cap chart is shown.
- Top movers are derived from the 100 largest assets and labeled as such.
- The chart is plain SVG and HTML; no charting dependency was added. `package.json` still has a single dev dependency (Vite).
- Fixed during testing: the chart tooltip disappeared when a finger was lifted on touch devices; compact currency values showed trailing zeros (`$98.20B`).

### Tests executed

Unit tests (`npm test`, Node 22): 90 passed, 0 failed. Includes everything from v1.0 plus:

- Normalizers: global, markets, chart and trending payloads, missing and malformed fields, image host allowlist, sparkline and series reduction.
- Endpoints (mocked provider client): defaults, parameter forwarding, validation of every parameter, stale flag and edge cache headers, provider failures returning errors without data, malformed payloads, trending enrichment and ordering, method restrictions.
- Formatting, movers ranking, resource loader (loading, error, superseded and aborted loads), translation catalogs (identical keys in four languages, referenced keys exist, dynamic keys exist).

Browser tests (Chromium through Playwright): 113 of 113 checks passed. The real API handlers served the app; only the CoinGecko responses were stubbed (see Limitations).

- Overview: stat values and derived details, chart rendering, hover tooltip and crosshair, range change request, table rows, logos, sparklines, gainers and losers verified against the backend response, trending order, green and red restricted to movement elements.
- Markets: columns, pagination and history, server-side volume sort, empty state beyond the ranking.
- Navigation: sidebar geometry on desktop, bottom bar on mobile, active item, client-side navigation, document titles.
- Language dropdown: no native select, anchored position under the trigger, four options, checked state, selection, persistence across reload, Enter, ArrowDown, ArrowUp, Home, End, Escape, outside click and Tab, keyboard selection, touch selection, menu inside the viewport at 375px.
- All four languages on Overview and Markets: headings, stat labels, table headers, navigation, locale number formats.
- States: skeleton and busy state, provider failure with retry, independent chart failure, stale notice with the original timestamp and saved values, error after the stale window ends (old data is not shown), recovery, empty trending, monogram fallback for failed logos.
- Layout: no horizontal overflow at 320, 375, 768, 1024, 1280 and 1440px on Overview, Markets and Status; touch tap on the chart; footer clear of the bottom bar.
- No console errors, failed requests or CSP violations in the clean runs, with the production CSP header from `vercel.json` applied.

Other checks executed:

- `esbuild` (version 0.28.2, available locally) bundled `src/main.js` with code splitting and `src/styles/main.css` without errors. This confirms the module graph and CSS imports resolve. It is not a Vite build.
- Source scan: no comments, TODO markers, `console.log`, debugger statements or emoji.
- Manual HTTP requests to the four new endpoints and to invalid parameters, checking envelopes, cache headers and error bodies.

### Not performed

- `vite build` and `vite dev`: the sandbox has no network, so Vite cannot be installed. The production build was not run. Run `npm install` and `npm run build` before deploying.
- Live CoinGecko requests: none were possible. The stubbed provider returned CoinGecko-shaped payloads built for the tests, with invented numbers. The shapes follow the provider's documented responses, but the live responses were not observed. The trending endpoint and the logo URLs depend on that format.
- Real devices: the dropdown, bottom bar and touch behavior were tested in desktop Chromium emulation, not on an Android or iOS device.
- Other browsers: Firefox and Safari were not tested.

### Known limitations and unfinished work

- No search, filters, watchlist or coin detail page; rows are not links.
- No `package-lock.json` (same reason as v1.0).
- Server cache and rate limiting are per serverless instance; Vercel edge caching is the shared layer.
- Language changes remount the current view, so data is requested again (served from the server cache) and the chart range returns to 7D.
- Keyless CoinGecko access has a low rate limit. The local call budget defaults to 10 per minute without a key and 25 with a demo key; set `COINGECKO_API_KEY` for production.
- Chart colors are monochrome by design; period change is shown in the badge.
- The status page is unchanged from v1.0 apart from its location and translation keys.

### Suggested commit message

```
feat: add v1.1 market dashboard

Replace the status overview with a market dashboard (global stats, Bitcoin
price chart, top assets, trending, movers) and add a Markets page with
pagination and sorting. Add /api/global, /api/markets, /api/chart and
/api/trending on the existing CoinGecko client with stale-data reporting.
Replace the native language select with an accessible dropdown, add a
desktop sidebar and mobile tab bar, and move system status to /status.
```

## v1.0 - Foundation

Status: complete.

### Delivered

- Vite project with ES modules, Vercel serverless functions under `api/`, `vercel.json` (SPA rewrite, security headers, CSP, function duration) and `.env.example`.
- Frontend: entry point, history-based router with parameter routes and lazy views, design tokens, base and layout CSS, responsive shell with navigation, i18n loader for EN, ES, PT and FR.
- Overview route showing the real status of the API and the market data provider from `GET /api/health`.
- Backend utilities in `api/_lib`: CoinGecko client, TTL cache with stale window, rate limiter, query validation, error model, handler wrapper.
- `GET /api/health` (`?check=upstream` also contacts the provider).
- Dev API middleware (`config/api-middleware.js`) that mirrors Vercel file-based routing, including `[param]` segments, for `vite` and `vite preview`.
- Unit tests with the Node test runner (`npm test`, no extra dependencies).

### Architecture

- `api/*.js` are Vercel functions. `api/_lib` is not exposed as endpoints.
- Success responses: `{ data, meta? }`. Errors: `{ error: { code, message, details? } }`.
- CoinGecko is reached only from `api/_lib/coingecko.js`. Credentials are read from environment variables and sent as request headers; they are never returned or logged.
- Upstream protection: response cache, shared in-flight requests, one retry on 5xx or network errors, 8 s timeout, cooldown after a 429, per-minute call budget, stale data served when the provider fails.
- Views export `{ mount(container, context) }` and may return an unmount function. Routes are declared in `src/routes.js`.
- Translations are loaded at runtime from `public/locales/<code>.json`. English is always loaded as the fallback.

### Environment variables

| Name | Purpose |
| --- | --- |
| `COINGECKO_API_KEY` | Optional. Without it the public CoinGecko host is used. |
| `COINGECKO_API_PLAN` | `demo` (default) or `pro`. Only applies when a key is set. |
| `COINGECKO_RATE_LIMIT_PER_MINUTE` | Optional override of the upstream call budget (defaults: public 10, demo 25, pro 300). |
| `API_RATE_LIMIT_PER_MINUTE` | Per-IP limit for `/api/*` (default 60). |

Never prefix the key with `VITE_`.

### Local development

```
npm install
npm run dev
npm test
npm run build
```

Edits under `api/_lib` need a dev server restart; edits to `api/*.js` entry files reload automatically.

### Tests performed

Unit tests (`npm test`, Node 22): 52 passed, 0 failed.

- Cache: TTL, stale window, LRU eviction, overwrite.
- Rate limiter: limit, reset, per-key isolation, bounded key count.
- Validation: defaults, parsing, unknown, repeated, malformed and inherited keys.
- CoinGecko client (mocked fetch): headers per plan, URL serialization, caching, request sharing, stale on failure, retry on 5xx and network errors, timeout mapping, 401/404/invalid JSON, 429 cooldown, call budget, unsafe paths.
- Handler: envelope, cache headers, 405, query parsing, per-IP limiting, error serialization, hidden internals on 500.
- Health: basic response, no secret exposure, reachable and degraded provider, 400 and 405 cases.
- Dev middleware (real HTTP server, fixture API directory): static, index and dynamic routes, query merging, decoding, 404, private modules, malformed paths, handler errors, passthrough.
- Router matching and i18n catalogs: identical keys in all four languages, no empty strings, placeholder parity, every referenced key exists.

Browser tests (Chromium via Playwright, project served without bundling, with the production CSP and the real API handlers): 42 of 42 passed.

- Overview rendering, status rows, refresh, language switching in all four languages, persistence, browser language detection and fallback.
- Not-found view, client-side navigation without reload, history back and forward, skip link and focus.
- Provider degraded, API unreachable, non-JSON 500, failed locale load, failed view module load with reload recovery.
- No console errors, failed requests or CSP violations; no horizontal overflow at 375 px and 320 px.

### Limitations

- `vite build` and `vite dev` could not be run: the build environment has no network access, so dependencies could not be installed. `vite.config.js` and the production build are unverified. The browser tests used the same source files and CSP without bundling.
- No `package-lock.json` was generated for the same reason. Run `npm install` and commit the lockfile.
- The provider check was tested against a mocked CoinGecko response; no live CoinGecko request was made.
- The reference image was not received, so the visual identity follows the written brief (white, pearl gray, black, silver, chrome).
- No web font is bundled; the type stack uses Inter when installed and system fonts otherwise.
- Cache and rate limiting are in memory per serverless instance. Vercel edge caching (`CACHE_CONTROL.edge`) is the shared layer for market endpoints in later versions.
- The Overview status panel is temporary and will be replaced by the market dashboard in v1.1 or later.
- The CSP allows images from CoinGecko hosts for later versions; `style-src 'self'` may need review when charts are added.

### Suggested commit message

```
feat: add v1.0 foundation

Vite app shell with router, design tokens and EN/ES/PT/FR i18n, Vercel
serverless utilities (CoinGecko client, cache, rate limiter, validation,
error handling) and GET /api/health.
```
