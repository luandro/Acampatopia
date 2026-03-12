#!/usr/bin/env node

import fs from 'fs/promises';
import path from 'path';
import readline from 'readline/promises';
import { stdin as input, stdout as output } from 'process';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.join(__dirname, '..');
const PUBLIC_DIR = path.join(REPO_ROOT, 'client', 'public');
const SHARED_CONFIG_PATH = path.join(REPO_ROOT, 'shared', 'campMap.js');
const DEFAULT_DEST = {
  png: path.join(PUBLIC_DIR, 'camp-mapa-georef.png'),
  tif: path.join(PUBLIC_DIR, 'camp-mapa-georef.tif'),
  points: path.join(PUBLIC_DIR, 'camp-mapa-georef.points'),
  tilesDir: path.join(PUBLIC_DIR, 'tiles'),
};

function parseArgs(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (!value.startsWith('--')) continue;
    const key = value.slice(2);
    const next = argv[index + 1];
    if (!next || next.startsWith('--')) {
      args[key] = true;
      continue;
    }
    args[key] = next;
    index += 1;
  }
  return args;
}

async function exists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function promptForPath(rl, label, fallback = '') {
  const suffix = fallback ? ` [${fallback}]` : '';
  const answer = (await rl.question(`${label}${suffix}: `)).trim();
  if (answer === '-') return null;
  return answer || fallback || null;
}

function resolveInputPath(rawPath) {
  if (!rawPath) return null;
  return path.isAbsolute(rawPath) ? rawPath : path.resolve(REPO_ROOT, rawPath);
}

