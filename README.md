# HFN Maps Clone — Agriculture in India

A fast, zero-build, zero-API-key interactive clone of [maps.hfn.ag](https://maps.hfn.ag/) covering **726 Indian districts** and **36 States/UTs** with Survey of India boundaries.

## Features
- **3 Basemaps**: Label-free **Terrain** (`ArcGIS World_Terrain_Base`), **Recent** (`NASA GIBS VIIRS NOAA-20` with date picker), and **Satellite** (`Sentinel-2 cloudless © EOX`).
- **10 Interactive Map Layers**: Major crops (crop + season filters), Crop yield, Soil types, Soil health (pH / organic carbon), Water (CGWB groundwater extraction / irrigation coverage), Land & vegetation (Cropland, NDVI, SMAP soil moisture, surface water, IMERG rainfall rate), Mandi prices, Mandis clusters, Rural infrastructure clusters, and regional Weather city pills.
- **Dynamic Legend & 1997–2025 Timeline**: Clickable dominant crop legend (shows live % share per selected district), reporting year selector, and animated timeline playback.
- **5-Tab Location Details Drawer**: Overview (with optional Open-Meteo weather enrichment), Crops (2015–2025 history bars + crop calendar), Soil & water (SoilGrids profile + CGWB tier), Mandis (commodity & 3-day freshness filters), and Nearby (1–100 km dashed radius circle + filtered sites).
- **Analytics & Planning Modals**: Analysis (35 spatial layers + ranked districts), Procurement (7-tab landed-cost calculator), Explore districts, Compare locations (up to 5 districts), Explore crops, Gov estimates, Saved places (localStorage), Data sources, Settings (6 UI languages: English, हिन्दी, ਪੰਜਾਬੀ, मराठी, தமிழ், తెలుగు), Share, and Credits wallet.
- **Field Boundaries Sub-App** (`boundaries.html`): Sentinel-2 satellite parcel overlays with crop reporting.
- **Map Tools**: Search autocomplete (`/` shortcut), area/distance measurement, suggestion pin flow (+1 credit), full screen, Fit India, My location, CSV export, and printable snapshot card.

## Local Development
No build step or package manager required — serve the directory with any static HTTP server:

```bash
python3 -m http.server 8181
# Open http://localhost:8181
```

## Deploy

### GitHub Pages (Included Workflow)
1. Push this repository to GitHub on the `main` branch.
2. In **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**.
3. The included `.github/workflows/deploy.yml` publishes the site automatically.

### Vercel
```bash
npx vercel --prod
```

### Netlify
Drag and drop this folder in Netlify or run:
```bash
npx netlify-cli deploy --prod --dir=.
```

### Docker / Google Cloud Run
```bash
docker build -t hfn-maps-clone .
docker run -p 8080:8080 hfn-maps-clone
```

## Project Structure
```text
├── index.html                  # Main interactive map application
├── boundaries.html             # Companion field boundaries sub-app
├── styles.css                  # Design system & responsive styles
├── assets/                     # Brand icon SVG & basemap preview thumbnails
├── data/
│   ├── india_districts.geojson # Simplified 726-district Survey of India GeoJSON
│   ├── india_states.geojson    # Simplified 36-state/UT GeoJSON
│   └── agri_data.js            # Agronomic dataset engine & helpers
├── js/
│   ├── map.js                  # Leaflet controller, basemaps, canvas choropleths
│   ├── ui.js                   # Legend, search autocomplete, 5-tab drawer, CSV
│   ├── modals.js               # Analysis, Procurement, Explore, Compare, Settings
│   └── app.js                  # State store, timeline playback, event wiring
├── vendor/                     # Self-hosted Leaflet 1.9.4 & Lucide 0.468.0
├── .github/workflows/deploy.yml
├── vercel.json
├── netlify.toml
└── Dockerfile
```

## Data Notice
All crop acreage, yield, mandi quote, groundwater, soil, and facility capacity figures are agronomically grounded demonstration values generated deterministically for local exploration (with realistic overrides for showcase districts such as Damoh, Pune, Ludhiana, Leh, and Kargil). District/state geometries derive from public DataMeet / `udit-001/india-maps-data` Survey of India boundaries. Optional live weather fetches from Open-Meteo and falls back gracefully when offline or rate-limited.
