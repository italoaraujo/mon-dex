import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import type { PokemonDetailDto } from '@mon-dex/shared';
import { enDictionary } from '../../../i18n/dictionaries/en';
import { ptBrDictionary } from '../../../i18n/dictionaries/pt-BR';
import { ApiClientError } from '../../../lib/api/api-error';
import { PokemonDetailView } from './pokemon-detail-view';
import { PokemonNotFoundView } from './pokemon-not-found';

const mockNotFound = jest.fn(() => {
  throw new Error('NEXT_NOT_FOUND');
});
const mockGetPokemonDetail = jest.fn();
const mockGetRequestI18n = jest.fn();

jest.mock('next/navigation', () => ({
  notFound: () => mockNotFound(),
  useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }),
  usePathname: () => '/pokemon/pikachu',
}));

jest.mock('../../../i18n/request', () => ({
  getRequestI18n: () => mockGetRequestI18n(),
}));

jest.mock('../../../lib/api/api-client', () => ({
  serverApiClient: {
    getPokemonDetail: (...args: unknown[]) => mockGetPokemonDetail(...args),
  },
}));

import PokemonDetailPage from '../../../app/pokemon/[idOrSlug]/page';

const PIKACHU_DETAIL: PokemonDetailDto = {
  id: 25,
  slug: 'pikachu',
  name: 'Pikachu',
  spriteDefault: 'https://raw.githubusercontent.com/pikachu.png',
  spriteArtwork: 'https://raw.githubusercontent.com/pikachu-art.png',
  types: [{ slug: 'electric', name: 'Elétrico' }],
  heightDecimeters: 7,
  weightHectograms: 69,
  genus: 'Mouse Pokémon',
  flavorText: null,
  stats: {
    hp: 35,
    attack: 55,
    defense: 40,
    specialAttack: 50,
    specialDefense: 50,
    speed: 90,
    total: 320,
  },
  abilities: [
    {
      slug: 'static',
      name: 'Static',
      description: 'May cause paralysis on contact.',
      isHidden: false,
    },
    {
      slug: 'lightning-rod',
      name: 'Lightning Rod',
      description: null,
      isHidden: true,
    },
  ],
  evolutionChain: {
    speciesId: 172,
    slug: 'pichu',
    name: 'Pichu',
    spriteUrl: null,
    minLevel: null,
    trigger: null,
    itemSlug: null,
    isSynced: false,
    evolvesTo: [
      {
        speciesId: 25,
        slug: 'pikachu',
        name: 'Pikachu',
        spriteUrl: 'https://raw.githubusercontent.com/pikachu.png',
        minLevel: null,
        trigger: 'level-up',
        itemSlug: null,
        isSynced: true,
        evolvesTo: [
          {
            speciesId: 26,
            slug: 'raichu',
            name: 'Raichu',
            spriteUrl: 'https://raw.githubusercontent.com/raichu.png',
            minLevel: 16,
            trigger: 'use-item',
            itemSlug: 'thunder-stone',
            isSynced: true,
            evolvesTo: [],
          },
        ],
      },
    ],
  },
};

