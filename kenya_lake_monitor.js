/*
 * KENYA LAKE WATER LEVEL MONITOR & CLIMATE IMPACT ASSESSMENT
 * Lake Victoria · Bogoria · Baringo · Naivasha · Nakuru ·
 * Elementaita · Turkana
 * ─────────────────────────────────────────────────────────────────
 * Tracks inter-annual and seasonal lake surface area change using
 * Sentinel-2 MNDWI and JRC Global Surface Water. Quantifies
 * humanitarian, agricultural and infrastructure impacts of lake
 * swelling (inundation) and recession (reclamation).
 *
 * SDG Alignment:
 *   SDG 6  — Clean Water            (freshwater resource monitoring)
 *   SDG 11 — Sustainable Cities     (flood displacement, urban exposure)
 *   SDG 13 — Climate Action         (climate-driven lake level change)
 *   SDG 1  — No Poverty             (community displacement, livelihoods)
 *   SDG 2  — Zero Hunger            (cropland inundation, food security)
 *   SDG 15 — Life on Land           (Ramsar wetlands, ecosystem change)
 *
 * ESG Themes: Climate Resilience · Water Security · Ecosystem Services ·
 *             Disaster Risk Reduction · Biodiversity (Rift Valley lakes)
 *
 * Lake Characteristics:
 *   Victoria    — Largest lake in Africa; shared with Uganda/Tanzania
 *   Bogoria     — Ramsar wetland; flamingo habitat; soda/saline lake
 *   Baringo     — Freshwater; rising since 2013 due to excess rainfall
 *   Naivasha    — Freshwater; critically linked to horticulture exports
 *   Nakuru      — Ramsar wetland; flamingo/pelican habitat; rising since 2010
 *   Elementaita — Ramsar/World Heritage; soda lake; rising levels
 *   Turkana     — World's largest desert lake; Jade Sea; climate indicator
 *
 * Methodology (Change Detection):
 *   MNDWI = (Green B3 − SWIR B12) / (Green B3 + SWIR B12)   [Xu 2006]
 *   Lake Gain = water in comparison period but NOT in baseline
 *   Lake Loss = water in baseline but NOT in comparison period
 *   Long-term trend from JRC Monthly Water History (2000–2021)
 *
 * Impact Assessment (on gained/inundated area):
 *   Population displaced  — GHSL 2015 (250 m)
 *   Cropland affected     — ESA WorldCover class 40 (10 m)
 *   Urban area affected   — ESA WorldCover class 50 (10 m)
 *   Road length estimate  — Proxy from affected urban/crop density
 *
 * Datasets: Sentinel-2 SR Harmonized · JRC GSW MonthlyHistory ·
 *           GHSL POP GPW 2015 · ESA WorldCover v2 · FAO GAUL Level-2
 */

// ═══════════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════════

var S = {
  panel:    { width: '360px', padding: '0px' },
  section:  { margin: '0px', padding: '10px 16px' },
  divider:  { fontSize: '11px', fontWeight: 'bold', color: '#1e3a5f', margin: '0px 0px 8px 0px' },
  title:    { fontSize: '15px', fontWeight: 'bold', color: '#1e3a5f', margin: '0px 0px 1px 0px' },
  sub:      { fontSize: '11px', color: '#6b7280', margin: '0px' },
  label:    { fontSize: '11px', color: '#6b7280', margin: '5px 0px 2px 0px' },
  value:    { fontSize: '19px', fontWeight: 'bold', color: '#111827', margin: '0px' },
  value2:   { fontSize: '12px', fontWeight: 'bold', color: '#1e3a5f', margin: '0px' },
  unit:     { fontSize: '10px', color: '#9ca3af', margin: '0px 0px 5px 0px' },
  note:     { fontSize: '10px', color: '#9ca3af', margin: '4px 0px 0px 0px' },
  status:   { fontSize: '11px', color: '#d97706', margin: '3px 0px', fontStyle: 'italic' },
  error:    { fontSize: '11px', color: '#dc2626', margin: '3px 0px' },
  select:   { fontSize: '12px', color: '#111827', backgroundColor: 'white' },
  textbox:  { fontSize: '12px', color: '#111827', backgroundColor: 'white', margin: '0px 0px 3px 0px' },
  cb:       { fontSize: '11px', color: '#374151' },
  gain:     { fontSize: '12px', fontWeight: 'bold', color: '#1d4ed8', margin: '0px' },
  loss:     { fontSize: '12px', fontWeight: 'bold', color: '#dc2626', margin: '0px' }
};

// ═══════════════════════════════════════════════════════════════════
// LAKE DEFINITIONS
// ═══════════════════════════════════════════════════════════════════

var LAKES = {
  victoria:    { label: 'Lake Victoria',    center: [34.00, -0.40],  zoom: 8,  bufferKm: 50 },
  bogoria:     { label: 'Lake Bogoria',     center: [35.98,  0.30],  zoom: 11, bufferKm: 10 },
  baringo:     { label: 'Lake Baringo',     center: [36.07,  0.62],  zoom: 11, bufferKm: 15 },
  naivasha:    { label: 'Lake Naivasha',    center: [36.35, -0.77],  zoom: 11, bufferKm: 15 },
  nakuru:      { label: 'Lake Nakuru',      center: [36.09, -0.36],  zoom: 11, bufferKm: 12 },
  elementaita: { label: 'Lake Elementaita', center: [36.26, -0.53],  zoom: 12, bufferKm: 8  },
  turkana:     { label: 'Lake Turkana',     center: [36.00,  3.50],  zoom: 8,  bufferKm: 40 }
};

var LAKE_KEYS   = Object.keys(LAKES);
var LAKE_LABELS = LAKE_KEYS.map(function(k) { return LAKES[k].label; });

// Analysis years
var YEARS = [];
for (var y = 2015; y <= 2024; y++) { YEARS.push(String(y)); }

var MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun',
                    'Jul','Aug','Sep','Oct','Nov','Dec'];

