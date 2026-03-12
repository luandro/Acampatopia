import { test, expect } from '@playwright/test';

function seedAuthenticatedSession(page, overrides = {}) {
  const person = {
    id: 'e2e-person',
    name: 'Pessoa E2E',
    bio: 'Teste automatizado',
    photo_uri: null,
    contacts: { email: '', phone: '', links: [] },
    interests: [],
    ...overrides,
  };

  return page.addInitScript((seedPerson) => {
    localStorage.setItem('lablab-token', 'e2e-token');
    localStorage.setItem('lablab-person', JSON.stringify(seedPerson));
  }, person);
}

test.describe('Smoke - Etapas 2/3', () => {
  test('onboarding renderiza e só habilita Entrar com 2 palavras', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByText('bem-vindo ao')).toBeVisible();
    const entrar = page.getByRole('button', { name: 'Entrar' });

    await expect(entrar).toBeDisabled();

    await page.getByPlaceholder('flora').fill('qualquer');
    await expect(entrar).toBeDisabled();

    await page.getByPlaceholder('fauna').fill('coisa');
    await expect(entrar).toBeEnabled();
  });

  test('login inválido mostra erro do servidor', async ({ page }) => {
    await page.goto('/');

    await page.getByPlaceholder('flora').fill('zzzz_nao_existe');
    await page.getByPlaceholder('fauna').fill('yyyy_nao_existe');
    await page.getByRole('button', { name: 'Entrar' }).click();

    await expect(page.getByText('Combinação não encontrada.')).toBeVisible();
  });

  test('shell autenticado navega entre as 5 tabs', async ({ page }) => {
    await seedAuthenticatedSession(page);
    await page.goto('/agenda');

    await expect(page).toHaveURL(/\/agenda$/);
    await expect(page.getByRole('heading', { name: 'Agenda' })).toBeVisible();

    await page.getByRole('button', { name: /Registros/ }).click();
    await expect(page).toHaveURL(/\/registros$/);
    await expect(page.getByRole('heading', { name: 'Registros' })).toBeVisible();

    await page.getByRole('button', { name: /Rodas/ }).click();
    await expect(page).toHaveURL(/\/rodas$/);
    await expect(page.getByRole('heading', { name: 'Rodas' })).toBeVisible();

    await page.getByRole('button', { name: /Gente/ }).click();
    await expect(page).toHaveURL(/\/gente$/);
    await expect(page.getByRole('heading', { name: 'Gente' })).toBeVisible();

    await page.getByRole('button', { name: /Mapa/ }).click();
    await expect(page).toHaveURL(/\/mapa$/);
    await expect(page.getByRole('heading', { name: 'Mapa' })).toBeVisible();
  });

  test('espaco direto sem historico volta para o mapa', async ({ page }) => {
    await seedAuthenticatedSession(page);
    await page.goto('/espaco/inexistente');

    await expect(page).toHaveURL(/\/espaco\/inexistente$/);
    await page.getByRole('button', { name: /voltar/i }).click();
    await expect(page).toHaveURL(/\/mapa$/);
  });

  test('espaco direto com historico ainda volta para o mapa', async ({ page }) => {
    await seedAuthenticatedSession(page);
    await page.goto('/agenda');
    await page.goto('/espaco/inexistente');

    await expect(page).toHaveURL(/\/espaco\/inexistente$/);
    await page.getByRole('button', { name: /voltar/i }).click();
    await expect(page).toHaveURL(/\/mapa$/);
  });
});