describe('PokemonDetailView & EvolutionTree', () => {
  beforeEach(() => {
    mockNotFound.mockClear();
    mockGetPokemonDetail.mockReset();
    mockGetRequestI18n.mockResolvedValue({
      locale: 'pt-BR',
      dictionary: ptBrDictionary,
    });
  });

  it('renders 6 base stats, total, measurements, hidden ability badge, and missing flavor fallback', () => {
    render(
      <PokemonDetailView pokemon={PIKACHU_DETAIL} dictionary={ptBrDictionary} />,
    );

    expect(screen.getByText('0.7 m')).toBeTruthy();
    expect(screen.getByText('6.9 kg')).toBeTruthy();
    expect(screen.getByText('Total: 320')).toBeTruthy();
    expect(screen.getAllByRole('progressbar')).toHaveLength(6);
    expect(screen.getByText('Oculta')).toBeTruthy();
    expect(
      screen.getByText('Descrição detalhada indisponível no catálogo atual.'),
    ).toBeTruthy();
    expect(
      screen.getByText('Descrição da habilidade indisponível.'),
    ).toBeTruthy();
  });

  it('renders synced evolution nodes as clickable links and unsynced cross-gen nodes as non-clickable badges', () => {
    render(
      <PokemonDetailView pokemon={PIKACHU_DETAIL} dictionary={enDictionary} />,
    );

    const pikachuLink = screen.getByRole('link', { name: /Pikachu/i });
    const raichuLink = screen.getByRole('link', { name: /Raichu/i });
    expect(pikachuLink.getAttribute('href')).toBe('/pokemon/pikachu');
    expect(pikachuLink.getAttribute('aria-current')).toBe('page');
    expect(raichuLink.getAttribute('href')).toBe('/pokemon/raichu');

    const unsyncedPichu = screen.getByTestId('unsynced-evolution-172');
    expect(unsyncedPichu.textContent).toContain('Not synced');
    expect(screen.queryByRole('link', { name: /Pichu/i })).toBeNull();
  });

  it('renders custom 404 recovery view and triggers notFound() when API returns HTTP 404', async () => {
    render(<PokemonNotFoundView dictionary={ptBrDictionary} />);
    expect(screen.getByText('Pokémon não encontrado')).toBeTruthy();
    expect(
      screen
        .getByRole('link', { name: 'Voltar para a Pokédex' })
        .getAttribute('href'),
    ).toBe('/');

    mockGetPokemonDetail.mockRejectedValue(
      new ApiClientError(404, 'CATALOG_POKEMON_NOT_FOUND', 'Not found'),
    );

    await expect(
      PokemonDetailPage({ params: Promise.resolve({ idOrSlug: '9999' }) }),
    ).rejects.toThrow('NEXT_NOT_FOUND');
    expect(mockNotFound).toHaveBeenCalledTimes(1);
  });

  it('renders cybernetic detail layout with hero, tabs, 6 rainbow stats, abilities, weakness, and evolution chain', () => {
    const mockPlay = jest.fn().mockResolvedValue(undefined);
    const mockAudio = jest.fn().mockImplementation(() => ({ play: mockPlay }));
    const originalAudio = global.Audio;
    (global as unknown as { Audio: typeof Audio }).Audio =
      mockAudio as unknown as typeof Audio;
    const onToggleTeam = jest.fn();

    try {
      render(
        <PokemonDetailView
          pokemon={PIKACHU_DETAIL}
          dictionary={enDictionary}
          onToggleTeam={onToggleTeam}
        />,
      );

      expect(
        screen.getByRole('tab', { name: 'Overview' }).getAttribute('aria-selected'),
      ).toBe('true');
      expect(
        screen.getByRole('link', { name: 'Back to Pokédex' }).getAttribute('href'),
      ).toBe('/');
      expect(screen.getByText('POKÉDEX • #0025')).toBeTruthy();
      expect(
        screen.getByRole('heading', { level: 1, name: '#0025 • Pikachu' }),
      ).toBeTruthy();
      expect(screen.getByText('CAUGHT ✓')).toBeTruthy();
      expect(screen.getByText('Listen Cry')).toBeTruthy();
      expect(screen.getByText('Ground (2×)')).toBeTruthy();
      expect(screen.getAllByRole('progressbar')).toHaveLength(6);

      fireEvent.click(screen.getByRole('button', { name: 'Listen Cry' }));
      expect(mockAudio).toHaveBeenCalledWith(
        'https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/25.ogg',
      );
      expect(mockPlay).toHaveBeenCalledTimes(1);

      const shinyBtn = screen.getByRole('button', { name: 'Shiny' });
      const heroImg = screen.getAllByAltText('Pikachu')[0];
      expect(shinyBtn.getAttribute('aria-pressed')).toBe('false');
      expect(heroImg.className).not.toContain('hue-rotate-15');
      fireEvent.click(shinyBtn);
      expect(shinyBtn.getAttribute('aria-pressed')).toBe('true');
      expect(heroImg.className).toContain('hue-rotate-15');

      const heartButtons = screen.getAllByRole('button', { name: 'Add to team' });
      fireEvent.click(heartButtons[0]);
      expect(onToggleTeam).toHaveBeenCalledTimes(1);

      fireEvent.click(screen.getByRole('tab', { name: 'Overview' }));
      expect(
        screen.getByRole('tab', { name: 'Overview' }).getAttribute('aria-selected'),
      ).toBe('true');
      expect(screen.getByText('Base Stats')).toBeTruthy();
      expect(screen.getByText('EVOLUTION CHAIN')).toBeTruthy();

      fireEvent.click(screen.getByRole('tab', { name: 'Stats' }));
      expect(
        screen.getByRole('tab', { name: 'Stats' }).getAttribute('aria-selected'),
      ).toBe('true');
      expect(screen.getByText('Base Stats')).toBeTruthy();
      expect(screen.queryByText('EVOLUTION CHAIN')).toBeNull();
      expect(screen.queryByText('Ground (2×)')).toBeNull();

      fireEvent.click(screen.getByRole('tab', { name: 'Evolution' }));
      expect(
        screen.getByRole('tab', { name: 'Evolution' }).getAttribute('aria-selected'),
      ).toBe('true');
      expect(screen.getByText('EVOLUTION CHAIN')).toBeTruthy();
      expect(screen.queryByText('Base Stats')).toBeNull();

      fireEvent.click(screen.getByRole('tab', { name: 'Moves' }));
      expect(screen.getByText('Coming soon')).toBeTruthy();
    } finally {
      (global as unknown as { Audio: typeof Audio }).Audio = originalAudio;
    }

    render(
      <PokemonDetailView
        pokemon={{
          ...PIKACHU_DETAIL,
          id: 9,
          slug: 'blastoise',
          name: 'Blastoise',
          types: [{ slug: 'water', name: 'Water' }],
        }}
        dictionary={enDictionary}
      />,
    );
    expect(screen.getByText('💧 Water')).toBeTruthy();
  });
});