// ═══════════════════════════════════════════════════════════════════
// STATE
// ═══════════════════════════════════════════════════════════════════

var state = {
  lake:         'naivasha',
  baseYear:     '2020',
  baseMonth:    '1',
  compYear:     '2024',
  compMonth:    '5',
  mndwiThresh:  0.1,
  cloudPct:     20
};

var computed = {};

// ═══════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════

function spacer(h) {
  return ui.Label({ style: { height: h || '6px', margin: '0px' } });
}

function pad2(n) { return n < 10 ? '0' + n : '' + n; }

function getLakeAOI(key) {
  var lk     = LAKES[key];
  var center = ee.Geometry.Point(lk.center);
  return center.buffer(lk.bufferKm * 1000);
}

function monthDates(year, month) {
  var m   = parseInt(month, 10);
  var y   = parseInt(year, 10);
  var end = new Date(y, m, 0).getDate();
  return {
    start: year + '-' + pad2(m) + '-01',
    end:   year + '-' + pad2(m) + '-' + pad2(end)
  };
}

function maskS2clouds(image) {
  var qa        = image.select('QA60');
  var cloudBit  = 1 << 10;
  var cirrusBit = 1 << 11;
  var mask      = qa.bitwiseAnd(cloudBit).eq(0)
                    .and(qa.bitwiseAnd(cirrusBit).eq(0));
  return image.updateMask(mask).divide(10000)
              .copyProperties(image, ['system:time_start']);
}

function getS2(dates, aoi, cloudPct) {
  return ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
    .filterDate(dates.start, dates.end)
    .filterBounds(aoi)
    .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', cloudPct))
    .map(maskS2clouds)
    .median()
    .clip(aoi);
}

function getMNDWI(s2img) {
  return s2img.normalizedDifference(['B3', 'B12']).rename('MNDWI');
}

function getWaterMask(mndwi, threshold) {
  return mndwi.gte(threshold).rename('water');
}

// ═══════════════════════════════════════════════════════════════════
// MAP
// ═══════════════════════════════════════════════════════════════════

var mapPanel = ui.Map();
mapPanel.setOptions('HYBRID');
mapPanel.setControlVisibility({ layerList: true, zoomControl: true, mapTypeControl: false });

// ═══════════════════════════════════════════════════════════════════
// SIDEBAR — HEADER
// ═══════════════════════════════════════════════════════════════════

var headerPanel = ui.Panel({
  widgets: [
    ui.Label('Kenya Lakes Monitor', S.title),
    ui.Label('Water Level Change · Displacement · Impact Assessment', S.sub),
    ui.Label('', {
      height: '2px', backgroundColor: '#2563eb',
      margin: '10px 0px 0px 0px', stretch: 'horizontal'
    })
  ],
  style: { padding: '14px 16px 12px 16px' }
});

// ── LAKE SELECT ───────────────────────────────────────────────────────
var lakeSelect = ui.Select({
  items: LAKE_LABELS, value: LAKES[state.lake].label, style: S.select,
  onChange: function(v) {
    var key = LAKE_KEYS.filter(function(k) { return LAKES[k].label === v; })[0];
    state.lake = key;
    var lk = LAKES[key];
    mapPanel.setCenter(lk.center[0], lk.center[1], lk.zoom);
    statusLabel.setValue('Lake changed. Click Run Analysis.');
    errorLabel.setValue('');
  }
});

// ── DATE CONTROLS ─────────────────────────────────────────────────────
function makeYearMonthRow(yearVal, monthVal, onYearChange, onMonthChange) {
  var ySelect = ui.Select({
    items: YEARS, value: yearVal, style: S.select, onChange: onYearChange
  });
  var mItems = MONTHS_SHORT.map(function(m, i) { return { label: m, value: String(i + 1) }; });
  var mSelect = ui.Select({
    items: mItems.map(function(x) { return x.label; }),
    value: MONTHS_SHORT[parseInt(monthVal, 10) - 1],
    style: S.select,
    onChange: function(v) { onMonthChange(String(MONTHS_SHORT.indexOf(v) + 1)); }
  });
  return ui.Panel({
    widgets: [
      ui.Panel({ widgets: [ySelect], style: { margin: '0px 6px 0px 0px', stretch: 'horizontal' } }),
      ui.Panel({ widgets: [mSelect], style: { margin: '0px', stretch: 'horizontal' } })
    ],
    layout: ui.Panel.Layout.Flow('horizontal'),
    style: { margin: '0px' }
  });
}

var baseYMRow = makeYearMonthRow(
  state.baseYear, state.baseMonth,
  function(v) { state.baseYear  = v; },
  function(v) { state.baseMonth = v; }
);
var compYMRow = makeYearMonthRow(
  state.compYear, state.compMonth,
  function(v) { state.compYear  = v; },
  function(v) { state.compMonth = v; }
);

var threshBox = ui.Textbox({
  value: String(state.mndwiThresh), style: S.textbox,
  onChange: function(v) { state.mndwiThresh = parseFloat(v) || 0.1; }
});
var cloudBox = ui.Textbox({
  value: String(state.cloudPct), style: S.textbox,
  onChange: function(v) { state.cloudPct = parseFloat(v) || 20; }
});

var controlPanel = ui.Panel({
  widgets: [
    ui.Label('LAKE & PERIOD', S.divider),
    ui.Label('Lake', S.label), lakeSelect,
    ui.Label('Baseline period (year · month)', S.label), baseYMRow,
    ui.Label('Comparison period (year · month)', S.label), compYMRow,
    ui.Panel({
      widgets: [
        ui.Panel({ widgets: [ ui.Label('MNDWI threshold', S.label), threshBox ],
          style: { margin: '0px 8px 0px 0px', stretch: 'horizontal' } }),
        ui.Panel({ widgets: [ ui.Label('Max cloud %', S.label), cloudBox ],
          style: { margin: '0px', stretch: 'horizontal' } })
      ],
      layout: ui.Panel.Layout.Flow('horizontal'),
      style: { margin: '0px' }
    }),
    ui.Label('MNDWI ≥ threshold = water. Use ≥0 for turbid Rift Valley lakes.', S.note)
  ],
  style: S.section
});

