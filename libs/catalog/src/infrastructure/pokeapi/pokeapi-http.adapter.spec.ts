import { CatalogExternalSyncError } from '../../domain/exceptions/catalog.exceptions';
import { PokeApiHttpAdapter } from './pokeapi-http.adapter';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('PokeApiHttpAdapter', () => {
  it('retries transient 429/503 responses and recovers with backoff', async () => {
    let calls = 0;
    const mockFetch = jest.fn(async () => {
      calls += 1;
      if (calls < 3) {
        return jsonResponse({ detail: 'rate limited' }, 429);
      }
      return jsonResponse({ id: 25, name: 'pikachu' }, 200);
    });

    const adapter = new PokeApiHttpAdapter({
      baseUrl: 'https://pokeapi.co/api/v2',
      fetchFn: mockFetch,
      retryBaseDelayMs: 1,
      maxRetries: 3,
      timeoutMs: 1000,
    });

    const data = await adapter.fetchJson<{ id: number; name: string }>(
      'https://pokeapi.co/api/v2/pokemon/25',
    );
    expect(data).toEqual({ id: 25, name: 'pikachu' });
    expect(calls).toBe(3);
  });

  it('throws CatalogExternalSyncError after exhausting retries on 5xx errors', async () => {
    const mockFetch = jest.fn(async () =>
      jsonResponse({ detail: 'upstream down' }, 503),
    );

    const adapter = new PokeApiHttpAdapter({
      baseUrl: 'https://pokeapi.co/api/v2',
      fetchFn: mockFetch,
      retryBaseDelayMs: 1,
      maxRetries: 2,
      timeoutMs: 1000,
    });

    await expect(
      adapter.fetchJson('https://pokeapi.co/api/v2/pokemon/1'),
    ).rejects.toThrow(CatalogExternalSyncError);
    expect(mockFetch).toHaveBeenCalledTimes(3);
  });

  it('fetches pokemon bundle with localized extraction and fallback to en', async () => {
    const mockFetch = jest.fn(async (input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.endsWith('/pokemon/25')) {
        return jsonResponse({
          id: 25,
          name: 'pikachu',
          height: 4,
          weight: 60,
          stats: [
            { base_stat: 35, stat: { name: 'hp' } },
            { base_stat: 55, stat: { name: 'attack' } },
            { base_stat: 40, stat: { name: 'defense' } },
            { base_stat: 50, stat: { name: 'special-attack' } },
            { base_stat: 50, stat: { name: 'special-defense' } },
            { base_stat: 90, stat: { name: 'speed' } },
          ],
          sprites: {
            front_default: 'https://img/25.png',
            other: { 'official-artwork': { front_default: 'https://img/art/25.png' } },
          },
          types: [
            { slot: 1, type: { name: 'electric', url: 'https://pokeapi.co/api/v2/type/13/' } },
          ],
          abilities: [
            {
              slot: 1,
              is_hidden: false,
              ability: { name: 'static', url: 'https://pokeapi.co/api/v2/ability/9/' },
            },
          ],
          species: { url: 'https://pokeapi.co/api/v2/pokemon-species/25/' },
        });
      }
      if (url.endsWith('/pokemon-species/25/')) {
        return jsonResponse({
          id: 25,
          names: [{ language: { name: 'en' }, name: 'Pikachu' }],
          genera: [{ language: { name: 'en' }, genus: 'Mouse Pokémon' }],
          flavor_text_entries: [
            { language: { name: 'en' }, flavor_text: 'Stores\nelectricity\fin cheeks.' },
          ],
          evolution_chain: { url: 'https://pokeapi.co/api/v2/evolution-chain/10/' },
        });
      }
      if (url.endsWith('/type/13/')) {
        return jsonResponse({
          id: 13,
          name: 'electric',
          names: [{ language: { name: 'en' }, name: 'Electric' }],
        });
      }
      if (url.endsWith('/ability/9/')) {
        return jsonResponse({
          id: 9,
          name: 'static',
          names: [{ language: { name: 'en' }, name: 'Static' }],
          effect_entries: [{ language: { name: 'en' }, short_effect: 'May paralyze.' }],
          flavor_text_entries: [],
        });
      }
      if (url.endsWith('/evolution-chain/10/')) {
        return jsonResponse({
          id: 10,
          chain: {
            species: { name: 'pichu', url: 'https://pokeapi.co/api/v2/pokemon-species/172/' },
            evolution_details: [],
            evolves_to: [
              {
                species: { name: 'pikachu', url: 'https://pokeapi.co/api/v2/pokemon-species/25/' },
                evolution_details: [{ min_level: null, trigger: { name: 'level-up' }, item: null }],
                evolves_to: [],
              },
            ],
          },
        });
      }
      return jsonResponse({}, 404);
    });

    const adapter = new PokeApiHttpAdapter({
      baseUrl: 'https://pokeapi.co/api/v2',
      fetchFn: mockFetch,
      retryBaseDelayMs: 1,
      concurrency: 5,
    });

    const bundle = await adapter.fetchPokemonBundle(25);
    expect(bundle.pokemon.id).toBe(25);
    expect(bundle.pokemon.translations['en']?.flavorText).toBe('Stores electricity in cheeks.');
    expect(bundle.types[0]?.translations['pt-BR']?.name).toBe('Elétrico');
    expect(bundle.abilities[0]?.translations['en']?.description).toBe('May paralyze.');
    expect(bundle.evolutionChain?.root.speciesId).toBe(172);
    expect(bundle.evolutionChain?.root.evolvesTo[0]?.speciesId).toBe(25);
  });

  it('bounds concurrent batch requests to configured worker pool size', async () => {
    let active = 0;
    let maxActive = 0;

    const mockFetch = jest.fn(async () => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise((r) => setTimeout(r, 10));
      active -= 1;
      return jsonResponse({ ok: true }, 200);
    });

    const adapter = new PokeApiHttpAdapter({
      baseUrl: 'https://pokeapi.co/api/v2',
      fetchFn: mockFetch,
      concurrency: 5,
      retryBaseDelayMs: 1,
    });

    const ids = Array.from({ length: 12 }, (_, i) => i + 1);
    const results = await adapter.runWithConcurrency(ids, async (id) => {
      await adapter.fetchJson(`https://pokeapi.co/api/v2/pokemon/${id}`);
      return id;
    });

    expect(results).toHaveLength(12);
    expect(maxActive).toBeLessThanOrEqual(5);
  });
});
