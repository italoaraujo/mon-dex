import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type {
  PaginatedPokemonsResponseDto,
  PokemonSummaryDto,
  PokemonTypeBadgeDto,
} from '@mon-dex/shared';
import { ptBrDictionary } from '../../../i18n/dictionaries/pt-BR';
import { DEFAULT_TEAM_CONTEXT, TeamContext } from '../../team/team-context';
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
  stats: {
    hp: 45,
    attack: 49,
    defense: 49,
    specialAttack: 65,
    specialDefense: 65,
    speed: 45,
    total: 318,
  },
};

const CHARMANDER: PokemonSummaryDto = {
  id: 4,
  slug: 'charmander',
  name: 'Charmander',
  spriteDefault: 'https://raw.githubusercontent.com/char-default.png',
  spriteArtwork: 'https://raw.githubusercontent.com/char-artwork.png',
  types: [{ slug: 'fire', name: 'Fogo' }],
  stats: {
    hp: 39,
    attack: 52,
    defense: 43,
    specialAttack: 60,
    specialDefense: 50,
    speed: 65,
    total: 309,
  },
};

const CHARIZARD: PokemonSummaryDto = {
  id: 6,
  slug: 'charizard',
  name: 'Charizard',
  spriteDefault: 'https://raw.githubusercontent.com/charizard-default.png',
  spriteArtwork: 'https://raw.githubusercontent.com/charizard-artwork.png',
  types: [
    { slug: 'fire', name: 'Fogo' },
    { slug: 'flying', name: 'Voador' },
  ],
  stats: {
    hp: 78,
    attack: 84,
    defense: 78,
    specialAttack: 109,
    specialDefense: 85,
    speed: 100,
    total: 534,
  },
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
          ...DEFAULT_TEAM_CONTEXT,
          pokemonIds: [1],
          slotCount: 1,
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

    expect(screen.getByText('#0001')).toBeTruthy();
    expect(screen.getByText('#0004')).toBeTruthy();
    expect(screen.getAllByAltText('Bulbasaur')[0].getAttribute('src')).toContain(
      'bulba-artwork.png',
    );
    expect(screen.getByText('Planta • Venenoso', { selector: 'li' })).toBeTruthy();

    const inTeamBtns = screen.getAllByRole('button', { name: 'No Meu Time' });
    const addBtn = screen.getByRole('button', { name: 'Adicionar ao time' });
    expect(inTeamBtns[0].getAttribute('aria-pressed')).toBe('true');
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

  it('renders MonDex redesign with Dex banner, Featured card stats, 2-col browse cards, and heart team toggle', () => {
    const togglePokemon = jest.fn().mockResolvedValue({ ok: true });

    const { container } = render(
      <TeamContext.Provider
        value={{
          ...DEFAULT_TEAM_CONTEXT,
          togglePokemon,
        }}
      >
        <CatalogView
          catalog={{
            items: [CHARIZARD, BULBASAUR],
            page: 1,
            limit: 20,
            totalItems: 2,
            totalPages: 1,
          }}
          types={SAMPLE_TYPES}
          dictionary={ptBrDictionary}
        />
      </TeamContext.Provider>,
    );

    expect(
      screen.getByText('Kanto Dex: 151 / 151 • Nacional: 642 / 1025'),
    ).toBeTruthy();
    expect(screen.getByText('POKÉMON DO DIA')).toBeTruthy();
    expect(screen.getByText('#0006 • Charizard')).toBeTruthy();
    expect(screen.getByText('CAPTURADO ✓')).toBeTruthy();
    expect(screen.getByText('534')).toBeTruthy();

    // 6 stat bars on Featured card
    const statsList = screen.getByRole('list', { name: 'Atributos Base' });
    expect(statsList.querySelectorAll('li').length).toBe(6);
    expect(screen.getByText('ATQ. ESP')).toBeTruthy();
    expect(screen.getByText('DEF. ESP')).toBeTruthy();
    expect(screen.getByText('109')).toBeTruthy();
    expect(screen.getByText('85')).toBeTruthy();

    // 2-col Browse grid + 2 key stats per card
    const browseGrid = container.querySelector('ul.grid-cols-2');
    expect(browseGrid).toBeTruthy();
    expect(screen.getByText('EXPLORAR POKÉMON')).toBeTruthy();
    expect(
      screen.getByRole('link', { name: /Ver Todos/ }).getAttribute('href'),
    ).toBe('/');
    expect(screen.getByText('45')).toBeTruthy();
    expect(screen.getByText('49')).toBeTruthy();

    // SCAN & Voice Search modals
    fireEvent.click(screen.getByRole('button', { name: 'SCAN' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Busca por voz' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('dialog')).toBeNull();

    // Shiny toggle applies visual indicator on cards
    const shinyBtn = screen.getByRole('button', { name: /Shiny/ });
    expect(shinyBtn.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(shinyBtn);
    expect(shinyBtn.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getAllByText('✨').length).toBeGreaterThan(1);

    const addButtons = screen.getAllByRole('button', {
      name: 'Adicionar ao time',
    });
    fireEvent.click(addButtons[1]);
    expect(togglePokemon).toHaveBeenCalledWith(CHARIZARD);
  });

  it('shows team-full alert when slotCount reaches 6 and retry link on loadError', () => {
    render(
      <TeamContext.Provider
        value={{
          ...DEFAULT_TEAM_CONTEXT,
          slotCount: 6,
          maxSlots: 6,
          isInTeam: () => false,
        }}
      >
        <CatalogView
          catalog={SAMPLE_CATALOG}
          types={SAMPLE_TYPES}
          dictionary={ptBrDictionary}
        />
      </TeamContext.Provider>,
    );

    const addButtons = screen.getAllByRole('button', {
      name: 'Adicionar ao time',
    });
    fireEvent.click(addButtons[0]);
    expect(screen.getByRole('alert').textContent).toContain('6 Pokémon');

    render(
      <CatalogView
        catalog={null}
        types={SAMPLE_TYPES}
        dictionary={ptBrDictionary}
        loadError={true}
      />,
    );
    expect(
      screen.getByRole('link', { name: 'Tentar novamente' }).getAttribute('href'),
    ).toBe('/');
  });
});
