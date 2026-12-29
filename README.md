# Kenya Lake Water Level Monitor & Climate Impact Assessment

**File:** `kenya_lake_monitor.js`  
**Lakes:** Victoria · Bogoria · Baringo · Naivasha · Nakuru · Elementaita · Turkana  
**Method:** Sentinel-2 MNDWI + JRC Global Surface Water

---

## Overview

Tracks inter-annual and seasonal lake surface area change, quantifying humanitarian, agricultural and infrastructure impacts of lake swelling (inundation) and recession (reclamation). Covers all major Kenyan Rift Valley lakes including three Ramsar wetlands.

## SDG Alignment

| SDG | Relevance |
|-----|-----------|
| SDG 6 Clean Water | Freshwater resource monitoring |
| SDG 11 Sustainable Cities | Flood displacement, urban exposure |
| SDG 13 Climate Action | Climate-driven lake level change |
| SDG 1 No Poverty | Community displacement, livelihoods |
| SDG 2 Zero Hunger | Cropland inundation, food security |
| SDG 15 Life on Land | Ramsar wetlands, ecosystem change |

**ESG Themes:** Climate Resilience · Water Security · Ecosystem Services · Disaster Risk Reduction · Biodiversity

---

## Lake Characteristics

| Lake | Type | Ramsar | Key concern |
|------|------|--------|-------------|
| Victoria | Freshwater | No | Largest lake in Africa; shared with Uganda/Tanzania |
| Bogoria | Soda/alkaline | Yes | Flamingo habitat; rising levels |
| Baringo | Freshwater | No | Rising since 2013 due to excess rainfall |
| Naivasha | Freshwater | No | Critical to Kenya's horticulture exports |
| Nakuru | Soda/alkaline | Yes | Flamingo/pelican habitat; rising since 2010 |
| Elementaita | Soda/alkaline | Yes + WHC | Rising levels threatening shoreline communities |
| Turkana | Freshwater | No | World's largest desert lake; climate indicator |

---

## Methodology

```
MNDWI = (Green B3 − SWIR B12) / (Green B3 + SWIR B12)   [Xu 2006]
Lake Gain = water in comparison period BUT NOT in baseline
Lake Loss = water in baseline BUT NOT in comparison period
```

Long-term trend from JRC Monthly Water History 2000–2021.

> **Note for soda lakes (Bogoria, Nakuru, Elementaita):** Use lower MNDWI threshold (~0.0) due to surface reflectance from algae and salts.

---

## Parameters

| Parameter | Default | Description |
|-----------|---------|-------------|
| Lake | Naivasha | Select from 7 lakes |
| Baseline year | 2020 | Reference period |
| Baseline month | Jan | Reference month |
| Comparison year | 2024 | Current period |
| Comparison month | May | Current month |
| MNDWI threshold | 0.1 | Water detection cutoff |
| Max cloud % | 20 | Sentinel-2 filter |

---

## Impact Assessment (on gained area)

| Impact | Dataset | Resolution |
|--------|---------|-----------|
| People displaced | GHSL 2020 | 100 m |
| Cropland affected | ESA WorldCover class 40 | 10 m |
| Urban area affected | ESA WorldCover class 50 | 10 m |
| Road length estimate | Proxy from affected land use density | Estimated |

---

## Outputs

| Output | Description |
|--------|-------------|
| Baseline water extent | Blue = historical lake boundary |
| Comparison water extent | Darker blue = current boundary |
| Lake gain (swelling) | Blue = new inundation |
| Lake loss (reclamation) | Red = water gone |
| Displaced population | Heat map |
| Affected cropland | Green overlay |
| Affected urban | Grey overlay |
| Net change (ha, %) | With baseline comparison |

## Charts

1. Water surface area — baseline vs comparison (bar)
2. Gain vs loss breakdown (bar)
3. Impact of swelling: people, cropland, urban (bar)
4. JRC annual max water area 2000–2021 time series (line)
5. **Compare All Lakes** — all 7 lakes side by side (2 charts)

## Exports

- Lake gain raster (GeoTIFF, 30m)
- Lake loss raster (GeoTIFF, 30m)
- Gain polygons (SHP)
- Full statistics CSV (15 fields)

---

## Datasets

| Dataset | ID | Resolution |
|---------|----|-----------|
| Sentinel-2 SR | `COPERNICUS/S2_SR_HARMONIZED` | 10 m |
| JRC Monthly History | `JRC/GSW1_4/MonthlyHistory` | 30 m |
| JRC Surface Water | `JRC/GSW1_4/GlobalSurfaceWater` | 30 m |
| GHSL Population R2023A (2020) | `JRC/GHSL/P2023A/GHS_POP` | 100 m |
| ESA WorldCover | `ESA/WorldCover/v200` | 10 m |
| FAO GAUL | `FAO/GAUL/2015/level2` | Vector |

---

## How to run

1. Sign in at [code.earthengine.google.com](https://code.earthengine.google.com). A Google Earth Engine account is required.
2. Create a new script, paste in the contents of [`kenya_lake_monitor.js`](kenya_lake_monitor.js) and click **Run**.
3. Set the area, dates and parameters in the side panel, then run the analysis.
4. Start any exports from the **Tasks** tab. They are saved to your Google Drive.

## License

[MIT](LICENSE)

## Author

**Kevin Ng'eno Kipyegon** · [Portfolio](https://kngeno.github.io/#earth-engine) · [LinkedIn](https://www.linkedin.com/in/ngenokipyegon/)