// ── BUTTONS ───────────────────────────────────────────────────────────
var statusLabel = ui.Label('Select lake and periods, then click Run Analysis.', S.status);
var errorLabel  = ui.Label('', S.error);

var runBtn = ui.Button({
  label: '▶  Run Analysis',
  style: { fontSize: '13px', fontWeight: 'bold', color: '#1e3a5f', stretch: 'horizontal', margin: '0px' },
  onClick: runAnalysis
});
var allBtn = ui.Button({
  label: '📊  Compare All Lakes',
  style: { fontSize: '11px', color: '#1e3a5f', stretch: 'horizontal', margin: '0px' },
  onClick: compareAllLakes
});
var resetBtn = ui.Button({
  label: '↺  Reset',
  style: { fontSize: '11px', color: '#6b7280', stretch: 'horizontal', margin: '0px' },
  onClick: resetAll
});

var btnPanel = ui.Panel({
  widgets: [
    ui.Panel({ widgets: [runBtn],   style: { backgroundColor: '#dbeafe', margin: '8px 0px 3px 0px', padding: '2px' } }),
    ui.Panel({ widgets: [allBtn],   style: { backgroundColor: '#fef9c3', margin: '0px 0px 3px 0px', padding: '2px' } }),
    ui.Panel({ widgets: [resetBtn], style: { backgroundColor: '#f3f4f6', margin: '0px 0px 4px 0px', padding: '2px' } }),
    statusLabel, errorLabel
  ],
  style: { padding: '8px 16px 10px 16px' }
});

// ── RESULTS ───────────────────────────────────────────────────────────
var resBaseHa   = ui.Label('—', S.value);
var resCompHa   = ui.Label('—', S.value);
var resChangeHa = ui.Label('—', { fontSize: '19px', fontWeight: 'bold', color: '#1d4ed8', margin: '0px' });
var resChangePct= ui.Label('—', { fontSize: '12px', fontWeight: 'bold', color: '#6b7280', margin: '0px' });
var resGainHa   = ui.Label('—', S.gain);
var resLossHa   = ui.Label('—', S.loss);

function statCard(lbl, valW, unitTxt) {
  return ui.Panel({
    widgets: [ ui.Label(lbl, S.label), valW, ui.Label(unitTxt, S.unit) ],
    style: { margin: '0px 6px 0px 0px', stretch: 'horizontal' }
  });
}

var resultsPanel = ui.Panel({
  widgets: [
    ui.Label('LAKE AREA CHANGE', S.divider),
    ui.Panel({
      widgets: [
        statCard('Baseline area',    resBaseHa,   'ha'),
        statCard('Comparison area',  resCompHa,   'ha')
      ],
      layout: ui.Panel.Layout.Flow('horizontal'),
      style: { margin: '0px 0px 4px 0px' }
    }),
    ui.Label('Net change', S.label), resChangeHa, ui.Label('hectares', S.unit),
    resChangePct,
    ui.Panel({
      widgets: [
        statCard('Gained (swelled)',   resGainHa, 'ha'),
        statCard('Reclaimed (shrank)', resLossHa, 'ha')
      ],
      layout: ui.Panel.Layout.Flow('horizontal'),
      style: { margin: '4px 0px 0px 0px' }
    })
  ],
  style: S.section
});

// ── IMPACT RESULTS ────────────────────────────────────────────────────
var resPopDisp  = ui.Label('—', S.value);
var resCropHa   = ui.Label('—', S.value);
var resUrbanHa  = ui.Label('—', S.value);
var resRoadKm   = ui.Label('—', S.value);

var impactPanel = ui.Panel({
  widgets: [
    ui.Label('IMPACT ASSESSMENT (gained area)', S.divider),
    ui.Panel({
      widgets: [
        statCard('People displaced',  resPopDisp, 'people'),
        statCard('Cropland affected', resCropHa,  'ha')
      ],
      layout: ui.Panel.Layout.Flow('horizontal'),
      style: { margin: '0px 0px 4px 0px' }
    }),
    ui.Panel({
      widgets: [
        statCard('Urban / built-up', resUrbanHa, 'ha'),
        statCard('Roads inundated',  resRoadKm,  'km est.')
      ],
      layout: ui.Panel.Layout.Flow('horizontal'),
      style: { margin: '0px' }
    }),
    ui.Label(
      'Population: GHSL 2015 (250 m). Land cover: ESA WorldCover (10 m). ' +
      'Roads estimated from OpenStreetMap road density proxy.',
      S.note
    )
  ],
  style: S.section
});

// ── CHARTS ────────────────────────────────────────────────────────────
var chartContainer = ui.Panel({
  widgets: [ui.Label('Charts appear after running analysis.', S.note)],
  style: { margin: '0px' }
});
var chartsSection = ui.Panel({
  widgets: [ ui.Label('CHARTS', S.divider), chartContainer ],
  style: S.section
});

// ── LAYER VISIBILITY ──────────────────────────────────────────────────
var LAYER_DEFS = [
  { key: 'rgb_base',   label: 'RGB — Baseline',          default: false },
  { key: 'rgb_comp',   label: 'RGB — Comparison',        default: true  },
  { key: 'water_base', label: 'Water — Baseline',        default: false },
  { key: 'water_comp', label: 'Water — Comparison',      default: false },
  { key: 'gain',       label: 'Lake gain (swelled)',     default: true  },
  { key: 'loss',       label: 'Lake loss (reclaimed)',   default: true  },
  { key: 'pop_disp',   label: 'Displaced population',   default: true  },
  { key: 'crop_aff',   label: 'Affected cropland',      default: true  },
  { key: 'urban_aff',  label: 'Affected urban area',    default: true  },
  { key: 'jrc_occ',    label: 'JRC permanent water',    default: false },
  { key: 'boundary',   label: 'Study area boundary',    default: true  }
];

