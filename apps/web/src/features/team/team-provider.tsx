'use client';

import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  type AuthenticatedUserDto,
  MAX_TEAM_SLOTS,
  type PokemonDetailDto,
  type PokemonSummaryDto,
  type SupportedLocale,
  type TeamMergeResponseDto,
  type TeamSlotDto,
  type TrainerTeamResponseDto,
} from '@mon-dex/shared';
import { browserApiClient } from '../../lib/api/api-client';
import { ApiClientError } from '../../lib/api/api-error';
import {
  clearGuestTeamIds,
  readGuestTeamIds,
  writeGuestTeamIds,
} from './guest-team-storage';
import {
  TeamContext,
  type TeamContextValue,
  type TeamMergeSummary,
  type TeamToggleResult,
} from './team-context';

export interface TeamApiClientPort {
  getPokemonDetail(
    idOrSlug: string | number,
    locale: SupportedLocale,
  ): Promise<PokemonDetailDto>;
  getTrainerTeam(locale: SupportedLocale): Promise<TrainerTeamResponseDto>;
  addTeamMember(
    pokemonId: number,
    locale: SupportedLocale,
  ): Promise<TrainerTeamResponseDto>;
  removeTeamMember(
    pokemonId: number,
    locale: SupportedLocale,
  ): Promise<TrainerTeamResponseDto>;
  reorderTeamSlots(
    pokemonIds: readonly number[],
    locale: SupportedLocale,
  ): Promise<TrainerTeamResponseDto>;
  mergeGuestTeam(
    pokemonIds: readonly number[],
    locale: SupportedLocale,
  ): Promise<TeamMergeResponseDto>;
}

export interface TeamProviderProps {
  children: ReactNode;
  initialUser?: AuthenticatedUserDto | null;
  locale: SupportedLocale;
  apiClient?: TeamApiClientPort;
}

const GUEST_EPOCH_ISO = '1970-01-01T00:00:00.000Z';

function buildFallbackSummary(id: number): PokemonSummaryDto {
  return {
    id,
    slug: String(id),
    name: `#${String(id).padStart(3, '0')}`,
    spriteDefault: '',
    spriteArtwork: '',
    types: [],
  };
}

function toSummary(detail: PokemonDetailDto): PokemonSummaryDto {
  return {
    id: detail.id,
    slug: detail.slug,
    name: detail.name,
    spriteDefault: detail.spriteDefault,
    spriteArtwork: detail.spriteArtwork,
    types: detail.types,
  };
}

