import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type {
  PaginatedPokemonsResponseDto,
  PokemonSummaryDto,
  PokemonTypeBadgeDto,
} from '@mon-dex/shared';
import { ptBrDictionary } from '../../../i18n/dictionaries/pt-BR';
import { TeamContext } from '../../team/team-context';
import { CatalogView } from './catalog-view';

const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: jest.fn(),
  }),
  usePathname: () => '/',
}));

const SAMPLE_TYPES: PokemonTypeBadgeDto[] = [
  { slug: 'grass', name: 'Planta' },
  { slug: 'fire', name: 'Fogo' },
  { slug: 'electric', name: 'Elétrico' },
];

const BULBASAUR: PokemonSummaryDto = {
  id: 1,
  slug: 'bulbasaur',
  name: 'Bulbasaur',
  spriteDefault: 'https://raw.githubusercontent.com/bulba-default.png',
  spriteArtwork: 'https://raw.githubusercontent.com/bulba-artwork.png',
  types: [
    { slug: 'grass', name: 'Planta' },
    { slug: 'poison', name: 'Venenoso' },
  ],
};

const CHARMANDER: PokemonSummaryDto = {
  id: 4,
  slug: 'charmander',
  name: 'Charmander',
  spriteDefault: 'https://raw.githubusercontent.com/char-default.png',
  spriteArtwork: 'https://raw.githubusercontent.com/char-artwork.png',
  types: [{ slug: 'fire', name: 'Fogo' }],
};

const SAMPLE_CATALOG: PaginatedPokemonsResponseDto = {
  items: [BULBASAUR, CHARMANDER],
  page: 1,
  limit: 20,
  totalItems: 40,
  totalPages: 2,
};

describe('CatalogView (Grid, Search, Type Filter & Pagination)', () => {
  beforeEach(() => {
    mockPush.mockReset();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('renders Pokedex cards with number, artwork, name, localized types, and quick team button', () => {
    const togglePokemon = jest.fn().mockResolvedValue({ ok: true });

    render(
      <TeamContext.Provider
        value={{
          pokemonIds: [1],
          slotCount: 1,
          maxSlots: 6,
          isAuthenticated: false,
          isPending: false,
          isInTeam: (id) => id === 1,
          togglePokemon,
        }}
      >
        <CatalogView
          catalog={SAMPLE_CATALOG}
          types={SAMPLE_TYPES}
          dictionary={ptBrDictionary}
        />
      </TeamContext.Provider>,
    );

    expect(screen.getByText('#001')).toBeTruthy();
    expect(screen.getByText('#004')).toBeTruthy();
    expect(screen.getByAltText('Bulbasaur').getAttribute('src')).toContain(
      'bulba-artwork.png',
    );
    expect(screen.getByText('Planta', { selector: 'li' })).toBeTruthy();

    const inTeamBtn = screen.getByRole('button', { name: 'No Meu Time' });
    const addBtn = screen.getByRole('button', { name: 'Adicionar ao time' });
    expect(inTeamBtn.getAttribute('aria-pressed')).toBe('true');
    expect(addBtn.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(addBtn);
    expect(togglePokemon).toHaveBeenCalledWith(CHARMANDER);
  });

  it('debounces search query updates and filters by type chip without invalid URL params', () => {
    render(
      <CatalogView
        catalog={SAMPLE_CATALOG}
        types={SAMPLE_TYPES}
        dictionary={ptBrDictionary}
      />,
    );

    const searchInput = screen.getByLabelText('Buscar Pokémon por nome ou número');
    fireEvent.change(searchInput, { target: { value: 'pika' } });

    expect(mockPush).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(300);
    });

    expect(mockPush).toHaveBeenCalledWith('/?search=pika');

    fireEvent.click(screen.getByRole('button', { name: 'Fogo' }));
    expect(mockPush).toHaveBeenCalledWith('/?search=pika&type=fire');
  });

  it('renders empty state with reset link when no Pokemon match', () => {
    render(
      <CatalogView
        catalog={{
          items: [],
          page: 1,
          limit: 20,
          totalItems: 0,
          totalPages: 0,
        }}
        types={SAMPLE_TYPES}
        search="missing"
        dictionary={ptBrDictionary}
      />,
    );

    expect(screen.getByText('Nenhum Pokémon encontrado')).toBeTruthy();
    expect(
      screen.getByRole('link', { name: 'Limpar filtros' }).getAttribute('href'),
    ).toBe('/');
  });

  it('handles pagination navigation and boundary disabled buttons', () => {
    render(
      <CatalogView
        catalog={SAMPLE_CATALOG}
        types={SAMPLE_TYPES}
        type="fire"
        dictionary={ptBrDictionary}
      />,
    );

    expect(screen.getByText('Página 1 de 2')).toBeTruthy();

    const prevBtn = screen.getByRole('button', { name: 'Anterior' });
    const nextBtn = screen.getByRole('button', { name: 'Próxima' });
    expect(prevBtn.hasAttribute('disabled')).toBe(true);
    expect(nextBtn.hasAttribute('disabled')).toBe(false);

    fireEvent.click(nextBtn);
    expect(mockPush).toHaveBeenCalledWith('/?type=fire&page=2');
  });
});
