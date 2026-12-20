// ==========================================================================
// Geoportal Territorial 2D/3D INEETSI — MapLibre GL JS
// - Polígonos oficiales ANP: GIS/ANP_TOLUCA.geojson
// - Límite Municipal / Estatal: INEGI WMS (c101 / c100)
// - Línea del tiempo: Ortofotos INEGI -> Imágenes SPOT INEGI -> Esri Wayback -> Actual
// - Vista 3D con terreno topográfico DEM (AWS Terrarium)
// - Biodiversidad GBIF en vivo + Cartografía Participativa (localStorage + GeoJSON/CSV)
// ==========================================================================

document.addEventListener("DOMContentLoaded", () => {
  if (typeof maplibregl === "undefined") return;
  initGeoportalApp();
});

const STORAGE_KEY = "ineetsi_cartografia_participativa_v1";
const BIO_STORAGE_KEY = "ineetsi_biodiversidad_ciudadana_v1";

// Paleta y leyenda oficial MapBiomas México - Colección 1 (SLD)
const USV_BOUNDS = [
  [-100.6502987, 20.2616809], // Upper Left
  [-99.3084852, 20.2616809],  // Upper Right
  [-99.3084852, 19.0707843],  // Lower Right
  [-100.6502987, 19.0707843]  // Lower Left
];

const MAPBIOMAS_LEGEND = [
  { code: 88, color: "#329c5a", label: "1.1. Bosque Templado" },
  { code: 89, color: "#6bd46c", label: "1.2. Bosque Tropical Seco" },
  { code: 3,  color: "#1f8d49", label: "1.3. Bosque Tropical Húmedo" },
  { code: 11, color: "#519799", label: "2.1. Vegetación Inundable" },
  { code: 45, color: "#807a40", label: "2.2. Sabana y Pastizal Nat." },
  { code: 66, color: "#a89358", label: "2.3. Matorral" },
  { code: 15, color: "#edde8e", label: "3.1. Pastizal Cultivado" },
  { code: 9,  color: "#7a5900", label: "3.2. Plantación Forestal" },
  { code: 19, color: "#c27ba0", label: "3.3. Cultivo Anual" },
  { code: 36, color: "#d082de", label: "3.4. Cultivo Perenne" },
  { code: 24, color: "#d4271e", label: "4.1. Infraestructura Urbana" },
  { code: 25, color: "#db4d4f", label: "4.2. Sin Vegetación" },
  { code: 33, color: "#2532e4", label: "5.1. Río, Lago u Océano" },
  { code: 34, color: "#93dfe6", label: "5.2. Hielo y Nieve Perm." }
];

const REPORT_CATEGORIES = {
  incendio: { label: "Incendio / Conato", color: "#ef4444" },
  tiradero: { label: "Tiradero de basura", color: "#f97316" },
  problematica: { label: "Problemática ambiental", color: "#eab308" },
  propuesta: { label: "Propuesta ciudadana", color: "#22c55e" }
};

const SEED_REPORTS = [
  {
    id: "seed-1",
    category: "propuesta",
    title: "Jornada de brechas cortafuego y restauración",
    description: "Propuesta vecinal para habilitar brechas cortafuego y zanjas de infiltración en la ladera norte de Sierra Morelos antes de temporada seca.",
    urgency: "Informativa",
    author: "Brigada Comunitaria INEETSI (Ejemplo)",
    date: "2026-03-12",
    lat: 19.3224,
    lng: -99.7012,
    photo: ""
  },
  {
    id: "seed-2",
    category: "tiradero",
    title: "Acumulación de escombro y plásticos en borde",
    description: "Punto recurrente de depósito clandestino de residuos sólidos junto al límite urbano-forestal. Requiere limpieza comunitaria y señalética.",
    urgency: "Alta",
    author: "Vecinos San Mateo Oxtotitlán (Ejemplo)",
    date: "2026-03-18",
    lat: 19.3036,
    lng: -99.6968,
    photo: ""
  },
  {
    id: "seed-3",
    category: "incendio",
    title: "Alerta histórica de pastizal seco vulnerable",
    description: "Zona de pastizal inducido en ladera sur de Cerro de la Teresona con alta recurrencia de conatos en temporada de estiaje.",
    urgency: "Alta",
    author: "Monitoreo Preventivo (Ejemplo)",
    date: "2026-03-22",
    lat: 19.3054,
    lng: -99.6795,
    photo: ""
  },
  {
    id: "seed-4",
    category: "problematica",
    title: "Erosión en sendero peatonal",
    description: "Cárcavas por escurrimiento pluvial en pendiente de Alameda Poniente San José de la Pila; oportunidad para colocar retenedores de piedra.",
    urgency: "Media",
    author: "Colectivo Toluca Verde (Ejemplo)",
    date: "2026-03-25",
    lat: 19.2775,
    lng: -99.6928,
    photo: ""
  }
];

