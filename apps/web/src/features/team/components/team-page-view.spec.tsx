import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import type { TeamSlotDto } from '@mon-dex/shared';
import { enDictionary } from '../../../i18n/dictionaries/en';
import { ptBrDictionary } from '../../../i18n/dictionaries/pt-BR';
import { DEFAULT_TEAM_CONTEXT, TeamContext } from '../team-context';
import { TeamPageView } from './team-page-view';

function makeSlot(
  slotPosition: number,
  pokemonId: number,
  name: string,
): TeamSlotDto {
  return {
    slotPosition,
    pokemonId,
    addedAt: '2026-12-08T00:00:00.000Z',
    pokemon: {
      id: pokemonId,
      slug: name.toLowerCase(),
      name,
      spriteDefault: `https://raw.githubusercontent.com/${pokemonId}.png`,
      spriteArtwork: `https://raw.githubusercontent.com/art-${pokemonId}.png`,
      types: [{ slug: 'fire', name: 'Fogo' }],
    },
  };
}

describe('TeamPageView (6-slot interactive team page)', () => {
  it('renders 6 slots with local-storage badge for guests and empty slot callouts', () => {
    const slots = [makeSlot(1, 1, 'Bulbasaur'), makeSlot(2, 4, 'Charmander')];

    render(
      <TeamContext.Provider
        value={{
          ...DEFAULT_TEAM_CONTEXT,
          slots,
          pokemonIds: [1, 4],
          slotCount: 2,
          isAuthenticated: false,
        }}
      >
        <TeamPageView dictionary={ptBrDictionary} />
      </TeamContext.Provider>,
    );

    expect(screen.getByTestId('team-status-badge').textContent).toBe(
      'Salvo localmente',
    );
    expect(screen.getAllByTestId(/team-slot-/)).toHaveLength(6);
    expect(screen.getByTestId('team-slot-1').textContent).toContain('Bulbasaur');
    expect(screen.getByTestId('team-slot-2').textContent).toContain('Charmander');
    expect(screen.getByTestId('team-slot-3').textContent).toContain(
      'Espaço disponível',
    );
    expect(screen.getAllByRole('link', { name: 'Explorar Pokédex' })).toHaveLength(
      4,
    );
  });

  it('shows Account synced badge, merge summary banner, and handles reorder and remove actions', () => {
    const slots = [makeSlot(1, 25, 'Pikachu'), makeSlot(2, 6, 'Charizard')];
    const moveSlot = jest.fn().mockResolvedValue({ ok: true });
    const removePokemon = jest.fn().mockResolvedValue({ ok: true });
    const dismissMergeSummary = jest.fn();

    render(
      <TeamContext.Provider
        value={{
          ...DEFAULT_TEAM_CONTEXT,
          user: { id: 'u1', email: 'ash@pallet.town', name: 'Ash' },
          slots,
          pokemonIds: [25, 6],
          slotCount: 2,
          isAuthenticated: true,
          lastMergeSummary: {
            mergedCount: 2,
            skippedDuplicateCount: 1,
            skippedOverflowCount: 0,
          },
          moveSlot,
          removePokemon,
          dismissMergeSummary,
        }}
      >
        <TeamPageView dictionary={enDictionary} />
      </TeamContext.Provider>,
    );

    expect(screen.getByTestId('team-status-badge').textContent).toBe(
      'Account synced',
    );
    expect(screen.getByRole('status').textContent).toContain(
      'Team merged! 2 Pokémon added to your account.',
    );

    const moveEarlierPikachu = screen.getByRole('button', {
      name: 'Move earlier Pikachu',
    });
    const moveLaterPikachu = screen.getByRole('button', {
      name: 'Move later Pikachu',
    });
    expect(moveEarlierPikachu.hasAttribute('disabled')).toBe(true);
    expect(moveLaterPikachu.hasAttribute('disabled')).toBe(false);

    fireEvent.click(moveLaterPikachu);
    expect(moveSlot).toHaveBeenCalledWith(0, 1);

    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Charizard' }),
    );
    expect(removePokemon).toHaveBeenCalledWith(6);

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(dismissMergeSummary).toHaveBeenCalledTimes(1);
  });
});
