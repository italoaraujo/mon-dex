import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import {
  type AuthenticatedUserDto,
  GUEST_TEAM_STORAGE_KEY,
  type PokemonSummaryDto,
} from '@mon-dex/shared';
import { readGuestTeamIds } from './guest-team-storage';
import { useTeamContext } from './team-context';
import { type TeamApiClientPort, TeamProvider } from './team-provider';

function makePokemon(id: number, name = `Pokemon-${id}`): PokemonSummaryDto {
  return {
    id,
    slug: name.toLowerCase(),
    name,
    spriteDefault: `https://raw.githubusercontent.com/${id}.png`,
    spriteArtwork: `https://raw.githubusercontent.com/art-${id}.png`,
    types: [{ slug: 'electric', name: 'Elétrico' }],
  };
}

function createMockApiClient(
  overrides: Partial<TeamApiClientPort> = {},
): TeamApiClientPort {
  return {
    getPokemonDetail: jest.fn(async (idOrSlug) => {
      const id = Number(idOrSlug) || 1;
      return {
        ...makePokemon(id),
        heightDecimeters: 4,
        weightHectograms: 60,
        genus: null,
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
        abilities: [],
        evolutionChain: null,
      };
    }),
    getTrainerTeam: jest.fn(async () => ({ teamId: 'team-1', slots: [] })),
    addTeamMember: jest.fn(async (pokemonId) => ({
      teamId: 'team-1',
      slots: [
        {
          slotPosition: 1,
          pokemonId,
          addedAt: '2026-12-08T00:00:00.000Z',
          pokemon: makePokemon(pokemonId),
        },
      ],
    })),
    removeTeamMember: jest.fn(async () => ({ teamId: 'team-1', slots: [] })),
    reorderTeamSlots: jest.fn(async (pokemonIds) => ({
      teamId: 'team-1',
      slots: pokemonIds.map((pokemonId, idx) => ({
        slotPosition: idx + 1,
        pokemonId,
        addedAt: '2026-12-08T00:00:00.000Z',
        pokemon: makePokemon(pokemonId),
      })),
    })),
    mergeGuestTeam: jest.fn(async (pokemonIds) => ({
      team: {
        teamId: 'team-1',
        slots: pokemonIds.map((pokemonId, idx) => ({
          slotPosition: idx + 1,
          pokemonId,
          addedAt: '2026-12-08T00:00:00.000Z',
          pokemon: makePokemon(pokemonId),
        })),
      },
      mergedIds: [...pokemonIds],
      skippedDuplicateIds: [],
      skippedOverflowIds: [],
      skippedInvalidIds: [],
    })),
    ...overrides,
  };
}

function Harness({
  onResult,
}: {
  onResult?: (res: unknown) => void;
}) {
  const team = useTeamContext();
  return (
    <div>
      <span data-testid="auth-flag">{String(team.isAuthenticated)}</span>
      <span data-testid="slot-ids">{JSON.stringify(team.pokemonIds)}</span>
      <span data-testid="error-code">{team.lastErrorCode ?? ''}</span>
      <span data-testid="merge-summary">
        {team.lastMergeSummary ? JSON.stringify(team.lastMergeSummary) : ''}
      </span>
      <button
        type="button"
        onClick={async () => {
          const res = await team.addPokemon(makePokemon(25, 'Pikachu'));
          onResult?.(res);
        }}
      >
        add-25
      </button>
      <button
        type="button"
        onClick={async () => {
          for (const id of [1, 2, 3, 4, 5, 6, 7]) {
            const res = await team.addPokemon(makePokemon(id));
            onResult?.(res);
          }
        }}
      >
        fill-7
      </button>
      <button type="button" onClick={() => void team.removePokemon(1)}>
        remove-1
      </button>
      <button type="button" onClick={() => void team.moveSlot(0, 1)}>
        swap-0-1
      </button>
      <button
        type="button"
        onClick={() =>
          void team.notifyAuthenticated({
            id: 'user-1',
            email: 'ash@pallet.town',
            name: 'Ash',
          })
        }
      >
        login-ash
      </button>
    </div>
  );
}

