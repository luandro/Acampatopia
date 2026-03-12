import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import TopBar from '../components/layout/TopBar.jsx';
import Icon from '../components/ui/Icon.jsx';
import { queryAll } from '../db/helpers.js';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { CAMP_MAP_CONFIG, CAMP_TILE_CONFIG, MAP_INFO_POINTS, resolveSpaceLatLng } from '../config/campMap.js';
import s from './Mapa.module.css';

function parseJson(raw) {
  if (!raw) return null;
  try {
    return typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return null;
  }
}

function createSpaceIcon() {
  return createInfoPointIcon();
}

function createInfoPointIcon() {
  return L.divIcon({
    className: '',
    iconSize: [10, 10],
    iconAnchor: [5, 5],
    html: '<span class="map-info-point-dot"></span>',
  });
}

function normalizeRingLatLngs(latLngs) {
  let ring = latLngs;
  while (Array.isArray(ring?.[0]) && !('lat' in ring[0])) {
    ring = ring[0];
  }
  return Array.isArray(ring) ? ring : [];
}

function averageLatLng(latLngs) {
  if (!latLngs.length) return null;
  const totals = latLngs.reduce((acc, point) => ({
    lat: acc.lat + point.lat,
    lng: acc.lng + point.lng,
  }), { lat: 0, lng: 0 });
  return L.latLng(totals.lat / latLngs.length, totals.lng / latLngs.length);
}

function scalePoint(point, center, amount) {
  return L.latLng(
    center.lat + ((point.lat - center.lat) * amount),
    center.lng + ((point.lng - center.lng) * amount)
  );
}

function pointsOverlap(a, b, tolerance = 0.00003) {
  if (!a || !b) return false;
  return Math.abs(a.lat - b.lat) <= tolerance && Math.abs(a.lng - b.lng) <= tolerance;
}

function openSpaceFromMap(navigate, searchParams, spaceId) {
  const next = new URLSearchParams(searchParams);
  next.set('spaceId', spaceId);
  navigate(`/espaco/${spaceId}`, {
    state: {
      backTo: `/mapa?${next.toString()}`,
      from: 'mapa',
    },
  });
}

function buildTentRoofLines(layer) {
  const ring = normalizeRingLatLngs(layer.getLatLngs());
  if (ring.length < 4) return [];
  const corners = ring.slice(0, 4);
  const center = averageLatLng(corners);
  if (!center) return [];

  const frontLeft = corners[0];
  const frontRight = corners[1];
  const backRight = corners[2];
  const backLeft = corners[3];
  const ridgeStart = scalePoint(L.latLng(
    (frontLeft.lat + backLeft.lat) / 2,
    (frontLeft.lng + backLeft.lng) / 2
  ), center, 0.9);
  const ridgeEnd = scalePoint(L.latLng(
    (frontRight.lat + backRight.lat) / 2,
    (frontRight.lng + backRight.lng) / 2
  ), center, 0.9);

  return [
    L.polyline([frontLeft, ridgeStart, frontRight], {
      pane: 'campStructuresPane',
      color: '#FFFFFF',
      weight: 1.6,
      opacity: 0.96,
      interactive: false,
      lineCap: 'round',
      lineJoin: 'round',
    }),
    L.polyline([backLeft, ridgeEnd, backRight], {
      pane: 'campStructuresPane',
      color: 'rgba(255,255,255,0.92)',
      weight: 1.4,
      opacity: 0.92,
      interactive: false,
      lineCap: 'round',
      lineJoin: 'round',
    }),
    L.polyline([ridgeStart, ridgeEnd], {
      pane: 'campStructuresPane',
      color: '#D8D6D0',
      weight: 1.2,
      opacity: 0.95,
      interactive: false,
      dashArray: '2 3',
      lineCap: 'round',
      lineJoin: 'round',
    }),
  ];
}

