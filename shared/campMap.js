export const OFFICIAL_SPACE_PIXELS = {
  Comedoria: { x: 82, y: 334 },
  Quintal: { x: 94, y: 363 },
  'Tenda Casa': { x: 315, y: 424 },
  'Tenda Café': { x: 177, y: 381 },
  'Tenda Agrofloresta': { x: 438, y: 157 },
  Cozinha: { x: 77, y: 316 },
};

export const KNOWN_SPACE_COORDS = {
  Quintal: {
    lat: -23.08287177,
    lng: -45.82375384,
    source: 'user-provided precise map point',
  },
  Comedoria: {
    lat: -23.0827669,
    lng: -45.8235207,
    source: 'user-provided precise map point',
  },
  'Tenda Café': {
    lat: -23.08293006,
    lng: -45.82346247,
    source: 'user-provided precise map point',
  },
  'Tenda Casa': {
    lat: -23.0831535,
    lng: -45.8229833,
    source: 'user-provided precise map point',
  },
  'Tenda Agrofloresta': {
    lat: -23.0823008,
    lng: -45.8219385,
    source: 'user-provided precise map point',
  },
};

export const MAP_INFO_POINTS = [
  { id: 'tendaQuintal', lat: -23.08287177, lng: -45.82375384 },
  { id: 'banheiros', lat: -23.08276345, lng: -45.82375833 },
  { id: 'tendaCafe', lat: -23.08293006, lng: -45.82346247 },
  { id: 'tendaCasa', lat: -23.0831535, lng: -45.8229833 },
  { id: 'tendaAgrofloresta', lat: -23.0823008, lng: -45.8219385 },
  { id: 'areaRestrita', lat: -23.0826935, lng: -45.8229397 },
  { id: 'comedoria', lat: -23.0827669, lng: -45.8235207 },
  { id: 'areaCamping', lat: -23.0821574, lng: -45.8224248 },
];

/* GENERATED:START */
const GENERATED_MAP_ASSETS = {
  calibration: 'qgis-tps-epsg3857',
  imageUrl: '/camp-mapa-georef.png',
  rasterUrl: '/camp-mapa-georef.tif',
  pointsUrl: '/camp-mapa-georef.points',
  imageWidth: 1423,
  imageHeight: 1176,
  bounds: {
    north: -23.081494,
    south: -23.0839984,
    west: -45.82441,
    east: -45.8213796,
  },
  tileUrlTemplate: '/tiles/{z}/{x}/{y}.png',
  tileMinZoom: 18,
  tileMaxZoom: 22,
  controlPoints:
  [
    {
      "id": "gcp-1",
      "mapX": -45.823801515506496,
      "mapY": -23.08293204467936,
      "sourceX": 96.66946087293962,
      "sourceY": -381.4505008459717,
      "enabled": true,
      "deltaX": 0,
      "deltaY": -2.67164e-12,
      "residual": 2.67164e-12
    },
    {
      "id": "gcp-2",
      "mapX": -45.82310812098133,
      "mapY": -23.083264982142992,
      "sourceX": 277.16165238558375,
      "sourceY": -301.31196781435773,
      "enabled": true,
      "deltaX": -1.1369e-13,
      "deltaY": 3.24007e-12,
      "residual": 3.24207e-12
    },
    {
      "id": "gcp-3",
      "mapX": -45.82291628905846,
      "mapY": -23.0826874325691,
      "sourceX": 186.19358786321112,
      "sourceY": -245.72037282846333,
      "enabled": true,
      "deltaX": -2.842e-14,
      "deltaY": -2.55795e-12,
      "residual": 2.55811e-12
    },
    {
      "id": "gcp-4",
      "mapX": -45.822187493795866,
      "mapY": -23.08118479129695,
      "sourceX": 43.243772185196974,
      "sourceY": -19.02218028858229,
      "enabled": true,
      "deltaX": -1.87583e-12,
      "deltaY": 5.76961e-12,
      "residual": 6.06689e-12
    },
    {
      "id": "gcp-5",
      "mapX": -45.82114455366598,
      "mapY": -23.081470236562573,
      "sourceX": 298.0987466010505,
      "sourceY": -9.63658632992479,
      "enabled": true,
      "deltaX": -1.1369e-13,
      "deltaY": 1.3145e-12,
      "residual": 1.31941e-12
    },
    {
      "id": "gcp-6",
      "mapX": -45.82386761106894,
      "mapY": -23.08316842556866,
      "sourceX": 132.83538024998626,
      "sourceY": -437.7681707193095,
      "enabled": true,
      "deltaX": -8.527e-14,
      "deltaY": 0,
      "residual": 8.527e-14
    }
  ],
};
/* GENERATED:END */

function imagePointToLatLngInternal(x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const lng = GENERATED_MAP_ASSETS.bounds.west + ((x / GENERATED_MAP_ASSETS.imageWidth) * (GENERATED_MAP_ASSETS.bounds.east - GENERATED_MAP_ASSETS.bounds.west));
  const lat = GENERATED_MAP_ASSETS.bounds.north - ((y / GENERATED_MAP_ASSETS.imageHeight) * (GENERATED_MAP_ASSETS.bounds.north - GENERATED_MAP_ASSETS.bounds.south));
  return { lat, lng };
}