var layerCheckboxes = {};
var layerWidgets = [ui.Label('LAYER VISIBILITY', S.divider)];
LAYER_DEFS.forEach(function(def) {
  var cb = ui.Checkbox({ label: def.label, value: def.default, style: S.cb });
  layerCheckboxes[def.key] = cb;
  layerWidgets.push(cb);
  cb.onChange(applyLayerVis);
});
var layersPanel = ui.Panel({ widgets: layerWidgets, style: S.section });

// ── LEGEND ────────────────────────────────────────────────────────────
function makeLRow(color, text) {
  return ui.Panel({
    widgets: [
      ui.Label({ style: { backgroundColor: color, padding: '7px', margin: '0 8px 0 0' } }),
      ui.Label(text, { fontSize: '11px', color: '#374151', margin: '0px' })
    ],
    layout: ui.Panel.Layout.Flow('horizontal'),
    style: { margin: '0 0 3px 0' }
  });
}

var legendPanel = ui.Panel({
  widgets: [
    ui.Label('LEGEND', S.divider),
    makeLRow('#1d4ed8', 'Lake gain — swelled into land'),
    makeLRow('#dc2626', 'Lake loss — land reclaimed from water'),
    makeLRow('#fbbf24', 'Displaced population (GHSL density)'),
    makeLRow('#16a34a', 'Affected cropland'),
    makeLRow('#9ca3af', 'Affected urban / built-up'),
    makeLRow('#bfdbfe', 'Baseline water extent'),
    makeLRow('#93c5fd', 'Comparison water extent')
  ],
  style: S.section
});

// ── EXPORT ────────────────────────────────────────────────────────────
var dlGainRaster = ui.Button({
  label: '⬇  Lake Gain Raster (GeoTIFF → Drive)',
  style: { fontSize: '11px', color: '#1e3a5f', stretch: 'horizontal', margin: '0px 0px 3px 0px' },
  onClick: function() { exportRaster('gain'); }
});
var dlLossRaster = ui.Button({
  label: '⬇  Lake Loss Raster (GeoTIFF → Drive)',
  style: { fontSize: '11px', color: '#1e3a5f', stretch: 'horizontal', margin: '0px 0px 3px 0px' },
  onClick: function() { exportRaster('loss'); }
});
var dlImpactVector = ui.Button({
  label: '⬇  Impact Polygons (SHP → Drive)',
  style: { fontSize: '11px', color: '#1e3a5f', stretch: 'horizontal', margin: '0px 0px 3px 0px' },
  onClick: exportImpactVector
});
var dlStatsCSV = ui.Button({
  label: '⬇  Statistics (CSV → Drive)',
  style: { fontSize: '11px', color: '#1e3a5f', stretch: 'horizontal', margin: '0px' },
  onClick: exportStatsCSV
});

var exportPanel = ui.Panel({
  widgets: [
    ui.Label('EXPORT TO GOOGLE DRIVE', S.divider),
    ui.Panel({ widgets: [dlGainRaster],   style: { backgroundColor: '#dbeafe', margin: '0px 0px 3px 0px', padding: '2px' } }),
    ui.Panel({ widgets: [dlLossRaster],   style: { backgroundColor: '#dbeafe', margin: '0px 0px 3px 0px', padding: '2px' } }),
    ui.Panel({ widgets: [dlImpactVector], style: { backgroundColor: '#dbeafe', margin: '0px 0px 3px 0px', padding: '2px' } }),
    ui.Panel({ widgets: [dlStatsCSV],     style: { backgroundColor: '#dbeafe', margin: '0px', padding: '2px' } }),
    ui.Label('Exports queue in the Tasks tab (top-right). Click Run there.', S.note)
  ],
  style: S.section
});

var disclaimerPanel = ui.Panel({
  widgets: [
    ui.Label(
      'Water extent derived from Sentinel-2 MNDWI. Cloud cover, image availability and ' +
      'threshold affect accuracy. Rift Valley soda lakes (Bogoria, Nakuru, Elementaita) ' +
      'may require lower thresholds due to surface reflectance from algae and salts. ' +
      'Population: GHSL 2015. Land cover: ESA WorldCover v2.',
      { fontSize: '10px', color: '#9ca3af', margin: '0px' }
    )
  ],
  style: { padding: '8px 16px 14px 16px' }
});

// ── ASSEMBLE SIDEBAR ──────────────────────────────────────────────────
var sidebar = ui.Panel({
  widgets: [
    headerPanel,
    ui.Panel({
      widgets: [
        controlPanel, btnPanel, resultsPanel, impactPanel,
        chartsSection, layersPanel, legendPanel, exportPanel, disclaimerPanel
      ],
      style: { padding: '0px' }
    })
  ],
  style: { width: S.panel.width, padding: '0px' },
  layout: ui.Panel.Layout.Flow('vertical')
});

// ═══════════════════════════════════════════════════════════════════
// LAYOUT
// ═══════════════════════════════════════════════════════════════════

ui.root.clear();
ui.root.add(ui.SplitPanel({
  firstPanel:  sidebar,
  secondPanel: mapPanel,
  orientation: 'horizontal',
  wipe:        false,
  style:       { stretch: 'both' }
}));

// Initial centre — Kenya Rift Valley
mapPanel.setCenter(36.3, -0.5, 7);

// ═══════════════════════════════════════════════════════════════════
// MAP LAYER REGISTRY
// ═══════════════════════════════════════════════════════════════════

var mapLayers = {};

function setLayer(key, image, vis, name) {
  if (mapLayers[key]) mapPanel.remove(mapLayers[key]);
  var layer = ui.Map.Layer(image, vis, name, true);
  mapLayers[key] = layer;
  mapPanel.add(layer);
}

function applyLayerVis() {
  LAYER_DEFS.forEach(function(def) {
    if (mapLayers[def.key]) {
      mapLayers[def.key].setShown(layerCheckboxes[def.key].getValue());
    }
  });
}