export function TeamProvider({
  children,
  initialUser = null,
  locale,
  apiClient = browserApiClient,
}: TeamProviderProps) {
  const [user, setUser] = useState<AuthenticatedUserDto | null>(initialUser);
  const [prevInitialUserId, setPrevInitialUserId] = useState<string | null>(
    initialUser?.id ?? null,
  );
  const [guestIds, setGuestIds] = useState<number[]>([]);
  const [summaryCache, setSummaryCache] = useState<
    Record<string, PokemonSummaryDto>
  >({});
  const [authSlots, setAuthSlots] = useState<TeamSlotDto[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [lastErrorCode, setLastErrorCode] = useState<string | null>(null);
  const [lastMergeSummary, setLastMergeSummary] =
    useState<TeamMergeSummary | null>(null);

  const authSyncPromiseRef = useRef<Promise<TeamMergeSummary | null> | null>(
    null,
  );
  const syncedAuthKeyRef = useRef<string | null>(null);
  const userRef = useRef<AuthenticatedUserDto | null>(user);
  userRef.current = user;
  const guestIdsRef = useRef<number[]>(guestIds);
  guestIdsRef.current = guestIds;

  const incomingUserId = initialUser?.id ?? null;
  if (incomingUserId !== prevInitialUserId) {
    setPrevInitialUserId(incomingUserId);
    setUser(initialUser);
    if (!initialUser) {
      syncedAuthKeyRef.current = null;
      setAuthSlots([]);
    }
  }

  const syncAuthenticatedTeam = useCallback(
    async (
      targetUser: AuthenticatedUserDto,
      activeLocale: SupportedLocale,
    ): Promise<TeamMergeSummary | null> => {
      if (authSyncPromiseRef.current) {
        return authSyncPromiseRef.current;
      }

      const task = (async () => {
        setIsPending(true);
        setLastErrorCode(null);
        try {
          const pendingGuestIds = readGuestTeamIds();
          if (pendingGuestIds.length > 0) {
            const mergeResponse = await apiClient.mergeGuestTeam(
              pendingGuestIds,
              activeLocale,
            );
            clearGuestTeamIds();
            guestIdsRef.current = [];
            setGuestIds([]);
            setAuthSlots(mergeResponse.team.slots);
            const summary: TeamMergeSummary = {
              mergedCount: mergeResponse.mergedIds.length,
              skippedDuplicateCount: mergeResponse.skippedDuplicateIds.length,
              skippedOverflowCount: mergeResponse.skippedOverflowIds.length,
            };
            setLastMergeSummary(summary);
            syncedAuthKeyRef.current = `${targetUser.id}:${activeLocale}`;
            setIsHydrated(true);
            return summary;
          }

          const teamResponse = await apiClient.getTrainerTeam(activeLocale);
          setAuthSlots(teamResponse.slots);
          syncedAuthKeyRef.current = `${targetUser.id}:${activeLocale}`;
          setIsHydrated(true);
          return null;
        } catch (error) {
          setLastErrorCode(
            error instanceof ApiClientError
              ? error.code
              : 'TEAM_SYNC_FAILED',
          );
          setIsHydrated(true);
          return null;
        } finally {
          setIsPending(false);
          authSyncPromiseRef.current = null;
        }
      })();

      authSyncPromiseRef.current = task;
      return task;
    },
    [apiClient],
  );

  // Hydrate initial guest localStorage OR sync authenticated trainer team
  useEffect(() => {
    if (user) {
      const targetKey = `${user.id}:${locale}`;
      if (syncedAuthKeyRef.current !== targetKey) {
        void syncAuthenticatedTeam(user, locale);
      }
      return;
    }

    const storedIds = readGuestTeamIds();
    guestIdsRef.current = storedIds;
    setGuestIds(storedIds);
    setIsHydrated(true);
  }, [user, locale, syncAuthenticatedTeam]);

  // Hydrate guest slot summaries in requested locale for any uncached guest IDs
  useEffect(() => {
    if (user || guestIds.length === 0) {
      return;
    }

    const missingIds = guestIds.filter(
      (id) => !summaryCache[`${locale}:${id}`],
    );
    if (missingIds.length === 0) {
      return;
    }

    let cancelled = false;
    void Promise.all(
      missingIds.map(async (id) => {
        try {
          const detail = await apiClient.getPokemonDetail(id, locale);
          return toSummary(detail);
        } catch {
          return null;
        }
      }),
    ).then((results) => {
      if (cancelled) return;
      setSummaryCache((prev) => {
        const next = { ...prev };
        for (const item of results) {
          if (item) {
            next[`${locale}:${item.id}`] = item;
          }
        }
        return next;
      });
    });

    return () => {
      cancelled = true;
    };
  }, [user, guestIds, locale, summaryCache, apiClient]);

  const guestSlots = useMemo<TeamSlotDto[]>(
    () =>
      guestIds.map((pokemonId, index) => ({
        slotPosition: index + 1,
        pokemonId,
        addedAt: GUEST_EPOCH_ISO,
        pokemon:
          summaryCache[`${locale}:${pokemonId}`] ??
          buildFallbackSummary(pokemonId),
      })),
    [guestIds, summaryCache, locale],
  );

  const slots = user ? authSlots : guestSlots;
  const pokemonIds = useMemo(
    () => slots.map((slot) => slot.pokemonId),
    [slots],
  );

  const isInTeam = useCallback(
    (pokemonId: number) => pokemonIds.includes(pokemonId),
    [pokemonIds],
  );

  const addPokemon = useCallback(
    async (pokemon: PokemonSummaryDto): Promise<TeamToggleResult> => {
      setLastErrorCode(null);

      if (!userRef.current) {
        const currentIds = guestIdsRef.current;
        if (currentIds.includes(pokemon.id)) {
          setLastErrorCode('TEAM_DUPLICATE_POKEMON');
          return { ok: false, errorCode: 'TEAM_DUPLICATE_POKEMON' };
        }
        if (currentIds.length >= MAX_TEAM_SLOTS) {
          setLastErrorCode('TEAM_FULL');
          return { ok: false, errorCode: 'TEAM_FULL' };
        }

        const nextIds = writeGuestTeamIds([...currentIds, pokemon.id]);
        guestIdsRef.current = nextIds;
        setGuestIds(nextIds);
        setSummaryCache((prev) => ({
          ...prev,
          [`${locale}:${pokemon.id}`]: pokemon,
        }));
        return { ok: true };
      }

      setIsPending(true);
      try {
        const response = await apiClient.addTeamMember(pokemon.id, locale);
        setAuthSlots(response.slots);
        return { ok: true };
      } catch (error) {
        const errorCode =
          error instanceof ApiClientError ? error.code : 'TEAM_ACTION_FAILED';
        setLastErrorCode(errorCode);
        return { ok: false, errorCode };
      } finally {
        setIsPending(false);
      }
    },
    [locale, apiClient],
  );

  const removePokemon = useCallback(
    async (pokemonId: number): Promise<TeamToggleResult> => {
      setLastErrorCode(null);

      if (!userRef.current) {
        const currentIds = guestIdsRef.current;
        if (!currentIds.includes(pokemonId)) {
          setLastErrorCode('TEAM_MEMBER_NOT_FOUND');
          return { ok: false, errorCode: 'TEAM_MEMBER_NOT_FOUND' };
        }
        const nextIds = writeGuestTeamIds(
          currentIds.filter((id) => id !== pokemonId),
        );
        guestIdsRef.current = nextIds;
        setGuestIds(nextIds);
        return { ok: true };
      }

      setIsPending(true);
      try {
        const response = await apiClient.removeTeamMember(pokemonId, locale);
        setAuthSlots(response.slots);
        return { ok: true };
      } catch (error) {
        const errorCode =
          error instanceof ApiClientError ? error.code : 'TEAM_ACTION_FAILED';
        setLastErrorCode(errorCode);
        return { ok: false, errorCode };
      } finally {
        setIsPending(false);
      }
    },
    [locale, apiClient],
  );

  const togglePokemon = useCallback(
    async (pokemon: PokemonSummaryDto): Promise<TeamToggleResult> => {
      if (isInTeam(pokemon.id)) {
        return removePokemon(pokemon.id);
      }
      return addPokemon(pokemon);
    },
    [isInTeam, removePokemon, addPokemon],
  );

  const reorderSlots = useCallback(
    async (orderedPokemonIds: readonly number[]): Promise<TeamToggleResult> => {
      setLastErrorCode(null);

      if (!userRef.current) {
        const currentIds = guestIdsRef.current;
        const currentSet = new Set(currentIds);
        const nextSet = new Set(orderedPokemonIds);
        const isExactMatch =
          orderedPokemonIds.length === currentIds.length &&
          nextSet.size === currentSet.size &&
          orderedPokemonIds.every((id) => currentSet.has(id));

        if (!isExactMatch) {
          setLastErrorCode('TEAM_INVALID_REORDER');
          return { ok: false, errorCode: 'TEAM_INVALID_REORDER' };
        }

        const nextIds = writeGuestTeamIds(orderedPokemonIds);
        guestIdsRef.current = nextIds;
        setGuestIds(nextIds);
        return { ok: true };
      }

      setIsPending(true);
      try {
        const response = await apiClient.reorderTeamSlots(
          orderedPokemonIds,
          locale,
        );
        setAuthSlots(response.slots);
        return { ok: true };
      } catch (error) {
        const errorCode =
          error instanceof ApiClientError ? error.code : 'TEAM_ACTION_FAILED';
        setLastErrorCode(errorCode);
        return { ok: false, errorCode };
      } finally {
        setIsPending(false);
      }
    },
    [locale, apiClient],
  );

  const moveSlot = useCallback(
    async (fromIndex: number, toIndex: number): Promise<TeamToggleResult> => {
      if (
        fromIndex === toIndex ||
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= pokemonIds.length ||
        toIndex >= pokemonIds.length
      ) {
        return { ok: false, errorCode: 'TEAM_INVALID_REORDER' };
      }

      const nextOrder = [...pokemonIds];
      const [moved] = nextOrder.splice(fromIndex, 1);
      if (moved === undefined) {
        return { ok: false, errorCode: 'TEAM_INVALID_REORDER' };
      }
      nextOrder.splice(toIndex, 0, moved);
      return reorderSlots(nextOrder);
    },
    [pokemonIds, reorderSlots],
  );

  const notifyAuthenticated = useCallback(
    async (nextUser: AuthenticatedUserDto): Promise<TeamMergeSummary | null> => {
      userRef.current = nextUser;
      setUser(nextUser);
      return syncAuthenticatedTeam(nextUser, locale);
    },
    [locale, syncAuthenticatedTeam],
  );

  const notifySignedOut = useCallback(() => {
    userRef.current = null;
    syncedAuthKeyRef.current = null;
    setUser(null);
    setAuthSlots([]);
    setLastMergeSummary(null);
    setLastErrorCode(null);
    const storedIds = readGuestTeamIds();
    guestIdsRef.current = storedIds;
    setGuestIds(storedIds);
  }, []);

  const dismissMergeSummary = useCallback(() => {
    setLastMergeSummary(null);
  }, []);

  const clearError = useCallback(() => {
    setLastErrorCode(null);
  }, []);

  const value = useMemo<TeamContextValue>(
    () => ({
      user,
      slots,
      pokemonIds,
      slotCount: slots.length,
      maxSlots: MAX_TEAM_SLOTS,
      isAuthenticated: Boolean(user),
      isHydrated,
      isPending,
      lastErrorCode,
      lastMergeSummary,
      isInTeam,
      addPokemon,
      removePokemon,
      togglePokemon,
      reorderSlots,
      moveSlot,
      notifyAuthenticated,
      notifySignedOut,
      dismissMergeSummary,
      clearError,
    }),
    [
      user,
      slots,
      pokemonIds,
      isHydrated,
      isPending,
      lastErrorCode,
      lastMergeSummary,
      isInTeam,
      addPokemon,
      removePokemon,
      togglePokemon,
      reorderSlots,
      moveSlot,
      notifyAuthenticated,
      notifySignedOut,
      dismissMergeSummary,
      clearError,
    ],
  );

  return <TeamContext.Provider value={value}>{children}</TeamContext.Provider>;
}