function createCampingLayer(geojson) {
  const group = L.layerGroup();
  L.geoJSON(geojson, {
    pane: 'campShapesPane',
    interactive: false,
    style: {
      className: 'campingAreaFill',
    },
  }).addTo(group);
  L.geoJSON(geojson, {
    pane: 'campShapesPane',
    interactive: false,
    style: {
      className: 'campingAreaOutline',
    },
  }).addTo(group);
  return group;
}

function createInfraLayer(geojson) {
  const group = L.layerGroup();
  const shadowLayer = L.geoJSON(geojson, {
    pane: 'campStructuresPane',
    interactive: false,
    style: {
      className: 'infraTentShadow',
    },
    coordsToLatLngs(coords, depth, coordsToLatLng) {
      const latLngs = L.GeoJSON.coordsToLatLngs(coords, depth, coordsToLatLng);
      if (depth !== 1) return latLngs;
      return latLngs.map((ring) => ring.map((point) => L.latLng(point.lat - 0.000018, point.lng + 0.00002)));
    },
  });
  const polygonLayer = L.geoJSON(geojson, {
    pane: 'campStructuresPane',
    interactive: false,
    style: {
      className: 'infraTentBase',
    },
  });
  const roofLayer = L.geoJSON(geojson, {
    pane: 'campStructuresPane',
    interactive: false,
    style: {
      className: 'infraTentRoof',
    },
    coordsToLatLngs(coords, depth, coordsToLatLng) {
      const latLngs = L.GeoJSON.coordsToLatLngs(coords, depth, coordsToLatLng);
      if (depth !== 1) return latLngs;
      return latLngs.map((ring) => {
        const corners = normalizeRingLatLngs(ring);
        if (corners.length < 4) return ring;
        const center = averageLatLng(corners.slice(0, 4));
        return ring.map((point) => scalePoint(point, center, 0.68));
      });
    },
    onEachFeature(_feature, layer) {
      buildTentRoofLines(layer).forEach((roofLine) => roofLine.addTo(group));
    },
  });
  shadowLayer.addTo(group);
  polygonLayer.addTo(group);
  roofLayer.addTo(group);
  return group;
}

function createBanheirosLayer(geojson) {
  const group = L.layerGroup();
  const shadowLayer = L.geoJSON(geojson, {
    pane: 'campStructuresPane',
    interactive: false,
    style: {
      className: 'bathroomContainerShadow',
    },
    coordsToLatLngs(coords, depth, coordsToLatLng) {
      const latLngs = L.GeoJSON.coordsToLatLngs(coords, depth, coordsToLatLng);
      if (depth !== 1) return latLngs;
      return latLngs.map((ring) => ring.map((point) => L.latLng(point.lat - 0.000012, point.lng + 0.000014)));
    },
  });
  const baseLayer = L.geoJSON(geojson, {
    pane: 'campStructuresPane',
    interactive: false,
    style: {
      className: 'bathroomContainerBase',
    },
  });
  const roofLayer = L.geoJSON(geojson, {
    pane: 'campStructuresPane',
    interactive: false,
    style: {
      className: 'bathroomContainerRoof',
    },
    coordsToLatLngs(coords, depth, coordsToLatLng) {
      const latLngs = L.GeoJSON.coordsToLatLngs(coords, depth, coordsToLatLng);
      if (depth !== 1) return latLngs;
      return latLngs.map((ring) => {
        const corners = normalizeRingLatLngs(ring);
        if (corners.length < 4) return ring;
        const center = averageLatLng(corners.slice(0, 4));
        return ring.map((point) => scalePoint(point, center, 0.78));
      });
    },
  });

  baseLayer.eachLayer((layer) => {
    const ring = normalizeRingLatLngs(layer.getLatLngs());
    if (ring.length < 4) return;
    const midA = L.latLng((ring[0].lat + ring[3].lat) / 2, (ring[0].lng + ring[3].lng) / 2);
    const midB = L.latLng((ring[1].lat + ring[2].lat) / 2, (ring[1].lng + ring[2].lng) / 2);
    const midC = L.latLng((ring[0].lat + ring[1].lat) / 2, (ring[0].lng + ring[1].lng) / 2);
    const midD = L.latLng((ring[2].lat + ring[3].lat) / 2, (ring[2].lng + ring[3].lng) / 2);
    L.polyline([midA, midB], {
      pane: 'campStructuresPane',
      className: 'bathroomContainerSeam',
      interactive: false,
    }).addTo(group);
    L.polyline([midC, midD], {
      pane: 'campStructuresPane',
      className: 'bathroomContainerSeam',
      interactive: false,
    }).addTo(group);
  });

  shadowLayer.addTo(group);
  baseLayer.addTo(group);
  roofLayer.addTo(group);
  return group;
}