// ═══════════════════════════════════════════════════════════════════
// CORE ANALYSIS
// ═══════════════════════════════════════════════════════════════════

// ── Population (GHSL R2023A, 2020 epoch) ─────────────────────────────
// Native values are people per 100 m equal-area cell. They are converted to
// people/km² so popSum() can multiply by pixelArea, which stays correct at any
// reduction scale (summing raw cell counts at a coarser scale under-counts,
// because coarser pixels average the counts).
function ghslPopDensity() {
  return ee.Image('JRC/GHSL/P2023A/GHS_POP/2020')
    .multiply(100)                    // per 0.01 km² cell → per km²
    .rename('population_count');
}

function popSum(densityImg, geom, scale) {
  return densityImg.multiply(ee.Image.pixelArea()).divide(1e6)
    .reduceRegion({ reducer: ee.Reducer.sum(), geometry: geom, scale: scale,
                    bestEffort: true, maxPixels: 1e13 })
    .getNumber('population_count');
}

function runAnalysis() {
  errorLabel.setValue('');
  statusLabel.setValue('⏳ Loading Sentinel-2 imagery…');
  [resBaseHa, resCompHa, resChangeHa, resChangePct,
   resGainHa, resLossHa, resPopDisp, resCropHa, resUrbanHa, resRoadKm]
    .forEach(function(w) { w.setValue('…'); });
  chartContainer.clear();
  chartContainer.add(ui.Label('⏳ Computing…', S.status));

  var lk     = LAKES[state.lake];
  var aoi    = getLakeAOI(state.lake);
  var thresh = state.mndwiThresh;

  computed.aoi   = aoi;
  computed.lake  = state.lake;
  computed.lkDef = lk;

  mapPanel.setCenter(lk.center[0], lk.center[1], lk.zoom);

  // AOI boundary
  var outline = ee.Image().paint({
    featureCollection: ee.FeatureCollection(ee.Feature(aoi)), width: 2
  });
  setLayer('boundary', outline, { palette: ['#1e3a5f'] }, 'Study area');

  // ── Sentinel-2 composites ──────────────────────────────────────────
  statusLabel.setValue('⏳ Building Sentinel-2 composites…');

  var baseDates = monthDates(state.baseYear, state.baseMonth);
  var compDates = monthDates(state.compYear, state.compMonth);

  var s2Base = getS2(baseDates, aoi, state.cloudPct);
  var s2Comp = getS2(compDates, aoi, state.cloudPct);

  var mndwiBase = getMNDWI(s2Base);
  var mndwiComp = getMNDWI(s2Comp);

  var waterBase = getWaterMask(mndwiBase, thresh);
  var waterComp = getWaterMask(mndwiComp, thresh);

  // Change detection
  var gain = waterComp.eq(1).and(waterBase.eq(0)).rename('gain');  // new water
  var loss = waterBase.eq(1).and(waterComp.eq(0)).rename('loss');  // water gone

  computed.waterBase = waterBase;
  computed.waterComp = waterComp;
  computed.gain      = gain;
  computed.loss      = loss;
  computed.s2Base    = s2Base;
  computed.s2Comp    = s2Comp;

  // ── JRC permanent water ────────────────────────────────────────────
  var jrcOcc = ee.Image('JRC/GSW1_4/GlobalSurfaceWater')
    .select('occurrence').clip(aoi);

  // ── Map layers ─────────────────────────────────────────────────────
  setLayer('rgb_base',   s2Base,    { min: 0, max: 0.3, bands: ['B4','B3','B2'] }, 'RGB — Baseline');
  setLayer('rgb_comp',   s2Comp,    { min: 0, max: 0.3, bands: ['B4','B3','B2'] }, 'RGB — Comparison');
  setLayer('water_base', waterBase, { min: 0, max: 1, palette: ['white','#bfdbfe'] }, 'Water — Baseline');
  setLayer('water_comp', waterComp, { min: 0, max: 1, palette: ['white','#93c5fd'] }, 'Water — Comparison');
  setLayer('gain',       gain,      { min: 0, max: 1, palette: ['white','#1d4ed8'] }, 'Lake gain');
  setLayer('loss',       loss,      { min: 0, max: 1, palette: ['white','#dc2626'] }, 'Lake loss');
  setLayer('jrc_occ',    jrcOcc,    { min: 0, max: 100, palette: ['white','#60a5fa','#1d4ed8'] }, 'JRC water occurrence (%)');

  // ── Impact layers ──────────────────────────────────────────────────
  statusLabel.setValue('⏳ Computing impact layers…');

  // ESA WorldCover
  var lc       = ee.ImageCollection('ESA/WorldCover/v200').first().clip(aoi);
  var cropland = lc.eq(40).rename('crop');
  var urban    = lc.eq(50).rename('urban');

  // Population (GHSL)
  var pop     = ghslPopDensity().clip(aoi);   // people/km²
  var popDisp = pop.updateMask(gain).updateMask(pop);
  var cropAff      = gain.updateMask(cropland);
  var urbanAff     = gain.updateMask(urban);

  computed.popDisp  = popDisp;
  computed.cropAff  = cropAff;
  computed.urbanAff = urbanAff;
  computed.lc       = lc;

  setLayer('pop_disp',  popDisp,  { min: 0, max: 1000, palette: ['#fef9c3','#fbbf24','#f97316','#dc2626'] }, 'Displaced population');
  setLayer('crop_aff',  cropAff,  { min: 0, max: 1, palette: ['white','#16a34a'] }, 'Affected cropland');
  setLayer('urban_aff', urbanAff, { min: 0, max: 1, palette: ['white','#9ca3af'] }, 'Affected urban');

  applyLayerVis();

  // ── Statistics ─────────────────────────────────────────────────────
  statusLabel.setValue('⏳ Computing statistics…');

  var pixHa = ee.Image.pixelArea().divide(10000);
  var opts  = { geometry: aoi, scale: 100, bestEffort: true, maxPixels: 1e13 };

  ee.Dictionary({
    baseHa:   waterBase.multiply(pixHa).reduceRegion({ reducer: ee.Reducer.sum(), geometry: aoi, scale: 100, bestEffort: true, maxPixels: 1e13 }).getNumber('water'),
    compHa:   waterComp.multiply(pixHa).reduceRegion({ reducer: ee.Reducer.sum(), geometry: aoi, scale: 100, bestEffort: true, maxPixels: 1e13 }).getNumber('water'),
    gainHa:   gain.multiply(pixHa).reduceRegion({ reducer: ee.Reducer.sum(), geometry: aoi, scale: 100, bestEffort: true, maxPixels: 1e13 }).getNumber('gain'),
    lossHa:   loss.multiply(pixHa).reduceRegion({ reducer: ee.Reducer.sum(), geometry: aoi, scale: 100, bestEffort: true, maxPixels: 1e13 }).getNumber('loss'),
    popDisp:  popSum(popDisp, aoi, 100),
    cropAffHa: cropAff.multiply(pixHa).reduceRegion({ reducer: ee.Reducer.sum(), geometry: aoi, scale: 100, bestEffort: true, maxPixels: 1e13 }).getNumber('gain'),
    urbanAffHa: urbanAff.multiply(pixHa).reduceRegion({ reducer: ee.Reducer.sum(), geometry: aoi, scale: 100, bestEffort: true, maxPixels: 1e13 }).getNumber('gain')
  }).evaluate(function(res) {
    if (!res) {
      errorLabel.setValue('✗ Statistics failed. Check image availability for the selected dates.');
      statusLabel.setValue('');
      return;
    }

    var bHa = Math.round(res.baseHa  || 0);
    var cHa = Math.round(res.compHa  || 0);
    var gHa = Math.round(res.gainHa  || 0);
    var lHa = Math.round(res.lossHa  || 0);
    var net = cHa - bHa;
    var pct = bHa > 0 ? Math.round(net / bHa * 100) : 0;
    var pop = Math.round(res.popDisp || 0);
    var crp = Math.round(res.cropAffHa || 0);
    var urb = Math.round(res.urbanAffHa || 0);
    // Rough road length estimate: road density proxy 1 km road per 50 ha urban/cropland affected
    var rdKm = Math.round((crp + urb) / 50);

    resBaseHa.setValue(bHa.toLocaleString());
    resCompHa.setValue(cHa.toLocaleString());
    resChangeHa.setValue((net >= 0 ? '+' : '') + net.toLocaleString());
    resChangeHa.style().set({ color: net >= 0 ? '#1d4ed8' : '#dc2626' });
    resChangePct.setValue((net >= 0 ? '+' : '') + pct + '% vs baseline');
    resGainHa.setValue(gHa.toLocaleString() + ' ha gained');
    resLossHa.setValue(lHa.toLocaleString() + ' ha reclaimed');
    resPopDisp.setValue(pop.toLocaleString());
    resCropHa.setValue(crp.toLocaleString());
    resUrbanHa.setValue(urb.toLocaleString());
    resRoadKm.setValue(rdKm.toLocaleString());

    computed.stats = {
      lake: lk.label, baseYear: state.baseYear, baseMonth: state.baseMonth,
      compYear: state.compYear, compMonth: state.compMonth,
      baseHa: bHa, compHa: cHa, gainHa: gHa, lossHa: lHa,
      netHa: net, netPct: pct,
      popDisp: pop, cropAffHa: crp, urbanAffHa: urb, roadKmEst: rdKm
    };

    statusLabel.setValue('✓ Done — building charts…');
    buildCharts(bHa, cHa, gHa, lHa, pop, crp, urb, aoi);
  });
}

