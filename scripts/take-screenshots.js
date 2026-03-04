/**
 * Captura screenshots das telas principais para o README.
 *
 * Uso:  node scripts/take-screenshots.js
 *
 * Assume que `npm run dev` já está rodando (server :3000 + client :5173).
 * Se não estiver, sobe ambos automaticamente.
 */

// Allow self-signed certs for Vite dev server
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'docs', 'screenshots');

const CLIENT_PORT = 5173;
const SERVER_PORT = 3000;
const BASE = `https://127.0.0.1:${CLIENT_PORT}`;

// ── helpers ──────────────────────────────────────────────

async function isUp(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(2000) });
    return res.ok;
  } catch { return false; }
}

async function waitForUrl(url, timeoutMs = 60_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await isUp(url)) return;
    await new Promise(r => setTimeout(r, 500));
  }
  throw new Error(`Timeout waiting for ${url}`);
}

function startProcess(command, args, opts = {}) {
  const proc = spawn(command, args, {
    cwd: ROOT,
    stdio: 'pipe',
    ...opts,
  });
  proc.stdout?.on('data', d => process.stdout.write(`[${opts.label || 'proc'}] ${d}`));
  proc.stderr?.on('data', d => process.stderr.write(`[${opts.label || 'proc'}] ${d}`));
  return proc;
}

// ── main ─────────────────────────────────────────────────

async function main() {
  const procs = [];
  const cleanup = () => procs.forEach(p => { try { p.kill('SIGTERM'); } catch {} });
  process.on('SIGINT', () => { cleanup(); process.exit(1); });
  process.on('SIGTERM', () => { cleanup(); process.exit(1); });

  // Check if dev is already running
  const serverUp = await isUp(`http://127.0.0.1:${SERVER_PORT}/api/health`);
  const clientUp = await isUp(BASE);

  if (serverUp && clientUp) {
    console.log('Dev server already running, reusing.');
  } else {
    console.log('Starting server + client...');
    if (!serverUp) procs.push(startProcess('npm', ['run', 'dev', '-w', 'server'], { label: 'server' }));
    if (!clientUp) procs.push(startProcess('npm', ['run', 'dev', '-w', 'client'], { label: 'client' }));
    await Promise.all([
      serverUp ? Promise.resolve() : waitForUrl(`http://127.0.0.1:${SERVER_PORT}/api/health`),
      clientUp ? Promise.resolve() : waitForUrl(BASE),
    ]);
    console.log('Server + client ready.');
  }

  try {
    const browser = await chromium.launch();
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      ignoreHTTPSErrors: true,
    });
    const page = await context.newPage();

    const shot = (name) => page.screenshot({ path: path.join(OUT, name), fullPage: false });

    // 1) Login
    await page.goto(BASE);
    await page.waitForSelector('input[placeholder="flora"]');
    await shot('login.png');
    console.log('✓ login.png');

    // 2) Logar com ipê + tucano
    await page.getByPlaceholder('flora').fill('ipê');
    await page.getByPlaceholder('fauna').fill('tucano');
    await page.getByRole('button', { name: 'Entrar' }).click();

    // Esperar chegar na agenda (rota /agenda)
    await page.waitForURL('**/agenda', { timeout: 15_000 });
    // Esperar conteúdo carregar (sync/bootstrap)
    await page.waitForTimeout(2000);

    // Agenda: ficar no dia de hoje (default) — mostra NOW e Próximas
    await shot('agenda.png');
    console.log('✓ agenda.png');

    // 3) Atividade — buscar ID da "Oficina de compostagem" via API e navegar por SPA
    const actId = await page.evaluate(async () => {
      const token = localStorage.getItem('lablab-token');
      const res = await fetch('/api/bootstrap', { headers: { 'X-Token': token } });
      const { items } = await res.json();
      const act = items.find(i => i.type === 'activity' && JSON.parse(i.content).title?.includes('compostagem'));
      return act?.id;
    });
    if (actId) {
      // Navegar via SPA usando history push
      await page.evaluate((id) => {
        window.history.pushState({}, '', `/atividade/${id}`);
        window.dispatchEvent(new PopStateEvent('popstate'));
      }, actId);
      await page.waitForURL('**/atividade/**', { timeout: 5000 });
      await page.waitForTimeout(1500);
    }
    await shot('atividade.png');
    console.log('✓ atividade.png');

    // 4) Caderno — navegar via tab pra não perder sessão
    await page.locator('button:has-text("Caderno")').click();
    await page.waitForURL('**/caderno', { timeout: 5000 });
    // Esperar conteúdo real (heading ou posts)
    await page.waitForSelector('h1, [class*="post"], [class*="Post"], [class*="composer"], [class*="Composer"]', { timeout: 10_000 });
    await page.waitForTimeout(1000);
    await shot('caderno.png');
    console.log('✓ caderno.png');

    // 5) Gente — navegar via tab
    await page.locator('button:has-text("Gente")').click();
    await page.waitForURL('**/gente', { timeout: 5000 });
    // Esperar lista de pessoas carregar
    await page.waitForSelector('h1, [class*="person"], [class*="Person"]', { timeout: 10_000 });
    await page.waitForTimeout(1000);
    await shot('gente.png');
    console.log('✓ gente.png');

    // 6) Rodas — navegar via tab
    await page.locator('button:has-text("Rodas")').click();
    await page.waitForURL('**/rodas', { timeout: 5000 });
    await page.waitForSelector('h1, [class*="roda"], [class*="Roda"], [class*="node"], [class*="Node"]', { timeout: 10_000 });
    await page.waitForTimeout(1000);
    await shot('rodas.png');
    console.log('✓ rodas.png');

    await browser.close();
    console.log(`\nDone! Screenshots saved to ${OUT}`);
  } finally {
    cleanup();
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
