import { expect, test } from '@playwright/test';

const ONE_BY_ONE_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

const GUEST_STORAGE_KEY = 'mondex.guestTeam.v1';

test.describe('MonDex Full-Stack Pokedex (e2e)', () => {
  let pokeApiCalls: string[] = [];

  test.beforeEach(async ({ page }) => {
    pokeApiCalls = [];
    await page.route(/pokeapi\.co/i, async (route) => {
      pokeApiCalls.push(route.request().url());
      await route.abort();
    });
    await page.route(/raw\.githubusercontent\.com/i, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'image/png',
        body: ONE_BY_ONE_PNG,
      });
    });
  });

  test('renders paginated pokedex grid with search and type filter', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page.getByText('Mostrando 20 de 151 Pokémon')).toBeVisible();
    await expect(page.getByText('Página 1 de 8')).toBeVisible();
    await expect(page.getByText('#001')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Bulbasaur' })).toBeVisible();

    await expect(page.getByRole('button', { name: 'Anterior' })).toBeDisabled();
    const nextButton = page.getByRole('button', { name: 'Próxima' });
    await expect(nextButton).toBeEnabled();

    await nextButton.click();
    await expect(page).toHaveURL(/\/?\?page=2/);
    await expect(page.getByText('Página 2 de 8')).toBeVisible();
    await expect(page.getByText('#025')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Pikachu' })).toBeVisible();

    const searchInput = page.getByLabel('Buscar Pokémon por nome ou número');
    await searchInput.fill('#025');
    await expect(page).toHaveURL(/search=%23025/);
    await expect(page.getByText('Mostrando 1 de 1 Pokémon')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Pikachu' })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Bulbasaur' }),
    ).toBeHidden();

    await page.getByRole('button', { name: 'Limpar busca' }).click();
    await expect(page.getByText('Mostrando 20 de 151 Pokémon')).toBeVisible();

    await page.getByRole('button', { name: 'Fogo' }).click();
    await expect(page).toHaveURL(/type=fire/);
    await searchInput.fill('char');
    await expect(page).toHaveURL(/search=char/);
    await expect(page).toHaveURL(/type=fire/);
    await expect(page.getByText('Mostrando 3 de 3 Pokémon')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Charmander' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Charmeleon' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Charizard' })).toBeVisible();

    expect(pokeApiCalls).toEqual([]);
  });

  test('navigates through clickable evolution chain nodes', async ({ page }) => {
    await page.goto('/pokemon/bulbasaur');

    await expect(
      page.getByRole('heading', { level: 1, name: /Bulbasaur/i }),
    ).toBeVisible();
    await expect(page.getByText('Total: 318')).toBeVisible();
    await expect(page.getByRole('progressbar')).toHaveCount(6);

    await page.locator('a[href="/pokemon/ivysaur"]').click();
    await expect(page).toHaveURL(/\/pokemon\/ivysaur$/);
    await expect(
      page.getByRole('heading', { level: 1, name: /Ivysaur/i }),
    ).toBeVisible();
    await expect(page.getByText('Registro Pokédex #002')).toBeVisible();

    await page.locator('a[href="/pokemon/venusaur"]').click();
    await expect(page).toHaveURL(/\/pokemon\/venusaur$/);
    await expect(
      page.getByRole('heading', { level: 1, name: /Venusaur/i }),
    ).toBeVisible();
    await expect(page.getByText('Registro Pokédex #003')).toBeVisible();

    await page.goto('/pokemon/pikachu');
    await expect(
      page.getByRole('heading', { level: 1, name: /Pikachu/i }),
    ).toBeVisible();
    const unsyncedPichu = page.getByTestId('unsynced-evolution-172');
    await expect(unsyncedPichu).toBeVisible();
    await expect(unsyncedPichu).toContainText('Não sincronizado');
    await expect(page.locator('a[href="/pokemon/pichu"]')).toHaveCount(0);
    await expect(page.locator('a[href="/pokemon/raichu"]')).toBeVisible();

    expect(pokeApiCalls).toEqual([]);
  });

  test('guest manages localStorage team with local status badge', async ({
    page,
  }) => {
    await page.goto('/');

    const badge = page.getByTestId('team-slot-badge');
    await expect(badge).toHaveText('0/6');

    for (let count = 1; count <= 6; count += 1) {
      await page.getByRole('button', { name: 'Adicionar ao time' }).first().click();
      await expect(badge).toHaveText(`${count}/6`);
    }

    const seventhButton = page
      .getByRole('button', { name: 'Time cheio (6/6)' })
      .first();
    await expect(seventhButton).toBeDisabled();

    const storedIds = await page.evaluate((key) => {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    }, GUEST_STORAGE_KEY);
    expect(storedIds).toEqual([1, 2, 3, 4, 5, 6]);

    await page.getByRole('link', { name: /Meu Time/i }).click();
    await expect(page).toHaveURL(/\/team$/);
    await expect(page.getByTestId('team-status-badge')).toHaveText(
      'Salvo localmente',
    );

    for (let slot = 1; slot <= 6; slot += 1) {
      await expect(page.getByTestId(`team-slot-${slot}`)).not.toContainText(
        'Espaço disponível',
      );
    }

    await page.getByRole('button', { name: /Mover depois Bulbasaur/i }).click();
    await expect(page.getByTestId('team-slot-1')).toContainText(/Ivysaur/i);
    await expect(page.getByTestId('team-slot-2')).toContainText(/Bulbasaur/i);

    await page.getByRole('button', { name: /Remover Bulbasaur/i }).click();
    await expect(badge).toHaveText('5/6');
    await expect(page.getByTestId('team-slot-6')).toContainText(
      'Espaço disponível',
    );

    const compactedIds = await page.evaluate((key) => {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    }, GUEST_STORAGE_KEY);
    expect(compactedIds).toEqual([2, 3, 4, 5, 6]);

    expect(pokeApiCalls).toEqual([]);
  });

  test('guest team merges automatically into PostgreSQL upon sign-up', async ({
    page,
  }) => {
    await page.goto('/');
    const badge = page.getByTestId('team-slot-badge');

    await page.getByRole('button', { name: 'Adicionar ao time' }).first().click();
    await page.getByRole('button', { name: 'Adicionar ao time' }).first().click();
    await expect(badge).toHaveText('2/6');

    await page.getByRole('link', { name: /Meu Time/i }).click();
    await expect(page.getByTestId('team-status-badge')).toHaveText(
      'Salvo localmente',
    );

    await page
      .getByRole('link', { name: 'Sincronizar com minha conta' })
      .click();
    await expect(page).toHaveURL(/\/auth\/sign-up$/);

    await expect(
      page.getByText(
        'Seu time local salvo no navegador será mesclado automaticamente após entrar.',
      ),
    ).toBeVisible();

    const uniqueEmail = `ash.e2e.${Date.now()}@pallet.town`;
    await page.getByLabel('Nome do treinador').fill('Ash Ketchum');
    await page.getByLabel('E-mail').fill(uniqueEmail);
    await page.getByLabel('Senha').fill('PikachuPassword123!');
    await page.getByRole('button', { name: 'Cadastrar' }).click();

    await expect(page).toHaveURL(/\/team$/);
    await expect(page.getByTestId('team-status-badge')).toHaveText(
      'Sincronizado na conta',
    );
    await expect(page.getByRole('status')).toContainText(
      'Time mesclado! 2 Pokémon adicionados à sua conta.',
    );

    const remainingGuestStorage = await page.evaluate(
      (key) => window.localStorage.getItem(key),
      GUEST_STORAGE_KEY,
    );
    expect(remainingGuestStorage).toBeNull();

    await page.reload();
    await expect(page.getByTestId('team-status-badge')).toHaveText(
      'Sincronizado na conta',
    );
    await expect(page.getByTestId('team-slot-badge')).toHaveText('2/6');
    await expect(page.getByTestId('team-slot-1')).toContainText(/Bulbasaur/i);
    await expect(page.getByTestId('team-slot-2')).toContainText(/Ivysaur/i);

    expect(pokeApiCalls).toEqual([]);
  });

  test('switches between pt-BR and en without changing URL path', async ({
    page,
    context,
  }) => {
    await page.goto('/pokemon/bulbasaur');

    expect(new URL(page.url()).pathname).toBe('/pokemon/bulbasaur');
    await expect(
      page.getByRole('heading', { name: 'Atributos Base' }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Cadeia Evolutiva' }),
    ).toBeVisible();
    await expect(page.getByText('Planta', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'EN', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Base Stats' })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Evolution Chain' }),
    ).toBeVisible();
    await expect(page.getByText('Grass', { exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: /My Team/i })).toBeVisible();
    expect(new URL(page.url()).pathname).toBe('/pokemon/bulbasaur');

    const enCookies = await context.cookies();
    expect(
      enCookies.find((cookie) => cookie.name === 'MONDEX_LOCALE')?.value,
    ).toBe('en');

    await page.getByRole('button', { name: 'PT-BR', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Atributos Base' }),
    ).toBeVisible();
    await expect(page.getByText('Planta', { exact: true })).toBeVisible();
    expect(new URL(page.url()).pathname).toBe('/pokemon/bulbasaur');

    const ptCookies = await context.cookies();
    expect(
      ptCookies.find((cookie) => cookie.name === 'MONDEX_LOCALE')?.value,
    ).toBe('pt-BR');

    expect(pokeApiCalls).toEqual([]);
  });

  test('toggles between light and dark theme and persists across reload', async ({
    page,
  }) => {
    await page.goto('/');

    const themeBtn = page.getByTestId('theme-toggle');
    await expect(themeBtn).toBeVisible();
    await expect(themeBtn).toHaveAttribute('aria-pressed', 'false');

    await themeBtn.click();
    await expect(themeBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('html')).toHaveClass(/dark/);

    await page.reload();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await expect(page.getByTestId('theme-toggle')).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await page.getByTestId('theme-toggle').click();
    await expect(page.getByTestId('theme-toggle')).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await expect(page.locator('html')).not.toHaveClass(/dark/);
  });
});