function stripOverlayLabels(geojson) {
  if (!geojson || geojson.type !== 'FeatureCollection' || !Array.isArray(geojson.features)) {
    return geojson;
  }
  return {
    type: 'FeatureCollection',
    features: geojson.features
      .filter((feature) => feature?.geometry)
      .map((feature) => ({
        type: 'Feature',
        geometry: feature.geometry,
      })),
  };
}

async function loadCampShapes() {
  const [campingResponse, infraResponse, banheirosResponse] = await Promise.all([
    fetch('/area_camping.geojson'),
    fetch('/infra_camping.geojson'),
    fetch('/banheiros.geojson'),
  ]);
  if (!campingResponse.ok || !infraResponse.ok || !banheirosResponse.ok) {
    throw new Error('Failed to load camping GeoJSON overlays');
  }
  const [campingGeojson, infraGeojson, banheirosGeojson] = await Promise.all([
    campingResponse.json(),
    infraResponse.json(),
    banheirosResponse.json(),
  ]);
  return {
    campingLayer: createCampingLayer(stripOverlayLabels(campingGeojson)),
    infraLayer: createInfraLayer(stripOverlayLabels(infraGeojson)),
    banheirosLayer: createBanheirosLayer(stripOverlayLabels(banheirosGeojson)),
  };
}