function runJsonCommand(command, args) {
  const raw = execFileSync(command, args, {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  return JSON.parse(raw);
}

function getEpsgCode(info) {
  return info?.stac?.['proj:epsg']
    || info?.coordinateSystem?.id?.code
    || null;
}

function extractBounds(info) {
  const wgs84Coordinates = info?.wgs84Extent?.coordinates?.[0];
  if (Array.isArray(wgs84Coordinates) && wgs84Coordinates.length) {
    const longitudes = wgs84Coordinates.map(([lng]) => Number(lng)).filter(Number.isFinite);
    const latitudes = wgs84Coordinates.map(([, lat]) => Number(lat)).filter(Number.isFinite);
    if (longitudes.length && latitudes.length) {
      return {
        west: Math.min(...longitudes),
        east: Math.max(...longitudes),
        north: Math.max(...latitudes),
        south: Math.min(...latitudes),
      };
    }
  }

  const epsg = getEpsgCode(info);
  const upperLeft = info.cornerCoordinates?.upperLeft;
  const lowerRight = info.cornerCoordinates?.lowerRight;
  if (epsg === 4326 && upperLeft && lowerRight) {
    return {
      west: upperLeft[0],
      north: upperLeft[1],
      east: lowerRight[0],
      south: lowerRight[1],
    };
  }

  throw new Error(`Could not extract WGS84 bounds from GeoTIFF metadata (EPSG:${epsg || 'unknown'})`);
}

function copyRecursive(source, destination) {
  return fs.cp(source, destination, { recursive: true, force: true });
}

function withoutExtension(filePath) {
  const extension = path.extname(filePath);
  return extension ? filePath.slice(0, -extension.length) : filePath;
}

async function listSiblingPointsCandidates(tifPath) {
  const directory = path.dirname(tifPath);
  const stem = withoutExtension(path.basename(tifPath));
  const preferredNames = [
    `${stem}.points`,
    `${stem}.png.points`,
  ];
  const directCandidates = preferredNames.map((name) => path.join(directory, name));
  const existingDirect = [];
  for (const candidate of directCandidates) {
    if (await exists(candidate)) existingDirect.push(candidate);
  }
  if (existingDirect.length) return existingDirect;

  const entries = await fs.readdir(directory, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.points'))
    .map((entry) => path.join(directory, entry.name))
    .sort();
}

async function pickDefaultPointsPath(tifPath) {
  const siblingCandidates = await listSiblingPointsCandidates(tifPath);
  if (siblingCandidates.length) return siblingCandidates[0];

  const fallbackCandidates = [
    path.join(REPO_ROOT, 'map_assets', `${path.basename(withoutExtension(tifPath))}.points`),
    path.join(REPO_ROOT, 'map_assets', `${path.basename(withoutExtension(tifPath))}.png.points`),
  ];

  for (const candidate of fallbackCandidates) {
    if (await exists(candidate)) return candidate;
  }

  return '';
}

function inferTileZoomRange(tileRoot) {
  const zoomLevels = [];
  return fs.readdir(tileRoot, { withFileTypes: true }).then((entries) => {
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const zoom = Number(entry.name);
      if (Number.isInteger(zoom)) zoomLevels.push(zoom);
    }
    if (!zoomLevels.length) {
      throw new Error(`No zoom folders found in tile directory: ${tileRoot}`);
    }
    zoomLevels.sort((a, b) => a - b);
    return {
      minZoom: zoomLevels[0],
      maxZoom: zoomLevels[zoomLevels.length - 1],
    };
  });
}

function extractTileTemplateFromHtml(html) {
  const templateMatch = html.match(/tileLayer\(\s*'([^']+)'/);
  if (!templateMatch) return null;
  return templateMatch[1];
}

function resolveTileDirFromTemplate(template) {
  if (!template || !template.startsWith('file:')) return null;
  const withoutProtocol = template.replace(/^file:\/*/, '/');
  const tilePath = withoutProtocol.replace(/\/\{z\}\/\{x\}\/\{y\}\.png$/, '');
  return tilePath || null;
}

async function parseSampleHtml(sampleHtmlPath) {
  if (!sampleHtmlPath || !(await exists(sampleHtmlPath))) return null;
  const html = await fs.readFile(sampleHtmlPath, 'utf8');
  const minMatch = html.match(/minZoom:\s*(\d+)/);
  const maxMatch = html.match(/maxZoom:\s*(\d+)/);
  return {
    tileTemplate: extractTileTemplateFromHtml(html),
    minZoom: minMatch ? Number(minMatch[1]) : null,
    maxZoom: maxMatch ? Number(maxMatch[1]) : null,
  };
}

async function inferTileSettings(tileDir, sampleHtmlPath) {
  const sample = await parseSampleHtml(sampleHtmlPath);
  const sampleTileDir = resolveTileDirFromTemplate(sample?.tileTemplate);
  const resolvedTileDir = tileDir && await exists(tileDir)
    ? tileDir
    : (sampleTileDir && await exists(sampleTileDir) ? sampleTileDir : null);

  if (resolvedTileDir) {
    const zooms = await inferTileZoomRange(resolvedTileDir);
    return {
      tileDir: resolvedTileDir,
      urlTemplate: '/tiles/{z}/{x}/{y}.png',
      ...zooms,
    };
  }

  if (!sample || !Number.isInteger(sample.minZoom) || !Number.isInteger(sample.maxZoom)) {
    return null;
  }

  return {
    tileDir: null,
    urlTemplate: '/tiles/{z}/{x}/{y}.png',
    minZoom: sample.minZoom,
    maxZoom: sample.maxZoom,
  };
}

async function parsePointsFile(pointsPath) {
  if (!pointsPath || !(await exists(pointsPath))) return [];
  const text = await fs.readFile(pointsPath, 'utf8');
  const lines = text.split(/\r?\n/).filter(Boolean);
  const startIndex = lines.findIndex((line) => line.startsWith('mapX,'));
  if (startIndex === -1) return [];

  return lines.slice(startIndex + 1).map((line, index) => {
    const [mapX, mapY, sourceX, sourceY, enable, dX, dY, residual] = line.split(',');
    return {
      id: `gcp-${index + 1}`,
      mapX: Number(mapX),
      mapY: Number(mapY),
      sourceX: Number(sourceX),
      sourceY: Number(sourceY),
      enabled: enable === '1',
      deltaX: Number(dX),
      deltaY: Number(dY),
      residual: Number(residual),
    };
  });
}

function buildGeneratedBlock({
  calibration,
  imageWidth,
  imageHeight,
  bounds,
  tileSettings,
  controlPoints,
}) {
  const serializedControlPoints = JSON.stringify(controlPoints, null, 2)
    .split('\n')
    .map((line) => (line ? `  ${line}` : line))
    .join('\n');
  return `/* GENERATED:START */
const GENERATED_MAP_ASSETS = {
  calibration: '${calibration}',
  imageUrl: '/camp-mapa-georef.png',
  rasterUrl: '/camp-mapa-georef.tif',
  pointsUrl: ${controlPoints.length ? "'/camp-mapa-georef.points'" : 'null'},
  imageWidth: ${imageWidth},
  imageHeight: ${imageHeight},
  bounds: {
    north: ${bounds.north},
    south: ${bounds.south},
    west: ${bounds.west},
    east: ${bounds.east},
  },
  tileUrlTemplate: ${tileSettings ? `'${tileSettings.urlTemplate}'` : 'null'},
  tileMinZoom: ${tileSettings ? tileSettings.minZoom : 'null'},
  tileMaxZoom: ${tileSettings ? tileSettings.maxZoom : 'null'},
  controlPoints:
${serializedControlPoints},
};
/* GENERATED:END */`;
}

async function replaceGeneratedSection(configPath, generatedBlock) {
  const current = await fs.readFile(configPath, 'utf8');
  const generatedSectionPattern = /\/\* GENERATED:START \*\/[\s\S]*?\/\* GENERATED:END \*\//;
  if (!generatedSectionPattern.test(current)) {
    throw new Error('Could not find GENERATED section markers in shared/campMap.js');
  }
  const next = current.replace(generatedSectionPattern, generatedBlock);
  if (next !== current) {
    await fs.writeFile(configPath, next);
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const rl = readline.createInterface({ input, output });

  try {
    const tifFallback = await exists(path.join(REPO_ROOT, 'map_assets', 'sitio_ecologico.tif'))
      ? path.join(REPO_ROOT, 'map_assets', 'sitio_ecologico.tif')
      : '';
    const tileFallback = await exists(DEFAULT_DEST.tilesDir) ? DEFAULT_DEST.tilesDir : '';
    const sampleFallback = '';

    const tifPath = resolveInputPath(args.tif || await promptForPath(rl, 'Source GeoTIFF path', tifFallback));
    if (!tifPath || !(await exists(tifPath))) {
      throw new Error(`GeoTIFF not found: ${tifPath || '(empty path)'}`);
    }

    const pointsFallback = args.points ? '' : await pickDefaultPointsPath(tifPath);
    const pointsPath = resolveInputPath(args.points || await promptForPath(rl, 'Optional .points path (enter - to skip)', pointsFallback));
    const tileDirPath = resolveInputPath(args['tile-dir'] || await promptForPath(rl, 'Optional tile directory path', tileFallback));
    const sampleHtmlPath = resolveInputPath(args['sample-html'] || await promptForPath(rl, 'Optional sample.html path', sampleFallback));
    const calibrationLabel = String(args.calibration || 'qgis-generated').trim() || 'qgis-generated';

    const info = runJsonCommand('gdalinfo', ['-json', tifPath]);
    const bounds = extractBounds(info);

    await fs.mkdir(PUBLIC_DIR, { recursive: true });
    await fs.copyFile(tifPath, DEFAULT_DEST.tif);
    execFileSync('gdal_translate', ['-of', 'PNG', tifPath, DEFAULT_DEST.png], {
      cwd: REPO_ROOT,
      stdio: 'inherit',
    });

    const controlPoints = await parsePointsFile(pointsPath);
    if (pointsPath && await exists(pointsPath)) {
      await fs.copyFile(pointsPath, DEFAULT_DEST.points);
    } else {
      await fs.rm(DEFAULT_DEST.points, { force: true });
    }

    let tileSettings = await inferTileSettings(tileDirPath, sampleHtmlPath);
    const tileSourceDir = tileSettings?.tileDir || tileDirPath;
    if (tileSourceDir && await exists(tileSourceDir) && path.resolve(tileSourceDir) !== path.resolve(DEFAULT_DEST.tilesDir)) {
      await fs.rm(DEFAULT_DEST.tilesDir, { recursive: true, force: true });
      await copyRecursive(tileSourceDir, DEFAULT_DEST.tilesDir);
      tileSettings = await inferTileSettings(DEFAULT_DEST.tilesDir, sampleHtmlPath);
    } else if (!tileSettings) {
      await fs.rm(DEFAULT_DEST.tilesDir, { recursive: true, force: true });
    }

    const generatedBlock = buildGeneratedBlock({
      calibration: calibrationLabel,
      imageWidth: info.size[0],
      imageHeight: info.size[1],
      bounds,
      tileSettings,
      controlPoints,
    });

    await replaceGeneratedSection(SHARED_CONFIG_PATH, generatedBlock);

    output.write(`\nUpdated map assets:\n`);
    output.write(`- GeoTIFF: ${DEFAULT_DEST.tif}\n`);
    output.write(`- PNG: ${DEFAULT_DEST.png}\n`);
    if (controlPoints.length) output.write(`- Points: ${DEFAULT_DEST.points}\n`);
    if (tileSettings) {
      output.write(`- Tiles: ${DEFAULT_DEST.tilesDir} (z ${tileSettings.minZoom}-${tileSettings.maxZoom})\n`);
    }
    output.write(`- Shared config: ${SHARED_CONFIG_PATH}\n`);
  } finally {
    rl.close();
  }
}

main().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});
