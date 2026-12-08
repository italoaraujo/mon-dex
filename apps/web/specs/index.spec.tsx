import React from 'react';
import { render, screen } from '@testing-library/react';
import { ptBrDictionary } from '../src/i18n/dictionaries/pt-BR';

const mockListPokemons = jest.fn();
const mockListTypes = jest.fn();
const mockGetRequestI18n = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    refresh: jest.fn(),
  }),
  usePathname: () => '/',
}));

jest.mock('../src/i18n/request', () => ({
  getRequestI18n: () => mockGetRequestI18n(),
}));

jest.mock('../src/lib/api/api-client', () => ({
  serverApiClient: {
    listPokemons: (...args: unknown[]) => mockListPokemons(...args),
    listTypes: (...args: unknown[]) => mockListTypes(...args),
  },
}));

import HomePage from '../src/app/page';

describe('HomePage Server Component', () => {
  beforeEach(() => {
    mockListPokemons.mockReset();
    mockListTypes.mockReset();
    mockGetRequestI18n.mockResolvedValue({
      locale: 'pt-BR',
      dictionary: ptBrDictionary,
    });
  });

  it('fetches catalog and types in parallel and renders Pokemon grid', async () => {
    mockListPokemons.mockResolvedValue({
      items: [
        {
          id: 25,
          slug: 'pikachu',
          name: 'Pikachu',
          spriteDefault: 'https://raw.githubusercontent.com/pikachu.png',
          spriteArtwork: 'https://raw.githubusercontent.com/pikachu-art.png',
          types: [{ slug: 'electric', name: 'Elétrico' }],
        },
      ],
      page: 1,
      limit: 20,
      totalItems: 1,
      totalPages: 1,
    });
    mockListTypes.mockResolvedValue([{ slug: 'electric', name: 'Elétrico' }]);

    const pageElement = await HomePage({
      searchParams: Promise.resolve({ search: 'pika', page: '0' }),
    });

    render(pageElement);

    expect(mockListPokemons).toHaveBeenCalledWith(
      {
        page: 1,
        limit: 20,
        search: 'pika',
        type: undefined,
        locale: 'pt-BR',
      },
      { cache: 'no-store' },
    );
    expect(mockListTypes).toHaveBeenCalledWith('pt-BR', { cache: 'no-store' });
    expect(screen.getByText('#0025')).toBeTruthy();
    expect(screen.getByText('Pikachu')).toBeTruthy();
  });
});
