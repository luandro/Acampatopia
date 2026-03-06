import fs from 'fs';
import path from 'path';
import { REPO_ROOT } from './common.js';

export const DEFAULT_SCENARIO_CONFIG_DIR = path.join(REPO_ROOT, 'tools', 'scenario-sim', 'scenarios');

function parseScalar(raw) {
  const value = String(raw).trim();
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (value === 'null') return null;
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith('\'') && value.endsWith('\''))) {
    return value.slice(1, -1);
  }
  if (value.startsWith('[') && value.endsWith(']')) {
    const inner = value.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(',').map((token) => parseScalar(token.trim()));
  }
  return value;
}

function parseSimpleYaml(text, filePath) {
  const root = {};
  const stack = [{ indent: -1, obj: root }];
  const lines = String(text).replace(/\r\n/g, '\n').split('\n');

  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    const rawLine = lines[i];
    if (!rawLine.trim()) continue;
    const trimmed = rawLine.trim();
    if (trimmed.startsWith('#')) continue;
    if (trimmed.startsWith('- ')) {
      throw new Error(`Unsupported YAML list syntax at ${filePath}:${lineNo}; use inline list [a, b, c].`);
    }

    const indent = rawLine.match(/^ */)[0].length;
    if (indent % 2 !== 0) {
      throw new Error(`Invalid indentation at ${filePath}:${lineNo}; use multiples of 2 spaces.`);
    }

    const colonAt = trimmed.indexOf(':');
    if (colonAt <= 0) {
      throw new Error(`Invalid YAML mapping at ${filePath}:${lineNo}.`);
    }

    const key = trimmed.slice(0, colonAt).trim();
    const valueRaw = trimmed.slice(colonAt + 1).trim();
    while (stack.length > 0 && indent <= stack[stack.length - 1].indent) {
      stack.pop();
    }
    if (stack.length === 0) {
      throw new Error(`Invalid YAML indentation at ${filePath}:${lineNo}.`);
    }
    const parent = stack[stack.length - 1].obj;

    if (!valueRaw) {
      const child = {};
      parent[key] = child;
      stack.push({ indent, obj: child });
      continue;
    }
    parent[key] = parseScalar(valueRaw);
  }
  return root;
}

function readScenarioConfigFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const config = parseSimpleYaml(raw, filePath);
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    throw new Error(`Invalid scenario config object in ${filePath}`);
  }
  if (!config.name) {
    config.name = path.basename(filePath).replace(/\.(yml|yaml)$/i, '');
  }
  return config;
}

export function listScenarioNames({ scenariosDir = DEFAULT_SCENARIO_CONFIG_DIR } = {}) {
  if (!fs.existsSync(scenariosDir)) return [];
  const files = fs.readdirSync(scenariosDir)
    .filter((name) => /\.(yml|yaml)$/i.test(name))
    .sort();
  return files.map((name) => name.replace(/\.(yml|yaml)$/i, ''));
}

export function resolveScenarioConfigPath({ name, file, scenariosDir = DEFAULT_SCENARIO_CONFIG_DIR } = {}) {
  if (file) {
    const absolute = path.resolve(String(file));
    if (!fs.existsSync(absolute)) {
      throw new Error(`Scenario file not found: ${absolute}`);
    }
    return absolute;
  }

  if (!name) {
    throw new Error('Missing scenario name. Use --name=<scenario> or --file=<path>.');
  }

  const plain = String(name).replace(/\.(yml|yaml)$/i, '');
  const candidates = [
    path.join(scenariosDir, `${plain}.yml`),
    path.join(scenariosDir, `${plain}.yaml`),
  ];
  const found = candidates.find((candidate) => fs.existsSync(candidate));
  if (!found) {
    throw new Error(`Scenario config not found for "${plain}" in ${scenariosDir}`);
  }
  return found;
}

export function loadScenarioConfig({ name, file, scenariosDir = DEFAULT_SCENARIO_CONFIG_DIR } = {}) {
  const filePath = resolveScenarioConfigPath({ name, file, scenariosDir });
  const config = readScenarioConfigFile(filePath);
  return {
    filePath,
    config,
    name: config.name || path.basename(filePath).replace(/\.(yml|yaml)$/i, ''),
    scenariosDir,
  };
}