function initGeoportalApp() {
  // Endpoints WMS y DEM: usa proxy relativo en HTTP/HTTPS (localhost, Netlify y cPanel) para evitar bloqueos CORS en WebGL 2D/3D
  const useProxy = window.location.protocol === "http:" || window.location.protocol === "https:";
  const MOSAICO_BASE = useProxy
    ? `${window.location.origin}/mosaico-wms`
    : "https://mosaiconacional.agricultura.gob.mx/proxy.php";
  const INEGI_WMS_BASE = useProxy
    ? `${window.location.origin}/inegi-wms`
    : "https://gaia.inegi.org.mx/NLB/tunnel/wms/wms61";
  const INEGI_CACHE_WMS = useProxy
    ? `${window.location.origin}/inegi-cache-wms`
    : "https://gaiamapas1.inegi.org.mx/mdmCache/service/wms";
  const SEMARNAT_WMS_BASE = useProxy
    ? `${window.location.origin}/semarnat-wms`
    : "https://app.semarnat.gob.mx/nodeforestacion/geoserver-proxy";

  const wmsTile = (base, layers, transparent = false, extra = "") =>
    `${base}?${extra ? extra + "&" : ""}SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=${layers}&STYLES=&SRS=EPSG:3857&BBOX={bbox-epsg-3857}&WIDTH=256&HEIGHT=256&FORMAT=image/png${
      transparent ? "&TRANSPARENT=true" : ""
    }`;

  const mosaicoTile = (cnId, layerName = "Ortoimagenes", transparent = false) =>
    wmsTile(MOSAICO_BASE, layerName, transparent, `id=${cnId}`);

  const DEM_TILES_URL = useProxy
    ? `${window.location.origin}/dem-tiles/{z}/{x}/{y}.png`
    : "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";

  const ESRI_LATEST =
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
  const GOOGLE_SAT =
    "https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}";
  const GOOGLE_HYB =
    "https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}";
  const ESRI_LABELS =
    "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}";

  // Línea del Tiempo oficial 100% verificada en producción (HTTP 200 vía /semarnat-wms):
  // 2000 Ortofoto 1:20k SEMARNAT + 2017–2025 SPOT SADER / ERMEX + Esri Actual
  const ERMEX_YEARS = [2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];

  const timelineItems = [
    {
      id: "semarnat-ortofotos-2000",
      year: "2000",
      label: "2000 · Ortofoto 1:20k (SEMARNAT)",
      source: "SEMARNAT · Ortofotos 1:20,000 (Año 2000)",
      url: `${SEMARNAT_WMS_BASE}?service=WMS&request=GetMap&layers=semarnat%3Amexico_ortofotos_20k_2000&styles=&format=image%2Fpng&transparent=true&version=1.1.1&width=256&height=256&srs=EPSG%3A3857&bbox={bbox-epsg-3857}`
    },
    ...ERMEX_YEARS.map((y) => ({
      id: `ermex-${y}`,
      year: String(y),
      label: `${y} · SPOT SADER / ERMEX`,
      source: `SEMARNAT / SADER · ERMEX SPOT ${y}`,
      url: `${SEMARNAT_WMS_BASE}?service=WMS&request=GetMap&layers=semarnat%3Aermex_wms_${y}&styles=&format=image%2Fjpeg&transparent=false&version=1.3.0&width=256&height=256&crs=EPSG%3A3857&bbox={bbox-epsg-3857}`
    })),
    {
      id: "esri-actual",
      year: "Esri Actual",
      label: "Actual · Esri World Imagery",
      source: "Esri World Imagery · Satélite",
      url: ESRI_LATEST
    }
  ];

  // Referencias UI
  const statusGBIF = document.getElementById("statusGBIF");
  const btnMode2D = document.getElementById("btnMode2D");
  const btnMode3D = document.getElementById("btnMode3D");
  const btnQuickReport = document.getElementById("btnQuickReport");
  const btnToggleSidebar = document.getElementById("btnToggleSidebar");
  const gpSidebar = document.getElementById("gpSidebar");
  const tabs = document.querySelectorAll(".gp-tab");
  const tabPanels = document.querySelectorAll(".gp-tab-panel");

  const timelineSlider = document.getElementById("timelineSlider");
  const timelineSelect = document.getElementById("timelineSelect");
  const timelineLabel = document.getElementById("timelineLabel");
  const timelineSource = document.getElementById("timelineSource");
  const btnPrevYear = document.getElementById("btnPrevYear");
  const btnNextYear = document.getElementById("btnNextYear");
  const btnPlayTimeline = document.getElementById("btnPlayTimeline");
  const btnBaseEsri = document.getElementById("btnBaseEsri");
  const btnBaseGoogleSat = document.getElementById("btnBaseGoogleSat");
  const btnBaseGoogleHyb = document.getElementById("btnBaseGoogleHyb");

  const terrainExag = document.getElementById("terrainExag");
  const exagValue = document.getElementById("exagValue");
  const btnResetNorth = document.getElementById("btnResetNorth");
  const btnOrbit3D = document.getElementById("btnOrbit3D");

  const chkUSV = document.getElementById("chkUSV");
  const toggleUSVCard = document.getElementById("toggleUSVCard");
  const btnToggleSwipe = document.getElementById("btnToggleSwipe");
  const swipeModeBar = document.getElementById("swipeModeBar");
  const btnSwipeSat = document.getElementById("btnSwipeSat");
  const btnSwipeYears = document.getElementById("btnSwipeYears");
  const mapStage = document.getElementById("mapStage");
  const swipeMapContainer = document.getElementById("swipeMapContainer");
  const swipeDivider = document.getElementById("swipeDivider");
  const swipeLabels = document.getElementById("swipeLabels");
  const swipeLeftLabel = document.getElementById("swipeLeftLabel");
  const swipeRightLabel = document.getElementById("swipeRightLabel");
  const usvSlider = document.getElementById("usvSlider");
  const usvYearLabel = document.getElementById("usvYearLabel");
  const btnPrevUSV = document.getElementById("btnPrevUSV");
  const btnNextUSV = document.getElementById("btnNextUSV");
  const btnPlayUSV = document.getElementById("btnPlayUSV");
  const usvOpacity = document.getElementById("usvOpacity");
  const usvOpacityVal = document.getElementById("usvOpacityVal");
  const btnFitUSV = document.getElementById("btnFitUSV");
  const usvLegendGrid = document.getElementById("usvLegendGrid");

  const chkMunicipal = document.getElementById("chkMunicipal");
  const chkEstatal = document.getElementById("chkEstatal");
  const chkGBIF = document.getElementById("chkGBIF");
  const chkReports = document.getElementById("chkReports");
  const btnFitAllANP = document.getElementById("btnFitAllANP");
  const anpLayersList = document.getElementById("anpLayersList");
  const customGeojsonInput = document.getElementById("customGeojsonInput");

  const gbifTotal = document.getElementById("gbifTotal");
  const gbifSpecies = document.getElementById("gbifSpecies");
  const tabGbifCount = document.getElementById("tabGbifCount");
  const gbifRecordsList = document.getElementById("gbifRecordsList");
  const gbifTaxonChips = document.querySelectorAll("#gbifTaxonChips .t-chip");
  const btnReloadGBIF = document.getElementById("btnReloadGBIF");
  const btnToggleBioForm = document.getElementById("btnToggleBioForm");
  const bioFormWrap = document.getElementById("bioFormWrap");
  const btnPickBioOnMap = document.getElementById("btnPickBioOnMap");
  const btnBioGPS = document.getElementById("btnBioGPS");
  const bioPickedCoords = document.getElementById("bioPickedCoords");
  const bioCitizenForm = document.getElementById("bioCitizenForm");
  const bioLat = document.getElementById("bioLat");
  const bioLng = document.getElementById("bioLng");
  const bioFeedback = document.getElementById("bioFeedback");
  const btnExportBioGeoJSON = document.getElementById("btnExportBioGeoJSON");

  const btnPickOnMap = document.getElementById("btnPickOnMap");
  const btnUseGPS = document.getElementById("btnUseGPS");
  const btnCancelPick = document.getElementById("btnCancelPick");
  const pickBanner = document.getElementById("pickBanner");
  const pickedCoordsDisplay = document.getElementById("pickedCoordsDisplay");
  const repLat = document.getElementById("repLat");
  const repLng = document.getElementById("repLng");
  const citizenReportForm = document.getElementById("citizenReportForm");
  const reportFeedback = document.getElementById("reportFeedback");
  const citizenReportsList = document.getElementById("citizenReportsList");
  const tabReportCount = document.getElementById("tabReportCount");
  const reportFilterChips = document.querySelectorAll("#reportFilterChips .t-chip");
  const btnExportGeoJSON = document.getElementById("btnExportGeoJSON");
  const btnExportCSV = document.getElementById("btnExportCSV");
  const hudCoords = document.getElementById("hudCoords");
  const mapEl = document.getElementById("map");

  // ========================================================================
  // 1. Inicializar Mapa MapLibre GL (WebGL 2D / 3D)
  // ========================================================================
  const map = new maplibregl.Map({
    container: "map",
    center: [-99.692, 19.301],
    zoom: 12.1,
    pitch: 0,
    bearing: 0,
    maxPitch: 65,
    style: {
      version: 8,
      sky: {
        "sky-color": "#7b9fd4",
        "sky-horizon-blend": 0.55,
        "horizon-color": "#dce7f5",
        "horizon-fog-blend": 0.45,
        "fog-color": "#d4e0ee",
        "fog-ground-blend": 0.35
      },
      sources: {
        basemap: {
          type: "raster",
          tiles: [ESRI_LATEST],
          tileSize: 256,
          maxzoom: 18,
          attribution: "Esri World Imagery · INEGI · GBIF"
        },
        "esri-labels": {
          type: "raster",
          tiles: [ESRI_LABELS],
          tileSize: 256,
          maxzoom: 18
        },
        "inegi-municipal": {
          type: "raster",
          tiles: [wmsTile(INEGI_WMS_BASE, "c101", true)],
          tileSize: 256,
          attribution: "INEGI Marco Geoestadístico — Límites Municipales (c101)"
        },
        "inegi-estatal": {
          type: "raster",
          tiles: [wmsTile(INEGI_WMS_BASE, "c100", true)],
          tileSize: 256,
          attribution: "INEGI Marco Geoestadístico — Límites Estatales (c100)"
        },
        "usv-source": {
          type: "image",
          url: "assets/usv/usv_2025.png",
          coordinates: USV_BOUNDS
        },
        "terrain-dem": {
          type: "raster-dem",
          tiles: [DEM_TILES_URL],
          encoding: "terrarium",
          tileSize: 256,
          maxzoom: 12
        }
      },
      layers: [
        { id: "bg-sky", type: "background", paint: { "background-color": "#cfe0f2" } },
        { id: "basemap-layer", type: "raster", source: "basemap" },
        {
          id: "usv-layer",
          type: "raster",
          source: "usv-source",
          layout: { visibility: "none" },
          paint: {
            "raster-opacity": 0.75,
            "raster-resampling": "nearest",
            "raster-fade-duration": 0
          }
        },
        {
          id: "hillshade-layer",
          type: "hillshade",
          source: "terrain-dem",
          layout: { visibility: "none" },
          paint: {
            "hillshade-exaggeration": 0.32,
            "hillshade-shadow-color": "#162417",
            "hillshade-highlight-color": "#ffffff",
            "hillshade-accent-color": "#456343"
          }
        },
        { id: "esri-labels-layer", type: "raster", source: "esri-labels", paint: { "raster-opacity": 0.72 } },
        {
          id: "inegi-municipal-layer",
          type: "raster",
          source: "inegi-municipal",
          layout: { visibility: "none" },
          paint: { "raster-opacity": 0.92 }
        },
        {
          id: "inegi-estatal-layer",
          type: "raster",
          source: "inegi-estatal",
          layout: { visibility: "none" },
          paint: { "raster-opacity": 0.85 }
        }
      ]
    }
  });

  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
  map.addControl(new maplibregl.ScaleControl({ maxWidth: 120, unit: "metric" }), "bottom-right");

  // Estado
  let is3D = false;
  let anpGeoJSON = null;
  let allGbifRecords = [];
  let citizenBioRecords = loadCitizenBio();
  let activeTaxon = "all";
  let reports = loadReports();
  let activeReportFilter = "all";
  let isPickingLocation = false;
  let pickTarget = "report"; // "report" | "bio"
  let tempPickMarker = null;

  // ========================================================================
  // 2. Navegación por pestañas y responsive
  // ========================================================================
  function switchTab(tabName) {
    tabs.forEach((t) => {
      const active = t.dataset.tab === tabName;
      t.classList.toggle("active", active);
      t.setAttribute("aria-selected", String(active));
    });
    tabPanels.forEach((p) => {
      p.classList.toggle("active", p.id === `panel-${tabName}`);
    });
  }

  tabs.forEach((t) => t.addEventListener("click", () => switchTab(t.dataset.tab)));

  btnToggleSidebar.addEventListener("click", () => {
    gpSidebar.classList.toggle("open");
  });

  btnQuickReport.addEventListener("click", () => {
    switchTab("participativa");
    gpSidebar.classList.add("open");
    enablePickingMode();
  });

  // Abrir pestaña participativa si viene con #participativa
  if (window.location.hash === "#participativa") {
    switchTab("participativa");
  }

  // ========================================================================
  // 3. Cambio de Mapa Base y Línea del Tiempo Histórica (1 imagen por año)
  // ========================================================================
  let basemapCounter = 0;
  let activeBasemapUrl = ESRI_LATEST;

  function refresh3DDrape() {
    // En MapLibre GL 4.x, forzar repintado del terreno asegura que capas raster/image actualizadas se proyecten nítidamente en 3D
    if (!is3D) {
      map.triggerRepaint();
      return;
    }
    const exag = Number(terrainExag.value) || 1.8;
    map.setTerrain({ source: "terrain-dem", exaggeration: exag });
    map.triggerRepaint();
  }

  function setBasemapTiles(tileUrl, labelText, showLabels = true) {
    activeBasemapUrl = tileUrl;
    const oldLayerId = map.getLayer("basemap-layer") ? "basemap-layer" : null;
    const beforeId = map.getLayer("usv-layer")
      ? "usv-layer"
      : map.getLayer("hillshade-layer")
        ? "hillshade-layer"
        : map.getLayer("esri-labels-layer")
          ? "esri-labels-layer"
          : undefined;

    basemapCounter += 1;
    const newSourceId = `basemap-src-${basemapCounter}`;

    map.addSource(newSourceId, {
      type: "raster",
      tiles: [tileUrl],
      tileSize: 256,
      maxzoom: 18
    });

    if (oldLayerId) {
      map.removeLayer(oldLayerId);
    }

    map.addLayer(
      {
        id: "basemap-layer",
        type: "raster",
        source: newSourceId,
        paint: { "raster-fade-duration": 200 }
      },
      beforeId
    );

    const prevSourceId = basemapCounter === 1 ? "basemap" : `basemap-src-${basemapCounter - 1}`;
    if (map.getSource(prevSourceId)) {
      try { map.removeSource(prevSourceId); } catch {}
    }

    if (map.getLayer("esri-labels-layer")) {
      map.setLayoutProperty("esri-labels-layer", "visibility", showLabels ? "visible" : "none");
    }
    timelineLabel.textContent = labelText;
    refresh3DDrape();
    if (swipeActive) syncSwipeBasemap();
  }

  async function enrichAnnualTimeline() {
    const configUrl = "https://s3-us-west-2.amazonaws.com/config.maptiles.arcgis.com/waybackconfig.json";
    try {
      const res = await fetch(configUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      // Tomar exactamente 1 imagen representativa por año (la de mitad de año / mejor época seca) desde 2014 hasta el último año disponible
      const byYear = new Map();
      Object.entries(data).forEach(([releaseNum, item]) => {
        const title = item.itemTitle || item.title || "";
        const m = title.match(/(\d{4}-\d{2}-\d{2})/);
        if (!m) return;
        const date = m[1];
        const year = date.slice(0, 4);
        const url = item.itemURL
          ? item.itemURL.replace("{level}", "{z}").replace("{row}", "{y}").replace("{col}", "{x}")
          : `https://wayback.maptiles.arcgis.com/arcgis/rest/services/world_imagery/wmts/1.0.0/default028mm/mapserver/tile/${releaseNum}/{z}/{y}/{x}`;
        if (!byYear.has(year)) byYear.set(year, []);
        byYear.get(year).push({ year, date, releaseNum, url });
      });

      const annual = [];
      Array.from(byYear.keys())
        .sort()
        .forEach((year) => {
          const list = byYear.get(year).sort((a, b) => a.date.localeCompare(b.date));
          const pick = list[Math.floor(list.length / 2)];
          annual.push({
            id: `sat-${year}`,
            year,
            label: `${year} · Imagen Satelital`,
            source: `Archivo Satelital · ${pick.date}`,
            url: pick.url
          });
        });

      if (annual.length > 0) {
        timelineItems = [
          timelineItems[0], // 1995 Ortofoto INEGI
          ...annual,
          {
            id: "esri-actual",
            year: "Esri Actual",
            label: "Actual · Esri World Imagery",
            source: "Esri World Imagery · Satélite",
            url: ESRI_LATEST
          }
        ];
        populateTimelineUI();
      }
    } catch {
      // Mantiene el catálogo fallback por año (1995 + 2014..2024 + Esri Actual)
    }
  }

  let currentTimelineIdx = timelineItems.length - 1;
  let playTimer = null;

  function stopPlayback() {
    if (playTimer) {
      clearInterval(playTimer);
      playTimer = null;
      if (btnPlayTimeline) btnPlayTimeline.textContent = "▶ Animar";
    }
  }

  function setBaseBtnActive(activeBtn) {
    [btnBaseEsri, btnBaseGoogleSat, btnBaseGoogleHyb].forEach((b) => {
      if (b) b.classList.toggle("active", b === activeBtn);
    });
  }

  function applyTimelineIndex(idx) {
    const safeIdx = Math.max(0, Math.min(timelineItems.length - 1, Number(idx)));
    currentTimelineIdx = safeIdx;
    const item = timelineItems[safeIdx];
    timelineSlider.value = String(safeIdx);
    timelineSelect.value = String(safeIdx);
    setBasemapTiles(item.url, item.year, true);
    if (timelineSource) timelineSource.textContent = item.source;
    setBaseBtnActive(item.id === "esri-actual" ? btnBaseEsri : null);
    if (swipeActive) updateSwipeLabels();
  }

  function populateTimelineUI() {
    timelineSlider.min = "0";
    timelineSlider.max = String(timelineItems.length - 1);
    timelineSelect.innerHTML = timelineItems
      .map((item, i) => `<option value="${i}">${item.label}</option>`)
      .join("");
    currentTimelineIdx = timelineItems.length - 1;
    timelineSlider.value = String(currentTimelineIdx);
    timelineSelect.value = String(currentTimelineIdx);
    timelineLabel.textContent = timelineItems[currentTimelineIdx].year;
    if (timelineSource) timelineSource.textContent = timelineItems[currentTimelineIdx].source;
  }

  timelineSlider.addEventListener("input", (e) => {
    stopPlayback();
    applyTimelineIndex(e.target.value);
  });
  timelineSelect.addEventListener("change", (e) => {
    stopPlayback();
    applyTimelineIndex(e.target.value);
  });
  btnPrevYear.addEventListener("click", () => {
    stopPlayback();
    applyTimelineIndex(currentTimelineIdx - 1);
  });
  btnNextYear.addEventListener("click", () => {
    stopPlayback();
    applyTimelineIndex(currentTimelineIdx + 1);
  });
  btnPlayTimeline.addEventListener("click", () => {
    if (playTimer) {
      stopPlayback();
      return;
    }
    btnPlayTimeline.textContent = "❚❚ Pausar";
    let step = currentTimelineIdx >= timelineItems.length - 1 ? 1 : currentTimelineIdx;
    applyTimelineIndex(step);
    playTimer = setInterval(() => {
      step++;
      if (step >= timelineItems.length) {
        stopPlayback();
        return;
      }
      applyTimelineIndex(step);
    }, 2200);
  });

  if (btnBaseEsri) {
    btnBaseEsri.addEventListener("click", () => {
      stopPlayback();
      applyTimelineIndex(timelineItems.length - 1);
      setBaseBtnActive(btnBaseEsri);
    });
  }

  if (btnBaseGoogleSat) {
    btnBaseGoogleSat.addEventListener("click", () => {
      stopPlayback();
      setBasemapTiles(GOOGLE_SAT, "Google Satélite", true);
      if (timelineSource) timelineSource.textContent = "Google Maps · Satélite";
      setBaseBtnActive(btnBaseGoogleSat);
      if (swipeActive) updateSwipeLabels();
    });
  }

  if (btnBaseGoogleHyb) {
    btnBaseGoogleHyb.addEventListener("click", () => {
      stopPlayback();
      setBasemapTiles(GOOGLE_HYB, "Google Híbrido", false);
      if (timelineSource) timelineSource.textContent = "Google Maps · Satélite + Calles";
      setBaseBtnActive(btnBaseGoogleHyb);
      if (swipeActive) updateSwipeLabels();
    });
  }

  // ========================================================================
  // 3B. Capa Ráster MapBiomas México (1985–2025) + Toggle + Swipe Interactivo
  // ========================================================================
  let currentUSVYear = 2025;
  let usvPlayTimer = null;
  let usvEnabled = false;
  let swipeActive = false;
  let swipeMode = "sat"; // "sat" (MapBiomas vs Satélite) | "years" (1985 vs Año seleccionado)
  let swipePct = 50;
  let swipeMap = null;
  let swipeMapReady = false;
  let swipeBaseCounter = 0;
  let usvSliderTimer = null;
  const prefetchedUSV = new Set();

  function prefetchUSVYear(year) {
    if (year < 1985 || year > 2025 || prefetchedUSV.has(year)) return;
    prefetchedUSV.add(year);
    const img = new Image();
    img.decoding = "async";
    img.src = `assets/usv/usv_${year}.png`;
  }

  function syncSwipeBasemap() {
    if (!swipeMap || !swipeMapReady) return;
    const beforeId = swipeMap.getLayer("swipe-usv-layer") ? "swipe-usv-layer" : undefined;
    swipeBaseCounter += 1;
    const newSrc = `swipe-base-${swipeBaseCounter}`;
    swipeMap.addSource(newSrc, { type: "raster", tiles: [activeBasemapUrl], tileSize: 256, maxzoom: 18 });
    if (swipeMap.getLayer("swipe-base-layer")) swipeMap.removeLayer("swipe-base-layer");
    swipeMap.addLayer({ id: "swipe-base-layer", type: "raster", source: newSrc, paint: { "raster-opacity": 0.92 } }, beforeId);
    const prevSrc = swipeBaseCounter === 1 ? "swipe-base" : `swipe-base-${swipeBaseCounter - 1}`;
    if (swipeMap.getSource(prevSrc)) {
      try { swipeMap.removeSource(prevSrc); } catch {}
    }
  }

  if (usvLegendGrid) {
    usvLegendGrid.innerHTML = MAPBIOMAS_LEGEND.map(
      (item) => `
        <div class="usv-legend-item" title="Código MapBiomas: ${item.code}">
          <span class="usv-color-box" style="background:${item.color};"></span>
          <span>${item.label}</span>
        </div>
      `
    ).join("");
  }

  function stopUSVPlay() {
    if (usvPlayTimer) {
      clearInterval(usvPlayTimer);
      usvPlayTimer = null;
      if (btnPlayUSV) btnPlayUSV.textContent = "▶ Animar";
    }
  }

  function applySwipeClip(pct) {
    swipePct = Math.max(4, Math.min(96, pct));
    if (swipeMapContainer) {
      swipeMapContainer.style.clipPath = `inset(0 ${100 - swipePct}% 0 0)`;
    }
    if (swipeDivider) {
      swipeDivider.style.left = `${swipePct}%`;
    }
  }

  function updateSwipeLabels() {
    if (!swipeLeftLabel || !swipeRightLabel) return;
    if (swipeMode === "years") {
      swipeLeftLabel.textContent = "MapBiomas México · 1985";
      swipeRightLabel.textContent = `MapBiomas México · ${currentUSVYear}`;
    } else {
      swipeLeftLabel.textContent = `MapBiomas México · ${currentUSVYear}`;
      swipeRightLabel.textContent = timelineLabel ? timelineLabel.textContent : "Imagen Satelital";
    }
  }

  function syncSwipeCamera() {
    if (!swipeActive || !swipeMap) return;
    swipeMap.jumpTo({
      center: map.getCenter(),
      zoom: map.getZoom(),
      bearing: map.getBearing(),
      pitch: map.getPitch()
    });
  }

  function updateSwipeOverlayLayer() {
    if (!swipeMap || !swipeMapReady) return;
    const leftYear = swipeMode === "years" ? 1985 : currentUSVYear;
    const src = swipeMap.getSource("swipe-usv-source");
    if (src && typeof src.updateImage === "function") {
      src.updateImage({ url: `assets/usv/usv_${leftYear}.png`, coordinates: USV_BOUNDS });
    }
    const op = usvOpacity ? Number(usvOpacity.value) / 100 : 0.75;
    if (swipeMap.getLayer("swipe-usv-layer")) {
      swipeMap.setPaintProperty("swipe-usv-layer", "raster-opacity", swipeMode === "years" ? Math.max(op, 0.85) : op);
    }
    if (is3D) {
      swipeMap.setTerrain({ source: "swipe-terrain-dem", exaggeration: Number(terrainExag.value) || 1.8 });
    } else {
      swipeMap.setTerrain(null);
    }
    updateSwipeLabels();
  }

  function ensureSwipeMap() {
    if (swipeMap) {
      swipeMap.resize();
      syncSwipeCamera();
      updateSwipeOverlayLayer();
      return;
    }

    const leftYear = swipeMode === "years" ? 1985 : currentUSVYear;
    const op = usvOpacity ? Number(usvOpacity.value) / 100 : 0.75;

    swipeMap = new maplibregl.Map({
      container: "swipeMapContainer",
      interactive: false,
      attributionControl: false,
      center: map.getCenter(),
      zoom: map.getZoom(),
      pitch: map.getPitch(),
      bearing: map.getBearing(),
      maxPitch: 65,
      style: {
        version: 8,
        sources: {
          "swipe-base": {
            type: "raster",
            tiles: [activeBasemapUrl],
            tileSize: 256,
            maxzoom: 18
          },
          "swipe-usv-source": {
            type: "image",
            url: `assets/usv/usv_${leftYear}.png`,
            coordinates: USV_BOUNDS
          },
          "swipe-terrain-dem": {
            type: "raster-dem",
            tiles: [DEM_TILES_URL],
            encoding: "terrarium",
            tileSize: 256,
            maxzoom: 12
          }
        },
        layers: [
          { id: "swipe-base-layer", type: "raster", source: "swipe-base", paint: { "raster-opacity": 0.92 } },
          {
            id: "swipe-usv-layer",
            type: "raster",
            source: "swipe-usv-source",
            paint: {
              "raster-opacity": op,
              "raster-resampling": "nearest",
              "raster-fade-duration": 0
            }
          }
        ]
      }
    });

    swipeMap.on("load", () => {
      swipeMapReady = true;
      syncSwipeCamera();
      updateSwipeOverlayLayer();
    });
  }

  function setUSVVisibility(visible) {
    usvEnabled = visible;
    if (chkUSV) chkUSV.checked = visible;
    if (toggleUSVCard) toggleUSVCard.checked = visible;

    if (!visible && swipeActive) {
      setSwipeActive(false);
    }

    if (map.getLayer("usv-layer")) {
      const showMainUSV = visible && (!swipeActive || swipeMode === "years");
      map.setLayoutProperty("usv-layer", "visibility", showMainUSV ? "visible" : "none");
      if (showMainUSV) {
        refresh3DDrape();
      }
    }
  }

  function setSwipeActive(active) {
    swipeActive = active;
    if (active && !usvEnabled) {
      usvEnabled = true;
      if (chkUSV) chkUSV.checked = true;
      if (toggleUSVCard) toggleUSVCard.checked = true;
    }

    if (btnToggleSwipe) {
      btnToggleSwipe.classList.toggle("active", active);
      const span = btnToggleSwipe.querySelector("span");
      if (span) span.textContent = active ? "✕ Cerrar Swipe" : "⇄ Activar Swipe";
    }
    if (swipeModeBar) swipeModeBar.hidden = !active;
    if (swipeMapContainer) swipeMapContainer.hidden = !active;
    if (swipeDivider) swipeDivider.hidden = !active;
    if (swipeLabels) swipeLabels.hidden = !active;

    if (active) {
      applySwipeClip(swipePct);
      ensureSwipeMap();
      if (map.getLayer("usv-layer")) {
        map.setLayoutProperty("usv-layer", "visibility", swipeMode === "years" ? "visible" : "none");
      }
      updateSwipeLabels();
    } else {
      if (map.getLayer("usv-layer")) {
        map.setLayoutProperty("usv-layer", "visibility", usvEnabled ? "visible" : "none");
      }
    }
  }

  function setUSVYear(year) {
    const safeYear = Math.max(1985, Math.min(2025, Number(year)));
    currentUSVYear = safeYear;
    if (usvSlider) usvSlider.value = String(safeYear);
    if (usvYearLabel) usvYearLabel.textContent = String(safeYear);

    const url = `assets/usv/usv_${safeYear}.png`;
    const src = map.getSource("usv-source");
    if (src && typeof src.updateImage === "function") {
      src.updateImage({ url, coordinates: USV_BOUNDS });
      // Asegurar que al cargar la nueva imagen se repinte nítidamente sobre el terreno 3D
      if (is3D) {
        const pre = new Image();
        pre.onload = () => refresh3DDrape();
        pre.src = url;
      }
    }
    prefetchUSVYear(safeYear + 1);
    prefetchUSVYear(safeYear - 1);
    if (swipeActive) {
      updateSwipeOverlayLayer();
    }
  }

  // Arrastrar barra Swipe (Mouse + Touch)
  if (swipeDivider && mapStage) {
    let draggingSwipe = false;

    const updateFromClientX = (clientX) => {
      const rect = mapStage.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = ((clientX - rect.left) / rect.width) * 100;
      applySwipeClip(pct);
    };

    swipeDivider.addEventListener("pointerdown", (e) => {
      draggingSwipe = true;
      swipeDivider.setPointerCapture(e.pointerId);
      updateFromClientX(e.clientX);
    });

    swipeDivider.addEventListener("pointermove", (e) => {
      if (!draggingSwipe) return;
      updateFromClientX(e.clientX);
    });

    const endDrag = () => { draggingSwipe = false; };
    swipeDivider.addEventListener("pointerup", endDrag);
    swipeDivider.addEventListener("pointercancel", endDrag);
  }

  map.on("move", syncSwipeCamera);
  map.on("resize", () => {
    if (swipeMap && swipeActive) swipeMap.resize();
  });

  if (chkUSV) chkUSV.addEventListener("change", (e) => setUSVVisibility(e.target.checked));
  if (toggleUSVCard) toggleUSVCard.addEventListener("change", (e) => setUSVVisibility(e.target.checked));

  if (btnToggleSwipe) {
    btnToggleSwipe.addEventListener("click", () => setSwipeActive(!swipeActive));
  }

  if (btnSwipeSat && btnSwipeYears) {
    btnSwipeSat.addEventListener("click", () => {
      swipeMode = "sat";
      btnSwipeSat.classList.add("active");
      btnSwipeYears.classList.remove("active");
      if (map.getLayer("usv-layer")) map.setLayoutProperty("usv-layer", "visibility", "none");
      updateSwipeOverlayLayer();
    });

    btnSwipeYears.addEventListener("click", () => {
      swipeMode = "years";
      btnSwipeYears.classList.add("active");
      btnSwipeSat.classList.remove("active");
      if (map.getLayer("usv-layer")) map.setLayoutProperty("usv-layer", "visibility", "visible");
      updateSwipeOverlayLayer();
    });
  }

  if (usvSlider) {
    usvSlider.addEventListener("input", (e) => {
      stopUSVPlay();
      const val = Number(e.target.value);
      if (usvYearLabel) usvYearLabel.textContent = String(val);
      clearTimeout(usvSliderTimer);
      usvSliderTimer = setTimeout(() => setUSVYear(val), 80);
    });
  }

  if (btnPrevUSV) {
    btnPrevUSV.addEventListener("click", () => {
      stopUSVPlay();
      setUSVYear(currentUSVYear - 1);
    });
  }

  if (btnNextUSV) {
    btnNextUSV.addEventListener("click", () => {
      stopUSVPlay();
      setUSVYear(currentUSVYear + 1);
    });
  }

  if (btnPlayUSV) {
    btnPlayUSV.addEventListener("click", () => {
      if (usvPlayTimer) {
        stopUSVPlay();
        return;
      }
      if (!usvEnabled) setUSVVisibility(true);
      btnPlayUSV.textContent = "❚❚ Pausar";
      let yr = currentUSVYear >= 2025 ? 1985 : currentUSVYear;
      setUSVYear(yr);
      usvPlayTimer = setInterval(() => {
        yr++;
        if (yr > 2025) {
          stopUSVPlay();
          return;
        }
        setUSVYear(yr);
      }, 650);
    });
  }

  if (usvOpacity) {
    usvOpacity.addEventListener("input", (e) => {
      const pct = Number(e.target.value);
      if (usvOpacityVal) usvOpacityVal.textContent = `${pct}%`;
      if (map.getLayer("usv-layer")) {
        map.setPaintProperty("usv-layer", "raster-opacity", pct / 100);
      }
      if (swipeActive) updateSwipeOverlayLayer();
    });
  }

  if (btnFitUSV) {
    btnFitUSV.addEventListener("click", () => {
      map.fitBounds(
        [
          [-100.6502987, 19.0707843],
          [-99.3084852, 20.2616809]
        ],
        { padding: 30, duration: 900 }
      );
    });
  }

  // ========================================================================
  // 4. Modo Vista 2D / 3D con Terreno Topográfico DEM + Hillshade + Cielo
  // ========================================================================
  function set3DMode(enable) {
    is3D = enable;
    btnMode2D.classList.toggle("active", !enable);
    btnMode3D.classList.toggle("active", enable);

    const exag = Number(terrainExag.value) || 1.8;

    if (enable) {
      map.setTerrain({ source: "terrain-dem", exaggeration: exag });
      if (map.getLayer("hillshade-layer")) {
        map.setLayoutProperty("hillshade-layer", "visibility", "visible");
      }
      map.easeTo({
        zoom: Math.max(map.getZoom(), 12.6),
        pitch: 56,
        bearing: -22,
        duration: 850
      });
    } else {
      map.setTerrain(null);
      if (map.getLayer("hillshade-layer")) {
        map.setLayoutProperty("hillshade-layer", "visibility", "none");
      }
      map.easeTo({ pitch: 0, bearing: 0, duration: 700 });
    }
    if (swipeActive) updateSwipeOverlayLayer();
  }

  btnMode2D.addEventListener("click", () => set3DMode(false));
  btnMode3D.addEventListener("click", () => set3DMode(true));

  terrainExag.addEventListener("input", (e) => {
    const val = Number(e.target.value);
    exagValue.textContent = `${val.toFixed(1)}x`;
    if (is3D) {
      map.setTerrain({ source: "terrain-dem", exaggeration: val });
      if (swipeActive) updateSwipeOverlayLayer();
    }
  });

  btnResetNorth.addEventListener("click", () => {
    map.easeTo({ bearing: 0, pitch: is3D ? 54 : 0, duration: 550 });
  });

  btnOrbit3D.addEventListener("click", () => {
    set3DMode(true);
    map.easeTo({
      center: [-99.696, 19.310],
      zoom: 12.9,
      pitch: 58,
      bearing: 22,
      duration: 1000
    });
  });

  // ========================================================================
  // 5. Carga de ANPs Oficiales (GIS/ANP_TOLUCA.geojson), GBIF y Reportes
  // ========================================================================
  let mapLayersReady = false;
  async function initMapLayersOnce() {
    if (mapLayersReady) return;
    mapLayersReady = true;
    await loadOfficialANPs();
    setupGBIFLayer();
    setupReportsLayer();
    renderGBIF();
    renderReportsUI();
  }

  map.on("load", initMapLayersOnce);
  map.on("style.load", initMapLayersOnce);

  // Cargar datos y controles de inmediato sin bloquearse por latencia de tiles WMS
  populateTimelineUI();
  fetchGBIFData();
  renderReportsUI();

  async function loadOfficialANPs() {
    try {
      const res = await fetch("GIS/ANP_TOLUCA.geojson");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      anpGeoJSON = await res.json();
    } catch {
      anpGeoJSON = window.INEETSI_GEO?.sierraMorelosGeoJSON || { type: "FeatureCollection", features: [] };
    }

    const anpPalette = [
      { fill: "#4ade80", line: "#bbf7d0" },
      { fill: "#2dd4bf", line: "#99f6e4" },
      { fill: "#a3e635", line: "#d9f99d" },
      { fill: "#38bdf8", line: "#bae6fd" }
    ];

    anpLayersList.innerHTML = "";

    (anpGeoJSON.features || []).forEach((feature, idx) => {
      const p = feature.properties || {};
      const nombre = p.NOMBRE || `ANP ${idx + 1}`;
      const colors = anpPalette[idx % anpPalette.length];
      const sourceId = `anp-source-${idx}`;
      const fillId = `anp-fill-${idx}`;
      const outlineId = `anp-outline-${idx}`;
      const singleFC = { type: "FeatureCollection", features: [feature] };

      map.addSource(sourceId, { type: "geojson", data: singleFC });

      map.addLayer({
        id: fillId,
        type: "fill",
        source: sourceId,
        paint: {
          "fill-color": colors.fill,
          "fill-opacity": 0
        }
      });

      map.addLayer({
        id: outlineId,
        type: "line",
        source: sourceId,
        paint: {
          "line-color": colors.fill,
          "line-width": 3.0
        }
      });

      map.on("click", fillId, (e) => {
        if (isPickingLocation) return;
        const sup = p.SUPHA_DEC
          ? `${Number(p.SUPHA_DEC).toLocaleString("es-MX", { maximumFractionDigits: 2 })} ha`
          : "N/D";
        const area = p.AREA
          ? `${Number(p.AREA).toLocaleString("es-MX", { maximumFractionDigits: 2 })} ha`
          : "";
        const perim = p.PERIMETRO ? `${(Number(p.PERIMETRO) / 1000).toFixed(2)} km` : "";

        new maplibregl.Popup({ closeOnClick: true })
          .setLngLat(e.lngLat)
          .setHTML(`
            <div class="popup-box">
              <span class="popup-badge" style="background:${colors.fill}33;color:${colors.line};">${p.CAT_DEC || "ANP"} · ${p.TIPO || ""}</span>
              <h4>${nombre}</h4>
              <p><strong>Municipio:</strong> ${p.MUN_DEC || "Toluca"}, ${p.ENTIDAD || "Estado de México"}</p>
              <p><strong>Superficie decreto:</strong> ${sup} ${area ? `(calc: ${area})` : ""}</p>
              ${perim ? `<p><strong>Perímetro:</strong> ${perim}</p>` : ""}
              <p><strong>Último decreto:</strong> ${p.ULT_DEC || "N/D"}</p>
              <p><strong>Fuente:</strong> ${p.FUENTE || "CEPANAF / ANP Estatales"}</p>
              <div>
                ${p.ENLACE_DEC ? `<a href="${p.ENLACE_DEC}" target="_blank" rel="noopener noreferrer">Decreto PDF &rarr;</a>` : ""}
                ${p.ENLACE_PMA ? `<a href="${p.ENLACE_PMA}" target="_blank" rel="noopener noreferrer">Programa de Manejo &rarr;</a>` : ""}
              </div>
            </div>
          `)
          .addTo(map);
      });

      map.on("mouseenter", fillId, () => {
        if (!isPickingLocation) map.getCanvas().style.cursor = "pointer";
      });
      map.on("mouseleave", fillId, () => {
        if (!isPickingLocation) map.getCanvas().style.cursor = "";
      });

      // Fila individual en el panel de capas con nombre del ANP, checkbox y botón Ir
      const haLabel = p.SUPHA_DEC ? `${Number(p.SUPHA_DEC).toLocaleString("es-MX", { maximumFractionDigits: 1 })} ha` : "";
      const row = document.createElement("div");
      row.className = "anp-layer-row";
      row.innerHTML = `
        <label class="layer-check">
          <input type="checkbox" checked data-anp-toggle="${idx}">
          <span class="swatch" style="background:transparent;border:2px solid ${colors.fill};"></span>
          <span class="anp-layer-name">
            <strong title="${nombre}">${nombre}</strong>
            <small>${p.CAT_DEC || "ANP"} · ${haLabel}</small>
          </span>
        </label>
        <button type="button" class="anp-zoom-btn" data-anp-zoom="${idx}" title="Acercar a ${nombre}">Ir</button>
      `;

      row.querySelector(`[data-anp-toggle="${idx}"]`).addEventListener("change", (ev) => {
        const v = ev.target.checked ? "visible" : "none";
        if (map.getLayer(fillId)) map.setLayoutProperty(fillId, "visibility", v);
        if (map.getLayer(outlineId)) map.setLayoutProperty(outlineId, "visibility", v);
      });

      row.querySelector(`[data-anp-zoom="${idx}"]`).addEventListener("click", () => {
        fitGeoJSONBounds(singleFC);
      });

      anpLayersList.appendChild(row);
    });

    fitGeoJSONBounds(anpGeoJSON);
  }

  function fitGeoJSONBounds(fc) {
    const bounds = new maplibregl.LngLatBounds();
    const walk = (coords) => {
      if (typeof coords[0] === "number") {
        bounds.extend([coords[0], coords[1]]);
      } else {
        coords.forEach(walk);
      }
    };
    (fc.features || []).forEach((f) => {
      if (f.geometry?.coordinates) walk(f.geometry.coordinates);
    });
    if (!bounds.isEmpty()) {
      map.fitBounds(bounds, { padding: 60, maxZoom: 15.5, duration: 900 });
    }
  }

  btnFitAllANP.addEventListener("click", () => {
    if (anpGeoJSON) fitGeoJSONBounds(anpGeoJSON);
  });

  // Toggles de capas
  chkMunicipal.addEventListener("change", (e) => {
    map.setLayoutProperty("inegi-municipal-layer", "visibility", e.target.checked ? "visible" : "none");
  });

  chkEstatal.addEventListener("change", (e) => {
    map.setLayoutProperty("inegi-estatal-layer", "visibility", e.target.checked ? "visible" : "none");
  });

  chkGBIF.addEventListener("change", (e) => {
    if (map.getLayer("gbif-points")) {
      map.setLayoutProperty("gbif-points", "visibility", e.target.checked ? "visible" : "none");
    }
  });

  chkReports.addEventListener("change", (e) => {
    const v = e.target.checked ? "visible" : "none";
    if (map.getLayer("reports-points")) map.setLayoutProperty("reports-points", "visibility", v);
    if (map.getLayer("reports-halo")) map.setLayoutProperty("reports-halo", "visibility", v);
  });

  // Cargar GeoJSON adicional del usuario
  customGeojsonInput.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const fc = JSON.parse(String(reader.result));
        if (map.getLayer("custom-fill")) map.removeLayer("custom-fill");
        if (map.getLayer("custom-line")) map.removeLayer("custom-line");
        if (map.getSource("custom-user-geojson")) map.removeSource("custom-user-geojson");

        map.addSource("custom-user-geojson", { type: "geojson", data: fc });
        map.addLayer({
          id: "custom-fill",
          type: "fill",
          source: "custom-user-geojson",
          paint: { "fill-color": "#c084fc", "fill-opacity": 0.2 }
        });
        map.addLayer({
          id: "custom-line",
          type: "line",
          source: "custom-user-geojson",
          paint: { "line-color": "#e879f9", "line-width": 2.5 }
        });
        fitGeoJSONBounds(fc);
      } catch {
        alert("El archivo seleccionado no es un GeoJSON válido.");
      }
    };
    reader.readAsText(file);
  });

  // ========================================================================
  // 6. Capa de Biodiversidad (GBIF en Vivo + Registros Ciudadanos Flora/Fauna)
  // ========================================================================
  function loadCitizenBio() {
    try {
      const saved = localStorage.getItem(BIO_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  }

  function saveCitizenBio() {
    try {
      localStorage.setItem(BIO_STORAGE_KEY, JSON.stringify(citizenBioRecords));
    } catch {}
  }

  function classifyTaxon(rec) {
    if (rec.group) return rec.group;
    if (rec.kingdom === "Plantae") return "Plantae";
    if (rec.class === "Aves") return "Aves";
    if (rec.class === "Insecta") return "Insecta";
    if (rec.kingdom === "Fungi") return "Fungi";
    return "Other";
  }

  function taxonColor(group) {
    return (
      {
        Plantae: "#4ade80",
        Aves: "#38bdf8",
        Insecta: "#facc15",
        Fungi: "#f472b6",
        Other: "#fb923c"
      }[group] || "#fb923c"
    );
  }

  function setupGBIFLayer() {
    map.addSource("gbif-source", {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] }
    });

    map.addLayer({
      id: "gbif-points",
      type: "circle",
      source: "gbif-source",
      paint: {
        "circle-radius": ["case", ["==", ["get", "isCitizen"], true], 7.5, 5.5],
        "circle-color": ["get", "color"],
        "circle-stroke-color": ["case", ["==", ["get", "isCitizen"], true], "#ffffff", "#0c120d"],
        "circle-stroke-width": ["case", ["==", ["get", "isCitizen"], true], 2.2, 1.4],
        "circle-opacity": 0.94
      }
    });

    map.on("click", "gbif-points", (e) => {
      if (isPickingLocation) return;
      const f = e.features?.[0];
      if (!f) return;
      const p = f.properties;
      const isCitizen = p.isCitizen === true || p.isCitizen === "true";

      const popup = new maplibregl.Popup({ closeOnClick: true })
        .setLngLat(f.geometry.coordinates)
        .setHTML(`
          <div class="popup-box">
            <span class="popup-badge" style="background:${isCitizen ? "rgba(168,85,247,0.25)" : "rgba(56,189,248,0.2)"};color:${isCitizen ? "#e9d5ff" : "#bae6fd"};">
              ${isCitizen ? "Registro Ciudadano INEETSI" : "GBIF En Vivo"}
            </span>
            ${p.media ? `<img src="${p.media}" alt="${p.sciName}" loading="lazy">` : ""}
            <h4>${p.commonName ? `${p.commonName}` : `<em>${p.sciName}</em>`}</h4>
            ${p.commonName && p.sciName && p.commonName !== p.sciName ? `<p><em>${p.sciName}</em></p>` : ""}
            <p><strong>Grupo:</strong> ${p.groupLabel}</p>
            ${p.family ? `<p><strong>Familia:</strong> ${p.family}</p>` : ""}
            ${p.notes ? `<p>${p.notes}</p>` : ""}
            <p><strong>Fecha:</strong> ${p.date} · <strong>Por:</strong> ${p.source}</p>
            ${
              isCitizen
                ? `<button type="button" class="btn-del-report" data-del-bio="${p.key}">Eliminar registro ciudadano</button>`
                : `<a href="${p.url}" target="_blank" rel="noopener noreferrer">Ver en GBIF &rarr;</a>`
            }
          </div>
        `)
        .addTo(map);

      if (isCitizen) {
        setTimeout(() => {
          const delBtn = document.querySelector(`[data-del-bio="${p.key}"]`);
          if (delBtn) {
            delBtn.addEventListener("click", () => {
              citizenBioRecords = citizenBioRecords.filter((r) => String(r.key) !== String(p.key));
              saveCitizenBio();
              renderGBIF();
              popup.remove();
            });
          }
        }, 30);
      }
    });

    map.on("mouseenter", "gbif-points", () => {
      if (!isPickingLocation) map.getCanvas().style.cursor = "pointer";
    });
    map.on("mouseleave", "gbif-points", () => {
      if (!isPickingLocation) map.getCanvas().style.cursor = "";
    });
  }

  function renderGBIF() {
    const combined = [...citizenBioRecords, ...allGbifRecords];

    const filtered =
      activeTaxon === "all"
        ? combined
        : activeTaxon === "citizen"
          ? citizenBioRecords
          : combined.filter((r) => classifyTaxon(r) === activeTaxon);

    const uniqueSpecies = new Set(
      filtered.map((r) => r.species || r.scientificName || r.commonName).filter(Boolean)
    );

    gbifTotal.textContent = String(filtered.length);
    gbifSpecies.textContent = String(uniqueSpecies.size);
    tabGbifCount.textContent = String(combined.length);

    if (allGbifRecords.length > 0 || citizenBioRecords.length > 0) {
      statusGBIF.textContent = `Biodiversidad: ${combined.length} registros`;
      statusGBIF.classList.add("ok");
    }

    const features = filtered
      .filter((r) => typeof r.decimalLatitude === "number" && typeof r.decimalLongitude === "number")
      .map((r) => {
        const group = classifyTaxon(r);
        const isCitizen = Boolean(r.isCitizen);
        const sciName = r.species || r.scientificName || r.commonName || "Especie sin determinar";
        const media =
          r.photo ||
          r.media?.find((m) => m.type === "StillImage" && m.identifier)?.identifier ||
          "";
        return {
          type: "Feature",
          geometry: { type: "Point", coordinates: [r.decimalLongitude, r.decimalLatitude] },
          properties: {
            key: String(r.key),
            isCitizen,
            commonName: r.commonName || r.vernacularName || "",
            sciName,
            group,
            groupLabel: isCitizen
              ? group === "Plantae"
                ? "Flora"
                : group === "Other"
                  ? "Fauna / Otros"
                  : group
              : `${r.kingdom || ""} ${r.class ? "· " + r.class : ""}`.trim(),
            family: r.family || "",
            notes: r.notes || "",
            date: r.eventDate ? String(r.eventDate).slice(0, 10) : "Sin fecha",
            source: r.observer || r.institutionCode || "GBIF",
            media,
            color: taxonColor(group),
            url:
              !isCitizen && r.key && r.key > 10000000
                ? `https://www.gbif.org/occurrence/${r.key}`
                : "https://www.gbif.org/"
          }
        };
      });

    const src = map.getSource("gbif-source");
    if (src) src.setData({ type: "FeatureCollection", features });

    if (features.length === 0) {
      gbifRecordsList.innerHTML = `<p class="empty-msg">No hay registros en este filtro todavía.</p>`;
      return;
    }

    gbifRecordsList.innerHTML = features
      .slice(0, 50)
      .map(
        (f, i) => `
        <button type="button" class="record-item" data-gidx="${i}">
          <div class="record-title">
            <span class="record-title-left">
              <i class="dot ${f.properties.isCitizen ? "dot-citizen" : "dot-" + f.properties.group.toLowerCase()}"></i>
              <span>${f.properties.commonName ? f.properties.commonName : `<em>${f.properties.sciName}</em>`}</span>
            </span>
          </div>
          <div class="record-sub">${f.properties.isCitizen ? "Ciudadano · " : ""}${f.properties.family || f.properties.groupLabel} · ${f.properties.date}</div>
        </button>
      `
      )
      .join("");

    gbifRecordsList.querySelectorAll(".record-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const f = features[Number(btn.dataset.gidx)];
        if (!f) return;
        map.flyTo({ center: f.geometry.coordinates, zoom: 15.2, duration: 750 });
      });
    });
  }

  async function fetchGBIFData() {
    statusGBIF.textContent = "Biodiversidad: consultando Cuenca…";
    statusGBIF.classList.remove("ok");
    // Cobertura completa de la Cuenca del Lerma / rásters MapBiomas (USV_BOUNDS en sentido antihorario)
    const wkt =
      "POLYGON((-100.6503 19.0708,-99.3085 19.0708,-99.3085 20.2617,-100.6503 20.2617,-100.6503 19.0708))";
    const baseUrl = `https://api.gbif.org/v1/occurrence/search?geometry=${encodeURIComponent(
      wkt
    )}&hasCoordinate=true&hasGeospatialIssue=false&limit=300`;

    try {
      const [res1, res2] = await Promise.all([
        fetch(`${baseUrl}&offset=0`),
        fetch(`${baseUrl}&offset=300`)
      ]);
      if (!res1.ok) throw new Error(`HTTP ${res1.status}`);
      const data1 = await res1.json();
      const data2 = res2.ok ? await res2.json() : { results: [] };
      const combinedResults = [
        ...(Array.isArray(data1.results) ? data1.results : []),
        ...(Array.isArray(data2.results) ? data2.results : [])
      ];
      if (combinedResults.length > 0) {
        allGbifRecords = combinedResults;
      } else {
        throw new Error("Empty");
      }
    } catch {
      allGbifRecords = window.INEETSI_GEO?.gbifFallbackRecords || [];
    }
    renderGBIF();
  }

  gbifTaxonChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      gbifTaxonChips.forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      activeTaxon = chip.dataset.taxon;
      renderGBIF();
    });
  });

  btnReloadGBIF.addEventListener("click", fetchGBIFData);

  if (btnToggleBioForm && bioFormWrap) {
    btnToggleBioForm.addEventListener("click", () => {
      const hidden = bioFormWrap.style.display === "none";
      bioFormWrap.style.display = hidden ? "block" : "none";
      btnToggleBioForm.textContent = hidden ? "Ocultar" : "Mostrar formulario";
    });
  }

  if (btnPickBioOnMap) {
    btnPickBioOnMap.addEventListener("click", () => {
      if (isPickingLocation && pickTarget === "bio") disablePickingMode();
      else enablePickingMode("bio");
    });
  }

  if (btnBioGPS) {
    btnBioGPS.addEventListener("click", () => {
      if (!navigator.geolocation) {
        bioFeedback.textContent = "Tu navegador no soporta geolocalización GPS.";
        return;
      }
      bioPickedCoords.textContent = "Obteniendo ubicación GPS…";
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          setPickedLocation(latitude, longitude, "bio");
          map.flyTo({ center: [longitude, latitude], zoom: 15 });
        },
        () => {
          bioPickedCoords.textContent = "No se pudo obtener GPS. Usa 'Marcar avistamiento en mapa'.";
        }
      );
    });
  }

  if (bioCitizenForm) {
    bioCitizenForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!bioLat.value || !bioLng.value) {
        bioFeedback.textContent = "Primero marca la ubicación en el mapa o usa el botón GPS.";
        return;
      }

      const photoInput = document.getElementById("bioPhoto");
      const file = photoInput.files?.[0];

      const finalizeBio = (photoDataUrl) => {
        const group = document.getElementById("bioGroup").value;
        const commonName = document.getElementById("bioCommonName").value.trim();
        const sciName = document.getElementById("bioSciName").value.trim();
        const observer = document.getElementById("bioObserver").value.trim() || "Ciencia Ciudadana";
        const notes = document.getElementById("bioNotes").value.trim();

        const newBio = {
          key: `bio-${Date.now()}`,
          isCitizen: true,
          group,
          commonName,
          scientificName: sciName || commonName,
          species: sciName || commonName,
          observer,
          notes,
          eventDate: new Date().toISOString().slice(0, 10),
          decimalLatitude: Number(bioLat.value),
          decimalLongitude: Number(bioLng.value),
          photo: photoDataUrl || ""
        };

        citizenBioRecords.unshift(newBio);
        saveCitizenBio();
        renderGBIF();

        if (tempPickMarker) {
          tempPickMarker.remove();
          tempPickMarker = null;
        }
        bioCitizenForm.reset();
        bioLat.value = "";
        bioLng.value = "";
        bioPickedCoords.textContent = "Avistamiento guardado. Puedes marcar otro punto cuando desees.";
        bioFeedback.textContent = `¡Gracias! "${commonName}" se agregó al mapa de Biodiversidad.`;
        map.flyTo({ center: [newBio.decimalLongitude, newBio.decimalLatitude], zoom: 15 });
      };

      if (file) {
        const reader = new FileReader();
        reader.onload = () => finalizeBio(String(reader.result));
        reader.readAsDataURL(file);
      } else {
        finalizeBio("");
      }
    });
  }

  if (btnExportBioGeoJSON) {
    btnExportBioGeoJSON.addEventListener("click", () => {
      if (citizenBioRecords.length === 0) {
        bioFeedback.textContent = "Aún no hay registros ciudadanos de flora/fauna para exportar.";
        return;
      }
      const fc = {
        type: "FeatureCollection",
        features: citizenBioRecords.map((r) => ({
          type: "Feature",
          geometry: { type: "Point", coordinates: [r.decimalLongitude, r.decimalLatitude] },
          properties: {
            id: r.key,
            grupo: r.group,
            nombre_comun: r.commonName,
            nombre_cientifico: r.scientificName,
            observador: r.observer,
            notas: r.notes,
            fecha: r.eventDate
          }
        }))
      };
      downloadFile("ineetsi_biodiversidad_ciudadana.geojson", JSON.stringify(fc, null, 2), "application/geo+json");
    });
  }

  // ========================================================================
  // 7. Módulo de Cartografía Participativa
  // ========================================================================
  function loadReports() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return [...SEED_REPORTS];
  }

  function saveReports() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
    } catch {}
  }

  function createTriangleImage(fillColor) {
    const size = 34;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, size, size);
    ctx.beginPath();
    ctx.moveTo(size / 2, 4);
    ctx.lineTo(size - 4, size - 5);
    ctx.lineTo(4, size - 5);
    ctx.closePath();
    ctx.fillStyle = fillColor;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#ffffff";
    ctx.lineJoin = "round";
    ctx.stroke();
    return ctx.getImageData(0, 0, size, size);
  }

  function setupReportsLayer() {
    Object.entries(REPORT_CATEGORIES).forEach(([cat, meta]) => {
      const imgId = `tri-${cat}`;
      if (!map.hasImage(imgId)) {
        map.addImage(imgId, createTriangleImage(meta.color));
      }
    });

    map.addSource("reports-source", {
      type: "geojson",
      data: buildReportsGeoJSON()
    });

    map.addLayer({
      id: "reports-halo",
      type: "circle",
      source: "reports-source",
      paint: {
        "circle-radius": 13,
        "circle-color": ["get", "color"],
        "circle-opacity": 0.22
      }
    });

    map.addLayer({
      id: "reports-points",
      type: "symbol",
      source: "reports-source",
      layout: {
        "icon-image": ["concat", "tri-", ["get", "category"]],
        "icon-size": 0.72,
        "icon-allow-overlap": true,
        "icon-ignore-placement": true
      }
    });

    map.on("click", "reports-points", (e) => {
      if (isPickingLocation) return;
      const f = e.features?.[0];
      if (!f) return;
      const p = f.properties;
      const popup = new maplibregl.Popup({ closeOnClick: true })
        .setLngLat(f.geometry.coordinates)
        .setHTML(`
          <div class="popup-box">
            <span class="popup-badge" style="background:${p.color}33;color:${p.color};">${p.categoryLabel} · ${p.urgency}</span>
            <h4>${p.title}</h4>
            ${p.photo ? `<img src="${p.photo}" alt="Evidencia reporte">` : ""}
            <p>${p.description}</p>
            <p><strong>Por:</strong> ${p.author} · <strong>Fecha:</strong> ${p.date}</p>
            <button type="button" class="btn-del-report" data-del-id="${p.id}">Eliminar observación</button>
          </div>
        `)
        .addTo(map);

      setTimeout(() => {
        const delBtn = document.querySelector(`.btn-del-report[data-del-id="${p.id}"]`);
        if (delBtn) {
          delBtn.addEventListener("click", () => {
            reports = reports.filter((r) => r.id !== p.id);
            saveReports();
            renderReportsUI();
            popup.remove();
          });
        }
      }, 30);
    });

    map.on("mouseenter", "reports-points", () => {
      if (!isPickingLocation) map.getCanvas().style.cursor = "pointer";
    });
    map.on("mouseleave", "reports-points", () => {
      if (!isPickingLocation) map.getCanvas().style.cursor = "";
    });
  }

  function buildReportsGeoJSON() {
    const filtered =
      activeReportFilter === "all"
        ? reports
        : reports.filter((r) => r.category === activeReportFilter);

    return {
      type: "FeatureCollection",
      features: filtered.map((r) => {
        const meta = REPORT_CATEGORIES[r.category] || REPORT_CATEGORIES.problematica;
        return {
          type: "Feature",
          geometry: { type: "Point", coordinates: [Number(r.lng), Number(r.lat)] },
          properties: {
            id: r.id,
            category: r.category,
            categoryLabel: meta.label,
            color: meta.color,
            title: r.title,
            description: r.description,
            urgency: r.urgency || "Media",
            author: r.author || "Anónimo",
            date: r.date,
            photo: r.photo || ""
          }
        };
      })
    };
  }

  function renderReportsUI() {
    const fc = buildReportsGeoJSON();
    const src = map.getSource("reports-source");
    if (src) src.setData(fc);

    tabReportCount.textContent = String(reports.length);

    if (fc.features.length === 0) {
      citizenReportsList.innerHTML = `<p class="empty-msg">No hay observaciones en esta categoría todavía.</p>`;
      return;
    }

    citizenReportsList.innerHTML = fc.features
      .map(
        (f) => `
        <button type="button" class="record-item" data-rid="${f.properties.id}">
          <div class="record-title">
            <span class="record-title-left">
              <i class="dot dot-${f.properties.category}"></i>
              <span>${f.properties.title}</span>
            </span>
          </div>
          <div class="record-sub">${f.properties.categoryLabel} · ${f.properties.date} · ${f.properties.author}</div>
        </button>
      `
      )
      .join("");

    citizenReportsList.querySelectorAll(".record-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const rep = reports.find((r) => r.id === btn.dataset.rid);
        if (!rep) return;
        map.flyTo({ center: [Number(rep.lng), Number(rep.lat)], zoom: 15.2, duration: 750 });
      });
    });
  }

  // Selección de ubicación en el mapa (compartida entre Cartografía Participativa y Biodiversidad)
  function enablePickingMode(target = "report") {
    pickTarget = target;
    isPickingLocation = true;
    btnPickOnMap.classList.toggle("picking", target === "report");
    if (btnPickBioOnMap) btnPickBioOnMap.classList.toggle("picking", target === "bio");
    const bannerSpan = pickBanner.querySelector("span");
    if (bannerSpan) {
      bannerSpan.textContent =
        target === "bio"
          ? "Haz clic en cualquier punto del mapa para ubicar tu avistamiento de flora o fauna"
          : "Haz clic en cualquier punto del mapa para ubicar tu reporte ciudadano";
    }
    pickBanner.hidden = false;
    mapEl.classList.add("picking-cursor");
  }

  function disablePickingMode() {
    isPickingLocation = false;
    btnPickOnMap.classList.remove("picking");
    if (btnPickBioOnMap) btnPickBioOnMap.classList.remove("picking");
    pickBanner.hidden = true;
    mapEl.classList.remove("picking-cursor");
  }

  function setPickedLocation(lat, lng, target = pickTarget) {
    if (target === "bio") {
      bioLat.value = lat.toFixed(6);
      bioLng.value = lng.toFixed(6);
      bioPickedCoords.textContent = `Avistamiento ubicado: Lat ${lat.toFixed(5)}, Lon ${lng.toFixed(5)}`;
    } else {
      repLat.value = lat.toFixed(6);
      repLng.value = lng.toFixed(6);
      pickedCoordsDisplay.textContent = `Ubicación seleccionada: Lat ${lat.toFixed(5)}, Lon ${lng.toFixed(5)}`;
    }

    if (tempPickMarker) tempPickMarker.remove();
    tempPickMarker = new maplibregl.Marker({ color: target === "bio" ? "#557e48" : "#c47d4e" })
      .setLngLat([lng, lat])
      .addTo(map);
  }

  btnPickOnMap.addEventListener("click", () => {
    if (isPickingLocation && pickTarget === "report") disablePickingMode();
    else enablePickingMode("report");
  });

  btnCancelPick.addEventListener("click", disablePickingMode);

  map.on("click", (e) => {
    if (!isPickingLocation) return;
    setPickedLocation(e.lngLat.lat, e.lngLat.lng, pickTarget);
    disablePickingMode();
  });

  btnUseGPS.addEventListener("click", () => {
    if (!navigator.geolocation) {
      reportFeedback.textContent = "Tu navegador no soporta geolocalización GPS.";
      return;
    }
    pickedCoordsDisplay.textContent = "Obteniendo ubicación GPS…";
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setPickedLocation(latitude, longitude);
        map.flyTo({ center: [longitude, latitude], zoom: 15 });
      },
      () => {
        pickedCoordsDisplay.textContent = "No se pudo obtener GPS. Usa 'Marcar punto en el mapa'.";
      }
    );
  });

  citizenReportForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!repLat.value || !repLng.value) {
      reportFeedback.textContent = "Primero marca la ubicación en el mapa o usa el botón GPS.";
      return;
    }

    const photoInput = document.getElementById("repPhoto");
    const file = photoInput.files?.[0];

    const finalizeSave = (photoDataUrl) => {
      const newRep = {
        id: `rep-${Date.now()}`,
        category: document.getElementById("repCategory").value,
        title: document.getElementById("repTitle").value.trim(),
        description: document.getElementById("repDesc").value.trim(),
        urgency: document.getElementById("repUrgency").value,
        author: document.getElementById("repAuthor").value.trim() || "Anónimo",
        date: new Date().toISOString().slice(0, 10),
        lat: Number(repLat.value),
        lng: Number(repLng.value),
        photo: photoDataUrl || ""
      };

      reports.unshift(newRep);
      saveReports();
      renderReportsUI();

      if (tempPickMarker) {
        tempPickMarker.remove();
        tempPickMarker = null;
      }
      citizenReportForm.reset();
      repLat.value = "";
      repLng.value = "";
      pickedCoordsDisplay.textContent = "Reporte guardado. Puedes marcar otro punto cuando desees.";
      reportFeedback.textContent = "¡Observación ciudadana agregada al mapa participativo!";
      map.flyTo({ center: [newRep.lng, newRep.lat], zoom: 14.8 });
    };

    if (file) {
      const reader = new FileReader();
      reader.onload = () => finalizeSave(String(reader.result));
      reader.readAsDataURL(file);
    } else {
      finalizeSave("");
    }
  });

  reportFilterChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      reportFilterChips.forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      activeReportFilter = chip.dataset.rcat;
      renderReportsUI();
    });
  });

  // Exportar Cartografía Participativa a GeoJSON / CSV para QGIS
  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  btnExportGeoJSON.addEventListener("click", () => {
    const fc = {
      type: "FeatureCollection",
      features: reports.map((r) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [r.lng, r.lat] },
        properties: {
          id: r.id,
          categoria: r.category,
          titulo: r.title,
          descripcion: r.description,
          prioridad: r.urgency,
          autor: r.author,
          fecha: r.date
        }
      }))
    };
    downloadFile("ineetsi_cartografia_participativa.geojson", JSON.stringify(fc, null, 2), "application/geo+json");
  });

  btnExportCSV.addEventListener("click", () => {
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const header = "id,categoria,titulo,descripcion,prioridad,autor,fecha,lat,lng";
    const rows = reports.map((r) =>
      [r.id, r.category, r.title, r.description, r.urgency, r.author, r.date, r.lat, r.lng]
        .map(esc)
        .join(",")
    );
    downloadFile("ineetsi_cartografia_participativa.csv", [header, ...rows].join("\n"), "text/csv;charset=utf-8;");
  });

  // HUD de coordenadas y zoom
  map.on("mousemove", (e) => {
    hudCoords.textContent = `Lat: ${e.lngLat.lat.toFixed(4)}, Lon: ${e.lngLat.lng.toFixed(4)} · Zoom: ${map.getZoom().toFixed(1)}`;
  });
  map.on("zoom", () => {
    const c = map.getCenter();
    hudCoords.textContent = `Lat: ${c.lat.toFixed(4)}, Lon: ${c.lng.toFixed(4)} · Zoom: ${map.getZoom().toFixed(1)}`;
  });
}