describe('Dual-Mode TeamProvider', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('enforces max 6 slots, duplicate prevention, removal compaction, and reorder in guest localStorage', async () => {
    const apiClient = createMockApiClient();
    const results: unknown[] = [];

    render(
      <TeamProvider locale="pt-BR" apiClient={apiClient}>
        <Harness onResult={(res) => results.push(res)} />
      </TeamProvider>,
    );

    await act(async () => {
      fireEvent.click(screen.getByText('add-25'));
    });
    expect(screen.getByTestId('slot-ids').textContent).toBe('[25]');
    expect(window.localStorage.getItem(GUEST_TEAM_STORAGE_KEY)).toBe('[25]');

    await act(async () => {
      fireEvent.click(screen.getByText('add-25'));
    });
    expect(screen.getByTestId('error-code').textContent).toBe(
      'TEAM_DUPLICATE_POKEMON',
    );

    window.localStorage.clear();
    render(
      <TeamProvider locale="pt-BR" apiClient={apiClient}>
        <Harness />
      </TeamProvider>,
    );
    const fillButtons = screen.getAllByText('fill-7');
    const latestFillBtn = fillButtons[fillButtons.length - 1];
    expect(latestFillBtn).toBeTruthy();

    await act(async () => {
      if (latestFillBtn) fireEvent.click(latestFillBtn);
    });

    const slotNodes = screen.getAllByTestId('slot-ids');
    expect(slotNodes[slotNodes.length - 1]?.textContent).toBe('[1,2,3,4,5,6]');
    const errorNodes = screen.getAllByTestId('error-code');
    expect(errorNodes[errorNodes.length - 1]?.textContent).toBe('TEAM_FULL');

    const removeButtons = screen.getAllByText('remove-1');
    await act(async () => {
      const btn = removeButtons[removeButtons.length - 1];
      if (btn) fireEvent.click(btn);
    });
    expect(
      JSON.parse(window.localStorage.getItem(GUEST_TEAM_STORAGE_KEY) || '[]'),
    ).toEqual([2, 3, 4, 5, 6]);

    const swapButtons = screen.getAllByText('swap-0-1');
    await act(async () => {
      const btn = swapButtons[swapButtons.length - 1];
      if (btn) fireEvent.click(btn);
    });
    expect(
      JSON.parse(window.localStorage.getItem(GUEST_TEAM_STORAGE_KEY) || '[]'),
    ).toEqual([3, 2, 4, 5, 6]);
  });

  it('recovers cleanly and resets corrupted guest localStorage without throwing', async () => {
    window.localStorage.setItem(GUEST_TEAM_STORAGE_KEY, '{corrupted-json');
    expect(readGuestTeamIds()).toEqual([]);
    expect(window.localStorage.getItem(GUEST_TEAM_STORAGE_KEY)).toBe('[]');

    window.localStorage.setItem(
      GUEST_TEAM_STORAGE_KEY,
      JSON.stringify(['bad', -3, 25, 25]),
    );
    const apiClient = createMockApiClient();

    render(
      <TeamProvider locale="en" apiClient={apiClient}>
        <Harness />
      </TeamProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('slot-ids').textContent).toBe('[25]');
    });
    expect(window.localStorage.getItem(GUEST_TEAM_STORAGE_KEY)).toBe('[25]');
  });

  it('merges guest slots into authenticated backend and clears localStorage on login transition', async () => {
    window.localStorage.setItem(GUEST_TEAM_STORAGE_KEY, JSON.stringify([1, 25]));
    const apiClient = createMockApiClient();

    const { rerender } = render(
      <TeamProvider locale="pt-BR" initialUser={null} apiClient={apiClient}>
        <Harness />
      </TeamProvider>,
    );

    await act(async () => {
      fireEvent.click(screen.getByText('login-ash'));
    });

    await waitFor(() => {
      expect(apiClient.mergeGuestTeam).toHaveBeenCalledWith([1, 25], 'pt-BR');
      expect(window.localStorage.getItem(GUEST_TEAM_STORAGE_KEY)).toBeNull();
      expect(screen.getByTestId('auth-flag').textContent).toBe('true');
      expect(screen.getByTestId('slot-ids').textContent).toBe('[1,25]');
      expect(screen.getByTestId('merge-summary').textContent).toContain(
        '"mergedCount":2',
      );
    });

    const userProp: AuthenticatedUserDto = {
      id: 'user-2',
      email: 'misty@cerulean.gym',
      name: 'Misty',
    };
    window.localStorage.setItem(GUEST_TEAM_STORAGE_KEY, JSON.stringify([7]));
    rerender(
      <TeamProvider locale="en" initialUser={userProp} apiClient={apiClient}>
        <Harness />
      </TeamProvider>,
    );

    await waitFor(() => {
      expect(apiClient.mergeGuestTeam).toHaveBeenCalledWith([7], 'en');
    });
  });
});