export function imagePointToLatLng(x, y) {
  return imagePointToLatLngInternal(x, y);
}

export function latLngToImagePoint(lat, lng) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const x = ((lng - GENERATED_MAP_ASSETS.bounds.west) / (GENERATED_MAP_ASSETS.bounds.east - GENERATED_MAP_ASSETS.bounds.west)) * GENERATED_MAP_ASSETS.imageWidth;
  const y = ((GENERATED_MAP_ASSETS.bounds.north - lat) / (GENERATED_MAP_ASSETS.bounds.north - GENERATED_MAP_ASSETS.bounds.south)) * GENERATED_MAP_ASSETS.imageHeight;
  return { x, y };
}

export const OFFICIAL_SPACE_GEO = Object.fromEntries(
  Object.entries(OFFICIAL_SPACE_PIXELS).map(([name, point]) => {
    const known = KNOWN_SPACE_COORDS[name];
    return [
      name,
      {
        ...point,
        ...(known || imagePointToLatLngInternal(point.x, point.y)),
      },
    ];
  })
);

function resolveCenter() {
  if (OFFICIAL_SPACE_GEO.Quintal) return OFFICIAL_SPACE_GEO.Quintal;
  return {
    lat: (GENERATED_MAP_ASSETS.bounds.north + GENERATED_MAP_ASSETS.bounds.south) / 2,
    lng: (GENERATED_MAP_ASSETS.bounds.west + GENERATED_MAP_ASSETS.bounds.east) / 2,
  };
}

export function resolveSpaceLatLng(content) {
  if (!content || typeof content !== 'object') return null;
  if (Number.isFinite(content.lat) && Number.isFinite(content.lng)) {
    return { lat: content.lat, lng: content.lng };
  }
  if (typeof content.name === 'string' && OFFICIAL_SPACE_GEO[content.name]) {
    const point = OFFICIAL_SPACE_GEO[content.name];
    return { lat: point.lat, lng: point.lng };
  }
  if (Number.isFinite(content.x) && Number.isFinite(content.y)) {
    return imagePointToLatLngInternal(content.x, content.y);
  }
  return null;
}

export const CAMP_MAP_CONFIG = {
  version: 3,
  calibration: GENERATED_MAP_ASSETS.calibration,
  imageUrl: GENERATED_MAP_ASSETS.imageUrl,
  rasterUrl: GENERATED_MAP_ASSETS.rasterUrl,
  pointsUrl: GENERATED_MAP_ASSETS.pointsUrl,
  imageWidth: GENERATED_MAP_ASSETS.imageWidth,
  imageHeight: GENERATED_MAP_ASSETS.imageHeight,
  bounds: [
    [GENERATED_MAP_ASSETS.bounds.south, GENERATED_MAP_ASSETS.bounds.west],
    [GENERATED_MAP_ASSETS.bounds.north, GENERATED_MAP_ASSETS.bounds.east],
  ],
  tileUrlTemplate: GENERATED_MAP_ASSETS.tileUrlTemplate,
  tileMinZoom: GENERATED_MAP_ASSETS.tileMinZoom,
  tileMaxZoom: GENERATED_MAP_ASSETS.tileMaxZoom,
  center: resolveCenter(),
  minZoom: GENERATED_MAP_ASSETS.tileMinZoom ?? 16,
  maxZoom: GENERATED_MAP_ASSETS.tileMaxZoom ?? 22,
  defaultZoom: GENERATED_MAP_ASSETS.tileMinZoom != null && GENERATED_MAP_ASSETS.tileMaxZoom != null
    ? Math.max(GENERATED_MAP_ASSETS.tileMinZoom, Math.min(20, GENERATED_MAP_ASSETS.tileMaxZoom - 2))
    : 18,
  worldZoom: GENERATED_MAP_ASSETS.tileMinZoom != null && GENERATED_MAP_ASSETS.tileMaxZoom != null
    ? Math.max(GENERATED_MAP_ASSETS.tileMinZoom, Math.min(20, GENERATED_MAP_ASSETS.tileMaxZoom - 1))
    : 18,
  officialSpaces: OFFICIAL_SPACE_GEO,
  controlPoints: GENERATED_MAP_ASSETS.controlPoints,
};

export const CAMP_TILE_CONFIG = GENERATED_MAP_ASSETS.tileUrlTemplate
  ? {
      urlTemplate: GENERATED_MAP_ASSETS.tileUrlTemplate,
      minNativeZoom: GENERATED_MAP_ASSETS.tileMinZoom,
      maxNativeZoom: GENERATED_MAP_ASSETS.tileMaxZoom,
      minZoom: GENERATED_MAP_ASSETS.tileMinZoom,
      maxZoom: GENERATED_MAP_ASSETS.tileMaxZoom,
      attribution: 'QGIS export',
    }
  : null;

export function getOfficialSpaceGeo(name) {
  return OFFICIAL_SPACE_GEO[name] || null;
}
