# Hinundayan Interactive Hazard & Evacuation WebGIS

A Leaflet.js academic WebGIS using the supplied Hinundayan, Southern Leyte datasets.

## Files
- `index.html`, `style.css`, `script.js`: application source
- `data/hinundayan_hazards.geojson`: 46-feature GeoJSON FeatureCollection
- `data/hinundayan_all_features.csv`: unified CSV matching the GeoJSON
- `data/evacuation_centers.csv`, `data/flood_indicators.csv`, `data/landslide_indicators.csv`, `data/screening_point.csv`: source tables
- `data/embedded_geojson.js`: fallback dataset so the application can run when pasted into CodePen
- `codepen/`: copy-ready HTML, CSS, and JS panel contents

## Run locally
Open a terminal in this project folder and run:
```bash
python -m http.server 8000
```
Then open `http://localhost:8000`.

Do not open `index.html` directly using `file://`; browsers block `fetch()` requests from local files.

## Deploy to GitHub Pages
1. Create a public GitHub repository.
2. Upload the complete contents of this folder (not just the ZIP).
3. Keep `index.html`, `style.css`, `script.js`, and the `data/` folder at the repository root as shown:
```
repository/
  index.html
  style.css
  script.js
  data/
    hinundayan_hazards.geojson
    embedded_geojson.js
    hinundayan_all_features.csv
    ...
```
4. In GitHub, open **Settings → Pages**.
5. Under Build and deployment, choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
6. Wait for deployment and open the published URL. Check that the map, markers, popups, basemaps, and layer checkboxes work.

## Run in CodePen
Use the three ready-to-paste files in `codepen/`:
- Paste `codepen/index.html.txt` into CodePen's HTML panel.
- Paste `codepen/style.css.txt` into its CSS panel.
- Paste `codepen/script.js.txt` into its JS panel.
The CodePen JavaScript includes the full GeoJSON as an embedded object, so it does not need a local `data/` folder or a GitHub Raw URL.
In CodePen Settings → JavaScript, no extra library is required because Leaflet is loaded from CDN in the HTML panel.

## Data interpretation and limitations
- 46 features: 17 facility records, 15 flood indicators, 13 landslide indicators, and 1 screening point.
- GeoJSON point coordinates use `[longitude, latitude]`; the source CSV tables retain separate `latitude` and `longitude` columns.
- The supplied landslide label `Low/Moderate` is preserved in `original_risk_label` and normalized to `Moderate` for map styling.
- Facility status is retained exactly as supplied: `Potential`, `Previously assessed`, or `Proposed`. These are not all confirmed/designated evacuation centers. Verify designation, structural safety, capacity, accessibility, and operational status with the LGU/MDRRMO before operational use.
- Flood and landslide records are point indicators, not polygon hazard zones. Do not interpret them as complete hazard extents.
- The supplied Amaga screening point is used as the reference marker because no verified Municipal Hall/CDRRMO coordinates were supplied. It is explicitly labelled unverified.
- Some hazard and facility records share coordinates because that is how the source data was provided. Each remains a separate record/layer feature.

## Color scheme
- High: `#D62828`
- Moderate: `#F4A261`
- Low: `#2A9D62`
- Potential / previously assessed facilities: `#1677B8`
- Proposed facilities: `#7952A3`
- Unclassified / screening: `#929DA5`

## Technical modules demonstrated
Semantic HTML5; CSS styling and responsive Grid/Flexbox; Leaflet map initialization; two raster basemaps and layer switcher; JavaScript coordinate variables and reference marker; GeoJSON FeatureCollection; source CSV and converted GeoJSON; dynamic fetch with embedded fallback; popup attribute extraction; conditional point styling; legend and interactive layer controls; GitHub Pages deployment documentation.