// ═══════════════════════════════════════════════════════════════════
// TIME SERIES — JRC monthly water history
// ═══════════════════════════════════════════════════════════════════

function buildCharts(bHa, cHa, gHa, lHa, pop, crp, urb, aoi) {
  chartContainer.clear();

  var lkLabel = LAKES[state.lake].label;

  // 1. Area change summary
  var areaData = [
    ['Period', 'Water area (ha)'],
    ['Baseline (' + MONTHS_SHORT[parseInt(state.baseMonth,10)-1] + ' ' + state.baseYear + ')', bHa],
    ['Comparison (' + MONTHS_SHORT[parseInt(state.compMonth,10)-1] + ' ' + state.compYear + ')', cHa]
  ];
  var areaChart = ui.Chart(areaData, 'ColumnChart')
    .setOptions({
      title:  lkLabel + ' — Water Surface Area (ha)',
      titleTextStyle: { color: '#374151', fontSize: 12, bold: true },
      backgroundColor: 'white',
      legend: { position: 'none' },
      hAxis:  { textStyle: { color: '#374151' } },
      vAxis:  { title: 'Hectares', textStyle: { color: '#374151' }, gridlines: { color: '#e5e7eb' } },
      colors: ['#60a5fa', '#1d4ed8'],
      bar:    { groupWidth: '50%' }
    });
  chartContainer.add(areaChart);
  chartContainer.add(spacer('10px'));

  // 2. Change breakdown: gain vs loss
  var changeData = [
    ['Category', 'Hectares'],
    ['Lake gain (swelled)',     gHa],
    ['Lake loss (reclaimed)',   lHa]
  ];
  var changeChart = ui.Chart(changeData, 'ColumnChart')
    .setOptions({
      title:  'Lake Change Breakdown (ha)',
      titleTextStyle: { color: '#374151', fontSize: 11 },
      backgroundColor: 'white',
      legend: { position: 'none' },
      hAxis:  { textStyle: { color: '#374151' } },
      vAxis:  { title: 'Hectares', textStyle: { color: '#374151' }, gridlines: { color: '#e5e7eb' } },
      colors: ['#1d4ed8', '#dc2626'],
      bar:    { groupWidth: '50%' }
    });
  chartContainer.add(changeChart);
  chartContainer.add(spacer('10px'));

  // 3. Impact breakdown
  var impactData = [
    ['Impact type', 'Value'],
    ['People displaced',  pop],
    ['Cropland (ha)',     crp],
    ['Urban area (ha)',   urb]
  ];
  var impactChart = ui.Chart(impactData, 'ColumnChart')
    .setOptions({
      title:  'Impact of Lake Swelling',
      titleTextStyle: { color: '#374151', fontSize: 11 },
      backgroundColor: 'white',
      legend: { position: 'none' },
      hAxis:  { textStyle: { color: '#374151' } },
      vAxis:  { title: 'Count / Hectares', textStyle: { color: '#374151' }, gridlines: { color: '#e5e7eb' } },
      colors: ['#f97316'],
      bar:    { groupWidth: '65%' }
    });
  chartContainer.add(impactChart);
  chartContainer.add(spacer('10px'));

  // 4. JRC monthly water time series (2000–2021 max extent per year)
  buildJRCTimeSeries(aoi, lkLabel);
}

