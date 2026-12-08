# Aqua Insight — Frontend

A plain HTML, CSS and vanilla JavaScript frontend for the Telangana Water Quality Intelligence Portal.

## Run locally

From this folder, run:

```bash
python -m http.server 5500
```

Open:

- Landing page: http://localhost:5500/
- Dashboard: http://localhost:5500/portal/dashboard.html

No build step, package manager, framework, external UI library or external icon library is required.

## Structure

- `index.html` — public landing page.
- `portal/` — Dashboard, Map, Trends, Districts, Upload, Samples, Alerts, Audit and Reports.
- `css/styles.css` — shared design system and responsive page styles.
- `js/landing.js` — landing-page image carousel and responsive navigation.
- `js/portal.js` — shared portal rendering, page interactions and API requests.
- `assets/images/` — supplied water-treatment imagery and local visual assets.

## Backend integration

The frontend continues to call the existing FastAPI service at:

```js
const API = "http://127.0.0.1:8000";
```

The existing API route paths, HTTP methods, request payloads, CSV form-data fields and response handling have been retained. The frontend does not connect directly to TiDB.

The portal header now reports whether the API is reachable after a request is made. “API reachable” confirms that the configured HTTP service responded; it does not independently verify TiDB health.

If the backend is hosted at a different address, update the existing `API` constant in `js/portal.js` to the correct FastAPI base URL. For a deployed frontend, configure the production API URL and ensure the backend CORS policy permits the frontend origin.

## CSV upload

The existing CSV-only workflow is retained:

1. Select a registered treatment plant.
2. Select WQI or Water Safety assessment.
3. Download the matching CSV template.
4. Choose and validate a CSV file.
5. Submit it to the existing `/upload-csv` endpoint.

The frontend does not add Excel upload or direct database access.

## Important project limitations

- Live records and assessment results depend on the configured FastAPI backend.
- The frontend cannot confirm database availability when the backend is offline.
- The map page retains the existing project map implementation and its data source; validate plant coordinates and geographic accuracy before operational use.
- Machine-learning predictions and anomaly flags are review signals and do not replace verified laboratory testing.


## Editorial fan gallery update

The landing-page fan gallery is implemented in plain HTML, CSS and vanilla JavaScript:
- `index.html` — five destination cards and their order.
- `css/aqua-fan-gallery.css` — isolated editorial teal-and-gold card appearance.
- `js/aqua-fan-gallery.js` — responsive fan positioning, spring motion, hover/focus parting and keyboard navigation.

The card order follows the supplied editorial guide: Lab Measurements, Quality Assessments, Anomaly Signals, District Visibility, Stewardship Audit. Existing project destinations are retained (`samples.html`, `trends.html`, `alerts.html`, `districts.html`, `audits.html`).

The supplied guide's React/TSX component was translated into the project's required plain HTML/CSS/JavaScript structure; no React, TypeScript, build step or external UI library was introduced.
