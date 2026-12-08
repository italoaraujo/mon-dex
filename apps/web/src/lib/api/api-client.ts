import {
  type AuthenticatedUserDto,
  type ListPokemonsQuery,
  type PaginatedPokemonsResponseDto,
  PaginatedPokemonsResponseSchema,
  type PokemonDetailDto,
  PokemonDetailSchema,
  type PokemonTypeBadgeDto,
  PokemonTypeBadgeSchema,
  type SupportedLocale,
  type TeamMergeResponseDto,
  TeamMergeResponseSchema,
  type TrainerTeamResponseDto,
  TrainerTeamResponseSchema,
} from '@mon-dex/shared';
import { z } from 'zod';
import { ApiClientError } from './api-error';

const TypeListResponseSchema = z.array(PokemonTypeBadgeSchema);

const BetterAuthSessionSchema = z
  .object({
    user: z
      .object({
        id: z.string(),
        email: z.string(),
        name: z.string(),
      })
      .optional(),
  })
  .nullable();

export function resolveServerApiBaseUrl(): string {
  return (
    process.env['API_INTERNAL_URL'] ||
    process.env['NEXT_PUBLIC_API_URL'] ||
    'http://localhost:3001'
  ).replace(/\/$/, '');
}

export function resolveBrowserApiBaseUrl(): string {
  return (process.env['NEXT_PUBLIC_API_URL'] || '').replace(/\/$/, '');
}

export interface ApiClientOptions {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  defaultHeaders?: Record<string, string>;
}

export function createApiClient(options: ApiClientOptions = {}) {
  const baseUrl = (options.baseUrl ?? '').replace(/\/$/, '');
  const fetchFn: typeof fetch =
    options.fetchImpl ?? ((input, init) => fetch(input, init));

  async function requestRaw(
    path: string,
    init: RequestInit = {},
  ): Promise<Response> {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const url = `${baseUrl}${normalizedPath}`;
    const headers = new Headers(options.defaultHeaders);

    if (init.headers) {
      const provided = new Headers(init.headers);
      provided.forEach((value, key) => headers.set(key, value));
    }

    if (!headers.has('Accept')) {
      headers.set('Accept', 'application/json');
    }

    if (init.body !== undefined && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    try {
      return await fetchFn(url, {
        ...init,
        headers,
        credentials: init.credentials ?? 'include',
      });
    } catch {
      throw new ApiClientError(
        503,
        'NETWORK_ERROR',
        'Unable to reach MonDex API',
      );
    }
  }

  async function requestJson<T>(
    path: string,
    schema: z.ZodType<T>,
    init: RequestInit = {},
  ): Promise<T> {
    const response = await requestRaw(path, init);

    let body: unknown = null;
    try {
      const text = await response.text();
      body = text.length > 0 ? JSON.parse(text) : null;
    } catch {
      body = null;
    }

    if (!response.ok) {
      throw ApiClientError.fromPayload(response.status, body);
    }

    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      throw new ApiClientError(
        502,
        'INVALID_API_RESPONSE',
        'Received invalid response payload from MonDex API',
        parsed.error.issues,
      );
    }

    return parsed.data;
  }

  return {
    listPokemons(
      query: Partial<ListPokemonsQuery> = {},
      init?: RequestInit,
    ): Promise<PaginatedPokemonsResponseDto> {
      const params = new URLSearchParams();
      if (query.page !== undefined) params.set('page', String(query.page));
      if (query.limit !== undefined) params.set('limit', String(query.limit));
      if (query.search) params.set('search', query.search);
      if (query.type) params.set('type', query.type);
      if (query.locale) params.set('locale', query.locale);

      const qs = params.toString();
      const path = qs.length > 0 ? `/api/v1/pokemons?${qs}` : '/api/v1/pokemons';
      return requestJson(path, PaginatedPokemonsResponseSchema, init);
    },

    getPokemonDetail(
      idOrSlug: string | number,
      locale: SupportedLocale,
      init?: RequestInit,
    ): Promise<PokemonDetailDto> {
      const encodedId = encodeURIComponent(String(idOrSlug));
      const params = new URLSearchParams({ locale });
      return requestJson(
        `/api/v1/pokemons/${encodedId}?${params.toString()}`,
        PokemonDetailSchema,
        init,
      );
    },

    listTypes(
      locale: SupportedLocale,
      init?: RequestInit,
    ): Promise<PokemonTypeBadgeDto[]> {
      const params = new URLSearchParams({ locale });
      return requestJson(
        `/api/v1/types?${params.toString()}`,
        TypeListResponseSchema,
        init,
      );
    },

    async getSession(init?: RequestInit): Promise<AuthenticatedUserDto | null> {
      try {
        const response = await requestRaw('/api/auth/get-session', init);
        if (response.status === 401 || response.status === 404) {
          return null;
        }
        if (!response.ok) {
          return null;
        }

        const text = await response.text();
        if (!text) return null;

        const parsed = BetterAuthSessionSchema.safeParse(JSON.parse(text));
        if (!parsed.success || !parsed.data?.user) {
          return null;
        }
        return parsed.data.user;
      } catch {
        return null;
      }
    },

    getTrainerTeam(
      locale: SupportedLocale,
      init?: RequestInit,
    ): Promise<TrainerTeamResponseDto> {
      const params = new URLSearchParams({ locale });
      return requestJson(
        `/api/v1/trainer/team?${params.toString()}`,
        TrainerTeamResponseSchema,
        init,
      );
    },

    addTeamMember(
      pokemonId: number,
      locale: SupportedLocale,
      init?: RequestInit,
    ): Promise<TrainerTeamResponseDto> {
      const params = new URLSearchParams({ locale });
      return requestJson(
        `/api/v1/trainer/team/members?${params.toString()}`,
        TrainerTeamResponseSchema,
        {
          ...init,
          method: 'POST',
          body: JSON.stringify({ pokemonId }),
        },
      );
    },

    removeTeamMember(
      pokemonId: number,
      locale: SupportedLocale,
      init?: RequestInit,
    ): Promise<TrainerTeamResponseDto> {
      const params = new URLSearchParams({ locale });
      return requestJson(
        `/api/v1/trainer/team/members/${pokemonId}?${params.toString()}`,
        TrainerTeamResponseSchema,
        {
          ...init,
          method: 'DELETE',
        },
      );
    },

    reorderTeamSlots(
      pokemonIds: readonly number[],
      locale: SupportedLocale,
      init?: RequestInit,
    ): Promise<TrainerTeamResponseDto> {
      const params = new URLSearchParams({ locale });
      return requestJson(
        `/api/v1/trainer/team/slots?${params.toString()}`,
        TrainerTeamResponseSchema,
        {
          ...init,
          method: 'PUT',
          body: JSON.stringify({ pokemonIds }),
        },
      );
    },

    mergeGuestTeam(
      pokemonIds: readonly number[],
      locale: SupportedLocale,
      init?: RequestInit,
    ): Promise<TeamMergeResponseDto> {
      const params = new URLSearchParams({ locale });
      return requestJson(
        `/api/v1/trainer/team/merge?${params.toString()}`,
        TeamMergeResponseSchema,
        {
          ...init,
          method: 'POST',
          body: JSON.stringify({ pokemonIds }),
        },
      );
    },
  };
}

export const serverApiClient = createApiClient({
  baseUrl: resolveServerApiBaseUrl(),
});

export const browserApiClient = createApiClient({
  baseUrl: resolveBrowserApiBaseUrl(),
});