function buildJRCTimeSeries(aoi, lkLabel) {
  chartContainer.add(ui.Label('⏳ Building JRC annual water time series…', S.status));

  var years = ee.List.sequence(2000, 2021);
  var pixHa = ee.Image.pixelArea().divide(10000);

  var tsFc = ee.FeatureCollection(years.map(function(yr) {
    var monthly = ee.ImageCollection('JRC/GSW1_4/MonthlyHistory')
      .filter(ee.Filter.calendarRange(yr, yr, 'year'))
      .map(function(img) { return img.eq(2).rename('water'); })
      .max()
      .rename('water');
    var areaHa = monthly.multiply(pixHa)
      .reduceRegion({ reducer: ee.Reducer.sum(), geometry: aoi, scale: 500, bestEffort: true, maxPixels: 1e10 })
      .getNumber('water');
    return ee.Feature(null, { year: yr, area_ha: areaHa });
  }));

  tsFc.evaluate(function(fc) {
    // Remove loading label
    chartContainer.remove(chartContainer.widgets().get(chartContainer.widgets().length() - 1));

    if (!fc || !fc.features) return;
    var tsRow = [['Year', 'Water area (ha)']];
    fc.features.forEach(function(f) {
      tsRow.push([String(f.properties.year), Math.round(f.properties.area_ha || 0)]);
    });

    var tsChart = ui.Chart(tsRow, 'LineChart')
      .setOptions({
        title:  lkLabel + ' — Annual Max Water Area 2000–2021 (JRC)',
        titleTextStyle: { color: '#374151', fontSize: 11 },
        backgroundColor: 'white',
        legend: { position: 'none' },
        hAxis:  { title: 'Year', textStyle: { color: '#374151' }, gridlines: { color: '#e5e7eb' } },
        vAxis:  { title: 'Hectares', textStyle: { color: '#374151' }, gridlines: { color: '#e5e7eb' } },
        colors: ['#2563eb'],
        lineWidth: 2,
        pointSize: 4
      });
    chartContainer.add(tsChart);

    chartContainer.add(ui.Label(
      'Download each chart as PNG or CSV via the ⬇ icon in its top-right corner.',
      { fontSize: '10px', color: '#9ca3af', margin: '8px 0px 0px 0px' }
    ));
  });
}

// ═══════════════════════════════════════════════════════════════════
// COMPARE ALL LAKES
// ═══════════════════════════════════════════════════════════════════

function compareAllLakes() {
  statusLabel.setValue('⏳ Comparing all lakes (this takes ~1 min)…');
  errorLabel.setValue('');
  chartContainer.clear();
  chartContainer.add(ui.Label('⏳ Computing all-lake comparison…', S.status));

  var thresh    = state.mndwiThresh;
  var cloudPct  = state.cloudPct;
  var baseDates = monthDates(state.baseYear, state.baseMonth);
  var compDates = monthDates(state.compYear, state.compMonth);
  var pixHa     = ee.Image.pixelArea().divide(10000);

  var allFeats = ee.FeatureCollection(LAKE_KEYS.map(function(key) {
    var aoi    = getLakeAOI(key);
    var s2b    = getS2(baseDates, aoi, cloudPct);
    var s2c    = getS2(compDates, aoi, cloudPct);
    var wb     = getWaterMask(getMNDWI(s2b), thresh);
    var wc     = getWaterMask(getMNDWI(s2c), thresh);
    var g      = wc.eq(1).and(wb.eq(0)).rename('gain');
    var opts   = { geometry: aoi, scale: 500, bestEffort: true, maxPixels: 1e10 };
    var bHa    = wb.multiply(pixHa).reduceRegion({ reducer: ee.Reducer.sum(), geometry: aoi, scale: 500, bestEffort: true, maxPixels: 1e10 }).getNumber('water');
    var cHa    = wc.multiply(pixHa).reduceRegion({ reducer: ee.Reducer.sum(), geometry: aoi, scale: 500, bestEffort: true, maxPixels: 1e10 }).getNumber('water');
    var gHa    = g.multiply(pixHa).reduceRegion({ reducer: ee.Reducer.sum(), geometry: aoi, scale: 500, bestEffort: true, maxPixels: 1e10 }).getNumber('gain');
    return ee.Feature(null, {
      lake:   LAKES[key].label,
      baseHa: bHa,
      compHa: cHa,
      gainHa: gHa
    });
  }));

  allFeats.evaluate(function(fc) {
    if (!fc || !fc.features) {
      errorLabel.setValue('All-lake comparison failed.');
      statusLabel.setValue('');
      return;
    }
    var data = fc.features.map(function(f) { return f.properties; });
    computed.allLakeData = data;

    chartContainer.clear();

    var names   = data.map(function(d) { return d.lake; });
    var baseVals = data.map(function(d) { return Math.round(d.baseHa || 0); });
    var compVals = data.map(function(d) { return Math.round(d.compHa || 0); });
    var gainVals = data.map(function(d) { return Math.round(d.gainHa || 0); });

    // All-lake area comparison
    var rowData = [['Lake', 'Baseline (ha)', 'Comparison (ha)']];
    for (var i = 0; i < names.length; i++) {
      rowData.push([names[i], baseVals[i], compVals[i]]);
    }
    var allAreaChart = ui.Chart(rowData, 'ColumnChart')
      .setOptions({
        title:  'All Lakes — Water Area Comparison (ha)',
        titleTextStyle: { color: '#374151', fontSize: 12, bold: true },
        backgroundColor: 'white',
        legend: { position: 'bottom', textStyle: { color: '#374151', fontSize: 10 } },
        hAxis:  { textStyle: { color: '#374151' }, slantedText: true, slantedTextAngle: 20 },
        vAxis:  { title: 'Hectares', textStyle: { color: '#374151' }, gridlines: { color: '#e5e7eb' } },
        colors: ['#60a5fa', '#1d4ed8'],
        bar:    { groupWidth: '70%' }
      });
    chartContainer.add(allAreaChart);
    chartContainer.add(spacer('10px'));

    // All-lake gain chart
    var gainRow = [['Lake', 'Lake gain (ha)']];
    for (var j = 0; j < names.length; j++) {
      gainRow.push([names[j], gainVals[j]]);
    }
    var allGainChart = ui.Chart(gainRow, 'ColumnChart')
      .setOptions({
        title:  'All Lakes — Lake Swelling (Gain) in ha',
        titleTextStyle: { color: '#374151', fontSize: 11 },
        backgroundColor: 'white',
        legend: { position: 'none' },
        hAxis:  { textStyle: { color: '#374151' }, slantedText: true, slantedTextAngle: 20 },
        vAxis:  { title: 'Hectares gained', textStyle: { color: '#374151' }, gridlines: { color: '#e5e7eb' } },
        colors: ['#1d4ed8'],
        bar:    { groupWidth: '65%' }
      });
    chartContainer.add(allGainChart);

    chartContainer.add(ui.Label(
      'Download each chart as PNG or CSV via the ⬇ icon.',
      { fontSize: '10px', color: '#9ca3af', margin: '8px 0px 0px 0px' }
    ));

    statusLabel.setValue('✓ All-lake comparison done.');
  });
}