export default function Mapa() {
  const { t } = useTranslation('mapa');
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedSpaceId = searchParams.get('spaceId');
  const { syncVersion } = useSyncContext();
  const [tab, setTab] = useState('camp');
  const [tabWobbleKey, setTabWobbleKey] = useState(0);
  const [tabSlider, setTabSlider] = useState({ left: 0, width: 0, ready: false });
  const [selectedSpaceId, setSelectedSpaceId] = useState(requestedSpaceId || null);
  const [geoState, setGeoState] = useState(() => (
    typeof navigator === 'undefined' || !navigator.geolocation ? 'unsupported' : 'locating'
  ));
  const [geoPosition, setGeoPosition] = useState(null);
  const [tilesFailed, setTilesFailed] = useState(false);
  const tabsRef = useRef(null);
  const wobbleTimerRef = useRef(null);
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const imageLayerRef = useRef(null);
  const campingLayerRef = useRef(null);
  const infraLayerRef = useRef(null);
  const banheirosLayerRef = useRef(null);
  const markersLayerRef = useRef(null);
  const infoPointsLayerRef = useRef(null);
  const gpsMarkerRef = useRef(null);
  const gpsAccuracyRef = useRef(null);
  const selectedMarkerRef = useRef(null);
  const tileErrorsRef = useRef(0);
  const tabRef = useRef(tab);
  const mapBounds = useMemo(() => L.latLngBounds(CAMP_MAP_CONFIG.bounds), []);
  const tileConfig = CAMP_TILE_CONFIG;

  const syncViewportBounds = useMemo(() => {
    return (map) => {
      if (!map) return;
      const minZoom = map.getBoundsZoom(mapBounds, true, L.point(12, 12));
      map.setMinZoom(minZoom);
      map.setMaxBounds(mapBounds);
      if (map.getZoom() < minZoom) map.setZoom(minZoom);
      map.panInsideBounds(mapBounds, { animate: false });
    };
  }, [mapBounds]);

  useEffect(() => {
    tabRef.current = tab;
  }, [tab]);

  const spaces = useMemo(() => {
    const activityCounts = new Map();
    const activityRows = queryAll(`SELECT content FROM items WHERE type = 'activity' AND deleted_at IS NULL`);
    for (const row of activityRows) {
      const content = parseJson(row.content);
      if (!content?.space_id) continue;
      activityCounts.set(content.space_id, (activityCounts.get(content.space_id) || 0) + 1);
    }

    const rows = queryAll(`SELECT id, content FROM items WHERE type = 'space' AND deleted_at IS NULL`);
    return rows
      .map((row) => {
        const content = parseJson(row.content);
        if (!content) return null;
        const point = resolveSpaceLatLng(content);
        if (!point) return null;
        return {
          id: row.id,
          name: content.name || t('fallback.unnamed'),
          description: content.description || '',
          lat: point.lat,
          lng: point.lng,
          activityCount: activityCounts.get(row.id) || 0,
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [syncVersion, t]);

  const selectedSpace = useMemo(
    () => spaces.find((space) => space.id === selectedSpaceId) || null,
    [spaces, selectedSpaceId]
  );

  useEffect(() => {
    setSelectedSpaceId(requestedSpaceId || null);
    if (requestedSpaceId) setTab('camp');
  }, [requestedSpaceId]);

  useEffect(() => {
    const rail = tabsRef.current;
    if (!rail) return;
    const active = rail.querySelector(`[data-maptab="${tab}"]`);
    if (!active) return;
    setTabSlider({ left: active.offsetLeft, width: active.offsetWidth, ready: true });
  }, [tab]);

  useEffect(() => {
    const handleResize = () => {
      const rail = tabsRef.current;
      if (!rail) return;
      const active = rail.querySelector(`[data-maptab="${tabRef.current}"]`);
      if (!active) return;
      setTabSlider({ left: active.offsetLeft, width: active.offsetWidth, ready: true });
      mapRef.current?.invalidateSize();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => () => {
    if (wobbleTimerRef.current) window.clearTimeout(wobbleTimerRef.current);
  }, []);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return undefined;

    const map = L.map(mapContainerRef.current, {
      zoomControl: false,
      preferCanvas: true,
      attributionControl: true,
      maxBounds: mapBounds,
      maxBoundsViscosity: 1,
      inertia: false,
      bounceAtZoomLimits: false,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
    });
    mapRef.current = map;
    map.createPane('campShapesPane');
    map.getPane('campShapesPane').style.zIndex = '460';
    map.createPane('campStructuresPane');
    map.getPane('campStructuresPane').style.zIndex = '470';
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    map.attributionControl.setPrefix(false);
    map.on('resize zoomend moveend', () => syncViewportBounds(map));

    if (tileConfig) {
      tileLayerRef.current = L.tileLayer(tileConfig.urlTemplate, {
        attribution: tileConfig.attribution,
        minNativeZoom: tileConfig.minNativeZoom,
        maxNativeZoom: tileConfig.maxNativeZoom,
        minZoom: tileConfig.minZoom,
        maxZoom: tileConfig.maxZoom,
        bounds: mapBounds,
        noWrap: true,
      });
      tileLayerRef.current.on('loading', () => {
        tileErrorsRef.current = 0;
        setTilesFailed(false);
      });
      tileLayerRef.current.on('tileerror', () => {
        tileErrorsRef.current += 1;
        setTilesFailed(true);
      });
      tileLayerRef.current.on('load', () => {
        setTilesFailed(tileErrorsRef.current > 0);
      });
    }
    imageLayerRef.current = L.imageOverlay(CAMP_MAP_CONFIG.imageUrl, mapBounds, {
      interactive: false,
      opacity: 1,
    });
    markersLayerRef.current = L.layerGroup().addTo(map);
    infoPointsLayerRef.current = L.layerGroup().addTo(map);

    tileLayerRef.current?.addTo(map);
    imageLayerRef.current.addTo(map);
    loadCampShapes()
      .then(({ campingLayer, infraLayer, banheirosLayer }) => {
        if (mapRef.current !== map) return;
        campingLayerRef.current = campingLayer;
        infraLayerRef.current = infraLayer;
        banheirosLayerRef.current = banheirosLayer;
        campingLayer.addTo(map);
        infraLayer.addTo(map);
        banheirosLayer.addTo(map);
      })
      .catch((error) => {
        console.error('Could not load camp GeoJSON overlays', error);
      });
    map.fitBounds(mapBounds, { padding: [18, 18] });
    syncViewportBounds(map);

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      imageLayerRef.current = null;
      campingLayerRef.current = null;
      infraLayerRef.current = null;
      banheirosLayerRef.current = null;
      markersLayerRef.current = null;
      infoPointsLayerRef.current = null;
      gpsMarkerRef.current = null;
      gpsAccuracyRef.current = null;
      selectedMarkerRef.current = null;
    };
  }, [mapBounds, syncViewportBounds, tileConfig]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const tileLayer = tileLayerRef.current;
    const imageLayer = imageLayerRef.current;
    const campingLayer = campingLayerRef.current;
    const infraLayer = infraLayerRef.current;
    const banheirosLayer = banheirosLayerRef.current;

    if (tileLayer && !map.hasLayer(tileLayer)) tileLayer.addTo(map);
    if (campingLayer && !map.hasLayer(campingLayer)) campingLayer.addTo(map);
    if (infraLayer && !map.hasLayer(infraLayer)) infraLayer.addTo(map);
    if (banheirosLayer && !map.hasLayer(banheirosLayer)) banheirosLayer.addTo(map);

    if (tab === 'camp') {
      if (imageLayer && !map.hasLayer(imageLayer)) imageLayer.addTo(map);
      if (!selectedSpace) map.fitBounds(mapBounds, { padding: [18, 18] });
    } else {
      if (imageLayer && map.hasLayer(imageLayer)) map.removeLayer(imageLayer);
      if (!selectedSpace) map.fitBounds(mapBounds, { padding: [18, 18] });
    }

    window.requestAnimationFrame(() => {
      map.invalidateSize();
      syncViewportBounds(map);
    });
  }, [mapBounds, selectedSpace, syncViewportBounds, tab, tileLayerRef, imageLayerRef]);

  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    selectedMarkerRef.current = null;

    for (const space of spaces) {
      const marker = L.marker([space.lat, space.lng], { icon: createSpaceIcon() });
      const openSpace = () => openSpaceFromMap(navigate, searchParams, space.id);
      marker.on('click', openSpace);
      const tooltip = marker.bindTooltip(space.name, {
        permanent: true,
        interactive: true,
        direction: 'top',
        offset: [0, -10],
        opacity: 0.96,
        className: 'mapInfoTooltip mapSpaceTooltip',
      });
      tooltip.on('click', openSpace);
      marker.addTo(layer);
      if (space.id === selectedSpaceId) {
        selectedMarkerRef.current = marker;
        marker.openTooltip();
      }
    }
  }, [navigate, searchParams, selectedSpaceId, spaces]);

  useEffect(() => {
    const layer = infoPointsLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    for (const point of MAP_INFO_POINTS) {
      if (spaces.some((space) => pointsOverlap(point, space))) continue;
      const marker = L.marker([point.lat, point.lng], {
        icon: createInfoPointIcon(),
        interactive: false,
        keyboard: false,
      });
      marker.bindTooltip(t(`infoPoints.${point.id}`), {
        permanent: true,
        direction: 'top',
        offset: [0, -10],
        opacity: 0.96,
        className: 'mapInfoTooltip',
      });
      marker.addTo(layer);
    }
  }, [spaces, t]);

  useEffect(() => {
    if (!selectedSpace || !mapRef.current) return;
    const zoom = tab === 'camp' ? CAMP_MAP_CONFIG.defaultZoom : CAMP_MAP_CONFIG.worldZoom;
    mapRef.current.flyTo([selectedSpace.lat, selectedSpace.lng], zoom, { duration: 0.45 });
    mapRef.current.once('moveend', () => syncViewportBounds(mapRef.current));
    selectedMarkerRef.current?.openTooltip();
  }, [selectedSpace, syncViewportBounds, tab]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return undefined;
    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        setGeoState('ready');
        setGeoPosition({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
      },
      (error) => {
        if (error.code === 1) setGeoState('denied');
        else setGeoState('error');
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 12000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!geoPosition) {
      if (gpsMarkerRef.current && map.hasLayer(gpsMarkerRef.current)) map.removeLayer(gpsMarkerRef.current);
      if (gpsAccuracyRef.current && map.hasLayer(gpsAccuracyRef.current)) map.removeLayer(gpsAccuracyRef.current);
      gpsMarkerRef.current = null;
      gpsAccuracyRef.current = null;
      return;
    }

    const latLng = [geoPosition.lat, geoPosition.lng];
    if (!gpsMarkerRef.current) {
      gpsMarkerRef.current = L.circleMarker(latLng, {
        radius: 7,
        color: '#ffffff',
        weight: 3,
        fillColor: '#4A90D9',
        fillOpacity: 1,
      }).addTo(map);
    } else {
      gpsMarkerRef.current.setLatLng(latLng);
    }

    if (!gpsAccuracyRef.current) {
      gpsAccuracyRef.current = L.circle(latLng, {
        radius: Math.min(Math.max(geoPosition.accuracy, 10), 60),
        color: '#4A90D9',
        weight: 1,
        fillColor: '#4A90D9',
        fillOpacity: 0.12,
      }).addTo(map);
    } else {
      gpsAccuracyRef.current.setLatLng(latLng);
      gpsAccuracyRef.current.setRadius(Math.min(Math.max(geoPosition.accuracy, 10), 60));
    }
  }, [geoPosition]);

  const triggerPostSlideWobble = () => {
    const raw = getComputedStyle(document.documentElement).getPropertyValue('--motion-duration-lens-slide').trim();
    let delayMs = 140;
    if (raw.endsWith('ms')) delayMs = Number.parseFloat(raw);
    else if (raw.endsWith('s')) delayMs = Number.parseFloat(raw) * 1000;
    if (wobbleTimerRef.current) window.clearTimeout(wobbleTimerRef.current);
    wobbleTimerRef.current = window.setTimeout(() => {
      setTabWobbleKey((key) => key + 1);
    }, Math.max(30, Number.isFinite(delayMs) ? delayMs + 12 : 152));
  };

  const handleTabChange = (nextTab) => {
    if (nextTab === tab) return;
    setTab(nextTab);
    triggerPostSlideWobble();
  };

  const handleCenterOnMe = () => {
    if (!geoPosition || !mapRef.current) return;
    setSelectedSpaceId(null);
    const next = new URLSearchParams(searchParams);
    next.delete('spaceId');
    setSearchParams(next, { replace: true });
    const zoom = tab === 'camp' ? CAMP_MAP_CONFIG.defaultZoom : CAMP_MAP_CONFIG.worldZoom;
    mapRef.current.flyTo([geoPosition.lat, geoPosition.lng], zoom, { duration: 0.45 });
    mapRef.current.once('moveend', () => syncViewportBounds(mapRef.current));
  };

  const geoMessage = useMemo(() => {
    if (geoState === 'locating') return t('status.locating');
    if (geoState === 'denied') return t('status.locationDenied');
    if (geoState === 'unsupported') return t('status.locationUnsupported');
    if (geoState === 'error') return t('status.locationError');
    if (geoState === 'ready' && geoPosition?.accuracy) {
      return t('status.locationReady', { accuracy: Math.round(geoPosition.accuracy) });
    }
    return null;
  }, [geoPosition?.accuracy, geoState, t]);

  return (
    <div className={s.page}>
      <TopBar title={t('page.title')} />

      <div className={s.tabs} ref={tabsRef}>
        {tabSlider.ready && (
          <div className={s.tabSlider} style={{ left: tabSlider.left, width: tabSlider.width }}>
            <span
              key={`mapa-tab-wobble-${tabWobbleKey}`}
              className={`${s.tabSliderPlate} ${tabWobbleKey > 0 ? s.tabSliderWobble : ''}`}
            />
          </div>
        )}
        <button
          data-maptab="camp"
          className={`${s.tab} ${tab === 'camp' ? s.tabActive : ''}`}
          onClick={() => handleTabChange('camp')}
        >
          {t('tabs.camp')}
        </button>
        <button
          data-maptab="world"
          className={`${s.tab} ${tab === 'world' ? s.tabActive : ''}`}
          onClick={() => handleTabChange('world')}
        >
          {t('tabs.world')}
        </button>
      </div>

      <div className={s.mapArea}>
        <div ref={mapContainerRef} className={s.mapCanvas} />

        <div className={s.bannerStack}>
          {geoMessage && (
            <div className={`${s.banner} ${s.bannerInfo}`}>
              <span className={s.bannerIcon}>📍</span>
              <span className={s.bannerText}>{geoMessage}</span>
            </div>
          )}
          {CAMP_MAP_CONFIG.calibration.startsWith('provisional') && tab === 'camp' && (
            <div className={`${s.banner} ${s.bannerWarn}`}>
              <span className={s.bannerIcon}>⚠️</span>
              <span className={s.bannerText}>{t('status.provisional')}</span>
            </div>
          )}
          {tilesFailed && (
            <div className={`${s.banner} ${s.bannerWarn}`}>
              <span className={s.bannerIcon}>📡</span>
              <span className={s.bannerText}>{t('status.worldOffline')}</span>
            </div>
          )}
        </div>

        <button
          type="button"
          className={s.locateButton}
          onClick={handleCenterOnMe}
          disabled={!geoPosition}
          aria-label={t('actions.locateMe')}
        >
          <Icon name="pin" size={18} color={geoPosition ? 'var(--leaf)' : 'var(--ink-light)'} />
        </button>

        {selectedSpace ? (
          <div className={s.spaceDetail}>
            <div className={s.spaceDetailInner}>
              <div className={s.spaceIconBox}>
                <Icon name="pin" size={22} color="var(--soil)" />
              </div>
              <div className={s.spaceBody}>
                <div className={s.spaceHeader}>
                  <span className={s.spaceTitle}>{selectedSpace.name}</span>
                  <span className={s.spaceBadge}>{t('sheet.spaceBadge')}</span>
                </div>
                <p className={s.spaceDescription}>
                  {selectedSpace.description || t('sheet.noDescription')}
                </p>
                <div className={s.spaceMeta}>
                  <span>{t('sheet.activities', { count: selectedSpace.activityCount })}</span>
                  {requestedSpaceId === selectedSpace.id && (
                    <span>{t('sheet.focusedFromLink')}</span>
                  )}
                </div>
                <div className={s.spaceActions}>
                  <button className={s.spaceActionPrimary} onClick={() => openSpaceFromMap(navigate, searchParams, selectedSpace.id)}>
                    <Icon name="map" size={14} color="var(--leaf)" />
                    <span>{t('sheet.openSpace')}</span>
                  </button>
                  <button
                    className={s.spaceActionSecondary}
                    onClick={() => {
                      setSelectedSpaceId(null);
                      const next = new URLSearchParams(searchParams);
                      next.delete('spaceId');
                      setSearchParams(next, { replace: true });
                    }}
                  >
                    {t('sheet.clear')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className={s.spaceHint}>
            <Icon name="pin" size={16} color="var(--ink-light)" />
            <span>{t('sheet.empty')}</span>
          </div>
        )}
      </div>
    </div>
  );
}
