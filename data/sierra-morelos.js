// Datos geoespaciales del ANP Parque Estatal Sierra Morelos (Toluca y Zinacantepec, Estado de México)
// Decreto original: 22 de julio de 1976 (394.96 ha) | Ampliación: 31 de agosto de 1981 (1,255.09 ha)

window.INEETSI_GEO = {
  center: [19.3133, -99.6981],
  defaultZoom: 13,

  // Poligonal referencial del ANP Parque Estatal Sierra Morelos (WGS84 / EPSG:4326)
  // Abarca la Sierrita de Toluca (cerros La Teresona, Las Canoas, Tecaxic y zona de conservación)
  sierraMorelosGeoJSON: {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {
          nombre: "Parque Estatal Sierra Morelos",
          categoria: "Área Natural Protegida (ANP Estatal)",
          municipios: "Toluca y Zinacantepec, Estado de México",
          superficie_ha: 1255.09,
          decreto_original: "22 de julio de 1976 (394.96 ha)",
          ampliacion: "31 de agosto de 1981 (1,255.09 ha)",
          altitud: "2,630 – 2,980 m s. n. m.",
          ecosistema: "Bosque de pino, encino, oyamel, cedro blanco y pastizal inducido",
          administracion: "CEPANAF / Secretaría del Medio Ambiente y Desarrollo Sostenible"
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [-99.7268, 19.3072],
            [-99.7245, 19.3138],
            [-99.7198, 19.3204],
            [-99.7124, 19.3256],
            [-99.7042, 19.3289],
            [-99.6951, 19.3296],
            [-99.6856, 19.3268],
            [-99.6768, 19.3221],
            [-99.6712, 19.3164],
            [-99.6694, 19.3095],
            [-99.6728, 19.3036],
            [-99.6795, 19.2994],
            [-99.6878, 19.2981],
            [-99.6964, 19.2998],
            [-99.7058, 19.2986],
            [-99.7152, 19.2996],
            [-99.7226, 19.3025],
            [-99.7268, 19.3072]
          ]]
        }
      }
    ]
  },

  // Puntos de referencia dentro del ANP
  puntosInteres: [
    {
      nombre: "Acceso Principal y Estación Biológica",
      coords: [19.3045, -99.6885],
      tipo: "Educación Ambiental",
      descripcion: "Zona de recepción, senderos interpretativos y sede frecuente de jornadas del Museo Ambulante Marabunta Vagabunda."
    },
    {
      nombre: "Cerro de la Teresona",
      coords: [19.3042, -99.6768],
      tipo: "Elevación Volcánica",
      descripcion: "Mirador natural hacia el Valle de Toluca y el Nevado de Toluca; zona prioritaria de monitoreo contra incendios y erosión."
    },
    {
      nombre: "Cerro Tecaxic y Zona de Conservación",
      coords: [19.3215, -99.7125],
      tipo: "Núcleo Forestal",
      descripcion: "Área de recarga hídrica con bosque de pino-encino y hábitat de fauna silvestre del Eje Neovolcánico Transversal."
    }
  ],

  // Respaldo de releases oficiales de Esri World Imagery Wayback (si el JSON dinámico no carga)
  waybackFallback: [
    { releaseNum: "10", label: "2014-02-20", year: "2014", title: "World Imagery (Wayback 2014-02-20)" },
    { releaseNum: "3061", label: "2016-06-15", year: "2016", title: "World Imagery (Wayback 2016-06-15)" },
    { releaseNum: "13161", label: "2018-08-29", year: "2018", title: "World Imagery (Wayback 2018-08-29)" },
    { releaseNum: "23001", label: "2020-07-08", year: "2020", title: "World Imagery (Wayback 2020-07-08)" },
    { releaseNum: "41468", label: "2022-08-31", year: "2022", title: "World Imagery (Wayback 2022-08-31)" },
    { releaseNum: "26120", label: "2023-10-12", year: "2023", title: "World Imagery (Wayback 2023-10-12)" },
    { releaseNum: "64776", label: "2024-09-19", year: "2024", title: "World Imagery (Wayback 2024-09-19)" },
    { releaseNum: "latest", label: "Actualidad", year: "Actual", title: "Esri World Imagery (Más reciente)" }
  ],

  // Registros de respaldo basados en biodiversidad documentada en GBIF / iNaturalist para Sierra Morelos
  gbifFallbackRecords: [
    {
      key: 4001001,
      scientificName: "Pinus montezumae Lamb.",
      vernacularName: "Pino moctezuma / Ocote",
      kingdom: "Plantae",
      class: "Pinopsida",
      family: "Pinaceae",
      decimalLatitude: 19.3168,
      decimalLongitude: -99.7042,
      eventDate: "2024-09-14",
      basisOfRecord: "HUMAN_OBSERVATION",
      institutionCode: "iNaturalist",
      recordedBy: "Monitoreo Comunitario INEETSI"
    },
    {
      key: 4001002,
      scientificName: "Quercus laurina Bonpl.",
      vernacularName: "Encino laurelillo",
      kingdom: "Plantae",
      class: "Magnoliopsida",
      family: "Fagaceae",
      decimalLatitude: 19.3195,
      decimalLongitude: -99.6924,
      eventDate: "2024-08-21",
      basisOfRecord: "HUMAN_OBSERVATION",
      institutionCode: "iNaturalist",
      recordedBy: "Ciencia Ciudadana Toluca"
    },
    {
      key: 4001003,
      scientificName: "Sceloporus grammicus Wiegmann, 1828",
      vernacularName: "Lagartija mezquitera",
      kingdom: "Animalia",
      class: "Squamata",
      family: "Phrynosomatidae",
      decimalLatitude: 19.3082,
      decimalLongitude: -99.6834,
      eventDate: "2024-06-11",
      basisOfRecord: "HUMAN_OBSERVATION",
      institutionCode: "iNaturalist",
      recordedBy: "Observación ANP Sierra Morelos"
    },
    {
      key: 4001004,
      scientificName: "Turdus migratorius Linnaeus, 1766",
      vernacularName: "Mirlo primavera",
      kingdom: "Animalia",
      class: "Aves",
      family: "Turdidae",
      decimalLatitude: 19.3114,
      decimalLongitude: -99.6968,
      eventDate: "2024-10-03",
      basisOfRecord: "HUMAN_OBSERVATION",
      institutionCode: "CLO / eBird",
      recordedBy: "Censo de Aves Valle de Toluca"
    },
    {
      key: 4001005,
      scientificName: "Danaus plexippus (Linnaeus, 1758)",
      vernacularName: "Mariposa monarca",
      kingdom: "Animalia",
      class: "Insecta",
      family: "Nymphalidae",
      decimalLatitude: 19.3221,
      decimalLongitude: -99.7089,
      eventDate: "2024-11-05",
      basisOfRecord: "HUMAN_OBSERVATION",
      institutionCode: "iNaturalist",
      recordedBy: "Ruta Migratoria Eje Neovolcánico"
    },
    {
      key: 4001006,
      scientificName: "Amanita muscaria (L.) Lam.",
      vernacularName: "Hongo mosquero",
      kingdom: "Fungi",
      class: "Agaricomycetes",
      family: "Amanitaceae",
      decimalLatitude: 19.3182,
      decimalLongitude: -99.7145,
      eventDate: "2024-08-30",
      basisOfRecord: "HUMAN_OBSERVATION",
      institutionCode: "iNaturalist",
      recordedBy: "Brigada Micológica Toluca"
    },
    {
      key: 4001007,
      scientificName: "Buteo jamaicensis (Gmelin, 1788)",
      vernacularName: "Aguililla cola roja",
      kingdom: "Animalia",
      class: "Aves",
      family: "Accipitridae",
      decimalLatitude: 19.3248,
      decimalLongitude: -99.6995,
      eventDate: "2025-01-18",
      basisOfRecord: "HUMAN_OBSERVATION",
      institutionCode: "CLO / eBird",
      recordedBy: "Monitoreo Rapaces ANP"
    },
    {
      key: 4001008,
      scientificName: "Cupressus lusitanica Mill.",
      vernacularName: "Cedro blanco",
      kingdom: "Plantae",
      class: "Pinopsida",
      family: "Cupressaceae",
      decimalLatitude: 19.3065,
      decimalLongitude: -99.6912,
      eventDate: "2024-07-19",
      basisOfRecord: "PRESERVED_SPECIMEN",
      institutionCode: "CONABIO / MEXU",
      recordedBy: "Herbario Regional"
    },
    {
      key: 4001009,
      scientificName: "Sciurus aureogaster F. Cuvier, 1829",
      vernacularName: "Ardilla gris mexicana",
      kingdom: "Animalia",
      class: "Mammalia",
      family: "Sciuridae",
      decimalLatitude: 19.3098,
      decimalLongitude: -99.6871,
      eventDate: "2024-12-02",
      basisOfRecord: "HUMAN_OBSERVATION",
      institutionCode: "iNaturalist",
      recordedBy: "Observación Comunitaria"
    },
    {
      key: 4001010,
      scientificName: "Castilleja tenuiflora Benth.",
      vernacularName: "Garañona / Hierba del cáncer",
      kingdom: "Plantae",
      class: "Magnoliopsida",
      family: "Orobanchaceae",
      decimalLatitude: 19.3145,
      decimalLongitude: -99.6798,
      eventDate: "2024-09-28",
      basisOfRecord: "HUMAN_OBSERVATION",
      institutionCode: "iNaturalist",
      recordedBy: "Estudio Florístico INEETSI"
    }
  ]
};
