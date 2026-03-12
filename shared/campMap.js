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

function determinant3(matrix) {
  return (
    (matrix[0][0] * ((matrix[1][1] * matrix[2][2]) - (matrix[1][2] * matrix[2][1])))
    - (matrix[0][1] * ((matrix[1][0] * matrix[2][2]) - (matrix[1][2] * matrix[2][0])))
    + (matrix[0][2] * ((matrix[1][0] * matrix[2][1]) - (matrix[1][1] * matrix[2][0])))
  );
}

function solve3x3(matrix, values) {
  const denominator = determinant3(matrix);
  if (Math.abs(denominator) < 1e-12) return null;

  return [0, 1, 2].map((column) => {
    const replaced = matrix.map((row, rowIndex) => row.map((cell, cellIndex) => (
      cellIndex === column ? values[rowIndex] : cell
    )));
    return determinant3(replaced) / denominator;
  });
}

function buildAffineCalibration(anchors) {
  if (!Array.isArray(anchors) || anchors.length < 3) return null;

  let sumX = 0;
  let sumY = 0;
  let sumXX = 0;
  let sumYY = 0;
  let sumXY = 0;
  let sumLat = 0;
  let sumLng = 0;
  let sumXLat = 0;
  let sumYLat = 0;
  let sumXLng = 0;
  let sumYLng = 0;

  for (const anchor of anchors) {
    sumX += anchor.x;
    sumY += anchor.y;
    sumXX += anchor.x * anchor.x;
    sumYY += anchor.y * anchor.y;
    sumXY += anchor.x * anchor.y;
    sumLat += anchor.lat;
    sumLng += anchor.lng;
    sumXLat += anchor.x * anchor.lat;
    sumYLat += anchor.y * anchor.lat;
    sumXLng += anchor.x * anchor.lng;
    sumYLng += anchor.y * anchor.lng;
  }

  const normalMatrix = [
    [sumXX, sumXY, sumX],
    [sumXY, sumYY, sumY],
    [sumX, sumY, anchors.length],
  ];
  const latTerms = solve3x3(normalMatrix, [sumXLat, sumYLat, sumLat]);
  const lngTerms = solve3x3(normalMatrix, [sumXLng, sumYLng, sumLng]);
  if (!latTerms || !lngTerms) return null;

  const transformMatrix = [
    [lngTerms[0], lngTerms[1]],
    [latTerms[0], latTerms[1]],
  ];
  const determinant = (transformMatrix[0][0] * transformMatrix[1][1]) - (transformMatrix[0][1] * transformMatrix[1][0]);
  if (Math.abs(determinant) < 1e-16) return null;

  const inverseMatrix = [
    [transformMatrix[1][1] / determinant, -transformMatrix[0][1] / determinant],
    [-transformMatrix[1][0] / determinant, transformMatrix[0][0] / determinant],
  ];

  return {
    pixelToGeo(x, y) {
      return {
        lat: (latTerms[0] * x) + (latTerms[1] * y) + latTerms[2],
        lng: (lngTerms[0] * x) + (lngTerms[1] * y) + lngTerms[2],
      };
    },
    geoToPixel(lat, lng) {
      const lngOffset = lng - lngTerms[2];
      const latOffset = lat - latTerms[2];
      return {
        x: (inverseMatrix[0][0] * lngOffset) + (inverseMatrix[0][1] * latOffset),
        y: (inverseMatrix[1][0] * lngOffset) + (inverseMatrix[1][1] * latOffset),
      };
    },
  };
}

const OFFICIAL_GEO_ANCHORS = Object.entries(KNOWN_SPACE_COORDS)
  .map(([name, geo]) => {
    const pixel = OFFICIAL_SPACE_PIXELS[name];
    if (!pixel) return null;
    return {
      name,
      x: pixel.x,
      y: pixel.y,
      lat: geo.lat,
      lng: geo.lng,
    };
  })
  .filter(Boolean);

const AFFINE_CALIBRATION = buildAffineCalibration(OFFICIAL_GEO_ANCHORS);

function fallbackImagePointToLatLng(x, y) {
  const lng = GENERATED_MAP_ASSETS.bounds.west + ((x / GENERATED_MAP_ASSETS.imageWidth) * (GENERATED_MAP_ASSETS.bounds.east - GENERATED_MAP_ASSETS.bounds.west));
  const lat = GENERATED_MAP_ASSETS.bounds.north - ((y / GENERATED_MAP_ASSETS.imageHeight) * (GENERATED_MAP_ASSETS.bounds.north - GENERATED_MAP_ASSETS.bounds.south));
  return { lat, lng };
}

function officialGeoFromPixel(x, y) {
  return OFFICIAL_GEO_ANCHORS.find((anchor) => anchor.x === x && anchor.y === y) || null;
}

function officialPixelFromGeo(lat, lng) {
  return OFFICIAL_GEO_ANCHORS.find((anchor) => anchor.lat === lat && anchor.lng === lng) || null;
}

function imagePointToLatLngInternal(x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const official = officialGeoFromPixel(x, y);
  if (official) return { lat: official.lat, lng: official.lng };
  if (AFFINE_CALIBRATION) return AFFINE_CALIBRATION.pixelToGeo(x, y);
  return fallbackImagePointToLatLng(x, y);
}

export function imagePointToLatLng(x, y) {
  return imagePointToLatLngInternal(x, y);
}

export function latLngToImagePoint(lat, lng) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const official = officialPixelFromGeo(lat, lng);
  if (official) return { x: official.x, y: official.y };
  if (AFFINE_CALIBRATION) return AFFINE_CALIBRATION.geoToPixel(lat, lng);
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
  calibration: AFFINE_CALIBRATION
    ? `${GENERATED_MAP_ASSETS.calibration}+official-anchor-affine`
    : GENERATED_MAP_ASSETS.calibration,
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