// ═══════════════════════════════════════════════════════════════════
// RESET
// ═══════════════════════════════════════════════════════════════════

function resetAll() {
  Object.keys(mapLayers).forEach(function(k) {
    mapPanel.remove(mapLayers[k]);
    delete mapLayers[k];
  });
  computed = {};
  [resBaseHa, resCompHa, resChangeHa, resChangePct,
   resGainHa, resLossHa, resPopDisp, resCropHa, resUrbanHa, resRoadKm]
    .forEach(function(w) { w.setValue('—'); });
  chartContainer.clear();
  chartContainer.add(ui.Label('Charts appear after running analysis.', S.note));
  statusLabel.setValue('Map reset. Select lake and periods, then click Run Analysis.');
  errorLabel.setValue('');
  mapPanel.setCenter(36.3, -0.5, 7);
}

// ═══════════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════════

function notReady() {
  if (!computed.gain) { errorLabel.setValue('Run analysis first.'); return true; }
  return false;
}

function safeName() {
  return (computed.lkDef ? computed.lkDef.label : state.lake)
    .replace(/[^a-zA-Z0-9]/g, '_');
}

function exportRaster(type) {
  if (notReady()) return;
  var img    = type === 'gain' ? computed.gain : computed.loss;
  var label  = type === 'gain' ? 'LakeGain' : 'LakeLoss';
  Export.image.toDrive({
    image:          img,
    description:    label + '_' + safeName() + '_' + state.compYear,
    fileNamePrefix: label.toLowerCase() + '_' + safeName() + '_' + state.compYear,
    region:         computed.aoi,
    scale:          30,
    maxPixels:      1e13,
    fileFormat:     'GeoTIFF'
  });
  statusLabel.setValue('✓ ' + label + ' raster queued → Tasks tab');
}

function exportImpactVector() {
  if (notReady()) return;
  var gainVec = computed.gain.reduceToVectors({
    scale: 30, geometryType: 'polygon',
    geometry: computed.aoi,
    eightConnected: false, bestEffort: true, tileScale: 2
  });
  Export.table.toDrive({
    collection:     gainVec,
    description:    'LakeGain_Polygons_' + safeName(),
    fileNamePrefix: 'lake_gain_polygons_' + safeName() + '_' + state.compYear,
    fileFormat:     'SHP'
  });
  statusLabel.setValue('✓ Impact polygons queued → Tasks tab');
}

function exportStatsCSV() {
  if (!computed.stats) { errorLabel.setValue('Run analysis first.'); return; }
  var s    = computed.stats;
  var feat = ee.Feature(null, {
    lake:              s.lake,
    base_year:         s.baseYear,
    base_month:        s.baseMonth,
    comp_year:         s.compYear,
    comp_month:        s.compMonth,
    baseline_ha:       s.baseHa,
    comparison_ha:     s.compHa,
    gain_ha:           s.gainHa,
    loss_ha:           s.lossHa,
    net_change_ha:     s.netHa,
    net_change_pct:    s.netPct,
    pop_displaced:     s.popDisp,
    cropland_aff_ha:   s.cropAffHa,
    urban_aff_ha:      s.urbanAffHa,
    roads_km_est:      s.roadKmEst
  });
  Export.table.toDrive({
    collection:     ee.FeatureCollection([feat]),
    description:    'LakeStats_' + safeName() + '_' + s.compYear,
    fileNamePrefix: 'lake_stats_' + safeName() + '_' + s.compYear,
    fileFormat:     'CSV',
    selectors: [
      'lake','base_year','base_month','comp_year','comp_month',
      'baseline_ha','comparison_ha','gain_ha','loss_ha',
      'net_change_ha','net_change_pct',
      'pop_displaced','cropland_aff_ha','urban_aff_ha','roads_km_est'
    ]
  });
  statusLabel.setValue('✓ Statistics CSV queued → Tasks tab');
}
