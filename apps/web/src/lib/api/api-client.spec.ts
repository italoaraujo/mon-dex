import { createApiClient } from './api-client';
import { ApiClientError } from './api-error';

function mockJsonResponse(status: number, payload: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => (payload === null ? '' : JSON.stringify(payload)),
  } as unknown as Response;
}

describe('Typed Web API Client', () => {
  it('serializes query params and parses paginated catalog response', async () => {
    const fetchMock = jest.fn().mockResolvedValue(
      mockJsonResponse(200, {
        items: [
          {
            id: 25,
            slug: 'pikachu',
            name: 'Pikachu',
            spriteDefault: 'https://raw.githubusercontent.com/default.png',
            spriteArtwork: 'https://raw.githubusercontent.com/artwork.png',
            types: [{ slug: 'electric', name: 'Elétrico' }],
          },
        ],
        page: 2,
        limit: 20,
        totalItems: 1,
        totalPages: 1,
      }),
    );

    const client = createApiClient({
      baseUrl: 'http://localhost:3001',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const data = await client.listPokemons({
      page: 2,
      limit: 20,
      search: 'pika',
      type: 'electric',
      locale: 'pt-BR',
    });

    expect(data.items[0]?.slug).toBe('pikachu');
    const [calledUrl, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(calledUrl).toBe(
      'http://localhost:3001/api/v1/pokemons?page=2&limit=20&search=pika&type=electric&locale=pt-BR',
    );
    expect(init.credentials).toBe('include');
  });

  it('maps HTTP 404 and 422 structured API errors cleanly into ApiClientError', async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce(
        mockJsonResponse(404, {
          statusCode: 404,
          code: 'CATALOG_POKEMON_NOT_FOUND',
          message: 'Pokemon "missingno" not found',
        }),
      )
      .mockResolvedValueOnce(
        mockJsonResponse(422, {
          statusCode: 422,
          code: 'TEAM_FULL',
          message: 'Team is already full',
        }),
      );

    const client = createApiClient({
      baseUrl: 'http://localhost:3001',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    let captured404: unknown;
    try {
      await client.getPokemonDetail('missingno', 'pt-BR');
    } catch (err) {
      captured404 = err;
    }
    expect(ApiClientError.isNotFound(captured404)).toBe(true);
    expect((captured404 as ApiClientError).code).toBe(
      'CATALOG_POKEMON_NOT_FOUND',
    );

    await expect(client.addTeamMember(7, 'en')).rejects.toMatchObject({
      statusCode: 422,
      code: 'TEAM_FULL',
    });
  });

  it('sanitizes network failures and handles unauthenticated sessions safely', async () => {
    const networkFailureFetch = jest
      .fn()
      .mockRejectedValue(new Error('ECONNREFUSED 127.0.0.1:3001'));

    const client = createApiClient({
      baseUrl: 'http://localhost:3001',
      fetchImpl: networkFailureFetch as unknown as typeof fetch,
    });

    await expect(client.listTypes('pt-BR')).rejects.toMatchObject({
      statusCode: 503,
      code: 'NETWORK_ERROR',
      message: 'Unable to reach MonDex API',
    });

    await expect(client.getSession()).resolves.toBeNull();
  });
});
